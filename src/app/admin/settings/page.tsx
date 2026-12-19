"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2 } from "lucide-react";
import type { DynamicField } from "@/lib/types";
import {
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_BTN_SECONDARY_CLS,
  ADMIN_INPUT_CLS,
} from "@/lib/admin-ui";
import { cn } from "@/lib/utils";

function toLocalDatetimeInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [isPortalOpen, setIsPortalOpen] = useState(false);
  const [openAt, setOpenAt] = useState("");
  const [closeAt, setCloseAt] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [fields, setFields] = useState<DynamicField[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/settings")
      .then(r => r.json())
      .then(j => {
        if (!active || !j.config) return;
        setIsPortalOpen(Boolean(j.config.is_portal_open));
        setOpenAt(toLocalDatetimeInput(j.config.open_at));
        setCloseAt(toLocalDatetimeInput(j.config.close_at));
        setAnnouncement(j.config.announcement ?? "");
        setFields(Array.isArray(j.config.dynamic_fields) ? j.config.dynamic_fields : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function addField() {
    const id = `field_${Date.now().toString().slice(-5)}`;
    setFields(prev => [
      ...prev,
      {
        id,
        label: "Câu hỏi mới",
        type: "text",
        required: false,
        placeholder: "",
        options: [],
      },
    ]);
  }

  function updateField(index: number, patch: Partial<DynamicField>) {
    setFields(prev => prev.map((f, idx) => (idx === index ? { ...f, ...patch } : f)));
  }

  function moveField(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= fields.length) return;
    setFields(prev => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  function removeField(index: number) {
    setFields(prev => prev.filter((_, idx) => idx !== index));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);

    const payload = {
      is_portal_open: isPortalOpen,
      open_at: openAt ? new Date(openAt).toISOString() : null,
      close_at: closeAt ? new Date(closeAt).toISOString() : null,
      announcement,
      dynamic_fields: fields.map(f => ({
        ...f,
        label: f.label.trim() || "Câu hỏi",
        options:
          f.type === "select"
            ? (f.options ?? []).map(o => o.trim()).filter(Boolean)
            : undefined,
      })),
    };

    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      setMsg({ type: "ok", text: "Đã lưu cài đặt hệ thống và phiếu đăng ký." });
    } else {
      const j = await res.json();
      setMsg({ type: "err", text: j.error ?? "Không thể lưu cấu hình. Thử tải lại trang và lưu lại." });
    }
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 text-sm text-[#5C6672]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#B8142C]" /> Đang tải cài đặt...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#5C6672]">
          Bật/tắt cổng đăng ký, hẹn giờ mở/đóng tự động và tùy chỉnh câu hỏi trên phiếu sinh viên.
        </p>
        <button type="submit" disabled={saving} className={ADMIN_BTN_PRIMARY_CLS + " h-10 px-5"}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span>Lưu cài đặt</span>
        </button>
      </div>

      {msg && (
        <div
          className={cn(
            "border px-4 py-2.5 text-sm font-medium",
            msg.type === "ok"
              ? "border-[#BBF7D0] bg-[#ECFDF5] text-[#166534]"
              : "border-[#F2BFC7] bg-[#FDF2F4] text-[#B8142C]"
          )}
        >
          {msg.text}
        </div>
      )}

      {/* Portal Schedule & Announcement */}
      <section className="arch-panel p-5 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#14191F]">
          Trạng thái cổng đăng ký & thông báo
        </h2>

        <div
          onClick={() => setIsPortalOpen(v => !v)}
          className={cn(
            "flex cursor-pointer items-center justify-between gap-4 border p-4 transition-colors",
            isPortalOpen
              ? "border-[#BBF7D0] bg-[#ECFDF5]"
              : "border-[#CBD2DC] bg-[#FAFAFA]"
          )}
        >
          <div>
            <p className="text-sm font-semibold text-[#14191F]">
              Mở cổng đăng ký cho sinh viên
            </p>
            <p className="mt-0.5 text-xs text-[#5C6672]">
              Khi tắt, sinh viên sẽ thấy trạng thái tạm đóng và không gửi được đơn mới.
            </p>
          </div>
          <button
            type="button"
            aria-pressed={isPortalOpen}
            className={cn(
              "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors",
              isPortalOpen ? "bg-[#166534]" : "bg-[#94A3B8]"
            )}
          >
            <span
              className={cn(
                "inline-block h-5 w-5 transform rounded-full bg-white transition-transform",
                isPortalOpen ? "translate-x-5" : "translate-x-0"
              )}
            />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="open-at" className="mb-1 block text-xs font-medium text-[#5C6672]">
              Tự động mở từ lúc (tùy chọn)
            </label>
            <input id="open-at" type="datetime-local" value={openAt} onChange={e => setOpenAt(e.target.value)} className={ADMIN_INPUT_CLS} />
          </div>
          <div>
            <label htmlFor="close-at" className="mb-1 block text-xs font-medium text-[#5C6672]">
              Tự động đóng vào lúc (tùy chọn)
            </label>
            <input id="close-at" type="datetime-local" value={closeAt} onChange={e => setCloseAt(e.target.value)} className={ADMIN_INPUT_CLS} />
          </div>
        </div>

        <div>
          <label htmlFor="announcement" className="mb-1 block text-xs font-medium text-[#5C6672]">
            Thông báo hiển thị trên trang chủ sinh viên
          </label>
          <textarea
            id="announcement"
            rows={3}
            value={announcement}
            onChange={e => setAnnouncement(e.target.value)}
            placeholder="Nhập hướng dẫn lịch nộp hồ sơ hoặc lưu ý cho sinh viên..."
            className="w-full rounded-md border border-[#CBD2DC] bg-white p-3 text-sm text-[#14191F] focus:border-[#B8142C] focus:outline-none"
          />
        </div>
      </section>

      {/* Dynamic Form Builder + Live Preview */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="arch-panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#14191F]">
                Câu hỏi mở rộng trên phiếu
              </h2>
              <p className="mt-0.5 text-xs text-[#5C6672]">
                Bốn trường cố định (Họ tên, Mã SV, Giới tính, Ngày sinh) luôn hiển thị.
              </p>
            </div>
            <button type="button" onClick={addField} className={ADMIN_BTN_SECONDARY_CLS}>
              <Plus className="h-4 w-4" />
              <span>Thêm câu hỏi</span>
            </button>
          </div>

          {fields.length === 0 ? (
            <div className="border border-dashed border-[#CBD2DC] p-8 text-center text-sm text-[#5C6672]">
              Chưa có câu hỏi mở rộng nào. Bấm &quot;Thêm câu hỏi&quot; để bổ sung thông tin cần thu thập.
            </div>
          ) : (
            <div className="space-y-3">
              {fields.map((f, idx) => (
                <div key={f.id} className="border border-[#E2E6EC] bg-[#FAFAFA] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5C6672]">
                    <span className="font-medium tabular-nums">Câu {idx + 1} · {f.id}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveField(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Di chuyển lên"
                        className="rounded p-1 hover:bg-[#E2E6EC] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveField(idx, 1)}
                        disabled={idx === fields.length - 1}
                        aria-label="Di chuyển xuống"
                        className="rounded p-1 hover:bg-[#E2E6EC] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeField(idx)}
                        aria-label="Xóa câu hỏi"
                        className="rounded p-1 text-[#B8142C] hover:bg-[#FDF2F4]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={f.label}
                      onChange={e => updateField(idx, { label: e.target.value })}
                      placeholder="Tên nhãn câu hỏi"
                      className="h-9 rounded-md border border-[#CBD2DC] bg-white px-3 text-sm"
                    />
                    <select
                      value={f.type}
                      onChange={e => updateField(idx, { type: e.target.value as DynamicField["type"] })}
                      className="h-9 rounded-md border border-[#CBD2DC] bg-white px-3 text-sm"
                    >
                      <option value="text">Văn bản</option>
                      <option value="number">Số</option>
                      <option value="select">Danh sách chọn</option>
                      <option value="checkbox">Ô xác nhận</option>
                    </select>
                  </div>

                  {f.type === "select" ? (
                    <input
                      type="text"
                      value={(f.options ?? []).join(", ")}
                      onChange={e => updateField(idx, { options: e.target.value.split(",") })}
                      placeholder="Các lựa chọn cách nhau bằng dấu phẩy"
                      className="h-9 w-full rounded-md border border-[#CBD2DC] bg-white px-3 text-xs"
                    />
                  ) : f.type !== "checkbox" ? (
                    <input
                      type="text"
                      value={f.placeholder ?? ""}
                      onChange={e => updateField(idx, { placeholder: e.target.value })}
                      placeholder="Gợi ý nhập liệu"
                      className="h-9 w-full rounded-md border border-[#CBD2DC] bg-white px-3 text-xs"
                    />
                  ) : null}

                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#14191F]">
                    <input
                      type="checkbox"
                      checked={f.required}
                      onChange={e => updateField(idx, { required: e.target.checked })}
                      className="h-3.5 w-3.5 rounded accent-[#B8142C]"
                    />
                    <span>Bắt buộc sinh viên nhập</span>
                  </label>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Preview */}
        <div className="arch-panel overflow-hidden">
          <div className="border-b border-[#E2E6EC] bg-[#FAFAFA] px-5 py-3.5">
            <h2 className="font-display text-base font-bold text-[#14191F]">
              Xem trước phiếu đăng ký
            </h2>
          </div>

          <div className="space-y-3.5 p-5">
            <div className="grid grid-cols-2 gap-2.5 opacity-65">
              {["Họ và tên *", "Mã sinh viên *", "Giới tính *", "Ngày sinh *"].map(lbl => (
                <div
                  key={lbl}
                  className="rounded-md border border-[#E2E6EC] bg-[#FAFAFA] px-3 py-2 text-xs font-medium text-[#5C6672]"
                >
                  {lbl}
                </div>
              ))}
            </div>

            {fields.map(f => (
              <div key={f.id}>
                {f.type === "checkbox" ? (
                  <label className="flex items-center gap-2 rounded-md border border-[#CBD2DC] bg-[#FAFAFA] px-3 py-2 text-sm text-[#14191F]">
                    <input type="checkbox" disabled className="h-4 w-4" />
                    <span>
                      {f.label} {f.required && <span className="text-[#B8142C]">*</span>}
                    </span>
                  </label>
                ) : f.type === "select" ? (
                  <div>
                    <p className="mb-1 text-xs font-medium text-[#5C6672]">
                      {f.label} {f.required && <span className="text-[#B8142C]">*</span>}
                    </p>
                    <select disabled className={ADMIN_INPUT_CLS}>
                      <option>Chọn một mục</option>
                      {(f.options ?? [])
                        .map(o => o.trim())
                        .filter(Boolean)
                        .map(o => (
                          <option key={o}>{o}</option>
                        ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <p className="mb-1 text-xs font-medium text-[#5C6672]">
                      {f.label} {f.required && <span className="text-[#B8142C]">*</span>}
                    </p>
                    <input
                      type={f.type}
                      disabled
                      placeholder={f.placeholder || "Sinh viên nhập tại đây..."}
                      className={ADMIN_INPUT_CLS}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </form>
  );
}
