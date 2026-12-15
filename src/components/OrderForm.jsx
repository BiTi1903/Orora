import useCheckoutBack from "../hooks/useCheckoutBack";
import { currentTrafficSource } from "../lib/traffic-source";
import { send as trackShopEvent } from "../lib/shop-analytics";
import { OrderSuccessContent } from "./OrderSuccessView";
import { toCss } from "../lib/typography";
import OrderFormFields from "./OrderFormFields";
import {
  checkoutStyle,
  checkoutLeaveStyle,
  CHECKOUT_COPY,
  CHECKOUT_RECEIPT_COPY,
  receiptModalStyle,
} from "../lib/checkout-presentation";
import { defaultPurchaseVariant } from "../lib/purchase-defaults";
import {
  MAX_ORDER_QUANTITY,
  productVolumeOptions,
  selectedVolumeOption,
  volumePriceText,
} from "../lib/product-options";
import ModalDialog from "./ModalDialog";
import useAddressOptions from "../hooks/useAddressOptions";
import { shippingFeeFor, freeShippingProgress } from "../lib/shipping";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { availablePaymentMethods, parseVndPrice } from "../lib/commerce";
import { useStorefrontTranslate } from "../lib/i18n";

export default function OrderForm({
  product,
  cartItems,
  home,
  onClose,
  selection,
  initialVariantId = "",
  initialQuantity = 1,
  onSelectionChange,
  fromCart = false,
  motionSource,
}) {
  const [closing, setClosing] = useState(false);
  const dirty = useRef(false);
  const saveDraftRef = useRef(null);
  const leaveGuard = useRef(null);
  const [discard, setDiscard] = useState(false);
  const resumeFocus = useRef(null);
  const receipt = useRef(null);
  const finishClose = useCallback(() => {
    if (dirty.current) saveDraftRef.current?.();
    dirty.current = false;
    setClosing(true);
  }, []);
  const requestClose = useCallback(() => {
    if (dirty.current) {
      if (!discard) resumeFocus.current = document.activeElement;
      setDiscard(true);
    } else finishClose();
  }, [discard, finishClose]);
  const isMulti = Array.isArray(cartItems) && cartItems.length > 1;
  const activeProduct = product || cartItems?.[0]?.product;
  const startVariantId = initialVariantId || (!isMulti && cartItems?.[0]?.variantId) || "";
  const startQuantity = !isMulti && cartItems?.[0]?.quantity ? cartItems[0].quantity : initialQuantity;
  const options = useMemo(() => (activeProduct ? productVolumeOptions(activeProduct) : []), [activeProduct]);
  const [localSelection, setLocalSelection] = useState(() => ({
    variantId:
      selectedVolumeOption(options, startVariantId)?.id ||
      defaultPurchaseVariant(activeProduct, options)?.id ||
      "",
    quantity:
      Number.isInteger(startQuantity) && startQuantity >= 1 && startQuantity <= MAX_ORDER_QUANTITY
        ? startQuantity
        : 1,
  }));
  const currentSelection = selection || localSelection;
  const variant = selectedVolumeOption(options, currentSelection.variantId);
  const variantId = variant?.id || "";
  const quantity = currentSelection.quantity;
  const updateSelection = (patch) => {
    if (!selection) setLocalSelection((previous) => ({ ...previous, ...patch }));
    onSelectionChange?.(patch);
  };
  const changeVariant = (nextVariantId) => updateSelection({ variantId: nextVariantId });
  const changeQuantity = (nextQuantity) => updateSelection({ quantity: nextQuantity });
  const priceText = activeProduct ? volumePriceText(activeProduct, variant) : "";
  const normalizedItems = useMemo(() => {
    if (!isMulti) return null;
    return cartItems.map((entry) => {
      const p = entry.product;
      const opts = productVolumeOptions(p);
      const opt = selectedVolumeOption(opts, entry.variantId);
      const pText = volumePriceText(p, opt);
      return {
        productId: p.id || p.slug,
        name: p.name,
        variantId: opt?.id || "",
        variantLabel: opt?.label || "",
        priceText: pText,
        unitPrice: parseVndPrice(pText),
        quantity: entry.quantity,
      };
    });
  }, [isMulti, cartItems]);
  const [provinceCode, setProvinceCode] = useState("");
  const [wardCode, setWardCode] = useState("");
  const addresses = useAddressOptions(provinceCode);
  const changeProvince = useCallback(
    (code) => {
      setProvinceCode(code);
      setWardCode("");
    },
    [setProvinceCode, setWardCode],
  );
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const appearance = useMemo(
    () => home.productDetailStyles?.purchaseOptions || {},
    [home.productDetailStyles?.purchaseOptions],
  );
  const [result, setResult] = useState(null);
  const requestId = useRef(crypto.randomUUID());
  const hasProduct = Boolean(activeProduct);
  useEffect(() => {
    if (!hasProduct) return;
    trackShopEvent("checkout_start", window.location.pathname, requestId.current);
  }, [hasProduct]);
  // Nhắc giỏ hàng: lưu nháp (email, tên, sản phẩm) khi khách rời ô email hoặc đóng form mà chưa đặt.
  const cartReminder = home.cartReminders?.enabled !== false;
  const lastForm = useRef(null);
  const draftSent = useRef("");
  const draftRevision = useRef(0);
  const draftEmail = useRef("");
  const sendDraft = useCallback((data) => {
    const revision = ++draftRevision.current;
    fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({ action: "saveCheckoutDraft", draftId: requestId.current, revision, ...data }),
    }).then(async response => {
      if (!response.ok || (await response.json()).throttled) throw Error("draft");
    }).catch(() => {
      if (draftRevision.current === revision) draftSent.current = "";
    });
  }, []);
  const clearOldRecipient = useCallback(value => {
    if (!draftEmail.current || draftEmail.current === value.trim().toLowerCase()) return;
    draftEmail.current = "";
    draftSent.current = "";
    sendDraft({ clear: true });
  }, [sendDraft]);
  const draftState = useRef({});
  useEffect(() => {
    draftState.current = { isMulti, normalizedItems, activeProduct, variantId, quantity, cartReminder };
  });
  useEffect(() => {
    saveDraftRef.current = () => {
      // Đóng bằng Esc khi con trỏ còn trong ô email: chưa có sự kiện blur nên lấy form đang mở.
      const form = lastForm.current || document.querySelector("form.website-order");
      const {
        isMulti: multi,
        normalizedItems: list,
        activeProduct: item,
        variantId: vId,
        quantity: qty,
        cartReminder: enabled,
      } = draftState.current;
      if (!enabled || !form || !item) return;
      const email = String(form.elements?.namedItem("email")?.value || "")
        .trim()
        .toLowerCase();
      if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return;
      const name = String(form.elements?.namedItem("name")?.value || "")
        .trim()
        .slice(0, 100);
      const items = multi
        ? list.map((entry) => ({
            productId: entry.productId,
            variantId: entry.variantId,
            quantity: entry.quantity,
          }))
        : [{ productId: item.id || item.slug, variantId: vId, quantity: Number(qty) || 1 }];
      const key = JSON.stringify([email, name, items]);
      if (key === draftSent.current) return;
      draftSent.current = key;
      draftEmail.current = email;
      sendDraft({ email, name, items });
    };
  }, [sendDraft]);
  const methods = useMemo(() => availablePaymentMethods(home), [home]);
  const unitPrice = isMulti ? null : parseVndPrice(priceText);
  const subtotal = isMulti
    ? normalizedItems.some((item) => item.unitPrice === null)
      ? null
      : normalizedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    : unitPrice === null
      ? null
      : unitPrice * (Number(quantity) || 0);
  const shipping = useMemo(
    () => shippingFeeFor(home.shippingSettings, provinceCode, wardCode, subtotal),
    [home.shippingSettings, provinceCode, wardCode, subtotal],
  );
  const shippingProp = useMemo(
    () => ({
      ...shipping,
      blocked: home.shippingSettings?.enabled === true && shipping.fee === null,
      freeShip: freeShippingProgress(home.shippingSettings, subtotal),
    }),
    [shipping, home.shippingSettings, subtotal],
  );
  const [code, setCode] = useState("");
  const [quote, setQuote] = useState(null);
  const [promoMessage, setPromoMessage] = useState("");
  const [checking, setChecking] = useState(false);
  const quoteRequest = useRef(null);
  useEffect(() => () => quoteRequest.current?.abort(), []);
  function invalidateQuote() {
    quoteRequest.current?.abort();
    quoteRequest.current = null;
    setChecking(false);
    setQuote(null);
  }
  const applied = quote?.subtotal === subtotal && quote.code === code.trim().toUpperCase() ? quote : null;
  async function applyCode(currentEmail) {
    const emailToCheck =
      String(currentEmail || "").trim().toLowerCase();
    quoteRequest.current?.abort();
    const controller = new AbortController();
    quoteRequest.current = controller;
    const timer = setTimeout(() => controller.abort(), 15000);
    setChecking(true);
    setPromoMessage("");
    setQuote(null);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          action: "quotePromotion",
          code,
          subtotal,
          ...(emailToCheck ? { email: emailToCheck } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      if (quoteRequest.current === controller) setQuote({ ...data, subtotal, email: emailToCheck });
    } catch (error) {
      if (quoteRequest.current === controller)
        setPromoMessage(controller.signal.aborted ? "Chưa kiểm tra được mã." : error.message || "Chưa kiểm tra được mã.");
    } finally {
      clearTimeout(timer);
      if (quoteRequest.current === controller) {
        quoteRequest.current = null;
        setChecking(false);
      }
    }
  }
  const total =
    subtotal === null || shipping.fee === null ? null : subtotal - (applied?.discount || 0) + shipping.fee;
  const tr = useStorefrontTranslate();
  const modalStyle = useMemo(
    () => ({
      ...checkoutStyle(appearance),
      background: appearance.formBackground,
      borderColor: appearance.formBorderColor,
    }),
    [appearance],
  );
  const titleStyle = useMemo(
    () => toCss(appearance.formTitleStyle || appearance.formHeadingStyle, { responsive: true }),
    [appearance],
  );
  // Nút ×/Esc của hộp thoại cũng đi qua màn nhắc "Đơn chưa thanh toán" (nếu đang chờ chuyển khoản).
  useLayoutEffect(() => {
    if (result?.code) {
      const dialog = receipt.current?.closest("dialog");
      if (dialog) {
        dialog.scrollTop = 0;
        dialog.querySelector("h2")?.focus({ preventScroll: true });
      }
    }
  }, [result?.code]);
  useCheckoutBack(hasProduct && !closing, () => {
    if (busy || leaveGuard.current?.()) return;
    requestClose();
  });
  if (result?.code)
    return (
      <ModalDialog
        panel="checkout"
        title={tr(appearance.receiptTitle?.trim() || CHECKOUT_RECEIPT_COPY.receiptTitle)}
        motionSource={motionSource}
        motionDuration={240}
        motionClosing={closing}
        onMotionClosed={onClose}
        onClose={() => {
          if (!leaveGuard.current?.()) requestClose();
        }}
        className="order-success-modal"
        style={receiptModalStyle(appearance)}
        headingStyle={toCss(appearance.receiptTitleStyle, { responsive: true })}
      >
        <div className="checkout-receipt-entry" ref={receipt}>
          <OrderSuccessContent
            order={result}
            home={home}
            appearance={appearance}
            onClose={requestClose}
            leaveGuardRef={leaveGuard}
          />
        </div>
      </ModalDialog>
    );
  if (!activeProduct) return null;
  if (!busy && home.shopLinks?.checkoutEnabled === false) {
    return <ModalDialog panel="checkout" title={tr(appearance.formLabels?.title || CHECKOUT_COPY.title)}
      className="order-form-modal" style={modalStyle} headingStyle={titleStyle} onClose={onClose}>
      <p role="status">{tr(appearance.formLabels?.checkoutClosed || CHECKOUT_COPY.checkoutClosed)}</p>
    </ModalDialog>;
  }
  return (
    <ModalDialog
      panel="checkout"
      title={tr(appearance.formLabels?.title?.trim() || CHECKOUT_COPY.title)}
      motionSource={motionSource}
      motionDuration={240}
      motionClosing={closing}
      onMotionClosed={onClose}
      onClose={requestClose}
      closeDisabled={busy}
      className="order-form-modal"
      style={modalStyle}
      headingStyle={titleStyle}
    >
      {discard && (
        <section
          className="order-leave-panel"
          role="alertdialog"
          style={checkoutLeaveStyle(appearance)}
          aria-labelledby="discard-checkout-title"
        >
          <strong id="discard-checkout-title">{tr(appearance.formLabels?.discardTitle || CHECKOUT_COPY.discardTitle)}</strong>
          <div className="order-leave-actions">
            <button
              type="button"
              className="order-leave-primary"
              autoFocus
              onClick={() => {
                setDiscard(false);
                requestAnimationFrame(() => resumeFocus.current?.focus());
              }}
            >
              {tr(appearance.formLabels?.keepEditing || CHECKOUT_COPY.keepEditing)}
            </button>
            <button type="button" className="order-leave-cancel" onClick={finishClose}>
              {tr(appearance.formLabels?.discardForm || CHECKOUT_COPY.discardForm)}
            </button>
          </div>
        </section>
      )}
      <div inert={discard}>
        <OrderFormFields
          promo={{
            code,
            change: (value) => {
              setCode(value);
              invalidateQuote();
              setPromoMessage("");
            },
            apply: applyCode,
            checking,
            message: promoMessage,
            applied,
            // Lượt dùng mã tính theo email: đổi email sau khi áp mã thì phải kiểm tra lại.
            cartReminder,
            emailCommitted: (form) => {
              lastForm.current = form;
              saveDraftRef.current?.();
            },
            emailChanged: (value) => {
              clearOldRecipient(value);
              if (quoteRequest.current || (quote && value.trim().toLowerCase() !== quote.email)) {
                invalidateQuote();
                setPromoMessage(tr("Email đã thay đổi. Hãy bấm Áp dụng lại mã ưu đãi."));
              }
            },
          }}
          onEdit={() => {
            dirty.current = true;
          }}
          product={activeProduct}
          items={normalizedItems}
          subtotal={subtotal}
          options={isMulti ? [] : options}
          variantId={variantId}
          quantity={quantity}
          onVariantChange={changeVariant}
          onQuantityChange={changeQuantity}
          addresses={addresses}
          provinceCode={provinceCode}
          wardCode={wardCode}
          onProvinceChange={changeProvince}
          onWardChange={setWardCode}
          methods={methods}
          unitPrice={unitPrice}
          shipping={shippingProp}
          total={total}
          appearance={appearance}
          busy={busy}
          error={result?.error}
          onSubmit={async (event) => {
            event.preventDefault();
            if (
              submitting.current ||
              busy ||
              !methods.length ||
              !provinceCode ||
              !wardCode ||
              (home.shippingSettings?.enabled === true && shipping.fee === null)
            )
              return;
            if (
              !isMulti &&
              ((options.length > 0 && !variant) ||
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > MAX_ORDER_QUANTITY)
            )
              return;
            const data = new FormData(event.currentTarget);
            const recipient = Object.fromEntries(
              ["name", "phone", "email", "address", "note"].map((key) => [
                key,
                String(data.get(key) || "").trim(),
              ]),
            );
            const province = addresses.provinces.find((item) => item.code === provinceCode);
            const ward = addresses.wards.find((item) => item.code === wardCode);
            recipient.address = `${String(data.get("addressDetail") || "").trim()}, ${ward?.name || ""}, ${province?.name || ""}`;
            recipient.email = recipient.email.toLowerCase();
            recipient.phone = recipient.phone.replace(/[\s().-]/g, "");
            const orderedProduct = isMulti
              ? {
                  productName: `${normalizedItems[0].name} (+${normalizedItems.length - 1} sản phẩm khác)`,
                  variantLabel: "",
                  quantity: normalizedItems.reduce((sum, i) => sum + i.quantity, 0),
                  items: normalizedItems,
                }
              : { productName: activeProduct.name, variantLabel: variant?.label || "", quantity };
            const payload = isMulti
              ? {
                  requestId: requestId.current,
                  items: normalizedItems.map((item) => ({
                    productId: item.productId,
                    quantity: item.quantity,
                    variantId: item.variantId,
                    expectedVariantLabel: item.variantLabel,
                    expectedPriceText: item.priceText,
                  })),
                  name: data.get("name"),
                  phone: data.get("phone"),
                  email: data.get("email"),
                  provinceCode,
                  wardCode,
                  addressDetail: data.get("addressDetail"),
                  expectedShippingFee: shipping.fee,
                  note: data.get("note"),
                  paymentMethod: data.get("paymentMethod"),
                  consent: data.get("consent") === "on",
                }
              : {
                  requestId: requestId.current,
                  productId: activeProduct.id || activeProduct.slug,
                  quantity,
                  variantId,
                  expectedVariantLabel: variant?.label || "",
                  expectedPriceText: priceText,
                  name: data.get("name"),
                  phone: data.get("phone"),
                  email: data.get("email"),
                  provinceCode,
                  wardCode,
                  addressDetail: data.get("addressDetail"),
                  expectedShippingFee: shipping.fee,
                  note: data.get("note"),
                  paymentMethod: data.get("paymentMethod"),
                  consent: data.get("consent") === "on",
                };
            if (applied && recipient.email !== applied.email) {
              invalidateQuote();
              setPromoMessage(tr("Email đã thay đổi. Hãy bấm Áp dụng lại mã ưu đãi."));
              return;
            }
            if (code.trim() && !applied) {
              setPromoMessage("Hãy áp dụng mã hoặc xóa mã trước khi đặt hàng.");
              return;
            }
            if (data.get("marketingConsent") === "on") payload.marketingConsent = true;
            const giftMessage = String(data.get("giftMessage") || "").trim();
            if (data.get("giftWrap") === "on" || giftMessage)
              payload.gift = { wrap: data.get("giftWrap") === "on", message: giftMessage.slice(0, 200) };
            const source = currentTrafficSource();
            if (source) payload.source = source;
            if (applied)
              Object.assign(payload, { promotionCode: applied.code, expectedDiscount: applied.discount });
            submitting.current = true;
            setBusy(true);
            setResult(null);
            const controller = new AbortController(),
              timeout = window.setTimeout(() => controller.abort(), 20_000);
            try {
              const response = await fetch("/api/orders", {
                signal: controller.signal,
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              });
              const json = await response.json();
              if (!response.ok) throw new Error(json.message || "Chưa gửi được đơn hàng.");
              if (!json.code) throw new Error("Chưa xác nhận được mã đơn. Vui lòng thử gửi lại.");
              if (fromCart) {
                if (isMulti) {
                  for (const item of normalizedItems) {
                    window.dispatchEvent(
                      new CustomEvent("orora-cart-remove", {
                        detail: { id: item.productId, variantId: item.variantId, quantity: item.quantity },
                      }),
                    );
                  }
                } else {
                  window.dispatchEvent(
                    new CustomEvent("orora-cart-remove", {
                      detail: {
                        id: activeProduct.id || activeProduct.slug,
                        variantId: startVariantId || variantId,
                        quantity,
                      },
                    }),
                  );
                }
              }
              trackShopEvent("order_success");
              dirty.current = false;
              setResult({ ...orderedProduct, ...json, requestId: requestId.current, recipient });
            } catch (error) {
              setResult({
                error:
                  error.name === "AbortError"
                    ? appearance.orderTimeoutLabel?.trim() ||
                      "Chưa nhận được phản hồi. Bạn có thể thử gửi lại với cùng thông tin hoặc tra cứu đơn hàng để kiểm tra."
                    : error instanceof TypeError || error instanceof SyntaxError
                      ? "Kết nối bị gián đoạn. Hãy thử gửi lại hoặc liên hệ ORORA."
                      : error.message || "Chưa gửi được đơn. Vui lòng thử lại.",
              });
            } finally {
              window.clearTimeout(timeout);
              submitting.current = false;
              setBusy(false);
            }
          }}
        />
      </div>
    </ModalDialog>
  );
}
