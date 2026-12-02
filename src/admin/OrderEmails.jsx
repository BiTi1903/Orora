import CartReminderSettings from "./CartReminderSettings";
import { useEffect, useState } from "react";
import { newsletterRequest as request } from "./newsletter-api";
import { templateReference } from "../lib/mail-templates";
import { ORDER_AUTOMATION_STAGES, findMailPreset } from "../lib/mail-presets";
import MailWriter from "./MailWriter";
import MailTemplatePicker from "./MailTemplatePicker";

const FALLBACK_ORDER_DRAFT = {
  subject: "Cập nhật đơn hàng {{orderCode}} từ ORORA",
  text: "Chào {{customerName}},\n\nCảm ơn bạn đã đặt hàng tại ORORA.\n\nThân mến,\nORORA",
};

export default function OrderEmails({ initialDraft, initialOrderId = "", onManageTemplates, purpose = "automation", onSent, canUseNewsletter = true }) {
  const isAutomation = purpose === "automation";
  const needsNewsletter = isAutomation || canUseNewsletter;
  const [stage, setStage] = useState("received");
  const [automations, setAutomations] = useState(null);
  const [draft, setDraft] = useState(
    initialDraft
      ? { design: initialDraft.design, subject: initialDraft.subject, text: initialDraft.text, ...(initialDraft.templateRef ? { templateRef: initialDraft.templateRef } : {}) }
      : needsNewsletter ? null : FALLBACK_ORDER_DRAFT,
  );
  const [picker, setPicker] = useState(false);
  const [loading, setLoading] = useState(needsNewsletter);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!needsNewsletter) return;
    let alive = true;
    async function load() {
      setLoading(true);
      try {
        const [data] = await Promise.all([request(), request({ action: "ensureDefaultTemplates" })]);
        if (alive) {
          const map = data.orderAutomations || { received: data.orderTemplate };
          setAutomations(map);
          setDraft((current) => current || map.received || data.orderTemplate);
          setError("");
        }
      } catch (cause) { if (alive) setError(cause.message); }
      finally { if (alive) setLoading(false); }
    }
    load(); return () => { alive = false; };
  }, [version, needsNewsletter]);
  const activeStageMeta = ORDER_AUTOMATION_STAGES.find((item) => item.stage === stage) || ORDER_AUTOMATION_STAGES[0];
  const selectStage = (nextStage) => {
    setStage(nextStage);
    const saved = automations?.[nextStage];
    const preset = findMailPreset(nextStage);
    const next = saved || (preset ? { design: preset.design, subject: preset.subject, text: preset.text } : FALLBACK_ORDER_DRAFT);
    setDraft(next);
  };
  return <div className="admin-order-emails">
    {isAutomation && (
      <>
        <div className="order-status-tabs" role="tablist" aria-label="Các mẫu thư đơn hàng tự động" style={{ marginBottom: 12 }}>
          {ORDER_AUTOMATION_STAGES.map((item) => (
            <button key={item.stage} type="button" role="tab" aria-selected={stage === item.stage} aria-pressed={stage === item.stage} onClick={() => selectStage(item.stage)}>
              {item.label}
            </button>
          ))}
        </div>
        <p className="admin-context-note">{activeStageMeta.hint} Thay đổi tại đây chỉ áp dụng cho các lần gửi tiếp theo; gửi riêng cho khách trong chi tiết đơn hàng.</p>
        {stage === "cart_reminder" && <CartReminderSettings />}
      </>
    )}
    {error && <p className="admin-error" role="alert">{error} <button type="button" className="admin-btn" onClick={() => setVersion((value) => value + 1)}>Tải lại</button></p>}
    {loading ? <p>Đang tải mẫu thư đơn hàng…</p> : draft && <MailWriter key={isAutomation ? `auto-${stage}` : "send"} mode="order_auto" allowedModes={["order_auto"]} purpose={purpose} title={isAutomation ? `Thư tự động · ${activeStageMeta.label}` : null} initialOrderId={initialOrderId} value={draft} onChange={setDraft} onChooseTemplate={canUseNewsletter ? () => setPicker(true) : undefined} request={canUseNewsletter ? request : undefined} onApply={async (_mode, message) => {
      const res = await request({ action: "saveOrderTemplate", ...(isAutomation ? { stage } : {}), ...message });
      if (isAutomation) setAutomations((prev) => ({ ...(prev || {}), [stage]: message }));
      return res;
    }} onSent={onSent} />}
    {canUseNewsletter && picker && <MailTemplatePicker request={request} kind="order_auto" orderContext includePrivate onClose={() => setPicker(false)} onUse={(item) => { setDraft({ design: item.design, subject: item.subject, text: item.text, templateKind: item.kind, ...(templateReference(item) ? { templateRef: templateReference(item) } : {}) }); setPicker(false); }} onManage={onManageTemplates ? () => { setPicker(false); onManageTemplates(); } : undefined} />}
  </div>;
}
