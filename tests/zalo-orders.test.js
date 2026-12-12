import assert from "node:assert/strict";
import test from "node:test";
import { queueZaloEvents, dispatchZalo } from "../server/zalo-orders.js";
import { memoryDb } from "./firestore-memory.js";

const env = { ZALO_TEMPLATE_PAID: "101", ZALO_TEMPLATE_SHIPPING: "102", ZALO_TEMPLATE_COMPLETED: "103", ZALO_OA_ACCESS_TOKEN: "test-token" };

async function fixture() {
  const db = memoryDb();
  const ref = db.collection("orders").doc("example");
  await ref.set({ code: "O123", customer: { name: "An", phone: "0912 345 678" }, status: "confirmed", paymentStatus: "unpaid" });
  const update = patch => db.runTransaction(async tx => {
    const order = (await tx.get(ref)).data();
    queueZaloEvents(tx, db, ref, order, { ...patch, updatedAt: new Date() }, env);
    tx.set(ref, patch, { merge: true });
  });
  return { db, update };
}

test("Mỗi mốc chỉ gửi một mẫu tới số điện thoại đặt hàng khi hai worker chạy cùng lúc", async () => {
  const { db, update } = await fixture();
  const sent = [];
  const fetchImpl = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ error: 0, data: { msg_id: "123" } }) };
  };
  for (const patch of [{paymentStatus:"paid"}, {status:"shipping"}, {status:"completed"}]) {
    await update(patch);
    await Promise.all([1,2].map(() => dispatchZalo({ db, env, fetchImpl })));
    await update(patch);
  }
  assert.deepEqual(sent.map(p => p.template_id), ["101", "102", "103"]);
  assert.equal(sent[0].phone, "84912345678");
  assert.deepEqual(sent[0].template_data, {customer_name:"An",order_code:"O123"});
});

test("Không tự gửi lại sau khi mất phản hồi và bỏ thông báo giao hàng đã lỗi thời", async () => {
  const { db, update } = await fixture();
  await update({paymentStatus:"paid",status:"shipping"});
  await update({status:"completed"});
  let calls = 0;
  const fetchImpl = async () => { calls++; throw Error("timeout"); };
  await dispatchZalo({ db, env, fetchImpl });
  await dispatchZalo({ db, env, fetchImpl });
  assert.equal(calls, 2);
  const jobs = db.collection("zaloOrderNotifications");
  assert.equal((await jobs.doc("example-paid").get()).data().state, "unknown");
  assert.equal((await jobs.doc("example-shipping").get()).data().state, "skipped");
});

test("a page of transfers waiting for links does not block a shipping notification", async () => {
  const db = memoryDb(), sent = [];
  for (let i = 0; i <= 10; i++) {
    const event = i === 10 ? "shipping" : "transfer", id = "a" + String(i).padStart(2, "0");
    await db.doc("orders/" + id).set({ status: i === 10 ? "shipping" : "new", paymentMethod: "bank_transfer",
      paymentLinkState: "pending", paymentStatus: "unpaid", customer: { name: "Test", phone: "0901234567" }, code: "OW_0001B" });
    await db.doc("zaloOrderNotifications/" + id + "-" + event).set({ orderId: id, createdAt: new Date(), event, state: "queued" });
  }
  const fetchImpl = async (url, options) => {
    sent.push(JSON.parse(options.body).template_id);
    return { ok: true, json: async () => ({ error: 0, data: { msg_id: "test" } }) };
  };
  await dispatchZalo({ db, env, fetchImpl, now: Date.now });
  assert.deepEqual(sent, [env.ZALO_TEMPLATE_SHIPPING]);
});
