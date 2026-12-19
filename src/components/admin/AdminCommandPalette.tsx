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
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#14191F]/45 pt-[12vh] px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={e => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden border border-[#CBD2DC] bg-white shadow-xl rounded-md"
      >
        <div className="flex items-center gap-3 border-b border-[#E2E6EC] px-4 py-3">
          <Search className="h-4 w-4 text-[#64707D] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Nhập mã phòng (201D10), tầng, tòa nhà hoặc lệnh lọc..."
            className="w-full bg-transparent text-sm font-medium text-[#14191F] placeholder:text-[#85909E] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tìm nhanh"
            className="rounded p-1 text-[#5C6672] hover:bg-[#F4F5F7] hover:text-[#14191F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-1.5 space-y-0.5">
          {items.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#5C6672]">
              Không tìm thấy kết quả phù hợp. Thử nhập mã phòng khác.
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
                    "flex w-full items-center justify-between gap-3 rounded px-3 py-2 text-left transition-colors",
                    active ? "bg-[#FDF2F4] text-[#B8142C]" : "text-[#14191F] hover:bg-[#FAFAFA]"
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
                      <p className="truncate text-sm font-semibold">{item.label}</p>
                      <p className="truncate text-xs text-[#5C6672] tabular-nums">{item.sub}</p>
                    </div>
                  </div>
                  {active && (
                    <kbd className="rounded border border-[#F2BFC7] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#B8142C]">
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
