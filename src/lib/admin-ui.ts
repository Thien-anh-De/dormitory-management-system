/**
 * Hệ thống trạng thái ngữ nghĩa & token giao diện dùng chung cho toàn bộ trang Quản lý KTX HANU.
 * Đồng bộ trực tiếp với bảng màu Hướng A (Architectural Hospitality) trong src/app/globals.css.
 */

export type RoomSemanticKey = "AVAILABLE" | "FULL" | "OVER" | "LOCKED";
export type RegSemanticKey = "PENDING" | "APPROVED" | "REJECTED" | "CHECKED_OUT";
export type ContractSemanticKey = "ACTIVE" | "DRAFT" | "EXPIRED" | "TERMINATED";

export const ROOM_STATUS_META: Record<
  RoomSemanticKey,
  { label: string; badge: string; bar: string; dot: string; bedFilled: string }
> = {
  AVAILABLE: {
    label: "Còn trống",
    badge: "border-[#BBF7D0] bg-[#ECFDF5] text-[#166534]",
    bar: "bg-[#166534]",
    dot: "bg-[#166534]",
    bedFilled: "border-[#14191F] bg-[#14191F]",
  },
  FULL: {
    label: "Đã đầy",
    badge: "border-[#F2BFC7] bg-[#FDF2F4] text-[#B8142C]",
    bar: "bg-[#B8142C]",
    dot: "bg-[#B8142C]",
    bedFilled: "border-[#B8142C] bg-[#B8142C]",
  },
  OVER: {
    label: "Vượt chỗ",
    badge: "border-[#FDBA74] bg-[#FFF7ED] text-[#9A3412]",
    bar: "bg-[#C2410C]",
    dot: "bg-[#C2410C]",
    bedFilled: "border-[#C2410C] bg-[#C2410C]",
  },
  LOCKED: {
    label: "Khóa / Bảo trì",
    badge: "border-[#CBD2DC] bg-[#F1F3F5] text-[#475569]",
    bar: "bg-[#94A3B8]",
    dot: "bg-[#64748B]",
    bedFilled: "border-[#CBD2DC] bg-[#E2E6EC]",
  },
};

export const REG_STATUS_META: Record<
  RegSemanticKey,
  { label: string; shortLabel: string; badge: string; dot: string }
> = {
  PENDING: {
    label: "Chờ duyệt",
    shortLabel: "Chờ duyệt",
    badge: "border-[#FDBA74] bg-[#FFF7ED] text-[#9A3412]",
    dot: "bg-[#C2410C]",
  },
  APPROVED: {
    label: "Đã duyệt",
    shortLabel: "Đang ở",
    badge: "border-[#BBF7D0] bg-[#ECFDF5] text-[#166534]",
    dot: "bg-[#166534]",
  },
  REJECTED: {
    label: "Từ chối",
    shortLabel: "Từ chối",
    badge: "border-[#F2BFC7] bg-[#FDF2F4] text-[#B8142C]",
    dot: "bg-[#B8142C]",
  },
  CHECKED_OUT: {
    label: "Đã trả phòng",
    shortLabel: "Đã trả",
    badge: "border-[#CBD2DC] bg-[#F1F3F5] text-[#475569]",
    dot: "bg-[#64748B]",
  },
};

export const CONTRACT_STATUS_META: Record<
  ContractSemanticKey,
  { label: string; badge: string }
> = {
  ACTIVE: {
    label: "Đang hiệu lực",
    badge: "border-[#BBF7D0] bg-[#ECFDF5] text-[#166534]",
  },
  DRAFT: {
    label: "Bản nháp",
    badge: "border-[#FDBA74] bg-[#FFF7ED] text-[#9A3412]",
  },
  EXPIRED: {
    label: "Hết hạn",
    badge: "border-[#CBD2DC] bg-[#F1F3F5] text-[#475569]",
  },
  TERMINATED: {
    label: "Đã thanh lý",
    badge: "border-[#F2BFC7] bg-[#FDF2F4] text-[#B8142C]",
  },
};

export const ADMIN_INPUT_CLS =
  "h-10 w-full rounded-md border border-[#CBD2DC] bg-white px-3 text-sm text-[#14191F] transition-colors focus:border-[#B8142C] focus:outline-none";

export const ADMIN_INPUT_COMPACT_CLS =
  "h-9 rounded-md border border-[#CBD2DC] bg-white px-3 text-sm text-[#14191F] transition-colors focus:border-[#B8142C] focus:outline-none";

export const ADMIN_BTN_PRIMARY_CLS =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-[#B8142C] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#961024] disabled:cursor-not-allowed disabled:bg-[#E2E6EC] disabled:text-[#5C6672]";

export const ADMIN_BTN_SECONDARY_CLS =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-[#CBD2DC] bg-white px-3 text-sm font-medium text-[#14191F] transition-colors hover:border-[#14191F] disabled:cursor-not-allowed disabled:opacity-50";

export const ADMIN_BTN_APPROVE_CLS =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-[#166534] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#14532D] disabled:cursor-not-allowed disabled:bg-[#E2E6EC] disabled:text-[#5C6672]";
