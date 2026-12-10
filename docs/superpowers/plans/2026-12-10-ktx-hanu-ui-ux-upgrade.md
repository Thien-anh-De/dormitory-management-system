# KTX HANU UI/UX Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade UI/UX and fix display bugs across KTX HANU Admin Rooms (`/admin/rooms`, `AdminShell`) and Student Portal (`/`, `(public)/layout.tsx`) while keeping all existing APIs and data logic intact.

**Architecture:** Extract shared presentation helpers (`formatBuildingName`, `AmenityIcon`, `HotlineSupport`), modernize global theme tokens from warm stone to neutral Slate/Zinc with HANU Crimson (`#C8102E`) and `tabular-nums`, then refactor Admin and Student Portal views into clean, high-density white-card interfaces.

**Tech Stack:** Next.js 16.4.6 (App Router, Turbopack), React 19, Tailwind CSS v4, `lucide-react`, TypeScript 5.

**Orchestration & Fallback:**
- **Planner (Neon):** Defines file boundaries, design tokens, component signatures, and verification gates.
- **Coder (Hydro):** Implements Tasks 1–6 sequentially without altering backend routes or data contracts.
- **Test & Fallback:** Run `npx tsc --noEmit`, `npm run lint`, `npm run build`, and live browser inspection (1440px & 390px). If tests or layout fail **more than 2 consecutive times**, stop coding and return to Neon for architectural review.

## Global Constraints

- Brand accent: HANU Crimson `#C8102E` (hover `#A50D26`); neutral surfaces: Slate/Zinc (`#f8fafc` / `bg-slate-50`, `bg-white`, `border-slate-200`, `text-slate-900`, `text-slate-600`).
- Apply `tabular-nums` on every numeric readout (KPIs, room counts, bed counts, prices, percentages, timestamps, countdowns, selected counts).
- Preserve all existing API endpoints (`/api/admin/rooms`, `/api/admin/buildings`, `/api/admin/amenities`, `/api/public/rooms`) and business logic.
- Hotline verbatim: `Mr. Quang Kiệm — 0984 078 193`, wrapped in `<a href="tel:0984078193">` with quick-copy button (`0984078193`).
- Taste-skill standards: single consistent card/button system, equal container edges, subtle hover lift (`-translate-y-0.5`), no tilt/scroll-jank, >=44px tap targets for primary actions, zero horizontal overflow at 1440px and 390px.

## Review Focus

1. **Amenity raw icon fallback:** Unknown/empty `amenity.icon` strings (e.g., `"snowflake"`, `"flame"`, `""`, or newly created Vietnamese amenities without an icon key) must render a `lucide-react` icon, never raw English words.
2. **Building name edge cases:** Lowercase or extra-spaced names (`"nhà D11"`, `"  dãy A1 "`) must normalize to `"Nhà D11"`, `"Dãy A1"` without altering uppercase codes like `D11`.
3. **Accidental building lock:** Clicking `Khóa tòa` / `Mở khóa tòa` must never fire `PATCH /api/admin/buildings` until confirmed in the Confirm Modal (both Grid and Master Data tabs).
4. **Admin Floating Action Bar & Sidebar overlap:** On desktop (`lg:`), fixed bottom action bar must not overlap the left sidebar (`w-72`) or hide bottom room cards (`pb-28`); bulk amenity calls must include `updates: {}` to satisfy `bulkPatchSchema`.
5. **Mobile & Desktop viewport fit (390px & 1440px):** Compact Student Hero must show filter bar and first rooms without excessive scrolling; Hotline Top Bar and Floating Support Pill must not clip or overlap content at 390px.

---

### Task 1: Shared Formatters, Amenity Icon Mapper & Theme Tokens

**Files:**
- Create: `src/lib/formatters.ts`
- Create: `src/components/shared/AmenityIcon.tsx`
- Modify: `src/app/globals.css`
- Modify: `src/app/layout.tsx`

**Interfaces:**
- Produces `formatBuildingName(name: string): string` in `src/lib/formatters.ts`.
- Produces `AmenityIcon({ icon, name, className }: { icon?: string | null; name?: string; className?: string })` in `src/components/shared/AmenityIcon.tsx`.

- [ ] **Step 1: Create `src/lib/formatters.ts`**
  - Export `formatBuildingName(name: string): string`: trim, collapse multiple spaces, uppercase first char with `toLocaleUpperCase("vi-VN")`.
- [ ] **Step 2: Create `src/components/shared/AmenityIcon.tsx`**
  - Map normalized `icon` keys (`snowflake` -> `Snowflake`, `flame` -> `Flame`, `wifi` -> `Wifi`, `bed`/`bed-double` -> `BedDouble`, `bath`/`shower` -> `Bath`, `wind`/`fan` -> `Wind`, `archive`/`cabinet` -> `Archive`, `tv` -> `Tv`, `shield` -> `ShieldCheck`, `zap` -> `Zap`) plus Vietnamese `name` substring fallbacks (`điều hòa` -> `Snowflake`, `nóng lạnh` -> `Flame`, `wifi` -> `Wifi`, `khép kín` -> `Bath`, `giường` -> `BedDouble`, `tủ` -> `Archive`), default fallback `Sparkles`. Never render raw text.
- [ ] **Step 3: Update neutral tokens in `src/app/globals.css` & `src/app/layout.tsx`**
  - Shift `--bg` from `#f6f5f2` to `#f8fafc` (Slate-50), `--bg-muted` to `#f1f5f9` (Slate-100), `--border-subtle` to `#e2e8f0` (Slate-200), `.bento-card` to crisp white surface with `1px solid #e2e8f0` and subtle elevation, skeleton shimmer to slate tones. Keep `--brand: #c8102e` and `.obsidian-mesh`.

---

### Task 2: Fix Admin Sidebar Layout (`AdminShell.tsx`)

**Files:**
- Modify: `src/components/admin/AdminShell.tsx`

**Interfaces:**
- Keeps `AdminShell({ children }: { children: React.ReactNode })` signature unchanged.

- [ ] **Step 1: Pin desktop sidebar height cleanly**
  - Change `<aside>` desktop classes from `lg:static` to `lg:sticky lg:top-0 lg:h-dvh` with `h-dvh` on mobile overlay too.
  - Ensure brand header and bottom user profile/logout footer have `shrink-0` and `<nav>` has `min-h-0 flex-1 overflow-y-auto`.
  - Result: "Quản trị viên" card and "Đăng xuất tài khoản" always stay visible inside viewport, never clipped at the bottom edge.
- [ ] **Step 2: Align AdminShell neutrals to Slate**
  - Replace `bg-[#f6f5f2]`, `stone-*`, `border-black/10` with `bg-slate-50`, `slate-*`, `border-slate-200`, keeping `#C8102E` active highlights and `tabular-nums` on pending badge.

---

### Task 3: Redesign Admin Rooms Page (`/admin/rooms`)

**Files:**
- Modify: `src/app/admin/rooms/page.tsx`

**Interfaces:**
- Consumes `formatBuildingName` (`src/lib/formatters.ts`) and `AmenityIcon` (`src/components/shared/AmenityIcon.tsx`).
- Keeps all existing state and API endpoints (`/api/admin/rooms`, `/api/admin/buildings`, `/api/admin/amenities`).

- [ ] **Step 1: Neutralize 5 KPI Filter Cards**
  - Replace pastel fills/borders with `bg-white border-slate-200 text-slate-900`.
  - Add 8px status dot (`bg-slate-900`, `bg-emerald-500`, `bg-[#C8102E]`, `bg-amber-500`, `bg-slate-400`) + label + `tabular-nums` count.
  - Active card (`statusFilter === item.key`) highlights with `border-[#C8102E] ring-2 ring-[#C8102E]/15 bg-red-50/20`.
- [ ] **Step 2: Streamline Toolbar**
  - Remove the redundant 4-dot status legend (filtering is integrated in the 5 KPI cards).
  - Keep Search input, Building select (with `formatBuildingName`), View toggle (`Chi tiết` / `Ma trận 300P`), and add a subtle count + "Xóa lọc" button when filters are active.
- [ ] **Step 3: Split Building Lock Status & Add Confirm Modal**
  - Replace combined `Tòa đang mở (Bấm khóa)` button with:
    1. Status badge: `● Đang mở` (emerald dot, white/slate pill) or `● Đang khóa` (crimson dot).
    2. Separate action button: `Khóa tòa` or `Mở khóa tòa`.
  - Clicking action button sets `pendingLockBuilding: Building | null` to open a clean Confirm Modal showing building name (`formatBuildingName`), room count, impact summary, `Hủy`, and confirm button calling `handleToggleBuildingLock`. Use same confirmation flow in Master Data tab.
- [ ] **Step 4: Neutralize Room Cards & Compact 300P Matrix**
  - Replace pastel backgrounds on room cards with `bg-white border-slate-200 hover:border-slate-300 hover:-translate-y-0.5 hover:shadow-sm`.
  - Display status dot beside `room_code`, clean neutral gender pill, `tabular-nums` occupancy (`current_count/capacity chỗ`), and thin `h-1.5` progress bar (`bg-slate-100` track + status fill).
  - Checked room state: `border-[#C8102E] ring-2 ring-[#C8102E]/20 bg-red-50/15`.
  - Update Compact Matrix (`Ma trận 300P`) to clean white tiles with status dot + `tabular-nums`.
- [ ] **Step 5: Refine Floating Action Bar**
  - Show only when `selectedIds.size >= 1`, positioned centered in main workspace (`fixed bottom-5 left-4 right-4 lg:left-[calc(18rem+1.5rem)] lg:right-6 z-30 mx-auto max-w-4xl`).
  - Clean primary bar: `Đã chọn X phòng` (`tabular-nums`) | `Khóa` | `Mở khóa` | `Đổi giới tính` (`Tự động` / `Nam` / `Nữ`) | `Nâng cao` toggle (reveals inline popover for existing `Đổi giá`, `Đổi chỗ`, `+Gán/-Gỡ tiện ích` with `updates: {}` payload) | `Bỏ chọn`.
- [ ] **Step 6: Normalize Master Data Tab**
  - Display `formatBuildingName(b.name)` and `<AmenityIcon icon={a.icon} name={a.name} />` in Building/Amenity lists; align surfaces to Slate.

---

### Task 4: Hotline Component & Student Portal Layout

**Files:**
- Create: `src/components/public/HotlineSupport.tsx`
- Modify: `src/app/(public)/layout.tsx`

**Interfaces:**
- Produces `HOTLINE_CONTACT`, `HotlineTopBarItem`, `HotlineFloatingPill`, `HotlineFooterItem` in `src/components/public/HotlineSupport.tsx`.

- [ ] **Step 1: Create `src/components/public/HotlineSupport.tsx`**
  - Define `HOTLINE_CONTACT = { name: "Mr. Quang Kiệm", displayPhone: "0984 078 193", rawPhone: "0984078193", telHref: "tel:0984078193" }`.
  - Build clipboard copy helper with 2-second `"Đã sao chép"` / `Check` visual state.
  - Export 3 tailored variants:
    - `HotlineTopBarItem`: compact white-on-crimson link + copy icon button for Top Bar.
    - `HotlineFloatingPill`: clean fixed bottom-right pill (`fixed bottom-5 right-4 sm:right-6 z-40`) with crimson phone icon, `tel:` link (`Mr. Quang Kiệm · 0984 078 193` on `sm:+`, `0984 078 193` on mobile), and copy button.
    - `HotlineFooterItem`: inline hotline link + copy button for Footer.
- [ ] **Step 2: Wire into `src/app/(public)/layout.tsx`**
  - Update Top Bar to `max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2` with institutional title on left/center and `<HotlineTopBarItem />` on right.
  - Switch layout background/borders to Slate (`bg-slate-50`, `border-slate-200`).
  - Add `<HotlineFooterItem />` in footer and render `<HotlineFloatingPill />` in layout.

---

### Task 5: Student Portal Upgrade & Bug Fixes (`PortalClient`, `RoomCard`, `RegistrationModal`)

**Files:**
- Modify: `src/components/public/PortalClient.tsx`
- Modify: `src/components/public/RoomCard.tsx`
- Modify: `src/components/public/RegistrationModal.tsx`

**Interfaces:**
- Consumes `formatBuildingName` (`src/lib/formatters.ts`) and `AmenityIcon` (`src/components/shared/AmenityIcon.tsx`).

- [ ] **Step 1: Compact Hero Banner in `PortalClient.tsx`**
  - Reduce hero padding (`p-4 sm:p-5 lg:p-6`), tighten H1 (`text-2xl sm:text-3xl leading-tight`) + concise 1-line description.
  - Keep single clean `Làm mới` button next to `Đồng bộ lúc HH:MM:SS` (`tabular-nums`).
  - Make Bento stats compact (`grid-cols-3` or tight `2+1` layout with `p-3.5` and `tabular-nums`) and make announcement banner slim (`mt-3 px-3.5 py-2 text-sm`).
  - Ensure filter bar + first row of room cards appear above the fold on 1440×900 desktop.
- [ ] **Step 2: Fix Raw Amenity Icons & Building Names in `PortalClient.tsx`**
  - Replace `{a.icon && <span>{a.icon}</span>}` with `<AmenityIcon icon={a.icon} name={a.name} className="h-3.5 w-3.5 shrink-0" />`.
  - Wrap `b.name` and `building.name` with `formatBuildingName(...)`.
  - Delete floating `Cập nhật phòng trống` button (bottom-right).
  - Switch surfaces/borders from `stone-*` / `#f6f5f2` to Slate (`bg-slate-50`, `bg-white`, `border-slate-200`, `tabular-nums`).
- [ ] **Step 3: Synchronize `RoomCard.tsx` & Matrix Cards**
  - Apply unified clean white card (`bg-white border-slate-200`), status dot + thin `h-1.5` occupancy bar alongside compact bed availability readout, `tabular-nums` for counts/price/percentage.
  - Replace raw `{item.icon && <span>{item.icon}</span>}` with `<AmenityIcon icon={item.icon} name={item.name} className="h-3.5 w-3.5 shrink-0" />`.
  - Make primary student CTA clear and inviting (`Chọn phòng này` in HANU Crimson `#C8102E`, disabled state in `bg-slate-100 text-slate-400`).
- [ ] **Step 4: Normalize Building Name in `RegistrationModal.tsx`**
  - Use `formatBuildingName(building.name)` and `tabular-nums` on room capacity/price header.

---

### Task 6: Verification Gate & Browser Visual QA

**Files:**
- Verify all modified files (no code edits unless fixing failures).

- [ ] **Step 1: Static checks**
  - Run `npx tsc --noEmit` -> Expected: exit 0.
  - Run `npm run lint` -> Expected: exit 0 (no errors).
  - Run `npm run build` -> Expected: exit 0.
- [ ] **Step 2: Live Browser QA (1440×900 & 390×844)**
  - Start dev server and inspect `/` (Student Portal) and `/admin/rooms` (Admin Rooms).
  - Verify:
    - Zero raw `snowflake` / `flame` text; lucide icons visible.
    - `Nhà D11` capitalized properly.
    - Floating `Cập nhật phòng trống` removed; single `Làm mới` next to sync time; Hotline visible in Top Bar, Floating Pill, and Footer with working `tel:` href & copy feedback.
    - Compact Hero shows filter bar + room cards immediately on desktop.
    - Admin 5 KPI cards + room cards white/clean with status dots & `h-1.5` progress bars; Active KPI crimson border; Building lock split with Confirm Modal; Floating Action Bar appears on select `>= 1`; Sidebar footer never clipped.
- [ ] **Step 3: Fallback Gate**
  - If any build/lint/layout check fails > 2 consecutive attempts, stop immediately and escalate back to Neon.
