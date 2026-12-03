import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { capturedSaleTotalMatches, parseObsMoney } from "../src/app/sales/helpers/capturedSaleTotal.ts";

for (const path of ["../sgo_dnx_extension/content-dxn.js", "../sgo_dnx_extension_dev/content-dxn.js"]) {
  const source = readFileSync(new URL(path, import.meta.url.replace("/scripts/", "/")), "utf8");
  const prefix = source.slice(0, source.indexOf("const isCustomerLabel"));
  const read = (text) => vm.runInNewContext(`${prefix}\nreadObsTotal()`, {
    document: { querySelector: (selector) => selector === "#section-9 span" && text != null ? { textContent: text } : null },
  });
  assert.equal(read("S/\u00a0 99.00"), 99);
  assert.equal(read("S/ 1,000.00"), 1000);
  assert.equal(read(null), null);
  assert.equal(read("S/ 99.00 100.00"), null);
  assert.equal(read("S/ 0.00"), null);
}
assert.equal(capturedSaleTotalMatches(1000, 1000), true);
assert.equal(capturedSaleTotalMatches(1000, 999.99), false);
assert.equal(capturedSaleTotalMatches(1000, 1000.01), false);
assert.equal(capturedSaleTotalMatches(0.3, 0.1 + 0.2), true);
assert.equal(capturedSaleTotalMatches(1000, NaN), false);
assert.equal(capturedSaleTotalMatches(0, 0), false);
assert.equal(parseObsMoney("S/\u00a0 99.00"), 99);
assert.equal(parseObsMoney("S/ 1,000.00"), 1000);
assert.equal(parseObsMoney("S/ 99.00 100.00"), null);
console.log("Lectura del total OBS: OK");
