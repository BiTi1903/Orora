import { createHash } from "node:crypto";

import { resolveBank } from "../src/lib/vietqr.js";

export function setupTransferRequest(tx, db, ref, order, appearance, env) {
  if (!env.ZALO_OA_ACCESS_TOKEN || !env.ZALO_TRANSFER_BANK_BIN || !env.ZALO_TRANSFER_ACCOUNT ||
      order.paymentMethod !== "bank_transfer" || !Number.isSafeInteger(order.totalAmount) ||
      order.totalAmount <= 2000 || order.totalAmount >= 500000000) return;
  const memo = (appearance?.bankTransferNote || "Thanh toán đơn {{code}}").replaceAll("{{code}}", order.code)
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[^A-Za-z0-9 ]/g, "").trim();
  order.transferNote = memo.length && memo.length <= 80 ? memo : order.code.replace(/[^A-Za-z0-9]/g, "");
  tx.set(db.collection("zaloOrderNotifications").doc(ref.id + "-transfer"), {
    event: "transfer", orderId: ref.id, state: "queued", createdAt: order.createdAt,
    bin: resolveBank(appearance?.bankCode || appearance?.bankName)?.bin || "",
    account: String(appearance?.bankAccountNumber || ""),
  });
}

const templates = {
  paid: "ZALO_TEMPLATE_PAID",
  shipping: "ZALO_TEMPLATE_SHIPPING",
  completed: "ZALO_TEMPLATE_COMPLETED",
};

export function queueZaloEvents(tx, db, ref, order, patch, env) {
  const transitions = {
    paid: patch.paymentStatus === "paid" && order.paymentStatus !== "paid",
    shipping: patch.status === "shipping" && order.status !== "shipping",
    completed: patch.status === "completed" && order.status !== "completed",
  };
  const queued = { ...order.zaloQueued };
  for (const [event, changed] of Object.entries(transitions)) {
    if (!changed || queued[event] || !env[templates[event]]) continue;
    queued[event] = true;
    tx.set(db.collection("zaloOrderNotifications").doc(ref.id + "-" + event), {
      orderId: ref.id, event, state: "queued", createdAt: patch.updatedAt,
    });
  }
  if (Object.keys(queued).length !== Object.keys(order.zaloQueued || {}).length) {
    tx.set(ref, { zaloQueued: queued }, { merge: true });
  }
}

function prepareMessage(order, job, env) {
  const phone = String(order.customer?.phone || "").replace(/[\s().-]/g, "").replace(/^(?:0|\+84)/, "84");
  if (!/^84[35789]\d{8}$/.test(phone)) throw Error("invalid_phone");
  const tracking_id = createHash("sha256").update(job.orderId + "-" + job.event).digest("hex").slice(0, 32);
  if (job.event === "transfer") {
    const link = order.payos?.qrCode ? order.payos : null;
    if ((link ? link.bin : job.bin) !== env.ZALO_TRANSFER_BANK_BIN ||
        (link ? link.accountNumber : job.account) !== env.ZALO_TRANSFER_ACCOUNT ||
        !env.ZALO_TRANSFER_BANK_BIN || !env.ZALO_TRANSFER_ACCOUNT) throw Error("recipient_mismatch");
    const memo = link ? link.description : order.transferNote;
    if (!/^[A-Za-z0-9 ]{1,90}$/.test(memo || "") ||
        (link && link.amount !== order.totalAmount)) throw Error("payment_details_mismatch");
    return { phone, template_id: "675665", tracking_id, template_data: {
      customer_name: Array.from(order.customer.name.trim()).slice(0, 30).join(""),
      contract_number: "0" + phone.slice(2),
      price: new Intl.NumberFormat("vi-VN").format(order.totalAmount) + " đ",
      bank_transfer_note: memo, transfer_amount: order.totalAmount,
    } };
  }
  const fields = { customer_name: order.customer?.name, order_code: order.code,
    amount: order.totalAmount, tracking_code: order.trackingCode };
  const mapping = JSON.parse(env.ZALO_TEMPLATE_FIELDS || "{}")[job.event] ||
    { customer_name: "customer_name", order_code: "order_code" };
  const template_data = {};
  for (const [key, source] of Object.entries(mapping)) {
    if (!Object.hasOwn(fields, source) || fields[source] == null || fields[source] === "") throw Error("missing_template_field");
    template_data[key] = fields[source];
  }
  return { phone, template_id: env[templates[job.event]], template_data,
    tracking_id };
}

async function* queuedJobs(queue, transferOrderId) {
  if (transferOrderId) {
    yield await queue.doc(transferOrderId + "-transfer").get();
    return;
  }
  const query = queue.where("state", "==", "queued").limit(10);
  let cursor;
  for (;;) {
    const { docs } = await (cursor ? query.startAfter(cursor) : query).get();
    yield* docs;
    if (docs.length < 10) return;
    cursor = docs.at(-1);
  }
}

export async function dispatchZalo({ db, env, fetchImpl = fetch, transferOrderId }) {
  if (!env.ZALO_OA_ACCESS_TOKEN) return { enabled: false };
  const queue = db.collection("zaloOrderNotifications");
  let accepted = 0, attempted = 0, checked = 0;
  for await (const doc of queuedJobs(queue, transferOrderId)) {
    checked++;
    const payload = await db.runTransaction(async tx => {
      const job = (await tx.get(doc.ref)).data();
      if (job?.state !== "queued") return;
      const order = (await tx.get(db.collection("orders").doc(job.orderId))).data();
      const transfer = job.event === "transfer";
      const createdMs = job.createdAt?.toMillis?.() ?? Number(job.createdAt);
      if (!order || (transfer && (order.paymentReview || order.payos?.exception?.type === "underpaid" || order.paymentStatus !== "unpaid" || order.paymentMethod !== "bank_transfer" ||
          Date.now() - createdMs > 7200000)) || order.status === "cancelled" || (job.event === "shipping" && order.status !== "shipping") ||
          (job.event === "paid" && order.paymentStatus !== "paid")) {
        tx.set(doc.ref, { state: "skipped" }, { merge: true });
        return;
      }
      if (transfer && order.paymentLinkState === "pending") return;
      if (!transfer && !env[templates[job.event]]) {
        tx.set(doc.ref, { state: "failed", reason: "missing_template" }, { merge: true });
        return;
      }
      try {
        const message = prepareMessage(order, job, env);
        tx.set(doc.ref, { state: "sending", attemptedAt: new Date(), trackingId: message.tracking_id }, { merge: true });
        return message;
      } catch (error) {
        const reason = ["invalid_phone", "missing_template_field", "recipient_mismatch", "payment_details_mismatch"].includes(error.message) ? error.message : "invalid_template_mapping";
        tx.set(doc.ref, { state: "failed", reason }, { merge: true });
      }
    });
    if (!payload) continue;
    let result;
    try {
      const response = await fetchImpl("https://business.openapi.zalo.me/message/template", {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(3500),
        headers: { "Content-Type": "application/json", access_token: env.ZALO_OA_ACCESS_TOKEN },
        body: JSON.stringify(payload),
      });
      const body = await response.json();
      if (response.ok && body.error === 0) {
        result = { state: "accepted", messageId: String(body.data?.msg_id || "") };
        accepted++;
      } else {
        result = Number.isInteger(body.error) && body.error !== 0
          ? { state: "failed", providerCode: body.error } : { state: "unknown" };
      }
    } catch { result = { state: "unknown" }; }
    await doc.ref.set({ ...result, updatedAt: new Date() }, { merge: true });
    if (++attempted === 10) break;
  }
  return { checked, accepted };
}
