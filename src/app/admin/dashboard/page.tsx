"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock, ClipboardCheck, Settings } from "lucide-react";
import { MOCK_UPCOMING_VACANCIES } from "@/lib/mock-demo-data";
import { ADMIN_BTN_PRIMARY_CLS, ADMIN_BTN_SECONDARY_CLS } from "@/lib/admin-ui";

interface DashboardData {
  kpi: {
    totalRooms: number;
    openRooms: number;
    lockedRooms: number;
    totalCapacity: number;
    totalOccupied: number;
    occupancyRate: number;
    pendingCount: number;
  };
  buildingStats: {
    id: string;
    code: string;
    name: string;
    rooms: number;
    capacity: number;
    occupied: number;
    rate: number;
  }[];
  recentLogs: {
    id: string;
    actor: string;
    action: string;
    target_type: string;
    created_at: string;
  }[];
}

const ACTION_LABELS: Record<string, string> = {
  UPDATE_REG_STATUS: "Cập nhật trạng thái đơn",
  TRANSFER_ROOM: "Chuyển phòng sinh viên",
  TRANSFER_ROOM_OVERRIDE: "Chuyển phòng (ghi đè)",
  ADD_STUDENT_MANUAL: "Xếp sinh viên thủ công",
  OVERRIDE_CAPACITY: "Xếp vượt sức chứa",
  CHECKOUT_WAVE: "Thanh lý toàn bộ đợt",
  ACTIVATE_WAVE: "Kích hoạt đợt đăng ký",
  IMPORT_BATCH: "Nhập danh sách Excel",
  UPDATE_SYSTEM_CONFIG: "Cập nhật cài đặt hệ thống",
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/dashboard")
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (active && d) setData(d);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-5">
        <div className="skeleton h-24 rounded-md" />
        <div className="skeleton h-72 rounded-md" />
      </div>
    );
  }

  const { kpi, buildingStats, recentLogs } = data;
  const freeBeds = Math.max(0, kpi.totalCapacity - kpi.totalOccupied);
  const upcomingCount = MOCK_UPCOMING_VACANCIES.length;

  return (
    <div className="space-y-5">
      {/* Compact Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#5C6672]">
          Theo dõi việc cần xử lý hôm nay, tỷ lệ lấp đầy thực tế và các giường sắp trống.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/registrations" className={ADMIN_BTN_PRIMARY_CLS}>
            <ClipboardCheck className="h-4 w-4" />
            <span>Mở Xét duyệt Đơn</span>
          </Link>
          <Link href="/admin/timeline" className={ADMIN_BTN_SECONDARY_CLS}>
            <CalendarClock className="h-4 w-4" />
            <span>Lịch chiếm phòng</span>
          </Link>
          <Link href="/admin/settings" className={ADMIN_BTN_SECONDARY_CLS}>
            <Settings className="h-4 w-4" />
            <span>Mở / Đóng cổng</span>
          </Link>
        </div>
      </div>

      {/* Hairline-divided Operational Strip (no gradient hero cards, no decorative rings) */}
      <section
        aria-label="Chỉ số vận hành"
        className="arch-panel grid grid-cols-1 divide-y divide-[#E2E6EC] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
      >
        <div className="p-4 lg:p-5 sm:border-r sm:border-b lg:border-b-0 lg:border-r-0 border-[#E2E6EC]">
          <p className="text-xs font-medium text-[#5C6672]">Đơn chờ duyệt</p>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-display text-3xl font-bold text-[#9A3412] tabular-nums">
              {kpi.pendingCount}
            </span>
            <Link
              href="/admin/registrations"
              className="text-xs font-medium text-[#B8142C] hover:underline"
            >
              Duyệt ngay
            </Link>
          </div>
        </div>

        <div className="p-4 lg:p-5 sm:border-b lg:border-b-0 border-[#E2E6EC]">
          <p className="text-xs font-medium text-[#5C6672]">Tỷ lệ lấp đầy</p>
          <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
            <span className="font-display text-3xl font-bold text-[#14191F]">
              {kpi.occupancyRate}%
            </span>
            <span className="text-xs text-[#5C6672]">
              {kpi.totalOccupied}/{kpi.totalCapacity} giường
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-[#F1F3F5]">
            <div
              className="h-full bg-[#166534]"
              style={{ width: `${Math.min(100, Math.max(0, kpi.occupancyRate))}%` }}
            />
          </div>
        </div>

        <div className="p-4 lg:p-5 sm:border-r lg:border-r-0 border-[#E2E6EC]">
          <p className="text-xs font-medium text-[#5C6672]">Phòng sắp trống (dữ liệu mẫu)</p>
          <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
            <span className="font-display text-3xl font-bold text-[#B8142C]">
              {upcomingCount}
            </span>
            <Link href="/admin/timeline" className="text-xs font-medium text-[#5C6672] hover:text-[#14191F] hover:underline">
              Xem lịch
            </Link>
          </div>
        </div>

        <div className="p-4 lg:p-5">
          <p className="text-xs font-medium text-[#5C6672]">Giường trống sẵn sàng</p>
          <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
            <span className="font-display text-3xl font-bold text-[#166534]">
              {freeBeds}
            </span>
            <span className="text-xs text-[#5C6672]">
              {kpi.openRooms} mở · {kpi.lockedRooms} khóa
            </span>
          </div>
        </div>
      </section>

      {/* Main 2-column operational tables */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Upcoming vacating rooms table (mock clearly labeled) */}
        <section className="arch-panel overflow-hidden lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E6EC] px-4 py-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#14191F]">
                Phòng & giường sắp trống
              </h2>
              <p className="text-xs text-[#5C6672]">
                Dữ liệu mẫu dự kiến trả phòng / mở lại sau bảo trì
              </p>
            </div>
            <Link href="/admin/timeline" className="text-xs font-medium text-[#B8142C] hover:underline">
              Mở lịch chiếm phòng
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="arch-table w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="px-4 py-2.5">Phòng</th>
                  <th className="px-4 py-2.5">Vị trí</th>
                  <th className="px-4 py-2.5">Nội dung</th>
                  <th className="px-4 py-2.5 text-right">Ngày dự kiến</th>
                  <th className="px-4 py-2.5 text-right">Còn lại</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {MOCK_UPCOMING_VACANCIES.map(item => (
                  <tr key={`${item.room_code}-${item.bed_code}`}>
                    <td className="px-4 py-2.5 font-display font-bold text-[#14191F]">
                      {item.room_code}
                    </td>
                    <td className="px-4 py-2.5 text-[#5C6672]">
                      {item.building_name} · T{item.floor} ({item.bed_code})
                    </td>
                    <td className="px-4 py-2.5 text-[#14191F]">{item.student_name}</td>
                    <td className="px-4 py-2.5 text-right text-[#5C6672]">{item.vacate_date}</td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap font-semibold text-[#9A3412]">
                      {item.days_left} ngày
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Building Occupancy Summary */}
        <section className="arch-panel overflow-hidden lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#E2E6EC] px-4 py-3">
            <h2 className="font-display text-base font-bold text-[#14191F]">
              Công suất theo tòa nhà
            </h2>
            <Link href="/admin/rooms" className="text-xs font-medium text-[#B8142C] hover:underline">
              Quản lý phòng
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="arch-table w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="px-4 py-2.5">Tòa nhà</th>
                  <th className="px-3 py-2.5 text-right">Phòng</th>
                  <th className="px-3 py-2.5 text-right">Đang ở</th>
                  <th className="px-4 py-2.5 text-right">Lấp đầy</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {buildingStats.map(b => (
                  <tr key={b.id}>
                    <td className="px-4 py-2.5 font-medium text-[#14191F]">
                      {b.name} <span className="text-xs text-[#5C6672]">({b.code})</span>
                    </td>
                    <td className="px-3 py-2.5 text-right text-[#5C6672]">{b.rooms}</td>
                    <td className="px-3 py-2.5 text-right text-[#14191F]">
                      {b.occupied}/{b.capacity}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#14191F]">
                      {b.rate}%
                    </td>
                  </tr>
                ))}
                {buildingStats.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-sm text-[#5C6672]">
                      Chưa có tòa nhà nào. Thêm tòa mới ở mục Quản lý Phòng.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Recent Audit Activity (full-width compact scannable table) */}
      <section className="arch-panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E2E6EC] px-4 py-3">
          <h2 className="font-display text-base font-bold text-[#14191F]">
            Hoạt động gần đây
          </h2>
          <Link href="/admin/audit-logs" className="text-xs font-medium text-[#B8142C] hover:underline">
            Xem toàn bộ nhật ký
          </Link>
        </div>
        {recentLogs.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-[#5C6672]">
            Chưa có hoạt động nào được ghi nhận. Khi duyệt đơn hoặc chỉnh sửa phòng, nhật ký sẽ hiện tại đây.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="arch-table w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="px-4 py-2.5">Hành động</th>
                  <th className="px-4 py-2.5">Người thực hiện</th>
                  <th className="px-4 py-2.5">Đối tượng</th>
                  <th className="px-4 py-2.5 text-right">Thời gian</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {recentLogs.slice(0, 6).map(log => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 font-medium text-[#14191F]">
                      {ACTION_LABELS[log.action] ?? log.action}
                    </td>
                    <td className="px-4 py-2.5 text-[#5C6672]">{log.actor}</td>
                    <td className="px-4 py-2.5 text-[#5C6672]">{log.target_type}</td>
                    <td className="px-4 py-2.5 text-right text-xs text-[#5C6672]">
                      {new Date(log.created_at).toLocaleString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
