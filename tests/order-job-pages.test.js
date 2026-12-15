import { test } from "node:test";
import assert from "node:assert/strict";
import { memoryDb } from "./firestore-memory.js";
import { runCartReminders, runPaymentReminders, runReviewInvites, runUnpaidAutoCancel } from "../server/order-jobs.js";

const HOUR = 3600000;
const clock = Date.now();
const ago = hours => new Date(clock - hours * HOUR);
function fixture() {
  return {
    db: memoryDb(), now: () => clock,
    sendMail: async () => ({ trackingId: "mock" }),
    env: { NEWSLETTER_SITE_ORIGIN: "https://orora.example", REVIEW_LINK_SECRET: "local-example" },
  };
}
const order = {
  code: "OW_0001B", product: { name: "Demo", unitPrice: 300000, priceText: "300000", variantLabel: "" },
  quantity: 1, subtotal: 300000, shippingFee: 0, totalAmount: 300000,
  customer: { email: "demo@example.com", name: "Test" },
};

for (const delay of [2, 48, 72]) {
  test(`cart reminder after ${delay}h skips a full page of processed drafts and respects the due time`, async () => {
    const ctx = fixture(), { db } = ctx;
    await db.doc("settings/home").set({ shopLinks: { checkoutEnabled: true }, cartReminders: { enabled: true, delayHours: delay } });
    await db.doc("products/serum").set({ name: "Test", price: "250.000đ", active: true });
    for (let i = 0; i < 100; i++) {
      await db.doc("checkoutDrafts/a" + i).set({
        updatedAt: ago(delay + 2), email: "past@example.com",
        ...(i % 2 ? { convertedAt: ago(delay) } : { reminder: { sentAt: ago(1) } }),
      });
    }
    const draft = { createdAt: ago(delay + 1), email: "demo@example.com", name: "Test",
      items: [{ productId: "serum", variantId: "", quantity: 1 }] };
    await db.doc("checkoutDrafts/z").set({ ...draft, updatedAt: ago(delay + 1) });
    await db.doc("checkoutDrafts/later").set({ ...draft, updatedAt: ago(delay - 0.01) });
    assert.equal((await runCartReminders(ctx)).sent, 1);
    assert.equal((await runCartReminders(ctx)).checked, 0);
  });
}

test("payment reminder reaches a transfer behind 200 more recent COD orders", async () => {
  const ctx = fixture(), { db } = ctx;
  for (let i = 0; i < 200; i++) {
    await db.doc("orders/c" + i).set({ createdAt: ago(0.1), paymentMethod: "cod", status: "new", paymentStatus: "unpaid" });
  }
  await db.doc("orders/test").set({ ...order, createdAt: ago(1), paymentReminderDueAt: ago(0.5),
    paymentMethod: "bank_transfer", status: "new", paymentStatus: "unpaid" });
  assert.equal((await runPaymentReminders(ctx)).sent, 1);
  assert.equal((await runPaymentReminders(ctx)).checked, 0);
});

test("review invites pass 200 identical timestamps without resending invitations", async () => {
  const ctx = fixture(), { db } = ctx;
  for (let i = 0; i < 200; i++) {
    await db.doc("orders/00000000-0000-4000-8000-" + String(i).padStart(12,"0")).set({
      ...order, status: "completed", completedAt: ago(240), reviewInvite: { sentAt: ago(120) },
    });
  }
  await db.doc("orders/98765432-0000-4000-8000-000000000000").set({
    ...order, completedAt: ago(144), status: "completed", paymentMethod: "cod", paymentStatus: "paid",
  });
  assert.equal((await runReviewInvites(ctx)).sent, 1);
  assert.equal((await runReviewInvites(ctx)).checked, 0);
});

test("PayOS is checked beyond 300 unrelated orders and a paid order is kept", async () => {
  const ctx = fixture(), { db } = ctx;
  Object.assign(ctx.env, { PAYOS_CLIENT_ID: "demo", PAYOS_API_KEY: "demo", PAYOS_CHECKSUM_KEY: "demo" });
  let calls = 0;
  ctx.fetchImpl = async () => {
    calls++;
    return { ok: true, json: async () => ({ code: "00", data: { status: "PAID", amountPaid: 300000 } }) };
  };
  for (let i = 0; i < 300; i++) {
    await db.doc("orders/c" + i).set({ createdAt: ago(4), paymentMethod: "cod", status: "new", paymentStatus: "unpaid" });
  }
  await db.doc("orders/z").set({ unpaidAutoCancel: true, payos: { orderCode: 123 }, createdAt: ago(2),
    paymentMethod: "bank_transfer", status: "new", paymentStatus: "unpaid" });
  assert.deepEqual(await runUnpaidAutoCancel(ctx), { ok: true, checked: 1, cancelled: 0, kept: 1 });
  assert.equal(calls, 1);
});

test("an order after the first page of the same buyer's history suppresses the cart reminder", async () => {
  const ctx = fixture(), { db } = ctx;
  const email = "returning@example.com";
  await db.doc("settings/home").set({ shopLinks: { checkoutEnabled: true }, cartReminders: { enabled: true, delayHours: 2 } });
  await db.doc("checkoutDrafts/cart").set({ createdAt: ago(4), updatedAt: ago(3), email });
  for (let i = 0; i < 100; i++) {
    await db.doc("orders/a" + i).set({ customer: { email }, createdAt: ago(72) });
  }
  await db.doc("orders/z").set({ customer: { email }, createdAt: ago(1) });
  const result = await runCartReminders(ctx);
  assert.equal(result.skipped, 1);
  assert.equal(result.sent, 0);
});

test("removed items cannot keep subsequent drafts out of the reminder batch", async () => {
  const ctx = fixture(), { db } = ctx;
  await db.doc("settings/home").set({ shopLinks: { checkoutEnabled:true } });
  await db.doc("products/serum").set({ name: "Test", price: "250.000đ", active: true });
  for (let i = 0; i <= 20; i++) {
    await db.doc("checkoutDrafts/d" + i).set({
      createdAt: ago(6), updatedAt: ago(i === 20 ? 3 : 4), email: "demo" + i + "@example.com",
      items: [{ productId: i === 20 ? "serum" : "removed", quantity: 1, variantId: "" }],
    });
  }
  assert.equal((await runCartReminders(ctx)).skipped, 20);
  assert.equal((await runCartReminders(ctx)).sent, 1);
  assert.equal((await runCartReminders(ctx)).checked, 0);
});

test("PayOS continues past a batch of partial payments and leaves manual transfers alone", async () => {
  const ctx = fixture(), { db } = ctx;
  Object.assign(ctx.env, { PAYOS_CLIENT_ID: "id", PAYOS_API_KEY: "key", PAYOS_CHECKSUM_KEY: "key" });
  ctx.fetchImpl = async url => {
    const partial = Number(url.split("/").at(-1)) <= 10;
    return { ok: true, json: async () => ({ code: "00", data: { status: partial ? "UNDERPAID" : "EXPIRED", amountPaid: partial ? 100 : 0 } }) };
  };
  for (let i = 1; i <= 12; i++) {
    await db.doc("orders/" + String(i).padStart(2, "0")).set({
      createdAt: ago(3), unpaidAutoCancel: true, paymentMethod: "bank_transfer", paymentStatus: "unpaid",
      status: "new", payos: { orderCode: i }, paymentLinkState: i === 12 ? "manual" : "ready",
    });
  }
  assert.equal((await runUnpaidAutoCancel(ctx)).kept, 10);
  assert.equal((await runUnpaidAutoCancel(ctx)).cancelled, 1);
  assert.equal((await db.doc("orders/11").get()).data().status, "cancelled");
  assert.equal((await db.doc("orders/12").get()).data().status, "new");
});
