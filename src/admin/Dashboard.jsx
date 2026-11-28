import TodayTasks from "./TodayTasks";
import { useEffect, useState } from "react";
import { explainError, getProducts } from "../lib/api";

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

export default function Dashboard({ pendingCount, statusCounts, onOpenOrder, onOpenOrders, onOpenProducts, onOpenInventory, onOpenAnalytics, revision }) {
  const [count, setCount] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    getProducts().then((products) => { if (alive) setCount(products.length); })
      .catch((err) => { if (alive) setError(explainError(err)); });
    return () => { alive = false; };
  }, []);
  const inProgressCount = statusCounts ? (statusCounts.confirmed || 0) + (statusCounts.shipping || 0) : null;
  const completedCount = statusCounts?.completed ?? null;
  return <section className="admin-overview">
    <div className="admin-top">
      <h1>Tổng quan</h1>
      {onOpenAnalytics && <button type="button" className="admin-btn" onClick={onOpenAnalytics}>Xem thống kê</button>}
    </div>
    {error && <p className="admin-error" role="alert">Không tải được sản phẩm: {error}</p>}
    <div className="admin-grid admin-overview-grid">
      <button type="button" className="admin-card admin-stat" onClick={onOpenProducts}>
        <span className="admin-muted">Sản phẩm</span>
        <strong>{count ?? (error ? "—" : "…")}</strong>
      </button>
      <button type="button" className={`admin-card admin-stat${pendingCount > 0 ? " is-highlight" : ""}`} onClick={() => onOpenOrders?.(false)}>
        <span className="admin-muted">Đơn chờ xác nhận</span>
        <strong>{pendingCount ?? "—"}</strong>
      </button>
      <button type="button" className="admin-card admin-stat" onClick={() => onOpenOrders?.(true)}>
        <span className="admin-muted">Đang xử lý & giao</span>
        <strong>{inProgressCount ?? "—"}</strong>
      </button>
      <button type="button" className="admin-card admin-stat" onClick={() => onOpenOrders?.(true)}>
        <span className="admin-muted">Đơn hoàn tất</span>
        <strong>{completedCount ?? "—"}</strong>
      </button>
    </div>
    <TodayTasks onOpenOrder={onOpenOrder} onOpenInventory={onOpenInventory} revision={revision} />
    <BackupStatus />
  </section>;
}
