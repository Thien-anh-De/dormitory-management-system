"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const { error } = await createClient().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setErrorMsg("Email hoặc mật khẩu chưa đúng. Kiểm tra lại và thử đăng nhập lại.");
        return;
      }
      router.push("/admin/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("Không thể kết nối máy chủ xác thực. Kiểm tra kết nối mạng.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#14191F]">
      {/* Simple top bar */}
      <header className="border-b border-[#E2E6EC] bg-white px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#B8142C] font-display text-xs font-bold text-white">
              HN
            </span>
            <span className="font-display text-base font-bold text-[#14191F]">
              Ký túc xá HANU
            </span>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C6672] hover:text-[#14191F] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Về cổng sinh viên</span>
          </Link>
        </div>
      </header>

      {/* Centered Architectural Login Card */}
      <main className="flex flex-1 items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md border border-[#CBD2DC] bg-white p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#14191F]">
              Đăng nhập hệ thống quản lý
            </h1>
            <p className="mt-1.5 text-sm text-[#5C6672]">
              Dành cho cán bộ Ban Quản lý Ký túc xá Trường Đại học Hà Nội.
            </p>
          </div>

          {errorMsg && (
            <div className="border border-[#B8142C]/30 bg-[#FDF2F4] px-4 py-3 text-sm font-medium text-[#B8142C]">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="mb-1.5 block text-sm font-medium text-[#14191F]">
                Email cán bộ
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@hanu.edu.vn"
                className="min-h-[44px] w-full rounded-md border border-[#CBD2DC] bg-white px-3.5 text-sm text-[#14191F] focus:border-[#B8142C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="mb-1.5 block text-sm font-medium text-[#14191F]">
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="min-h-[44px] w-full rounded-md border border-[#CBD2DC] bg-white pl-3.5 pr-11 text-sm text-[#14191F] focus:border-[#B8142C] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-[#5C6672] hover:text-[#14191F]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-[#B8142C] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#961024] disabled:cursor-not-allowed disabled:bg-[#E2E6EC] disabled:text-[#5C6672]"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              <span>{loading ? "Đang xác thực..." : "Đăng nhập"}</span>
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
