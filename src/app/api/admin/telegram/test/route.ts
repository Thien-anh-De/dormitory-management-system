import { NextResponse } from "next/server";
import { sendTelegramHtmlMessage } from "@/lib/telegram";

export async function POST() {
  const nowStr = new Date().toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const result = await sendTelegramHtmlMessage(
    `<b>Kiểm tra kết nối Telegram — KTX HANU</b>\n\nHệ thống thông báo đơn đăng ký mới đã hoạt động (${nowStr}).`
  );

  if (result.skippedReason) {
    return NextResponse.json(
      {
        success: false,
        error: result.skippedReason,
        message: "Chưa cấu hình đầy đủ TELEGRAM_BOT_TOKEN hoặc TELEGRAM_CHAT_ID trên máy chủ.",
      },
      { status: 400 }
    );
  }

  return NextResponse.json({
    success: result.sent > 0,
    sent: result.sent,
    failed: result.failed,
  });
}
