import "../styles/product-detail.css";
import ModalDialog from "./ModalDialog";
import OrderTrackingDetails from "./OrderTrackingDetails";
import useHomeContent from "../hooks/useHomeContent";
import OrderTrackingSearch from "./OrderTrackingSearch";
import { trackingCopy, trackingTheme, trackingStyle, trackingTemplate } from "../lib/order-tracking-copy";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ORDER_STATUSES } from "../lib/order-tracking";
import { formatVnd, PAYMENT_LABELS } from "../lib/commerce";
import { useLocale, useStorefrontTranslate } from "../lib/i18n";
import { vnDateTime } from "../lib/vn-date";
const date = (value) => vnDateTime(value, "Chưa cập nhật");
export default function OrderTracking() {
  const locale = useLocale();
  const tr = useStorefrontTranslate();
  const location = useLocation();
  const home = useHomeContent();
  const copy = trackingCopy(home.orderTrackingText, locale);
  const styles = home.orderTrackingText?.styles || {},
    css = (key) => trackingStyle(styles, key);
  const urlCode = new URLSearchParams(location.search).get("code")?.trim() || "";
  const initialCode =
    typeof location.state?.code === "string" && location.state.code.trim()
      ? location.state.code.trim()
      : urlCode;
  const [code, setCode] = useState(initialCode);
  const [mode, setMode] = useState(initialCode ? "code" : "phone");
  const [phone, setPhone] = useState(typeof location.state?.phone === "string" ? location.state.phone : ""),
    [busy, setBusy] = useState(false),
    [orders, setOrders] = useState([]),
    [nextCursor, setNextCursor] = useState(null),
    [error, setError] = useState(""),
    [moreError, setMoreError] = useState("");
  const request = useRef(null),
    detailRequest = useRef(null),
    sequence = useRef(0),
    result = useRef(null);
  useEffect(() => {
    if (urlCode) {
      requestAnimationFrame(() => document.getElementById("lookup-code-phone")?.focus());
    }
  }, [urlCode]);
  useEffect(
    () => () => {
      sequence.current++;
      request.current?.abort();
      detailRequest.current?.abort();
    },
    [],
  );
  const edit = (setter) => (event) => {
    request.current?.abort();
    detailRequest.current?.abort();
    sequence.current++;
    setBusy(false);
    setLoadingCode("");
    setDetailErrors({});
    setOrders([]);
    setNextCursor(null);
    setSelectedCode(null);
    setStatus("all");
    setPage(1);
    setError("");
    setMoreError("");
    setter(event.target.value);
  };
  const [status, setStatus] = useState("all"),
    [page, setPage] = useState(1),
    [selectedCode, setSelectedCode] = useState(null),
    [detailSource, setDetailSource] = useState(null),
    [detailClosing, setDetailClosing] = useState(false),
    [loadingCode, setLoadingCode] = useState(""),
    [detailErrors, setDetailErrors] = useState({});
  const priority = Object.keys(ORDER_STATUSES);
  const filtered = orders
    .filter(
      (order) => status === "all" || (ORDER_STATUSES[order.status] ? order.status : "unknown") === status,
    )
    .sort((a, b) => {
      const rank = (value) => (priority.includes(value) ? priority.indexOf(value) : priority.length);
      return (
        (status === "all" ? rank(a.status) - rank(b.status) : 0) ||
        (b.createdAt || 0) - (a.createdAt || 0) ||
        a.code.localeCompare(b.code)
      );
    });
  const pageCount = Math.max(1, Math.ceil(filtered.length / 5));
  const activePage = Math.min(page, pageCount);
  const pageOrders = filtered.slice((activePage - 1) * 5, activePage * 5);
  const selected = orders.find((order) => order.code === selectedCode);
  const closeDetail = () => {
    if (!detailSource || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSelectedCode(null);
      setDetailClosing(false);
    } else setDetailClosing(true);
  };
  const lookup = async (cursor = null) => {
    if (busy) return;
    request.current?.abort();
    detailRequest.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const id = ++sequence.current;
    setBusy(true);
    setLoadingCode("");
    setDetailErrors({});
    setError("");
    setMoreError("");
    if (!cursor) {
      setOrders([]);
      setNextCursor(null);
      setSelectedCode(null);
      setDetailClosing(false);
      setStatus("all");
      setPage(1);
    }
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch("/api/order-tracking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: mode === "code" ? code.trim() : "",
          phone: phone.trim(),
          ...(cursor ? { cursor } : {}),
        }),
        cache: "no-store",
        signal: controller.signal,
      });
      const data = await response.json().catch((cause) => {
        if (cause?.name === "AbortError" || controller.signal.aborted) throw cause;
        return { message: "Chưa thể tra cứu lúc này. Vui lòng thử lại sau." };
      });
      if (!response.ok || (!Array.isArray(data.orders) && !data.order))
        throw new Error(data.message || "Chưa thể tra cứu. Vui lòng thử lại.");
      if (id === sequence.current) {
        setOrders((previous) => (cursor ? [...previous, ...data.orders] : data.orders || [data.order]));
        setNextCursor(data.nextCursor || null);
        if (!cursor) requestAnimationFrame(() => result.current?.focus());
      }
    } catch (cause) {
      if (id === sequence.current) {
        const msg =
          cause.name === "AbortError" || controller.signal.aborted
            ? "Tra cứu mất quá nhiều thời gian. Vui lòng thử lại."
            : cause instanceof TypeError
              ? "Chưa thể kết nối. Vui lòng kiểm tra mạng và thử lại."
              : cause.message || "Chưa thể tra cứu. Vui lòng thử lại.";
        if (cursor) setMoreError(msg);
        else setError(msg);
      }
    } finally {
      clearTimeout(timer);
      if (id === sequence.current) setBusy(false);
    }
  };
  const openDetail = async (order, source = null) => {
    if (order.productName !== undefined) {
      setDetailSource(source);
      setDetailClosing(false);
      setSelectedCode(order.code);
      return;
    }
    if (busy || loadingCode) return;
    detailRequest.current?.abort();
    const controller = new AbortController();
    detailRequest.current = controller;
    const id = sequence.current;
    setLoadingCode(order.code);
    setDetailErrors((prev) => {
      if (!prev[order.code]) return prev;
      const next = { ...prev };
      delete next[order.code];
      return next;
    });
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch("/api/order-tracking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: order.code, phone: phone.trim() }),
        cache: "no-store",
        signal: controller.signal,
      });
      const data = await response.json().catch((cause) => {
        if (cause?.name === "AbortError" || controller.signal.aborted) throw cause;
        return {};
      });
      if (id !== sequence.current) return;
      if (response.ok && data.order) {
        setOrders((prev) => prev.map((item) => (item.code === order.code ? data.order : item)));
        setDetailSource(source);
        setDetailClosing(false);
        setSelectedCode(order.code);
      } else {
        setDetailErrors((prev) => ({
          ...prev,
          [order.code]: data.message || "Chưa tải được chi tiết đơn hàng.",
        }));
      }
    } catch (cause) {
      if (id === sequence.current) {
        setDetailErrors((prev) => ({
          ...prev,
          [order.code]:
            cause?.name === "AbortError" || controller.signal.aborted
              ? "Tải chi tiết mất quá nhiều thời gian. Vui lòng thử lại."
              : cause instanceof TypeError
                ? "Chưa thể kết nối. Vui lòng kiểm tra mạng và thử lại."
                : "Chưa tải được chi tiết đơn hàng. Vui lòng thử lại.",
        }));
      }
    } finally {
      clearTimeout(timer);
      if (detailRequest.current === controller) detailRequest.current = null;
      if (id === sequence.current) setLoadingCode("");
    }
  };
  const switchMode = (key) => {
    if (key === mode) return;
    request.current?.abort();
    detailRequest.current?.abort();
    sequence.current++;
    setBusy(false);
    setLoadingCode("");
    setDetailErrors({});
    setOrders([]);
    setNextCursor(null);
    setSelectedCode(null);
    setDetailClosing(false);
    setStatus("all");
    setPage(1);
    setError("");
    setMoreError("");
    setMode(key);
  };
  return (
    <section
      className={`order-tracking-page${orders.length ? " has-results" : ""}`}
      style={trackingTheme(styles)}
    >
      <div className="order-tracking-topbar">
        <Link className="order-tracking-back" to="/" style={css("help")}>
          {copy.backLabel}
        </Link>
      </div>
      <header className="order-tracking-heading">
        <p className="product-eyebrow" style={css("eyebrow")}>
          {copy.eyebrow}
        </p>
        <h1 style={css("title")}>{copy.title}</h1>
        <p style={css("intro")}>{copy.intro}</p>
      </header>
      <OrderTrackingSearch
        copy={copy}
        styles={styles}
        mode={mode}
        code={code}
        phone={phone}
        busy={busy}
        error={error}
        onMode={switchMode}
        onCode={edit(setCode)}
        onPhone={edit(setPhone)}
        onSubmit={(event) => {
          event.preventDefault();
          if (mode === "code") {
            if (!code.trim() || !phone.trim()) {
              setError("Nhập mã đơn và số điện thoại (hoặc 4 số cuối) để tra cứu.");
              return;
            }
          } else if (!phone.trim()) {
            setError("Nhập số điện thoại để tra cứu.");
            return;
          }
          lookup();
        }}
      />
      {orders.length > 0 && (
        <div ref={result} tabIndex={-1} className="order-tracking-list" style={css("resultBody")}>
          <div className="order-tracking-list-head">
            <h2 style={css("resultTitle")}>{copy.resultTitle}</h2>
            <p className="order-tracking-result-count" role="status">
              {trackingTemplate(copy.resultSummary, { count: orders.length })}
            </p>
          </div>
          <div className="order-tracking-statuses" role="group" aria-label="Lọc theo tình trạng đơn hàng">
            {[
              ["all", copy.allLabel],
              ...Object.entries(ORDER_STATUSES),
              ...(orders.some((order) => !ORDER_STATUSES[order.status])
                ? [["unknown", "Đang cập nhật"]]
                : []),
            ].map(([key, label]) => (
              <button
                type="button"
                key={key}
                aria-pressed={status === key}
                onClick={() => {
                  setStatus(key);
                  setPage(1);
                }}
              >
                {tr(label)}
                <span>
                  {key === "all"
                    ? orders.length
                    : orders.filter(
                        (order) => (ORDER_STATUSES[order.status] ? order.status : "unknown") === key,
                      ).length}
                </span>
              </button>
            ))}
          </div>
          <div className="order-tracking-summaries">
            {pageOrders.map((order) => (
              <article key={order.code} className="order-tracking-summary" style={css("resultBody")}>
                <div className="order-tracking-summary-code">
                  <strong className="tracking-summary-code-text">{order.code}</strong>
                  <small>{date(order.createdAt)}</small>
                </div>
                <div className="order-tracking-summary-product">
                  {order.productName ? (
                    <span>{order.productName}</span>
                  ) : (
                    <span>
                      {order.quantity != null ? `${copy.quantityLabel}: ${order.quantity}` : copy.detailLabel}
                    </span>
                  )}
                  <small>
                    {order.productName
                      ? [
                          order.variantLabel,
                          order.quantity != null ? `${copy.quantityLabel}: ${order.quantity}` : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")
                      : ""}
                  </small>
                </div>
                <div className="order-tracking-summary-state">
                  <strong className="tracking-status-pill" data-status={order.status || "unknown"}>
                    {tr(ORDER_STATUSES[order.status] || "Đang cập nhật")}
                  </strong>
                  <span className="tracking-summary-price">
                    {order.totalAmount == null ? copy.pendingTotalLabel : formatVnd(order.totalAmount)}
                  </span>
                  <small
                    className="order-tracking-payment"
                    data-payment={order.paymentStatus || "unpaid"}
                    aria-label={copy.paymentLabel}
                  >
                    {[
                      order.paymentStatus === "paid"
                        ? copy.paidLabel
                        : order.paymentStatus === "refunded"
                          ? copy.refundedLabel
                          : copy.unpaidLabel,
                      tr(PAYMENT_LABELS[order.paymentMethod]),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </div>
                <button
                  type="button"
                  className="order-tracking-detail-btn"
                  disabled={busy || Boolean(loadingCode)}
                  aria-busy={loadingCode === order.code}
                  onClick={(event) => openDetail(order, event.currentTarget.getBoundingClientRect().toJSON())}
                  aria-label={`Xem chi tiết đơn ${order.code}`}
                >
                  <span>{loadingCode === order.code ? tr("Đang tải…") : copy.detailLabel}</span>
                  <span aria-hidden="true">→</span>
                </button>
                {detailErrors[order.code] && (
                  <p className="order-tracking-row-error" role="alert">
                    {detailErrors[order.code]}
                  </p>
                )}
              </article>
            ))}
          </div>
          {!filtered.length && <p className="order-tracking-help">{copy.emptyFilterLabel}</p>}
          {pageCount > 1 && (
            <div className="order-tracking-pagination">
              <button type="button" disabled={activePage === 1} onClick={() => setPage(activePage - 1)}>
                {copy.previousLabel}
              </button>
              <span>{trackingTemplate(copy.pageLabel, { page: activePage, pages: pageCount })}</span>
              <button
                type="button"
                disabled={activePage === pageCount}
                onClick={() => setPage(activePage + 1)}
              >
                {copy.nextLabel}
              </button>
            </div>
          )}
          {nextCursor && (
            <>
              <p className="order-tracking-help">{copy.moreHelp}</p>
              <button
                className="order-tracking-more"
                aria-busy={busy}
                type="button"
                disabled={busy}
                onClick={() => lookup(nextCursor)}
              >
                {busy ? copy.moreLoadingLabel : copy.moreLabel}
              </button>
              {moreError && (
                <p className="order-tracking-error" role="alert">
                  {moreError}
                </p>
              )}
            </>
          )}
        </div>
      )}
      {selected && (
        <ModalDialog
          title={`Đơn hàng ${selected.code}`}
          className="order-tracking-modal"
          motionSource={detailSource}
          motionClosing={detailClosing}
          onMotionClosed={() => {
            setSelectedCode(null);
            setDetailClosing(false);
          }}
          style={{ ...trackingTheme(styles), ...css("resultBody") }}
          headingStyle={css("resultTitle")}
          onClose={closeDetail}
        >
          <OrderTrackingDetails order={selected} copy={copy} styles={styles} home={home} />
        </ModalDialog>
      )}
    </section>
  );
}
