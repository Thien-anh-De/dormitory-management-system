"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BedDouble, Search, ShieldCheck } from "lucide-react";
import {
  HotlineFooterItem,
  HotlineTopBarItem,
} from "@/components/public/HotlineSupport";
import { cn } from "@/lib/utils";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f2eb] text-[#111111]">
      {/* Top institutional strip */}
      <div className="border-b border-[#18181b] bg-[#c8102e] px-4 py-2 text-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold tracking-[0.14em] uppercase">
            Trường Đại học Hà Nội (HANU) · Cổng Đăng Ký Ký Túc Xá Trực Tuyến
          </span>
          <HotlineTopBarItem />
        </div>
      </div>

      {/* Editorial sticky masthead */}
      <header className="sticky top-0 z-30 border-b border-[#18181b] bg-[#f5f2eb]">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="inline-flex h-8 items-center justify-center rounded-[2px] bg-[#c8102e] px-2.5 font-mono text-xs font-extrabold tracking-widest text-white">
              HANU
            </span>
            <div className="leading-none">
              <p className="text-base sm:text-lg font-extrabold tracking-tight text-[#111111]">
                KTX HANU
              </p>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#52525b]">
                Hệ thống Nội trú Sinh viên
              </p>
            </div>
          </Link>

          <nav className="flex h-full items-stretch gap-1">
            <Link
              href="/"
              className={cn(
                "inline-flex items-center gap-2 border-b-2 px-3.5 text-xs sm:text-sm font-bold uppercase tracking-[0.06em] transition-colors",
                pathname === "/"
                  ? "border-[#c8102e] bg-white/70 text-[#c8102e]"
                  : "border-transparent text-[#52525b] hover:text-[#111111]"
              )}
            >
              <BedDouble className="h-4 w-4" />
              <span>Chọn phòng ở</span>
            </Link>
            <Link
              href="/tra-cuu"
              className={cn(
                "inline-flex items-center gap-2 border-b-2 px-3.5 text-xs sm:text-sm font-bold uppercase tracking-[0.06em] transition-colors",
                pathname === "/tra-cuu"
                  ? "border-[#c8102e] bg-white/70 text-[#c8102e]"
                  : "border-transparent text-[#52525b] hover:text-[#111111]"
              )}
            >
              <Search className="h-4 w-4" />
              <span>Tra cứu hồ sơ</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6">
        {children}
      </main>

      <footer className="border-t border-[#18181b] bg-white py-5 text-xs sm:text-sm text-[#52525b]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <p className="font-semibold text-[#111111]">
            © 2026 Ban Quản lý Ký túc xá — Trường Đại học Hà Nội (HANU)
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <HotlineFooterItem />
            <span>
              Email: <strong className="font-mono text-[#111111]">ktx@hanu.edu.vn</strong>
            </span>
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 font-bold text-[#52525b] hover:text-[#c8102e] transition"
            >
              <ShieldCheck className="h-4 w-4" />
              Cổng quản trị
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
