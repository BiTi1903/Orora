import { createHmac, timingSafeEqual } from "node:crypto";

const PAYOS_API_ORIGIN = "https://api-merchant.payos.vn";

export function payosConfigured(env = process.env) {
  return Boolean(
    String(env?.PAYOS_CLIENT_ID || "").trim() &&
    String(env?.PAYOS_API_KEY || "").trim() &&
    String(env?.PAYOS_CHECKSUM_KEY || "").trim()
  );
}

function sortObjectByKey(object) {
  return Object.keys(object || {})
    .sort()
    .reduce((acc, key) => {
      acc[key] = object[key];
      return acc;
    }, {});
}

export function payosQueryString(data) {
  const sorted = sortObjectByKey(data);
  return Object.keys(sorted)
    .filter((key) => sorted[key] !== undefined)
    .map((key) => {
      let value = sorted[key];
      if (value && Array.isArray(value)) {
        value = JSON.stringify(value.map((item) => (item && typeof item === "object" ? sortObjectByKey(item) : item)));
      }
      if ([null, undefined, "undefined", "null"].includes(value)) {
        value = "";
      }
      return `${key}=${value}`;
    })
    .join("&");
}

export function payosSignData(data, checksumKey) {
  const query = payosQueryString(data);
  return createHmac("sha256", String(checksumKey || "")).update(query).digest("hex");
}

export function verifyPayosSignature(data, signature, checksumKey) {
  if (!data || typeof data !== "object" || typeof signature !== "string" || !signature.trim() || !checksumKey) {
    return false;
  }
  const expected = payosSignData(data, checksumKey);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature.trim().toLowerCase(), "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function allocatePayosOrderCode(displayCode) {
  const match = /^OW_(\d+)B$/.exec(displayCode);
  if (!match) throw new Error("Invalid transfer order code");
  return 10000000000000 + Number(match[1]);
}

export function formatPayosDescription(displayCode) {
  const clean = String(displayCode || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9 _-]/g, "")
    .trim();
  const text = clean ? `ORORA ${clean}` : "Thanh toan ORORA";
  return text.slice(0, 25);
}

export async function createPayosPaymentLink({
  orderCode,
  displayCode,
  templateCompatibleNote = false,
  amount,
  buyerName = "",
  buyerEmail = "",
  buyerPhone = "",
  buyerAddress = "",
  items = [],
  siteOrigin = "https://ororavn.com",
  env = process.env,
  fetchImpl = fetch,
}) {
  if (!payosConfigured(env)) return null;
  const numericAmount = Math.round(Number(amount));
  if (!Number.isSafeInteger(numericAmount) || numericAmount <= 0) return null;

  const returnUrl = `${siteOrigin}/tra-cuu-don-hang?code=${encodeURIComponent(displayCode || "")}`;
  const cancelUrl = returnUrl;
  const description = formatPayosDescription(templateCompatibleNote ? displayCode.replaceAll("_", "") : displayCode);

  const signature = payosSignData(
    { amount: numericAmount, cancelUrl, description, orderCode, returnUrl },
    env.PAYOS_CHECKSUM_KEY,
  );

  const payload = {
    orderCode,
    amount: numericAmount,
    description,
    buyerName: String(buyerName || "").slice(0, 100),
    buyerEmail: String(buyerEmail || "").slice(0, 100),
    buyerPhone: String(buyerPhone || "").slice(0, 30),
    buyerAddress: String(buyerAddress || "").slice(0, 200),
    items: (Array.isArray(items) && items.length ? items : [{ name: `Don hang ${displayCode || orderCode}`, quantity: 1, price: numericAmount }]).map((item) => ({
      name: String(item.name || "San pham ORORA").slice(0, 100),
      quantity: Math.max(1, Math.round(Number(item.quantity) || 1)),
      price: Math.max(0, Math.round(Number(item.price ?? item.unitPrice ?? numericAmount) || 0)),
    })),
    cancelUrl,
    returnUrl,
    expiredAt: Math.floor(Date.now() / 1000) + 24 * 60 * 60,
    signature,
  };

  const response = await fetchImpl(`${PAYOS_API_ORIGIN}/v2/payment-requests`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-client-id": String(env.PAYOS_CLIENT_ID).trim(),
      "x-api-key": String(env.PAYOS_API_KEY).trim(),
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000),
  });
  const json = await response.json().catch(() => null);
  if (!response.ok || json?.code !== "00" || !json?.data?.qrCode) {
    throw Object.assign(new Error(json?.desc || "payos_create_failed"), { payosCode: json?.code });
  }
  const d = json.data;
  return {
    orderCode: Number(d.orderCode) || orderCode,
    paymentLinkId: String(d.paymentLinkId || ""),
    checkoutUrl: String(d.checkoutUrl || ""),
    qrCode: String(d.qrCode || ""),
    bin: String(d.bin || ""),
    accountNumber: String(d.accountNumber || ""),
    accountName: String(d.accountName || ""),
    description: String(d.description || description),
    amount: Number(d.amount) || numericAmount,
    status: String(d.status || "PENDING"),
  };
}

export async function confirmPayosWebhook({
  webhookUrl,
  env = process.env,
  fetchImpl = fetch,
}) {
  if (!payosConfigured(env)) {
    throw Object.assign(new Error("Chưa cấu hình đủ PAYOS_CLIENT_ID, PAYOS_API_KEY và PAYOS_CHECKSUM_KEY trên Vercel."), { status: 400 });
  }
  const response = await fetchImpl(`${PAYOS_API_ORIGIN}/confirm-webhook`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-client-id": String(env.PAYOS_CLIENT_ID).trim(),
      "x-api-key": String(env.PAYOS_API_KEY).trim(),
    },
    body: JSON.stringify({ webhookUrl }),
    signal: AbortSignal.timeout(10000),
  });
  const json = await response.json().catch(() => null);
  if (!response.ok || json?.code !== "00") {
    throw Object.assign(new Error(json?.desc || "PayOS từ chối xác nhận Webhook URL. Kiểm tra lại 3 khóa trên Vercel và đảm bảo đã Redeploy."), { status: 502 });
  }
  return { webhookUrl, raw: json };
}


function payosHeaders(env) {
  return { "Content-Type": "application/json", "x-client-id": String(env.PAYOS_CLIENT_ID).trim(), "x-api-key": String(env.PAYOS_API_KEY).trim() };
}

// Trạng thái link thanh toán: PENDING | PROCESSING | PAID | UNDERPAID | CANCELLED | EXPIRED. Lỗi mạng/API thì ném lỗi
// để nơi gọi KHÔNG hủy đơn khi chưa chắc khách chưa trả tiền.
export async function getPayosPaymentStatus({ orderCode, env = process.env, fetchImpl = fetch }) {
  const response = await fetchImpl(`${PAYOS_API_ORIGIN}/v2/payment-requests/${encodeURIComponent(orderCode)}`, { headers: payosHeaders(env), signal: AbortSignal.timeout(8000) });
  const json = await response.json().catch(() => null);
  if (!response.ok || json?.code !== "00" || !json?.data) throw Object.assign(new Error(json?.desc || "payos_status_failed"), { payosCode: json?.code });
  return { status: String(json.data.status || "").toUpperCase(), amountPaid: Number(json.data.amountPaid) || 0 };
}

export async function cancelPayosPaymentLink({ orderCode, reason = "Khach huy don", env = process.env, fetchImpl = fetch }) {
  const response = await fetchImpl(`${PAYOS_API_ORIGIN}/v2/payment-requests/${encodeURIComponent(orderCode)}/cancel`, { method: "POST", headers: payosHeaders(env), body: JSON.stringify({ cancellationReason: String(reason).slice(0, 100) }), signal: AbortSignal.timeout(8000) });
  const json = await response.json().catch(() => null);
  if (!response.ok || json?.code !== "00") throw Object.assign(new Error(json?.desc || "payos_cancel_failed"), { payosCode: json?.code });
  return { status: String(json.data?.status || "CANCELLED").toUpperCase() };
}
