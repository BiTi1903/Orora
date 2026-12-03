import {translatePhrase, useLocale} from "../lib/i18n";
import {DEFAULT_RETURN_POLICY} from "../lib/return-policy";
import {shippingPolicy,shippingOffer,policyDescription,policyUsesShippingText} from "../lib/shipping";
import { Link } from "react-router-dom";
import { sectionIsEnabled } from "../lib/page-sections";
import useHomeContent from "../hooks/useHomeContent";
import { footerCopy } from "../lib/footer-copy";
import { policyCopy, policyFrameStyle, policyTextStyle } from "../lib/policy-page";
import "../styles/order-tracking.css";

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

  return (
    <section className="policy-page" style={policyFrameStyle(custom)}>
      {!preview && <Link to="/" className="order-tracking-back">{tr("← Về trang chủ")}</Link>}
      <header className="policy-header">
        {copy.eyebrow.trim() && <p {...mark("polEyebrow","product-eyebrow")} style={ts("eyebrow")}>{tr(copy.eyebrow)}</p>}
        <h1 {...mark("polHeading","page-heading")} style={ts("heading")}>{tr(copy.heading)}</h1>
        {copy.lead.trim() && <p {...mark("polLead","policy-lead")} style={{whiteSpace:"pre-line",...ts("lead")}}>{tr(copy.lead)}</p>}
      </header>

      <div className="policy-cards">
        {items.some((item) => item.kind !== "returns") && (
          <section {...mark("polFrame","policy-card")} aria-labelledby="policy-commitments">
            <h2 id="policy-commitments" {...mark("polCommitmentsHeading")} style={h2}>{tr(copy.commitmentsHeading)}</h2>
            <ul className="policy-list" style={body}>
              {items.filter((item) => item.kind !== "returns").map((item, index) => (
                <li key={item.id || index} {...mark(`polItem-${item.id || index}`)}>
                  {item.title && <strong>{item.title}: </strong>}
                  <span>{policyDescription(item,home.shippingSettings)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section id="doi-tra" {...mark("polFrame","policy-card")} aria-labelledby="policy-return">
          <h2 id="policy-return" {...mark("polReturnsHeading")} style={h2}>{tr(copy.returnsHeading)}</h2>
          <p {...mark("polReturnsText")} style={{ whiteSpace: "pre-line", ...body }}>{returnsText}</p>
        </section>

        <section id="thanh-toan" {...mark("polFrame","policy-card")} aria-labelledby="policy-payment">
          <h2 id="policy-payment" {...mark("polPaymentHeading")} style={h2}>{tr(copy.paymentHeading)}</h2>
          {paymentText ? (
            <p {...mark("polPaymentText")} style={{ whiteSpace: "pre-line", ...body }}>{paymentText}</p>
          ) : (
            <p {...mark("polPaymentText")} style={body}>
              {!preview && sectionIsEnabled(home, "ordertracking") ? (
                <>Mỗi đơn hàng trên website đều được cấp mã đơn riêng để tra cứu tại trang <Link to="/tra-cuu-don-hang">{tr("Tra cứu đơn hàng")}</Link>. </>
              ) : (
                <>Mỗi đơn hàng trên website đều được cấp mã đơn riêng để ORORA xác nhận và hỗ trợ nhanh. </>
              )}
              {tr(shippingPolicy(home.shippingSettings?.enabled))}
            </p>
          )}
          {!paymentText && shippingOffer(home.shippingSettings) && <p style={body}>{shippingOffer(home.shippingSettings)}</p>}
        </section>

        <section id="bao-mat" {...mark("polFrame","policy-card")} aria-labelledby="policy-privacy">
          <h2 id="policy-privacy" {...mark("polPrivacyHeading")} style={h2}>{tr(copy.privacyHeading)}</h2>
          <p {...mark("polPrivacyText")} style={{ whiteSpace: "pre-line", ...body }}>{privacyText}</p>
          {copy.qrNote.trim() && <p {...mark("polQrNote")} style={body}>{tr(copy.qrNote)}</p>}
        </section>

        <section {...mark("polContactFrame","policy-card policy-contact-card")} aria-labelledby="policy-contact">
          <h2 id="policy-contact" {...mark("polContactHeading")} style={h2}>{tr(copy.contactHeading)}</h2>
          <p style={body}>
            {[
              footer.footerPhone && `Điện thoại / Zalo: ${footer.footerPhone}`,
              footer.footerEmail && `Email: ${footer.footerEmail}`,
              footer.footerAddress && `Địa chỉ: ${footer.footerAddress}`,
            ].filter(Boolean).join(" · ") || "Email: sales@ororavn.com"}
          </p>
        </section>
      </div>
    </section>
  );
}
