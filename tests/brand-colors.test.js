import test from "node:test";
import assert from "node:assert/strict";
import { brandColorVariables } from "../src/lib/brand-colors.js";

test("site-wide colors only override CSS variables the admin actually set", () => {
  assert.deepEqual(brandColorVariables({}), {});
  assert.deepEqual(brandColorVariables({ brandAccent: "", brandInk: "red", brandBackground: "url(x)" }), {}, "invalid or empty values keep the original palette");
  const vars = brandColorVariables({ brandAccent: "#2F6F5E", brandInk: "#111", brandBackground: "#fffdf8" });
  assert.equal(vars["--rose-deep"], "#2F6F5E");
  assert.equal(vars["--store-button-pink"], "#2F6F5E");
  assert.match(vars["--rose"], /^color-mix\(in srgb, #2F6F5E 78%, #ffffff\)$/);
  assert.equal(vars["--plum"], "#111");
  assert.equal(vars["--bg"], "#fffdf8");
});
