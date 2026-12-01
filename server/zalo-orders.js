import { createHash } from "node:crypto";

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
    tracking_id: createHash("sha256").update(job.orderId + "-" + job.event).digest("hex").slice(0, 32) };
}

export async function dispatchZalo({ db, env, fetchImpl = fetch }) {
  if (!env.ZALO_OA_ACCESS_TOKEN) return { enabled: false };
  const jobs = await db.collection("zaloOrderNotifications").where("state", "==", "queued").limit(10).get();
  let accepted = 0;
  for (const doc of jobs.docs) {
    const payload = await db.runTransaction(async tx => {
      const job = (await tx.get(doc.ref)).data();
      if (job?.state !== "queued") return;
      const order = (await tx.get(db.collection("orders").doc(job.orderId))).data();
      if (!order || order.status === "cancelled" || (job.event === "shipping" && order.status !== "shipping") ||
          (job.event === "paid" && order.paymentStatus !== "paid")) {
        tx.set(doc.ref, { state: "skipped" }, { merge: true });
        return;
      }
      if (!env[templates[job.event]]) {
        tx.set(doc.ref, { state: "failed", reason: "missing_template" }, { merge: true });
        return;
      }
      try {
        const message = prepareMessage(order, job, env);
        tx.set(doc.ref, { state: "sending", attemptedAt: new Date(), trackingId: message.tracking_id }, { merge: true });
        return message;
      } catch (error) {
        const reason = ["invalid_phone", "missing_template_field"].includes(error.message) ? error.message : "invalid_template_mapping";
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
  }
  return { checked: jobs.docs.length, accepted };
}
