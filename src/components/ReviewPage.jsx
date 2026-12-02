import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import useHomeContent from "../hooks/useHomeContent";
import { reviewPageCopy } from "../lib/review-copy";
import { translatePhrase, useLocale } from "../lib/i18n";
import "../styles/review-page.css";

const LABELS = { 1: "Không hài lòng", 2: "Chưa ổn", 3: "Bình thường", 4: "Hài lòng", 5: "Rất hài lòng" };

function Stars({ value, onChange, name, disabled }) {
  return <div className="review-stars-input" role="radiogroup" aria-label="Số sao">
    {[1, 2, 3, 4, 5].map((star) => <label key={star} className={star <= value ? "is-on" : ""}>
      <input type="radio" name={name} value={star} checked={value === star} disabled={disabled} onChange={() => onChange(star)} />
      <span aria-hidden="true">★</span><span className="sr-only">{star} sao · {LABELS[star]}</span>
    </label>)}
    <small aria-live="polite">{value ? LABELS[value] : "Chọn số sao"}</small>
  </div>;
}

export default function ReviewPage() {
  const home = useHomeContent();
  const locale = useLocale();
  const tr = (value) => (locale === "vi" ? value : translatePhrase(value, locale));
  const copy = useMemo(() => reviewPageCopy(home), [home]);
  const { search } = useLocation();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const o = params.get("o") || "", t = params.get("t") || "";
  const [state, setState] = useState({ loading: true });
  const [drafts, setDrafts] = useState({});
  const [displayName, setDisplayName] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/storefront/reviews?o=${encodeURIComponent(o)}&t=${encodeURIComponent(t)}`)
      .then(async (response) => { const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.message || copy.invalid); return data; })
      .then((data) => {
        if (!active) return;
        setState({ loading: false, data });
        setDisplayName(data.displayName || "");
        setDrafts(Object.fromEntries(data.items.map((item) => [item.productId, { rating: item.review?.rating || 0, text: item.review?.text || "" }])));
      })
      .catch((error) => { if (active) setState({ loading: false, error: error.message }); });
    return () => { active = false; };
  }, [o, t, copy.invalid]);

  const editable = (item) => !item.review || item.review.status === "pending";
  const submit = async (event) => {
    event.preventDefault();
    const items = state.data.items.filter(editable);
    const reviews = items.map((item) => ({ productId: item.productId, ...drafts[item.productId] })).filter((item) => item.rating || item.text.trim());
    if (!reviews.length) return setMessage({ error: true, text: tr("Chọn số sao và viết nhận xét cho ít nhất một sản phẩm.") });
    if (reviews.some((item) => !item.rating)) return setMessage({ error: true, text: tr("Chọn số sao cho sản phẩm bạn đã viết nhận xét.") });
    if (reviews.some((item) => item.text.trim().length < 10)) return setMessage({ error: true, text: tr("Viết vài dòng nhận xét (ít nhất 10 ký tự) để ORORA và khách khác tham khảo nhé.") });
    setSending(true); setMessage(null);
    try {
      const response = await fetch("/api/storefront/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ o, t, displayName, reviews }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || tr("Chưa gửi được đánh giá. Vui lòng thử lại sau."));
      setState((value) => ({ ...value, sent: true }));
    } catch (error) { setMessage({ error: true, text: error.message }); }
    finally { setSending(false); }
  };

  return <section className="review-page" aria-busy={state.loading}>
    <p className="review-page-eyebrow">{tr(copy.eyebrow)}</p>
    <h1>{tr(copy.title)}{state.data?.orderCode ? <span> · {state.data.orderCode}</span> : null}</h1>
    {state.loading && <p className="review-page-muted" role="status">{tr("Đang tải đơn hàng…")}</p>}
    {state.error && <div className="review-page-note is-error" role="alert"><p>{state.error === copy.invalid ? tr(copy.invalid) : state.error}</p><Link to="/">{tr("Về trang chủ")}</Link></div>}
    {state.sent && <div className="review-page-note" role="status"><p>{tr(copy.thanks)}</p><Link to="/">{tr("Tiếp tục mua sắm")}</Link></div>}
    {state.data && !state.sent && <form onSubmit={submit} noValidate>
      <p className="review-page-intro">{tr(copy.intro)}</p>
      <ul className="review-page-items">
        {state.data.items.map((item) => {
          const draft = drafts[item.productId] || { rating: 0, text: "" };
          const locked = !editable(item);
          const update = (patch) => setDrafts((value) => ({ ...value, [item.productId]: { ...draft, ...patch } }));
          return <li key={item.productId} className="review-page-item">
            <div className="review-page-product">
              {item.image ? <img src={item.image} alt="" width="72" height="72" loading="lazy" /> : <span className="review-page-thumb" aria-hidden="true" />}
              <div><strong>{item.name}</strong>{item.variantLabel && <small>{item.variantLabel}</small>}</div>
            </div>
            {locked ? <p className="review-page-muted">{item.review.status === "approved" ? tr("Đánh giá đã được duyệt và đang hiển thị. Cảm ơn bạn!") : tr("Đánh giá đã được ghi nhận.")}</p> : <>
              <Stars value={draft.rating} name={`stars-${item.productId}`} disabled={sending} onChange={(rating) => update({ rating })} />
              <label className="sr-only" htmlFor={`review-${item.productId}`}>{tr("Nhận xét cho")} {item.name}</label>
              <textarea id={`review-${item.productId}`} rows={4} maxLength={1500} value={draft.text} disabled={sending} placeholder={tr(copy.textPlaceholder)} onChange={(event) => update({ text: event.target.value })} />
              {item.review?.status === "pending" && <small className="review-page-muted">{tr("Đang chờ duyệt — bạn vẫn có thể sửa trước khi ORORA duyệt.")}</small>}
            </>}
          </li>;
        })}
      </ul>
      {state.data.items.some(editable) && <>
        <label className="review-page-name">{tr(copy.nameLabel)}
          <input value={displayName} maxLength={40} disabled={sending} onChange={(event) => setDisplayName(event.target.value)} />
        </label>
        {message && <p className={`review-page-message${message.error ? " is-error" : ""}`} role={message.error ? "alert" : "status"}>{message.text}</p>}
        <button type="submit" className="review-page-submit" disabled={sending} aria-busy={sending}>{sending ? tr("Đang gửi…") : tr(copy.submit)}</button>
      </>}
    </form>}
  </section>;
}
