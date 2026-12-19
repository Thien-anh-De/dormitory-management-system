"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarRange, CheckCircle2, Loader2, LogOut, Plus, X } from "lucide-react";
import {
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_BTN_SECONDARY_CLS,
  ADMIN_INPUT_CLS,
} from "@/lib/admin-ui";

interface Wave {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
}

export default function AdminWavesPage() {
  const [waves, setWaves] = useState<Wave[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [checkoutWave, setCheckoutWave] = useState<Wave | null>(null);
  const [confirmText, setConfirmText] = useState("");

  const loadWaves = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/waves");
    if (res.ok) {
      const json = await res.json();
      setWaves(json.waves ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/waves")
      .then(res => (res.ok ? res.json() : null))
      .then(json => {
        if (active && json) setWaves(json.waves ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setSubmitting(true);
    setMsg(null);
    const res = await fetch("/api/admin/waves", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim() }),
    });
    if (res.ok) {
      setNewName("");
      await loadWaves();
      setMsg("Đã tạo đợt đăng ký mới.");
    } else {
      const j = await res.json();
      setMsg(j.error ?? "Không thể tạo đợt mới. Kiểm tra lại tên đợt.");
    }
    setSubmitting(false);
  }

  async function handleActivate(id: string) {
    setSubmitting(true);
    setMsg(null);
    const res = await fetch("/api/admin/waves", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "ACTIVATE" }),
    });
    if (res.ok) {
      await loadWaves();
      setMsg("Đã chuyển đợt đăng ký đang hoạt động.");
    }
    setSubmitting(false);
  }

  async function handleCheckoutWave() {
    if (!checkoutWave || confirmText.trim() !== "XAC NHAN") return;
    setSubmitting(true);
    setMsg(null);
    const res = await fetch("/api/admin/waves/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wave_id: checkoutWave.id }),
    });
    const j = await res.json();
    if (res.ok) {
      setMsg(
        `Đã thanh lý ${j.checked_out_count ?? 0} đơn thuộc "${checkoutWave.name}" và đặt lại sĩ số phòng.`
      );
      setCheckoutWave(null);
      setConfirmText("");
    } else {
      setMsg(j.error ?? "Không thể thanh lý đợt. Thử lại sau.");
    }
    setSubmitting(false);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-[#5C6672]">
        Mỗi thời điểm chỉ có tối đa một đợt đang hoạt động. Khi kích hoạt đợt mới, đợt cũ tự động tạm dừng.
      </p>

      {msg && (
        <div className="border border-[#F2BFC7] bg-[#FDF2F4] px-4 py-2.5 text-sm font-medium text-[#B8142C]">
          {msg}
        </div>
      )}

      <form onSubmit={handleCreate} className="arch-panel flex flex-col gap-2.5 p-4 sm:flex-row">
        <input
          type="text"
          required
          value={newName}
          onChange={e => setNewName(e.target.value)}
          placeholder="Tên đợt mới (VD: Học kỳ I năm học 2026–2027)..."
          className={ADMIN_INPUT_CLS + " flex-1"}
        />
        <button type="submit" disabled={submitting} className={ADMIN_BTN_PRIMARY_CLS + " h-10 px-5"}>
          <Plus className="h-4 w-4" />
          <span>Tạo đợt mới</span>
        </button>
      </form>

      <div className="arch-panel overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center p-12 text-sm text-[#5C6672]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#B8142C]" />
            Đang tải danh sách đợt...
          </div>
        ) : waves.length === 0 ? (
          <div className="p-12 text-center">
            <CalendarRange className="mx-auto mb-2.5 h-8 w-8 text-[#85909E]" />
            <p className="font-display text-base font-bold text-[#14191F]">
              Chưa có đợt đăng ký nào
            </p>
            <p className="mt-1 text-sm text-[#5C6672]">
              Nhập tên đợt ở ô phía trên và bấm &quot;Tạo đợt mới&quot; để bắt đầu nhận đơn sinh viên.
            </p>
          </div>
        ) : (
          <table className="arch-table w-full text-left text-sm">
            <thead>
              <tr>
                <th className="px-4 py-3">Tên đợt đăng ký</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Ngày tạo</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {waves.map(w => (
                <tr key={w.id} className={w.is_active ? "bg-[#ECFDF5]/40" : undefined}>
                  <td className="px-4 py-3 font-semibold text-[#14191F]">{w.name}</td>
                  <td className="px-4 py-3">
                    {w.is_active ? (
                      <span className="inline-flex items-center gap-1 rounded border border-[#BBF7D0] bg-[#ECFDF5] px-2 py-0.5 text-xs font-semibold text-[#166534]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Đang hoạt động
                      </span>
                    ) : (
                      <span className="inline-flex rounded border border-[#CBD2DC] bg-[#F1F3F5] px-2 py-0.5 text-xs font-medium text-[#475569]">
                        Tạm dừng
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right text-[#5C6672] tabular-nums">
                    {new Date(w.created_at).toLocaleDateString("vi-VN")}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    {!w.is_active && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleActivate(w.id)}
                        className="inline-flex h-8 items-center rounded-md bg-[#14191F] px-3 text-xs font-semibold text-white hover:bg-[#166534] transition-colors"
                      >
                        Kích hoạt đợt
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setCheckoutWave(w);
                        setConfirmText("");
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-[#F2BFC7] bg-white px-3 text-xs font-semibold text-[#B8142C] hover:bg-[#FDF2F4] transition-colors"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Thanh lý đợt</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {checkoutWave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/50 p-4">
          <div className="arch-panel w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
              <h3 className="font-display text-lg font-bold text-[#B8142C]">
                Xác nhận thanh lý hàng loạt
              </h3>
              <button
                type="button"
                onClick={() => setCheckoutWave(null)}
                aria-label="Đóng"
                className="rounded p-1 text-[#5C6672] hover:bg-[#F4F5F7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm text-[#14191F] leading-relaxed">
              Thao tác này sẽ chuyển toàn bộ sinh viên đang ở hoặc chờ duyệt trong đợt{" "}
              <strong>{checkoutWave.name}</strong> sang trạng thái{" "}
              <strong>Đã trả phòng</strong> và đặt lại sĩ số phòng.
            </p>
            <div>
              <label htmlFor="confirm-checkout" className="mb-1.5 block text-xs font-medium text-[#5C6672]">
                Nhập chính xác cụm chữ <strong className="text-[#B8142C]">XAC NHAN</strong> để tiếp tục
              </label>
              <input
                id="confirm-checkout"
                type="text"
                value={confirmText}
                onChange={e => setConfirmText(e.target.value)}
                placeholder="XAC NHAN"
                className={ADMIN_INPUT_CLS + " uppercase"}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCheckoutWave(null)} className={ADMIN_BTN_SECONDARY_CLS}>
                Hủy
              </button>
              <button
                type="button"
                disabled={submitting || confirmText.trim() !== "XAC NHAN"}
                onClick={handleCheckoutWave}
                className={ADMIN_BTN_PRIMARY_CLS}
              >
                Thanh lý toàn bộ đợt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
