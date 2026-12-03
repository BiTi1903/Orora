import { useEffect, useState } from "react";
import { auth } from "../lib/firebaseAuth";
import { formatVnd } from "../lib/commerce";

const num = (value) => (value == null ? "—" : Number(value).toLocaleString("vi-VN"));
const pct = (value) => (value == null ? "—" : `${value.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%`);
const csvCell = (value) => {
  const text = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

// Doanh thu theo sản phẩm, nguồn khách, mã ưu đãi và tỷ lệ chuyển đổi trong khoảng ngày đang chọn.
export default function SalesReport({ days }) {
  // Mỗi kết quả gắn với khoảng ngày của nó: đổi khoảng thì hiện "đang tổng hợp" thay vì số liệu cũ.
  const [result, setResult] = useState({ days: null });
  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    (async () => {
      try {
        const token = await auth?.currentUser?.getIdToken();
        if (!token) throw Error("Vui lòng đăng nhập lại.");
        const response = await fetch(`/api/analytics?days=${days}&sales=1`, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal, cache: "no-store" });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.sales) throw Error(result.message || "Chưa tải được báo cáo bán hàng.");
        if (alive) setResult({ days, sales: result.sales });
      } catch (cause) {
        if (alive && cause.name !== "AbortError") setResult({ days, error: cause.message });
      }
    })();
    return () => { alive = false; controller.abort(); };
  }, [days]);

  const state = result.days === days ? result : { loading: true };
  if (state.loading) return <section className="admin-card sales-report" aria-busy="true"><h2>Báo cáo bán hàng</h2><p className="admin-muted" role="status">Đang tổng hợp đơn hàng {days} ngày…</p></section>;
  if (state.error) return <section className="admin-card sales-report"><h2>Báo cáo bán hàng</h2><p className="admin-error" role="alert">{state.error}</p></section>;
  const { totals, products, sources, promotions } = state.sales;
  const exportCsv = () => {
    const rows = [
      ["Báo cáo bán hàng", `${days} ngày`], [],
      ["Theo sản phẩm"], ["Sản phẩm", "Lượt xem", "Đơn", "Số lượng", "Tỷ lệ chuyển đổi (%)", "Doanh thu thực nhận"],
      ...products.map((item) => [item.name, item.views, item.orders, item.units, item.conversion ?? "", item.revenue]), [],
      ["Theo nguồn khách"], ["Nguồn", "Đơn", "Đơn đã thanh toán", "Doanh thu", "Tỷ trọng (%)", "Chiến dịch"],
      ...sources.map((item) => [item.label, item.orders, item.paidOrders, item.revenue, item.share ?? "", item.campaigns.join(" ")]), [],
      ["Theo mã ưu đãi"], ["Mã", "Đơn", "Đơn đã thanh toán", "Tổng giảm", "Doanh thu"],
      ...promotions.map((item) => [item.code, item.orders, item.paidOrders, item.discount, item.revenue]),
    ];
    const blob = new Blob(["﻿" + rows.map((row) => row.map(csvCell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `orora-bao-cao-ban-hang-${days}ngay.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  return <section className="admin-card sales-report">
    <div className="admin-top"><div><h2>Báo cáo bán hàng</h2><p className="admin-muted">Doanh thu thực nhận = đơn đã thanh toán, chưa hủy, trừ phần đã hoàn tiền. Tỷ lệ chuyển đổi = số đơn (không tính đơn hủy) / số khách truy cập.</p></div><button type="button" className="admin-btn" onClick={exportCsv}>Xuất CSV báo cáo</button></div>
    <div className="sales-kpis">
      <div><span>Đơn hàng</span><strong>{num(totals.orders)}</strong><small>{num(totals.cancelled)} đơn hủy không tính</small></div>
      <div><span>Đơn đã thanh toán</span><strong>{num(totals.paidOrders)}</strong></div>
      <div><span>Doanh thu thực nhận</span><strong>{formatVnd(totals.revenue)}</strong></div>
      <div><span>Giá trị TB / đơn</span><strong>{formatVnd(totals.averageOrder)}</strong></div>
      <div><span>Tỷ lệ chuyển đổi</span><strong>{pct(totals.conversion)}</strong><small>{totals.visitors == null ? "Chưa có dữ liệu truy cập" : `${num(totals.visitors)} khách truy cập`}</small></div>
    </div>
    <h3>Theo sản phẩm</h3>
    <div className="analytics-data-scroll"><table className="admin-table analytics-table">
      <thead><tr><th>Sản phẩm</th><th className="num">Lượt xem</th><th className="num">Đơn</th><th className="num">SL bán</th><th className="num">Chuyển đổi</th><th className="num">Doanh thu</th></tr></thead>
      <tbody>{products.length ? products.map((item) => <tr key={item.id}><td>{item.name}</td><td className="num">{num(item.views)}</td><td className="num">{num(item.orders)}</td><td className="num">{num(item.units)}</td><td className="num">{pct(item.conversion)}</td><td className="num">{formatVnd(item.revenue)}</td></tr>) : <tr><td colSpan={6} className="admin-muted">Chưa có đơn hoặc lượt xem sản phẩm trong khoảng này.</td></tr>}</tbody>
    </table></div>
    <h3>Theo nguồn khách</h3>
    <div className="analytics-data-scroll"><table className="admin-table analytics-table">
      <thead><tr><th>Nguồn</th><th className="num">Đơn</th><th className="num">Đã TT</th><th className="num">Doanh thu</th><th className="num">Tỷ trọng</th><th>Chiến dịch</th></tr></thead>
      <tbody>{sources.length ? sources.map((item) => <tr key={item.source}><td>{item.label}</td><td className="num">{num(item.orders)}</td><td className="num">{num(item.paidOrders)}</td><td className="num">{formatVnd(item.revenue)}</td><td className="num">{pct(item.share)}</td><td>{item.campaigns.join(", ") || "—"}</td></tr>) : <tr><td colSpan={6} className="admin-muted">Chưa có đơn trong khoảng này.</td></tr>}</tbody>
    </table></div>
    <p className="admin-muted">Nguồn lấy từ tham số UTM của link quảng cáo (vd. <code>?utm_source=facebook&amp;utm_campaign=tet</code>) hoặc trang giới thiệu. Đơn đặt trước khi có tính năng hiện “Chưa ghi nhận”.</p>
    <h3>Theo mã ưu đãi</h3>
    <div className="analytics-data-scroll"><table className="admin-table analytics-table">
      <thead><tr><th>Mã</th><th className="num">Đơn</th><th className="num">Đã TT</th><th className="num">Tổng giảm</th><th className="num">Doanh thu</th></tr></thead>
      <tbody>{promotions.length ? promotions.map((item) => <tr key={item.code}><td><code>{item.code}</code></td><td className="num">{num(item.orders)}</td><td className="num">{num(item.paidOrders)}</td><td className="num">{formatVnd(item.discount)}</td><td className="num">{formatVnd(item.revenue)}</td></tr>) : <tr><td colSpan={5} className="admin-muted">Chưa có đơn dùng mã ưu đãi trong khoảng này.</td></tr>}</tbody>
    </table></div>
  </section>;
}
