"use client";

import { useEffect, useState } from "react";
import { History, Loader2, X } from "lucide-react";
import { ADMIN_BTN_SECONDARY_CLS, ADMIN_INPUT_COMPACT_CLS } from "@/lib/admin-ui";

interface AuditLog {
  id: string;
  actor: string;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

const ACTION_LABELS: Record<string, string> = {
  ALL: "Tất cả hành động",
  UPDATE_REG_STATUS: "Cập nhật trạng thái đơn",
  TRANSFER_ROOM: "Chuyển phòng sinh viên",
  TRANSFER_ROOM_OVERRIDE: "Chuyển phòng (ghi đè)",
  ADD_STUDENT_MANUAL: "Xếp sinh viên thủ công",
  OVERRIDE_CAPACITY: "Xếp vượt sức chứa",
  CHECKOUT_WAVE: "Thanh lý đợt đăng ký",
  ACTIVATE_WAVE: "Kích hoạt đợt đăng ký",
  IMPORT_BATCH: "Nhập danh sách Excel",
  UPDATE_SYSTEM_CONFIG: "Cập nhật cài đặt hệ thống",
};

const ACTION_OPTIONS = Object.keys(ACTION_LABELS);

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionFilter, setActionFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [detailLog, setDetailLog] = useState<AuditLog | null>(null);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), action: actionFilter });
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);

    fetch(`/api/admin/audit-logs?${params.toString()}`)
      .then(res => (res.ok ? res.json() : null))
      .then(j => {
        if (!active || !j) return;
        setLogs(j.logs ?? []);
        setTotalPages(j.totalPages ?? 1);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, actionFilter, fromDate, toDate]);

  return (
    <div className="space-y-4">
      <p className="text-sm text-[#5C6672]">
        Ghi nhận bất biến toàn bộ thao tác duyệt đơn, chuyển phòng, ghi đè sức chứa và thay đổi cài đặt.
      </p>

      <div className="arch-panel flex flex-wrap items-center gap-2.5 px-4 py-3">
        <select
          aria-label="Lọc theo hành động"
          value={actionFilter}
          onChange={e => {
            setLoading(true);
            setPage(1);
            setActionFilter(e.target.value);
          }}
          className={ADMIN_INPUT_COMPACT_CLS}
        >
          {ACTION_OPTIONS.map(a => (
            <option key={a} value={a}>
              {ACTION_LABELS[a]}
            </option>
          ))}
        </select>

        <input
          type="date"
          aria-label="Từ ngày"
          value={fromDate}
          onChange={e => {
            setLoading(true);
            setPage(1);
            setFromDate(e.target.value);
          }}
          className={ADMIN_INPUT_COMPACT_CLS}
        />
        <span className="text-xs text-[#5C6672]">đến</span>
        <input
          type="date"
          aria-label="Đến ngày"
          value={toDate}
          onChange={e => {
            setLoading(true);
            setPage(1);
            setToDate(e.target.value);
          }}
          className={ADMIN_INPUT_COMPACT_CLS}
        />
      </div>

      <div className="arch-panel overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center p-12 text-sm text-[#5C6672]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#B8142C]" /> Đang tải nhật ký...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center">
            <History className="mx-auto mb-2.5 h-8 w-8 text-[#85909E]" />
            <p className="font-display text-base font-bold text-[#14191F]">
              Không có bản ghi nhật ký phù hợp
            </p>
            <p className="mt-1 text-sm text-[#5C6672]">
              Chọn &quot;Tất cả hành động&quot; hoặc mở rộng khoảng ngày để xem thêm lịch sử thao tác.
            </p>
          </div>
        ) : (
          <table className="arch-table w-full text-left text-sm">
            <thead>
              <tr>
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3">Người thực hiện</th>
                <th className="px-4 py-3">Hành động</th>
                <th className="px-4 py-3">Đối tượng</th>
                <th className="px-4 py-3 text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(l => (
                <tr key={l.id}>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-[#5C6672] tabular-nums">
                    {new Date(l.created_at).toLocaleString("vi-VN")}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#14191F]">{l.actor}</td>
                  <td className="px-4 py-3 text-[#14191F]">
                    {ACTION_LABELS[l.action] ?? l.action}
                  </td>
                  <td className="px-4 py-3 text-[#5C6672]">{l.target_type}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setDetailLog(l)}
                      className="inline-flex h-8 items-center rounded-md border border-[#CBD2DC] bg-white px-2.5 text-xs font-medium text-[#14191F] hover:border-[#B8142C] hover:text-[#B8142C]"
                    >
                      Xem chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-[#5C6672] tabular-nums">
        <span>Trang {page} / {totalPages}</span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => {
              setLoading(true);
              setPage(p => p - 1);
            }}
            className={ADMIN_BTN_SECONDARY_CLS}
          >
            Trang trước
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => {
              setLoading(true);
              setPage(p => p + 1);
            }}
            className={ADMIN_BTN_SECONDARY_CLS}
          >
            Trang sau
          </button>
        </div>
      </div>

      {detailLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/50 p-4">
          <div className="arch-panel w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E2E6EC] bg-[#FAFAFA] px-5 py-3.5">
              <h3 className="font-display text-base font-bold text-[#14191F]">
                Chi tiết bản ghi — {ACTION_LABELS[detailLog.action] ?? detailLog.action}
              </h3>
              <button
                type="button"
                onClick={() => setDetailLog(null)}
                aria-label="Đóng"
                className="rounded p-1 text-[#5C6672] hover:bg-[#E2E6EC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4">
              <pre className="max-h-96 overflow-auto rounded-md border border-[#E2E6EC] bg-[#FAFAFA] p-4 text-xs text-[#14191F]">
                {JSON.stringify(detailLog.details, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
