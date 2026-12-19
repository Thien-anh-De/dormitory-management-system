"use client";

import { cn } from "@/lib/utils";

interface RoomPhotoPlaceholderProps {
  roomCode: string;
  capacity: number;
  label?: string;
  aspect?: "4/3" | "16/10" | "square";
  className?: string;
}

/**
 * Honest architectural room placeholder — clearly communicates that real room
 * photography is not yet uploaded, using a clean architectural room plan line drawing.
 */
export function RoomPhotoPlaceholder({
  roomCode,
  capacity,
  label = "Chưa có ảnh phòng",
  aspect = "4/3",
  className,
}: RoomPhotoPlaceholderProps) {
  const aspectCls =
    aspect === "16/10"
      ? "aspect-[16/10]"
      : aspect === "square"
      ? "aspect-square"
      : "aspect-[4/3]";

  const bedCount = Math.min(Math.max(capacity, 2), 6);

  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center overflow-hidden border border-[#E2E6EC] bg-[#F4F5F7] text-[#5C6672]",
        aspectCls,
        className
      )}
    >
      {/* Subtle architectural floorplan line illustration */}
      <svg
        viewBox="0 0 240 160"
        fill="none"
        aria-hidden="true"
        className={cn(
          "h-full w-full p-4 opacity-75",
          aspect === "16/10" ? "max-w-[340px]" : "max-w-[220px]"
        )}
      >
        {/* Outer room walls */}
        <rect
          x="20"
          y="18"
          width="200"
          height="124"
          stroke="#94A3B8"
          strokeWidth="1.5"
        />
        {/* Window line on right wall */}
        <line x1="220" y1="50" x2="220" y2="110" stroke="#14191F" strokeWidth="3" />
        {/* Doorway arc on left wall */}
        <line x1="20" y1="62" x2="20" y2="96" stroke="#F4F5F7" strokeWidth="3" />
        <path d="M20 62 A34 34 0 0 1 54 96" stroke="#94A3B8" strokeWidth="1" strokeDasharray="3 3" />
        {/* Beds sketched cleanly along top & bottom walls */}
        {Array.from({ length: bedCount }).map((_, idx) => {
          const isTop = idx % 2 === 0;
          const col = Math.floor(idx / 2);
          const x = 64 + col * 48;
          const y = isTop ? 26 : 106;
          return (
            <g key={idx}>
              <rect
                x={x}
                y={y}
                width="38"
                height="26"
                rx="2"
                fill="#FFFFFF"
                stroke="#94A3B8"
                strokeWidth="1.2"
              />
              <rect
                x={x + 3}
                y={y + 4}
                width="9"
                height="18"
                rx="1"
                fill="#E2E6EC"
              />
            </g>
          );
        })}
      </svg>

      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-xs text-[#5C6672]">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-[#85909E]">{roomCode}</span>
      </div>
    </div>
  );
}
