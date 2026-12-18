import { useState } from "react";
import ModalDialog from "../components/ModalDialog";
import OrderFormFields from "../components/OrderFormFields";
import useAddressOptions from "../hooks/useAddressOptions";
import { configuredPaymentMethods, formatVnd, PAYMENT_LABELS } from "../lib/commerce";
import { shippingFeeFor, freeShippingProgress } from "../lib/shipping";
import { checkoutStyle } from "../lib/checkout-presentation";
import "../styles/checkout.css";

// This preview only renders the fields. It has no order transport, payment link or email workflow.
export default function CheckoutTrial({ home, onClose }) {
  const appearance = home.productDetailStyles?.purchaseOptions || {};
  const [province, setProvince] = useState("");
  const [ward, setWard] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [code, setCode] = useState("");
  const [checked, setChecked] = useState(false);
  const [result, setResult] = useState(null);
  const addresses = useAddressOptions(province);
  const subtotal = 349000 * Number(quantity);
  const shipping = shippingFeeFor(home.shippingSettings, province, ward, subtotal);
  const applied = checked && code.trim().toUpperCase() === "DEMO" ? { code:"DEMO", discount:subtotal } : null;
  const total = shipping.fee === null ? null : subtotal - (applied?.discount || 0) + shipping.fee;
  return <ModalDialog panel="checkout" title="Thử đặt hàng · Chỉ admin" className="order-form-modal"
    style={checkoutStyle(appearance)} onClose={onClose}>
    <div className="orora-modal-content">
      <p className="admin-context-note">Dùng thông tin giả. Mã DEMO giảm 100% tiền hàng. Không tạo đơn, trừ kho, thu tiền hay gửi email.</p>
      {result ? <section className="checkout-card" role="status">
        <h3>Đã thử xong</h3>
        <p>{result.quantity} × 349.000 đ · {PAYMENT_LABELS[result.method]}</p>
        <p>Phí giao hàng · {result.fee == null ? "Xác nhận sau" : formatVnd(result.fee)}</p>
        <strong>{result.total === 0 ? "Không cần thanh toán" : result.total == null ? "Chưa chốt tổng tiền" : formatVnd(result.total)}</strong>
        <p><button type="button" className="admin-btn" onClick={() => setResult(null)}>Thử lại</button></p>
      </section> : <OrderFormFields simulation
        product={{ name:"Sản phẩm mẫu", price:"349000" }} options={[]} variantId="" quantity={quantity}
        onQuantityChange={setQuantity} unitPrice={349000} subtotal={subtotal} total={total}
        methods={configuredPaymentMethods(home)} addresses={addresses} provinceCode={province} wardCode={ward}
        onProvinceChange={next => { setProvince(next); setWard(""); }} onWardChange={setWard}
        appearance={{ ...appearance, orderSubmitLabel:"Thử đặt hàng" }}
        shipping={{ ...shipping, blocked:home.shippingSettings?.enabled === true && shipping.fee === null,
          freeShip:freeShippingProgress(home.shippingSettings, subtotal) }}
        promo={{ code, change:next=>{setChecked(false);setCode(next);}, apply:()=>setChecked(true), applied,
          message:checked && !applied ? "Trong chế độ thử, hãy nhập DEMO." : "" }}
        onSubmit={event=>{
          event.preventDefault();
          if (quantity > 0) setResult({ quantity, total, fee:shipping.fee, method:new FormData(event.currentTarget).get("paymentMethod") });
        }} />}
    </div>
  </ModalDialog>;
}
