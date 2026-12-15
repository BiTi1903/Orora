import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createOrderHandler, createAdminOrdersHandler } from "../server/orders.js";
import { payosSignData } from "../server/payos.js";
import { requestClientIp } from "../server/request-limits.js";
import { memoryDb, response } from "./firestore-memory.js";

const ENV = { NEWSLETTER_SITE_ORIGIN: "https://orora.example", NEWSLETTER_ADMIN_UIDS: "owner", PAYOS_CLIENT_ID: "id", PAYOS_API_KEY: "key", PAYOS_CHECKSUM_KEY: "checksum", CHAT_RATE_LIMIT_SALT: "salt" };
const HEADERS = { origin: ENV.NEWSLETTER_SITE_ORIGIN, "content-type": "application/json", "x-forwarded-for": "198.51.100.7" };
const orderBody = () => ({ requestId: randomUUID(), productId: "serum", quantity: 2, name: "Nguyễn An", phone: "0901234567", email: "buyer@example.com", provinceCode: "79", wardCode: "25747", addressDetail: "123 Nguyễn Huệ", paymentMethod: "bank_transfer", consent: true });
async function seed(db) {
  await db.collection("products").doc("serum").set({ name: "Serum", price: "250.000đ", active: true });
  await db.collection("settings").doc("home").set({ shopLinks: { checkoutEnabled: true, paymentMethods: ["bank_transfer", "cod"] }, shippingSettings: { enabled: true, provinces: { "79": { fee: 0 } } } });
}
const payosFetch = async (url, init) => {
  const b = JSON.parse(init.body);
  return { ok: true, json: async () => ({ code: "00", data: { orderCode: b.orderCode, qrCode: "QR", amount: b.amount, description: b.description, checkoutUrl: "https://pay.example", accountNumber: "1", accountName: "ORORA", bin: "970422" } }) };
};
function webhook(handler, order, reference = "FT1") {
  const data = { code: "00", orderCode: order.payos.orderCode, amount: order.totalAmount, reference, transactionDateTime: "2026-12-02 10:00:00" };
  const res = response();
  return handler({ method: "POST", query: { payosWebhook: "1" }, headers: { "content-type": "application/json" }, body: { code: "00", success: true, data, signature: payosSignData(data, ENV.PAYOS_CHECKSUM_KEY) } }, res).then(() => res);
}

test("PayOS payment is recorded even when stock is missing, and stock is settled later", async () => {
  const db = memoryDb(); await seed(db);
  const mails = [];
  const handler = createOrderHandler({ getDb: async () => db, env: ENV, fetchImpl: payosFetch, sendMail: async (message) => { mails.push(message); return { trackingId: randomUUID() }; } });
  const body = orderBody();
  const created = response();
  await handler({ method: "POST", query: {}, headers: HEADERS, body }, created);
  assert.equal(created.statusCode, 201);
  const order = (await db.collection("orders").doc(body.requestId).get()).data();

  const paid = await webhook(handler, order);
  assert.equal(paid.statusCode, 200);
  assert.equal(paid.body.status, "paid");
  const saved = (await db.collection("orders").doc(body.requestId).get()).data();
  assert.equal(saved.paymentStatus, "paid");
  assert.equal(saved.inventory.state, "pending_stock");
  assert.equal(saved.payos.exception.type, "inventory_shortage");
  assert.equal(saved.payos.reference, "FT1");
  assert.ok(mails.length >= 1, "payment confirmation mail is still sent");

  // Replaying the same webhook does not change anything.
  assert.equal((await webhook(handler, order)).body.status, "already_paid");

  // Admin cannot ship without stock, then ships once stock is entered.
  const admin = createAdminOrdersHandler({ getDb: () => db, verifyToken: async () => ({ uid: "owner" }), env: ENV });
  const ship = async () => { const res = response(); await admin({ method: "POST", headers: { ...HEADERS, authorization: "Bearer t" }, body: { id: body.requestId, status: "shipping" } }, res); return res; };
  assert.equal((await ship()).statusCode, 409);
  await db.collection("inventory").doc("serum").set({ quantity: 5, reserved: 2, version: 1 });
  const shipped = await ship();
  assert.equal(shipped.statusCode, 200);
  const stock = (await db.collection("inventory").doc("serum").get()).data();
  assert.equal(stock.quantity, 3);
  assert.equal(stock.reserved, 0);
  const resolved = db.doc("orders/" + body.requestId);
  assert.equal((await resolved.get()).data().payos.exception, null);
  assert.equal((await resolved.collection("paymentExceptions").get()).docs.length, 1);
  assert.equal((await db.collection("orders").doc(body.requestId).get()).data().inventory.state, "deducted");
});

test("cancelling a paid order waiting for stock releases its reservation", async () => {
  const db = memoryDb(); await seed(db);
  await db.collection("inventory").doc("serum").set({ quantity: 3, version: 1 });
  const handler = createOrderHandler({ getDb: async () => db, env: ENV, fetchImpl: payosFetch });
  const body = orderBody();
  await handler({ method: "POST", query: {}, headers: HEADERS, body }, response());
  assert.equal((await db.collection("inventory").doc("serum").get()).data().reserved, 2);
  await db.collection("inventory").doc("serum").set({ quantity: 1, reserved: 2, version: 2 });
  const order = (await db.collection("orders").doc(body.requestId).get()).data();
  assert.equal((await webhook(handler, order)).body.status, "paid");
  assert.equal((await db.collection("orders").doc(body.requestId).get()).data().inventory.state, "pending_stock");

  const admin = createAdminOrdersHandler({ getDb: () => db, verifyToken: async () => ({ uid: "owner" }), env: ENV });
  const res = response();
  await admin({ method: "POST", headers: { ...HEADERS, authorization: "Bearer t" }, body: { id: body.requestId, status: "cancelled" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal((await db.collection("inventory").doc("serum").get()).data().reserved, 0);
  assert.equal((await db.collection("orders").doc(body.requestId).get()).data().inventory.state, "released");
});

test("promotion quotes are rate limited per client", async () => {
  const db = memoryDb(); await seed(db);
  await db.collection("promotions").doc("SALE").set({ type: "fixed", value: 1000, minimum: 0, limit: 0, perEmail: 0, expires: "", active: true });
  const handler = createOrderHandler({ getDb: async () => db, env: ENV });
  const quote = async (code) => { const res = response(); await handler({ method: "POST", query: {}, headers: HEADERS, body: { action: "quotePromotion", code, subtotal: 500000 } }, res); return res; };
  for (let i = 0; i < 10; i += 1) assert.notEqual((await quote(`GUESS${i}`)).statusCode, 429);
  const blocked = await quote("SALE");
  assert.equal(blocked.statusCode, 429);
  assert.ok(Number(blocked.headers?.["Retry-After"] ?? blocked.headers?.["retry-after"] ?? 1) > 0);
});

test("a PayOS link stuck in pending is persisted as manual and the confirmation mail is sent once", async () => {
  const db = memoryDb(); await seed(db);
  let clock = Date.parse("2026-12-02T03:00:00Z");
  const mails = [];
  const pending = [];
  const handler = createOrderHandler({ getDb: async () => db, env: ENV, now: () => clock, fetchImpl: payosFetch, schedule: (task) => { pending.push(task); }, sendMail: async (message) => { mails.push(message); return { trackingId: randomUUID() }; } });
  const body = orderBody();
  const created = response();
  await handler({ method: "POST", query: {}, headers: HEADERS, body }, created);
  await Promise.allSettled(pending.splice(0));
  // Put the order back in the state left behind when the background task never finished.
  await db.collection("orders").doc(body.requestId).set({ paymentLinkState: "pending" }, { merge: true });
  const mailsBefore = mails.length;
  clock += 60000;
  const check = async () => { const res = response(); await handler({ method: "POST", query: {}, headers: HEADERS, body: { action: "checkPaymentStatus", requestId: body.requestId } }, res); await Promise.allSettled(pending.splice(0)); return res; };
  assert.equal((await check()).body.paymentLinkState, "manual");
  assert.equal((await db.collection("orders").doc(body.requestId).get()).data().paymentLinkState, "manual");
  assert.equal(mails.length, mailsBefore + 1);
  await check();
  assert.equal(mails.length, mailsBefore + 1);
});

test("client IP ignores spoofable X-Forwarded-For on Vercel", () => {
  const req = { headers: { "x-forwarded-for": "6.6.6.6", "x-real-ip": "203.0.113.9" } };
  assert.equal(requestClientIp(req, { VERCEL: "1" }), "203.0.113.9");
  assert.equal(requestClientIp({ headers: { "x-vercel-forwarded-for": "203.0.113.1, 10.0.0.1", "x-forwarded-for": "6.6.6.6" } }, { VERCEL: "1" }), "203.0.113.1");
  assert.equal(requestClientIp(req, {}), "6.6.6.6");
});

test("a payment status check never reports manual over a PayOS link the background task already saved", async () => {
  const db = memoryDb(); await seed(db);
  const clock = Date.parse("2026-12-02T03:00:00Z");
  const id = randomUUID();
  const ref = db.collection("orders").doc(id);
  await ref.set({ code: "OW_0001B", paymentMethod: "bank_transfer", paymentStatus: "unpaid", status: "new", paymentLinkState: "pending", payos: { orderCode: 10000000000001 }, createdAt: new Date(clock - 60000), confirmationMail: { state: "awaiting_payment" } });
  const linked = { orderCode: 10000000000001, qrCode: "QR-NEW", checkoutUrl: "https://pay.example", bin: "970422", accountNumber: "1", accountName: "ORORA", amount: 500000, description: "ORORA OW0001B" };
  // The check reads "pending"; right after that read, the background task saves the link (the race).
  const racingDb = { ...db, collection: (name) => {
    const col = db.collection(name);
    if (name !== "orders") return col;
    return { ...col, doc: (docId) => {
      const real = col.doc(docId);
      if (docId !== id) return real;
      return { ...real, get: async () => { const snap = await real.get(); const frozen = snap.data(); await real.set({ paymentLinkState: "ready", payos: linked }, { merge: true }); return { ...snap, data: () => structuredClone(frozen) }; } };
    } };
  }, runTransaction: db.runTransaction.bind(db) };
  const mails = [];
  const handler = createOrderHandler({ getDb: async () => racingDb, env: ENV, now: () => clock, sendMail: async (message) => { mails.push(message); return { trackingId: randomUUID() }; } });
  const res = response();
  await handler({ method: "POST", query: {}, headers: HEADERS, body: { action: "checkPaymentStatus", requestId: id } }, res);
  assert.equal(res.body.paymentLinkState, "ready");
  assert.equal(res.body.payos?.qrCode, "QR-NEW");
  assert.equal((await ref.get()).data().paymentLinkState, "ready");
  assert.equal(mails.length, 0, "no static-transfer mail when the link exists");
});

test("a link created after the static VietQR fallback does not overwrite it", async () => {
  const db = memoryDb(); await seed(db);
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const slowFetch = async (url, init) => { await gate; return payosFetch(url, init); };
  const pending = [];
  let clock = Date.parse("2026-12-02T03:00:00Z");
  const handler = createOrderHandler({ getDb: async () => db, env: ENV, now: () => clock, fetchImpl: slowFetch, schedule: (task) => { pending.push(task); }, sendMail: async () => ({ trackingId: randomUUID() }) });
  const body = orderBody();
  await handler({ method: "POST", query: {}, headers: HEADERS, body }, response());
  clock += 60000;
  const check = response();
  await handler({ method: "POST", query: {}, headers: HEADERS, body: { action: "checkPaymentStatus", requestId: body.requestId } }, check);
  assert.equal(check.body.paymentLinkState, "manual");
  release();
  await Promise.allSettled(pending.splice(0));
  assert.equal((await db.collection("orders").doc(body.requestId).get()).data().paymentLinkState, "manual");
});

test("admin refunds part then the rest: revenue, status, activity, idempotent retries and customer email", async () => {
  const db = memoryDb(); await seed(db);
  await db.collection("inventory").doc("serum").set({ quantity: 10, version: 1 });
  const mails = [];
  const sendMail = async (to, message) => { mails.push({ to, message }); return { trackingId: randomUUID() }; };
  const handler = createOrderHandler({ getDb: async () => db, env: ENV, fetchImpl: payosFetch, sendMail });
  const body = orderBody();
  await handler({ method: "POST", query: {}, headers: HEADERS, body }, response());
  const order = (await db.collection("orders").doc(body.requestId).get()).data();
  assert.equal((await webhook(handler, order)).body.status, "paid");
  const day = (await db.collection("siteAnalyticsDaily").get()).docs[0];
  assert.equal(day.data().paidAmount, 500000);
  const admin = createAdminOrdersHandler({ getDb: () => db, verifyToken: async () => ({ uid: "owner", email: "owner@example.com" }), env: ENV, sendMail });
  const refund = async (data) => { const res = response(); await admin({ method: "POST", headers: { ...HEADERS, authorization: "Bearer t" }, body: { action: "refundOrder", id: body.requestId, ...data } }, res); return res; };

  const first = { requestId: randomUUID(), amount: 200000, method: "bank_transfer", reference: "FT-REF-1", note: "Khách đổi ý 1 sản phẩm", notifyCustomer: true };
  const partial = await refund(first);
  assert.equal(partial.statusCode, 200, JSON.stringify(partial.body));
  assert.equal(partial.body.paymentStatus, "paid");
  assert.equal(partial.body.refundedAmount, 200000);
  assert.equal(partial.body.mailState, "accepted");
  assert.match(mails.at(-1).message.subject, /ORORA đã hoàn 200\.000 đ cho đơn hàng/);
  assert.equal((await db.collection("siteAnalyticsDaily").doc(day.id).get()).data().paidAmount, 300000);
  // Same request again (slow network): no second refund.
  const again = await refund(first);
  assert.equal(again.statusCode, 200);
  assert.equal((await db.collection("orders").doc(body.requestId).get()).data().refundedAmount, 200000);
  // Too much is rejected.
  assert.equal((await refund({ requestId: randomUUID(), amount: 400000, method: "cash" })).statusCode, 409);
  // Refund the rest.
  const rest = await refund({ requestId: randomUUID(), amount: 300000, method: "payos" });
  assert.equal(rest.body.paymentStatus, "refunded");
  const saved = (await db.collection("orders").doc(body.requestId).get()).data();
  assert.equal(saved.refunds.length, 2);
  assert.equal(saved.refunds[0].reference, "FT-REF-1");
  assert.equal((await db.collection("siteAnalyticsDaily").doc(day.id).get()).data().paidAmount, 0);
  assert.equal((await refund({ requestId: randomUUID(), amount: 1, method: "cash" })).statusCode, 409);
  const events = (await db.collection("orders").doc(body.requestId).collection("activityEvents").get()).docs.map((doc) => doc.data()).filter((event) => event.action === "refunded").sort((a, b) => a.details.refundedAmount - b.details.refundedAmount);
  assert.equal(events.length, 2);
  assert.equal(events[1].changes.paymentStatus.after, "refunded");
  assert.equal(events[0].details.note, "Khách đổi ý 1 sản phẩm");
  // Invalid input.
  assert.equal((await refund({ requestId: randomUUID(), amount: -5, method: "cash" })).statusCode, 400);
});

test("refunds are refused for unpaid orders", async () => {
  const db = memoryDb(); await seed(db);
  const handler = createOrderHandler({ getDb: async () => db, env: ENV, fetchImpl: payosFetch });
  const body = orderBody();
  await handler({ method: "POST", query: {}, headers: HEADERS, body }, response());
  const admin = createAdminOrdersHandler({ getDb: () => db, verifyToken: async () => ({ uid: "owner" }), env: ENV });
  const res = response();
  await admin({ method: "POST", headers: { ...HEADERS, authorization: "Bearer t" }, body: { action: "refundOrder", id: body.requestId, requestId: randomUUID(), amount: 1000, method: "cash" } }, res);
  assert.equal(res.statusCode, 409);
  assert.match(res.body.message, /đã thanh toán/);
});

test("full refunds survive PayOS retries and block fulfillment", async () => {
  const db = memoryDb();
  await seed(db);
  await db.doc("inventory/serum").set({ quantity: 10, version: 1 });
  const handler = createOrderHandler({ getDb: () => db, env: ENV, fetchImpl: payosFetch });
  const body = orderBody();
  await handler({ method: "POST", headers: HEADERS, query: {}, body }, response());
  const ref = db.doc("orders/" + body.requestId);
  const order = (await ref.get()).data();
  await webhook(handler, order);
  const admin = createAdminOrdersHandler({ getDb: () => db, verifyToken: async () => ({ uid: "owner" }), env: ENV });
  const act = async patch => {
    const res = response();
    await admin({ method: "POST", headers: { ...HEADERS, authorization: "Bearer t" }, body: { id: ref.id, ...patch } }, res);
    return res;
  };
  assert.equal((await act({ action: "refundOrder", requestId: randomUUID(), amount: order.totalAmount, method: "payos" })).statusCode, 200);
  assert.equal((await webhook(handler, order)).body.status, "refunded");
  assert.equal((await ref.collection("paymentExceptions").get()).docs.length, 0);
  for (let i = 0; i < 2; i++) assert.equal((await webhook(handler, order, "FT2")).body.status, "after_refund");
  assert.equal((await ref.collection("paymentExceptions").get()).docs.length, 1);
  assert.equal((await act({ paymentStatus: "paid" })).statusCode, 409);
  assert.equal((await act({ status: "confirmed" })).body.paymentStatus, "refunded");
  for (const status of ["shipping", "completed"]) {
    assert.equal((await act({ status })).statusCode, 409);
  }
  const saved = (await ref.get()).data();
  assert.equal(saved.paymentStatus, "refunded");
  assert.equal(saved.payos.exception.reference, "FT2");
  assert.equal((await db.doc("inventory/serum").get()).data().quantity, 8);
  assert.equal((await db.collection("siteAnalyticsDaily").get()).docs[0].data().paidAmount, 0);
});

for (const amounts of [[100000,400000],[550000]]) {
  test("PayOS counts each transfer once and protects fulfillment: " + amounts.join("+"), async()=>{
    const db=memoryDb(); await seed(db);
    const stock=db.doc("inventory/serum");
    await stock.set({quantity:10,version:1});
    const handler=createOrderHandler({getDb:()=>db,env:ENV,fetchImpl:payosFetch});
    const admin=createAdminOrdersHandler({getDb:()=>db,verifyToken:async()=>({uid:"owner"}),env:ENV});
    const body=orderBody();
    await handler({method:"POST",headers:HEADERS,query:{},body},response());
    const ref=db.doc("orders/"+body.requestId);
    const order=(await ref.get()).data();
    for (const [i,amount] of amounts.entries()) {
      const transfer={...order,totalAmount:amount};
      await webhook(handler,transfer,"TX"+i);
      await webhook(handler,transfer,"TX"+i);
      if (i===0 && amount<500000) {
        const result=response();
        await admin({method:"POST",headers:{...HEADERS,authorization:"Bearer token"},body:{id:ref.id,status:"shipping"}},result);
        assert.equal(result.statusCode,409);
        assert.equal((await stock.get()).data().quantity,10);
      }
    }
    await webhook(handler,{...order,totalAmount:amounts[0]},"TX0");
    const saved=(await ref.get()).data();
    assert.equal(saved.paymentStatus,"paid");
    assert.equal(saved.payos.paidAmount,amounts.reduce((a,b)=>a+b));
    assert.equal(saved.payos.exception?.type,amounts.length===1?"overpaid":undefined);
    assert.equal(saved.payos.excessAmount,amounts.length===1?50000:0);
    assert.equal((await stock.get()).data().quantity,8);
  });
}
