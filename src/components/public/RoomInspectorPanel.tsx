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
    if (isMaintenance) return { label: "Bảo trì", cls: "bg-slate-100 text-slate-600 border-slate-200" };
    if (effGender === "MALE") return { label: "Phòng Nam", cls: "bg-sky-50 text-sky-700 border-sky-200" };
    if (effGender === "FEMALE") return { label: "Phòng Nữ", cls: "bg-rose-50 text-rose-700 border-rose-200" };
    return { label: "Chưa gán giới tính", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  })();

  const showBedMatrix = room.capacity > 0 && room.capacity <= 12;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
            Thông tin chi tiết phòng
          </span>
          <div className="mt-0.5 flex items-center gap-2.5">
            <h3 className="font-mono text-2xl font-extrabold tracking-tight text-slate-900">
              {room.room_code}
            </h3>
            <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold", genderBadge.cls)}>
              {genderBadge.label}
            </span>
          </div>
          <p className="mt-0.5 text-sm font-semibold text-slate-500 tabular-nums">
            {building ? `${formatBuildingName(building.name)} · ` : ""}Tầng {room.floor}
          </p>
        </div>

        {isMobile && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Đóng chi tiết phòng"
            className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Bed Occupancy & Visual Slots */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-700 tabular-nums">
            <Users className="h-4 w-4 text-slate-500" />
            {isMaintenance
              ? "Ngừng tiếp nhận"
              : isLocked
              ? "Phòng đang khóa"
              : isFull
              ? "Đã đủ sinh viên"
              : `Còn ${freeBeds} giường trống`}
          </span>
          <span className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
            {room.current_count}/{room.capacity} ({pct}%)
          </span>
        </div>

        <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className={cn(
              "h-full rounded-full transition-all",
              status === "LOCKED"
                ? "bg-slate-400"
                : status === "FULL" || status === "OVER"
                ? "bg-[#c8102e]"
                : "bg-emerald-500"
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
                    "flex h-8 items-center justify-center rounded-lg border text-xs font-bold",
                    occupied
                      ? isFull
                        ? "border-red-300 bg-[#c8102e] text-white"
                        : "border-slate-800 bg-slate-900 text-white"
                      : isDisabled
                      ? "border-slate-200 bg-white text-slate-400"
                      : "border-dashed border-emerald-500 bg-emerald-50 text-emerald-700"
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
      <div className="flex items-baseline justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
        <span className="text-sm font-semibold text-slate-500">Phí nội trú</span>
        <div>
          <span className="text-xl font-extrabold text-slate-900 tabular-nums">
            {formatPriceVnd(room.price)} đ
          </span>
          <span className="ml-1 text-xs font-semibold text-slate-500">/ tháng</span>
        </div>
      </div>

      {/* Amenities */}
      {room.amenity_ids.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Tiện ích phòng</p>
          <div className="flex flex-wrap gap-1.5">
            {room.amenity_ids.map(id => {
              const item = amenitiesMap.get(id);
              if (!item) return null;
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700"
                >
                  <AmenityIcon icon={item.icon} name={item.name} className="h-3.5 w-3.5 text-slate-500" />
                  {item.name}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {room.note && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
          <strong className="text-slate-800">Ghi chú:</strong> {room.note}
        </div>
      )}

      {/* Primary CTA */}
      <button
        type="button"
        disabled={isDisabled}
        onClick={() => onRegister(room)}
        className={cn(
          "flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-extrabold transition-all",
          isDisabled
            ? "bg-slate-100 text-slate-400 cursor-not-allowed"
            : "bg-[#c8102e] text-white shadow-sm hover:bg-[#a50d26]"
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
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
        <span className="font-semibold text-slate-500">
          Cần hỗ trợ? <strong className="text-slate-800">{HOTLINE_CONTACT.name}</strong>
        </span>
        <div className="flex items-center gap-1.5">
          <a
            href={HOTLINE_CONTACT.telHref}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 font-bold text-slate-800 hover:bg-red-50 hover:text-[#c8102e] transition"
          >
            <Phone className="h-3 w-3" />
            Gọi
          </a>
          <a
            href={HOTLINE_CONTACT.zaloHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-[#0068FF]/10 px-2 py-1 font-bold text-[#0068FF] hover:bg-[#0068FF]/15 transition"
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
      <aside className="hidden lg:block lg:sticky lg:top-[84px]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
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
              <BedDouble className="mx-auto h-9 w-9 text-slate-300" />
              <p className="text-sm font-extrabold text-slate-900">Chọn một phòng trên mặt cắt</p>
              <p className="text-xs text-slate-500">
                Xem chi tiết số giường trống, tiện ích và đăng ký trực tiếp tại đây.
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Bottom Sheet Drawer */}
      {mobileOpen && room && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={e => e.stopPropagation()}
            className="animate-sheet-up w-full max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-white p-5 pb-7 shadow-2xl"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-300" />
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
