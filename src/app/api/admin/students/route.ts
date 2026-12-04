import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET(request: NextRequest) {
  const { supabase, unauthorizedResponse } = await requireAdmin();
  if (unauthorizedResponse) return unauthorizedResponse;

  const sp = request.nextUrl.searchParams;
  const status = sp.get("status") ?? "APPROVED";
  const buildingId = sp.get("building_id") ?? "ALL";
  const roomId = sp.get("room_id") ?? "ALL";
  const gender = sp.get("gender") ?? "ALL";
  const waveId = sp.get("wave_id") ?? "ALL";
  const q = (sp.get("q") ?? "").trim().toLowerCase();

  let query = supabase
    .from("registrations")
    .select(
      `
      id, wave_id, room_id, student_code, full_name, gender, dob, extra_data, status, reject_reason, created_at, updated_at,
      rooms!inner(id, room_code, floor, capacity, current_count, price, gender_type, fixed_gender, is_locked, building_id, buildings!inner(id, code, name)),
      registration_waves!inner(id, name, is_active)
      `
    )
    .order("created_at", { ascending: false })
    .limit(1000);

  if (status === "ACTIVE") {
    query = query.in("status", ["APPROVED", "PENDING"]);
  } else if (status !== "ALL") {
    query = query.eq("status", status);
  }

  if (buildingId !== "ALL") query = query.eq("rooms.building_id", buildingId);
  if (roomId !== "ALL") query = query.eq("room_id", roomId);
  if (gender !== "ALL") query = query.eq("gender", gender);
  if (waveId !== "ALL") query = query.eq("wave_id", waveId);

  const [studentsRes, buildingsRes, roomsRes, wavesRes, cfgRes] = await Promise.all([
    query,
    supabase.from("buildings").select("*").order("sort_order").order("code"),
    supabase.from("rooms").select("*").order("room_code"),
    supabase.from("registration_waves").select("*").order("created_at", { ascending: false }),
    supabase.from("system_config").select("dynamic_fields").eq("id", 1).single(),
  ]);

  if (studentsRes.error) {
    return NextResponse.json({ error: studentsRes.error.message }, { status: 500 });
  }

  let students = studentsRes.data ?? [];
  if (q) {
    students = students.filter((s) => {
      const room = s.rooms as unknown as { room_code?: string; buildings?: { name?: string; code?: string } };
      const extraText = JSON.stringify(s.extra_data ?? {}).toLowerCase();
      return (
        s.student_code.toLowerCase().includes(q) ||
        s.full_name.toLowerCase().includes(q) ||
        (room?.room_code ?? "").toLowerCase().includes(q) ||
        (room?.buildings?.name ?? "").toLowerCase().includes(q) ||
        extraText.includes(q)
      );
    });
  }

  return NextResponse.json({
    students,
    buildings: buildingsRes.data ?? [],
    rooms: roomsRes.data ?? [],
    waves: wavesRes.data ?? [],
    dynamic_fields: cfgRes.data?.dynamic_fields ?? [],
  });
}

const updateStudentSchema = z.object({
  id: z.string().uuid(),
  full_name: z.string().trim().min(2).max(100),
  student_code: z.string().trim().min(2).max(30),
  gender: z.enum(["MALE", "FEMALE"]),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  extra_data: z.record(z.string(), z.unknown()).optional(),
});

export async function PATCH(request: NextRequest) {
  const { supabase, unauthorizedResponse } = await requireAdmin();
  if (unauthorizedResponse) return unauthorizedResponse;

  const body = await request.json().catch(() => null);
  const parsed = updateStudentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updatePayload: Record<string, unknown> = {
    full_name: d.full_name,
    student_code: d.student_code.toUpperCase(),
    gender: d.gender,
    dob: d.dob,
    updated_at: new Date().toISOString(),
  };
  if (d.extra_data !== undefined) {
    updatePayload.extra_data = d.extra_data;
  }

  const { data, error } = await supabase
    .from("registrations")
    .update(updatePayload)
    .eq("id", d.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.rpc("recalculate_room_counts");

  return NextResponse.json({ success: true, student: data });
}
