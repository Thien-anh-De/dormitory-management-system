"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownUp,
  ArrowRightLeft,
  Check,
  Download,
  FileSpreadsheet,
  LogOut,
  Plus,
  Search,
  X,
} from "lucide-react";
import type { Building, DynamicField, Gender, PublicRoom } from "@/lib/types";
import { ExcelImportModal } from "@/components/admin/ExcelImportModal";
import {
  exportFullBackupWorkbook,
  exportPoliceTemporaryResidence,
  exportStudentsByRoom,
  type ExportRegistrationRow,
} from "@/lib/excel-export";
import {
  ADMIN_BTN_APPROVE_CLS,
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_BTN_SECONDARY_CLS,
  ADMIN_INPUT_CLS,
  REG_STATUS_META,
  type RegSemanticKey,
} from "@/lib/admin-ui";
import { formatBuildingName } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface Wave {
  id: string;
  name: string;
  is_active: boolean;
}

interface RegistrationItem extends ExportRegistrationRow {
  reject_reason?: string | null;
}

const STATUS_TABS = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chờ duyệt" },
  { key: "APPROVED", label: "Đã duyệt" },
  { key: "REJECTED", label: "Từ chối" },
  { key: "CHECKED_OUT", label: "Đã trả phòng" },
] as const;

export default function AdminRegistrationsPage() {
  const [regs, setRegs] = useState<RegistrationItem[]>([]);
  const [dynamicFields, setDynamicFields] = useState<DynamicField[]>([]);
  const [waves, setWaves] = useState<Wave[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  // Filters & sorting
  const [waveFilter, setWaveFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [buildingFilter, setBuildingFilter] = useState("ALL");
  const [searchQ, setSearchQ] = useState("");
  const [sortOrder, setSortOrder] = useState<"NEWEST" | "OLDEST">("NEWEST");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Split Inbox active item & inline reject panel
  const [activeRegId, setActiveRegId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectInputFocused, setRejectInputFocused] = useState(false);
  const rejectRef = useRef<HTMLInputElement | null>(null);
  const activeItemRef = useRef<HTMLDivElement | null>(null);

  // Modals
  const [showImport, setShowImport] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [transferReg, setTransferReg] = useState<RegistrationItem | null>(null);

  // Manual form
  const [mWaveId, setMWaveId] = useState("");
  const [mRoomId, setMRoomId] = useState("");
  const [mCode, setMCode] = useState("");
  const [mName, setMName] = useState("");
  const [mGender, setMGender] = useState<Gender>("MALE");
  const [mDob, setMDob] = useState("");
  const [mOverride, setMOverride] = useState(false);

  // Transfer form
  const [tRoomId, setTRoomId] = useState("");
  const [tOverride, setTOverride] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setActionError(null);
    const params = new URLSearchParams({
      wave_id: waveFilter,
      status: statusFilter,
      building_id: buildingFilter,
      gender: "ALL",
      q: searchQ,
    });

    const [regRes, roomRes, waveRes] = await Promise.all([
      fetch(`/api/admin/registrations?${params.toString()}`),
      fetch("/api/admin/rooms"),
      fetch("/api/admin/waves"),
    ]);

    if (regRes.ok) {
      const rj = await regRes.json();
      setRegs(rj.registrations ?? []);
      setDynamicFields(rj.dynamic_fields ?? []);
    }
    if (roomRes.ok) {
      const rmj = await roomRes.json();
      setBuildings(rmj.buildings ?? []);
      setRooms(rmj.rooms ?? []);
      if (!mRoomId && rmj.rooms?.[0]) setMRoomId(rmj.rooms[0].id);
    }
    if (waveRes.ok) {
      const wj = await waveRes.json();
      setWaves(wj.waves ?? []);
      if (!mWaveId && wj.waves?.[0]) setMWaveId(wj.waves[0].id);
    }
    setLoading(false);
  }, [waveFilter, statusFilter, buildingFilter, searchQ, mRoomId, mWaveId]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      wave_id: waveFilter,
      status: statusFilter,
      building_id: buildingFilter,
      gender: "ALL",
      q: searchQ,
    });

    Promise.all([
      fetch(`/api/admin/registrations?${params.toString()}`),
      fetch("/api/admin/rooms"),
      fetch("/api/admin/waves"),
    ])
      .then(async ([regRes, roomRes, waveRes]) => {
        if (!active) return;
        if (regRes.ok) {
          const rj = await regRes.json();
          if (active) {
            setRegs(rj.registrations ?? []);
            setDynamicFields(rj.dynamic_fields ?? []);
          }
        }
        if (roomRes.ok) {
          const rmj = await roomRes.json();
          if (active) {
            setBuildings(rmj.buildings ?? []);
            setRooms(rmj.rooms ?? []);
            setMRoomId(prev => prev || rmj.rooms?.[0]?.id || "");
          }
        }
        if (waveRes.ok) {
          const wj = await waveRes.json();
          if (active) {
            setWaves(wj.waves ?? []);
            setMWaveId(prev => prev || wj.waves?.[0]?.id || "");
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [waveFilter, statusFilter, buildingFilter, searchQ]);

  const sortedRegs = useMemo(() => {
    const copy = [...regs];
    copy.sort((a, b) => {
      const ta = new Date(a.created_at).getTime();
      const tb = new Date(b.created_at).getTime();
      return sortOrder === "NEWEST" ? tb - ta : ta - tb;
    });
    return copy;
  }, [regs, sortOrder]);

  const activeIndex = useMemo(() => {
    if (sortedRegs.length === 0) return -1;
    if (!activeRegId) return 0;
    const idx = sortedRegs.findIndex(r => r.id === activeRegId);
    return idx === -1 ? 0 : idx;
  }, [sortedRegs, activeRegId]);

  const activeReg = activeIndex >= 0 ? sortedRegs[activeIndex] : null;

  // Reset inline reject reason when switching registration
  useEffect(() => {
    setRejectReason(activeReg?.reject_reason ?? "");
    setActionError(null);
  }, [activeReg?.id, activeReg?.reject_reason]);

  // Keyboard shortcuts: ArrowUp/ArrowDown or J/K to move through queue
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }
      if (showManual || showImport || transferReg || sortedRegs.length === 0) return;

      if (e.key === "ArrowDown" || e.key.toLowerCase() === "j") {
        e.preventDefault();
        const nextIdx = Math.min(sortedRegs.length - 1, activeIndex + 1);
        setActiveRegId(sortedRegs[nextIdx].id);
        activeItemRef.current?.scrollIntoView({ block: "nearest" });
      } else if (e.key === "ArrowUp" || e.key.toLowerCase() === "k") {
        e.preventDefault();
        const prevIdx = Math.max(0, activeIndex - 1);
        setActiveRegId(sortedRegs[prevIdx].id);
        activeItemRef.current?.scrollIntoView({ block: "nearest" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sortedRegs, activeIndex, showManual, showImport, transferReg]);

  async function updateStatus(ids: string[], status: string, reason?: string) {
    setActionError(null);
    const res = await fetch("/api/admin/registrations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_STATUS", ids, status, reason }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setActionError(j.error ?? "Không thể cập nhật trạng thái đơn. Thử tải lại trang.");
      return;
    }
    setSelectedIds(new Set());
    await loadAll();
  }

  async function handleRejectActive() {
    if (!activeReg) return;
    if (!rejectReason.trim()) {
      setActionError("Nhập lý do từ chối đơn trước khi bấm Từ chối đơn.");
      rejectRef.current?.focus();
      return;
    }
    await updateStatus([activeReg.id], "REJECTED", rejectReason.trim());
  }

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (mOverride && !confirm("Xác nhận xếp sinh viên vượt sức chứa / ghi đè?")) return;
    const res = await fetch("/api/admin/registrations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        wave_id: mWaveId,
        room_id: mRoomId,
        student_code: mCode,
        full_name: mName,
        gender: mGender,
        dob: mDob,
        allow_override: mOverride,
      }),
    });
    const j = await res.json();
    if (!res.ok || j.success === false) {
      setActionError(j.error ?? "Không thể thêm sinh viên. Kiểm tra lại mã SV và phòng.");
      return;
    }
    setShowManual(false);
    setMCode("");
    setMName("");
    await loadAll();
  }

  async function handleTransferSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!transferReg || !tRoomId) return;
    const dst = rooms.find(r => r.id === tRoomId);
    if (dst && dst.gender_type !== "EMPTY" && dst.gender_type !== transferReg.gender) {
      if (
        !confirm(
          `Chuyển SV ${transferReg.gender === "MALE" ? "Nam" : "Nữ"} sang phòng ${dst.room_code} (${
            dst.gender_type === "MALE" ? "Nam" : "Nữ"
          }). Xác nhận?`
        )
      ) {
        return;
      }
    }

    const res = await fetch("/api/admin/registrations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "TRANSFER",
        reg_id: transferReg.id,
        target_room_id: tRoomId,
        allow_override: tOverride,
      }),
    });
    const j = await res.json();
    if (!res.ok || j.success === false) {
      setActionError(j.error ?? "Không thể chuyển phòng. Kiểm tra sức chứa phòng đích.");
      return;
    }
    setTransferReg(null);
    await loadAll();
  }

  async function handleFullBackup() {
    const res = await fetch("/api/admin/export-backup");
    if (!res.ok) return;
    const data = await res.json();
    exportFullBackupWorkbook(data);
  }

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const getStepNumber = (status: string) => {
    if (status === "PENDING") return 2;
    return 3;
  };

  return (
    <div className="space-y-3">
      {/* Compact Toolbar */}
      <div className="arch-panel px-4 py-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Status tabs */}
          <div role="tablist" aria-label="Lọc trạng thái đơn" className="flex flex-wrap items-center gap-1">
            {STATUS_TABS.map(tab => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.key)}
                  className={cn(
                    "h-8 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors",
                    active
                      ? "bg-[#14191F] text-white"
                      : "text-[#5C6672] hover:bg-[#F4F5F7] hover:text-[#14191F]"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Primary actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setShowManual(true)} className={ADMIN_BTN_PRIMARY_CLS}>
              <Plus className="h-4 w-4" />
              <span>Thêm SV thủ công</span>
            </button>
            <button type="button" onClick={() => setShowImport(true)} className={ADMIN_BTN_SECONDARY_CLS}>
              <FileSpreadsheet className="h-4 w-4" />
              <span>Nhập Excel</span>
            </button>
            <button
              type="button"
              onClick={() => exportStudentsByRoom(regs, dynamicFields)}
              className={ADMIN_BTN_SECONDARY_CLS}
            >
              <Download className="h-4 w-4" />
              <span>Xuất phòng</span>
            </button>
            <button
              type="button"
              onClick={() => exportPoliceTemporaryResidence(regs, dynamicFields)}
              className={ADMIN_BTN_SECONDARY_CLS}
            >
              <span>Xuất tạm trú</span>
            </button>
            <button type="button" onClick={handleFullBackup} className={ADMIN_BTN_SECONDARY_CLS}>
              <span>Sao lưu</span>
            </button>
          </div>
        </div>

        {/* Filter & sort strip */}
        <div className="grid grid-cols-1 gap-2 border-t border-[#E2E6EC] pt-2.5 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64707D]" />
            <input
              type="text"
              value={searchQ}
              onChange={e => setSearchQ(e.target.value)}
              placeholder="Tìm tên sinh viên, mã SV hoặc mã phòng..."
              className="h-9 w-full rounded-md border border-[#CBD2DC] bg-[#FAFAFA] pl-9 pr-3 text-sm text-[#14191F] focus:border-[#B8142C] focus:bg-white focus:outline-none"
            />
          </div>
          <select
            aria-label="Lọc theo đợt đăng ký"
            value={waveFilter}
            onChange={e => setWaveFilter(e.target.value)}
            className="h-9 rounded-md border border-[#CBD2DC] bg-white px-2.5 text-sm text-[#14191F] focus:border-[#B8142C] focus:outline-none md:col-span-3"
          >
            <option value="ALL">Tất cả đợt đăng ký</option>
            {waves.map(w => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
          <select
            aria-label="Lọc theo tòa nhà"
            value={buildingFilter}
            onChange={e => setBuildingFilter(e.target.value)}
            className="h-9 rounded-md border border-[#CBD2DC] bg-white px-2.5 text-sm text-[#14191F] focus:border-[#B8142C] focus:outline-none md:col-span-2"
          >
            <option value="ALL">Tất cả tòa</option>
            {buildings.map(b => (
              <option key={b.id} value={b.id}>
                {formatBuildingName(b.name)}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setSortOrder(o => (o === "NEWEST" ? "OLDEST" : "NEWEST"))}
            className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-[#CBD2DC] bg-white px-2.5 text-sm font-medium text-[#14191F] hover:border-[#14191F] md:col-span-2"
          >
            <ArrowDownUp className="h-3.5 w-3.5 text-[#5C6672]" />
            <span>{sortOrder === "NEWEST" ? "Mới nhất" : "Cũ nhất"}</span>
          </button>
        </div>

        {/* Bulk approve bar */}
        {selectedIds.size > 0 && (
          <div className="-mx-4 -mb-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E6EC] bg-[#FDF2F4] px-4 py-2">
            <span className="text-sm font-semibold text-[#14191F] tabular-nums">
              Đã chọn {selectedIds.size} đơn
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateStatus(Array.from(selectedIds), "APPROVED")}
                className={ADMIN_BTN_APPROVE_CLS}
              >
                <Check className="h-3.5 w-3.5" />
                <span>Duyệt hàng loạt</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className={ADMIN_BTN_SECONDARY_CLS}
              >
                Bỏ chọn
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── SPLIT INBOX ── */}
      {loading ? (
        <div className="skeleton h-[560px] rounded-md" />
      ) : sortedRegs.length === 0 ? (
        <div className="border border-dashed border-[#CBD2DC] bg-white px-6 py-14 text-center">
          <p className="font-display text-lg font-bold text-[#14191F]">
            Không có đơn đăng ký nào khớp bộ lọc
          </p>
          <p className="mt-1.5 text-sm text-[#5C6672]">
            Chuyển về thẻ Tất cả hoặc xóa từ khóa tìm kiếm để xem toàn bộ danh sách đơn.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter("ALL");
              setBuildingFilter("ALL");
              setWaveFilter("ALL");
              setSearchQ("");
            }}
            className={cn(ADMIN_BTN_SECONDARY_CLS, "mt-4")}
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="arch-panel grid grid-cols-1 lg:grid-cols-12 lg:min-h-[600px]">
          {/* Left Column: Queue */}
          <div className="flex flex-col border-b border-[#CBD2DC] lg:col-span-5 lg:border-b-0 lg:border-r">
            <div className="flex items-center justify-between border-b border-[#E2E6EC] bg-[#FAFAFA] px-4 py-2 text-xs text-[#5C6672]">
              <span className="font-medium tabular-nums">{sortedRegs.length} đơn trong danh sách</span>
              <span className="hidden sm:inline">Phím ↑↓ hoặc J/K để chuyển đơn</span>
            </div>

            <div className="divide-y divide-[#E2E6EC] lg:max-h-[660px] lg:overflow-y-auto">
              {sortedRegs.map(r => {
                const st = REG_STATUS_META[r.status as RegSemanticKey] ?? {
                  label: r.status,
                  shortLabel: r.status,
                  badge: "border-[#CBD2DC] bg-[#F1F3F5] text-[#475569]",
                  dot: "bg-[#64748B]",
                };
                const isActive = activeReg?.id === r.id;
                return (
                  <div
                    key={r.id}
                    ref={isActive ? activeItemRef : null}
                    onClick={() => setActiveRegId(r.id)}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors",
                      isActive
                        ? "border-l-[3px] border-l-[#B8142C] bg-[#FDF2F4]/60"
                        : "border-l-[3px] border-l-transparent hover:bg-[#FAFAFA]"
                    )}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Chọn đơn của ${r.full_name}`}
                      checked={selectedIds.has(r.id)}
                      onClick={e => e.stopPropagation()}
                      onChange={() => toggleSelect(r.id)}
                      className="mt-1 h-4 w-4 rounded border-[#CBD2DC] accent-[#B8142C]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-[#14191F]">
                          {r.full_name}
                        </p>
                        <span
                          className={cn(
                            "shrink-0 whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] font-semibold",
                            st.badge
                          )}
                        >
                          {st.label}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-[#5C6672] tabular-nums">
                        <span className="truncate">
                          {r.student_code} · Phòng {r.rooms?.room_code ?? "—"} ({r.rooms?.buildings?.code ?? "—"})
                        </span>
                        <span className="shrink-0">
                          {new Date(r.created_at).toLocaleString("vi-VN", {
                            day: "2-digit",
                            month: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Detail + Always-Visible Decision Panel */}
          <div className="flex flex-col lg:col-span-7">
            {activeReg && (
              <>
                <div className="flex-1 space-y-5 p-5 lg:p-6">
                  {/* Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E6EC] pb-4">
                    <div>
                      <p className="text-xs text-[#5C6672] tabular-nums">
                        Mã đơn {activeReg.id.slice(0, 10).toUpperCase()} ·{" "}
                        {activeReg.registration_waves?.name ?? "—"}
                      </p>
                      <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#14191F]">
                        {activeReg.full_name}
                      </h2>
                    </div>
                    <span
                      className={cn(
                        "rounded border px-2.5 py-1 text-xs font-semibold",
                        REG_STATUS_META[activeReg.status as RegSemanticKey]?.badge ??
                          "border-[#CBD2DC] bg-[#F1F3F5] text-[#475569]"
                      )}
                    >
                      {REG_STATUS_META[activeReg.status as RegSemanticKey]?.label ?? activeReg.status}
                    </span>
                  </div>

                  {/* Stepped Progress (real sequence 1 -> 2 -> 3) */}
                  <ol aria-label="Tiến trình xử lý đơn" className="grid grid-cols-3 gap-2">
                    {[
                      { num: 1, label: "Đã nộp đơn", active: true },
                      { num: 2, label: "Đang xét duyệt", active: getStepNumber(activeReg.status) >= 2 },
                      {
                        num: 3,
                        label:
                          activeReg.status === "REJECTED"
                            ? "Không duyệt"
                            : activeReg.status === "CHECKED_OUT"
                            ? "Đã trả phòng"
                            : "Đã xếp phòng",
                        active: getStepNumber(activeReg.status) >= 3,
                      },
                    ].map(step => (
                      <li
                        key={step.num}
                        className={cn(
                          "flex items-center gap-2 border px-3 py-2 text-xs font-medium",
                          step.active
                            ? "border-[#14191F] bg-[#FAFAFA] text-[#14191F]"
                            : "border-[#E2E6EC] bg-white text-[#64707D]"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums",
                            step.active
                              ? activeReg.status === "REJECTED" && step.num === 3
                                ? "bg-[#B8142C] text-white"
                                : step.num === 3 && activeReg.status === "APPROVED"
                                ? "bg-[#166534] text-white"
                                : "bg-[#14191F] text-white"
                              : "border border-[#CBD2DC] text-[#64707D]"
                          )}
                        >
                          {step.num}
                        </span>
                        <span className="truncate">{step.label}</span>
                      </li>
                    ))}
                  </ol>

                  {/* Student & Room Grid */}
                  <dl className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-[#E2E6EC] pt-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-[#5C6672]">Mã sinh viên</dt>
                      <dd className="mt-0.5 font-semibold text-[#14191F] tabular-nums">
                        {activeReg.student_code}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5C6672]">Giới tính / Ngày sinh</dt>
                      <dd className="mt-0.5 font-semibold text-[#14191F] tabular-nums">
                        {activeReg.gender === "MALE" ? "Nam" : "Nữ"} · {activeReg.dob || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5C6672]">Phòng & Tòa nhà</dt>
                      <dd className="mt-0.5 font-display text-base font-bold text-[#14191F] tabular-nums">
                        Phòng {activeReg.rooms?.room_code ?? "—"} ·{" "}
                        {activeReg.rooms?.buildings?.name
                          ? formatBuildingName(activeReg.rooms.buildings.name)
                          : "—"}
                        {activeReg.rooms?.floor ? ` (Tầng ${activeReg.rooms.floor})` : ""}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5C6672]">Giường sinh viên đã chọn</dt>
                      <dd className="mt-0.5 font-semibold text-[#B8142C]">
                        {activeReg.extra_data?.preferred_bed
                          ? String(activeReg.extra_data.preferred_bed)
                          : "Chưa chọn vị trí cụ thể"}
                      </dd>
                    </div>

                    {dynamicFields.map(f => {
                      const val = activeReg.extra_data?.[f.id];
                      return (
                        <div key={f.id}>
                          <dt className="text-xs text-[#5C6672]">{f.label}</dt>
                          <dd className="mt-0.5 font-medium text-[#14191F]">
                            {typeof val === "boolean" ? (val ? "Có" : "Không") : String(val ?? "—")}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>

                  {activeReg.status === "APPROVED" && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E6EC] pt-4">
                      <button
                        type="button"
                        onClick={() => {
                          setTransferReg(activeReg);
                          setTRoomId(rooms[0]?.id ?? "");
                          setTOverride(false);
                        }}
                        className={ADMIN_BTN_SECONDARY_CLS}
                      >
                        <ArrowRightLeft className="h-4 w-4" />
                        <span>Chuyển phòng</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Xác nhận trả phòng cho ${activeReg.full_name}?`)) {
                            updateStatus([activeReg.id], "CHECKED_OUT");
                          }
                        }}
                        className={ADMIN_BTN_SECONDARY_CLS}
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Trả phòng</span>
                      </button>
                    </div>
                  )}

                  {activeReg.reject_reason && activeReg.status === "REJECTED" && (
                    <div className="border-l-2 border-[#B8142C] bg-[#FDF2F4] px-4 py-2.5 text-sm text-[#14191F]">
                      <strong className="font-semibold text-[#B8142C]">Lý do từ chối đã lưu: </strong>
                      {activeReg.reject_reason}
                    </div>
                  )}
                </div>

                {/* Sticky Decision Bar — Approve + Reject + Inline Reason Always Visible */}
                <div className="border-t border-[#CBD2DC] bg-[#FAFAFA] p-4 space-y-3">
                  {actionError && (
                    <p className="text-xs font-semibold text-[#B8142C]">{actionError}</p>
                  )}

                  <div className="grid grid-cols-1 gap-2.5 xl:grid-cols-12 xl:items-end">
                    <div className="xl:col-span-6">
                      <label
                        htmlFor="inline-reject-reason"
                        className="mb-1 block text-xs font-medium text-[#5C6672]"
                      >
                        Lý do từ chối (bắt buộc khi từ chối đơn)
                      </label>
                      <input
                        ref={rejectRef}
                        id="inline-reject-reason"
                        type="text"
                        value={rejectReason}
                        onFocus={() => setRejectInputFocused(true)}
                        onBlur={() => setRejectInputFocused(false)}
                        onChange={e => setRejectReason(e.target.value)}
                        placeholder="VD: Sai giới tính phòng hoặc thiếu giấy tờ..."
                        className={cn(
                          ADMIN_INPUT_CLS,
                          rejectInputFocused && "border-[#B8142C]"
                        )}
                      />
                    </div>

                    <div className="flex items-center gap-2 xl:col-span-6">
                      <button
                        type="button"
                        disabled={activeReg.status === "APPROVED"}
                        onClick={() => updateStatus([activeReg.id], "APPROVED")}
                        className={cn(ADMIN_BTN_APPROVE_CLS, "h-10 flex-1 whitespace-nowrap")}
                      >
                        <Check className="h-4 w-4" />
                        <span>Duyệt đơn</span>
                      </button>
                      <button
                        type="button"
                        disabled={activeReg.status === "REJECTED"}
                        onClick={handleRejectActive}
                        className={cn(
                          "inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-[#B8142C] bg-white px-3.5 text-sm font-semibold text-[#B8142C] transition-colors hover:bg-[#B8142C] hover:text-white disabled:cursor-not-allowed disabled:border-[#CBD2DC] disabled:text-[#64707D] disabled:hover:bg-white"
                        )}
                      >
                        <X className="h-4 w-4" />
                        <span>Từ chối đơn</span>
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Manual Add Student Modal */}
      {showManual && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/50 p-4">
          <form onSubmit={handleManualSubmit} className="arch-panel w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
              <h3 className="font-display text-lg font-bold text-[#14191F]">Thêm sinh viên thủ công</h3>
              <button type="button" onClick={() => setShowManual(false)} className="text-[#5C6672] hover:text-[#14191F]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5C6672]">Đợt đăng ký</label>
                <select value={mWaveId} onChange={e => setMWaveId(e.target.value)} className={ADMIN_INPUT_CLS}>
                  {waves.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5C6672]">Phòng</label>
                <select value={mRoomId} onChange={e => setMRoomId(e.target.value)} className={ADMIN_INPUT_CLS}>
                  {rooms.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.room_code} ({r.current_count}/{r.capacity})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5C6672]">Mã sinh viên</label>
                  <input required value={mCode} onChange={e => setMCode(e.target.value)} className={ADMIN_INPUT_CLS} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5C6672]">Giới tính</label>
                  <select value={mGender} onChange={e => setMGender(e.target.value as Gender)} className={ADMIN_INPUT_CLS}>
                    <option value="MALE">Nam</option>
                    <option value="FEMALE">Nữ</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5C6672]">Họ và tên</label>
                <input required value={mName} onChange={e => setMName(e.target.value)} className={ADMIN_INPUT_CLS} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5C6672]">Ngày sinh</label>
                <input type="date" required value={mDob} onChange={e => setMDob(e.target.value)} className={ADMIN_INPUT_CLS} />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#5C6672]">
                <input type="checkbox" checked={mOverride} onChange={e => setMOverride(e.target.checked)} className="accent-[#B8142C]" />
                <span>Cho phép xếp vượt sức chứa (ghi đè)</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowManual(false)} className={ADMIN_BTN_SECONDARY_CLS}>
                Hủy
              </button>
              <button type="submit" className={ADMIN_BTN_PRIMARY_CLS}>
                Lưu sinh viên
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Transfer Room Modal */}
      {transferReg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/50 p-4">
          <form onSubmit={handleTransferSubmit} className="arch-panel w-full max-w-md p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#14191F]">
              Chuyển phòng cho {transferReg.full_name}
            </h3>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C6672]">Phòng đích</label>
              <select value={tRoomId} onChange={e => setTRoomId(e.target.value)} className={ADMIN_INPUT_CLS}>
                {rooms.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.room_code} ({r.current_count}/{r.capacity})
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#5C6672]">
              <input type="checkbox" checked={tOverride} onChange={e => setTOverride(e.target.checked)} className="accent-[#B8142C]" />
              <span>Cho phép chuyển vượt sức chứa</span>
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setTransferReg(null)} className={ADMIN_BTN_SECONDARY_CLS}>
                Hủy
              </button>
              <button type="submit" className={ADMIN_BTN_PRIMARY_CLS}>
                Xác nhận chuyển phòng
              </button>
            </div>
          </form>
        </div>
      )}

      {showImport && (
        <ExcelImportModal
          waves={waves}
          rooms={rooms}
          onClose={() => setShowImport(false)}
          onImported={() => {
            setShowImport(false);
            loadAll();
          }}
        />
      )}
    </div>
  );
}
