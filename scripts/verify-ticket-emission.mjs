import assert from "node:assert/strict";
import { ticketEmissionFromSale } from "../src/app/sales/helpers/ticketEmission.ts";
const expected = { date: "03/12/2026", dateTime: "03/12/2026 09:14:23", dateISO: "2026-12-03" };
assert.deepEqual(ticketEmissionFromSale("2026-12-03T09:14:23"), expected);
assert.deepEqual(ticketEmissionFromSale("03/12/2026 09:14:23"), expected);
assert.equal(ticketEmissionFromSale(""), null);
assert.equal(ticketEmissionFromSale("2026-12-03"), null);
assert.equal(ticketEmissionFromSale("31/02/2026 09:14:23"), null);
console.log("Fecha y hora de ticket verificadas");
