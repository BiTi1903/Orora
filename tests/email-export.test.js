import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { buildEmailExport, excelCells } from "../src/admin/email-export.js";
import { createNewsletterAdminHandler } from "../server/newsletter-admin.js";
import { createAdminOrdersHandler } from "../server/orders.js";
import { memoryDb, response } from "./firestore-memory.js";
const env = { NEWSLETTER_ADMIN_UIDS: "owner", NEWSLETTER_SITE_ORIGIN: "https://orora.example" };
const headers = { authorization: "Bearer test", origin: env.NEWSLETTER_SITE_ORIGIN, "content-type": "application/json" };
function client(handler) { return async (body, query) => { const res = response(); await handler({ method: body ? "POST" : "GET", headers, body, query }, res); if (res.statusCode !== 200) throw new Error(res.body.message); return res.body; }; }
test("Excel sources fetch all campaign/delivery and order history pages without changing records", async () => {
  const db = memoryDb(); const verifyToken = async () => ({ uid: "owner" });
  const request = client(createNewsletterAdminHandler({ getDb: () => db, verifyToken, env }));
  const orderRequest = client(createAdminOrdersHandler({ getDb: () => db, verifyToken, env }));
  for (let i = 0; i < 53; i++) await db.collection("newsletterSubscribers").doc(i.toString(16).padStart(64, "0")).set({ email: `person${i}@example.com`, status: "active", createdAt: new Date(i + 1), mailStatus: "accepted" });
  for (let i = 0; i < 52; i++) {
    const campaign = db.collection("newsletterCampaigns").doc(randomUUID());
    await campaign.set({ subject: `Subject ${i}`, text: "Frozen content", templateName: "Original template", templateRevision: 2, actorName: "Linh", createdAt: new Date(i + 1), secret: "NEVER-EXPORT" });
    for (let j = 0; j < (i === 0 ? 51 : 1); j++) await campaign.collection("deliveries").doc(j.toString(16).padStart(64, "0")).set({ email: `person${j}@example.com`, status: j ? "failed" : "accepted", outlook: { state: "sent_item" } });
  }
  for (let i = 0; i < 21; i++) {
    const order = db.collection("orders").doc(randomUUID()); await order.set({ code: `OR-${i}`, customer: { name: "Buyer" }, createdAt: new Date(i + 1) });
    await order.collection("mailEvents").doc("confirmation-auto").set({ recipient: "buyer@example.com", subject: "Receipt", text: "Old receipt content", templateName: "Receipt v1", templateRevision: 1, state: "accepted", manual: false, outlook: { state: "bounced", diagnosticCode: "5.1.1" }, createdAt: new Date(i + 1) });
  }
  const sources = { request, orderRequest };
  const sent = await buildEmailExport("sent", sources); assert.equal(sent.rows.length, 102); assert.ok(sent.rows.every((row) => row[4] === "Original template" && row[6] === "Linh" && row[9] === "Đã gửi đi"));
  const orders = await buildEmailExport("orders", sources); assert.equal(orders.rows.length, 21); assert.ok(orders.rows.every((row) => row[12].includes("5.1.1")));
  assert.ok(!JSON.stringify(sent).includes("NEVER-EXPORT"));
  assert.equal((await db.collection("newsletterSubscribers").get()).docs.length, 53);
});
test("exports abort on missing pages, permission failures and repeated cursors instead of creating partial files", async () => {
  await assert.rejects(buildEmailExport("orders", { orderRequest: async () => { throw new Error("No order access"); } }), /No order access/);
  await assert.rejects(buildEmailExport("orders", { orderRequest: async () => ({ mails: [{ id: "1" }], nextCursor: "same" }) }), /Không tải đủ/);
  await assert.rejects(buildEmailExport("sent", { request: async () => ({}) }), /không đầy đủ/);
  await assert.rejects(buildEmailExport("contacts", {}), /Chọn danh sách/);
  await assert.rejects(buildEmailExport("invalid", {}), /Chọn danh sách/);
  const db = memoryDb(); const handler = createNewsletterAdminHandler({ getDb: () => db, verifyToken: async () => ({ uid: "outsider" }), env });
  await assert.rejects(client(handler)(null, { campaignHistory: "1" }), /chưa được cấp quyền/);
});
test("Excel cells preserve user input as strings, including formula-like text and Vietnamese", () => {
  const cells = excelCells({ headers: ["Nội dung"], rows: [["=HYPERLINK(\"example\")"], ["Chào bạn"], [undefined]] });
  assert.equal(cells[1][0].type, String); assert.equal(cells[1][0].value, '=HYPERLINK("example")'); assert.equal(cells[2][0].value, "Chào bạn"); assert.equal(cells[3][0].value, "");
});
test("customer list merges subscribers and buyers into one row per person", async () => {
  const db = memoryDb();
  const request = client(createNewsletterAdminHandler({ getDb: () => db, verifyToken: async () => ({ uid: "owner" }), env }));
  const { createHash } = await import("node:crypto");
  const id = (email) => createHash("sha256").update(email).digest("hex");
  await db.collection("newsletterSubscribers").doc(id("a@example.com")).set({ email: "a@example.com", status: "active", source: "checkout", createdAt: new Date(1) });
  await db.collection("newsletterSubscribers").doc(id("lead@example.com")).set({ email: "lead@example.com", status: "unsubscribed", source: "website-newsletter", createdAt: new Date(5), mailStatus: "accepted" });
  await db.collection("orders").doc("o1").set({ code: "OW_1", customer: { email: "a@example.com", name: "An", phone: "0901 000 001" }, status: "new", totalAmount: 300000, createdAt: new Date(1) });
  await db.collection("orders").doc("o2").set({ code: "OW_2", customer: { email: "A@Example.com", name: "An Nguyễn" }, status: "cancelled", totalAmount: 900000, createdAt: new Date(3) });
  await db.collection("orders").doc("o3").set({ code: "OW_3", customer: { email: "b@example.com", name: "Bình" }, status: "completed", paymentStatus: "paid", totalAmount: 1200000, createdAt: new Date(2) });
  await db.collection("orders").doc("o4").set({ code: "OW_4", customer: { name: "An", phone: "+84901000001" }, status: "new", subtotal: 100000, createdAt: new Date(4) });
  await db.collection("orders").doc("o5").set({ code: "OW_5", customer: { name: "Cúc", phone: "0912 345 678" }, status: "new", createdAt: new Date(6) });
  const page = await request(null, { customers: "1" });
  assert.equal(page.orderAccess, true); assert.equal(page.truncated, false);
  const pick = ({ key, email, name, orders, cancelled, spent, paid, quotes, lastOrderCode, subscription, source }) => ({ key, email, name, orders, cancelled, spent, paid, quotes, lastOrderCode, subscription, source });
  assert.deepEqual(page.customers.map(pick), [
    { key: "p:0912345678", email: "", name: "Cúc", orders: 1, cancelled: 0, spent: 0, paid: 0, quotes: 1, lastOrderCode: "OW_5", subscription: "", source: "" },
    { key: "e:lead@example.com", email: "lead@example.com", name: "", orders: 0, cancelled: 0, spent: 0, paid: 0, quotes: 0, lastOrderCode: "", subscription: "unsubscribed", source: "website-newsletter" },
    { key: "e:a@example.com", email: "a@example.com", name: "An", orders: 3, cancelled: 1, spent: 400000, paid: 0, quotes: 0, lastOrderCode: "OW_4", subscription: "active", source: "checkout" },
    { key: "e:b@example.com", email: "b@example.com", name: "Bình", orders: 1, cancelled: 0, spent: 1200000, paid: 1200000, quotes: 0, lastOrderCode: "OW_3", subscription: "", source: "" },
  ]);
  // Tài khoản chỉ có quyền email (không có quyền đơn hàng): chỉ thấy người đăng ký.
  const emailOnly = client(createNewsletterAdminHandler({ getDb: () => db, verifyToken: async () => ({ uid: "mailer" }), env: { ...env, NEWSLETTER_ADMIN_UIDS: "mailer", ORDER_ADMIN_UIDS: "owner" } }));
  const limited = await emailOnly(null, { customers: "1" });
  assert.equal(limited.orderAccess, false);
  assert.deepEqual(limited.customers.map((item) => item.email).sort(), ["a@example.com", "lead@example.com"]);
  assert.ok(limited.customers.every((item) => item.orders === 0));
});
