import { useEffect, useState } from "react";
import { auth } from "../lib/firebaseAuth";
import { validAnalyticsReport } from "../lib/analytics";

// Một định nghĩa duy nhất cho các chỉ số dùng ở Tổng quan và Thống kê.
export const METRIC_HELP = {
  revenue: "Doanh thu = tổng tiền các đơn đã thanh toán, không tính đơn hủy, đã trừ phần hoàn tiền. Tính theo ngày đặt (giờ Việt Nam).",
  orders: "Đơn hàng = số đơn khách đặt trong kỳ, không tính đơn đã hủy (gồm cả đơn chưa thanh toán).",
  conversion: "Tỷ lệ chuyển đổi = số đơn hàng (không tính đơn hủy) ÷ số khách truy cập trong kỳ.",
  aov: "Giá trị TB/đơn = Doanh thu ÷ số đơn đã thanh toán.",
  visitors: "Khách truy cập = cộng số khách khác nhau của từng ngày (một người ghé 2 ngày tính 2).",
  pageViews: "Lượt xem trang = số lần mở trang trên website (không tính admin và bot).",
  returning: "Khách quay lại = khách đặt đơn trong kỳ mà đã từng đặt đơn (không hủy) trong 12 tháng trước đó, hoặc đặt từ 2 đơn trong kỳ. Tỷ lệ = khách quay lại ÷ tổng số khách đặt trong kỳ (nhận diện theo email, không có email thì theo SĐT).",
};

const vi = (value, digits = 0) => Number(value || 0).toLocaleString("vi-VN", { maximumFractionDigits: digits });
export const formatCount = (value) => vi(value);
export const formatPct = (value) => `${vi(value, 1)}%`;
// Nhãn trục gọn: 250k, 1,5tr, 2 tỷ.
export function formatAxisMoney(value) {
  const n = Number(value) || 0;
  if (Math.abs(n) >= 1e9) return `${vi(n / 1e9, 1)} tỷ`;
  if (Math.abs(n) >= 1e6) return `${vi(n / 1e6, 1)}tr`;
  if (Math.abs(n) >= 1e3) return `${vi(n / 1e3, 1)}k`;
  return vi(n);
}
export const formatAxisCount = (value) => (Math.abs(value) >= 1000 ? `${vi(value / 1000, 1)}k` : vi(value));

const rate = (part, whole) => (whole > 0 ? (part / whole) * 100 : 0);

// So sánh với kỳ trước: % thay đổi tương đối; tỷ lệ thì dùng điểm %.
export function changeOf(current, previous, { points = false } = {}) {
  if (previous == null || current == null) return null;
  if (points) {
    const diff = current - previous;
    return { dir: diff > 0.05 ? "up" : diff < -0.05 ? "down" : "flat", text: `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${vi(Math.abs(diff), 1)} điểm %` };
  }
  if (previous === 0) return current > 0 ? { dir: "up", text: "Mới phát sinh" } : { dir: "flat", text: "0%" };
  const pct = ((current - previous) / previous) * 100;
  return { dir: pct > 0.05 ? "up" : pct < -0.05 ? "down" : "flat", text: `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${vi(Math.abs(pct), 1)}%` };
}

// Gom các chỉ số chính từ báo cáo /api/analytics?sales=1&compare=1.
export function keyMetrics(report) {
  const series = report?.series || [];
  const sales = report?.sales;
  const totals = sales?.totals || {};
  const prev = sales?.previous || null;
  const daily = Array.isArray(sales?.daily) && sales.daily.length === series.length
    ? sales.daily
    : series.map((day) => ({ day: day.day, orders: day.paidOrders || 0, paidOrders: day.paidOrders || 0, revenue: day.paidAmount || 0 }));
  const visitorsByDay = series.map((day) => day.visitors || 0);
  const hasTraffic = series.some((day) => day.visitors != null);
  const revenue = totals.revenue ?? daily.reduce((sum, day) => sum + day.revenue, 0);
  const orders = totals.orders ?? daily.reduce((sum, day) => sum + day.orders, 0);
  const paidOrders = totals.paidOrders ?? daily.reduce((sum, day) => sum + day.paidOrders, 0);
  const visitors = visitorsByDay.reduce((sum, value) => sum + value, 0);
  const pageViews = series.reduce((sum, day) => sum + (day.pageViews || 0), 0);
  const conversion = rate(orders, visitors);
  const aov = paidOrders > 0 ? Math.round(revenue / paidOrders) : 0;
  const summary = sales?.summary || {};
  const returningRate = summary.historyChecked ? summary.returningRate ?? 0 : null;
  return {
    hasTraffic, revenue, orders, paidOrders, visitors, pageViews, conversion, aov,
    returningRate, returningBuyers: summary.returningBuyers || 0, newBuyers: summary.newBuyers || 0, buyers: summary.uniqueBuyers || 0,
    productClicks: series.reduce((sum, day) => sum + (day.productClicks || 0), 0),
    days: series.map((day) => day.day),
    trend: {
      revenue: daily.map((day) => day.revenue),
      orders: daily.map((day) => day.orders),
      conversion: daily.map((day, index) => rate(day.orders, visitorsByDay[index])),
      aov: daily.map((day) => (day.paidOrders ? day.revenue / day.paidOrders : 0)),
      visitors: visitorsByDay,
      pageViews: series.map((day) => day.pageViews || 0),
    },
    change: prev ? {
      revenue: changeOf(revenue, prev.revenue),
      orders: changeOf(orders, prev.orders),
      conversion: prev.visitors ? changeOf(conversion, rate(prev.orders, prev.visitors), { points: true }) : null,
      aov: changeOf(aov, prev.averageOrder),
      visitors: prev.visitors != null && hasTraffic ? changeOf(visitors, prev.visitors) : null,
      pageViews: prev.pageViews != null && hasTraffic ? changeOf(pageViews, prev.pageViews) : null,
      returning: returningRate != null && prev.returningRate != null ? changeOf(returningRate, prev.returningRate, { points: true }) : null,
    } : {},
  };
}

export function useAnalyticsReport(days, revision = 0, offset = 0) {
  const [state, setState] = useState({ key: null });
  const key = `${days}:${offset}:${revision}`;
  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const token = await auth?.currentUser?.getIdToken();
        if (!token) throw Error("Vui lòng đăng nhập lại.");
        const qs = new URLSearchParams({
          days: String(days),
          sales: "1",
          compare: "1",
          ...(offset > 0 ? { offset: String(offset) } : {}),
        });
        const response = await fetch(`/api/analytics?${qs}`, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal, cache: "no-store" });
        const result = await response.json().catch(() => { throw Error("Chưa kết nối được API thống kê. Vui lòng thử lại sau."); });
        if (!response.ok) throw Error(result.message || "Chưa tải được thống kê.");
        if (!validAnalyticsReport(result, days)) throw Error("Dữ liệu thống kê chưa đầy đủ hoặc không hợp lệ. Vui lòng tải lại.");
        if (alive) setState({ key, data: result });
      } catch (cause) {
        if (alive && cause.name !== "AbortError") setState({ key, error: cause.message });
      }
    }, 120);
    return () => { alive = false; clearTimeout(timer); controller.abort(); };
  }, [days, offset, key]);
  return state.key === key ? state : { key, loading: true };
}
