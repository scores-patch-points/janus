// native/organs/reasoning-library.test.mjs — the library's own falsifiers: two independent methods per head must AGREE, a declared cost must be honest about what it counts,
// and an attempt past its budget must not be run. EXPLORATORY: seeded problems, nothing held out. Run: node --test native/organs/reasoning-library.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HEADS, headIds, methodIds, solveWith, agree, key, classOf, catalog, fsize, sizeClass } from "./reasoning-library.js";
import { GEN, lcg } from "./reasoning-problems.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TAX = JSON.parse(fs.readFileSync(path.join(HERE, "..", "data", "reasoning-taxonomy.json"), "utf8"));

test("every head has exactly two methods, listed in the structural default order (alphabetical by id), each with a declared account of what its cost counts", () => {
  assert.deepEqual(headIds().sort(), ["announce", "deduction", "entails-fde", "eu-maximal", "grounded", "posterior"]);
  for (const id of headIds()) { const ms = methodIds(id); assert.equal(ms.length, 2, id); assert.deepEqual(ms, [...ms].sort(), id + " is in alphabetical default order"); for (const m of HEADS[id].methods) assert.ok(m.says && m.says.length > 10, id + "/" + m.id); }
});
test("each head's worked example is answered by BOTH of its methods", () => {
  for (const id of headIds()) { const ex = HEADS[id].example; for (const m of HEADS[id].methods) assert.equal(key(m.run(ex.problem)), key(ex.answer), `${id}/${m.id}`); }
});
test("FALSIFIER: the two methods of a head give the same answer on 9,600 seeded problems (1,600 per head); any disagreement means one method is wrong", () => {
  const r = lcg(71); let total = 0; const kinds = {};
  for (const id of headIds()) {
    kinds[id] = new Set();
    for (let i = 0; i < 1600; i += 1) {
      const problem = GEN[id](r), a = agree(id, problem, { cap: 2e5 });
      assert.ok(a.results.length >= 1, "at least one method fits the cap"); if (a.results.length === 2) { if (!a.agree) assert.fail(`${id}: ${JSON.stringify(a.results.map((x) => [x.method, x.answer]))} on ${JSON.stringify(problem, (k, v) => (typeof v === "bigint" ? String(v) : v)).slice(0, 200)}`); total += 1; kinds[id].add(key(a.results[0].answer)); }
    }
  }
  assert.ok(total > 6000, "both methods actually ran together on most problems: " + total);
  for (const id of ["grounded", "entails-fde", "announce", "eu-maximal", "posterior", "deduction"]) assert.ok(kinds[id].size > 1, id + " produced more than one distinct answer, so agreement is not a constant");
});
test("an attempt past its budget is NOT run and spends the whole budget; one within budget spends exactly its declared cost", () => {
  const big = GEN.grounded(lcg(72), 14), n = 14; big.af = { args: Array.from({ length: n }, (_, i) => "a" + i), attacks: [["a0", "a1"]] };
  const over = solveWith("grounded", "complete-enumeration", big, { budget: 1000 });
  assert.deepEqual([over.resolved, over.work, over.answer], [false, 1000, undefined]);
  const fp = solveWith("grounded", "fixpoint", big, { budget: 1000 });
  assert.equal(fp.resolved, true); assert.equal(fp.work, fp.cost); assert.ok(fp.cost < 1000);
  assert.throws(() => solveWith("grounded", "fixpoint", big, { budget: 0 }), TypeError);
  assert.throws(() => solveWith("grounded", "nope", big, { budget: 5 }), TypeError);
});
test("the declared costs are monotone in the thing they count: enumeration doubles per argument, a fixpoint does not", () => {
  const af = (n) => ({ af: { args: Array.from({ length: n }, (_, i) => "a" + i), attacks: [] } });
  const e = HEADS.grounded.methods.find((m) => m.id === "complete-enumeration"), f = HEADS.grounded.methods.find((m) => m.id === "fixpoint");
  for (let n = 1; n < 12; n += 1) { assert.ok(e.cost(af(n + 1)) >= 2 * e.cost(af(n)), "doubles at " + n); assert.ok(f.cost(af(n + 1)) < 2 * f.cost(af(n)) + 8, "does not double at " + n); }
  assert.ok(e.cost(af(12)) > f.cost(af(12)) * 50);
});
test("the class of a problem is its head plus a log-scale bucket of its size (no tuned threshold)", () => {
  assert.equal(sizeClass(0), 0); assert.equal(sizeClass(1), 1); assert.equal(sizeClass(7), 3); assert.equal(sizeClass(8), 3); assert.equal(sizeClass(15), 4);
  assert.equal(classOf("grounded", { af: { args: ["a", "b", "c"], attacks: [] } }), "grounded/b2");
  assert.equal(fsize({ ann: [{ p: "p" }, { K: ["a", { p: "p" }] }] }), 4);
});
test("the catalogue joins to the taxonomy: every head names rows that exist and are TESTED", () => {
  for (const c of catalog(TAX)) { assert.ok(c.rows.length >= 1); for (const [i, r] of c.rows.entries()) { assert.ok(c.rowNames[i], c.head + " names a row that is not in the taxonomy: " + r); assert.equal(c.rowStatus[i], "TESTED", c.head + "/" + r); } }
});
