import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { localizeHomeContent, localizeProduct } from "../src/lib/i18n.js";
import { findProductByRoute, withProductIdentity } from "../src/lib/product-identity.js";
import { pageSeo } from "../src/lib/seo.js";
import { heroShareImage } from "../src/lib/share-image.js";

const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escape = value => String(value).replace(/[&<>"']/g, ch => entities[ch]);
let builtHtml;
async function readTemplate() {
  return builtHtml ??= await readFile(join(process.cwd(), "dist", process.env.VERCEL ? "storefront-app.html" : "index.html"), "utf8");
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
  const tags = Object.entries(meta).map(([key, value]) =>
    `<meta ${key.startsWith("og:") || key.startsWith("fb:") ? "property" : "name"}="${key}" content="${escape(value)}">`).join("\n");
  return template.replace('<html lang="vi">', () => `<html lang="${locale}">`)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(seo.title)}</title>`)
    .replace(/<meta\s+(?:name|property)="([^"]+)"[^>]*>/g, (tag, key) => Object.hasOwn(meta, key) ? "" : tag)
    .replace(/<script type="application\/ld\+json" id="orora-structured-data">[\s\S]*?<\/script>/,
      () => `<script type="application/ld+json" id="orora-structured-data">${JSON.stringify(seo.structuredData).replace(/</g, "\\u003c")}</script>`)
    .replace(/<meta charset="UTF-8"\s*\/?>/i, match => `${match}\n${tags}\n<link rel="canonical" href="${escape(seo.url)}">`)
    .replace('<div id="root"></div>', () => `<div id="root"><noscript><main><h1>${escape(seo.name)}</h1><p>${escape(seo.description)}</p><img src="${escape(image)}" alt="${escape(seo.name)}" width="600" style="max-width:100%;height:auto"></main></noscript></div>`);
}

export function createStorefrontPageHandler({ getDb, loadTemplate = readTemplate }) {
  return async (req, res) => {
    if (!["GET", "HEAD"].includes(req.method)) {
      res.setHeader("Allow", "GET, HEAD");
      return res.status(405).end();
    }
    const { shareSlug: slug, sharePage: page = "home", shareLang: lang } = req.query;
    const locale = lang === "jp" ? "ja" : lang === "en" ? "en" : "vi";
    if ((slug !== undefined && (typeof slug !== "string" || !slug || slug.length > 200 || /[/\\]/.test(slug))) ||
        !["home", "chinh-sach", "tra-cuu-don-hang"].includes(page)) return res.status(404).end();
    const path = slug ? "/product/" + encodeURIComponent(slug) : page === "home" ? "/" : "/" + page;
    const template = await loadTemplate();
    let home = {}, product, unavailable = false;
    try {
      const db = getDb();
      const [settings, catalog] = await Promise.all([
        db.collection("settings").doc("home").get(),
        slug && db.collection("products").select("name","active","slug","slugAliases","canonicalSlug","publicId","number","description","story","image","image2","price","translations","translationSheet").get(),
      ]);
      home = localizeHomeContent(settings.data() || {}, locale);
      if (catalog) {
        const products = withProductIdentity(catalog.docs.map(doc => ({ ...doc.data(), id: doc.id })));
        const match = findProductByRoute(products, slug);
        if (match && match.active !== false) product = localizeProduct(match, locale);
      }
    } catch { unavailable = true; }
    const seo = pageSeo(product ? "/product/" + product.canonicalSlug : path, home, product ? [product] : [], unavailable, undefined, locale);
    const image = heroShareImage({ heroImage: product?.image || product?.image2 || home.heroImage, heroImageMobile: home.heroImageMobile });
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", unavailable || page === "tra-cuu-don-hang" ? "no-store" : "public, max-age=0, s-maxage=60, stale-while-revalidate=120");
    const status = unavailable ? 503 : slug && !product ? 404 : 200;
    return res.status(status).end(req.method === "HEAD" ? "" : renderPage(template, seo, locale, product, image, home.shopLinks?.facebookAppId));
  };
}
