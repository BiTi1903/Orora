import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import useHomeContent from "../hooks/useHomeContent";
import { reviewPageCopy, REVIEW_PAGE_COPY } from "../lib/review-copy";
import { useStorefrontTranslate } from "../lib/i18n";
import "../styles/review-page.css";

function Stars({ value, onChange, name, disabled, copy, tr }) {
  const label = (star) => tr(copy[`star${star}`]);
  return <div className="review-stars-input" role="radiogroup" aria-label={tr("Số sao")}>
    {[1, 2, 3, 4, 5].map((star) => <label key={star} className={star <= value ? "is-on" : ""}>
      <input type="radio" name={name} value={star} checked={value === star} disabled={disabled} onChange={() => onChange(star)} />
      <span aria-hidden="true">★</span><span className="sr-only">{tr("{{count}} sao").replace("{{count}}",star)} · {label(star)}</span>
    </label>)}
    <small aria-live="polite">{value ? label(value) : tr(copy.chooseStars)}</small>
  </div>;
}

export default function ReviewPage() {
  const home = useHomeContent();
  const tr = useStorefrontTranslate();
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
      .then(async (response) => { const data = await response.json().catch(() => ({})); if (!response.ok) throw Object.assign(new Error(data.message || ""), { fallback: !data.message || data.message === REVIEW_PAGE_COPY.invalid }); return data; })
      .then((data) => {
        if (!active) return;
        setState({ loading: false, data });
        setDisplayName(data.displayName || "");
        setDrafts(Object.fromEntries(data.items.map((item) => [item.productId, { rating: item.review?.rating || 0, text: item.review?.text || "" }])));
      })
      .catch((error) => { if (active) setState({ loading: false, error: error.fallback || !error.message ? true : error.message }); });
    return () => { active = false; };
    // Chỉ tải lại khi đổi link; nội dung admin cập nhật sau không được xóa phần khách đang viết.
  }, [o, t]);

  const editable = (item) => !item.review || item.review.status === "pending";
  const submit = async (event) => {
    event.preventDefault();
    const items = state.data.items.filter(editable);
    const reviews = items.map((item) => ({ productId: item.productId, ...drafts[item.productId] })).filter((item) => item.rating || item.text.trim());
    if (!reviews.length) return setMessage({ error: true, text: tr(copy.errorEmpty) });
    if (reviews.some((item) => !item.rating)) return setMessage({ error: true, text: tr(copy.errorStars) });
    if (reviews.some((item) => item.text.trim().length < 10)) return setMessage({ error: true, text: tr(copy.errorShort) });
    setSending(true); setMessage(null);
    try {
      const response = await fetch("/api/storefront/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ o, t, displayName, reviews }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || tr(copy.errorSend));
      setState((value) => ({ ...value, sent: true }));
    } catch (error) { setMessage({ error: true, text: error.message }); }
    finally { setSending(false); }
  };

  return <section className="review-page" aria-busy={state.loading}>
    <p className="review-page-eyebrow">{tr(copy.eyebrow)}</p>
    <h1>{tr(copy.title)}{state.data?.orderCode ? <span> · {state.data.orderCode}</span> : null}</h1>
    {state.loading && <p className="review-page-muted" role="status">{tr(copy.loading)}</p>}
    {state.error && <div className="review-page-note is-error" role="alert"><p>{tr(state.error === true ? copy.invalid : state.error)}</p><Link to="/">{tr(copy.homeLink)}</Link></div>}
    {state.sent && <div className="review-page-note" role="status"><p>{tr(copy.thanks)}</p><Link to="/">{tr(copy.continueLink)}</Link></div>}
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
            {locked ? <p className="review-page-muted">{item.review.status === "approved" ? tr(copy.approvedNote) : tr(copy.lockedNote)}</p> : <>
              <Stars value={draft.rating} name={`stars-${item.productId}`} disabled={sending} copy={copy} tr={tr} onChange={(rating) => update({ rating })} />
              <label className="sr-only" htmlFor={`review-${item.productId}`}>{tr("Nhận xét cho")} {item.name}</label>
              <textarea id={`review-${item.productId}`} rows={4} maxLength={1500} value={draft.text} disabled={sending} placeholder={tr(copy.textPlaceholder)} onChange={(event) => update({ text: event.target.value })} />
              {item.review?.status === "pending" && <small className="review-page-muted">{tr(copy.pendingNote)}</small>}
            </>}
          </li>;
        })}
      </ul>
      {state.data.items.some(editable) && <>
        <label className="review-page-name">{tr(copy.nameLabel)}
          <input value={displayName} maxLength={40} disabled={sending} onChange={(event) => setDisplayName(event.target.value)} />
        </label>
        {message && <p className={`review-page-message${message.error ? " is-error" : ""}`} role={message.error ? "alert" : "status"}>{tr(message.text)}</p>}
        <button type="submit" className="review-page-submit" disabled={sending} aria-busy={sending}>{sending ? tr(copy.sending) : tr(copy.submit)}</button>
      </>}
    </form>}
  </section>;
}
