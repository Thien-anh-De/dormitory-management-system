import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  buildContractVariables,
  renderContractDocxBuffer,
  type ContractDataInput,
} from "@/lib/contract-templates";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { supabase, unauthorizedResponse } = await requireAdmin();
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  const overrideTemplateId = request.nextUrl.searchParams.get("template_id");

  const { data: contract, error } = await supabase
    .from("contracts")
    .select(
      `
      id, contract_code, template_id, start_date, end_date, monthly_fee, deposit_amount, signed_at, notes,
      registrations!inner(
        student_code, full_name, gender, dob, extra_data,
        rooms!inner(room_code, floor, price, buildings!inner(code, name)),
        registration_waves!inner(name)
      )
      `
    )
    .eq("id", id)
    .single();

  if (error || !contract) {
    return NextResponse.json({ error: "Không tìm thấy hợp đồng." }, { status: 404 });
  }

  const targetTemplateId = overrideTemplateId || contract.template_id;
  if (!targetTemplateId) {
    return NextResponse.json(
      { error: "Hợp đồng này chưa gắn mẫu Word (.docx). Hãy chọn mẫu Word hoặc dùng tính năng In trực tiếp (PDF)." },
      { status: 400 }
    );
  }

  const { data: template } = await supabase
    .from("contract_templates")
    .select("id, name, file_type, docx_base64")
    .eq("id", targetTemplateId)
    .single();

  if (!template || template.file_type !== "DOCX" || !template.docx_base64) {
    return NextResponse.json(
      { error: "Mẫu được chọn không phải file Word (.docx). Hãy dùng nút In / Lưu PDF." },
      { status: 400 }
    );
  }

  const vars = buildContractVariables({
    contract_code: contract.contract_code,
    start_date: contract.start_date,
    end_date: contract.end_date,
    monthly_fee: Number(contract.monthly_fee ?? 0),
    deposit_amount: Number(contract.deposit_amount ?? 0),
    signed_at: contract.signed_at,
    notes: contract.notes,
    registration: contract.registrations as unknown as ContractDataInput["registration"],
  });

  try {
    const buffer = renderContractDocxBuffer(template.docx_base64, vars);
    const safeName = `${contract.contract_code}_${vars.mssv}`.replace(/[^a-zA-Z0-9_-]/g, "_");
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${safeName}.docx"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          "Lỗi khi điền dữ liệu vào file Word mẫu (kiểm tra lại cú pháp dấu ngoặc nhọn {ten_bien} trong file Word): " +
          (err instanceof Error ? err.message : String(err)),
      },
      { status: 400 }
    );
  }
}
