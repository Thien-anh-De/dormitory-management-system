"use client";

import { useEffect } from "react";
import { Eye, Layers, Lock, Unlock, Users } from "lucide-react";
import type { PublicRoom } from "@/lib/types";

export interface ContextMenuState {
  x: number;
  y: number;
  room: PublicRoom;
  targetIds: string[];
  floorRooms: PublicRoom[];
}

interface RoomContextMenuProps {
  state: ContextMenuState | null;
  onClose: () => void;
  onInspect: (room: PublicRoom) => void;
  onBulkPatch: (ids: string[], payload: Record<string, unknown>) => Promise<void>;
  onSelectFloor: (rooms: PublicRoom[]) => void;
}

export function RoomContextMenu({
  state,
  onClose,
  onInspect,
  onBulkPatch,
  onSelectFloor,
}: RoomContextMenuProps) {
  useEffect(() => {
    if (!state) return;
    const closeOnEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const closeAny = () => onClose();
    window.addEventListener("keydown", closeOnEsc);
    window.addEventListener("click", closeAny);
    window.addEventListener("scroll", closeAny, true);
    return () => {
      window.removeEventListener("keydown", closeOnEsc);
      window.removeEventListener("click", closeAny);
      window.removeEventListener("scroll", closeAny, true);
    };
  }, [state, onClose]);

  if (!state) return null;

  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const menuW = 228;
  const menuH = 296;
  const left = Math.max(8, Math.min(state.x, vw - menuW - 8));
  const top = Math.max(8, Math.min(state.y, vh - menuH - 8));

  const isMulti = state.targetIds.length > 1;

  return (
    <div
      style={{ left, top }}
      onClick={e => e.stopPropagation()}
      onContextMenu={e => e.preventDefault()}
      className="fixed z-50 w-[228px] border border-[#18181b] bg-white p-1"
    >
      <div className="border-b border-[#18181b] bg-[#f5f2eb] px-3 py-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#52525b]">
          {isMulti ? "Thao tác hàng loạt" : `Phòng ${state.room.room_code}`}
        </p>
        <p className="font-mono text-xs font-extrabold text-[#111111] tabular-nums">
          {isMulti
            ? `Đang chọn ${state.targetIds.length} phòng`
            : `F${String(state.room.floor).padStart(2, "0")} · ${state.room.current_count}/${state.room.capacity} chỗ`}
        </p>
      </div>

      <div className="py-1 space-y-0.5 text-xs">
        <button
          type="button"
          onClick={() => {
            onInspect(state.room);
            onClose();
          }}
          className="flex w-full items-center gap-2 px-3 py-2 text-left font-bold text-[#111111] hover:bg-[#f5f2eb]"
        >
          <Eye className="h-3.5 w-3.5 text-[#52525b]" />
          Xem & sửa chi tiết
        </button>

        <button
          type="button"
          onClick={async () => {
            onClose();
            await onBulkPatch(state.targetIds, { updates: { is_locked: true } });
          }}
          className="flex w-full items-center gap-2 px-3 py-2 text-left font-bold text-[#c8102e] hover:bg-red-50"
        >
          <Lock className="h-3.5 w-3.5" />
          {isMulti ? `Khóa ${state.targetIds.length} phòng` : "Khóa phòng"}
        </button>

        <button
          type="button"
          onClick={async () => {
            onClose();
            await onBulkPatch(state.targetIds, { updates: { is_locked: false } });
          }}
          className="flex w-full items-center gap-2 px-3 py-2 text-left font-bold text-emerald-700 hover:bg-emerald-50"
        >
          <Unlock className="h-3.5 w-3.5" />
          {isMulti ? `Mở khóa ${state.targetIds.length} phòng` : "Mở khóa phòng"}
        </button>

        <div className="my-1 border-t border-[#d4d0c8]" />

        <button
          type="button"
          onClick={async () => {
            onClose();
            await onBulkPatch(state.targetIds, { updates: { fixed_gender: "MALE" } });
          }}
          className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-bold text-sky-800 hover:bg-sky-50"
        >
          <Users className="h-3.5 w-3.5" />
          Đặt phòng Nam cố định
        </button>

        <button
          type="button"
          onClick={async () => {
            onClose();
            await onBulkPatch(state.targetIds, { updates: { fixed_gender: "FEMALE" } });
          }}
          className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-bold text-rose-800 hover:bg-rose-50"
        >
          <Users className="h-3.5 w-3.5" />
          Đặt phòng Nữ cố định
        </button>

        <button
          type="button"
          onClick={async () => {
            onClose();
            await onBulkPatch(state.targetIds, { updates: { fixed_gender: null } });
          }}
          className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-bold text-[#52525b] hover:bg-[#f5f2eb]"
        >
          <Users className="h-3.5 w-3.5" />
          Đặt giới tính tự động
        </button>

        <div className="my-1 border-t border-[#d4d0c8]" />

        <button
          type="button"
          onClick={() => {
            onSelectFloor(state.floorRooms);
            onClose();
          }}
          className="flex w-full items-center gap-2 px-3 py-2 text-left font-bold text-[#111111] hover:bg-[#f5f2eb]"
        >
          <Layers className="h-3.5 w-3.5 text-[#52525b]" />
          Chọn toàn bộ Tầng {state.room.floor}
        </button>
      </div>
    </div>
  );
}
