"use client";

import { useEffect, useMemo, useState } from "react";
import { Building2, Lock } from "lucide-react";
import type { Building, PublicRoom } from "@/lib/types";
import {
  MOCK_DEMO_ROOMS_PAYLOAD,
  MOCK_TIMELINE_BY_ROOM_MONTH,
  MOCK_TIMELINE_BY_ROOM_TERM,
  MOCK_TIMELINE_MONTH_COLS,
  MOCK_TIMELINE_TERM_COLS,
  type TimelineBar,
} from "@/lib/mock-demo-data";
import { formatBuildingName } from "@/lib/formatters";
import { cn } from "@/lib/utils";

type TimeScale = "TERM" | "MONTH";

const BAR_STYLES: Record<TimelineBar["status"], string> = {
  OCCUPIED: "bg-[#166534] text-white border border-[#14532D]",
  PENDING: "bg-[#FFF7ED] text-[#9A3412] border border-[#FDBA74]",
  EXPIRING: "bg-[#FDF2F4] text-[#B8142C] border border-[#F2BFC7]",
  LOCKED: "bg-[#F1F3F5] text-[#475569] border border-[#CBD2DC] hatch-locked",
};

/**
 * Lịch chiếm phòng dạng Timeline (Hotel PMS Tape Chart — điểm nhấn của khu vực Quản lý)
 * Hàng = phòng (nhóm theo tòa & tầng), Cột = thời gian (chuyển đổi giữa Kỳ / Tháng),
 * Mỗi giường hoặc khoảng ở là một thanh ngang rõ ràng.
 */
export default function AdminTimelinePage() {
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [buildingFilter, setBuildingFilter] = useState<string>("ALL");
  const [scale, setScale] = useState<TimeScale>("TERM");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/rooms")
      .then(r => (r.ok ? r.json() : null))
      .then(json => {
        if (!active) return;
        if (json?.rooms?.length) {
          setBuildings(json.buildings ?? []);
          setRooms(json.rooms ?? []);
        } else {
          setBuildings(MOCK_DEMO_ROOMS_PAYLOAD.buildings);
          setRooms(MOCK_DEMO_ROOMS_PAYLOAD.rooms);
        }
      })
      .catch(() => {
        if (active) {
          setBuildings(MOCK_DEMO_ROOMS_PAYLOAD.buildings);
          setRooms(MOCK_DEMO_ROOMS_PAYLOAD.rooms);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const columns = scale === "TERM" ? MOCK_TIMELINE_TERM_COLS : MOCK_TIMELINE_MONTH_COLS;
  const colCount = columns.length;
  const mockSource =
    scale === "TERM" ? MOCK_TIMELINE_BY_ROOM_TERM : MOCK_TIMELINE_BY_ROOM_MONTH;

  const buildingsMap = useMemo(
    () => new Map(buildings.map(b => [b.id, b])),
    [buildings]
  );

  const groupedRooms = useMemo(() => {
    const filtered = rooms
      .filter(r => buildingFilter === "ALL" || r.building_id === buildingFilter)
      .sort((a, b) => a.building_id.localeCompare(b.building_id) || b.floor - a.floor || a.room_code.localeCompare(b.room_code));

    const map = new Map<string, PublicRoom[]>();
    for (const r of filtered) {
      const list = map.get(r.building_id) ?? [];
      list.push(r);
      map.set(r.building_id, list);
    }
    return Array.from(map.entries()).map(([bId, bRooms]) => ({
      building: buildingsMap.get(bId),
      rooms: bRooms,
    }));
  }, [rooms, buildingFilter, buildingsMap]);

  const getBarsForRoom = (room: PublicRoom): TimelineBar[] => {
    const mock = mockSource[room.room_code];
    if (mock) return mock;

    const b = buildingsMap.get(room.building_id);
    if (room.is_locked || b?.is_locked) {
      return [
        {
          id: `auto-lock-${room.id}`,
          status: "LOCKED",
          label: "Phòng đang khóa / bảo trì",
          startSlot: 0,
          spanSlots: Math.max(2, Math.floor(colCount / 2)),
        },
      ];
    }

    if (room.current_count > 0) {
      // Render per-bed bars (up to 4 beds shown cleanly so rows stay compact)
      const count = Math.min(room.current_count, 4);
      const bars: TimelineBar[] = Array.from({ length: count }).map((_, i) => ({
        id: `auto-bed-${room.id}-${i}`,
        bedLabel: `G${i + 1}`,
        status: "OCCUPIED",
        label: `Đang lưu trú (mẫu)`,
        startSlot: 0,
        spanSlots: colCount,
      }));
      return bars;
    }

    return [];
  };

  if (loading) {
    return <div className="skeleton h-[520px] rounded-md" />;
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="arch-panel flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#5C6672]" />
            <select
              aria-label="Lọc theo tòa nhà"
              value={buildingFilter}
              onChange={e => setBuildingFilter(e.target.value)}
              className="h-9 rounded-md border border-[#CBD2DC] bg-white px-3 text-sm font-medium text-[#14191F] focus:border-[#B8142C] focus:outline-none"
            >
              <option value="ALL">Tất cả tòa nhà</option>
              {buildings.map(b => (
                <option key={b.id} value={b.id}>
                  {formatBuildingName(b.name)} ({b.code})
                </option>
              ))}
            </select>
          </div>

          <div
            role="tablist"
            aria-label="Chế độ xem thời gian"
            className="inline-flex rounded-md border border-[#CBD2DC] bg-[#FAFAFA] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={scale === "TERM"}
              onClick={() => setScale("TERM")}
              className={cn(
                "h-7 rounded px-3 text-xs font-semibold transition-colors",
                scale === "TERM" ? "bg-[#14191F] text-white" : "text-[#5C6672] hover:text-[#14191F]"
              )}
            >
              Theo Kỳ (10 tuần)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={scale === "MONTH"}
              onClick={() => setScale("MONTH")}
              className={cn(
                "h-7 rounded px-3 text-xs font-semibold transition-colors",
                scale === "MONTH" ? "bg-[#14191F] text-white" : "text-[#5C6672] hover:text-[#14191F]"
              )}
            >
              Theo Tháng (6 tháng)
            </button>
          </div>

          <span className="text-xs text-[#5C6672]">
            Dữ liệu mẫu minh họa khoảng ở từng giường
          </span>
        </div>

        {/* Semantic Legend */}
        <div className="flex flex-wrap items-center gap-3.5 text-xs text-[#5C6672]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-3 rounded-[2px] bg-[#166534]" />
            Đang ở
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-3 rounded-[2px] border border-[#FDBA74] bg-[#FFF7ED]" />
            Chờ duyệt
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-3 rounded-[2px] border border-[#F2BFC7] bg-[#FDF2F4]" />
            Sắp trả phòng
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-3 rounded-[2px] border border-[#CBD2DC] bg-[#F1F3F5] hatch-locked" />
            Khóa / Bảo trì
          </span>
        </div>
      </div>

      {/* Occupancy Tape Chart */}
      <div className="space-y-5">
        {groupedRooms.map(({ building, rooms: bRooms }) => (
          <section
            key={building?.id ?? "unknown"}
            className="overflow-x-auto border border-[#CBD2DC] border-t-4 border-t-[#14191F] bg-white"
          >
            <div className="min-w-[920px]">
              {/* Building bar header */}
              <div className="flex items-center justify-between border-b border-[#E2E6EC] px-4 py-3">
                <div className="flex items-baseline gap-2.5">
                  <h2 className="font-display text-lg font-bold text-[#14191F]">
                    {building ? formatBuildingName(building.name) : "Khu nhà"}
                  </h2>
                  <span className="text-xs text-[#5C6672] tabular-nums">
                    {bRooms.length} phòng
                  </span>
                </div>
                <span className="text-xs font-medium text-[#5C6672]">
                  {scale === "TERM" ? "Học kỳ I — 2026–2027" : "09/2026 – 02/2027"}
                </span>
              </div>

              {/* Sticky-style Time Axis Header */}
              <div className="grid grid-cols-12 border-b border-[#CBD2DC] bg-[#FAFAFA] text-xs">
                <div className="col-span-3 border-r border-[#CBD2DC] px-4 py-2.5 font-semibold text-[#5C6672]">
                  Phòng / Sĩ số
                </div>
                <div
                  className="col-span-9 grid divide-x divide-[#E2E6EC]"
                  style={{ gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))` }}
                >
                  {columns.map((col, idx) => (
                    <div
                      key={col.key}
                      className={cn(
                        "px-1.5 py-2 text-center tabular-nums",
                        idx === 1 && "bg-[#FDF2F4]/60"
                      )}
                    >
                      <span className={cn("block font-semibold", idx === 1 ? "text-[#B8142C]" : "text-[#14191F]")}>
                        {col.label}
                      </span>
                      <span className="block text-[11px] text-[#5C6672]">{col.sub}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Room Rows with Stacked Per-Bed Bars */}
              <div className="divide-y divide-[#E2E6EC]">
                {bRooms.map(room => {
                  const bars = getBarsForRoom(room);
                  const rowHeight = Math.max(46, bars.length * 28 + 16);

                  return (
                    <div key={room.id} className="grid grid-cols-12 items-stretch hover:bg-[#FAFAFA]/70">
                      {/* Left Room Info */}
                      <div className="col-span-3 flex items-center justify-between gap-2 border-r border-[#CBD2DC] px-4 py-2.5">
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-[#14191F] tabular-nums">
                            {room.room_code}
                          </p>
                          <p className="text-xs text-[#5C6672] tabular-nums">
                            Tầng {room.floor} ·{" "}
                            {room.gender_type === "MALE"
                              ? "Nam"
                              : room.gender_type === "FEMALE"
                              ? "Nữ"
                              : "Linh hoạt"}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-[#14191F] tabular-nums">
                          {room.is_locked ? (
                            <span className="inline-flex items-center gap-1 text-[#475569]">
                              <Lock className="h-3.5 w-3.5" />
                              Khóa
                            </span>
                          ) : (
                            `${room.current_count}/${room.capacity}`
                          )}
                        </span>
                      </div>

                      {/* Right Timeline Track */}
                      <div className="relative col-span-9" style={{ minHeight: `${rowHeight}px` }}>
                        {/* Background time grid columns */}
                        <div
                          className="absolute inset-0 grid divide-x divide-[#E2E6EC]/80"
                          style={{ gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))` }}
                        >
                          {columns.map((col, idx) => (
                            <div
                              key={col.key}
                              className={cn(idx === 1 && "bg-[#FDF2F4]/25")}
                            />
                          ))}
                        </div>

                        {/* Current week vertical marker */}
                        <div
                          aria-hidden="true"
                          style={{ left: `${(1.5 / colCount) * 100}%` }}
                          className="pointer-events-none absolute inset-y-0 z-10 w-px bg-[#B8142C]/50"
                        />

                        {/* Stacked bed / stay bars */}
                        {bars.length > 0 ? (
                          <div className="relative z-20 flex flex-col gap-1.5 py-2">
                            {bars.map(bar => (
                              <div key={bar.id} className="relative h-6">
                                <div
                                  style={{
                                    left: `${(bar.startSlot / colCount) * 100}%`,
                                    width: `${(bar.spanSlots / colCount) * 100}%`,
                                  }}
                                  className="absolute inset-y-0 px-1"
                                >
                                  <div
                                    title={`${bar.bedLabel ? `${bar.bedLabel} · ` : ""}${bar.label}${bar.sublabel ? ` — ${bar.sublabel}` : ""}`}
                                    className={cn(
                                      "flex h-full items-center gap-1.5 truncate rounded-[3px] px-2 text-[11px] font-medium",
                                      BAR_STYLES[bar.status]
                                    )}
                                  >
                                    {bar.bedLabel && (
                                      <span className="shrink-0 font-bold tabular-nums opacity-90">
                                        {bar.bedLabel}
                                      </span>
                                    )}
                                    <span className="truncate">{bar.label}</span>
                                    {bar.sublabel && (
                                      <span className="ml-auto hidden shrink-0 text-[10px] opacity-80 xl:inline">
                                        {bar.sublabel}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="relative z-20 flex h-full items-center px-3 text-xs text-[#64707D]">
                            Trống toàn bộ giường trong giai đoạn này
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        ))}

        {groupedRooms.length === 0 && (
          <div className="border border-dashed border-[#CBD2DC] bg-white p-12 text-center">
            <p className="font-display text-lg font-bold text-[#14191F]">
              Không có phòng thuộc tòa nhà đã chọn
            </p>
            <p className="mt-1 text-sm text-[#5C6672]">
              Chọn Tất cả tòa nhà để xem lại toàn bộ lịch chiếm phòng.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
