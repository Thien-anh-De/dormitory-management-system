"use client";

import { useEffect, useState } from "react";
import { Check, Copy, MessageCircle, Phone } from "lucide-react";

export const HOTLINE_CONTACT = {
  name: "Mr. Quang Kiệm",
  displayPhone: "0984 078 193",
  rawPhone: "0984078193",
  telHref: "tel:0984078193",
  zaloHref: "https://zalo.me/0984078193",
};

function useCopyPhone() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(HOTLINE_CONTACT.rawPhone);
      setCopied(true);
    } catch {
      const input = document.createElement("input");
      input.value = HOTLINE_CONTACT.rawPhone;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
    }
  };

  return { copied, handleCopy };
}

export function HotlineTopBarItem() {
  const { copied, handleCopy } = useCopyPhone();

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-white/95 normal-case tracking-normal">
      <a
        href={HOTLINE_CONTACT.telHref}
        className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 hover:bg-white/25 transition"
      >
        <Phone className="h-3.5 w-3.5 shrink-0" />
        <span>
          Hotline: <strong className="font-bold">{HOTLINE_CONTACT.name}</strong> —{" "}
          <span className="font-mono font-bold tabular-nums">{HOTLINE_CONTACT.displayPhone}</span>
        </span>
      </a>
      <a
        href={HOTLINE_CONTACT.zaloHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-6 items-center gap-1 rounded-full bg-[#0068FF] px-2.5 text-[11px] font-bold text-white shadow-xs hover:bg-[#0052CC] transition"
      >
        <MessageCircle className="h-3 w-3 shrink-0" />
        <span>Zalo</span>
      </a>
      <button
        type="button"
        onClick={handleCopy}
        title="Sao chép số điện thoại"
        aria-label="Sao chép số hotline"
        className="inline-flex h-6 items-center gap-1 rounded-full bg-white/15 px-2 text-[11px] font-bold text-white hover:bg-white/25 transition"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3" />
            <span className="hidden sm:inline">Đã copy</span>
          </>
        ) : (
          <Copy className="h-3 w-3" />
        )}
      </button>
    </div>
  );
}

export function HotlineFloatingPill() {
  const { copied, handleCopy } = useCopyPhone();

  return (
    <div className="fixed bottom-4 right-3 sm:bottom-5 sm:right-6 z-40 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 p-1.5 shadow-lg shadow-slate-900/10 backdrop-blur-md">
      <div className="hidden md:flex flex-col pl-2.5 pr-1.5 leading-tight">
        <span className="text-[11px] font-semibold text-slate-500">
          Hotline · {HOTLINE_CONTACT.name}
        </span>
        <span className="font-mono text-xs font-extrabold text-slate-900 tabular-nums">
          {HOTLINE_CONTACT.displayPhone}
        </span>
      </div>

      <a
        href={HOTLINE_CONTACT.telHref}
        aria-label={`Gọi ngay ${HOTLINE_CONTACT.name} ${HOTLINE_CONTACT.displayPhone}`}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#c8102e] px-3 sm:px-3.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#a50d26] transition"
      >
        <Phone className="h-3.5 w-3.5 shrink-0" />
        <span>Gọi ngay</span>
      </a>

      <a
        href={HOTLINE_CONTACT.zaloHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Nhắn Zalo ${HOTLINE_CONTACT.name}`}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0068FF] px-3 sm:px-3.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#0052CC] transition"
      >
        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
        <span>Zalo</span>
      </a>

      <button
        type="button"
        onClick={handleCopy}
        title={`Sao chép SĐT ${HOTLINE_CONTACT.displayPhone}`}
        aria-label="Sao chép số hotline"
        className="inline-flex h-9 w-9 sm:w-auto sm:px-2.5 items-center justify-center gap-1 rounded-full border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span className="hidden sm:inline text-emerald-700">Đã copy</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden lg:inline">Copy</span>
          </>
        )}
      </button>
    </div>
  );
}

export function HotlineFooterItem() {
  const { copied, handleCopy } = useCopyPhone();

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span>Hotline hỗ trợ:</span>
      <a
        href={HOTLINE_CONTACT.telHref}
        className="inline-flex items-center gap-1 font-bold text-slate-900 hover:text-[#c8102e] transition"
      >
        <Phone className="h-3.5 w-3.5 text-[#c8102e]" />
        <span>
          {HOTLINE_CONTACT.name} —{" "}
          <span className="font-mono tabular-nums">{HOTLINE_CONTACT.displayPhone}</span>
        </span>
      </a>
      <a
        href={HOTLINE_CONTACT.zaloHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 rounded-md bg-[#0068FF]/10 px-2 py-0.5 text-xs font-bold text-[#0068FF] hover:bg-[#0068FF]/15 transition"
      >
        <MessageCircle className="h-3 w-3" />
        <span>Zalo</span>
      </a>
      <button
        type="button"
        onClick={handleCopy}
        title="Sao chép số điện thoại"
        aria-label="Sao chép số hotline"
        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3 text-emerald-600" />
            <span className="text-emerald-700">Đã copy</span>
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            <span>Copy</span>
          </>
        )}
      </button>
    </span>
  );
}
