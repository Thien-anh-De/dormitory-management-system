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
    { key: "ALL", label: "Tất cả", count: counts.total, dot: "bg-slate-900", bar: "" },
    { key: "AVAILABLE", label: "Còn trống", count: counts.available, dot: "bg-emerald-500", bar: "bg-emerald-500", widthPct: pct.available },
    { key: "FULL", label: "Đã đầy", count: counts.full, dot: "bg-[#c8102e]", bar: "bg-[#c8102e]", widthPct: pct.full },
    { key: "OVER", label: "Vượt chỗ", count: counts.over, dot: "bg-amber-500", bar: "bg-amber-500", widthPct: pct.over },
    { key: "LOCKED", label: "Khóa/Bảo trì", count: counts.locked, dot: "bg-slate-400", bar: "bg-slate-400", widthPct: pct.locked },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs space-y-2.5">
      {/* Segmented Status Distribution Bar */}
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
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
                statusFilter !== "ALL" && statusFilter !== seg.key && "opacity-30"
              )}
            />
          ))}
      </div>

      {/* Single-line Telemetry Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {segments.map(seg => {
            const active = statusFilter === seg.key;
            return (
              <button
                key={seg.key}
                type="button"
                onClick={() => onStatusChange(seg.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-bold transition tabular-nums",
                  active
                    ? "border-[#c8102e] bg-red-50/40 text-[#c8102e]"
                    : "border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                )}
              >
                <span className={cn("h-2 w-2 rounded-full shrink-0", seg.dot)} />
                <span>{seg.label}</span>
                <span className="font-mono font-extrabold text-slate-900">{seg.count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => onDensityChange("OVERVIEW")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition",
                density === "OVERVIEW" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
              )}
            >
              <Grid2x2 className="h-3.5 w-3.5" />
              Tổng quan 300P
            </button>
            <button
              type="button"
              onClick={() => onDensityChange("DETAIL")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition",
                density === "DETAIL" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Chi tiết
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-[#c8102e] transition"
          >
            <Command className="h-3.5 w-3.5" />
            <span>Tìm nhanh</span>
            <kbd className="hidden sm:inline rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px]">
              Ctrl+K
            </kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
