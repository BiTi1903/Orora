import { formatVnd } from "../lib/commerce";
import { formatCount as num } from "./analytics-metrics";

const pct = (value) => (value == null ? "0%" : `${Number(value).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`);
const csvCell = (value) => {
  const text = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

// Bảng chi tiết theo sản phẩm, dung tích, nguồn khách và mã ưu đãi (số tổng nằm ở các thẻ chỉ số phía trên).
export default function SalesReport({ days, sales }) {
  const { products, variants = [], sources, promotions, summary } = sales;
  const exportCsv = () => {
    const rows = [
      ["Báo cáo bán hàng", `${days} ngày`], [],
      ["Theo sản phẩm"], ["Sản phẩm", "Lượt xem", "Đơn", "Số lượng", "Tỷ lệ chuyển đổi (%)", "Doanh thu thực nhận"],
      ...products.map((item) => [item.name, item.views, item.orders, item.units, item.conversion ?? "", item.revenue]), [],
      ...(variants.length ? [
        ["Theo dung tích / phiên bản"], ["Sản phẩm", "Dung tích", "Đơn", "Số lượng", "Doanh thu thực nhận"],
        ...variants.map((item) => [item.name, item.optionLabel, item.orders, item.units, item.revenue]), [],
      ] : []),
      ["Theo nguồn khách"], ["Nguồn", "Đơn", "Đơn đã thanh toán", "Doanh thu", "Tỷ trọng (%)", "Chiến dịch"],
      ...sources.map((item) => [item.label, item.orders, item.paidOrders, item.revenue, item.share ?? "", item.campaigns.join(" ")]), [],
      ["Theo mã ưu đãi"], ["Mã", "Đơn", "Đơn đã thanh toán", "Tổng giảm", "Doanh thu"],
      ...promotions.map((item) => [item.code, item.orders, item.paidOrders, item.discount, item.revenue]),
    ];
    const blob = new Blob(["\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `orora-bao-cao-ban-hang-${days}ngay.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  return <section className="admin-card sales-report">
    <div className="admin-top"><div><h2>Chi tiết bán hàng</h2><p className="admin-muted">Doanh thu và tỷ lệ chuyển đổi dùng cùng cách tính với các thẻ chỉ số phía trên.</p></div><button type="button" className="admin-btn" onClick={exportCsv}>Xuất CSV báo cáo</button></div>
    {summary && (
      <div className="sales-kpis">
        <div><span>Doanh thu đặt hàng (GMV)</span><strong>{formatVnd(summary.gmv || 0)}</strong><small>Gồm mọi đơn chưa hủy</small></div>
        <div><span>COD / Chờ thanh toán</span><strong>{formatVnd(summary.codPendingAmount || 0)}</strong><small>{num(summary.codPendingOrders || 0)} đơn chưa thu tiền</small></div>
        <div><span>Doanh thu từ khách quay lại</span><strong>{formatVnd(summary.returningRevenue || 0)}</strong><small>{summary.historyChecked ? `${pct(summary.returningRevenueShare ?? 0)} doanh thu · ${num(summary.returningBuyers || 0)}/${num(summary.uniqueBuyers || 0)} khách` : `${num(summary.repeatBuyers || 0)}/${num(summary.uniqueBuyers || 0)} khách ≥ 2 đơn trong kỳ`}{summary.historyTruncated ? " · lịch sử quá dài, chỉ xét 30.000 đơn gần kỳ" : ""}</small></div>
      </div>
    )}
    <h3>Theo sản phẩm</h3>
    <div className="analytics-data-scroll"><table className="admin-table analytics-table">
      <thead><tr><th>Sản phẩm</th><th className="num">Lượt xem</th><th className="num">Đơn</th><th className="num">SL bán</th><th className="num">Chuyển đổi <small>(đơn/lượt xem)</small></th><th className="num">Doanh thu</th></tr></thead>
      <tbody>{products.length ? products.map((item) => <tr key={item.id}><td>{item.name}</td><td className="num">{num(item.views)}</td><td className="num">{num(item.orders)}</td><td className="num">{num(item.units)}</td><td className="num">{pct(item.conversion)}</td><td className="num">{formatVnd(item.revenue)}</td></tr>) : <tr><td colSpan={6} className="admin-muted">Chưa có đơn hoặc lượt xem sản phẩm trong khoảng này.</td></tr>}</tbody>
    </table></div>
    {variants.length > 0 && <>
      <h3>Theo dung tích / phiên bản</h3>
      <div className="analytics-data-scroll"><table className="admin-table analytics-table">
        <thead><tr><th>Sản phẩm</th><th>Dung tích</th><th className="num">Đơn</th><th className="num">SL bán</th><th className="num">Doanh thu</th></tr></thead>
        <tbody>{variants.map((item) => <tr key={`${item.id}::${item.optionLabel}`}><td>{item.name}</td><td><span className="admin-badge off">{item.optionLabel}</span></td><td className="num">{num(item.orders)}</td><td className="num">{num(item.units)}</td><td className="num">{formatVnd(item.revenue)}</td></tr>)}</tbody>
      </table></div>
    </>}
    <h3>Nguồn khách</h3>
    <div className="analytics-data-scroll"><table className="admin-table analytics-table">
      <thead><tr><th>Nguồn</th><th className="num">Đơn</th><th className="num">Đã TT</th><th className="num">Doanh thu</th><th className="num">Tỷ trọng</th><th>Chiến dịch</th></tr></thead>
      <tbody>{sources.length ? sources.map((item) => <tr key={item.source}><td>{item.label}</td><td className="num">{num(item.orders)}</td><td className="num">{num(item.paidOrders)}</td><td className="num">{formatVnd(item.revenue)}</td><td className="num">{pct(item.share)}</td><td>{item.campaigns.join(", ")}</td></tr>) : <tr><td colSpan={6} className="admin-muted">Chưa có đơn trong khoảng này.</td></tr>}</tbody>
    </table></div>
    <p className="admin-muted">Nguồn lấy từ tham số UTM của link quảng cáo (vd. <code>?utm_source=facebook&amp;utm_campaign=tet</code>) hoặc trang giới thiệu. Đơn đặt trước khi có tính năng hiện “Chưa ghi nhận”.</p>
    <h3>Theo mã ưu đãi</h3>
    <div className="analytics-data-scroll"><table className="admin-table analytics-table">
      <thead><tr><th>Mã</th><th className="num">Đơn</th><th className="num">Đã TT</th><th className="num">Tổng giảm</th><th className="num">Doanh thu</th></tr></thead>
      <tbody>{promotions.length ? promotions.map((item) => <tr key={item.code}><td><code>{item.code}</code></td><td className="num">{num(item.orders)}</td><td className="num">{num(item.paidOrders)}</td><td className="num">{formatVnd(item.discount)}</td><td className="num">{formatVnd(item.revenue)}</td></tr>) : <tr><td colSpan={5} className="admin-muted">Chưa có đơn dùng mã ưu đãi trong khoảng này.</td></tr>}</tbody>
    </table></div>
  </section>;
}
