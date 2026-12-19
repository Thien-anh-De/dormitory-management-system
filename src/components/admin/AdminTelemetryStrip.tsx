"use client";

import { Command, Grid2x2, LayoutGrid } from "lucide-react";
import { ROOM_STATUS_META } from "@/lib/admin-ui";
import { cn } from "@/lib/utils";

export type AdminStatusFilter = "ALL" | "AVAILABLE" | "FULL" | "OVER" | "LOCKED";
export type AdminDensityMode = "OVERVIEW" | "DETAIL";

interface AdminTelemetryStripProps {
  counts: {
    total: number;
    available: number;
    full: number;
    over: number;
    locked: number;
  };
  statusFilter: AdminStatusFilter;
  onStatusChange: (status: AdminStatusFilter) => void;
  density: AdminDensityMode;
  onDensityChange: (density: AdminDensityMode) => void;
  onOpenCommandPalette: () => void;
}

export function AdminTelemetryStrip({
  counts,
  statusFilter,
  onStatusChange,
  density,
  onDensityChange,
  onOpenCommandPalette,
}: AdminTelemetryStripProps) {
  const total = Math.max(1, counts.total);

  const segments: Array<{
    key: AdminStatusFilter;
    label: string;
    count: number;
    dot: string;
    bar: string;
    widthPct?: number;
  }> = [
    { key: "ALL", label: "Tất cả", count: counts.total, dot: "bg-[#14191F]", bar: "" },
    {
      key: "AVAILABLE",
      label: ROOM_STATUS_META.AVAILABLE.label,
      count: counts.available,
      dot: ROOM_STATUS_META.AVAILABLE.dot,
      bar: ROOM_STATUS_META.AVAILABLE.bar,
      widthPct: (counts.available / total) * 100,
    },
    {
      key: "FULL",
      label: ROOM_STATUS_META.FULL.label,
      count: counts.full,
      dot: ROOM_STATUS_META.FULL.dot,
      bar: ROOM_STATUS_META.FULL.bar,
      widthPct: (counts.full / total) * 100,
    },
    {
      key: "OVER",
      label: ROOM_STATUS_META.OVER.label,
      count: counts.over,
      dot: ROOM_STATUS_META.OVER.dot,
      bar: ROOM_STATUS_META.OVER.bar,
      widthPct: (counts.over / total) * 100,
    },
    {
      key: "LOCKED",
      label: ROOM_STATUS_META.LOCKED.label,
      count: counts.locked,
      dot: ROOM_STATUS_META.LOCKED.dot,
      bar: ROOM_STATUS_META.LOCKED.bar,
      widthPct: (counts.locked / total) * 100,
    },
  ];

  return (
    <div className="arch-panel px-4 py-2.5 space-y-2">
      {/* Slim segmented distribution bar */}
      <div className="flex h-1.5 w-full overflow-hidden bg-[#F1F3F5]">
        {segments
          .filter(s => s.key !== "ALL" && s.count > 0)
          .map(seg => (
            <button
              key={seg.key}
              type="button"
              title={`${seg.label}: ${seg.count} phòng`}
              onClick={() => onStatusChange(statusFilter === seg.key ? "ALL" : seg.key)}
              style={{ width: `${seg.widthPct ?? 0}%` }}
              className={cn(
                "h-full transition-opacity hover:opacity-85",
                seg.bar,
                statusFilter !== "ALL" && statusFilter !== seg.key && "opacity-25"
              )}
            />
          ))}
      </div>

      {/* Single-line compact status filter controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {segments.map(seg => {
            const active = statusFilter === seg.key;
            return (
              <button
                key={seg.key}
                type="button"
                onClick={() => onStatusChange(seg.key)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors tabular-nums",
                  active
                    ? "border-[#14191F] bg-[#14191F] text-white"
                    : "border-[#E2E6EC] bg-white text-[#14191F] hover:border-[#14191F]"
                )}
              >
                <span className={cn("h-2 w-2 rounded-[2px] shrink-0", active ? "bg-white" : seg.dot)} />
                <span>{seg.label}</span>
                <span className={cn("font-semibold", active ? "text-white/90" : "text-[#5C6672]")}>
                  {seg.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-[#CBD2DC] bg-[#FAFAFA] p-0.5">
            <button
              type="button"
              onClick={() => onDensityChange("OVERVIEW")}
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium transition-colors",
                density === "OVERVIEW" ? "bg-white text-[#14191F] border border-[#E2E6EC]" : "text-[#5C6672] hover:text-[#14191F]"
              )}
            >
              <Grid2x2 className="h-3.5 w-3.5" />
              <span>Thu gọn</span>
            </button>
            <button
              type="button"
              onClick={() => onDensityChange("DETAIL")}
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium transition-colors",
                density === "DETAIL" ? "bg-white text-[#14191F] border border-[#E2E6EC]" : "text-[#5C6672] hover:text-[#14191F]"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Chi tiết</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#CBD2DC] bg-white px-2.5 text-xs font-medium text-[#5C6672] hover:border-[#14191F] hover:text-[#14191F] transition-colors"
          >
            <Command className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Tìm nhanh</span>
            <kbd className="rounded border border-[#E2E6EC] bg-[#FAFAFA] px-1 text-[10px] font-semibold text-[#5C6672]">
              Ctrl+K
            </kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
