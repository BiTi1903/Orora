import { needsReconciliation } from "../lib/payment-display.js";
import { LOW_STOCK_THRESHOLD } from '../lib/stock';
import { useEffect, useState } from 'react';
import { auth } from '../lib/firebaseAuth';
import { effectiveMailState, mailTimestampMs } from "../lib/mail-state";
import { analyticsDay } from '../lib/analytics';
import { formatVnd } from '../lib/commerce';
import { orderRequest } from './order-api';
import TranslationHelp from './TranslationHelp';

const dateTime = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' });
const queries = { orders: { status: 'new' }, payments:{paymentExceptions:'1'}, mail: { mailReview: '1' } };
const issueLabels = {
  failed: 'Gửi thất bại',
  bounced: 'Bị trả lại',
  delayed: 'Giao thư chậm',
  not_found: 'Chưa tìm thấy trong Outlook',
  unknown: 'Chưa rõ kết quả',
  unconfirmed: 'Chưa xác nhận gửi thành công',
};

function taskRows(kind, page) {
  if (kind !== 'mail') {
    // Chỉ đơn có ngoại lệ PayOS mới thuộc nhóm đối soát; bỏ qua bản ghi thiếu dữ liệu thay vì làm lỗi cả bảng.
    return (page.orders || []).filter((o) => kind !== 'payments' || (o?.payos?.exception && needsReconciliation(o))).map((o) => ({
      key: o.id,
      orderId: o.id,
      code: o.code,
      when: kind === "payments" ? o.payos.exception.at : o.createdAt,
      reason: kind==='payments' ? ({after_refund:'Tiền về sau khi hoàn tiền',cancelled:'Tiền về sau khi hủy', processing:'Đang chờ đối soát PayOS', overpaid:'Chuyển dư tiền', underpaid:'Chuyển thiếu tiền', already_paid:'Có thêm giao dịch sau khi đã thanh toán',inventory_shortage:'Đã nhận tiền nhưng thiếu tồn kho'})[o.payos?.exception?.type] : 'Chưa xác nhận',
      detail:kind==='payments' ? [formatVnd(o.payos.exception.amount),o.payos.excessAmount > 0 ? "Dư " + formatVnd(o.payos.excessAmount) : "",o.payos.exception.reference].filter(Boolean).join(' · ') : undefined,
      customerName: o.customer?.name || '',
      totalAmount: o.totalAmount ?? null,
    }));
  }
  return (page.rows || []).filter((r) => r.orderId).map((r) => {
    const type = r.kind === 'store'
      ? 'Thông báo cửa hàng'
      : ({ 'status-shipping': 'Thư đang giao', 'status-completed': 'Thư cảm ơn', 'confirmation-auto': 'Thư xác nhận đơn' })[r.eventId] || 'Thư đơn hàng';
    const issue = issueLabels[r.outlook?.state] || issueLabels[r.state] || 'Cần kiểm tra';
    return {
      key: r.id,
      orderId: r.orderId,
      code: r.code,
      when: r.issueAt || r.createdAt,
      reason: `${type} · ${issue}`,
      detail: r.outlook?.diagnosticCode,
    };
  });
}

function TaskGroup({ kind, onOpenOrder, revision }) {
  const [page, setPage] = useState({ rows: [], cursor: null, loading: true });
  const [load, setLoad] = useState({ cursor: null, attempt: 0 });
  useEffect(() => {
    const controller = new AbortController();
    orderRequest(null, { ...queries[kind], ...(load.cursor ? { cursor: load.cursor } : {}) }, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        const rows = taskRows(kind, data);
        setPage((p) => ({
          rows: [...new Map([...(load.cursor ? p.rows : []), ...rows].map((r) => [r.key, r])).values()],
          cursor: data.nextCursor || data.cursor,
          loading: false,
        }));
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setPage((p) => ({
            ...p,
            loading: false,
            error: error.status === 401
              ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
              : error.status === 403
                ? 'Tài khoản chưa có quyền xem dữ liệu này.'
                : kind === 'payments' ? 'Chưa tải được giao dịch cần đối soát.' : kind === 'orders'
                  ? 'Chưa tải được danh sách đơn chờ xác nhận.'
                  : 'Chưa tải được danh sách thư cần kiểm tra.',
          }));
        }
      });
    return () => controller.abort();
  }, [kind, load, revision]);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const today = analyticsDay(now);
  const yesterday = analyticsDay(now - 86400000);
  const groups = new Map();
  for (const row of page.rows) {
    const day = row.when ? analyticsDay(row.when) : '';
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day).push(row);
  }

  function loadPage(cursor) {
    setPage((p) => ({ ...p, loading: true, error: false }));
    setLoad({ cursor, attempt: load.attempt + 1 });
  }

  const isOrders = kind !== 'mail';
  const count = page.rows.length;

  return (
    <section className={`admin-today-panel${isOrders ? ' is-orders' : ' is-mail'}`}>
      <div className="admin-today-panel-head">
        <div>
          <h3>{kind==='payments'?'Chuyển khoản cần đối soát':isOrders ? 'Đơn chờ xác nhận' : 'Thư cần kiểm tra'}</h3>
          <p className="admin-muted">{kind === 'payments' ? 'Nhóm theo ngày nhận giao dịch' : isOrders ? 'Nhóm theo ngày đặt hàng' : 'Nhóm theo ngày phát sinh lỗi gửi'}</p>
        </div>
        <span className={`admin-today-count${count > 0 ? (isOrders ? ' is-rose' : ' is-warn') : ''}`}>
          {page.loading && !count ? '…' : `${count}${page.cursor ? '+' : ''}`}
        </span>
      </div>

      <div className="admin-today-panel-body">
        {[...groups].sort(([a], [b]) => b.localeCompare(a)).map(([day, rows]) => (
          <div className="admin-today-day" key={day}>
            <h4 className="admin-today-day-title">
              <span>{day === today ? 'Hôm nay · ' : day === yesterday ? 'Hôm qua · ' : ''}{day ? day.split('-').reverse().join('/') : 'Chưa rõ ngày'}</span>
              <span className="admin-today-day-count"> · {rows.length} {kind === 'payments' ? 'giao dịch' : isOrders ? 'đơn' : 'thư'}</span>
            </h4>
            <ul className="admin-task-list">
              {rows.map((r) => (
                <li key={r.key} className="admin-task-item">
                  <div className="admin-task-main">
                    <button type="button" className="admin-btn admin-task-code" onClick={() => onOpenOrder(r.orderId)}>
                      {r.code || r.orderId}
                    </button>
                    <div className="admin-task-meta">
                      {r.customerName && <strong className="admin-task-customer">{r.customerName}</strong>}
                      {r.totalAmount != null && <span className="admin-task-amount">{formatVnd(r.totalAmount)}</span>}
                      {r.when > 0 && <time className="admin-task-time" dateTime={new Date(r.when).toISOString()}>{dateTime.format(r.when)}</time>}
                    </div>
                  </div>
                  <div className="admin-task-foot">
                    <span className={`admin-task-tag${isOrders ? '' : ' is-warn'}`}>{r.reason}</span>
                    {r.detail && <small className="admin-task-detail">{r.detail}</small>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {page.loading && <p className="admin-muted" role="status">Đang tải…</p>}
        {!page.loading && !page.error && !page.cursor && !page.rows.length && (
          <p className="admin-today-empty">{kind === 'payments' ? 'Không có giao dịch cần đối soát.' : isOrders ? 'Tuyệt vời! Hiện không có đơn nào chờ xác nhận.' : 'Không có thư lỗi nào cần kiểm tra.'}</p>
        )}
        {page.error && (
          <p className="admin-error" role="alert">
            {page.error}{' '}
            <button type="button" className="admin-btn" onClick={() => loadPage(load.cursor)}>Thử lại</button>
          </p>
        )}
      </div>

      {page.cursor && (
        <div className="admin-today-panel-foot">
          <p className="admin-muted">Còn dữ liệu ở trang sau.</p>
          {!page.error && (
            <button type="button" className="admin-btn" disabled={page.loading} onClick={() => loadPage(page.cursor)}>
              Tải thêm {kind === 'payments' ? 'giao dịch' : isOrders ? 'đơn' : 'thư'}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export default function TodayTasks({ onOpenOrder, onOpenInventory, revision }) {
  const [stock, setStock] = useState(null);
  const [stalled, setStalled] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    orderRequest(null, {}, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setStalled((data.orders || []).filter((order) => effectiveMailState(order.confirmationMail) === 'stuck'));
        }
      })
      .catch(() => { if (!controller.signal.aborted) setStalled(null); });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    const controller = new AbortController();
    async function inventory() {
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error();
      const response = await fetch('/api/inventory?lowStock=1', { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!controller.signal.aborted) {
        setStock((data.items || []).filter((item) => (item.available ?? item.quantity) <= LOW_STOCK_THRESHOLD));
      }
    }
    inventory().catch(() => { if (!controller.signal.aborted) setStock(false); });
    return () => controller.abort();
  }, [revision]);

  return (
    <section className="admin-card admin-today">
      <div className="admin-today-head">
        <div>
          <h2>
            Việc cần xử lý{' '}
            <TranslationHelp label="việc cần xử lý">
              Tự động gom các đơn mới chưa xác nhận, thư gửi lỗi/trả lại và sản phẩm sắp hết hàng để nhân viên xử lý ngay đầu ngày. Bấm trực tiếp mã đơn để mở chi tiết.
            </TranslationHelp>
          </h2>
          <p className="admin-muted">Bấm vào mã đơn để mở nhanh chi tiết xử lý hoặc gọi trực tiếp cho khách.</p>
        </div>
      </div>

      <div className="admin-today-grid">
        {Object.keys(queries).map((kind) => (
          <TaskGroup key={kind + revision} kind={kind} revision={revision} onOpenOrder={onOpenOrder} />
        ))}
      </div>

      {(stalled === null || stalled?.length > 0 || stock === false || stock?.length > 0) && (
        <div className="admin-today-alerts">
          {stalled === null && <p className="admin-muted">Chưa kiểm tra được thư xác nhận bị kẹt.</p>}
          {stalled?.length > 0 && (
            <section className="admin-today-panel is-alert">
              <div className="admin-today-panel-head">
                <div>
                  <h3>Thư xác nhận bị kẹt</h3>
                  <p className="admin-muted">Trong 50 đơn gần nhất chưa nhận kết quả sau khi gửi</p>
                </div>
                <span className="admin-today-count is-warn">{stalled.length}</span>
              </div>
              <ul className="admin-task-list">
                {stalled.map((order) => {
                  const when = mailTimestampMs(order.confirmationMail.updatedAt);
                  return (
                    <li key={order.id} className="admin-task-item">
                      <div className="admin-task-main">
                        <button type="button" className="admin-btn admin-task-code" onClick={() => onOpenOrder(order.id)}>{order.code}</button>
                        {Number.isFinite(when) && <time className="admin-task-time">{dateTime.format(when)}</time>}
                      </div>
                      <span className="admin-task-tag is-warn">Chưa có kết quả sau khi bắt đầu gửi</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {stock === false && <p className="admin-muted">Chưa tải được cảnh báo tồn kho.</p>}
          {stock?.length > 0 && (
            <section className="admin-today-panel is-stock">
              <div className="admin-today-panel-head">
                <div>
                  <h3>Sản phẩm sắp hết hàng</h3>
                  <p className="admin-muted">Còn có thể bán ≤ {LOW_STOCK_THRESHOLD}</p>
                </div>
                <button type="button" className="admin-btn" onClick={onOpenInventory}>Mở kiểm kho</button>
              </div>
              <ul className="admin-task-list admin-task-stock">
                {stock.slice(0, 6).map((item) => (
                  <li key={item.id} className="admin-task-item">
                    <strong>{item.name}</strong>
                    <span className="admin-task-tag is-warn">Còn bán {item.available ?? item.quantity}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </section>
  );
}
