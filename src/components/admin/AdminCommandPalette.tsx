"use client";

import { useEffect, useMemo, useState } from "react";
import { Building2, Filter, Plus, Search, Sparkles, X } from "lucide-react";
import type { Building, PublicRoom } from "@/lib/types";
import type { AdminStatusFilter } from "@/components/admin/AdminTelemetryStrip";
import { formatBuildingName, getRoomVisualStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface AdminCommandPaletteProps {
  open: boolean;
  onClose: () => void;
  rooms: PublicRoom[];
  buildings: Building[];
  onSelectRoom: (room: PublicRoom) => void;
  onFilterBuilding: (buildingId: string) => void;
  onFilterStatus: (status: AdminStatusFilter) => void;
  onOpenBulkCreate: () => void;
}

type CommandItem =
  | { kind: "ROOM"; id: string; label: string; sub: string; room: PublicRoom }
  | { kind: "BUILDING"; id: string; label: string; sub: string; buildingId: string }
  | { kind: "STATUS"; id: string; label: string; sub: string; status: AdminStatusFilter }
  | { kind: "CREATE"; id: string; label: string; sub: string };

export function AdminCommandPalette({
  open,
  onClose,
  rooms,
  buildings,
  onSelectRoom,
  onFilterBuilding,
  onFilterStatus,
  onOpenBulkCreate,
}: AdminCommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const buildingMap = useMemo(() => new Map(buildings.map(b => [b.id, b])), [buildings]);

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: CommandItem[] = [];

    const matchedRooms = rooms
      .filter(r => {
        if (!q) return true;
        const bName = buildingMap.get(r.building_id)?.name.toLowerCase() ?? "";
        return (
          r.room_code.toLowerCase().includes(q) ||
          `tầng ${r.floor}`.includes(q) ||
          bName.includes(q)
        );
      })
      .slice(0, 8);

    for (const r of matchedRooms) {
      const b = buildingMap.get(r.building_id);
      const st = getRoomVisualStatus(r, b?.is_locked ?? false);
      const stText =
        st === "LOCKED" ? "Khóa" : st === "OVER" ? "Vượt chỗ" : st === "FULL" ? "Đầy" : "Còn trống";
      list.push({
        kind: "ROOM",
        id: `room-${r.id}`,
        label: `Phòng ${r.room_code}`,
        sub: `${b ? formatBuildingName(b.name) : ""} · Tầng ${r.floor} · ${r.current_count}/${r.capacity} (${stText})`,
        room: r,
      });
    }

    for (const b of buildings) {
      const bLabel = `${formatBuildingName(b.name)} (${b.code})`;
      if (!q || bLabel.toLowerCase().includes(q)) {
        list.push({
          kind: "BUILDING",
          id: `b-${b.id}`,
          label: `Lọc tòa ${bLabel}`,
          sub: b.is_locked ? "Đang khóa" : "Đang mở",
          buildingId: b.id,
        });
      }
    }

    const quickStatuses: Array<{ status: AdminStatusFilter; label: string }> = [
      { status: "ALL", label: "Hiện tất cả phòng" },
      { status: "AVAILABLE", label: "Lọc phòng còn trống" },
      { status: "OVER", label: "Lọc phòng vượt sức chứa" },
      { status: "LOCKED", label: "Lọc phòng đang khóa / bảo trì" },
    ];

    for (const qs of quickStatuses) {
      if (!q || qs.label.toLowerCase().includes(q)) {
        list.push({
          kind: "STATUS",
          id: `st-${qs.status}`,
          label: qs.label,
          sub: "Bộ lọc nhanh",
          status: qs.status,
        });
      }
    }

    if (!q || "tạo phòng".includes(q) || "thêm phòng".includes(q)) {
      list.push({
        kind: "CREATE",
        id: "create-bulk",
        label: "Thêm / Tạo phòng hàng loạt",
        sub: "Mở trình tạo phòng",
      });
    }

    return list;
  }, [query, rooms, buildings, buildingMap]);

  const safeIndex = Math.min(activeIndex, Math.max(0, items.length - 1));

  function executeItem(item: CommandItem) {
    if (item.kind === "ROOM") onSelectRoom(item.room);
    else if (item.kind === "BUILDING") onFilterBuilding(item.buildingId);
    else if (item.kind === "STATUS") onFilterStatus(item.status);
    else if (item.kind === "CREATE") onOpenBulkCreate();
    setQuery("");
    onClose();
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex(i => (items.length > 0 ? (i + 1) % items.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex(i => (items.length > 0 ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === "Enter" && items[safeIndex]) {
        e.preventDefault();
        executeItem(items[safeIndex]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/45 pt-[12vh] px-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={e => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Nhập mã phòng (201D10), tầng, tòa nhà hoặc lệnh lọc..."
            className="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-0.5">
          {items.length === 0 ? (
            <p className="py-8 text-center text-sm font-medium text-slate-500">
              Không tìm thấy kết quả phù hợp.
            </p>
          ) : (
            items.map((item, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => executeItem(item)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition",
                    active ? "bg-red-50 text-[#c8102e]" : "text-slate-800 hover:bg-slate-50"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.kind === "ROOM" ? (
                      <Sparkles className="h-4 w-4 shrink-0" />
                    ) : item.kind === "BUILDING" ? (
                      <Building2 className="h-4 w-4 shrink-0" />
                    ) : item.kind === "CREATE" ? (
                      <Plus className="h-4 w-4 shrink-0" />
                    ) : (
                      <Filter className="h-4 w-4 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{item.label}</p>
                      <p className="truncate text-xs text-slate-500 tabular-nums">{item.sub}</p>
                    </div>
                  </div>
                  {active && (
                    <kbd className="rounded bg-white border border-red-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#c8102e]">
                      Enter
                    </kbd>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
