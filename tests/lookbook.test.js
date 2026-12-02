import test from "node:test";
import assert from "node:assert/strict";
import {
  countProductLookbookVideos,
  normalizeLookbook,
  resolveProductLookbook,
  safeVideoUrl,
  DEFAULT_LOOKBOOK,
} from "../src/lib/lookbook.js";
import { editedSectionPayload } from "../src/admin/builder/save-sections.js";
import { sectionIsEnabled } from "../src/lib/page-sections.js";

test("normalizeLookbook sanitizes aspect ratio, columns, items and defaults", () => {
  const empty = normalizeLookbook(null);
  assert.equal(empty.enabled, true);
  assert.equal(empty.aspectRatio, DEFAULT_LOOKBOOK.aspectRatio);
  assert.equal(empty.columnsDesktop, 3);
  assert.deepEqual(empty.items, []);

  const custom = normalizeLookbook({
    enabled: false,
    aspectRatio: "4/5",
    columnsDesktop: 2,
    autoplayMuted: true,
    items: [{ id: "v1", title: "Clip 1", videoUrl: "https://res.cloudinary.com/demo/video/upload/v1/test.mp4" }],
  });
  assert.equal(custom.enabled, false);
  assert.equal(custom.aspectRatio, "4/5");
  assert.equal(custom.columnsDesktop, 2);
  assert.equal(custom.autoplayMuted, true);
  assert.equal(custom.items.length, 1);
  assert.equal(custom.items[0].enabled, true);

  for (const ratio of ["9/16", "2/3", "3/4", "4/5", "1/1", "4/3", "3/2", "16/9", "21/9"]) {
    assert.equal(normalizeLookbook({ aspectRatio: ratio }).aspectRatio, ratio);
  }
  const single = normalizeLookbook({ columnsDesktop: 1, aspectRatio: "21/9" });
  assert.equal(single.columnsDesktop, 1);
  assert.equal(single.aspectRatio, "21/9");

  const invalid = normalizeLookbook({ aspectRatio: "7/5", columnsDesktop: 9 });
  assert.equal(invalid.aspectRatio, "9/16");
  assert.equal(invalid.columnsDesktop, 3);
});

test("safeVideoUrl allows only HTTPS URLs", () => {
  assert.equal(safeVideoUrl("https://res.cloudinary.com/demo/video/upload/clip.mp4"), "https://res.cloudinary.com/demo/video/upload/clip.mp4");
  assert.equal(safeVideoUrl("http://insecure.example/clip.mp4"), "");
  assert.equal(safeVideoUrl("javascript:alert(1)"), "");
  assert.equal(safeVideoUrl(""), "");
});

test("lookbook section integrates with page-sections and save-sections", () => {
  assert.equal(sectionIsEnabled({ lookbook: { enabled: true } }, "lookbook"), true);
  assert.equal(sectionIsEnabled({ lookbook: { enabled: false } }, "lookbook"), false);
  const saved = editedSectionPayload({ lookbook: { title: "Lookbook" }, heroTitle: "Hero" }, new Set(["lookbook"]));
  assert.deepEqual(Object.keys(saved), ["lookbook"]);
});

test("resolveProductLookbook keeps Home Lookbook strictly separate from per-product Lookbook", () => {
  const home = {
    eyebrowStyle: { color: "#b8446d" },
    items: [{ id: "home-v1", videoUrl: "https://res.cloudinary.com/demo/video/upload/home.mp4", enabled: true }],
  };

  // Products without their own videos never inherit Home Lookbook on live storefront
  assert.equal(resolveProductLookbook(home, { id: "no-lb" }), null);
  assert.equal(resolveProductLookbook(home, { id: "empty-lb", lookbook: { enabled: true, items: [] } }), null);
  assert.equal(resolveProductLookbook(home, { id: "disabled-lb", lookbook: { enabled: false, items: [{ id: "v", videoUrl: "https://res.cloudinary.com/demo/video/upload/v.mp4" }] } }), null);
  assert.equal(resolveProductLookbook(home, { id: "legacy-inherit", lookbook: { mode: "inherit", items: [{ id: "x", videoUrl: "https://res.cloudinary.com/demo/video/upload/x.mp4" }] } }), null);

  // Visual Builder preview still provides a placeholder card so admin can style PDP Lookbook frame & text
  const previewFallback = resolveProductLookbook(home, { id: "no-lb" }, { preview: true });
  assert.ok(previewFallback);
  assert.equal(previewFallback.items.length, 1);

  const withOwn = {
    id: "p1",
    lookbook: {
      enabled: true,
      customHeader: true,
      title: "Video riêng sản phẩm",
      aspectRatio: "16/9",
      items: [{ id: "own-v1", aspectRatio: "9/16", videoUrl: "https://res.cloudinary.com/demo/video/upload/own.mp4", enabled: true }],
    },
  };
  assert.equal(countProductLookbookVideos(withOwn), 1);
  assert.equal(countProductLookbookVideos({ id: "no-lb" }), 0);

  const resolved = resolveProductLookbook(home, withOwn, {
    design: { title: "Tiêu đề chung", aspectRatio: "1/1", mobilePlacement: "afterInformation", detailLayout: "stack", showHeaderOnDetail: false },
  });
  assert.equal(resolved.title, "Video riêng sản phẩm");
  assert.equal(resolved.aspectRatio, "16/9");
  assert.equal(resolved.items[0].aspectRatio, "9/16");
  assert.deepEqual(resolved.eyebrowStyle, { color: "#b8446d" });
  assert.deepEqual(resolved.items.map((i) => i.id), ["own-v1"]);
  assert.equal(resolved.mobilePlacement, "afterInformation");
  assert.equal(resolved.detailLayout, "stack");
  assert.equal(resolved.showHeaderOnDetail, false);
});

test("normalizeLookbook validates placement, section style, detail layout, and compact width", () => {
  const configured = normalizeLookbook({
    containerWidth: "compact",
    homePlacement: "beforeCollection",
    sectionStyle: "boxed",
    mobilePlacement: "bottom",
    detailLayout: "stack",
    showHeaderOnDetail: false,
  });
  assert.equal(configured.containerWidth, "compact");
  assert.equal(configured.homePlacement, "beforeCollection");
  assert.equal(configured.sectionStyle, "boxed");
  assert.equal(configured.mobilePlacement, "bottom");
  assert.equal(configured.detailLayout, "stack");
  assert.equal(configured.showHeaderOnDetail, false);

  const fallback = normalizeLookbook({
    containerWidth: "unknown",
    homePlacement: "invalid",
    sectionStyle: "invalid",
    mobilePlacement: "invalid",
    detailLayout: "invalid",
  });
  assert.equal(fallback.containerWidth, DEFAULT_LOOKBOOK.containerWidth);
  assert.equal(fallback.homePlacement, "afterCollection");
  assert.equal(fallback.sectionStyle, "seamless");
  assert.equal(fallback.mobilePlacement, "afterPurchase");
  assert.equal(fallback.detailLayout, "carousel");
  assert.equal(fallback.showHeaderOnDetail, true);
});
