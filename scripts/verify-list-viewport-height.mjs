import assert from "node:assert/strict";
import { listViewportHeight } from "../src/components/common/listViewportHeight.ts";

assert.equal(listViewportHeight(900, 200, 0, 20), 680);
assert.equal(listViewportHeight(900, 100, 100, 20), 680);
assert.equal(listViewportHeight(900, 850, 0, 20), 320);
assert.equal(listViewportHeight(800.8, 180.3, 0, 16), 604);
console.log("Altura disponible para listados: OK");
