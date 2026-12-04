const FIELDS = {
  lookbook: ["lookbook"],
  productneeds: ["productNeeds"],
  productfaq: ["productFaq"],
  productcare: ["productCareGuide"],
  visibility: ["sectionVisibility", "homeSectionOrder"],
  navbar: ["navLogo", "navLinks", "navStyles", "translations"],
  hero: ["heroEyebrow", "heroTitle", "heroSeoHeading", "heroDescription", "heroRotator", "heroRotatorPrefix", "heroRotatorSuffix", "heroStyles", "heroButtonText", "heroButtonLink", "shopButtonText", "shopButtonLink", "heroImage", "heroImageMobile", "heroChip1", "heroChip2", "heroChip3", "heroGlassCards", "heroRingText", "heroScrollText"],
  about: ["storyLabel", "storyTitle", "storyHighlight", "storyText", "storyImage", "storyImages", "storyStats", "aboutBuilder", "aboutStyles"],
  philosophy: ["philosophyLabel", "philosophyBody", "philosophyAccentCount", "philosophyStyles"],
  collection: ["collectionLabel", "collectionTitle", "collectionHighlight", "collectionStyles", "productCardStyles"],
  productdetail: ["productDetailStyles", "detailLabels"],
  features: ["featuresLabel", "featuresTitle", "features", "featuresStyles"],
  reviews: ["testimonialsLabel", "testimonialsTitle", "testimonialsHighlight", "testimonialsTitleEnd", "reviews", "testimonialsStyles"],
  newsletter: ["newsletterTitle", "newsletterHighlight", "newsletterText", "newsletterPlaceholder", "newsletterButton", "newsletterConsent", "newsletterStyles"],
  footer: ["footerLogo", "footerDescription", "footerInfoTitle", "footerAboutText", "footerShopText", "footerTrackingText", "footerTermsText", "footerPrivacyText", "footerContactTitle", "footerZaloText", "footerPhone", "footerEmail", "footerAddress", "footerSocialTitle", "footerInstagram", "footerFacebook", "footerTikTok", "footerYouTube", "footerCopyright", "footerCompanyNumber", "footerStyles", "footerIcons"],
  ticker: ["marqueeWords", "marqueeStyles"],
  cartform: ["navStyles"],
  orderform: ["productDetailStyles"],
  ordersuccess: ["productDetailStyles"],
  productslogan: ["productSlogan", "productDetailStyles"],
  policies: ["productPolicies", "policyPageContent"],
  shoplinks: ["shopLinks"],
  ordertracking: ["orderTrackingText"],
};

export const SAVE_SECTION_KEYS = Object.freeze(Object.keys(FIELDS));

export function editedSectionPayload(payload, sections) {
  const keys = new Set([...sections].flatMap((section) => FIELDS[section] || []));
  return Object.fromEntries(Object.entries(payload).filter(([key, value]) => keys.has(key) && value !== undefined));
}

const isMap = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
export function changedValues(before = {}, after = {}, { includeRemovals = false } = {}) {
  const patch = {};
  for (const [key, value] of Object.entries(after)) {
    if (value === undefined) continue;
    if (isMap(value) && isMap(before[key])) {
      const nested = changedValues(before[key], value, { includeRemovals });
      if (Object.keys(nested).length) patch[key] = nested;
    } else if (JSON.stringify(value) !== JSON.stringify(before[key])) patch[key] = value;
  }
  if (includeRemovals && isMap(before)) {
    for (const key of Object.keys(before)) {
      if (!(key in after) && before[key] !== null && before[key] !== undefined) {
        if (isMap(before[key])) {
          const nested = changedValues(before[key], {}, { includeRemovals: true });
          if (Object.keys(nested).length) patch[key] = nested;
        } else {
          patch[key] = null;
        }
      }
    }
  }
  return patch;
}
export function mergeSavedValues(base, patch) {
  const result = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    result[key] = isMap(value) && isMap(result[key]) ? mergeSavedValues(result[key], value) : value;
  }
  return result;
}
