"use client";

import { useState } from "react";
import { ArrowLeft, BedDouble, Lock, Wrench } from "lucide-react";
import type { Amenity, Building, PublicRoom } from "@/lib/types";
import { AmenityIcon } from "@/components/shared/AmenityIcon";
import { RoomPhotoPlaceholder } from "@/components/public/RoomPhotoPlaceholder";
import { formatBuildingName, formatPriceVnd, getRoomVisualStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface RoomDetailViewProps {
  room: PublicRoom;
  building?: Building;
  waveName: string;
  amenitiesMap: Map<string, Amenity>;
  portalOpen: boolean;
  onBack: () => void;
  onConfirmBooking: (room: PublicRoom) => void;
}

const GALLERY_SLOTS = [
  { id: "main", label: "Chưa có ảnh — Toàn cảnh phòng" },
  { id: "bed", label: "Chưa có ảnh — Khu vực giường ngủ" },
  { id: "desk", label: "Chưa có ảnh — Góc học tập" },
  { id: "bath", label: "Chưa có ảnh — Khu vệ sinh" },
];

export function RoomDetailView({
  room,
  building,
  waveName,
  amenitiesMap,
  portalOpen,
  onBack,
  onConfirmBooking,
}: RoomDetailViewProps) {
  const status = getRoomVisualStatus(room, building?.is_locked ?? false);
  const isMaintenance = room.capacity === 0;
  const isLocked = status === "LOCKED" && !isMaintenance;
  const isFull = status === "FULL" || status === "OVER";
  const isDisabled = !portalOpen || status !== "AVAILABLE";
  const freeBeds = Math.max(0, room.capacity - room.current_count);
  const effGender = room.fixed_gender ?? room.gender_type;

  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const genderText =
    effGender === "MALE"
      ? "Phòng Nam"
      : effGender === "FEMALE"
      ? "Phòng Nữ"
      : "Chưa phân giới tính";

  const statusText = isMaintenance
    ? "Phòng đang bảo trì"
    : isLocked
    ? "Phòng đang khóa"
    : isFull
    ? "Phòng đã đủ sinh viên"
    : `Còn ${freeBeds} / ${room.capacity} chỗ trống`;

  return (
    <div className="space-y-6 pb-24 lg:pb-8 animate-view-reveal">
      {/* Back bar */}
      <div className="flex items-center justify-between gap-4 border-b border-[#E2E6EC] pb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#14191F] hover:text-[#B8142C] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quay lại danh sách phòng</span>
        </button>
        <span className="text-sm text-[#5C6672] tabular-nums">
          {building ? `${formatBuildingName(building.name)}, ` : ""}Tầng {room.floor}
        </span>
      </div>

      {/* Main 2-column layout: Left = Gallery + Capacity + Amenities, Right = Sticky Order Summary */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Column */}
        <div className="space-y-8 lg:col-span-8">
          {/* Room Title */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#14191F] tabular-nums">
                Phòng {room.room_code}
              </h1>
              <span className="text-sm font-medium text-[#5C6672]">{genderText}</span>
              <span
                className={cn(
                  "text-sm font-semibold tabular-nums",
                  status === "AVAILABLE"
                    ? "text-[#166534]"
                    : isFull
                    ? "text-[#B8142C]"
                    : "text-[#5C6672]"
                )}
              >
                {statusText}
              </span>
            </div>
            {room.note && !/sprint|kiểm thử|dữ liệu mẫu|test tranh chấp|dùng để test/i.test(room.note) && (
              <p className="max-w-2xl text-sm text-[#5C6672] leading-relaxed">
                {room.note}
              </p>
            )}
          </div>

          {/* Photo Gallery Placeholders */}
          <section aria-label="Thư viện ảnh phòng" className="space-y-2.5">
            <RoomPhotoPlaceholder
              roomCode={room.room_code}
              capacity={room.capacity}
              label={GALLERY_SLOTS[activePhotoIdx].label}
              aspect="16/10"
              className="rounded-md"
            />
            <div className="grid grid-cols-4 gap-2.5">
              {GALLERY_SLOTS.map((slot, idx) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setActivePhotoIdx(idx)}
                  className={cn(
                    "rounded-md border px-2.5 py-2 text-left text-xs transition-colors",
                    activePhotoIdx === idx
                      ? "border-[#14191F] bg-[#14191F] text-white font-medium"
                      : "border-[#E2E6EC] bg-white text-[#5C6672] hover:border-[#14191F]"
                  )}
                >
                  <span className="block truncate">Ảnh {idx + 1}</span>
                  <span
                    className={cn(
                      "block truncate text-[11px]",
                      activePhotoIdx === idx ? "text-white/75" : "text-[#85909E]"
                    )}
                  >
                    Chưa có ảnh
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Read-only Room Occupancy Overview */}
          <section aria-label="Sức chứa hiện tại của phòng" className="space-y-3 border-t border-[#E2E6EC] pt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-[#14191F]">
                  Tình trạng chỗ ở trong phòng
                </h2>
                <p className="mt-0.5 text-sm text-[#5C6672]">
                  Đăng ký theo phòng — vị trí giường cụ thể sẽ được sắp xếp khi nhận phòng.
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-[#5C6672]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-[2px] border border-[#166534] bg-[#ECFDF5]" />
                  Còn trống ({freeBeds})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-[2px] bg-[#14191F]" />
                  Đã đăng ký ({Math.min(room.current_count, room.capacity)})
                </span>
              </div>
            </div>

            {room.capacity > 0 ? (
              <div className="cutaway-paper border border-[#CBD2DC] rounded-md p-4 sm:p-5">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                  {Array.from({ length: room.capacity }).map((_, idx) => {
                    const occupied = idx < room.current_count;
                    return (
                      <div
                        key={idx}
                        className={cn(
                          "flex items-center gap-2 rounded-md border px-3 py-2.5 text-xs font-medium",
                          occupied
                            ? "border-[#14191F] bg-[#14191F] text-white"
                            : isLocked || isMaintenance
                            ? "border-[#CBD2DC] bg-[#F1F3F5] text-[#5C6672]"
                            : "border-[#166534] bg-[#ECFDF5] text-[#166534]"
                        )}
                      >
                        <BedDouble className="h-4 w-4 shrink-0" />
                        <span>{occupied ? "Đã có người" : "Còn trống"}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="border border-[#E2E6EC] bg-[#F4F5F7] p-5 text-sm text-[#5C6672]">
                Phòng này hiện đang tạm ngừng tiếp nhận sinh viên để bảo trì.
              </div>
            )}
          </section>

          {/* Amenities List */}
          <section aria-label="Tiện ích phòng" className="space-y-3 border-t border-[#E2E6EC] pt-6">
            <h2 className="font-display text-xl font-bold text-[#14191F]">
              Tiện ích trong phòng
            </h2>
            {room.amenity_ids.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {room.amenity_ids.map(id => {
                  const am = amenitiesMap.get(id);
                  if (!am) return null;
                  return (
                    <div
                      key={id}
                      className="flex items-center gap-2.5 border border-[#E2E6EC] bg-white px-3.5 py-2.5 text-sm text-[#14191F]"
                    >
                      <AmenityIcon name={am.icon} className="h-4 w-4 shrink-0 text-[#5C6672]" />
                      <span className="font-medium">{am.name}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-[#5C6672]">
                Chưa cập nhật danh sách tiện ích cho phòng này.
              </p>
            )}
          </section>
        </div>

        {/* Right Column: Sticky Order Summary */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24">
          <div className="border border-[#CBD2DC] bg-white p-6 space-y-5">
            <div className="border-b border-[#E2E6EC] pb-4">
              <h2 className="font-display text-lg font-bold text-[#14191F]">
                Tóm tắt đơn đăng ký
              </h2>
              <p className="mt-1 text-sm text-[#5C6672]">{waveName}</p>
            </div>

            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-[#5C6672]">Phòng</dt>
                <dd className="font-semibold text-[#14191F] tabular-nums">
                  {room.room_code} ({building ? formatBuildingName(building.name) : `Tầng ${room.floor}`})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5C6672]">Vị trí</dt>
                <dd className="font-semibold text-[#14191F] tabular-nums">
                  Tầng {room.floor} · {genderText}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5C6672]">Tình trạng chỗ</dt>
                <dd
                  className={cn(
                    "font-semibold tabular-nums",
                    status === "AVAILABLE" ? "text-[#166534]" : isFull ? "text-[#B8142C]" : "text-[#5C6672]"
                  )}
                >
                  {isDisabled ? statusText : `Còn ${freeBeds} / ${room.capacity} chỗ`}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-[#E2E6EC] pt-3">
                <dt className="text-[#5C6672]">Phí nội trú</dt>
                <dd className="font-display text-xl font-bold text-[#14191F] tabular-nums">
                  {formatPriceVnd(room.price)} đ
                  <span className="font-sans text-xs font-normal text-[#5C6672]"> / tháng</span>
                </dd>
              </div>
            </dl>

            <button
              type="button"
              disabled={isDisabled}
              onClick={() => onConfirmBooking(room)}
              className={cn(
                "flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors",
                isDisabled
                  ? "cursor-not-allowed bg-[#E2E6EC] text-[#5C6672]"
                  : "bg-[#B8142C] text-white hover:bg-[#961024]"
              )}
            >
              {isMaintenance ? (
                <>
                  <Wrench className="h-4 w-4" />
                  <span>Phòng đang bảo trì</span>
                </>
              ) : isLocked ? (
                <>
                  <Lock className="h-4 w-4" />
                  <span>Phòng đang khóa</span>
                </>
              ) : isFull ? (
                <span>Phòng đã đủ sinh viên</span>
              ) : !portalOpen ? (
                <span>Cổng đăng ký đang đóng</span>
              ) : (
                <span>Chọn phòng này</span>
              )}
            </button>

            <p className="text-xs text-[#5C6672] leading-relaxed">
              Sau khi gửi thông tin, đơn sẽ ở trạng thái chờ Ban Quản lý KTX xét duyệt.
            </p>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Bar — unobstructed, zero floating pills */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#CBD2DC] bg-white px-4 py-3 lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-base font-bold text-[#14191F] tabular-nums">
              {formatPriceVnd(room.price)} đ
              <span className="font-sans text-xs font-normal text-[#5C6672]"> / tháng</span>
            </p>
            <p className="truncate text-xs text-[#5C6672]">
              Phòng {room.room_code} · {statusText}
            </p>
          </div>
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onConfirmBooking(room)}
            className={cn(
              "min-h-[44px] shrink-0 rounded-md px-5 text-sm font-semibold transition-colors",
              isDisabled
                ? "cursor-not-allowed bg-[#E2E6EC] text-[#5C6672]"
                : "bg-[#B8142C] text-white hover:bg-[#961024]"
            )}
          >
            {isDisabled ? "Không khả dụng" : "Chọn phòng này"}
          </button>
        </div>
      </div>
    </div>
  );
}
