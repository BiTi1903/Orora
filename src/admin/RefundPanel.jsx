import { useState } from "react";
import { formatVnd } from "../lib/commerce";
import { REFUND_METHODS } from "../lib/order-summary";
import { mailActorLabel } from "../lib/mail-templates";
import { useConfirm } from "./confirm-context";

const date = (value) => (value ? new Date(value).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "—");

// Hoàn tiền một phần hoặc toàn bộ cho đơn đã thanh toán; mọi lần hoàn được lưu lại kèm ghi chú.
export default function RefundPanel({ order, busy, onRefund }) {
  const confirm = useConfirm();
  const refunds = Array.isArray(order.refunds) ? order.refunds : [];
  const total = Number.isSafeInteger(order.totalAmount) ? order.totalAmount : null;
  const refunded = Number.isSafeInteger(order.refundedAmount) ? order.refundedAmount : 0;
  const remaining = total == null ? 0 : Math.max(0, total - refunded);
  const canRefund = order.paymentStatus === "paid" && remaining > 0;
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(null);
  const start = () => {
    setForm({ requestId: crypto.randomUUID(), amount: String(remaining), method: order.payos?.reference ? "payos" : order.paymentMethod === "cod" ? "cash" : "bank_transfer", reference: "", note: "", notifyCustomer: Boolean(order.customer?.email) });
    setOpen(true);
  };
  const set = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value }));
  // Chỉ nhận số nguyên đồng, cho phép dấu chấm/khoảng trắng ngăn cách hàng nghìn (vd. 500.000). Không đoán phần thập phân.
  const rawAmount = String(form?.amount || "").trim();
  const wellFormed = /^\d+$|^\d{1,3}([.\s]\d{3})+$/.test(rawAmount);
  const amount = wellFormed ? Number(rawAmount.replace(/\D/g, "")) : NaN;
  const invalid = !form || !Number.isSafeInteger(amount) || amount <= 0 || amount > remaining;
  const submit = async (event) => {
    event.preventDefault();
    if (invalid) return;
    const full = amount === remaining;
    if (!await confirm(`Ghi nhận đã hoàn ${formatVnd(amount)} cho đơn ${order.code}${full ? " (hoàn đủ — đơn chuyển sang Đã hoàn tiền)" : ""}? Hãy chuyển tiền cho khách trước hoặc ngay sau khi ghi nhận. Thao tác này không tự chuyển tiền.`, { title: "Xác nhận hoàn tiền", confirmLabel: "Ghi nhận hoàn tiền", danger: true })) return;
    const ok = await onRefund({ ...form, amount });
    if (ok) { setOpen(false); setForm(null); }
  };

  if (order.paymentStatus === "paid" && total == null && !refunds.length) return <div className="refund-panel"><div className="refund-panel-head"><strong>Hoàn tiền</strong></div><p className="admin-muted">Đơn chưa có tổng tiền (vd. phí giao hàng chưa báo). Cập nhật tổng tiền đơn trước khi ghi nhận hoàn tiền.</p></div>;
  if (!canRefund && !refunds.length) return null;
  return (
    <div className="refund-panel">
      <div className="refund-panel-head">
        <strong>Hoàn tiền</strong>
        {refunded > 0 && <span className="admin-muted">Đã hoàn {formatVnd(refunded)}{total != null ? ` / ${formatVnd(total)}` : ""}</span>}
      </div>
      {refunds.length > 0 && (
        <ol className="refund-history">
          {refunds.map((item) => (
            <li key={item.id}>
              <span><strong>{formatVnd(item.amount)}</strong> · {REFUND_METHODS[item.method] || item.method}{item.reference ? ` · Mã GD ${item.reference}` : ""}</span>
              <small className="admin-muted">{date(item.at)} · {mailActorLabel(item)}</small>
              {item.note && <small>{item.note}</small>}
            </li>
          ))}
        </ol>
      )}
      {canRefund && !open && <button type="button" className="admin-btn" disabled={busy} onClick={start}>Hoàn tiền…</button>}
      {canRefund && open && form && (
        <form className="refund-form" onSubmit={submit}>
          <label className="admin-field">Số tiền hoàn (tối đa {formatVnd(remaining)})
            <input inputMode="numeric" value={form.amount} onChange={set("amount")} aria-invalid={invalid} />
            {amount > 0 && <small className="admin-muted">= {formatVnd(amount)}{amount === remaining ? " · hoàn đủ" : " · hoàn một phần"}</small>}
          </label>
          <label className="admin-field">Cách hoàn
            <select value={form.method} onChange={set("method")}>
              {Object.entries(REFUND_METHODS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label className="admin-field">Mã giao dịch (nếu có)
            <input value={form.reference} maxLength={120} onChange={set("reference")} placeholder="VD: FT2612..." />
          </label>
          <label className="admin-field">Ghi chú lý do
            <textarea value={form.note} maxLength={500} rows={2} onChange={set("note")} placeholder="VD: Khách trả 1 sản phẩm lỗi vỏ hộp" />
          </label>
          {order.customer?.email && <label className="admin-check"><input type="checkbox" checked={form.notifyCustomer} onChange={set("notifyCustomer")} />Gửi email thông báo hoàn tiền cho khách</label>}
          {invalid && form.amount !== "" && <p className="admin-error" role="alert">{wellFormed ? `Số tiền phải lớn hơn 0 và không vượt ${formatVnd(remaining)}.` : "Nhập số tiền nguyên (đồng), vd. 500000 hoặc 500.000 — không dùng phần thập phân."}</p>}
          <div className="admin-actions">
            <button type="submit" className="admin-btn danger" disabled={busy || invalid}>Ghi nhận hoàn tiền</button>
            <button type="button" className="admin-btn" disabled={busy} onClick={() => { setOpen(false); setForm(null); }}>Hủy</button>
          </div>
        </form>
      )}
    </div>
  );
}
