import test from "node:test";
import assert from "node:assert/strict";
import { polishStorefront, polishSummary, POLISH_FONTS } from "../src/lib/storefront-polish.js";

test("storefront polish maps every font to the two brand families by role", () => {
  const home = {
    aboutBuilder: { title: { style: { fontFamily: "Georgia" } }, text: { style: { fontFamily: "Noto Sans" } }, label: { style: { fontFamily: "Mulish" } } },
    testimonialsStyles: { title: { fontFamily: '"Noto Serif", serif' }, reviewText: { fontFamily: '"Noto Serif", serif' }, reviewName: { fontFamily: "Georgia" } },
    footerStyles: { logo: { fontFamily: "Georgia" }, columnTitle: { fontFamily: "Georgia" } },
    marqueeStyles: { text: { fontFamily: '"Georgia", serif' } },
    productDetailStyles: { price: { fontFamily: "Noto Sans" }, purchaseOptions: { formHeadingStyle: { fontFamily: "Noto Serif" } }, receiptTextStyle: { fontFamily: "" } },
    navStyles: { logo: { fontFamily: POLISH_FONTS.display } },
    translationSheet: { x: { fontFamily: "Georgia" } },
  };
  const { next, fontChanges } = polishStorefront(home);
  assert.equal(next.aboutBuilder.title.style.fontFamily, POLISH_FONTS.display);
  assert.equal(next.aboutBuilder.text.style.fontFamily, POLISH_FONTS.body);
  assert.equal(next.aboutBuilder.label.style.fontFamily, POLISH_FONTS.body);
  assert.equal(next.testimonialsStyles.title.fontFamily, POLISH_FONTS.display);
  assert.equal(next.testimonialsStyles.reviewText.fontFamily, POLISH_FONTS.body);
  assert.equal(next.testimonialsStyles.reviewName.fontFamily, POLISH_FONTS.body);
  assert.equal(next.footerStyles.logo.fontFamily, POLISH_FONTS.display);
  assert.equal(next.footerStyles.columnTitle.fontFamily, POLISH_FONTS.body);
  assert.equal(next.marqueeStyles.text.fontFamily, POLISH_FONTS.display);
  assert.equal(next.productDetailStyles.price.fontFamily, POLISH_FONTS.body);
  assert.equal(next.productDetailStyles.purchaseOptions.formHeadingStyle.fontFamily, POLISH_FONTS.body);
  assert.equal(next.productDetailStyles.receiptTextStyle.fontFamily, "", "empty font keeps inheriting");
  assert.equal(next.translationSheet.x.fontFamily, "Georgia", "translation data is untouched");
  assert.ok(!fontChanges.some((change) => change.path.startsWith("navStyles.logo")), "already-correct fonts are not reported");
  assert.equal(home.aboutBuilder.title.style.fontFamily, "Georgia", "input is not mutated");
});

test("storefront polish translates leftover English UI labels only at known label slots", () => {
  const home = {
    heroButtonText: "Discover", shopButtonText: "Product", heroScrollText: "SCROLL", heroDescription: "Create something beautiful.",
    collectionLabel: "Products", collectionTitle: "Product", navStyles: { cart: { copy: { label: "Cart" } }, mobile: { items: [{ label: "Home" }, { label: "Track Order" }, { label: "Ưu đãi" }] } },
    productCardStyles: { button: { text: "Xem" } },
  };
  const result = polishStorefront(home);
  const { next } = result;
  assert.equal(next.heroButtonText, "Khám phá");
  assert.equal(next.shopButtonText, "Xem sản phẩm");
  assert.equal(next.heroScrollText, "CUỘN");
  assert.equal(next.heroDescription, "");
  assert.equal(next.collectionLabel, "Sản phẩm");
  assert.equal(next.collectionTitle, "Product", "free-form titles are left alone");
  assert.equal(next.navStyles.cart.copy.label, "Giỏ hàng");
  assert.deepEqual(next.navStyles.mobile.items.map((item) => item.label), ["Trang chủ", "Tra cứu đơn", "Ưu đãi"]);
  assert.equal(next.productCardStyles.button.text, "Xem chi tiết");
  const summary = polishSummary(result);
  assert.ok(summary.some((line) => line.includes("“Discover” → “Khám phá”")));
  assert.deepEqual(polishSummary(polishStorefront(next)), [], "running twice changes nothing");
});

test("storefront polish loosens cramped paragraphs but keeps headings and labels as designed", () => {
  const { next, readabilityChanges } = polishStorefront({
    testimonialsStyles: { reviewText: { lineHeight: 1, letterSpacing: 1 }, title: { lineHeight: 0.9, letterSpacing: 2 } },
    aboutBuilder: { text: { style: { textAlign: "justify", letterSpacing: 1, lineHeight: 1.85 } }, label: { style: { letterSpacing: 4 } } },
    productCardStyles: { button: { text: "Xem", letterSpacing: 1 } },
  });
  assert.deepEqual(next.testimonialsStyles.reviewText, { lineHeight: 1.6, letterSpacing: 0 });
  assert.deepEqual(next.testimonialsStyles.title, { lineHeight: 0.9, letterSpacing: 2 });
  assert.deepEqual(next.aboutBuilder.text.style, { textAlign: "left", letterSpacing: 0, lineHeight: 1.85 });
  assert.equal(next.aboutBuilder.label.style.letterSpacing, 4);
  assert.equal(next.productCardStyles.button.letterSpacing, 1);
  assert.equal(readabilityChanges.length, 2);
});
