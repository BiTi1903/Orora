import { categoryPaths } from "../src/lib/storefront-paths.js";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { localizeHomeContent, localizeProduct } from "../src/lib/i18n.js";
import { findProductByRoute, withProductIdentity } from "../src/lib/product-identity.js";
import { pageSeo } from "../src/lib/seo.js";
import { heroShareImage } from "../src/lib/share-image.js";
import { productMainImage } from "../src/lib/image-cdn.js";
import { escapeHtml as escape } from "../src/lib/escape-html.js";

let builtHtml;
async function readTemplate() {
  return builtHtml ??= await readFile(join(process.cwd(), "dist", process.env.VERCEL ? "storefront-app.html" : "index.html"), "utf8");
}

// Ảnh lớn đầu trang chi tiết: báo trình duyệt tải ngay từ HTML thay vì đợi JS chạy xong mới biết ảnh nào.
// Cùng quy tắc chọn cỡ với ProductDetail (productMainImage theo chiều rộng màn hình) để không tải 2 lần.
export function productImagePreloads(src) {
  const image = typeof src === "string" ? src.trim() : "";
  if (!/^https:\/\//.test(image)) return "";
  const variants = [["(max-width: 600px)", 600], ["(min-width: 600.02px) and (max-width: 1200px)", 1200], ["(min-width: 1200.02px)", 1201]]
    .map(([media, width]) => [media, productMainImage(image, width)]);
  if (variants.every(([, url]) => url === image)) return `<link rel="preload" as="image" fetchpriority="high" href="${escape(image)}">`;
  return variants.map(([media, url]) => `<link rel="preload" as="image" fetchpriority="high" media="${media}" href="${escape(url)}">`).join("\n");
}

function renderPage(template, seo, locale, product, image, facebookAppId) {
  const meta = {
    description: seo.description, robots: seo.noindex ? "noindex, follow" : "index, follow",
    ...(/^\d+$/.test(facebookAppId || "") ? { "fb:app_id": facebookAppId } : {}),
    "og:locale": { vi: "vi_VN", en: "en_US", ja: "ja_JP" }[locale],
    "og:type": product ? "product" : "website", "og:title": seo.title, "og:description": seo.description,
    "og:url": seo.url, "og:image": image,
    ...(image.startsWith("https://ororavn.com/share-images/") ? {
      "og:image:secure_url": image, "og:image:type": "image/jpeg", "og:image:width": "1200", "og:image:height": "630"
    } : {}), "og:image:alt": seo.name,
    "twitter:title": seo.title, "twitter:description": seo.description, "twitter:image": image,
  };
  const preloads = product ? productImagePreloads(product.image) : "";
  const tags = Object.entries(meta).map(([key, value]) =>
    `<meta ${key.startsWith("og:") || key.startsWith("fb:") ? "property" : "name"}="${key}" content="${escape(value)}">`).join("\n");
  return template.replace('<html lang="vi">', () => `<html lang="${locale}">`)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(seo.title)}</title>`)
    .replace(/<meta\s+(?:name|property)="([^"]+)"[^>]*>/g, (tag, key) => Object.hasOwn(meta, key) ? "" : tag)
    .replace(/<script type="application\/ld\+json" id="orora-structured-data">[\s\S]*?<\/script>/,
      () => `<script type="application/ld+json" id="orora-structured-data">${JSON.stringify(seo.structuredData).replace(/</g, "\\u003c")}</script>`)
    .replace(/<meta charset="UTF-8"\s*\/?>/i, match => `${match}\n${tags}\n<link rel="canonical" href="${escape(seo.url)}">\n${seo.alternates.map(({lang,href}) => `<link rel="alternate" hreflang="${lang}" href="${escape(href)}">`).join("\n")}`)
    // Sau thẻ viewport: điện thoại đọc media của preload theo bề ngang thật, không theo 980px mặc định.
    .replace(/<meta\s+name="viewport"[^>]*>/i, match => preloads ? `${match}\n${preloads}` : match)
    .replace('<div id="root"></div>', () => `<div id="root"><noscript><main><h1>${escape(seo.name)}</h1><p>${escape(seo.description)}</p><img src="${escape(image)}" alt="${escape(seo.name)}" width="600" style="max-width:100%;height:auto"></main></noscript></div>`);
}

function sendNotFound(req, res, template, missingPath, locale = "vi") {
  const raw = typeof missingPath === "string" ? missingPath.slice(0, 200) : "";
  const path = "/" + raw.replace(/^\/+/, "").replace(/[^\w\-./~%]/g, "");
  const seo = pageSeo(path, {}, [], false, undefined, locale);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("X-Robots-Tag", "noindex, follow");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400");
  return res.status(404).end(req.method === "HEAD" ? "" : renderPage(template.replace('<body>', '<body data-not-found>'), seo, locale, undefined, heroShareImage({}), ""));
}

const PRODUCT_FIELDS = ["name","active","slug","slugAliases","canonicalSlug","publicId","number","description","story","image","image2","price","translations","translationSheet"];
// Đường dẫn chuẩn của một sản phẩm phụ thuộc vào cả danh mục (tên trùng thì thêm số), nên không tra riêng một sản phẩm được.
// Thay vào đó giữ danh mục gọn trong bộ nhớ của máy chủ đang chạy 60 giây (bằng thời gian cache CDN của trang):
// nhiều trang sản phẩm hoặc link lạ trong cùng phút chỉ đọc Firestore một lần.
const CATALOG_TTL_MS = 60_000;
export function createStorefrontPageHandler({ getDb, loadTemplate = readTemplate, now = Date.now }) {
  let catalogCache = null;
  const loadCatalog = (db) => {
    if (catalogCache && now() - catalogCache.at < CATALOG_TTL_MS) return catalogCache.promise;
    const promise = db.collection("products").select(...PRODUCT_FIELDS).get().then((snap) => withProductIdentity(snap.docs.map(doc => ({ ...doc.data(), id: doc.id }))));
    const entry = { at: now(), promise };
    catalogCache = entry;
    promise.catch(() => { if (catalogCache === entry) catalogCache = null; });
    return promise;
  };
  return async (req, res) => {
    if (!["GET", "HEAD"].includes(req.method)) {
      res.setHeader("Allow", "GET, HEAD");
      return res.status(405).end();
    }
    const { shareSlug: slug, sharePage: page = "home", shareLang: lang, missingPath } = req.query;
    // Đường dẫn không có trong web (link cũ, gõ nhầm): trả trang "Trang không tồn tại" của web với mã 404, không đọc database
    // (bot dò đường dẫn lạ không làm tốn lượt đọc Firestore).
    if (page === "notfound") return sendNotFound(req, res, await loadTemplate(), missingPath);
    const locale = lang === "jp" ? "ja" : lang === "en" ? "en" : "vi";
    if ((slug !== undefined && (typeof slug !== "string" || !slug || slug.length > 200 || /[/\\]/.test(slug))) ||
        !["home", "danh-gia", "chinh-sach", "tra-cuu-don-hang"].includes(page)) return res.status(404).end();
    const path = slug ? "/product/" + encodeURIComponent(slug) : page === "home" ? "/" : "/" + page;
    const template = await loadTemplate();
    let home = {}, product, unavailable = false;
    try {
      const db = getDb();
      const [settings, catalog, categories] = await Promise.all([
        db.collection("settings").doc("home").get(),
        slug && loadCatalog(db),
        req.query.shareCategory && db.collection("settings").doc("productCategories").get(),
      ]);
      if (categories) {
        const items = categories.data()?.items || [];
        if (!categoryPaths(items).includes(req.query.shareCategory) && !items.some(item => item.id === req.query.shareCategory))
          return sendNotFound(req, res, template, "san-pham/" + req.query.shareCategory, locale);
      }
      home = localizeHomeContent(settings.data() || {}, locale);
      if (catalog) {
        const match = findProductByRoute(catalog, slug);
        if (match && match.active !== false) product = localizeProduct(match, locale);
      }
    } catch { unavailable = true; }
    const seo = pageSeo(product ? "/product/" + product.canonicalSlug : path, home, product ? [product] : [], unavailable, undefined, locale);
    const image = heroShareImage({ heroImage: product?.image || product?.image2 || home.heroImage, heroImageMobile: home.heroImageMobile });
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", unavailable || seo.noindex ? "no-store" : "public, max-age=0, s-maxage=60, stale-while-revalidate=120");
    const status = unavailable ? 503 : slug && !product ? 404 : 200;
    return res.status(status).end(req.method === "HEAD" ? "" : renderPage(template, seo, locale, product, image, home.shopLinks?.facebookAppId));
  };
}
