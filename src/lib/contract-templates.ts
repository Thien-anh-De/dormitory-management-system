import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";

export {
  CONTRACT_PLACEHOLDERS,
  DEFAULT_HANU_CONTRACT_HTML,
  buildContractVariables,
  renderContractHtml,
  type ContractDataInput,
  type ContractPlaceholder,
} from "./contract-render-client";

/**
 * Fills a .docx template (stored as base64) while preserving 100% of Word styles/tables.
 * Automatically handles both {{key}} and {key} syntax.
 */
export function renderContractDocxBuffer(docxBase64: string, vars: Record<string, string>): Buffer {
  const binary = Buffer.from(docxBase64, "base64");
  const zip = new PizZip(binary);

  const docXml = zip.file("word/document.xml")?.asText() ?? "";
  const usesDoubleBraces = /\{\{[^{}]+\}\}/.test(docXml);

  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    delimiters: usesDoubleBraces ? { start: "{{", end: "}}" } : { start: "{", end: "}" },
    nullGetter: () => "",
  });

  doc.render(vars);

  return doc.getZip().generate({
    type: "nodebuffer",
    compression: "DEFLATE",
  });
}

function xmlEscape(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function docxParagraph(
  text: string,
  opts?: { bold?: boolean; italic?: boolean; center?: boolean; sizeHalfPt?: number }
): string {
  const jc = opts?.center ? `<w:jc w:val="center"/>` : "";
  const b = opts?.bold ? `<w:b/>` : "";
  const i = opts?.italic ? `<w:i/>` : "";
  const sz = opts?.sizeHalfPt
    ? `<w:sz w:val="${opts.sizeHalfPt}"/><w:szCs w:val="${opts.sizeHalfPt}"/>`
    : `<w:sz w:val="26"/><w:szCs w:val="26"/>`;
  return `<w:p><w:pPr>${jc}<w:spacing w:after="100" w:line="280" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${b}${i}${sz}</w:rPr><w:t xml:space="preserve">${xmlEscape(text)}</w:t></w:r></w:p>`;
}

export function createSampleDocxBuffer(): Buffer {
  const zip = new PizZip();

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
  );

  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );

  const paragraphs = [
    docxParagraph("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", { bold: true, center: true, sizeHalfPt: 24 }),
    docxParagraph("Độc lập - Tự do - Hạnh phúc", { bold: true, center: true, sizeHalfPt: 26 }),
    docxParagraph("Hà Nội, ngày {ngay_hien_tai} tháng {thang_hien_tai} năm {nam_hien_tai}", { italic: true, center: true, sizeHalfPt: 24 }),
    docxParagraph("", {}),
    docxParagraph("HỢP ĐỒNG NỘI TRÚ KÝ TÚC XÁ TRƯỜNG ĐẠI HỌC HÀ NỘI", { bold: true, center: true, sizeHalfPt: 30 }),
    docxParagraph("Số: {so_hop_dong}", { italic: true, center: true, sizeHalfPt: 24 }),
    docxParagraph("", {}),
    docxParagraph("BÊN A: BAN QUẢN LÝ KÝ TÚC XÁ TRƯỜNG ĐẠI HỌC HÀ NỘI", { bold: true }),
    docxParagraph("Địa chỉ: Km9 Đường Nguyễn Trãi, Nam Từ Liêm, Hà Nội."),
    docxParagraph("", {}),
    docxParagraph("BÊN B (SINH VIÊN NỘI TRÚ):", { bold: true }),
    docxParagraph("Họ và tên: {ho_ten}   |   Mã sinh viên: {mssv}"),
    docxParagraph("Ngày sinh: {ngay_sinh}   |   Giới tính: {gioi_tinh}"),
    docxParagraph("Khoa / Lớp: {khoa} - {lop}   |   Điện thoại: {sdt}"),
    docxParagraph("Số CCCD: {cccd}   |   Quê quán: {que_quan}"),
    docxParagraph("", {}),
    docxParagraph("Điều 1. Chỗ ở và thời hạn hợp đồng", { bold: true }),
    docxParagraph("1. Phòng ở: Phòng {phong} - Tầng {tang} - Tòa nhà {toa_nha} ({ma_toa_nha})."),
    docxParagraph("2. Đợt đăng ký: {dot_dang_ky}."),
    docxParagraph("3. Thời hạn: Từ ngày {ngay_bat_dau} đến hết ngày {ngay_ket_thuc}."),
    docxParagraph("", {}),
    docxParagraph("Điều 2. Lệ phí và đặt cọc", { bold: true }),
    docxParagraph("1. Tiền phòng hàng tháng: {gia_phong}."),
    docxParagraph("2. Tiền đặt cọc tài sản: {tien_coc}."),
    docxParagraph("", {}),
    docxParagraph("Điều 3. Cam kết thực hiện", { bold: true }),
    docxParagraph("Sinh viên cam kết chấp hành nghiêm Nội quy Ký túc xá Trường Đại học Hà Nội, bảo quản tài sản chung và nộp phí đúng hạn."),
    docxParagraph("Ghi chú: {ghi_chu}"),
    docxParagraph("", {}),
    docxParagraph("ĐẠI DIỆN BÊN A                                                        BÊN B (SINH VIÊN)", { bold: true }),
    docxParagraph("(Ký, ghi rõ họ tên)                                                   (Ký và ghi rõ họ tên)", { italic: true }),
  ].join("");

  zip.file(
    "word/document.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphs}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1417"/>
    </w:sectPr>
  </w:body>
</w:document>`
  );

  return zip.generate({ type: "nodebuffer", compression: "DEFLATE" });
}
