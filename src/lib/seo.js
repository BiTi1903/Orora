import {localizedPath} from "./locale-path.js";
import {SHARE_IMAGE_PATH,heroShareImage} from "./share-image.js";
import {parseVndPrice} from "./commerce.js";
import { findProductByRoute, productPath } from "./product-identity.js";
import { productImages } from "./product-content.js";
export const SITE_URL = "https://ororavn.com";
export function localeAlternates(path) {
  return ["vi", "en", "ja", "x-default"].map(lang => ({ lang, href: SITE_URL + localizedPath(path, lang) }));
}
const SITE_NAME = "ORORA";
const compact = (value) => String(value || "").replace(/\s+/g, " ").trim();
const imageUrl = (value) => {
  try { const url = new URL(value, SITE_URL); return ["http:", "https:"].includes(url.protocol) ? url.href : null; } catch { return null; }
};
const description = (value) => compact(value).slice(0, 160);
const STOCK_AVAILABILITY = {
  in: "https://schema.org/InStock",
  low: "https://schema.org/LimitedAvailability",
  out: "https://schema.org/OutOfStock",
};

export function pageSeo(pathname, home = {}, products = [], productsLoading = false, stockState, locale = "vi") {
  const normalized = pathname.replace(/\/$/, "") || "/";
  const path = ["/san-pham", "/ve-orora", "/lien-he"].includes(normalized) ? "/" : normalized;
  const pages = {
    "/danh-gia": { name:"Đánh giá sản phẩm", title:"Đánh giá sản phẩm | ORORA VN", description:"Gửi đánh giá cho sản phẩm ORORA bạn đã mua.", noindex:true },
    "/tra-cuu-don-hang": { name:"Tra cứu đơn hàng", title:"Tra cứu đơn hàng | ORORA VN", description:"Kiểm tra trạng thái đơn hàng ORORA bằng mã đơn hoặc số điện thoại đặt hàng.", noindex:true },
    "/chinh-sach": { name:"Chính sách & Điều khoản", title:"Chính sách bảo mật, đổi trả & điều khoản | ORORA VN", description:"Chính sách bảo mật thông tin, điều khoản sử dụng và cam kết đổi trả khi mua sắm tại ORORA VN." },
    "/": { name: SITE_NAME, title: "ORORA | Chăm sóc cơ thể chuẩn Y khoa Nhật Bản", description: description(home.footerDescription) || "Khám phá sản phẩm làm đẹp và chăm sóc da của ORORA VN. Tìm hiểu sản phẩm và liên hệ ORORA." },
  };
  const translatedPages = {
    en: {
      "/danh-gia": ["Product reviews","Rate your ORORA purchase."],
      "/": ["ORORA | Japanese Medical-Grade Body & Intimate Care", "Discover ORORA skincare and body care products from Japan."],
      "/chinh-sach": ["Store policies", "Read ORORA’s shopping, returns and privacy policies."],
      "/tra-cuu-don-hang": ["Track your order", "Check the status of your ORORA order."],
    },
    ja: {
      "/danh-gia": ["商品レビュー","ORORAで購入した商品の感想をお聞かせください。"],
      "/": ["ORORA | 日本の皮膚科学発想ボディケア", "ORORAのスキンケア・ボディケア商品をご紹介します。"],
      "/chinh-sach": ["ご利用ガイド", "ORORAのお買い物、返品、プライバシーに関するご案内です。"],
      "/tra-cuu-don-hang": ["注文状況の確認", "ORORAでご注文いただいた商品の状況を確認できます。"],
    },
  };
  let page = pages[path];
  const copy = translatedPages[locale]?.[path];
  if (copy) page = { ...page, name: path === "/" ? SITE_NAME : copy[0], title: path === "/" ? copy[0] : copy[0] + " | ORORA VN",
    description: path === "/" ? description(home.footerDescription) || copy[1] : copy[1] };
  let product;
  if (path.startsWith("/product/")) {
    let id;
    try { id = decodeURIComponent(path.slice(9)); } catch { id = ""; }
    product = findProductByRoute(products, id);
    if (product?.active === false) product = null;
    page = product ? {
      name: product.name, title: `${compact(product.name)} | ORORA VN`,
      description: description(product.description || product.story) || (locale==="ja" ? `ORORA VNで${compact(product.name)}の詳細をご覧ください。` : locale==="en" ? `Discover ${compact(product.name)} at ORORA VN.` : `Tìm hiểu ${compact(product.name)} tại ORORA VN.`),
    } : { name: "Sản phẩm", title: "Sản phẩm | ORORA VN", description: "Thông tin sản phẩm ORORA VN.", noindex: !productsLoading };
  }
  const missing = locale === "en" ? "Page not found" : locale === "ja" ? "ページが見つかりません" : "Trang không tồn tại";
  page ||= { name: missing, title: missing + " | ORORA VN", description: "", noindex: true };
  const url = `${SITE_URL}${localizedPath(product ? productPath(product) : path, locale)}`;
  const graph = [
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, alternateName: "ORORA VN", url: `${SITE_URL}/`, inLanguage: "vi-VN" },
    { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: SITE_NAME, url: `${SITE_URL}/`,
      ...(home.footerEmail ? { email: home.footerEmail } : {}),
      ...(home.footerPhone ? { telephone: home.footerPhone } : {}),
      sameAs: [home.footerInstagram, home.footerFacebook, home.footerTikTok, home.footerYouTube].filter((value) => /^https?:\/\//.test(value || "")),
    },
    { "@type": "WebPage", "@id": `${url}#webpage`, url, name: page.title, description: page.description, inLanguage: locale === "vi" ? "vi-VN" : locale, isPartOf: { "@id": `${SITE_URL}/#website` } },
  ];
  if (path !== "/" && !page.noindex) {
    const crumbs = [{ name: "Trang chủ", item: `${SITE_URL}${localizedPath("/",locale)}` }];
    crumbs.push({ name: page.name, item: url });
    graph.push({ "@type": "BreadcrumbList", itemListElement: crumbs.map((crumb, index) => ({ "@type": "ListItem", position: index + 1, ...crumb })) });
  }
  if (product) {
    const price=parseVndPrice(product.price);
    const images = [...new Set(productImages(product).map(imageUrl).filter(Boolean))];
    const availability = STOCK_AVAILABILITY[stockState];
    graph.push({ "@type": "Product", name: product.name, description: page.description, url,
      ...(images.length === 1 ? { image: images[0] } : images.length > 1 ? { image: images } : {}),
      ...(product.brand?{brand:{"@type":"Brand",name:compact(product.brand)}}:{}),
      ...(price !== null ? { offers: { "@type": "Offer", priceCurrency: "VND", price:String(price), url, ...(availability ? { availability } : {}) } } : {}),
    });
  }
  return { ...page, url, alternates: page.noindex ? [] : localeAlternates(product ? productPath(product) : path), image: (product?.image && heroShareImage({heroImage:product.image},SITE_URL)) || ((home.heroImage || home.heroImageMobile || home.heroMobileImage) ? heroShareImage(home,SITE_URL) : `${SITE_URL}${SHARE_IMAGE_PATH}`), structuredData: { "@context": "https://schema.org", "@graph": graph } };
}
