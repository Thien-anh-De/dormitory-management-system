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

  // Ctrl+K / Cmd+K Command Palette shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen(prev => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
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
    <div className="space-y-4 pb-20">
      {/* Header + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-[#5C6672] tabular-nums">
            {rooms.length} phòng · Kéo chuột chọn vùng, Shift+Click chọn dải, chuột phải thao tác nhanh, Ctrl+K tìm phòng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#CBD2DC] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setTab("GRID")}
              className={cn(
                "h-8 whitespace-nowrap rounded px-3 text-sm font-medium transition-colors",
                tab === "GRID" ? "bg-[#14191F] text-white" : "text-[#5C6672] hover:text-[#14191F]"
              )}
            >
              Mặt cắt phòng
            </button>
            <button
              type="button"
              onClick={() => setTab("MASTER")}
              className={cn(
                "h-8 whitespace-nowrap rounded px-3 text-sm font-medium transition-colors",
                tab === "MASTER" ? "bg-[#14191F] text-white" : "text-[#5C6672] hover:text-[#14191F]"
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
            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#B8142C] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#961024] disabled:bg-[#E2E6EC] disabled:text-[#5C6672]"
          >
            <Sparkles className="h-4 w-4" />
            <span>Tạo phòng hàng loạt</span>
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

          {/* Compact Search & Building Filter Bar */}
          <div className="arch-panel flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64707D]" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Tìm mã phòng..."
                  className="h-9 rounded-md border border-[#CBD2DC] bg-[#FAFAFA] pl-9 pr-3 text-sm text-[#14191F] placeholder:text-[#85909E] focus:border-[#B8142C] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                aria-label="Lọc theo tòa nhà"
                value={buildingFilter}
                onChange={e => setBuildingFilter(e.target.value)}
                className="h-9 rounded-md border border-[#CBD2DC] bg-white px-3 text-sm font-medium text-[#14191F] focus:border-[#B8142C] focus:outline-none"
              >
                <option value="ALL">Tất cả tòa nhà</option>
                {buildings.map(b => (
                  <option key={b.id} value={b.id}>
                    {formatBuildingName(b.name)} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3 text-xs text-[#5C6672] tabular-nums">
              <span>
                Hiển thị <strong className="font-semibold text-[#14191F]">{filteredRooms.length}</strong> /{" "}
                {rooms.length} phòng
              </span>
              {(search.trim() !== "" || buildingFilter !== "ALL" || statusFilter !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setBuildingFilter("ALL");
                    setStatusFilter("ALL");
                  }}
                  className="rounded border border-[#CBD2DC] bg-white px-2.5 py-1 text-xs font-medium text-[#14191F] hover:border-[#14191F]"
                >
                  Xóa lọc
                </button>
              )}
            </div>
          </div>

          {/* ── CONTEXTUAL BULK ACTION TOOLBAR (appears inline/sticky when rooms selected) ── */}
          {selectedIds.size > 0 && (
            <div className="sticky top-14 z-20 border border-[#B8142C] bg-[#FDF2F4] px-4 py-2.5 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#B8142C] px-2.5 py-1 text-xs font-semibold text-white tabular-nums">
                  Đã chọn {selectedIds.size} phòng
                </span>

                <button
                  type="button"
                  onClick={() => runBulkPatch({ updates: { is_locked: true } })}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#CBD2DC] bg-white px-3 text-xs font-semibold text-[#B8142C] hover:border-[#B8142C]"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Khóa phòng</span>
                </button>
                <button
                  type="button"
                  onClick={() => runBulkPatch({ updates: { is_locked: false } })}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#166534] px-3 text-xs font-semibold text-white hover:bg-[#14532D]"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  <span>Mở khóa</span>
                </button>

                <select
                  aria-label="Đổi giới tính hàng loạt"
                  onChange={e => {
                    if (!e.target.value) return;
                    const val = e.target.value === "AUTO" ? null : e.target.value;
                    runBulkPatch({ updates: { fixed_gender: val } });
                    e.target.value = "";
                  }}
                  className="h-8 rounded-md border border-[#CBD2DC] bg-white px-2.5 text-xs font-medium text-[#14191F]"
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
                    "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors",
                    showAdvancedBulk
                      ? "border-[#14191F] bg-[#14191F] text-white"
                      : "border-[#CBD2DC] bg-white text-[#14191F] hover:border-[#14191F]"
                  )}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Giá / Sức chứa / Tiện ích</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedIds(new Set());
                    setShowAdvancedBulk(false);
                  }}
                  className="ml-auto h-8 rounded-md border border-[#CBD2DC] bg-white px-3 text-xs font-medium text-[#5C6672] hover:border-[#14191F] hover:text-[#14191F]"
                >
                  Bỏ chọn
                </button>
              </div>

              {showAdvancedBulk && (
                <div className="flex flex-wrap items-center gap-2 border-t border-[#F2BFC7] pt-2.5">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      placeholder="Giá mới (đ)"
                      value={bulkPrice}
                      onChange={e => setBulkPrice(e.target.value)}
                      className="h-8 w-32 rounded-md border border-[#CBD2DC] bg-white px-2.5 text-xs text-[#14191F] tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => bulkPrice && runBulkPatch({ updates: { price: Number(bulkPrice) } })}
                      className="h-8 rounded-md bg-[#14191F] px-3 text-xs font-semibold text-white hover:bg-[#B8142C]"
                    >
                      Áp dụng giá
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      placeholder="Số chỗ"
                      value={bulkCapacity}
                      onChange={e => setBulkCapacity(e.target.value)}
                      className="h-8 w-24 rounded-md border border-[#CBD2DC] bg-white px-2.5 text-xs text-[#14191F] tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => bulkCapacity !== "" && runBulkPatch({ updates: { capacity: Number(bulkCapacity) } })}
                      className="h-8 rounded-md bg-[#14191F] px-3 text-xs font-semibold text-white hover:bg-[#B8142C]"
                    >
                      Đổi chỗ
                    </button>
                  </div>

                  {amenities.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <select
                        value={bulkAmenityId}
                        onChange={e => setBulkAmenityId(e.target.value)}
                        className="h-8 rounded-md border border-[#CBD2DC] bg-white px-2.5 text-xs text-[#14191F]"
                      >
                        <option value="">Chọn tiện ích...</option>
                        {amenities.map(a => (
                          <option key={a.id} value={a.id}>{a.name}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => bulkAmenityId && runBulkPatch({ updates: {}, add_amenity_ids: [bulkAmenityId] })}
                        className="h-8 rounded-md bg-[#166534] px-2.5 text-xs font-semibold text-white"
                      >
                        Gán tiện ích
                      </button>
                      <button
                        type="button"
                        onClick={() => bulkAmenityId && runBulkPatch({ updates: {}, remove_amenity_ids: [bulkAmenityId] })}
                        className="h-8 rounded-md border border-[#B8142C] bg-white px-2.5 text-xs font-semibold text-[#B8142C]"
                      >
                        Gỡ tiện ích
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── ARCHITECTURAL BUILDING CUTAWAY CANVAS (Synchronized with Student Portal) ── */}
          {loading ? (
            <div className="skeleton h-96 rounded-md" />
          ) : grouped.length === 0 ? (
            <div className="border border-dashed border-[#CBD2DC] bg-white p-12 text-center">
              <p className="font-display text-lg font-bold text-[#14191F]">
                {rooms.length === 0
                  ? "Chưa có phòng nào trong hệ thống"
                  : "Không có phòng phù hợp điều kiện lọc"}
              </p>
              <p className="mt-1 text-sm text-[#5C6672]">
                {rooms.length === 0
                  ? 'Bấm "Tạo phòng hàng loạt" hoặc sang mục "Tòa nhà & Tiện ích" để khởi tạo tòa nhà đầu tiên.'
                  : "Xóa từ khóa tìm kiếm hoặc chọn Tất cả để xem toàn bộ mặt cắt tòa nhà."}
              </p>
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
                const freeBedsInBuilding = buildingRooms.reduce((sum, r) => {
                  if (building.is_locked || r.is_locked || r.capacity <= 0) return sum;
                  return sum + Math.max(0, r.capacity - r.current_count);
                }, 0);

                return (
                  <section
                    key={building.id}
                    aria-label={`Mặt cắt ${formatBuildingName(building.name)}`}
                    className="border border-[#CBD2DC] border-t-4 border-t-[#14191F] bg-white"
                  >
                    {/* Architectural Roof Beam */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6EC] px-5 py-3.5">
                      <div className="flex flex-wrap items-baseline gap-3">
                        <h2 className="font-display text-xl font-bold tracking-tight text-[#14191F]">
                          {formatBuildingName(building.name)}
                        </h2>
                        <span className="text-sm text-[#5C6672] tabular-nums">
                          Mã {building.code} · {floors.length} tầng, {buildingRooms.length} phòng
                        </span>
                        {building.is_locked ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569]">
                            <Lock className="h-3.5 w-3.5" />
                            Đang khóa
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-[#166534] tabular-nums">
                            Còn {freeBedsInBuilding} giường trống
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => selectRoomGroup(buildingRooms)}
                          className="h-8 rounded-md border border-[#CBD2DC] bg-white px-3 text-xs font-medium text-[#14191F] hover:border-[#14191F] tabular-nums"
                        >
                          Chọn cả tòa ({buildingRooms.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingLockBuilding(building)}
                          className={cn(
                            "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors",
                            building.is_locked
                              ? "border-[#BBF7D0] bg-[#ECFDF5] text-[#166534] hover:bg-[#166534] hover:text-white"
                              : "border-[#CBD2DC] bg-white text-[#B8142C] hover:border-[#B8142C] hover:bg-[#FDF2F4]"
                          )}
                        >
                          {building.is_locked ? (
                            <>
                              <Unlock className="h-3.5 w-3.5" />
                              <span>Mở khóa tòa</span>
                            </>
                          ) : (
                            <>
                              <Lock className="h-3.5 w-3.5" />
                              <span>Khóa tòa</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Architectural Floor Cutaway Rows */}
                    <div className="cutaway-paper divide-y divide-[#CBD2DC]">
                      {floors.map(({ floor, rooms: fRooms }) => {
                        const floorKey = `${building.id}-${floor}`;
                        const collapsed = collapsedFloors.has(floorKey);
                        const floorFree = fRooms.reduce((sum, r) => {
                          if (building.is_locked || r.is_locked || r.capacity <= 0) return sum;
                          return sum + Math.max(0, r.capacity - r.current_count);
                        }, 0);

                        return (
                          <div key={floorKey} className="flex flex-col md:flex-row md:items-stretch">
                            {/* Left Elevation Axis */}
                            <div className="flex items-center justify-between gap-2 border-b border-[#E2E6EC] bg-[#FAFAFA] px-4 py-2.5 md:w-36 md:shrink-0 md:flex-col md:items-start md:justify-center md:border-b-0 md:border-r">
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
                                className="flex items-center gap-1 font-display text-base font-bold text-[#14191F] hover:text-[#B8142C] tabular-nums"
                              >
                                {collapsed ? (
                                  <ChevronRight className="h-4 w-4" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" />
                                )}
                                <span>Tầng {floor}</span>
                              </button>
                              <div className="flex items-center gap-2 md:flex-col md:items-start md:gap-1">
                                <span className="text-xs text-[#5C6672] tabular-nums">
                                  {fRooms.length} phòng · {floorFree} trống
                                </span>
                                <button
                                  type="button"
                                  onClick={() => selectRoomGroup(fRooms)}
                                  className="text-xs font-medium text-[#B8142C] hover:underline"
                                >
                                  Chọn cả tầng
                                </button>
                              </div>
                            </div>

                            {/* Rooms Grid on Floor Slab */}
                            {!collapsed && (
                              <div className="flex-1 p-3">
                                <div
                                  className={cn(
                                    "grid gap-2",
                                    viewMode === "OVERVIEW"
                                      ? "grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9"
                                      : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5"
                                  )}
                                >
                                  {fRooms.map(r => {
                                    const status = getRoomVisualStatus(r, building.is_locked);
                                    const isLocked = status === "LOCKED";
                                    const isOver = status === "OVER";
                                    const isFull = status === "FULL";
                                    const checked = selectedIds.has(r.id);

                                    const dotCls = isLocked
                                      ? "bg-[#64748B]"
                                      : isOver
                                      ? "bg-[#C2410C]"
                                      : isFull
                                      ? "bg-[#B8142C]"
                                      : "bg-[#166534]";

                                    const bedFillCls = isLocked
                                      ? "border-[#CBD2DC] bg-[#E2E6EC]"
                                      : isOver
                                      ? "border-[#C2410C] bg-[#C2410C]"
                                      : isFull
                                      ? "border-[#B8142C] bg-[#B8142C]"
                                      : "border-[#14191F] bg-[#14191F]";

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
                                          "relative rounded border bg-white p-2.5 transition-colors cursor-pointer",
                                          isLocked && "hatch-locked bg-[#FAFAFA]",
                                          checked
                                            ? "border-2 border-[#B8142C] bg-[#FDF2F4]/50"
                                            : "border-[#CBD2DC] hover:border-[#14191F]"
                                        )}
                                      >
                                        <div className="flex items-center justify-between gap-1">
                                          <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#14191F] tabular-nums">
                                            <span className={cn("h-2 w-2 rounded-[2px] shrink-0", dotCls)} />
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
                                            className="h-3.5 w-3.5 rounded border-[#CBD2DC] accent-[#B8142C] cursor-pointer"
                                          />
                                        </div>

                                        {viewMode === "DETAIL" ? (
                                          <div className="mt-2 space-y-2">
                                            {r.capacity > 0 && r.capacity <= 12 ? (
                                              <div className="flex flex-wrap gap-1">
                                                {Array.from({ length: r.capacity }).map((_, idx) => {
                                                  const occupied = idx < r.current_count;
                                                  return (
                                                    <span
                                                      key={idx}
                                                      className={cn(
                                                        "h-2.5 flex-1 min-w-[8px] rounded-[2px] border",
                                                        occupied
                                                          ? bedFillCls
                                                          : isLocked
                                                          ? "border-[#CBD2DC] bg-[#F1F3F5]"
                                                          : "border-[#166534] bg-[#ECFDF5]"
                                                      )}
                                                    />
                                                  );
                                                })}
                                              </div>
                                            ) : null}
                                            <div className="flex items-center justify-between text-xs tabular-nums">
                                              <span
                                                className={cn(
                                                  "font-semibold",
                                                  isLocked
                                                    ? "text-[#475569]"
                                                    : isOver
                                                    ? "text-[#9A3412]"
                                                    : isFull
                                                    ? "text-[#B8142C]"
                                                    : "text-[#166534]"
                                                )}
                                              >
                                                {r.current_count}/{r.capacity} chỗ
                                              </span>
                                              <span className="text-[#5C6672]">
                                                {r.gender_type === "MALE"
                                                  ? "Nam"
                                                  : r.gender_type === "FEMALE"
                                                  ? "Nữ"
                                                  : "Linh hoạt"}
                                              </span>
                                            </div>
                                          </div>
                                        ) : (
                                          <div className="mt-1 flex items-center justify-between text-[11px] font-medium text-[#5C6672] tabular-nums">
                                            <span>{r.current_count}/{r.capacity}</span>
                                            <span>{r.gender_type === "MALE" ? "Nam" : r.gender_type === "FEMALE" ? "Nữ" : "—"}</span>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Master Data Tab */
        <div className="space-y-5">
          {masterError && (
            <div className="animate-shake rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-[15px] font-bold text-red-700">
              {masterError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Buildings */}
            <div className="arch-panel p-5 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#14191F]">Danh mục tòa nhà</h2>
                <p className="mt-0.5 text-sm text-[#5C6672]">
                  Tạo tòa nhà trước, sau đó tạo phòng theo từng tòa hoặc hàng loạt.
                </p>
              </div>
              <form onSubmit={handleCreateBuilding} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 items-end">
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-[#5C6672]">
                    Mã tòa <span className="text-[#B8142C]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={bCode}
                    onChange={e => setBCode(e.target.value)}
                    placeholder="VD: D10"
                    className="h-10 w-full rounded-md border border-[#CBD2DC] bg-white px-3 text-sm uppercase tabular-nums focus:border-[#B8142C] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="mb-1 block text-xs font-medium text-[#5C6672]">
                    Tên tòa nhà <span className="text-[#B8142C]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={bName}
                    onChange={e => setBName(e.target.value)}
                    placeholder="VD: Nhà D10"
                    className="h-10 w-full rounded-md border border-[#CBD2DC] bg-white px-3 text-sm focus:border-[#B8142C] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-[#5C6672]">Thứ tự</label>
                  <input
                    type="number"
                    min={1}
                    value={bSort}
                    onChange={e => setBSort(Number(e.target.value))}
                    className="h-10 w-full rounded-md border border-[#CBD2DC] bg-white px-3 text-sm tabular-nums focus:border-[#B8142C] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-[#B8142C] px-3 text-sm font-semibold text-white hover:bg-[#961024] transition-colors"
                  >
                    <Plus className="h-4 w-4" /> Thêm tòa
                  </button>
                </div>
              </form>

              <ul className="divide-y divide-black/8">
                {buildings.map(b => {
                  const countInBuilding = rooms.filter(r => r.building_id === b.id).length;
                  const isEditing = editingBuildingId === b.id;
                  return (
                    <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-4 text-[15px]">
                      {isEditing ? (
                        <div className="flex flex-1 flex-wrap items-center gap-2">
                          <span className="font-mono font-extrabold text-[#111114]">{b.code}</span>
                          <input
                            type="text"
                            value={editBName}
                            onChange={e => setEditBName(e.target.value)}
                            className="rounded-xl border border-black/15 px-3 py-1.5 text-[15px]"
                          />
                          <input
                            type="number"
                            min={1}
                            value={editBSort}
                            onChange={e => setEditBSort(Number(e.target.value))}
                            className="w-20 rounded-xl border border-black/15 px-3 py-1.5 text-[15px]"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveBuildingEdit(b.id)}
                            className="rounded-xl bg-emerald-600 p-2 text-white"
                            title="Lưu"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingBuildingId(null)}
                            className="rounded-xl bg-stone-200 p-2 text-stone-700"
                            title="Hủy"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div>
                          <span className="rounded-lg bg-[#111114] px-2.5 py-0.5 font-mono text-sm font-extrabold text-white">
                            {b.code}
                          </span>{" "}
                          <span className="ml-1 font-extrabold text-slate-900">{formatBuildingName(b.name)}</span>
                          <p className="mt-1 text-sm font-medium text-stone-500">
                            {countInBuilding} phòng · Thứ tự hiển thị #{b.sort_order}
                          </p>
                        </div>
                      )}

                      {!isEditing && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setModalBuildingId(b.id);
                              setShowBulkModal(true);
                            }}
                            className="flex items-center gap-1 rounded-xl bg-red-50 px-3 py-2 text-sm font-extrabold text-[#c8102e] hover:bg-red-100"
                          >
                            <Plus className="h-4 w-4" /> Tạo phòng
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBuildingId(b.id);
                              setEditBName(b.name);
                              setEditBSort(b.sort_order);
                            }}
                            className="rounded-xl p-2 text-stone-600 hover:bg-stone-100"
                            title="Sửa tên / thứ tự"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingLockBuilding(b)}
                            className={cn(
                              "rounded-xl border px-3 py-2 text-sm font-bold transition",
                              b.is_locked
                                ? "border-red-200 bg-red-50 text-[#c8102e]"
                                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            )}
                          >
                            {b.is_locked ? "Đang khóa" : "Đang mở"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBuilding(b.id)}
                            className="rounded-xl p-2 text-red-600 hover:bg-red-50"
                            title="Xóa tòa"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Amenities */}
            <div className="arch-panel p-5 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#14191F]">Danh mục tiện ích</h2>
                <p className="mt-0.5 text-sm text-[#5C6672]">
                  Tiện ích dùng để gắn cho phòng và làm bộ lọc ở cổng sinh viên.
                </p>
              </div>
              <form onSubmit={handleCreateAmenity} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={aName}
                  onChange={e => setAName(e.target.value)}
                  placeholder="Nhập tên tiện ích mới..."
                  className="h-10 flex-1 rounded-md border border-[#CBD2DC] bg-white px-3 text-sm focus:border-[#B8142C] focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex h-10 items-center gap-1.5 rounded-md bg-[#14191F] px-4 text-sm font-semibold text-white hover:bg-[#B8142C] transition-colors"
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
                    <span className="text-sm font-bold text-stone-600">Gợi ý nhanh:</span>
                    {suggestions.map(s => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => createAmenityByName(s)}
                        className="rounded-full border border-dashed border-red-400 bg-red-50 px-3.5 py-1.5 text-sm font-bold text-[#c8102e] hover:bg-red-100"
                      >
                        + {s}
                      </button>
                    ))}
                  </div>
                );
              })()}

              <div className="flex flex-wrap gap-2.5 pt-2">
                {amenities.map(a => (
                  <span
                    key={a.id}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-sm font-bold text-slate-800"
                  >
                    <AmenityIcon icon={a.icon} name={a.name} className="h-3.5 w-3.5 text-slate-500" />
                    {a.name}
                    <button
                      type="button"
                      onClick={() => handleDeleteAmenity(a.id)}
                      className="text-stone-400 hover:text-[#c8102e] font-extrabold text-base leading-none"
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
          className="pointer-events-none fixed z-40 rounded-lg border border-[#c8102e] bg-[#c8102e]/10"
        >
          <span className="absolute -top-6 left-0 rounded-md bg-[#c8102e] px-2 py-0.5 text-[11px] font-extrabold text-white shadow-sm tabular-nums whitespace-nowrap">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => !lockSubmitting && setPendingLockBuilding(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lock-confirm-title"
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start gap-3.5">
              <div
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                  pendingLockBuilding.is_locked ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-[#c8102e]"
                )}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h3 id="lock-confirm-title" className="text-lg font-extrabold text-slate-900">
                  {pendingLockBuilding.is_locked ? "Xác nhận mở khóa tòa nhà" : "Xác nhận khóa tòa nhà"}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Bạn sắp{" "}
                  <strong className="text-slate-900">
                    {pendingLockBuilding.is_locked ? "mở khóa" : "khóa"}
                  </strong>{" "}
                  <strong className="text-slate-900">
                    {formatBuildingName(pendingLockBuilding.name)} ({pendingLockBuilding.code})
                  </strong>
                  .{" "}
                  {pendingLockBuilding.is_locked
                    ? "Sinh viên sẽ có thể xem và đăng ký các phòng còn chỗ trong tòa này."
                    : "Toàn bộ phòng thuộc tòa sẽ tạm ngừng tiếp nhận đăng ký mới trên Cổng Sinh viên."}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={lockSubmitting}
                onClick={() => setPendingLockBuilding(null)}
                className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={lockSubmitting}
                onClick={confirmToggleBuildingLock}
                className={cn(
                  "min-h-[42px] rounded-xl px-4 text-sm font-extrabold text-white transition disabled:opacity-60",
                  pendingLockBuilding.is_locked
                    ? "bg-emerald-600 hover:bg-emerald-700"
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
