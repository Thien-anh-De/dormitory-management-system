export interface ContractPlaceholder {
  key: string;
  label: string;
  example: string;
}

export const CONTRACT_PLACEHOLDERS: ContractPlaceholder[] = [
  { key: "so_hop_dong", label: "Số hợp đồng", example: "HD-KTX-2026-0001" },
  { key: "ho_ten", label: "Họ và tên sinh viên", example: "Nguyễn Văn A" },
  { key: "mssv", label: "Mã số sinh viên", example: "2201040001" },
  { key: "gioi_tinh", label: "Giới tính", example: "Nam" },
  { key: "ngay_sinh", label: "Ngày sinh", example: "15/08/2004" },
  { key: "phong", label: "Mã phòng", example: "D3-201" },
  { key: "toa_nha", label: "Tên tòa nhà", example: "Nhà D3" },
  { key: "ma_toa_nha", label: "Mã tòa nhà", example: "D3" },
  { key: "tang", label: "Tầng", example: "2" },
  { key: "gia_phong", label: "Tiền phòng / tháng", example: "500.000 VNĐ" },
  { key: "tien_coc", label: "Tiền đặt cọc", example: "500.000 VNĐ" },
  { key: "ngay_bat_dau", label: "Ngày bắt đầu HĐ", example: "01/09/2026" },
  { key: "ngay_ket_thuc", label: "Ngày kết thúc HĐ", example: "30/06/2027" },
  { key: "ngay_ky", label: "Ngày ký HĐ", example: "04/12/2026" },
  { key: "dot_dang_ky", label: "Đợt đăng ký", example: "Học kỳ 1 năm học 2026-2027" },
  { key: "sdt", label: "Số điện thoại (từ form)", example: "0912345678" },
  { key: "cccd", label: "Số CCCD (từ form)", example: "001204012345" },
  { key: "khoa", label: "Khoa / Viện (từ form)", example: "Công nghệ thông tin" },
  { key: "lop", label: "Lớp (từ form)", example: "2C-22" },
  { key: "que_quan", label: "Quê quán / Địa chỉ (từ form)", example: "Hà Nội" },
  { key: "ghi_chu", label: "Ghi chú hợp đồng", example: "" },
  { key: "ngay_hien_tai", label: "Ngày hiện tại", example: "04" },
  { key: "thang_hien_tai", label: "Tháng hiện tại", example: "12" },
  { key: "nam_hien_tai", label: "Năm hiện tại", example: "2026" },
];

export const DEFAULT_HANU_CONTRACT_HTML = `<div style="font-family: 'Times New Roman', Times, serif; font-size: 13pt; line-height: 1.55; color: #000;">
  <table style="width: 100%; border-collapse: collapse; margin-bottom: 14px;">
    <tr>
      <td style="width: 45%; text-align: center; vertical-align: top;">
        <div style="font-size: 11.5pt;">BỘ GIÁO DỤC VÀ ĐÀO TẠO</div>
        <div style="font-size: 12pt; font-weight: bold;">TRƯỜNG ĐẠI HỌC HÀ NỘI</div>
        <div style="font-size: 11.5pt; font-weight: bold;">BAN QUẢN LÝ KÝ TÚC XÁ</div>
        <div style="width: 110px; border-bottom: 1px solid #000; margin: 4px auto 0;"></div>
      </td>
      <td style="width: 55%; text-align: center; vertical-align: top;">
        <div style="font-size: 11.5pt; font-weight: bold;">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
        <div style="font-size: 12.5pt; font-weight: bold;">Độc lập - Tự do - Hạnh phúc</div>
        <div style="width: 160px; border-bottom: 1px solid #000; margin: 4px auto 6px;"></div>
        <div style="font-size: 11.5pt; font-style: italic;">Hà Nội, ngày {ngay_hien_tai} tháng {thang_hien_tai} năm {nam_hien_tai}</div>
      </td>
    </tr>
  </table>

  <div style="text-align: center; margin: 16px 0 14px;">
    <div style="font-size: 15pt; font-weight: bold; text-transform: uppercase;">HỢP ĐỒNG NỘI TRÚ KÝ TÚC XÁ</div>
    <div style="font-size: 12pt; font-style: italic; margin-top: 2px;">Số: {so_hop_dong}</div>
  </div>

  <p style="margin: 6px 0;"><em>Căn cứ Quy chế công tác học sinh, sinh viên nội trú của Bộ Giáo dục và Đào tạo;</em></p>
  <p style="margin: 6px 0;"><em>Căn cứ Nội quy Ký túc xá Trường Đại học Hà Nội và đơn đăng ký nội trú của sinh viên.</em></p>
  <p style="margin: 8px 0;">Hôm nay, ngày {ngay_ky}, tại Ký túc xá Trường Đại học Hà Nội, chúng tôi gồm:</p>

  <p style="margin: 10px 0 4px; font-weight: bold;">BÊN A (BÊN CHO THUÊ CHỖ Ở): BAN QUẢN LÝ KÝ TÚC XÁ TRƯỜNG ĐẠI HỌC HÀ NỘI</p>
  <p style="margin: 3px 0;">- Địa chỉ: Km9 Đường Nguyễn Trãi, Phường Trung Văn, Quận Nam Từ Liêm, TP. Hà Nội.</p>
  <p style="margin: 3px 0;">- Đại diện: Trưởng Ban Quản lý Ký túc xá.</p>

  <p style="margin: 10px 0 4px; font-weight: bold;">BÊN B (SINH VIÊN NỘI TRÚ):</p>
  <table style="width: 100%; border-collapse: collapse; margin-bottom: 8px;">
    <tr>
      <td style="padding: 3px 0; width: 55%;">- Họ và tên: <strong>{ho_ten}</strong></td>
      <td style="padding: 3px 0;">- Mã sinh viên: <strong>{mssv}</strong></td>
    </tr>
    <tr>
      <td style="padding: 3px 0;">- Ngày sinh: {ngay_sinh}</td>
      <td style="padding: 3px 0;">- Giới tính: {gioi_tinh}</td>
    </tr>
    <tr>
      <td style="padding: 3px 0;">- Khoa / Lớp: {khoa} {lop}</td>
      <td style="padding: 3px 0;">- Điện thoại: {sdt}</td>
    </tr>
    <tr>
      <td style="padding: 3px 0;">- Số CCCD: {cccd}</td>
      <td style="padding: 3px 0;">- Quê quán: {que_quan}</td>
    </tr>
  </table>

  <p style="margin: 8px 0;">Hai bên thống nhất ký kết Hợp đồng nội trú Ký túc xá với các điều khoản sau:</p>

  <p style="margin: 8px 0 4px; font-weight: bold;">Điều 1. Thông tin chỗ ở và thời hạn hợp đồng</p>
  <p style="margin: 3px 0;">1. Bên A bố trí cho Bên B chỗ ở tại: Phòng <strong>{phong}</strong> — Tầng <strong>{tang}</strong> — Tòa nhà <strong>{toa_nha}</strong> ({ma_toa_nha}).</p>
  <p style="margin: 3px 0;">2. Đợt đăng ký: {dot_dang_ky}.</p>
  <p style="margin: 3px 0;">3. Thời hạn hợp đồng: Từ ngày <strong>{ngay_bat_dau}</strong> đến hết ngày <strong>{ngay_ket_thuc}</strong>.</p>

  <p style="margin: 8px 0 4px; font-weight: bold;">Điều 2. Lệ phí nội trú và đặt cọc</p>
  <p style="margin: 3px 0;">1. Mức phí nội trú: <strong>{gia_phong}</strong> / tháng (chưa bao gồm tiền điện, nước vượt định mức nếu có).</p>
  <p style="margin: 3px 0;">2. Tiền đặt cọc tài sản/trang thiết bị: <strong>{tien_coc}</strong> (hoàn trả khi thanh lý hợp đồng nếu không làm hư hỏng tài sản).</p>
  <p style="margin: 3px 0;">3. Phương thức thanh toán: Nộp theo quy định của Nhà trường vào đầu mỗi kỳ.</p>

  <p style="margin: 8px 0 4px; font-weight: bold;">Điều 3. Quyền và nghĩa vụ của các bên</p>
  <p style="margin: 3px 0;">1. <strong>Bên A</strong> có trách nhiệm bàn giao chỗ ở, đảm bảo điều kiện sinh hoạt cơ bản, an ninh trật tự và hỗ trợ đăng ký tạm trú theo quy định.</p>
  <p style="margin: 3px 0;">2. <strong>Bên B</strong> có trách nhiệm chấp hành nghiêm Nội quy Ký túc xá, quy định phòng cháy chữa cháy, giữ gìn vệ sinh chung, bảo quản tài sản được bàn giao; không tự ý chuyển nhượng chỗ ở hoặc đưa người lạ vào ở qua đêm.</p>
  <p style="margin: 3px 0;">3. Trường hợp Bên B vi phạm nghiêm trọng nội quy hoặc có nhu cầu chấm dứt hợp đồng trước hạn, hai bên tiến hành lập biên bản thanh lý theo quy định của Nhà trường.</p>

  <p style="margin: 8px 0 4px; font-weight: bold;">Điều 4. Điều khoản thi hành</p>
  <p style="margin: 3px 0;">Hợp đồng có hiệu lực kể từ ngày ký và được lập thành 02 bản có giá trị pháp lý như nhau, mỗi bên giữ 01 bản.</p>
  <p style="margin: 3px 0;"><em>Ghi chú: {ghi_chu}</em></p>

  <table style="width: 100%; border-collapse: collapse; margin-top: 24px;">
    <tr>
      <td style="width: 50%; text-align: center; vertical-align: top;">
        <div style="font-weight: bold;">ĐẠI DIỆN BÊN A</div>
        <div style="font-style: italic; font-size: 11.5pt;">(Ký, ghi rõ họ tên và đóng dấu)</div>
        <div style="height: 80px;"></div>
      </td>
      <td style="width: 50%; text-align: center; vertical-align: top;">
        <div style="font-weight: bold;">BÊN B (SINH VIÊN)</div>
        <div style="font-style: italic; font-size: 11.5pt;">(Ký và ghi rõ họ tên)</div>
        <div style="height: 62px;"></div>
        <div style="font-weight: bold;">{ho_ten}</div>
      </td>
    </tr>
  </table>
</div>`;

function formatDateVN(isoDate?: string | null): string {
  if (!isoDate) return "..../..../......";
  const parts = isoDate.slice(0, 10).split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatMoneyVN(amount?: number | string | null): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return "0 VNĐ";
  return `${num.toLocaleString("vi-VN")} VNĐ`;
}

function pickExtra(extra: Record<string, unknown>, candidates: string[]): string {
  const entries = Object.entries(extra ?? {});
  for (const cand of candidates) {
    const lc = cand.toLowerCase();
    for (const [k, v] of entries) {
      if (k.toLowerCase().includes(lc) && v !== null && v !== undefined && String(v).trim() !== "") {
        return String(v).trim();
      }
    }
  }
  return "........................";
}

export interface ContractDataInput {
  contract_code: string;
  start_date: string;
  end_date: string;
  monthly_fee: number;
  deposit_amount: number;
  signed_at?: string | null;
  notes?: string;
  registration: {
    student_code: string;
    full_name: string;
    gender: "MALE" | "FEMALE";
    dob: string;
    extra_data?: Record<string, unknown>;
    rooms?: {
      room_code?: string;
      floor?: number;
      price?: number;
      buildings?: {
        code?: string;
        name?: string;
      };
    };
    registration_waves?: {
      name?: string;
    };
  };
}

export function buildContractVariables(input: ContractDataInput): Record<string, string> {
  const now = new Date();
  const extra = input.registration.extra_data ?? {};
  const room = input.registration.rooms ?? {};
  const building = room.buildings ?? {};

  const vars: Record<string, string> = {
    so_hop_dong: input.contract_code,
    ho_ten: input.registration.full_name,
    mssv: input.registration.student_code,
    gioi_tinh: input.registration.gender === "MALE" ? "Nam" : "Nữ",
    ngay_sinh: formatDateVN(input.registration.dob),
    phong: room.room_code ?? "",
    toa_nha: building.name ?? "",
    ma_toa_nha: building.code ?? "",
    tang: room.floor !== undefined ? String(room.floor) : "",
    gia_phong: formatMoneyVN(input.monthly_fee ?? room.price ?? 0),
    tien_coc: formatMoneyVN(input.deposit_amount ?? 0),
    ngay_bat_dau: formatDateVN(input.start_date),
    ngay_ket_thuc: formatDateVN(input.end_date),
    ngay_ky: formatDateVN(input.signed_at ?? now.toISOString().slice(0, 10)),
    dot_dang_ky: input.registration.registration_waves?.name ?? "",
    sdt: pickExtra(extra, ["sdt", "phone", "dien_thoai", "điện thoại", "so_dien_thoai"]),
    cccd: pickExtra(extra, ["cccd", "cmnd", "can_cuoc", "căn cước", "id_card"]),
    khoa: pickExtra(extra, ["khoa", "faculty", "nganh", "ngành"]),
    lop: pickExtra(extra, ["lop", "lớp", "class"]),
    que_quan: pickExtra(extra, ["que_quan", "quê", "dia_chi", "địa chỉ", "address"]),
    ghi_chu: input.notes?.trim() || "Không có",
    ngay_hien_tai: String(now.getDate()).padStart(2, "0"),
    thang_hien_tai: String(now.getMonth() + 1).padStart(2, "0"),
    nam_hien_tai: String(now.getFullYear()),
  };

  for (const [k, v] of Object.entries(extra)) {
    if (v !== null && v !== undefined && !(k in vars)) {
      vars[k] = String(v);
    }
  }

  return vars;
}

function escapeHtml(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderContractHtml(templateHtml: string, vars: Record<string, string>): string {
  const source = templateHtml?.trim() ? templateHtml : DEFAULT_HANU_CONTRACT_HTML;
  return source
    .replace(/\{\{\s*([a-zA-Z0-9_À-ỹ-]+)\s*\}\}/g, (_, key: string) =>
      key in vars ? escapeHtml(vars[key]) : `{{${key}}}`
    )
    .replace(/\{\s*([a-zA-Z0-9_À-ỹ-]+)\s*\}/g, (_, key: string) =>
      key in vars ? escapeHtml(vars[key]) : `{${key}}`
    );
}

export function openContractPrintWindow(htmlPages: string[], title = "In Hợp đồng KTX HANU") {
  const win = window.open("", "_blank", "width=900,height=1000");
  if (!win) {
    alert("Trình duyệt đang chặn cửa sổ popup. Vui lòng cho phép popup để in hợp đồng.");
    return;
  }

  const body = htmlPages
    .map(
      (page, idx) =>
        `<div class="print-page" style="${idx < htmlPages.length - 1 ? "page-break-after: always;" : ""}">${page}</div>`
    )
    .join("");

  win.document.write(`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4; margin: 16mm 18mm; }
    body { margin: 0; padding: 0; background: #fff; color: #000; }
    .print-page { max-width: 210mm; margin: 0 auto; }
    table { page-break-inside: avoid; }
    @media screen {
      body { background: #e5e5e5; padding: 24px; }
      .print-page { background: #fff; padding: 20mm 18mm; margin-bottom: 24px; box-shadow: 0 4px 20px rgba(0,0,0,0.15); }
    }
  </style>
</head>
<body>
  ${body}
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 250);
    };
  </script>
</body>
</html>`);
  win.document.close();
}
