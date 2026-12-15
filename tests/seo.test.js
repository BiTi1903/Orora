import test from "node:test";
import assert from "node:assert/strict";
import { pageSeo } from "../src/lib/seo.js";
import { createSitemapHandler } from "../server/sitemap.js";
import { memoryDb, response } from "./firestore-memory.js";

test("product SEO uses its own canonical, description and breadcrumb without fabricated reviews", () => {
  const seo = pageSeo("/product/serum", {}, [{ id: "serum", name: "Serum ORORA", description: "Dưỡng da\n mỗi ngày", price: "250.000đ", image: "https://images.example/serum.jpg" }]);
  assert.equal(seo.url, "https://ororavn.com/product/serum-orora");
  assert.equal(seo.title, "Serum ORORA | ORORA VN");
  assert.equal(seo.description, "Dưỡng da mỗi ngày");
  const product = seo.structuredData["@graph"].find((entry) => entry["@type"] === "Product");
  assert.equal(product.offers.price, "250000");
  assert.equal(product.offers.priceCurrency, "VND");
  assert.equal(product.aggregateRating, undefined);
  assert.equal(product.offers.availability, undefined);
  const crumbs = seo.structuredData["@graph"].find((entry) => entry["@type"] === "BreadcrumbList");
  assert.deepEqual(crumbs.itemListElement.map((entry) => entry.name), ["Trang chủ", "Serum ORORA"]);
});

test("old section URLs canonicalize to the homepage; admin and hidden products are not indexed", () => {
  for (const path of ["/", "/san-pham", "/ve-orora", "/lien-he"]) {
    const seo = pageSeo(path);
    assert.equal(seo.url, "https://ororavn.com/");
    assert.ok(!seo.noindex);
    const site=seo.structuredData["@graph"].find(entry=>entry["@type"]==="WebSite");
    assert.equal(site.name,"ORORA");
    assert.equal(site.alternateName,"ORORA VN");
  }
  assert.equal(pageSeo("/admin").noindex, true);
  assert.equal(pageSeo("/product/hidden", {}, [{ id: "hidden", active: false }]).noindex, true);
  const seo = pageSeo("/product/contact", {}, [{ id: "contact", name: "Sản phẩm", price: "Liên hệ", image: "javascript:alert(1)" }]);
  const product = seo.structuredData["@graph"].find((entry) => entry["@type"] === "Product");
  assert.equal(product.offers, undefined);
  assert.equal(product.image, undefined);
});

test("sitemap tracks published Firebase products and excludes hidden or sample routes", async () => {
  const db = memoryDb();
  await db.collection("products").doc("serum").set({ name: "Serum", active: true });
  await db.collection("products").doc("hidden").set({ name: "Hidden", active: false });
  const res = response(); res.end = res.send;
  await createSitemapHandler({ getDb: () => db })({ method: "GET" }, res);
  assert.equal(res.statusCode, 200);
  assert.match(res.body, /https:\/\/ororavn.com\/product\/serum/);
  assert.ok(res.body.includes("<loc>https://ororavn.com/jp/product/serum</loc>"));
  assert.ok(res.body.includes('hreflang="ja" href="https://ororavn.com/jp/product/serum"'));
  assert.ok(res.body.includes('hreflang="en" href="https://ororavn.com/en/chinh-sach"'));
  assert.equal((res.body.match(/hreflang="x-default"/g)||[]).length,9);
  assert.ok(!res.body.includes("/san-pham"));
  assert.ok(!res.body.includes("/ve-orora"));
  assert.ok(!res.body.includes("/lien-he"));
  assert.ok(!res.body.includes("hidden"));
  assert.ok(!res.body.includes("first-story"));
  await db.collection("products").doc("serum").delete();
  const updated = response(); updated.end = updated.send;
  await createSitemapHandler({ getDb: () => db })({ method: "GET" }, updated);
  assert.ok(!updated.body.includes("/product/serum"));
});

test("sitemap errors are retryable and never return credentials", async () => {
  const res = response(); res.end = res.send;
  await createSitemapHandler({ getDb: () => { throw new Error("private_key=secret"); } })({ method: "GET" }, res);
  assert.equal(res.statusCode, 503);
  assert.equal(res.headers["Cache-Control"], "no-store");
  assert.ok(!res.body.includes("secret"));
});

test('product schema uses validated numeric VND prices and never invents manufacturer identity',()=>{
 for(const price of [409000,'409000','409.000đ']){
  const seo=pageSeo('/product/gel',{},[{id:'gel',name:'Gel',price}]);const product=seo.structuredData['@graph'].find(item=>item['@type']==='Product');assert.equal(product.offers.price,'409000');assert.equal(product.brand,undefined);
 }
 const seo=pageSeo('/product/gel',{},[{id:'gel',name:'Gel',price:'Liên hệ',brand:'Bodyplex'}]);const product=seo.structuredData['@graph'].find(item=>item['@type']==='Product');assert.equal(product.offers,undefined);assert.equal(product.brand.name,'Bodyplex');
});

test('product page HTML preloads the exact main image size the detail page will request', async () => {
  const { productImagePreloads } = await import('../server/storefront-page.js');
  const { productMainImage } = await import('../src/lib/image-cdn.js');
  const src = ' https://res.cloudinary.com/demo/image/upload/v1/bottle.png ';
  const html = productImagePreloads(src);
  for (const [width, media] of [[390, '(max-width: 600px)'], [1024, 'and (max-width: 1200px)'], [1440, '(min-width: 1200.02px)']]) {
    const url = productMainImage(src.trim(), width);
    assert.ok(html.includes(`href="${url}"`), `missing ${url}`);
    assert.ok(html.includes(media));
  }
  assert.equal((html.match(/rel="preload"/g) || []).length, 3);
  assert.equal(productImagePreloads('https://cdn.example.com/a.jpg'), '<link rel="preload" as="image" fetchpriority="high" href="https://cdn.example.com/a.jpg">');
  assert.equal(productImagePreloads('javascript:alert(1)'), '');
  assert.equal(productImagePreloads(''), '');
  assert.ok(!productImagePreloads('https://x.com/a.jpg?"><script>').includes('"><script>'));
});

test('unknown paths get the site not-found page with a 404 status and no database read', async () => {
  const { createStorefrontPageHandler } = await import('../server/storefront-page.js');
  const template = '<!doctype html><html lang="vi"><head><meta charset="UTF-8"><title>x</title></head><body><div id="root"></div></body></html>';
  let reads = 0;
  const handler = createStorefrontPageHandler({ getDb: () => { reads++; throw new Error('no db'); }, loadTemplate: async () => template });
  const headers = {};
  let status, body;
  const res = { setHeader: (k, v) => { headers[k] = v; }, status: (code) => { status = code; return res; }, end: (html) => { body = html; return res; } };
  await handler({ method: 'GET', query: { sharePage: 'notfound', missingPath: 'khuyen-mai"><script>' } }, res);
  assert.equal(status, 404);
  assert.equal(reads, 0);
  assert.match(headers['X-Robots-Tag'], /noindex/);
  assert.match(body, /<title>Trang không tồn tại \| ORORA VN<\/title>/);
  assert.match(body, /<meta name="robots" content="noindex, follow">/);
  assert.ok(!body.includes('<script>'));
  assert.ok(body.includes('<div id="root">'));
});

test('product share pages reuse the catalog for a minute instead of reading every product on each request', async () => {
  const { createStorefrontPageHandler } = await import('../server/storefront-page.js');
  const template = '<!doctype html><html lang="vi"><head><meta charset="UTF-8"><title>x</title></head><body><div id="root"></div></body></html>';
  let clock = 1_000_000, catalogReads = 0, fail = false;
  const docs = [{ id: 'gel', data: () => ({ name: 'Gel', image: '/gel.jpg' }) }, { id: 'gel-2', data: () => ({ name: 'Gel', number: '2' }) }];
  const db = { collection: (name) => name === 'settings'
    ? { doc: () => ({ get: async () => ({ data: () => ({}) }) }) }
    : { select: () => ({ get: async () => { catalogReads++; if (fail) throw new Error('down'); return { docs }; } }) } };
  const handler = createStorefrontPageHandler({ getDb: () => db, loadTemplate: async () => template, now: () => clock });
  const run = async (shareSlug) => {
    let status, body = '';
    const res = { setHeader() {}, status: (code) => { status = code; return res; }, end: (html) => { body = html; return res; } };
    await handler({ method: 'GET', query: { shareSlug } }, res);
    return { status, body };
  };
  const first = await run('gel');
  assert.equal(first.status, 200);
  assert.match(first.body, /<title>[^<]*Gel/);
  assert.equal((await run('khong-co')).status, 404);
  assert.equal((await run('gel-2')).status, 200);
  assert.equal(catalogReads, 1);
  clock += 60_001;
  fail = true;
  assert.equal((await run('gel')).status, 503);
  fail = false;
  assert.equal((await run('gel')).status, 200);
  assert.equal(catalogReads, 3);
});

test('public category paths resolve the same source names in every language, missing categories return 404', async () => {
  const { createStorefrontPageHandler } = await import('../server/storefront-page.js');
  const { memoryDb } = await import('./firestore-memory.js');
  const db = memoryDb();
  await db.doc('settings/productCategories').set({ items: [
    { id: 'legacy-id', name: 'Trắng Da' }, { id: 'other-id', name: 'Trắng da' },
  ] });
  const handler = createStorefrontPageHandler({ getDb: () => db,
    loadTemplate: async () => '<html lang="vi"><head><meta charset="UTF-8"><title>x</title></head><body><div id="root"></div></body></html>' });
  for (const shareLang of ['vi', 'en', 'jp']) {
    for (const shareCategory of ['trang-da', 'trang-da-2', 'khong-ton-tai']) {
      const res = { setHeader() {}, status(value) { this.code = value; return this; }, end(html) { this.html = html; } };
      await handler({ method: 'GET', query: { shareCategory, shareLang } }, res);
      assert.equal(res.code, shareCategory === 'khong-ton-tai' ? 404 : 200);
      assert.equal(res.html.includes('data-not-found'), res.code === 404);
      if (res.code === 404) assert.match(res.html, /name="robots" content="noindex, follow"/);
    }
  }
});
