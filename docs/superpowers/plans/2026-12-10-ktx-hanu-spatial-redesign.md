# KTX HANU Spatial Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign KTX HANU Student Portal into an Editorial Header + 68/32 Split Architectural Cutaway with X-Ray Lens Filtering, and upgrade Admin Rooms into a 300-room Spatial Command Center (Telemetry Strip, Density Zoom, Drag-to-Select / Shift+Click, Right-Click Context Menu, `Ctrl+K` Command Palette, Slide-over Drawer) without changing any API or backend data logic.

**Architecture:** Extract pure room-status/price helpers, build focused spatial UI components (`BuildingCutaway`, `RoomInspectorPanel`, `AdminTelemetryStrip`, `RoomContextMenu`, `AdminCommandPalette`) using Tailwind CSS v4 + `lucide-react` only (zero new dependencies), and wire them cleanly into `PortalClient.tsx` and `admin/rooms/page.tsx`.

**Tech Stack:** Next.js 16.4.6 (App Router, Turbopack), React 19, Tailwind CSS v4, `lucide-react`, TypeScript 5.

**Orchestration & Fallback:**
- **Neon (Planner):** Locks component interfaces, phase order, and verification gates.
- **Hydro (Coder):** Executes Phases 1–4 sequentially, keeping all API routes and registration/admin mutation logic untouched.
- **Fallback Gate:** If `npx tsc --noEmit`, `npm run lint`, or `npm run build` fails **more than 2 consecutive times**, stop coding immediately and return to Neon.

## Global Constraints

- Zero new npm packages; use existing Tailwind CSS + `lucide-react` only.
- Preserve all API routes (`/api/public/rooms`, `/api/public/register`, `/api/admin/rooms`, `/api/admin/buildings`, `/api/admin/amenities`) and `RegistrationModal` / `RoomDetailDrawer` / `BulkRoomGeneratorModal` contracts.
- Brand & aesthetic (`taste-skill`): HANU Crimson `#C8102E` as laser/accent signal on neutral Slate/Zinc technical surfaces (`#f4f5f7` / `#f8fafc` / `#ffffff`, hairline `#e2e8f0` / `#cbd5e1`), `tabular-nums` on every numeric readout, subtle blueprint grid, zero generic 5-KPI admin blocks or heavy dark hero boxes.
- Keep Hotline **Mr. Quang Kiệm — 0984 078 193** (`tel:0984078193`, `https://zalo.me/0984078193`, quick copy) accessible on Student Portal.
- Architectural floor ordering: **descending** (highest floor at top, lowest floor at bottom).

## Review Focus

1. **Mobile responsiveness (<1024px):** Student Live Room Inspector must collapse into a slide-up Bottom Sheet/Drawer when tapping a room; zero horizontal overflow at 390px.
2. **X-Ray Spatial Filter stability:** Filtering rooms must keep all rooms in their exact architectural positions and dim non-matches (`opacity-25 border-dashed`) without layout jump; matching count updates accurately.
3. **Drag-to-Select safety:** Marquee drag on Admin canvas must only start on canvas/tile background (never hijacking inputs/selects/buttons/checkboxes), clamp coordinates properly, and clean up `window` listeners on `mouseup`.
4. **Right-click Context Menu positioning:** Must clamp `(x, y)` within viewport dimensions so menus near screen edges stay clickable, and close on `Escape`, outside click, or scroll.
5. **Keyboard shortcuts (`Ctrl+K` & `Shift+Click`):** `Ctrl+K` / `Cmd+K` opens Command Palette cleanly and prevents default browser search; `Shift+Click` selects contiguous visual room range without unintended text selection.

---

### Phase 1: Spatial Helpers & Blueprint CSS Utilities

**Files:**
- Modify: `src/lib/formatters.ts`
- Modify: `src/app/globals.css`

**Interfaces:**
- Produces `RoomVisualStatus = "LOCKED" | "OVER" | "FULL" | "AVAILABLE"` and `getRoomVisualStatus(room: PublicRoom, buildingLocked: boolean): RoomVisualStatus` in `src/lib/formatters.ts`.
- Produces `formatPriceVnd(amount: number): string` in `src/lib/formatters.ts`.

- [ ] **Step 1: Extend `src/lib/formatters.ts`**
  - Add `RoomVisualStatus`, `getRoomVisualStatus(room, buildingLocked)`, and `formatPriceVnd(amount)`.
- [ ] **Step 2: Add blueprint utility in `src/app/globals.css`**
  - Add `.blueprint-grid` (subtle 24px architectural grid lines `rgba(148, 163, 184, 0.14)` on `#f8fafc`), and `.animate-sheet-up` keyframe for mobile bottom sheet entrance.

---

### Phase 2: Student Portal — Editorial Header + Split Spatial Canvas (68/32) + X-Ray Lens Bar

**Files:**
- Create: `src/components/public/BuildingCutaway.tsx`
- Create: `src/components/public/RoomInspectorPanel.tsx`
- Modify: `src/components/public/PortalClient.tsx`

**Interfaces:**
- `BuildingCutaway` props:
  `{ buildings: Building[]; rooms: PublicRoom[]; matchedRoomIds: Set<string>; hasActiveFilters: boolean; selectedRoomId: string | null; onSelectRoom: (room: PublicRoom) => void; onHoverRoom?: (room: PublicRoom | null) => void; }`
- `RoomInspectorPanel` props:
  `{ room: PublicRoom | null; building?: Building; amenitiesMap: Map<string, Amenity>; portalOpen: boolean; onRegister: (room: PublicRoom) => void; mobileOpen: boolean; onCloseMobile: () => void; }`

- [ ] **Step 1: Create `src/components/public/BuildingCutaway.tsx`**
  - Render each visible building as an architectural elevation card (`.blueprint-grid` subtle canvas) with building code badge + `formatBuildingName(building.name)` + available/total room summary (`tabular-nums`).
  - Sort floors **descending** (`floorB - floorA`: highest floor on top, lowest floor at bottom). Each floor row shows a crisp architectural floor tag (`Tầng X` / `F0X`) on the left and horizontal room grid on the right.
  - Each room cell shows: `room_code` (`font-mono`), status dot, gender pill (`Nam`/`Nữ`/`Trống`), mini visual bed-slot blocks (empty green-outlined vs occupied dark/crimson slots), and `current_count/capacity` (`tabular-nums`).
  - Apply **X-Ray Spatial Filter**: when `hasActiveFilters && !matchedRoomIds.has(room.id)`, style room with `opacity-25 border-dashed bg-slate-50/70` (keeps exact spatial slot, zero layout jump). Highlight active/selected room with `#C8102E` border & subtle laser ring.
- [ ] **Step 2: Create `src/components/public/RoomInspectorPanel.tsx`**
  - Desktop (`hidden lg:block lg:sticky lg:top-[84px]`): clean white architectural panel (`border-slate-200`) displaying room code, `formatBuildingName`, floor, status/gender badge, visual bed-slot breakdown, `tabular-nums` occupancy progress `h-1.5`, price/month, `AmenityIcon` chips, room note, primary `#C8102E` `Chọn phòng này` button, and compact inline Hotline link (`Gọi` + `Zalo` via `HOTLINE_CONTACT`).
  - Mobile (`lg:hidden` when `mobileOpen && room`): fixed backdrop + bottom-anchored slide-up sheet (`rounded-t-3xl max-h-[85dvh] overflow-y-auto`) with drag handle, close button, full room details, and sticky bottom CTA button.
- [ ] **Step 3: Refactor `src/components/public/PortalClient.tsx`**
  - Replace dark Hero section with compact **Editorial Header** (`bg-white border-b/rounded-2xl border-slate-200 p-4 sm:p-5`): left has wave pill, open/closed status pill, concise display title, sync timestamp (`tabular-nums`) + single `Làm mới` button; right has compact **Availability Meter** (`freeBeds / totalBeds`, `availableRooms` phòng còn chỗ, click to toggle `onlyAvailable`). Keep countdown & slim announcement inline when applicable.
  - Replace 3-row filter panel with slim **Lens Bar**: single compact container holding Building pills (`formatBuildingName`), room search input, Gender segmented toggle, `Chỉ còn chỗ` switch, `AmenityIcon` chips, live match count (`tabular-nums`), and `Xóa lọc`.
  - Compute `matchedRoomIds: Set<string>` without removing rooms from `<BuildingCutaway />` (except when a specific Building tab is selected, focus that building).
  - Layout: `grid grid-cols-1 gap-5 lg:grid-cols-12 items-start` -> Left `lg:col-span-8` (`BuildingCutaway`) + Right `lg:col-span-4` (`RoomInspectorPanel`). Auto-select first matching available room on desktop for instant inspection; tapping a room on `<1024px` opens mobile Bottom Sheet. Keep `RegistrationModal` flow 100% unchanged.

---

### Phase 3: Admin 300-Room Spatial Command Center

**Files:**
- Create: `src/components/admin/AdminTelemetryStrip.tsx`
- Create: `src/components/admin/RoomContextMenu.tsx`
- Create: `src/components/admin/AdminCommandPalette.tsx`
- Modify: `src/app/admin/rooms/page.tsx`

**Interfaces:**
- `AdminTelemetryStrip` props:
  `{ counts: { total: number; available: number; full: number; over: number; locked: number }; statusFilter: "ALL" | "AVAILABLE" | "FULL" | "OVER" | "LOCKED"; onStatusChange: (s: "ALL" | "AVAILABLE" | "FULL" | "OVER" | "LOCKED") => void; density: "OVERVIEW" | "DETAIL"; onDensityChange: (d: "OVERVIEW" | "DETAIL") => void; onOpenCommandPalette: () => void; }`
- `RoomContextMenu` props:
  `{ state: { x: number; y: number; room: PublicRoom; targetIds: string[]; floorRooms: PublicRoom[] } | null; onClose: () => void; onInspect: (room: PublicRoom) => void; onBulkPatch: (ids: string[], payload: Record<string, unknown>) => Promise<void>; onSelectFloor: (rooms: PublicRoom[]) => void; }`
- `AdminCommandPalette` props:
  `{ open: boolean; onClose: () => void; rooms: PublicRoom[]; buildings: Building[]; onSelectRoom: (room: PublicRoom) => void; onFilterBuilding: (buildingId: string) => void; onFilterStatus: (s: "ALL" | "AVAILABLE" | "FULL" | "OVER" | "LOCKED") => void; onOpenBulkCreate: () => void; }`

- [ ] **Step 1: Create `src/components/admin/AdminTelemetryStrip.tsx`**
  - Single-row compact HUD (`bg-white border border-slate-200 rounded-2xl px-4 py-3`):
    - Interactive segmented progress bar (`h-2 rounded-full overflow-hidden flex`) with clickable Available / Full / Over / Locked segments.
    - Inline clickable status chips with status dot + `tabular-nums` counts (`Tất cả`, `Còn trống`, `Đã đầy`, `Vượt chỗ`, `Khóa`); active filter highlighted with `#C8102E` border/text.
    - Right-aligned **Density Zoom** toggle (`Tổng quan 300P` / `Chi tiết`) + `Ctrl+K` quick-command button.
- [ ] **Step 2: Create `src/components/admin/RoomContextMenu.tsx`**
  - Viewport-clamped floating menu (`fixed z-50 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl`).
  - Header shows either single room code (`Phòng 201D10`) or batch count (`Đang chọn X phòng`).
  - Actions: `Xem & sửa chi tiết` (opens Drawer), `Khóa phòng`, `Mở khóa phòng`, `Nam cố định`, `Nữ cố định`, `Giới tính tự động`, `Chọn cả tầng`. Closes on Escape, click outside, or scroll.
- [ ] **Step 3: Create `src/components/admin/AdminCommandPalette.tsx`**
  - `Ctrl+K` / `Cmd+K` spotlight modal (`fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs`).
  - Searches rooms by `room_code` (instant top matches with building/occupancy/status dot -> Enter opens `RoomDetailDrawer`), buildings (filters by building), and quick commands (status filters, clear filters, create rooms). Full ArrowUp/ArrowDown/Enter/Escape keyboard navigation.
- [ ] **Step 4: Refactor `src/app/admin/rooms/page.tsx`**
  - Replace 5 KPI cards with `<AdminTelemetryStrip />` and streamline filter toolbar (search input, building select, active count, `Xóa lọc`, hint badge: `Kéo chọn · Shift+Click · Chuột phải · Ctrl+K`).
  - Render buildings in **Architectural Elevation Order** (floors descending `f2 - f1`). Keep split Building Lock status badge + `Khóa tòa` button + Confirm Modal.
  - Add **Marquee Drag-to-Select** on the room canvas container: pointer down on non-interactive area tracks start/current rect, renders fixed crimson marquee overlay (`border-[#C8102E] bg-[#c8102e]/10`) + live selection pill, intersects `[data-room-id]` rects to update `selectedIds` in real time.
  - Add **Shift+Click** range selection using `lastSelectedId` against flattened `visibleRoomOrder`.
  - Wire `onContextMenu` on every room tile to open `<RoomContextMenu />`, single click to open `<RoomDetailDrawer />`, global `keydown` listener for `Ctrl+K`/`Cmd+K`, and keep Floating Action Bar + Master Data tab + `BulkRoomGeneratorModal` untouched.

---

### Phase 4: Verification Gate & Fallback

- [ ] **Step 1: Run full static verification**
  - Run `npm run lint` -> Expected: exit 0 (0 errors).
  - Run `npx tsc --noEmit` -> Expected: exit 0 (0 errors).
  - Run `npm run build` -> Expected: exit 0 (all routes compile & prerender).
- [ ] **Step 2: Fallback check**
  - If any verification step fails > 2 consecutive attempts, stop coding immediately and hand back to Neon.
