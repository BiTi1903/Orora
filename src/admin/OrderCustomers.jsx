import { invalidMoneyRange } from "../lib/order-filters";
import { useEffect, useRef, useState } from "react";
import { orderRequest } from "./order-api";
import { summarizeOrderCustomers } from "../lib/order-summary";
import { formatVnd } from "../lib/commerce";

const VIP_MIN_SPEND = 1_000_000;
const DAY_MS = 86_400_000;

export default function OrderCustomers({ onViewOrders }) {
  const [sort, setSort] = useState("count");
  const [segment, setSegment] = useState("all");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [nextCursor, setNextCursor] = useState(null);
  const [version, setVersion] = useState(0);
  const [now] = useState(() => Date.now());
  const generation=useRef(0);
  const email = /^\S+@\S+\.\S+$/.test(search.trim()) ? search.trim().toLowerCase() : "";
  useEffect(() => {
    generation.current++;
    let alive = true;
    async function load() {
      setOrders([]);
      setBusy(true); setError(""); setNextCursor(null);
      try {
        const page = await orderRequest(null, email ? {customerEmail:email} : {});
        if (!alive) return;
        setOrders(page.orders || []);
        setNextCursor(page.nextCursor || null);
      } catch (cause) { if (alive) setError(cause.message); }
      finally { if (alive) setBusy(false); }
    }
    const timer=setTimeout(load,email?300:0); return () => { alive = false;clearTimeout(timer); };
  }, [version,email]);
  const loadMore = async () => {
    const id=generation.current;
    if (!nextCursor || busy) return;
    setBusy(true); setError("");
    try {
      const page = await orderRequest(null, { cursor: nextCursor, ...(email?{customerEmail:email}:{}) });
      if(id!==generation.current)return;
      setOrders((current) => [...new Map([...current, ...(page.orders || [])].map((order) => [order.id, order])).values()]);
      setNextCursor(page.nextCursor || null);
    } catch (cause) { if(id===generation.current)setError(cause.message); }
    finally { if(id===generation.current)setBusy(false); }
  };
  const { customers: rawCustomers, missingEmail } = summarizeOrderCustomers(orders);
  const lastOrderByEmail = new Map();
  for (const order of orders) {
    if (order.status === "cancelled") continue;
    const key = String(order.customer?.email || "").trim().toLowerCase();
    if (!key) continue;
    const ts = Number(order.createdAt) || 0;
    const prev = lastOrderByEmail.get(key) || { lastOrderAt: 0, lastCompletedAt: 0 };
    if (ts > prev.lastOrderAt) prev.lastOrderAt = ts;
    if (order.status === "completed" && ts > prev.lastCompletedAt) prev.lastCompletedAt = ts;
    lastOrderByEmail.set(key, prev);
  }
  const customers = rawCustomers.map((item) => {
    const liveOrders = Math.max(0, item.orderCount - (item.cancelledCount || 0));
    const dates = lastOrderByEmail.get(item.email) || { lastOrderAt: 0, lastCompletedAt: 0 };
    const daysSinceCompleted = dates.lastCompletedAt ? Math.floor((now - dates.lastCompletedAt) / DAY_MS) : null;
    const isRepeat = liveOrders >= 2;
    const isVip = liveOrders >= 2 || item.paid >= VIP_MIN_SPEND || item.total >= VIP_MIN_SPEND;
    const isReplenish = daysSinceCompleted !== null && daysSinceCompleted >= 30 && daysSinceCompleted <= 45;
    return { ...item, liveOrders, daysSinceCompleted, isRepeat, isVip, isReplenish };
  });
  const repeatCount = customers.filter((c) => c.isRepeat).length;
  const vipCount = customers.filter((c) => c.isVip).length;
  const replenishCount = customers.filter((c) => c.isReplenish).length;
  const repeatRate = customers.length ? Math.round((repeatCount / customers.length) * 1000) / 10 : 0;

  const query = search.trim().toLowerCase();
  const visible = (invalidMoneyRange(min, max) ? [] : customers.filter((item) => {
    if (segment === "repeat" && !item.isRepeat) return false;
    if (segment === "vip" && !item.isVip) return false;
    if (segment === "replenish" && !item.isReplenish) return false;
    return (item.email.includes(query) || item.name.toLowerCase().includes(query)) && (min === "" || item.total >= Number(min)) && (max === "" || item.total <= Number(max));
  })).sort((a, b) => sort === "name" ? a.name.localeCompare(b.name, "vi") : (b[sort === "total" ? "total" : sort === "paid" ? "paid" : "orderCount"] - a[sort === "total" ? "total" : sort === "paid" ? "paid" : "orderCount"] || a.email.localeCompare(b.email)));
  return <div>
    <div className="admin-top"><div><h2>Khách hàng theo email</h2><p className="admin-muted">Mặc định tổng hợp từ 50 đơn gần nhất; bấm Tải thêm đơn cũ hơn nếu cần thống kê sâu hơn.</p></div><button className="admin-btn" aria-busy={busy} disabled={busy} onClick={() => setVersion((value) => value + 1)}>Cập nhật thống kê</button></div>
    {error && <p className="admin-error" role="alert">{error} Thống kê chưa đầy đủ.</p>}

      <div className="admin-customer-segments" role="group" aria-label="Phân khúc khách hàng">
        <button type="button" className={`admin-btn${segment === "all" ? " primary" : ""}`} onClick={() => setSegment("all")}>
          Tất cả ({customers.length})
        </button>
        <button type="button" className={`admin-btn${segment === "repeat" ? " primary" : ""}`} onClick={() => setSegment("repeat")}>
          Mua lặp lại ≥ 2 đơn ({repeatCount} · {repeatRate}%)
        </button>
        <button type="button" className={`admin-btn${segment === "vip" ? " primary" : ""}`} onClick={() => setSegment("vip")}>
          Khách VIP ({vipCount})
        </button>
        <button type="button" className={`admin-btn${segment === "replenish" ? " primary" : ""}`} onClick={() => setSegment("replenish")} title="Đơn hoàn tất gần nhất từ 30–45 ngày trước — thời điểm vàng để nhắn chăm sóc & gửi mã tái mua">
          Sắp hết sản phẩm · 30–45 ngày ({replenishCount})
        </button>
      </div>

      <p className="admin-muted">{customers.length} email · {orders.length} đơn đã tải{missingEmail ? ` · ${missingEmail} đơn cũ chưa có email, chưa được gộp vào khách hàng` : ""}.</p>
      <div className="admin-order-filter-bar">
        <div className="admin-field"><label htmlFor="customer-order-search">Tìm khách hàng theo email hoặc tên</label><input id="customer-order-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nhập email hoặc tên…" /></div>
        <div className="admin-field"><label htmlFor="customer-sort">Sắp xếp khách hàng</label><select id="customer-sort" value={sort} onChange={(event) => setSort(event.target.value)}><option value="count">Nhiều đơn nhất</option><option value="total">Tổng giá trị cao nhất</option><option value="paid">Đã thanh toán cao nhất</option><option value="name">Tên A–Z</option></select></div>
        {(search || min || max || sort !== "count" || segment !== "all") && <button className="admin-btn" onClick={() => { setSearch(""); setMin(""); setMax(""); setSort("count"); setSegment("all"); }}>Xóa bộ lọc</button>}
      </div>
      <details className="admin-filter-panel"><summary>Lọc theo tổng tiền{min || max ? " · Đang áp dụng" : ""}</summary><div className="admin-form-grid">
        <div className="admin-field"><label htmlFor="customer-total-min">Tổng giá trị từ (đ)</label><input id="customer-total-min" type="number" min="0" value={min} onChange={(event) => setMin(event.target.value)} /></div>
        <div className="admin-field"><label htmlFor="customer-total-max">Tổng giá trị đến (đ)</label><input id="customer-total-max" type="number" min="0" value={max} onChange={(event) => setMax(event.target.value)} /></div>
      </div></details>
      {invalidMoneyRange(min, max) && <p className="admin-error" role="alert">Khoảng tiền chưa hợp lệ.</p>}
      {busy && !orders.length ? <p className="admin-muted" role="status">Đang tải danh sách khách hàng…</p> : <>
      <div className="admin-card admin-customer-order-scroll"><table className="admin-table"><thead><tr><th>Khách hàng</th><th>Phân khúc</th><th>Số đơn</th><th>Tổng giá trị</th><th>Đã thanh toán</th><th>Chưa thu</th><th /></tr></thead><tbody>{visible.map((item) => <tr key={item.email}>
        <td><strong>{item.email}</strong><br /><small>{item.name}</small></td>
        <td>
          <div className="admin-customer-tags">
            {item.isVip && <span className="admin-badge">VIP</span>}
            {item.isRepeat && <span className="admin-badge off">Mua lại</span>}
            {item.isReplenish && <span className="admin-badge is-warm" title={`Đơn hoàn tất gần nhất cách đây ${item.daysSinceCompleted} ngày`}>Nhắc tái mua ({item.daysSinceCompleted}n)</span>}
            {!item.isVip && !item.isRepeat && !item.isReplenish && <span className="admin-muted">Mới</span>}
          </div>
        </td>
        <td>{item.orderCount}{item.cancelledCount > 0 && <small className="order-summary-note">{item.cancelledCount} đơn hủy</small>}{item.quoteCount > 0 && <small className="order-summary-note">{item.quoteCount} đơn chờ báo giá</small>}</td><td>{formatVnd(item.total)}</td><td>{formatVnd(item.paid)}</td><td>{formatVnd(item.awaitingPayment)}</td><td><button className="admin-btn" onClick={() => onViewOrders(item.email, orders)}>Xem đơn</button></td>
      </tr>)}</tbody></table>{!visible.length && <p className="admin-muted">{nextCursor ? `Chưa tìm thấy trong ${orders.length} đơn đã tải.` : "Không có khách hàng phù hợp."}</p>}</div>
      {nextCursor && <button type="button" className="admin-btn" disabled={busy} style={{ marginTop: 10 }} onClick={loadMore}>{busy ? "Đang tải…" : "Tải thêm đơn cũ hơn"}</button>}
      <p className="admin-muted">Khách VIP: ≥ 2 đơn chưa hủy hoặc tổng chi ≥ 1.000.000 đ. Nhắc tái mua: đơn hoàn tất gần nhất cách đây 30–45 ngày. Các cột tiền tính tạm tính sản phẩm của đơn chưa hủy.</p>
    </>}
  </div>;
}
