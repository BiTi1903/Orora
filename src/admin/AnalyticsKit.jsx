import { useId } from "react";
import { formatVnd } from "../lib/commerce";
import { METRIC_HELP, formatCount, formatPct } from "./analytics-metrics";

export function InfoTip({ text, label = "Cách tính" }) {
  const id = useId();
  return <span className="admin-info">
    <button type="button" className="admin-info-btn" aria-label={`${label}: ${text}`} aria-describedby={id}>i</button>
    <span role="tooltip" id={id} className="admin-info-tip">{text}</span>
  </span>;
}

function Sparkline({ values = [], color = "#b8446d", label }) {
  const gradient = useId();
  const width = 120, height = 36;
  if (values.length < 2) return <svg className="kpi-spark" viewBox={`0 0 ${width} ${height}`} aria-hidden="true" />;
  const max = Math.max(...values), min = Math.min(0, ...values);
  const span = max - min || 1;
  const points = values.map((value, index) => [(index / (values.length - 1)) * width, height - 3 - ((value - min) / span) * (height - 6)]);
  const line = points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return <svg className="kpi-spark" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={label || "Xu hướng theo ngày"}>
    <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".22" /><stop offset="100%" stopColor={color} stopOpacity="0" /></linearGradient></defs>
    <polygon points={`0,${height} ${line} ${width},${height}`} fill={`url(#${gradient})`} />
    <polyline points={line} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
  </svg>;
}

export function KpiCard({ label, help, value, change, compareLabel, trend, note, detail, onClick, primary = false }) {
  return <div className={`admin-card kpi-card${primary ? " is-primary" : ""}`}>
    {onClick && <button type="button" className="kpi-open" aria-label={`Xem thống kê ${label}`} onClick={onClick} />}
    <span className="kpi-label">{label}{help && <InfoTip text={help} label={label} />}</span>
    <strong className="kpi-value">{value}</strong>
    <span className={`kpi-change is-${change?.dir || "none"}`}>
      {change ? <><b>{change.dir === "up" ? "▲" : change.dir === "down" ? "▼" : "•"} {change.text}</b> {compareLabel}</> : (note || "Chưa có kỳ trước để so sánh")}
    </span>
    {detail && <small className="kpi-detail">{detail}</small>}
    {trend && <Sparkline values={trend} label={`Xu hướng ${label.toLowerCase()} theo ngày`} />}
  </div>;
}

export function KpiRow({ metrics, onOpen }) {
  const compareLabel = "so với kỳ trước";
  return <div className="kpi-row">
    <KpiCard primary label="Doanh thu" help={METRIC_HELP.revenue} value={formatVnd(metrics.revenue)} change={metrics.change.revenue} compareLabel={compareLabel} trend={metrics.trend.revenue} onClick={onOpen} />
    <KpiCard label="Đơn hàng" help={METRIC_HELP.orders} value={formatCount(metrics.orders)} change={metrics.change.orders} compareLabel={compareLabel} trend={metrics.trend.orders} onClick={onOpen} />
    <KpiCard label="Tỷ lệ chuyển đổi" help={METRIC_HELP.conversion} value={formatPct(metrics.conversion)} change={metrics.change.conversion} compareLabel={compareLabel} trend={metrics.trend.conversion} note={metrics.hasTraffic ? undefined : "Chưa có dữ liệu truy cập"} onClick={onOpen} />
    <KpiCard label="Giá trị TB/đơn" help={METRIC_HELP.aov} value={formatVnd(metrics.aov)} change={metrics.change.aov} compareLabel={compareLabel} trend={metrics.trend.aov} onClick={onOpen} />
  </div>;
}
