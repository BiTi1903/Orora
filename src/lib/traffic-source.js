// Nguồn khách của phiên truy cập (UTM hoặc trang giới thiệu), gửi kèm đơn hàng để báo cáo doanh thu theo kênh.
const KEY = "orora.source";
const REFERRERS = [
  [/(^|\.)(facebook|fb|messenger)\.(com|me)$|(^|\.)fb\.com$|(^|\.)m\.me$/, "facebook"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)zalo\.(me|vn)$/, "zalo"],
  [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, "youtube"],
  [/(^|\.)google\.[a-z.]+$/, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)coccoc\.com$/, "coccoc"],
  [/(^|\.)shopee\.vn$/, "shopee"],
];
const clean = (value, limit) => String(value || "").toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, limit);

export function detectTrafficSource(href, referrer) {
  const url = new URL(href);
  const utm = clean(url.searchParams.get("utm_source"), 40);
  if (utm) return { name: utm, medium: clean(url.searchParams.get("utm_medium"), 40), campaign: clean(url.searchParams.get("utm_campaign"), 80) };
  if (url.searchParams.has("fbclid")) return { name: "facebook", medium: "social", campaign: "" };
  if (url.searchParams.has("gclid")) return { name: "google", medium: "cpc", campaign: "" };
  if (url.searchParams.has("ttclid")) return { name: "tiktok", medium: "cpc", campaign: "" };
  let host = "";
  try { host = referrer ? new URL(referrer).hostname.replace(/^www\./, "") : ""; } catch { host = ""; }
  if (!host || host === url.hostname.replace(/^www\./, "")) return null;
  const known = REFERRERS.find(([pattern]) => pattern.test(host));
  return known ? { name: known[1], medium: known[1] === "google" || known[1] === "bing" || known[1] === "coccoc" ? "organic" : "social", campaign: "" } : { name: clean(host, 40), medium: "referral", campaign: "" };
}

// Gọi khi tải trang: giữ nguồn đầu tiên của phiên, nhưng link có UTM mới luôn ghi đè.
export function rememberTrafficSource() {
  if (typeof window === "undefined") return;
  try {
    const found = detectTrafficSource(window.location.href, document.referrer);
    const saved = sessionStorage.getItem(KEY);
    const hasUtm = new URL(window.location.href).searchParams.has("utm_source");
    if (found && (!saved || hasUtm)) sessionStorage.setItem(KEY, JSON.stringify(found));
    else if (!saved) sessionStorage.setItem(KEY, JSON.stringify({ name: "direct", medium: "", campaign: "" }));
  } catch { /* Storage is optional. */ }
}

export function currentTrafficSource() {
  try { const value = JSON.parse(sessionStorage.getItem(KEY) || "null"); return value && typeof value.name === "string" ? value : null; } catch { return null; }
}
