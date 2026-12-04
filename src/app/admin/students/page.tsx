"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRightLeft,
  Building2,
  DoorOpen,
  Edit3,
  FileSignature,
  LayoutGrid,
  List,
  Loader2,
  LogOut,
  Search,
  Users,
  X,
} from "lucide-react";
import type { Building, DynamicField, Gender, PublicRoom } from "@/lib/types";

interface StudentRow {
  id: string;
  wave_id: string;
  room_id: string;
  student_code: string;
  full_name: string;
  gender: Gender;
  dob: string;
  extra_data: Record<string, unknown>;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CHECKED_OUT";
  created_at: string;
  rooms: {
    id: string;
    room_code: string;
    floor: number;
    capacity: number;
    current_count: number;
    price: number;
    gender_type: "EMPTY" | "MALE" | "FEMALE";
    building_id: string;
    buildings: {
      id: string;
      code: string;
      name: string;
    };
  };
  registration_waves: {
    id: string;
    name: string;
    is_active: boolean;
  };
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  APPROVED: { label: "Đang lưu trú", cls: "bg-emerald-100 text-emerald-800" },
  PENDING: { label: "Chờ duyệt", cls: "bg-amber-100 text-amber-800" },
  CHECKED_OUT: { label: "Đã trả phòng", cls: "bg-stone-200 text-stone-700" },
  REJECTED: { label: "Từ chối", cls: "bg-red-100 text-red-800" },
};

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [dynamicFields, setDynamicFields] = useState<DynamicField[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // View & Filters
  const [viewMode, setViewMode] = useState<"GROUPED" | "TABLE">("GROUPED");
  const [statusFilter, setStatusFilter] = useState("APPROVED");
  const [buildingFilter, setBuildingFilter] = useState("ALL");
  const [roomFilter, setRoomFilter] = useState("ALL");
  const [genderFilter, setGenderFilter] = useState("ALL");
  const [searchQ, setSearchQ] = useState("");

  // Individual transfer modal
  const [transferStudent, setTransferStudent] = useState<StudentRow | null>(null);
  const [indTargetBuildingId, setIndTargetBuildingId] = useState("ALL");
  const [indTargetRoomId, setIndTargetRoomId] = useState("");
  const [indOverride, setIndOverride] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Whole-room transfer modal
  const [showWholeRoomModal, setShowWholeRoomModal] = useState(false);
  const [srcBuildingId, setSrcBuildingId] = useState("ALL");
  const [srcRoomId, setSrcRoomId] = useState("");
  const [dstBuildingId, setDstBuildingId] = useState("ALL");
  const [dstRoomId, setDstRoomId] = useState("");
  const [includePending, setIncludePending] = useState(false);
  const [wholeOverride, setWholeOverride] = useState(false);

  // Edit student modal
  const [editStudent, setEditStudent] = useState<StudentRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editGender, setEditGender] = useState<Gender>("MALE");
  const [editDob, setEditDob] = useState("");
  const [editExtra, setEditExtra] = useState<Record<string, string>>({});

  const showToast = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      status: statusFilter,
      building_id: buildingFilter,
      room_id: roomFilter,
      gender: genderFilter,
      q: searchQ,
    });

    const res = await fetch(`/api/admin/students?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setStudents(data.students ?? []);
      setBuildings(data.buildings ?? []);
      setRooms(data.rooms ?? []);
      setDynamicFields(data.dynamic_fields ?? []);
    }
    setLoading(false);
  }, [statusFilter, buildingFilter, roomFilter, genderFilter, searchQ]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadData();
    }, 150);
    return () => clearTimeout(t);
  }, [loadData]);

  // Reset roomFilter when building changes
  const roomsInSelectedBuilding = useMemo(() => {
    if (buildingFilter === "ALL") return rooms;
    return rooms.filter((r) => r.building_id === buildingFilter);
  }, [rooms, buildingFilter]);

  // Grouped structure: Building -> Rooms -> Students
  const groupedByBuilding = useMemo(() => {
    const map = new Map<
      string,
      {
        building: { id: string; code: string; name: string };
        rooms: Map<
          string,
          {
            room: StudentRow["rooms"];
            students: StudentRow[];
          }
        >;
        totalStudents: number;
      }
    >();

    for (const st of students) {
      const b = st.rooms.buildings;
      if (!map.has(b.id)) {
        map.set(b.id, { building: b, rooms: new Map(), totalStudents: 0 });
      }
      const bGroup = map.get(b.id)!;
      bGroup.totalStudents += 1;

      if (!bGroup.rooms.has(st.room_id)) {
        bGroup.rooms.set(st.room_id, { room: st.rooms, students: [] });
      }
      bGroup.rooms.get(st.room_id)!.students.push(st);
    }

    return Array.from(map.values())
      .sort((a, b) => a.building.code.localeCompare(b.building.code))
      .map((bg) => ({
        ...bg,
        roomList: Array.from(bg.rooms.values()).sort((a, b) =>
          a.room.room_code.localeCompare(b.room.room_code, undefined, { numeric: true })
        ),
      }));
  }, [students]);

  const kpi = useMemo(() => {
    const male = students.filter((s) => s.gender === "MALE").length;
    const female = students.filter((s) => s.gender === "FEMALE").length;
    const uniqueRooms = new Set(students.map((s) => s.room_id)).size;
    return { total: students.length, male, female, uniqueRooms };
  }, [students]);

  const openWholeRoomTransfer = (preselectRoomId?: string, preselectBuildingId?: string) => {
    setSrcBuildingId(preselectBuildingId ?? "ALL");
    setSrcRoomId(preselectRoomId ?? "");
    setDstBuildingId("ALL");
    setDstRoomId("");
    setIncludePending(false);
    setWholeOverride(false);
    setShowWholeRoomModal(true);
  };

  const openEditModal = (st: StudentRow) => {
    setEditStudent(st);
    setEditName(st.full_name);
    setEditCode(st.student_code);
    setEditGender(st.gender);
    setEditDob(st.dob);
    const extraObj: Record<string, string> = {};
    for (const [k, v] of Object.entries(st.extra_data ?? {})) {
      extraObj[k] = v === null || v === undefined ? "" : String(v);
    }
    setEditExtra(extraObj);
  };

  async function handleIndividualTransfer(e: React.FormEvent) {
    e.preventDefault();
    if (!transferStudent || !indTargetRoomId) return;
    setSubmitting(true);
    const res = await fetch("/api/admin/students/transfer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "INDIVIDUAL",
        reg_id: transferStudent.id,
        target_room_id: indTargetRoomId,
        allow_override: indOverride,
      }),
    });
    const j = await res.json();
    setSubmitting(false);
    if (!res.ok || j.success === false) {
      showToast("err", j.error ?? "Không thể chuyển phòng.");
      return;
    }
    const dst = rooms.find((r) => r.id === indTargetRoomId);
    showToast("ok", `Đã chuyển ${transferStudent.full_name} sang phòng ${dst?.room_code ?? "mới"} thành công.`);
    setTransferStudent(null);
    await loadData();
  }

  async function handleWholeRoomTransfer(e: React.FormEvent) {
    e.preventDefault();
    if (!srcRoomId || !dstRoomId) return;
    const srcRoom = rooms.find((r) => r.id === srcRoomId);
    const dstRoom = rooms.find((r) => r.id === dstRoomId);
    if (
      !confirm(
        `Xác nhận chuyển TOÀN BỘ sinh viên từ phòng ${srcRoom?.room_code ?? ""} sang phòng ${dstRoom?.room_code ?? ""}?`
      )
    ) {
      return;
    }

    setSubmitting(true);
    const res = await fetch("/api/admin/students/transfer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "WHOLE_ROOM",
        source_room_id: srcRoomId,
        target_room_id: dstRoomId,
        include_pending: includePending,
        allow_override: wholeOverride,
      }),
    });
    const j = await res.json();
    setSubmitting(false);
    if (!res.ok || j.success === false) {
      showToast("err", j.error ?? "Không thể chuyển cả phòng.");
      return;
    }
    showToast(
      "ok",
      `Đã chuyển toàn bộ ${j.moved_count ?? ""} sinh viên từ phòng ${srcRoom?.room_code ?? ""} sang phòng ${dstRoom?.room_code ?? ""}!`
    );
    setShowWholeRoomModal(false);
    await loadData();
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editStudent) return;
    setSubmitting(true);
    const res = await fetch("/api/admin/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editStudent.id,
        full_name: editName,
        student_code: editCode,
        gender: editGender,
        dob: editDob,
        extra_data: editExtra,
      }),
    });
    const j = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      showToast("err", j.error ?? "Không thể cập nhật thông tin sinh viên.");
      return;
    }
    showToast("ok", `Đã cập nhật hồ sơ sinh viên ${editName}.`);
    setEditStudent(null);
    await loadData();
  }

  async function handleCheckout(st: StudentRow) {
    if (!confirm(`Xác nhận thanh lý / trả phòng cho sinh viên ${st.full_name} (${st.student_code})?`)) return;
    const res = await fetch("/api/admin/registrations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_STATUS", ids: [st.id], status: "CHECKED_OUT" }),
    });
    if (res.ok) {
      showToast("ok", `Đã trả phòng cho ${st.full_name}.`);
      await loadData();
    } else {
      showToast("err", "Không thể thực hiện trả phòng.");
    }
  }

  const buildingCodeMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const b of buildings) m.set(b.id, b.code);
    return m;
  }, [buildings]);

  const filteredSrcRooms = useMemo(() => {
    return rooms
      .filter((r) => r.current_count > 0)
      .filter((r) => srcBuildingId === "ALL" || r.building_id === srcBuildingId);
  }, [rooms, srcBuildingId]);

  const filteredDstRooms = useMemo(() => {
    return rooms
      .filter((r) => r.id !== srcRoomId)
      .filter((r) => dstBuildingId === "ALL" || r.building_id === dstBuildingId);
  }, [rooms, srcRoomId, dstBuildingId]);

  const filteredIndDstRooms = useMemo(() => {
    return rooms
      .filter((r) => !transferStudent || r.id !== transferStudent.room_id)
      .filter((r) => indTargetBuildingId === "ALL" || r.building_id === indTargetBuildingId);
  }, [rooms, transferStudent, indTargetBuildingId]);

  const selectedSrcRoomObj = rooms.find((r) => r.id === srcRoomId);
  const selectedDstRoomObj = rooms.find((r) => r.id === dstRoomId);

  const inputClass =
    "min-h-[44px] w-full rounded-2xl border border-black/15 bg-[#f6f5f2] px-3.5 text-[15px] font-medium focus:border-[#c8102e] focus:bg-white focus:outline-none";

  return (
    <div className="space-y-6 pb-16">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed right-5 top-20 z-50 animate-fade-up rounded-2xl px-5 py-3.5 text-sm font-extrabold shadow-2xl ${
            toast.type === "ok" ? "bg-emerald-600 text-white" : "bg-[#c8102e] text-white"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111114]">
            Quản lý Sinh viên Nội trú
          </h1>
          <p className="mt-1 text-[15px] text-stone-500">
            Theo dõi sinh viên phân theo tòa nhà và từng phòng, hỗ trợ chuyển phòng cá nhân hoặc chuyển cả phòng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openWholeRoomTransfer()}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#c8102e] px-5 text-sm font-extrabold text-white shadow-md shadow-red-600/20 hover:bg-[#a50d26] transition"
          >
            <ArrowRightLeft className="h-4 w-4" />
            Chuyển cả phòng
          </button>

          <Link
            href="/admin/contracts"
            className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#111114] px-4 text-sm font-extrabold text-white hover:bg-stone-800 transition"
          >
            <FileSignature className="h-4 w-4" />
            Hợp đồng KTX
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="bento-card rounded-3xl p-4 sm:p-5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-stone-400">Tổng sinh viên</p>
          <p className="mt-1.5 font-mono text-3xl font-extrabold text-[#111114] tabular-nums">{kpi.total}</p>
        </div>
        <div className="bento-card rounded-3xl p-4 sm:p-5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-stone-400">Phòng đang có SV</p>
          <p className="mt-1.5 font-mono text-3xl font-extrabold text-[#c8102e] tabular-nums">{kpi.uniqueRooms}</p>
        </div>
        <div className="bento-card rounded-3xl p-4 sm:p-5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-stone-400">Sinh viên Nam</p>
          <p className="mt-1.5 font-mono text-3xl font-extrabold text-blue-700 tabular-nums">{kpi.male}</p>
        </div>
        <div className="bento-card rounded-3xl p-4 sm:p-5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-stone-400">Sinh viên Nữ</p>
          <p className="mt-1.5 font-mono text-3xl font-extrabold text-rose-600 tabular-nums">{kpi.female}</p>
        </div>
      </div>

      {/* Filter Bar + View Toggle */}
      <div className="bento-card rounded-3xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Building Quick Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setBuildingFilter("ALL");
                setRoomFilter("ALL");
              }}
              className={`rounded-xl px-3.5 py-2 text-sm font-extrabold transition ${
                buildingFilter === "ALL"
                  ? "bg-[#111114] text-white"
                  : "bg-[#f6f5f2] text-stone-600 hover:bg-stone-200"
              }`}
            >
              Tất cả tòa nhà
            </button>
            {buildings.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setBuildingFilter(b.id);
                  setRoomFilter("ALL");
                }}
                className={`rounded-xl px-3.5 py-2 text-sm font-extrabold transition ${
                  buildingFilter === b.id
                    ? "bg-[#c8102e] text-white shadow-sm"
                    : "bg-[#f6f5f2] text-stone-700 hover:bg-stone-200"
                }`}
              >
                {b.name} ({b.code})
              </button>
            ))}
          </div>

          {/* View Mode Toggle */}
          <div className="inline-flex rounded-2xl bg-[#f6f5f2] p-1 border border-black/8">
            <button
              type="button"
              onClick={() => setViewMode("GROUPED")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-extrabold transition ${
                viewMode === "GROUPED" ? "bg-white text-[#111114] shadow-sm" : "text-stone-500"
              }`}
            >
              <LayoutGrid className="h-4 w-4" /> Theo Tòa & Phòng
            </button>
            <button
              type="button"
              onClick={() => setViewMode("TABLE")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-extrabold transition ${
                viewMode === "TABLE" ? "bg-white text-[#111114] shadow-sm" : "text-stone-500"
              }`}
            >
              <List className="h-4 w-4" /> Dạng bảng
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Tìm MSSV, họ tên, phòng, SĐT..."
              className={inputClass + " pl-10"}
            />
          </div>

          <select value={roomFilter} onChange={(e) => setRoomFilter(e.target.value)} className={inputClass}>
            <option value="ALL">Tất cả phòng</option>
            {roomsInSelectedBuilding.map((r) => (
              <option key={r.id} value={r.id}>
                Phòng {r.room_code} ({r.current_count}/{r.capacity})
              </option>
            ))}
          </select>

          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputClass}>
            <option value="APPROVED">Đang lưu trú (Đã duyệt)</option>
            <option value="ACTIVE">Đang lưu trú + Chờ duyệt</option>
            <option value="CHECKED_OUT">Đã trả phòng</option>
            <option value="ALL">Tất cả trạng thái</option>
          </select>

          <select value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)} className={inputClass}>
            <option value="ALL">Tất cả giới tính</option>
            <option value="MALE">Nam</option>
            <option value="FEMALE">Nữ</option>
          </select>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="bento-card flex items-center justify-center rounded-3xl p-16 text-base font-semibold text-stone-500">
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-[#c8102e]" /> Đang tải danh sách sinh viên...
        </div>
      ) : students.length === 0 ? (
        <div className="bento-card rounded-3xl p-16 text-center text-stone-500">
          <Users className="mx-auto mb-3 h-10 w-10 text-stone-300" />
          <p className="text-base font-bold text-[#111114]">Không có sinh viên nào phù hợp bộ lọc</p>
          <p className="mt-1 text-sm">Thử đổi trạng thái sang &quot;Đang lưu trú + Chờ duyệt&quot; hoặc chọn tòa nhà khác.</p>
        </div>
      ) : viewMode === "GROUPED" ? (
        <div className="space-y-6">
          {groupedByBuilding.map((bg) => (
            <section key={bg.building.id} className="space-y-3.5">
              {/* Building Header */}
              <div className="flex items-center justify-between rounded-2xl bg-[#111114] px-5 py-3.5 text-white">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#c8102e]">
                    <Building2 className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold leading-tight">
                      {bg.building.name} <span className="font-mono text-white/60">({bg.building.code})</span>
                    </h2>
                    <p className="text-xs font-semibold text-white/60">
                      {bg.roomList.length} phòng đang có sinh viên · {bg.totalStudents} sinh viên
                    </p>
                  </div>
                </div>
              </div>

              {/* Rooms Grid */}
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {bg.roomList.map(({ room, students: roomStudents }) => {
                  const pct = room.capacity > 0 ? Math.min(100, Math.round((room.current_count / room.capacity) * 100)) : 0;
                  return (
                    <div key={room.id} className="bento-card overflow-hidden rounded-3xl flex flex-col">
                      {/* Room Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/8 bg-[#f6f5f2] px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#c8102e] px-3 py-1 font-mono text-base font-extrabold text-white">
                            <DoorOpen className="h-4 w-4" />
                            {room.room_code}
                          </span>
                          <span className="text-xs font-bold text-stone-500">Tầng {room.floor}</span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                              room.gender_type === "MALE"
                                ? "bg-blue-100 text-blue-800"
                                : room.gender_type === "FEMALE"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-stone-200 text-stone-700"
                            }`}
                          >
                            {room.gender_type === "MALE" ? "Nam" : room.gender_type === "FEMALE" ? "Nữ" : "Trống"}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-stone-600">
                            {room.current_count}/{room.capacity} chỗ ({pct}%)
                          </span>
                          <button
                            type="button"
                            onClick={() => openWholeRoomTransfer(room.id, room.building_id)}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#111114] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#c8102e] transition"
                            title="Chuyển toàn bộ sinh viên phòng này sang phòng khác"
                          >
                            <ArrowRightLeft className="h-3.5 w-3.5" />
                            Chuyển cả phòng
                          </button>
                        </div>
                      </div>

                      {/* Students inside Room */}
                      <ul className="divide-y divide-black/6 p-2">
                        {roomStudents.map((st) => {
                          const badge = STATUS_BADGE[st.status] ?? { label: st.status, cls: "bg-stone-100 text-stone-700" };
                          return (
                            <li
                              key={st.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-3 hover:bg-[#f6f5f2]/70 transition"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="font-extrabold text-[#111114] truncate">{st.full_name}</p>
                                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${badge.cls}`}>
                                    {badge.label}
                                  </span>
                                </div>
                                <p className="mt-0.5 font-mono text-xs font-semibold text-stone-500">
                                  {st.student_code} · {st.gender === "MALE" ? "Nam" : "Nữ"} · NS: {st.dob}
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5">
                                {(st.status === "APPROVED" || st.status === "PENDING") && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTransferStudent(st);
                                      setIndTargetBuildingId("ALL");
                                      setIndTargetRoomId("");
                                      setIndOverride(false);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-xl border border-black/12 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#111114] hover:bg-[#111114] hover:text-white transition"
                                    title="Chuyển sinh viên này sang phòng khác"
                                  >
                                    <ArrowRightLeft className="h-3.5 w-3.5" /> Chuyển
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openEditModal(st)}
                                  className="rounded-xl border border-black/12 bg-white p-1.5 text-stone-600 hover:bg-stone-100"
                                  title="Sửa thông tin sinh viên"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <Link
                                  href={`/admin/contracts?create_for=${st.id}`}
                                  className="rounded-xl border border-black/12 bg-white p-1.5 text-[#c8102e] hover:bg-red-50"
                                  title="Tạo / Xem hợp đồng"
                                >
                                  <FileSignature className="h-3.5 w-3.5" />
                                </Link>
                                {(st.status === "APPROVED" || st.status === "PENDING") && (
                                  <button
                                    type="button"
                                    onClick={() => handleCheckout(st)}
                                    className="rounded-xl border border-black/12 bg-white p-1.5 text-stone-500 hover:bg-red-50 hover:text-red-700"
                                    title="Trả phòng / Thanh lý"
                                  >
                                    <LogOut className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        /* Table View */
        <div className="bento-card overflow-x-auto rounded-3xl">
          <table className="w-full text-left text-[15px]">
            <thead className="border-b border-black/10 bg-[#111114] text-xs font-extrabold uppercase tracking-wider text-white">
              <tr>
                <th className="px-4 py-4">MSSV / Họ tên</th>
                <th className="px-4 py-4">Giới tính / Ngày sinh</th>
                <th className="px-4 py-4">Tòa nhà / Phòng</th>
                <th className="px-4 py-4">Đợt</th>
                <th className="px-4 py-4">Trạng thái</th>
                <th className="px-4 py-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/6">
              {students.map((st) => {
                const badge = STATUS_BADGE[st.status] ?? { label: st.status, cls: "bg-stone-100 text-stone-700" };
                return (
                  <tr key={st.id} className="hover:bg-[#f6f5f2]/70 transition">
                    <td className="px-4 py-3.5">
                      <p className="font-extrabold text-[#111114]">{st.full_name}</p>
                      <p className="font-mono text-xs font-semibold text-stone-500">{st.student_code}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold">{st.gender === "MALE" ? "Nam" : "Nữ"}</p>
                      <p className="font-mono text-xs text-stone-500">{st.dob}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono font-extrabold text-[#c8102e]">{st.rooms.room_code}</span>
                      <p className="text-xs font-semibold text-stone-500">
                        {st.rooms.buildings.name} · Tầng {st.rooms.floor}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-sm font-medium text-stone-600">{st.registration_waves.name}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-extrabold ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1.5">
                      {(st.status === "APPROVED" || st.status === "PENDING") && (
                        <button
                          type="button"
                          onClick={() => {
                            setTransferStudent(st);
                            setIndTargetBuildingId("ALL");
                            setIndTargetRoomId("");
                            setIndOverride(false);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#111114] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#c8102e]"
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5" /> Chuyển phòng
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(st)}
                        className="rounded-xl border border-black/12 bg-white px-3 py-1.5 text-xs font-bold text-[#111114] hover:bg-stone-100"
                      >
                        Sửa
                      </button>
                      <Link
                        href={`/admin/contracts?create_for=${st.id}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-extrabold text-[#c8102e] hover:bg-red-100"
                      >
                        Hợp đồng
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal 1: Individual Transfer */}
      {transferStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleIndividualTransfer}
            className="animate-fade-up w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="obsidian-mesh flex items-center justify-between px-6 py-4 text-white">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-white/60">Chuyển phòng cá nhân</p>
                <h3 className="text-lg font-extrabold">{transferStudent.full_name}</h3>
              </div>
              <button type="button" onClick={() => setTransferStudent(null)} className="rounded-xl bg-white/10 p-1.5">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="rounded-2xl bg-[#f6f5f2] p-3.5 text-sm">
                <p>
                  <span className="text-stone-500">MSSV:</span>{" "}
                  <strong className="font-mono">{transferStudent.student_code}</strong> ({transferStudent.gender === "MALE" ? "Nam" : "Nữ"})
                </p>
                <p className="mt-1">
                  <span className="text-stone-500">Phòng hiện tại:</span>{" "}
                  <strong className="font-mono text-[#c8102e]">{transferStudent.rooms.room_code}</strong> —{" "}
                  {transferStudent.rooms.buildings.name}
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-extrabold uppercase text-stone-500">Lọc tòa nhà đích</label>
                <select
                  value={indTargetBuildingId}
                  onChange={(e) => {
                    setIndTargetBuildingId(e.target.value);
                    setIndTargetRoomId("");
                  }}
                  className={inputClass}
                >
                  <option value="ALL">Tất cả tòa nhà</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-extrabold uppercase text-stone-500">Chọn phòng đích</label>
                <select required value={indTargetRoomId} onChange={(e) => setIndTargetRoomId(e.target.value)} className={inputClass}>
                  <option value="">-- Chọn phòng chuyển tới --</option>
                  {filteredIndDstRooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      [{buildingCodeMap.get(r.building_id) ?? ""}] {r.room_code} ({r.current_count}/{r.capacity} chỗ ·{" "}
                      {r.gender_type === "MALE" ? "Nam" : r.gender_type === "FEMALE" ? "Nữ" : "Trống"})
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2.5 text-sm font-bold text-amber-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={indOverride}
                  onChange={(e) => setIndOverride(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#c8102e]"
                />
                Cho phép vượt sức chứa / ghi đè giới tính
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#c8102e] text-[15px] font-extrabold text-white shadow-md hover:bg-[#a50d26] disabled:opacity-60 transition"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Xác nhận chuyển phòng
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: Whole-Room Transfer */}
      {showWholeRoomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleWholeRoomTransfer}
            className="animate-fade-up w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="obsidian-mesh flex items-center justify-between px-6 py-4 text-white">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-white/60">Di chuyển tập thể</p>
                <h3 className="text-lg font-extrabold">Chuyển Cả Phòng sang Phòng Khác</h3>
              </div>
              <button type="button" onClick={() => setShowWholeRoomModal(false)} className="rounded-xl bg-white/10 p-1.5">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Source Room */}
              <div className="rounded-2xl border border-black/10 bg-[#f6f5f2] p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#c8102e]">1. Chọn phòng nguồn (chuyển đi)</p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <select
                    value={srcBuildingId}
                    onChange={(e) => {
                      setSrcBuildingId(e.target.value);
                      setSrcRoomId("");
                    }}
                    className={inputClass + " bg-white"}
                  >
                    <option value="ALL">Tất cả tòa</option>
                    {buildings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.code})
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    value={srcRoomId}
                    onChange={(e) => setSrcRoomId(e.target.value)}
                    className={inputClass + " bg-white"}
                  >
                    <option value="">-- Chọn phòng nguồn --</option>
                    {filteredSrcRooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.room_code} ({r.current_count}/{r.capacity} SV ·{" "}
                        {r.gender_type === "MALE" ? "Nam" : r.gender_type === "FEMALE" ? "Nữ" : "Trống"})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Target Room */}
              <div className="rounded-2xl border border-black/10 bg-[#f6f5f2] p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">2. Chọn phòng đích (chuyển tới)</p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <select
                    value={dstBuildingId}
                    onChange={(e) => {
                      setDstBuildingId(e.target.value);
                      setDstRoomId("");
                    }}
                    className={inputClass + " bg-white"}
                  >
                    <option value="ALL">Tất cả tòa</option>
                    {buildings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.code})
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    value={dstRoomId}
                    onChange={(e) => setDstRoomId(e.target.value)}
                    className={inputClass + " bg-white"}
                  >
                    <option value="">-- Chọn phòng đích --</option>
                    {filteredDstRooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        [{buildingCodeMap.get(r.building_id) ?? ""}] {r.room_code} (còn {Math.max(r.capacity - r.current_count, 0)}/{r.capacity} chỗ ·{" "}
                        {r.gender_type === "MALE" ? "Nam" : r.gender_type === "FEMALE" ? "Nữ" : "Trống"})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedSrcRoomObj && selectedDstRoomObj && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
                  Chuyển toàn bộ SV từ <strong>{selectedSrcRoomObj.room_code}</strong> ({selectedSrcRoomObj.current_count} người) →{" "}
                  <strong>{selectedDstRoomObj.room_code}</strong> (còn{" "}
                  {Math.max(selectedDstRoomObj.capacity - selectedDstRoomObj.current_count, 0)} chỗ trống).
                </div>
              )}

              <div className="space-y-2">
                <label className="flex items-center gap-2.5 text-sm font-semibold text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includePending}
                    onChange={(e) => setIncludePending(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#c8102e]"
                  />
                  Chuyển kèm cả sinh viên đang ở trạng thái Chờ duyệt (PENDING)
                </label>

                <label className="flex items-center gap-2.5 text-sm font-bold text-amber-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wholeOverride}
                    onChange={(e) => setWholeOverride(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#c8102e]"
                  />
                  Cho phép vượt sức chứa / ghi đè giới tính (Admin Override)
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting || !srcRoomId || !dstRoomId}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#c8102e] text-[15px] font-extrabold text-white shadow-md hover:bg-[#a50d26] disabled:opacity-60 transition"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Xác nhận chuyển cả phòng
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 3: Edit Student Info */}
      {editStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveEdit}
            className="animate-fade-up w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="obsidian-mesh flex items-center justify-between px-6 py-4 text-white">
              <h3 className="text-lg font-extrabold">Cập nhật hồ sơ sinh viên</h3>
              <button type="button" onClick={() => setEditStudent(null)} className="rounded-xl bg-white/10 p-1.5">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-6 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Họ và tên</label>
                <input required value={editName} onChange={(e) => setEditName(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Mã sinh viên</label>
                <input
                  required
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  className={inputClass + " font-mono uppercase"}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Giới tính</label>
                  <select value={editGender} onChange={(e) => setEditGender(e.target.value as Gender)} className={inputClass}>
                    <option value="MALE">Nam</option>
                    <option value="FEMALE">Nữ</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Ngày sinh</label>
                  <input type="date" required value={editDob} onChange={(e) => setEditDob(e.target.value)} className={inputClass} />
                </div>
              </div>

              {dynamicFields.length > 0 && (
                <div className="border-t border-black/10 pt-3 space-y-2.5">
                  <p className="text-xs font-extrabold uppercase text-stone-400">Thông tin bổ sung</p>
                  {dynamicFields.map((f) => (
                    <div key={f.id}>
                      <label className="mb-1 block text-xs font-bold text-stone-600">{f.label}</label>
                      <input
                        value={editExtra[f.id] ?? editExtra[f.label] ?? ""}
                        onChange={(e) => setEditExtra((prev) => ({ ...prev, [f.id]: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                  ))}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#c8102e] text-[15px] font-extrabold text-white shadow-md hover:bg-[#a50d26] disabled:opacity-60 transition"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Lưu thay đổi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
