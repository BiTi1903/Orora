import {translatePhrase, useLocale} from "../lib/i18n";
import {DEFAULT_RETURN_POLICY} from "../lib/return-policy";
import {shippingPolicy,shippingOffer,policyDescription,policyUsesShippingText} from "../lib/shipping";
import { Link } from "react-router-dom";
import { sectionIsEnabled } from "../lib/page-sections";
import useHomeContent from "../hooks/useHomeContent";
import { footerCopy } from "../lib/footer-copy";
import { policyCopy, policyFrameStyle, policyTextStyle } from "../lib/policy-page";
import { useEffect, useState } from "react";
import "../styles/order-tracking.css";

const POLICY_ICON_PATHS = {
  shield: "M12 3l7 3v5.5c0 4.4-3 8.1-7 9.5-4-1.4-7-5.1-7-9.5V6l7-3zM8.8 12.2l2.2 2.2 4.4-4.6",
  return: "M4 9h11a5 5 0 0 1 0 10H9M4 9l4-4M4 9l4 4",
  truck: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7.5 18.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0M18.5 18.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 15v2",
  chat: "M5 5h14v10H9l-4 4zM9 9.5h6M9 12h4",
  phone: "M6.6 3.5h2.6l1.3 4-1.9 1.3a10.5 10.5 0 0 0 6.6 6.6l1.3-1.9 4 1.3v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z",
  mail: "M4 6h16v12H4zM4.5 6.5l7.5 6 7.5-6",
  pin: "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0",
};
function PolicyIcon({ name, small = false }) {
  const size = small ? 16 : 20;
  return <span className={`policy-icon${small ? " is-small" : ""}`} aria-hidden="true"><svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={POLICY_ICON_PATHS[name]} /></svg></span>;
}

export default function PolicyPage({preview, selectedElement, onSelect} = {}) {
  const locale = useLocale();
  const tr = (text) => translatePhrase(text, preview ? "vi" : locale);
  const saved = useHomeContent();
  const home = preview ? {...saved,...preview} : saved;
  const footer = footerCopy(home || {});
  const items = Array.isArray(home?.productPolicies)
    ? home.productPolicies.filter((item) => item && item.enabled !== false && typeof item.title==="string" && item.title.trim() && ((typeof item.content==="string" && item.content.trim()) || policyUsesShippingText(item)))
    : [];

  const returns = items.filter((item) => item.kind === "returns");
  const [activeId, setActiveId] = useState("");
  // Mục lục tự sáng theo phần khách đang đọc (chỉ trang thật, không chạy trong Admin xem trước).
  useEffect(() => {
    if (preview || typeof IntersectionObserver === "undefined") return undefined;
    const nodes = [...document.querySelectorAll(".policy-cards > section[id]")];
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActiveId(visible.target.id);
    }, { rootMargin: "-20% 0px -65% 0px" });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [preview, items.length]);
  const custom = home?.policyPageContent || {};
  const copy = policyCopy(custom);
  const ts = (key) => policyTextStyle(custom, key);
  // Xem trước trong Admin: bấm vào chữ/khung để mở đúng ô chỉnh.
  const mark = (key, base = "") => preview && onSelect ? {
    "data-builder-key": key,
    className: `${base}${selectedElement === key ? " builder-selected" : ""}`.trim() || undefined,
    onClick: (event) => { event.preventDefault(); event.stopPropagation(); onSelect(key); },
  } : (base ? { className: base } : {});
  const h2 = ts("cardHeading");
  const body = ts("body");
  const returnsText = typeof custom.returnsText === "string" && custom.returnsText.trim()
    ? custom.returnsText.trim()
    : (returns.length ? returns.map((item) => item.content).join(" ") : DEFAULT_RETURN_POLICY);
  const paymentText = typeof custom.paymentText === "string" && custom.paymentText.trim()
    ? custom.paymentText.trim()
    : "";
  const privacyText = typeof custom.privacyText === "string" && custom.privacyText.trim()
    ? custom.privacyText.trim()
    : "Thông tin họ tên, số điện thoại, email và địa chỉ nhận hàng của quý khách chỉ được ORORA sử dụng để xác nhận đơn, gửi thông báo trạng thái đơn hàng, giao nhận và hỗ trợ sau bán hàng. ORORA không chia sẻ thông tin cá nhân cho bên thứ ba ngoài đơn vị vận chuyển phục vụ chính đơn hàng của quý khách.";

  const contactRows = [
    footer.footerPhone && { key: "phone", icon: "phone", label: tr("Điện thoại / Zalo"), value: footer.footerPhone, href: `tel:${String(footer.footerPhone).replace(/[^\d+]/g, "")}` },
    footer.footerEmail && { key: "email", icon: "mail", label: "Email", value: footer.footerEmail, href: `mailto:${footer.footerEmail}` },
    footer.footerAddress && { key: "address", icon: "pin", label: tr("Địa chỉ"), value: footer.footerAddress },
  ].filter(Boolean);
  if (!contactRows.length) contactRows.push({ key: "email", icon: "mail", label: "Email", value: "sales@ororavn.com", href: "mailto:sales@ororavn.com" });
  const commitments = items.filter((item) => item.kind !== "returns");
  const sections = [
    commitments.length && { id: "cam-ket", icon: "shield", heading: copy.commitmentsHeading },
    { id: "doi-tra", icon: "return", heading: copy.returnsHeading },
    { id: "thanh-toan", icon: "truck", heading: copy.paymentHeading },
    { id: "bao-mat", icon: "lock", heading: copy.privacyHeading },
    { id: "lien-he", icon: "chat", heading: copy.contactHeading },
  ].filter(Boolean);
  const showToc = copy.tocLabel.trim() !== "";
  const paragraphs = (text) => String(text || "").split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const head = (id, key, heading, icon) => (
    <div className="policy-card-head">
      <PolicyIcon name={icon} />
      <h2 id={id} {...mark(key)} style={h2}>{tr(heading)}</h2>
    </div>
  );

  return (
    <section className="policy-page" style={policyFrameStyle(custom)}>
      {!preview && <Link to="/" className="order-tracking-back policy-back">{tr("← Về trang chủ")}</Link>}
      <header {...mark("polFrame", "policy-header")}>
        {copy.eyebrow.trim() && <p {...mark("polEyebrow","policy-eyebrow")} style={ts("eyebrow")}>{tr(copy.eyebrow)}</p>}
        <h1 {...mark("polHeading","policy-title")} style={ts("heading")}>{tr(copy.heading)}</h1>
        {copy.lead.trim() && <p {...mark("polLead","policy-lead")} style={{whiteSpace:"pre-line",...ts("lead")}}>{tr(copy.lead)}</p>}
      </header>

      <div className={`policy-layout${showToc ? "" : " is-single"}`}>
        {showToc && (
          <nav className="policy-toc" aria-label={tr(copy.tocLabel)}>
            <p {...mark("polTocLabel", "policy-toc-label")}>{tr(copy.tocLabel)}</p>
            <ol>
              {sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className={activeId === section.id ? "is-active" : undefined} aria-current={activeId === section.id ? "true" : undefined}
                    onClick={(event) => { if (preview) { event.preventDefault(); return; } const target = document.getElementById(section.id); if (!target) return; event.preventDefault(); target.scrollIntoView({ behavior: "smooth", block: "start" }); window.history.replaceState(window.history.state, "", `#${section.id}`); setActiveId(section.id); }}>
                    <PolicyIcon name={section.icon} small />
                    <span>{tr(section.heading)}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <div className="policy-cards">
          {commitments.length > 0 && (
            <section id="cam-ket" {...mark("polFrame","policy-card")} aria-labelledby="policy-commitments">
              {head("policy-commitments", "polCommitmentsHeading", copy.commitmentsHeading, "shield")}
              <ul className="policy-list" style={body}>
                {commitments.map((item, index) => (
                  <li key={item.id || index} {...mark(`polItem-${item.id || index}`)}>
                    <span className="policy-check" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.2 4.2L19 7"/></svg></span>
                    <span>{item.title && <strong>{item.title}: </strong>}<span>{policyDescription(item,home.shippingSettings)}</span></span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section id="doi-tra" {...mark("polFrame","policy-card")} aria-labelledby="policy-return">
            {head("policy-return", "polReturnsHeading", copy.returnsHeading, "return")}
            <div className="policy-body" {...mark("polReturnsText")} style={body}>{paragraphs(returnsText).map((line, index) => <p key={index}>{line}</p>)}</div>
          </section>

          <section id="thanh-toan" {...mark("polFrame","policy-card")} aria-labelledby="policy-payment">
            {head("policy-payment", "polPaymentHeading", copy.paymentHeading, "truck")}
            <div className="policy-body" style={body}>
              {paymentText ? (
                <div {...mark("polPaymentText")}>{paragraphs(paymentText).map((line, index) => <p key={index}>{line}</p>)}</div>
              ) : (
                <p {...mark("polPaymentText")}>
                  {!preview && sectionIsEnabled(home, "ordertracking") ? (
                    <>Mỗi đơn hàng trên website đều được cấp mã đơn riêng để tra cứu tại trang <Link to="/tra-cuu-don-hang">{tr("Tra cứu đơn hàng")}</Link>. </>
                  ) : (
                    <>Mỗi đơn hàng trên website đều được cấp mã đơn riêng để ORORA xác nhận và hỗ trợ nhanh. </>
                  )}
                  {tr(shippingPolicy(home.shippingSettings?.enabled))}
                </p>
              )}
              {!paymentText && shippingOffer(home.shippingSettings) && <p className="policy-highlight">{shippingOffer(home.shippingSettings)}</p>}
            </div>
          </section>

          <section id="bao-mat" {...mark("polFrame","policy-card")} aria-labelledby="policy-privacy">
            {head("policy-privacy", "polPrivacyHeading", copy.privacyHeading, "lock")}
            <div className="policy-body" style={body}>
              <div {...mark("polPrivacyText")}>{paragraphs(privacyText).map((line, index) => <p key={index}>{line}</p>)}</div>
              {copy.qrNote.trim() && <p {...mark("polQrNote", "policy-note")}>{tr(copy.qrNote)}</p>}
            </div>
          </section>

          <section id="lien-he" {...mark("polContactFrame","policy-card policy-contact-card")} aria-labelledby="policy-contact">
            {head("policy-contact", "polContactHeading", copy.contactHeading, "chat")}
            <ul className="policy-contact-list" style={body}>
              {contactRows.map((row) => (
                <li key={row.key}>
                  <PolicyIcon name={row.icon} small />
                  <span><small>{row.label}</small>{row.href && !preview ? <a href={row.href}>{row.value}</a> : <strong>{row.value}</strong>}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </section>
  );
}
