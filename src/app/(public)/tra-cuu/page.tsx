"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  LogOut,
  Search,
  XCircle,
} from "lucide-react";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { formatBuildingName, formatPriceVnd } from "@/lib/formatters";
import type { LookupRegistration } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_META = {
  PENDING: {
    label: "Chờ Ban Quản lý duyệt",
    step: 2,
    icon: Clock,
    color: "text-[#9A3412] bg-[#FFF7ED] border-amber-300",
  },
  APPROVED: {
    label: "Đã duyệt chính thức",
    step: 3,
    icon: CheckCircle2,
    color: "text-[#166534] bg-[#ECFDF5] border-[#BBF7D0]",
  },
  REJECTED: {
    label: "Hồ sơ bị từ chối",
    step: 3,
    icon: XCircle,
    color: "text-[#B8142C] bg-[#FDF2F4] border-[#B8142C]/30",
  },
  CHECKED_OUT: {
    label: "Đã trả phòng",
    step: 3,
    icon: LogOut,
    color: "text-[#5C6672] bg-[#F4F5F7] border-[#CBD2DC]",
  },
} as const;

export default function LookupPage() {
  const [studentCode, setStudentCode] = useState("");
  const [dob, setDob] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [resetSignal, setResetSignal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [result, setResult] = useState<LookupRegistration | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSearched(false);
    if (!turnstileToken) {
      setErrorMsg("Hoàn thành xác thực bảo mật trước khi tra cứu.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/public/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student_code: studentCode.trim(), dob, turnstileToken }),
      });
      const json = (await res.json()) as {
        found?: boolean;
        message?: string;
        registration?: LookupRegistration;
      };
      setTurnstileToken("");
      setResetSignal(n => n + 1);
      if (!res.ok) {
        setErrorMsg(json.message ?? "Không thể tra cứu lúc này. Thử lại sau vài giây.");
        return;
      }
      setSearched(true);
      setResult(json.found && json.registration ? json.registration : null);
    } catch {
      setErrorMsg("Mất kết nối mạng. Kiểm tra đường truyền và thử lại.");
    } finally {
      setLoading(false);
    }
  }

  const meta = result ? STATUS_META[result.status] : null;
  const StatusIcon = meta?.icon;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6EC] pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#14191F]">
            Tra cứu hồ sơ đăng ký
          </h1>
          <p className="mt-1 text-sm text-[#5C6672]">
            Nhập mã sinh viên và ngày sinh để theo dõi tiến trình duyệt đơn của Ban Quản lý KTX.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14191F] hover:text-[#B8142C] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quay lại chọn phòng</span>
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Lookup Form */}
        <form
          onSubmit={handleLookup}
          className="space-y-4 border border-[#CBD2DC] bg-white p-6 lg:col-span-5"
        >
          {errorMsg && (
            <div className="flex items-start gap-2.5 border border-[#B8142C]/30 bg-[#FDF2F4] p-3.5 text-sm font-medium text-[#B8142C]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label htmlFor="lookup-code" className="mb-1.5 block text-sm font-medium text-[#14191F]">
              Mã sinh viên <span className="text-[#B8142C]">*</span>
            </label>
            <input
              id="lookup-code"
              type="text"
              required
              value={studentCode}
              onChange={e => setStudentCode(e.target.value)}
              placeholder="VD: 22010101"
              className="min-h-[44px] w-full rounded-md border border-[#CBD2DC] bg-white px-3.5 text-sm uppercase tabular-nums text-[#14191F] focus:border-[#B8142C] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="lookup-dob" className="mb-1.5 block text-sm font-medium text-[#14191F]">
              Ngày sinh <span className="text-[#B8142C]">*</span>
            </label>
            <input
              id="lookup-dob"
              type="date"
              required
              value={dob}
              onChange={e => setDob(e.target.value)}
              className="min-h-[44px] w-full rounded-md border border-[#CBD2DC] bg-white px-3.5 text-sm text-[#14191F] focus:border-[#B8142C] focus:outline-none"
            />
          </div>

          <TurnstileWidget
            onVerify={t => setTurnstileToken(t)}
            onExpire={() => setTurnstileToken("")}
            resetSignal={resetSignal}
          />

          <button
            type="submit"
            disabled={loading}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-[#B8142C] text-sm font-semibold text-white transition-colors hover:bg-[#961024] disabled:cursor-not-allowed disabled:bg-[#E2E6EC] disabled:text-[#5C6672]"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span>{loading ? "Đang tra cứu..." : "Tra cứu hồ sơ"}</span>
          </button>
        </form>

        {/* Right: Stepped Progress Result or Guide */}
        <div className="lg:col-span-7">
          {result && meta && StatusIcon ? (
            <div className="border border-[#CBD2DC] bg-white p-6 space-y-6 animate-view-reveal">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E6EC] pb-4">
                <div>
                  <p className="text-xs font-medium text-[#5C6672]">
                    Mã đơn {result.id.slice(0, 10).toUpperCase()} · {result.wave_name}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-[#14191F]">
                    {result.full_name}
                  </h2>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-semibold",
                    meta.color
                  )}
                >
                  <StatusIcon className="h-4 w-4" />
                  <span>{meta.label}</span>
                </span>
              </div>

              {/* Stepped Progress Indicator (real sequence: 1 -> 2 -> 3) */}
              <ol aria-label="Tiến trình xét duyệt" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  {
                    step: 1,
                    title: "Đã nộp đơn",
                    desc: "Hệ thống đã ghi nhận hồ sơ",
                    done: true,
                  },
                  {
                    step: 2,
                    title: "Chờ BQL duyệt",
                    desc: "Ban Quản lý kiểm tra thông tin",
                    done: meta.step >= 2,
                  },
                  {
                    step: 3,
                    title:
                      result.status === "REJECTED"
                        ? "Không duyệt"
                        : result.status === "CHECKED_OUT"
                        ? "Đã trả phòng"
                        : "Hoàn tất xếp phòng",
                    desc:
                      result.status === "APPROVED"
                        ? "Đủ điều kiện nhận phòng"
                        : result.status === "REJECTED"
                        ? "Xem lý do bên dưới"
                        : "Chờ kết quả cuối",
                    done: meta.step >= 3,
                  },
                ].map(item => (
                  <li
                    key={item.step}
                    className={cn(
                      "border p-3.5",
                      item.done
                        ? "border-[#14191F] bg-[#FAFAFA]"
                        : "border-[#E2E6EC] bg-white opacity-60"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold tabular-nums",
                          item.done
                            ? "bg-[#14191F] text-white"
                            : "border border-[#CBD2DC] text-[#5C6672]"
                        )}
                      >
                        {item.step}
                      </span>
                      <span className="text-sm font-semibold text-[#14191F]">{item.title}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#5C6672]">{item.desc}</p>
                  </li>
                ))}
              </ol>

              {/* Registration Details */}
              <dl className="grid grid-cols-1 gap-4 border-t border-[#E2E6EC] pt-5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-[#5C6672]">Mã sinh viên</dt>
                  <dd className="mt-0.5 font-semibold text-[#14191F] tabular-nums">{result.student_code}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5C6672]">Giới tính</dt>
                  <dd className="mt-0.5 font-semibold text-[#14191F]">
                    {result.gender === "MALE" ? "Nam" : "Nữ"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5C6672]">Tòa nhà & Tầng</dt>
                  <dd className="mt-0.5 font-semibold text-[#14191F]">
                    {formatBuildingName(result.building_name)} · Tầng {result.floor}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5C6672]">Phòng & Phí nội trú</dt>
                  <dd className="mt-0.5 font-display text-base font-bold text-[#B8142C] tabular-nums">
                    Phòng {result.room_code} · {formatPriceVnd(result.price)} đ/tháng
                  </dd>
                </div>
              </dl>

              {result.status === "REJECTED" && result.reject_reason && (
                <div className="border-l-2 border-[#B8142C] bg-[#FDF2F4] px-4 py-3 text-sm text-[#14191F]">
                  <strong className="font-semibold text-[#B8142C]">Lý do từ chối: </strong>
                  {result.reject_reason}
                </div>
              )}
            </div>
          ) : searched ? (
            <div className="border border-dashed border-[#CBD2DC] bg-white p-10 text-center">
              <h2 className="font-display text-lg font-bold text-[#14191F]">
                Không tìm thấy hồ sơ khớp thông tin
              </h2>
              <p className="mt-1.5 text-sm text-[#5C6672] max-w-md mx-auto">
                Kiểm tra lại mã sinh viên (không có dấu cách) và ngày sinh đúng như lúc nộp đơn. Nếu chưa đăng ký, quay lại trang chọn phòng.
              </p>
              <Link
                href="/"
                className="mt-4 inline-flex items-center rounded-md bg-[#14191F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B8142C] transition-colors"
              >
                Chọn phòng ngay
              </Link>
            </div>
          ) : (
            <div className="border border-[#E2E6EC] bg-white p-6 space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#14191F]">
                  Các bước xử lý hồ sơ nội trú
                </h2>
                <p className="mt-1 text-sm text-[#5C6672]">
                  Sau khi điền mã sinh viên và ngày sinh ở cột bên trái, tiến trình đơn của bạn sẽ hiển thị tại đây.
                </p>
              </div>
              <ol className="space-y-3 border-t border-[#E2E6EC] pt-4 text-sm">
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#14191F] text-xs font-bold text-white">
                    1
                  </span>
                  <div>
                    <p className="font-semibold text-[#14191F]">Đã nộp đơn & giữ chỗ tạm thời</p>
                    <p className="text-[#5C6672]">Hệ thống giữ vị trí giường ngay khi bạn gửi phiếu đăng ký.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#CBD2DC] text-xs font-bold text-[#14191F]">
                    2
                  </span>
                  <div>
                    <p className="font-semibold text-[#14191F]">Ban Quản lý KTX xét duyệt</p>
                    <p className="text-[#5C6672]">Cán bộ quản lý đối chiếu thông tin sinh viên và danh sách phòng.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#CBD2DC] text-xs font-bold text-[#14191F]">
                    3
                  </span>
                  <div>
                    <p className="font-semibold text-[#14191F]">Nhận kết quả duyệt</p>
                    <p className="text-[#5C6672]">Nếu được duyệt, bạn đủ điều kiện làm thủ tục nhận phòng theo lịch.</p>
                  </div>
                </li>
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
