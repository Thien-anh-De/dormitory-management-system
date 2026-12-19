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
  const menuW = 224;
  const menuH = 290;
  const left = Math.max(8, Math.min(state.x, vw - menuW - 8));
  const top = Math.max(8, Math.min(state.y, vh - menuH - 8));

  const isMulti = state.targetIds.length > 1;

  return (
    <div
      style={{ left, top }}
      onClick={e => e.stopPropagation()}
      onContextMenu={e => e.preventDefault()}
      className="fixed z-50 w-56 border border-[#CBD2DC] bg-white p-1.5 shadow-lg rounded-md"
    >
      <div className="border-b border-[#E2E6EC] px-2.5 py-2">
        <p className="text-xs text-[#5C6672]">
          {isMulti ? "Thao tác hàng loạt" : `Phòng ${state.room.room_code}`}
        </p>
        <p className="font-display text-sm font-bold text-[#14191F] tabular-nums">
          {isMulti
            ? `Đang chọn ${state.targetIds.length} phòng`
            : `Tầng ${state.room.floor} · ${state.room.current_count}/${state.room.capacity} chỗ`}
        </p>
      </div>

      <div className="py-1 space-y-0.5 text-sm">
        <button
          type="button"
          onClick={() => {
            onInspect(state.room);
            onClose();
          }}
          className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left font-medium text-[#14191F] hover:bg-[#F4F5F7]"
        >
          <Eye className="h-4 w-4 text-[#5C6672]" />
          Xem & sửa chi tiết
        </button>

        <button
          type="button"
          onClick={async () => {
            onClose();
            await onBulkPatch(state.targetIds, { updates: { is_locked: true } });
          }}
          className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left font-medium text-[#B8142C] hover:bg-[#FDF2F4]"
        >
          <Lock className="h-4 w-4" />
          {isMulti ? `Khóa ${state.targetIds.length} phòng` : "Khóa phòng"}
        </button>

        <button
          type="button"
          onClick={async () => {
            onClose();
            await onBulkPatch(state.targetIds, { updates: { is_locked: false } });
          }}
          className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left font-medium text-[#166534] hover:bg-[#ECFDF5]"
        >
          <Unlock className="h-4 w-4" />
          {isMulti ? `Mở khóa ${state.targetIds.length} phòng` : "Mở khóa phòng"}
        </button>

        <div className="my-1 border-t border-[#E2E6EC]" />

        <button
          type="button"
          onClick={async () => {
            onClose();
            await onBulkPatch(state.targetIds, { updates: { fixed_gender: "MALE" } });
          }}
          className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs font-medium text-[#1D4ED8] hover:bg-[#EFF6FF]"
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
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-bold text-rose-700 hover:bg-rose-50"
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
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-bold text-slate-600 hover:bg-slate-100"
        >
          <Users className="h-3.5 w-3.5" />
          Đặt giới tính tự động
        </button>

        <div className="my-1 border-t border-slate-100" />

        <button
          type="button"
          onClick={() => {
            onSelectFloor(state.floorRooms);
            onClose();
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-100"
        >
          <Layers className="h-3.5 w-3.5 text-slate-500" />
          Chọn toàn bộ Tầng {state.room.floor}
        </button>
      </div>
    </div>
  );
}
