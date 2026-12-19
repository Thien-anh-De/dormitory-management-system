import type { PublicRoomsPayload } from "./types";

/**
 * DỮ LIỆU MẪU (MOCK DATA) — CHỈ DÙNG ĐỂ HIỂN THỊ GIAO DIỆN & FALLBACK
 * Mọi màn hình sử dụng dữ liệu này đều ghi chú rõ là "dữ liệu mẫu".
 * Khi nối API / nghiệp vụ thật, chỉ cần bỏ fallback sang file này mà không phải sửa giao diện.
 */

export const MOCK_DEMO_WAVES = [
  { id: "wave-hk1-2026", name: "Học kỳ I — 2026–2027", is_active: true },
  { id: "wave-hk2-2026", name: "Học kỳ II — 2026–2027 (Dự kiến)", is_active: false },
];

export const MOCK_DEMO_ROOMS_PAYLOAD: PublicRoomsPayload = {
  system_config: {
    id: 1,
    is_portal_open: true,
    open_at: null,
    close_at: null,
    announcement: "",
    dynamic_fields: [
      {
        id: "phone",
        label: "Số điện thoại liên hệ",
        type: "text",
        required: true,
        placeholder: "09xx xxx xxx",
      },
      {
        id: "faculty",
        label: "Khoa / Ngành học",
        type: "text",
        required: true,
        placeholder: "VD: Ngôn ngữ Anh",
      },
    ],
  },
  active_wave: {
    id: "wave-hk1-2026",
    name: "Học kỳ I năm học 2026–2027",
    is_active: true,
  },
  buildings: [
    { id: "b-d10", code: "D10", name: "Nhà D10", is_locked: false, sort_order: 1 },
    { id: "b-d11", code: "D11", name: "Nhà D11", is_locked: false, sort_order: 2 },
  ],
  amenities: [
    { id: "am-ac", name: "Điều hòa", icon: "snowflake" },
    { id: "am-heater", name: "Bình nóng lạnh", icon: "flame" },
    { id: "am-wifi", name: "Wifi", icon: "wifi" },
    { id: "am-locker", name: "Tủ cá nhân", icon: "box" },
  ],
  rooms: [
    {
      id: "r-301",
      building_id: "b-d10",
      floor: 3,
      room_code: "301D10",
      capacity: 4,
      current_count: 1,
      price: 800000,
      gender_type: "MALE",
      fixed_gender: "MALE",
      is_locked: false,
      note: "Phòng góc thoáng, có ban công hướng sân trường.",
      amenity_ids: ["am-ac", "am-heater", "am-wifi", "am-locker"],
    },
    {
      id: "r-302",
      building_id: "b-d10",
      floor: 3,
      room_code: "302D10",
      capacity: 4,
      current_count: 4,
      price: 800000,
      gender_type: "FEMALE",
      fixed_gender: "FEMALE",
      is_locked: false,
      note: "Đã đủ sinh viên đăng ký.",
      amenity_ids: ["am-ac", "am-heater", "am-wifi"],
    },
    {
      id: "r-303",
      building_id: "b-d10",
      floor: 3,
      room_code: "303D10",
      capacity: 4,
      current_count: 5,
      price: 800000,
      gender_type: "MALE",
      fixed_gender: "MALE",
      is_locked: false,
      note: "Xếp tạm vượt chỗ 1 sinh viên chờ chuyển phòng.",
      amenity_ids: ["am-ac", "am-heater"],
    },
    {
      id: "r-201",
      building_id: "b-d10",
      floor: 2,
      room_code: "201D10",
      capacity: 6,
      current_count: 2,
      price: 650000,
      gender_type: "MALE",
      fixed_gender: "MALE",
      is_locked: false,
      note: "Gần cầu thang bộ, khu vực yên tĩnh.",
      amenity_ids: ["am-ac", "am-heater", "am-wifi"],
    },
    {
      id: "r-202",
      building_id: "b-d10",
      floor: 2,
      room_code: "202D10",
      capacity: 6,
      current_count: 1,
      price: 650000,
      gender_type: "FEMALE",
      fixed_gender: "FEMALE",
      is_locked: false,
      note: "Ánh sáng tự nhiên tốt, bàn học riêng từng giường.",
      amenity_ids: ["am-ac", "am-heater", "am-locker"],
    },
    {
      id: "r-101",
      building_id: "b-d10",
      floor: 1,
      room_code: "101D10",
      capacity: 6,
      current_count: 0,
      price: 550000,
      gender_type: "EMPTY",
      fixed_gender: null,
      is_locked: true,
      note: "Đang bảo trì hệ thống điện nước.",
      amenity_ids: ["am-heater"],
    },
    {
      id: "r-201-d11",
      building_id: "b-d11",
      floor: 2,
      room_code: "201D11",
      capacity: 4,
      current_count: 2,
      price: 780000,
      gender_type: "FEMALE",
      fixed_gender: "FEMALE",
      is_locked: false,
      note: "Tòa mới cải tạo, gần khu tự học.",
      amenity_ids: ["am-ac", "am-heater", "am-wifi", "am-locker"],
    },
  ],
  fetched_at: "2026-09-01T08:00:00.000Z",
};

export interface TimelineBar {
  id: string;
  bedLabel?: string; // e.g. "G1", "G2" or omitted for room-level span
  status: "OCCUPIED" | "PENDING" | "EXPIRING" | "LOCKED";
  label: string;
  sublabel?: string;
  startSlot: number; // 0-based index
  spanSlots: number;
}

export interface TimelineScaleColumn {
  key: string;
  label: string;
  sub: string;
}

/** Cột theo Kỳ (10 tuần tiêu biểu của Học kỳ I) */
export const MOCK_TIMELINE_TERM_COLS: TimelineScaleColumn[] = [
  { key: "t1", label: "Tuần 1", sub: "01/09" },
  { key: "t2", label: "Tuần 2", sub: "08/09" },
  { key: "t3", label: "Tuần 3", sub: "15/09" },
  { key: "t4", label: "Tuần 4", sub: "22/09" },
  { key: "t5", label: "Tuần 5", sub: "29/09" },
  { key: "t6", label: "Tuần 6", sub: "06/10" },
  { key: "t7", label: "Tuần 7", sub: "13/10" },
  { key: "t8", label: "Tuần 8", sub: "20/10" },
  { key: "t9", label: "Tuần 9", sub: "27/10" },
  { key: "t10", label: "Tuần 10", sub: "03/11" },
];

/** Cột theo Tháng (6 tháng) */
export const MOCK_TIMELINE_MONTH_COLS: TimelineScaleColumn[] = [
  { key: "m1", label: "Tháng 9", sub: "2026" },
  { key: "m2", label: "Tháng 10", sub: "2026" },
  { key: "m3", label: "Tháng 11", sub: "2026" },
  { key: "m4", label: "Tháng 12", sub: "2026" },
  { key: "m5", label: "Tháng 1", sub: "2027" },
  { key: "m6", label: "Tháng 2", sub: "2027" },
];

/** Dữ liệu mẫu từng giường / khoảng ở theo mã phòng (chế độ Kỳ: 10 cột) */
export const MOCK_TIMELINE_BY_ROOM_TERM: Record<string, TimelineBar[]> = {
  "301D10": [
    { id: "t-301-1", bedLabel: "G1", status: "OCCUPIED", label: "Đặng Vũ Trường Giang", sublabel: "Đã duyệt · HK1", startSlot: 0, spanSlots: 10 },
    { id: "t-301-2", bedLabel: "G2", status: "PENDING", label: "Trần Quốc Khánh", sublabel: "Chờ duyệt", startSlot: 2, spanSlots: 8 },
  ],
  "302D10": [
    { id: "t-302-1", bedLabel: "G1", status: "OCCUPIED", label: "Nguyễn Thị Hương", sublabel: "Đã duyệt", startSlot: 0, spanSlots: 10 },
    { id: "t-302-2", bedLabel: "G2", status: "EXPIRING", label: "Phạm Thùy Duyên", sublabel: "Trả phòng 06/10", startSlot: 0, spanSlots: 6 },
    { id: "t-302-3", bedLabel: "G3", status: "OCCUPIED", label: "Lê Ngọc Ánh", sublabel: "Đã duyệt", startSlot: 0, spanSlots: 10 },
    { id: "t-302-4", bedLabel: "G4", status: "OCCUPIED", label: "Bùi Thanh Thảo", sublabel: "Đã duyệt", startSlot: 1, spanSlots: 9 },
  ],
  "201D10": [
    { id: "t-201-1", bedLabel: "G1", status: "OCCUPIED", label: "Nguyễn Đức Minh", sublabel: "Đã duyệt", startSlot: 0, spanSlots: 10 },
    { id: "t-201-2", bedLabel: "G2", status: "EXPIRING", label: "Hoàng Gia Huy", sublabel: "Trả phòng 20/10", startSlot: 0, spanSlots: 8 },
  ],
  "202D10": [
    { id: "t-202-1", bedLabel: "G1", status: "OCCUPIED", label: "Vũ Phương Linh", sublabel: "Đã duyệt", startSlot: 0, spanSlots: 10 },
    { id: "t-202-2", bedLabel: "G2", status: "PENDING", label: "Đỗ Khánh Vy", sublabel: "Chờ duyệt", startSlot: 3, spanSlots: 7 },
  ],
  "101D10": [
    { id: "t-101-1", status: "LOCKED", label: "Khóa bảo trì điện nước", sublabel: "Dự kiến mở Tuần 5", startSlot: 0, spanSlots: 4 },
  ],
  "201D11": [
    { id: "t-201d11-1", bedLabel: "G1", status: "OCCUPIED", label: "Trịnh Mai Chi", sublabel: "Đã duyệt", startSlot: 0, spanSlots: 10 },
    { id: "t-201d11-2", bedLabel: "G2", status: "OCCUPIED", label: "Ngô Thu Hà", sublabel: "Đã duyệt", startSlot: 0, spanSlots: 10 },
  ],
};

/** Dữ liệu mẫu từng giường / khoảng ở theo mã phòng (chế độ Tháng: 6 cột) */
export const MOCK_TIMELINE_BY_ROOM_MONTH: Record<string, TimelineBar[]> = {
  "301D10": [
    { id: "m-301-1", bedLabel: "G1", status: "OCCUPIED", label: "Đặng Vũ Trường Giang", startSlot: 0, spanSlots: 6 },
    { id: "m-301-2", bedLabel: "G2", status: "PENDING", label: "Trần Quốc Khánh (Chờ duyệt)", startSlot: 0, spanSlots: 4 },
  ],
  "302D10": [
    { id: "m-302-1", bedLabel: "G1", status: "OCCUPIED", label: "Nguyễn Thị Hương", startSlot: 0, spanSlots: 6 },
    { id: "m-302-2", bedLabel: "G2", status: "EXPIRING", label: "Phạm Thùy Duyên (Trả 10/2026)", startSlot: 0, spanSlots: 2 },
    { id: "m-302-3", bedLabel: "G3", status: "OCCUPIED", label: "Lê Ngọc Ánh", startSlot: 0, spanSlots: 6 },
    { id: "m-302-4", bedLabel: "G4", status: "OCCUPIED", label: "Bùi Thanh Thảo", startSlot: 0, spanSlots: 5 },
  ],
  "201D10": [
    { id: "m-201-1", bedLabel: "G1", status: "OCCUPIED", label: "Nguyễn Đức Minh", startSlot: 0, spanSlots: 6 },
    { id: "m-201-2", bedLabel: "G2", status: "EXPIRING", label: "Hoàng Gia Huy (Trả 11/2026)", startSlot: 0, spanSlots: 3 },
  ],
  "202D10": [
    { id: "m-202-1", bedLabel: "G1", status: "OCCUPIED", label: "Vũ Phương Linh", startSlot: 0, spanSlots: 6 },
    { id: "m-202-2", bedLabel: "G2", status: "PENDING", label: "Đỗ Khánh Vy (Chờ duyệt)", startSlot: 1, spanSlots: 5 },
  ],
  "101D10": [
    { id: "m-101-1", status: "LOCKED", label: "Khóa bảo trì điện nước", startSlot: 0, spanSlots: 1 },
  ],
  "201D11": [
    { id: "m-201d11-1", bedLabel: "G1", status: "OCCUPIED", label: "Trịnh Mai Chi", startSlot: 0, spanSlots: 6 },
    { id: "m-201d11-2", bedLabel: "G2", status: "OCCUPIED", label: "Ngô Thu Hà", startSlot: 0, spanSlots: 6 },
  ],
};

/** Danh sách phòng sắp trống mẫu cho Tổng quan (khi chưa có API hạn hợp đồng) */
export interface UpcomingVacancySample {
  room_code: string;
  building_name: string;
  floor: number;
  bed_code: string;
  student_name: string;
  vacate_date: string;
  days_left: number;
}

export const MOCK_UPCOMING_VACANCIES: UpcomingVacancySample[] = [
  {
    room_code: "302D10",
    building_name: "Nhà D10",
    floor: 3,
    bed_code: "G2",
    student_name: "Phạm Thùy Duyên",
    vacate_date: "06/10/2026",
    days_left: 7,
  },
  {
    room_code: "201D10",
    building_name: "Nhà D10",
    floor: 2,
    bed_code: "G2",
    student_name: "Hoàng Gia Huy",
    vacate_date: "20/10/2026",
    days_left: 21,
  },
  {
    room_code: "101D10",
    building_name: "Nhà D10",
    floor: 1,
    bed_code: "Cả phòng",
    student_name: "Mở lại sau bảo trì",
    vacate_date: "01/10/2026",
    days_left: 12,
  },
];
