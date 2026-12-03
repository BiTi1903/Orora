import { useCallback, useEffect, useState } from "react";
import { orderRequest } from "./order-api";
import { getHomeContent, saveHomeContent, explainError } from "../lib/api";
import { deleteField } from "firebase/firestore";
import { REVIEW_PAGE_COPY, REVIEW_PAGE_FIELDS, reviewPageCopy } from "../lib/review-copy";
import "../styles/review-page.css";
import { useConfirm } from "./confirm-context";

const TABS = [["pending", "Chờ duyệt"], ["approved", "Đang hiển thị"], ["rejected", "Đã từ chối"]];
const date = (value) => (value ? new Date(value).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "—");

function ReviewCard({ review, busy, onModerate }) {
  const [reply, setReply] = useState(review.reply || "");
  const [replying, setReplying] = useState(false);
  return <article className="admin-review-card">
    <header>
      <div><strong>{review.productName || review.productId}</strong>{review.variantLabel && <span className="admin-muted"> · {review.variantLabel}</span>}</div>
      <span className="admin-review-stars" aria-label={`${review.rating}/5 sao`}>{"★".repeat(review.rating)}<span>{"☆".repeat(5 - review.rating)}</span></span>
    </header>
    <p className="admin-review-text">{review.text}</p>
    <p className="admin-muted">{review.displayName} · Đơn {review.orderCode} · {date(review.createdAt)}{review.moderatedAt ? ` · Xử lý ${date(review.moderatedAt)}` : ""}</p>
    {review.reply && !replying && <div className="admin-review-reply"><strong>Phản hồi của ORORA</strong><p>{review.reply}</p></div>}
    {replying && <label className="admin-field">Phản hồi hiển thị dưới đánh giá
      <textarea rows={3} maxLength={600} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Cảm ơn bạn đã tin dùng…" />
    </label>}
    <div className="admin-actions">
      {review.status !== "approved" && <button type="button" className="admin-btn primary" disabled={busy} onClick={() => onModerate(review, "approved", replying ? reply : undefined)}>Duyệt & hiển thị</button>}
      {review.status === "approved" && replying && <button type="button" className="admin-btn primary" disabled={busy} onClick={async () => { if (await onModerate(review, "approved", reply)) setReplying(false); }}>Lưu phản hồi</button>}
      {!replying && <button type="button" className="admin-btn" disabled={busy} onClick={() => setReplying(true)}>{review.reply ? "Sửa phản hồi" : "Viết phản hồi"}</button>}
      {review.status !== "rejected" && <button type="button" className="admin-btn danger" disabled={busy} onClick={() => onModerate(review, "rejected")}>{review.status === "approved" ? "Ẩn khỏi website" : "Từ chối"}</button>}
      {review.status === "rejected" && <button type="button" className="admin-btn" disabled={busy} onClick={() => onModerate(review, "pending")}>Đưa về chờ duyệt</button>}
    </div>
  </article>;
}

// Xem trước trang /danh-gia với chữ đang soạn (chưa lưu cũng thấy ngay).
function ReviewPagePreview({ text }) {
  const copy = reviewPageCopy({ reviewPageText: text });
  return <div className="review-page is-preview" aria-label="Xem trước trang gửi đánh giá">
    <p className="review-page-eyebrow">{copy.eyebrow}</p>
    <h1>{copy.title}<span> · OR-0001</span></h1>
    <p className="review-page-intro">{copy.intro}</p>
    <ul className="review-page-items"><li className="review-page-item">
      <div className="review-page-product"><span className="review-page-thumb" aria-hidden="true" /><div><strong>Sản phẩm mẫu</strong><small>180 ml</small></div></div>
      <div className="review-stars-input" aria-hidden="true">{[1, 2, 3, 4, 5].map((star) => <label key={star} className={star <= 4 ? "is-on" : ""}><span>★</span></label>)}<small>{copy.star4}</small></div>
      <textarea rows={2} readOnly tabIndex={-1} placeholder={copy.textPlaceholder} />
      <small className="review-page-muted">{copy.pendingNote}</small>
    </li></ul>
    <label className="review-page-name">{copy.nameLabel}<input readOnly tabIndex={-1} value="Anh N." /></label>
    <p className="review-page-message is-error">{copy.errorShort}</p>
    <button type="button" className="review-page-submit" tabIndex={-1}>{copy.submit}</button>
    <div className="review-page-note"><p>{copy.thanks}</p><a href="#review-preview" onClick={(event) => event.preventDefault()}>{copy.continueLink}</a></div>
  </div>;
}

function InviteSettings() {
  const [home, setHome] = useState(null);
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    getHomeContent().then((data) => {
      setHome(data || {});
      const invites = data?.reviewInvites || {};
      setForm({ enabled: invites.enabled !== false, delayDays: Number.isInteger(invites.delayDays) ? invites.delayDays : 5, text: { ...(data?.reviewPageText || {}) } });
    }).catch((error) => setNotice({ error: true, text: explainError(error) }));
  }, []);
  if (!form) return <p className="admin-muted">{notice?.text || "Đang tải cài đặt…"}</p>;
  const save = async () => {
    const days = Math.max(1, Math.min(30, Number(form.delayDays) || 5));
    setSaving(true); setNotice(null);
    try {
      // Ô để trống = dùng chữ mặc định: xóa hẳn khóa đã lưu (lưu kiểu gộp sẽ giữ lại giá trị cũ nếu chỉ bỏ qua).
      const text = Object.fromEntries(REVIEW_PAGE_FIELDS.map(([key]) => {
        const value = typeof form.text[key] === "string" ? form.text[key].trim() : "";
        return [key, value || deleteField()];
      }));
      await saveHomeContent({ reviewInvites: { enabled: form.enabled, delayDays: days }, reviewPageText: text });
      setHome((value) => ({ ...value, reviewInvites: { enabled: form.enabled, delayDays: days } }));
      setNotice({ text: "Đã lưu cài đặt đánh giá." });
    } catch (error) { setNotice({ error: true, text: explainError(error) }); }
    finally { setSaving(false); }
  };
  return <div className="admin-review-settings">
    <label className="admin-check"><input type="checkbox" role="switch" checked={form.enabled} onChange={(event) => setForm({ ...form, enabled: event.target.checked })} />Tự động gửi email mời đánh giá</label>
    <label className="admin-field">Gửi sau khi đơn hoàn tất (ngày)
      <input type="number" min={1} max={30} value={form.delayDays} onChange={(event) => setForm({ ...form, delayDays: event.target.value })} />
    </label>
    <p className="admin-muted">Mỗi đơn chỉ nhận một email mời. Chỉ áp dụng cho đơn được đánh dấu Hoàn tất từ khi bật tính năng này (đơn cũ không bị gửi hàng loạt). Nội dung email chỉnh ở Email › Thư tự động › Mời đánh giá.</p>
    <details className="admin-uid"><summary>Chữ trên trang gửi đánh giá</summary>
      <div className="review-copy-editor"><div className="review-copy-fields">
      {REVIEW_PAGE_FIELDS.map(([key, label, limit]) => <label key={key} className="admin-field">{label}
        {limit > 120 ? <textarea rows={2} maxLength={limit} value={form.text[key] || ""} placeholder={REVIEW_PAGE_COPY[key]} onChange={(event) => setForm({ ...form, text: { ...form.text, [key]: event.target.value } })} />
          : <input maxLength={limit} value={form.text[key] || ""} placeholder={REVIEW_PAGE_COPY[key]} onChange={(event) => setForm({ ...form, text: { ...form.text, [key]: event.target.value } })} />}
      </label>)}
      <p className="admin-muted">Để trống một ô để dùng chữ mặc định. Font chữ theo font mặc định của website.</p>
      </div><div className="review-copy-preview"><h3>Xem trước</h3><ReviewPagePreview text={form.text} /></div></div>
    </details>
    {notice && <p className={notice.error ? "admin-error" : "admin-success"} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
    <button type="button" className="admin-btn primary" disabled={saving || !home} onClick={save}>{saving ? "Đang lưu…" : "Lưu cài đặt"}</button>
  </div>;
}

export default function ReviewsAdmin({ onPendingChange }) {
  const confirm = useConfirm();
  const [tab, setTab] = useState("pending");
  const [data, setData] = useState({ reviews: [], pendingCount: 0, loading: true });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const load = useCallback(async (status) => {
    try {
      const result = await orderRequest(null, { reviews: status });
      setData({ reviews: result.reviews || [], pendingCount: result.pendingCount || 0, loading: false });
      onPendingChange?.(result.pendingCount || 0);
    } catch (error) { setData((value) => ({ ...value, loading: false })); setNotice({ error: true, text: error.message }); }
  }, [onPendingChange]);
  useEffect(() => {
    let active = true;
    orderRequest(null, { reviews: tab }).then((result) => {
      if (!active) return;
      setData({ reviews: result.reviews || [], pendingCount: result.pendingCount || 0, loading: false });
      onPendingChange?.(result.pendingCount || 0);
    }).catch((error) => { if (active) { setData((value) => ({ ...value, loading: false })); setNotice({ error: true, text: error.message }); } });
    return () => { active = false; };
  }, [tab, onPendingChange]);
  const moderate = async (review, status, reply) => {
    if (status === "rejected" && review.status === "approved" && !await confirm("Ẩn đánh giá này khỏi trang sản phẩm?", { title: "Ẩn đánh giá", confirmLabel: "Ẩn", danger: true })) return false;
    setBusy(true); setNotice(null);
    try {
      const result = await orderRequest({ action: "moderateReview", id: review.id, status, ...(reply !== undefined ? { reply } : {}) });
      setNotice({ text: result.message });
      await load(tab);
      return true;
    } catch (error) { setNotice({ error: true, text: error.message }); return false; }
    finally { setBusy(false); }
  };
  return <section className="admin-reviews">
    <div className="admin-top"><div><h1>Đánh giá</h1><p className="admin-muted">Đánh giá từ khách đã mua (gửi qua email mời sau khi đơn hoàn tất). Chỉ đánh giá đã duyệt mới hiện trên trang sản phẩm, kèm nhãn “Đã mua hàng” và điểm trung bình. Khối đánh giá tự hiện khi sản phẩm có đánh giá đã duyệt, kể cả khi đang tắt đánh giá minh họa.</p></div></div>
    <div className="admin-card">
      <div className="admin-section-tabs" role="tablist" aria-label="Trạng thái đánh giá">
        {TABS.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? "active" : ""} onClick={() => { if (key !== tab) { setData((value) => ({ ...value, reviews: [], loading: true })); setTab(key); } }}>{label}{key === "pending" && data.pendingCount > 0 ? ` (${data.pendingCount})` : ""}</button>)}
      </div>
      {notice && <p className={notice.error ? "admin-error" : "admin-success"} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
      {data.loading && <p className="admin-muted" role="status">Đang tải đánh giá…</p>}
      {!data.loading && !data.reviews.length && <p className="admin-muted">{tab === "pending" ? "Không có đánh giá nào chờ duyệt." : "Chưa có đánh giá nào ở mục này."}</p>}
      <div className="admin-review-list">{data.reviews.map((review) => <ReviewCard key={review.id + (review.updatedAt || "")} review={review} busy={busy} onModerate={moderate} />)}</div>
    </div>
    <div className="admin-card"><h2>Cài đặt mời đánh giá</h2><InviteSettings /></div>
  </section>;
}
