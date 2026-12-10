"use client";

import { ArrowRight, BedDouble, Lock, Users, Wrench } from "lucide-react";
import type { Amenity, PublicRoom } from "@/lib/types";
import { AmenityIcon } from "@/components/shared/AmenityIcon";
import { cn } from "@/lib/utils";

interface RoomCardProps {
  room: PublicRoom;
  buildingLocked: boolean;
  amenitiesMap: Map<string, Amenity>;
  portalOpen: boolean;
  onSelect: (room: PublicRoom) => void;
}

function formatPriceNumber(amount: number) {
  return new Intl.NumberFormat("vi-VN").format(amount);
}

export function RoomCard({ room, buildingLocked, amenitiesMap, portalOpen, onSelect }: RoomCardProps) {
  const isMaintenance = room.capacity === 0;
  const isFull        = room.capacity > 0 && room.current_count >= room.capacity;
  const isLocked      = buildingLocked || room.is_locked;
  const isDisabled    = !portalOpen || isMaintenance || isFull || isLocked;
  const freeBeds      = Math.max(0, room.capacity - room.current_count);
  const pct           = room.capacity > 0 ? Math.min(100, Math.round((room.current_count / room.capacity) * 100)) : 0;
  const effGender     = room.fixed_gender ?? room.gender_type;

  const genderConfig = (() => {
    if (isMaintenance) return { label: "Bảo trì", dot: "bg-slate-400", badge: "bg-slate-100 text-slate-600 border-slate-200" };
    if (effGender === "MALE") return { label: "Phòng Nam", dot: "bg-sky-600", badge: "bg-sky-50 text-sky-700 border-sky-200" };
    if (effGender === "FEMALE") return { label: "Phòng Nữ", dot: "bg-rose-600", badge: "bg-rose-50 text-rose-700 border-rose-200" };
    return { label: "Chưa gán", dot: "bg-emerald-600", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  })();

  const statusDot = isMaintenance || isLocked
    ? "bg-slate-400"
    : isFull
    ? "bg-[#c8102e]"
    : "bg-emerald-500";

  const showBedMatrix = room.capacity > 0 && room.capacity <= 12;

  return (
    <div
      onClick={() => !isDisabled && onSelect(room)}
      className={cn(
        "group relative flex flex-col justify-between rounded-2xl border bg-white p-5 transition-all duration-200",
        isDisabled
          ? "border-slate-200 bg-slate-50/70 opacity-75"
          : "border-slate-200 shadow-xs hover:-translate-y-0.5 hover:border-[#c8102e]/50 hover:shadow-lg hover:shadow-slate-900/5 cursor-pointer"
      )}
    >
      <div>
        {/* Top Row: Room Code + Gender Pill */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className={cn("h-2.5 w-2.5 rounded-full shrink-0", statusDot)} />
              <h3 className="font-mono text-2xl font-extrabold tracking-tight text-slate-900">
                {room.room_code}
              </h3>
              {!isDisabled && freeBeds <= 2 && freeBeds > 0 && (
                <span className="rounded-md bg-red-50 border border-red-200 px-2 py-0.5 text-xs font-extrabold text-[#c8102e] tabular-nums">
                  Còn {freeBeds} chỗ
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm font-medium text-slate-500 tabular-nums">
              Tầng {room.floor}
            </p>
          </div>

          <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold shrink-0", genderConfig.badge)}>
            <span className={cn("h-1.5 w-1.5 rounded-full", genderConfig.dot)} />
            {genderConfig.label}
          </span>
        </div>

        {/* Visual Bed-Slot Matrix Box */}
        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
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
            <span className={cn("font-mono text-[15px] font-extrabold tabular-nums", isFull ? "text-[#c8102e]" : "text-slate-900")}>
              {room.current_count}/{room.capacity}
            </span>
          </div>

          <div className="mb-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                isMaintenance || isLocked
                  ? "bg-slate-400"
                  : isFull
                  ? "bg-[#c8102e]"
                  : pct >= 75
                  ? "bg-amber-500"
                  : "bg-emerald-500"
              )}
              style={{ width: `${pct}%` }}
            />
          </div>

          {showBedMatrix && (
            <div
              className="grid gap-1.5"
              style={{ gridTemplateColumns: `repeat(${Math.min(room.capacity, 6)}, minmax(0, 1fr))` }}
              aria-label={`${room.current_count} trên ${room.capacity} giường đã có người`}
            >
              {Array.from({ length: room.capacity }).map((_, idx) => {
                const occupied = idx < room.current_count;
                return (
                  <div
                    key={idx}
                    className={cn(
                      "flex h-7 items-center justify-center rounded-lg border text-xs font-bold transition",
                      occupied
                        ? isFull
                          ? "border-red-300 bg-[#c8102e] text-white"
                          : "border-slate-800 bg-slate-900 text-white"
                        : isDisabled
                        ? "border-slate-200 bg-white/60 text-slate-400"
                        : "border-dashed border-emerald-400 bg-emerald-50 text-emerald-700"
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

        {/* Price Block */}
        <div className="mt-4 flex items-baseline justify-between gap-2">
          <div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900 tabular-nums">
              {formatPriceNumber(room.price)} đ
            </span>
            <span className="ml-1 text-sm font-medium text-slate-500">/ tháng</span>
          </div>
          <span className="text-xs font-bold text-slate-400 tabular-nums">{pct}% lấp đầy</span>
        </div>

        {/* Amenity chips */}
        {room.amenity_ids.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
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
        )}

        {room.note && (
          <p className="mt-2.5 text-sm italic text-slate-500 line-clamp-2">{room.note}</p>
        )}
      </div>

      {/* CTA Button */}
      <button
        type="button"
        disabled={isDisabled}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(room);
        }}
        className={cn(
          "mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-extrabold transition-all",
          isDisabled
            ? "bg-slate-100 text-slate-400 cursor-not-allowed"
            : "bg-[#c8102e] text-white shadow-xs hover:bg-[#a50d26]"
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
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </>
        )}
      </button>
    </div>
  );
}
