// Quy tắc gửi tự động cho từng loại thư đơn hàng (lưu tại newsletterSettings/orderMailRules).
// Giá trị mặc định giữ nguyên hành vi chuẩn đang chạy của hệ thống.

export const PAYMENT_SCOPE_LABELS = {
  all: "Tất cả (COD & Chuyển khoản)",
  cod_and_manual: "Đơn COD & Chuyển khoản thủ công (PayOS gửi mẫu Đã thanh toán)",
  cod: "Chỉ đơn COD (Thanh toán khi nhận hàng)",
  bank_transfer: "Chỉ đơn Chuyển khoản (PayOS / VietQR)",
};

export const ORDER_MAIL_RULE_META = {
  received: {
    triggerOptions: [
      ["on_order_created", "Ngay khi khách đặt đơn thành công"],
      ["on_confirmed", "Khi Admin chuyển trạng thái sang Đã xác nhận"],
    ],
    paymentOptions: ["cod_and_manual", "all", "cod", "bank_transfer"],
    note: "Mặc định gửi ngay cho đơn COD & VietQR tĩnh; đơn PayOS đợi thanh toán xong sẽ gửi mẫu “Đã thanh toán”.",
  },
  payment_confirmed: {
    triggerOptions: [
      ["on_paid", "Ngay khi PayOS báo đã nhận tiền hoặc Admin đánh dấu Đã thanh toán"],
    ],
    paymentOptions: ["bank_transfer", "all"],
    note: "Gửi tự động khi đơn được xác nhận thanh toán.",
  },
  payment_reminder: {
    triggerOptions: [
      ["after_unpaid_minutes", "Khi đơn chuyển khoản quá thời gian chờ mà chưa thanh toán"],
    ],
    paymentOptions: ["bank_transfer"],
    hasDelayMinutes: true,
    note: "Chỉ gửi 1 lần cho đơn chuyển khoản chưa thanh toán và chưa bị hủy.",
  },
  shipping: {
    triggerOptions: [
      ["on_shipping", "Khi Admin chuyển trạng thái đơn sang Đang giao hàng"],
    ],
    paymentOptions: ["all", "cod", "bank_transfer"],
    note: "Tự động kèm mã vận đơn (nếu đã nhập) và làm nổi bật bước “2. Đang giao hàng”.",
  },
  delivered: {
    triggerOptions: [
      ["on_completed", "Khi Admin đánh dấu Hoàn tất đơn hàng"],
    ],
    paymentOptions: ["all", "cod", "bank_transfer"],
    note: "Thư Hoàn tất cũng chính là thư Cảm ơn sau khi nhận hàng (sáng đủ 3 bước tới “3. Hoàn tất”).",
  },
  cancelled: {
    triggerOptions: [
      ["on_cancel_manual", "Khi Admin tích “Gửi email cho khách” lúc hủy & đơn quá hạn thanh toán"],
      ["on_cancel_auto_all", "Tự động gửi cho mọi lần hủy đơn"],
    ],
    paymentOptions: ["all", "cod", "bank_transfer"],
    note: "Thông báo hủy đơn và hoàn lượt mã ưu đãi (nếu có).",
  },
  refunded: {
    triggerOptions: [
      ["on_refund", "Khi Admin ghi nhận hoàn tiền và chọn gửi email cho khách"],
    ],
    paymentOptions: ["all", "bank_transfer", "cod"],
    note: "Thông báo số tiền đã hoàn, phương thức hoàn và thời gian nhận tiền dự kiến.",
  },
};

export const ORDER_MAIL_RULE_DEFAULTS = Object.freeze({
  received: Object.freeze({
    enabled: true,
    trigger: "on_order_created",
    paymentMethods: "cod_and_manual",
  }),
  payment_confirmed: Object.freeze({
    enabled: true,
    trigger: "on_paid",
    paymentMethods: "bank_transfer",
  }),
  payment_reminder: Object.freeze({
    enabled: true,
    trigger: "after_unpaid_minutes",
    paymentMethods: "bank_transfer",
    delayMinutes: 5,
  }),
  shipping: Object.freeze({
    enabled: true,
    trigger: "on_shipping",
    paymentMethods: "all",
  }),
  delivered: Object.freeze({
    enabled: true,
    trigger: "on_completed",
    paymentMethods: "all",
  }),
  cancelled: Object.freeze({
    enabled: true,
    trigger: "on_cancel_manual",
    paymentMethods: "all",
  }),
  refunded: Object.freeze({
    enabled: true,
    trigger: "on_refund",
    paymentMethods: "all",
  }),
});

export function normalizeOrderMailRules(raw = {}) {
  const source = raw && typeof raw === "object" ? raw : {};
  const result = {};
  for (const [stage, defaults] of Object.entries(ORDER_MAIL_RULE_DEFAULTS)) {
    const item = source[stage] && typeof source[stage] === "object" ? source[stage] : {};
    const meta = ORDER_MAIL_RULE_META[stage];
    const validTriggers = meta.triggerOptions.map(([key]) => key);
    const trigger = validTriggers.includes(item.trigger) ? item.trigger : defaults.trigger;
    const paymentMethods = meta.paymentOptions.includes(item.paymentMethods)
      ? item.paymentMethods
      : defaults.paymentMethods;
    const normalized = {
      enabled: typeof item.enabled === "boolean" ? item.enabled : defaults.enabled,
      trigger,
      paymentMethods,
    };
    if (meta.hasDelayMinutes) {
      const minutes = Number(item.delayMinutes);
      normalized.delayMinutes =
        Number.isInteger(minutes) && minutes >= 5 && minutes <= 1440
          ? minutes
          : defaults.delayMinutes;
    }
    result[stage] = normalized;
  }
  return result;
}

export function matchesRulePaymentMethod(scope, paymentMethod, { isPayosPending = false } = {}) {
  const method = paymentMethod === "bank_transfer" ? "bank_transfer" : "cod";
  if (scope === "all") return true;
  if (scope === "cod") return method === "cod";
  if (scope === "bank_transfer") return method === "bank_transfer";
  if (scope === "cod_and_manual") {
    return method === "cod" || (method === "bank_transfer" && !isPayosPending);
  }
  return true;
}

export function shouldSendOrderMail(rules, stage, { paymentMethod, isPayosPending = false, trigger, manualOptIn = false } = {}) {
  const normalized = normalizeOrderMailRules(rules);
  const rule = normalized[stage];
  if (!rule || rule.enabled === false) return false;
  if (!matchesRulePaymentMethod(rule.paymentMethods, paymentMethod, { isPayosPending })) return false;
  if (stage === "received" && trigger) {
    return rule.trigger === trigger;
  }
  if (stage === "cancelled") {
    if (trigger === "timeout") return true;
    return rule.trigger === "on_cancel_auto_all" || manualOptIn === true;
  }
  return true;
}
