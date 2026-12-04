import test from "node:test";
import assert from "node:assert/strict";
import { orderPaymentLabel } from "../src/lib/order-summary.js";

test("COD remains collect-on-delivery until paid; transfer starts unpaid", () => {
  assert.equal(orderPaymentLabel({ paymentMethod: "cod", paymentStatus: "unpaid" }), "Thanh toán khi nhận hàng (COD)");
  assert.equal(orderPaymentLabel({ paymentMethod: "bank_transfer", paymentStatus: "unpaid" }), "Chưa thanh toán");
  assert.equal(orderPaymentLabel({ paymentMethod: "cod", paymentStatus: "paid" }), "Đã thanh toán");
  assert.equal(orderPaymentLabel({ paymentMethod: "bank_transfer", paymentStatus: "paid" }), "Đã thanh toán");
});
