import { NextRequest, NextResponse } from "next/server";
import mammoth from "mammoth";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { DEFAULT_HANU_CONTRACT_HTML } from "@/lib/contract-templates";

function isMissingTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === "42P01" ||
    err.code === "PGRST205" ||
    (err.message ?? "").toLowerCase().includes("contract_templates")
  );
}

export async function GET() {
  const { supabase, unauthorizedResponse } = await requireAdmin();
  if (unauthorizedResponse) return unauthorizedResponse;

  const { data, error } = await supabase
    .from("contract_templates")
    .select("id, name, description, file_type, content_html, original_filename, is_default, created_at, updated_at")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    if (isMissingTableError(error)) {
      return NextResponse.json({
        templates: [],
        migration_required: true,
        error: "Chưa chạy migration 004_contracts_and_room_transfer.sql trên Supabase.",
      });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Auto-seed default HANU template on first visit if table is empty
  if (!data || data.length === 0) {
    const { data: seeded, error: seedErr } = await supabase
      .from("contract_templates")
      .insert({
        name: "Mẫu Hợp đồng Nội trú KTX HANU (Mặc định)",
        description: "Mẫu hợp đồng chuẩn A4 kèm Quốc hiệu Tiêu ngữ, thông tin sinh viên, phòng ở và điều khoản KTX.",
        file_type: "HTML",
        content_html: DEFAULT_HANU_CONTRACT_HTML,
        is_default: true,
      })
      .select("id, name, description, file_type, content_html, original_filename, is_default, created_at, updated_at")
      .single();

    if (!seedErr && seeded) {
      return NextResponse.json({ templates: [seeded], migration_required: false });
    }
  }

  return NextResponse.json({ templates: data ?? [], migration_required: false });
}

const jsonCreateSchema = z.object({
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().max(500).optional().default(""),
  content_html: z.string().min(10),
  is_default: z.boolean().optional().default(false),
});

export async function POST(request: NextRequest) {
  const { supabase, unauthorizedResponse } = await requireAdmin();
  if (unauthorizedResponse) return unauthorizedResponse;

  const contentType = request.headers.get("content-type") ?? "";

  // Case 1: Multipart file upload (.docx, .html, .txt)
  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");
    const nameInput = String(formData.get("name") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const isDefault = String(formData.get("is_default") ?? "false") === "true";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Vui lòng chọn file mẫu hợp đồng (.docx, .html hoặc .txt)." }, { status: 400 });
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Dung lượng file tối đa là 5MB." }, { status: 400 });
    }

    const filename = file.name;
    const ext = filename.split(".").pop()?.toLowerCase() ?? "";
    const templateName = nameInput || filename.replace(/\.[^/.]+$/, "");

    let fileType: "HTML" | "DOCX" = "HTML";
    let contentHtml = "";
    let docxBase64: string | null = null;

    if (ext === "docx") {
      fileType = "DOCX";
      const arrayBuf = await file.arrayBuffer();
      const buf = Buffer.from(arrayBuf);
      docxBase64 = buf.toString("base64");

      try {
        const result = await mammoth.convertToHtml({ buffer: buf });
        contentHtml = `<div style="font-family: 'Times New Roman', Times, serif; font-size: 13pt; line-height: 1.55; color: #000;">${result.value}</div>`;
      } catch {
        return NextResponse.json(
          { error: "Không thể đọc file Word .docx này. Vui lòng kiểm tra file không bị hỏng hoặc đặt mật khẩu." },
          { status: 400 }
        );
      }
    } else if (ext === "html" || ext === "htm") {
      fileType = "HTML";
      contentHtml = await file.text();
    } else if (ext === "txt") {
      fileType = "HTML";
      const raw = await file.text();
      const escaped = raw
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\r?\n/g, "<br/>");
      contentHtml = `<div style="font-family: 'Times New Roman', Times, serif; font-size: 13pt; line-height: 1.6; color: #000;">${escaped}</div>`;
    } else {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ file định dạng .docx (Word), .html hoặc .txt." },
        { status: 400 }
      );
    }

    if (isDefault) {
      await supabase.from("contract_templates").update({ is_default: false }).eq("is_default", true);
    }

    const { data, error } = await supabase
      .from("contract_templates")
      .insert({
        name: templateName,
        description,
        file_type: fileType,
        content_html: contentHtml,
        docx_base64: docxBase64,
        original_filename: filename,
        is_default: isDefault,
      })
      .select("id, name, description, file_type, content_html, original_filename, is_default, created_at, updated_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, template: data });
  }

  // Case 2: JSON HTML template creation
  const body = await request.json().catch(() => null);
  const parsed = jsonCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dữ liệu mẫu không hợp lệ." },
      { status: 400 }
    );
  }

  if (parsed.data.is_default) {
    await supabase.from("contract_templates").update({ is_default: false }).eq("is_default", true);
  }

  const { data, error } = await supabase
    .from("contract_templates")
    .insert({
      name: parsed.data.name,
      description: parsed.data.description,
      file_type: "HTML",
      content_html: parsed.data.content_html,
      is_default: parsed.data.is_default,
    })
    .select("id, name, description, file_type, content_html, original_filename, is_default, created_at, updated_at")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, template: data });
}

const patchSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().max(500).optional(),
  content_html: z.string().optional(),
  is_default: z.boolean().optional(),
});

export async function PATCH(request: NextRequest) {
  const { supabase, unauthorizedResponse } = await requireAdmin();
  if (unauthorizedResponse) return unauthorizedResponse;

  const body = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu cập nhật không hợp lệ." }, { status: 400 });
  }

  if (parsed.data.is_default) {
    await supabase.from("contract_templates").update({ is_default: false }).eq("is_default", true);
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.description !== undefined) updates.description = parsed.data.description;
  if (parsed.data.content_html !== undefined) updates.content_html = parsed.data.content_html;
  if (parsed.data.is_default !== undefined) updates.is_default = parsed.data.is_default;

  const { data, error } = await supabase
    .from("contract_templates")
    .update(updates)
    .eq("id", parsed.data.id)
    .select("id, name, description, file_type, content_html, original_filename, is_default, created_at, updated_at")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, template: data });
}

export async function DELETE(request: NextRequest) {
  const { supabase, unauthorizedResponse } = await requireAdmin();
  if (unauthorizedResponse) return unauthorizedResponse;

  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Thiếu ID mẫu hợp đồng." }, { status: 400 });

  const { error } = await supabase.from("contract_templates").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ success: true });
}
