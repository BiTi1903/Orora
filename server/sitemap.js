import { productPath, withProductIdentity } from "../src/lib/product-identity.js";
import { localeAlternates } from "../src/lib/seo.js";
const escapeXml = (value) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
export function createSitemapHandler({ getDb }) {
  return async (req, res) => {
    if (!["GET", "HEAD"].includes(req.method)) {
      res.setHeader("Allow", "GET, HEAD");
      return res.status(405).end();
    }
    try {
      const snapshot = await getDb().collection("products").get();
      const products = withProductIdentity(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })));
      const paths = ["/", "/chinh-sach", ...products.filter((item) => item.active !== false).map((item) => productPath(item))];
      const entries = [...new Set(paths)].flatMap(path => {
        const variants = localeAlternates(path);
        const links = variants.map(({ lang, href }) =>
          `<xhtml:link rel="alternate" hreflang="${lang}" href="${escapeXml(href)}"/>`).join("");
        return variants.filter(item => item.lang !== "x-default").map(({ href }) =>
          `  <url><loc>${escapeXml(href)}</loc>${links}</url>`);
      });
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join("\n")}\n</urlset>`;
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400");
      return res.status(200).end(req.method === "HEAD" ? "" : xml);
    } catch {
      res.setHeader("Cache-Control", "no-store");
      return res.status(503).end("Sitemap temporarily unavailable");
    }
  };
}
