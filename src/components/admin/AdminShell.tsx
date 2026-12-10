"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BedDouble,
  CalendarRange,
  ClipboardCheck,
  Command,
  ExternalLink,
  FileSignature,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/admin/rooms", label: "Phòng (300P)", icon: BedDouble },
  { href: "/admin/students", label: "Sinh viên", icon: Users },
  { href: "/admin/registrations", label: "Xét duyệt", icon: ClipboardCheck, showPending: true },
  { href: "/admin/contracts", label: "Hợp đồng", icon: FileSignature },
  { href: "/admin/waves", label: "Đợt ĐK", icon: CalendarRange },
  { href: "/admin/settings", label: "Cài đặt", icon: Settings },
  { href: "/admin/audit-logs", label: "Nhật ký", icon: History },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string>("");
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [sessionWarning, setSessionWarning] = useState(false);

  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    if (isLoginPage) return;
    let active = true;
    const supabase = createClient();

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session?.user?.email) setUserEmail(data.session.user.email);
      if (data.session?.expires_at) {
        const msLeft = data.session.expires_at * 1000 - Date.now();
        if (msLeft > 0 && msLeft < 5 * 60 * 1000) setSessionWarning(true);
      }
    });

    fetch("/api/admin/dashboard")
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (active && typeof d?.kpi?.pendingCount === "number") {
          setPendingCount(d.kpi.pendingCount);
        }
      })
      .catch(() => {});

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) router.push("/admin/login");
      else if (event === "TOKEN_REFRESHED") setSessionWarning(false);
    });

    const interval = setInterval(async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.expires_at && data.session.expires_at * 1000 - Date.now() < 10 * 60 * 1000) {
        const { error } = await supabase.auth.refreshSession();
        if (error) setSessionWarning(true);
      }
    }, 60000);

    return () => {
      active = false;
      listener.subscription.unsubscribe();
      clearInterval(interval);
    };
  }, [isLoginPage, pathname, router]);

  if (isLoginPage) return <>{children}</>;

  const handleLogout = async () => {
    await createClient().auth.signOut();
    router.push("/admin/login");
    router.refresh();
  };

  const openCommandPalette = () => {
    window.dispatchEvent(new CustomEvent("hanu:open-command-palette"));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f2eb] text-[#111111]">
      {/* ── FULL-WIDTH SWISS TOP NAVIGATION ── */}
      <header className="sticky top-0 z-30 border-b border-[#18181b] bg-[#f5f2eb]">
        <div className="mx-auto flex h-14 max-w-[1680px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand Stamp */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(v => !v)}
              aria-label="Mở menu quản trị"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#18181b] bg-white text-[#111111] hover:bg-[#ebe7de] xl:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <Link href="/admin/dashboard" className="flex items-center gap-2.5">
              <span className="inline-flex h-8 items-center justify-center rounded-[2px] bg-[#c8102e] px-2.5 font-mono text-xs font-extrabold tracking-widest text-white">
                HANU
              </span>
              <div className="leading-none">
                <p className="text-sm font-extrabold tracking-tight text-[#111111]">KTX ADMIN</p>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#52525b]">
                  Quản trị Nội trú
                </p>
              </div>
            </Link>
          </div>

          {/* Horizontal Navigation */}
          <nav className="hidden xl:flex h-full items-stretch gap-1 overflow-x-auto no-scrollbar">
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              const showBadge = "showPending" in item && item.showPending && pendingCount > 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 px-3 text-xs font-bold uppercase tracking-[0.06em] whitespace-nowrap transition-colors border-b-2",
                    active
                      ? "border-[#c8102e] text-[#c8102e] bg-white/60"
                      : "border-transparent text-[#52525b] hover:text-[#111111] hover:bg-white/40"
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                  {showBadge && (
                    <span className="rounded-full bg-[#c8102e] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white tabular-nums leading-none">
                      {pendingCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            {pathname.startsWith("/admin/rooms") && (
              <button
                type="button"
                onClick={openCommandPalette}
                className="inline-flex h-8 items-center gap-1.5 rounded-[2px] border border-[#18181b] bg-white px-2.5 text-xs font-bold text-[#111111] hover:bg-[#111111] hover:text-white transition"
              >
                <Command className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Tìm nhanh</span>
                <kbd className="hidden md:inline rounded-[2px] border border-current/25 px-1 font-mono text-[10px]">
                  Ctrl+K
                </kbd>
              </button>
            )}

            <Link
              href="/"
              target="_blank"
              className="inline-flex h-8 items-center gap-1.5 rounded-[2px] border border-[#18181b] bg-[#111111] px-2.5 text-xs font-bold text-white hover:bg-[#c8102e] hover:border-[#c8102e] transition"
            >
              <span className="hidden sm:inline">Cổng SV</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>

            {userEmail && (
              <span
                title={userEmail}
                className="hidden lg:inline-block max-w-[150px] truncate border-l border-[#d4d0c8] pl-2.5 font-mono text-[11px] font-semibold text-[#52525b]"
              >
                {userEmail}
              </span>
            )}

            <button
              type="button"
              onClick={handleLogout}
              title="Đăng xuất tài khoản"
              className="inline-flex h-8 items-center gap-1 rounded-[2px] border border-[#d4d0c8] bg-white px-2.5 text-xs font-bold text-[#c8102e] hover:border-[#c8102e] hover:bg-red-50 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Thoát</span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Dropdown Nav */}
        {mobileMenuOpen && (
          <nav className="border-t border-[#18181b] bg-white px-4 py-3 xl:hidden">
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {NAV_ITEMS.map(item => {
                const Icon = item.icon;
                const active = pathname.startsWith(item.href);
                const showBadge = "showPending" in item && item.showPending && pendingCount > 0;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-[2px] border px-3 py-2 text-xs font-bold",
                      active
                        ? "border-[#c8102e] bg-[#c8102e] text-white"
                        : "border-[#d4d0c8] bg-[#f5f2eb] text-[#111111]"
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </span>
                    {showBadge && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 font-mono text-[10px] font-extrabold tabular-nums",
                          active ? "bg-white text-[#c8102e]" : "bg-[#c8102e] text-white"
                        )}
                      >
                        {pendingCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {sessionWarning && (
        <div className="border-b border-[#18181b] bg-amber-100 px-6 py-2 text-xs font-bold text-amber-950">
          Phiên đăng nhập sắp hết hạn. Vui lòng lưu công việc đang thực hiện.
        </div>
      )}

      {/* ── FULL-WIDTH WORKSPACE ── */}
      <main className="mx-auto w-full max-w-[1680px] flex-1 px-4 py-5 sm:px-6">{children}</main>
    </div>
  );
}
