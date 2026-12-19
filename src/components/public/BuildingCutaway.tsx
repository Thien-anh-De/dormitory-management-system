"use client";

import { useMemo, useState } from "react";
import { Building2, Lock } from "lucide-react";
import type { Building, PublicRoom } from "@/lib/types";
import { formatBuildingName, formatPriceVnd, getRoomVisualStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface BuildingCutawayProps {
  buildings: Building[];
  rooms: PublicRoom[];
  matchedRoomIds: Set<string>;
  hasActiveFilters: boolean;
  selectedRoomId: string | null;
  onSelectRoom: (room: PublicRoom) => void;
}

/**
 * Signature Differentiator: Mặt cắt tòa nhà (Architectural Building Cutaway)
 * Interactive architectural elevation: Roof beam -> Clickable floors -> Corridors -> Rooms with live mini bed slots.
 */
export function BuildingCutaway({
  buildings,
  rooms,
  matchedRoomIds,
  hasActiveFilters,
  selectedRoomId,
  onSelectRoom,
}: BuildingCutawayProps) {
  const [focusedFloorKey, setFocusedFloorKey] = useState<string | null>(null);

  const elevations = useMemo(() => {
    const byB = new Map<string, Map<number, PublicRoom[]>>();
    for (const r of rooms) {
      let floorMap = byB.get(r.building_id);
      if (!floorMap) {
        floorMap = new Map();
        byB.set(r.building_id, floorMap);
      }
      const list = floorMap.get(r.floor) ?? [];
      list.push(r);
      floorMap.set(r.floor, list);
    }

    return buildings
      .filter(b => byB.has(b.id))
      .map(b => {
        const floors = Array.from(byB.get(b.id)!.entries())
          .sort(([f1], [f2]) => f2 - f1)
          .map(([floor, list]) => ({
            floor,
            rooms: [...list].sort((a, z) => a.room_code.localeCompare(z.room_code)),
          }));

        const allRooms = floors.flatMap(f => f.rooms);
        const freeBeds = allRooms.reduce((sum, r) => {
          if (r.is_locked || b.is_locked || r.capacity <= 0) return sum;
          return sum + Math.max(0, r.capacity - r.current_count);
        }, 0);
        const availableRooms = allRooms.filter(
          r => getRoomVisualStatus(r, b.is_locked) === "AVAILABLE"
        ).length;

        return {
          building: b,
          floors,
          totalRooms: allRooms.length,
          availableRooms,
          freeBeds,
        };
      });
  }, [buildings, rooms]);

  if (elevations.length === 0) {
    return (
      <div className="border border-dashed border-[#CBD2DC] bg-white px-6 py-14 text-center">
        <Building2 className="mx-auto mb-3 h-8 w-8 text-[#85909E]" />
        <p className="font-display text-lg font-semibold text-[#14191F]">
          Không có tòa nhà nào khớp bộ lọc hiện tại
        </p>
        <p className="mt-1 text-sm text-[#5C6672]">
          Xóa bớt điều kiện lọc tòa nhà hoặc tiện ích để xem toàn bộ mặt cắt ký túc xá.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-view-reveal">
      {/* Legend strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6EC] pb-3 text-xs text-[#5C6672]">
        <p>
          Bấm vào một tầng để tập trung xem tầng đó, hoặc bấm trực tiếp vào phòng để xem chi tiết và đăng ký.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] border border-[#166534] bg-[#ECFDF5]" />
            Giường trống
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#14191F]" />
            Đã có người
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] border border-[#CBD2DC] bg-[#F4F5F7] hatch-locked" />
            Phòng khóa
          </span>
        </div>
      </div>

      {elevations.map(({ building, floors, totalRooms, availableRooms, freeBeds }) => (
        <section
          key={building.id}
          aria-label={`Mặt cắt ${formatBuildingName(building.name)}`}
          className="border border-[#CBD2DC] border-t-4 border-t-[#14191F] bg-white"
        >
          {/* Architectural Roof Beam / Elevation Header */}
          <div className="flex flex-col gap-3 border-b border-[#E2E6EC] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-baseline gap-3 flex-wrap">
              <h2 className="font-display text-xl font-bold tracking-tight text-[#14191F]">
                {formatBuildingName(building.name)}
              </h2>
              <span className="text-sm text-[#5C6672] tabular-nums">
                {floors.length} tầng, {totalRooms} phòng
              </span>
              {building.is_locked ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B8142C]">
                  <Lock className="h-3.5 w-3.5" />
                  Tòa đang khóa
                </span>
              ) : (
                <span className="text-sm font-semibold text-[#166534] tabular-nums">
                  Còn {freeBeds} giường trống ({availableRooms} phòng)
                </span>
              )}
            </div>

            {/* Interactive Floor Quick-Focus Strip */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFocusedFloorKey(null)}
                className={cn(
                  "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                  focusedFloorKey === null
                    ? "bg-[#14191F] text-white"
                    : "border border-[#E2E6EC] text-[#5C6672] hover:border-[#14191F] hover:text-[#14191F]"
                )}
              >
                Tất cả tầng
              </button>
              {floors.map(({ floor }) => {
                const key = `${building.id}-${floor}`;
                const isFocused = focusedFloorKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFocusedFloorKey(isFocused ? null : key)}
                    className={cn(
                      "rounded px-2.5 py-1 text-xs font-medium tabular-nums transition-colors",
                      isFocused
                        ? "bg-[#B8142C] text-white"
                        : "border border-[#E2E6EC] text-[#5C6672] hover:border-[#14191F] hover:text-[#14191F]"
                    )}
                  >
                    Tầng {floor}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Architectural Cutaway Floors */}
          <div className="cutaway-paper divide-y divide-[#CBD2DC]">
            {floors.map(({ floor, rooms: floorRooms }) => {
              const key = `${building.id}-${floor}`;
              const isHiddenByFocus =
                focusedFloorKey !== null &&
                focusedFloorKey.startsWith(`${building.id}-`) &&
                focusedFloorKey !== key;

              if (isHiddenByFocus) return null;

              const floorFreeBeds = floorRooms.reduce((sum, r) => {
                if (r.is_locked || building.is_locked || r.capacity <= 0) return sum;
                return sum + Math.max(0, r.capacity - r.current_count);
              }, 0);

              return (
                <div key={floor} className="flex flex-col sm:flex-row sm:items-stretch">
                  {/* Left Elevation Axis */}
                  <button
                    type="button"
                    onClick={() => setFocusedFloorKey(focusedFloorKey === key ? null : key)}
                    className={cn(
                      "flex items-center justify-between border-b border-[#E2E6EC] bg-[#FAFAFA] px-4 py-2.5 text-left transition-colors hover:bg-[#F4F5F7] sm:w-28 sm:shrink-0 sm:flex-col sm:items-start sm:justify-center sm:border-b-0 sm:border-r",
                      focusedFloorKey === key && "bg-[#FDF2F4]"
                    )}
                  >
                    <span className="font-display text-base font-bold text-[#14191F] tabular-nums">
                      Tầng {floor}
                    </span>
                    <span className="text-xs font-medium text-[#166534] tabular-nums sm:mt-1">
                      {floorFreeBeds > 0 ? `${floorFreeBeds} giường trống` : "Hết chỗ"}
                    </span>
                  </button>

                  {/* Corridor + Rooms Row */}
                  <div className="flex-1 p-3.5 sm:p-4">
                    <div className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {floorRooms.map(room => {
                        const status = getRoomVisualStatus(room, building.is_locked);
                        const isSelected = selectedRoomId === room.id;
                        const isDimmed = hasActiveFilters && !matchedRoomIds.has(room.id);
                        const effGender = room.fixed_gender ?? room.gender_type;
                        const freeBeds = Math.max(0, room.capacity - room.current_count);
                        const isLocked = status === "LOCKED";
                        const isFull = status === "FULL" || status === "OVER";

                        return (
                          <button
                            key={room.id}
                            type="button"
                            onClick={() => onSelectRoom(room)}
                            className={cn(
                              "group relative flex flex-col justify-between rounded-md border bg-white p-3.5 text-left transition-colors",
                              isLocked && "hatch-locked bg-[#FAFAFA]",
                              isDimmed
                                ? "opacity-30 border-dashed border-[#CBD2DC] hover:opacity-75"
                                : "border-[#CBD2DC] hover:border-[#14191F]",
                              isSelected && "opacity-100 border-2 border-[#B8142C] bg-[#FDF2F4]/40"
                            )}
                          >
                            {/* Top line: Room code + Gender */}
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-display text-lg font-bold tracking-tight text-[#14191F] tabular-nums">
                                {room.room_code}
                              </span>
                              <span className="text-xs font-medium text-[#5C6672]">
                                {effGender === "MALE"
                                  ? "Nam"
                                  : effGender === "FEMALE"
                                  ? "Nữ"
                                  : "Linh hoạt"}
                              </span>
                            </div>

                            {/* Architectural Mini Bed Plan */}
                            <div className="my-3">
                              {room.capacity > 0 && room.capacity <= 12 ? (
                                <div className="grid grid-cols-4 gap-1.5">
                                  {Array.from({ length: room.capacity }).map((_, idx) => {
                                    const occupied = idx < room.current_count;
                                    return (
                                      <span
                                        key={idx}
                                        className={cn(
                                          "h-3 rounded-[2px] border",
                                          isLocked
                                            ? "border-[#CBD2DC] bg-[#E2E6EC]"
                                            : occupied
                                            ? isFull
                                              ? "border-[#B8142C] bg-[#B8142C]"
                                              : "border-[#14191F] bg-[#14191F]"
                                            : "border-[#166534] bg-[#ECFDF5]"
                                        )}
                                      />
                                    );
                                  })}
                                </div>
                              ) : (
                                <p className="text-xs text-[#5C6672]">
                                  {room.capacity === 0 ? "Đang bảo trì" : `${room.current_count}/${room.capacity} giường`}
                                </p>
                              )}
                            </div>

                            {/* Bottom line: Free beds + Price */}
                            <div className="flex items-baseline justify-between gap-2 border-t border-[#E2E6EC] pt-2.5 text-xs tabular-nums">
                              <span
                                className={cn(
                                  "font-semibold",
                                  status === "AVAILABLE"
                                    ? "text-[#166534]"
                                    : isFull
                                    ? "text-[#B8142C]"
                                    : "text-[#5C6672]"
                                )}
                              >
                                {isLocked
                                  ? "Đang khóa"
                                  : isFull
                                  ? "Đã đầy"
                                  : `Còn ${freeBeds}/${room.capacity} giường`}
                              </span>
                              <span className="font-semibold text-[#14191F]">
                                {formatPriceVnd(room.price)} đ
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
