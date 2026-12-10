"use client";

import { Command, Grid2x2, LayoutGrid } from "lucide-react";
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
  const pct = {
    available: (counts.available / total) * 100,
    full: (counts.full / total) * 100,
    over: (counts.over / total) * 100,
    locked: (counts.locked / total) * 100,
  };

  const segments: Array<{
    key: AdminStatusFilter;
    label: string;
    count: number;
    dot: string;
    bar: string;
    widthPct?: number;
  }> = [
    { key: "ALL", label: "Tất cả", count: counts.total, dot: "bg-[#111111]", bar: "" },
    { key: "AVAILABLE", label: "Còn trống", count: counts.available, dot: "bg-emerald-600", bar: "bg-emerald-600", widthPct: pct.available },
    { key: "FULL", label: "Đã đầy", count: counts.full, dot: "bg-[#c8102e]", bar: "bg-[#c8102e]", widthPct: pct.full },
    { key: "OVER", label: "Vượt chỗ", count: counts.over, dot: "bg-amber-500", bar: "bg-amber-500", widthPct: pct.over },
    { key: "LOCKED", label: "Khóa/BT", count: counts.locked, dot: "bg-[#71717a]", bar: "bg-[#71717a]", widthPct: pct.locked },
  ];

  return (
    <div className="border border-[#18181b] bg-white">
      {/* Hairline Segmented Status Bar */}
      <div className="flex h-2 w-full border-b border-[#18181b] bg-[#ebe7de]">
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

      {/* Monolithic Telemetry Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {segments.map(seg => {
            const active = statusFilter === seg.key;
            return (
              <button
                key={seg.key}
                type="button"
                onClick={() => onStatusChange(seg.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 text-xs font-bold transition tabular-nums",
                  active
                    ? "border-[#c8102e] bg-[#c8102e] text-white"
                    : "border-[#d4d0c8] bg-[#f5f2eb] text-[#111111] hover:border-[#18181b]"
                )}
              >
                <span
                  className={cn(
                    "h-2 w-2 rounded-full shrink-0",
                    active ? "bg-white" : seg.dot
                  )}
                />
                <span className="uppercase tracking-[0.06em] text-[11px]">{seg.label}</span>
                <span className="font-mono font-extrabold">{seg.count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex border border-[#18181b] bg-[#f5f2eb]">
            <button
              type="button"
              onClick={() => onDensityChange("OVERVIEW")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold transition",
                density === "OVERVIEW"
                  ? "bg-[#111111] text-white"
                  : "text-[#52525b] hover:text-[#111111]"
              )}
            >
              <Grid2x2 className="h-3.5 w-3.5" />
              Ma trận 300P
            </button>
            <button
              type="button"
              onClick={() => onDensityChange("DETAIL")}
              className={cn(
                "inline-flex items-center gap-1.5 border-l border-[#18181b] px-3 py-1 text-xs font-bold transition",
                density === "DETAIL"
                  ? "bg-[#111111] text-white"
                  : "text-[#52525b] hover:text-[#111111]"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Chi tiết
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#18181b] bg-white px-2.5 py-1 text-xs font-bold text-[#111111] hover:bg-[#111111] hover:text-white transition"
          >
            <Command className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Ctrl+K</span>
          </button>
        </div>
      </div>
    </div>
  );
}
