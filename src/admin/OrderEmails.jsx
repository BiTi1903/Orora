import CartReminderSettings from "./CartReminderSettings";
import { useEffect, useState } from "react";
import { newsletterRequest as request } from "./newsletter-api";
import { ORDER_AUTOMATION_STAGES, findMailPreset } from "../lib/mail-presets";
import { ORDER_MAIL_RULE_META, PAYMENT_SCOPE_LABELS, normalizeOrderMailRules } from "../lib/order-mail-rules";
import { useConfirm } from "./confirm-context";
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
  const confirm = useConfirm();
  const isAutomation = purpose === "automation";
  const needsNewsletter = isAutomation || canUseNewsletter;
  const [stage, setStage] = useState("received");
  const [automations, setAutomations] = useState(null);
  const [rules, setRules] = useState(() => normalizeOrderMailRules({}));
  const [savingRule, setSavingRule] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [ruleNotice, setRuleNotice] = useState(null);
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
          setRules(normalizeOrderMailRules(data.orderMailRules || {}));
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
  const stageRuleMeta = isAutomation ? ORDER_MAIL_RULE_META[stage] : null;
  const stageRule = stageRuleMeta ? rules[stage] : null;

  const savedFor = (nextStage) => {
    if (nextStage === "welcome") return welcome || FALLBACK_ORDER_DRAFT;
    const saved = automations?.[nextStage];
    const preset = findMailPreset(nextStage);
    return saved || (preset ? { design: preset.design, subject: preset.subject, text: preset.text } : FALLBACK_ORDER_DRAFT);
  };

  const selectStage = (nextStage) => {
    setStage(nextStage);
    setDraft(savedFor(nextStage));
    setRuleNotice(null);
  };

  const patchStageRule = (patch) => {
    setRules((prev) => ({ ...prev, [stage]: { ...prev[stage], ...patch } }));
    setRuleNotice(null);
  };

  const saveRule = async () => {
    if (!stageRuleMeta || savingRule) return;
    setSavingRule(true);
    setRuleNotice(null);
    try {
      const payload = { [stage]: stageRule };
      const res = await request({ action: "saveOrderMailRules", rules: payload });
      if (res.orderMailRules) setRules(normalizeOrderMailRules(res.orderMailRules));
      setRuleNotice({ text: res.message || "Đã lưu quy tắc gửi thư tự động." });
    } catch (cause) {
      setRuleNotice({ error: true, text: cause.message });
    } finally {
      setSavingRule(false);
    }
  };

  const syncTemplates = async (all = false) => {
    if (syncing) return;
    const prompt = all
      ? "Đồng bộ toàn bộ mẫu thư đơn hàng về bộ mẫu chuẩn mới (thanh tiến trình thống nhất: 1. Đã xác nhận · 2. Đang giao hàng · 3. Hoàn tất)? Nội dung đã chỉnh tay trên các mẫu đơn hàng sẽ được thay bằng mẫu chuẩn mới."
      : `Đồng bộ mẫu “${activeStageMeta.label}” về mẫu chuẩn mới (1. Đã xác nhận · 2. Đang giao hàng · 3. Hoàn tất)?`;
    if (!await confirm(prompt, { title: all ? "Đồng bộ toàn bộ mẫu thư đơn hàng" : "Đồng bộ mẫu thư chuẩn", confirmLabel: "Đồng bộ ngay" })) return;
    setSyncing(true);
    setRuleNotice(null);
    try {
      const res = await request({ action: "syncDefaultOrderTemplates", ...(all ? { all: true } : { stage }) });
      if (res.synced) {
        setAutomations((prev) => ({ ...(prev || {}), ...res.synced }));
        if (res.synced[stage]) setDraft(res.synced[stage]);
      }
      setRuleNotice({ text: res.message || "Đã đồng bộ mẫu chuẩn." });
    } catch (cause) {
      setRuleNotice({ error: true, text: cause.message });
    } finally {
      setSyncing(false);
    }
  };

  const typeOptions = isAutomation ? undefined : [
    ...(initialDraft ? [{ value: "custom", label: "Nội dung đang soạn" }] : []),
    ...(canUseNewsletter ? SEND_TYPES.map((item) => ({ value: item.stage, label: item.label })) : []),
  ];
  const chooseSendType = (value) => {
    setSendType(value);
    if (value === "custom") setDraft({ design: initialDraft.design, subject: initialDraft.subject, text: initialDraft.text, ...(initialDraft.templateRef ? { templateRef: initialDraft.templateRef } : {}) });
    else setDraft(savedFor(value));
  };

  return <div className="admin-order-emails">
    {isAutomation && (
      <>
        <div className="order-status-tabs" role="tablist" aria-label="Các mẫu thư đơn hàng tự động" style={{ marginBottom: 12 }}>
          {AUTOMATION_TABS.map((item) => {
            const disabledStage = ORDER_MAIL_RULE_META[item.stage] && rules[item.stage]?.enabled === false;
            return (
              <button key={item.stage} type="button" role="tab" aria-selected={stage === item.stage} aria-pressed={stage === item.stage} onClick={() => selectStage(item.stage)}>
                {item.label}
                {disabledStage && <span className="mail-stage-off-tag">Tắt</span>}
              </button>
            );
          })}
        </div>
        <div className="order-mail-stage-bar">
          <p className="admin-context-note" style={{ margin: 0 }}>{activeStageMeta.hint}</p>
          {!isWelcome && (
            <div className="admin-actions">
              <button type="button" className="admin-btn" disabled={loading || syncing} onClick={() => syncTemplates(false)}>
                {syncing ? "Đang đồng bộ…" : "Đồng bộ mẫu này"}
              </button>
              <button type="button" className="admin-btn" disabled={loading || syncing} onClick={() => syncTemplates(true)}>
                Đồng bộ tất cả mẫu chuẩn
              </button>
            </div>
          )}
        </div>
        {stageRuleMeta && stageRule && (
          <div className="admin-detail-box order-mail-rule-box">
            <div className="order-mail-rule-head">
              <h3>Quy tắc gửi tự động · {activeStageMeta.label}</h3>
              <label className="admin-check" style={{ margin: 0 }}>
                <input
                  type="checkbox"
                  role="switch"
                  checked={stageRule.enabled !== false}
                  onChange={(event) => patchStageRule({ enabled: event.target.checked })}
                />
                {stageRule.enabled !== false ? "Đang bật gửi tự động" : "Đang tắt gửi tự động"}
              </label>
            </div>
            <div className="order-mail-rule-grid">
              <label className="admin-field">
                Khi nào gửi
                {stageRuleMeta.triggerOptions.length > 1 ? (
                  <select
                    value={stageRule.trigger}
                    disabled={savingRule || !stageRule.enabled}
                    onChange={(event) => patchStageRule({ trigger: event.target.value })}
                  >
                    {stageRuleMeta.triggerOptions.map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                ) : (
                  <input type="text" readOnly value={stageRuleMeta.triggerOptions[0][1]} />
                )}
              </label>
              <label className="admin-field">
                Loại thanh toán áp dụng
                {stageRuleMeta.paymentOptions.length > 1 ? (
                  <select
                    value={stageRule.paymentMethods}
                    disabled={savingRule || !stageRule.enabled}
                    onChange={(event) => patchStageRule({ paymentMethods: event.target.value })}
                  >
                    {stageRuleMeta.paymentOptions.map((key) => (
                      <option key={key} value={key}>{PAYMENT_SCOPE_LABELS[key]}</option>
                    ))}
                  </select>
                ) : (
                  <input type="text" readOnly value={PAYMENT_SCOPE_LABELS[stageRuleMeta.paymentOptions[0]]} />
                )}
              </label>
              {stageRuleMeta.hasDelayMinutes && (
                <label className="admin-field">
                  Gửi nhắc sau (phút)
                  <input
                    type="number"
                    min={5}
                    max={1440}
                    disabled={savingRule || !stageRule.enabled}
                    value={stageRule.delayMinutes ?? 5}
                    onChange={(event) => patchStageRule({ delayMinutes: event.target.value === "" ? "" : Number(event.target.value) })}
                  />
                </label>
              )}
            </div>
            <div className="order-mail-rule-foot">
              <p className="admin-muted" style={{ margin: 0 }}>{stageRuleMeta.note}</p>
              <button type="button" className="admin-btn primary" disabled={savingRule} onClick={saveRule}>
                {savingRule ? "Đang lưu…" : "Lưu quy tắc gửi"}
              </button>
            </div>
            {ruleNotice && <p className={ruleNotice.error ? "admin-error" : "admin-success"} role={ruleNotice.error ? "alert" : "status"} style={{ margin: "10px 0 0" }}>{ruleNotice.text}</p>}
          </div>
        )}
        {!stageRuleMeta && ruleNotice && <p className={ruleNotice.error ? "admin-error" : "admin-success"} role={ruleNotice.error ? "alert" : "status"}>{ruleNotice.text}</p>}
        {stage === "cart_reminder" && <CartReminderSettings />}
      </>
    )}
    {error && <p className="admin-error" role="alert">{error} <button type="button" className="admin-btn" onClick={() => setVersion((value) => value + 1)}>Tải lại</button></p>}
    {loading ? <p>Đang tải mẫu thư…</p> : draft && <MailWriter key={isAutomation ? `auto-${stage}` : "send"} mode={isWelcome ? "welcome_auto" : "order_auto"} allowedModes={[isWelcome ? "welcome_auto" : "order_auto"]} purpose={purpose} previewStage={isAutomation ? stage : sendType} title={isAutomation ? `Thư tự động · ${activeStageMeta.label}` : null} initialOrderId={initialOrderId} value={draft} onChange={setDraft} typeOptions={typeOptions?.length ? typeOptions : undefined} typeValue={sendType} onTypeChange={chooseSendType} onApply={async (_mode, message) => {
      if (isWelcome) {
        const res = await request({ action: "saveWelcome", ...message });
        setWelcome(message);
        return res;
      }
      const res = await request({ action: "saveOrderTemplate", ...(isAutomation ? { stage } : {}), ...message });
      if (isAutomation) setAutomations((prev) => ({ ...(prev || {}), [stage]: message }));
      return res;
    }} onSent={onSent} />}
  </div>;
}
