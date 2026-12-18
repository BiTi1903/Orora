import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createOrderHandler, createAdminOrdersHandler } from "../server/orders.js";
import { memoryDb, response } from "./firestore-memory.js";
import { socialShopUrl, parseVndPrice, availablePaymentMethods } from "../src/lib/commerce.js";
const env = { NEWSLETTER_SITE_ORIGIN: "https://orora.example", NEWSLETTER_ADMIN_UIDS: "owner" };
const headers = { origin: env.NEWSLETTER_SITE_ORIGIN, "content-type": "application/json", "x-forwarded-for": "192.0.2.1" };
const body = () => ({ requestId: randomUUID(), productId: "serum", quantity: 2, name: "Khách thử nghiệm", phone: "0900000000", email: "buyer@example.com", address: "Địa chỉ thử nghiệm tại Hà Nội", note: "Ghi chú thử", paymentMethod: "cod", consent: true, website: "" });
async function setup() {
  const db = memoryDb(); await db.doc("settings/home").set({shopLinks:{checkoutEnabled:true}});
  await db.collection("products").doc("serum").set({ name: "Serum", price: "250.000đ", active: true });
  await db.collection("inventory").doc("serum").set({ quantity: 100, version: 1 });
  const handler = createOrderHandler({ getDb: () => db, env, now: () => 1700000000000 });
  return { db, call: async (data, overrides = {}) => { const res = response(); await handler({ method: "POST", headers, body: data, ...overrides }, res); return res; } };
}
function admin(db, user = { uid: "owner" }, sendMail) {
  const handler = createAdminOrdersHandler({ getDb: () => db, verifyToken: async () => user, sendMail, env });
  return async (data, options = {}) => { const res = response(); await handler({ method: data ? "POST" : "GET", headers: { ...headers, authorization: "Bearer test-token" }, body: data, ...options }, res); return res; };
}

test("server prices orders from the real product and never accepts client payment claims", async () => {
  const { db, call } = await setup(); const data = { ...body(), subtotal: 1, price: 1, paymentStatus: "paid", status: "completed" };
  const res = await call(data); assert.equal(res.statusCode, 201);
  const record = (await db.collection("orders").doc(data.requestId).get()).data();
  assert.equal(record.subtotal, 500000); assert.equal(record.product.unitPrice, 250000); assert.equal(record.paymentStatus, "unpaid"); assert.equal(record.status, "new"); assert.equal(record.shippingFee, null);
  assert.equal(record.customer.phone, data.phone); assert.equal(record.paymentMethod, "cod");
  assert.equal(res.body.customer, undefined);
});

test("retries and concurrent double submissions create one order; changing the same key conflicts", async () => {
  const { db, call } = await setup(); const data = body();
  const [a, b] = await Promise.all([call(data), call(data)]);
  assert.equal(a.statusCode, 201); assert.equal(b.statusCode, 201); assert.equal(a.body.code, b.body.code);
  assert.equal((await db.collection("orders").get()).docs.length, 1);
  assert.equal((await call({ ...data, quantity: 3 })).statusCode, 409);
});

test("invalid input, cross-origin requests, inactive products and disabled payment methods are rejected", async () => {
  const { db, call } = await setup();
  for (const patch of [{ quantity: 0 }, { quantity: 1.5 }, { quantity: 21 }, { consent: false }, { phone: "invalid" }, { paymentMethod: "credit_card" }]) assert.equal((await call({ ...body(), ...patch })).statusCode, 400);
  assert.equal((await call(body(), { headers: { ...headers, origin: "https://evil.example" } })).statusCode, 403);
  assert.equal((await db.collection("orders").get()).docs.length, 0);
  await db.collection("settings").doc("home").set({ shopLinks: { checkoutEnabled: true, paymentMethods: ["bank_transfer"] } });
  assert.equal((await call(body())).statusCode, 400);
  assert.equal((await call({ ...body(), paymentMethod: "bank_transfer" })).statusCode, 201);
  await db.collection("products").doc("serum").set({ active: false }, { merge: true });
  assert.equal((await call(body())).statusCode, 404);
});

test("repeated names, phones, emails and IPs do not block new orders or their emails", async () => {
  const { db } = await setup(); let sent = 0;
  await db.collection("orderRateLimits").doc("global").set({ count: 999999, windowStart: new Date() });
  const alerts = [];
  const handler = createOrderHandler({ notifyStore: async (_ref, event) => alerts.push(event), getDb: () => db, env, sendMail: async () => { sent++; } });
  const original = body();
  const call = async (data) => { const res = response(); await handler({ method: "POST", headers, body: data }, res); return res; };
  for (let i = 0; i < 8; i++) assert.equal((await call(i === 0 ? original : { ...body(), website: "ignored legacy field" })).statusCode, 201);
  assert.equal(sent, 8);
  assert.equal((await call(original)).statusCode, 201); assert.equal(sent, 8);
  assert.equal(alerts.length, 8);
  assert.equal((await db.collection("orders").get()).docs.length, 8);
  assert.equal((await db.collection("orderRateLimits").doc("global").get()).data().count, 999999);
});

test("orders without a fixed price are explicitly left for a quote", async () => {
  const { db, call } = await setup(); await db.collection("products").doc("serum").set({ price: "Liên hệ" }, { merge: true });
  const data = body(); assert.equal((await call(data)).statusCode, 201);
  assert.equal((await db.collection("orders").doc(data.requestId).get()).data().subtotal, null);
});

test("private order data requires an allowlisted Firebase user; updates cannot rewrite customer or totals", async () => {
  const { db, call } = await setup(); const data = body(); await call(data);
  assert.equal((await admin(db)(null, { headers: {} })).statusCode, 401);
  assert.equal((await admin(db, { uid: "other" })(null)).statusCode, 403);
  const authorized = admin(db); const listed = await authorized(null);
  assert.equal(listed.statusCode, 200); assert.equal(listed.body.orders[0].requestHash, undefined);
  assert.equal((await authorized({ id: data.requestId, status: "confirmed", subtotal: 1, customer: { name: "changed" } })).statusCode, 200);
  let record = (await db.collection("orders").doc(data.requestId).get()).data();
  assert.equal(record.status, "confirmed"); assert.equal(record.customer.name, data.name); assert.equal(record.subtotal, 500000); assert.equal(record.paymentStatus, "unpaid");
  assert.equal((await authorized({ id: data.requestId, paymentStatus: "paid" })).statusCode, 200);
  record = (await db.collection("orders").doc(data.requestId).get()).data(); assert.equal(record.paymentStatus, "paid");
});

test("common shop links and price parsing reject misleading or unsupported values", () => {
  assert.equal(socialShopUrl("https://www.tiktok.com/@orora", "tiktok"), "https://www.tiktok.com/@orora");
  assert.equal(socialShopUrl("https://www.facebook.com/orora", "facebook"), "https://www.facebook.com/orora");
  for (const url of ["javascript:alert(1)", "https://facebook.com.evil.example/", "https://name@facebook.com/"]) assert.equal(socialShopUrl(url, "facebook"), null);
  assert.equal(parseVndPrice("1.290.000đ"), 1290000); assert.equal(parseVndPrice("Liên hệ"), null); assert.equal(parseVndPrice(0), 0);
  assert.deepEqual(availablePaymentMethods({ shopLinks: { checkoutEnabled: true, paymentMethods: ["cod", "cod", "fake"] } }), ["cod"]);
});

test("stale displayed prices are rejected before writing an order", async () => {
  const { db, call } = await setup();
  assert.equal((await call({ ...body(), expectedPriceText: "200.000đ" })).statusCode, 409);
  assert.equal((await db.collection("orders").get()).docs.length, 0);
});

test("admin order pagination returns the next older page without duplicates", async () => {
  const db = memoryDb();
  for (let i = 0; i < 52; i++) await db.collection("orders").doc(randomUUID()).set({ code: `TEST-${i}`, createdAt: new Date(1700000000000 + i), requestHash: "private" });
  const call = admin(db); const first = await call(null);
  assert.equal(first.body.orders.length, 50); assert.equal(first.body.orders[0].code, "TEST-51");
  const second = await call(null, { query: { cursor: first.body.nextCursor } });
  assert.equal(second.body.orders.length, 2); assert.equal(second.body.nextCursor, null);
  assert.equal(new Set([...first.body.orders, ...second.body.orders].map((item) => item.id)).size, 52);
});

test("completing an order records payment atomically and locks backward status or unpaid reversal", async () => {
  for (const paymentMethod of ["cod", "bank_transfer"]) {
    const { db, call } = await setup(); const data = { ...body(), paymentMethod }; await call(data);
    const authorized = admin(db);
    assert.equal((await authorized({ id: data.requestId, status: "completed" })).statusCode, 409);
    assert.equal((await authorized({ id: data.requestId, status: "confirmed" })).statusCode, 200);
    if (paymentMethod === "bank_transfer") {
      assert.equal((await authorized({ id: data.requestId, status: "completed" })).statusCode, 409);
      assert.equal((await authorized({ id: data.requestId, paymentStatus: "paid" })).statusCode, 200);
    }
    assert.equal((await authorized({ id: data.requestId, status: "completed", paymentStatus: "unpaid" })).statusCode, 200);
    const record = (await db.collection("orders").doc(data.requestId).get()).data();
    assert.equal(record.status, "completed"); assert.equal(record.paymentStatus, "paid");
    assert.equal(record.paymentMethod, paymentMethod); assert.equal(record.subtotal, 500000); assert.equal(record.customer.email, data.email);
    assert.equal((await authorized({ id: data.requestId, status: "shipping" })).statusCode, 409);
    assert.equal((await authorized({ id: data.requestId, status: "new" })).statusCode, 409);
    assert.equal((await authorized({ id: data.requestId, paymentStatus: "unpaid" })).statusCode, 409);
    assert.equal((await db.collection("orders").doc(data.requestId).get()).data().paymentStatus, "paid");
  }
});

test("order mail history includes existing automatic and manual events across pages and requires order authorization", async () => {
  const db = memoryDb(); const ids = [];
  for (let i = 0; i < 21; i++) {
    const id = randomUUID(); ids.push(id);
    const ref = db.collection("orders").doc(id);
    await ref.set({ code: `ORDER-${i}`, customer: { name: "Buyer", address: "Private address", email: "buyer@example.com" }, createdAt: new Date(100000 - i * 1000), requestHash: "private-hash" });
    for (const manual of [false, true]) await ref.collection("mailEvents").doc(manual ? "manual-test" : "confirmation-auto").set({ subject: "Stored receipt", text: "Exact old content", recipient: "buyer@example.com", state: manual ? "failed" : "accepted", manual, createdAt: new Date(500000 + i), updatedAt: new Date(600000 + i) });
  }
  const options = { query: { mailHistory: "1" } };
  assert.equal((await admin(db, { uid: "other" })(null, options)).statusCode, 403);
  assert.equal((await admin(db)(null, { ...options, headers: {} })).statusCode, 401);
  const page1 = await admin(db)(null, options);
  assert.equal(page1.statusCode, 200); assert.equal(page1.body.scannedOrders, 20); assert.equal(page1.body.mails.length, 40);
  assert.equal(page1.body.nextCursor, ids[19]);
  const page2 = await admin(db)(null, { query: { mailHistory: "1", cursor: page1.body.nextCursor } });
  assert.equal(page2.body.mails.length, 2); assert.equal(page2.body.nextCursor, null);
  const mails = [...page1.body.mails, ...page2.body.mails];
  assert.equal(new Set(mails.map((mail) => mail.id)).size, 42);
  assert.equal(mails.filter((mail) => mail.manual).length, 21);
  assert.ok(mails.every((mail) => mail.text === "Exact old content" && mail.requestHash === undefined && mail.customer === undefined));
});

test("Outlook order checks require order authorization and preserve immutable send history", async () => {
  const db = memoryDb(); const id = randomUUID(); const eventId = `manual-${randomUUID()}`;
  const ref = db.collection("orders").doc(id).collection("mailEvents").doc(eventId);
  await ref.set({ subject: "Original", text: "Sent body", state: "accepted", recipient: "buyer@example.com", trackingId: randomUUID() });
  let reads = 0;
  const check = async () => { reads++; return { state: "bounced", diagnosticCode: "5.7.708", checkedAt: new Date().toISOString() }; };
  const call = async (uid) => { const res = response(); const handler = createAdminOrdersHandler({ getDb: () => db, verifyToken: async () => ({ uid }), checkOutlook: check, env }); await handler({ method: "POST", headers: { ...headers, authorization: "Bearer test" }, body: { action: "checkOrderOutlook", id, eventId } }, res); return res; };
  assert.equal((await call("other")).statusCode, 403); assert.equal(reads, 0);
  assert.equal((await call("owner")).body.outlook.state, "bounced");
  await call("owner"); assert.equal(reads, 1);
  const saved = (await ref.get()).data(); assert.equal(saved.subject, "Original"); assert.equal(saved.text, "Sent body"); assert.equal(saved.state, "accepted");
});

test("order is durably saved and acknowledged before slow background email; duplicate submissions send once", async () => {
  const db = memoryDb(); await db.doc("settings/home").set({shopLinks:{checkoutEnabled:true}}); await db.collection("products").doc("serum").set({ name: "Serum", price: "250.000đ", active: true });
  let release; const gate = new Promise((resolve) => { release = resolve; }); const tasks = []; let calls = 0;
  const handler = createOrderHandler({ getDb: () => db, env, schedule: (task) => tasks.push(task), sendMail: async () => { calls++; await gate; } });
  const data = body();
  const call = async () => { const res = response(); await handler({ method: "POST", headers, body: data }, res); return res; };
  const first = await call(); assert.equal(first.statusCode, 201); assert.equal(first.body.mailStatus, "pending");
  const saved = (await db.collection("orders").doc(data.requestId).get()).data(); assert.equal(saved.code, first.body.code); assert.equal(saved.subtotal, 500000);
  const second = await call(); assert.equal(second.statusCode, 201); assert.equal(second.body.code, first.body.code);
  release(); await Promise.all(tasks);
  assert.equal(calls, 1); assert.equal((await db.collection("orders").get()).docs.length, 1);
  assert.equal((await db.collection("orders").doc(data.requestId).get()).data().confirmationMail.state, "accepted");
});

test("background confirmation failure preserves the accepted order and records admin failure", async () => {
  const db = memoryDb(); await db.doc("settings/home").set({shopLinks:{checkoutEnabled:true}}); await db.collection("products").doc("serum").set({ name: "Serum", price: "250.000đ", active: true });
  const tasks = []; const data = body();
  const handler = createOrderHandler({ getDb: () => db, env, schedule: (task) => tasks.push(task), sendMail: async () => { throw new Error("mail_smtp_auth_failed"); } });
  const res = response(); await handler({ method: "POST", headers, body: data }, res); assert.equal(res.statusCode, 201);
  await Promise.all(tasks);
  const order = (await db.collection("orders").doc(data.requestId).get()).data(); assert.equal(order.status, "new"); assert.equal(order.paymentStatus, "unpaid"); assert.equal(order.confirmationMail.state, "failed");
});

test("random order codes include the correct payment suffix and remain stable across concurrent retries", async () => {
  const db = memoryDb(); await db.doc("settings/home").set({shopLinks:{checkoutEnabled:true}}); await db.collection("products").doc("serum").set({ name: "Serum", price: "250.000đ", active: true });
  const handler = createOrderHandler({ getDb: () => db, env, chooseCodeIndex: () => 0, sendMail: async () => {} });
  const call = async (data = body()) => { const res = response(); await handler({ method: "POST", headers, body: data }, res); return res; };
  const original = body();
  const results = await Promise.all([call(original), call(), call(original), call({ ...body(), paymentMethod: "bank_transfer" })]);
  assert.deepEqual(results.map((res) => res.body.code), ["OW_0000C", "OW_9999C", "OW_0000C", "OW_0000B"]);
  assert.ok(results.every((res) => res.statusCode === 201));
  assert.equal((await db.collection("orderCodePools").doc("C").get()).data().remaining, 9998);
  assert.equal((await db.collection("orderCodePools").doc("B").get()).data().remaining, 9999);
  assert.equal((await call({ ...body(), expectedPriceText: "wrong" })).statusCode, 409);
  assert.equal((await db.collection("orderCodePools").doc("C").get()).data().remaining, 9998);
});

test("legacy codes survive retries; exhausted 4-digit pools roll over to 5-digit codes and invalid pools never reserve inventory", async () => {
  const db = memoryDb(); await db.doc("settings/home").set({shopLinks:{checkoutEnabled:true}}); await db.collection("products").doc("serum").set({ name: "Serum", price: "250.000đ", active: true });
  const handler = createOrderHandler({ getDb: () => db, env, sendMail: async () => {} });
  const call = async (data) => { const res = response(); await handler({ method: "POST", headers, body: data }, res); return res; };
  const original = body(); await call(original);
  await db.collection("orders").doc(original.requestId).set({ code: "OW22910" }, { merge: true });
  await db.collection("orderCodePools").doc("C").set({ remaining: 0, swaps: {} });
  assert.equal((await call(original)).body.code, "OW22910");
  const overflow = await call(body());
  assert.equal(overflow.statusCode, 201);
  assert.equal(overflow.body.code, "OW_10000C");
  await db.collection("orderCodePools").doc("C").set({ remaining: -1, swaps: {} });
  const inventoryBefore = (await db.collection("inventory").doc("serum").get()).data();
  assert.equal((await call(body())).statusCode, 503);
  assert.equal((await db.collection("orders").get()).docs.length, 2);
  assert.deepEqual((await db.collection("inventory").doc("serum").get()).data(), inventoryBefore);
});

test("volume price and label are trusted snapshots; choosing another volume on a retry never creates a second order", async () => {
  const { db, call } = await setup();
  const volumeOptions = [{ id: "small", label: "100 ml", price: "" }, { id: "big", label: "200 ml", price: "400.000đ" }];
  await db.collection("products").doc("serum").set({ volumeOptions }, { merge: true });
  const request = { ...body(), variantId: "big", variantLabel: "Fake label", price: 1, unitPrice: 1, expectedPriceText: "400.000đ", expectedVariantLabel: "200 ml" };
  const response = await call(request); assert.equal(response.statusCode, 201);
  const first = (await db.collection("orders").doc(request.requestId).get()).data();
  assert.equal(first.product.variantId, "big"); assert.equal(first.product.variantLabel, "200 ml");
  assert.equal(first.product.unitPrice, 400000); assert.equal(first.product.priceText, "400.000đ"); assert.equal(first.subtotal, 800000);
  assert.equal(response.body.variantLabel, "200 ml"); assert.equal(response.body.quantity, 2);
  await db.collection("products").doc("serum").set({ volumeOptions: [{ id: "small", label: "100 ml", price: "" }, { id: "big", label: "250 ml", price: "500.000đ" }] }, { merge: true });
  const retry = await call(request); assert.equal(retry.statusCode, 201); assert.equal(retry.body.subtotal, 800000); assert.equal(retry.body.variantLabel, "200 ml");
  assert.equal((await call({ ...request, variantId: "small" })).statusCode, 409);
  assert.equal((await db.collection("orders").get()).docs.length, 1);
  assert.equal((await db.collection("inventory").doc("serum").get()).data().quantity, 100);
});

test("single volumes auto-select and inherit base price, but missing/removed choices and stale prices never reserve stock", async () => {
  const { db, call } = await setup();
  const stock = () => db.collection("inventory").doc("serum").get().then(s => s.data());
  await db.collection("products").doc("serum").set({ volumeOptions: [{ id: "only", label: "40 ml", price: "" }] }, { merge: true });
  const single = { ...body(), quantity: 1 };
  assert.equal((await call(single)).statusCode, 201);
  const saved = (await db.collection("orders").doc(single.requestId).get()).data();
  assert.equal(saved.product.variantLabel, "40 ml"); assert.equal(saved.subtotal, 250000);
  const before = await stock();
  await db.collection("products").doc("serum").set({ volumeOptions: [{ id: "one", label: "40 ml", price: "" }, { id: "two", label: "100 ml", price: "450.000đ" }] }, { merge: true });
  for (const patch of [{}, { variantId: "removed" }, { variantId: {} }, { variantId: "../../products" }]) assert.equal((await call({ ...body(), ...patch })).statusCode, 400);
  assert.equal((await call({ ...body(), variantId: "two", expectedPriceText: "250.000đ" })).statusCode, 409);
  assert.equal((await call({ ...body(), variantId: "two", expectedVariantLabel: "200 ml" })).statusCode, 409);
  assert.deepEqual(await stock(), before);
  assert.equal((await db.collection("orders").get()).docs.length, 1);
});

test("products without volume options reject injected choices; invalid configured options cannot silently use the base price", async () => {
  const { db, call } = await setup();
  assert.equal((await call({ ...body(), variantId: "fake" })).statusCode, 400);
  for (const options of [[{ id: "one", label: "100 ml", price: "bad price" }], [{ id: "same", label: "100 ml" }, { id: "same", label: "200 ml" }], null]) {
    await db.collection("products").doc("serum").set({ volumeOptions: options }, { merge: true });
    assert.equal((await call({ ...body(), variantId: "one" })).statusCode, 409);
  }
  assert.equal((await db.collection("orders").get()).docs.length, 0);
});

test("format-only price changes do not reject orders, while real amount changes still require confirmation", async () => {
  const { db, call } = await setup();
  await db.collection("products").doc("serum").set({ price: "250000" }, { merge: true });
  const oldDisplay = body();
  assert.equal((await call({ ...oldDisplay, expectedPriceText: "250.000đ" })).statusCode, 201);
  assert.equal((await db.collection("orders").doc(oldDisplay.requestId).get()).data().subtotal, 500000);
  await db.collection("products").doc("serum").set({ volumeOptions: [{ id: "one", label: "100 ml", price: "400000" }] }, { merge: true });
  const variant = body();
  assert.equal((await call({ ...variant, variantId: "one", expectedPriceText: "400.000 đ" })).statusCode, 201);
  const saved = (await db.collection("orders").doc(variant.requestId).get()).data();
  assert.equal(saved.product.priceText, "400000"); assert.equal(saved.subtotal, 800000);
  await db.collection("products").doc("serum").set({ volumeOptions: [{ id: "one", label: "100 ml", price: "450000" }] }, { merge: true });
  assert.equal((await call({ ...body(), variantId: "one", expectedPriceText: "400000" })).statusCode, 409);
  assert.equal((await db.collection("orders").get()).docs.length, 2);
});

test("order creation batches stock reads and skips historical-order scans only for uncounted stock", async () => {
  const { db } = await setup();
  const transactions = db.runTransaction.bind(db), batches = [];
  let historyReads = 0;
  db.runTransaction = work => transactions(tx => work({
    ...tx,
    getAll: (...refs) => { batches.push(refs.map(ref => ref.path)); return tx.getAll(...refs); },
    get: ref => { if (!ref.path) historyReads++; return tx.get(ref); },
  }));
  const handler = createOrderHandler({ getDb: () => db, env, schedule: () => {} });
  const place = async () => { const res = response(); await handler({ method: "POST", headers, body: body() }, res); return res; };
  await db.collection("inventory").doc("serum").set({ quantity: null, version: 1 });
  assert.equal((await place()).statusCode, 201);
  assert.equal(historyReads, 0);
  assert.ok(batches.some(paths => paths.includes("products/serum") && paths.includes("inventory/serum")));
  assert.equal((await db.collection("inventory").doc("serum").get()).data().version, 2);
  await db.collection("inventory").doc("serum").set({ quantity: 3, version: 2 });
  assert.equal((await place()).statusCode, 409);
  assert.equal(historyReads, 1, "finite stock still checks prior pending orders before accepting");
  assert.equal((await db.collection("orders").get()).docs.length, 1);
});

test("recent bounce summary returns a single entry per checked order and history caps events", async () => {
  const db = memoryDb();
  const id = randomUUID();
  const ref = db.collection("orders").doc(id);
  await ref.set({ code: "OW_TEST", createdAt: new Date() });
  for (let i = 0; i < 55; i++) {
    await ref.collection("mailEvents").doc(`event-${i}`).set({
      text: "Private content", createdAt: new Date(1000 + i),
      outlook: i < 2 ? { state: "bounced" } : { state: "submitted" },
    });
  }
  const summary = await admin(db)(null, { query: { mailBounceSummary: "1" } });
  assert.deepEqual(summary.body, { bounced: [{ orderId: id, orderCode: "OW_TEST" }], scannedOrders: 1 });
  const history = await admin(db)(null, { query: { mailHistory: "1" } });
  assert.equal(history.body.mails.length, 50);
  assert.equal(history.body.mails[0].id, `${id}/event-54`);
});

test("order creation rate limits by IP (8/min) and recipient email (5/day) with Retry-After", async () => {
  const { db } = await setup();
  const handler = createOrderHandler({
    getDb: () => db,
    env: { ...env, CHAT_RATE_LIMIT_SALT: "test-salt" },
    now: () => 1700000000000,
    schedule: () => {},
  });
  const place = async (ip, email) => {
    const res = response();
    await handler({ method: "POST", headers: { ...headers, "x-forwarded-for": ip }, body: { ...body(), email } }, res);
    return res;
  };
  for (let i = 0; i < 8; i++) assert.equal((await place("198.51.100.1", `ip-${i}@example.com`)).statusCode, 201);
  const ipBlocked = await place("198.51.100.1", "ip-8@example.com");
  assert.equal(ipBlocked.statusCode, 429);
  assert.ok(Number(ipBlocked.headers["Retry-After"]) > 0);
  for (let i = 0; i < 5; i++) assert.equal((await place(`203.0.113.${i + 1}`, "target@example.com")).statusCode, 201);
  const emailBlocked = await place("203.0.113.6", "target@example.com");
  assert.equal(emailBlocked.statusCode, 429);
  assert.ok(Number(emailBlocked.headers["Retry-After"]) > 0);
});

test("replaying the same requestId after timeout returns 201 without consuming rate-limit budget", async () => {
  const { db } = await setup();
  const handler = createOrderHandler({
    getDb: () => db,
    env: { ...env, CHAT_RATE_LIMIT_SALT: "test-salt" },
    now: () => 1700000000000,
    schedule: () => {},
  });
  const payload = body();
  let code;
  for (let i = 0; i < 10; i++) {
    const res = response();
    await handler({ method: "POST", headers: { ...headers, "x-forwarded-for": "198.51.100.77" }, body: payload }, res);
    assert.equal(res.statusCode, 201);
    if (!code) code = res.body.code;
    else assert.equal(res.body.code, code);
  }
  assert.equal((await db.collection("orders").get()).docs.length, 1);
});

test("inventory reserved counter avoids historical order scans on subsequent orders and decrements on cancel", async () => {
  const { db } = await setup();
  const transactions = db.runTransaction.bind(db);
  let historyReads = 0;
  db.runTransaction = work => transactions(tx => work({
    ...tx,
    get: ref => { if (!ref.path) historyReads++; return tx.get(ref); },
  }));
  await db.collection("inventory").doc("serum").set({ quantity: 10, reserved: 0, version: 1 });
  const handler = createOrderHandler({ getDb: () => db, env, schedule: () => {} });
  const place = async () => { const payload = body(); const res = response(); await handler({ method: "POST", headers, body: payload }, res); return { res, id: payload.requestId }; };
  const first = await place();
  assert.equal(first.res.statusCode, 201);
  assert.equal(historyReads, 0, "counter already initialized so no historical orders scan needed");
  assert.equal((await db.collection("inventory").doc("serum").get()).data().reserved, 2);
  const second = await place();
  assert.equal(second.res.statusCode, 201);
  assert.equal(historyReads, 0);
  assert.equal((await db.collection("inventory").doc("serum").get()).data().reserved, 4);
  const cancelRes = await admin(db)({ id: first.id, status: "cancelled" });
  assert.equal(cancelRes.statusCode, 200);
  assert.equal((await db.collection("inventory").doc("serum").get()).data().reserved, 2);
});

test("admin summary returns per-status counts, adminUsers requires enabled===true, and whoami scopes permissions", async () => {
  const { db, call } = await setup();
  const o1 = body(), o2 = body();
  assert.equal((await call(o1)).statusCode, 201);
  assert.equal((await call(o2)).statusCode, 201);
  assert.equal((await admin(db)({ id: o2.requestId, status: "cancelled" })).statusCode, 200);
  // Cancelled order cannot be marked paid later (e.g. from another stale admin tab).
  const latePaid = await admin(db)({ id: o2.requestId, paymentStatus: "paid" });
  assert.equal(latePaid.statusCode, 409);
  assert.equal((await db.collection("orders").doc(o2.requestId).get()).data().paymentStatus, "unpaid");

  const summary = await admin(db)(null, { query: { summary: "1" } });
  assert.equal(summary.statusCode, 200);
  assert.deepEqual(summary.body.counts, { all: 2, new: 1, confirmed: 0, shipping: 0, completed: 0, cancelled: 1 });

  await db.collection("adminUsers").doc("fs-admin").set({ enabled: true });
  await db.collection("adminUsers").doc("disabled-admin").set({ enabled: false });
  await db.collection("adminUsers").doc("legacy-active").set({ active: true });
  const makeHandler = (uid, customEnv = { NEWSLETTER_SITE_ORIGIN: env.NEWSLETTER_SITE_ORIGIN }) => createAdminOrdersHandler({
    getDb: () => db,
    verifyToken: async () => ({ uid, email: `${uid}@orora.example` }),
    env: customEnv,
  });
  const callGet = async (handler, query) => {
    const res = response();
    await handler({ method: "GET", headers: { ...headers, authorization: "Bearer token" }, query }, res);
    return res;
  };
  const enabledRes = await callGet(makeHandler("fs-admin"), { whoami: "1" });
  assert.equal(enabledRes.statusCode, 200);
  assert.deepEqual(enabledRes.body.permissions, { orders: true, newsletter: true, full: true });
  assert.equal((await callGet(makeHandler("disabled-admin"), { whoami: "1" })).statusCode, 403);
  assert.equal((await callGet(makeHandler("disabled-admin"), {})).statusCode, 403);
  assert.equal((await callGet(makeHandler("legacy-active"), { whoami: "1" })).statusCode, 403);

  // Scoped env UIDs: newsletter-only admin passes whoami with newsletter permission but is blocked from orders API.
  const splitEnv = { NEWSLETTER_SITE_ORIGIN: env.NEWSLETTER_SITE_ORIGIN, ORDER_ADMIN_UIDS: "orders-only", NEWSLETTER_ADMIN_UIDS: "mail-only" };
  const mailWho = await callGet(makeHandler("mail-only", splitEnv), { whoami: "1" });
  assert.equal(mailWho.statusCode, 200);
  assert.deepEqual(mailWho.body.permissions, { orders: false, newsletter: true, full: false });
  assert.equal((await callGet(makeHandler("mail-only", splitEnv), {})).statusCode, 403);
  const orderWho = await callGet(makeHandler("orders-only", splitEnv), { whoami: "1" });
  assert.equal(orderWho.statusCode, 200);
  assert.deepEqual(orderWho.body.permissions, { orders: true, newsletter: false, full: false });
});

test("multi-item cart orders combine totals, reserve/deduct/release inventory per product, and support retries", async () => {
  const { db, call } = await setup();
  await db.collection("products").doc("cream").set({ name: "Kem dưỡng", price: "320.000đ", active: true });
  await db.collection("inventory").doc("cream").set({ tracked: true, quantity: 10, reserved: 0, lowStockThreshold: 2 });
  const multiReq = {
    ...body(),
    items: [
      { productId: "serum", quantity: 2, expectedPriceText: "250.000đ" },
      { productId: "cream", quantity: 3, expectedPriceText: "320.000đ" },
    ],
  };
  delete multiReq.productId;
  delete multiReq.quantity;
  const created = await call(multiReq);
  assert.equal(created.statusCode, 201);
  assert.equal(created.body.subtotal, 2 * 250000 + 3 * 320000);
  assert.equal(created.body.quantity, 5);
  assert.equal(created.body.items.length, 2);
  assert.equal((await db.collection("inventory").doc("serum").get()).data().reserved, 2);
  assert.equal((await db.collection("inventory").doc("cream").get()).data().reserved, 3);
  // Idempotent retry returns the same order without double-reserving stock
  const retry = await call(multiReq);
  assert.equal(retry.statusCode, 201);
  assert.equal(retry.body.code, created.body.code);
  assert.equal((await db.collection("inventory").doc("serum").get()).data().reserved, 2);
  assert.equal((await db.collection("inventory").doc("cream").get()).data().reserved, 3);
  // Marking order paid deducts both products
  assert.equal((await admin(db)({ id: multiReq.requestId, paymentStatus: "paid" })).statusCode, 200);
  assert.equal((await db.collection("inventory").doc("serum").get()).data().quantity, 98);
  assert.equal((await db.collection("inventory").doc("serum").get()).data().reserved, 0);
  assert.equal((await db.collection("inventory").doc("cream").get()).data().quantity, 7);
  assert.equal((await db.collection("inventory").doc("cream").get()).data().reserved, 0);
  // Cancellation of a new multi-item order releases both reservations
  const cancelReq = { ...multiReq, requestId: crypto.randomUUID() };
  assert.equal((await call(cancelReq)).statusCode, 201);
  assert.equal((await db.collection("inventory").doc("serum").get()).data().reserved, 2);
  assert.equal((await db.collection("inventory").doc("cream").get()).data().reserved, 3);
  assert.equal((await admin(db)({ id: cancelReq.requestId, status: "cancelled" })).statusCode, 200);
  assert.equal((await db.collection("inventory").doc("serum").get()).data().reserved, 0);
  assert.equal((await db.collection("inventory").doc("cream").get()).data().reserved, 0);
});

test("status transitions send the saved shipping and thank-you emails once each", async () => {
  const { db, call } = await setup();
  const data = body();
  await call(data);
  const messages = [];
  const update = admin(db, undefined, async (recipient, message) => {
    assert.equal(recipient, data.email);
    messages.push(message);
  });
  await db.collection("newsletterTemplates").doc("builtin-order-thankyou").set({
    name:"Sau giao", subject:"Cảm ơn {{customerName}}", text:"Gợi ý đã sửa cho {{productName}}", revision:2,
  });
  for (const status of ["shipping", "completed"]) {
    const result = await update({id:data.requestId,status});
    assert.equal(result.body.mailState, "accepted", JSON.stringify(result.body));
    await update({id:data.requestId,status});
    const event = await db.collection("orders").doc(data.requestId).collection("mailEvents").doc("status-" + status).get();
    assert.equal(event.data().state,"accepted");
  }
  assert.equal(messages.length,2);
  assert.match(messages[0].subject,/đang trên đường giao/);
  assert.ok(messages[1].subject.includes(data.name));
  assert.match(messages[1].html,/Gợi ý đã sửa/);
});

test("delivery mail failure is reported without reverting shipping or repeating the submission", async () => {
  const { db, call } = await setup();
  const data = body();
  await call(data);
  let attempts = 0;
  const update = admin(db, undefined, async () => { attempts++; throw new Error("mail_auth_failed"); });
  const result = await update({id:data.requestId, status:"shipping"});
  assert.equal(result.statusCode,200);
  assert.equal(result.body.mailState,"failed");
  assert.match(result.body.message,/thất bại/);
  const order = db.collection("orders").doc(data.requestId);
  assert.equal((await order.get()).data().status,"shipping");
  assert.equal((await order.collection("mailEvents").doc("status-shipping").get()).data().state,"failed");
  await update({id:data.requestId,status:"shipping"});
  assert.equal(attempts,1);
});

test("pending orders can page past fifty completed orders while the status index builds", async () => {
  const db = memoryDb();
  const orders = db.collection("orders");
  const oldest = randomUUID();
  await orders.doc(oldest).set({status:"new", createdAt:new Date(1)});
  for (let i = 0; i < 50; i++) {
    await orders.doc(randomUUID()).set({status:"completed", createdAt:new Date(i + 2)});
  }
  const unavailable = {
    orderBy() { return this; }, limit() { return this; }, startAfter() { return this; },
    async get() { throw Object.assign(new Error("query requires an index"), {code:9}); },
  };
  const call = admin({collection:() => ({...orders, where:() => unavailable})});
  const first = await call(null,{query:{status:"new"}});
  assert.deepEqual(first.body.orders, []);
  assert.ok(first.body.nextCursor);
  const next = await call(null,{query:{status:"new",cursor:first.body.nextCursor}});
  assert.deepEqual(next.body.orders.map(order => order.id), [oldest]);
  assert.equal(next.body.nextCursor, null);
});

test("validated promotions discount trusted prices and consume a single use on replay",async()=>{
  const {db,call}=await setup();
  const staff=admin(db);
  const rule={action:"savePromotion",code:"thanks",active:true,minimum:300000,limit:1,type:"percent",value:10,expires:""};
  assert.equal((await staff(rule)).statusCode,200);
  assert.equal((await staff(rule)).statusCode,409);
  const quote=await call({action:"quotePromotion",code:"Thanks",subtotal:500000});
  assert.equal(quote.body.discount,50000);
  const order={...body(),promotionCode:"Thanks",expectedDiscount:50000};
  assert.equal((await call({...order,expectedDiscount:99999})).statusCode,409);
  assert.equal((await call(order)).body.discount,50000);
  assert.equal((await call(order)).statusCode,201);
  assert.equal((await call({...order,requestId:randomUUID()})).statusCode,400);
  assert.equal((await db.collection("promotions").doc("THANKS").get()).data().used,1);
  const usage=await staff(null,{query:{promotionUsage:"thanks"}});
  assert.equal(usage.statusCode,200);
  assert.equal(usage.body.code,"THANKS");
  assert.equal(usage.body.orders.length,1);
  assert.equal(usage.body.orders[0].customerEmail,order.email);
  assert.equal(usage.body.totalDiscount,50000);
  const del=await staff({action:"deletePromotion",code:"THANKS"});
  assert.equal(del.statusCode,200);
  assert.equal((await db.collection("promotions").doc("THANKS").get()).exists,false);
  assert.equal((await staff({action:"deletePromotion",code:"THANKS"})).statusCode,404);
  assert.equal((await db.collection("orders").doc(order.requestId).get()).data().discount,50000);
  assert.equal((await staff(rule)).statusCode,200);
  const newer = {...order,requestId:randomUUID()};
  assert.equal((await call(newer)).statusCode,201);
  assert.equal((await staff({id:order.requestId,status:"cancelled"})).statusCode,200);
  assert.equal((await db.doc("promotions/THANKS").get()).data().used,1);
  assert.deepEqual((await staff(null,{query:{promotionUsage:"thanks"}})).body.orders.map(o=>o.id),[newer.requestId]);
});

test("checkout newsletter consent is optional and preserves suppression",async()=>{
  const {db,call}=await setup();
  const data=body();
  await call(data);
  const contacts=db.collection("newsletterSubscribers");
  assert.equal((await contacts.get()).docs.length,0);
  assert.equal((await call({...body(),marketingConsent:true})).statusCode,201);
  const [contact]=(await contacts.get()).docs;
  assert.equal(contact.data().source,"checkout");
  await contacts.doc(contact.id).set({status:"unsubscribed"},{merge:true});
  await call({...body(),marketingConsent:true});
  assert.equal((await contacts.doc(contact.id).get()).data().status,"unsubscribed");
});

test('retry reports original consent if the order was already accepted',async()=>{
  const {call,db}=await setup();
  const data={...body(),marketingConsent:true};
  const first=await call(data);
  const retry=await call({...data,marketingConsent:false});
  assert.equal(retry.statusCode,409);assert.ok(retry.body.message.includes(first.body.code));
  assert.equal((await db.collection('orders').get()).docs.length,1);
});

test("Gmail aliases share a promotion redemption and a rejected order consumes no use", async () => {
  const { db, call } = await setup();
  const staff = admin(db);
  const rule = { action:"savePromotion", code:"alias", active:true, minimum:0, perEmail:1, limit:10, type:"percent", value:10, expires:"" };
  assert.equal((await staff(rule)).statusCode, 200);
  const first = { ...body(), email:"first.last+one@gmail.com", promotionCode:"alias", expectedDiscount:50000 };
  assert.equal((await call(first)).statusCode, 201);
  const second = { ...first, requestId:randomUUID(), email:"firstlast+two@googlemail.com" };
  assert.equal((await call(second)).statusCode, 400);
  assert.equal((await db.collection("orders").doc(second.requestId).get()).exists, false);
  assert.equal((await db.collection("promotions").doc("ALIAS").get()).data().used, 1);
  // quotePromotion checks perEmail when email is provided
  const blockedQuote = await call({ action: "quotePromotion", code: "alias", subtotal: 500000, email: "firstlast+three@gmail.com" });
  assert.equal(blockedQuote.statusCode, 400);
  // Cancelling the order refunds promo usage so the customer can re-apply the code
  const cancelled = await staff({ id: first.requestId, status: "cancelled" });
  assert.equal(cancelled.statusCode, 200);
  assert.equal((await db.collection("promotions").doc("ALIAS").get()).data().used, 0);
  const reQuoted = await call({ action: "quotePromotion", code: "alias", subtotal: 500000, email: "firstlast+three@gmail.com" });
  assert.equal(reQuoted.statusCode, 200);
  assert.equal(reQuoted.body.discount, 50000);
});

test("admin shipping update saves trackingCode atomically before shipping mail and checkOrderOutlook accepts payment-reminder", async () => {
  const { db, call } = await setup();
  const req = body();
  assert.equal((await call(req)).statusCode, 201);
  const sent = [];
  const staffHandler = createAdminOrdersHandler({
    getDb: () => db,
    verifyToken: async () => ({ uid: "admin-1", email: "admin@ororavn.com" }),
    sendMail: async (to, msg) => { sent.push({ to, msg }); return { trackingId: "t-1", internetMessageId: "<t-1@ororavn.com>" }; },
    checkOutlook: async () => ({ state: "sent", checkedAt: new Date().toISOString() }),
    env: { ...env, ORDER_ADMIN_UIDS: "admin-1" },
  });
  const invoke = async (payload) => {
    const res = response();
    await staffHandler({ method: "POST", headers: { authorization: "Bearer ok", origin: env.NEWSLETTER_SITE_ORIGIN, "content-type": "application/json" }, body: payload }, res);
    return res;
  };
  const shipped = await invoke({ id: req.requestId, status: "shipping", trackingCode: "GHN998877" });
  assert.equal(shipped.statusCode, 200);
  assert.equal(shipped.body.trackingCode, "GHN998877");
  assert.equal(sent.length, 1);
  assert.match(sent[0].msg.text, /GHN998877/);

  await db.collection("orders").doc(req.requestId).collection("mailEvents").doc("payment-reminder").set({ state: "accepted", trackingId: "rem-1", recipient: req.email, createdAt: new Date() });
  const checked = await invoke({ action: "checkOrderOutlook", id: req.requestId, eventId: "payment-reminder" });
  assert.equal(checked.statusCode, 200);
  assert.equal(checked.body.outlook.state, "sent");
});

test("checkout defaults closed and stops new orders without losing existing receipts",async()=>{
  const {db,call}=await setup();
  const home=db.doc("settings/home");
  const original=body();
  assert.equal((await call(original)).statusCode,201);
  for(const shopLinks of [{},{checkoutEnabled:false,paymentMethods:["cod","bank_transfer"]}]) {
    await home.set({shopLinks});
    for(const paymentMethod of ["cod","bank_transfer"])assert.equal((await call({...body(),paymentMethod})).statusCode,409);
    assert.equal((await call(original)).statusCode,201);
  }
  assert.equal((await db.collection("orders").get()).docs.length,1);
  await home.set({shopLinks:{checkoutEnabled:true,paymentMethods:["cod"]}});
  assert.equal((await call(body())).statusCode,201);
});

test("a fully discounted order ships without collecting money, but shipping charges remain payable", async () => {
  for (const fee of [0, 20000]) {
    const {db, call} = await setup();
    await db.doc("settings/home").set({
      shopLinks:{ checkoutEnabled:true, paymentMethods:["cod","bank_transfer"] },
      shippingSettings:{enabled:true, freeAbove:fee === 0 ? 400000 : 900000, defaultFee:20000},
    });
    const staff = admin(db);
    const rule = {action:"savePromotion", code:"THANKS", active:true, minimum:300000, limit:1, type:"percent", value:100, expires:""};
    assert.equal((await staff(rule)).statusCode, 200);
    const input = {...body(), provinceCode:"01", wardCode:"00004", addressDetail:"Số 2 đường ABC",
      promotionCode:"THANKS", expectedDiscount:500000, paymentMethod:"bank_transfer"};
    const created = await call(input);
    assert.equal(created.statusCode, 201);
    assert.equal(created.body.totalAmount, fee);
    assert.equal(created.body.paymentStatus, fee ? "unpaid" : "not_required");
    if (!fee) {
      assert.equal(created.body.message,"Không cần thanh toán");
      assert.equal(created.body.payos, undefined);
      assert.equal((await staff({id:input.requestId,paymentStatus:"paid"})).statusCode,409);
    }
    const ship = await staff({id:input.requestId,status:"shipping"});
    assert.equal(ship.statusCode, fee ? 409 : 200);
    if (!fee) {
      const done = await staff({id:input.requestId,status:"completed"});
      assert.equal(done.statusCode,200);
      const order = (await db.doc("orders/"+input.requestId).get()).data();
      assert.equal(order.paymentStatus,"not_required");
      assert.equal(order.inventory.state,"deducted");
      assert.equal(order.paidAt,undefined);
    }
  }
});
