import test from "node:test";
import assert from "node:assert/strict";
import { mergeCustomers, customerFlags, customerTypes, matchesCustomerView, matchesCustomerSearch, sortCustomers, normalizePhone } from "../src/lib/customers.js";

const DAY = 86_400_000;
const now = Date.UTC(2026, 11, 4);

test("phones normalise +84 / 84 prefixes and spacing", () => {
  assert.equal(normalizePhone("+84 901 234 567"), "0901234567");
  assert.equal(normalizePhone("0901.234.567"), "0901234567");
  assert.equal(normalizePhone(""), "");
});

test("flags separate buyers, leads, repeat, VIP, replenish and opted-out without overlap of meaning", () => {
  const [lead, repeat, vip, paused, due] = mergeCustomers({
    subscribers: [
      { id: "l", email: "lead@x.vn", status: "active", subscribedAt: now - 1 * DAY },
      { id: "p", email: "paused@x.vn", status: "paused", subscribedAt: now - 9 * DAY },
    ],
    orders: [
      { id: "r1", customer: { email: "repeat@x.vn", name: "R" }, status: "completed", totalAmount: 200000, createdAt: now - 3 * DAY },
      { id: "r2", customer: { email: "repeat@x.vn", name: "R" }, status: "new", totalAmount: 200000, createdAt: now - 2 * DAY },
      { id: "v1", customer: { email: "vip@x.vn" }, status: "completed", totalAmount: 1500000, createdAt: now - 4 * DAY },
      { id: "d1", customer: { email: "due@x.vn" }, status: "completed", totalAmount: 300000, createdAt: now - 35 * DAY },
      { id: "x1", customer: { email: "paused@x.vn" }, status: "cancelled", totalAmount: 900000, createdAt: now - 40 * DAY },
    ],
  });
  const flags = (person) => customerFlags(person, now);
  assert.equal(lead.email, "lead@x.vn"); assert.ok(flags(lead).lead && flags(lead).subscribed && !flags(lead).buyer);
  assert.ok(flags(repeat).repeat && !flags(repeat).vip);
  assert.ok(flags(vip).vip && !flags(vip).repeat);
  assert.ok(flags(due).replenish); assert.equal(flags(due).days, 35);
  assert.ok(flags(paused).optedOut && !flags(paused).buyer && !flags(paused).lead);
  assert.deepEqual(customerTypes(lead, flags(lead)).map(([key]) => key), ["signup"]);
  assert.deepEqual(customerTypes(vip, flags(vip)).map(([key]) => key), ["order", "vip"]);
  assert.ok(matchesCustomerView("leads", flags(lead)) && !matchesCustomerView("leads", flags(paused)));
  assert.ok(matchesCustomerView("optedOut", flags(paused)) && matchesCustomerView("all", flags(paused)));
});

test("refunded and quote orders do not inflate spend; search covers name, email, phone and order code", () => {
  const [person] = mergeCustomers({ orders: [
    { id: "a", code: "OW_AAA", customer: { email: "lan@x.vn", name: "Nguyễn Thị Lan", phone: "0901 234 567" }, status: "completed", paymentStatus: "refunded", totalAmount: 500000, createdAt: 1 },
    { id: "b", code: "OW_BBB", customer: { email: "lan@x.vn", name: "Nguyễn Thị Lan" }, status: "new", createdAt: 2 },
  ] });
  assert.equal(person.spent, 0); assert.equal(person.quotes, 1);
  // COD chưa thu tiền không tính là đã thanh toán.
  const [cod] = mergeCustomers({ orders: [{ id: "c", customer: { email: "cod@x.vn" }, status: "new", paymentMethod: "cod", paymentStatus: "unpaid", totalAmount: 250000, createdAt: 1 }] });
  assert.equal(cod.spent, 250000); assert.equal(cod.paid, 0);
  for (const query of ["lan", "nguyen thi", "LAN@X.VN", "234 567", "+84901234567", "ow_bbb"]) assert.ok(matchesCustomerSearch(person, query), query);
  assert.ok(!matchesCustomerSearch(person, "999"));
});

test("sorting by spend, orders and name", () => {
  const list = [
    { key: "a", name: "Bình", email: "", phone: "", spent: 100, orders: 3, cancelled: 0, lastOrderAt: 1, subscribedAt: 0 },
    { key: "b", name: "An", email: "", phone: "", spent: 900, orders: 1, cancelled: 0, lastOrderAt: 2, subscribedAt: 0 },
  ];
  assert.deepEqual(sortCustomers(list, "spent").map((item) => item.key), ["b", "a"]);
  assert.deepEqual(sortCustomers(list, "orders").map((item) => item.key), ["a", "b"]);
  assert.deepEqual(sortCustomers(list, "name").map((item) => item.key), ["b", "a"]);
  assert.deepEqual(sortCustomers(list, "recent").map((item) => item.key), ["b", "a"]);
});
