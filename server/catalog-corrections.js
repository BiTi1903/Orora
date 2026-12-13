// One-time corrections approved for the current artwork. Keep variant IDs for
// stock reservations and leave historical orders and inventory documents intact.
import { hasVietnameseArtwork } from "./catalog-copy-v2.js";

const mistId = "2a935d05-7be6-4384-92f0-0efc83295dac";
const largeId = "5c1b22c2-8c3e-4795-89c8-3421a3ee5107";
const gelId = "f006aea6-5c95-48f8-b427-c4a8b1d17d57";

function correctedOptions(id, product) {
  const options = product.volumeOptions;
  if (!Array.isArray(options)) return;
  const first = options[0];
  if (!first || first.price?.trim()) return;
  if (id === "first-story" && product.slug === "deodorant-mist-bodyplex" &&
      product.image?.endsWith("/nnbm2njwrirquwh8beqw.png") &&
      first.id === mistId && first.label === "180ml" && options.length === 2 &&
      options[1].id === largeId && options[1].label === "220ml") {
    return [{ ...first, label: "40 mL" }];
  }
  if (id === "second-story" && product.slug === "white-gel-bodyplex" &&
      product.image?.endsWith("/qohj4ltna8rdl390atyp.png") &&
      first.id === gelId && first.label === "150ml" && options.length === 1) {
    return [{ ...first, label: "100 g" }];
  }
}

export async function correctPublishedCatalog(db) {
  const lock = db.doc("jobLocks/due");
  const home = db.doc("settings/home");
  const products = ["first-story", "second-story", "third-story", "sdf"].map(id => db.doc("products/" + id));
  return db.runTransaction(async tx => {
    const [state, settings, ...records] = await tx.getAll(lock, home, ...products);
    if (state.data()?.catalogLabelsV3) return;
    const previousOptions = {};
    for (const record of records) {
      if (!record.exists) continue;
      const data = record.data();
      const patch = {};
      const options = correctedOptions(record.id, data);
      if (options) {
        previousOptions[record.id] = data.volumeOptions;
        patch.volumeOptions = options;
      }
      if (Array.isArray(data.detailSections)) {
        const sections = data.detailSections.map(section => {
          if (!section?.imageAlt || !hasVietnameseArtwork(section.image) || section.vietnameseArtwork != null) return section;
          return { ...section, vietnameseArtwork: true };
        });
        if (sections.some((s, i) => s !== data.detailSections[i])) patch.detailSections = sections;
      }
      if (Object.keys(patch).length) tx.update(record.ref, patch);
    }
    const key = JSON.stringify(["home","productDetailStyles","informationTabs","labels","description"]);
    const current = settings.data();
    const sheet = current?.translationSheet;
    const changes = {};
    const sans = '"Noto Sans", sans-serif';
    const serif = '"Noto Serif", serif';
    const detail = current?.productDetailStyles;
    // Adjust only the published defaults. Each field remains editable in the builder.
    if (detail?.name?.fontFamily === "Georgia, serif" && detail.name.letterSpacing === -2) {
      changes.productDetailStyles = { name: { fontFamily: serif, letterSpacing: -0.6, lineHeight: 1.2 } };
    }
    if (detail?.relPrice?.fontFamily === sans && detail.relPrice.fontStyle === "italic") {
      changes.productDetailStyles = { ...changes.productDetailStyles, relPrice: { fontStyle: "normal", italic: false } };
    }
    if (current?.navStyles?.cart?.itemPriceStyle?.fontFamily === serif) {
      changes.navStyles = { cart: { itemPriceStyle: { fontFamily: sans } } };
    }
    if (current?.productCardStyles?.name?.fontFamily === '"Mulish", sans-serif') {
      changes.productCardStyles = { name: { fontFamily: serif } };
    }
    if (sheet?.[key]?.vi === "Chi Tiết" && sheet[key].ja === "Details") {
      changes.translationSheet = { ...sheet, [key]: { ...sheet[key], ja: "商品詳細" } };
    }
    if (Object.keys(changes).length) tx.set(home, changes, { merge: true });
    tx.set(lock, { catalogLabelsV3: true, previousOptions }, { merge: true });
  });
}
