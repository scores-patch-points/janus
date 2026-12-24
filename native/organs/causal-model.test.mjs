// native/organs/causal-model.test.mjs — structural causal models against a gold that shares nothing with the organ: an integer POPULATION of exogenous
// worlds (each state weighted by the integer product of its numerators, out of the product of the denominators), the equations solved by an evaluator
// written here, intervention by overriding a value in that evaluator, and the counterfactual by a TWIN evaluation (factual and acted worlds side by side
// on the same exogenous state). Every comparison is integer cross-multiplication. Theorems checked numerically: the backdoor criterion implies the
// adjustment equals P(y | do x); d-separation implies numeric conditional independence; a counterfactual whose antecedent already holds is the
// observational conditional (composition). FALSIFIERS: conditioning in place of do, and a counterfactual that skips abduction, are caught by the gold.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/causal-model.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as SCM from "./causal-model.js";
import { frac, eq, show } from "./bayes.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

// ---- the gold ----
function popWorlds(spec) {   // spec: { exo: [[name, n, d]], endo: [{ name, parents, table }] } in topological order
  const out = [];
  for (let m = 0; m < 1 << spec.exo.length; m += 1) {
    const u = {}; let w = 1n; spec.exo.forEach(([name, n, d], i) => { const b = (m >> i) & 1; u[name] = b; w *= BigInt(b ? n : d - n); }); out.push({ u, w });
  }
  return out;
}
function run(spec, u, over = {}) { const v = { ...u }; for (const e of spec.endo) { if (e.name in over) { v[e.name] = over[e.name]; continue; } let k = 0; for (const p of e.parents) k = (k << 1) | v[p]; v[e.name] = e.table[k]; } return v; }
const ok = (v, ev) => Object.keys(ev).every((k) => v[k] === ev[k]);
function goldProb(spec, event, given = {}, over = {}) { let num = 0n, den = 0n; for (const { u, w } of popWorlds(spec)) { const v = run(spec, u, over); if (!ok(v, given)) continue; den += w; if (ok(v, event)) num += w; } return den === 0n ? null : [num, den]; }
function goldCf(spec, evidence, over, event) { let num = 0n, den = 0n; for (const { u, w } of popWorlds(spec)) { if (!ok(run(spec, u), evidence)) continue; den += w; if (ok(run(spec, u, over), event)) num += w; } return den === 0n ? null : [num, den]; }
const same = (f, g) => f[0] * g[1] === g[0] * f[1];
const toModel = (spec) => SCM.makeModel({ exogenous: Object.fromEntries(spec.exo.map(([n, a, b]) => [n, frac(a, b)])), endogenous: spec.endo });
function randomSpec(r) {
  const exo = Array.from({ length: ri(r, 1, 4) }, (_, i) => { const d = ri(r, 2, 6); return ["U" + i, ri(r, 0, d), d]; });
  const endo = [];
  for (let i = 0; i < ri(r, 2, 5); i += 1) {
    const pool = [...exo.map((e) => e[0]), ...endo.map((e) => e.name)], parents = [];
    for (const p of pool) if (r() < 0.4 && parents.length < 3) parents.push(p); if (!parents.length) parents.push(pool[Math.floor(r() * pool.length)]);
    endo.push({ name: "V" + i, parents, table: Array.from({ length: 1 << parents.length }, () => (r() < 0.5 ? 1 : 0)) });
  }
  return { exo, endo };
}

test("P(y | do x), P(y | x) and the structural counterfactual equal the population gold on 1,500 seeded models; confounding makes do and conditioning differ", () => {
  const r = lcg(301); const seen = { doChecked: 0, obsChecked: 0, cfChecked: 0, differ: 0, equalByBackdoor: 0, refused: 0 };
  for (let i = 0; i < 1500; i += 1) {
    const spec = randomSpec(r), M = toModel(spec), names = spec.endo.map((e) => e.name), X = names[ri(r, 0, names.length - 2)], Y = names[names.length - 1], x = ri(r, 0, 1), y = ri(r, 0, 1);
    const gd = goldProb(spec, { [Y]: y }, {}, { [X]: x }), pd = SCM.pDo(M, { [Y]: y }, { [X]: x }); assert.ok(same(pd, gd), `do: ${show(pd)} vs ${gd}`); seen.doChecked += 1;
    const go = goldProb(spec, { [Y]: y }, { [X]: x });
    if (go === null) { assert.throws(() => SCM.pObs(M, { [Y]: y }, { [X]: x }), RangeError); seen.refused += 1; }
    else {
      const po = SCM.pObs(M, { [Y]: y }, { [X]: x }); assert.ok(same(po, go)); seen.obsChecked += 1;
      if (!same(pd, po)) seen.differ += 1;
      if (SCM.satisfiesBackdoor(M, X, Y, [])) { assert.ok(same(pd, po), `no open backdoor path from ${X} to ${Y}, so P(y|do x) = P(y|x)`); seen.equalByBackdoor += 1; }
    }
    const evName = names[ri(r, 0, names.length - 1)], ev = { [evName]: ri(r, 0, 1) }, gc = goldCf(spec, ev, { [X]: x }, { [Y]: y });
    if (gc === null) assert.throws(() => SCM.counterfactual(M, { evidence: ev, do: { [X]: x }, event: { [Y]: y } }), RangeError);
    else { const c = SCM.counterfactual(M, { evidence: ev, do: { [X]: x }, event: { [Y]: y } }); assert.ok(same(c.value, gc), `cf ${show(c.value)} vs ${gc}`); seen.cfChecked += 1; }
  }
  console.log("SCM:", JSON.stringify(seen));
  for (const [k, v] of Object.entries(seen)) assert.ok(v > 0, `branch ${k}: ${JSON.stringify(seen)}`);
});

test("THEOREMS on 1,500 seeded models: backdoor criterion => adjustment = P(y|do x); d-separation => numeric independence; composition for counterfactuals", () => {
  const r = lcg(302); const seen = { backdoorHeld: 0, backdoorFailedAndDiffered: 0, backdoorFailedButEqual: 0, positivityRefused: 0, dsepIndependent: 0, composition: 0 };
  for (let i = 0; i < 1500; i += 1) {
    const spec = randomSpec(r), M = toModel(spec), names = spec.endo.map((e) => e.name); if (names.length < 3) continue;
    const X = names[0], Y = names[names.length - 1], others = names.slice(1, -1), Z = others.filter(() => r() < 0.5), x = ri(r, 0, 1);
    const gd = goldProb(spec, { [Y]: 1 }, {}, { [X]: x });
    let adj = null; try { adj = SCM.backdoorAdjust(M, { event: { [Y]: 1 }, x: { [X]: x }, Z }); } catch (e) { assert.ok(e instanceof RangeError); seen.positivityRefused += 1; }
    if (adj !== null) {
      if (SCM.satisfiesBackdoor(M, X, Y, Z)) { assert.ok(same(adj, gd), `backdoor holds for Z=${Z}: adjustment ${show(adj)} must equal do ${gd}`); seen.backdoorHeld += 1; }
      else if (!same(adj, gd)) seen.backdoorFailedAndDiffered += 1; else seen.backdoorFailedButEqual += 1;
    }
    const [A, B] = [names[ri(r, 0, names.length - 1)], names[ri(r, 0, names.length - 1)]], C = names.filter((n) => n !== A && n !== B && r() < 0.5);
    if (A !== B && SCM.dSeparated(M, [A], [B], C)) {   // P(a, b | c) = P(a | c) P(b | c) for every value, by the gold
      for (let m = 0; m < 1 << C.length; m += 1) { const c = Object.fromEntries(C.map((n, k) => [n, (m >> k) & 1])); const pc = goldProb(spec, c); if (pc[0] === 0n) continue;
        for (const a of [0, 1]) for (const b of [0, 1]) { const ab = goldProb(spec, { [A]: a, [B]: b }, c), pa = goldProb(spec, { [A]: a }, c), pb = goldProb(spec, { [B]: b }, c); assert.ok(ab[0] * pa[1] * pb[1] === pa[0] * pb[0] * ab[1], `d-separated ${A}, ${B} | ${C} but dependent`); } }
      seen.dsepIndependent += 1;
    }
    const fx = ri(r, 0, 1); if (goldProb(spec, { [X]: fx }) [0] > 0n) { const c = SCM.counterfactual(M, { evidence: { [X]: fx }, do: { [X]: fx }, event: { [Y]: 1 } }); assert.ok(same(c.value, goldProb(spec, { [Y]: 1 }, { [X]: fx })), "composition: had X been what it was, Y is what it was"); seen.composition += 1; }
  }
  console.log("SCM theorems (EXPLORATORY):", JSON.stringify(seen));
  for (const k of ["backdoorHeld", "backdoorFailedAndDiffered", "dsepIndependent", "composition"]) assert.ok(seen[k] > 0, `branch ${k}: ${JSON.stringify(seen)}`);
});

const firingSquad = (p) => SCM.makeModel({ exogenous: { U: p }, endogenous: [
  { name: "C", parents: ["U"], table: [0, 1] }, { name: "A", parents: ["C"], table: [0, 1] }, { name: "B", parents: ["C"], table: [0, 1] }, { name: "D", parents: ["A", "B"], table: [0, 1, 1, 1] }] });

test("worked case, Pearl's firing squad (recalled; the test checks the arithmetic): do, see and the counterfactual give three different answers", () => {
  const M = firingSquad(frac(3, 4));
  assert.ok(eq(SCM.pDo(M, { D: 1 }, { A: 0 }), frac(3, 4)), "had rifleman A been stopped, the prisoner dies iff the court ordered it");
  assert.ok(eq(SCM.pObs(M, { D: 1 }, { A: 0 }), frac(0)), "seeing A hold fire means there was no order");
  assert.ok(eq(SCM.counterfactual(M, { evidence: { D: 1 }, do: { A: 0 }, event: { D: 1 } }).value, frac(1)), "given the prisoner died, had A held fire he would still have died (B fired)");
  assert.equal(SCM.satisfiesBackdoor(M, "A", "D", []), false, "C is an open backdoor"); assert.equal(SCM.satisfiesBackdoor(M, "A", "D", ["C"]), true);
  assert.throws(() => SCM.backdoorAdjust(M, { event: { D: 1 }, x: { A: 0 }, Z: ["C"] }), RangeError, "A copies C, so positivity fails and the adjustment is refused");
  // a confounder that can be adjusted: Z causes X and Y with its own noise
  const N = SCM.makeModel({ exogenous: { Uz: frac(1, 2), Ux: frac(1, 3), Uy: frac(1, 5) }, endogenous: [
    { name: "Z", parents: ["Uz"], table: [0, 1] }, { name: "X", parents: ["Z", "Ux"], table: [0, 1, 1, 0] }, { name: "Y", parents: ["Z", "X", "Uy"], table: [0, 0, 0, 1, 1, 1, 0, 1] }] });
  assert.ok(SCM.satisfiesBackdoor(N, "X", "Y", ["Z"])); assert.ok(eq(SCM.backdoorAdjust(N, { event: { Y: 1 }, x: { X: 1 }, Z: ["Z"] }), SCM.pDo(N, { Y: 1 }, { X: 1 })));
});

test("FALSIFIERS: conditioning used in place of do on a confounded model, and a counterfactual that skips abduction, are both caught by the gold", () => {
  const spec = { exo: [["Uc", 1, 3], ["Un", 1, 2]], endo: [{ name: "X", parents: ["Uc"], table: [0, 1] }, { name: "Y", parents: ["Uc", "Un"], table: [0, 1, 1, 1] }] };   // X has no effect on Y; Uc confounds
  const M = toModel(spec), seeing = SCM.pObs(M, { Y: 1 }, { X: 1 }), gold = goldProb(spec, { Y: 1 }, {}, { X: 1 });
  assert.equal(same(seeing, gold), false, `conditioning gives ${show(seeing)}, the intervention ${gold.join("/")}`); assert.ok(same(SCM.pDo(M, { Y: 1 }, { X: 1 }), gold));
  const r = lcg(303); let caughtDo = 0, caughtCf = 0, n = 0;
  for (let i = 0; i < 800; i += 1) {
    const s = randomSpec(r), m = toModel(s), names = s.endo.map((e) => e.name), X = names[0], Y = names[names.length - 1]; if (X === Y) continue;
    const go = goldProb(s, { [Y]: 1 }, { [X]: 1 }), gd = goldProb(s, { [Y]: 1 }, {}, { [X]: 1 }); if (go === null) continue; n += 1;
    if (!same(SCM.pObs(m, { [Y]: 1 }, { [X]: 1 }), gd)) caughtDo += 1;
    const ev = { [Y]: 0 }, gc = goldCf(s, ev, { [X]: 1 }, { [Y]: 1 }); if (gc === null) continue;
    const skipped = SCM.pDo(m, { [Y]: 1 }, { [X]: 1 }); if (!same(skipped, gc)) caughtCf += 1;   // prediction under the PRIOR exogenous state, the evidence ignored
  }
  const fs = firingSquad(frac(3, 4)); assert.equal(eq(SCM.pDo(fs, { D: 1 }, { A: 0 }), SCM.counterfactual(fs, { evidence: { D: 1 }, do: { A: 0 }, event: { D: 1 } }).value), false);
  console.log(`SCM falsifiers: conditioning-for-do caught ${caughtDo}/${n}; abduction-skipped counterfactual caught ${caughtCf}/${n}`);
  assert.ok(caughtDo > 0 && caughtCf > 0);
});

test("typed refusals: a cycle, an undeclared parent, a short table, a probability above 1, a zero-probability condition", () => {
  assert.throws(() => SCM.makeModel({ exogenous: {}, endogenous: [{ name: "A", parents: ["B"], table: [0, 1] }, { name: "B", parents: ["A"], table: [0, 1] }] }), TypeError);
  assert.throws(() => SCM.makeModel({ exogenous: {}, endogenous: [{ name: "A", parents: ["Q"], table: [0, 1] }] }), TypeError);
  assert.throws(() => SCM.makeModel({ exogenous: { U: frac(1, 2) }, endogenous: [{ name: "A", parents: ["U"], table: [0] }] }), TypeError);
  assert.throws(() => SCM.makeModel({ exogenous: { U: frac(3, 2) }, endogenous: [] }), RangeError);
  assert.throws(() => SCM.pObs(firingSquad(frac(1)), { D: 1 }, { A: 0 }), RangeError);
});
