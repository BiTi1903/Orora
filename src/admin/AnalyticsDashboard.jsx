import SalesReport from "./SalesReport";
import { useId, useState } from "react";
import { formatVnd } from "../lib/commerce";
import { InfoTip, KpiCard, KpiRow } from "./AnalyticsKit";
import { METRIC_HELP, formatAxisCount, formatAxisMoney, formatCount, formatPct, keyMetrics, useAnalyticsReport } from "./analytics-metrics";

const PRESETS = [
  { key: "today", days: 1, offset: 0, label: "Hôm nay" },
  { key: "yesterday", days: 1, offset: 1, label: "Hôm qua" },
  { key: "7d", days: 7, offset: 0, label: "7 ngày" },
  { key: "14d", days: 14, offset: 0, label: "14 ngày" },
  { key: "30d", days: 30, offset: 0, label: "30 ngày" },
  { key: "90d", days: 90, offset: 0, label: "90 ngày" },
];

const TRAFFIC_FIELDS = [
  { key: "pageViews", label: "Lượt xem", color: "#b8446d" },
  { key: "visitors", label: "Khách", color: "#4f7cac" },
  { key: "productClicks", label: "Bấm sản phẩm", color: "#d4832a" },
];

const shortDay = (day) => `${day.slice(8)}/${day.slice(5, 7)}`;
const fullDay = (day) => day.split("-").reverse().join("/");

function niceCeiling(peak, money = false) {
  const floor = money ? 100000 : 4;
  if (!Number.isFinite(peak) || peak <= 0) return floor;
  const target = Math.max(peak, floor);
  const exp = Math.pow(10, Math.floor(Math.log10(target)));
  const fraction = target / exp;
  let nice = 10;
  if (fraction <= 1) nice = 1;
  else if (fraction <= 1.5) nice = 1.5;
  else if (fraction <= 2) nice = 2;
  else if (fraction <= 2.5) nice = 2.5;
  else if (fraction <= 4) nice = 4;
  else if (fraction <= 5) nice = 5;
  else if (fraction <= 8) nice = 8;
  return Math.ceil(nice * exp);
}

function csvSafeCell(value) {
  const text = String(value ?? "");
  const guarded = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${guarded.replace(/"/g, '""')}"`;
}

function RevenueBarChart({ series }) {
  const [activeIndex, setActiveIndex] = useState(-1);
  const tooltipId = useId();
  const barGradId = useId();
  const hasRevenue = series.some((day) => (day.paidAmount || 0) > 0 || (day.paidOrders || 0) > 0);
  const peak = Math.max(0, ...series.map((day) => day.paidAmount || 0));
  const totalRevenue = series.reduce((sum, day) => sum + (day.paidAmount || 0), 0);
  const max = niceCeiling(peak, true);
  const padLeft = 58;
  const padRight = 18;
  const plotTop = 24;
  const plotBottom = 192;
  const plotHeight = plotBottom - plotTop;
  const plotWidth = series.length > 30 ? Math.max(600, padLeft + padRight + series.length * 18) : 600;
  const innerWidth = plotWidth - padLeft - padRight;
  const step = innerWidth / Math.max(1, series.length);
  const barWidth = Math.max(6, Math.min(30, step * 0.58));
  const xCenter = (i) => padLeft + step * i + step / 2;
  const y = (val) => plotBottom - (Math.max(0, val) / max) * plotHeight;
  const active = activeIndex >= 0 ? series[activeIndex] : null;
  const labelEvery = Math.max(1, Math.ceil(series.length / Math.max(2, Math.floor(innerWidth / 64))));

  return (
    <div className="admin-card analytics-chart-card">
      <div className="analytics-card-head">
        <div>
          <h3>Doanh thu theo ngày <InfoTip text={METRIC_HELP.revenue} label="Doanh thu" /></h3>
          <p className="analytics-card-sub">
            Tổng kỳ: <strong>{formatVnd(totalRevenue)}</strong>
            {peak > 0 ? ` · Ngày cao nhất: ${formatVnd(peak)}` : ""}
          </p>
        </div>
        <div className="analytics-legend">
          <span>
            <i style={{ background: "#b8446d" }} />
            Doanh thu
          </span>
        </div>
      </div>

      {!hasRevenue ? (
        <div className="analytics-empty">
          Chưa có đơn hàng đã thanh toán trong khoảng thời gian này.
        </div>
      ) : (
        <div className="analytics-chart-scroll" tabIndex="0" role="region" aria-label="Biểu đồ doanh thu theo ngày">
          <div
            className="analytics-plot"
            style={{ width: series.length > 30 ? `max(100%, ${plotWidth}px)` : "100%" }}
            onMouseLeave={() => setActiveIndex(-1)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setActiveIndex(-1);
            }}
          >
            <svg
              className="analytics-chart"
              viewBox={`0 0 ${plotWidth} 230`}
              role="group"
              aria-label="Biểu đồ cột doanh thu đã thanh toán theo ngày"
            >
              <defs>
                <linearGradient id={barGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#b8446d" />
                  <stop offset="100%" stopColor="#e07a9f" />
                </linearGradient>
              </defs>
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const tickVal = Math.round(max * ratio);
                const yPos = y(tickVal);
                return (
                  <g key={ratio}>
                    <line
                      x1={padLeft}
                      x2={plotWidth - padRight}
                      y1={yPos}
                      y2={yPos}
                      stroke={ratio === 0 ? "#dfc9d4" : "#f2e7ec"}
                      strokeDasharray={ratio === 0 ? undefined : "4 4"}
                    />
                    <text x={padLeft - 8} y={yPos + 4} textAnchor="end">
                      {formatAxisMoney(tickVal)}
                    </text>
                  </g>
                );
              })}

              {series.map((day, i) => {
                const val = day.paidAmount || 0;
                const cx = xCenter(i);
                const barH = val > 0 ? Math.max(4, plotBottom - y(val)) : 0;
                const isActive = activeIndex === i;
                return (
                  <g key={day.day}>
                    {isActive && (
                      <rect
                        x={cx - step / 2}
                        y={plotTop}
                        width={step}
                        height={plotHeight}
                        fill="#b8446d"
                        fillOpacity="0.06"
                        rx="4"
                        pointerEvents="none"
                      />
                    )}
                    {barH > 0 ? (
                      <rect
                        x={cx - barWidth / 2}
                        y={plotBottom - barH}
                        width={barWidth}
                        height={barH}
                        rx={Math.min(6, barWidth / 2)}
                        fill={isActive ? "#8f2c52" : `url(#${barGradId})`}
                        pointerEvents="none"
                      />
                    ) : (
                      <line
                        x1={cx - Math.min(6, barWidth / 2)}
                        x2={cx + Math.min(6, barWidth / 2)}
                        y1={plotBottom - 1}
                        y2={plotBottom - 1}
                        stroke="#e3cfd8"
                        strokeWidth="2"
                        strokeLinecap="round"
                        pointerEvents="none"
                      />
                    )}
                    <rect
                      className="analytics-point-target"
                      x={cx - step / 2}
                      y={plotTop}
                      width={step}
                      height={plotHeight + 24}
                      fill="transparent"
                      tabIndex="0"
                      role="button"
                      aria-describedby={isActive ? tooltipId : undefined}
                      aria-label={`${fullDay(day.day)}: ${formatVnd(val)}, ${day.paidOrders || 0} đơn`}
                      onMouseEnter={() => setActiveIndex(i)}
                      onFocus={() => setActiveIndex(i)}
                      onBlur={() => setActiveIndex(-1)}
                      onClick={() => setActiveIndex(i)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setActiveIndex(i);
                        }
                      }}
                    />
                  </g>
                );
              })}

              {series.map((day, i) => {
                const show = i === 0 || i === series.length - 1 || i % labelEvery === 0;
                if (!show && activeIndex !== i) return null;
                const cx = xCenter(i);
                if (activeIndex === i) {
                  return (
                    <g key={`lbl-${day.day}`} pointerEvents="none">
                      <rect x={cx - 26} y="200" width="52" height="22" rx="6" fill="#b8446d" />
                      <text className="analytics-crosshair-label" x={cx} y="215" textAnchor="middle">
                        {shortDay(day.day)}
                      </text>
                    </g>
                  );
                }
                return (
                  <text key={`lbl-${day.day}`} x={cx} y="216" textAnchor="middle">
                    {shortDay(day.day)}
                  </text>
                );
              })}
            </svg>

            {active && (
              <div
                id={tooltipId}
                className="analytics-tooltip"
                role="tooltip"
                style={{ left: `clamp(112px, ${(xCenter(activeIndex) / plotWidth) * 100}%, calc(100% - 112px))` }}
              >
                <strong>{fullDay(active.day)}</strong>
                <span>
                  <i style={{ background: "#b8446d" }} />
                  Doanh thu
                  <b>{formatVnd(active.paidAmount || 0)}</b>
                </span>
                <span>
                  <i style={{ background: "#6e4e5c" }} />
                  Đơn thanh toán
                  <b>{(active.paidOrders || 0).toLocaleString("vi-VN")}</b>
                </span>
                {(active.paidOrders || 0) > 0 && (
                  <span>
                    <i style={{ background: "#d4832a" }} />
                    TB / đơn
                    <b>{formatVnd(Math.round((active.paidAmount || 0) / active.paidOrders))}</b>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TrafficLineChart({ series }) {
  const [visibleKeys, setVisibleKeys] = useState(() => TRAFFIC_FIELDS.map((f) => f.key));
  const [activeIndex, setActiveIndex] = useState(-1);
  const tooltipId = useId();
  const gradientId = useId();

  const activeFields = TRAFFIC_FIELDS.filter((field) => visibleKeys.includes(field.key));
  const hasTraffic = series.some((day) => activeFields.some((field) => Number.isFinite(day[field.key])));

  const toggleField = (key) => {
    setVisibleKeys((current) => {
      if (current.includes(key)) {
        return current.length > 1 ? current.filter((item) => item !== key) : current;
      }
      return [...current, key];
    });
  };

  const peak = Math.max(
    0,
    ...series.flatMap((day) => activeFields.map((field) => (Number.isFinite(day[field.key]) ? day[field.key] : 0))),
  );
  const max = niceCeiling(peak, false);
  const padLeft = 48;
  const padRight = 20;
  const plotTop = 24;
  const plotBottom = 192;
  const plotHeight = plotBottom - plotTop;
  const plotWidth = series.length > 30 ? Math.max(600, padLeft + padRight + (series.length - 1) * 20) : 600;
  const innerWidth = plotWidth - padLeft - padRight;
  const x = (i) =>
    series.length <= 1 ? padLeft + innerWidth / 2 : padLeft + (i / (series.length - 1)) * innerWidth;
  const y = (val) => plotBottom - (Math.max(0, val) / max) * plotHeight;
  const active = activeIndex >= 0 ? series[activeIndex] : null;
  const labelEvery = Math.max(1, Math.ceil(series.length / Math.max(2, Math.floor(innerWidth / 70))));

  const primaryField = activeFields[0];
  const primarySegments = primaryField
    ? series
        .reduce((segments, day, i) => {
          if (!Number.isFinite(day[primaryField.key])) {
            if (segments.at(-1)?.length) segments.push([]);
            return segments;
          }
          if (!segments.length) segments.push([]);
          segments.at(-1).push({ x: x(i), y: y(day[primaryField.key]) });
          return segments;
        }, [])
        .filter((segment) => segment.length > 1)
    : [];

  const inspect = (event) => {
    const svg = event.currentTarget;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    if (point.x < padLeft - 8 || point.x > plotWidth - padRight + 8 || point.y < plotTop || point.y > plotBottom) {
      setActiveIndex(-1);
      return;
    }
    const idx =
      series.length <= 1
        ? 0
        : Math.max(
            0,
            Math.min(series.length - 1, Math.round(((point.x - padLeft) / innerWidth) * (series.length - 1))),
          );
    setActiveIndex(idx);
  };

  return (
    <div className="admin-card analytics-chart-card">
      <div className="analytics-card-head">
        <div>
          <h3>Lượt truy cập</h3>
          <p className="analytics-card-sub">Bấm nhãn để bật/tắt từng đường</p>
        </div>
        <div className="analytics-legend" role="group" aria-label="Bật tắt đường dữ liệu truy cập">
          {TRAFFIC_FIELDS.map((field) => {
            const on = visibleKeys.includes(field.key);
            return (
              <button
                key={field.key}
                type="button"
                className={`analytics-legend-btn${on ? " is-on" : ""}`}
                aria-pressed={on}
                onClick={() => toggleField(field.key)}
              >
                <i style={{ background: field.color }} />
                {field.label}
              </button>
            );
          })}
        </div>
      </div>

      {!hasTraffic ? (
        <div className="analytics-empty">Chưa ghi nhận dữ liệu truy cập trong khoảng thời gian này.</div>
      ) : (
        <div className="analytics-chart-scroll" tabIndex="0" role="region" aria-label="Biểu đồ lượt truy cập theo ngày">
          <div
            className="analytics-plot"
            style={{ width: series.length > 30 ? `max(100%, ${plotWidth}px)` : "100%" }}
            onMouseLeave={() => setActiveIndex(-1)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setActiveIndex(-1);
            }}
          >
            <svg
              className="analytics-chart"
              viewBox={`0 0 ${plotWidth} 230`}
              role="group"
              aria-label="Biểu đồ đường lượt xem, khách và bấm sản phẩm theo ngày"
              onMouseMove={inspect}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={primaryField?.color || "#b8446d"} stopOpacity="0.16" />
                  <stop offset="100%" stopColor={primaryField?.color || "#b8446d"} stopOpacity="0.01" />
                </linearGradient>
              </defs>
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const tickVal = Math.round(max * ratio);
                const yPos = y(tickVal);
                return (
                  <g key={ratio}>
                    <line
                      x1={padLeft}
                      x2={plotWidth - padRight}
                      y1={yPos}
                      y2={yPos}
                      stroke={ratio === 0 ? "#dfc9d4" : "#f2e7ec"}
                      strokeDasharray={ratio === 0 ? undefined : "4 4"}
                    />
                    <text x={padLeft - 8} y={yPos + 4} textAnchor="end">
                      {formatAxisCount(tickVal)}
                    </text>
                  </g>
                );
              })}

              {primarySegments.map((seg, i) => {
                const area = `M ${seg[0].x} ${plotBottom} ${seg.map((pt) => `L ${pt.x} ${pt.y}`).join(" ")} L ${seg.at(-1).x} ${plotBottom} Z`;
                return <path key={i} d={area} fill={`url(#${gradientId})`} pointerEvents="none" />;
              })}

              {active && (
                <g className="analytics-crosshair" pointerEvents="none" aria-hidden="true">
                  <line
                    x1={x(activeIndex)}
                    x2={x(activeIndex)}
                    y1={plotTop}
                    y2={plotBottom}
                    stroke="#b8446d"
                    strokeDasharray="4 4"
                    strokeOpacity="0.5"
                  />
                  <rect x={x(activeIndex) - 26} y="200" width="52" height="22" rx="6" fill="#b8446d" />
                  <text className="analytics-crosshair-label" x={x(activeIndex)} y="215" textAnchor="middle">
                    {shortDay(active.day)}
                  </text>
                </g>
              )}

              {activeFields.map((field) => (
                <g key={field.key}>
                  {series
                    .reduce((segments, day, i) => {
                      if (!Number.isFinite(day[field.key])) {
                        if (segments.at(-1)?.length) segments.push([]);
                        return segments;
                      }
                      if (!segments.length) segments.push([]);
                      segments.at(-1).push(`${x(i)},${y(day[field.key])}`);
                      return segments;
                    }, [])
                    .filter((segment) => segment.length > 1)
                    .map((segment, i) => (
                      <polyline
                        key={i}
                        fill="none"
                        stroke={field.color}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={segment.join(" ")}
                      />
                    ))}
                  {series.map(
                    (day, i) =>
                      Number.isFinite(day[field.key]) && (
                        <circle
                          key={day.day}
                          cx={x(i)}
                          cy={y(day[field.key])}
                          r={activeIndex === i ? 5 : 3}
                          fill={activeIndex === i ? "#ffffff" : field.color}
                          stroke={field.color}
                          strokeWidth={activeIndex === i ? 2.5 : 0}
                          pointerEvents="none"
                        />
                      ),
                  )}
                </g>
              ))}

              {series.map((day, i) => (
                <rect
                  key={`hit-${day.day}`}
                  className="analytics-point-target"
                  x={x(i) - Math.max(8, innerWidth / Math.max(2, series.length * 2))}
                  y={plotTop}
                  width={Math.max(16, innerWidth / Math.max(1, series.length))}
                  height={plotHeight}
                  fill="transparent"
                  tabIndex="0"
                  role="button"
                  aria-describedby={activeIndex === i ? tooltipId : undefined}
                  aria-label={`${fullDay(day.day)}: ${activeFields.map((f) => `${f.label} ${day[f.key] ?? "chưa có"}`).join(", ")}`}
                  onFocus={() => setActiveIndex(i)}
                  onBlur={() => setActiveIndex(-1)}
                  onClick={() => setActiveIndex(i)}
                />
              ))}

              {series
                .map((_, i) => i)
                .filter((i) => i === 0 || i === series.length - 1 || i % labelEvery === 0)
                .map((i) => (
                  <text
                    style={activeIndex === i ? { visibility: "hidden" } : undefined}
                    key={i}
                    x={x(i)}
                    y="216"
                    textAnchor="middle"
                  >
                    {shortDay(series[i].day)}
                  </text>
                ))}
            </svg>

            {active && (
              <div
                id={tooltipId}
                className="analytics-tooltip"
                role="tooltip"
                style={{ left: `clamp(112px, ${(x(activeIndex) / plotWidth) * 100}%, calc(100% - 112px))` }}
              >
                <strong>{fullDay(active.day)}</strong>
                {activeFields.map((field) => (
                  <span key={field.key}>
                    <i style={{ background: field.color }} />
                    {field.label}
                    <b>
                      {Number.isFinite(active[field.key])
                        ? active[field.key].toLocaleString("vi-VN")
                        : "—"}
                    </b>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const FUNNEL_COLORS = ["#b8446d", "#c45a80", "#d07394", "#dc8ea9", "#5f8f6b"];

function PurchaseFunnel({ steps, funnel }) {
  const first = steps[0]?.value || 0;
  return <div className="admin-card analytics-funnel">
    <div className="analytics-card-head"><div>
      <h3>Phễu mua hàng <InfoTip text="Mỗi bước là số lượt trong kỳ. % bên phải = so với bước ngay trước. Khách bấm “Mua ngay” có thể bỏ qua bước giỏ hàng." label="Phễu mua hàng" /></h3>
      <p className="analytics-card-sub">Từ lượt ghé thăm đến đơn đã thanh toán</p>
    </div></div>
    <ol className="funnel-steps">
      {steps.map((step, index) => {
        const previous = index ? steps[index - 1].value : null;
        const width = first > 0 ? Math.max(3, Math.min(100, (step.value / first) * 100)) : 0;
        return <li key={step.key}>
          <span className="funnel-label">{step.label}</span>
          <span className="funnel-bar"><i style={{ width: `${width}%`, background: FUNNEL_COLORS[index] }} /></span>
          <strong className="funnel-value">{formatCount(step.value)}</strong>
          <span className="funnel-rate">{index > 0 && previous > 0 ? formatPct((step.value / previous) * 100) : ""}</span>
        </li>;
      })}
    </ol>
    {funnel && <details className="analytics-notes"><summary>Xem theo thiết bị</summary>
      <div className="analytics-data-scroll"><table className="admin-table analytics-table"><thead><tr><th>Bước</th><th className="num">Điện thoại</th><th className="num">Máy tính</th></tr></thead><tbody>
        {Object.entries({ product_view: "Xem sản phẩm", add_cart: "Thêm vào giỏ", checkout_start: "Mở trang đặt hàng", order_success: "Đặt hàng thành công" }).map(([key, label]) => <tr key={key}><th>{label}</th><td className="num">{formatCount(funnel.mobile?.[key])}</td><td className="num">{formatCount(funnel.desktop?.[key])}</td></tr>)}
      </tbody></table></div>
    </details>}
  </div>;
}

function TopRevenueProducts({ products }) {
  const top = (products || []).filter((item) => item.revenue > 0).slice(0, 8);
  const max = Math.max(1, ...top.map((item) => item.revenue));
  return <div className="admin-card">
    <div className="analytics-card-head"><div>
      <h3>Sản phẩm bán chạy <InfoTip text="Xếp theo doanh thu. Doanh thu của đơn nhiều sản phẩm được chia theo giá trị từng dòng." label="Sản phẩm bán chạy" /></h3>
      <p className="analytics-card-sub">Theo doanh thu trong kỳ</p>
    </div></div>
    {!top.length ? <p className="admin-muted">Chưa có đơn đã thanh toán trong kỳ này.</p> : <div className="analytics-products">
      {top.map((item, index) => <div className="analytics-product-row" key={item.id}>
        <div className="analytics-product-title">
          <span className="analytics-product-name"><em className={`analytics-rank${index < 3 ? " is-top" : ""}`}>#{index + 1}</em>{item.name}</span>
          <strong>{formatVnd(item.revenue)} · {formatCount(item.units)} sp</strong>
        </div>
        <div className="analytics-bar is-revenue"><i style={{ width: `${Math.max(4, Math.round((item.revenue / max) * 100))}%` }} /></div>
      </div>)}
    </div>}
  </div>;
}

export default function AnalyticsDashboard() {
  const [rangeKey, setRangeKey] = useState("7d");
  const range = PRESETS.find((preset) => preset.key === rangeKey) || PRESETS[2];
  const days = range.days;
  const offset = range.offset;
  const [revision, setRevision] = useState(0);
  const state = useAnalyticsReport(days, revision, offset);
  const busy = Boolean(state.loading);
  const error = state.error || "";
  const data = state.data || null;
  const series = data?.series || [];
  const metrics = keyMetrics(data);
  const daily = data?.sales?.daily?.length === series.length ? data.sales.daily : null;
  const chartSeries = daily ? series.map((day, index) => ({ ...day, paidAmount: daily[index].revenue, paidOrders: daily[index].paidOrders })) : series;
  const funnelTotal = (stage) => (data?.funnel ? (data.funnel.mobile?.[stage] || 0) + (data.funnel.desktop?.[stage] || 0) : 0);
  const funnelSteps = [
    { key: "visitors", label: "Khách truy cập", value: metrics.visitors },
    { key: "clicks", label: "Bấm vào sản phẩm", value: metrics.productClicks },
    { key: "cart", label: "Thêm vào giỏ", value: funnelTotal("add_cart") },
    { key: "orders", label: "Đặt hàng", value: metrics.orders },
    { key: "paid", label: "Đã thanh toán", value: metrics.paidOrders },
  ];
  const interest = data?.products || [];
  const maxClicks = Math.max(1, ...interest.map((p) => Math.max(p.clicks || 0, p.views || 0)));
  const compareLabel = "so với kỳ trước";

  const selectRange = (nextKey) => { if (nextKey !== rangeKey) setRangeKey(nextKey); };

  const exportCsv = () => {
    if (!series.length) return;
    const header = ["Ngày", "Doanh thu (VND)", "Đơn hàng", "Đơn đã thanh toán", "Lượt xem", "Khách", "Bấm sản phẩm"];
    const rows = [...chartSeries].reverse().map((day, index) => [
      fullDay(day.day), day.paidAmount || 0, daily ? daily[series.length - 1 - index].orders : "", day.paidOrders || 0, day.pageViews ?? "", day.visitors ?? "", day.productClicks ?? "",
    ]);
    const csv = `\uFEFF${[header, ...rows].map((row) => row.map(csvSafeCell).join(",")).join("\n")}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `orora-thong-ke-${range.key}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="analytics-dashboard">
      <div className="analytics-toolbar">
        <p className="admin-muted analytics-meta" role={busy ? "status" : undefined}>
          {busy
            ? "Đang tổng hợp thống kê…"
            : data
              ? `Cập nhật ${new Date(data.updatedAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })} · Giờ Việt Nam`
              : "Số liệu thực tế theo ngày Việt Nam"}
        </p>
        <div className="analytics-controls">
          <div className="analytics-presets" role="group" aria-label="Chọn khoảng thời gian">
            {PRESETS.map((preset) => (
              <button key={preset.key} type="button" aria-pressed={rangeKey === preset.key} onClick={() => selectRange(preset.key)}>{preset.label}</button>
            ))}
          </div>
          {series.length > 0 && <button type="button" className="admin-btn" onClick={exportCsv}>Xuất CSV</button>}
          <button type="button" className="admin-btn" aria-busy={busy} disabled={busy} onClick={() => setRevision((n) => n + 1)}>Tải lại</button>
        </div>
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}

      {busy && (
        <div className="analytics-skeleton" aria-hidden="true">
          <div className="kpi-row">{Array.from({ length: 4 }).map((_, idx) => <div className="admin-card analytics-skeleton-card" key={idx} />)}</div>
          <div className="analytics-charts"><div className="admin-card analytics-skeleton-chart" /><div className="admin-card analytics-skeleton-chart" /></div>
        </div>
      )}

      {data && !busy && (
        <>
          <KpiRow metrics={metrics} />
          <div className="kpi-row is-secondary">
            <KpiCard label="Khách truy cập" help={METRIC_HELP.visitors} value={formatCount(metrics.visitors)} change={metrics.change.visitors} compareLabel={compareLabel} trend={metrics.trend.visitors} note={metrics.hasTraffic ? undefined : "Chưa có dữ liệu truy cập"} />
            <KpiCard label="Lượt xem trang" help={METRIC_HELP.pageViews} value={formatCount(metrics.pageViews)} change={metrics.change.pageViews} compareLabel={compareLabel} trend={metrics.trend.pageViews} note={metrics.hasTraffic ? undefined : "Chưa có dữ liệu truy cập"} />
            {metrics.returningRate != null && <KpiCard label="Khách quay lại" help={METRIC_HELP.returning} value={formatPct(metrics.returningRate)} change={metrics.change.returning} compareLabel={compareLabel} detail={metrics.buyers ? `${formatCount(metrics.returningBuyers)} khách quay lại · ${formatCount(metrics.newBuyers)} khách mới` : "Chưa có khách đặt trong kỳ"} />}
          </div>

          {series.reduce((sum, day) => sum + (day.unpricedPaid || 0), 0) > 0 && (
            <p className="admin-context-note">Có {series.reduce((sum, day) => sum + (day.unpricedPaid || 0), 0)} đơn đã thanh toán nhưng chưa chốt tổng tiền (chưa cộng vào doanh thu).</p>
          )}

          <div className="analytics-charts">
            <RevenueBarChart series={chartSeries} />
            <TrafficLineChart series={series} />
          </div>

          <div className="analytics-charts">
            <PurchaseFunnel steps={funnelSteps} funnel={data.funnel} />
            <TopRevenueProducts products={data.sales?.products} />
          </div>

          {data.sales && <SalesReport days={days} sales={data.sales} />}

          <div className="admin-card">
            <div className="analytics-card-head">
              <div>
                <h3>Sản phẩm được xem nhiều</h3>
                <p className="analytics-card-sub">Theo lượt bấm và lượt xem trang chi tiết</p>
              </div>
            </div>
            {!interest.length ? (
              <p className="admin-muted">Chưa ghi nhận lượt bấm hoặc xem sản phẩm trong kỳ này.</p>
            ) : (
              <div className="analytics-products">
                {interest.map((product, index) => {
                  const score = Math.max(product.clicks || 0, product.views || 0);
                  return (
                    <div className="analytics-product-row" key={product.id || product.path}>
                      <div className="analytics-product-title">
                        <span className="analytics-product-name"><em className={`analytics-rank${index < 3 ? " is-top" : ""}`}>#{index + 1}</em>{product.name}</span>
                        <strong>{formatCount(product.clicks)} bấm · {formatCount(product.views)} xem</strong>
                      </div>
                      <div className="analytics-bar"><i style={{ width: `${Math.max(4, Math.round((score / maxClicks) * 100))}%` }} /></div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <details className="admin-filter-panel">
            <summary>Bảng số liệu từng ngày ({series.length} ngày)</summary>
            <div className="analytics-data-scroll">
              <table className="admin-table analytics-table">
                <thead><tr><th>Ngày</th><th className="num">Doanh thu</th><th className="num">Đơn TT</th><th className="num">Lượt xem</th><th className="num">Khách</th><th className="num">Bấm SP</th></tr></thead>
                <tbody>
                  {[...chartSeries].reverse().map((day) => (
                    <tr key={day.day}>
                      <td>{fullDay(day.day)}</td>
                      <td className="num">{formatVnd(day.paidAmount || 0)}</td>
                      <td className="num">{formatCount(day.paidOrders)}</td>
                      <td className="num">{day.pageViews != null ? formatCount(day.pageViews) : "Chưa đo"}</td>
                      <td className="num">{day.visitors != null ? formatCount(day.visitors) : "Chưa đo"}</td>
                      <td className="num">{day.productClicks != null ? formatCount(day.productClicks) : "Chưa đo"}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr><th>Tổng cộng</th><th className="num">{formatVnd(metrics.revenue)}</th><th className="num">{formatCount(metrics.paidOrders)}</th><th className="num">{formatCount(metrics.pageViews)}</th><th className="num">{formatCount(metrics.visitors)}</th><th className="num">{formatCount(metrics.productClicks)}</th></tr></tfoot>
              </table>
            </div>
          </details>

          <details className="analytics-notes">
            <summary>Cách tính số liệu</summary>
            <ul className="admin-muted analytics-definitions">
              {Object.entries({ "Doanh thu": METRIC_HELP.revenue, "Đơn hàng": METRIC_HELP.orders, "Tỷ lệ chuyển đổi": METRIC_HELP.conversion, "Giá trị TB/đơn": METRIC_HELP.aov, "Khách truy cập": METRIC_HELP.visitors }).map(([label, text]) => <li key={label}><b>{label}:</b> {text.replace(/^[^=]+= /, "")}</li>)}
              <li>Số liệu thực tế từ hệ thống, không tính trang admin và bot. {data.recordedSince ? `Ghi nhận truy cập từ ${fullDay(data.recordedSince)}.` : "Website sẽ tự ghi nhận khi khách ghé thăm."}</li>
            </ul>
          </details>
        </>
      )}
    </section>
  );
}
