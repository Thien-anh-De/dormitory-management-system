import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";

const transferSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("INDIVIDUAL"),
    reg_id: z.string().uuid(),
    target_room_id: z.string().uuid(),
    allow_override: z.boolean().optional().default(false),
  }),
  z.object({
    mode: z.literal("WHOLE_ROOM"),
    source_room_id: z.string().uuid(),
    target_room_id: z.string().uuid(),
    include_pending: z.boolean().optional().default(false),
    allow_override: z.boolean().optional().default(false),
  }),
]);

const TRANSFER_ERROR_VI: Record<string, string> = {
  SAME_ROOM: "Phòng nguồn và phòng đích không được trùng nhau.",
  SOURCE_ROOM_NOT_FOUND: "Không tìm thấy phòng nguồn.",
  TARGET_ROOM_NOT_FOUND: "Không tìm thấy phòng đích.",
  SOURCE_ROOM_EMPTY: "Phòng nguồn hiện không có sinh viên phù hợp để chuyển.",
  TARGET_ROOM_FULL: "Phòng đích đã đầy sức chứa. Bật 'Ghi đè sức chứa' nếu vẫn muốn chuyển.",
  TARGET_ROOM_INSUFFICIENT_CAPACITY: "Phòng đích không đủ chỗ trống cho toàn bộ sinh viên. Bật 'Ghi đè sức chứa' nếu vẫn muốn chuyển.",
  GENDER_MISMATCH: "Giới tính sinh viên không khớp với giới tính phòng đích. Bật 'Ghi đè' nếu muốn chuyển.",
  INVALID_REG_STATUS: "Chỉ có thể chuyển phòng cho sinh viên đang lưu trú hoặc chờ duyệt.",
  NOT_FOUND: "Không tìm thấy hồ sơ sinh viên.",
};

export async function POST(request: NextRequest) {
  const { supabase, unauthorizedResponse } = await requireAdmin();
  if (unauthorizedResponse) return unauthorizedResponse;

  const body = await request.json().catch(() => null);
  const parsed = transferSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dữ liệu chuyển phòng không hợp lệ." },
      { status: 400 }
    );
  }

  if (parsed.data.mode === "INDIVIDUAL") {
    const { data, error } = await supabase.rpc("admin_transfer_student", {
      p_reg_id: parsed.data.reg_id,
      p_target_room_id: parsed.data.target_room_id,
      p_allow_override: parsed.data.allow_override,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (data && data.success === false) {
      return NextResponse.json(
        { error: TRANSFER_ERROR_VI[data.error] ?? data.error ?? "Không thể chuyển phòng." },
        { status: 400 }
      );
    }
    return NextResponse.json({ success: true, moved_count: 1 });
  }

  // WHOLE_ROOM mode
  const { source_room_id, target_room_id, include_pending, allow_override } = parsed.data;
  if (source_room_id === target_room_id) {
    return NextResponse.json({ error: TRANSFER_ERROR_VI.SAME_ROOM }, { status: 400 });
  }

  // Try atomic RPC first (from migration 004)
  const { data: rpcData, error: rpcError } = await supabase.rpc("admin_transfer_room", {
    p_source_room_id: source_room_id,
    p_target_room_id: target_room_id,
    p_include_pending: include_pending,
    p_allow_override: allow_override,
  });

  if (!rpcError) {
    if (rpcData && rpcData.success === false) {
      const baseMsg = TRANSFER_ERROR_VI[rpcData.error] ?? rpcData.error ?? "Không thể chuyển cả phòng.";
      const extra =
        rpcData.error === "TARGET_ROOM_INSUFFICIENT_CAPACITY"
          ? ` (Cần ${rpcData.needed} chỗ, phòng đích chỉ còn ${rpcData.available} chỗ)`
          : "";
      return NextResponse.json({ error: baseMsg + extra }, { status: 400 });
    }
    return NextResponse.json(rpcData);
  }

  // Graceful fallback if migration 004 has not been executed yet (function not found)
  const isMissingFn =
    rpcError.code === "PGRST202" ||
    rpcError.code === "42883" ||
    rpcError.message.toLowerCase().includes("admin_transfer_room");

  if (!isMissingFn) {
    return NextResponse.json({ error: rpcError.message }, { status: 400 });
  }

  const statuses = include_pending ? ["APPROVED", "PENDING"] : ["APPROVED"];
  const [{ data: students, error: stErr }, { data: dstRoom, error: dstErr }] = await Promise.all([
    supabase
      .from("registrations")
      .select("id, gender, student_code")
      .eq("room_id", source_room_id)
      .in("status", statuses),
    supabase.from("rooms").select("*").eq("id", target_room_id).single(),
  ]);

  if (stErr || !students || students.length === 0) {
    return NextResponse.json({ error: TRANSFER_ERROR_VI.SOURCE_ROOM_EMPTY }, { status: 400 });
  }
  if (dstErr || !dstRoom) {
    return NextResponse.json({ error: TRANSFER_ERROR_VI.TARGET_ROOM_NOT_FOUND }, { status: 400 });
  }

  if (!allow_override) {
    const available = Math.max(dstRoom.capacity - dstRoom.current_count, 0);
    if (students.length > available) {
      return NextResponse.json(
        {
          error: `${TRANSFER_ERROR_VI.TARGET_ROOM_INSUFFICIENT_CAPACITY} (Cần ${students.length} chỗ, phòng đích chỉ còn ${available} chỗ)`,
        },
        { status: 400 }
      );
    }
    const distinctGenders = new Set(students.map((s) => s.gender));
    if (distinctGenders.size === 1) {
      const g = students[0].gender;
      if (
        (dstRoom.fixed_gender && dstRoom.fixed_gender !== g) ||
        (dstRoom.gender_type !== "EMPTY" && dstRoom.gender_type !== g)
      ) {
        return NextResponse.json({ error: TRANSFER_ERROR_VI.GENDER_MISMATCH }, { status: 400 });
      }
    }
  }

  let moved = 0;
  for (const st of students) {
    const { data: res, error: tErr } = await supabase.rpc("admin_transfer_student", {
      p_reg_id: st.id,
      p_target_room_id: target_room_id,
      p_allow_override: allow_override,
    });
    if (tErr || res?.success === false) {
      return NextResponse.json(
        {
          error: `Đã chuyển ${moved}/${students.length} SV thì gặp lỗi: ${
            TRANSFER_ERROR_VI[res?.error] ?? tErr?.message ?? res?.error
          }`,
        },
        { status: 400 }
      );
    }
    moved += 1;
  }

  return NextResponse.json({ success: true, moved_count: moved });
}
