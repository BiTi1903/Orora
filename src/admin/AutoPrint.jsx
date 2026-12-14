import { useCallback, useEffect, useState } from "react";
import { orderRequest } from "./order-api";
import SlipPrinter from "./SlipPrinter";

const POLL_MS = 15000;

// Runs only in the authenticated workspace, across admin sections. A new page
// or a new login always requires the operator to opt in again.
export default function AutoPrint({ showSettings }) {
  const [since, setSince] = useState(null);
  const [busy, setBusy] = useState(false);
  const [job, setJob] = useState(null);
  const [last, setLast] = useState("");
  const [warning, setWarning] = useState("");
  const start = async () => {
    setBusy(true);
    try {
      const result = await orderRequest({ action: "startSlipPrinting" });
      if (!Number.isSafeInteger(result.since) || result.since <= 0) throw new Error();
      setSince(result.since);
      setLast("");
      setWarning("");
    } catch {
      setWarning("Chưa bật được tự in. Kiểm tra kết nối và quyền quản lý đơn hàng.");
    } finally { setBusy(false); }
  };
  const finishPrinting = useCallback(failed => {
    if (failed) setWarning("Chưa xác nhận được lệnh in. Hãy kiểm tra máy in và các mã đơn vừa nhận.");
    setJob(null);
  }, []);
  useEffect(() => {
    if (!since || job) return;
    let active = true, running = false, timer;
    const controller = new AbortController();
    const queue = delay => {
      clearTimeout(timer);
      if (active && !document.hidden) timer = setTimeout(check, delay);
    };
    async function check() {
      if (!active || running || document.hidden) return;
      if (document.querySelector(".packing-slip-print, dialog[open]")) {
        queue(2000);
        return;
      }
      running = true;
      const timeout = setTimeout(() => controller.abort(), 30000);
      try {
        const result = await orderRequest({ action: "claimPackingSlips", since }, {}, { signal: controller.signal });
        if (!active) return;
        if (result.orders.length) {
          setLast(result.orders.map(order => order.code).join(", "));
          setJob(result);
        } else queue(result.more ? 500 : POLL_MS);
      } catch (error) {
        if (!active) return;
        if (controller.signal.aborted || [401, 403].includes(error.status)) setSince(null);
        else queue(POLL_MS);
        setWarning("Kết nối in bị gián đoạn. Đối chiếu các đơn vừa nhận trước khi in lại.");
      } finally {
        clearTimeout(timeout);
        running = false;
      }
    }
    const resume = () => queue(0);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    queue(0);
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [since, job]);

  if (!showSettings && !since && !warning) return null;
  return <section className="admin-card slip-station" aria-label="Tự in phiếu giao hàng">
    <div className="slip-station-row">
      <div>
        <strong>{since ? "Đang tự in phiếu giao hàng" : "Tự in phiếu giao hàng"}</strong>
        {since && <p className="admin-muted" role="status">{last ? "Lệnh in gần nhất · " + last : "Đang chờ đơn mới"} · Giữ tab này hiển thị.</p>}
      </div>
      <button type="button" className={since ? "admin-btn" : "admin-btn primary"} disabled={busy}
        onClick={since ? () => setSince(null) : start}>
        {busy ? "Đang kết nối…" : since ? "Dừng tự in" : "Bật tự in tại máy này"}
      </button>
    </div>
    {showSettings && <div className="admin-muted">
      <p>Kiểm tra mỗi 15 giây. In đơn COD mới và đơn chuyển khoản vừa thanh toán, theo mẫu đã lưu. Đơn hủy, đã hoàn tiền hoặc đang chờ bổ sung kho sẽ không in.</p>
      <details><summary>Cách dùng tại quầy</summary>
        <p>Chọn máy in mặc định và khổ giấy tương ứng. Giữ trang quản trị hiển thị, có thể chuyển mục trong admin. Tải lại trang hoặc đăng xuất sẽ tắt tự in.</p>
        <p>Thông thường, trình duyệt vẫn yêu cầu bấm In. Để in trực tiếp, dùng Chrome trên máy chuyên in với tùy chọn <code>--kiosk-printing</code> và hồ sơ riêng chỉ mở ORORA.</p>
        <p>Mỗi đơn chỉ được cấp một lần cho chế độ tự in. Nếu hủy hộp thoại, mất kết nối hoặc hết giấy, kiểm tra hàng đợi máy in rồi in lại tại Đơn hàng.</p>
      </details>
    </div>}
    {warning && <div role="alert" className="admin-error">{warning} <button type="button" className="admin-btn" onClick={() => setWarning("")}>Đã kiểm tra</button></div>}
    {job && <SlipPrinter job={job} onFinish={finishPrinting} />}
  </section>;
}
