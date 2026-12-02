import test from "node:test";
import assert from "node:assert/strict";
import { salesReport } from "../server/analytics.js";
import { detectTrafficSource } from "../src/lib/traffic-source.js";

test("sales report splits real revenue by product, promotion and source, with conversion", () => {
  const orders = [
    { status: "completed", paymentStatus: "paid", totalAmount: 530000, items: [{ id: "a", name: "Gel", unitPrice: 200000, quantity: 1 }, { id: "b", name: "Serum", unitPrice: 300000, quantity: 1 }], promotionCode: "THANKS", discount: 0, source: { name: "facebook", campaign: "tet" } },
    { status: "new", paymentStatus: "unpaid", totalAmount: 230000, product: { id: "a", name: "Gel", unitPrice: 200000 }, quantity: 1, source: { name: "google" } },
    { status: "completed", paymentStatus: "paid", totalAmount: 400000, refundedAmount: 100000, product: { id: "b", name: "Serum", unitPrice: 300000 }, quantity: 1, promotionCode: "THANKS", discount: 50000 },
    { status: "cancelled", paymentStatus: "paid", totalAmount: 999000, product: { id: "a", name: "Gel", unitPrice: 999000 }, quantity: 1 },
    { status: "cancelled", paymentStatus: "unpaid", refundedAmount: 0, totalAmount: 100000, product: { id: "b", name: "Serum", unitPrice: 100000 }, quantity: 1 },
  ];
  const result = salesReport(orders, { visitors: 200, productViews: new Map([["a", 50], ["b", 40], ["c", 10]]) });
  assert.deepEqual(result.totals, { orders: 3, cancelled: 2, paidOrders: 2, revenue: 830000, averageOrder: 415000, visitors: 200, conversion: 1.5 });
  const gel = result.products.find((item) => item.id === "a");
  const serum = result.products.find((item) => item.id === "b");
  assert.equal(gel.orders, 2);
  assert.equal(gel.revenue, 212000, "530k split 2:3 by line value");
  assert.equal(serum.revenue, 318000 + 300000, "refunded part excluded");
  assert.equal(gel.conversion, 4, "2 orders / 50 views");
  assert.equal(result.products.find((item) => item.id === "c").orders, 0, "viewed but not ordered still listed");
  assert.deepEqual(result.promotions, [{ code: "THANKS", orders: 2, paidOrders: 2, discount: 50000, revenue: 830000 }]);
  const facebook = result.sources.find((item) => item.source === "facebook");
  assert.equal(facebook.label, "Facebook");
  assert.equal(facebook.revenue, 530000);
  assert.deepEqual(facebook.campaigns, ["tet"]);
  assert.match(result.sources.find((item) => item.source === "unknown").label, /Chưa ghi nhận/);
});

test("traffic source prefers UTM, then ad click ids, then known referrers", () => {
  assert.deepEqual(detectTrafficSource("https://ororavn.com/?utm_source=Facebook&utm_medium=cpc&utm_campaign=Tet 2027", ""), { name: "facebook", medium: "cpc", campaign: "tet2027" });
  assert.equal(detectTrafficSource("https://ororavn.com/?fbclid=abc", "").name, "facebook");
  assert.equal(detectTrafficSource("https://ororavn.com/", "https://www.google.com.vn/").name, "google");
  assert.equal(detectTrafficSource("https://ororavn.com/", "https://l.facebook.com/").name, "facebook");
  assert.equal(detectTrafficSource("https://ororavn.com/", "https://ororavn.com/product/x"), null, "internal navigation");
  assert.deepEqual(detectTrafficSource("https://ororavn.com/", "https://blog.example.vn/post"), { name: "blog.example.vn", medium: "referral", campaign: "" });
});
