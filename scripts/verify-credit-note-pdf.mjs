import assert from "node:assert/strict";
import { buildCreditNoteQrData, creditNoteLineAmounts, creditNotePdfFilename } from "../src/app/accounting/components/creditNotePdfHelpers.ts";

const note = { serie: "FB01", numero: "00000690", fecha: "2026-06-27", ruc: "10085741654", dni: "", igv: 48.81, total: 320 };
assert.equal(creditNotePdfFilename(note, "10076194080"), "10076194080-07-FB01-00000690.pdf");
assert.equal(creditNotePdfFilename(note, ""), "nota-credito-FB01-00000690.pdf");
assert.equal(buildCreditNoteQrData(note, "10076194080", "hash"), "10076194080|07|FB01|00000690|48.81|320.00|2026-06-27|6|10085741654|hash");
assert.equal(buildCreditNoteQrData(note, "", "hash"), "");
assert.equal(buildCreditNoteQrData({ ...note, ruc: "", dni: "12345678" }, "10076194080", "").split("|")[7], "1");
const items = [{ cantidad: 2, precio: 76, importe: 128.81 }, { cantidad: 1, precio: 168, importe: 142.38 }];
assert.deepEqual(creditNoteLineAmounts(note, items, 0), [152, 168]);
assert.deepEqual(creditNoteLineAmounts({ ...note, total: 300 }, items, 20), [152, 168]);
assert.deepEqual(creditNoteLineAmounts({ ...note, total: 310 }, items, null), [128.81, 142.38]);
console.log("Datos de nota de crédito: QR e importes verificados.");
