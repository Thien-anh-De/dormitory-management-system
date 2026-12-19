import type { Gender } from "./types";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function getAdminRegistrationsUrl(): string | null {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL.trim()}` : "");

  if (!raw || !raw.startsWith("https://")) return null;
  return `${raw.replace(/\/+$/, "")}/admin/registrations`;
}

function parseChatIds(): string[] {
  const raw = process.env.TELEGRAM_CHAT_ID ?? "";
  return raw
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);
}

export interface SendTelegramResult {
  sent: number;
  failed: number;
  skippedReason?: string;
}

export async function sendTelegramHtmlMessage(
  htmlText: string,
  button?: { text: string; url: string } | null
): Promise<SendTelegramResult> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatIds = parseChatIds();

  if (!token) {
    return { sent: 0, failed: 0, skippedReason: "MISSING_BOT_TOKEN" };
  }
  if (chatIds.length === 0) {
    return { sent: 0, failed: 0, skippedReason: "MISSING_CHAT_ID" };
  }

  const endpoint = `https://api.telegram.org/bot${token}/sendMessage`;
  const replyMarkup =
    button && button.url.startsWith("https://")
      ? { inline_keyboard: [[{ text: button.text, url: button.url }]] }
      : undefined;

  const results = await Promise.allSettled(
    chatIds.map(async chatId => {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(6000),
        body: JSON.stringify({
          chat_id: chatId,
          text: htmlText,
          parse_mode: "HTML",
          disable_web_page_preview: true,
          ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
        }),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(`Telegram HTTP ${res.status}: ${errText.slice(0, 120)}`);
      }
    })
  );

  let sent = 0;
  let failed = 0;
  for (const r of results) {
    if (r.status === "fulfilled") sent++;
    else {
      failed++;
      console.error("[telegram] send failed:", r.reason);
    }
  }

  return { sent, failed };
}

export interface NewRegistrationNotificationPayload {
  registrationId?: string;
  studentCode: string;
  fullName: string;
  gender: Gender;
  roomCode?: string;
  preferredBed?: string | null;
  extraSummary?: Array<{ label: string; value: string }>;
}

export async function notifyNewRegistrationTelegram(
  payload: NewRegistrationNotificationPayload
): Promise<SendTelegramResult> {
  const nowStr = new Date().toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const genderLabel = payload.gender === "MALE" ? "Nam" : "Nữ";
  const shortId = payload.registrationId
    ? payload.registrationId.slice(0, 10).toUpperCase()
    : "—";

  const lines = [
    `<b>Đơn đăng ký phòng KTX HANU mới</b>`,
    ``,
    `• <b>Sinh viên:</b> ${escapeHtml(payload.fullName)} (${escapeHtml(payload.studentCode)})`,
    `• <b>Giới tính:</b> ${genderLabel}`,
    `• <b>Phòng:</b> ${escapeHtml(payload.roomCode || "Chưa rõ")}${
      payload.preferredBed ? ` — ${escapeHtml(payload.preferredBed)}` : ""
    }`,
    `• <b>Mã đơn:</b> <code>${escapeHtml(shortId)}</code>`,
    `• <b>Thời gian:</b> ${escapeHtml(nowStr)}`,
  ];

  if (payload.extraSummary && payload.extraSummary.length > 0) {
    for (const item of payload.extraSummary.slice(0, 4)) {
      if (!item.value) continue;
      lines.push(`• <b>${escapeHtml(item.label)}:</b> ${escapeHtml(item.value)}`);
    }
  }

  const adminUrl = getAdminRegistrationsUrl();
  return sendTelegramHtmlMessage(
    lines.join("\n"),
    adminUrl ? { text: "Mở Hộp duyệt đơn", url: adminUrl } : null
  );
}
