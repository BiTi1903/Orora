import test from "node:test";
import assert from "node:assert/strict";
import { applyBrandTypography, brandTypography, BRAND_FONT_DEFAULTS } from "../src/lib/brand-typography.js";

const D = BRAND_FONT_DEFAULTS.fontDisplay, B = BRAND_FONT_DEFAULTS.fontBody;

test("brand typography is the default and maps fonts by role without touching saved data", () => {
  const home = {
    aboutBuilder: { title: { style: { fontFamily: "Georgia" } }, text: { style: { fontFamily: "Noto Sans", lineHeight: 1, letterSpacing: 2, textAlign: "justify" } }, label: { style: { fontFamily: "Mulish", letterSpacing: 4 } } },
    testimonialsStyles: { title: { fontFamily: '"Noto Serif", serif', lineHeight: 0.9 }, reviewText: { fontFamily: '"Noto Serif", serif', lineHeight: 1 }, reviewName: { fontFamily: "Georgia" } },
    footerStyles: { logo: { fontFamily: "Georgia" }, columnTitle: { fontFamily: "Georgia" } },
    marqueeStyles: { text: { fontFamily: '"Georgia", serif' } },
    philosophyStyles: { text: { fontFamily: "Arial" }, label: { fontFamily: "Arial" } },
    productDetailStyles: { purchaseOptions: { formHeadingStyle: { fontFamily: "Noto Serif" } }, receiptTextStyle: { fontFamily: "" } },
    navStyles: { cart: { headingStyle: { fontFamily: "Noto Serif" } } },
    heroButtonText: "Discover",
    translationSheet: { x: { fontFamily: "Georgia" } },
  };
  const snapshot = structuredClone(home);
  const out = applyBrandTypography(home, {});
  assert.deepEqual(home, snapshot, "input is not mutated");
  assert.equal(out.aboutBuilder.title.style.fontFamily, D);
  assert.deepEqual(out.aboutBuilder.text.style, { fontFamily: B, lineHeight: 1.6, letterSpacing: 0, textAlign: "left" });
  assert.deepEqual(out.aboutBuilder.label.style, { fontFamily: B, letterSpacing: 4 });
  assert.deepEqual(out.testimonialsStyles.title, { fontFamily: D, lineHeight: 0.9 });
  assert.equal(out.testimonialsStyles.reviewText.lineHeight, 1.6);
  assert.equal(out.testimonialsStyles.reviewName.fontFamily, B);
  assert.equal(out.footerStyles.logo.fontFamily, D);
  assert.equal(out.footerStyles.columnTitle.fontFamily, B);
  assert.equal(out.marqueeStyles.text.fontFamily, D);
  assert.equal(out.philosophyStyles.text.fontFamily, D);
  assert.equal(out.philosophyStyles.label.fontFamily, B);
  assert.equal(out.productDetailStyles.purchaseOptions.formHeadingStyle.fontFamily, B);
  assert.equal(out.productDetailStyles.receiptTextStyle.fontFamily, "", "empty font keeps inheriting");
  assert.equal(out.navStyles.cart.headingStyle.fontFamily, B, "cart UI uses the body font");
  assert.equal(out.heroButtonText, "Discover", "labels are never rewritten");
  assert.equal(out.translationSheet.x.fontFamily, "Georgia");
  assert.equal(applyBrandTypography(home, {}), out, "result is cached per object");
});

test("builder section states map the same way and custom mode or chosen families are respected", () => {
  const ticker = { marqueeStyles: { text: { fontFamily: "Georgia" } } };
  assert.equal(applyBrandTypography(ticker, {}).marqueeStyles.text.fontFamily, D);
  const about = { title: { style: { fontFamily: "Georgia" } }, text: { style: { fontFamily: "Georgia" } } };
  const chosen = applyBrandTypography(about, { fontDisplay: '"Playfair Display", serif', fontBody: '"Inter", sans-serif' });
  assert.equal(chosen.title.style.fontFamily, '"Playfair Display", serif');
  assert.equal(chosen.text.style.fontFamily, '"Inter", sans-serif');
  assert.equal(applyBrandTypography(about, { fontMode: "custom" }), about);
  assert.deepEqual(brandTypography({ fontMode: "custom", fontDisplay: " " }), { mode: "custom", display: D, body: B });
});
