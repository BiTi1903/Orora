import { useEffect, useId, useRef, useState } from "react";
import ModalDialog from "../components/ModalDialog";
import { normalizeSearch } from "../lib/catalog-filters";
import { PAGE_SECTIONS, PAGE_SECTION_GROUPS } from "../lib/page-sections";
import { ORDER_STATUSES } from "../lib/order-tracking";
import { openStoreSettings } from "./store-navigation";
import { orderRequest } from "./order-api";

// Ctrl+K / ⌘K: tìm nhanh trang Admin, mục chỉnh giao diện, đơn hàng (mã OW_, SĐT, email, tên) và sản phẩm.
const PHONE = /^\+?[\d\s.-]{6,}$/;
const ORDER_LIMIT = 6;
const PRODUCT_LIMIT = 6;
const builderCommands = PAGE_SECTIONS.map((section) => ({
  id: `builder:${section.key}`,
  label: section.label,
  hint: `Giao diện web · ${PAGE_SECTION_GROUPS.find((group) => group.key === section.group)?.label || ""}`,
  run: () => openStoreSettings(section.key),
}));
const rank = (text, query) => {
  const value = normalizeSearch(text);
  if (value.startsWith(query)) return 0;
  if (value.split(/\s+/).some((word) => word.startsWith(query))) return 1;
  return value.includes(query) ? 2 : -1;
};
const match = (items, query, limit) => (query
  ? items.map((item) => ({ item, score: Math.min(...[item.label, item.hint, item.keywords].filter(Boolean).map((text) => { const score = rank(text, query); return score < 0 ? 9 : score; })) }))
      .filter(({ score }) => score < 9).sort((a, b) => a.score - b.score).map(({ item }) => item)
  : items
).slice(0, limit);

export default function CommandPalette({ pages, onClose, onOpenPage, onOpenEmailTab, onOpenOrder, onOpenOrders, onOpenProduct, loadProducts }) {
  const listId = useId();
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [orders, setOrders] = useState({ query: "", list: [], error: "" });
  const [products, setProducts] = useState(null);
  const raw = query.trim();
  const folded = normalizeSearch(raw);
  const wantsOrders = raw.length >= 3;
  useEffect(() => {
    let alive = true;
    Promise.resolve(loadProducts?.()).then((list) => { if (alive) setProducts(Array.isArray(list) ? list : []); }).catch(() => { if (alive) setProducts([]); });
    return () => { alive = false; };
  }, [loadProducts]);
  useEffect(() => {
    if (!wantsOrders) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      orderRequest(null, { q: raw }, { signal: controller.signal })
        .then((data) => { if (!controller.signal.aborted) setOrders({ query: raw, list: Array.isArray(data?.orders) ? data.orders.slice(0, ORDER_LIMIT) : [], error: "" }); })
        .catch((error) => { if (!controller.signal.aborted) setOrders({ query: raw, list: [], error: error.message || "Chưa tìm được đơn hàng." }); });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [raw, wantsOrders]);
  const ordersReady = wantsOrders && orders.query === raw;
  const sections = [];
  const pageResults = match(pages, folded, folded ? 8 : pages.length).map((page) => ({ ...page, run: () => (page.emailTab ? onOpenEmailTab(page.emailTab) : onOpenPage(page.page)) }));
  if (pageResults.length) sections.push({ title: "Trang quản trị", items: pageResults });
  if (wantsOrders) {
    const items = ordersReady ? orders.list.map((order) => ({
      id: `order:${order.id}`,
      label: `${order.code} · ${order.customer?.name || "Khách"}`,
      hint: [order.customer?.phone, ORDER_STATUSES[order.status] || order.status].filter(Boolean).join(" · "),
      run: () => onOpenOrder(order.id),
    })) : [];
    if (PHONE.test(raw)) items.push({ id: "orders:phone", label: `Mọi đơn của SĐT ${raw}`, hint: "Mở Đơn hàng với kết quả tìm theo SĐT", run: () => onOpenOrders(raw) });
    else items.push({ id: "orders:search", label: `Tìm “${raw}” trong Đơn hàng`, hint: "Mở Đơn hàng và tìm trên máy chủ", run: () => onOpenOrders(raw) });
    sections.push({ title: "Đơn hàng", items, status: !ordersReady ? "Đang tìm đơn…" : orders.error || (!orders.list.length ? "Không có đơn khớp." : "") });
  }
  if (folded && products?.length) {
    const productItems = match(products.map((product) => ({
      id: `product:${product.id}`,
      label: product.name || `Sản phẩm #${product.id}`,
      hint: [product.number ? `#${product.number}` : "", product.active === false ? "Đang ẩn" : ""].filter(Boolean).join(" · ") || "Sản phẩm",
      keywords: `${product.slug || ""} ${product.id}`,
      run: () => onOpenProduct(product.id),
    })), folded, PRODUCT_LIMIT);
    if (productItems.length) sections.push({ title: "Sản phẩm", items: productItems });
  }
  if (folded) {
    const builderResults = match(builderCommands, folded, 6);
    if (builderResults.length) sections.push({ title: "Chỉnh giao diện web", items: builderResults });
  }
  const flat = sections.flatMap((section) => section.items);
  const current = flat.length ? Math.min(active, flat.length - 1) : -1;
  const optionId = (index) => `${listId}-option-${index}`;
  const choose = (item) => { if (!item) return; onClose(); item.run(); };
  const onKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!flat.length) return;
      const next = (current + (event.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length;
      setActive(next);
      document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(flat[current]);
    }
  };
  let index = -1;
  return <ModalDialog title="Tìm nhanh" className="admin-mail-dialog admin-command-palette" closeLabel="Đóng tìm nhanh" initialFocusRef={inputRef} onClose={onClose}>
    <div className="admin-command-search">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input ref={inputRef} type="search" role="combobox" aria-expanded="true" aria-controls={listId} aria-autocomplete="list" aria-activedescendant={current >= 0 ? optionId(current) : undefined} aria-label="Tìm trang, đơn hàng, khách hoặc sản phẩm" placeholder="Mã đơn OW_…, SĐT khách, tên sản phẩm, trang…" value={query} onChange={(event) => { setQuery(event.target.value); setActive(0); }} onKeyDown={onKeyDown} />
    </div>
    <div id={listId} role="listbox" aria-label="Kết quả tìm nhanh" className="admin-command-results">
      {sections.map((section) => <div role="group" aria-label={section.title} key={section.title} className="admin-command-group">
        <p className="admin-command-title" aria-hidden="true">{section.title}</p>
        {section.items.map((item) => { index += 1; const position = index; return <div key={item.id} id={optionId(position)} role="option" aria-selected={position === current} className="admin-command-option" onMouseMove={() => { if (position !== current) setActive(position); }} onClick={() => choose(item)}>
          <span className="admin-command-label">{item.label}</span>{item.hint && <span className="admin-command-hint">{item.hint}</span>}
        </div>; })}
        {section.status && <p className="admin-command-status" role="status">{section.status}</p>}
      </div>)}
      {!flat.length && <p className="admin-command-status" role="status">Không tìm thấy mục nào. Thử mã đơn, số điện thoại hoặc tên sản phẩm.</p>}
    </div>
    <p className="admin-command-tips admin-muted"><kbd>↑</kbd><kbd>↓</kbd> chọn · <kbd>Enter</kbd> mở · <kbd>Esc</kbd> đóng · Mở lại bằng <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> trên Mac)</p>
  </ModalDialog>;
}
