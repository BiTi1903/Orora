import { watchShimmer } from "../lib/shimmer-visibility";
import { useFormFeedback } from "./useFormFeedback";
import { validOrderPhone } from "../lib/order-phone";
import { memo, useMemo, useState, useRef, useLayoutEffect } from "react";
import ProductPurchaseSelection from "./ProductPurchaseSelection";
import AddressSelect from "./AddressSelect";
import { PAYMENT_LABELS, formatVnd } from "../lib/commerce";
import { toCss } from "../lib/typography";
import { CHECKOUT_COPY, checkoutSubmitStyle } from "../lib/checkout-presentation";
import { cdnSrc, THUMB } from "../lib/image-cdn";
import { formatShippingOffer, shippingOfferTemplate } from "../lib/shipping";
import { freeShipTextCss } from "../lib/free-ship-style";
import { localizedPath } from "../lib/locale-path";
import { useLocale, useStorefrontTranslate } from "../lib/i18n";
import "../styles/checkout.css";
import { builderMark } from "../lib/builder-selection";

const PROFILE_KEY = "orora_checkout_profile";
function readProfile(preview) {
  if (!preview)
    try {
      localStorage.removeItem(PROFILE_KEY); // Discard profiles saved before explicit consent.
      const device = localStorage.getItem(PROFILE_KEY + "_remembered");
      const draft = sessionStorage.getItem(PROFILE_KEY);
      return { remember: Boolean(device), fields: JSON.parse(draft || device || "{}") || {} };
    } catch {
      /* Storage is optional. */
    }
  return { remember: false, fields: {} };
}

function OrderFormFields({
  promo,
  onEdit,
  product,
  items = null,
  subtotal,
  options,
  variantId,
  quantity,
  onVariantChange,
  onQuantityChange,
  addresses,
  provinceCode,
  wardCode,
  onProvinceChange,
  onWardChange,
  methods,
  unitPrice,
  shipping,
  total,
  appearance = {},
  busy = false,
  error,
  onSubmit,
  preview = false,
  simulation = false,
  selectedElement,
  onSelect,
}) {
  const [marketing, setMarketing] = useState(() => {
    // Đồng ý nhận tin phải do khách tự chọn (không tích sẵn); chỉ nhớ lựa chọn khách đã bấm trong phiên.
    if (preview || simulation) return false;
    try {
      return sessionStorage.getItem("orora.checkout.marketing") === "on";
    } catch {
      return false;
    }
  });
  const [editSelection, setEditSelection] = useState(false);
  const feedback = useFormFeedback("orderConsent");
  const locale = useLocale();
  const tr = useStorefrontTranslate({ preview });
  const [initialProfile] = useState(() => readProfile(preview || simulation));
  const savedProfile = initialProfile.fields;
  const [remember, setRemember] = useState(initialProfile.remember);
  const pendingProfile = useRef(null);
  function flushProfile() {
    const pending = pendingProfile.current;
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingProfile.current = null;
    const { form, persist } = pending;
    const fields = Object.fromEntries(
      ["name", "phone", "email", "addressDetail"].map(key => [key, form.elements.namedItem(key)?.value || ""])
    );
    try {
      const data = JSON.stringify(fields);
      sessionStorage.setItem(PROFILE_KEY, data);
      if (persist) localStorage.setItem(PROFILE_KEY + "_remembered", data);
    } catch { /* Storage is optional. */ }
  }
  useLayoutEffect(() => {
    if (preview) return;
    window.addEventListener("pagehide", flushProfile);
    return () => {
      window.removeEventListener("pagehide", flushProfile);
      flushProfile();
    };
  }, [preview]);
  function storeProfile(form, persist, immediate = false) {
    if (preview || simulation || !form) return;
    clearTimeout(pendingProfile.current?.timer);
    pendingProfile.current = { form, persist };
    if (immediate) {
      if (!persist) {
        try { localStorage.removeItem(PROFILE_KEY + "_remembered"); } catch { /* Storage is optional. */ }
      }
      flushProfile();
    } else {
      pendingProfile.current.timer = setTimeout(flushProfile, 300);
    }
  }
  const [addressError, setAddressError] = useState(false);
  const [variantError, setVariantError] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState(() => methods[0] || "");
  const activeMethod = methods.includes(selectedMethod) ? selectedMethod : methods[0] || "";
  const isMulti = Array.isArray(items) && items.length > 1;
  const copy = { ...CHECKOUT_COPY, ...appearance.formLabels };
  for (const key of ["recipientHeading", "addressHeading", "paymentHeading", "summaryHeading"]) {
    if (typeof copy[key] !== "string" || !copy[key].trim()) copy[key] = CHECKOUT_COPY[key];
  }
  const label = (key) =>
    tr(typeof copy[key] === "string" && copy[key].trim() ? copy[key] : CHECKOUT_COPY[key]);
  // Báo miễn phí ship theo tạm tính. Admin xoá trắng chữ thì ẩn dòng đó (khác các nhãn khác: trống không lấy chữ mặc định).
  // Đã chọn đủ địa chỉ thì dòng báo phải khớp dòng Phí giao: không nhận giao được thì ẩn; chưa thật sự miễn phí thì không báo "được miễn phí".
  const addressChosen = Boolean(provinceCode && wardCode);
  const freeShip =
    !shipping.freeShip ||
    (addressChosen && (shipping.blocked || (shipping.freeShip.reached && !shipping.freeShipping)))
      ? null
      : shipping.freeShip;
  const ownCopy = (key) =>
    typeof appearance.formLabels?.[key] === "string" ? appearance.formLabels[key].trim() : CHECKOUT_COPY[key];
  const freeShipText = !freeShip
    ? ""
    : freeShip.reached
      ? ownCopy("freeShipReachedLabel")
        ? tr(ownCopy("freeShipReachedLabel"))
        : ""
      : ownCopy("freeShipRemainingLabel")
        ? formatShippingOffer(tr(shippingOfferTemplate(ownCopy("freeShipRemainingLabel"))), freeShip, formatVnd)
        : "";
  const {
    headingStyle,
    productNameStyle,
    pricePillStyle,
    helpTextStyle,
    selectionStyle,
    paymentOptionStyle,
    summaryTextStyle,
    summaryTotalStyle,
    consentStyle,
    formTextStyle,
  } = useMemo(
    () => ({
      headingStyle: toCss(appearance.formHeadingStyle, { responsive: true }),
      productNameStyle: toCss(appearance.productNameStyle, { responsive: true }),
      pricePillStyle: toCss(appearance.pricePillStyle, { responsive: true }),
      helpTextStyle: toCss(appearance.helpTextStyle, { responsive: true }),
      selectionStyle: toCss(appearance.selectionStyle, { responsive: true }),
      paymentOptionStyle: toCss(appearance.paymentOptionStyle, { responsive: true }),
      summaryTextStyle: toCss(appearance.summaryTextStyle, { responsive: true }),
      summaryTotalStyle: toCss(appearance.summaryTotalStyle, { responsive: true }),
      consentStyle: toCss(appearance.consentStyle, { responsive: true }),
      formTextStyle: toCss(appearance.formTextStyle, { responsive: true }),
    }),
    [appearance],
  );
  const pick = (key, event) => {
    if (!preview || !onSelect) return;
    event?.stopPropagation?.();
    onSelect(key);
  };
  const mark = builderMark(preview, selectedElement, onSelect, { preventDefault: false });
  const effectiveSubtotal =
    subtotal !== undefined ? subtotal : unitPrice === null ? null : unitPrice * (Number(quantity) || 0);
  const itemTotal = effectiveSubtotal === null ? "Shop liên hệ báo giá" : formatVnd(effectiveSubtotal);
  const displayTotal =
    total === null
      ? effectiveSubtotal === null
        ? tr("ORORA sẽ xác nhận")
        : formatVnd(effectiveSubtotal - (promo?.applied?.discount || 0))
      : formatVnd(total);
  const focusFirstMissing = (form) => {
    if (!form) return;
    if (!isMulti && options.length > 0 && !variantId) {
      const target = form.querySelector(
        ".checkout-selection-fieldset button, .checkout-selection-fieldset input",
      );
      target?.scrollIntoView?.({ behavior: "smooth", block: "center" });
      target?.focus?.();
      return;
    }
    if (!provinceCode || !wardCode || shipping.blocked) {
      const comboboxes = form.querySelectorAll('.order-address-row [role="combobox"]');
      const target = !provinceCode ? comboboxes[0] : comboboxes[1] || comboboxes[0];
      target?.scrollIntoView?.({ behavior: "smooth", block: "center" });
      target?.focus?.();
    }
  };
  return (
    <form
      onInvalid={feedback.onInvalid}
      onChange={(event) => {
        feedback.onChange(event);
        onEdit?.(event);
      }}
      onBlur={flushProfile}
      className="website-order checkout-form"
      aria-busy={busy}
      aria-label={copy.title?.trim() || CHECKOUT_COPY.title}
      style={formTextStyle}
      onKeyDown={(event) => {
        if (
          !preview &&
          !event.defaultPrevented &&
          !event.nativeEvent.isComposing &&
          event.key === "Enter" &&
          event.target.tagName === "INPUT" &&
          !(
            event.target.getAttribute("aria-expanded") === "true" &&
            event.target.getAttribute("aria-activedescendant")
          )
        ) {
          if (!isMulti && options.length > 0 && !variantId) {
            event.preventDefault();
            setVariantError(true);
            focusFirstMissing(event.currentTarget);
            return;
          }
          if (!provinceCode || !wardCode || shipping.blocked) {
            event.preventDefault();
            setAddressError(true);
            focusFirstMissing(event.currentTarget);
          }
        }
      }}
      onSubmit={(event) => {
        if (preview) {
          event.preventDefault();
          return;
        }
        if (!isMulti && options.length > 0 && !variantId) {
          event.preventDefault();
          setVariantError(true);
          focusFirstMissing(event.currentTarget);
          return;
        }
        if (!provinceCode || !wardCode || shipping.blocked) {
          event.preventDefault();
          setAddressError(true);
          focusFirstMissing(event.currentTarget);
          return;
        }
        setVariantError(false);
        setAddressError(false);
        onSubmit?.(event);
      }}
    >
      <div className="checkout-product-card">
        <div className="checkout-product-header">
          <div className="checkout-product-lead">
            {!isMulti && product?.image && (
              <div className="checkout-product-thumb">
                <img src={cdnSrc(product.image, THUMB)} alt="" loading="lazy" decoding="async" />
                <span className="checkout-product-qty-badge" aria-hidden="true">
                  {quantity}
                </span>
              </div>
            )}
            <div className="checkout-product-meta">
              <p {...mark("ofProductName", "order-product-name")} style={productNameStyle}>
                {isMulti ? `Giỏ hàng (${items.length} sản phẩm)` : product.name}
              </p>
              {!isMulti && !preview && (
                <span>
                  {[options.find((o) => o.id === variantId)?.label, "× " + quantity].filter(Boolean).join(" ")}
                </span>
              )}
              {preview && copy.intro && (
                <p {...mark("ofIntro", "order-help")} style={helpTextStyle}>
                  {copy.intro}
                </p>
              )}
            </div>
          </div>
          <div className="checkout-price-actions">
          <strong
            {...mark("ofPrice", "checkout-item-price")}
            style={pricePillStyle}
            aria-label={tr("Giá sản phẩm")}
          >
            {itemTotal}
          </strong>
            {!preview && !isMulti && (
              <button
                type="button"
                className="order-retry-btn selection-edit"
                aria-expanded={editSelection || Boolean(options.length && !variantId)}
                onClick={() => setEditSelection(!editSelection)}
              >
                {label(editSelection ? "selectionDone" : "selectionEdit")}
              </button>
            )}
          </div>
        </div>
        {isMulti ? (
          <details open={preview || undefined}>
            <summary>{tr("Xem danh sách sản phẩm")}</summary>
            <ul className="checkout-items-list" aria-label={tr("Danh sách sản phẩm đặt mua")}>
              {items.map((item, idx) => (
                <li key={`${item.productId}:${item.variantId}:${idx}`}>
                  <span>
                    {item.name}
                    {item.variantLabel ? ` (${item.variantLabel})` : ""} <small>× {item.quantity}</small>
                  </span>
                  <strong>
                    {item.unitPrice === null ? "Liên hệ" : formatVnd(item.unitPrice * item.quantity)}
                  </strong>
                </li>
              ))}
            </ul>
          </details>
        ) : (
          <>
            <div
              hidden={!preview && !editSelection && !(options.length && !variantId)}
              {...mark("ofSelection")}
              style={selectionStyle}
            >
              <fieldset className="checkout-selection-fieldset" disabled={busy || preview}>
                <ProductPurchaseSelection
                  product={product}
                  options={options}
                  variantId={variantId}
                  quantity={quantity}
                  labels={{ volume: label("volumeLabel"), quantity: label("quantityLabel") }}
                  onVariantChange={(next) => {
                    onEdit?.();
                    setVariantError(false);
                    onVariantChange(next);
                  }}
                  onQuantityChange={(next) => {
                    onEdit?.();
                    onQuantityChange?.(next);
                  }}
                  disabled={busy || preview}
                  required
                />
              </fieldset>
            </div>
            {feedback.note("selection")}
            {variantError && options.length > 0 && !variantId && (
              <p className="order-error" role="alert">
                {feedback.message("variant")}
              </p>
            )}
          </>
        )}
      </div>
      <fieldset className="checkout-fields-stack" disabled={busy || (preview && !onSelect)}>
        <section className="checkout-section checkout-card">
          <h3 {...mark("ofRecipientHeading", "checkout-step-heading")} style={headingStyle}>
            <span className="checkout-step-num" aria-hidden="true">
              1
            </span>
            <span>{label("recipientHeading")}</span>
          </h3>
          <div {...mark("ofRecipientFields")}>
            <div className="order-field-row">
              <label>
                {label("nameLabel")}
                <input
                  name="name"
                  defaultValue={savedProfile.name || ""}
                  onChange={(e) => storeProfile(e.currentTarget.form, remember)}
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  readOnly={preview}
                  tabIndex={preview ? -1 : undefined}
                  placeholder={label("namePlaceholder")}
                />
                {feedback.note("name")}
              </label>
              <label>
                {label("phoneLabel")}
                <input
                  name="phone"
                  defaultValue={savedProfile.phone || ""}
                  onChange={(e) => storeProfile(e.currentTarget.form, remember)}
                  onInput={(e) => {
                    const invalid = !validOrderPhone(e.currentTarget.value);
                    e.currentTarget.setCustomValidity(
                      invalid ? "Nhập số điện thoại gồm 7 đến 15 chữ số." : "",
                    );
                  }}
                  onBlur={(e) => {
                    const invalid = !validOrderPhone(e.currentTarget.value);
                    e.currentTarget.setCustomValidity(
                      invalid ? "Nhập số điện thoại gồm 7 đến 15 chữ số." : "",
                    );
                    if (invalid && e.currentTarget.value.trim()) feedback.show(e.currentTarget);
                  }}
                  type="tel"
                  pattern="[+0-9\(\)\s.\-]{7,25}"
                  required
                  maxLength={25}
                  autoComplete="tel"
                  inputMode="tel"
                  readOnly={preview}
                  tabIndex={preview ? -1 : undefined}
                  placeholder={label("phonePlaceholder")}
                />
                {feedback.note("phone")}
              </label>
            </div>
            <label>
              {label("emailLabel")}
              <input
                name="email"
                type="email"
                defaultValue={savedProfile.email || ""}
                onChange={(e) => {
                  storeProfile(e.currentTarget.form, remember);
                  promo?.emailChanged?.(e.currentTarget.value);
                }}
                onBlur={(e) => promo?.emailCommitted?.(e.currentTarget.form)}
                required
                maxLength={254}
                autoComplete="email"
                inputMode="email"
                aria-describedby={promo?.cartReminder ? "checkout-cart-reminder-note" : undefined}
                readOnly={preview}
                tabIndex={preview ? -1 : undefined}
                placeholder={label("emailPlaceholder")}
              />
              {feedback.note("email")}
            </label>
            {promo?.cartReminder && (
              <small id="checkout-cart-reminder-note" className="checkout-cart-reminder-note">
                {label("cartReminderNotice")}
              </small>
            )}
            {!simulation && <label className="checkout-remember">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => {
                  setRemember(e.target.checked);
                  storeProfile(e.target.form, e.target.checked, true);
                }}
              />{" "}
              {tr("Ghi nhớ thông tin trên thiết bị này")}
            </label>}
            {remember && <small>{tr("Bỏ chọn để xóa thông tin đã ghi nhớ trên thiết bị.")}</small>}
          </div>
        </section>
        <section className="checkout-section checkout-card">
          <h3 {...mark("ofAddressHeading", "checkout-step-heading")} style={headingStyle}>
            <span className="checkout-step-num" aria-hidden="true">
              2
            </span>
            <span>{label("addressHeading")}</span>
          </h3>
          <div {...mark("ofAddressFields")}>
            <div className="order-field-row order-address-row">
              <AddressSelect
                label={label("provinceLabel")}
                name="provinceCode"
                required
                value={provinceCode}
                options={addresses.provinces}
                disabled={preview || !addresses.provinces.length}
                loading={addresses.loadingProvinces}
                placeholder={label("provincePlaceholder")}
                onChange={(code) => {
                  onEdit?.();
                  if (feedback.key === "address") feedback.clear();
                  setAddressError(false);
                  onProvinceChange(code);
                }}
              />
              <AddressSelect
                label={label("wardLabel")}
                name="wardCode"
                required
                value={wardCode}
                options={addresses.wards}
                disabled={preview || !provinceCode || !addresses.wards.length}
                loading={addresses.loadingWards}
                placeholder={label("wardPlaceholder")}
                onChange={(code) => {
                  onEdit?.();
                  if (feedback.key === "address") feedback.clear();
                  setAddressError(false);
                  onWardChange(code);
                }}
              />
            </div>
            {feedback.note("address")}
            {addresses.error && (
              <div className="order-error order-error-action" role="alert">
                <span>{addresses.error}</span>
                <button type="button" className="order-retry-btn" onClick={addresses.retry}>
                  Tải lại địa chỉ
                </button>
              </div>
            )}
            <label>
              {label("addressDetailLabel")}
              <textarea
                name="addressDetail"
                rows={2}
                defaultValue={savedProfile.addressDetail || ""}
                onChange={(e) => storeProfile(e.currentTarget.form, remember)}
                required
                minLength={5}
                maxLength={350}
                autoComplete="street-address"
                readOnly={preview}
                tabIndex={preview ? -1 : undefined}
                placeholder={label("addressDetailPlaceholder")}
              />
              {feedback.note("addressDetail")}
            </label>
            {addressError && (!provinceCode || !wardCode || shipping.blocked) && (
              <p className="order-error" role="alert">
                {!provinceCode || !wardCode
                  ? feedback.message("address")
                  : shipping.reason || "Chưa tính được phí giao hàng cho địa chỉ này."}
              </p>
            )}
            {(shipping.fee !== null || preview) &&
              !shipping.freeShipping &&
              (shipping.reason || (preview && !provinceCode && label("addressHint"))) &&
              !addressError && (
                <p className="order-help checkout-shipping-note" style={helpTextStyle}>
                  {shipping.reason || label("addressHint")}
                </p>
              )}
          </div>
        </section>
        <section className="checkout-section checkout-card">
          <h3 {...mark("ofPaymentHeading", "checkout-step-heading")} style={headingStyle}>
            <span className="checkout-step-num" aria-hidden="true">
              3
            </span>
            <span>{label("paymentHeading")}</span>
          </h3>
          <div {...mark("ofPaymentFields")} style={paymentOptionStyle}>
            {methods.length > 0 && (
              <div
                className="checkout-payment-options"
                role="radiogroup"
                aria-label={label("paymentMethodLabel")}
              >
                {methods.map((key) => {
                  const checked = activeMethod === key;
                  const hint =
                    key === "bank_transfer"
                      ? label("bankPaymentHint")
                      : key === "cod"
                        ? label("codPaymentHint")
                        : label("paymentHint");
                  return (
                    <label key={key} className={`checkout-payment-option${checked ? " is-selected" : ""}`}>
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={key}
                        required
                        checked={checked}
                        onChange={() => setSelectedMethod(key)}
                        tabIndex={preview ? -1 : undefined}
                      />
                      <span className="checkout-payment-option-body">
                        <strong>{tr(PAYMENT_LABELS[key])}</strong>
                        <small>{hint}</small>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
            {feedback.note("paymentMethod")}
            <div className="checkout-extras">
              <details className="checkout-note">
                <summary>{label("noteLabel")}</summary>
                <label>
                  {label("noteFieldLabel")}
                  <textarea
                    name="note"
                    rows={2}
                    maxLength={1000}
                    readOnly={preview}
                    tabIndex={preview ? -1 : undefined}
                    placeholder={label("notePlaceholder")}
                  />
                </label>
              </details>
              {appearance.giftEnabled !== false && (
                <details className="checkout-note checkout-gift-wrap" {...(preview ? { open: true } : {})}>
                  <summary>{label("giftLabel")}</summary>
                  <label className="checkout-gift-check">
                    <input type="checkbox" name="giftWrap" disabled={preview} />
                    {label("giftWrapLabel")}
                  </label>
                  <label>
                    {label("giftMessageLabel")}
                    <textarea
                      name="giftMessage"
                      rows={2}
                      maxLength={200}
                      readOnly={preview}
                      tabIndex={preview ? -1 : undefined}
                      placeholder={label("giftMessagePlaceholder")}
                    />
                  </label>
                  {label("giftHint") && <small className="order-help">{label("giftHint")}</small>}
                </details>
              )}
            </div>
          </div>
        </section>
        <section
          {...mark("ofSummary", "checkout-summary")}
          aria-label={copy.summaryHeading || "Thanh toán"}
          style={summaryTextStyle}
        >
          <div className="checkout-gift">
            <label htmlFor={preview ? "gift-preview" : "gift-code"}>{label("promotionLabel")}</label>
            <div className="checkout-gift-controls">
              <input
                id={preview ? "gift-preview" : "gift-code"}
                value={promo?.code || ""}
                maxLength={40}
                autoCapitalize="characters"
                spellCheck={false}
                disabled={busy || promo?.checking || preview}
                onChange={(e) => promo?.change(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    if (promo?.code.trim() && !promo.applied && !promo.checking)
                      promo.apply(e.currentTarget.form?.elements?.namedItem("email")?.value || "");
                  }
                }}
              />
              <button
                type="button"
                disabled={
                  !promo?.code.trim() || busy || promo?.checking || preview || Boolean(promo?.applied)
                }
                onClick={(e) => promo?.apply(e.currentTarget.form?.elements?.namedItem("email")?.value || "")}
              >
                {promo?.checking
                  ? tr("Đang kiểm tra…")
                  : promo?.applied
                    ? tr("Đã áp dụng")
                    : label("promotionApply")}
              </button>
            </div>
            {promo?.message && <p role="alert">{tr(promo.message)}</p>}
            {promo?.applied && (
              <div className="checkout-gift-saving" role="status">
                <span>
                  {label("promotionSavings")}
                  <small>{promo.applied.code}</small>
                </span>
                <strong>−{formatVnd(promo.applied.discount)}</strong>
              </div>
            )}
          </div>
          {freeShipText && (
            <p
              className={`checkout-free-ship${freeShip.reached ? " is-reached" : ""}`}
              role="status"
              style={freeShipTextCss(appearance.freeShipText)}
            >
              {freeShipText}
            </p>
          )}
          {shipping.fee !== null && (
            <div className="order-summary">
              <span>{tr("Tạm tính")}</span>
              <strong>{itemTotal}</strong>
            </div>
          )}
          <div className="order-summary">
            <span>{label("shippingFeeLabel")}</span>
            {shipping.freeShipping ? (
              <strong className="checkout-shipping-free">
                {shipping.waivedFee > 0 && <s>{formatVnd(shipping.waivedFee)}</s>}
                <span>{label("shippingFreeLabel")}</span>
              </strong>
            ) : (
              <strong>
                {shipping.fee === null
                  ? tr(shipping.reason || label("shippingUnknownLabel"))
                  : formatVnd(shipping.fee)}
              </strong>
            )}
          </div>
          <div className="order-summary checkout-total">
            <span>{shipping.fee === null ? label("subtotalPendingLabel") : label("totalLabel")}</span>
            <strong style={summaryTotalStyle}>{displayTotal}</strong>
          </div>
        </section>
        <label
          {...mark("ofConsent", "order-consent")}
          style={consentStyle}
          onClick={
            preview && onSelect
              ? (event) => {
                  event.preventDefault();
                  pick("ofConsent", event);
                }
              : undefined
          }
        >
          <input name="consent" type="checkbox" required tabIndex={preview ? -1 : undefined} />
          <span>
            {label("consentText")}{" "}
            {
              <a
                href={localizedPath("/chinh-sach", locale)}
                target="_blank"
                rel="noopener noreferrer"
                className="order-consent-link"
                onClick={(event) => event.stopPropagation()}
              >
                ({label("policyLink")})
              </a>
            }
          </span>
        </label>
        {feedback.note("orderConsent")}
        <label className="order-consent" style={consentStyle}>
          <input
            type="checkbox"
            name="marketingConsent"
            checked={marketing}
            disabled={preview}
            onChange={(e) => {
              setMarketing(e.target.checked);
              if (simulation) return;
              try {
                sessionStorage.setItem("orora.checkout.marketing", e.target.checked ? "on" : "off");
              } catch {
                /* Storage is optional. */
              }
            }}
          />
          <span>{label("marketingConsentText")}</span>
        </label>
        {!methods.length && (
          <p role="status">
            Website đang tạm ngưng nhận đơn. Vui lòng liên hệ ORORA hoặc mua qua các kênh bên trên.
          </p>
        )}
        {error && (
          <p className="order-error" role="alert">
            {error}
          </p>
        )}
        <div {...mark("ofSubmit", "checkout-sticky")}>
          <div className="checkout-submit">
            <div className="checkout-mobile-total">
              <small>{shipping.fee === null ? tr("Tạm tính") : label("totalLabel")}</small>
              <strong>{displayTotal}</strong>
            </div>
            <button
              type={preview ? "button" : "submit"}
              ref={watchShimmer} className="website-order-submit"
              aria-busy={busy}
              style={checkoutSubmitStyle(appearance, busy)}
              disabled={(preview && !onSelect) || busy || !methods.length}
              onClick={
                preview && onSelect
                  ? (event) => {
                      event.preventDefault();
                      pick("ofSubmit", event);
                    }
                  : undefined
              }
            >
              {tr(
                busy
                  ? appearance.orderBusyLabel?.trim() &&
                    appearance.orderBusyLabel.trim() !== "Đang gửi đơn hàng…"
                    ? appearance.orderBusyLabel.trim()
                    : "Đang đặt hàng…"
                  : appearance.orderSubmitLabel?.trim() || "Đặt hàng ngay",
              )}
            </button>
          </div>
        </div>
      </fieldset>
    </form>
  );
}

export default memo(OrderFormFields);
