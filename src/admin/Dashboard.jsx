import StoreStatus from "./StoreStatus";
import useHomeContent from "../hooks/useHomeContent";
import TodayTasks from "./TodayTasks";
import { useEffect, useState } from "react";
import { getProducts } from "../lib/api";
import { KpiRow } from "./AnalyticsKit";
import { keyMetrics, useAnalyticsReport } from "./analytics-metrics";

const backupRuns = "https://api.github.com/repos/BiTi1903/Orora/actions/workflows/firestore-backup.yml/runs";
async function latestBackup(successOnly) {
  const response = await fetch(backupRuns + (successOnly ? "?status=success&per_page=1" : "?per_page=1"),{credentials:"omit"});
  if (!response.ok) throw new Error();
  return (await response.json()).workflow_runs[0];
}
function BackupStatus(){
  const [info,setInfo]=useState(null);
  async function refresh(){
    setInfo({loading:true});
    try {
      const [last,success]=await Promise.all([latestBackup(false),latestBackup(true)]);
      setInfo({last,success});
    } catch {setInfo({error:true});}
  }
  return <details className="admin-card" onToggle={e=>{if(e.currentTarget.open && !info)refresh();}}><summary>Sao lưu và khôi phục</summary>
    {info?.loading?<p role="status">Đang kiểm tra lịch sử sao lưu…</p>:info?.error?<p>Chưa đọc được lịch sử từ GitHub.</p>:info&&<>
      <p>Lần chạy gần nhất: {({skipped:"Bỏ qua",success:"Thành công",failure:"Lỗi",cancelled:"Đã hủy"})[info.last?.conclusion] || info.last?.status || "Chưa ghi nhận"}.</p>
      <p>Lần xuất Firestore thành công gần nhất: {info.success?new Date(info.success.updated_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"Chưa thấy trong lịch sử tác vụ"}.</p>
    </>}
    <button type="button" className="admin-btn" disabled={info?.loading} onClick={refresh}>Kiểm tra lại</button>{" "}
    <a href="https://github.com/BiTi1903/Orora/actions/workflows/firestore-backup.yml" target="_blank" rel="noreferrer">Xem lịch sử sao lưu</a>
    <p>Bản xuất Firestore chỉ chứa dữ liệu và đường dẫn ảnh. Hãy thử khôi phục sản phẩm cùng tệp ảnh từ nơi lưu ảnh vào môi trường riêng.</p>
  </details>;
}

function KpiSkeleton() {
  return <div className="kpi-row analytics-skeleton" aria-hidden="true">{Array.from({ length: 4 }).map((_, idx) => <div className="admin-card analytics-skeleton-card" key={idx} />)}</div>;
}

export default function Dashboard({ onOpenPayment, pendingCount, statusCounts, onOpenOrder, onOpenOrders, onOpenProducts, onOpenInventory, onOpenAnalytics, revision }) {
  const home = useHomeContent({ raw:true });
  const [days, setDays] = useState(7);
  const [count, setCount] = useState(null);
  const report = useAnalyticsReport(days);
  useEffect(() => {
    let alive = true;
    getProducts().then((products) => { if (alive) setCount(products.length); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const inProgressCount = statusCounts ? (statusCounts.confirmed || 0) + (statusCounts.shipping || 0) : null;
  const quick = [
    pendingCount != null && { key: "pending", label: "Đơn chờ xác nhận", value: pendingCount, hot: pendingCount > 0, open: () => onOpenOrders?.(false) },
    inProgressCount != null && { key: "progress", label: "Đang xử lý & giao", value: inProgressCount, open: () => onOpenOrders?.(true) },
    count != null && { key: "products", label: "Sản phẩm", value: count, open: onOpenProducts },
  ].filter(Boolean);
  return <section className="admin-overview">
    <div className="admin-top">
      <div><h1>Tổng quan</h1><p className="admin-muted">{days === 1 ? "Kết quả bán hàng hôm nay so với hôm qua." : `Kết quả bán hàng ${days} ngày gần nhất so với ${days} ngày trước đó.`}</p></div>
      <div className="admin-actions">
        <div className="analytics-presets" role="group" aria-label="Khoảng thời gian tổng quan">
          {[[1, "Hôm nay"], [7, "7 ngày"], [30, "30 ngày"]].map(([value, label]) => <button key={value} type="button" aria-pressed={days === value} onClick={() => setDays(value)}>{label}</button>)}
        </div>
        {onOpenAnalytics && <button type="button" className="admin-btn" onClick={onOpenAnalytics}>Xem thống kê</button>}
      </div>
    </div>
    <StoreStatus home={home} onOpen={onOpenPayment} />
    {report.loading ? <KpiSkeleton /> : report.error
      ? <p className="admin-context-note" role="status">Chưa tải được số liệu bán hàng: {report.error}</p>
      : <KpiRow metrics={keyMetrics(report.data)} onOpen={onOpenAnalytics} />}
    {quick.length > 0 && <div className="admin-quick-stats" role="group" aria-label="Việc cần theo dõi">
      {quick.map((item) => <button key={item.key} type="button" className={`admin-quick-stat${item.hot ? " is-highlight" : ""}`} onClick={item.open}><span>{item.label}</span><strong>{item.value}</strong></button>)}
    </div>}
    <TodayTasks onOpenOrder={onOpenOrder} onOpenInventory={onOpenInventory} revision={revision} />
    <BackupStatus />
  </section>;
}
