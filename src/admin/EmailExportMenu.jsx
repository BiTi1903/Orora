import { useState } from "react";
import MoreMenu from "./MoreMenu";
import { orderRequest } from "./order-api";
import { newsletterRequest } from "./newsletter-api";

// Nút "Xuất Excel" trên đầu khu Email (thay cho tab "Xuất file" riêng): chọn danh sách là tải ngay.
// Danh sách khách (người đăng ký + người đặt hàng) xuất ở trang Khách hàng.
const KINDS = [
  ["sent", "Thư gửi người nhận tin"],
  ["orders", "Thư đơn hàng đã gửi"],
];

export default function EmailExportMenu({ onNotice }) {
  const [busy, setBusy] = useState("");
  const exportKind = async (kind) => {
    if (busy) return;
    setBusy(kind); onNotice?.(null);
    try {
      const { buildEmailExport, excelCells } = await import("./email-export");
      const result = await buildEmailExport(kind, { request: newsletterRequest, orderRequest });
      if (!result.rows.length) { onNotice?.({ text: "Không có dữ liệu để xuất." }); return; }
      const { default: writeXlsxFile } = await import("write-excel-file/browser");
      await writeXlsxFile(excelCells(result), { columns: result.headers.map((header) => ({ width: header === "Nội dung" ? 70 : 28 })) }).toFile(`ORORA-${result.name}-${new Date().toISOString().slice(0, 10)}.xlsx`);
      onNotice?.({ text: `Đã xuất ${result.rows.length} dòng ra Excel.` });
    } catch (error) {
      onNotice?.({ error: true, text: error.message || "Chưa xuất được dữ liệu. Vui lòng thử lại." });
    } finally { setBusy(""); }
  };
  return <MoreMenu label="Xuất Excel" className="email-export-menu" trigger={busy ? "Đang xuất…" : "Xuất Excel ▾"} disabled={Boolean(busy)}>
    <p className="admin-more-note">Tải toàn bộ danh sách (gồm cả trang chưa hiện) dạng .xlsx. File chứa thông tin khách hàng, cần giữ bảo mật.</p>
    {KINDS.map(([kind, label]) => <button key={kind} type="button" role="menuitem" disabled={Boolean(busy)} onClick={() => exportKind(kind)}>{label}</button>)}
  </MoreMenu>;
}
