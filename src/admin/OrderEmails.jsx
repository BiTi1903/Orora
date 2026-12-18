import useDraftGuard from "../hooks/useDraftGuard";
import CartReminderSettings from "./CartReminderSettings";
import { useEffect, useState } from "react";
import { newsletterRequest as request } from "./newsletter-api";
import { ORDER_AUTOMATION_STAGES, findMailPreset } from "../lib/mail-presets";
import MailWriter from "./MailWriter";

// Thư chào mừng người đăng ký nhận tin cũng là một thư tự động, nên sửa chung tại đây.
const WELCOME_STAGE = { stage: "welcome", label: "Chào mừng đăng ký", hint: "Gửi tự động khi khách đăng ký nhận tin trên website (không chứa thông tin đơn hàng)." };
const AUTOMATION_TABS = [...ORDER_AUTOMATION_STAGES, WELCOME_STAGE];
// Loại thư có thể chọn khi gửi riêng cho một đơn: nạp nội dung đã lưu của loại đó.
const SEND_TYPES = ORDER_AUTOMATION_STAGES.filter((item) => item.stage !== "cart_reminder");

const FALLBACK_ORDER_DRAFT = {
  subject: "Cập nhật đơn hàng {{orderCode}} từ ORORA",
  text: "Chào {{customerName}},\n\nCảm ơn bạn đã đặt hàng tại ORORA.\n\nThân mến,\nORORA",
};

export default function OrderEmails({ initialDraft, initialOrderId = "", purpose = "automation", onSent, canUseNewsletter = true }) {
  const isAutomation = purpose === "automation";
  const needsNewsletter = isAutomation || canUseNewsletter;
  const [stage, setStage] = useState("received");
  const [automations, setAutomations] = useState(null);
  const [draft, setDraft] = useState(
    initialDraft
      ? { design: initialDraft.design, subject: initialDraft.subject, text: initialDraft.text, ...(initialDraft.templateRef ? { templateRef: initialDraft.templateRef } : {}) }
      : needsNewsletter ? null : FALLBACK_ORDER_DRAFT,
  );
  const [welcome, setWelcome] = useState(null);
  const [sendType, setSendType] = useState(initialDraft ? "custom" : "received");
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
          setWelcome(data.welcome || null);
          setDraft((current) => current || map.received || data.orderTemplate);
          setError("");
        }
      } catch (cause) { if (alive) setError(cause.message); }
      finally { if (alive) setLoading(false); }
    }
    load(); return () => { alive = false; };
  }, [version, needsNewsletter]);
  const activeStageMeta = AUTOMATION_TABS.find((item) => item.stage === stage) || AUTOMATION_TABS[0];
  const isWelcome = isAutomation && stage === "welcome";
  const savedFor = (nextStage) => {
    if (nextStage === "welcome") return welcome || FALLBACK_ORDER_DRAFT;
    const saved = automations?.[nextStage];
    const preset = findMailPreset(nextStage);
    return saved || (preset ? { design: preset.design, subject: preset.subject, text: preset.text } : FALLBACK_ORDER_DRAFT);
  };
  const [edits, setEdits] = useState({});
  const [saving, setSaving] = useState(false);
  const hasDraft = (name) => Object.hasOwn(edits, name);
  const key = isAutomation ? stage : sendType;
  const current = edits[key] || draft;
  useDraftGuard(null, { dirty: Object.keys(edits).length > 0, busy: saving });
  const edit = (next) => setEdits(previous => {
    const copy = { ...previous };
    if (next.subject === draft.subject && next.text === draft.text &&
        JSON.stringify(next.design) === JSON.stringify(draft.design)) delete copy[key];
    else copy[key] = next;
    return copy;
  });
  const selectStage = (nextStage) => {
    if (stage === nextStage || saving || loading) return;
    setStage(nextStage);
    setDraft(savedFor(nextStage));
  };
  const typeOptions = isAutomation ? undefined : [
    ...(initialDraft ? [{ value: "custom", label: "Nội dung đang soạn" }] : []),
    ...(canUseNewsletter ? SEND_TYPES.map((item) => ({ value: item.stage, label: item.label })) : []),
  ];
  const chooseSendType = (value) => {
    if (sendType === value) return;
    setSendType(value);
    if (value === "custom") setDraft({ design: initialDraft.design, subject: initialDraft.subject, text: initialDraft.text, ...(initialDraft.templateRef ? { templateRef: initialDraft.templateRef } : {}) });
    else setDraft(savedFor(value));
  };
  return <div className="admin-order-emails">
    {isAutomation && (
      <>
        <label className="mail-stage-picker">Mẫu thư tự động
          <select value={stage} disabled={saving || loading} onChange={event => selectStage(event.target.value)}>
            {AUTOMATION_TABS.map(item => <option key={item.stage} value={item.stage}>{item.label}{hasDraft(item.stage) ? " • Chưa lưu" : ""}</option>)}
          </select>
        </label>
        <div className="order-status-tabs" role="tablist" aria-label="Các mẫu thư đơn hàng tự động" style={{ marginBottom: 12 }}>
          {AUTOMATION_TABS.map((item) => (
            <button key={item.stage} type="button" role="tab" aria-selected={stage === item.stage} disabled={saving || loading} onClick={() => selectStage(item.stage)}>
              {item.label}{hasDraft(item.stage) && <span>Chưa lưu</span>}
            </button>
          ))}
        </div>
        <p className="admin-context-note">{activeStageMeta.hint} Bấm vào từng loại để sửa trực tiếp; thay đổi chỉ áp dụng cho các lần gửi tiếp theo.</p>
        {stage === "cart_reminder" && <CartReminderSettings />}
      </>
    )}
    {error && <p className="admin-error" role="alert">{error} <button type="button" className="admin-btn" onClick={() => setVersion((value) => value + 1)}>Tải lại</button></p>}
    {loading ? <p>Đang tải mẫu thư…</p> : draft && <MailWriter key={isAutomation ? `auto-${stage}` : "send"} mode={isWelcome ? "welcome_auto" : "order_auto"} allowedModes={[isWelcome ? "welcome_auto" : "order_auto"]} purpose={purpose} previewStage={isAutomation ? stage : sendType} title={isAutomation ? `Thư tự động · ${activeStageMeta.label}` : null} initialOrderId={initialOrderId} value={current} onChange={edit} typeOptions={typeOptions?.length ? typeOptions : undefined} typeValue={sendType} onTypeChange={chooseSendType} onApply={async (_mode, message) => {
      setSaving(true);
      try {
        const res = await request(isWelcome
          ? { action: "saveWelcome", ...message }
          : { action: "saveOrderTemplate", ...(isAutomation ? { stage } : {}), ...message });
        if (isWelcome) setWelcome(message);
        else if (isAutomation) setAutomations(prev => ({ ...prev, [stage]: message }));
        setDraft(message);
        setEdits(previous => {
          if (previous[key] !== message) return previous;
          const next = { ...previous };
          delete next[key];
          return next;
        });
        return res;
      } finally { setSaving(false); }
    }} onSent={onSent} />}
  </div>;
}
