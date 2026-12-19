"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Clock,
  Layers,
  List,
  Lock,
  RotateCcw,
  Search,
} from "lucide-react";
import type { PublicRoom, PublicRoomsPayload } from "@/lib/types";
import { MOCK_DEMO_ROOMS_PAYLOAD } from "@/lib/mock-demo-data";
import { BuildingCutaway } from "./BuildingCutaway";
import { RoomDetailView } from "./RoomDetailView";
import { RoomPhotoPlaceholder } from "./RoomPhotoPlaceholder";
import { RegistrationModal } from "./RegistrationModal";
import { AmenityIcon } from "@/components/shared/AmenityIcon";
import { formatBuildingName, formatPriceVnd, getRoomVisualStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

function getCountdownParts(ms: number) {
  if (ms <= 0) return { days: 0, hrs: "00", mins: "00", secs: "00" };
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = String(Math.floor((totalSec % 86400) / 3600)).padStart(2, "0");
  const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const secs = String(totalSec % 60).padStart(2, "0");
  return { days, hrs, mins, secs };
}

/** Hide internal sprint/test strings from the public student UI */
function sanitizePublicWaveName(name?: string | null): string {
  if (!name) return "Đợt đăng ký nội trú hiện hành";
  if (/sprint|test|kiểm thử/i.test(name)) return "Học kỳ I năm học 2026–2027";
  return name;
}

function isInternalTestText(text?: string | null): boolean {
  if (!text) return true;
  return /sprint|kiểm thử|dữ liệu mẫu|test tranh chấp|dùng để test/i.test(text);
}

export function PortalClient() {
  const [data, setData] = useState<PublicRoomsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Hero search & filter states
  const [selectedBuilding, setSelectedBuilding] = useState<string>("ALL");
  const [genderFilter, setGenderFilter] = useState<string>("ALL");
  const [selectedAmenity, setSelectedAmenity] = useState<string>("ALL");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [searchRoom, setSearchRoom] = useState("");

  // View mode: List (hotel cards) vs Architectural Cutaway (signature)
  const [viewMode, setViewMode] = useState<"LIST" | "CUTAWAY">("LIST");

  // Room Detail view & Booking modal states
  const [detailRoomId, setDetailRoomId] = useState<string | null>(null);
  const [bookingState, setBookingState] = useState<{
    room: PublicRoom;
    bedCode: string | null;
  } | null>(null);

  // Sync optional ?view=cutaway or ?room=first query params for direct linking
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("view") === "cutaway") setViewMode("CUTAWAY");
    if (params.get("room") === "first" && data?.rooms?.[0] && !detailRoomId) {
      setDetailRoomId(data.rooms[0].id);
    }
  }, [data, detailRoomId]);

  const fetchRooms = useCallback(async () => {
    try {
      const res = await fetch("/api/public/rooms", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed");
      const json = (await res.json()) as PublicRoomsPayload;
      setData(json);
      setErrorMsg(null);
    } catch {
      // Fallback to mock demo data if API is unreachable in UI preview mode
      setData(MOCK_DEMO_ROOMS_PAYLOAD);
      setErrorMsg("Không thể kết nối máy chủ phòng. Đang hiển thị dữ liệu mẫu để xem giao diện.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  useEffect(() => {
    const t = setTimeout(() => setNowMs(Date.now()), 0);
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      clearTimeout(t);
      clearInterval(id);
    };
  }, []);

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
    if (!data) return { isOpen: false, reason: "Đang tải dữ liệu phòng..." };
    const cfg = data.system_config;
    if (!data.active_wave) return { isOpen: false, reason: "Hiện chưa có đợt đăng ký nào đang mở." };
    if (!cfg.is_portal_open) return { isOpen: false, reason: "Cổng đăng ký hiện đang tạm đóng." };
    if (nowMs > 0 && cfg.open_at && nowMs < new Date(cfg.open_at).getTime()) {
      return {
        isOpen: false,
        countdownParts: getCountdownParts(new Date(cfg.open_at).getTime() - nowMs),
        reason: "Cổng đăng ký sẽ mở sau",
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

  const hasFilters =
    genderFilter !== "ALL" ||
    selectedAmenity !== "ALL" ||
    onlyAvailable ||
    searchRoom.trim() !== "";

  const matchedRooms = useMemo(() => {
    const kw = searchRoom.trim().toLowerCase();
    return visibleRooms.filter(room => {
      const effGender = room.fixed_gender ?? room.gender_type;
      if (genderFilter !== "ALL" && effGender !== genderFilter) return false;
      if (onlyAvailable) {
        const b = buildingsMap.get(room.building_id);
        if (getRoomVisualStatus(room, b?.is_locked ?? false) !== "AVAILABLE") return false;
      }
      if (selectedAmenity !== "ALL" && !room.amenity_ids.includes(selectedAmenity)) {
        return false;
      }
      if (kw && !room.room_code.toLowerCase().includes(kw)) return false;
      return true;
    });
  }, [visibleRooms, genderFilter, onlyAvailable, selectedAmenity, searchRoom, buildingsMap]);

  const matchedRoomIds = useMemo(() => new Set(matchedRooms.map(r => r.id)), [matchedRooms]);

  const freeBedsCount = useMemo(() => {
    return matchedRooms.reduce((sum, r) => {
      const b = buildingsMap.get(r.building_id);
      if (r.is_locked || b?.is_locked || r.capacity <= 0) return sum;
      return sum + Math.max(0, r.capacity - r.current_count);
    }, 0);
  }, [matchedRooms, buildingsMap]);

  const detailRoom = useMemo(() => {
    if (!detailRoomId || !data) return null;
    return data.rooms.find(r => r.id === detailRoomId) ?? null;
  }, [detailRoomId, data]);

  const waveLabel = sanitizePublicWaveName(data?.active_wave?.name);

  const resetFilters = () => {
    setSelectedBuilding("ALL");
    setGenderFilter("ALL");
    setSelectedAmenity("ALL");
    setOnlyAvailable(false);
    setSearchRoom("");
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-40 rounded-md" />
        <div className="skeleton h-12 rounded-md" />
        <div className="space-y-4">
          <div className="skeleton h-48 rounded-md" />
          <div className="skeleton h-48 rounded-md" />
        </div>
      </div>
    );
  }

  // Room Detail & Bed Selection Screen
  if (detailRoom) {
    return (
      <>
        <RoomDetailView
          room={detailRoom}
          building={buildingsMap.get(detailRoom.building_id)}
          waveName={waveLabel}
          amenitiesMap={amenitiesMap}
          portalOpen={portalStatus.isOpen}
          onBack={() => setDetailRoomId(null)}
          onConfirmBooking={(room, bedCode) => setBookingState({ room, bedCode })}
        />

        {bookingState && (
          <RegistrationModal
            room={bookingState.room}
            building={buildingsMap.get(bookingState.room.building_id)}
            selectedBedCode={bookingState.bedCode}
            dynamicFields={data?.system_config.dynamic_fields ?? []}
            onClose={() => setBookingState(null)}
            onRoomStale={handleRoomStale}
            onSuccessRefresh={fetchRooms}
          />
        )}
      </>
    );
  }

  return (
    <div className="space-y-7 pb-8">
      {/* ── HOTEL-STYLE SEARCH HERO ── */}
      <section className="border border-[#CBD2DC] bg-white p-5 sm:p-7">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#14191F] leading-tight">
            Tìm phòng nội trú Ký túc xá HANU
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#5C6672] leading-relaxed">
            Xem danh sách phòng hoặc mở mặt cắt tòa nhà để chọn tầng, phòng và giường trống phù hợp.
          </p>
        </div>

        {/* 4-column Hotel Search Bar */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Đợt đăng ký */}
          <div>
            <label
              htmlFor="search-wave"
              className="mb-1.5 block text-xs font-medium text-[#5C6672]"
            >
              Đợt đăng ký
            </label>
            <select
              id="search-wave"
              value={waveLabel}
              onChange={() => {}}
              className="h-11 w-full rounded-md border border-[#CBD2DC] bg-[#FAFAFA] px-3 text-sm font-medium text-[#14191F] focus:border-[#B8142C] focus:bg-white focus:outline-none"
            >
              <option value={waveLabel}>{waveLabel}</option>
            </select>
          </div>

          {/* Tòa nhà */}
          <div>
            <label
              htmlFor="search-building"
              className="mb-1.5 block text-xs font-medium text-[#5C6672]"
            >
              Tòa nhà
            </label>
            <select
              id="search-building"
              value={selectedBuilding}
              onChange={e => setSelectedBuilding(e.target.value)}
              className="h-11 w-full rounded-md border border-[#CBD2DC] bg-white px-3 text-sm font-medium text-[#14191F] focus:border-[#B8142C] focus:outline-none"
            >
              <option value="ALL">Tất cả tòa nhà</option>
              {(data?.buildings ?? []).map(b => (
                <option key={b.id} value={b.id}>
                  {formatBuildingName(b.name)} ({b.code})
                </option>
              ))}
            </select>
          </div>

          {/* Giới tính / Loại phòng */}
          <div>
            <label
              htmlFor="search-gender"
              className="mb-1.5 block text-xs font-medium text-[#5C6672]"
            >
              Giới tính / Loại phòng
            </label>
            <select
              id="search-gender"
              value={genderFilter}
              onChange={e => setGenderFilter(e.target.value)}
              className="h-11 w-full rounded-md border border-[#CBD2DC] bg-white px-3 text-sm font-medium text-[#14191F] focus:border-[#B8142C] focus:outline-none"
            >
              <option value="ALL">Tất cả loại phòng</option>
              <option value="MALE">Phòng Nam</option>
              <option value="FEMALE">Phòng Nữ</option>
              <option value="EMPTY">Phòng chưa phân giới tính</option>
            </select>
          </div>

          {/* Tiện ích */}
          <div>
            <label
              htmlFor="search-amenity"
              className="mb-1.5 block text-xs font-medium text-[#5C6672]"
            >
              Tiện ích
            </label>
            <select
              id="search-amenity"
              value={selectedAmenity}
              onChange={e => setSelectedAmenity(e.target.value)}
              className="h-11 w-full rounded-md border border-[#CBD2DC] bg-white px-3 text-sm font-medium text-[#14191F] focus:border-[#B8142C] focus:outline-none"
            >
              <option value="ALL">Mọi tiện ích</option>
              {(data?.amenities ?? []).map(a => (
                <option key={a.id} value={a.id}>
                  Có {a.name.toLowerCase()}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Secondary inline search & availability checkbox */}
        <div className="mt-4 flex flex-col gap-3 border-t border-[#E2E6EC] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85909E]" />
              <input
                type="text"
                value={searchRoom}
                onChange={e => setSearchRoom(e.target.value)}
                placeholder="Tìm nhanh mã phòng (VD: 201D10)"
                className="h-9 w-full rounded-md border border-[#E2E6EC] bg-[#FAFAFA] pl-9 pr-3 text-sm text-[#14191F] focus:border-[#B8142C] focus:bg-white focus:outline-none"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#14191F]">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={e => setOnlyAvailable(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD2DC] accent-[#B8142C]"
              />
              <span>Chỉ hiện phòng còn giường trống</span>
            </label>
          </div>

          {(hasFilters || selectedBuilding !== "ALL") && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B8142C] hover:underline self-start sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Xóa bộ lọc</span>
            </button>
          )}
        </div>

        {/* Portal closed / countdown notice (only when closed) */}
        {!portalStatus.isOpen && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-amber-300 bg-[#FFF7ED] px-4 py-3 text-sm text-[#9A3412]">
            <div className="flex items-center gap-2 font-medium">
              <Clock className="h-4 w-4 shrink-0" />
              <span>{portalStatus.reason}</span>
            </div>
            {portalStatus.countdownParts && (
              <span className="font-semibold tabular-nums">
                {portalStatus.countdownParts.days > 0 ? `${portalStatus.countdownParts.days} ngày ` : ""}
                {portalStatus.countdownParts.hrs}:{portalStatus.countdownParts.mins}:{portalStatus.countdownParts.secs}
              </span>
            )}
          </div>
        )}

        {/* Real admin announcement (only if non-test text) */}
        {data?.system_config.announcement && !isInternalTestText(data.system_config.announcement) && (
          <p className="mt-4 border-l-2 border-[#B8142C] bg-[#FDF2F4] px-4 py-2.5 text-sm text-[#14191F]">
            {data.system_config.announcement}
          </p>
        )}
      </section>

      {errorMsg && (
        <div className="flex items-start gap-2.5 border border-amber-300 bg-[#FFF7ED] px-4 py-3 text-sm text-[#9A3412]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ── RESULT BAR & VIEW SWITCHER (Danh sách vs Mặt cắt tòa nhà) ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-[#5C6672] tabular-nums">
          Tìm thấy <strong className="font-semibold text-[#14191F]">{matchedRooms.length} phòng</strong>{" "}
          với <strong className="font-semibold text-[#166534]">{freeBedsCount} giường trống</strong>
        </p>

        <div
          role="tablist"
          aria-label="Chế độ xem phòng"
          className="inline-flex self-start rounded-md border border-[#CBD2DC] bg-white p-1 sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "LIST"}
            onClick={() => setViewMode("LIST")}
            className={cn(
              "inline-flex items-center gap-2 rounded px-3.5 py-1.5 text-sm font-medium transition-colors",
              viewMode === "LIST"
                ? "bg-[#14191F] text-white"
                : "text-[#5C6672] hover:text-[#14191F]"
            )}
          >
            <List className="h-4 w-4" />
            <span>Danh sách</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "CUTAWAY"}
            onClick={() => setViewMode("CUTAWAY")}
            className={cn(
              "inline-flex items-center gap-2 rounded px-3.5 py-1.5 text-sm font-medium transition-colors",
              viewMode === "CUTAWAY"
                ? "bg-[#B8142C] text-white"
                : "text-[#5C6672] hover:text-[#14191F]"
            )}
          >
            <Layers className="h-4 w-4" />
            <span>Mặt cắt tòa nhà</span>
          </button>
        </div>
      </div>

      {/* ── ROOMS CONTENT: LIST VIEW OR SIGNATURE BUILDING CUTAWAY ── */}
      {viewMode === "CUTAWAY" ? (
        <BuildingCutaway
          buildings={visibleBuildings}
          rooms={visibleRooms}
          matchedRoomIds={matchedRoomIds}
          hasActiveFilters={hasFilters}
          selectedRoomId={detailRoomId}
          onSelectRoom={room => setDetailRoomId(room.id)}
        />
      ) : matchedRooms.length === 0 ? (
        <div className="border border-dashed border-[#CBD2DC] bg-white px-6 py-14 text-center">
          <p className="font-display text-lg font-bold text-[#14191F]">
            Không có phòng phù hợp với điều kiện lọc
          </p>
          <p className="mt-1.5 text-sm text-[#5C6672]">
            Thử chọn tòa nhà khác hoặc bỏ chọn tiện ích để xem thêm phòng trống.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex items-center gap-2 rounded-md border border-[#14191F] px-4 py-2 text-sm font-medium text-[#14191F] hover:bg-[#14191F] hover:text-white transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Đặt lại bộ lọc</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4 animate-view-reveal">
          {matchedRooms.map(room => {
            const building = buildingsMap.get(room.building_id);
            const status = getRoomVisualStatus(room, building?.is_locked ?? false);
            const freeBeds = Math.max(0, room.capacity - room.current_count);
            const effGender = room.fixed_gender ?? room.gender_type;
            const isLocked = status === "LOCKED";
            const isFull = status === "FULL" || status === "OVER";

            return (
              <article
                key={room.id}
                className="grid grid-cols-1 overflow-hidden border border-[#CBD2DC] bg-white transition-colors hover:border-[#14191F] md:grid-cols-12"
              >
                {/* Left: 4:3 Room Photo Placeholder */}
                <div className="md:col-span-4">
                  <RoomPhotoPlaceholder
                    roomCode={room.room_code}
                    capacity={room.capacity}
                    aspect="4/3"
                    className="h-full w-full border-0 border-b border-[#E2E6EC] md:border-b-0 md:border-r"
                  />
                </div>

                {/* Middle: Room Info & Amenities */}
                <div className="flex flex-col justify-between p-5 md:col-span-5">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <h2 className="font-display text-xl font-bold tracking-tight text-[#14191F] tabular-nums">
                        Phòng {room.room_code}
                      </h2>
                      <span className="text-sm text-[#5C6672]">
                        {building ? `${formatBuildingName(building.name)}, ` : ""}Tầng {room.floor}
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm text-[#5C6672]">
                      {effGender === "MALE"
                        ? "Phòng Nam"
                        : effGender === "FEMALE"
                        ? "Phòng Nữ"
                        : "Chưa phân giới tính"}{" "}
                      · Tiêu chuẩn {room.capacity} giường
                    </p>

                    {room.note && !isInternalTestText(room.note) && (
                      <p className="mt-2 line-clamp-2 text-sm text-[#5C6672]">
                        {room.note}
                      </p>
                    )}

                    {/* Clean inline amenities */}
                    {room.amenity_ids.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-[#14191F]">
                        {room.amenity_ids.map(id => {
                          const am = amenitiesMap.get(id);
                          if (!am) return null;
                          return (
                            <span key={id} className="inline-flex items-center gap-1.5">
                              <AmenityIcon name={am.icon} className="h-3.5 w-3.5 text-[#5C6672]" />
                              <span>{am.name}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Bed status indicator */}
                  <div className="mt-4 pt-3 border-t border-[#E2E6EC] flex items-center justify-between text-sm">
                    <span
                      className={cn(
                        "font-semibold tabular-nums",
                        status === "AVAILABLE"
                          ? "text-[#166534]"
                          : isFull
                          ? "text-[#B8142C]"
                          : "text-[#5C6672]"
                      )}
                    >
                      {isLocked ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Lock className="h-3.5 w-3.5" /> Đang khóa
                        </span>
                      ) : isFull ? (
                        "Đã đủ sinh viên"
                      ) : (
                        `Còn ${freeBeds} / ${room.capacity} giường trống`
                      )}
                    </span>
                  </div>
                </div>

                {/* Right: Price & Booking Action */}
                <div className="flex flex-row items-center justify-between gap-4 border-t border-[#E2E6EC] bg-[#FAFAFA] p-5 md:col-span-3 md:flex-col md:items-end md:justify-between md:border-l md:border-t-0">
                  <div className="md:text-right">
                    <p className="font-display text-2xl font-bold text-[#14191F] tabular-nums">
                      {formatPriceVnd(room.price)} đ
                    </p>
                    <p className="text-xs text-[#5C6672]">mỗi tháng</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailRoomId(room.id)}
                    className={cn(
                      "min-h-[42px] rounded-md px-4 text-sm font-semibold transition-colors whitespace-nowrap md:w-full",
                      status === "AVAILABLE" && portalStatus.isOpen
                        ? "bg-[#B8142C] text-white hover:bg-[#961024]"
                        : "border border-[#CBD2DC] bg-white text-[#14191F] hover:border-[#14191F]"
                    )}
                  >
                    {status === "AVAILABLE" && portalStatus.isOpen
                      ? "Chọn phòng này"
                      : "Xem chi tiết"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
