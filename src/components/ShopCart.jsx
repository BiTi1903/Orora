import { contactLinks } from "../lib/contact";
import { CHECKOUT_COPY } from "../lib/checkout-presentation";
import { send as trackShopEvent } from "../lib/shop-analytics";
import { burstAt } from "../lib/burst";
import FreeShipProgress from "./FreeShipProgress";
import useStorefrontStock from "../hooks/useStorefrontStock";
import { subscribeNavbarCartSlot, getNavbarCartSlot } from "../lib/navbar-cart-slot";
import { Link, useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import CartButton from "./CartButton";
import CartToast from "./CartToast";
import { productPath } from "../lib/product-identity";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useSyncExternalStore, useState } from "react";
import useHomeContent from "../hooks/useHomeContent";
import useProducts from "../hooks/useProducts";
import { productVolumeOptions, volumePriceText } from "../lib/product-options";
import { availablePaymentMethods, parseVndPrice, formatVnd } from "../lib/commerce";
import ModalDialog from "./ModalDialog";
// Hộp chọn dung tích chỉ tải khi khách bấm thêm vào giỏ sản phẩm có nhiều dung tích (bấm xuống là bắt đầu tải trước).
const loadSelectionDialog = () => import("./CartSelectionDialog");
const CartSelectionDialog = lazy(loadSelectionDialog);
import { toCss } from "../lib/typography";
import { cartModalStyle, cartActionButtonStyle, cartToastSettings } from "../lib/cart-presentation";
import "../styles/shop-cart.css";
import { cdnSrc, THUMB } from "../lib/image-cdn";
import { CART_COPY, CART_STORAGE_KEY, readCartRows, cartRowsFromLink, mergeCartRows } from "../lib/cart-copy";
import { useLocale, translatePhrase } from "../lib/i18n";
import { loadOrderForm } from "../lib/load-order-form";
export default function ShopCart() {
  const locale = useLocale();
  const navigate = useNavigate();
  const [closing, setClosing] = useState(false);
  const [checkoutItems, setCheckoutItems] = useState(null);

  const cartHost = useSyncExternalStore(subscribeNavbarCartSlot, getNavbarCartSlot, getNavbarCartSlot);
  const home = useHomeContent(),
    { products, loading: productsLoading } = useProducts(),
    settings = home.navStyles?.cart || {};
  const copy = Object.fromEntries(
    Object.entries({ ...CART_COPY, ...settings.copy }).map(([k, v]) => [
      k,
      locale === "vi" ? v : translatePhrase(v, locale),
    ]),
  );
  const acceptsWebsiteOrders = !home.loading && !home.error && availablePaymentMethods(home).length > 0;
  const support = contactLinks(home, "", home.productDetailStyles?.contactActions || {});
  const supportUrl = support.zalo || support.phone || support.email;
  const closedText = home.productDetailStyles?.purchaseOptions?.formLabels?.checkoutClosed || CHECKOUT_COPY.checkoutClosed;
  const popupDuration = Math.max(200, Math.min(700, Number(settings.popupDuration) || 420));
  const popupMotion = settings.popupAnimation !== false;
  const [restored] = useState(() =>
    typeof window === "undefined" ? null : cartRowsFromLink(window.location.search),
  );
  const [rows, setRows] = useState(() =>
      restored?.length ? mergeCartRows(readCartRows(), restored) : readCartRows(),
    ),
    [qtyDrafts, setQtyDrafts] = useState({}),
    [open, setOpen] = useState(() => Boolean(restored?.length)),
    [pending, setPending] = useState(null),
    [notice, setNotice] = useState(null),
    [undoEntry, setUndoEntry] = useState(null);
  const rowsRef = useRef(rows);
  // Mở từ email nhắc giỏ hàng: đã gộp sản phẩm vào giỏ, bỏ tham số khỏi địa chỉ để tải lại không cộng lặp.
  useEffect(() => {
    if (!restored) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("cart");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, [restored]);
  useEffect(() => {
    rowsRef.current = rows;
  }, [rows]);
  useEffect(() => {
    if (!undoEntry) return;
    const timer = setTimeout(() => setUndoEntry(null), 5000);
    return () => clearTimeout(timer);
  }, [undoEntry]);
  const nextAction = useRef(null);
  const loadAttempt = useRef(0);
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [loadError, setLoadError] = useState(false);
  useEffect(() => {
    if (open) loadOrderForm().catch(() => {});
  }, [open]);
  const finishClose = useCallback(() => {
    const action = nextAction.current;
    nextAction.current = null;
    setOpen(false);
    setClosing(false);
    setLoadError(false);
    setLoadingCheckout(false);
    action?.();
  }, []);
  const closeCart = useCallback((after) => {
    loadAttempt.current++;
    if (typeof after === "function") nextAction.current = after;
    setClosing(true);
  }, []);
  const currentCheckout = useRef(null);
  async function startCheckout(source) {
    const attempt = ++loadAttempt.current;
    setLoadingCheckout(true);
    setLoadError(false);
    try {
      const { default: Form } = await loadOrderForm();
      if (attempt !== loadAttempt.current) return;
      // Storage events and stock updates can still arrive while the drawer is locked.
      const changed = () => currentCheckout.current !== checkoutKey;
      if (changed()) {
        setLoadingCheckout(false);
        return;
      }
      closeCart(() => {
        if (changed()) setOpen(true);
        else setCheckoutItems({ items: checkoutableItems, source, Form });
      });
    } catch {
      if (attempt === loadAttempt.current) {
        setLoadingCheckout(false);
        setLoadError(true);
      }
    }
  }
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(rows));
    } catch {
      /* Cart remains usable without storage. */
    }
    window.dispatchEvent(
      new CustomEvent("orora-cart-count", { detail: rows.reduce((n, r) => n + r.quantity, 0) }),
    );
  }, [rows]);
  useEffect(() => {
    const sync = (e) => {
      if (e.key === CART_STORAGE_KEY) setRows(readCartRows());
    };
    const remove = (e) => {
      const id = e.detail?.id,
        variantId = e.detail?.variantId || "",
        qty = Number(e.detail?.quantity);
      if (!id) return;
      setRows((old) =>
        old.flatMap((r) => {
          if (!(r.id === id && r.variantId === variantId)) return [r];
          if (!Number.isInteger(qty) || qty <= 0) return [];
          const remaining = r.quantity - qty;
          return remaining > 0 ? [{ ...r, quantity: remaining }] : [];
        }),
      );
    };
    window.addEventListener("storage", sync);
    window.addEventListener("orora-cart-remove", remove);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("orora-cart-remove", remove);
    };
  }, []);
  // Bấm xuống nút giỏ trên thẻ sản phẩm: tải trước hộp chọn dung tích để mở ngay khi nhả tay.
  useEffect(() => {
    const warm = (event) => {
      if (event.target?.closest?.(".card-cart-button")) loadSelectionDialog().catch(() => {});
    };
    document.addEventListener("pointerdown", warm, { capture: true, passive: true });
    return () => document.removeEventListener("pointerdown", warm, true);
  }, []);
  useEffect(() => {
    const show = (e) => {
        if (e.detail?.toggle && open) {
          closeCart();
          return;
        }
        setClosing(false);
        setOpen(true);
      },
      add = (e) => {
        if (settings.enabled === false) return;
        const product = products.find((p) => p.id === e.detail.id);
        if (!product) return;
        const options = productVolumeOptions(product);
        if (options.length > 1) {
          setPending({ product, source: e.detail.source });
        } else addRow(product, options[0]?.id || "", 1, e.detail.source);
      };
    function addRow(product, variantId, amount, source) {
      const current = rowsRef.current;
      const existing = current.find((r) => r.id === product.id && r.variantId === variantId);
      if (existing ? existing.quantity >= 20 : current.length >= 100) return;
      setRows((old) => {
        const found = old.find((r) => r.id === product.id && r.variantId === variantId);
        return found
          ? old.map((r) => (r === found ? { ...r, quantity: Math.min(20, r.quantity + amount) } : r))
          : old.length < 100
            ? [...old, { id: product.id, variantId, quantity: amount }]
            : old;
      });
      trackShopEvent("add_cart");
      setNotice({
        id: Date.now(),
        image: product.image ? cdnSrc(product.image, THUMB) : "",
        name: product.name || "",
        variant: productVolumeOptions(product).find((v) => v.id === variantId)?.label || "",
      });
      if (settings.animation !== false)
        fly(source, cdnSrc(product.image, THUMB), {
          flyDuration: settings.flyDuration,
          flySparkle: settings.flySparkle,
          accent: settings.accent,
        });
    }
    const confirm = (e) => addRow(e.detail.product, e.detail.variantId, e.detail.quantity, e.detail.source);
    window.addEventListener("orora-cart-open", show);
    window.addEventListener("orora-cart-add", add);
    window.addEventListener("orora-cart-confirm", confirm);
    return () => {
      window.removeEventListener("orora-cart-open", show);
      window.removeEventListener("orora-cart-add", add);
      window.removeEventListener("orora-cart-confirm", confirm);
    };
  }, [
    products,
    settings.enabled,
    settings.animation,
    settings.flyDuration,
    settings.flySparkle,
    settings.accent,
    open,
    closeCart,
  ]);
  const toastDuration = cartToastSettings(settings).duration;
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), toastDuration);
    return () => clearTimeout(timer);
  }, [notice, toastDuration]);
  const stock = useStorefrontStock(
    rows.map((row) => row.id),
    open,
  );
  const resolved = rows.map((r) => ({ ...r, product: products.find((p) => p.id === r.id) }));
  const checkoutableItems = resolved.flatMap((r) => {
    const p = r.product;
    const stockKey = r.variantId ? `${r.id}__${r.variantId}` : r.id;
    if (!p || (stock[stockKey] ?? stock[r.id]) === "out") return [];
    const options = productVolumeOptions(p),
      option = options.find((v) => v.id === r.variantId);
    if (options.length && !option) return [];
    return [{ product: p, variantId: r.variantId, quantity: r.quantity }];
  });
  const total = checkoutableItems.reduce((sum, { product, variantId, quantity }) => {
    const option = productVolumeOptions(product).find((item) => item.id === variantId);
    const price = parseVndPrice(volumePriceText(product, option));
    return sum === null || price === null ? null : sum + price * quantity;
  }, 0);
  const checkoutKey = JSON.stringify([acceptsWebsiteOrders, total,
    checkoutableItems.map(({ product, variantId, quantity }) => [product.id, variantId, quantity])]);
  useLayoutEffect(() => { currentCheckout.current = checkoutKey; }, [checkoutKey]);
  const cartLocked = loadingCheckout || closing;
  const clearDraft = (rowKey) =>
    setQtyDrafts((prev) => {
      if (!(rowKey in prev)) return prev;
      const next = { ...prev };
      delete next[rowKey];
      return next;
    });
  if (settings.enabled === false || home.loading) return null;
  const checkoutBtnStyle = cartActionButtonStyle(settings.checkoutButton, { radius: 12, height: 46 });
  const removeBtnStyle = cartActionButtonStyle(settings.removeButton, { radius: 10, height: 36 });
  const detailBtnStyle = cartActionButtonStyle(settings.detailButton, { radius: 10, height: 36 });
  const nameStyle = toCss(settings.itemNameStyle, { responsive: true });
  const variantStyle = toCss(settings.itemVariantStyle, { responsive: true });
  const priceStyle = toCss(settings.itemPriceStyle, { responsive: true });
  const shippingStyle = toCss(settings.shippingNoteStyle, { responsive: true });
  const totalStyle = toCss(settings.totalStyle, { responsive: true });
  const headingStyle = toCss(settings.headingStyle, { responsive: true });
  const suggestedProducts = !rows.length ? products.slice(0, 3) : [];
  const cartButton = (
    <CartButton
      settings={settings}
      count={rows.reduce((n, r) => n + r.quantity, 0)}
      inNavbar={Boolean(cartHost)}
      onClick={() => {
        if (open) {
          closeCart();
          return;
        }
        setClosing(false);
        setOpen(true);
      }}
    />
  );
  return (
    <>
      {cartHost ? createPortal(cartButton, cartHost) : cartButton}
      <div className="cart-announcement" role="status" aria-live="polite">
        {notice && (
          <CartToast
            key={notice.id}
            notice={notice}
            settings={settings}
            copy={copy}
            onViewCart={() => {
              setNotice(null);
              setClosing(false);
              setOpen(true);
            }}
          />
        )}
      </div>
      {pending && (
        <Suspense fallback={null}>
          <CartSelectionDialog
            product={pending.product}
            source={pending.source}
            settings={settings}
            options={productVolumeOptions(pending.product)}
            onClose={() => setPending(null)}
            onConfirm={(selection) => {
              window.dispatchEvent(
                new CustomEvent("orora-cart-confirm", { detail: { ...pending, ...selection } }),
              );
              setPending(null);
            }}
          />
        </Suspense>
      )}
      {checkoutItems &&
        createPortal(
          <checkoutItems.Form
            key={checkoutItems.items.map((i) => `${i.product.id}:${i.variantId}:${i.quantity}`).join("|")}
            cartItems={checkoutItems.items}
            motionSource={checkoutItems.source}
            home={home}
            fromCart
            onClose={() => setCheckoutItems(null)}
          />,
          document.body,
        )}
      {open && (
        <ModalDialog
          panel="cart"
          desktopPlacement={settings.desktopPlacement === "bottom" ? "bottom" : "right"}
          motionEnabled={popupMotion}
          motionClosing={closing}
          onMotionClosed={finishClose}
          motionDuration={popupDuration}
          title={copy.title}
          className={`shop-cart${closing ? " is-closing" : ""}`}
          style={{ "--cart-popup-duration": `${popupDuration}ms`, ...cartModalStyle(settings) }}
          headingStyle={headingStyle}
          onClose={closeCart}
        >
          <div style={toCss(settings.text, { responsive: true })}>
            {undoEntry && (
              <div className="cart-undo-bar" role="status" inert={cartLocked}>
                <span>Đã xóa {undoEntry.name}</span>
                <button
                  type="button"
                  onClick={() => {
                    setRows((old) => {
                      const exists = old.some(
                        (item) => item.id === undoEntry.row.id && item.variantId === undoEntry.row.variantId,
                      );
                      if (exists) return old;
                      const next = [...old];
                      next.splice(Math.min(undoEntry.index, next.length), 0, undoEntry.row);
                      return next;
                    });
                    setUndoEntry(null);
                  }}
                >
                  Hoàn tác
                </button>
              </div>
            )}
            {!rows.length && (
              <div className="cart-empty-state">
                <p>{copy.empty}</p>
                <button
                  type="button"
                  className="cart-checkout-btn"
                  style={checkoutBtnStyle}
                  onClick={() => {
                    closeCart(() => navigate("/san-pham"));
                  }}
                >
                  {copy.shopNow}
                </button>
                {suggestedProducts.length > 0 && (
                  <div className="cart-suggestions">
                    <p className="cart-suggestions-title">Gợi ý dành cho bạn</p>
                    <div className="cart-suggestions-list">
                      {suggestedProducts.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="cart-suggestion-card"
                          onClick={() => {
                            closeCart(() => navigate(productPath(item, products)));
                          }}
                        >
                          {item.image ? (
                            <img src={cdnSrc(item.image, THUMB)} alt="" loading="lazy" decoding="async" />
                          ) : (
                            <span className="cart-image-placeholder" aria-hidden="true" />
                          )}
                          <span>
                            <strong>{item.name}</strong>
                            <small>
                              {parseVndPrice(item.price) !== null
                                ? formatVnd(parseVndPrice(item.price))
                                : item.price || "Xem chi tiết"}
                            </small>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            {resolved.map((r, index) => {
              const p = r.product,
                options = p ? productVolumeOptions(p) : [],
                option = options.find((v) => v.id === r.variantId),
                valid = p && (!options.length || option),
                stockKey = r.variantId ? `${r.id}__${r.variantId}` : r.id,
                out = (stock[stockKey] ?? stock[r.id]) === "out",
                rowKey = `${r.id}:${r.variantId}`,
                loadingRow = !p && productsLoading,
                unitPrice = valid ? parseVndPrice(volumePriceText(p, option)) : null,
                openProduct = p
                  ? () => {
                      closeCart(() =>
                        navigate(productPath(p, products), {
                          state: {
                            cartSelection: { productId: p.id, variantId: r.variantId, quantity: r.quantity },
                          },
                        }),
                      );
                    }
                  : undefined;
              return (
                <article className="cart-row" key={rowKey}>
                  {p?.image ? (
                    <button
                      type="button"
                      className="cart-thumb-link"
                      aria-label={`Xem ${p.name}`}
                      onClick={openProduct}
                    >
                      <img src={cdnSrc(p.image, THUMB)} alt="" />
                    </button>
                  ) : (
                    <div className="cart-image-placeholder" aria-hidden="true" />
                  )}
                  <div className="cart-row-body">
                    {p ? (
                      <Link
                        className="cart-title-link"
                        style={nameStyle}
                        to={productPath(p, products)}
                        state={{
                          cartSelection: { productId: p.id, variantId: r.variantId, quantity: r.quantity },
                        }}
                        onClick={(event) => {
                          if (
                            event.button === 0 &&
                            !event.metaKey &&
                            !event.ctrlKey &&
                            !event.shiftKey &&
                            !event.altKey
                          ) {
                            event.preventDefault();
                            openProduct();
                          }
                        }}
                      >
                        {p.name}
                      </Link>
                    ) : (
                      <strong style={nameStyle}>
                        {loadingRow ? "Đang tải sản phẩm…" : "Sản phẩm chưa khả dụng"}
                      </strong>
                    )}
                    <button
                      type="button"
                      className="cart-row-remove"
                      disabled={cartLocked}
                      aria-label={copy.remove + " " + (p?.name || r.id)}
                      title={copy.remove}
                      style={removeBtnStyle}
                      onClick={() => {
                        clearDraft(rowKey);
                        const removed = { id: r.id, variantId: r.variantId, quantity: r.quantity };
                        setUndoEntry({ row: removed, index, name: p?.name || "sản phẩm" });
                        setRows((old) => old.filter((_, i) => i !== index));
                      }}
                    >
                      <span aria-hidden="true">×</span>
                    </button>
                    {option && <p style={variantStyle}>{option.label}</p>}
                    <p className="cart-line-price" style={priceStyle}>
                      {out ? (
                        "Hết hàng"
                      ) : valid ? (
                        unitPrice === null ? (
                          "Liên hệ"
                        ) : (
                          <>
                            {formatVnd(unitPrice * r.quantity)}
                            {r.quantity > 1 && (
                              <small className="cart-unit-price">
                                {formatVnd(unitPrice)} × {r.quantity}
                              </small>
                            )}
                          </>
                        )
                      ) : loadingRow ? (
                        "Đang cập nhật…"
                      ) : (
                        "Vui lòng thêm lại sản phẩm"
                      )}
                    </p>
                    <div className="cart-row-actions">
                      <div className="cart-quantity">
                        <button
                          type="button"
                          aria-label={`${copy.decrease} ${p?.name || r.id}`}
                          disabled={cartLocked || out || r.quantity <= 1}
                          onClick={() => {
                            clearDraft(rowKey);
                            setRows((old) =>
                              old.map((row, i) =>
                                i === index ? { ...row, quantity: Math.max(1, row.quantity - 1) } : row,
                              ),
                            );
                          }}
                        >
                          −
                        </button>
                        <input
                          aria-label={`${copy.quantity} ${p?.name || r.id}`}
                          type="number"
                          min="1"
                          max="20"
                          disabled={cartLocked || out}
                          value={rowKey in qtyDrafts ? qtyDrafts[rowKey] : r.quantity}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setQtyDrafts((prev) => ({ ...prev, [rowKey]: raw }));
                            const parsed = Math.trunc(Number(raw));
                            if (raw.trim() !== "" && Number.isFinite(parsed) && parsed >= 1 && parsed <= 20)
                              setRows((old) =>
                                old.map((row, i) => (i === index ? { ...row, quantity: parsed } : row)),
                              );
                          }}
                          onBlur={() => {
                            const raw = qtyDrafts[rowKey];
                            if (raw !== undefined) {
                              const parsed = Math.trunc(Number(raw));
                              const nextQty =
                                Number.isFinite(parsed) && parsed >= 1 ? Math.min(20, parsed) : 1;
                              setRows((old) =>
                                old.map((row, i) => (i === index ? { ...row, quantity: nextQty } : row)),
                              );
                              clearDraft(rowKey);
                            }
                          }}
                        />
                        <button
                          type="button"
                          aria-label={`${copy.increase} ${p?.name || r.id}`}
                          disabled={cartLocked || out || r.quantity >= 20}
                          onClick={() => {
                            clearDraft(rowKey);
                            setRows((old) =>
                              old.map((row, i) =>
                                i === index ? { ...row, quantity: Math.min(20, row.quantity + 1) } : row,
                              ),
                            );
                          }}
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="cart-row-detail"
                        style={detailBtnStyle}
                        disabled={cartLocked || !valid}
                        onClick={openProduct}
                      >
                        {copy.order}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
            {rows.length > 0 && (
              <div className="cart-footer">
                <div className="cart-summary-card">
                  {!productsLoading && resolved.length > checkoutableItems.length && (
                    <p role="status">
                      Thanh toán {checkoutableItems.length} dòng sản phẩm ·{" "}
                      {resolved.length - checkoutableItems.length} dòng chưa thể mua
                    </p>
                  )}
                  {acceptsWebsiteOrders && <FreeShipProgress shipping={home.shippingSettings} total={total} settings={settings} />}
                  <p className="cart-footer-shipping">
                    <span style={shippingStyle}>{copy.shipping}</span>
                  </p>
                  <div className="cart-footer-total" style={totalStyle}>
                    <span>{copy.total}</span>
                    <strong>
                      {total === null ? (productsLoading ? "Đang tính…" : "Liên hệ") : formatVnd(total)}
                    </strong>
                  </div>
                </div>
                {!acceptsWebsiteOrders && !home.loading && <div className="cart-paused" role="status">
                  <span style={shippingStyle}>{translatePhrase(home.error ? "Chưa tải được thông tin cửa hàng." : closedText, locale)}</span>
                  {supportUrl && <a style={shippingStyle} href={supportUrl} target={support.zalo ? "_blank" : undefined} rel="noopener noreferrer">{translatePhrase("Liên hệ ORORA",locale)} ↗</a>}
                </div>}
                {acceptsWebsiteOrders && (
                  <button
                    type="button"
                    className="cart-checkout-btn"
                    style={checkoutBtnStyle}
                    aria-busy={loadingCheckout}
                    disabled={!checkoutableItems.length || cartLocked}
                    onClick={(event) => {
                      const source = event.currentTarget.getBoundingClientRect().toJSON();
                      startCheckout(source);
                    }}
                  >
                    {loadingCheckout ? "…" : copy.buyNow}
                  </button>
                )}
                {loadError && <p role="alert">Chưa tải được form. Bạn vui lòng thử lại.</p>}
              </div>
            )}
          </div>
        </ModalDialog>
      )}
    </>
  );
}
function fly(source, image, settings = {}) {
  const target = [...document.querySelectorAll("[data-cart-target]")].find(
    (el) => el.getBoundingClientRect().width > 0,
  );
  if (!target) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const duration = Math.max(400, Math.min(1200, Number(settings.flyDuration) || 750));
  const end = target.getBoundingClientRect();
  const start = source || end;
  const dot = document.createElement("div");
  dot.className = "cart-flying";
  if (image) {
    const img = document.createElement("img");
    img.src = image;
    img.alt = "";
    dot.append(img);
  }
  dot.style.left = `${start.x}px`;
  dot.style.top = `${start.y}px`;
  document.body.append(dot);
  const dx = end.x + end.width / 2 - start.x - 22,
    dy = end.y + end.height / 2 - start.y - 22;
  dot
    .animate(
      [
        { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1 },
        {
          transform: `translate(${dx * 0.45}px,${Math.min(-80, dy * 0.3)}px) scale(1.15) rotate(-8deg)`,
          opacity: 1,
          offset: 0.4,
        },
        { transform: `translate(${dx}px,${dy}px) scale(.25) rotate(6deg)`, opacity: 0.2 },
      ],
      { duration, easing: "cubic-bezier(.3,.1,.6,1)" },
    )
    .finished.then(() => {
      dot.remove();
      target.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.08)" },
          { transform: "scale(1)" },
        ],
        { duration: 240, easing: "cubic-bezier(.22,.8,.28,1)" },
      );
      target
        .querySelectorAll(".cart-count,.desktop-cart > span")
        .forEach((badge) =>
          badge.animate(
            [{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }],
            { duration: 220, easing: "cubic-bezier(.22,.8,.28,1)" },
          ),
        );
      if (settings.flySparkle !== false)
        burstAt(target.getBoundingClientRect(), {
          count: 8,
          spread: 34,
          petals: false,
          colors: [settings.accent || "#e2678f", "#f7b8d0", "#f3c98b"],
        });
    })
    .catch(() => dot.remove());
}
