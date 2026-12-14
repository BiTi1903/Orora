import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { packingSlipPageSize } from "../lib/packing-slip";
import PackingSlipSheet from "./PackingSlip";

// Manual, sample and incoming jobs must never share the same print document.
let occupied = false;

export default function SlipPrinter({ job, onFinish }) {
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    let timer, acquired = false;
    function acquire() {
      if (occupied || document.hidden) {
        timer = setTimeout(acquire, 500);
        return;
      }
      acquired = occupied = true;
      setReady(true);
    }
    acquire();
    return () => {
      clearTimeout(timer);
      if (acquired) occupied = false;
    };
  }, []);
  useLayoutEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    const finish = () => onFinish(false);
    let timeout;
    const frame = requestAnimationFrame(() => {
      root.classList.add("is-printing-slips");
      window.addEventListener("afterprint", finish, { once: true });
      timeout = setTimeout(() => onFinish(true), 120000);
      try { window.print(); } catch { onFinish(true); }
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
      window.removeEventListener("afterprint", finish);
      root.classList.remove("is-printing-slips");
    };
  }, [ready, job, onFinish]);
  if (!ready) return null;
  return createPortal(<div className="packing-slip-print">
    <style>{`@page { size: ${packingSlipPageSize(job.settings.paper)}; margin: ${job.settings.paper === "label" ? "3mm" : "8mm"}; }`}</style>
    <PackingSlipSheet orders={job.orders} settings={job.settings} />
  </div>, document.body);
}
