import useDraftGuard from "../hooks/useDraftGuard";
import { useEffect, useMemo, useState } from 'react';
import './gift-codes.css';
import { orderRequest } from './order-api';
import { useConfirm } from './confirm-context';
import { formatVnd } from '../lib/commerce';
import { ORDER_STATUSES } from '../lib/order-tracking';
import ModalDialog from '../components/ModalDialog';
import TranslationHelp from './TranslationHelp';

const blank = { code: '', type: 'percent', value: 10, minimum: 0, limit: 0, perEmail: 0, expires: '', active: true };
const dateTime = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' });

function randomGiftCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) suffix += chars[Math.floor(Math.random() * chars.length)];
  return `ORORA-${suffix}`;
}

function promotionStatus(row) {
  if (!row.active) return { key: 'off', label: 'Đã tắt' };
  if (row.expires && Date.now() > Date.parse(`${row.expires}T23:59:59.999+07:00`)) return { key: 'expired', label: 'Hết hạn' };
  if (row.limit > 0 && (row.used || 0) >= row.limit) return { key: 'exhausted', label: 'Hết lượt' };
  return { key: 'active', label: 'Đang bật' };
}

function formatSummary(form) {
  const parts = [];
  if (form.value > 0) {
    parts.push(form.type === 'percent' ? `Giảm ${form.value}%` : `Giảm ${formatVnd(Number(form.value))}`);
  }
  if (Number(form.minimum) > 0) parts.push(`Đơn tối thiểu ${formatVnd(Number(form.minimum))}`);
  if (Number(form.limit) > 0) parts.push(`Tối đa ${form.limit} lượt`);
  else parts.push('Không giới hạn tổng lượt');
  if (Number(form.perEmail) > 0) parts.push(`${form.perEmail} lượt/email`);
  if (form.expires) parts.push(`Đến hết ${form.expires.split('-').reverse().join('/')}`);
  return parts.join(' · ');
}

export default function PromotionsAdmin({ onOpenOrder }) {
  const confirm = useConfirm();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [usage, setUsage] = useState(null);

  const load = () => orderRequest(null, { promotions: '1' }).then((data) => setRows(data.promotions || []));
  useEffect(() => {
    load().catch((e) => setNotice({ error: true, text: e.message }));
  }, []);

  const [baseline, setBaseline] = useState(blank);
  const changed = JSON.stringify(form) !== JSON.stringify(baseline);
  useDraftGuard(null, { dirty: changed, busy });
  const switchForm = async row => {
    if (busy || (row && editing && row.code === form.code)) return;
    if (changed && !await confirm("Mã quà đang chỉnh chưa được lưu. Bỏ thay đổi?", { confirmLabel: "Bỏ thay đổi", danger: true })) return;
    const next = row ? { ...blank, ...row } : blank;
    setBaseline(next);
    setForm(next);
    setEditing(Boolean(row));
  };
  const patch = (key, value) => setForm((old) => ({ ...old, [key]: value }));

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await orderRequest({ ...form, action: 'savePromotion', edit: editing });
      await load();
      setNotice({ text: `${editing ? 'Đã cập nhật' : 'Đã tạo'} mã quà ${form.code.toUpperCase()}.` });
      setEditing(false);
      setForm(blank); setBaseline(blank);
    } catch (error) {
      setNotice({ error: true, text: error.message });
    } finally {
      setBusy(false);
    }
  }

  async function removeCode(row) {
    if (busy) return;
    const ok = await confirm(
      `Xóa mã quà “${row.code}”? Khách sẽ không thể áp dụng mã này ở đơn mới nữa. Các đơn cũ đã dùng mã vẫn giữ nguyên thông tin giảm giá.`,
      { title: 'Xóa mã quà', confirmLabel: 'Xóa mã', danger: true },
    );
    if (!ok) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await orderRequest({ action: 'deletePromotion', code: row.code });
      await load();
      if (editing && form.code === row.code) {
        setEditing(false);
        setForm(blank); setBaseline(blank);
      }
      setNotice({ text: res?.message || `Đã xóa mã quà ${row.code}.` });
    } catch (error) {
      setNotice({ error: true, text: error.message });
    } finally {
      setBusy(false);
    }
  }

  async function inspectUsage(row) {
    setUsage({ code: row.code, loading: true, orders: [], totalDiscount: 0, error: '' });
    try {
      const data = await orderRequest(null, { promotionUsage: row.code });
      setUsage({
        code: row.code,
        loading: false,
        orders: data.orders || [],
        totalDiscount: data.totalDiscount || 0,
        error: '',
      });
    } catch (error) {
      setUsage({ code: row.code, loading: false, orders: [], totalDiscount: 0, error: error.message || 'Chưa tải được lịch sử sử dụng mã.' });
    }
  }

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (q && !row.code.toLowerCase().includes(q)) return false;
      const st = promotionStatus(row);
      if (filter === 'active') return st.key === 'active';
      if (filter === 'off') return st.key === 'off';
      if (filter === 'ended') return st.key === 'expired' || st.key === 'exhausted';
      return true;
    });
  }, [rows, search, filter]);

  const activeCount = rows.filter((r) => promotionStatus(r).key === 'active').length;
  const totalUses = rows.reduce((sum, r) => sum + (Number(r.used) || 0), 0);

  return (
    <section className="gift-admin-page">
      <div className="admin-top">
        <div>
          <h1>
            Mã quà & Ưu đãi{' '}
            <TranslationHelp label="quản lý mã quà">
              Tạo mã giảm theo % hoặc số tiền cố định để khách nhập ở form đặt hàng. Bấm “Ai đã dùng” trên từng mã để xem danh sách khách hàng và đơn đã áp dụng. Xóa mã không làm mất dữ liệu giảm giá của đơn cũ.
            </TranslationHelp>
          </h1>
          <p className="admin-muted">
            {rows.length} mã đã tạo · {activeCount} đang hoạt động · {totalUses} lượt đã áp dụng
          </p>
        </div>
        {editing && (
          <button type="button" className="admin-btn" disabled={busy} onClick={() => switchForm(null)}>
            + Tạo mã mới
          </button>
        )}
      </div>

      {notice && (
        <p role="status" className={notice.error ? 'admin-error' : 'admin-success'}>
          {notice.text}
        </p>
      )}

      <div className="gift-admin-layout">
        <div className="admin-card gift-admin-editor">
          <div className="gift-admin-card-head">
            <h2>{editing ? `Chỉnh sửa mã · ${form.code}` : 'Tạo mã quà mới'}</h2>
            {!editing && (
              <button type="button" className="admin-btn" disabled={busy} onClick={() => patch('code', randomGiftCode())}>
                Gợi ý mã ngẫu nhiên
              </button>
            )}
          </div>

          <form onSubmit={save}>
            <fieldset disabled={busy}>
              <legend>Giá trị và điều kiện sử dụng</legend>
              <div className="gift-admin-fields">
                <label className="admin-field">
                  Mã khách nhập
                  <input
                    required
                    pattern="[A-Za-z0-9_\-]{2,40}"
                    placeholder="VD: ORORA10, QUATANG50K"
                    value={form.code}
                    disabled={editing}
                    onChange={(e) => patch('code', e.target.value.toUpperCase())}
                  />
                </label>
                <label className="admin-field">
                  Kiểu giảm
                  <select value={form.type} onChange={(e) => patch('type', e.target.value)}>
                    <option value="percent">Phần trăm (%)</option>
                    <option value="fixed">Số tiền cố định (đ)</option>
                  </select>
                </label>
                {[
                  ['value', form.type === 'percent' ? 'Mức giảm (%)' : 'Mức giảm (đồng)'],
                  ['minimum', 'Tiền hàng tối thiểu (đồng)'],
                  ['limit', 'Tổng lượt dùng (0 là không giới hạn)'],
                  ['perEmail', 'Lượt dùng mỗi email (0 là không giới hạn)'],
                ].map(([key, label]) => (
                  <label key={key} className="admin-field">
                    {label}
                    <input
                      type="number"
                      required
                      min={key === 'value' ? 1 : 0}
                      max={key === 'value' && form.type === 'percent' ? 100 : undefined}
                      value={form[key]}
                      onChange={(e) => patch(key, e.target.value === '' ? '' : Number(e.target.value))}
                    />
                  </label>
                ))}
                <label className="admin-field">
                  Ngày cuối áp dụng (giờ Việt Nam)
                  <input type="date" value={form.expires} onChange={(e) => patch('expires', e.target.value)} />
                </label>
              </div>

              <div className="gift-admin-preview-bar">
                <span>Tóm tắt:</span> <strong>{formatSummary(form)}</strong>
              </div>

              <div className="gift-admin-footer">
                <label className="admin-check">
                  <input type="checkbox" checked={form.active} onChange={(e) => patch('active', e.target.checked)} />
                  Cho phép sử dụng
                </label>
                <div className="admin-actions">
                  {editing && (
                    <button type="button" className="admin-btn" onClick={() => switchForm(null)}>
                      Hủy sửa
                    </button>
                  )}
                  <button className="admin-btn primary" aria-busy={busy}>Lưu mã</button>
                </div>
              </div>
            </fieldset>
          </form>
        </div>

        <div className="admin-card gift-admin-list-card">
          <div className="gift-admin-list-head">
            <h2>Mã quà đã tạo ({visibleRows.length}/{rows.length})</h2>
            <div className="gift-admin-filters">
              <input
                type="search"
                aria-label="Tìm mã quà"
                placeholder="Tìm mã quà…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select aria-label="Lọc trạng thái mã quà" value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="all">Tất cả</option>
                <option value="active">Đang bật</option>
                <option value="off">Đã tắt</option>
                <option value="ended">Hết hạn / Hết lượt</option>
              </select>
            </div>
          </div>

          {!visibleRows.length ? (
            <p className="admin-muted gift-admin-empty">
              {rows.length ? 'Không có mã quà khớp bộ lọc.' : 'Chưa có mã quà nào. Hãy tạo mã đầu tiên bên trên.'}
            </p>
          ) : (
            <div className="gift-admin-list">
              {visibleRows.map((row) => {
                const st = promotionStatus(row);
                const isEditingThis = editing && form.code === row.code;
                return (
                  <article className={`gift-admin-row${isEditingThis ? ' is-editing' : ''}`} key={row.code}>
                    <div className="gift-admin-row-main">
                      <button
                        type="button"
                        className="gift-code-pill"
                        disabled={busy}
                        onClick={() => switchForm(row)}
                      >
                        {row.code}
                      </button>
                      <strong className="gift-code-value">
                        {Number(row.value).toLocaleString('vi-VN')}{row.type === 'percent' ? '%' : ' đ'}
                      </strong>
                      <span className={`gift-status-badge is-${st.key}`}>{st.label}</span>
                    </div>

                    <div className="gift-admin-row-meta">
                      <span>{row.used || 0}{row.limit > 0 ? ` / ${row.limit}` : ''} lượt đã dùng</span>
                      {row.minimum > 0 && <span>· Đơn từ {formatVnd(row.minimum)}</span>}
                      {row.perEmail > 0 && <span>· {row.perEmail} lượt/email</span>}
                      {row.expires && <span>· Hạn {row.expires.split('-').reverse().join('/')}</span>}
                    </div>

                    <div className="admin-actions gift-admin-row-actions">
                      <button type="button" className="admin-btn" disabled={busy} onClick={() => inspectUsage(row)}>
                        Ai đã dùng ({row.used || 0})
                      </button>
                      <button
                        type="button"
                        className="admin-btn"
                        disabled={busy}
                        onClick={() => {
                          navigator.clipboard?.writeText(row.code)
                            .then(() => setNotice({ text: `Đã sao chép mã ${row.code}.` }))
                            .catch(() => {});
                        }}
                      >
                        Chép mã
                      </button>
                      <button
                        type="button"
                        className="admin-btn"
                        disabled={busy}
                        onClick={() => switchForm(row)}
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        className="admin-btn danger"
                        disabled={busy}
                        aria-label={`Xóa mã ${row.code}`}
                        onClick={() => removeCode(row)}
                      >
                        Xóa
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {usage && (
        <ModalDialog
          title={`Lịch sử nhập mã ${usage.code}`}
          className="gift-usage-modal"
          onClose={() => setUsage(null)}
        >
          {usage.loading ? (
            <p className="admin-muted" role="status">Đang tải danh sách khách hàng đã nhập mã…</p>
          ) : usage.error ? (
            <p className="admin-error" role="alert">{usage.error}</p>
          ) : !usage.orders.length ? (
            <p className="admin-muted">Chưa có đơn hàng nào sử dụng mã <strong>{usage.code}</strong>.</p>
          ) : (
            <div className="gift-usage-content">
              <div className="gift-usage-summary">
                <span><strong>{usage.orders.length}</strong> đơn đã áp dụng</span>
                <span>Tổng tiền đã giảm: <strong>{formatVnd(usage.totalDiscount)}</strong></span>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Mã đơn</th>
                      <th>Khách hàng</th>
                      <th>Email / SĐT</th>
                      <th>Giảm</th>
                      <th>Tổng đơn</th>
                      <th>Trạng thái</th>
                      <th>Thời gian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usage.orders.map((order) => (
                      <tr key={order.id}>
                        <td>
                          {onOpenOrder ? (
                            <button
                              type="button"
                              className="admin-template-link"
                              onClick={() => { setUsage(null); onOpenOrder(order.id); }}
                            >
                              {order.code || order.id}
                            </button>
                          ) : (
                            <strong>{order.code || order.id}</strong>
                          )}
                        </td>
                        <td>{order.customerName || '—'}</td>
                        <td>
                          <div>{order.customerEmail || '—'}</div>
                          {order.customerPhone && <small className="admin-muted">{order.customerPhone}</small>}
                        </td>
                        <td><strong className="gift-discount-text">−{formatVnd(order.discount)}</strong></td>
                        <td>{order.totalAmount == null ? '—' : formatVnd(order.totalAmount)}</td>
                        <td>{ORDER_STATUSES[order.status] || order.status}</td>
                        <td>{order.createdAt ? dateTime.format(order.createdAt) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </ModalDialog>
      )}
    </section>
  );
}
