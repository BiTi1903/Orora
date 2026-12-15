import { runDueJobs } from "../server/order-jobs.js";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createOrderHandler } from "../server/orders.js";
import { memoryDb, response } from "./firestore-memory.js";

const ENV = { NEWSLETTER_SITE_ORIGIN: "https://orora.example", PAYOS_CLIENT_ID: "id", PAYOS_API_KEY: "key", PAYOS_CHECKSUM_KEY: "checksum", CHAT_RATE_LIMIT_SALT: "salt", CRON_SECRET: "cron" };
const HEADERS = { origin: ENV.NEWSLETTER_SITE_ORIGIN, "content-type": "application/json", "x-forwarded-for": "198.51.100.9" };
const orderBody = () => ({ requestId: randomUUID(), productId: "serum", quantity: 2, name: "Nguyễn An", phone: "0901234567", email: "buyer@example.com", provinceCode: "79", wardCode: "25747", addressDetail: "123 Nguyễn Huệ", paymentMethod: "bank_transfer", consent: true });
async function seed(db) {
  await db.collection("products").doc("serum").set({ name: "Serum", price: "250.000đ", active: true });
  await db.collection("inventory").doc("serum").set({ quantity: 5, version: 1 });
  await db.collection("settings").doc("home").set({ shopLinks: { checkoutEnabled: true, paymentMethods: ["bank_transfer", "cod"] }, shippingSettings: { enabled: true, provinces: { "79": { fee: 0 } } } });
}
// PayOS giả: tạo link, hỏi trạng thái (status), hủy link.
function payos(status = "PENDING") {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, method: init.method || "GET" });
    if (url.endsWith("/cancel")) return { ok: true, json: async () => ({ code: "00", data: { status: "CANCELLED" } }) };
    if (!init.method || init.method === "GET") {
      if (status === "ERROR") return { ok: false, json: async () => ({ code: "500", desc: "down" }) };
      return { ok: true, json: async () => ({ code: "00", data: { status, amountPaid: status === "PAID" ? 500000 : 0 } }) };
    }
    const b = JSON.parse(init.body);
    return { ok: true, json: async () => ({ code: "00", data: { orderCode: b.orderCode, qrCode: "QR", amount: b.amount, description: b.description, checkoutUrl: "https://pay.example", accountNumber: "1", accountName: "ORORA", bin: "970422" } }) };
  };
  return { fetchImpl, calls };
}
async function setup(status, extra = {}) {
  const db = memoryDb(); await seed(db);
  let clock = Date.parse("2026-12-03T02:00:00Z");
  const mails = [];
  const fake = payos(status);
  const { syncDb, ...rest } = extra;
  const handler = createOrderHandler({ getDb: syncDb ? () => db : async () => db, env: ENV, now: () => clock, fetchImpl: fake.fetchImpl, sendMail: async (to, message) => { mails.push({ to, message }); return { trackingId: randomUUID() }; }, ...rest });
  const body = orderBody();
  const created = response();
  await handler({ method: "POST", query: {}, headers: HEADERS, body }, created);
  assert.equal(created.statusCode, 201);
  const call = async (payload) => { const res = response(); await handler({ method: "POST", query: {}, headers: HEADERS, body: payload }, res); return res; };
  const cron = async (query, auth = "Bearer cron") => { const res = response(); await handler({ method: "GET", query, headers: { authorization: auth } }, res); return res; };
  return { db, body, call, cron, mails, fake, advance: (ms) => { clock += ms; }, order: async () => (await db.collection("orders").doc(body.requestId).get()).data(), stock: async () => (await db.collection("inventory").doc("serum").get()).data() };
}

test("customer cancels an unpaid PayOS order: PayOS link is cancelled first and reserved stock returns", async () => {
  const t = await setup("PENDING");
  assert.equal((await t.stock()).reserved, 2);
  assert.equal((await t.order()).unpaidAutoCancel, true);
  const res = await t.call({ action: "cancelUnpaidOrder", requestId: t.body.requestId });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.state, "cancelled");
  const order = await t.order();
  assert.equal(order.status, "cancelled");
  assert.equal(order.cancelReason, "customer_cancelled");
  assert.equal((await t.stock()).reserved, 0);
  assert.ok(t.fake.calls.some((c) => c.url.endsWith("/cancel")), "PayOS link cancelled");
  // Gọi lại không lỗi, không hủy lần hai.
  assert.equal((await t.call({ action: "cancelUnpaidOrder", requestId: t.body.requestId })).body.state, "cancelled");
});

test("an order PayOS already reports as paid is kept, and an unreachable PayOS never cancels", async () => {
  const paid = await setup("PAID");
  const kept = await paid.call({ action: "cancelUnpaidOrder", requestId: paid.body.requestId });
  assert.equal(kept.body.state, "processing", "wait for the signed webhook");
  assert.equal(kept.body.paymentStatus, (await paid.order()).paymentStatus);
  assert.equal((await paid.order()).status, "new");
  assert.ok(!paid.fake.calls.some((c) => c.url.endsWith("/cancel")));

  const down = await setup("ERROR");
  const failed = await down.call({ action: "cancelUnpaidOrder", requestId: down.body.requestId });
  assert.equal(failed.statusCode, 503);
  assert.equal((await down.order()).status, "new");
  assert.equal((await down.stock()).reserved, 2);
});

test("unpaid PayOS orders are auto-cancelled only after the configured minutes, with a customer email", async () => {
  const t = await setup("PENDING");
  await t.db.collection("settings").doc("home").set({ productDetailStyles: { purchaseOptions: { unpaidCancelMinutes: 30 } } }, { merge: true });
  assert.equal((await t.cron({ dispatchUnpaidCancel: "1" }, "Bearer wrong")).statusCode, 403);
  t.advance(20 * 60000);
  assert.equal((await t.cron({ dispatchUnpaidCancel: "1" })).body.cancelled, 0);
  assert.equal((await t.order()).status, "new");
  t.advance(11 * 60000);
  const done = await t.cron({ dispatchUnpaidCancel: "1" });
  assert.equal(done.body.cancelled, 1);
  const order = await t.order();
  assert.equal(order.status, "cancelled");
  assert.equal(order.cancelReason, "payment_timeout");
  assert.equal((await t.stock()).reserved, 0);
  assert.ok(t.mails.some((m) => m.to === "buyer@example.com"), "cancellation email sent");
});

test("auto-cancel can be turned off and never touches orders created before the feature", async () => {
  const t = await setup("PENDING");
  await t.db.collection("orders").doc(t.body.requestId).set({ unpaidAutoCancel: null }, { merge: true });
  t.advance(2 * 3600000);
  assert.equal((await t.cron({ dispatchUnpaidCancel: "1" })).body.checked, 0);
  await t.db.collection("orders").doc(t.body.requestId).set({ unpaidAutoCancel: true }, { merge: true });
  await t.db.collection("settings").doc("home").set({ productDetailStyles: { purchaseOptions: { unpaidAutoCancel: false } } }, { merge: true });
  assert.equal((await t.cron({ dispatchUnpaidCancel: "1" })).body.disabled, true);
  assert.equal((await t.order()).status, "new");
});

test("site ticks run due jobs at most once a minute; the secret endpoint needs CRON_SECRET", async () => {
  const t = await setup("PENDING");
  t.advance(6 * 60000);
  const first = await t.cron({ tick: "1" }, "");
  assert.equal(first.statusCode, 200);
  const lock = (await t.db.collection("jobLocks").doc("due").get()).data();
  assert.ok(lock?.at, "lock written");
  assert.ok(t.mails.some((m) => m.to === "buyer@example.com"), "payment reminder sent by the tick");
  const sentBefore = t.mails.length;
  await t.cron({ tick: "1" }, "");
  assert.equal(t.mails.length, sentBefore);
  assert.equal((await t.cron({ dispatchDue: "1" }, "")).statusCode, 403);
  t.advance(61000);
  const due = await t.cron({ dispatchDue: "1" });
  assert.equal(due.statusCode, 200);
  assert.equal(due.body.ok, true);
  assert.ok("paymentReminders" in due.body);
});

test("tick works when getDb returns the database directly (production wiring)", async () => {
  const t = await setup("PENDING", { syncDb: true });
  const res = await t.cron({ tick: "1" }, "");
  assert.equal(res.statusCode, 200);
  assert.ok((await t.db.collection("jobLocks").doc("due").get()).data()?.at);
});

for (const status of ["UNDERPAID", "PROCESSING"]) {
  test(status + " on cancellation requires review without marking the order paid", async () => {
    const t = await setup(status);
    const result = await t.call({ action: "cancelUnpaidOrder", requestId: t.body.requestId });
    assert.equal(result.body.state, status.toLowerCase());
    assert.equal(result.body.paymentStatus, "unpaid");
    const check = await t.call({ action: "checkPaymentStatus", requestId: t.body.requestId });
    assert.equal(check.body.paymentReview, status.toLowerCase());
    assert.equal(check.body.payos, undefined);
    assert.equal((await t.order()).status, "new");
    assert.equal(t.fake.calls.some(call => call.url.endsWith("/cancel")), false);
  });
}

test("a transfer due for cancellation gets no payment reminder in the same run", async () => {
  const t = await setup(), subjects = [];
  const result = await runDueJobs({ db: t.db, now: () => Date.parse("2026-12-03T04:00:00Z"), env: ENV,
    fetchImpl: t.fake.fetchImpl, sendMail: async (_, message) => { subjects.push(message.subject); return { trackingId: "mock" }; } });
  assert.equal(result.unpaidCancel.cancelled, 1);
  assert.equal(result.paymentReminders.sent, 0);
  assert.equal(subjects.length, 1);
  assert.match(subjects[0], /hủy đơn/);
});
