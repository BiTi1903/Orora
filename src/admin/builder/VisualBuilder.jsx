import { useConfirm } from "../confirm-context";
import useBuilderDraft from "./useBuilderDraft";
import { inspectorElements, matchesInspectorSearch } from "./element-options";
import {
  DEFAULT_HERO,
  DEFAULT_COLLECTION,
  DEFAULT_PRODUCT_DETAIL,
  DEFAULT_FEATURES,
  DEFAULT_REVIEWS,
  DEFAULT_FOOTER,
  DEFAULT_NEWSLETTER,
  createNewsletter,
  createAbout,
  createHero,
  createCollection,
  createProductDetail,
  createFeatures,
  createReviews,
  createFooter,
  createTicker,
  createPhilosophy,
  SECTION_DEFAULT_SELECTED,
  buildHomePayload,
} from "./home-model";
import { normalizeSearch } from "../../lib/catalog-filters";
import useDraftGuard from "../../hooks/useDraftGuard";
import { createNav } from "./navbar-state";
import {
  PAGE_SECTIONS as SECTION_LIST,
  PAGE_SECTION_GROUPS,
  DEFAULT_HOME_SECTION_ORDER,
  resolveHomeSectionOrder,
  sectionIsEnabled,
} from "../../lib/page-sections";
import { loadContentFonts } from "../../lib/font-loading";
import { ThemeSettingsPanel } from "./NavbarPanels";
import { DEFAULT_PRODUCT_NEEDS, DEFAULT_PRODUCT_FAQ } from "../../lib/product-discovery";
import { DEFAULT_CARE_GUIDE, normalizeCareGuideGroups } from "../../lib/product-care-guide";
import { ProductNeedsView, ProductFaq } from "../../components/ProductDiscovery";
import { LookbookView } from "../../components/Lookbook";
import { normalizeLookbook, resolveProductLookbook } from "../../lib/lookbook";
import ProductCareGuide from "../../components/ProductCareGuide";
import ProductSloganCard from "../../components/ProductSloganCard";
import ProductCareBuilderPanel from "./ProductCareBuilderPanel";
import LookbookBuilderPanel from "./LookbookBuilderPanel";
import {
  ProductDiscoveryBuilderPanel,
  ProductSloganBuilderPanel,
  PoliciesPreview,
  PoliciesBuilderPanel,
  CategoriesBuilderPanel,
  ShopLinksPreview,
  ShopLinksBuilderPanel,
  OrderTrackingBuilderPreview,
  OrderTrackingBuilderPanel,
} from "./SharedBuilderPanels";
import { availablePaymentMethods, socialShopUrl } from "../../lib/commerce";
import { DEFAULT_RETURN_POLICY } from "../../lib/return-policy";
import { editedSectionPayload, changedValues, mergeSavedValues } from "./save-sections";
import { applyBrandTypography, brandTypography } from "../../lib/brand-typography";
import { BrandTypographyContext } from "./brand-typography-context";
import SiteStyleMenu from "./SiteStyleSettings";
import MoreMenu from "../MoreMenu";
import { TypePresetContext } from "./typography-tools";
import PreviewFrame from "./PreviewFrame";
import { PREVIEW_PRODUCTS } from "./preview-products";
import { DEFAULT_TICKER } from "./defaults";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { getHomeContent, saveHomeContent } from "../../lib/api";
import About from "../../components/About";
import Hero from "../../components/Hero";
import Collection from "../../components/Collection";
import ProductDetail from "../../components/ProductDetail";
import { Marquee, Testimonials, Features, Newsletter } from "../../components/Extras";

import Footer from "../../components/Footer";
import Navbar from "../../components/Navbar";
import ScrollText from "../../components/ScrollText";
import CartFormPreview from "../../components/CartFormPreview";
import OrderFormPreview from "../../components/OrderFormPreview";
import OrderSuccessPreview from "../../components/OrderSuccessView";
import "./VisualBuilder.css";

import { StylePanel } from "./StylePanels";
import { TickerPreview } from "./TickerPanels";
import {
  resolveSelectedData,
  applySelectedPatch,
  applySelectedStylePatch,
} from "./builder-updaters";
import { DEFAULT_ABOUT } from "./defaults";

const SNAPSHOT_STORAGE_KEY = "orora.builder.snapshots.v1";
const MAX_SNAPSHOTS = 8;

function readBuilderSnapshots() {
  try {
    const raw = localStorage.getItem(SNAPSHOT_STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((item) => item && item.id && item.data) : [];
  } catch {
    return [];
  }
}

function writeBuilderSnapshots(list) {
  try {
    localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(list.slice(0, MAX_SNAPSHOTS)));
  } catch {
    /* Storage quota is optional */
  }
}

function createBuilderSnapshotEntry(data, label = "") {
  const now = Date.now();
  return {
    id: `${now}-${Math.random().toString(36).slice(2, 6)}`,
    label: label.trim() || `Bản lưu ${new Date(now).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`,
    at: now,
    data: structuredClone(data),
  };
}

export default function VisualBuilder({
  workspace = "home",
  requestedStoreSection = "links",
  requestedStoreVersion = 0,
}) {
  const confirm = useConfirm();
  const [compactPane, setCompactPane] = useState("edit");
  const [previewDevice, setPreviewDevice] = useState("desktop");
  const [previewZoom, setPreviewZoom] = useState("fit");
  const [previewScope, setPreviewScope] = useState("section");
  const [homeSectionOrder, setHomeSectionOrder] = useState(null);
  const [snapshots, setSnapshots] = useState(() => readBuilderSnapshots());
  const [snapshotsOpen, setSnapshotsOpen] = useState(false);
  const [snapshotName, setSnapshotName] = useState("");
  const [reloadVersion, setReloadVersion] = useState(0);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [mediaUploads, setMediaUploads] = useState({});
  const mediaUploading = Object.values(mediaUploads).some(Boolean);
  const setMediaUploadState = (key, busy) =>
    setMediaUploads((cur) => ({ ...cur, [key]: busy }));
  const resetSections = useRef(new Set());
  const [, setEditVersion] = useState(0);
  const {
    about,
    hero,
    collection,
    productDetail,
    features,
    reviews,
    newsletter,
    footer,
    ticker,
    navbar,
    philosophy,
    sectionVisibility,
    discovery,
    setAbout,
    setHero,
    setCollection,
    setProductDetail,
    setFeatures,
    setReviews,
    setNewsletter,
    setFooter,
    setTicker,
    setNavbar,
    setPhilosophy,
    setSectionVisibility,
    setDiscovery,
    undo, redo, clearHistory, resetField, canUndo, canRedo,
  } = useBuilderDraft();
  const [catalog,setCatalog] = useState({products:[],loading:true,error:false});
  const {products:discoveryProducts,loading:discoveryLoading} = catalog;
  useEffect(()=>{
    let alive=true;
    import("../../lib/api").then(api=>api.getProducts()).then(products=>{
      if(alive) setCatalog({products,loading:false,error:false});
    }).catch(()=>{
      if(alive) setCatalog({products:[],loading:false,error:true});
    });
    return ()=>{alive=false;};
  },[reloadVersion]);
  const [previewProductId, setPreviewProductId] = useState("");
  const sampleProducts = PREVIEW_PRODUCTS;
  const detailProduct = (previewProductId && discoveryProducts.find((item) => item.id === previewProductId)) || PREVIEW_PRODUCTS[0];
  const isEnabled = (key) => sectionIsEnabled({ ...discovery, sectionVisibility }, key);
  const resolvedHomeOrder = useMemo(
    () => resolveHomeSectionOrder(homeSectionOrder, discovery.lookbook?.homePlacement),
    [homeSectionOrder, discovery.lookbook?.homePlacement],
  );
  const moveHomeSection = (key, delta) => {
    const idx = resolvedHomeOrder.indexOf(key);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= resolvedHomeOrder.length) return;
    const next = [...resolvedHomeOrder];
    [next[idx], next[target]] = [next[target], next[idx]];
    setEditVersion((value) => value + 1);
    dirtySections.current.add("visibility");
    setHomeSectionOrder(next);
  };
  const toggleSection = (key) => {
    setEditVersion((value) => value + 1);
    const field = SECTION_LIST.find((section) => section.key === key)?.settingsKey;
    dirtySections.current.add(field ? key : "visibility");
    if (field)
      setDiscovery((current) => ({
        ...current,
        [field]: { ...current[field], enabled: current[field]?.enabled === false },
      }));
    else setSectionVisibility((current) => ({ ...current, [key]: current[key] === false }));
  };
  // "mục:phần-tử" (vd. "ordersuccess:osLeave") mở thẳng một phần tử trong mục.
  const [requestedSectionKey, requestedElement] = String(requestedStoreSection || "").split(":");
  const storeTarget =
    requestedSectionKey === "tracking"
      ? "ordertracking"
      : SECTION_LIST.some((section) => section.key === requestedSectionKey)
        ? requestedSectionKey
        : "shoplinks";
  const storeElement = requestedElement || SECTION_DEFAULT_SELECTED[storeTarget] || "title";
  const storeRequest = workspace === "store" ? storeTarget + requestedStoreVersion : "";
  const [lastRequest, setLastRequest] = useState(storeRequest);
  const [activeSection, setActiveSection] = useState(storeRequest ? storeTarget : "hero");
  const [activeCareGroupId, setActiveCareGroupId] = useState("");
  const [selected, setSelected] = useState(storeRequest ? storeElement : SECTION_DEFAULT_SELECTED.hero || "title");
  const [sectionSearch, setSectionSearch] = useState("");
  // Danh sách mục chia nhóm thu/mở: mở sẵn nhóm đang chỉnh, nhóm khác mở khi người dùng bấm.
  const activeGroup = SECTION_LIST.find((section) => section.key === activeSection)?.group || "home";
  const [expandedGroups, setExpandedGroups] = useState(() => new Set(["theme", activeGroup]));
  const [lastActiveGroup, setLastActiveGroup] = useState(activeGroup);
  if (lastActiveGroup !== activeGroup) {
    setLastActiveGroup(activeGroup);
    setExpandedGroups((current) => new Set(current).add(activeGroup));
  }
  const toggleGroup = (key) => setExpandedGroups((current) => {
    const next = new Set(current);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });
  const [selectionVersion, setSelectionVersion] = useState(0);
  if (lastRequest !== storeRequest) {
    setLastRequest(storeRequest);
    if (storeRequest) {
      setActiveSection(storeTarget);
      setSelected(storeElement);
      setSectionSearch("");
    }
  }
  const selectElement = (key) => {
    setCompactPane("edit");
    setSelected(key);
    setSelectionVersion((value) => value + 1);
  };
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const dirtySections = useRef(new Set());
  const baseline = useRef(null);
  const [message, setMessage] = useState(null);
  const builderRoot = useRef(null),
    saveBar = useRef(null);
  useLayoutEffect(() => {
    const root = builderRoot.current,
      bar = saveBar.current;
    if (!root || !bar) return;
    const measure = () => {
      const height = `${Math.ceil(bar.getBoundingClientRect().height)}px`;
      if (root.style.getPropertyValue("--builder-save-height") !== height) {
        root.style.setProperty("--builder-save-height", height);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [loading]);

  // Nạp cấu hình vào từng mục của trình chỉnh (dùng khi tải trang và khi áp dụng chuẩn hóa giao diện).
  const hydrate = (data) => {
    loadContentFonts(data || {});
    loadContentFonts({
      display: { fontFamily: data?.navStyles?.surfaces?.fontDisplay },
      body: { fontFamily: data?.navStyles?.surfaces?.fontBody },
    });
    setSectionVisibility(data?.sectionVisibility || {});
    setHomeSectionOrder(Array.isArray(data?.homeSectionOrder) && data.homeSectionOrder.length ? data.homeSectionOrder : null);
    setDiscovery({
      lookbook: normalizeLookbook(data?.lookbook),
      productNeeds: { ...DEFAULT_PRODUCT_NEEDS, ...data?.productNeeds },
      productFaq: { ...DEFAULT_PRODUCT_FAQ, ...data?.productFaq },
      productCareGuide: data?.productCareGuide
        ? structuredClone(data.productCareGuide)
        : structuredClone(DEFAULT_CARE_GUIDE),
      productSlogan: {
        enabled: true,
        ...(data?.productSlogan || {}),
        title: typeof data?.productSlogan?.title === "string" ? data.productSlogan.title : "",
        text: typeof data?.productSlogan?.text === "string" ? data.productSlogan.text : "",
      },
      productPolicies: Array.isArray(data?.productPolicies)
        ? structuredClone(data.productPolicies)
        : [
            { id: "shipping", kind: "shipping", title: "Giao hàng", content: "", enabled: true },
            { id: "authenticity", kind: "authenticity", title: "Cam kết sản phẩm", content: "", enabled: true },
            { id: "returns", kind: "returns", title: "Đổi trả", content: DEFAULT_RETURN_POLICY, enabled: true },
          ],
      policyPageContent: {
        returnsText: "",
        paymentText: "",
        privacyText: "",
        ...(data?.policyPageContent || {}),
      },
      shopLinks: {
        tiktokUrl: data?.shopLinks?.tiktokUrl || "",
        facebookUrl: data?.shopLinks?.facebookUrl || "",
        facebookAppId: data?.shopLinks?.facebookAppId || "",
        paymentMethods: availablePaymentMethods(data || {}),
      },
      orderTrackingText: data?.orderTrackingText ? structuredClone(data.orderTrackingText) : {},
    });
    setAbout(createAbout(data || {}));
    setHero(createHero(data || {}));
    setCollection(createCollection(data || {}));
    setProductDetail(createProductDetail(data || {}));
    setFeatures(createFeatures(data || {}));
    setReviews(createReviews(data || {}));
    setNewsletter(createNewsletter(data || {}));
    setFooter(createFooter(data || {}));
    setTicker(createTicker(data || {}));
    setNavbar(createNav(data || {}));
    setPhilosophy(createPhilosophy(data || {}));
  };
  const hydrateRef = useRef(hydrate);
  useEffect(() => { hydrateRef.current = hydrate; });

  const brandDisplayFont = navbar.navStyles?.surfaces?.fontDisplay;
  const brandBodyFont = navbar.navStyles?.surfaces?.fontBody;
  useEffect(() => {
    loadContentFonts({ navStyles: { surfaces: { fontDisplay: brandDisplayFont, fontBody: brandBodyFont } } });
  }, [brandDisplayFont, brandBodyFont]);

  useEffect(() => {
    let alive = true;
    baseline.current = null;
    resetSections.current = new Set();

    getHomeContent()
      .then((data) => {
        if (!alive) return;
        setMessage(null);
        hydrateRef.current(data);
      })
      .catch((err) => {
        console.error(err);
        if (alive) {
          setLoadError(true);
          setMessage({
            type: "error",
            text: "Không tải được cấu hình. Chưa thể lưu; hãy bấm Thử lại hoặc tải lại trang để tránh ghi đè dữ liệu.",
          });
          setAbout(DEFAULT_ABOUT);
          setHero(DEFAULT_HERO);
          setCollection(DEFAULT_COLLECTION);
          setProductDetail(DEFAULT_PRODUCT_DETAIL);
          setFeatures(DEFAULT_FEATURES);
          setReviews(DEFAULT_REVIEWS);
          setNewsletter(DEFAULT_NEWSLETTER);
          setFooter(DEFAULT_FOOTER);
          setTicker(DEFAULT_TICKER);
          setNavbar(createNav());
        }
      })
      .finally(() => {
        if (alive) { clearHistory(); setLoading(false); }
      });

    return () => {
      alive = false;
    };
  }, [
    reloadVersion,
    clearHistory,
    setAbout,
    setHero,
    setCollection,
    setProductDetail,
    setFeatures,
    setReviews,
    setNewsletter,
    setFooter,
    setTicker,
    setNavbar,
    setPhilosophy,
    setSectionVisibility,
    setDiscovery,
  ]);

  const inspector = useRef(null);
  const switchSection = (key) => {
    setCompactPane("edit");
    requestAnimationFrame(() => {
      inspector.current?.focus({preventScroll:true});
      if (window.matchMedia("(max-width: 1000px)").matches) {
        inspector.current?.scrollIntoView({block:"start"});
      }
    });
    setActiveSection(key);
    setSelected(SECTION_DEFAULT_SELECTED[key] || "title");
  };

  useEffect(() => {
    const onJump = (event) => {
      if (typeof event.detail === "string" && event.detail) {
        setActiveSection(event.detail);
        setSelected(SECTION_DEFAULT_SELECTED[event.detail] || "title");
      }
    };
    window.addEventListener("orora:builder-section", onJump);
    return () => window.removeEventListener("orora:builder-section", onJump);
  }, []);

  const selectedData = useMemo(
    () =>
      resolveSelectedData({
        activeSection,
        selected,
        about,
        hero,
        collection,
        productDetail,
        detailProduct,
        features,
        reviews,
        newsletter,
        footer,
        ticker,
        navbar,
        philosophy,
      }),
    [
      activeSection,
      about,
      hero,
      collection,
      productDetail,
      features,
      reviews,
      newsletter,
      footer,
      ticker,
      navbar,
      philosophy,
      selected,
      detailProduct,
    ],
  );

  const setters = {
    setAbout,
    setHero,
    setCollection,
    setProductDetail,
    setFeatures,
    setReviews,
    setNewsletter,
    setFooter,
    setTicker,
    setNavbar,
    setPhilosophy,
  };

  const updateSelected = (patch) => {
    setEditVersion((value) => value + 1);
    dirtySections.current.add(activeSection);
    applySelectedPatch({ activeSection, selected, setters }, patch);
  };

  const updateSelectedStyle = (patch) => {
    setEditVersion((value) => value + 1);
    dirtySections.current.add(activeSection);
    applySelectedStylePatch({ activeSection, selected, setters }, patch);
  };

  const payload = useMemo(
    () => ({
      ...buildHomePayload({
        about,
        hero,
        collection,
        productDetail,
        features,
        reviews,
        newsletter,
        footer,
        ticker,
        navbar,
        philosophy,
      }),
      sectionVisibility,
      ...(homeSectionOrder ? { homeSectionOrder } : {}),
      ...discovery,
    }),
    [
      about,
      hero,
      collection,
      productDetail,
      features,
      reviews,
      newsletter,
      footer,
      ticker,
      navbar,
      philosophy,
      sectionVisibility,
      homeSectionOrder,
      discovery,
    ],
  );
  const captureSnapshot = (label = "") => {
    const entry = createBuilderSnapshotEntry(payload, label);
    setSnapshots((current) => {
      const next = [entry, ...current].slice(0, MAX_SNAPSHOTS);
      writeBuilderSnapshots(next);
      return next;
    });
  };
  const restoreSnapshot = async (entry) => {
    if (!entry?.data) return;
    if (!await confirm(`Khôi phục bản chụp “${entry.label}” vào bản nháp? Bạn có thể xem trước trước khi bấm Lưu tất cả.`, {
      title: "Khôi phục bản chụp giao diện",
      confirmLabel: "Khôi phục vào bản nháp",
    })) return;
    hydrate(entry.data);
    SECTION_LIST.forEach(({ key }) => dirtySections.current.add(key));
    dirtySections.current.add("visibility");
    setEditVersion((value) => value + 1);
    setSnapshotsOpen(false);
    setMessage({ type: "success", text: `Đã nạp bản chụp “${entry.label}” vào bản nháp. Bấm Lưu tất cả để áp dụng ra website.` });
  };
  const removeSnapshot = (id) => {
    setSnapshots((current) => {
      const next = current.filter((item) => item.id !== id);
      writeBuilderSnapshots(next);
      return next;
    });
  };
  const serializedPayload = useMemo(() => JSON.stringify(payload), [payload]);
  const isDirty = !loading && !loadError && Boolean(savedSnapshot) && serializedPayload !== savedSnapshot;
  const markDraftSaved = useDraftGuard(payload, { enabled: !loading && !loadError, busy: saving, dirty: isDirty });
  useEffect(() => {
    if (!loading && !loadError && baseline.current === null) {
      baseline.current = payload;
      setSavedSnapshot(serializedPayload);
    }
  }, [loading, loadError, payload, serializedPayload]);

  const replayEdit = action => {
    action();
    SECTION_LIST.forEach(({ key }) => dirtySections.current.add(key));
    dirtySections.current.add("visibility");
    setEditVersion(value => value + 1);
  };
  const canResetActive =
    !["lookbook", "productneeds", "productfaq", "productcare", "cartform", "orderform", "ordersuccess","productslogan","categories","shoplinks","ordertracking","policies","theme"].includes(activeSection);
  const resetActive = async () => {
    if (!canResetActive) return;
    if (!await confirm("Khôi phục các giá trị mặc định của mục hiện tại? Thay đổi áp dụng khi bạn lưu.", {
      title: "Khôi phục mặc định", confirmLabel: "Khôi phục", danger: true,
    })) return;
    const field = activeSection === "productdetail" ? "productDetail" : activeSection;
    resetField(field, (current, fallback) => {
      if (field === "productDetail" && current) {
        return {
          ...fallback,
          ...(current.purchaseOptions ? { purchaseOptions: current.purchaseOptions } : {}),
          ...(current.sloganTitle ? { sloganTitle: current.sloganTitle } : {}),
          ...(current.sloganBody ? { sloganBody: current.sloganBody } : {}),
          ...(current.sloganCard ? { sloganCard: current.sloganCard } : {}),
        };
      }
      if (field === "navbar" && current?.navStyles) {
        return {
          ...fallback,
          navStyles: {
            ...(fallback.navStyles || {}),
            ...(current.navStyles.cart ? { cart: current.navStyles.cart } : {}),
            ...(current.navStyles.surfaces ? { surfaces: current.navStyles.surfaces } : {}),
          },
        };
      }
      return fallback;
    });
    dirtySections.current.add(activeSection);
    resetSections.current.add(activeSection);
    setEditVersion(value => value + 1);
  };

  // Bản xem trước áp cùng "Font chữ toàn site" như trang thật.
  const typographySurfaces = navbar?.navStyles?.surfaces;
  const typed = (value, scope = []) => applyBrandTypography(value, typographySurfaces, { scope });
  const typographyMode = brandTypography(typographySurfaces).mode;
  const patchSiteStyle = (next) => {
    if (saving || loadError) return;
    setEditVersion((value) => value + 1);
    dirtySections.current.add("navbar");
    setNavbar((current) => ({ ...current, navStyles: { ...current.navStyles, surfaces: { ...current.navStyles?.surfaces, ...next } } }));
  };
  const savedTypePresets = typographySurfaces?.typePresets;
  // Bộ kiểu tự lưu nằm trong navStyles.surfaces.typePresets: sửa ở bất kỳ phần nào cũng đánh dấu Navbar cần lưu.
  const typePresetApi = useMemo(() => {
    const presets = Array.isArray(savedTypePresets) ? savedTypePresets.filter((item) => item && item.id && item.name && item.style) : [];
    const write = (next) => {
      setEditVersion((value) => value + 1);
      dirtySections.current.add("navbar");
      setNavbar((current) => ({ ...current, navStyles: { ...current.navStyles, surfaces: { ...current.navStyles?.surfaces, typePresets: next(Array.isArray(current.navStyles?.surfaces?.typePresets) ? current.navStyles.surfaces.typePresets : []) } } }));
    };
    return {
      presets,
      fonts: brandTypography(typographySurfaces),
      save: (preset) => write((list) => [...list.filter((item) => item.id !== preset.id), preset].slice(-12)),
      remove: (id) => write((list) => list.filter((item) => item.id !== id)),
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedTypePresets, typographySurfaces]);

  const save = async () => {
    if (loading || loadError || saving) return;
    if (!dirtySections.current.size && !resetSections.current.size) return setMessage({ type: "success", text: "Chưa có thay đổi để lưu." });
    if (dirtySections.current.has("shoplinks")) {
      if (discovery.shopLinks.facebookAppId && !/^\d+$/.test(discovery.shopLinks.facebookAppId)) {
        switchSection("shoplinks");
        setMessage({type:"error",text:"Facebook App ID chỉ gồm chữ số."});
        return;
      }
      if (!discovery.shopLinks.paymentMethods.length) {
        switchSection("shoplinks");
        setMessage({type:"error",text:"Chọn ít nhất một phương thức thanh toán."});
        return;
      }
      for (const [field, platform] of [["facebookUrl","facebook"], ["tiktokUrl","tiktok"]]) {
        const url = discovery.shopLinks[field].trim();
        if (url && !socialShopUrl(url, platform)) {
          switchSection("shoplinks");
          setMessage({type:"error", text:`Đường dẫn ${platform} phải dùng HTTPS của đúng nền tảng.`});
          return;
        }
      }
    }
    const pendingSections = dirtySections.current;
    const pendingResets = resetSections.current;
    dirtySections.current = new Set();
    resetSections.current = new Set();
    setSaving(true);
    setMessage(null);

    try {
      const normalSections = new Set([...pendingSections].filter((section) => !pendingResets.has(section)));
      const normalPatch = normalSections.size
        ? changedValues(baseline.current || {}, editedSectionPayload(payload, normalSections))
        : {};
      const resetPatch = pendingResets.size
        ? changedValues(
            editedSectionPayload(baseline.current || {}, pendingResets),
            editedSectionPayload(payload, pendingResets),
            { includeRemovals: true },
          )
        : {};
      const patch = mergeSavedValues(normalPatch, resetPatch);
      if (!Object.keys(patch).length) {
        setSavedSnapshot(serializedPayload);
        return setMessage({ type: "success", text: "Chưa có thay đổi để lưu." });
      }
      await saveHomeContent(patch);
      baseline.current = mergeSavedValues(baseline.current || {}, patch);
      captureSnapshot();
      markDraftSaved();
      clearHistory();
      setSavedSnapshot(serializedPayload);

      setMessage({
        type: "success",
        text: "Đã lưu toàn bộ thay đổi.",
      });
    } catch (err) {
      pendingSections.forEach((section) => dirtySections.current.add(section));
      pendingResets.forEach((section) => resetSections.current.add(section));
      console.error(err);

      setMessage({
        type: "error",
        text:
          err?.code === "permission-denied"
            ? "Tài khoản này chưa có quyền chỉnh sửa."
            : err?.message || "Không thể lưu thay đổi.",
      });
    } finally {
      setSaving(false);
    }
  };

  const shortcutRef = useRef({ save, replayEdit, undo, redo, canUndo, canRedo, saving, loadError, loading });
  useEffect(() => {
    shortcutRef.current = { save, replayEdit, undo, redo, canUndo, canRedo, saving, loadError, loading };
  });
  useEffect(() => {
    const onKeyDown = (event) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      const key = event.key.toLowerCase();
      const s = shortcutRef.current;
      if (key === "s") {
        event.preventDefault();
        if (!s.loading && !s.loadError && !s.saving) s.save();
        return;
      }
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || event.target?.isContentEditable) return;
      if (key === "z" && !event.shiftKey) {
        if (s.canUndo && !s.saving && !s.loadError) {
          event.preventDefault();
          s.replayEdit(s.undo);
        }
      } else if ((key === "z" && event.shiftKey) || key === "y") {
        if (s.canRedo && !s.saving && !s.loadError) {
          event.preventDefault();
          s.replayEdit(s.redo);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (loading) {
    return <div className="builder-loading">Đang tải Visual Builder...</div>;
  }

  return (
    <BrandTypographyContext.Provider value={typographyMode}>
    <TypePresetContext.Provider value={typePresetApi}>
    <div ref={builderRoot} className="visual-builder">
      <div className="builder-toolbar">
        <div><h1 className="builder-title">Chỉnh sửa giao diện</h1><span>Đang chỉnh: {SECTION_LIST.find((section) => section.key === activeSection)?.label || "Chọn một mục bên trái"}</span></div>

        <div className="builder-history-actions" aria-label="Hoàn tác và khôi phục">
          <button type="button" className="admin-btn" disabled={!canUndo || saving || loadError} onClick={() => replayEdit(undo)}>Hoàn tác</button>
          <button type="button" className="admin-btn" disabled={!canRedo || saving || loadError} onClick={() => replayEdit(redo)}>Làm lại</button>
          <SiteStyleMenu surfaces={typographySurfaces} disabled={saving || loadError} onPatch={patchSiteStyle} />
          <div className="builder-snapshot-wrap">
            <button
              type="button"
              className="admin-btn"
              aria-expanded={snapshotsOpen}
              disabled={saving || loadError}
              onClick={() => setSnapshotsOpen((open) => !open)}
            >
              Bản chụp ({snapshots.length})
            </button>
            {snapshotsOpen && (
              <div className="builder-snapshot-popover" role="dialog" aria-label="Bản chụp giao diện">
                <div className="builder-snapshot-head">
                  <strong>Bản lưu nhanh giao diện</strong>
                  <button type="button" className="admin-btn" onClick={() => setSnapshotsOpen(false)}>Đóng</button>
                </div>
                <div className="builder-snapshot-create">
                  <input
                    type="text"
                    value={snapshotName}
                    onChange={(event) => setSnapshotName(event.target.value)}
                    placeholder="Tên bản chụp (vd. Trước Tết)…"
                    maxLength={60}
                  />
                  <button
                    type="button"
                    className="admin-btn primary"
                    onClick={() => {
                      captureSnapshot(snapshotName);
                      setSnapshotName("");
                      setMessage({ type: "success", text: "Đã lưu bản chụp giao diện." });
                    }}
                  >
                    Lưu bản chụp
                  </button>
                </div>
                {snapshots.length === 0 ? (
                  <p className="admin-muted">Chưa có bản chụp nào. Hệ thống tự lưu mỗi khi bấm Lưu tất cả.</p>
                ) : (
                  <ul className="builder-snapshot-list">
                    {snapshots.map((entry) => (
                      <li key={entry.id}>
                        <div>
                          <strong>{entry.label}</strong>
                          <small>{new Date(entry.at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</small>
                        </div>
                        <div className="builder-snapshot-actions">
                          <button type="button" className="admin-btn" onClick={() => restoreSnapshot(entry)}>Khôi phục</button>
                          <button type="button" className="admin-btn danger" aria-label={`Xóa bản chụp ${entry.label}`} onClick={() => removeSnapshot(entry.id)}>×</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          {canResetActive && <MoreMenu label="Thao tác khác cho mục này" align="left"><button type="button" role="menuitem" className="is-danger" disabled={saving || loadError} onClick={resetActive}>Khôi phục mặc định mục này…</button></MoreMenu>}
        </div>

        <div ref={saveBar} className="builder-toolbar-actions" aria-label="Lưu thay đổi giao diện">
          <span
            className={`builder-save-state${isDirty ? " is-dirty" : ""}`}
            role="status"
          >
            {mediaUploading
              ? "Đang tải video lên…"
              : saving
                ? "Đang lưu thay đổi…"
                : isDirty
                  ? "Có thay đổi chưa lưu"
                  : "Các thay đổi đã được lưu"}
          </span>
          {message?.text && (
            <span
              className={message.type === "success" ? "builder-message success" : "builder-message error"}
            >
              {message.text}
              {loadError && (
                <>
                  {" "}
                  <button type="button" className="admin-btn" onClick={() => { setLoading(true); setLoadError(false); setSavedSnapshot(""); setReloadVersion((value) => value + 1); }}>
                    Thử lại
                  </button>
                </>
              )}
            </span>
          )}

          <button
            type="button"
            className="admin-btn primary"
            onClick={save}
            aria-busy={saving || mediaUploading}
            disabled={saving || mediaUploading || loadError}
          >
            {mediaUploading ? "Đang tải video…" : saving ? "Đang lưu..." : "💾 Lưu tất cả"}
          </button>
        </div>
      </div>

      {catalog.error && ["productneeds","productfaq","productcare","productdetail"].includes(activeSection) &&
        <p role="alert">Chưa tải được danh sách sản phẩm để chỉnh liên kết.</p>}
      <div className="builder-layout" data-pane={compactPane}>
        <div className="builder-compact-switch" role="group" aria-label="Chế độ làm việc">
          <button type="button" className="admin-btn" aria-pressed={compactPane === "edit"} onClick={() => setCompactPane("edit")}>Chỉnh sửa</button>
          <button type="button" className="admin-btn" aria-pressed={compactPane === "preview"} onClick={() => setCompactPane("preview")}>Xem trước</button>
        </div>
        <aside className="builder-sections">
          <div className="builder-panel-title">
            <span>Các mục trên trang</span>
            <small>Trang chủ</small>
          </div>

          <label className="builder-section-search">
            Tìm mục chỉnh sửa
            <input
              type="search"
              value={sectionSearch}
              onChange={(event) => setSectionSearch(event.target.value)}
              placeholder="Ví dụ: navbar, sản phẩm…"
            />
          </label>
          {sectionSearch.trim() && (
            <div className="builder-search-results" aria-label="Kết quả tìm phần tử">
              {SECTION_LIST.flatMap((section) =>
                inspectorElements(section.key, { navbar, about, features, reviews })
                  .filter((option) => matchesInspectorSearch(option.label, sectionSearch))
                  .map((option) => (
                    <button
                      type="button"
                      key={`${section.key}:${option.value}`}
                      onClick={() => {
                        switchSection(section.key);
                        selectElement(option.value);
                        setSectionSearch("");
                      }}
                    >
                      {option.label}
                    </button>
                  )),
              )}
            </div>
          )}
          <div className="builder-section-list">
            {PAGE_SECTION_GROUPS.map((group) => {
              let items = SECTION_LIST.filter(
                (section) =>
                  (section.group || "home") === group.key &&
                  (normalizeSearch(section.label).includes(normalizeSearch(sectionSearch)) ||
                    inspectorElements(section.key, { navbar, about, features, reviews }).some((option) =>
                      matchesInspectorSearch(option.label, sectionSearch),
                    )),
              );
              if (group.key === "home" && !sectionSearch.trim()) {
                const fixedTop = ["navbar", "hero", "ticker"];
                const rank = (key) => {
                  const topIdx = fixedTop.indexOf(key);
                  if (topIdx >= 0) return topIdx;
                  if (key === "footer") return 999;
                  const bodyIdx = resolvedHomeOrder.indexOf(key);
                  return bodyIdx >= 0 ? 10 + bodyIdx : 500;
                };
                items = [...items].sort((a, b) => rank(a.key) - rank(b.key));
              }
              if (!items.length) return null;
              const open = Boolean(sectionSearch.trim()) || expandedGroups.has(group.key);
              const hiddenCount = items.filter((section) => !section.hideVisibilityToggle && !isEnabled(section.key)).length;
              return (
                <div className="builder-section-group" key={group.key} data-open={open ? "true" : undefined}>
                  <button
                    type="button"
                    className="builder-section-group-title"
                    aria-expanded={open}
                    aria-controls={`builder-group-${group.key}`}
                    onClick={() => toggleGroup(group.key)}
                  >
                    <span>{group.label}</span>
                    <small>{items.length} mục{hiddenCount ? ` · ${hiddenCount} đang ẩn` : ""}</small>
                    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </button>
                  <div id={`builder-group-${group.key}`} className="builder-section-group-items" hidden={!open}>
                  {open && items.map((section) => {
                    const orderIdx = DEFAULT_HOME_SECTION_ORDER.includes(section.key)
                      ? resolvedHomeOrder.indexOf(section.key)
                      : -1;
                    return (
                    <div className="builder-section-row" key={section.key}>
                      <button
                        type="button"
                        disabled={section.disabled}
                        className={[
                          "builder-section-item",
                          activeSection === section.key ? "active" : "",
                          section.disabled ? "disabled" : "",
                        ].join(" ")}
                        onClick={() => {
                          if (!section.disabled) {
                            switchSection(section.key);
                          }
                        }}
                      >
                        <span className="builder-section-icon">{section.icon}</span>

                        <span className="builder-section-text">
                          <strong>{section.label}</strong>
                          <small>
                            {section.disabled
                              ? "Sắp có"
                              : !section.hideVisibilityToggle && !isEnabled(section.key)
                                ? "Đang ẩn trên website"
                                : activeSection === section.key
                                  ? "Đang chỉnh sửa"
                                  : ""}
                          </small>
                        </span>

                        {activeSection === section.key && <span className="builder-dot" />}
                      </button>
                      {orderIdx >= 0 && !sectionSearch.trim() && (
                        <div className="builder-section-order" aria-label={`Đổi vị trí ${section.label}`}>
                          <button
                            type="button"
                            title="Đẩy lên trên"
                            aria-label={`Đẩy ${section.label} lên trên`}
                            disabled={orderIdx === 0 || loading || loadError || saving}
                            onClick={() => moveHomeSection(section.key, -1)}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            title="Đẩy xuống dưới"
                            aria-label={`Đẩy ${section.label} xuống dưới`}
                            disabled={orderIdx === resolvedHomeOrder.length - 1 || loading || loadError || saving}
                            onClick={() => moveHomeSection(section.key, 1)}
                          >
                            ↓
                          </button>
                        </div>
                      )}
                      {!section.hideVisibilityToggle && (
                        <button
                          type="button"
                          role="switch"
                          className="builder-section-visibility"
                          aria-label={`Hiển thị ${section.label} trên website`}
                          title={section.visibilityHint}
                          aria-checked={isEnabled(section.key)}
                          disabled={loading || loadError || saving || section.disabled}
                          onClick={() => toggleSection(section.key)}
                        >
                          {isEnabled(section.key)
                            ? <svg className="builder-eye" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
                            : <svg className="builder-eye" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-2.6 3.5M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.9 9.9 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18"/></svg>}
                          <span className="builder-visibility-label">
                            {isEnabled(section.key) ? "Đang hiện" : "Đang ẩn"}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                  })}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="builder-visibility-help">
            Dùng ↑ / ↓ để đổi thứ tự các mục Trang chủ; bấm con mắt để ẩn/hiện. Bấm Lưu để áp dụng.
          </p>
        </aside>

        <div className="builder-canvas">
          <div className="builder-canvas-head">
            <span>
              {previewScope === "fullhome"
                ? "Xem liền mạch toàn bộ Trang chủ · Bấm vào khối bất kỳ để chỉnh sửa"
                : !SECTION_LIST.find((section) => section.key === activeSection)?.hideVisibilityToggle &&
                  !isEnabled(activeSection)
                  ? "Mục này đang tắt trên website · Vẫn có thể chỉnh sửa tại đây"
                  : "Xem trước thay đổi"}
            </span>

            {["policies","categories","shoplinks","ordertracking"].includes(activeSection) && previewScope !== "fullhome" &&
              <button type="button" className="admin-btn" onClick={() => switchSection(activeSection)}>Chỉnh mục này</button>}
            <div className="builder-preview-controls" role="group" aria-label="Điều khiển xem trước">
              <div className="builder-scope-switch" role="group" aria-label="Phạm vi xem trước">
                <button
                  type="button"
                  aria-pressed={previewScope === "section"}
                  onClick={() => setPreviewScope("section")}
                >
                  Mục đang chọn
                </button>
                <button
                  type="button"
                  aria-pressed={previewScope === "fullhome"}
                  onClick={() => setPreviewScope("fullhome")}
                >
                  Toàn trang chủ
                </button>
              </div>
              {previewScope !== "fullhome" && !SECTION_LIST.find((section) => section.key === activeSection)?.hideVisibilityToggle && !isEnabled(activeSection) && (
                <div className="builder-preview-visibility">
                  <button
                    type="button"
                    disabled={loading || loadError || saving}
                    onClick={() => toggleSection(activeSection)}
                  >
                    Hiện lại mục này
                  </button>
                </div>
              )}
              <div className="builder-device" role="group" aria-label="Thiết bị và tỉ lệ">
                {previewScope !== "fullhome" && activeSection === "productdetail" && discoveryProducts.length > 0 && (
                  <label className="builder-zoom-label">
                    SP xem trước
                    <select
                      aria-label="Chọn sản phẩm xem trước"
                      value={previewProductId}
                      onChange={(event) => setPreviewProductId(event.target.value)}
                    >
                      <option value="">Mẫu: {PREVIEW_PRODUCTS[0].name}</option>
                      {discoveryProducts.map((item) => (
                        <option key={item.id} value={item.id}>{item.name}</option>
                      ))}
                    </select>
                  </label>
                )}
                <button
                  type="button"
                  className="builder-device-btn"
                  aria-pressed={previewDevice === "desktop"}
                  title="Xem trước trên Desktop"
                  onClick={() => setPreviewDevice("desktop")}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg><span>Desktop</span>
                </button>
                <button
                  type="button"
                  className="builder-device-btn"
                  aria-pressed={previewDevice === "tablet"}
                  title="Xem trước trên Tablet"
                  onClick={() => setPreviewDevice("tablet")}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M11 18h2"/></svg><span>Tablet</span>
                </button>
                <button
                  type="button"
                  className="builder-device-btn"
                  aria-pressed={previewDevice === "mobile"}
                  title="Xem trước trên Mobile"
                  onClick={() => setPreviewDevice("mobile")}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/></svg><span>Mobile</span>
                </button>
                <label className="builder-zoom-label">
                  Tỉ lệ xem
                  <select
                    aria-label="Tỉ lệ xem trước"
                    value={previewZoom}
                    onChange={(event) => setPreviewZoom(event.target.value)}
                  >
                    <option value="fit">Vừa khung</option>
                    <option value="actual">100% — kích thước thật</option>
                  </select>
                </label>
              </div>
            </div>
          </div>

          <PreviewFrame
            device={previewDevice}
            zoom={previewZoom}
            selectedKey={selected}
            surfaces={navbar.navStyles?.surfaces}
          >
            {previewScope === "fullhome" ? (
              <div className="builder-fullpage-home">
                {isEnabled("navbar") && (
                  <div
                    className={`builder-fullpage-slot${activeSection === "navbar" ? " is-active" : ""}`}
                    onClickCapture={() => { if (activeSection !== "navbar") switchSection("navbar"); }}
                  >
                    <Navbar preview previewData={typed(navbar)} selectedElement={activeSection === "navbar" ? selected : ""} onSelect={(el) => { switchSection("navbar"); selectElement(el); }} />
                  </div>
                )}
                {isEnabled("hero") && (
                  <div
                    className={`builder-fullpage-slot${activeSection === "hero" ? " is-active" : ""}`}
                    onClickCapture={() => { if (activeSection !== "hero") switchSection("hero"); }}
                  >
                    <Hero preview previewData={typed(hero)} selectedElement={activeSection === "hero" ? selected : ""} onSelect={(el) => { switchSection("hero"); selectElement(el); }} />
                  </div>
                )}
                {isEnabled("ticker") && (
                  <div
                    className={`builder-fullpage-slot${activeSection === "ticker" ? " is-active" : ""}`}
                    onClickCapture={() => { if (activeSection !== "ticker") switchSection("ticker"); }}
                  >
                    <Marquee preview previewData={typed(ticker)} />
                  </div>
                )}
                {resolvedHomeOrder.map((key) => {
                  if (!isEnabled(key)) return null;
                  let node = null;
                  if (key === "about") node = <About preview previewData={typed(about)} selectedElement={activeSection === "about" ? selected : ""} onSelect={(el) => { switchSection("about"); selectElement(el); }} />;
                  else if (key === "productneeds") node = <ProductNeedsView preview value={typed({ ...discovery.productNeeds, enabled: true }, ["productNeeds"])} products={discoveryProducts} loading={discoveryLoading} />;
                  else if (key === "collection") node = <Collection preview previewData={typed({ ...collection, navStyles: navbar.navStyles, sectionVisibility })} selectedElement={activeSection === "collection" ? selected : ""} onSelect={(el) => { switchSection("collection"); selectElement(el); }} sampleProducts={sampleProducts.slice(0, 3)} />;
                  else if (key === "lookbook") node = <LookbookView preview value={typed({ ...discovery.lookbook, enabled: true }, ["lookbook"])} products={discoveryProducts} />;
                  else if (key === "philosophy") node = <ScrollText preview previewData={typed(philosophy)} selectedElement={activeSection === "philosophy" ? selected : ""} onSelect={(el) => { switchSection("philosophy"); selectElement(el); }} />;
                  else if (key === "features") node = <Features preview previewData={typed(features)} selectedElement={activeSection === "features" ? selected : ""} onSelect={(el) => { switchSection("features"); selectElement(el); }} />;
                  else if (key === "reviews") node = <Testimonials preview previewData={typed(reviews)} selectedElement={activeSection === "reviews" ? selected : ""} onSelect={(el) => { switchSection("reviews"); selectElement(el); }} />;
                  else if (key === "newsletter") node = <Newsletter preview previewData={typed(newsletter)} selectedElement={activeSection === "newsletter" ? selected : ""} onSelect={(el) => { switchSection("newsletter"); selectElement(el); }} />;
                  if (!node) return null;
                  return (
                    <div
                      key={key}
                      className={`builder-fullpage-slot${activeSection === key ? " is-active" : ""}`}
                      onClickCapture={() => { if (activeSection !== key) switchSection(key); }}
                    >
                      {node}
                    </div>
                  );
                })}
                {isEnabled("footer") && (
                  <div
                    className={`builder-fullpage-slot${activeSection === "footer" ? " is-active" : ""}`}
                    onClickCapture={() => { if (activeSection !== "footer") switchSection("footer"); }}
                  >
                    <Footer preview previewData={typed(footer)} selectedElement={activeSection === "footer" ? selected : ""} onSelect={(el) => { switchSection("footer"); selectElement(el); }} />
                  </div>
                )}
              </div>
            ) : activeSection === "theme" ? (
              <>
                <Hero preview previewData={typed(hero)} />
                <Collection
                  preview
                  previewData={typed({ ...collection, navStyles: navbar.navStyles, sectionVisibility })}
                  sampleProducts={sampleProducts.slice(0, 3)}
                />
              </>
            ) : activeSection === "lookbook" ? (
              <LookbookView
                preview
                value={typed({ ...discovery.lookbook, enabled: true }, ["lookbook"])}
                products={discoveryProducts}
              />
            ) : activeSection === "productneeds" ? (
              <ProductNeedsView
                preview
                value={typed({ ...discovery.productNeeds, enabled: true }, ["productNeeds"])}
                products={discoveryProducts}
                loading={discoveryLoading}
              />
            ) : activeSection === "productfaq" ? (
              <ProductFaq preview value={typed({ ...discovery.productFaq, enabled: true }, ["productFaq"])} />
            ) : activeSection === "productcare" ? (
              (() => {
                const careGroups = normalizeCareGuideGroups(discovery.productCareGuide, discoveryProducts);
                const activeGroup =
                  careGroups.find((group) => group.id === activeCareGroupId) || careGroups[0];
                const guideValue = activeGroup?.guide ?? DEFAULT_CARE_GUIDE;
                return (
                  <div style={{ padding: "24px 16px" }}>
                    <ProductCareGuide value={typed({ ...guideValue, enabled: true }, ["productCareGuide"])} />
                  </div>
                );
              })()
            ) : activeSection === "productslogan" ? (
              <div style={{ padding: "36px 20px", maxWidth: 680, margin: "0 auto" }}>
                {discovery.productSlogan?.text?.trim() ? (
                  <ProductSloganCard
                    home={{ productSlogan: { ...discovery.productSlogan, enabled: true } }}
                    styles={productDetail}
                  />
                ) : (
                  <p style={{ textAlign: "center", color: "#846b77" }}>
                    Nhập nội dung Slogan ở khung bên phải để xem trước trực tiếp.
                  </p>
                )}
              </div>
            ) : activeSection === "policies" ? (
              <PoliciesPreview
                showAssurances={isEnabled("policies")}
                policies={discovery.productPolicies}
                pageContent={discovery.policyPageContent}
                selectedElement={selected}
                onSelect={selectElement}
              />
            ) : activeSection === "categories" ? (
              <Collection
                preview
                previewData={typed({...collection,sectionVisibility})}
                selectedElement={selected}
                onSelect={selectElement}
                sampleProducts={discoveryProducts.filter(product=>product.active!==false)}
              />
            ) : activeSection === "shoplinks" ? (
              <ShopLinksPreview shopLinks={discovery.shopLinks} showChannels={isEnabled("shoplinks")} />
            ) : activeSection === "ordertracking" ? (
              isEnabled("ordertracking") ? <OrderTrackingBuilderPreview value={discovery.orderTrackingText} /> :
                <section className="product-not-found"><h2>Tra cứu đơn hàng đang tạm tắt</h2></section>
            ) : activeSection === "cartform" ? (
              <CartFormPreview
                settings={navbar.navStyles?.cart || {}}
                products={sampleProducts}
                selectedElement={selected}
                onSelect={selectElement}
              />
            ) : activeSection === "orderform" ? (
              <OrderFormPreview
                shopLinks={discovery.shopLinks}
                canvas
                appearance={productDetail.purchaseOptions || {}}
                selectedElement={selected}
                onSelect={selectElement}
              />
            ) : activeSection === "ordersuccess" ? (
              <OrderSuccessPreview
                appearance={productDetail.purchaseOptions || {}}
                selectedElement={selected}
                onSelect={selectElement}
              />
            ) : activeSection === "ticker" ? (
              <TickerPreview ticker={ticker} selected={selected} onSelect={selectElement} />
            ) : activeSection === "navbar" ? (
              <Navbar preview previewData={typed(navbar)} selectedElement={selected} onSelect={selectElement} />
            ) : activeSection === "philosophy" ? (
              <ScrollText
                preview
                previewData={typed(philosophy)}
                selectedElement={selected}
                onSelect={selectElement}
              />
            ) : activeSection === "hero" ? (
              <Hero preview previewData={typed(hero)} selectedElement={selected} onSelect={selectElement} />
            ) : activeSection === "collection" ? (
              <Collection
                preview
                previewData={typed({ ...collection, navStyles: navbar.navStyles, sectionVisibility })}
                selectedElement={selected}
                onSelect={selectElement}
                sampleProducts={sampleProducts.slice(0, 3)}
              />
            ) : activeSection === "productdetail" ? (
              <ProductDetail
                preview
                previewSettings={typed({...discovery,sectionVisibility})}
                previewStyles={typed(productDetail, ["productDetailStyles"])}
                previewProduct={detailProduct}
                previewProducts={sampleProducts}
                selectedElement={selected}
                onSelect={selectElement}
              />
            ) : activeSection === "features" ? (
              <Features preview previewData={typed(features)} selectedElement={selected} onSelect={selectElement} />
            ) : activeSection === "reviews" ? (
              <Testimonials
                preview
                previewData={typed(reviews)}
                selectedElement={selected}
                onSelect={selectElement}
              />
            ) : activeSection === "newsletter" ? (
              <Newsletter
                preview
                previewData={typed(newsletter)}
                selectedElement={selected}
                onSelect={selectElement}
              />
            ) : activeSection === "footer" ? (
              <Footer preview previewData={typed(footer)} selectedElement={selected} onSelect={selectElement} />
            ) : (
              <About preview previewData={typed(about)} selectedElement={selected} onSelect={selectElement} />
            )}
          </PreviewFrame>
        </div>

        <aside className="builder-settings" ref={inspector} tabIndex={-1} aria-label="Chỉnh sửa mục đang chọn">
          {activeSection === "theme" ? (
            <div className="builder-settings-inner">
              <ThemeSettingsPanel
                navbar={navbar}
                onChange={(patch) => {
                  setEditVersion((value) => value + 1);
                  dirtySections.current.add("navbar");
                  setNavbar((current) => ({ ...current, ...patch }));
                }}
              />
            </div>
          ) : activeSection === "productcare" ? (
            <ProductCareBuilderPanel
              value={discovery.productCareGuide}
              products={discoveryProducts}
              activeGroupId={activeCareGroupId}
              onActiveGroupChange={setActiveCareGroupId}
              onChange={(nextCare) => {
                setEditVersion((value) => value + 1);
                dirtySections.current.add("productcare");
                setDiscovery((current) => ({ ...current, productCareGuide: nextCare }));
              }}
            />
          ) : activeSection === "productdetail" && selected === "pdLookbook" ? (
            <LookbookBuilderPanel detail
              currentProduct={detailProduct}
              value={resolveProductLookbook(discovery.lookbook, detailProduct, { preview: true, design: productDetail.lookbook }) || productDetail.lookbook}
              onChange={patch => {
                setEditVersion(v => v + 1);
                dirtySections.current.add("productdetail");
                setProductDetail(current => ({ ...current, lookbook: { ...current.lookbook, ...patch } }));
              }}
              onItemChange={(id, patch) => {
                const key = previewProductId || "_shared";
                setEditVersion(v => v + 1);
                dirtySections.current.add("productdetail");
                setProductDetail(current => {
                  const overrides = current.lookbook?.itemOverrides || {};
                  return { ...current, lookbook: { ...current.lookbook, itemOverrides: {
                    ...overrides, [key]: { ...overrides[key], [id]: { ...overrides[key]?.[id], ...patch } }
                  } } };
                });
              }}
            />
          ) : activeSection === "lookbook" ? (
            <LookbookBuilderPanel
              value={discovery.lookbook}
              products={discoveryProducts}
              onUpload={setMediaUploadState}
              onChange={(nextLookbook) => {
                setEditVersion((value) => value + 1);
                dirtySections.current.add("lookbook");
                setDiscovery((current) => ({ ...current, lookbook: nextLookbook }));
              }}
            />
          ) : activeSection === "productneeds" ? (
            <ProductDiscoveryBuilderPanel
              value={discovery.productNeeds}
              products={discoveryProducts}
              onChange={(nextNeeds) => {
                setEditVersion((value) => value + 1);
                dirtySections.current.add("productneeds");
                setDiscovery((current) => ({ ...current, productNeeds: nextNeeds }));
              }}
            />
          ) : activeSection === "productfaq" ? (
            <ProductDiscoveryBuilderPanel
              faq
              value={discovery.productFaq}
              products={discoveryProducts}
              onChange={(nextFaq) => {
                setEditVersion((value) => value + 1);
                dirtySections.current.add("productfaq");
                setDiscovery((current) => ({ ...current, productFaq: nextFaq }));
              }}
            />
          ) : activeSection === "productslogan" ? (
            <ProductSloganBuilderPanel
              slogan={discovery.productSlogan}
              styles={productDetail}
              onChangeSlogan={(nextSlogan) => {
                setEditVersion((value) => value + 1);
                dirtySections.current.add("productslogan");
                setDiscovery((current) => ({ ...current, productSlogan: nextSlogan }));
              }}
              onChangeStyles={(nextStyles) => {
                setEditVersion((value) => value + 1);
                dirtySections.current.add("productslogan");
                dirtySections.current.add("productdetail");
                setProductDetail(nextStyles);
              }}
            />
          ) : activeSection === "policies" ? (
            <PoliciesBuilderPanel
              policies={discovery.productPolicies}
              pageContent={discovery.policyPageContent}
              selected={selected}
              selectionVersion={selectionVersion}
              onChangePolicies={(nextPolicies) => {
                setEditVersion((value) => value + 1);
                dirtySections.current.add("policies");
                setDiscovery((current) => ({ ...current, productPolicies: nextPolicies }));
              }}
              onChangePageContent={(nextContent) => {
                setEditVersion((value) => value + 1);
                dirtySections.current.add("policies");
                setDiscovery((current) => ({ ...current, policyPageContent: nextContent }));
              }}
            />
          ) : activeSection === "categories" ? (
            <CategoriesBuilderPanel />
          ) : activeSection === "shoplinks" ? (
            <ShopLinksBuilderPanel
              value={discovery.shopLinks}
              onChange={(nextLinks) => {
                setEditVersion((value) => value + 1);
                dirtySections.current.add("shoplinks");
                setDiscovery((current) => ({ ...current, shopLinks: nextLinks }));
              }}
            />
          ) : activeSection === "ordertracking" ? (
            <OrderTrackingBuilderPanel
              value={discovery.orderTrackingText}
              onChange={(nextTracking) => {
                setEditVersion((value) => value + 1);
                dirtySections.current.add("ordertracking");
                setDiscovery((current) => ({ ...current, orderTrackingText: nextTracking }));
              }}
            />
          ) : (
            <StylePanel
              onSelect={selectElement}
              selectionVersion={selectionVersion}
              section={activeSection}
              selected={selected}
              data={selectedData}
              about={about}
              hero={hero}
              collection={collection}
              productDetail={productDetail}
              detailProduct={detailProduct}
              features={features}
              reviews={reviews}
              newsletter={newsletter}
              footer={footer}
              ticker={ticker}
              navbar={navbar}
              philosophy={philosophy}
              onChange={updateSelected}
              onStyleChange={updateSelectedStyle}
            />
          )}
        </aside>
      </div>
    </div>
    </TypePresetContext.Provider>
    </BrandTypographyContext.Provider>
  );
}
