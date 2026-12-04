import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { createSampleDocxBuffer } from "@/lib/contract-templates";

export async function GET() {
  const { unauthorizedResponse } = await requireAdmin();
  if (unauthorizedResponse) return unauthorizedResponse;

  const buffer = createSampleDocxBuffer();
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": 'attachment; filename="Mau_Hop_Dong_KTX_HANU.docx"',
    },
  });
}
