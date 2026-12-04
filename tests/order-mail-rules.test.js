import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeOrderMailRules,
  matchesRulePaymentMethod,
  shouldSendOrderMail,
} from "../src/lib/order-mail-rules.js";

test("normalizeOrderMailRules returns safe defaults and clamps invalid values", () => {
  const defaults = normalizeOrderMailRules();
  assert.equal(defaults.received.enabled, true);
  assert.equal(defaults.received.trigger, "on_order_created");
  assert.equal(defaults.received.paymentMethods, "cod_and_manual");
  assert.equal(defaults.payment_reminder.delayMinutes, 5);

  const custom = normalizeOrderMailRules({
    received: { enabled: true, trigger: "on_confirmed", paymentMethods: "cod" },
    shipping: { enabled: false, paymentMethods: "invalid_scope" },
    payment_reminder: { enabled: true, delayMinutes: 99999 },
  });
  assert.equal(custom.received.trigger, "on_confirmed");
  assert.equal(custom.received.paymentMethods, "cod");
  assert.equal(custom.shipping.enabled, false);
  assert.equal(custom.shipping.paymentMethods, "all");
  assert.equal(custom.payment_reminder.delayMinutes, 5);
});

test("matchesRulePaymentMethod filters COD, bank_transfer, cod_and_manual, and all accurately", () => {
  assert.equal(matchesRulePaymentMethod("all", "cod"), true);
  assert.equal(matchesRulePaymentMethod("all", "bank_transfer", { isPayosPending: true }), true);
  assert.equal(matchesRulePaymentMethod("cod_and_manual", "cod"), true);
  assert.equal(matchesRulePaymentMethod("cod_and_manual", "bank_transfer", { isPayosPending: true }), false);
  assert.equal(matchesRulePaymentMethod("cod_and_manual", "bank_transfer", { isPayosPending: false }), true);
  assert.equal(matchesRulePaymentMethod("cod", "bank_transfer"), false);
  assert.equal(matchesRulePaymentMethod("bank_transfer", "cod"), false);
});

test("shouldSendOrderMail enforces enabled toggle, trigger, and payment method rules", () => {
  const defaultRules = normalizeOrderMailRules();
  assert.equal(
    shouldSendOrderMail(defaultRules, "received", { paymentMethod: "cod", trigger: "on_order_created" }),
    true,
  );
  assert.equal(
    shouldSendOrderMail(defaultRules, "received", { paymentMethod: "bank_transfer", isPayosPending: true, trigger: "on_order_created" }),
    false,
  );
  assert.equal(
    shouldSendOrderMail(defaultRules, "received", { paymentMethod: "cod", trigger: "on_confirmed" }),
    false,
  );

  const confirmedOnly = normalizeOrderMailRules({
    received: { enabled: true, trigger: "on_confirmed", paymentMethods: "all" },
    delivered: { enabled: false },
    cancelled: { enabled: true, trigger: "on_cancel_auto_all", paymentMethods: "cod" },
  });
  assert.equal(
    shouldSendOrderMail(confirmedOnly, "received", { paymentMethod: "cod", trigger: "on_order_created" }),
    false,
  );
  assert.equal(
    shouldSendOrderMail(confirmedOnly, "received", { paymentMethod: "cod", trigger: "on_confirmed" }),
    true,
  );
  assert.equal(
    shouldSendOrderMail(confirmedOnly, "delivered", { paymentMethod: "cod" }),
    false,
  );
  assert.equal(
    shouldSendOrderMail(confirmedOnly, "cancelled", { paymentMethod: "cod", manualOptIn: false }),
    true,
  );
  assert.equal(
    shouldSendOrderMail(confirmedOnly, "cancelled", { paymentMethod: "bank_transfer", manualOptIn: true }),
    false,
  );
});
