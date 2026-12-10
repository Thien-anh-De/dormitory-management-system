# KTX HANU Clean-Slate Swiss Architectural Editorial Rewrite Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Perform a clean-slate UI rewrite of both Admin Rooms/Shell and Student Portal into a **Swiss Architectural Editorial + Full-Width Workspace** aesthetic (`#F5F2EB` technical paper ground, `#FFFFFF` surfaces, `#111111` ink, `1px solid #18181B` / `#D4D0C8` rules, `shadow-none`, sharp `rounded-none`/`rounded-[2px]` geometry, HANU `#C8102E` official stamp) while keeping 100% of APIs, state, and business logic intact.

**Architecture:** Replace global design tokens in `globals.css`/`layout.tsx`, remove the Admin dark left sidebar in favor of a full-width top navigation bar (`AdminShell.tsx`), eliminate the floating hotline pill while keeping Hotline in Top Bar & Footer (`HotlineSupport.tsx`), and rewrite the Admin Command Center and Student Portal Spatial Cutaway components onto crisp hairline grid geometry.

**Tech Stack:** Next.js 16.4.6 (App Router, Turbopack), React 19, Tailwind CSS v4, `lucide-react`, TypeScript 5. Zero new dependencies.

**Orchestration & Fallback:**
- **Neon (Planner):** Locks tokens, forbidden-pattern rules, component contracts, and phases.
- **Hydro (Coder):** Executes Phases 1–4 sequentially without modifying any API routes or backend logic.
- **Fallback Gate:** If `npm run lint`, `npx tsc --noEmit`, or `npm run build` fails **more than 2 consecutive times**, stop coding immediately and escalate back to Neon.

## Global Constraints (Iron Rules)

- **Strictly Forbidden in all rewritten files:**
  - NO dark left sidebar on Admin.
  - NO `bg-slate-50` background.
  - NO soft rounded cards (`rounded-xl`, `rounded-2xl`, `rounded-3xl`) or blurry drop shadows (`shadow-xs`, `shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl`, `shadow-2xl`).
  - NO floating Hotline pill or floating refresh button overlapping content.
- **Required Swiss Editorial System:**
  - Ground: `#F5F2EB`; Surface: `#FFFFFF`; Muted Paper: `#EBE7DE`; Ink: `#111111`; Secondary Ink: `#52525B`.
  - Borders: `1px solid #18181B` (structural frames) and `1px solid #D4D0C8` (internal hairlines); `shadow-none`.
  - Radius: `rounded-none` or `rounded-[2px]` everywhere; `rounded-full` ONLY for tiny status badges/dots.
  - Brand accent: HANU Crimson `#C8102E` as official stamp (active nav/tab, selected room border, primary CTA).
  - Typography: Editorial display headings (`tracking-tight font-bold`), micro-labels `uppercase text-[11px] tracking-[0.14em]`, all room codes (`201D10`), floors (`F02`), occupancy counts, and prices in `font-mono tabular-nums`.
- **Preserved Core:** All API routes, `RegistrationModal`, `BulkRoomGeneratorModal`, `Hotline` (`Mr. Quang Kiệm — 0984 078 193`, `tel:0984078193`, `https://zalo.me/0984078193`, Copy) on Top Bar & Footer ONLY.

## Review Focus

1. **Zero stray old styling:** Verify none of the rewritten files contain `bg-slate-50`, `shadow-`, `rounded-xl`/`2xl`/`3xl`, or `HotlineFloatingPill`.
2. **Admin Top Nav responsiveness:** All 8 Admin nav items + `Ctrl+K` + `Cổng SV` + Account/Logout must fit cleanly on desktop (`1280px–1680px`) and collapse cleanly into a sharp menu drawer on `<1280px` without horizontal scroll.
3. **Top Nav `Ctrl+K` bridge:** Clicking `Ctrl+K` in `AdminShell` must dispatch `window.dispatchEvent(new CustomEvent("hanu:open-command-palette"))` so `AdminRoomsPage` opens `AdminCommandPalette` seamlessly.
4. **Full-width Admin Dock & Drag-to-Select:** Without the left sidebar, the bottom selection bar spans full width (`fixed bottom-0 inset-x-0 border-t-2 border-[#18181B] bg-[#111111]`), and Drag-to-Select / Shift+Click / Right-Click Context Menu / Slide-over Drawer continue working cleanly.
5. **Student Mobile Bottom Sheet (<1024px):** Tapping a room on mobile opens a sharp architectural bottom sheet (`border-t-2 border-[#18181B] bg-white rounded-none`) with zero horizontal overflow at 390px.

---

### Phase 1: Swiss Editorial Design System & Hotline Cleanup

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/app/layout.tsx`
- Modify: `src/components/public/HotlineSupport.tsx`

**Interfaces:**
- Removes `HotlineFloatingPill` export from `src/components/public/HotlineSupport.tsx`.
- Keeps `HOTLINE_CONTACT`, `HotlineTopBarItem`, `HotlineFooterItem`.

- [ ] **Step 1: Rewrite tokens & utilities in `src/app/globals.css` and `src/app/layout.tsx`**
  - Update CSS variables: `--bg: #F5F2EB`, `--bg-muted: #EBE7DE`, `--surface: #FFFFFF`, `--ink: #111111`, `--rule-strong: #18181B`, `--rule-hairline: #D4D0C8`, `--brand: #C8102E`, `--radius: 2px`.
  - Redefine `.bento-card` (flat `#FFFFFF`, `1px solid #18181B`, `box-shadow: none`), `.glass-bar` (`#F5F2EB`, `border-bottom: 1px solid #18181B`), `.blueprint-grid` (24px subtle `rgba(24,24,27,0.06)` grid on `#F5F2EB`), `.skeleton` (`#EBE7DE` paper shimmer).
  - Set `body` classes in `src/app/layout.tsx` to `min-h-full flex flex-col bg-[#F5F2EB] text-[#111111] text-base leading-relaxed`.
- [ ] **Step 2: Rewrite `src/components/public/HotlineSupport.tsx`**
  - Delete `HotlineFloatingPill` completely.
  - Restyle `HotlineTopBarItem` and `HotlineFooterItem` with sharp `rounded-[2px]`, crisp borders, `font-mono tabular-nums`, **Gọi** (`tel:0984078193`), **Zalo** (`https://zalo.me/0984078193`, `#0068FF`), and **Copy** (2s feedback).

---

### Phase 2: Full-Width Admin Workspace & 300-Room Swiss Command Center

**Files:**
- Modify: `src/components/admin/AdminShell.tsx`
- Modify: `src/components/admin/AdminTelemetryStrip.tsx`
- Modify: `src/components/admin/RoomContextMenu.tsx`
- Modify: `src/components/admin/AdminCommandPalette.tsx`
- Modify: `src/components/admin/RoomDetailDrawer.tsx`
- Modify: `src/app/admin/rooms/page.tsx`

**Interfaces:**
- `AdminShell` dispatches `new CustomEvent("hanu:open-command-palette")` when its `Ctrl+K` button is clicked.
- `AdminRoomsPage` listens for both `Ctrl+K`/`Cmd+K` and `hanu:open-command-palette`.
- All existing API calls and component prop signatures preserved.

- [ ] **Step 1: Rewrite `src/components/admin/AdminShell.tsx` (Remove Sidebar -> Full-Width Top Nav)**
  - Delete the dark left `<aside>` completely.
  - Render sticky full-width Swiss Top Bar (`sticky top-0 z-30 border-b border-[#18181B] bg-[#F5F2EB]`):
    - Left: Sharp crimson stamp `[HANU]` + `KTX ADMIN`.
    - Center (`hidden xl:flex`): horizontal nav items with `text-xs font-bold uppercase tracking-[0.08em]`, bottom `2px solid #C8102E` active bar, and crimson pending count badge (`rounded-full tabular-nums`).
    - Right: `Ctrl+K` button (when on `/admin/rooms` or always dispatching event), `Cổng SV` link, Admin email + `Đăng xuất` button, and mobile menu toggle (`xl:hidden`) opening a sharp top-down nav sheet (`border-b border-[#18181B] bg-white`).
  - Main container: `w-full max-w-[1680px] mx-auto flex-1 px-4 sm:px-6 py-5`.
- [ ] **Step 2: Rewrite `AdminTelemetryStrip.tsx`, `RoomContextMenu.tsx`, `AdminCommandPalette.tsx`, `RoomDetailDrawer.tsx`**
  - Apply strict Swiss rules (`rounded-none`/`rounded-[2px]`, `border-[#18181B]` / `border-[#D4D0C8]`, `bg-white` / `bg-[#F5F2EB]`, `shadow-none`, `font-mono tabular-nums`, `#C8102E` stamp active states).
- [ ] **Step 3: Rewrite `src/app/admin/rooms/page.tsx` layout & styling**
  - Full-width editorial header + monolithic `<AdminTelemetryStrip />` + ruled 1-line filter bar (`border border-[#18181B] bg-white`).
  - Architectural elevation tables per building (`border border-[#18181B] bg-white rounded-none`, descending floors `F05` -> `F02`, hairline floor dividers `border-[#D4D0C8]`).
  - Room cells: sharp `rounded-[2px] border border-[#D4D0C8] bg-white`, hover `border-[#18181B]`, selected `border-[#C8102E] bg-[#C8102E]/[0.05]`.
  - Preserve Density Zoom (`OVERVIEW` 300P / `DETAIL`), Drag-to-Select marquee (`border-[#C8102E] bg-[#C8102E]/10`), `Shift+Click`, Right-Click Context Menu, `Ctrl+K` + `hanu:open-command-palette`, Confirm Modal for Building Lock (sharp dialog), full-width docked bottom action bar (`fixed bottom-0 inset-x-0 border-t-2 border-[#18181B] bg-[#111111] text-white`) when `selectedIds.size >= 1`, and restyled Master Data tab.

---

### Phase 3: Student Portal — Swiss Architectural Editorial

**Files:**
- Modify: `src/app/(public)/layout.tsx`
- Modify: `src/components/public/PortalClient.tsx`
- Modify: `src/components/public/BuildingCutaway.tsx`
- Modify: `src/components/public/RoomInspectorPanel.tsx`

- [ ] **Step 1: Rewrite `src/app/(public)/layout.tsx`**
  - Top strip (`bg-[#C8102E] text-white border-b border-[#18181B]`): institutional title on left + `<HotlineTopBarItem />` on right.
  - Masthead nav (`sticky top-0 z-30 bg-[#F5F2EB] border-b border-[#18181B]`): sharp crimson `[HANU]` mark + `KTX HANU` editorial masthead + sharp nav tabs (`Chọn phòng ở`, `Tra cứu hồ sơ`).
  - Footer (`border-t border-[#18181B] bg-white`): copyright + `<HotlineFooterItem />` + email + `Cổng quản trị`. Remove `<HotlineFloatingPill />`.
- [ ] **Step 2: Rewrite `src/components/public/PortalClient.tsx`**
  - Swiss Editorial Header Grid (`border border-[#18181B] bg-white grid lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#18181B]`): left 8 cols = wave status + display title + sync clock & sharp `Làm mới`; right 4 cols = Availability Index (`freeBeds/totalBeds`, `availableRooms`, `total`, `fullRooms`, `font-mono tabular-nums`); slim hairline announcement/countdown row.
  - Single-row ruled **Lens Bar** (`border border-[#18181B] bg-white`) with building tabs, search, gender segmented rule, `Chỉ còn chỗ`, `AmenityIcon` filters, X-Ray match count, `Xóa lọc`.
  - Split 68/32 canvas (`grid grid-cols-1 lg:grid-cols-12 gap-5 items-start`): left 8 cols `<BuildingCutaway />`, right 4 cols `<RoomInspectorPanel />`.
- [ ] **Step 3: Rewrite `src/components/public/BuildingCutaway.tsx` & `src/components/public/RoomInspectorPanel.tsx`**
  - Sharp architectural blueprint tables (`border border-[#18181B] bg-white rounded-none shadow-none`), `.blueprint-grid` warm paper floor rows, descending floors (`F05` -> `F02`), `border-r border-[#18181B]` floor axis, sharp room tiles with mini bed slots, X-Ray Ghost (`opacity-25 border-dashed border-[#A1A1AA] bg-[#F5F2EB]`), crimson selected stamp (`border-[#C8102E]`).
  - Inspector: crisp Swiss spec sheet on desktop (`lg:sticky lg:top-[76px] border border-[#18181B] bg-white`), sharp slide-up Bottom Sheet on mobile `<1024px` (`border-t-2 border-[#18181B] bg-white rounded-none`).

---

### Phase 4: Verification Gate & Fallback

- [ ] **Step 1: Audit forbidden patterns**
  - Verify rewritten files have zero `bg-slate-50`, zero `HotlineFloatingPill`, zero dark left sidebar, zero `shadow-` / `rounded-xl|2xl|3xl` on cards.
- [ ] **Step 2: Static build verification**
  - Run `npm run lint` -> exit 0.
  - Run `npx tsc --noEmit` -> exit 0.
  - Run `npm run build` -> exit 0 (35/35 routes).
- [ ] **Step 3: Fallback rule**
  - If verification fails > 2 consecutive attempts, stop immediately and escalate back to Neon.
