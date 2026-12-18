import SlipPrinter from "./SlipPrinter";
import { useCallback, useEffect, useState } from "react";
import useDraftGuard from "../hooks/useDraftGuard";
import { SloganTypographyEditor } from "./ProductSloganDesign";
import { PackingSlip } from "./PackingSlip";
import { getPackingSlipSettings, savePackingSlipSettings } from "./packing-slip-api";
import { PACKING_SLIP_PAPERS, normalizePackingSlip } from "../lib/packing-slip";

// Đơn mẫu cho khung xem trước (không phải đơn thật).
const SAMPLE_ORDER = {
  id: "sample", code: "OW_MAU01", createdAt: Date.UTC(2026, 11, 4, 3, 30),
  customer: { name: "Nguyễn Văn A", phone: "0900 000 000", address: "Số 1 Đường Mẫu, Phường Mẫu, Thành phố Hồ Chí Minh", note: "Gọi trước khi giao" },
  items: [{ name: "Gel dưỡng ẩm", variantLabel: "50 ml", quantity: 1, priceText: "250000" }, { name: "Sữa rửa mặt", quantity: 2, priceText: "180000" }],
  subtotal: 610000, discount: 0, shippingFee: 30000, totalAmount: 640000, paymentMethod: "cod", paymentStatus: "unpaid",
  trackingCode: "GHN123456", gift: { wrap: true, message: "Chúc mừng sinh nhật!" }, internalNote: "Khách quen",
};
const TEXT_FIELDS = [
  ["title", "Tiêu đề phiếu", 80, "Để trống nếu không muốn in tiêu đề."],
  ["senderName", "Tên người gửi", 120, ""],
  ["senderPhone", "SĐT người gửi", 40, ""],
  ["senderAddress", "Địa chỉ người gửi / kho", 300, ""],
  ["footer", "Lời nhắn cuối phiếu", 500, "Ví dụ: lời cảm ơn, hướng dẫn liên hệ khi cần đổi hàng."],
];
const FLAGS = [
  ["showPrices", "In giá sản phẩm và tổng tiền"],
  ["showCustomerNote", "In ghi chú của khách"],
  ["showGift", "In gói quà / lời nhắn thiệp"],
  ["showInternalNote", "In ghi chú nội bộ (chỉ nên bật khi phiếu không đưa cho khách)"],
];

export default function PackingSlipSettings() {
  const [sample, setSample] = useState(null);
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState(null);
  const closeSample = useCallback(failed => {
    setSample(null);
    if (failed) setNotice({error: true, text: "Kiểm tra máy in và quyền in của trình duyệt."});
  }, []);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let alive = true;
    getPackingSlipSettings()
      .then((value) => { if (alive) { setSaved(value); setForm(value); setNotice(null); } })
      .catch(() => { if (alive) setNotice({ error: true, text: "Không tải được cài đặt phiếu giao hàng. Hãy bấm Tải lại." }); });
    return () => { alive = false; };
  }, [version]);
  const dirty = Boolean(form && saved) && JSON.stringify(normalizePackingSlip(form)) !== JSON.stringify(saved);
  useDraftGuard(form, { enabled: Boolean(form), busy, dirty });
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const save = async () => {
    setBusy(true); setNotice(null);
    try { const clean = await savePackingSlipSettings(form); setSaved(clean); setForm(clean); setNotice({ text: "Đã lưu cài đặt phiếu giao hàng." }); }
    catch (error) { setNotice({ error: true, text: error.message || "Chưa lưu được cài đặt phiếu giao hàng." }); }
    finally { setBusy(false); }
  };
  const header = <div className="admin-top"><div><h1>Phiếu giao hàng</h1><p className="admin-muted">Nội dung và kiểu chữ của phiếu in từ trang Đơn hàng (chọn đơn rồi bấm In phiếu giao hàng). Thông tin ở đây chỉ admin xem được.</p></div></div>;
  if (!form) return <section className="packing-slip-settings">{header}{notice ? <p role="status" className="admin-error">{notice.text} <button type="button" className="admin-btn" onClick={() => setVersion((value) => value + 1)}>Tải lại</button></p> : <p className="admin-muted">Đang tải cài đặt phiếu giao hàng…</p>}</section>;
  const preview = normalizePackingSlip(form);
  return <section className="packing-slip-settings" aria-busy={busy}>
    {header}
    <div className="packing-slip-settings-grid">
      <div className="packing-slip-settings-form">
        <div className="admin-card admin-form">
          <h2>Nội dung phiếu</h2>
          {TEXT_FIELDS.map(([key, label, limit, hint]) => <div className="admin-field" key={key}>
            <label htmlFor={`packing-slip-${key}`}>{label}</label>
            {key === "senderAddress" || key === "footer"
              ? <textarea id={`packing-slip-${key}`} rows={key === "footer" ? 3 : 2} maxLength={limit} value={form[key]} onChange={(event) => set(key, event.target.value)} />
              : <input id={`packing-slip-${key}`} maxLength={limit} value={form[key]} onChange={(event) => set(key, event.target.value)} />}
            {hint && <small className="admin-muted">{hint}</small>}
          </div>)}
          <div className="admin-field">
            <label htmlFor="packing-slip-paper">Khổ giấy</label>
            <select id="packing-slip-paper" value={form.paper} onChange={(event) => set("paper", event.target.value)}>{PACKING_SLIP_PAPERS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
          </div>
          {FLAGS.map(([key, label]) => <label className="admin-check" key={key}><input type="checkbox" checked={form[key]} onChange={(event) => set(key, event.target.checked)} />{label}</label>)}
        </div>
        <details className="admin-card admin-form slip-typography">
          <summary>Kiểu chữ và màu sắc</summary>
          <SloganTypographyEditor print title="Tiêu đề phiếu" value={form.titleStyle} onChange={(patch) => set("titleStyle", { ...form.titleStyle, ...patch })} />
          <SloganTypographyEditor print body title="Chữ trong phiếu" value={form.bodyStyle} onChange={(patch) => set("bodyStyle", { ...form.bodyStyle, ...patch })} />
        </details>
        {notice && <p role="status" className={notice.error ? "admin-error" : "admin-success"}>{notice.text}</p>}
        <div className="admin-actions slip-save-bar">
          <button className="admin-btn" type="button" onClick={e => e.currentTarget.closest(".packing-slip-settings").querySelector(".packing-slip-preview").scrollIntoView({block:"start"})}>Xem mẫu</button>
          <button type="button" className="admin-btn primary" disabled={busy || !dirty} onClick={save}>{busy ? "Đang lưu…" : "Lưu phiếu giao hàng"}</button>
          <button type="button" className="admin-btn" disabled={busy || !dirty} onClick={() => setForm(saved)}>Bỏ thay đổi</button>
        </div>
      </div>
      <div className="admin-card packing-slip-preview" aria-label="Xem trước phiếu giao hàng" role="region">
        <h2>Xem trước <small className="admin-muted">(đơn mẫu)</small></h2>
        <button type="button" className="admin-btn" disabled={!!sample} onClick={() => setSample({orders:[SAMPLE_ORDER], settings:preview})}>In thử phiếu mẫu</button>
        {sample && <SlipPrinter job={sample} onFinish={closeSample} />}
        <div className="packing-slip-paper" data-paper={preview.paper}><PackingSlip order={SAMPLE_ORDER} settings={preview} /></div>
      </div>
    </div>
  </section>;
}
