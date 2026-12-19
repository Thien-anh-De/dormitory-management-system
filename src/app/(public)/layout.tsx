"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import {
  HotlineFooterItem,
  HotlineHeaderItem,
} from "@/components/public/HotlineSupport";
import { cn } from "@/lib/utils";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#14191F]">
      {/* Architectural header — clean white surface with 1px structural border */}
      <header className="sticky top-0 z-30 border-b border-[#E2E6EC] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-6 sm:py-3.5">
          <Link href="/" className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-md bg-[#B8142C] font-display text-xs sm:text-sm font-bold tracking-tight text-white"
            >
              HN
            </span>
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-lg font-bold tracking-tight text-[#14191F] leading-none truncate">
                <span className="sm:hidden">KTX HANU</span>
                <span className="hidden sm:inline">Ký túc xá HANU</span>
              </p>
              <p className="mt-0.5 text-xs text-[#5C6672] truncate hidden sm:block">
                Trường Đại học Hà Nội
              </p>
            </div>
          </Link>

          <nav aria-label="Điều hướng chính" className="flex items-center gap-1 sm:gap-2 shrink-0">
            <Link
              href="/"
              className={cn(
                "rounded-md px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap",
                pathname === "/"
                  ? "bg-[#14191F] text-white"
                  : "text-[#5C6672] hover:bg-[#F4F5F7] hover:text-[#14191F]"
              )}
            >
              Chọn phòng
            </Link>
            <Link
              href="/tra-cuu"
              className={cn(
                "rounded-md px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap",
                pathname === "/tra-cuu"
                  ? "bg-[#14191F] text-white"
                  : "text-[#5C6672] hover:bg-[#F4F5F7] hover:text-[#14191F]"
              )}
            >
              Tra cứu
            </Link>
          </nav>

          <HotlineHeaderItem />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="border-t border-[#E2E6EC] bg-white py-6 text-sm text-[#5C6672]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-medium text-[#14191F]">
              Ban Quản lý Ký túc xá — Trường Đại học Hà Nội
            </p>
            <p className="mt-0.5 text-xs text-[#5C6672]">
              Email: ktx@hanu.edu.vn
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
            <HotlineFooterItem />
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C6672] hover:text-[#B8142C] transition-colors"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Cổng quản lý</span>
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
