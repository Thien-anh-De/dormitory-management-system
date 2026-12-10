"use client";

import { useMemo } from "react";
import { Building2, Lock } from "lucide-react";
import type { Building, PublicRoom } from "@/lib/types";
import { formatBuildingName, getRoomVisualStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface BuildingCutawayProps {
  buildings: Building[];
  rooms: PublicRoom[];
  matchedRoomIds: Set<string>;
  hasActiveFilters: boolean;
  selectedRoomId: string | null;
  onSelectRoom: (room: PublicRoom) => void;
  onHoverRoom?: (room: PublicRoom | null) => void;
}

export function BuildingCutaway({
  buildings,
  rooms,
  matchedRoomIds,
  hasActiveFilters,
  selectedRoomId,
  onSelectRoom,
  onHoverRoom,
}: BuildingCutawayProps) {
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
          .map(([floor, list]) => ({ floor, rooms: list }));

        const allRooms = floors.flatMap(f => f.rooms);
        const availableCount = allRooms.filter(
          r => getRoomVisualStatus(r, b.is_locked) === "AVAILABLE"
        ).length;
        const matchedCount = allRooms.filter(r => matchedRoomIds.has(r.id)).length;

        return {
          building: b,
          floors,
          totalRooms: allRooms.length,
          availableCount,
          matchedCount,
        };
      });
  }, [buildings, rooms, matchedRoomIds]);

  if (elevations.length === 0) {
    return (
      <div className="border-2 border-dashed border-[#18181b] bg-white p-12 text-center">
        <Building2 className="mx-auto mb-3 h-8 w-8 text-[#52525b]" />
        <p className="text-base font-extrabold text-[#111111]">
          Chưa có dữ liệu tòa nhà hoặc phòng.
        </p>
        <p className="mt-1 text-xs text-[#52525b]">
          Vui lòng thử làm mới hoặc kiểm tra lại bộ lọc tòa nhà.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {elevations.map(({ building, floors, totalRooms, availableCount, matchedCount }) => (
        <section key={building.id} className="border border-[#18181b] bg-white">
          {/* Building Elevation Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#18181b] bg-white px-4 py-3 sm:px-5">
            <div className="flex items-center gap-3">
              <span className="flex h-8 min-w-[44px] items-center justify-center bg-[#111111] px-2.5 font-mono text-xs font-extrabold text-white">
                {building.code}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold tracking-tight text-[#111111]">
                    {formatBuildingName(building.name)}
                  </h2>
                  {building.is_locked && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#c8102e] bg-red-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#c8102e]">
                      <Lock className="h-3 w-3" /> Đang khóa
                    </span>
                  )}
                </div>
                <p className="font-mono text-xs font-semibold text-[#52525b] tabular-nums">
                  {floors.length} tầng · {totalRooms} phòng ·{" "}
                  <span className="font-bold text-emerald-700">{availableCount} còn chỗ</span>
                </p>
              </div>
            </div>

            {hasActiveFilters && (
              <span className="rounded-[2px] border border-[#18181b] bg-[#f5f2eb] px-2.5 py-1 font-mono text-xs font-bold text-[#111111] tabular-nums">
                X-RAY KHỚP <strong className="text-[#c8102e]">{matchedCount}</strong>/{totalRooms}
              </span>
            )}
          </div>

          {/* Architectural Cutaway Floors */}
          <div className="blueprint-grid divide-y divide-[#18181b]">
            {floors.map(({ floor, rooms: floorRooms }) => {
              const floorAvail = floorRooms.filter(
                r => getRoomVisualStatus(r, building.is_locked) === "AVAILABLE"
              ).length;

              return (
                <div key={floor} className="flex flex-col sm:flex-row sm:items-stretch">
                  {/* Floor Axis Marker */}
                  <div className="flex items-center justify-between sm:flex-col sm:justify-center sm:w-20 shrink-0 border-b sm:border-b-0 sm:border-r border-[#18181b] bg-white px-3 py-2 sm:py-3 text-center">
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#52525b] block">
                        F{String(floor).padStart(2, "0")}
                      </span>
                      <span className="text-xs font-extrabold text-[#111111] tabular-nums">
                        Tầng {floor}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] font-bold text-emerald-700 tabular-nums sm:mt-1">
                      {floorAvail}/{floorRooms.length}
                    </span>
                  </div>

                  {/* Floor Rooms Grid */}
                  <div className="flex-1 p-3 sm:p-3.5">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                      {floorRooms.map(room => {
                        const status = getRoomVisualStatus(room, building.is_locked);
                        const isSelected = selectedRoomId === room.id;
                        const isDimmed = hasActiveFilters && !matchedRoomIds.has(room.id);
                        const effGender = room.fixed_gender ?? room.gender_type;
                        const freeBeds = Math.max(0, room.capacity - room.current_count);
                        const showMiniBeds = room.capacity > 0 && room.capacity <= 12;

                        const dotCls =
                          status === "LOCKED"
                            ? "bg-[#71717a]"
                            : status === "OVER"
                            ? "bg-amber-500"
                            : status === "FULL"
                            ? "bg-[#c8102e]"
                            : "bg-emerald-600";

                        return (
                          <button
                            key={room.id}
                            type="button"
                            onClick={() => onSelectRoom(room)}
                            onMouseEnter={() => onHoverRoom?.(room)}
                            onMouseLeave={() => onHoverRoom?.(null)}
                            className={cn(
                              "group relative flex flex-col justify-between rounded-[2px] border bg-white p-2.5 text-left transition-colors",
                              isDimmed
                                ? "opacity-25 border-dashed border-[#71717a] bg-[#f5f2eb] hover:opacity-70"
                                : "border-[#d4d0c8] hover:border-[#18181b]",
                              isSelected &&
                                "opacity-100 border-[#c8102e] outline-1 outline-[#c8102e] bg-[#c8102e]/[0.04]"
                            )}
                          >
                            {/* Top: Code + Gender */}
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="inline-flex items-center gap-1.5 font-mono text-sm font-extrabold text-[#111111]">
                                <span className={cn("h-2 w-2 rounded-full shrink-0", dotCls)} />
                                {room.room_code}
                              </span>
                              <span
                                className={cn(
                                  "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                                  effGender === "MALE"
                                    ? "bg-sky-100 text-sky-900"
                                    : effGender === "FEMALE"
                                    ? "bg-rose-100 text-rose-900"
                                    : "bg-[#ebe7de] text-[#52525b]"
                                )}
                              >
                                {effGender === "MALE" ? "Nam" : effGender === "FEMALE" ? "Nữ" : "Trống"}
                              </span>
                            </div>

                            {/* Middle: Visual Bed Slots */}
                            <div className="my-2">
                              {showMiniBeds ? (
                                <div className="flex flex-wrap gap-1">
                                  {Array.from({ length: room.capacity }).map((_, idx) => {
                                    const occupied = idx < room.current_count;
                                    return (
                                      <span
                                        key={idx}
                                        className={cn(
                                          "h-2.5 flex-1 min-w-[10px] border",
                                          occupied
                                            ? status === "FULL"
                                              ? "border-[#c8102e] bg-[#c8102e]"
                                              : "border-[#111111] bg-[#111111]"
                                            : status === "LOCKED"
                                            ? "border-[#d4d0c8] bg-[#ebe7de]"
                                            : "border-emerald-700 bg-emerald-50"
                                        )}
                                      />
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="h-1.5 w-full overflow-hidden bg-[#ebe7de]">
                                  <div
                                    className={cn("h-full", dotCls)}
                                    style={{
                                      width: `${
                                        room.capacity > 0
                                          ? Math.min(100, Math.round((room.current_count / room.capacity) * 100))
                                          : 0
                                      }%`,
                                    }}
                                  />
                                </div>
                              )}
                            </div>

                            {/* Bottom: Beds left + Price */}
                            <div className="flex items-center justify-between gap-1 font-mono text-[11px] font-bold tabular-nums">
                              <span
                                className={cn(
                                  status === "AVAILABLE"
                                    ? "text-emerald-700"
                                    : status === "FULL"
                                    ? "text-[#c8102e]"
                                    : "text-[#52525b]"
                                )}
                              >
                                {status === "LOCKED"
                                  ? "Khóa"
                                  : status === "FULL"
                                  ? "Đầy"
                                  : `Còn ${freeBeds}/${room.capacity}`}
                              </span>
                              <span className="text-[#52525b]">
                                {Math.round(room.price / 1000)}k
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
