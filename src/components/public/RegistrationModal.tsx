"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Loader2, ShieldCheck, X } from "lucide-react";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { formatBuildingName, formatPriceVnd } from "@/lib/formatters";
import type { Building, DynamicField, Gender, PublicRoom } from "@/lib/types";

interface RegistrationModalProps {
  room: PublicRoom;
  building: Building | undefined;
  selectedBedCode?: string | null;
  dynamicFields: DynamicField[];
  onClose: () => void;
  onRoomStale: (roomId: string, errorCode: string) => void;
  onSuccessRefresh: () => void;
}

const STALE_ERROR_CODES = new Set(["ROOM_FULL", "ROOM_LOCKED", "BUILDING_LOCKED", "GENDER_MISMATCH"]);

export function RegistrationModal({
  room,
  building,
  selectedBedCode,
  dynamicFields,
  onClose,
  onRoomStale,
  onSuccessRefresh,
}: RegistrationModalProps) {
  const [fullName, setFullName] = useState("");
  const [studentCode, setStudentCode] = useState("");
  const [gender, setGender] = useState<Gender>(
    room.fixed_gender ?? (room.gender_type !== "EMPTY" ? room.gender_type : "MALE")
  );
  const [dob, setDob] = useState("");
  const [extraData, setExtraData] = useState<Record<string, unknown>>(
    selectedBedCode ? { preferred_bed: selectedBedCode } : {}
  );
  const [turnstileToken, setTurnstileToken] = useState<string>("");
  const [resetSignal, setResetSignal] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [networkUncertain, setNetworkUncertain] = useState(false);
  const [successData, setSuccessData] = useState<{ registration_id: string; room_code: string } | null>(null);

  const effectiveRoomGender = room.fixed_gender ?? room.gender_type;
  const hasGenderWarning = effectiveRoomGender !== "EMPTY" && effectiveRoomGender !== gender;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || networkUncertain) return;
    setErrorMsg(null);
    if (!turnstileToken) {
      setErrorMsg("Hoàn thành xác thực bảo mật trước khi gửi đơn.");
      return;
    }
    setSubmitting(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch("/api/public/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          room_id: room.id,
          student_code: studentCode.trim(),
          full_name: fullName.trim(),
          gender,
          dob,
          extra_data: extraData,
          turnstileToken,
        }),
      });
      clearTimeout(timeoutId);
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        message?: string;
        registration_id?: string;
        room_code?: string;
      };
      if (!json.success) {
        setTurnstileToken("");
        setResetSignal(n => n + 1);
        setErrorMsg(json.message ?? "Gửi đơn chưa thành công. Kiểm tra lại thông tin và thử lại.");
        if (json.error && STALE_ERROR_CODES.has(json.error)) onRoomStale(room.id, json.error);
        return;
      }
      setSuccessData({
        registration_id: json.registration_id ?? `KTX-${Date.now().toString().slice(-6)}`,
        room_code: json.room_code ?? room.room_code,
      });
      onSuccessRefresh();
    } catch {
      clearTimeout(timeoutId);
      setNetworkUncertain(true);
      setErrorMsg(
        "Mất kết nối trong lúc gửi đơn. Kiểm tra trạng thái ở mục Tra cứu hồ sơ trước khi đăng ký lại."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "min-h-[44px] w-full rounded-md border border-[#CBD2DC] bg-white px-3.5 py-2 text-sm text-[#14191F] transition-colors focus:border-[#B8142C] focus:outline-none";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Phiếu đăng ký phòng ký túc xá"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#14191F]/60 p-0 sm:items-center sm:p-4"
    >
      <div className="animate-sheet-up flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden border border-[#CBD2DC] bg-white sm:rounded-md">
        {/* Clean Architectural Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E6EC] bg-[#FAFAFA] px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-[#14191F]">
              {successData ? "Xác nhận đăng ký thành công" : `Đăng ký Phòng ${room.room_code}`}
            </h2>
            <p className="mt-0.5 text-sm text-[#5C6672] tabular-nums">
              {building ? `${formatBuildingName(building.name)}, ` : ""}Tầng {room.floor}
              {selectedBedCode ? ` · ${selectedBedCode}` : ""} · {formatPriceVnd(room.price)} đ/tháng
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="rounded-md p-1.5 text-[#5C6672] hover:bg-[#E2E6EC] hover:text-[#14191F] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5 sm:px-6">
          {successData ? (
            <div className="space-y-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ECFDF5] text-[#166534]">
                <CheckCircle2 className="h-8 w-8" />
              </div>

              <div>
                <h3 className="font-display text-2xl font-bold text-[#14191F]">
                  Đã tiếp nhận hồ sơ đăng ký
                </h3>
                <p className="mt-1 text-sm text-[#5C6672]">
                  Trạng thái hiện tại: <strong className="text-[#9A3412]">Chờ Ban Quản lý duyệt</strong>
                </p>
              </div>

              <dl className="border border-[#E2E6EC] bg-[#FAFAFA] p-5 text-left text-sm space-y-3">
                <div className="flex justify-between gap-4 border-b border-[#E2E6EC] pb-3">
                  <dt className="text-[#5C6672]">Mã đơn đăng ký</dt>
                  <dd className="font-display font-bold text-[#B8142C] tabular-nums">
                    {successData.registration_id.slice(0, 12).toUpperCase()}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#5C6672]">Sinh viên</dt>
                  <dd className="font-semibold text-[#14191F]">{fullName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#5C6672]">Mã sinh viên</dt>
                  <dd className="font-semibold text-[#14191F] tabular-nums">{studentCode.toUpperCase()}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#5C6672]">Phòng & vị trí</dt>
                  <dd className="font-semibold text-[#14191F] tabular-nums">
                    {successData.room_code}
                    {selectedBedCode ? ` (${selectedBedCode})` : ""}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#5C6672]">Tòa nhà</dt>
                  <dd className="font-semibold text-[#14191F]">
                    {building ? formatBuildingName(building.name) : "—"}
                  </dd>
                </div>
              </dl>

              <p className="text-xs text-[#5C6672]">
                Lưu lại mã đơn hoặc chụp màn hình này để đối chiếu khi nhận phòng.
              </p>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href="/tra-cuu"
                  className="flex min-h-[44px] flex-1 items-center justify-center rounded-md bg-[#14191F] px-4 text-sm font-semibold text-white hover:bg-[#B8142C] transition-colors"
                >
                  Theo dõi trạng thái đơn
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] flex-1 rounded-md border border-[#CBD2DC] px-4 text-sm font-semibold text-[#14191F] hover:bg-[#F4F5F7] transition-colors"
                >
                  Đóng
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="flex items-start gap-2.5 border border-[#B8142C]/30 bg-[#FDF2F4] p-3.5 text-sm font-medium text-[#B8142C]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label htmlFor="reg-fullname" className="mb-1.5 block text-sm font-medium text-[#14191F]">
                  Họ và tên <span className="text-[#B8142C]">*</span>
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="VD: Nguyễn Thị Hương"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-code" className="mb-1.5 block text-sm font-medium text-[#14191F]">
                    Mã sinh viên <span className="text-[#B8142C]">*</span>
                  </label>
                  <input
                    id="reg-code"
                    type="text"
                    required
                    value={studentCode}
                    onChange={e => setStudentCode(e.target.value)}
                    placeholder="VD: 22010101"
                    className={inputClass + " uppercase tabular-nums"}
                  />
                </div>
                <div>
                  <label htmlFor="reg-dob" className="mb-1.5 block text-sm font-medium text-[#14191F]">
                    Ngày sinh <span className="text-[#B8142C]">*</span>
                  </label>
                  <input
                    id="reg-dob"
                    type="date"
                    required
                    value={dob}
                    onChange={e => setDob(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-sm font-medium text-[#14191F]">
                  Giới tính <span className="text-[#B8142C]">*</span>
                </span>
                <div className="grid grid-cols-2 gap-3">
                  {(["MALE", "FEMALE"] as const).map(g => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`min-h-[44px] rounded-md border text-sm font-semibold transition-colors ${
                        gender === g
                          ? "border-[#14191F] bg-[#14191F] text-white"
                          : "border-[#CBD2DC] bg-white text-[#14191F] hover:border-[#14191F]"
                      }`}
                    >
                      {g === "MALE" ? "Nam" : "Nữ"}
                    </button>
                  ))}
                </div>
                {hasGenderWarning && (
                  <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-[#9A3412]">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Phòng này dành cho sinh viên {effectiveRoomGender === "MALE" ? "Nam" : "Nữ"}. Chọn phòng khác phù hợp giới tính.
                  </p>
                )}
              </div>

              {dynamicFields.map(field => (
                <div key={field.id}>
                  {field.type === "checkbox" ? (
                    <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-md border border-[#CBD2DC] bg-[#FAFAFA] px-3.5 py-2 text-sm text-[#14191F]">
                      <input
                        type="checkbox"
                        required={field.required}
                        checked={extraData[field.id] === true}
                        onChange={e => setExtraData(p => ({ ...p, [field.id]: e.target.checked }))}
                        className="h-4 w-4 rounded border-[#CBD2DC] accent-[#B8142C]"
                      />
                      <span>
                        {field.label} {field.required && <span className="text-[#B8142C]">*</span>}
                      </span>
                    </label>
                  ) : field.type === "select" ? (
                    <>
                      <label className="mb-1.5 block text-sm font-medium text-[#14191F]">
                        {field.label} {field.required && <span className="text-[#B8142C]">*</span>}
                      </label>
                      <select
                        required={field.required}
                        value={String(extraData[field.id] ?? "")}
                        onChange={e => setExtraData(p => ({ ...p, [field.id]: e.target.value }))}
                        className={inputClass}
                      >
                        <option value="">Chọn một mục</option>
                        {(field.options ?? []).map(opt => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </>
                  ) : (
                    <>
                      <label className="mb-1.5 block text-sm font-medium text-[#14191F]">
                        {field.label} {field.required && <span className="text-[#B8142C]">*</span>}
                      </label>
                      <input
                        type={field.type === "number" ? "number" : "text"}
                        required={field.required}
                        placeholder={field.placeholder ?? ""}
                        value={String(extraData[field.id] ?? "")}
                        onChange={e => setExtraData(p => ({ ...p, [field.id]: e.target.value }))}
                        className={inputClass}
                      />
                    </>
                  )}
                </div>
              ))}

              <div className="border border-[#E2E6EC] bg-[#FAFAFA] p-3">
                <div className="mb-1 flex items-center justify-center gap-1.5 text-xs font-medium text-[#5C6672]">
                  <ShieldCheck className="h-4 w-4 text-[#B8142C]" />
                  <span>Xác thực bảo mật</span>
                </div>
                <TurnstileWidget
                  onVerify={t => setTurnstileToken(t)}
                  onExpire={() => setTurnstileToken("")}
                  resetSignal={resetSignal}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[46px] flex-1 rounded-md border border-[#CBD2DC] text-sm font-semibold text-[#14191F] hover:bg-[#F4F5F7] transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submitting || networkUncertain || hasGenderWarning}
                  className="flex min-h-[46px] flex-[2] items-center justify-center gap-2 rounded-md bg-[#B8142C] text-sm font-semibold text-white transition-colors hover:bg-[#961024] disabled:cursor-not-allowed disabled:bg-[#E2E6EC] disabled:text-[#5C6672]"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {networkUncertain
                    ? "Kiểm tra ở Tra cứu hồ sơ"
                    : submitting
                    ? "Đang gửi đơn..."
                    : "Gửi đơn đăng ký"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
