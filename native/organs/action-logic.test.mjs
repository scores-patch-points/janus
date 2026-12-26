// native/organs/action-logic.test.mjs — PDL model checking (row T4) against a gold that reaches the same answer a DIFFERENT way, the axioms as validities on
// seeded models, and controls that must fail.
// Gold (PDL): compile each program to a finite automaton (Thompson's construction: atomic actions and tests label edges, sequence/choice/iteration are
// wiring with empty moves), then, per start state, breadth-first search over the PRODUCT of model states and automaton nodes; t is an α-successor of s
// when (t, accept) is reached from (s, start). The product has |states| x |nodes| positions, so the search is finite. Truth is checked state by state
// by recursion on the formula. The organ instead composes relation matrices and takes the star by a fixpoint, so agreement is two routes to one answer.
// Gold (stit): the clauses evaluated history by history from their definitions (the organ computes sets of histories by unions of choice cells).
// Axioms (Segerberg's for PDL, received): K, [α;β]φ↔[α][β]φ, [α∪β]φ↔[α]φ∧[β]φ, [ψ?]φ↔(ψ→φ), [α*]φ↔φ∧[α][α*]φ, induction, and the box/diamond duality.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/action-logic.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { relation, truthSet, holdsAt, validIn, stitTruthSet, independent, MAX_STATES } from "./action-logic.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const ACTS = ["a", "b"], ATOMS = ["p", "q"];

function randomModel(r) {
  const n = ri(r, 1, 5), actions = {}, val = {};
  for (const a of ACTS) { actions[a] = []; for (let s = 0; s < n; s += 1) for (let t = 0; t < n; t += 1) if (r() < 0.3) actions[a].push([s, t]); }
  for (const p of ATOMS) val[p] = [...Array(n).keys()].filter(() => r() < 0.5);
  return { n, actions, val };
}
function randomFormula(r, d) {
  const k = d <= 0 ? ri(r, 0, 2) : ri(r, 0, 8);
  if (k === 0) return { atom: ATOMS[ri(r, 0, 1)] };
  if (k === 1) return r() < 0.5 ? { top: true } : { bot: true };
  if (k === 2) return { atom: ATOMS[ri(r, 0, 1)] };
  if (k === 3) return { neg: randomFormula(r, d - 1) };
  if (k === 4) return { and: [randomFormula(r, d - 1), randomFormula(r, d - 1)] };
  if (k === 5) return { or: [randomFormula(r, d - 1), randomFormula(r, d - 1)] };
  if (k === 6) return { imp: [randomFormula(r, d - 1), randomFormula(r, d - 1)] };
  if (k === 7) return { box: [randomProgram(r, d - 1), randomFormula(r, d - 1)] };
  return { dia: [randomProgram(r, d - 1), randomFormula(r, d - 1)] };
}
function randomProgram(r, d) {
  const k = d <= 0 ? 0 : ri(r, 0, 4);
  if (k === 0) return { act: ACTS[ri(r, 0, 1)] };
  if (k === 1) return { seq: [randomProgram(r, d - 1), randomProgram(r, d - 1)] };
  if (k === 2) return { choice: [randomProgram(r, d - 1), randomProgram(r, d - 1)] };
  if (k === 3) return { test: randomFormula(r, d - 1) };
  return { star: randomProgram(r, d - 1) };
}

// ---- gold: Thompson automaton + product BFS ----
function compile(prog) {
  const edges = []; let next = 0; const node = () => next++;
  const go = (p) => {
    if ("act" in p || "test" in p) { const s = node(), f = node(); edges.push({ from: s, to: f, label: p }); return [s, f]; }
    if ("seq" in p) { const [s1, f1] = go(p.seq[0]), [s2, f2] = go(p.seq[1]); edges.push({ from: f1, to: s2 }); return [s1, f2]; }
    if ("choice" in p) { const s = node(), f = node(), [s1, f1] = go(p.choice[0]), [s2, f2] = go(p.choice[1]); edges.push({ from: s, to: s1 }, { from: s, to: s2 }, { from: f1, to: f }, { from: f2, to: f }); return [s, f]; }
    const s = node(), f = node(), [s1, f1] = go(p.star); edges.push({ from: s, to: f }, { from: s, to: s1 }, { from: f1, to: s1 }, { from: f1, to: f }); return [s, f];
  };
  const [start, accept] = go(prog); return { edges, start, accept };
}
function goldSucc(m, s, prog) {
  const A = compile(prog), seen = new Set([s + ":" + A.start]), q = [[s, A.start]], out = new Set();
  while (q.length) {
    const [x, u] = q.shift(); if (u === A.accept) out.add(x);
    for (const e of A.edges) if (e.from === u) {
      const targets = !e.label ? [x] : "test" in e.label ? (goldHolds(m, x, e.label.test) ? [x] : []) : (m.actions[e.label.act] ?? []).filter(([y]) => y === x).map(([, z]) => z);
      for (const y of targets) { const k = y + ":" + e.to; if (!seen.has(k)) { seen.add(k); q.push([y, e.to]); } }
    }
  }
  return [...out].sort((a, b) => a - b);
}
function goldHolds(m, s, f) {
  if ("top" in f) return true; if ("bot" in f) return false;
  if ("atom" in f) return (m.val[f.atom] ?? []).includes(s);
  if ("neg" in f) return !goldHolds(m, s, f.neg);
  if ("and" in f) return goldHolds(m, s, f.and[0]) && goldHolds(m, s, f.and[1]);
  if ("or" in f) return goldHolds(m, s, f.or[0]) || goldHolds(m, s, f.or[1]);
  if ("imp" in f) return !goldHolds(m, s, f.imp[0]) || goldHolds(m, s, f.imp[1]);
  if ("iff" in f) return goldHolds(m, s, f.iff[0]) === goldHolds(m, s, f.iff[1]);
  if ("box" in f) return goldSucc(m, s, f.box[0]).every((t) => goldHolds(m, t, f.box[1]));
  return goldSucc(m, s, f.dia[0]).some((t) => goldHolds(m, t, f.dia[1]));
}
const box = (a, f) => ({ box: [a, f] }), dia = (a, f) => ({ dia: [a, f] }), neg = (f) => ({ neg: f }), and = (f, g) => ({ and: [f, g] }), imp = (f, g) => ({ imp: [f, g] }), iff = (f, g) => ({ iff: [f, g] });

test("relations and truth sets agree with the automaton-product gold on 1,200 seeded models x programs x formulas", () => {
  const r = lcg(91); let stars = 0, tests = 0, nonEmpty = 0, mixedTruth = 0;
  for (let i = 0; i < 1200; i += 1) {
    const m = randomModel(r), prog = randomProgram(r, 3), f = randomFormula(r, 3);
    const want = []; for (let s = 0; s < m.n; s += 1) for (const t of goldSucc(m, s, prog)) want.push([s, t]);
    assert.deepEqual(relation(m, prog), want, JSON.stringify(prog));
    const T = truthSet(m, f), W = [...Array(m.n).keys()].filter((s) => goldHolds(m, s, f));
    assert.deepEqual(T, W, JSON.stringify(f));
    const js = JSON.stringify(prog); if (js.includes('"star"')) stars += 1; if (js.includes('"test"')) tests += 1; if (want.length) nonEmpty += 1; if (T.length && T.length < m.n) mixedTruth += 1;
  }
  console.log(`  PDL gold: ${stars} programs with iteration, ${tests} with a test, ${nonEmpty} non-empty relations, ${mixedTruth} formulas true at some states only`);
  assert.ok(stars > 0 && tests > 0 && nonEmpty > 0 && mixedTruth > 0);
});

test("the PDL axioms hold at every state of 800 seeded models (K, sequence, choice, test, iteration, induction, duality); both sides take both values", () => {
  const r = lcg(92); const sawTrue = {}, sawFalse = {};
  for (let i = 0; i < 800; i += 1) {
    const m = randomModel(r), al = randomProgram(r, 2), be = randomProgram(r, 2), ph = randomFormula(r, 2), ps = randomFormula(r, 2);
    const ax = {
      K: imp(box(al, imp(ph, ps)), imp(box(al, ph), box(al, ps))),
      seq: iff(box({ seq: [al, be] }, ph), box(al, box(be, ph))),
      choice: iff(box({ choice: [al, be] }, ph), and(box(al, ph), box(be, ph))),
      test: iff(box({ test: ps }, ph), imp(ps, ph)),
      star: iff(box({ star: al }, ph), and(ph, box(al, box({ star: al }, ph)))),
      induction: imp(and(ph, box({ star: al }, imp(ph, box(al, ph)))), box({ star: al }, ph)),
      duality: iff(dia(al, ph), neg(box(al, neg(ph)))),
    };
    const lhs = { K: box(al, imp(ph, ps)), seq: box({ seq: [al, be] }, ph), choice: box({ choice: [al, be] }, ph), test: box({ test: ps }, ph), star: box({ star: al }, ph), induction: box({ star: al }, ph), duality: dia(al, ph) };
    for (const [name, f] of Object.entries(ax)) {
      assert.ok(validIn(m, f), `${name} fails in ${JSON.stringify(m)} with α=${JSON.stringify(al)} φ=${JSON.stringify(ph)}`);
      const L = truthSet(m, lhs[name]).length; if (L > 0) sawTrue[name] = (sawTrue[name] ?? 0) + 1; if (L < m.n) sawFalse[name] = (sawFalse[name] ?? 0) + 1;
    }
  }
  console.log("  axiom instances with the left side true somewhere:", JSON.stringify(sawTrue), "false somewhere:", JSON.stringify(sawFalse));
  for (const k of ["K", "seq", "choice", "test", "star", "induction", "duality"]) assert.ok(sawTrue[k] > 0 && sawFalse[k] > 0, `${k} was exercised both ways`);
});

test("CONTROL: non-theorems are refuted on seeded models, and a one-step 'iteration' (I ∪ R) disagrees with the gold, so the check can tell", () => {
  const r = lcg(93); let unroll = 0, distrib = 0, oneStep = 0;
  for (let i = 0; i < 800; i += 1) {
    const m = randomModel(r), al = randomProgram(r, 1), ph = randomFormula(r, 1), ps = randomFormula(r, 1);
    if (!validIn(m, iff(box({ star: al }, ph), and(ph, box(al, ph))))) unroll += 1;                     // iteration is not one unrolling
    if (!validIn(m, imp(box(al, { or: [ph, ps] }), { or: [box(al, ph), box(al, ps)] }))) distrib += 1; // box does not distribute over or
    const fake = relation(m, { choice: [{ test: { top: true } }, al] }), real = relation(m, { star: al });
    if (JSON.stringify(fake) !== JSON.stringify(real)) oneStep += 1;
  }
  console.log(`  CONTROL: one-unrolling refuted in ${unroll}, box-over-or refuted in ${distrib}, I∪R differs from R* in ${oneStep} of 800`);
  assert.ok(unroll > 0 && distrib > 0 && oneStep > 0);
});

test("pinned: while p do a := (p?;a)*;(¬p)? runs a counter to the first state where p fails; if-then-else is (p?;a) ∪ (¬p?;b)", () => {
  const m = { n: 4, actions: { a: [[0, 1], [1, 2], [2, 3]], b: [[0, 0], [3, 0]] }, val: { p: [0, 1, 2], end: [3] } };
  const p = { atom: "p" }, whileP = { seq: [{ star: { seq: [{ test: p }, { act: "a" }] } }, { test: neg(p) }] };
  assert.deepEqual(relation(m, whileP), [[0, 3], [1, 3], [2, 3], [3, 3]]);
  assert.ok(validIn(m, box(whileP, neg(p))), "after the loop the guard is false (partial correctness)");
  assert.ok(validIn(m, dia(whileP, { atom: "end" })), "and here the loop terminates from every state");
  const ite = { choice: [{ seq: [{ test: p }, { act: "a" }] }, { seq: [{ test: neg(p) }, { act: "b" }] }] };
  assert.deepEqual(relation(m, ite), [[0, 1], [1, 2], [2, 3], [3, 0]]);
  assert.equal(holdsAt(m, 3, box({ act: "a" }, { bot: true })), true, "no a-transition from 3: [a]⊥ holds (the action cannot be done)");
  assert.equal(holdsAt(m, 3, dia({ act: "a" }, { top: true })), false);
});

// ---------- stit ----------
function randomFrame(r) {
  const H = Array.from({ length: ri(r, 1, 6) }, (_, i) => "h" + i), choices = {};
  for (const ag of ["i", "j"]) { const k = ri(r, 1, Math.min(3, H.length)), cells = Array.from({ length: k }, () => []); H.forEach((h, t) => cells[t < k ? t : ri(r, 0, k - 1)].push(h)); choices[ag] = cells; }
  const val = { p: H.filter(() => r() < 0.5), q: H.filter(() => r() < 0.5) };
  return { histories: H, choices, val };
}
function randomStit(r, d) {
  const k = d <= 0 ? 0 : ri(r, 0, 6);
  if (k === 0) return { atom: r() < 0.5 ? "p" : "q" };
  if (k === 1) return { neg: randomStit(r, d - 1) };
  if (k === 2) return { and: [randomStit(r, d - 1), randomStit(r, d - 1)] };
  if (k === 3) return { or: [randomStit(r, d - 1), randomStit(r, d - 1)] };
  if (k === 4) return { cstit: [r() < 0.5 ? "i" : "j", randomStit(r, d - 1)] };
  if (k === 5) return { dstit: [r() < 0.5 ? "i" : "j", randomStit(r, d - 1)] };
  return { settled: randomStit(r, d - 1) };
}
function goldStit(F, h, f) {   // the clauses, one history at a time
  if ("atom" in f) return F.val[f.atom].includes(h);
  if ("top" in f) return true; if ("bot" in f) return false;
  if ("neg" in f) return !goldStit(F, h, f.neg);
  if ("and" in f) return goldStit(F, h, f.and[0]) && goldStit(F, h, f.and[1]);
  if ("or" in f) return goldStit(F, h, f.or[0]) || goldStit(F, h, f.or[1]);
  if ("imp" in f) return !goldStit(F, h, f.imp[0]) || goldStit(F, h, f.imp[1]);
  if ("iff" in f) return goldStit(F, h, f.iff[0]) === goldStit(F, h, f.iff[1]);
  if ("settled" in f) return F.histories.every((g) => goldStit(F, g, f.settled));
  const [i, g] = f.cstit ?? f.dstit, cell = F.choices[i].find((c) => c.includes(h)), c = cell.every((x) => goldStit(F, x, g));
  return "cstit" in f ? c : c && !F.histories.every((x) => goldStit(F, x, g));
}
const poss = (f) => neg({ settled: neg(f) });
test("stit: cstit, dstit and settledness agree with the history-by-history gold; cstit is S5, settled implies cstit, and independence holds when the agents are independent (1,500 seeded frames)", () => {
  const r = lcg(94); let indep = 0, dep = 0, indepRefuted = 0, dstitBites = 0;
  for (let i = 0; i < 1500; i += 1) {
    const F = randomFrame(r), f = randomStit(r, 3), g = randomStit(r, 2);
    assert.deepEqual(stitTruthSet(F, f), F.histories.filter((h) => goldStit(F, h, f)), JSON.stringify(f));
    const valid = (x) => stitTruthSet(F, x).length === F.histories.length, ci = (x) => ({ cstit: ["i", x] }), cj = (x) => ({ cstit: ["j", x] });
    for (const ax of [imp(ci(g), g), imp(ci(g), ci(ci(g))), imp(neg(ci(g)), ci(neg(ci(g)))), imp({ settled: g }, ci(g)), iff({ dstit: ["i", g] }, and(ci(g), neg({ settled: g })))]) assert.ok(valid(ax), JSON.stringify(ax));
    assert.equal(stitTruthSet(F, { dstit: ["i", { top: true }] }).length, 0, "no agent deliberatively sees to a tautology");
    const indepAx = imp(and(poss(ci(f)), poss(cj(g))), poss(and(ci(f), cj(g))));
    if (independent(F)) { indep += 1; assert.ok(valid(indepAx), "independence of agents fails in an independent frame"); } else { dep += 1; if (!valid(indepAx)) indepRefuted += 1; }
    if (stitTruthSet(F, ci(g)).length !== stitTruthSet(F, { dstit: ["i", g] }).length) dstitBites += 1;
  }
  console.log(`  stit: ${indep} independent frames, ${dep} dependent (${indepRefuted} of them refute the independence schema), dstit narrower than cstit in ${dstitBites}`);
  assert.ok(indep > 0 && dep > 0 && indepRefuted > 0 && dstitBites > 0, "every branch exercised, and the falsifier (a dependent frame) was caught");
});

test("declared bounds and typed refusals", () => {
  assert.throws(() => relation({ n: 2, actions: { a: [[0, 5]] }, val: {} }, { act: "a" }), RangeError);
  assert.throws(() => truthSet({ n: MAX_STATES + 1, actions: {}, val: {} }, { top: true }), RangeError);
  assert.throws(() => truthSet({ n: 2, actions: {}, val: {} }, { maybe: 1 }), TypeError);
  assert.throws(() => relation({ n: 2, actions: {}, val: {} }, { loop: 1 }), TypeError);
  assert.throws(() => stitTruthSet({ histories: ["h0", "h1"], choices: { i: [["h0"]] }, val: {} }, { top: true }), TypeError, "a choice set that does not cover the histories");
  assert.throws(() => stitTruthSet({ histories: ["h0"], choices: { i: [["h0"]] }, val: {} }, { cstit: ["k", { top: true }] }), TypeError, "an unknown agent");
});

test("a plan of 9 by 9 places is within the bound: the places reached by open steps are its rooms", () => {
  const n = 81, open = []; for (let p = 0; p < n; p++) { if (p % 9 < 8 && p % 9 !== 3) open.push([p, p + 1], [p + 1, p]); if (p < 72) open.push([p, p + 9], [p + 9, p]); }
  const R = relation({ n, actions: { open }, val: {} }, { star: { act: "open" } }); assert.equal(R.length, 36 * 36 + 45 * 45, "two rooms, 4 and 5 columns wide"); assert.throws(() => relation({ n: 197, actions: {}, val: {} }, { act: "x" }), RangeError);
});
