"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, Search, BedDouble, ShieldCheck } from "lucide-react";
import {
  HotlineFloatingPill,
  HotlineFooterItem,
  HotlineTopBarItem,
} from "@/components/public/HotlineSupport";
import { cn } from "@/lib/utils";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top institutional strip */}
      <div className="brand-gradient px-4 py-2 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <span className="text-xs sm:text-[13px] font-bold tracking-wider uppercase">
            Trường Đại học Hà Nội (HANU) · Cổng Đăng Ký Ký Túc Xá Trực Tuyến
          </span>
          <HotlineTopBarItem />
        </div>
      </div>

      {/* Glassmorphic sticky navigation */}
      <header className="sticky top-0 z-30 glass-bar">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="group flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#c8102e] text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 leading-tight">
                KTX <span className="brand-text">HANU</span>
              </p>
              <p className="text-xs sm:text-[13px] font-medium text-slate-500 leading-tight">
                Hệ thống Nội trú Sinh viên
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/"
              className={cn(
                "flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-sm sm:text-[15px] font-bold transition-all",
                pathname === "/"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
              )}
            >
              <BedDouble className="h-4 w-4" />
              <span>Chọn phòng ở</span>
            </Link>
            <Link
              href="/tra-cuu"
              className={cn(
                "flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-sm sm:text-[15px] font-bold transition-all",
                pathname === "/tra-cuu"
                  ? "bg-[#c8102e] text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
              )}
            >
              <Search className="h-4 w-4" />
              <span>Tra cứu hồ sơ</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-6">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-sm text-slate-600">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 pb-14 sm:pb-0">
          <p className="font-medium">
            © 2026 Ban Quản lý Ký túc xá — Trường Đại học Hà Nội (HANU)
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <HotlineFooterItem />
            <span>
              Email: <strong className="text-slate-900">ktx@hanu.edu.vn</strong>
            </span>
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 font-semibold text-slate-500 hover:text-[#c8102e] transition"
            >
              <ShieldCheck className="h-4 w-4" />
              Cổng quản trị
            </Link>
          </div>
        </div>
      </footer>

      <HotlineFloatingPill />
    </div>
  );
}
