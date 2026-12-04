import { useEffect, useRef, useState } from "react";
import ModalDialog from "../components/ModalDialog";
import MoreMenu from "./MoreMenu";
import { useConfirm } from "./confirm-context";
import { newsletterRequest } from "./newsletter-api";
import { orderRequest } from "./order-api";
import { getAdminCache, setAdminCache } from "./admin-cache";
import { formatVnd } from "../lib/commerce";
import { ORDER_STATUSES } from "../lib/order-tracking";
import { orderPaymentLabel } from "../lib/order-summary";
import {
  CUSTOMER_SORTS, CUSTOMER_VIEWS, CUSTOMER_VIEW_HINTS, SOURCE_LABELS, SUBSCRIPTION_LABELS, WELCOME_LABELS,
  customerFlags, customerTypes, lastActivity, matchesCustomerSearch, matchesCustomerView, sortCustomers,
} from "../lib/customers";

// Khách hàng (giống Shopify › Customers): MỘT danh sách cho mọi người — người đăng ký nhận tin và người đặt hàng.
// Mỗi người một dòng; "Loại" cho biết đến từ đâu (đăng ký / đặt hàng) và mức mua (mua lại / VIP);
// "Nhận email" là trạng thái đồng ý nhận email quảng cáo. Bấm vào khách để xem đơn và đổi trạng thái nhận tin.
const PAGE_SIZE = 50;
const day = (value) => value ? new Date(value).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "—";
const displayName = (customer) => customer.name || customer.email || customer.phone || "Khách";
const OPERATIONS = {
  activate: ["Cho nhận tin lại", "Cho nhận tin lại"],
  pause: ["Tạm ngưng nhận tin", "Tạm ngưng"],
  delete: ["Xóa khỏi danh sách nhận tin", "Xóa"],
};
// Chỉ bật lại được khi đang Tạm ngưng: người tự hủy hoặc email bị trả lại phải tự đăng ký lại.
const canOperate = (customer, operation) => Boolean(customer.subscriberId) && (operation === "activate" ? customer.subscription === "paused" : operation === "pause" ? customer.subscription === "active" : true);

function fetchCustomers() { return newsletterRequest(null, { customers: "1" }); }

export default function CustomersAdmin({ onOpenOrder, onOpenOrders, onWriteTo }) {
  const confirm = useConfirm();
  const cached = getAdminCache("customers");
  const [data, setData] = useState(cached);
  const [busy, setBusy] = useState(!cached);
  const [notice, setNotice] = useState(null);
  const [view, setView] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState(() => new Set());
  const [openKey, setOpenKey] = useState("");
  const [version, setVersion] = useState(0);
  const [now] = useState(() => Date.now());
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    let active = true;
    fetchCustomers().then((result) => {
      if (!active) return;
      setAdminCache("customers", result); setData(result); setBusy(false);
    }).catch((error) => { if (active) { setNotice({ error: true, text: error.message }); setBusy(false); } });
    return () => { active = false; };
  }, [version]);

  const customers = data?.customers || [];
  const withFlags = customers.map((customer) => ({ customer, flags: customerFlags(customer, now) }));
  const counts = Object.fromEntries(CUSTOMER_VIEWS.map(([key]) => [key, withFlags.filter(({ flags }) => matchesCustomerView(key, flags)).length]));
  const filtered = withFlags.filter(({ customer, flags }) => matchesCustomerView(view, flags) && matchesCustomerSearch(customer, search));
  const sorted = sortCustomers(filtered.map(({ customer }) => customer), sort);
  const flagsOf = new Map(withFlags.map(({ customer, flags }) => [customer.key, flags]));
  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const activePage = Math.min(page, pageCount);
  const pageRows = sorted.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE);
  const pickedRows = customers.filter((customer) => picked.has(customer.key));
  const pageKeys = pageRows.map((customer) => customer.key);
  const allPagePicked = pageKeys.length > 0 && pageKeys.every((key) => picked.has(key));
  const somePagePicked = pageKeys.some((key) => picked.has(key));
  const resetPaging = () => { setPage(1); setPicked(new Set()); };
  const openCustomer = customers.find((customer) => customer.key === openKey) || null;

  const applyLocal = (updated, operation) => {
    const changed = new Map(updated.map((item) => [item.id, item.status]));
    setData((current) => {
      if (!current) return current;
      const next = { ...current, customers: current.customers.flatMap((customer) => {
        if (!changed.has(customer.subscriberId)) return [customer];
        if (operation !== "delete") return [{ ...customer, subscription: changed.get(customer.subscriberId) }];
        // Xóa khỏi danh sách nhận tin: người đã có đơn vẫn là khách hàng, chỉ bỏ phần đăng ký.
        return customer.orders > 0 ? [{ ...customer, subscriberId: "", subscription: "", source: "", subscribedAt: 0, welcome: "" }] : [];
      }) };
      setAdminCache("customers", next);
      return next;
    });
  };
  const manage = async (targets, operation) => {
    const eligible = targets.filter((customer) => canOperate(customer, operation));
    if (!eligible.length) { setNotice({ error: true, text: operation === "activate" ? "Chỉ bật lại được người đang Tạm ngưng. Người đã tự hủy nhận tin hoặc email bị trả lại cần tự đăng ký lại." : "Không có khách nào phù hợp với thao tác này." }); return; }
    if (eligible.length > 100) { setNotice({ error: true, text: "Chọn tối đa 100 khách cho mỗi lần thao tác." }); return; }
    const skipped = targets.length - eligible.length;
    const skipNote = skipped ? ` ${skipped} khách không phù hợp sẽ được bỏ qua.` : "";
    const [title, label] = OPERATIONS[operation];
    const message = operation === "delete"
      ? `Xóa ${eligible.length} email khỏi danh sách nhận tin? Lịch sử đơn và thư đã gửi vẫn giữ. Không thể hoàn tác.${skipNote}`
      : operation === "pause" ? `Tạm ngưng gửi email quảng cáo cho ${eligible.length} khách?${skipNote}` : `Cho ${eligible.length} khách nhận email quảng cáo lại?${skipNote}`;
    if (!await confirm(message, { title, confirmLabel: label, danger: operation === "delete" })) return;
    setBusy(true); setNotice(null);
    try {
      const result = await newsletterRequest({ action: "manageContacts", operation, ids: eligible.map((customer) => customer.subscriberId) });
      if (!alive.current) return;
      applyLocal(result.updated || [], operation);
      setPicked(new Set());
      setNotice({ text: result.message });
    } catch (error) { if (alive.current) setNotice({ error: true, text: error.message }); }
    finally { if (alive.current) setBusy(false); }
  };
  const writeTo = (targets) => {
    const recipients = targets.filter((customer) => customer.subscription === "active" && customer.subscriberId).map((customer) => ({ id: customer.subscriberId, email: customer.email }));
    if (!recipients.length) { setNotice({ error: true, text: "Chưa có khách nào đang nhận tin trong các khách đã chọn. Email quảng cáo chỉ gửi cho người đã đồng ý nhận tin." }); return; }
    if (recipients.length > 100) { setNotice({ error: true, text: "Mỗi thư gửi tối đa 100 người đã chọn. Muốn gửi cả nhóm lớn, vào Email › Gửi thư và chọn nhóm người nhận." }); return; }
    onWriteTo?.(recipients);
  };
  const exportExcel = async () => {
    if (!sorted.length) { setNotice({ text: "Không có khách nào để xuất." }); return; }
    try {
      const { excelCells } = await import("./email-export");
      const { default: writeXlsxFile } = await import("write-excel-file/browser");
      const headers = ["Tên", "Email", "SĐT", "Loại", "Nhận email", "Nguồn đăng ký", "Ngày đăng ký", "Số đơn", "Đơn hủy", "Tổng giá trị (đ)", "Đã thanh toán (đ)", "Đơn gần nhất", "Ngày đặt gần nhất"];
      const rows = sorted.map((customer) => { const flags = flagsOf.get(customer.key); return [customer.name, customer.email, customer.phone, customerTypes(customer, flags).map(([, label]) => label).join(", "), SUBSCRIPTION_LABELS[customer.subscription] ?? customer.subscription, SOURCE_LABELS[customer.source] || "", customer.subscribedAt ? day(customer.subscribedAt) : "", customer.orders, customer.cancelled, customer.spent, customer.paid, customer.lastOrderCode, customer.lastOrderAt ? day(customer.lastOrderAt) : ""]; });
      await writeXlsxFile(excelCells({ headers, rows }), { columns: headers.map(() => ({ width: 22 })) }).toFile(`ORORA-khach-hang-${new Date().toISOString().slice(0, 10)}.xlsx`);
      setNotice({ text: `Đã xuất ${rows.length} khách ra Excel. File chứa thông tin cá nhân, cần giữ bảo mật.` });
    } catch (error) { setNotice({ error: true, text: error.message || "Chưa xuất được Excel." }); }
  };
  const togglePick = (key, on) => setPicked((current) => { const next = new Set(current); if (on) next.add(key); else next.delete(key); return next; });
  const togglePage = (on) => setPicked((current) => { const next = new Set(current); pageKeys.forEach((key) => (on ? next.add(key) : next.delete(key))); return next; });
  const pageCheckbox = { checked: allPagePicked, disabled: !pageKeys.length || busy, ref: (element) => { if (element) element.indeterminate = somePagePicked && !allPagePicked; }, onChange: (event) => togglePage(event.target.checked) };
  const pickedActive = pickedRows.filter((customer) => customer.subscription === "active").length;

  return <section className="customers-admin" aria-busy={busy}>
    <div className="admin-top"><div><h1>Khách hàng</h1><p className="admin-muted">Một danh sách cho mọi khách: người đăng ký nhận tin và người đặt hàng, mỗi người một dòng. Bấm vào khách để xem đơn và trạng thái nhận email.</p></div>
      <div className="admin-actions admin-page-actions">
        <button type="button" className="admin-btn primary" disabled={busy} onClick={() => { setBusy(true); setNotice(null); setVersion((value) => value + 1); }}>Tải lại</button>
        <MoreMenu label="Thêm thao tác khách hàng">
          <p className="admin-more-note">Xuất đúng danh sách đang lọc. File chứa thông tin khách hàng, cần giữ bảo mật.</p>
          <button type="button" role="menuitem" disabled={busy || !sorted.length} onClick={exportExcel}>Xuất Excel ({sorted.length} khách)</button>
        </MoreMenu>
      </div>
    </div>
    {notice && <p role="status" className={notice.error ? "admin-error" : "admin-success"}>{notice.text}</p>}
    {!data ? <p className="admin-muted" role="status">{busy ? "Đang tải danh sách khách hàng…" : "Chưa tải được danh sách khách hàng. Bấm Tải lại."}</p> : <>
      {!data.orderAccess && <p className="admin-context-note">Tài khoản này chưa có quyền xem đơn hàng nên chỉ thấy người đăng ký nhận tin.</p>}
      {data.truncated && <p className="admin-context-note">Danh sách đang tính từ {data.scannedOrders} đơn và {data.scannedContacts} email gần nhất (giới hạn để trang không chậm).</p>}
      <div className="order-status-tabs customer-views" role="group" aria-label="Nhóm khách hàng">
        {CUSTOMER_VIEWS.map(([key, label]) => <button key={key} type="button" aria-pressed={view === key} title={CUSTOMER_VIEW_HINTS[key]} onClick={() => { setView(key); resetPaging(); }}>{label}<span>{counts[key]}</span></button>)}
      </div>
      <div className="admin-order-filter-bar">
        <div className="admin-field"><label htmlFor="customer-search">Tìm khách hàng</label><input id="customer-search" type="search" placeholder="Tên, email, SĐT hoặc mã đơn" value={search} onChange={(event) => { setSearch(event.target.value); resetPaging(); }} /></div>
        <div className="admin-field"><label htmlFor="customer-sort">Sắp xếp</label><select id="customer-sort" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>{CUSTOMER_SORTS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>
        {(search || view !== "all" || sort !== "recent") && <div className="admin-actions"><button type="button" className="admin-btn" onClick={() => { setSearch(""); setView("all"); setSort("recent"); resetPaging(); }}>Xóa bộ lọc</button></div>}
      </div>
      <p className="admin-muted" role="status">{view !== "all" && CUSTOMER_VIEW_HINTS[view] ? `${CUSTOMER_VIEW_HINTS[view]} · ` : ""}Hiển thị {sorted.length} / {customers.length} khách.</p>
      {pageKeys.length > 0 && <label className="admin-check order-pick-all-mobile"><input type="checkbox" {...pageCheckbox} />Chọn tất cả khách trên trang này</label>}
      <div className="admin-card admin-order-list-scroll customer-list" role="region" aria-label="Danh sách khách hàng" tabIndex={0}>
        <table className="admin-table"><thead><tr>
          <th className="order-pick-cell"><label className="order-pick-hit"><input type="checkbox" aria-label="Chọn tất cả khách trên trang này" {...pageCheckbox} /></label></th>
          <th>Khách hàng</th><th>Loại</th><th>Nhận email</th><th>Đơn hàng</th><th>Tổng giá trị</th><th>Hoạt động gần nhất</th>
        </tr></thead><tbody>
          {pageRows.map((customer) => { const flags = flagsOf.get(customer.key); return <tr key={customer.key} className={picked.has(customer.key) ? "is-picked" : undefined} onClick={(event) => { if (!event.target.closest("a, button, input, label")) setOpenKey(customer.key); }}>
            <td className="order-pick-cell"><label className="order-pick-hit"><input type="checkbox" aria-label={`Chọn ${displayName(customer)}`} checked={picked.has(customer.key)} disabled={busy} onChange={(event) => togglePick(customer.key, event.target.checked)} /></label></td>
            <td className="order-code-cell customer-name-cell" data-label="Khách hàng">
              <button type="button" className="customer-name-link" aria-label={`Xem khách ${displayName(customer)}`} onClick={() => setOpenKey(customer.key)}>{displayName(customer)}</button>
              {customer.name && customer.email && <small className="order-summary-note">{customer.email}</small>}
              {customer.phone && <small className="order-summary-note">{customer.phone}</small>}
            </td>
            <td data-label="Loại"><span className="customer-types">{customerTypes(customer, flags).map(([key, label]) => <span key={key} className={`customer-type is-${key}`}>{label}</span>)}</span></td>
            <td data-label="Nhận email"><span className={`newsletter-contact-status ${customer.subscription || "none"}`}>{SUBSCRIPTION_LABELS[customer.subscription] ?? customer.subscription}</span></td>
            <td data-label="Đơn hàng">{flags.live}{customer.cancelled > 0 && <small className="order-summary-note">{customer.cancelled} đơn hủy</small>}</td>
            <td data-label="Tổng giá trị">{customer.spent ? formatVnd(customer.spent) : "—"}{customer.quotes > 0 && <small className="order-summary-note">{customer.quotes} đơn chờ báo giá</small>}</td>
            <td data-label="Hoạt động gần nhất">{customer.lastOrderAt >= customer.subscribedAt && customer.lastOrderAt ? <>Đặt {customer.lastOrderCode}<small className="order-summary-note">{day(customer.lastOrderAt)}</small></> : <>Đăng ký nhận tin<small className="order-summary-note">{day(lastActivity(customer))}</small></>}</td>
          </tr>; })}
        </tbody></table>
        {!sorted.length && <p className="admin-muted">{customers.length ? "Không có khách phù hợp với bộ lọc." : "Chưa có khách hàng."}</p>}
      </div>
      {picked.size > 0 && <div className="order-bulk-bar" role="region" aria-label="Thao tác với khách đã chọn">
        <p className="order-bulk-count" aria-live="polite">Đã chọn {pickedRows.length} khách · {pickedActive} đang nhận tin</p>
        <div className="admin-actions">
          <button type="button" className="admin-btn primary" disabled={busy || !pickedActive} onClick={() => writeTo(pickedRows)}>Gửi email ({pickedActive})</button>
          <MoreMenu label="Đổi trạng thái nhận email" align="left" trigger="Nhận email ▾" disabled={busy}>
            {Object.entries(OPERATIONS).map(([operation, [title]]) => <button key={operation} type="button" role="menuitem" className={operation === "delete" ? "is-danger" : undefined} disabled={busy || !pickedRows.some((customer) => canOperate(customer, operation))} onClick={() => manage(pickedRows, operation)}>{title}</button>)}
          </MoreMenu>
          <button type="button" className="admin-btn" disabled={busy} onClick={() => setPicked(new Set())}>Bỏ chọn</button>
        </div>
      </div>}
      {pageCount > 1 && <div className="admin-pagination" aria-label="Phân trang khách hàng"><span>Trang {activePage} / {pageCount} · {sorted.length} khách</span><div className="admin-actions"><button type="button" className="admin-btn" disabled={activePage <= 1} onClick={() => setPage(activePage - 1)}>Trang trước</button><button type="button" className="admin-btn" disabled={activePage >= pageCount} onClick={() => setPage(activePage + 1)}>Trang sau</button></div></div>}
      <p className="admin-muted customer-legend">Loại: <strong>Đăng ký nhận tin</strong> (form trên web) · <strong>Nhận tin khi đặt</strong> (tích ô nhận tin lúc đặt hàng) · <strong>Đặt hàng</strong> · <strong>Mua lại</strong> (≥ 2 đơn chưa hủy) · <strong>VIP</strong> ({CUSTOMER_VIEW_HINTS.vip.toLowerCase()}). Tổng giá trị không tính đơn hủy và đơn đã hoàn tiền.</p>
    </>}
    {openCustomer && <CustomerDetail customer={openCustomer} flags={flagsOf.get(openCustomer.key)} busy={busy} onClose={() => setOpenKey("")}
      onManage={(operation) => manage([openCustomer], operation)}
      onWrite={() => writeTo([openCustomer])}
      onOpenOrder={(id) => { setOpenKey(""); onOpenOrder?.(id); }}
      onOpenOrders={() => { setOpenKey(""); onOpenOrders?.(openCustomer.email || openCustomer.phone); }}
      orderAccess={data?.orderAccess !== false} />}
  </section>;
}

function CustomerDetail({ customer, flags, busy, orderAccess, onClose, onManage, onWrite, onOpenOrder, onOpenOrders }) {
  const [orders, setOrders] = useState({ key: "", list: [], error: "" });
  const lookup = customer.email || customer.phone;
  useEffect(() => {
    if (!orderAccess || !customer.orders || !lookup) return;
    const controller = new AbortController();
    orderRequest(null, { q: lookup }, { signal: controller.signal })
      .then((result) => { if (!controller.signal.aborted) setOrders({ key: customer.key, list: Array.isArray(result?.orders) ? result.orders : [], error: "" }); })
      .catch((error) => { if (!controller.signal.aborted) setOrders({ key: customer.key, list: [], error: error.message }); });
    return () => controller.abort();
  }, [customer.key, customer.orders, lookup, orderAccess]);
  const ready = orders.key === customer.key;
  const since = Math.min(...[customer.firstOrderAt, customer.subscribedAt].filter(Boolean));
  const name = displayName(customer);
  return <ModalDialog title={name} className="admin-order-modal customer-detail-modal" closeLabel="Đóng hồ sơ khách" onClose={onClose}>
    <div className="customer-detail" aria-busy={busy}>
      <p className="customer-types">{customerTypes(customer, flags).map(([key, label]) => <span key={key} className={`customer-type is-${key}`}>{label}</span>)}</p>
      <dl className="customer-detail-stats">
        <div><dt>Đơn hàng</dt><dd>{flags.live}{customer.cancelled > 0 && <small> · {customer.cancelled} hủy</small>}</dd></div>
        <div><dt>Tổng giá trị</dt><dd>{formatVnd(customer.spent)}</dd></div>
        <div><dt>Đã thanh toán</dt><dd>{formatVnd(customer.paid)}</dd></div>
        <div><dt>Khách từ</dt><dd>{Number.isFinite(since) ? day(since) : "—"}</dd></div>
      </dl>
      <div className="customer-detail-grid">
        <section className="admin-detail-box" aria-label="Liên hệ">
          <h3>Liên hệ</h3>
          {customer.name && <p><strong>{customer.name}</strong></p>}
          <p>{customer.email ? <a href={`mailto:${customer.email}`}>{customer.email}</a> : <span className="admin-muted">Chưa có email (đơn cũ)</span>}</p>
          {customer.phone && <p><a href={`tel:${customer.phone}`}>{customer.phone}</a></p>}
        </section>
        <section className="admin-detail-box" aria-label="Nhận email quảng cáo">
          <h3>Nhận email quảng cáo</h3>
          <p><span className={`newsletter-contact-status ${customer.subscription || "none"}`}>{SUBSCRIPTION_LABELS[customer.subscription] ?? customer.subscription}</span></p>
          {customer.subscriberId ? <>
            <p className="admin-muted">Nguồn: {SOURCE_LABELS[customer.source] || "Không rõ"}{customer.subscribedAt ? ` · Đồng ý ngày ${day(customer.subscribedAt)}` : ""}</p>
            {customer.source !== "checkout" && <p className="admin-muted">Thư chào mừng: {WELCOME_LABELS[customer.welcome] || "Chưa gửi"}</p>}
            {["unsubscribed", "bounced"].includes(customer.subscription) && <p className="admin-muted">{customer.subscription === "bounced" ? "Email bị trả lại nên không gửi thêm." : "Khách đã tự hủy nhận tin."} Khách cần tự đăng ký lại để nhận email quảng cáo.</p>}
            <div className="admin-actions">
              {customer.subscription === "active" && <button type="button" className="admin-btn primary" disabled={busy} onClick={onWrite}>Gửi email</button>}
              {canOperate(customer, "pause") && <button type="button" className="admin-btn" disabled={busy} onClick={() => onManage("pause")}>Tạm ngưng nhận tin</button>}
              {canOperate(customer, "activate") && <button type="button" className="admin-btn" disabled={busy} onClick={() => onManage("activate")}>Cho nhận tin lại</button>}
              <button type="button" className="admin-btn danger" disabled={busy} onClick={() => onManage("delete")}>Xóa khỏi danh sách nhận tin</button>
            </div>
          </> : <p className="admin-muted">Khách chưa đồng ý nhận email quảng cáo. Thư về đơn hàng (xác nhận, giao hàng) vẫn gửi bình thường.</p>}
        </section>
      </div>
      {orderAccess && customer.orders > 0 && <section className="admin-detail-box" aria-label="Đơn hàng của khách">
        <div className="customer-orders-heading"><h3>Đơn hàng ({customer.orders})</h3><button type="button" className="admin-btn" onClick={onOpenOrders}>Mở trong Đơn hàng</button></div>
        {!ready ? <p className="admin-muted" role="status">Đang tải đơn hàng…</p> : orders.error ? <p className="admin-error">{orders.error}</p> : <ul className="customer-order-list">
          {orders.list.map((order) => <li key={order.id}><button type="button" className="customer-order-row" aria-label={`Mở đơn ${order.code}`} onClick={() => onOpenOrder(order.id)}>
            <span><strong>{order.code}</strong><small>{day(order.createdAt)}</small></span>
            <span className={`order-state-badge ${order.status}`}>{ORDER_STATUSES[order.status] || order.status}</span>
            <span className="customer-order-money">{order.totalAmount != null ? formatVnd(order.totalAmount) : "Cần báo giá"}<small>{orderPaymentLabel(order)}</small></span>
          </button></li>)}
          {!orders.list.length && <li className="admin-muted">Không tìm thấy đơn trên máy chủ.</li>}
        </ul>}
      </section>}
    </div>
  </ModalDialog>;
}
