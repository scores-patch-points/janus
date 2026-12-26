// The door opens on the log library handed in (PHAROS_LIB) when its bytes are the pinned ones, and on nothing else.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { createHash } from "node:crypto"; import { fileURLToPath } from "node:url";
import { openLedger } from "./reason-ledger.mjs";
const LIB = process.env.PHAROS_LIB, skip = LIB ? false : "set PHAROS_LIB";
const at = (pin) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "door-")), pointer = path.join(dir, "pharos.json"); fs.writeFileSync(pointer, JSON.stringify(pin)); return { dir, pointer }; };
const shaOf = (name) => createHash("sha256").update(fs.readFileSync(path.join(path.dirname(fileURLToPath(LIB)), name))).digest("hex");
test("pinned library, fold layer and cube: open, and what is written is read back", { skip }, async () => {
  const { dir, pointer } = at({ sha256: shaOf("pharos.mjs"), sig: { sha256: shaOf("sig.mjs") }, cells: { sha256: shaOf("cells.mjs") } }), D = await openLedger({ pointer, dir }); assert.equal(D.why, "open"); assert.ok(D.sig); assert.equal(typeof D.cellOf, "function");
  D.declare("reason-slot", "SEG·Ground", "a test"); const e = D.weave({ cell: "SEG·Ground", kind: "reason-slot", addr: "s:1", body: { a: 1 } }); assert.ok(e, D.counts.lastReason); assert.deepEqual(D.ask(["reason-slot"]).map((x) => x.body.a), [1]); });
test("other bytes than the pinned ones: off, and says so; a `lib` in the pointer is not followed", { skip }, async () => {
  const D = await openLedger(at({ lib: fileURLToPath(LIB), sha256: "00" })); assert.equal(D.on, false); assert.match(D.why, /not the pinned one/); }); // regex-ok: our own message
test("no library handed in: off, and says so", async () => { const was = process.env.PHAROS_LIB; delete process.env.PHAROS_LIB; try { const D = await openLedger(at({ lib: "./elsewhere.mjs", sha256: "00" })); assert.equal(D.on, false); assert.match(D.why, /PHAROS_LIB/); } finally { if (was !== undefined) process.env.PHAROS_LIB = was; } }); // regex-ok: our own message
