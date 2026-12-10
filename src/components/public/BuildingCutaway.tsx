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
        // Architectural elevation: highest floor on top, lowest at bottom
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
      <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
        <Building2 className="mx-auto mb-3 h-9 w-9 text-slate-300" />
        <p className="text-base font-extrabold text-slate-900">
          Chưa có dữ liệu tòa nhà hoặc phòng.
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Vui lòng thử làm mới hoặc kiểm tra lại bộ lọc tòa nhà.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {elevations.map(({ building, floors, totalRooms, availableCount, matchedCount }) => (
        <section
          key={building.id}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
        >
          {/* Building Elevation Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 min-w-[44px] items-center justify-center rounded-xl bg-slate-900 px-2.5 font-mono text-sm font-extrabold text-white">
                {building.code}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                    {formatBuildingName(building.name)}
                  </h2>
                  {building.is_locked && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-[11px] font-bold text-[#c8102e]">
                      <Lock className="h-3 w-3" /> Đang khóa
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-slate-500 tabular-nums">
                  {floors.length} tầng · {totalRooms} phòng ·{" "}
                  <span className="text-emerald-700 font-bold">{availableCount} còn chỗ</span>
                </p>
              </div>
            </div>

            {hasActiveFilters && (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700 tabular-nums">
                Khớp <strong className="text-[#c8102e]">{matchedCount}</strong> / {totalRooms} phòng
              </span>
            )}
          </div>

          {/* Architectural Cutaway Floors */}
          <div className="blueprint-grid divide-y divide-slate-200/80">
            {floors.map(({ floor, rooms: floorRooms }) => {
              const floorAvail = floorRooms.filter(
                r => getRoomVisualStatus(r, building.is_locked) === "AVAILABLE"
              ).length;

              return (
                <div
                  key={floor}
                  className="flex flex-col sm:flex-row sm:items-stretch"
                >
                  {/* Floor Axis Marker */}
                  <div className="flex items-center justify-between sm:flex-col sm:justify-center sm:w-20 shrink-0 border-b sm:border-b-0 sm:border-r border-slate-200/80 bg-white/80 px-3.5 py-2 sm:py-3 text-center">
                    <div>
                      <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-slate-400 block">
                        F{String(floor).padStart(2, "0")}
                      </span>
                      <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                        Tầng {floor}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-700 tabular-nums sm:mt-1">
                      {floorAvail}/{floorRooms.length} trống
                    </span>
                  </div>

                  {/* Floor Rooms Grid */}
                  <div className="flex-1 p-3 sm:p-3.5">
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                      {floorRooms.map(room => {
                        const status = getRoomVisualStatus(room, building.is_locked);
                        const isSelected = selectedRoomId === room.id;
                        const isDimmed = hasActiveFilters && !matchedRoomIds.has(room.id);
                        const effGender = room.fixed_gender ?? room.gender_type;
                        const freeBeds = Math.max(0, room.capacity - room.current_count);
                        const showMiniBeds = room.capacity > 0 && room.capacity <= 12;

                        const dotCls =
                          status === "LOCKED"
                            ? "bg-slate-400"
                            : status === "OVER"
                            ? "bg-amber-500"
                            : status === "FULL"
                            ? "bg-[#c8102e]"
                            : "bg-emerald-500";

                        return (
                          <button
                            key={room.id}
                            type="button"
                            onClick={() => onSelectRoom(room)}
                            onMouseEnter={() => onHoverRoom?.(room)}
                            onMouseLeave={() => onHoverRoom?.(null)}
                            className={cn(
                              "group relative flex flex-col justify-between rounded-xl border bg-white p-3 text-left transition-all duration-150",
                              isDimmed
                                ? "opacity-25 border-dashed border-slate-300 bg-slate-50/70 hover:opacity-65"
                                : "border-slate-200 hover:-translate-y-0.5 hover:border-slate-400 hover:shadow-sm",
                              isSelected &&
                                "opacity-100 border-[#c8102e] ring-2 ring-[#c8102e]/20 bg-red-50/15 shadow-sm"
                            )}
                          >
                            {/* Top: Code + Gender */}
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="inline-flex items-center gap-1.5 font-mono text-[15px] font-extrabold text-slate-900">
                                <span className={cn("h-2 w-2 rounded-full shrink-0", dotCls)} />
                                {room.room_code}
                              </span>
                              <span
                                className={cn(
                                  "rounded-md px-1.5 py-0.5 text-[11px] font-bold",
                                  effGender === "MALE"
                                    ? "bg-sky-50 text-sky-700"
                                    : effGender === "FEMALE"
                                    ? "bg-rose-50 text-rose-700"
                                    : "bg-slate-100 text-slate-600"
                                )}
                              >
                                {effGender === "MALE" ? "Nam" : effGender === "FEMALE" ? "Nữ" : "Trống"}
                              </span>
                            </div>

                            {/* Middle: Visual Bed Slots */}
                            <div className="my-2.5">
                              {showMiniBeds ? (
                                <div className="flex flex-wrap gap-1">
                                  {Array.from({ length: room.capacity }).map((_, idx) => {
                                    const occupied = idx < room.current_count;
                                    return (
                                      <span
                                        key={idx}
                                        className={cn(
                                          "h-2.5 flex-1 min-w-[10px] rounded-[3px] border transition-colors",
                                          occupied
                                            ? status === "FULL"
                                              ? "border-[#c8102e] bg-[#c8102e]"
                                              : "border-slate-800 bg-slate-800"
                                            : status === "LOCKED"
                                            ? "border-slate-200 bg-slate-100"
                                            : "border-emerald-500 bg-emerald-50"
                                        )}
                                      />
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className={cn("h-full rounded-full", dotCls)}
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
                            <div className="flex items-center justify-between gap-1 text-xs font-bold tabular-nums">
                              <span
                                className={cn(
                                  status === "AVAILABLE"
                                    ? "text-emerald-700"
                                    : status === "FULL"
                                    ? "text-[#c8102e]"
                                    : "text-slate-500"
                                )}
                              >
                                {status === "LOCKED"
                                  ? "Đang khóa"
                                  : status === "FULL"
                                  ? "Đã đầy"
                                  : `Còn ${freeBeds}/${room.capacity}`}
                              </span>
                              <span className="text-slate-500">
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
