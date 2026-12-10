"use client";

import { ArrowRight, BedDouble, Lock, MessageCircle, Phone, Users, Wrench, X } from "lucide-react";
import type { Amenity, Building, PublicRoom } from "@/lib/types";
import { AmenityIcon } from "@/components/shared/AmenityIcon";
import { HOTLINE_CONTACT } from "@/components/public/HotlineSupport";
import { formatBuildingName, formatPriceVnd, getRoomVisualStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface RoomInspectorPanelProps {
  room: PublicRoom | null;
  building?: Building;
  amenitiesMap: Map<string, Amenity>;
  portalOpen: boolean;
  onRegister: (room: PublicRoom) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function InspectorBody({
  room,
  building,
  amenitiesMap,
  portalOpen,
  onRegister,
  onCloseMobile,
  isMobile,
}: {
  room: PublicRoom;
  building?: Building;
  amenitiesMap: Map<string, Amenity>;
  portalOpen: boolean;
  onRegister: (room: PublicRoom) => void;
  onCloseMobile?: () => void;
  isMobile?: boolean;
}) {
  const status = getRoomVisualStatus(room, building?.is_locked ?? false);
  const isMaintenance = room.capacity === 0;
  const isLocked = status === "LOCKED" && !isMaintenance;
  const isFull = status === "FULL" || status === "OVER";
  const isDisabled = !portalOpen || status !== "AVAILABLE";
  const freeBeds = Math.max(0, room.capacity - room.current_count);
  const pct = room.capacity > 0 ? Math.min(100, Math.round((room.current_count / room.capacity) * 100)) : 0;
  const effGender = room.fixed_gender ?? room.gender_type;

  const genderBadge = (() => {
    if (isMaintenance) return { label: "Bảo trì", cls: "border-[#d4d0c8] bg-[#ebe7de] text-[#52525b]" };
    if (effGender === "MALE") return { label: "Phòng Nam", cls: "border-sky-300 bg-sky-50 text-sky-900" };
    if (effGender === "FEMALE") return { label: "Phòng Nữ", cls: "border-rose-300 bg-rose-50 text-rose-900" };
    return { label: "Chưa gán", cls: "border-emerald-700 bg-emerald-50 text-emerald-800" };
  })();

  const showBedMatrix = room.capacity > 0 && room.capacity <= 12;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[#d4d0c8] pb-3.5">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#52525b]">
            Hồ sơ không gian phòng
          </span>
          <div className="mt-1 flex items-center gap-2.5">
            <h3 className="font-mono text-2xl font-extrabold tracking-tight text-[#111111]">
              {room.room_code}
            </h3>
            <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase", genderBadge.cls)}>
              {genderBadge.label}
            </span>
          </div>
          <p className="mt-0.5 font-mono text-xs font-semibold text-[#52525b] tabular-nums">
            {building ? `${formatBuildingName(building.name)} · ` : ""}F{String(room.floor).padStart(2, "0")} (Tầng {room.floor})
          </p>
        </div>

        {isMobile && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Đóng chi tiết phòng"
            className="border border-[#18181b] bg-[#f5f2eb] p-2 text-[#111111] hover:bg-[#111111] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Bed Occupancy & Visual Slots */}
      <div className="border border-[#18181b] bg-[#f5f2eb] p-3.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#111111] tabular-nums">
            <Users className="h-4 w-4 text-[#52525b]" />
            {isMaintenance
              ? "Ngừng tiếp nhận"
              : isLocked
              ? "Phòng đang khóa"
              : isFull
              ? "Đã đủ sinh viên"
              : `Còn ${freeBeds} giường trống`}
          </span>
          <span className="font-mono text-sm font-extrabold text-[#111111] tabular-nums">
            {room.current_count}/{room.capacity} ({pct}%)
          </span>
        </div>

        <div className="mb-3 h-1.5 w-full overflow-hidden bg-[#d4d0c8]">
          <div
            className={cn(
              "h-full transition-all",
              status === "LOCKED"
                ? "bg-[#71717a]"
                : status === "FULL" || status === "OVER"
                ? "bg-[#c8102e]"
                : "bg-emerald-600"
            )}
            style={{ width: `${pct}%` }}
          />
        </div>

        {showBedMatrix && (
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${Math.min(room.capacity, 6)}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: room.capacity }).map((_, idx) => {
              const occupied = idx < room.current_count;
              return (
                <div
                  key={idx}
                  className={cn(
                    "flex h-8 items-center justify-center border text-xs font-bold",
                    occupied
                      ? isFull
                        ? "border-[#c8102e] bg-[#c8102e] text-white"
                        : "border-[#111111] bg-[#111111] text-white"
                      : isDisabled
                      ? "border-[#d4d0c8] bg-white text-[#a1a1aa]"
                      : "border-emerald-700 bg-white text-emerald-700"
                  )}
                  title={occupied ? "Đã có sinh viên" : "Giường trống"}
                >
                  <BedDouble className="h-3.5 w-3.5" />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Price */}
      <div className="flex items-baseline justify-between border border-[#18181b] bg-white px-4 py-3">
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#52525b]">
          Phí nội trú
        </span>
        <div>
          <span className="font-mono text-xl font-extrabold text-[#111111] tabular-nums">
            {formatPriceVnd(room.price)} đ
          </span>
          <span className="ml-1 text-xs font-semibold text-[#52525b]">/ tháng</span>
        </div>
      </div>

      {/* Amenities */}
      {room.amenity_ids.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#52525b]">
            Tiện ích phòng
          </p>
          <div className="flex flex-wrap gap-1.5">
            {room.amenity_ids.map(id => {
              const item = amenitiesMap.get(id);
              if (!item) return null;
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#18181b] bg-[#f5f2eb] px-2.5 py-1 text-xs font-bold text-[#111111]"
                >
                  <AmenityIcon icon={item.icon} name={item.name} className="h-3.5 w-3.5 text-[#52525b]" />
                  {item.name}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {room.note && (
        <div className="border border-[#d4d0c8] bg-[#f5f2eb] px-3.5 py-2.5 text-xs text-[#111111]">
          <strong>Ghi chú:</strong> {room.note}
        </div>
      )}

      {/* Primary CTA */}
      <button
        type="button"
        disabled={isDisabled}
        onClick={() => onRegister(room)}
        className={cn(
          "flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[2px] border px-4 text-sm font-extrabold uppercase tracking-[0.06em] transition-colors",
          isDisabled
            ? "border-[#d4d0c8] bg-[#ebe7de] text-[#71717a] cursor-not-allowed"
            : "border-[#c8102e] bg-[#c8102e] text-white hover:bg-[#a50d26]"
        )}
      >
        {isMaintenance ? (
          <><Wrench className="h-4 w-4" /> Đang bảo trì</>
        ) : isLocked ? (
          <><Lock className="h-4 w-4" /> Phòng đã khóa</>
        ) : isFull ? (
          "Đã đầy chỗ"
        ) : !portalOpen ? (
          "Chưa mở đăng ký"
        ) : (
          <>
            <span>Chọn phòng này</span>
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>

      {/* Inline Hotline Strip */}
      <div className="flex items-center justify-between gap-2 border-t border-[#d4d0c8] pt-3 text-xs">
        <span className="font-semibold text-[#52525b]">
          Hỗ trợ: <strong className="text-[#111111]">{HOTLINE_CONTACT.name}</strong>
        </span>
        <div className="flex items-center gap-1.5">
          <a
            href={HOTLINE_CONTACT.telHref}
            className="inline-flex items-center gap-1 rounded-[2px] border border-[#18181b] bg-[#f5f2eb] px-2 py-1 font-bold text-[#111111] hover:bg-[#c8102e] hover:border-[#c8102e] hover:text-white transition"
          >
            <Phone className="h-3 w-3" />
            Gọi
          </a>
          <a
            href={HOTLINE_CONTACT.zaloHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-[2px] border border-[#0068FF] bg-[#0068FF] px-2 py-1 font-bold text-white hover:bg-[#0052CC] transition"
          >
            <MessageCircle className="h-3 w-3" />
            Zalo
          </a>
        </div>
      </div>
    </div>
  );
}

export function RoomInspectorPanel({
  room,
  building,
  amenitiesMap,
  portalOpen,
  onRegister,
  mobileOpen,
  onCloseMobile,
}: RoomInspectorPanelProps) {
  return (
    <>
      {/* Desktop Sticky Inspector */}
      <aside className="hidden lg:block lg:sticky lg:top-[76px]">
        <div className="border border-[#18181b] bg-white p-5">
          {room ? (
            <InspectorBody
              room={room}
              building={building}
              amenitiesMap={amenitiesMap}
              portalOpen={portalOpen}
              onRegister={onRegister}
            />
          ) : (
            <div className="py-12 text-center space-y-2">
              <BedDouble className="mx-auto h-8 w-8 text-[#52525b]" />
              <p className="text-sm font-extrabold text-[#111111]">Chọn một phòng trên mặt cắt</p>
              <p className="text-xs text-[#52525b]">
                Xem chi tiết số giường trống, tiện ích và đăng ký trực tiếp tại đây.
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Bottom Sheet Drawer */}
      {mobileOpen && room && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-[#111111]/60 lg:hidden"
          onClick={onCloseMobile}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={e => e.stopPropagation()}
            className="animate-sheet-up w-full max-h-[85dvh] overflow-y-auto border-t-2 border-[#18181b] bg-white p-5 pb-7"
          >
            <InspectorBody
              room={room}
              building={building}
              amenitiesMap={amenitiesMap}
              portalOpen={portalOpen}
              onRegister={roomToBook => {
                onCloseMobile();
                onRegister(roomToBook);
              }}
              onCloseMobile={onCloseMobile}
              isMobile
            />
          </div>
        </div>
      )}
    </>
  );
}
