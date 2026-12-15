import { toCss } from "../lib/typography";
import { formatVnd } from "../lib/commerce";
import { packingSlipCollect, packingSlipItems } from "../lib/packing-slip";
import "./packing-slip.css";
import { vnDateTime } from "../lib/vn-date";
const date = (value) => vnDateTime(value, "");

const money = (value, empty) => Number.isFinite(value) ? formatVnd(value) : empty;

// Một phiếu giao hàng cho một đơn. Dùng chung cho bản in và khung xem trước trong Cài đặt.
export function PackingSlip({ order, settings }) {
  const items = packingSlipItems(order);
  const collect = packingSlipCollect(order);
  const customer = order.customer || {};
  const gift = order.gift && (order.gift.wrap || order.gift.message) ? order.gift : null;
  return <article className="packing-slip" aria-label={`Phiếu giao hàng ${order.code}`}>
    <div className="packing-slip-body" style={toCss(settings.bodyStyle, { responsive: false })}>
      <header className="packing-slip-head">
        <div className="packing-slip-sender">
          <span className="packing-slip-label">Người gửi</span>
          {settings.senderName && <strong>{settings.senderName}</strong>}
          {settings.senderPhone && <span>ĐT: {settings.senderPhone}</span>}
          {settings.senderAddress && <span className="packing-slip-preserve">{settings.senderAddress}</span>}
        </div>
        <div className="packing-slip-code">
          <strong>{order.code}</strong>
          <span>{date(order.createdAt)}</span>
          {order.trackingCode && <span>Mã vận đơn: <strong>{order.trackingCode}</strong></span>}
        </div>
      </header>
      {settings.title && <h2 className="packing-slip-title" style={toCss(settings.titleStyle, { responsive: false })}>{settings.title}</h2>}
      <section className="packing-slip-to">
        <span className="packing-slip-label">Người nhận</span>
        <p><strong>{customer.name}</strong>{customer.phone && <> · {customer.phone}</>}</p>
        {customer.address && <p className="packing-slip-preserve">{customer.address}</p>}
      </section>
      {settings.paper === "label" && <p className="packing-slip-collect"><strong>{order.code} · {collect.text}</strong></p>}
      <table className="packing-slip-items">
        <thead><tr><th scope="col">Sản phẩm</th><th scope="col">SL</th>{settings.showPrices && <th scope="col">Đơn giá</th>}</tr></thead>
        <tbody>{items.map((item, index) => <tr key={index}><td>{item.name}</td><td>{item.quantity}</td>{settings.showPrices && <td>{item.price || "—"}</td>}</tr>)}</tbody>
      </table>
      {settings.showPrices && <dl className="packing-slip-totals">
        <div><dt>Tạm tính</dt><dd>{money(order.subtotal, "Cần báo giá")}</dd></div>
        {order.discount > 0 && <div><dt>Giảm giá{order.promotionCode ? ` (${order.promotionCode})` : ""}</dt><dd>−{formatVnd(order.discount)}</dd></div>}
        <div><dt>Phí giao hàng</dt><dd>{money(order.shippingFee, "Xác nhận sau")}</dd></div>
        <div className="packing-slip-total"><dt>Tổng tiền</dt><dd>{money(order.totalAmount, "Chưa chốt")}</dd></div>
      </dl>}
      {settings.paper !== "label" && <p className="packing-slip-collect"><strong>{collect.text}</strong></p>}
      {settings.showCustomerNote && customer.note && <p className="packing-slip-preserve"><span className="packing-slip-label">Ghi chú của khách</span>{customer.note}</p>}
      {settings.showGift && gift && <p className="packing-slip-preserve packing-slip-gift"><span className="packing-slip-label">{gift.wrap ? "Gói quà" : "Thiệp lời nhắn"}</span>{gift.message ? `“${gift.message}”` : "Khách muốn gói quà"}</p>}
      {settings.showInternalNote && order.internalNote && <p className="packing-slip-preserve"><span className="packing-slip-label">Ghi chú nội bộ</span>{order.internalNote}</p>}
      {settings.footer && <p className="packing-slip-footer packing-slip-preserve">{settings.footer}</p>}
    </div>
  </article>;
}

export default function PackingSlipSheet({ orders, settings }) {
  return <div className="packing-slip-sheet" data-paper={settings.paper}>
    {orders.map((order) => <PackingSlip key={order.id} order={order} settings={settings} />)}
  </div>;
}
