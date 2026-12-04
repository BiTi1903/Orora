import {useFormFeedback} from "./useFormFeedback";
import {reviewCardStyle} from '../lib/review-card-style';
import {cdnSrc} from "../lib/image-cdn";
import { useEffect, useRef, useState } from "react";
import "../styles/extras.css";
import useHomeContent from "../hooks/useHomeContent";
import { toCss } from "../lib/typography";
import { useLocale, translatePhrase } from "../lib/i18n";

/* ---------- Hook: hiện dần khi cuộn tới ---------- */

function useInView(threshold = 0.2) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold }
    );

    io.observe(el);

    return () => io.disconnect();
  }, [threshold]);

  return [ref, seen];
}

export function Reveal({
  children,
  delay = 0,
  className = "",
  style,
}) {
  const [ref, seen] = useInView();

  return (
    <div
      ref={ref}
      className={`reveal ${seen ? "in" : ""} ${className}`}
      style={{ ...style, transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* ---------- Số đếm tăng dần ---------- */

export function Sparkles() {
  const dots = Array.from(
    { length: 14 },
    (_, i) => ({
      left: `${(i * 37) % 100}%`,
      top: `${(i * 53) % 90}%`,
      size: 6 + ((i * 7) % 12),
      delay: `${(i % 7) * 0.6}s`,
      dur: `${4 + (i % 5)}s`,
    })
  );

  return (
    <div
      className="sparkles"
      aria-hidden="true"
    >
      {dots.map((d, i) => (
        <i
          key={i}
          style={{
            left: d.left,
            top: d.top,
            width: d.size,
            height: d.size,
            animationDelay: d.delay,
            animationDuration: d.dur,
          }}
        />
      ))}
    </div>
  );
}

/* ---------- Dải chữ chạy ---------- */

export function Marquee() {
  const c = useHomeContent();

  const words = Array.isArray(c.marqueeWords) ? c.marqueeWords : [];

  const ms = c.marqueeStyles || {};
  const textStyle = toCss(ms.text);
  const starStyle = toCss(ms.star);
  const bg = ms.background || ms.band?.color;
  const bandStyle = bg ? { background: bg } : undefined;

  if ((c.loading && !c.shellReady) || !words.length) return null;

  const row = words.map((w, i) => (
    <span key={`${w}-${i}`} style={textStyle}>
      {w}
      <b style={starStyle}>✦</b>
    </span>
  ));

  return (
    <div
      className="marquee"
      style={bandStyle}
      aria-hidden="true"
    >
      <div className="marquee-track">
        {row}
        {row}
        {row}
        {row}
      </div>
    </div>
  );
}

/* ---------- Lý do chọn / Nâng cấp bản thân ---------- */

export function Features({
  preview = false,
  previewData = null,
  selectedElement = "",
  onSelect,
}) {
  const live = useHomeContent();
  const c = preview && previewData ? previewData : live || {};

  const features = c.features?.length ? c.features : [];
  const fs = c.featuresStyles || {};
  const css = (key) => toCss(fs[key], { responsive: true });

  const select = (key) => (e) => {
    if (!preview || !onSelect) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect(key);
  };

  const selectedClass = (key) =>
    preview && selectedElement === key ? "builder-selected" : "";

  const LabelWrap = preview ? "div" : Reveal;
  const TitleWrap = preview ? "div" : Reveal;

  const sectionStyle = {
    ...(fs.section?.background ? { background: fs.section.background } : {}),
    ...(fs.section?.paddingTop !== "" && fs.section?.paddingTop != null ? { paddingTop: `${Number(fs.section.paddingTop)}px` } : {}),
    ...(fs.section?.paddingBottom !== "" && fs.section?.paddingBottom != null ? { paddingBottom: `${Number(fs.section.paddingBottom)}px` } : {}),
  };

  return (
    <section
      className={`ex-section ${preview ? "ex-section--preview" : ""}`}
      id={preview ? undefined : "why"}
      style={Object.keys(sectionStyle).length ? sectionStyle : undefined}
    >
      <LabelWrap>
        <p
          className={`ex-label ${selectedClass("featLabel")}`}
          data-builder-key={preview ? "featLabel" : undefined}
          onClick={select("featLabel")}
          style={css("label")}
        >
          {c.featuresLabel}
        </p>
      </LabelWrap>

      <TitleWrap delay={80}>
        <h2
          className={`ex-title ${selectedClass("featTitle")}`}
          data-builder-key={preview ? "featTitle" : undefined}
          onClick={select("featTitle")}
          style={css("title")}
        >
          {c.featuresTitle}
        </h2>
      </TitleWrap>

      <div className="feature-grid">
        {features.map((f, i) => {
          const cardKey = `featCard-${i}`;
          const card = (
            <article
              className={`feature-card ${selectedClass(cardKey)}`}
              style={reviewCardStyle(fs.card)}
              data-builder-key={preview ? cardKey : undefined}
              onClick={select(cardKey)}
            >
              <div
                className="feature-icon"
                style={css("icon")}
              >
                {f.icon}
              </div>

              <h3 style={css("cardTitle")}>{f.title}</h3>
              <p style={css("cardText")}>{f.text}</p>
            </article>
          );

          if (preview) {
            return <div key={`${f.title}-${i}`}>{card}</div>;
          }

          return (
            <Reveal key={`${f.title}-${i}`} delay={i * 110}>
              {card}
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

export function Testimonials({
  preview = false,
  previewData = null,
  selectedElement = "",
  onSelect,
}) {
  const live = useHomeContent();
  const c = preview && previewData ? previewData : live || {};

  const reviews = c.reviews?.length ? c.reviews : [];
  const ts = c.testimonialsStyles || {};

  const select = (key) => (e) => {
    if (!preview || !onSelect) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect(key);
  };

  const selectedClass = (key) =>
    preview && selectedElement === key ? "builder-selected" : "";

  const LabelWrap = preview ? "div" : Reveal;
  const TitleWrap = preview ? "div" : Reveal;
  const css = (key) => toCss(ts[key], { responsive: true });

  const sectionStyle = {
    "--reviews-blush": ts.section?.background,
    ...(ts.section?.background ? { background: ts.section.background } : {}),
    ...(ts.section?.paddingTop !== "" && ts.section?.paddingTop != null ? { paddingTop: `${Number(ts.section.paddingTop)}px` } : {}),
    ...(ts.section?.paddingBottom !== "" && ts.section?.paddingBottom != null ? { paddingBottom: `${Number(ts.section.paddingBottom)}px` } : {}),
  };

  return (
    <section
      style={sectionStyle}
      className={`ex-section home-testimonials ${preview ? "ex-section--preview" : ""}`}
    >
      <LabelWrap>
        <p
          className={`ex-label ${selectedClass("revLabel")}`}
          data-builder-key={preview ? "revLabel" : undefined}
          onClick={select("revLabel")}
          style={css("label")}
        >
          {c.testimonialsLabel}
        </p>
      </LabelWrap>

      <TitleWrap delay={80}>
        <h2 className="ex-title">
          <span
            className={selectedClass("revTitle")}
            data-builder-key={preview ? "revTitle" : undefined}
            onClick={select("revTitle")}
            style={css("title")}
          >
            {c.testimonialsTitle}
          </span>{" "}
          <em
            className={selectedClass("revHighlight")}
            data-builder-key={preview ? "revHighlight" : undefined}
            onClick={select("revHighlight")}
            style={css("highlight")}
          >
            {c.testimonialsHighlight}
          </em>{" "}
          <span
            className={selectedClass("revTitleEnd")}
            data-builder-key={preview ? "revTitleEnd" : undefined}
            onClick={select("revTitleEnd")}
            style={css("titleEnd")}
          >
            {c.testimonialsTitleEnd}
          </span>
        </h2>
      </TitleWrap>

      <div className="review-grid">
        {reviews.map((r, i) => {
          const cardKey = `revCard-${i}`;
          const card = (
            <blockquote
              className={`review ${selectedClass(cardKey)}`}
              style={reviewCardStyle(ts.card)}
              data-builder-key={preview ? cardKey : undefined}
              onClick={select(cardKey)}
            >
              <div className="stars" role="img" aria-label="5 trên 5 sao">★★★★★</div>

              <p style={css("reviewText")}>“{r.text}”</p>

              <div className="review-author">
                {r.image ? (
                  <img
                    className="review-avatar"
                    src={cdnSrc(r.image,{w:96,q:"auto:good"})}
                    loading="lazy" decoding="async" width="40" height="40"
                    alt={r.name || "Khách hàng"}
                  />
                ) : (
                  <span className="review-avatar review-avatar--placeholder">
                    {(r.name || "?").charAt(0).toUpperCase()}
                  </span>
                )}
                <cite style={css("reviewName")}>{r.name}</cite>
              </div>
            </blockquote>
          );

          if (preview) {
            return <div key={`${r.name}-${i}`}>{card}</div>;
          }

          return (
            <Reveal key={`${r.name}-${i}`} delay={i * 110}>
              {card}
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- Đăng ký nhận tin ---------- */

export function Newsletter({
  preview = false,
  previewData = null,
  selectedElement = "",
  onSelect,
}) {
  const locale = useLocale();
  const live = useHomeContent();
  const c = preview && previewData ? previewData : live || {};
  const styles = c.newsletterStyles || {};
  const [submission, setSubmission] = useState({ busy: false, ok: false, message: "" });
  const feedback = useFormFeedback("newsletterConsent");
  const busyLabel = locale !== "vi" ? translatePhrase("Đang đăng ký…", locale) : "Đang đăng ký…";

  const subscribe = async (event) => {
    event.preventDefault();
    if (preview || submission.busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setSubmission({ busy: true, ok: false, message: "" });
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),15000);
    try {
      const response = await fetch("/api/subscribe", {
        signal:controller.signal,
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fields.get("email"), consent: fields.get("consent") === "on" }),
      });
      const result = await response.json();
      setSubmission({ busy: false, ok: response.ok, message: result.message || "Chưa thực hiện được. Vui lòng thử lại." });
      if (response.ok) form.reset();
    } catch {
      setSubmission({ busy: false, ok: false, message: "Chưa nhận được phản hồi. Vui lòng thử lại." });
    } finally {clearTimeout(timeout);}
  };

  const select = (key) => (e) => {
    if (!preview || !onSelect) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect(key);
  };

  const selectedClass = (key) =>
    preview && selectedElement === key ? "builder-selected" : "";

  const css = (key) => ({ ...toCss(styles[key], { responsive: true }), ...(styles[key]?.background ? { background: styles[key].background } : {}), ...(styles[key]?.borderColor ? { borderColor: styles[key].borderColor } : {}), ...(styles[key]?.borderRadius != null && styles[key].borderRadius !== "" ? { borderRadius: `${Number(styles[key].borderRadius)}px` } : {}) });

  const Content = (
    <>
      <div className="newsletter-inner">
        <h2 className="ex-title newsletter-title">
          <span
            className={selectedClass("nlTitle")}
            data-builder-key={preview ? "nlTitle" : undefined}
            onClick={select("nlTitle")}
            style={css("title")}
          >
            {c.newsletterTitle}{" "}
          </span>
          <em
            className={selectedClass("nlHighlight")}
            data-builder-key={preview ? "nlHighlight" : undefined}
            onClick={select("nlHighlight")}
            style={css("highlight")}
          >
            {c.newsletterHighlight}
          </em>
        </h2>

        <p
          className={`newsletter-p ${selectedClass("nlText")}`}
          data-builder-key={preview ? "nlText" : undefined}
          onClick={select("nlText")}
          style={css("text")}
        >
          {c.newsletterText}
        </p>

        <form
          className="news-form"
          aria-busy={!preview && submission.busy}
          onInvalid={feedback.onInvalid}
          onChange={feedback.onChange}
          onSubmit={subscribe}
        >
          <div className="news-form-row">
            <input
              type="email"
              name="email"
              autoComplete="email"
              maxLength={254}
              required={!preview}
              placeholder={c.newsletterPlaceholder || "Email của bạn"}
              aria-label="Email"
              className={selectedClass("nlPlaceholder")}
              data-builder-key={preview ? "nlPlaceholder" : undefined}
              onClick={select("nlPlaceholder")}
              style={css("input")}
              readOnly={preview}
            />
            <button
              type="submit"
              disabled={!preview && submission.busy}
              aria-busy={!preview && submission.busy}
              className={selectedClass("nlButton")}
              data-builder-key={preview ? "nlButton" : undefined}
              onClick={select("nlButton")}
              style={css("button")}
            >
              {submission.busy ? busyLabel : c.newsletterButton || "Đăng ký"}
            </button>
          </div>

          {feedback.note("email")}
          <label
            className={`newsletter-consent ${selectedClass("nlConsent")}`}
            data-builder-key={preview ? "nlConsent" : undefined}
            onClick={select("nlConsent")}
            style={css("consent")}
          >
            <input type="checkbox" name="consent" required={!preview} disabled={preview} />
            <span>{c.newsletterConsent ?? "Tôi đồng ý nhận email về sản phẩm và ưu đãi từ ORORA. Có thể hủy đăng ký bất cứ lúc nào."}</span>
          </label>
          {feedback.note("newsletterConsent")}
        </form>
        {!preview && submission.message && (
          <p role="status" className={`newsletter-result ${submission.ok ? "success" : "error"}`}>{submission.message}</p>
        )}
      </div>
    </>
  );

  return (
    <section
      id={preview ? undefined : "newsletter"}
      className={`newsletter ${preview ? "newsletter--preview" : ""}`}
      style={{
        ...(styles.frame?.background ? { background: styles.frame.background } : {}),
        ...(styles.frame?.borderColor ? { borderColor: styles.frame.borderColor } : {}),
        ...(styles.frame?.radius != null && styles.frame.radius !== "" ? { borderRadius: `${Number(styles.frame.radius)}px` } : {}),
      }}
    >
      {preview ? Content : <Reveal>{Content}</Reveal>}
    </section>
  );
}