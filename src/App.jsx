import {StorefrontLayout, storefrontLayout} from './lib/storefront-layout';
import {useLocale} from "./lib/i18n";
import {translateVisiblePhrases} from "./lib/phrase-overrides";
import {ButtonIconProvider} from "./components/ButtonIcon";
import ButtonPressFeedback from './components/ButtonPressFeedback';
import ShopCart from './components/ShopCart';
import MobileGlass from './components/MobileGlass';
import MobileShopNav from "./components/MobileShopNav";
import SiteAnalytics from "./components/SiteAnalytics";

import { resolveHomeSectionOrder, sectionIsEnabled } from "./lib/page-sections";
import ProductNeeds from "./components/ProductDiscovery";
import useHomeContent from "./hooks/useHomeContent";
import {storefrontReady} from "./lib/storefront-ready";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Marquee, Features, Testimonials, Newsletter } from "./components/Extras";

import CursorSparkle from "./components/CursorSparkle"; 
import TopProgress from "./components/TopProgress";
import { loadProductDetail, loadedProductDetail } from "./lib/product-navigation";
import useLoadingProgress from "./hooks/useLoadingProgress";
import {
  Link,
  Routes,
  Navigate,
  Route,
  useLocation,
} from "react-router-dom";
import ChatButton from "./components/ChatButton";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Collection from "./components/Collection";
import Lookbook from "./components/Lookbook";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import Seo from "./components/Seo";
import ScrollText from "./components/ScrollText";
import "./App.css";
// Trang quản trị chỉ tải khi vào /admin
// Đã tải sẵn (lib/product-navigation) thì trả kết quả ngay để React hiện trang chi tiết luôn, không nháy khung chờ.
const ProductDetail=lazy(()=>{const loaded=loadedProductDetail();return loaded?{then:resolve=>resolve(loaded)}:loadProductDetail();});
// Mở thẳng trang sản phẩm: tải mã trang chi tiết song song với cấu hình, không đợi cấu hình xong mới bắt đầu tải.
if(typeof window!=="undefined"&&/^\/(?:(?:en|jp)\/)?product\/[^/]+/.test(window.location.pathname))loadProductDetail().catch(()=>{});
const OrderTracking=lazy(()=>import("./components/OrderTracking"));
const PolicyPage=lazy(()=>import("./components/PolicyPage"));
const ReviewPage=lazy(()=>import("./components/ReviewPage"));
function RouteLoading(){useLoadingProgress();return <section className="route-loading" role="status" aria-label="Đang tải trang"><div className="loading-placeholder"/><div className="loading-placeholder loading-line"/></section>;}
function ProductRouteLoading(){
  useLoadingProgress();
  return (
    <section className="product-route-skeleton" role="status" aria-live="polite" aria-label="Đang tải sản phẩm">
      <div className="product-route-skeleton-media">
        <div className="loading-placeholder product-route-skeleton-image" />
        <div className="product-route-skeleton-thumbs">
          <div className="loading-placeholder product-route-skeleton-thumb" />
          <div className="loading-placeholder product-route-skeleton-thumb" />
          <div className="loading-placeholder product-route-skeleton-thumb" />
        </div>
      </div>
      <div className="product-route-skeleton-info">
        <div className="loading-placeholder product-route-skeleton-eyebrow" />
        <div className="loading-placeholder product-route-skeleton-title" />
        <div className="loading-placeholder product-route-skeleton-price" />
        <div className="loading-placeholder product-route-skeleton-line" />
        <div className="loading-placeholder product-route-skeleton-line is-short" />
        <div className="loading-placeholder product-route-skeleton-cta" />
      </div>
      <span className="sr-only">Đang tải thông tin sản phẩm…</span>
    </section>
  );
}
const AdminApp = lazy(() => import("./admin/AdminApp"));




function App() {

  const pageRef = useRef(null);

  const location = useLocation();
  const home = useHomeContent();
  const locale = useLocale();
  const phraseOverrides = home.phraseOverrides;
  const isAdmin = location.pathname.startsWith("/admin");

  useEffect(() => {
    if (isAdmin || locale === "vi" || !phraseOverrides || !Object.keys(phraseOverrides).length) return;
    return translateVisiblePhrases(document.body, phraseOverrides, locale);
  }, [locale, isAdmin, phraseOverrides]);

  const visibility = JSON.stringify(home.sectionVisibility || {});
  // Keep the first paint small. An early anchor tap can request the catalog immediately.
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    if (location.pathname !== "/" || !home.shellReady || !home.loading) return;
    let active = true;
    storefrontReady().then(() => { if (active) setPainted(true); });
    return () => { active = false; };
  }, [location.pathname, home.loading, home.shellReady]);
  const earlySections = home.shellReady && (painted || location.hash) ? home.shellSections : null;
  const visible = key => sectionIsEnabled(home, key) && (
    !home.loading || (home.shellReady && ["navbar", "hero", "ticker", "productdetail"].includes(key)) ||
    earlySections?.includes(key)
  );


  useEffect(()=>{
    if(location.pathname!=="/"||home.loading||!window.matchMedia("(min-width: 769px) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches)return;
    let cancelled=false,stop,started=false;
    const start=()=>{
      if(started)return;started=true;
      import("./lib/home-animations").then(({startHomeAnimations})=>{if(!cancelled&&pageRef.current)stop=startHomeAnimations(pageRef.current);}).catch(()=>{});
    };
    // Below-fold scroll effects need no runtime until the visitor actually scrolls.
    window.addEventListener('scroll',start,{passive:true,once:true});
    if(window.scrollY>0)start();
    return()=>{cancelled=true;window.removeEventListener('scroll',start);stop?.();};
  },[location.pathname,home.loading,visibility,home.navStyles?.surfaces?.layout]);

  // Các khối giữa trang chủ theo thứ tự người quản trị sắp (mục tắt trả về null).
  const renderHomeSections = () => {
    const blocks = {
      about: visible("about") ? <About key="about" /> : null,
      productneeds: visible("productneeds") ? <ProductNeeds key="productneeds" /> : null,
      collection: visible("collection") ? <Collection key="collection" /> : null,
      lookbook: visible("lookbook") ? <Lookbook key="lookbook" /> : null,
      philosophy: visible("philosophy") ? <ScrollText key="philosophy" /> : null,
      features: visible("features") ? <Features key="features" /> : null,
      reviews: visible("reviews") ? <Testimonials key="reviews" /> : null,
      newsletter: visible("newsletter") ? <Newsletter key="newsletter" /> : null,
    };
    return resolveHomeSectionOrder(home.homeSectionOrder, home.lookbook?.homePlacement).map((key) => blocks[key]);
  };

  return (
    <StorefrontLayout.Provider value={storefrontLayout(home.navStyles?.surfaces)}>
    <ButtonIconProvider value={home.navStyles?.surfaces?.buttonIcons}>

      <ButtonPressFeedback settings={home.navStyles?.surfaces} />
      <SiteAnalytics />
      <Seo />
      <ScrollToTop />

      <Routes>
<Route
          path="/admin/*"
          element={
            <Suspense fallback={<RouteLoading/>}>
              <AdminApp />
            </Suspense>
          }
        />
        {/* =========================
            HOME
        ========================= */}

        <Route
          path="/"
          element={
            <main ref={pageRef}>

              {visible("navbar") && <Navbar />}

              <div className={visible("hero") ? "home-first-screen" : undefined}>
                {visible("hero") && <Hero />}
                {visible("ticker") && <Marquee />}
              </div>

              {renderHomeSections()}

              {visible("footer") && <Footer />}
<CursorSparkle enabled={home.navStyles?.surfaces?.cursorSparkle === true} />
            </main>
          }
        />


        <Route path="/tra-cuu-don-hang" element={<main>{visible("navbar") && <Navbar />}{home.loading ? <RouteLoading/> : visible("ordertracking") ? <Suspense fallback={<RouteLoading/>}><OrderTracking /></Suspense> : <section className="product-not-found"><h1>Tra cứu đơn hàng đang tạm tắt</h1><p>Gửi mã đơn qua <a href="mailto:sales@ororavn.com">sales@ororavn.com</a> để ORORA kiểm tra tình trạng đơn.</p><Link to="/">Về trang chủ</Link></section>}{visible("footer") && <Footer />}</main>} />
        <Route path="/danh-gia" element={<main>{visible("navbar") && <Navbar />}<Suspense fallback={<RouteLoading/>}><ReviewPage /></Suspense>{visible("footer") && <Footer />}</main>} />
        <Route path="/chinh-sach" element={<main>{visible("navbar") && <Navbar />}<Suspense fallback={<RouteLoading/>}><PolicyPage /></Suspense>{visible("footer") && <Footer />}</main>} />
        <Route path="/san-pham" element={<Navigate to={{ pathname: "/", search: location.search, hash: "#shop" }} replace />} />
        <Route path="/ve-orora" element={<Navigate to="/#about" replace />} />
        <Route path="/lien-he" element={<Navigate to="/#contact" replace />} />
        <Route path="*" element={<main>{visible("navbar") && <Navbar />}<section className="product-not-found"><h1 className="page-heading">Trang không tồn tại</h1><Link to="/">← Về trang chủ</Link></section>{visible("footer") && <Footer />}</main>} />

        {/* =========================
            PRODUCT DETAIL
        ========================= */}

        <Route
          path="/product/:id"
          element={
            <main>

              {visible("navbar") && <Navbar />}

              {/* Chỉ báo "tạm ẩn" khi cấu hình đã tải xong và mục này thực sự bị tắt. */}
              {home.loading && !visible("productdetail") ? (
                <ProductRouteLoading />
              ) : visible("productdetail") ? (
                <Suspense fallback={<ProductRouteLoading />}>
                  <ProductDetail />
                </Suspense>
              ) : (
                <section className="product-not-found">
                  <h1>Trang chi tiết sản phẩm đang tạm ẩn</h1>
                  <Link to="/">← Về trang chủ</Link>
                </section>
              )}

              {visible("footer") && <Footer />}
            </main>
          }
        />


      </Routes>
      {!location.pathname.startsWith("/admin") && <><ShopCart/><ChatButton /><MobileGlass/><MobileShopNav /><TopProgress enabled={home.navStyles?.surfaces?.topProgress !== false} /></>}

    </ButtonIconProvider>
    </StorefrontLayout.Provider>
  );
}


export default App;
