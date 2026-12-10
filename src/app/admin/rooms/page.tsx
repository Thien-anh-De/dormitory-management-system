"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Lock,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import type { Amenity, Building, PublicRoom } from "@/lib/types";
import { BulkRoomGeneratorModal } from "@/components/admin/BulkRoomGeneratorModal";
import { RoomDetailDrawer } from "@/components/admin/RoomDetailDrawer";
import {
  AdminTelemetryStrip,
  type AdminDensityMode,
  type AdminStatusFilter,
} from "@/components/admin/AdminTelemetryStrip";
import {
  RoomContextMenu,
  type ContextMenuState,
} from "@/components/admin/RoomContextMenu";
import { AdminCommandPalette } from "@/components/admin/AdminCommandPalette";
import { AmenityIcon } from "@/components/shared/AmenityIcon";
import { formatBuildingName, getRoomVisualStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export default function AdminRoomsPage() {
  const [tab, setTab] = useState<"GRID" | "MASTER">("GRID");
  const [viewMode, setViewMode] = useState<AdminDensityMode>("DETAIL");
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [buildingFilter, setBuildingFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>("ALL");
  const [collapsedFloors, setCollapsedFloors] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null);

  const [commandOpen, setCommandOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [dragBox, setDragBox] = useState<{
    startX: number;
    startY: number;
    curX: number;
    curY: number;
    active: boolean;
  } | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);

  const [showBulkModal, setShowBulkModal] = useState(false);
  const [modalBuildingId, setModalBuildingId] = useState<string | undefined>(undefined);
  const [drawerRoom, setDrawerRoom] = useState<PublicRoom | null>(null);

  // Master Data forms
  const [bCode, setBCode] = useState("");
  const [bName, setBName] = useState("");
  const [bSort, setBSort] = useState(1);
  const [aName, setAName] = useState("");
  const [masterError, setMasterError] = useState<string | null>(null);
  const [editingBuildingId, setEditingBuildingId] = useState<string | null>(null);
  const [editBName, setEditBName] = useState("");
  const [editBSort, setEditBSort] = useState(1);

  // Bulk Action inputs & Building lock confirm modal
  const [bulkPrice, setBulkPrice] = useState("");
  const [bulkCapacity, setBulkCapacity] = useState("");
  const [bulkAmenityId, setBulkAmenityId] = useState("");
  const [showAdvancedBulk, setShowAdvancedBulk] = useState(false);
  const [pendingLockBuilding, setPendingLockBuilding] = useState<Building | null>(null);
  const [lockSubmitting, setLockSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/rooms");
    if (res.ok) {
      const json = await res.json();
      const bList = json.buildings ?? [];
      setBuildings(bList);
      setAmenities(json.amenities ?? []);
      setRooms(json.rooms ?? []);
      setBSort(bList.length + 1);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/rooms")
      .then(res => (res.ok ? res.json() : null))
      .then(json => {
        if (!active || !json) return;
        const bList = json.buildings ?? [];
        setBuildings(bList);
        setAmenities(json.amenities ?? []);
        setRooms(json.rooms ?? []);
        setBSort(bList.length + 1);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const buildingLockedMap = useMemo(
    () => new Map(buildings.map(b => [b.id, b.is_locked])),
    [buildings]
  );

  const roomCounts = useMemo(() => {
    let available = 0;
    let full = 0;
    let over = 0;
    let locked = 0;
    for (const r of rooms) {
      const bLocked = buildingLockedMap.get(r.building_id) ?? false;
      if (bLocked || r.is_locked || r.capacity === 0) locked++;
      else if (r.current_count > r.capacity) over++;
      else if (r.current_count === r.capacity) full++;
      else available++;
    }
    return { total: rooms.length, available, full, over, locked };
  }, [rooms, buildingLockedMap]);

  const filteredRooms = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return rooms.filter(r => {
      if (buildingFilter !== "ALL" && r.building_id !== buildingFilter) return false;
      if (kw && !r.room_code.toLowerCase().includes(kw)) return false;
      if (statusFilter !== "ALL") {
        const bLocked = buildingLockedMap.get(r.building_id) ?? false;
        const isLocked = bLocked || r.is_locked || r.capacity === 0;
        const isOver = !isLocked && r.current_count > r.capacity;
        const isFull = !isLocked && r.current_count === r.capacity;
        const isAvail = !isLocked && r.current_count < r.capacity;
        if (statusFilter === "LOCKED" && !isLocked) return false;
        if (statusFilter === "OVER" && !isOver) return false;
        if (statusFilter === "FULL" && !isFull) return false;
        if (statusFilter === "AVAILABLE" && !isAvail) return false;
      }
      return true;
    });
  }, [rooms, search, buildingFilter, statusFilter, buildingLockedMap]);

  const grouped = useMemo(() => {
    const byB = new Map<string, Map<number, PublicRoom[]>>();
    for (const r of filteredRooms) {
      let floors = byB.get(r.building_id);
      if (!floors) {
        floors = new Map();
        byB.set(r.building_id, floors);
      }
      const arr = floors.get(r.floor) ?? [];
      arr.push(r);
      floors.set(r.floor, arr);
    }
    return buildings
      .filter(b => byB.has(b.id))
      .map(b => ({
        building: b,
        floors: Array.from(byB.get(b.id)!.entries())
          // Architectural elevation: highest floor on top, lowest at bottom
          .sort(([f1], [f2]) => f2 - f1)
          .map(([floor, list]) => ({ floor, rooms: list })),
      }));
  }, [buildings, filteredRooms]);

  const visibleRoomOrder = useMemo(
    () => grouped.flatMap(g => g.floors.flatMap(f => f.rooms.map(r => r.id))),
    [grouped]
  );

  // Ctrl+K / Cmd+K Command Palette shortcut + TopNav bridge
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen(prev => !prev);
      }
    };
    const onBridgeOpen = () => setCommandOpen(true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("hanu:open-command-palette", onBridgeOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("hanu:open-command-palette", onBridgeOpen);
    };
  }, []);

  // Marquee Drag-to-Select handlers
  useEffect(() => {
    if (!dragBox) return;

    const onMouseMove = (e: MouseEvent) => {
      const dx = Math.abs(e.clientX - dragBox.startX);
      const dy = Math.abs(e.clientY - dragBox.startY);
      const active = dragBox.active || dx > 6 || dy > 6;

      setDragBox(prev => (prev ? { ...prev, curX: e.clientX, curY: e.clientY, active } : null));

      if (active && canvasRef.current) {
        const left = Math.min(dragBox.startX, e.clientX);
        const right = Math.max(dragBox.startX, e.clientX);
        const top = Math.min(dragBox.startY, e.clientY);
        const bottom = Math.max(dragBox.startY, e.clientY);

        const nextSelected = new Set<string>();
        const nodes = canvasRef.current.querySelectorAll<HTMLElement>("[data-room-id]");
        nodes.forEach(node => {
          const rect = node.getBoundingClientRect();
          const intersects =
            rect.left <= right &&
            rect.right >= left &&
            rect.top <= bottom &&
            rect.bottom >= top;
          if (intersects && node.dataset.roomId) {
            nextSelected.add(node.dataset.roomId);
          }
        });
        setSelectedIds(nextSelected);
      }
    };

    const onMouseUp = () => {
      setDragBox(null);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [dragBox]);

  function toggleRoomSelect(id: string, shiftKey = false) {
    if (shiftKey && lastSelectedId) {
      const startIdx = visibleRoomOrder.indexOf(lastSelectedId);
      const endIdx = visibleRoomOrder.indexOf(id);
      if (startIdx !== -1 && endIdx !== -1) {
        const [lo, hi] = startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
        setSelectedIds(prev => {
          const next = new Set(prev);
          for (let i = lo; i <= hi; i++) next.add(visibleRoomOrder[i]);
          return next;
        });
        setLastSelectedId(id);
        return;
      }
    }

    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setLastSelectedId(id);
  }

  function selectRoomGroup(list: PublicRoom[]) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      const allSelected = list.every(r => next.has(r.id));
      for (const r of list) {
        if (allSelected) next.delete(r.id);
        else next.add(r.id);
      }
      return next;
    });
  }

  async function runBulkPatchForIds(ids: string[], payload: Record<string, unknown>) {
    if (ids.length === 0) return;
    await fetch("/api/admin/rooms", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        room_ids: ids,
        ...payload,
      }),
    });
    setSelectedIds(new Set());
    await loadData();
  }

  async function runBulkPatch(payload: Record<string, unknown>) {
    await runBulkPatchForIds(Array.from(selectedIds), payload);
  }

  async function confirmToggleBuildingLock() {
    if (!pendingLockBuilding) return;
    setLockSubmitting(true);
    try {
      await fetch("/api/admin/buildings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: pendingLockBuilding.id,
          is_locked: !pendingLockBuilding.is_locked,
        }),
      });
      setPendingLockBuilding(null);
      await loadData();
    } finally {
      setLockSubmitting(false);
    }
  }

  async function handleCreateBuilding(e: React.FormEvent) {
    e.preventDefault();
    if (!bCode.trim() || !bName.trim()) return;
    setMasterError(null);
    const res = await fetch("/api/admin/buildings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: bCode.trim(), name: bName.trim(), sort_order: bSort }),
    });
    if (res.ok) {
      setBCode("");
      setBName("");
      await loadData();
    } else {
      const j = await res.json().catch(() => ({}));
      setMasterError(j.error ?? "Không thể thêm tòa nhà (có thể mã tòa đã tồn tại).");
    }
  }

  async function handleSaveBuildingEdit(id: string) {
    if (!editBName.trim()) return;
    setMasterError(null);
    const res = await fetch("/api/admin/buildings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, name: editBName.trim(), sort_order: editBSort }),
    });
    if (res.ok) {
      setEditingBuildingId(null);
      await loadData();
    } else {
      const j = await res.json().catch(() => ({}));
      setMasterError(j.error ?? "Không thể cập nhật tòa nhà.");
    }
  }

  async function handleDeleteBuilding(id: string) {
    if (!confirm("Xóa tòa nhà sẽ xóa toàn bộ phòng thuộc tòa đó. Tiếp tục?")) return;
    await fetch(`/api/admin/buildings?id=${id}`, { method: "DELETE" });
    await loadData();
  }

  async function createAmenityByName(name: string) {
    if (!name.trim()) return;
    setMasterError(null);
    const res = await fetch("/api/admin/amenities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });
    if (res.ok) {
      setAName("");
      await loadData();
    } else {
      const j = await res.json().catch(() => ({}));
      setMasterError(j.error ?? "Không thể thêm tiện ích.");
    }
  }

  async function handleCreateAmenity(e: React.FormEvent) {
    e.preventDefault();
    await createAmenityByName(aName);
  }

  async function handleDeleteAmenity(id: string) {
    await fetch(`/api/admin/amenities?id=${id}`, { method: "DELETE" });
    await loadData();
  }

  return (
    <div className="space-y-6 pb-28">
      {/* Header + Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#18181b] pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#52525b]">
            Bảng điều phối không gian nội trú
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111]">
            Quản lý Phòng (<span className="font-mono tabular-nums">{rooms.length}</span>) & Danh mục
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex border border-[#18181b] bg-white">
            <button
              type="button"
              onClick={() => setTab("GRID")}
              className={cn(
                "px-4 py-2 text-xs font-bold uppercase tracking-[0.06em] transition",
                tab === "GRID" ? "bg-[#111111] text-white" : "text-[#52525b] hover:text-[#111111]"
              )}
            >
              Bản đồ phòng
            </button>
            <button
              type="button"
              onClick={() => setTab("MASTER")}
              className={cn(
                "border-l border-[#18181b] px-4 py-2 text-xs font-bold uppercase tracking-[0.06em] transition",
                tab === "MASTER" ? "bg-[#111111] text-white" : "text-[#52525b] hover:text-[#111111]"
              )}
            >
              Tòa nhà & Tiện ích
            </button>
          </div>

          <button
            type="button"
            disabled={buildings.length === 0}
            onClick={() => {
              setModalBuildingId(undefined);
              setShowBulkModal(true);
            }}
            className="flex min-h-[38px] items-center gap-2 rounded-[2px] border border-[#c8102e] bg-[#c8102e] px-4 py-2 text-xs font-extrabold uppercase tracking-[0.06em] text-white hover:bg-[#a50d26] disabled:border-[#d4d0c8] disabled:bg-[#ebe7de] disabled:text-[#71717a] transition"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Thêm / Tạo phòng
          </button>
        </div>
      </div>

      {tab === "GRID" ? (
        <>
          {/* Single-Line Telemetry Strip + Density Zoom */}
          <AdminTelemetryStrip
            counts={roomCounts}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            density={viewMode}
            onDensityChange={setViewMode}
            onOpenCommandPalette={() => setCommandOpen(true)}
          />

          {/* Ruled Search & Building Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border border-[#18181b] bg-white px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525b]" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Tìm mã phòng..."
                  className="min-h-[38px] rounded-[2px] border border-[#18181b] bg-[#f5f2eb] pl-9 pr-4 text-sm font-medium text-[#111111] placeholder:text-[#71717a] focus:border-[#c8102e] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={buildingFilter}
                onChange={e => setBuildingFilter(e.target.value)}
                className="min-h-[38px] rounded-[2px] border border-[#18181b] bg-[#f5f2eb] px-3 text-sm font-semibold text-[#111111] focus:border-[#c8102e] focus:bg-white focus:outline-none"
              >
                <option value="ALL">Tất cả tòa nhà</option>
                {buildings.map(b => (
                  <option key={b.id} value={b.id}>
                    {formatBuildingName(b.name)} ({b.code})
                  </option>
                ))}
              </select>

              <span className="hidden xl:inline-flex items-center border border-[#d4d0c8] bg-[#f5f2eb] px-2.5 py-1 text-[11px] font-semibold text-[#52525b]">
                Kéo chuột chọn vùng · Shift+Click chọn dải · Chuột phải thao tác nhanh
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs font-bold text-[#52525b]">
              <span className="font-mono tabular-nums">
                HIỂN THỊ <strong className="text-[#111111]">{filteredRooms.length}</strong> / {rooms.length} PHÒNG
              </span>
              {(search.trim() !== "" || buildingFilter !== "ALL" || statusFilter !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setBuildingFilter("ALL");
                    setStatusFilter("ALL");
                  }}
                  className="rounded-[2px] border border-[#18181b] bg-white px-2.5 py-1 text-xs font-bold text-[#111111] hover:bg-[#111111] hover:text-white transition"
                >
                  Xóa lọc
                </button>
              )}
            </div>
          </div>

          {/* 300 Rooms Spatial Canvas */}
          {loading ? (
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="skeleton h-24 border border-[#d4d0c8]" />
              ))}
            </div>
          ) : grouped.length === 0 ? (
            <div className="border-2 border-dashed border-[#18181b] bg-white p-12 text-center text-sm font-bold text-[#52525b]">
              {rooms.length === 0
                ? 'Chưa có phòng nào. Hãy bấm "Thêm / Tạo phòng" để khởi tạo!'
                : "Không có phòng phù hợp điều kiện lọc."}
            </div>
          ) : (
            <div
              ref={canvasRef}
              onMouseDown={e => {
                if (e.button !== 0) return;
                const target = e.target as HTMLElement;
                if (target.closest("button, input, select, a, label")) return;
                setDragBox({
                  startX: e.clientX,
                  startY: e.clientY,
                  curX: e.clientX,
                  curY: e.clientY,
                  active: false,
                });
              }}
              className="space-y-6 select-none"
            >
              {grouped.map(({ building, floors }) => {
                const buildingRooms = floors.flatMap(f => f.rooms);
                return (
                  <div key={building.id} className="border border-[#18181b] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#18181b] bg-white px-4 py-3 sm:px-5">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="bg-[#111111] px-2.5 py-1 font-mono text-sm font-extrabold text-white">
                          {building.code}
                        </span>
                        <h2 className="text-lg font-extrabold tracking-tight text-[#111111]">
                          {formatBuildingName(building.name)}
                        </h2>
                        <button
                          type="button"
                          onClick={() => selectRoomGroup(buildingRooms)}
                          className="rounded-[2px] border border-[#18181b] bg-[#f5f2eb] px-2.5 py-1 font-mono text-xs font-bold text-[#111111] hover:bg-[#111111] hover:text-white transition tabular-nums"
                        >
                          Chọn cả tòa ({buildingRooms.length})
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider",
                            building.is_locked
                              ? "border-[#c8102e] bg-red-50 text-[#c8102e]"
                              : "border-[#18181b] bg-[#f5f2eb] text-[#111111]"
                          )}
                        >
                          <span
                            className={cn(
                              "h-2 w-2 rounded-full",
                              building.is_locked ? "bg-[#c8102e]" : "bg-emerald-600"
                            )}
                          />
                          {building.is_locked ? "Đang khóa" : "Đang mở"}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPendingLockBuilding(building)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-[2px] border px-3 py-1.5 text-xs font-bold transition",
                            building.is_locked
                              ? "border-emerald-700 bg-white text-emerald-700 hover:bg-emerald-50"
                              : "border-[#18181b] bg-white text-[#111111] hover:border-[#c8102e] hover:bg-[#c8102e] hover:text-white"
                          )}
                        >
                          {building.is_locked ? (
                            <>
                              <Unlock className="h-3.5 w-3.5" /> Mở khóa tòa
                            </>
                          ) : (
                            <>
                              <Lock className="h-3.5 w-3.5" /> Khóa tòa
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="blueprint-grid divide-y divide-[#d4d0c8]">
                      {floors.map(({ floor, rooms: fRooms }) => {
                        const floorKey = `${building.id}-${floor}`;
                        const collapsed = collapsedFloors.has(floorKey);
                        return (
                          <div key={floorKey} className="p-3.5 sm:p-4 space-y-3">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() =>
                                  setCollapsedFloors(prev => {
                                    const next = new Set(prev);
                                    if (next.has(floorKey)) next.delete(floorKey);
                                    else next.add(floorKey);
                                    return next;
                                  })
                                }
                                className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#18181b] bg-white px-2.5 py-1 font-mono text-xs font-extrabold text-[#111111] hover:bg-[#111111] hover:text-white transition tabular-nums"
                              >
                                {collapsed ? (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                                F{String(floor).padStart(2, "0")} · Tầng {floor} ({fRooms.length})
                              </button>
                              <button
                                type="button"
                                onClick={() => selectRoomGroup(fRooms)}
                                className="text-xs font-bold uppercase tracking-wider text-[#c8102e] hover:underline"
                              >
                                Chọn tầng này
                              </button>
                            </div>

                            {!collapsed && (
                              <div
                                className={cn(
                                  "grid gap-2",
                                  viewMode === "OVERVIEW"
                                    ? "grid-cols-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12"
                                    : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
                                )}
                              >
                                {fRooms.map(r => {
                                  const status = getRoomVisualStatus(r, building.is_locked);
                                  const isLocked = status === "LOCKED";
                                  const isOver = status === "OVER";
                                  const isFull = status === "FULL";
                                  const checked = selectedIds.has(r.id);
                                  const pct = r.capacity > 0 ? Math.min(100, Math.round((r.current_count / r.capacity) * 100)) : 0;

                                  const statusDot = isLocked
                                    ? "bg-[#71717a]"
                                    : isOver
                                    ? "bg-amber-500"
                                    : isFull
                                    ? "bg-[#c8102e]"
                                    : "bg-emerald-600";

                                  const barColor = isLocked
                                    ? "bg-[#a1a1aa]"
                                    : isOver
                                    ? "bg-amber-500"
                                    : isFull
                                    ? "bg-[#c8102e]"
                                    : "bg-emerald-600";

                                  return (
                                    <div
                                      key={r.id}
                                      data-room-id={r.id}
                                      onClick={e => {
                                        if (e.shiftKey) {
                                          e.preventDefault();
                                          toggleRoomSelect(r.id, true);
                                        } else {
                                          setDrawerRoom(r);
                                        }
                                      }}
                                      onContextMenu={e => {
                                        e.preventDefault();
                                        const targetIds = selectedIds.has(r.id)
                                          ? Array.from(selectedIds)
                                          : [r.id];
                                        setContextMenu({
                                          x: e.clientX,
                                          y: e.clientY,
                                          room: r,
                                          targetIds,
                                          floorRooms: fRooms,
                                        });
                                      }}
                                      className={cn(
                                        "relative rounded-[2px] border bg-white p-2.5 transition-colors cursor-pointer",
                                        checked
                                          ? "border-[#c8102e] bg-[#c8102e]/[0.05] outline-1 outline-[#c8102e]"
                                          : isLocked
                                          ? "border-[#d4d0c8] bg-[#ebe7de]/60 text-[#52525b] hover:border-[#18181b]"
                                          : "border-[#d4d0c8] hover:border-[#18181b]"
                                      )}
                                    >
                                      <div className="flex items-center justify-between gap-1">
                                        <span className="inline-flex items-center gap-1.5 font-mono text-sm font-extrabold text-[#111111]">
                                          <span className={cn("h-2 w-2 rounded-full shrink-0", statusDot)} />
                                          {r.room_code}
                                        </span>
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onClick={e => e.stopPropagation()}
                                          onChange={e => {
                                            const native = e.nativeEvent as MouseEvent;
                                            toggleRoomSelect(r.id, Boolean(native.shiftKey));
                                          }}
                                          aria-label={`Chọn phòng ${r.room_code}`}
                                          className="h-3.5 w-3.5 accent-[#c8102e] cursor-pointer"
                                        />
                                      </div>

                                      {viewMode === "DETAIL" ? (
                                        <div className="mt-2 space-y-1.5">
                                          <div className="flex items-center justify-between text-xs font-bold text-[#111111]">
                                            <span className="font-mono tabular-nums">
                                              {r.current_count}/{r.capacity} chỗ
                                            </span>
                                            <span
                                              className={cn(
                                                "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                                                r.gender_type === "MALE"
                                                  ? "bg-sky-100 text-sky-900"
                                                  : r.gender_type === "FEMALE"
                                                  ? "bg-rose-100 text-rose-900"
                                                  : "bg-[#ebe7de] text-[#52525b]"
                                              )}
                                            >
                                              {r.gender_type === "MALE" ? "Nam" : r.gender_type === "FEMALE" ? "Nữ" : "Trống"}
                                            </span>
                                          </div>
                                          <div className="h-1 w-full overflow-hidden bg-[#ebe7de]">
                                            <div
                                              className={cn("h-full transition-all", barColor)}
                                              style={{ width: `${pct}%` }}
                                            />
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="mt-1 flex items-center justify-between font-mono text-[11px] font-bold text-[#52525b] tabular-nums">
                                          <span>{r.current_count}/{r.capacity}</span>
                                          <span>{r.gender_type === "MALE" ? "Nam" : r.gender_type === "FEMALE" ? "Nữ" : "—"}</span>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── FULL-WIDTH DOCKED ACTION BAR ── */}
          {selectedIds.size > 0 && (
            <div className="fixed bottom-0 inset-x-0 z-30 border-t-2 border-[#18181b] bg-[#111111] px-4 py-3 text-white sm:px-6">
              <div className="mx-auto max-w-[1680px]">
                {showAdvancedBulk && (
                  <div className="mb-3 flex flex-wrap items-center gap-2.5 border-b border-white/15 pb-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        placeholder="Giá mới (đ)"
                        value={bulkPrice}
                        onChange={e => setBulkPrice(e.target.value)}
                        className="min-h-[34px] w-32 rounded-[2px] bg-white px-2.5 font-mono text-xs font-bold text-[#111111] tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => bulkPrice && runBulkPatch({ updates: { price: Number(bulkPrice) } })}
                        className="min-h-[34px] rounded-[2px] bg-[#c8102e] px-3 text-xs font-bold text-white hover:bg-[#a50d26] transition"
                      >
                        Đổi giá
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        placeholder="Số chỗ"
                        value={bulkCapacity}
                        onChange={e => setBulkCapacity(e.target.value)}
                        className="min-h-[34px] w-24 rounded-[2px] bg-white px-2.5 font-mono text-xs font-bold text-[#111111] tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => bulkCapacity !== "" && runBulkPatch({ updates: { capacity: Number(bulkCapacity) } })}
                        className="min-h-[34px] rounded-[2px] bg-[#c8102e] px-3 text-xs font-bold text-white hover:bg-[#a50d26] transition"
                      >
                        Đổi chỗ
                      </button>
                    </div>

                    {amenities.length > 0 && (
                      <div className="flex items-center gap-1.5">
                        <select
                          value={bulkAmenityId}
                          onChange={e => setBulkAmenityId(e.target.value)}
                          className="min-h-[34px] rounded-[2px] bg-white px-2.5 text-xs font-bold text-[#111111]"
                        >
                          <option value="">-- Chọn tiện ích --</option>
                          {amenities.map(a => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => bulkAmenityId && runBulkPatch({ updates: {}, add_amenity_ids: [bulkAmenityId] })}
                          className="min-h-[34px] rounded-[2px] bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-500 transition"
                        >
                          +Gán
                        </button>
                        <button
                          type="button"
                          onClick={() => bulkAmenityId && runBulkPatch({ updates: {}, remove_amenity_ids: [bulkAmenityId] })}
                          className="min-h-[34px] rounded-[2px] bg-[#c8102e] px-3 text-xs font-bold text-white hover:bg-[#a50d26] transition"
                        >
                          -Gỡ
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[2px] bg-[#c8102e] px-3 py-1.5 font-mono text-xs font-extrabold text-white tabular-nums">
                    ĐÃ CHỌN {selectedIds.size} PHÒNG
                  </span>

                  <button
                    type="button"
                    onClick={() => runBulkPatch({ updates: { is_locked: true } })}
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20 transition"
                  >
                    <Lock className="h-3.5 w-3.5" /> Khóa
                  </button>
                  <button
                    type="button"
                    onClick={() => runBulkPatch({ updates: { is_locked: false } })}
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-emerald-500 bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 transition"
                  >
                    <Unlock className="h-3.5 w-3.5" /> Mở
                  </button>

                  <select
                    onChange={e => {
                      if (!e.target.value) return;
                      const val = e.target.value === "AUTO" ? null : e.target.value;
                      runBulkPatch({ updates: { fixed_gender: val } });
                      e.target.value = "";
                    }}
                    className="min-h-[34px] rounded-[2px] border border-white/20 bg-white px-2.5 text-xs font-bold text-[#111111]"
                  >
                    <option value="">Đổi giới tính...</option>
                    <option value="AUTO">Tự động</option>
                    <option value="MALE">Nam cố định</option>
                    <option value="FEMALE">Nữ cố định</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setShowAdvancedBulk(v => !v)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-[2px] border px-3 py-1.5 text-xs font-bold transition",
                      showAdvancedBulk
                        ? "border-white bg-white text-[#111111]"
                        : "border-white/25 bg-white/10 text-white hover:bg-white/20"
                    )}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Nâng cao
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIds(new Set());
                      setShowAdvancedBulk(false);
                    }}
                    className="ml-auto rounded-[2px] border border-white/30 px-3 py-1.5 text-xs font-bold text-white/90 hover:bg-white/10 transition"
                  >
                    Bỏ chọn
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        /* Master Data Tab */
        <div className="space-y-5">
          {masterError && (
            <div className="animate-shake border border-[#c8102e] bg-red-50 px-4 py-3 text-sm font-bold text-[#c8102e]">
              {masterError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Buildings */}
            <div className="border border-[#18181b] bg-white p-5 space-y-5">
              <div className="border-b border-[#d4d0c8] pb-3">
                <h2 className="text-lg font-extrabold text-[#111111]">Danh mục Tòa nhà / Dãy</h2>
                <p className="mt-1 text-xs text-[#52525b]">
                  Bước 1: Tạo tòa nhà → Bước 2: Bấm &quot;+ Tạo phòng&quot; ngay trên tòa nhà đó.
                </p>
              </div>
              <form onSubmit={handleCreateBuilding} className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#52525b]">
                    Mã tòa <span className="text-[#c8102e]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={bCode}
                    onChange={e => setBCode(e.target.value)}
                    placeholder="VD: D10"
                    className="min-h-[40px] w-full rounded-[2px] border border-[#18181b] bg-[#f5f2eb] px-3 text-sm font-mono uppercase focus:border-[#c8102e] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#52525b]">
                    Tên tòa nhà <span className="text-[#c8102e]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={bName}
                    onChange={e => setBName(e.target.value)}
                    placeholder="VD: Nhà D10"
                    className="min-h-[40px] w-full rounded-[2px] border border-[#18181b] bg-[#f5f2eb] px-3 text-sm focus:border-[#c8102e] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#52525b]">Thứ tự</label>
                  <input
                    type="number"
                    min={1}
                    value={bSort}
                    onChange={e => setBSort(Number(e.target.value))}
                    className="min-h-[40px] w-full rounded-[2px] border border-[#18181b] bg-[#f5f2eb] px-3 text-sm font-mono tabular-nums focus:border-[#c8102e] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[2px] bg-[#c8102e] px-4 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#a50d26] transition"
                  >
                    <Plus className="h-4 w-4" /> Thêm tòa
                  </button>
                </div>
              </form>

              <ul className="divide-y divide-[#d4d0c8]">
                {buildings.map(b => {
                  const countInBuilding = rooms.filter(r => r.building_id === b.id).length;
                  const isEditing = editingBuildingId === b.id;
                  return (
                    <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
                      {isEditing ? (
                        <div className="flex flex-1 flex-wrap items-center gap-2">
                          <span className="font-mono font-extrabold text-[#111111]">{b.code}</span>
                          <input
                            type="text"
                            value={editBName}
                            onChange={e => setEditBName(e.target.value)}
                            className="rounded-[2px] border border-[#18181b] px-2.5 py-1 text-sm"
                          />
                          <input
                            type="number"
                            min={1}
                            value={editBSort}
                            onChange={e => setEditBSort(Number(e.target.value))}
                            className="w-20 rounded-[2px] border border-[#18181b] px-2.5 py-1 text-sm font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveBuildingEdit(b.id)}
                            className="rounded-[2px] bg-emerald-600 p-2 text-white"
                            title="Lưu"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingBuildingId(null)}
                            className="rounded-[2px] bg-[#ebe7de] p-2 text-[#111111]"
                            title="Hủy"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div>
                          <span className="bg-[#111111] px-2 py-0.5 font-mono text-xs font-extrabold text-white">
                            {b.code}
                          </span>{" "}
                          <span className="ml-1 font-extrabold text-[#111111]">{formatBuildingName(b.name)}</span>
                          <p className="mt-1 font-mono text-xs font-medium text-[#52525b] tabular-nums">
                            {countInBuilding} phòng · Thứ tự #{b.sort_order}
                          </p>
                        </div>
                      )}

                      {!isEditing && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setModalBuildingId(b.id);
                              setShowBulkModal(true);
                            }}
                            className="flex items-center gap-1 rounded-[2px] border border-[#c8102e] bg-red-50 px-2.5 py-1.5 text-xs font-extrabold text-[#c8102e] hover:bg-red-100"
                          >
                            <Plus className="h-3.5 w-3.5" /> Tạo phòng
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBuildingId(b.id);
                              setEditBName(b.name);
                              setEditBSort(b.sort_order);
                            }}
                            className="rounded-[2px] border border-[#d4d0c8] p-1.5 text-[#52525b] hover:border-[#18181b] hover:text-[#111111]"
                            title="Sửa tên / thứ tự"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingLockBuilding(b)}
                            className={cn(
                              "rounded-[2px] border px-2.5 py-1.5 text-xs font-bold transition",
                              b.is_locked
                                ? "border-[#c8102e] bg-red-50 text-[#c8102e]"
                                : "border-[#18181b] bg-white text-[#111111] hover:bg-[#f5f2eb]"
                            )}
                          >
                            {b.is_locked ? "Đang khóa" : "Đang mở"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBuilding(b.id)}
                            className="rounded-[2px] border border-[#d4d0c8] p-1.5 text-[#c8102e] hover:border-[#c8102e] hover:bg-red-50"
                            title="Xóa tòa"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Amenities */}
            <div className="border border-[#18181b] bg-white p-5 space-y-5">
              <div className="border-b border-[#d4d0c8] pb-3">
                <h2 className="text-lg font-extrabold text-[#111111]">Danh mục Tiện ích</h2>
                <p className="mt-1 text-xs text-[#52525b]">
                  Các nhãn tiện ích để gắn cho phòng và giúp sinh viên lọc phòng nhanh chóng.
                </p>
              </div>
              <form onSubmit={handleCreateAmenity} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={aName}
                  onChange={e => setAName(e.target.value)}
                  placeholder="Nhập tên tiện ích mới..."
                  className="min-h-[40px] flex-1 rounded-[2px] border border-[#18181b] bg-[#f5f2eb] px-3.5 text-sm focus:border-[#c8102e] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex min-h-[40px] items-center gap-1.5 rounded-[2px] bg-[#111111] px-4 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#c8102e] transition"
                >
                  <Plus className="h-4 w-4" /> Thêm
                </button>
              </form>

              {(() => {
                const existingNames = new Set(amenities.map(a => a.name.toLowerCase()));
                const suggestions = ["Điều hòa", "Nóng lạnh", "Khép kín", "Giường tầng", "Wifi", "Tủ cá nhân"].filter(
                  s => !existingNames.has(s.toLowerCase())
                );
                if (suggestions.length === 0) return null;
                return (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#52525b]">Gợi ý nhanh:</span>
                    {suggestions.map(s => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => createAmenityByName(s)}
                        className="rounded-[2px] border border-dashed border-[#c8102e] bg-red-50 px-3 py-1 text-xs font-bold text-[#c8102e] hover:bg-red-100"
                      >
                        + {s}
                      </button>
                    ))}
                  </div>
                );
              })()}

              <div className="flex flex-wrap gap-2 pt-2">
                {amenities.map(a => (
                  <span
                    key={a.id}
                    className="inline-flex items-center gap-2 rounded-[2px] border border-[#18181b] bg-[#f5f2eb] px-3 py-1.5 text-xs font-bold text-[#111111]"
                  >
                    <AmenityIcon icon={a.icon} name={a.name} className="h-3.5 w-3.5 text-[#52525b]" />
                    {a.name}
                    <button
                      type="button"
                      onClick={() => handleDeleteAmenity(a.id)}
                      className="text-[#52525b] hover:text-[#c8102e] font-extrabold text-sm leading-none"
                      title="Xóa tiện ích"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {showBulkModal && (
        <BulkRoomGeneratorModal
          buildings={buildings}
          amenities={amenities}
          initialBuildingId={modalBuildingId}
          onClose={() => {
            setShowBulkModal(false);
            setModalBuildingId(undefined);
          }}
          onCreated={loadData}
        />
      )}

      {drawerRoom && (
        <RoomDetailDrawer
          key={drawerRoom.id}
          room={drawerRoom}
          amenities={amenities}
          onClose={() => setDrawerRoom(null)}
          onUpdated={loadData}
        />
      )}

      {dragBox?.active && (
        <div
          style={{
            left: Math.min(dragBox.startX, dragBox.curX),
            top: Math.min(dragBox.startY, dragBox.curY),
            width: Math.abs(dragBox.curX - dragBox.startX),
            height: Math.abs(dragBox.curY - dragBox.startY),
          }}
          className="pointer-events-none fixed z-40 rounded-[2px] border border-[#c8102e] bg-[#c8102e]/10"
        >
          <span className="absolute -top-6 left-0 rounded-[2px] bg-[#c8102e] px-2 py-0.5 font-mono text-[11px] font-extrabold text-white tabular-nums whitespace-nowrap">
            Đang chọn {selectedIds.size} phòng
          </span>
        </div>
      )}

      <RoomContextMenu
        state={contextMenu}
        onClose={() => setContextMenu(null)}
        onInspect={room => setDrawerRoom(room)}
        onBulkPatch={runBulkPatchForIds}
        onSelectFloor={selectRoomGroup}
      />

      <AdminCommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        rooms={rooms}
        buildings={buildings}
        onSelectRoom={room => setDrawerRoom(room)}
        onFilterBuilding={bId => setBuildingFilter(bId)}
        onFilterStatus={st => setStatusFilter(st)}
        onOpenBulkCreate={() => {
          setModalBuildingId(undefined);
          setShowBulkModal(true);
        }}
      />

      {pendingLockBuilding && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/55 p-4"
          onClick={() => !lockSubmitting && setPendingLockBuilding(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lock-confirm-title"
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md border-2 border-[#18181b] bg-white p-6"
          >
            <div className="flex items-start gap-3.5">
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center border",
                  pendingLockBuilding.is_locked
                    ? "border-emerald-700 bg-emerald-50 text-emerald-700"
                    : "border-[#c8102e] bg-red-50 text-[#c8102e]"
                )}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h3 id="lock-confirm-title" className="text-base font-extrabold text-[#111111]">
                  {pendingLockBuilding.is_locked ? "Xác nhận mở khóa tòa nhà" : "Xác nhận khóa tòa nhà"}
                </h3>
                <p className="text-sm text-[#52525b] leading-relaxed">
                  Bạn sắp{" "}
                  <strong className="text-[#111111]">
                    {pendingLockBuilding.is_locked ? "mở khóa" : "khóa"}
                  </strong>{" "}
                  <strong className="text-[#111111]">
                    {formatBuildingName(pendingLockBuilding.name)} ({pendingLockBuilding.code})
                  </strong>
                  .{" "}
                  {pendingLockBuilding.is_locked
                    ? "Sinh viên sẽ có thể xem và đăng ký các phòng còn chỗ trong tòa này."
                    : "Toàn bộ phòng thuộc tòa sẽ tạm ngừng tiếp nhận đăng ký mới trên Cổng Sinh viên."}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={lockSubmitting}
                onClick={() => setPendingLockBuilding(null)}
                className="min-h-[38px] rounded-[2px] border border-[#18181b] bg-white px-4 text-xs font-bold text-[#111111] hover:bg-[#f5f2eb] transition"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={lockSubmitting}
                onClick={confirmToggleBuildingLock}
                className={cn(
                  "min-h-[38px] rounded-[2px] px-4 text-xs font-extrabold text-white transition disabled:opacity-60",
                  pendingLockBuilding.is_locked
                    ? "bg-emerald-700 hover:bg-emerald-800"
                    : "bg-[#c8102e] hover:bg-[#a50d26]"
                )}
              >
                {lockSubmitting
                  ? "Đang xử lý..."
                  : pendingLockBuilding.is_locked
                  ? "Mở khóa tòa"
                  : "Khóa tòa"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
