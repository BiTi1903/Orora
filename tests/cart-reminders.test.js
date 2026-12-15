import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { createOrderHandler } from "../server/orders.js";
import { memoryDb, response } from "./firestore-memory.js";
import { cartRowsFromLink, mergeCartRows } from "../src/lib/cart-copy.js";

const ENV = { NEWSLETTER_SITE_ORIGIN: "https://orora.example", CRON_SECRET: "cron", CHAT_RATE_LIMIT_SALT: "salt" };
const HEADERS = { origin: ENV.NEWSLETTER_SITE_ORIGIN, "content-type": "application/json", "x-forwarded-for": "198.51.100.20" };
const HOUR = 3600000;

async function setup(home = {}) {
  const db = memoryDb();
  await db.collection("products").doc("serum").set({ name: "Serum Sakura", price: "250.000đ", image: "https://res.cloudinary.com/x/serum.jpg", active: true });
  await db.collection("inventory").doc("serum").set({ quantity: 20, version: 1 });
  await db.collection("settings").doc("home").set({ shopLinks: { checkoutEnabled: true, paymentMethods: ["cod"] }, ...home });
  let clock = Date.parse("2026-12-02T03:00:00Z");
  const mails = [];
  const handler = createOrderHandler({ getDb: async () => db, env: ENV, now: () => clock, sendMail: async (to, message) => { mails.push({ to, message }); return { trackingId: randomUUID() }; } });
  const post = async (body) => { const res = response(); await handler({ method: "POST", query: {}, headers: HEADERS, body }, res); return res; };
  const dispatch = async () => { const res = response(); await handler({ method: "GET", query: { dispatchCartReminders: "1" }, headers: { authorization: "Bearer cron" } }, res); return res; };
  const draft = (overrides = {}) => post({ action: "saveCheckoutDraft", draftId: randomUUID(), email: "khach@example.com", name: "Nguyễn Minh Anh", items: [{ productId: "serum", variantId: "", quantity: 2 }], ...overrides });
  return { db, mails, post, dispatch, draft, tick: (ms) => { clock += ms; } };
}

test("an unfinished checkout gets exactly one reminder with a link that restores the cart", async () => {
  const ctx = await setup();
  const saved = await ctx.draft();
  assert.equal(saved.statusCode, 200);
  assert.equal((await ctx.dispatch()).body.sent, 0, "not before the delay");
  ctx.tick(2 * HOUR + 1000);
  const run = await ctx.dispatch();
  assert.equal(run.body.sent, 1);
  const mail = ctx.mails[0].message;
  assert.match(mail.subject, /giỏ hàng ORORA của bạn vẫn đang chờ/);
  assert.match(mail.html, /Serum Sakura/);
  assert.match(mail.html, />Hoàn tất đơn hàng</);
  const link = /href="(https:\/\/orora\.example\/\?cart=[^"]+)"/.exec(mail.html)[1].replaceAll("&amp;", "&");
  assert.deepEqual(cartRowsFromLink(new URL(link).search), [{ id: "serum", variantId: "", quantity: 2 }]);
  assert.match(mail.text, /Hoàn tất đơn hàng: https:\/\/orora\.example\/\?cart=serum%7E%7E2/);
  assert.doesNotMatch(mail.html, /Tổng thanh toán/, "no misleading totals before shipping is known");
  assert.equal((await ctx.dispatch()).body.sent, 0, "never twice");
});

test("no reminder when the customer ordered (same session or same email) or unsubscribed, or when disabled", async () => {
  const ctx = await setup();
  const draftId = randomUUID();
  await ctx.draft({ draftId });
  const order = await ctx.post({ requestId: draftId, productId: "serum", quantity: 2, name: "Nguyễn Minh Anh", phone: "0901234567", email: "khach@example.com", address: "123 Nguyễn Huệ, Quận 1", paymentMethod: "cod", consent: true });
  assert.equal(order.statusCode, 201);
  assert.ok((await ctx.db.collection("checkoutDrafts").doc(draftId).get()).data().convertedAt, "draft marked converted");
  assert.equal((await ctx.draft({ draftId })).statusCode, 200, "saving again after ordering is ignored");
  await ctx.draft({ email: "khach@example.com" }); // another session, same email, after the order
  await ctx.draft({ email: "da-huy@example.com" });
  await ctx.db.collection("newsletterSubscribers").doc(createHash("sha256").update("da-huy@example.com").digest("hex")).set({ status: "unsubscribed" });
  ctx.tick(3 * HOUR);
  const run = await ctx.dispatch();
  assert.equal(run.body.sent, 0);
  assert.equal(ctx.mails.filter((item) => /giỏ hàng/.test(item.message.subject)).length, 0);

  const off = await setup({ cartReminders: { enabled: false } });
  assert.equal((await off.draft()).body.disabled, true);
  off.tick(3 * HOUR);
  assert.equal((await off.dispatch()).body.disabled, true);
});

test("restoring merges into the existing cart without duplicating rows", () => {
  assert.deepEqual(cartRowsFromLink("?cart=serum~30ml~2,bad id~~1,gel~~25"), [{ id: "serum", variantId: "30ml", quantity: 2 }]);
  assert.deepEqual(mergeCartRows([{ id: "serum", variantId: "30ml", quantity: 1 }], [{ id: "serum", variantId: "30ml", quantity: 2 }, { id: "gel", variantId: "", quantity: 1 }]), [{ id: "serum", variantId: "30ml", quantity: 2 }, { id: "gel", variantId: "", quantity: 1 }]);
  assert.equal(cartRowsFromLink("?utm_source=email"), null);
});

test("newest recipient wins even if saves arrive in reverse order", async () => {
  const ctx = await setup(), draftId = randomUUID();
  await ctx.draft({ draftId, revision: 3, email: "current@example.com" });
  await ctx.post({ action: "saveCheckoutDraft", draftId, revision: 2, clear: true });
  await ctx.draft({ draftId, revision: 1, email: "old@example.com" });
  await ctx.draft({ draftId, email: "legacy@example.com" });
  ctx.tick(3 * HOUR);
  assert.equal((await ctx.dispatch()).body.sent, 1);
  assert.deepEqual(ctx.mails.map(mail => mail.to), ["current@example.com"]);
});

test("a cleared recipient cannot be restored by a delayed save, including the first save", async () => {
  const ctx = await setup();
  for (const existing of [true, false]) {
    const draftId = randomUUID();
    if (existing) await ctx.draft({ draftId, revision: 1 });
    await ctx.post({ action: "saveCheckoutDraft", draftId, revision: 2, clear: true });
    await ctx.draft({ draftId, revision: 1 });
    const data = (await ctx.db.doc("checkoutDrafts/" + draftId).get()).data();
    assert.equal(data.revision, 2);
    assert.equal(data.email, undefined);
    assert.equal(data.name, undefined);
  }
  ctx.tick(3 * HOUR);
  assert.equal((await ctx.dispatch()).body.sent, 0);
});

test("two sessions with the same basket send only one reminder per mailbox in 24 hours", async () => {
  const ctx = await setup();
  await ctx.draft({email:"first.last+one@gmail.com"});
  await ctx.draft({email:"firstlast@gmail.com"});
  ctx.tick(2*HOUR+1);
  await ctx.dispatch();
  assert.equal(ctx.mails.length,1);
  ctx.tick(25*HOUR);
  await ctx.draft({email:"firstlast@gmail.com"});
  ctx.tick(2*HOUR+1);
  await ctx.dispatch();
  assert.equal(ctx.mails.length,2);
});
