import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";

function isMissingTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === "42P01" ||
    err.code === "PGRST205" ||
    (err.message ?? "").toLowerCase().includes("contracts")
  );
}

function makeContractCode(year: number, seq: number, studentCode: string): string {
  const suffix = String(seq).padStart(4, "0");
  const cleanCode = studentCode.replace(/[^A-Z0-9]/gi, "").slice(-6).toUpperCase();
  return `HD-KTX-${year}-${suffix}-${cleanCode}`;
}

export async function GET(request: NextRequest) {
  const { supabase, unauthorizedResponse } = await requireAdmin();
  if (unauthorizedResponse) return unauthorizedResponse;

  const sp = request.nextUrl.searchParams;
  const status = sp.get("status") ?? "ALL";
  const buildingId = sp.get("building_id") ?? "ALL";
  const q = (sp.get("q") ?? "").trim().toLowerCase();

  let query = supabase
    .from("contracts")
    .select(
      `
      id, contract_code, registration_id, template_id, start_date, end_date, monthly_fee, deposit_amount, status, signed_at, notes, created_at, updated_at,
      contract_templates(id, name, file_type, original_filename),
      registrations!inner(
        id, student_code, full_name, gender, dob, extra_data, status, room_id,
        rooms!inner(id, room_code, floor, price, building_id, buildings!inner(id, code, name)),
        registration_waves!inner(id, name)
      )
      `
    )
    .order("created_at", { ascending: false })
    .limit(500);

  if (status !== "ALL") query = query.eq("status", status);
  if (buildingId !== "ALL") query = query.eq("registrations.rooms.building_id", buildingId);

  const { data, error } = await query;

  if (error) {
    if (isMissingTableError(error)) {
      return NextResponse.json({
        contracts: [],
        migration_required: true,
        error: "Chưa chạy migration 004_contracts_and_room_transfer.sql trên Supabase.",
      });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let rows = data ?? [];
  if (q) {
    rows = rows.filter((c) => {
      const reg = c.registrations as unknown as {
        student_code?: string;
        full_name?: string;
        rooms?: { room_code?: string };
      };
      return (
        c.contract_code.toLowerCase().includes(q) ||
        (reg?.student_code ?? "").toLowerCase().includes(q) ||
        (reg?.full_name ?? "").toLowerCase().includes(q) ||
        (reg?.rooms?.room_code ?? "").toLowerCase().includes(q)
      );
    });
  }

  return NextResponse.json({ contracts: rows, migration_required: false });
}

const createSingleSchema = z.object({
  mode: z.literal("SINGLE").optional().default("SINGLE"),
  registration_id: z.string().uuid(),
  template_id: z.string().uuid().nullable().optional(),
  contract_code: z.string().trim().max(60).optional(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  monthly_fee: z.number().min(0),
  deposit_amount: z.number().min(0).default(0),
  status: z.enum(["DRAFT", "ACTIVE", "EXPIRED", "TERMINATED"]).optional().default("ACTIVE"),
  signed_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  notes: z.string().max(500).optional().default(""),
});

const createBulkSchema = z.object({
  mode: z.literal("BULK"),
  scope: z.enum(["ALL_APPROVED", "BUILDING", "ROOM"]),
  building_id: z.string().uuid().optional(),
  room_id: z.string().uuid().optional(),
  template_id: z.string().uuid().nullable().optional(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  deposit_amount: z.number().min(0).default(0),
  status: z.enum(["DRAFT", "ACTIVE"]).optional().default("ACTIVE"),
  signed_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  notes: z.string().max(500).optional().default(""),
});

export async function POST(request: NextRequest) {
  const { supabase, unauthorizedResponse } = await requireAdmin();
  if (unauthorizedResponse) return unauthorizedResponse;

  const body = await request.json().catch(() => null);
  const year = new Date().getFullYear();

  const { count: existingCount } = await supabase
    .from("contracts")
    .select("*", { count: "exact", head: true });
  let seq = (existingCount ?? 0) + 1;

  if (body?.mode === "BULK") {
    const parsed = createBulkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu tạo hàng loạt không hợp lệ." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let regQuery = supabase
      .from("registrations")
      .select("id, student_code, rooms!inner(id, price, building_id)")
      .eq("status", "APPROVED");

    if (d.scope === "BUILDING" && d.building_id) {
      regQuery = regQuery.eq("rooms.building_id", d.building_id);
    } else if (d.scope === "ROOM" && d.room_id) {
      regQuery = regQuery.eq("room_id", d.room_id);
    }

    const [{ data: regs, error: regErr }, { data: activeContracts }] = await Promise.all([
      regQuery,
      supabase.from("contracts").select("registration_id").in("status", ["DRAFT", "ACTIVE"]),
    ]);

    if (regErr) return NextResponse.json({ error: regErr.message }, { status: 400 });

    const existingRegIds = new Set((activeContracts ?? []).map((c) => c.registration_id));
    const toCreate = (regs ?? []).filter((r) => !existingRegIds.has(r.id));

    if (toCreate.length === 0) {
      return NextResponse.json(
        { error: "Tất cả sinh viên thuộc phạm vi đã chọn đều đã có hợp đồng hiệu lực/nháp." },
        { status: 400 }
      );
    }

    const rows = toCreate.map((r) => {
      const room = r.rooms as unknown as { price?: number };
      const code = makeContractCode(year, seq++, r.student_code);
      return {
        contract_code: code,
        registration_id: r.id,
        template_id: d.template_id ?? null,
        start_date: d.start_date,
        end_date: d.end_date,
        monthly_fee: Number(room?.price ?? 0),
        deposit_amount: d.deposit_amount,
        status: d.status,
        signed_at: d.signed_at ?? new Date().toISOString().slice(0, 10),
        notes: d.notes,
      };
    });

    const { error: insErr } = await supabase.from("contracts").insert(rows);
    if (insErr) return NextResponse.json({ error: insErr.message }, { status: 400 });

    return NextResponse.json({ success: true, created_count: rows.length });
  }

  // SINGLE
  const parsed = createSingleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dữ liệu hợp đồng không hợp lệ." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const { data: reg } = await supabase
    .from("registrations")
    .select("student_code")
    .eq("id", d.registration_id)
    .single();

  const contractCode =
    d.contract_code && d.contract_code.length > 0
      ? d.contract_code
      : makeContractCode(year, seq, reg?.student_code ?? "SV");

  const { data, error } = await supabase
    .from("contracts")
    .insert({
      contract_code: contractCode,
      registration_id: d.registration_id,
      template_id: d.template_id ?? null,
      start_date: d.start_date,
      end_date: d.end_date,
      monthly_fee: d.monthly_fee,
      deposit_amount: d.deposit_amount,
      status: d.status,
      signed_at: d.signed_at ?? new Date().toISOString().slice(0, 10),
      notes: d.notes,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, contract: data });
}

const patchSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["DRAFT", "ACTIVE", "EXPIRED", "TERMINATED"]).optional(),
  template_id: z.string().uuid().nullable().optional(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  monthly_fee: z.number().min(0).optional(),
  deposit_amount: z.number().min(0).optional(),
  signed_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  notes: z.string().max(500).optional(),
});

export async function PATCH(request: NextRequest) {
  const { supabase, unauthorizedResponse } = await requireAdmin();
  if (unauthorizedResponse) return unauthorizedResponse;

  const body = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu cập nhật không hợp lệ." }, { status: 400 });
  }

  const { id, ...rest } = parsed.data;
  const { data, error } = await supabase
    .from("contracts")
    .update({ ...rest, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, contract: data });
}

export async function DELETE(request: NextRequest) {
  const { supabase, unauthorizedResponse } = await requireAdmin();
  if (unauthorizedResponse) return unauthorizedResponse;

  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Thiếu ID hợp đồng." }, { status: 400 });

  const { error } = await supabase.from("contracts").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}
