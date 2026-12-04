import { useEffect, useState } from "react";
import { getHomeContent, saveHomeContent, explainError } from "../lib/api";
import { orderRequest } from "./order-api";

// Cài đặt nhắc giỏ hàng bỏ dở + số liệu 30 ngày gần nhất.
export default function CartReminderSettings() {
  const [form, setForm] = useState(null);
  const [stats, setStats] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    getHomeContent().then((data) => { if (active) setForm({ enabled: data?.cartReminders?.enabled !== false, delayHours: Number.isInteger(data?.cartReminders?.delayHours) ? data.cartReminders.delayHours : 2 }); })
      .catch((error) => { if (active) setNotice({ error: true, text: explainError(error) }); });
    orderRequest(null, { cartReminderStats: "1" }).then((data) => { if (active) setStats(data); }).catch(() => {});
    return () => { active = false; };
  }, []);
  if (!form) return <p className="admin-muted">{notice?.text || "Đang tải cài đặt nhắc giỏ hàng…"}</p>;
  const save = async () => {
    const hours = Math.max(1, Math.min(72, Number(form.delayHours) || 2));
    setSaving(true); setNotice(null);
    try { await saveHomeContent({ cartReminders: { enabled: form.enabled, delayHours: hours } }); setForm({ ...form, delayHours: hours }); setNotice({ text: "Đã lưu cài đặt nhắc giỏ hàng." }); }
    catch (error) { setNotice({ error: true, text: explainError(error) }); }
    finally { setSaving(false); }
  };
  return <div className="admin-detail-box cart-reminder-settings">
    <h3>Cài đặt nhắc giỏ hàng</h3>
    <label className="admin-check"><input type="checkbox" role="switch" checked={form.enabled} onChange={(event) => setForm({ ...form, enabled: event.target.checked })} />Tự động nhắc khách chưa hoàn tất đơn</label>
    <label className="admin-field">Gửi sau (giờ)
      <input type="number" min={1} max={72} value={form.delayHours} onChange={(event) => setForm({ ...form, delayHours: event.target.value })} />
    </label>
    <p className="admin-muted">Mỗi lượt đặt hàng chỉ nhắc 1 lần, chỉ khi khách đã nhập email và vẫn chưa đặt (kể cả đặt bằng phiên khác cùng email). Không nhắc email đã hủy nhận tin. Dòng thông báo dưới ô Email chỉnh ở Giao diện web › Form đặt hàng.</p>
    {stats && <p className="cart-reminder-stats">30 ngày qua: <strong>{stats.sent}</strong> email nhắc đã gửi · <strong>{stats.recovered}</strong> khách quay lại đặt sau khi nhận nhắc{stats.sent ? ` (${Math.round((stats.recovered / stats.sent) * 100)}%)` : ""}</p>}
    {notice && <p className={notice.error ? "admin-error" : "admin-success"} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
    <button type="button" className="admin-btn primary" disabled={saving} onClick={save}>{saving ? "Đang lưu…" : "Lưu cài đặt"}</button>
  </div>;
}
