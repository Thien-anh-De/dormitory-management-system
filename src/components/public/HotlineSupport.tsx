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

/** Compact header support link (never floats over CTAs) */
export function HotlineHeaderItem() {
  return (
    <div className="hidden md:flex items-center gap-3 text-sm text-[#5C6672]">
      <a
        href={HOTLINE_CONTACT.telHref}
        className="inline-flex items-center gap-1.5 font-medium text-[#14191F] hover:text-[#B8142C] transition-colors"
      >
        <Phone className="h-4 w-4 text-[#B8142C]" />
        <span className="tabular-nums">{HOTLINE_CONTACT.displayPhone}</span>
      </a>
      <a
        href={HOTLINE_CONTACT.zaloHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-sm font-medium text-[#5C6672] hover:text-[#14191F] transition-colors"
      >
        <MessageCircle className="h-4 w-4" />
        <span>Zalo</span>
      </a>
    </div>
  );
}

/** Footer support block with copyable phone and Zalo */
export function HotlineFooterItem() {
  const { copied, handleCopy } = useCopyPhone();

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#5C6672]">
      <a
        href={HOTLINE_CONTACT.telHref}
        className="inline-flex items-center gap-1.5 font-medium text-[#14191F] hover:text-[#B8142C] transition-colors"
      >
        <Phone className="h-4 w-4 text-[#B8142C]" />
        <span>
          Hỗ trợ: {HOTLINE_CONTACT.name} —{" "}
          <span className="tabular-nums font-semibold">{HOTLINE_CONTACT.displayPhone}</span>
        </span>
      </a>
      <a
        href={HOTLINE_CONTACT.zaloHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-medium text-[#14191F] underline underline-offset-4 decoration-[#CBD2DC] hover:decoration-[#14191F]"
      >
        <MessageCircle className="h-4 w-4" />
        <span>Nhắn Zalo</span>
      </a>
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Sao chép số điện thoại hỗ trợ"
        className="inline-flex items-center gap-1 text-sm font-medium text-[#5C6672] hover:text-[#14191F] transition-colors"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[#166534]" />
            <span className="text-[#166534]">Đã sao chép</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            <span>Sao chép số</span>
          </>
        )}
      </button>
    </div>
  );
}
