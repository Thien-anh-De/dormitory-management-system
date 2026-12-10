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
      className="fixed z-50 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl"
    >
      <div className="border-b border-slate-100 px-3 py-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {isMulti ? "Thao tác hàng loạt" : `Phòng ${state.room.room_code}`}
        </p>
        <p className="text-xs font-extrabold text-slate-900 tabular-nums">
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
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-semibold text-slate-800 hover:bg-slate-100"
        >
          <Eye className="h-4 w-4 text-slate-500" />
          Xem & sửa chi tiết
        </button>

        <button
          type="button"
          onClick={async () => {
            onClose();
            await onBulkPatch(state.targetIds, { updates: { is_locked: true } });
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-semibold text-[#c8102e] hover:bg-red-50"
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
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-semibold text-emerald-700 hover:bg-emerald-50"
        >
          <Unlock className="h-4 w-4" />
          {isMulti ? `Mở khóa ${state.targetIds.length} phòng` : "Mở khóa phòng"}
        </button>

        <div className="my-1 border-t border-slate-100" />

        <button
          type="button"
          onClick={async () => {
            onClose();
            await onBulkPatch(state.targetIds, { updates: { fixed_gender: "MALE" } });
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-bold text-sky-700 hover:bg-sky-50"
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
