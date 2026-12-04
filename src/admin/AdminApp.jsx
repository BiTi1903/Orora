import ConfirmProvider from "./ConfirmDialog";
import { useConfirm } from "./confirm-context";
import "../styles/product-detail.css";
import { dirtyRegistry } from "../lib/dirty-registry";
import useOrderNotifications from "./useOrderNotifications";
import { orderRequest } from "./order-api";
import { newsletterRequest } from "./newsletter-api";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { auth, onAuthStateChanged, signOut } from "../lib/firebaseAuth";
import AdminLogin from "./AdminLogin";
import SettingsTabs from "./SettingsTabs";
import { clearAdminCache, prefetchAdminTab } from "./admin-cache";
import "../styles/admin.css";

const Dashboard = lazy(() => import("./Dashboard"));
const AnalyticsDashboard = lazy(() => import("./AnalyticsDashboard"));
const HomeAdmin = lazy(() => import("./HomeAdmin"));
const ProductsAdmin = lazy(() => import("./ProductsAdmin"));
const PromotionsAdmin = lazy(() => import("./PromotionsAdmin"));
const OrdersAdmin = lazy(() => import("./OrdersAdmin"));
const NewsletterAdmin = lazy(() => import("./NewsletterAdmin"));
const ShippingAdmin = lazy(() => import("./ShippingAdmin"));
const InventoryAdmin = lazy(() => import("./InventoryAdmin"));
const ChatSettings = lazy(() => import("./ChatSettings"));
const MailReview = lazy(() => import("./MailReview"));
const ReviewsAdmin = lazy(() => import("./ReviewsAdmin"));
const TranslationAdmin = lazy(() => import("./TranslationAdmin"));
const EmailExport = lazy(() => import("./EmailExport"));
const PaymentSettings = lazy(() => import("./PaymentSettings"));
const SettingsHome = lazy(() => import("./SettingsHome"));

/* Menu chia nhóm theo công việc; mỗi mục là [khóa, nhãn]. */
const GROUPS = [
  { title: null, items: [["dashboard", "Tổng quan"], ["analytics", "Thống kê"]] },
  { title: "Bán hàng", items: [["orders", "Đơn hàng"], ["promotions","Tạo mã quà"], ["inventory", "Kiểm kho"]] },
  { title: "Giao diện và nội dung", items: [["home", "Trang chủ"], ["products", "Sản phẩm"]] },
  { title: "Khách hàng", items: [["reviews", "Đánh giá"], ["newsletter", "Email"]] },
  { title: "Cửa hàng", items: [["settings", "Cài đặt"]] },
];

/* Biểu tượng nét mảnh cho từng mục menu (24×24, stroke). */
const NAV_ICONS = {
  dashboard: "M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z",
  analytics: "M4 20V10m6 10V4m6 16v-7m4 7H3",
  orders: "M6 7h12l-1 13H7zM9 7a3 3 0 0 1 6 0",
  promotions: "M20 12v8H4v-8M2 7h20v5H2zM12 22V7m0 0H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zm0 0h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z",
  inventory: "M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10",
  shipping: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  home: "M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  products: "M9 3h6v4H9zM7 7h10l1 14H6zM10 12h4",
  translations: "M4 5h8M8 3v2m-2 0c0 4 3 7 6 8M10 5c0 4-3 7-6 8m9 8 4-9 4 9m-6.5-3h5",
  reviews: "M12 3l2.7 5.6 6.3.9-4.5 4.4 1 6.1L12 17l-5.5 3 1-6.1L3 9.5l6.3-.9z",
  newsletter: "M3 6h18v12H3zM3 7l9 6 9-6",
  "mail-review": "M3 6h18v12H3zM3 7l9 6 9-6M18 3v4",
  chat: "M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.5A8 8 0 1 1 21 12z",
  export: "M12 3v12m-4-4 4 4 4-4M4 17v3h16v-3",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
};
const NavIcon = ({ name }) => <svg className="admin-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={NAV_ICONS[name]} /></svg>;

const sharesBuilder = (from,to) => [from,to].every(key => key === "home" || key === "store");

// Các trang con không có mục riêng trên menu: thuộc về mục cha (để tô sáng menu và đặt tiêu đề tab).
const SUB_TABS = { store: "home", "mail-review": "newsletter", export: "newsletter", payments: "settings", shipping: "settings", chat: "settings", translations: "settings" };
const SETTINGS_PAGES = { payments: "Thanh toán", shipping: "Phí vận chuyển", chat: "Chat AI", translations: "Bản dịch" };
const navParent = (key) => SUB_TABS[key] || key;
const ALL_TABS = [...GROUPS.flatMap((group) => group.items.map(([key]) => key)), ...Object.keys(SUB_TABS)]; // Legacy store URLs open the builder.

export default function AdminApp() {
  const [user, setUser] = useState(() => auth ? undefined : null);
  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, setUser);
  }, []);

  if (user === undefined) return <div className="admin-login"><p className="admin-muted">Đang tải...</p></div>;
  if (!user) return <AdminLogin />;
  return <ConfirmProvider key={user.uid}><AdminWorkspace user={user} /></ConfirmProvider>;
}

function OrderBadge({ notifications }) {
  const pending = notifications.snapshot?.pendingCount;
  if (notifications.error && !pending) return <span id="admin-pending-order-count" className="admin-order-count" title={`Chưa cập nhật số đơn: ${notifications.error}`} aria-label="Chưa cập nhật được số đơn chờ">!</span>;
  if (pending > 0) return <span id="admin-pending-order-count" className="admin-order-count" aria-label={`${pending} đơn chờ xác nhận`} title={notifications.error ? `Số đã ghi nhận; chưa cập nhật lại: ${notifications.error}` : "Đơn chờ xác nhận · tự cập nhật mỗi phút"}>{pending}</span>;
  return null;
}

const initialAdminTab = () => {
  if (typeof window === "undefined") return "dashboard";
  const pathMatch = /^\/admin\/([a-z-]+)\/?$/i.exec(window.location.pathname);
  if (pathMatch && ALL_TABS.includes(pathMatch[1])) return pathMatch[1];
  const hash = window.location.hash.replace(/^#/, "");
  if (ALL_TABS.includes(hash)) return hash;
  return "dashboard";
};

function syncAdminUrl(key, replace = false) {
  if (typeof window === "undefined") return;
  const position = window.history.state?.adminPosition ?? 0;
  const state = {...window.history.state, adminPosition: position + (replace ? 0 : 1)};
  const method = replace ? "replaceState" : "pushState";
  if (window.location.pathname.startsWith("/admin")) {
    const nextPath = key === "dashboard" ? "/admin" : `/admin/${key}`;
    if (window.location.pathname !== nextPath || window.location.hash) {
      window.history[method](state, "", nextPath);
    }
  } else if (window.location.hash !== `#${key}`) {
    window.history[method](state, "", `#${key}`);
  }
}

function AdminWorkspace({ user }) {
  const confirm = useConfirm();
  const notifications = useOrderNotifications();
  const [reviewCount,setReviewCount] = useState(null);
  const [productReviewCount,setProductReviewCount] = useState(0);
  useEffect(() => {
    let active = true, pending = false;
    async function refresh() {
      if (pending || document.hidden) return;
      pending = true;
      const [counts, reviewsPending] = await Promise.all([
        Promise.allSettled([orderRequest,newsletterRequest].map(request=>request(null,{mailReviewCount:"1"}))),
        orderRequest(null,{reviewPendingCount:"1"}).then(result=>result.count||0).catch(()=>null),
      ]);
      if (active && reviewsPending !== null) setProductReviewCount(reviewsPending);
      if (active) {
        const available = counts.filter(result=>result.status === "fulfilled");
        setReviewCount(available.length ? available.reduce((total,result)=>total+result.value.count,0) : null);
      }
      pending = false;
    }
    refresh();
    const timer = setInterval(refresh,60000);
    window.addEventListener("focus",refresh);
    return () => {active=false;clearInterval(timer);window.removeEventListener("focus",refresh);};
  },[]);
  const [pendingRequest, setPendingRequest] = useState(null);
  const [signOutError, setSignOutError] = useState("");
  const position = useRef(window.history.state?.adminPosition ?? 0);
  const [tab, setTab] = useState(initialAdminTab);
  // Trên điện thoại (≤ 800px) menu thu gọn mặc định để nội dung hiện ngay; máy tính luôn hiện menu.
  const compactMenu = () => typeof window !== "undefined" && window.matchMedia?.("(max-width: 800px)").matches;
  const [menuOpen, setMenuOpen] = useState(() => !compactMenu());
  // Trình chỉnh giao diện cần nhiều chỗ: trên máy tính có thể thu menu quản trị thành dải hẹp (nhớ trên thiết bị).
  // Mặc định thu thành dải biểu tượng để phần xem trước rộng hơn; chỉ mở rộng khi người dùng đã chọn mở.
  const [sideCollapsed, setSideCollapsed] = useState(() => { try { return localStorage.getItem("orora.admin.sideCollapsed") !== "0"; } catch { return true; } });
  const toggleSide = () => setSideCollapsed((value) => { const next = !value; try { localStorage.setItem("orora.admin.sideCollapsed", next ? "1" : "0"); } catch { /* Storage is optional. */ } return next; });
  const [storeSection, setStoreSection] = useState("links");
  const [storeVersion, setStoreVersion] = useState(0);

  useEffect(()=>{const item=GROUPS.flatMap(group=>group.items).find(([key])=>key===navParent(tab));document.title=(SETTINGS_PAGES[tab]||item?.[1]||"Quản trị")+" · Quản trị ORORA";},[tab]);
  const [newsletterView, setNewsletterView] = useState(null);
  const openEmailTab = (key) => {
    if (key === "mail-review" || key === "export") return navigate(key);
    setNewsletterView({ view: key });
    if (tab !== "newsletter") navigate("newsletter");
  };
  const navigate = async (key, { force = false } = {}) => {
    if (!ALL_TABS.includes(key) || key === tab) return;
    const sameBuilder = sharesBuilder(tab,key);
    if (!force && !sameBuilder && dirtyRegistry.hasChanges()) {
      const ok = await confirm("Bạn có thay đổi chưa lưu. Chuyển sang mục khác và bỏ các thay đổi này?", {
        title: "Thay đổi chưa lưu",
        confirmLabel: "Rời mục",
        danger: true,
      });
      if (!ok) return;
    }
    setTab(key);
    syncAdminUrl(key);
    position.current=window.history.state?.adminPosition ?? 0;
  };

  useEffect(() => {
    if(window.history.state?.adminPosition==null) window.history.replaceState({...window.history.state,adminPosition:position.current},"");
    const onNav = () => {
      const next=initialAdminTab();
      if(next===tab)return;
      if(!sharesBuilder(tab,next) && dirtyRegistry.hasChanges() && !window.confirm("Bỏ thay đổi chưa lưu và rời mục này?")) {
        const delta=position.current-window.history.state?.adminPosition;
        if(Number.isInteger(delta)&&delta) window.history.go(delta);
        else syncAdminUrl(tab,true);
        return;
      }
      position.current=window.history.state?.adminPosition ?? 0;
      setTab(next);
    };
    window.addEventListener("popstate", onNav);

    return () => {
      window.removeEventListener("popstate", onNav);

    };
  }, [tab]);

  useEffect(() => {
    const open = (event) => {
      if (!sharesBuilder(tab,"store") && dirtyRegistry.hasChanges() && !window.confirm("Bỏ thay đổi chưa lưu và mở Visual Builder?")) return;
      setStoreVersion((v) => v + 1);
      setStoreSection(event.detail?.section || "links");
      setTab("store");
      syncAdminUrl("store");
      position.current=window.history.state?.adminPosition ?? 0;
    };
    window.addEventListener("orora-admin-store", open);
    return () => window.removeEventListener("orora-admin-store", open);
  }, [tab]);

  const navigateRef = useRef(navigate);
  useEffect(() => { navigateRef.current = navigate; });
  useEffect(() => {
    const onNavigate = (event) => {
      const target = event.detail?.tab;
      if (target) navigateRef.current(target);
    };
    window.addEventListener("orora-admin-navigate", onNavigate);
    return () => window.removeEventListener("orora-admin-navigate", onNavigate);
  }, []);

  const orderBadgeShown = notifications.snapshot?.pendingCount > 0 || notifications.error;

  const renderActiveTab = () => {
    if (tab === "dashboard") {
      return (
        <Dashboard
          pendingCount={notifications.snapshot?.pendingCount}
          statusCounts={notifications.snapshot?.counts}
          revision={notifications.revision}
          onOpenOrder={(id) => { setPendingRequest({ id, allStatuses: true }); navigate("orders"); }}
          onOpenOrders={(allStatuses = false) => { setPendingRequest({ allStatuses }); navigate("orders"); }}
          onOpenProducts={() => navigate("products")}
          onOpenInventory={() => navigate("inventory")}
          onOpenAnalytics={() => navigate("analytics")}
        />
      );
    }
    if (tab === "analytics") {
      return <section><h1>Thống kê</h1><AnalyticsDashboard /></section>;
    }
    if (tab === "home" || tab === "store") {
      return <HomeAdmin workspace={tab === "store" ? "store" : "home"} storeSection={storeSection} storeVersion={storeVersion} />;
    }
    if (tab === "settings") return <SettingsHome onOpen={navigate} />;
    if (tab === "payments") return <PaymentSettings />;
    if (tab === "translations") return <TranslationAdmin />;
    if (tab === "products") return <ProductsAdmin />;
    if (tab === "chat") return <ChatSettings />;
    if (tab === "promotions") return <PromotionsAdmin onOpenOrder={(id) => { setPendingRequest({ id, allStatuses: true }); navigate("orders"); }} />;
    if (tab === "orders") {
      return (
        <OrdersAdmin
          statusCounts={notifications.snapshot?.counts}
          refreshKey={notifications.revision}
          pendingRequest={pendingRequest}
          onOrderChanged={notifications.refresh}
          key={user.uid}
          canEditStore
          canUseNewsletter
        />
      );
    }
    if (tab === "shipping") return <ShippingAdmin key={user.uid} />;
    if (tab === "inventory") return <InventoryAdmin key={user.uid} />;
    if (tab === "newsletter") {
      return (
        <NewsletterAdmin
          viewRequest={newsletterView}
          reviewCount={reviewCount}
          onOpenEmailTab={openEmailTab}
          onOpenOrdersByEmail={(email) => { setPendingRequest({ allStatuses: true, search: email }); navigate("orders"); }}
        />
      );
    }
    if (tab === "reviews") return <ReviewsAdmin onPendingChange={setProductReviewCount} />;
    if (tab === "mail-review") return <MailReview reviewCount={reviewCount} onOpenEmailTab={openEmailTab} onOpenOrder={id=>{setPendingRequest({id,allStatuses:true});navigate("orders");}} onOpenNewsletter={()=>navigate("newsletter")}/>;
    if (tab === "export") return <EmailExport key={user.uid} request={newsletterRequest} reviewCount={reviewCount} onOpenEmailTab={openEmailTab} />;
    return null;
  };

  return (
    <div className="admin-shell" data-side-collapsed={sideCollapsed && (tab === "home" || tab === "store") ? "true" : undefined}>
      <aside className="admin-side" data-menu-open={menuOpen}>
        <div className="admin-brand">ORORA</div>
        {(tab === "home" || tab === "store") && <button type="button" className="admin-btn admin-side-collapse" aria-expanded={!sideCollapsed} aria-controls="admin-menu admin-account" onClick={toggleSide} aria-label={sideCollapsed ? "Mở rộng menu" : "Thu gọn"} title={sideCollapsed ? "Mở rộng menu quản trị" : "Thu gọn menu quản trị để có thêm chỗ chỉnh giao diện"}>{sideCollapsed ? "»" : "« Thu gọn"}</button>}
        <button type="button" className="admin-btn admin-menu-toggle" aria-expanded={menuOpen} aria-controls="admin-menu admin-account" onClick={() => setMenuOpen(open => !open)}>{menuOpen ? "Thu gọn menu" : "Mở menu"}</button>
        <nav id="admin-menu" className="admin-nav" aria-label="Menu quản trị">
          {GROUPS.map(({ title, items }) => (
            <div className="admin-nav-group" key={title || "main"} role="group" aria-label={title || undefined}>
              {title && <span className="admin-nav-title" aria-hidden="true">{title}</span>}
              {items.map(([key, label]) => (
                <button key={key} aria-label={label} title={label} aria-describedby={key === "orders" && orderBadgeShown ? "admin-pending-order-count" : undefined} aria-current={navParent(tab) === key ? "page" : undefined} className={navParent(tab) === key ? "active" : ""} onPointerEnter={() => prefetchAdminTab(key)} onFocus={() => prefetchAdminTab(key)} onClick={() => { if (compactMenu()) setMenuOpen(false); navigate(key); }}>
                  <NavIcon name={key} /><span className="admin-nav-label">{label}</span>{key === "newsletter" && reviewCount > 0 && <span className="admin-order-count" aria-label={reviewCount+" thư cần xử lý"}>{reviewCount}</span>}{key === "reviews" && productReviewCount > 0 && <span className="admin-order-count" aria-label={productReviewCount+" đánh giá chờ duyệt"}>{productReviewCount}</span>}{key === "orders" && <OrderBadge notifications={notifications} />}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div id="admin-account" className="admin-side-bottom">
          <details className="admin-account">
            <summary aria-label={`Tài khoản ${user.email || ""}`.trim()} title={user.email || "Tài khoản"}>
              <span className="admin-avatar" aria-hidden="true">{(user.email || "A").trim().charAt(0).toUpperCase()}</span>
              <span className="admin-account-email">{user.email || "Tài khoản quản trị"}</span>
              <svg className="admin-account-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 15 6-6 6 6" /></svg>
            </summary>
            <div className="admin-account-panel">
              <p className="admin-account-full">{user.email}</p>
              <details className="admin-muted admin-uid"><summary>Mã tài khoản (UID)</summary><span>{user.uid}</span></details>
              <a href="/" target="_blank" rel="noopener noreferrer" className="admin-btn">Xem website ↗</a>
              {signOutError && <p className="admin-error" role="alert">{signOutError}</p>}
              <button className="admin-btn" onClick={async () => { if (!dirtyRegistry.hasChanges() || await confirm("Bạn có thay đổi chưa lưu. Đăng xuất và bỏ những thay đổi này?", { title: "Đăng xuất", confirmLabel: "Đăng xuất", danger: true })) { setSignOutError(""); try { clearAdminCache(); await signOut(auth); } catch { setSignOutError("Chưa thể đăng xuất lúc này. Vui lòng thử lại."); } } }}>Đăng xuất</button>
            </div>
          </details>
        </div>
      </aside>

      <main className="admin-main">
        {notifications.incoming && <div className="admin-order-notification" role="status"><div><strong>Có đơn hàng mới · {notifications.incoming.code}</strong><p>{notifications.snapshot?.pendingCount ?? ""} đơn đang chờ xác nhận.</p></div><button type="button" className="admin-btn" onClick={() => { setPendingRequest({ id: notifications.incoming.id }); navigate("orders"); notifications.dismiss(); }}>Xem đơn chờ</button><button type="button" className="notification-dismiss" aria-label="Đóng thông báo đơn mới" onClick={notifications.dismiss}>×</button></div>}
        <Suspense fallback={<div className="admin-card"><p className="admin-muted">Đang tải mục quản trị…</p></div>}>
          {tab === "settings" && <div className="admin-top"><div><h1>Cài đặt</h1><p className="admin-muted">Thanh toán, vận chuyển, chat, bản dịch và các thiết lập chung của cửa hàng.</p></div></div>}
          {navParent(tab) === "settings" && <SettingsTabs current={tab} onOpen={navigate} />}
          {renderActiveTab()}
        </Suspense>
      </main>
    </div>
  );
}
