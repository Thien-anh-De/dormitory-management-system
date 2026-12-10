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
    <div className="inline-flex flex-wrap items-center gap-1.5 text-xs font-semibold text-white normal-case tracking-normal">
      <a
        href={HOTLINE_CONTACT.telHref}
        className="inline-flex items-center gap-1.5 rounded-[2px] border border-white/30 bg-black/15 px-2.5 py-0.5 hover:bg-black/30 transition"
      >
        <Phone className="h-3 w-3 shrink-0" />
        <span>
          Hotline: <strong className="font-bold">{HOTLINE_CONTACT.name}</strong> —{" "}
          <span className="font-mono font-bold tabular-nums">{HOTLINE_CONTACT.displayPhone}</span>
        </span>
      </a>
      <a
        href={HOTLINE_CONTACT.zaloHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-6 items-center gap-1 rounded-[2px] border border-[#0068FF] bg-[#0068FF] px-2 text-[11px] font-bold text-white hover:bg-[#0052CC] transition"
      >
        <MessageCircle className="h-3 w-3 shrink-0" />
        <span>Zalo</span>
      </a>
      <button
        type="button"
        onClick={handleCopy}
        title="Sao chép số điện thoại"
        aria-label="Sao chép số hotline"
        className="inline-flex h-6 items-center gap-1 rounded-[2px] border border-white/30 bg-black/15 px-2 text-[11px] font-mono font-bold text-white hover:bg-black/30 transition"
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

export function HotlineFooterItem() {
  const { copied, handleCopy } = useCopyPhone();

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#52525b]">Hotline:</span>
      <a
        href={HOTLINE_CONTACT.telHref}
        className="inline-flex items-center gap-1.5 font-bold text-[#111111] hover:text-[#c8102e] transition"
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
        className="inline-flex items-center gap-1 rounded-[2px] border border-[#0068FF] bg-[#0068FF] px-2 py-0.5 text-[11px] font-bold text-white hover:bg-[#0052CC] transition"
      >
        <MessageCircle className="h-3 w-3" />
        <span>Zalo</span>
      </a>
      <button
        type="button"
        onClick={handleCopy}
        title="Sao chép số điện thoại"
        aria-label="Sao chép số hotline"
        className="inline-flex items-center gap-1 rounded-[2px] border border-[#d4d0c8] bg-[#f5f2eb] px-2 py-0.5 font-mono text-[11px] font-bold text-[#111111] hover:border-[#18181b] transition"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3 text-emerald-700" />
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
