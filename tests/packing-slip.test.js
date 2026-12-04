import test from "node:test";
import assert from "node:assert/strict";
import { PACKING_SLIP_DEFAULTS, normalizePackingSlip, packingSlipCollect, packingSlipItems, packingSlipPageSize } from "../src/lib/packing-slip.js";

test("packing slip settings fall back to defaults and drop unknown or oversized values", () => {
  assert.deepEqual(normalizePackingSlip(), { ...PACKING_SLIP_DEFAULTS });
  const clean = normalizePackingSlip({
    title: "  ", senderName: "  Kho ORORA  ", senderPhone: 123, footer: "x".repeat(600), paper: "Letter",
    showPrices: false, showInternalNote: "yes",
    titleStyle: { fontSize: 24, color: "#111", onclick: "alert(1)", fontFamily: "" }, bodyStyle: "bad",
  });
  assert.equal(clean.title, "");
  assert.equal(clean.senderName, "Kho ORORA");
  assert.equal(clean.senderPhone, "");
  assert.equal(clean.footer.length, 500);
  assert.equal(clean.paper, "A5");
  assert.equal(clean.showPrices, false);
  assert.equal(clean.showInternalNote, false);
  assert.deepEqual(clean.titleStyle, { fontSize: 24, color: "#111" });
  assert.deepEqual(clean.bodyStyle, {});
  assert.equal(packingSlipPageSize("label"), "100mm 150mm");
  assert.equal(packingSlipPageSize("nope"), "A5");
});

test("packing slip lists every item with quantity and price, or the single legacy product", () => {
  assert.deepEqual(packingSlipItems({ items: [{ name: "Gel", variantLabel: "50 ml", quantity: 2, priceText: "250000" }, { name: "Mặt nạ", priceText: "" }] }), [
    { name: "Gel — 50 ml", quantity: 2, price: "250.000 đ" },
    { name: "Mặt nạ", quantity: 1, price: "" },
  ]);
  assert.deepEqual(packingSlipItems({ product: { name: "Serum", priceText: "300000" }, quantity: 3 }), [{ name: "Serum", quantity: 3, price: "300.000 đ" }]);
  assert.deepEqual(packingSlipItems({}), []);
});

test("packing slip tells the courier exactly what to collect", () => {
  assert.deepEqual(packingSlipCollect({ paymentStatus: "paid", paymentMethod: "cod", totalAmount: 500000 }), { amount: 0, text: "Đã thanh toán — không thu tiền" });
  assert.equal(packingSlipCollect({ paymentStatus: "unpaid", paymentMethod: "cod", totalAmount: 640000 }).amount, 640000);
  assert.match(packingSlipCollect({ paymentStatus: "unpaid", paymentMethod: "cod", totalAmount: 640000 }).text, /^Thu hộ \(COD\): 640\.000/);
  assert.equal(packingSlipCollect({ paymentStatus: "unpaid", paymentMethod: "cod", totalAmount: null }).text, "Thu hộ (COD): chưa chốt tổng tiền");
  assert.match(packingSlipCollect({ paymentStatus: "unpaid", paymentMethod: "bank_transfer", totalAmount: 1 }).text, /^Chưa thanh toán \(.+\) — kiểm tra trước khi giao$/);
});
