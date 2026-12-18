import { sectionLink } from "../lib/storefront-paths";
import {useClassicLayout} from '../lib/storefront-layout';
import { sectionIsEnabled } from "../lib/page-sections";
import {navigationLabel, useStorefrontTranslate } from "../lib/i18n";
import ButtonIcon from "./ButtonIcon";
import {mountNavbarCartSlot} from "../lib/navbar-cart-slot";
import CartButton from "./CartButton";
import { contactLinks } from "../lib/contact";
import { withTrackingNavLink } from "../lib/navbar-links";
import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useHomeContent from "../hooks/useHomeContent";
import useCategories from "../hooks/useCategories";
import useProducts from "../hooks/useProducts";
import { formatProductPrice, socialShopUrl } from "../lib/commerce";
import { matchesProduct, normalizeSearch } from "../lib/catalog-filters";
import { productPath } from "../lib/product-identity";
import { cdnSrc, THUMB } from "../lib/image-cdn";
import { toCss } from "../lib/typography";
import { STOREFRONT_LANGUAGES_ENABLED, SUPPORTED_LOCALES, useLocale, setLocale } from "../lib/i18n";
import { builderSelection } from "../lib/builder-selection";

const DEFAULT_LINKS = [
  { label: "Về Chúng Tôi", href: "/ve-orora" },
  { label: "Sản phẩm", href: "/san-pham" },
  { label: "Liên Hệ", href: "/lien-he" },
];

/* Link để trống / chỉ "/" → dùng link mặc định theo vị trí (Về Chúng Tôi → about, Sản phẩm → shop, Liên Hệ → contact).
   "#about" → "/ve-orora" để bấm từ trang chi tiết sản phẩm vẫn về đúng mục ở trang chủ. */
function resolveHref(item, index) {
  const raw = (item?.href || "").trim();
  if (!raw || raw === "/") return item?.kind === "order-tracking" ? "/tra-cuu-don-hang" : DEFAULT_LINKS[index]?.href || "/";
  const path = raw.startsWith("#") ? `/${raw}` : raw;
  return sectionLink(path);
}

function NavDropdown({ children, label, items, onSelect }) {
  const tr = useStorefrontTranslate();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);
  return <div className="nav-dropdown" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }} onKeyDown={(event) => { if (event.key === "Escape") { setOpen(false); toggleRef.current?.focus(); event.stopPropagation(); } }}>
    <div className="nav-dropdown-heading">{children}<button ref={toggleRef} type="button" className="nav-dropdown-toggle" aria-label={`${tr("Mở danh sách")} ${label}`} aria-expanded={open} onClick={() => setOpen(!open)}><ButtonIcon name="navDropdown" defaultSize={12} allowHidden={false}/></button></div>
    {open && <div className="nav-dropdown-panel">{items.map((entry) => entry.external ? <a key={entry.href} href={entry.href} target="_blank" rel="noreferrer" onClick={() => { setOpen(false); onSelect?.(); }}>{entry.label}<ButtonIcon name="navExternal" defaultSize={12}/></a> : <Link key={entry.href} to={entry.href} onClick={() => { setOpen(false); onSelect?.(); }}>{entry.label}</Link>)}</div>}
  </div>;
}

function LanguageSwitcher({ settings = {}, preview = false, className = "", onSelect }) {
  const locale = useLocale();
  if (settings.enabled === false) return null;
  const activeLocale = preview && settings.previewLocale ? settings.previewLocale : locale;
  const showEn = settings.enableEn !== false;
  const showJa = settings.enableJa !== false;
  const codes = ["vi", ...(showEn ? ["en"] : []), ...(showJa ? ["ja"] : [])];
  if (codes.length <= 1 && !preview) return null;
  const labels = {
    vi: settings.viLabel?.trim() || "VI",
    en: settings.enLabel?.trim() || "EN",
    ja: settings.jaLabel?.trim() || "JP",
  };
  const boxVars = {
    ...(settings.background ? { "--lang-bg": settings.background } : {}),
    ...(settings.borderColor ? { "--lang-border": settings.borderColor } : {}),
    ...(settings.activeBackground ? { "--lang-active-bg": settings.activeBackground } : {}),
    ...(settings.activeColor ? { "--lang-active-color": settings.activeColor } : {}),
    ...(settings.radius != null && settings.radius !== "" ? { "--lang-radius": `${Math.max(0, Math.min(28, Number(settings.radius)))}px` } : {}),
    ...toCss(settings.text, { responsive: true }),
  };
  return (
    <div
      role="group"
      aria-label="Chọn ngôn ngữ / Language"
      className={`navbar-lang-switcher ${className}`.trim()}
      data-builder-key={preview ? "navLang" : undefined}
      style={boxVars}
      onClick={preview ? onSelect : undefined}
    >
      {SUPPORTED_LOCALES.filter((item) => codes.includes(item.code)).map((item) => {
        const active = activeLocale === item.code;
        return (
          <button
            key={item.code}
            type="button"
            className={`navbar-lang-btn${active ? " is-active" : ""}`}
            aria-pressed={active}
            aria-label={item.label}
            title={item.label}
            onClick={(event) => {
              if (preview) {
                onSelect?.(event);
                return;
              }
              setLocale(item.code);
            }}
          >
            {labels[item.code]}
          </button>
        );
      })}
    </div>
  );
}

function NavbarQuickSearch({categories}) {
  const tr = useStorefrontTranslate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef(null);
  const toggleRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { products, loading, error, retry } = useProducts({ enabled: open });

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => inputRef.current?.focus());
    const onPointerDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        requestAnimationFrame(() => toggleRef.current?.focus());
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const term = normalizeSearch(query).trim();
  const matches = term
    ? products
        .filter((item) => item && item.active !== false && matchesProduct(item, term, categories))
        .slice(0, 6)
    : products.filter((item) => item && item.active !== false).slice(0, 4);

  const onSubmit = (event) => {
    event.preventDefault();
    const cleaned = query.trim();
    setOpen(false);
    if (cleaned) navigate(`/san-pham?q=${encodeURIComponent(cleaned)}`);
    else navigate("/san-pham");
  };

  return (
    <div ref={wrapRef} className="navbar-search-wrap">
      <button
        ref={toggleRef}
        type="button"
        className="navbar-search-toggle"
        aria-label={tr("Tìm kiếm sản phẩm")}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.35-4.35" />
        </svg>
      </button>
      {open && (
        <div className="navbar-search-popover" role="search" aria-label={tr("Tìm kiếm nhanh sản phẩm")}>
          <form className="navbar-search-form" onSubmit={onSubmit}>
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={tr("Tìm sản phẩm ORORA…")}
              aria-label={tr("Nhập tên sản phẩm cần tìm")}
            />
          </form>
          {loading && !products.length ? (
            <p className="navbar-search-empty" role="status">{tr("Đang tải sản phẩm…")}</p>
          ) : error && !products.length ? (
            <div className="navbar-search-empty" role="alert">
              <p style={{ margin: "0 0 8px" }}>{tr("Chưa tải được danh sách sản phẩm.")}</p>
              <button type="button" className="navbar-search-retry" onClick={retry}>{tr("Thử lại")}</button>
            </div>
          ) : matches.length > 0 ? (
            <div className="navbar-search-results">
              {matches.map((item) => (
                <Link
                  key={item.id}
                  to={productPath(item, products)}
                  className="navbar-search-item"
                  onClick={() => setOpen(false)}
                >
                  {item.image && <img src={cdnSrc(item.image, THUMB)} alt="" loading="lazy" decoding="async" />}
                  <span>
                    <strong>{item.name}</strong>
                    <small>{formatProductPrice(item.price) || tr("Liên hệ")}</small>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="navbar-search-empty" role="status">
              {tr("Không tìm thấy sản phẩm phù hợp.")}
              <div><Link to="/san-pham" onClick={() => { setOpen(false); setQuery(""); }}>{tr("Xem tất cả sản phẩm")}</Link></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Navbar({
  preview = false,
  previewData = null,
  selectedElement = "",
  onSelect,
}) {
  const locale = useLocale();
  const tr = useStorefrontTranslate({ preview });
  const location = useLocation();
  const navRef = useRef(null);
  const navHeight = useRef(0);
  const drawerRef = useRef(null);
  const [menuPath, setMenuPath] = useState(null);
  const [previousPath, setPreviousPath] = useState(location.pathname);
  if (previousPath !== location.pathname) {
    setPreviousPath(location.pathname);
    setMenuPath(null);
  }
  const menuOpen = menuPath === location.pathname;
  const home = useHomeContent();
  const { categories } = useCategories();
  const data = preview && previewData ? previewData : home || {};
  const logo = data.navLogo || "";
  const links = withTrackingNavLink(Array.isArray(data.navLinks) ? data.navLinks : []);
  const showTracking = preview || sectionIsEnabled(home, "ordertracking");
  const styles = data.navStyles || {};
  const showLanguages = preview || STOREFRONT_LANGUAGES_ENABLED;
  const langSettings = styles.languageSwitcher || {};
  const { zalo } = contactLinks(home, "", home.productDetailStyles?.contactActions || {});
  const facebook = socialShopUrl(home.shopLinks?.facebookUrl || home.footerFacebook, "facebook");
  const tiktok = socialShopUrl(home.shopLinks?.tiktokUrl || home.footerTikTok, "tiktok");
  const submenu = (item, index) => {
    const href = resolveHref(item, index);
    if (href === "/san-pham" && home.sectionVisibility?.collection !== false) return [
      { label: tr("Tất cả sản phẩm"), href: "/san-pham" },
      ...((preview || sectionIsEnabled(home, "categories")) ? categories.filter((category) => category.id && category.name).map((category) => ({ label: category.name, href: `/san-pham/${encodeURIComponent(category.urlKey || category.id)}` })) : []),
    ];
    if (href === "/lien-he") return [zalo && { label: "Zalo", href: zalo, external: true }, facebook && { label: "Facebook", href: facebook, external: true }, tiktok && { label: "TikTok", href: tiktok, external: true }].filter(Boolean);
    return [];
  };


  // A portal preview belongs to its iframe document, not the admin page.
  useEffect(() => {
    if (!menuOpen) return;
    const nav = navRef.current;
    const body = nav?.ownerDocument.body;
    if (!body) return;
    const previous = body.style.overflow;
    body.style.overflow = "hidden";
    const ownerDocument = nav.ownerDocument;
    drawerRef.current?.querySelector('a[href],summary')?.focus();
    const onEscape = (event) => {
      if (ownerDocument.querySelector('dialog:modal')) return;
      if (event.key === "Escape") { event.preventDefault();setMenuPath(null);return; }
      const drawer=drawerRef.current;
      if(event.key!=="Tab"||!drawer?.contains(ownerDocument.activeElement))return;
      const nodes=Array.from(drawer.querySelectorAll('a[href],button:not(:disabled),summary,[tabindex="0"]')).filter(node=>node.getClientRects().length);
      const first=nodes[0],last=nodes.at(-1);
      if(event.shiftKey&&ownerDocument.activeElement===first){event.preventDefault();last?.focus();}
      else if(!event.shiftKey&&ownerDocument.activeElement===last){event.preventDefault();first?.focus();}
    };
    ownerDocument.addEventListener("keydown", onEscape);
    const desktop = ownerDocument.defaultView.matchMedia("(min-width: 769px)");
    const onDesktop = (event) => { if (event.matches) setMenuPath(null); };
    desktop.addEventListener("change", onDesktop);
    return () => {
      body.style.overflow = previous;
      ownerDocument.removeEventListener("keydown", onEscape);
      desktop.removeEventListener("change", onDesktop);
      if (nav.isConnected) nav.querySelector(".menu")?.focus({preventScroll:true});
    };
  }, [menuOpen]);

  useEffect(() => {
    if (preview) return;
    const nav = navRef.current;
    if (!nav) return;
    const syncHeight = () => {
      const h = Math.ceil(nav.getBoundingClientRect().height);
      navHeight.current = h;
      if (h > 0) document.documentElement.style.setProperty("--navbar-height", `${h}px`);
    };
    // ResizeObserver báo kích thước lần đầu ngay sau bước bố cục, trước khi vẽ: không đo đồng bộ trong effect (tránh buộc tính lại bố cục).
    if (typeof ResizeObserver === "undefined") { syncHeight(); return; }
    const observer = new ResizeObserver(syncHeight);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [preview]);

  const classic = useClassicLayout();
  const hideOnScroll = !classic && styles.surfaces?.hideNavOnScroll !== false;
  useEffect(() => {
    if (preview || menuOpen || !hideOnScroll) return;
    const nav = navRef.current;
    // Đọc vị trí cuộn ban đầu ở khung hình kế tiếp (trình duyệt đã dàn trang xong), không đọc ngay lúc gắn:
    // đọc scrollY giữa lúc vừa đổi trang ép tính lại bố cục cả trang.
    let previous = null;
    let frame = 0;
    const seed = requestAnimationFrame(() => { if (previous === null) previous = Math.max(0, window.scrollY); });
    function followScroll() {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      if (previous === null) previous = y;
      if (y > navHeight.current && Math.abs(y - previous) < 6) return;
      nav.toggleAttribute("data-scroll-hidden", y > navHeight.current && y > previous);
      previous = y;
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(followScroll); };
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(seed);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      nav.removeAttribute("data-scroll-hidden");
    };
  }, [hideOnScroll, menuOpen, preview, location.pathname]);

  const toggleMenu = () => setMenuPath(menuOpen ? null : location.pathname);
  const closeMenu = () => setMenuPath(null);

  const { select, selectedClass } = builderSelection(preview, selectedElement, onSelect);

  return (
    <>
      <nav ref={navRef} className={`navbar${preview ? " navbar--preview" : ""}`}>
        <Link
          to="/"
          className={`logo ${selectedClass("navLogo")}`}
          data-builder-key={preview ? "navLogo" : undefined}
          onClick={select("navLogo")}
          style={toCss(styles.logo, { responsive: true })}
        >
          {logo}
          <span></span>
        </Link>

        <div className="nav-links">
          {links.map((item, index) => {
            if (!showTracking && (item.kind === "order-tracking" || /^\/tra-cuu-don-hang(?:[/?#]|$)/.test(resolveHref(item,index)))) return null;
            const entries = submenu(item, index);
            const link = <Link to={resolveHref(item, index)} className={selectedClass(`navLink:${index}`)} data-builder-key={preview ? `navLink:${index}` : undefined} onClick={select(`navLink:${index}`)} style={toCss(styles.link, { responsive: true })}>{preview?item.label:navigationLabel(item.label,locale)}</Link>;
            return entries.length && !preview ? <NavDropdown key={index} label={preview?item.label:navigationLabel(item.label,locale)} items={entries}>{link}</NavDropdown> : <span key={index}>{link}</span>;
          })}
        </div>

        <div className="navbar-actions">
          {!preview && <NavbarQuickSearch categories={categories} />}
          {showLanguages && <LanguageSwitcher settings={langSettings} preview={preview} className={`${langSettings.mobileNavbar === true ? "" : "is-phone-hidden "}${selectedClass("navLang")}`} onSelect={select("navLang")} />}
          <span ref={preview?undefined:mountNavbarCartSlot} className="navbar-cart-slot" data-desktop-cart-slot={preview?undefined:""}>{preview&&<CartButton settings={styles.cart} inNavbar preview className={selectedClass("navCart")} onClick={select("navCart")}/>}</span>
          <button
            className={`menu${menuOpen ? " menu--open" : ""}`}
            type="button"
            onClick={toggleMenu}
            aria-label={tr(menuOpen ? "Đóng menu" : "Mở menu")}
            aria-expanded={menuOpen}
            style={{ visibility: menuOpen ? "hidden" : undefined }}
            tabIndex={menuOpen ? -1 : 0}
          >
            <span className="menu-icon" />
          </button>
        </div>
      </nav>

      {/* ===== MOBILE DRAWER ===== */}
      <div
        className={`mobile-overlay${menuOpen ? " is-visible" : ""}`}
        onClick={closeMenu}
      />

      <aside ref={drawerRef} className={`mobile-drawer${menuOpen ? " is-open" : ""}`} inert={!menuOpen} style={{'--drawer-screen-width':`${Math.max(40,Math.min(80,Number(styles.drawer?.widthPercent??50)))}vw`,'--drawer-width':`${Math.max(240,Math.min(360,Number(styles.drawer?.width??290)))}px`,'--drawer-bg':styles.drawer?.background||'#fffafc','--drawer-opacity':`${Math.max(40,Math.min(100,Number(styles.drawer?.opacity??82)))}%`,'--drawer-blur':`${Math.max(0,Math.min(32,Number(styles.drawer?.blur??24)))}px`,'--drawer-radius':`${Math.max(0,Math.min(32,Number(styles.drawer?.radius??24)))}px`,...toCss(styles.drawer?.text)}}>
        <div className="mobile-drawer-header">
          <Link to="/" className="logo" onClick={closeMenu}>
            {logo}<span></span>
          </Link>
          <button type="button" className="drawer-close" aria-label={tr("Đóng menu")} onClick={closeMenu}>×</button>
        </div>

        {showLanguages && <div className="mobile-drawer-lang">
          <LanguageSwitcher settings={langSettings} preview={preview} />
        </div>}

        <nav key={menuOpen ? "open" : "closed"} className="mobile-drawer-links">
          {links.map((item, index) => {
            if (!showTracking && (item.kind === "order-tracking" || /^\/tra-cuu-don-hang(?:[/?#]|$)/.test(resolveHref(item,index)))) return null;
            const entries = submenu(item, index);
            if (!entries.length) return <Link key={index} to={resolveHref(item, index)} onClick={closeMenu}>{preview?item.label:navigationLabel(item.label,locale)}</Link>;
            return <details className="mobile-nav-group" key={index}><summary>{preview?item.label:navigationLabel(item.label,locale)}<ButtonIcon name="navMobileDropdown" defaultSize={14} allowHidden={false}/></summary><div className="mobile-nav-submenu">{entries.map((entry) => entry.external ? <a key={entry.href} href={entry.href} target="_blank" rel="noreferrer" onClick={closeMenu}>{entry.label}</a> : <Link key={entry.href} to={entry.href} onClick={closeMenu}>{entry.label}</Link>)}</div></details>;
          })}
        </nav>
      </aside>
    </>
  );
}

export default Navbar;