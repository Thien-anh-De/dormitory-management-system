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
      <div className="space-y-4 pb-16">
        <div className="skeleton h-28 border border-[#d4d0c8]" />
        <div className="skeleton h-16 border border-[#d4d0c8]" />
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="skeleton h-96 border border-[#d4d0c8] lg:col-span-8" />
          <div className="skeleton h-96 border border-[#d4d0c8] lg:col-span-4" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-12">
      {/* ── SWISS EDITORIAL MASTHEAD GRID ── */}
      <section className="border border-[#18181b] bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#18181b]">
          {/* Left Editorial Title */}
          <div className="p-4 sm:p-5 lg:col-span-8 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c8102e] bg-red-50 px-2.5 py-0.5 text-[10px] font-extrabold tracking-[0.12em] text-[#c8102e] uppercase">
                <Sparkles className="h-3 w-3" />
                {data?.active_wave?.name ?? "Chưa mở đợt"}
              </span>
              {portalStatus.isOpen ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  Đang mở tiếp nhận đơn
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-700 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900">
                  <ShieldOff className="h-3 w-3" />
                  Cổng chưa mở
                </span>
              )}

              {data?.fetched_at && (
                <span className="ml-auto inline-flex items-center gap-2 font-mono text-xs text-[#52525b]">
                  <span className="tabular-nums">
                    ĐỒNG BỘ <strong className="text-[#111111]">{formatTimeHHMMSS(data.fetched_at)}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleManualRefresh}
                    disabled={refreshCooldown > 0}
                    className="inline-flex items-center gap-1 rounded-[2px] border border-[#18181b] bg-[#f5f2eb] px-2 py-0.5 text-[11px] font-bold text-[#111111] hover:bg-[#111111] hover:text-white disabled:opacity-50 transition"
                  >
                    <RefreshCw className={cn("h-3 w-3", refreshCooldown > 0 && "animate-spin")} />
                    {refreshCooldown > 0 ? `${refreshCooldown}s` : "Làm mới"}
                  </button>
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
              Chọn Không Gian Nội Trú{" "}
              <span className="text-[#c8102e]">Ký Túc Xá HANU</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#52525b]">
              Sơ đồ mặt cắt tầng & giường trống trực tiếp. Bấm vào ô phòng để soi chi tiết và đăng ký trực tuyến.
            </p>
          </div>

          {/* Right Availability Index */}
          <div className="lg:col-span-4 flex flex-col justify-between bg-[#f5f2eb]">
            <button
              type="button"
              onClick={() => setOnlyAvailable(v => !v)}
              className={cn(
                "flex-1 p-4 sm:p-5 text-left transition-colors",
                onlyAvailable
                  ? "bg-[#c8102e] text-white"
                  : "bg-[#f5f2eb] text-[#111111] hover:bg-[#ebe7de]"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "text-[11px] font-bold uppercase tracking-[0.14em]",
                    onlyAvailable ? "text-red-100" : "text-[#52525b]"
                  )}
                >
                  Giường trống toàn KTX
                </span>
                <span
                  className={cn(
                    "rounded-[2px] border px-2 py-0.5 text-[10px] font-extrabold uppercase",
                    onlyAvailable
                      ? "border-white/40 bg-black/20 text-white"
                      : "border-[#18181b] bg-white text-[#111111]"
                  )}
                >
                  {onlyAvailable ? "Đang lọc trống ✓" : "Bấm lọc trống"}
                </span>
              </div>
              <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums leading-none">
                {stats.freeBeds}
                <span className={cn("ml-1.5 text-xs font-semibold", onlyAvailable ? "text-red-100" : "text-[#52525b]")}>
                  / {stats.totalBeds} giường ({stats.availableRooms} phòng)
                </span>
              </p>
            </button>

            <div className="grid grid-cols-2 divide-x divide-[#18181b] border-t border-[#18181b] bg-white text-xs font-mono tabular-nums">
              <div className="px-4 py-2 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#52525b]">Tổng phòng</span>
                <strong className="text-sm font-extrabold text-[#111111]">{stats.total}</strong>
              </div>
              <div className="px-4 py-2 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#52525b]">Đã đầy</span>
                <strong className="text-sm font-extrabold text-[#c8102e]">{stats.fullRooms}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Countdown / Closed Strip */}
        {!portalStatus.isOpen && (
          <div className="flex flex-col gap-2 border-t border-[#18181b] bg-amber-50 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
              <Clock className="h-4 w-4 shrink-0 text-amber-700" />
              <span>{portalStatus.reason}</span>
            </div>
            {portalStatus.countdownParts && (
              <div className="flex items-center gap-1.5 font-mono text-xs font-extrabold tabular-nums">
                {portalStatus.countdownParts.days > 0 && (
                  <span className="border border-[#18181b] bg-white px-2 py-0.5 text-[#111111]">
                    {portalStatus.countdownParts.days}d
                  </span>
                )}
                <span className="bg-[#c8102e] px-2 py-0.5 text-white">
                  {portalStatus.countdownParts.hrs}:{portalStatus.countdownParts.mins}:{portalStatus.countdownParts.secs}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Announcement Strip */}
        {data?.system_config.announcement && (
          <div className="flex items-center gap-2.5 border-t border-[#18181b] bg-[#f5f2eb] px-4 py-2 text-xs font-semibold text-[#111111]">
            <Megaphone className="h-3.5 w-3.5 shrink-0 text-[#c8102e]" />
            <p className="line-clamp-2">{data.system_config.announcement}</p>
          </div>
        )}
      </section>

      {toastMsg && (
        <div className="animate-shake flex items-center gap-3 border border-[#c8102e] bg-red-50 px-4 py-3 text-xs font-bold text-[#c8102e]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {toastMsg}
        </div>
      )}

      {/* ── RULED X-RAY LENS BAR ── */}
      <section className="border border-[#18181b] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4d0c8] px-4 py-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedBuilding("ALL")}
              className={cn(
                "shrink-0 rounded-[2px] border px-3 py-1 text-xs font-bold transition tabular-nums",
                selectedBuilding === "ALL"
                  ? "border-[#18181b] bg-[#111111] text-white"
                  : "border-[#d4d0c8] bg-[#f5f2eb] text-[#111111] hover:border-[#18181b]"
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
                  "inline-flex shrink-0 items-center gap-1.5 rounded-[2px] border px-3 py-1 text-xs font-bold transition",
                  selectedBuilding === b.id
                    ? "border-[#c8102e] bg-[#c8102e] text-white"
                    : "border-[#d4d0c8] bg-[#f5f2eb] text-[#111111] hover:border-[#18181b]"
                )}
              >
                <Building2 className="h-3.5 w-3.5" />
                {formatBuildingName(b.name)}
                <span className={cn("font-mono text-[10px]", selectedBuilding === b.id ? "text-red-100" : "text-[#52525b]")}>
                  {b.code}
                </span>
              </button>
            ))}
          </div>

          <span className="font-mono text-xs font-bold text-[#52525b] tabular-nums shrink-0">
            {hasXRayFilters ? (
              <>
                X-RAY KHỚP <strong className="text-[#c8102e]">{matchedRoomIds.size}</strong>/{visibleRooms.length}
              </>
            ) : (
              <>
                <strong className="text-[#111111]">{visibleRooms.length}</strong> PHÒNG
              </>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
          <div className="relative min-w-[180px] flex-1 sm:max-w-[230px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#52525b]" />
            <input
              value={searchRoom}
              onChange={e => setSearchRoom(e.target.value)}
              placeholder="Tìm mã phòng (VD: 201D10)..."
              className="min-h-[36px] w-full rounded-[2px] border border-[#18181b] bg-[#f5f2eb] pl-8 pr-7 text-xs font-semibold text-[#111111] placeholder:text-[#71717a] focus:border-[#c8102e] focus:bg-white focus:outline-none"
            />
            {searchRoom && (
              <button
                type="button"
                onClick={() => setSearchRoom("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#52525b] hover:text-[#111111]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="inline-flex border border-[#18181b] bg-[#f5f2eb]">
            {[
              { id: "ALL", label: "Tất cả" },
              { id: "MALE", label: "Nam" },
              { id: "FEMALE", label: "Nữ" },
              { id: "EMPTY", label: "Chưa gán" },
            ].map((g, i) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGenderFilter(g.id)}
                className={cn(
                  "px-2.5 py-1.5 text-xs font-bold transition",
                  i > 0 && "border-l border-[#18181b]",
                  genderFilter === g.id
                    ? "bg-[#111111] text-white"
                    : "text-[#52525b] hover:text-[#111111]"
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
              "inline-flex min-h-[36px] items-center gap-1.5 rounded-[2px] border px-3 text-xs font-bold transition",
              onlyAvailable
                ? "border-[#c8102e] bg-[#c8102e] text-white"
                : "border-[#18181b] bg-white text-[#111111] hover:bg-[#f5f2eb]"
            )}
          >
            Chỉ còn chỗ
          </button>

          {data?.amenities.map(a => {
            const on = selectedAmenities.includes(a.id);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => toggleAmenity(a.id)}
                className={cn(
                  "inline-flex min-h-[36px] items-center gap-1.5 rounded-[2px] border px-2.5 text-xs font-bold transition",
                  on
                    ? "border-[#c8102e] bg-[#c8102e] text-white"
                    : "border-[#d4d0c8] bg-white text-[#111111] hover:border-[#18181b]"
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
              className="inline-flex min-h-[36px] items-center gap-1 rounded-[2px] border border-[#18181b] bg-[#f5f2eb] px-2.5 text-xs font-bold text-[#111111] hover:bg-[#111111] hover:text-white transition"
            >
              <RotateCcw className="h-3 w-3" />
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
