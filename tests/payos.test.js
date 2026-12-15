import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createOrderHandler } from "../server/orders.js";
import { formatPayosDescription, payosSignData, verifyPayosSignature } from "../server/payos.js";
import { memoryDb, response } from "./firestore-memory.js";

const PAYOS_ENV = {
  NEWSLETTER_SITE_ORIGIN: "https://orora.example",
  PAYOS_CLIENT_ID: "test-client-id",
  PAYOS_API_KEY: "test-api-key",
  PAYOS_CHECKSUM_KEY: "1a54716c8f0efb2744fb28b6e38b25da7f67a925d98bc1c18bd8faaecadd7675",
};
const HEADERS = { origin: PAYOS_ENV.NEWSLETTER_SITE_ORIGIN, "content-type": "application/json", "x-forwarded-for": "192.0.2.10" };

function sampleOrderBody(overrides = {}) {
  return {
    requestId: randomUUID(),
    productId: "serum",
    quantity: 2,
    name: "Nguyễn Minh Anh",
    phone: "0901234567",
    email: "buyer@example.com",
    provinceCode: "79",
    wardCode: "25747",
    addressDetail: "123 Nguyễn Huệ",
    note: "",
    paymentMethod: "bank_transfer",
    consent: true,
    ...overrides,
  };
}

test("payosSignData & verifyPayosSignature match official PayOS webhook signature spec", () => {
  const data = {
    orderCode: 123,
    amount: 3000,
    description: "VQRIO123",
    accountNumber: "12345678",
    reference: "TF230204212323",
    transactionDateTime: "2023-02-04 18:25:00",
    currency: "VND",
    paymentLinkId: "124c33293c43417ab7879e14c8d9eb18",
    code: "00",
    desc: "Thành công",
    counterAccountBankId: "",
    counterAccountBankName: "",
    counterAccountName: "",
    counterAccountNumber: "",
    virtualAccountName: "",
    virtualAccountNumber: "",
  };
  const sig = payosSignData(data, PAYOS_ENV.PAYOS_CHECKSUM_KEY);
  assert.equal(verifyPayosSignature(data, sig, PAYOS_ENV.PAYOS_CHECKSUM_KEY), true);
  assert.equal(verifyPayosSignature({ ...data, amount: 3001 }, sig, PAYOS_ENV.PAYOS_CHECKSUM_KEY), false);
  assert.equal(verifyPayosSignature(data, "deadbeef", PAYOS_ENV.PAYOS_CHECKSUM_KEY), false);
});

test("formatPayosDescription normalizes Vietnamese text and caps at 25 ASCII chars", () => {
  assert.equal(formatPayosDescription("OW_1024B"), "ORORA OW_1024B");
  assert.ok(formatPayosDescription("Đơn hàng rất dài 12345678901234567890").length <= 25);
});

test("bank_transfer order creates PayOS dynamic VietQR, handles webhook verification, marks paid & deducts stock once", async () => {
  const db = memoryDb();
  await db.collection("products").doc("serum").set({ name: "Serum", price: "250.000đ", active: true });
  await db.collection("inventory").doc("serum").set({ quantity: 10, version: 1 });
  await db.collection("settings").doc("home").set({
    shopLinks: { checkoutEnabled: true, paymentMethods: ["bank_transfer", "cod"] },
    shippingSettings: { enabled: true, freeAbove: null, provinces: { "79": { fee: 0 } } },
  });

  const payosCalls = [];
  const fetchImpl = async (url, init) => {
    const reqJson = JSON.parse(init.body);
    payosCalls.push({ url, headers: init.headers, body: reqJson });
    return {
      ok: true,
      json: async () => ({
        code: "00",
        desc: "success",
        data: {
          orderCode: reqJson.orderCode,
          paymentLinkId: "plink_test_001",
          checkoutUrl: "https://pay.payos.vn/web/plink_test_001",
          qrCode: "00020101021238570010A000000727012700069704220113VQRQTEST0010208QRIBFTTA530370454065000005802VN6304ABCD",
          bin: "970422",
          accountNumber: "VQRQTEST001",
          accountName: "ORORA VIETNAM",
          description: reqJson.description,
          amount: reqJson.amount,
          status: "PENDING",
        },
      }),
    };
  };

  const handler = createOrderHandler({
    getDb: () => db,
    env: PAYOS_ENV,
    now: () => 1764300000000,
    fetchImpl,
  });

  // 1. Create bank_transfer order
  const orderReq = sampleOrderBody();
  const createRes = response();
  await handler({ method: "POST", headers: HEADERS, body: orderReq }, createRes);
  assert.equal(createRes.statusCode, 201);
  assert.equal(payosCalls.length, 1);
  assert.equal(createRes.body.payos?.qrCode.startsWith("000201"), true);
  assert.equal(createRes.body.payos?.checkoutUrl, "https://pay.payos.vn/web/plink_test_001");
  assert.equal(createRes.body.paymentStatus, "unpaid");

  const payosOrderCode = createRes.body.payos.orderCode;
  assert.ok(Number.isSafeInteger(payosOrderCode) && payosOrderCode > 0);

  // 2. checkPaymentStatus returns unpaid before webhook
  const beforePoll = response();
  await handler({ method: "POST", headers: HEADERS, body: { action: "checkPaymentStatus", requestId: orderReq.requestId } }, beforePoll);
  assert.equal(beforePoll.statusCode, 200);
  assert.equal(beforePoll.body.paymentStatus, "unpaid");

  // 3. Webhook rejects invalid signature (no Origin header)
  const badSigRes = response();
  await handler({
    method: "POST",
    query: { payosWebhook: "1" },
    headers: { "content-type": "application/json" },
    body: { code: "00", success: true, data: { code: "00", orderCode: payosOrderCode, amount: 500000 }, signature: "invalid" },
  }, badSigRes);
  assert.equal(badSigRes.statusCode, 401);

  // 4. Webhook accepts PayOS dashboard test ping (orderCode === 123)
  const pingData = { code: "00", orderCode: 123, amount: 3000, description: "VQRIO123" };
  const pingRes = response();
  await handler({
    method: "POST",
    query: { payosWebhook: "1" },
    headers: { "content-type": "application/json" },
    body: { code: "00", success: true, data: pingData, signature: payosSignData(pingData, PAYOS_ENV.PAYOS_CHECKSUM_KEY) },
  }, pingRes);
  assert.equal(pingRes.statusCode, 200);
  assert.equal(pingRes.body.error, 0);

  // 5. Webhook ignores underpayment without marking paid
  const underpaidData = { code: "00", orderCode: payosOrderCode, amount: 100000, description: "ORORA", reference: "FT-UNDER" };
  const underpaidRes = response();
  await handler({
    method: "POST",
    query: { payosWebhook: "1" },
    headers: { "content-type": "application/json" },
    body: { code: "00", success: true, data: underpaidData, signature: payosSignData(underpaidData, PAYOS_ENV.PAYOS_CHECKSUM_KEY) },
  }, underpaidRes);
  assert.equal(underpaidRes.statusCode, 200);
  assert.equal(underpaidRes.body.status, "underpaid");
  assert.equal((await db.collection("orders").doc(orderReq.requestId).get()).data().paymentStatus, "unpaid");

  // 6. Valid full payment webhook marks paid & deducts inventory once
  const paidData = {
    code: "00",
    orderCode: payosOrderCode,
    amount: 500000,
    description: `ORORA ${createRes.body.code}`,
    reference: "FT2611280001",
    transactionDateTime: "2026-11-28 14:30:00",
  };
  const paidRes = response();
  await handler({
    method: "POST",
    query: { payosWebhook: "1" },
    headers: { "content-type": "application/json" },
    body: { code: "00", success: true, data: paidData, signature: payosSignData(paidData, PAYOS_ENV.PAYOS_CHECKSUM_KEY) },
  }, paidRes);
  assert.equal(paidRes.statusCode, 200);
  assert.equal(paidRes.body.status, "paid");

  const updatedOrder = (await db.collection("orders").doc(orderReq.requestId).get()).data();
  assert.equal(updatedOrder.paymentStatus, "paid");
  assert.equal(updatedOrder.payos.status, "PAID");
  assert.equal(updatedOrder.payos.reference, "FT2611280001");
  assert.equal(updatedOrder.inventory?.state, "deducted");
  assert.equal((await db.collection("inventory").doc("serum").get()).data().quantity, 8);

  // 7. Replaying the same webhook is idempotent (no double inventory deduction)
  const replayRes = response();
  await handler({
    method: "POST",
    query: { payosWebhook: "1" },
    headers: { "content-type": "application/json" },
    body: { code: "00", success: true, data: paidData, signature: payosSignData(paidData, PAYOS_ENV.PAYOS_CHECKSUM_KEY) },
  }, replayRes);
  assert.equal(replayRes.statusCode, 200);
  assert.equal(replayRes.body.status, "already_paid");
  assert.equal((await db.collection("inventory").doc("serum").get()).data().quantity, 8);

  // 8. checkPaymentStatus now returns paid
  const afterPoll = response();
  await handler({ method: "POST", headers: HEADERS, body: { action: "checkPaymentStatus", requestId: orderReq.requestId } }, afterPoll);
  assert.equal(afterPoll.statusCode, 200);
  assert.equal(afterPoll.body.paymentStatus, "paid");
  assert.ok(afterPoll.body.paidAt > 0);
});

test("scheduled slow PayOS failure returns the order immediately, retains orderCode and reports manual VietQR", async () => {
  const db = memoryDb();
  await db.collection("products").doc("serum").set({ name: "Serum", price: "250.000đ", active: true });
  await db.collection("inventory").doc("serum").set({ quantity: 10, version: 1 });
  await db.collection("settings").doc("home").set({
    shopLinks: { checkoutEnabled: true, paymentMethods: ["bank_transfer"] },
    shippingSettings: { enabled: true, freeAbove: null, provinces: { "79": { fee: 0 } } },
  });

  let failLink;
  const waiting = new Promise((_, reject) => { failLink = reject; });
  const tasks = [];
  const handler = createOrderHandler({
    getDb: () => db, env: PAYOS_ENV,
    schedule: task => tasks.push(task),
    fetchImpl: () => waiting,
  });
  const body = sampleOrderBody();
  const res = response();
  await handler({ method: "POST", headers: HEADERS, body }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(res.body.paymentLinkState, "pending");
  const order = db.collection("orders").doc(body.requestId);
  const reserved = (await order.get()).data().payos.orderCode;
  assert.ok(Number.isSafeInteger(reserved));
  failLink(new Error("network_timeout"));
  await Promise.all(tasks);
  assert.equal((await order.get()).data().payos.orderCode, reserved);
  const poll = response();
  await handler({ method: "POST", headers: HEADERS, body: { action: "checkPaymentStatus", requestId: body.requestId } }, poll);
  assert.equal(poll.body.paymentLinkState, "manual");
});

test("confirmPayosWebhook registers /api/payos-webhook via PayOS confirm-webhook API", async () => {
  const { confirmPayosWebhook } = await import("../server/payos.js");
  const calls = [];
  const res = await confirmPayosWebhook({
    webhookUrl: "https://ororavn.com/api/payos-webhook",
    env: PAYOS_ENV,
    fetchImpl: async (url, init) => {
      calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
      return { ok: true, json: async () => ({ code: "00", desc: "Ok" }) };
    },
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api-merchant.payos.vn/confirm-webhook");
  assert.equal(calls[0].body.webhookUrl, "https://ororavn.com/api/payos-webhook");
  assert.equal(res.webhookUrl, "https://ororavn.com/api/payos-webhook");
});

test("120 unpaid COD orders do not block the due transfer reminder with bank details and confirmation is deferred until paid", async () => {
  const db = memoryDb();
  await db.collection("products").doc("serum").set({ name: "Serum", price: "250.000đ", active: true });
  await db.collection("inventory").doc("serum").set({ quantity: 10, version: 1 });
  await db.collection("settings").doc("home").set({
    shopLinks: { checkoutEnabled: true, paymentMethods: ["bank_transfer"] },
    shippingSettings: { enabled: true, freeAbove: null, provinces: { "79": { fee: 0 } } },
    productDetailStyles: { purchaseOptions: { bankName: "MBBank", bankCode: "970422", bankAccountNumber: "1903170203", bankAccountName: "LE BAO THIEN" } },
  });

  const sentMails = [];
  let clockMs = 1764300000000;
  const envWithCron = { ...PAYOS_ENV, CRON_SECRET: "cron-secret-123" };
  const fetchImpl = async (_url, init) => {
    const reqJson = JSON.parse(init.body);
    return {
      ok: true,
      json: async () => ({
        code: "00",
        desc: "success",
        data: {
          orderCode: reqJson.orderCode,
          paymentLinkId: "plink_test_mail",
          checkoutUrl: "https://pay.payos.vn/web/plink_test_mail",
          qrCode: "00020101021238570010A000000727012700069704220113VQRQTEST0020208QRIBFTTA530370454065000005802VN6304ABCD",
          bin: "970422",
          accountNumber: "VQRQTEST002",
          accountName: "ORORA VIETNAM",
          description: reqJson.description,
          amount: reqJson.amount,
          status: "PENDING",
        },
      }),
    };
  };

  const handler = createOrderHandler({
    getDb: () => db,
    env: envWithCron,
    now: () => clockMs,
    fetchImpl,
    sendMail: async (recipient, message) => { sentMails.push({ recipient, message }); return { messageId: `msg-${sentMails.length}` }; },
  });

  // 1. Place order -> saved immediately, NO confirmation email sent yet (awaiting_payment)
  for (let i = 0; i < 120; i++) {
    await db.collection("orders").doc("cod-" + i).set({ paymentMethod: "cod", paymentStatus: "unpaid" });
  }
  const order1 = sampleOrderBody();
  const res1 = response();
  await handler({ method: "POST", headers: HEADERS, body: order1 }, res1);
  assert.equal(res1.statusCode, 201);
  assert.equal(res1.body.mailStatus, "awaiting_payment");
  assert.equal(sentMails.length, 0);

  // 2. Dispatch reminder before 5 minutes -> sends nothing
  clockMs += 3 * 60 * 1000;
  const earlyCron = response();
  await handler({ method: "GET", query: { dispatchPaymentReminders: "1" }, headers: { authorization: "Bearer cron-secret-123" } }, earlyCron);
  assert.equal(earlyCron.statusCode, 200);
  assert.equal(earlyCron.body.sent, 0);
  assert.equal(sentMails.length, 0);

  // 3. Dispatch reminder after 5 minutes -> sends unpaid payment reminder (NO QR image!)
  clockMs += 3 * 60 * 1000;
  const dueCron = response();
  await handler({ method: "GET", query: { dispatchPaymentReminders: "1" }, headers: { authorization: "Bearer cron-secret-123" } }, dueCron);
  assert.equal(dueCron.statusCode, 200);
  assert.equal(dueCron.body.sent, 1);
  assert.equal(sentMails.length, 1);
  assert.match(sentMails[0].message.html, /VQRQTEST002/);
  assert.match(sentMails[0].message.subject, /Hoàn tất thanh toán/);
  assert.ok(!sentMails[0].message.html.includes("img.vietqr.io"));

  // 4. Running cron again does NOT send a duplicate reminder
  const replayCron = response();
  await handler({ method: "GET", query: { dispatchPaymentReminders: "1" }, headers: { authorization: "Bearer cron-secret-123" } }, replayCron);
  assert.equal(replayCron.statusCode, 200);
  assert.equal(replayCron.body.sent, 0);
  assert.equal(sentMails.length, 1);

  // 5. PayOS webhook marks order paid -> immediately sends "Xác nhận thanh toán thành công & chuẩn bị giao" email (NO QR image!)
  const paidData = {
    code: "00",
    orderCode: res1.body.payos.orderCode,
    amount: 500000,
    description: `ORORA ${res1.body.code}`,
    reference: "FT2611280099",
    transactionDateTime: "2026-11-28 15:00:00",
  };
  const paidRes = response();
  await handler({
    method: "POST",
    query: { payosWebhook: "1" },
    headers: { "content-type": "application/json" },
    body: { code: "00", success: true, data: paidData, signature: payosSignData(paidData, PAYOS_ENV.PAYOS_CHECKSUM_KEY) },
  }, paidRes);
  assert.equal(paidRes.statusCode, 200);
  assert.equal(sentMails.length, 2);
  assert.match(sentMails[1].message.subject, /đã nhận thanh toán/i);
  assert.ok(!sentMails[1].message.html.includes("img.vietqr.io"));
});



for (const [expected, status, paymentStatus, amount] of [
  ["cancelled", "cancelled", "unpaid", 500],
  ["underpaid", "new", "unpaid", 200],
  ["already_paid", "new", "paid", 500],
]) {
  test(`PayOS records ${expected} once for a distinct transfer and preserves order totals`, async () => {
    const db = memoryDb();
    const ref = db.collection("orders").doc(randomUUID());
    await ref.set({ status, paymentStatus, totalAmount: 500, payos: { orderCode: 999, reference: "original" } });
    const handler = createOrderHandler({ getDb: () => db, env: PAYOS_ENV });
    const data = { code: "00", orderCode: 999, amount, reference: "another-transfer" };
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = response();
      await handler({ method: "POST", query: { payosWebhook: "1" }, headers: HEADERS,
        body: { code: "00", data, signature: payosSignData(data, PAYOS_ENV.PAYOS_CHECKSUM_KEY) } }, res);
      assert.equal(res.body.status, expected);
    }
    const saved = (await ref.get()).data();
    assert.equal(saved.paymentStatus, paymentStatus);
    assert.equal(saved.payos.exception.type, expected);
    assert.equal(saved.payos.exception.amount, amount);
    assert.equal(saved.payos.exception.reference, data.reference);
    assert.equal((await ref.collection("paymentExceptions").get()).docs.length, 1);
  });
}

test("Checkout sends transfer template 675665 once with checkout phone, net amount and QR memo", async () => {
  const db = memoryDb();
  await db.collection("products").doc("serum").set({ name: "Serum", price: "250.000đ", active: true });
  await db.collection("settings").doc("home").set({
    shopLinks: { checkoutEnabled: true, paymentMethods: ["bank_transfer", "cod"] },
    shippingSettings: { enabled: true, provinces: { "79": { fee: 0 } } },
    productDetailStyles: { purchaseOptions: { bankCode:"970422", bankAccountNumber:"0000123456" } },
  });
  const messages = [];
  const handler = createOrderHandler({
    getDb: () => db, env: { NEWSLETTER_SITE_ORIGIN: PAYOS_ENV.NEWSLETTER_SITE_ORIGIN,
      ZALO_OA_ACCESS_TOKEN:"test", ZALO_TRANSFER_BANK_BIN:"970422", ZALO_TRANSFER_ACCOUNT:"0000123456" },
    fetchImpl: async (_, init) => {
      messages.push(JSON.parse(init.body));
      return { ok:true, json:async () => ({error:0}) };
    },
  });
  const body = sampleOrderBody();
  const checkout = async data => {
    const res = response();
    await handler({method:"POST",headers:HEADERS,body:data},res);
    assert.equal(res.statusCode, 201, JSON.stringify(res.body));
    return res.body;
  };
  const receipt = await checkout(body);
  await checkout(body);
  await checkout(sampleOrderBody({paymentMethod:"cod"}));
  assert.equal(messages.length, 1);
  assert.equal(messages[0].template_id, "675665");
  assert.equal(messages[0].phone, "84901234567");
  assert.deepEqual(messages[0].template_data, {
    customer_name:body.name, contract_number:body.phone, price:"500.000 đ",
    bank_transfer_note:receipt.transferNote, transfer_amount:500000,
  });
  assert.ok(receipt.transferNote.includes(receipt.code.replaceAll("_","")));
});
