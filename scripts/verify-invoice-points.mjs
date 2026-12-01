import assert from "node:assert/strict";
import { areInvoicePointsCancelled } from "../src/app/sales/helpers/invoicePoints.ts";
assert.equal(areInvoicePointsCancelled(true, "01", "cancelado", "ANULADO"), true);
assert.equal(areInvoicePointsCancelled(true, "01", null, "  anulado  "), true);
assert.equal(areInvoicePointsCancelled(true, "01", "CANCELADO", "EMITIDO"), false);
assert.equal(areInvoicePointsCancelled(false, "01", "ANULADO"), false);
assert.equal(areInvoicePointsCancelled(true, "03", "ANULADO"), false);
console.log("Visualización de puntos de facturas anuladas verificada.");
