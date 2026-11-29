// native/organs/domain-ledger.test.mjs: the cube's domain rule (the owner, 2026-11-29): janus WRITES Structure cells only (SEG, CON, SYN). It may READ every cell. The check is pharos's one
// implementation (pharos tools/domain-ledger.mjs; the ledger is pharos docs/CUBE-LEDGER.md). janus carries no out-of-domain write: a new one fails here. Skips with a typed reason when pharos
// is not beside janus (the pointer, not a copy). Run: node --test native/organs/domain-ledger.test.mjs
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const TOOL = [process.env.PHAROS_HOME, path.join(ROOT, "..", "pharos")].filter(Boolean).map((d) => path.join(d, "tools", "domain-ledger.mjs")).find((f) => fs.existsSync(f));
const T = { skip: TOOL ? false : "pharos-absent: clone scores-patch-points/pharos beside janus, or set PHAROS_HOME (tools/domain-ledger.mjs is the check)" };
const run = (domain, ...extra) => spawnSync(process.execPath, [TOOL, "--repo", ROOT, "--domain", domain, "--root", "native", ...extra], { encoding: "utf8" });

test("janus writes only Structure cells: no write outside SEG, CON and SYN (and none recorded as carried)", T, () => {
  const r = run("Structure", "--baseline", "domain-baseline.jsonl"); assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).outOfDomain, 0, "nothing is carried: janus has no baseline of out-of-domain writes");
});
test("control built to fail: the same scan, told janus owns Existence, finds its Structure writes, so the check sees what janus writes", T, () => {
  const r = run("Existence", "--baseline", "/dev/null"); assert.equal(r.status, 1); assert.match(r.stderr, /NEW write\(s\) outside Existence/);
});
