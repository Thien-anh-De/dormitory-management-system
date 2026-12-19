"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BedDouble,
  CalendarClock,
  CalendarRange,
  ClipboardCheck,
  ExternalLink,
  FileSignature,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const NAV_GROUPS = [
  {
    title: "Vận hành",
    items: [
      { href: "/admin/dashboard", label: "Tổng quan", icon: LayoutDashboard },
      { href: "/admin/registrations", label: "Xét duyệt Đơn", icon: ClipboardCheck, showPending: true },
      { href: "/admin/rooms", label: "Quản lý Phòng", icon: BedDouble },
      { href: "/admin/timeline", label: "Lịch chiếm phòng", icon: CalendarClock },
      { href: "/admin/students", label: "Sinh viên Nội trú", icon: Users },
      { href: "/admin/contracts", label: "Hợp đồng KTX", icon: FileSignature },
      { href: "/admin/waves", label: "Đợt đăng ký", icon: CalendarRange },
    ],
  },
  {
    title: "Hệ thống",
    items: [
      { href: "/admin/settings", label: "Cài đặt & Form", icon: Settings },
      { href: "/admin/audit-logs", label: "Nhật ký hoạt động", icon: History },
    ],
  },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [userEmail, setUserEmail] = useState<string>("");
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [sessionWarning, setSessionWarning] = useState(false);

  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("hanu_admin_nav_collapsed");
      if (saved === "1") setCollapsed(true);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed(prev => {
      const next = !prev;
      try {
        window.localStorage.setItem("hanu_admin_nav_collapsed", next ? "1" : "0");
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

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

  const allItems = NAV_GROUPS.flatMap(g => g.items);
  const currentNav = allItems.find(i => pathname.startsWith(i.href));

  return (
    <div className="min-h-screen flex bg-[#F4F5F7] text-[#14191F]">
      {/* Mobile / Tablet overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#14191F]/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Light Architectural Collapsible Navigation Rail */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-dvh shrink-0 flex-col border-r border-[#CBD2DC] bg-[#F9FAFB] transition-all duration-200 lg:sticky lg:top-0 lg:translate-x-0",
          collapsed ? "lg:w-16" : "lg:w-60",
          sidebarOpen ? "w-64 translate-x-0" : "w-64 -translate-x-full"
        )}
      >
        {/* Brand */}
        <div
          className={cn(
            "flex h-14 shrink-0 items-center border-b border-[#E2E6EC] bg-white px-3",
            collapsed ? "lg:justify-center" : "justify-between"
          )}
        >
          <Link
            href="/admin/dashboard"
            title="Ký túc xá HANU"
            className={cn("flex items-center gap-2.5 min-w-0", collapsed && "lg:justify-center")}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#B8142C] font-display text-xs font-bold text-white">
              HN
            </span>
            <div className={cn("min-w-0", collapsed && "lg:hidden")}>
              <p className="font-display text-base font-bold tracking-tight text-[#14191F] leading-none truncate">
                KTX HANU
              </p>
              <p className="mt-0.5 text-xs text-[#5C6672] truncate">Quản lý nội trú</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Đóng thanh điều hướng"
            className="rounded-md p-1.5 text-[#5C6672] hover:bg-[#E2E6EC] hover:text-[#14191F] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav aria-label="Điều hướng quản lý" className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-2.5 py-3">
          {NAV_GROUPS.map(group => (
            <div key={group.title} className="space-y-0.5">
              <p
                className={cn(
                  "px-2.5 pb-1 text-xs font-semibold text-[#5C6672]",
                  collapsed && "lg:sr-only"
                )}
              >
                {group.title}
              </p>
              {group.items.map(item => {
                const Icon = item.icon;
                const active = pathname.startsWith(item.href);
                const showBadge = "showPending" in item && item.showPending && pendingCount > 0;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors",
                      collapsed && "lg:justify-center lg:px-0",
                      active
                        ? "bg-[#FDF2F4] text-[#B8142C] font-semibold"
                        : "text-[#5C6672] hover:bg-[#ECEFF3] hover:text-[#14191F] font-medium"
                    )}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-[#B8142C]"
                      />
                    )}
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-[#B8142C]" : "text-[#5C6672]"
                      )}
                    />
                    <span className={cn("flex-1 truncate", collapsed && "lg:hidden")}>
                      {item.label}
                    </span>
                    {showBadge && (
                      <span
                        className={cn(
                          "rounded bg-[#B8142C] px-1.5 py-0.5 text-[11px] font-semibold text-white tabular-nums",
                          collapsed && "lg:absolute lg:right-1 lg:top-1 lg:h-2 lg:w-2 lg:p-0 lg:text-[0px]"
                        )}
                      >
                        {pendingCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Student Portal + Account + Collapse */}
        <div className="shrink-0 border-t border-[#E2E6EC] bg-white p-2.5 space-y-2">
          {!collapsed && userEmail && (
            <div className="px-2 py-0.5">
              <p className="text-[11px] text-[#5C6672]">Tài khoản</p>
              <p className="truncate text-xs font-medium text-[#14191F]" title={userEmail}>
                {userEmail}
              </p>
            </div>
          )}

          <div className={cn("flex items-center gap-1.5", collapsed && "lg:flex-col")}>
            <Link
              href="/"
              target="_blank"
              title="Mở Cổng Sinh viên"
              className={cn(
                "flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md border border-[#CBD2DC] bg-white px-2 text-xs font-medium text-[#14191F] hover:border-[#14191F] transition-colors whitespace-nowrap",
                collapsed && "lg:w-full lg:flex-none lg:px-0"
              )}
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span className={cn(collapsed && "lg:hidden")}>Cổng Sinh viên</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Đăng xuất"
              aria-label="Đăng xuất tài khoản"
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#CBD2DC] text-[#5C6672] hover:border-[#B8142C] hover:text-[#B8142C] transition-colors",
                collapsed && "lg:w-full"
              )}
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#CBD2DC] bg-white px-4 lg:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Mở menu quản lý"
              className="rounded-md border border-[#CBD2DC] p-2 text-[#14191F] hover:bg-[#F4F5F7] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
              title={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
              className="hidden h-8 w-8 items-center justify-center rounded-md border border-[#E2E6EC] text-[#5C6672] hover:border-[#14191F] hover:text-[#14191F] transition-colors lg:inline-flex"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
            <h1 className="font-display text-lg font-bold tracking-tight text-[#14191F] truncate">
              {currentNav?.label ?? "Tổng quan"}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {pendingCount > 0 && (
              <Link
                href="/admin/registrations"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#FDBA74] bg-[#FFF7ED] px-3 text-xs font-semibold text-[#9A3412] hover:bg-[#9A3412] hover:text-white transition-colors tabular-nums"
              >
                <span>{pendingCount} đơn chờ duyệt</span>
              </Link>
            )}
          </div>
        </header>

        {sessionWarning && (
          <div className="border-b border-[#FDBA74] bg-[#FFF7ED] px-4 py-2 text-xs font-medium text-[#9A3412] lg:px-6">
            Phiên đăng nhập sắp hết hạn. Lưu thay đổi hiện tại và đăng nhập lại trước khi tiếp tục thao tác.
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-5">
          {children}
        </main>
      </div>
    </div>
  );
}
