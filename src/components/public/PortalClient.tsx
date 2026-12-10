"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  Clock,
  Megaphone,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldOff,
  Sparkles,
  X,
} from "lucide-react";
import type { PublicRoom, PublicRoomsPayload } from "@/lib/types";
import { BuildingCutaway } from "./BuildingCutaway";
import { RoomInspectorPanel } from "./RoomInspectorPanel";
import { RegistrationModal } from "./RegistrationModal";
import { AmenityIcon } from "@/components/shared/AmenityIcon";
import { formatBuildingName, getRoomVisualStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

function formatTimeHHMMSS(iso: string) {
  return new Date(iso).toLocaleTimeString("vi-VN", { hour12: false });
}

function getCountdownParts(ms: number) {
  if (ms <= 0) return { days: 0, hrs: "00", mins: "00", secs: "00" };
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = String(Math.floor((totalSec % 86400) / 3600)).padStart(2, "0");
  const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const secs = String(totalSec % 60).padStart(2, "0");
  return { days, hrs, mins, secs };
}

export function PortalClient() {
  const [data, setData] = useState<PublicRoomsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshCooldown, setRefreshCooldown] = useState(0);
  const [nowMs, setNowMs] = useState<number>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [selectedBuilding, setSelectedBuilding] = useState<string>("ALL");
  const [genderFilter, setGenderFilter] = useState<string>("ALL");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [searchRoom, setSearchRoom] = useState("");

  const [inspectedRoomId, setInspectedRoomId] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [activeRoom, setActiveRoom] = useState<PublicRoom | null>(null);

  const fetchRooms = useCallback(async () => {
    try {
      const res = await fetch("/api/public/rooms", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed");
      setData(await res.json());
      setToastMsg(null);
    } catch {
      setToastMsg("Không thể tải danh sách phòng. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/public/rooms", { cache: "no-store" })
      .then(r => {
        if (!r.ok) throw new Error("Failed");
        return r.json();
      })
      .then(json => {
        if (active) setData(json);
      })
      .catch(() => {
        if (active) setToastMsg("Không thể tải danh sách phòng.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setNowMs(Date.now()), 0);
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      clearTimeout(t);
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (refreshCooldown <= 0) return;
    const id = setTimeout(() => setRefreshCooldown(c => c - 1), 1000);
    return () => clearTimeout(id);
  }, [refreshCooldown]);

  const handleManualRefresh = () => {
    if (refreshCooldown > 0) return;
    setRefreshCooldown(3);
    fetchRooms();
  };

  const handleRoomStale = (roomId: string, errorCode: string) => {
    setData(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        rooms: prev.rooms.map(r => {
          if (r.id !== roomId) return r;
          if (errorCode === "ROOM_FULL") return { ...r, current_count: r.capacity };
          if (errorCode === "ROOM_LOCKED") return { ...r, is_locked: true };
          return r;
        }),
      };
    });
    fetchRooms();
  };

  const portalStatus = useMemo(() => {
    if (!data) return { isOpen: false, reason: "Đang tải..." };
    const cfg = data.system_config;
    if (!data.active_wave) return { isOpen: false, reason: "Hiện chưa có đợt đăng ký nào đang mở." };
    if (!cfg.is_portal_open) return { isOpen: false, reason: "Cổng đăng ký hiện đang tạm đóng." };
    if (nowMs > 0 && cfg.open_at && nowMs < new Date(cfg.open_at).getTime()) {
      return {
        isOpen: false,
        countdownParts: getCountdownParts(new Date(cfg.open_at).getTime() - nowMs),
        reason: "Cổng đăng ký sắp mở sau",
      };
    }
    if (nowMs > 0 && cfg.close_at && nowMs > new Date(cfg.close_at).getTime()) {
      return { isOpen: false, reason: "Đã hết thời gian đăng ký cho đợt này." };
    }
    return { isOpen: true, reason: "" };
  }, [data, nowMs]);

  const buildingsMap = useMemo(() => {
    const m = new Map<string, NonNullable<typeof data>["buildings"][number]>();
    for (const b of data?.buildings ?? []) m.set(b.id, b);
    return m;
  }, [data]);

  const amenitiesMap = useMemo(() => {
    const m = new Map<string, NonNullable<typeof data>["amenities"][number]>();
    for (const a of data?.amenities ?? []) m.set(a.id, a);
    return m;
  }, [data]);

  const stats = useMemo(() => {
    if (!data) return { total: 0, availableRooms: 0, fullRooms: 0, freeBeds: 0, totalBeds: 0 };
    let availableRooms = 0;
    let fullRooms = 0;
    let freeBeds = 0;
    let totalBeds = 0;
    for (const r of data.rooms) {
      const b = buildingsMap.get(r.building_id);
      if (!r.is_locked && !b?.is_locked && r.capacity > 0) {
        totalBeds += r.capacity;
        const left = Math.max(0, r.capacity - r.current_count);
        freeBeds += left;
        if (left > 0) availableRooms++;
        else fullRooms++;
      }
    }
    return { total: data.rooms.length, availableRooms, fullRooms, freeBeds, totalBeds };
  }, [data, buildingsMap]);

  const visibleBuildings = useMemo(() => {
    const list = data?.buildings ?? [];
    if (selectedBuilding === "ALL") return list;
    return list.filter(b => b.id === selectedBuilding);
  }, [data, selectedBuilding]);

  const visibleRooms = useMemo(() => {
    if (!data) return [];
    if (selectedBuilding === "ALL") return data.rooms;
    return data.rooms.filter(r => r.building_id === selectedBuilding);
  }, [data, selectedBuilding]);

  const hasXRayFilters =
    genderFilter !== "ALL" ||
    selectedAmenities.length > 0 ||
    onlyAvailable ||
    searchRoom.trim() !== "";

  const matchedRoomIds = useMemo(() => {
    const kw = searchRoom.trim().toLowerCase();
    const set = new Set<string>();
    for (const room of visibleRooms) {
      const effGender = room.fixed_gender ?? room.gender_type;
      if (genderFilter !== "ALL" && effGender !== genderFilter) continue;
      if (onlyAvailable) {
        const b = buildingsMap.get(room.building_id);
        if (getRoomVisualStatus(room, b?.is_locked ?? false) !== "AVAILABLE") continue;
      }
      if (
        selectedAmenities.length > 0 &&
        !selectedAmenities.every(id => room.amenity_ids.includes(id))
      ) {
        continue;
      }
      if (kw && !room.room_code.toLowerCase().includes(kw)) continue;
      set.add(room.id);
    }
    return set;
  }, [visibleRooms, genderFilter, onlyAvailable, selectedAmenities, searchRoom, buildingsMap]);

  const inspectedRoom = useMemo(() => {
    if (!data) return null;
    if (inspectedRoomId) {
      const found = visibleRooms.find(r => r.id === inspectedRoomId);
      if (found) return found;
    }
    const firstMatchedAvail = visibleRooms.find(
      r =>
        matchedRoomIds.has(r.id) &&
        getRoomVisualStatus(r, buildingsMap.get(r.building_id)?.is_locked ?? false) === "AVAILABLE"
    );
    return firstMatchedAvail ?? visibleRooms.find(r => matchedRoomIds.has(r.id)) ?? visibleRooms[0] ?? null;
  }, [data, inspectedRoomId, visibleRooms, matchedRoomIds, buildingsMap]);

  const toggleAmenity = (id: string) =>
    setSelectedAmenities(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));

  const hasAnyFilter = hasXRayFilters || selectedBuilding !== "ALL";

  if (loading) {
    return (
      <div className="space-y-4 pb-20">
        <div className="skeleton h-28 rounded-2xl" />
        <div className="skeleton h-20 rounded-2xl" />
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="skeleton h-96 rounded-2xl lg:col-span-8" />
          <div className="skeleton h-96 rounded-2xl lg:col-span-4" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24">
      {/* ── EDITORIAL COMPACT HEADER ── */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide text-[#c8102e] uppercase">
                <Sparkles className="h-3 w-3" />
                {data?.active_wave?.name ?? "Chưa mở đợt"}
              </span>
              {portalStatus.isOpen ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Đang mở tiếp nhận đơn
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                  <ShieldOff className="h-3 w-3" />
                  Cổng chưa mở
                </span>
              )}

              {data?.fetched_at && (
                <span className="inline-flex items-center gap-2 text-xs text-slate-500">
                  <span>
                    Đồng bộ{" "}
                    <strong className="font-mono text-slate-800 tabular-nums">
                      {formatTimeHHMMSS(data.fetched_at)}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleManualRefresh}
                    disabled={refreshCooldown > 0}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition"
                  >
                    <RefreshCw className={cn("h-3 w-3", refreshCooldown > 0 && "animate-spin")} />
                    {refreshCooldown > 0 ? `${refreshCooldown}s` : "Làm mới"}
                  </button>
                </span>
              )}
            </div>

            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                Chọn Không Gian Nội Trú ·{" "}
                <span className="text-[#c8102e]">Ký Túc Xá HANU</span>
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                Xem mặt cắt tầng & sơ đồ giường trực tiếp, chọn phòng phù hợp và đăng ký trong 30 giây.
              </p>
            </div>
          </div>

          {/* Compact Availability Meter */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setOnlyAvailable(v => !v)}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition",
                onlyAvailable
                  ? "border-[#c8102e] bg-[#c8102e] text-white shadow-xs"
                  : "border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-300"
              )}
            >
              <div>
                <p className={cn("text-[11px] font-bold uppercase tracking-wider", onlyAvailable ? "text-red-100" : "text-slate-500")}>
                  Giường trống toàn KTX
                </p>
                <p className="font-mono text-xl font-extrabold tabular-nums leading-tight">
                  {stats.freeBeds}
                  <span className={cn("text-xs font-semibold ml-1", onlyAvailable ? "text-red-100" : "text-slate-500")}>
                    / {stats.totalBeds} ({stats.availableRooms} phòng)
                  </span>
                </p>
              </div>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-bold",
                  onlyAvailable ? "bg-white/20 text-white" : "bg-white border border-slate-200 text-slate-600"
                )}
              >
                {onlyAvailable ? "Đang lọc ✓" : "Lọc trống"}
              </span>
            </button>

            <div className="hidden sm:flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs tabular-nums">
              <div>
                <p className="font-semibold text-slate-400">Tổng phòng</p>
                <p className="font-mono text-base font-extrabold text-slate-900">{stats.total}</p>
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <div>
                <p className="font-semibold text-slate-400">Đã đầy</p>
                <p className="font-mono text-base font-extrabold text-slate-700">{stats.fullRooms}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Countdown / Closed Banner */}
        {!portalStatus.isOpen && (
          <div className="mt-3 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
              <Clock className="h-4 w-4 shrink-0 text-amber-600" />
              <span>{portalStatus.reason}</span>
            </div>
            {portalStatus.countdownParts && (
              <div className="flex items-center gap-1.5 font-mono text-xs font-extrabold tabular-nums">
                {portalStatus.countdownParts.days > 0 && (
                  <span className="rounded-lg bg-white border border-amber-200 px-2 py-1 text-amber-900">
                    {portalStatus.countdownParts.days}d
                  </span>
                )}
                <span className="rounded-lg bg-[#c8102e] px-2 py-1 text-white">
                  {portalStatus.countdownParts.hrs}:{portalStatus.countdownParts.mins}:{portalStatus.countdownParts.secs}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Slim Announcement */}
        {data?.system_config.announcement && (
          <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm text-slate-700">
            <Megaphone className="h-4 w-4 shrink-0 text-[#c8102e]" />
            <p className="line-clamp-2 font-medium">{data.system_config.announcement}</p>
          </div>
        )}
      </section>

      {toastMsg && (
        <div className="animate-shake flex items-center gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold text-[#c8102e]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {toastMsg}
        </div>
      )}

      {/* ── SLIM X-RAY LENS BAR ── */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 flex-1">
            <button
              type="button"
              onClick={() => setSelectedBuilding("ALL")}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-bold transition tabular-nums",
                selectedBuilding === "ALL"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              )}
            >
              Tất cả tòa ({data?.rooms.length ?? 0})
            </button>
            {(data?.buildings ?? []).map(b => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBuilding(b.id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-bold transition",
                  selectedBuilding === b.id
                    ? "bg-[#c8102e] text-white shadow-xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                )}
              >
                <Building2 className="h-3.5 w-3.5" />
                {formatBuildingName(b.name)}
                <span className={cn("font-mono text-[11px]", selectedBuilding === b.id ? "text-red-100" : "text-slate-400")}>
                  {b.code}
                </span>
              </button>
            ))}
          </div>

          <span className="text-xs font-bold text-slate-500 tabular-nums shrink-0">
            {hasXRayFilters ? (
              <>
                X-Ray khớp <strong className="text-[#c8102e]">{matchedRoomIds.size}</strong> / {visibleRooms.length} phòng
              </>
            ) : (
              <>
                <strong className="text-slate-900">{visibleRooms.length}</strong> phòng
              </>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1 sm:max-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={searchRoom}
              onChange={e => setSearchRoom(e.target.value)}
              placeholder="Tìm mã phòng (VD: 201D10)..."
              className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#c8102e] focus:bg-white focus:outline-none"
            />
            {searchRoom && (
              <button
                type="button"
                onClick={() => setSearchRoom("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            {[
              { id: "ALL", label: "Tất cả" },
              { id: "MALE", label: "Nam" },
              { id: "FEMALE", label: "Nữ" },
              { id: "EMPTY", label: "Chưa gán" },
            ].map(g => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGenderFilter(g.id)}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-xs font-bold transition",
                  genderFilter === g.id
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {g.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOnlyAvailable(v => !v)}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-2 rounded-xl border px-3 text-xs font-bold transition",
              onlyAvailable
                ? "border-[#c8102e] bg-[#c8102e] text-white"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            )}
          >
            <span>Chỉ còn chỗ</span>
          </button>

          {data?.amenities.map(a => {
            const on = selectedAmenities.includes(a.id);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => toggleAmenity(a.id)}
                className={cn(
                  "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition",
                  on
                    ? "border-[#c8102e] bg-[#c8102e] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                )}
              >
                <AmenityIcon icon={a.icon} name={a.name} className="h-3.5 w-3.5 shrink-0" />
                {a.name}
              </button>
            );
          })}

          {hasAnyFilter && (
            <button
              type="button"
              onClick={() => {
                setSelectedBuilding("ALL");
                setGenderFilter("ALL");
                setSelectedAmenities([]);
                setOnlyAvailable(false);
                setSearchRoom("");
              }}
              title="Đặt lại bộ lọc"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Xóa lọc
            </button>
          )}
        </div>
      </section>

      {/* ── SPLIT SPATIAL CANVAS (68% CUTAWAY / 32% LIVE INSPECTOR) ── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8">
          <BuildingCutaway
            buildings={visibleBuildings}
            rooms={visibleRooms}
            matchedRoomIds={matchedRoomIds}
            hasActiveFilters={hasXRayFilters}
            selectedRoomId={inspectedRoom?.id ?? null}
            onSelectRoom={room => {
              setInspectedRoomId(room.id);
              setMobileSheetOpen(true);
            }}
          />
        </div>

        <div className="lg:col-span-4">
          <RoomInspectorPanel
            room={inspectedRoom}
            building={inspectedRoom ? buildingsMap.get(inspectedRoom.building_id) : undefined}
            amenitiesMap={amenitiesMap}
            portalOpen={portalStatus.isOpen}
            onRegister={room => setActiveRoom(room)}
            mobileOpen={mobileSheetOpen}
            onCloseMobile={() => setMobileSheetOpen(false)}
          />
        </div>
      </div>

      {activeRoom && data && (
        <RegistrationModal
          room={activeRoom}
          building={buildingsMap.get(activeRoom.building_id)}
          dynamicFields={data.system_config.dynamic_fields}
          onClose={() => setActiveRoom(null)}
          onRoomStale={handleRoomStale}
          onSuccessRefresh={fetchRooms}
        />
      )}
    </div>
  );
}
