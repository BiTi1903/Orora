import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createOrderHandler, createAdminOrdersHandler } from "../server/orders.js";
import { createReviewHandler, reviewToken, validReviewToken, reviewDisplayName } from "../server/reviews.js";
import { createCatalogHandler } from "../server/storefront-catalog.js";
import { memoryDb, response } from "./firestore-memory.js";

const ENV = { NEWSLETTER_SITE_ORIGIN: "https://orora.example", NEWSLETTER_ADMIN_UIDS: "owner", CRON_SECRET: "cron", CHAT_RATE_LIMIT_SALT: "salt" };
const HEADERS = { origin: ENV.NEWSLETTER_SITE_ORIGIN, "content-type": "application/json", "x-forwarded-for": "198.51.100.9" };
const DAY = 86400000;

async function setup() {
  const db = memoryDb();
  await db.collection("products").doc("serum").set({ name: "Serum", price: "250.000đ", active: true });
  await db.collection("products").doc("gel").set({ name: "Gel", price: "150.000đ", active: true });
  await db.collection("inventory").doc("serum").set({ quantity: 50, version: 1 });
  await db.collection("inventory").doc("gel").set({ quantity: 50, version: 1 });
  await db.collection("settings").doc("home").set({ shopLinks: { checkoutEnabled: true, paymentMethods: ["cod"] } });
  let clock = Date.parse("2026-12-01T03:00:00Z");
  const mails = [];
  const sendMail = async (to, message) => { mails.push({ to, message }); return { trackingId: randomUUID() }; };
  const shop = createOrderHandler({ getDb: async () => db, env: ENV, now: () => clock, sendMail });
  const admin = createAdminOrdersHandler({ getDb: () => db, verifyToken: async () => ({ uid: "owner", email: "owner@example.com" }), env: ENV, sendMail, clock: () => clock });
  const reviews = createReviewHandler({ getDb: async () => db, env: ENV, now: () => clock });
  const adminCall = async (body, query) => { const res = response(); await admin({ method: body ? "POST" : "GET", headers: { ...HEADERS, authorization: "Bearer t" }, body, query }, res); return res; };
  const placeOrder = async () => {
    const requestId = randomUUID();
    const res = response();
    await shop({ method: "POST", query: {}, headers: HEADERS, body: { requestId, items: [{ productId: "serum", quantity: 1 }, { productId: "gel", quantity: 2 }], name: "Nguyễn Minh Anh", phone: "0901234567", email: "anh@example.com", address: "123 Nguyễn Huệ, Quận 1", paymentMethod: "cod", consent: true } }, res);
    assert.equal(res.statusCode, 201, JSON.stringify(res.body));
    return requestId;
  };
  const complete = async (id) => { for (const status of ["confirmed", "completed"]) assert.equal((await adminCall({ id, status })).statusCode, 200); };
  const dispatch = async () => { const res = response(); await shop({ method: "GET", query: { dispatchReviewInvites: "1" }, headers: { authorization: "Bearer cron" } }, res); return res; };
  return { db, mails, adminCall, reviews, placeOrder, complete, dispatch, tick: (ms) => { clock += ms; } };
}

test("review links are signed per order and display names hide the full name", () => {
  const id = randomUUID();
  const token = reviewToken(id, ENV);
  assert.equal(validReviewToken(id, token, ENV), true);
  assert.equal(validReviewToken(randomUUID(), token, ENV), false);
  assert.equal(validReviewToken(id, token.slice(0, -1) + (token.at(-1) === "A" ? "B" : "A"), ENV), false);
  assert.equal(reviewDisplayName("Nguyễn Minh Anh"), "Anh N.");
  assert.equal(reviewDisplayName(""), "Khách hàng ORORA");
});

test("completed orders get one invite after the delay; customers review; admin approves; catalog shows verified rating", async () => {
  const ctx = await setup();
  // An order completed before the feature (no completedAt) is never invited.
  const legacy = await ctx.placeOrder();
  await ctx.db.collection("orders").doc(legacy).set({ status: "completed" }, { merge: true });
  const id = await ctx.placeOrder();
  await ctx.complete(id);
  assert.ok((await ctx.db.collection("orders").doc(id).get()).data().completedAt, "completion time recorded");
  ctx.mails.length = 0;
  assert.equal((await ctx.dispatch()).body.sent, 0, "not before the delay");
  ctx.tick(5 * DAY + 1000);
  const sent = await ctx.dispatch();
  assert.equal(sent.body.sent, 1);
  assert.equal(ctx.mails.length, 1);
  const mail = ctx.mails[0].message;
  assert.match(mail.subject, /bạn thấy sản phẩm ORORA thế nào/);
  const link = /https:\/\/orora\.example\/danh-gia\?o=([a-f0-9-]+)&amp;t=([A-Za-z0-9_-]+)/.exec(mail.html);
  assert.ok(link, "html has the review button");
  assert.match(mail.text, /Viết đánh giá tại: https:\/\/orora\.example\/danh-gia\?o=/);
  assert.equal((await ctx.dispatch()).body.sent, 0, "only one invite per order");

  const [, o, t] = link;
  const get = async () => { const res = response(); await ctx.reviews({ method: "GET", query: { o, t }, headers: {} }, res); return res; };
  const post = async (body) => { const res = response(); await ctx.reviews({ method: "POST", query: {}, headers: HEADERS, body: { o, t, ...body } }, res); return res; };
  const page = await get();
  assert.equal(page.statusCode, 200);
  assert.deepEqual(page.body.items.map((item) => item.productId), ["serum", "gel"]);
  assert.equal(page.body.displayName, "Anh N.");
  assert.equal((await post({ reviews: [{ productId: "serum", rating: 5, text: "ngắn" }] })).statusCode, 400);
  assert.equal((await post({ reviews: [{ productId: "serum", rating: 9, text: "Rất thích, da mịn hẳn." }] })).statusCode, 400);
  const ok = await post({ reviews: [{ productId: "serum", rating: 5, text: "Rất thích, da mịn hẳn sau 1 tuần." }, { productId: "gel", rating: 4, text: "Thơm nhẹ, thấm nhanh, sẽ mua lại." }, { productId: "not-in-order", rating: 1, text: "Không thuộc đơn này." }] });
  assert.equal(ok.statusCode, 200, JSON.stringify(ok.body));
  assert.equal(ok.body.count, 2);
  const badToken = response();
  await ctx.reviews({ method: "GET", query: { o, t: "x".repeat(32) }, headers: {} }, badToken);
  assert.equal(badToken.statusCode, 403);

  const pending = await ctx.adminCall(null, { reviews: "pending" });
  assert.equal(pending.body.reviews.length, 2);
  assert.equal((await ctx.adminCall(null, { reviewPendingCount: "1" })).body.count, 2);
  const serum = pending.body.reviews.find((item) => item.productId === "serum");
  const approve = await ctx.adminCall({ action: "moderateReview", id: serum.id, status: "approved", reply: "Cảm ơn bạn!" });
  assert.equal(approve.statusCode, 200);
  const gel = pending.body.reviews.find((item) => item.productId === "gel");
  await ctx.adminCall({ action: "moderateReview", id: gel.id, status: "rejected" });
  // Approved reviews can no longer be edited by the customer.
  const edit = await post({ reviews: [{ productId: "serum", rating: 1, text: "Sửa lại sau khi đã duyệt." }] });
  assert.equal(edit.statusCode, 400);

  const catalog = createCatalogHandler({ getDb: () => ctx.db });
  const res = response();
  await catalog({ method: "GET", headers: {} }, res);
  const product = res.body.products.find((item) => item.id === "serum");
  assert.deepEqual(product.reviewSummary, { count: 1, average: 5 });
  assert.equal(product.verifiedReviews[0].name, "Anh N.");
  assert.equal(product.verifiedReviews[0].reply, "Cảm ơn bạn!");
  assert.equal(res.body.products.find((item) => item.id === "gel").reviewSummary, undefined, "rejected reviews stay hidden");
});

test("reviews are refused for orders that are not completed and invites respect the off switch", async () => {
  const ctx = await setup();
  const id = await ctx.placeOrder();
  const res = response();
  await ctx.reviews({ method: "GET", query: { o: id, t: reviewToken(id, ENV) }, headers: {} }, res);
  assert.equal(res.statusCode, 409);
  await ctx.db.collection("settings").doc("home").set({ reviewInvites: { enabled: false } }, { merge: true });
  await ctx.complete(id);
  ctx.tick(10 * DAY);
  const off = await ctx.dispatch();
  assert.equal(off.body.disabled, true);
  assert.equal(off.body.sent, 0);
});
