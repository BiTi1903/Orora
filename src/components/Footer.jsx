import { sectionIsEnabled } from "../lib/page-sections";
import {companyLabel} from "../lib/company";
import { Link } from "react-router-dom";
import {footerCopy} from "../lib/footer-copy";
import { contactLinks } from "../lib/contact";
import useHomeContent from "../hooks/useHomeContent";
import { toCss } from "../lib/typography";
import { builderSelection } from "../lib/builder-selection";

// Biểu tượng mạng xã hội (logo) và liên hệ ở chân trang. Màu, cỡ, bật/tắt chỉnh trong Admin › Chân trang.
const FOOTER_ICONS = {
  instagram: { stroke: ["M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3z", "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z", "M17.5 6.6v.01"] },
  facebook: { fill: "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" },
  tiktok: { fill: "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" },
  youtube: { fill: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" },
  zalo: { stroke: ["M5.5 4h13A2.5 2.5 0 0 1 21 6.5v8a2.5 2.5 0 0 1-2.5 2.5H12l-4.5 3.5V17h-2A2.5 2.5 0 0 1 3 14.5v-8A2.5 2.5 0 0 1 5.5 4z", "M8.5 8.5h6l-6 5h6"] },
  phone: { stroke: ["M6.6 3.5h2.6l1.3 4-1.9 1.3a10.5 10.5 0 0 0 6.6 6.6l1.3-1.9 4 1.3v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"] },
  email: { stroke: ["M4 5.5h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z", "M3.5 6.5l8.5 6.5 8.5-6.5"] },
  address: { stroke: ["M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z", "M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z"] },
};
function FooterIcon({ name }) {
  const icon = FOOTER_ICONS[name];
  if (!icon) return null;
  return (
    <span className="footer-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill={icon.fill ? "currentColor" : "none"} stroke={icon.fill ? "none" : "currentColor"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {icon.fill ? <path d={icon.fill} /> : icon.stroke.map((d) => <path key={d} d={d} />)}
      </svg>
    </span>
  );
}

function LinkOrSpan({ href, children, className, sel, preview, selectedClass, select, style, external = false }) {
  if (preview || !href || href === "#") {
    return (
      <span
        className={`${className || ""} ${preview ? selectedClass(sel) : ""}`.trim() || undefined}
        data-builder-key={preview ? sel : undefined}
        onClick={preview ? select(sel) : undefined}
        style={style}
      >
        {children}
      </span>
    );
  }
  if (!external && href.startsWith("/")) {
    return (
      <Link to={href} className={className} style={style}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={className} style={style} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
      {children}
    </a>
  );
}

function socialUrl(value) {
  const url = value?.trim();
  return url && !url.startsWith("#") ? url : "";
}

function Footer({
  preview = false,
  previewData = null,
  selectedElement = "",
  onSelect,
}) {
  const home=useHomeContent();

  const data = footerCopy(preview && previewData ? previewData : home || {});
  const { zalo } = contactLinks(data, "", data.productDetailStyles?.contactActions || {});
  const fs = data.footerStyles || {};
  const iconSettings = data.footerIcons || {};
  const iconSize = Math.max(12, Math.min(28, Number(iconSettings.size) || 16));
  const iconVars = { "--footer-icon-color": iconSettings.color || "#181316", "--footer-icon-size": `${iconSize}px` };
  const withIcon = (kind, name, text) => (iconSettings[kind] === false ? text : <><FooterIcon name={name} /><span>{text}</span></>);
  const social = (name, text) => withIcon("social", name, text);
  const contact = (name, text) => withIcon("contact", name, text);
  const css = (key) => toCss(fs[key], { responsive: true });

  const footerLogo = data.footerLogo || "";
  const footerDescription =
    data.footerDescription || "";

  const infoTitle = data.footerInfoTitle || "";
  const aboutText = data.footerAboutText || "";
  const shopText = data.footerShopText || "";
  const termsText = data.footerTermsText || "";
  const privacyText = data.footerPrivacyText || "";

  const contactTitle = data.footerContactTitle || "";
  const phone = data.footerPhone || "";
  const email = data.footerEmail || "";
  const address =
    data.footerAddress || "";

  const socialTitle = data.footerSocialTitle || "";
  const instagram = socialUrl(data.footerInstagram);
  const facebook = socialUrl(data.footerFacebook);
  const tikTok = socialUrl(data.footerTikTok);
  const youtube = socialUrl(data.footerYouTube);

  const copyright =
    data.footerCopyright || "";
  const companyNumber =
    companyLabel(data.footerCompanyNumber);

  const { select, selectedClass } = builderSelection(preview, selectedElement, onSelect);


  const surface = fs.surface || {};
  const footerStyle = {
    ...(surface.background ? { background: surface.background } : {}),
    ...(surface.paddingTop !== "" && surface.paddingTop != null ? { paddingTop: `${Number(surface.paddingTop)}px` } : {}),
    ...(surface.paddingBottom !== "" && surface.paddingBottom != null ? { paddingBottom: `${Number(surface.paddingBottom)}px` } : {}),
  };

  return (
    <footer
      className={`footer ${preview ? "footer--preview" : ""}`}
      id={preview ? undefined : "contact"}
      style={{ ...footerStyle, ...iconVars }}
    >
      <div className="footer-main">
        {/* BRAND */}
        <div className="footer-brand">
          <div
            className={`footer-logo ${selectedClass("ftLogo")}`}
            data-builder-key={preview ? "ftLogo" : undefined}
            onClick={select("ftLogo")}
            style={css("logo")}
          >
            {footerLogo}
          </div>

          <p
            className={selectedClass("ftDesc")}
            data-builder-key={preview ? "ftDesc" : undefined}
            onClick={select("ftDesc")}
            style={css("description")}
          >
            {footerDescription}
          </p>
        </div>

        {/* INFORMATION */}
        <div className="footer-column">
          <h3
            className={selectedClass("ftInfoTitle")}
            data-builder-key={preview ? "ftInfoTitle" : undefined}
            onClick={select("ftInfoTitle")}
            style={css("columnTitle")}
          >
            {infoTitle}
          </h3>

          <LinkOrSpan preview={preview} selectedClass={selectedClass} select={select} style={css("link")} href="/ve-orora" sel="ftAbout">
            {aboutText}
          </LinkOrSpan>
          <LinkOrSpan preview={preview} selectedClass={selectedClass} select={select} style={css("link")} href="/san-pham" sel="ftShop">
            {shopText}
          </LinkOrSpan>
          {(preview || sectionIsEnabled(home,'ordertracking')) && (data.footerTrackingText ?? 'Tra cứu đơn hàng') && <LinkOrSpan preview={preview} selectedClass={selectedClass} select={select} style={css("link")} href="/tra-cuu-don-hang" sel="ftTracking">{data.footerTrackingText ?? 'Tra cứu đơn hàng'}</LinkOrSpan>}
          <LinkOrSpan preview={preview} selectedClass={selectedClass} select={select} style={css("link")} href="/chinh-sach" sel="ftTerms">
            {termsText}
          </LinkOrSpan>
          <LinkOrSpan preview={preview} selectedClass={selectedClass} select={select} style={css("link")} href="/chinh-sach/bao-mat" sel="ftPrivacy">
            {privacyText}
          </LinkOrSpan>
        </div>

        {/* CONTACT */}
        <div className="footer-column">
          <h3
            className={selectedClass("ftContactTitle")}
            data-builder-key={preview ? "ftContactTitle" : undefined}
            onClick={select("ftContactTitle")}
            style={css("columnTitle")}
          >
            {contactTitle}
          </h3>

          {zalo && (data.footerZaloText ?? "Zalo") && <LinkOrSpan preview={preview} selectedClass={selectedClass} select={select} style={css("link")} href={zalo} sel="ftZalo" external>{contact("zalo", data.footerZaloText ?? "Zalo")}</LinkOrSpan>}
          {preview ? (
            <>
              <span
                className={selectedClass("ftPhone")}
                data-builder-key="ftPhone"
                onClick={select("ftPhone")}
                style={css("link")}
              >
                {contact("phone", phone)}
              </span>
              <span
                className={selectedClass("ftEmail")}
                data-builder-key="ftEmail"
                onClick={select("ftEmail")}
                style={css("link")}
              >
                {contact("email", email)}
              </span>
              <p
                className={selectedClass("ftAddress")}
                data-builder-key="ftAddress"
                onClick={select("ftAddress")}
                style={css("link")}
              >
                {contact("address", address)}
              </p>
            </>
          ) : (
            <>
              {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} style={css("link")}>
                {contact("phone", phone)}
              </a>}
              {email && <a href={`mailto:${email}`} style={css("link")}>
                {contact("email", email)}
              </a>}
              {address && <p style={css("link")}>{contact("address", address)}</p>}
            </>
          )}
        </div>

        {/* SOCIAL */}
        <div className="footer-column">
          <h3
            className={selectedClass("ftSocialTitle")}
            data-builder-key={preview ? "ftSocialTitle" : undefined}
            onClick={select("ftSocialTitle")}
            style={css("columnTitle")}
          >
            {socialTitle}
          </h3>

          {preview ? (
            <>
              <span
                className={selectedClass("ftInstagram")}
                data-builder-key="ftInstagram"
                onClick={select("ftInstagram")}
                style={css("link")}
              >
                {social("instagram", "Instagram")}
              </span>
              <span
                className={selectedClass("ftFacebook")}
                data-builder-key="ftFacebook"
                onClick={select("ftFacebook")}
                style={css("link")}
              >
                {social("facebook", "Facebook")}
              </span>
              <span
                className={selectedClass("ftTikTok")}
                data-builder-key="ftTikTok"
                onClick={select("ftTikTok")}
                style={css("link")}
              >
                {social("tiktok", "TikTok")}
              </span>
              <span
                className={selectedClass("ftYouTube")}
                data-builder-key="ftYouTube"
                onClick={select("ftYouTube")}
                style={css("link")}
              >
                {social("youtube", "YouTube")}
              </span>
            </>
          ) : (
            <>
              {instagram && <a
                href={instagram}
                target="_blank"
                rel="noreferrer"
                style={css("link")}
              >
                {social("instagram", "Instagram")}
              </a>}
              {facebook && <a
                href={facebook}
                target="_blank"
                rel="noreferrer"
                style={css("link")}
              >
                {social("facebook", "Facebook")}
              </a>}
              {tikTok && <a
                href={tikTok}
                target="_blank"
                rel="noreferrer"
                style={css("link")}
              >
                {social("tiktok", "TikTok")}
              </a>}
              {youtube && <a
                href={youtube}
                target="_blank"
                rel="noreferrer"
                style={css("link")}
              >
                {social("youtube", "YouTube")}
              </a>}
            </>
          )}
        </div>
      </div>

      {/* LICENSE */}
      <div className="footer-license">
        <div>
          <span
            className={selectedClass("ftCopyright")}
            data-builder-key={preview ? "ftCopyright" : undefined}
            onClick={select("ftCopyright")}
            style={css("copyright")}
          >
            {copyright}
          </span>
        </div>

        <div>
          <span
            className={selectedClass("ftCompany")}
            data-builder-key={preview ? "ftCompany" : undefined}
            onClick={select("ftCompany")}
            style={css("copyright")}
          >
            {companyNumber}
          </span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;