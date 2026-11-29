// native/organs/decision.test.mjs — expected-utility choice against a gold that scales everything to integers, and the vNM invariances from the giver.
// Gold: multiply every probability and utility by the least common multiple of all their denominators, so expected utility becomes a plain integer sum,
// and take the argmax of the integers. The organ does the same in exact fractions, so the two are different arithmetic, not different semantics.
// Property (SEP Decision Theory §2.3, vNM): the choice is unchanged by any positive affine transform of the utilities. Strict dominance is checked from its definition.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/decision.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { expectedUtilities, frac } from "./decision.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a < 0 ? -a : a; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
function randomProblem(r) {
  const n = ri(r, 1, 4), m = ri(r, 1, 5), den = ri(r, 2, 9), cuts = [0, ...Array.from({ length: n - 1 }, () => ri(r, 0, den)).sort((x, y) => x - y), den];
  const states = Array.from({ length: n }, (_, i) => ({ id: "s" + i, p: frac(cuts[i + 1] - cuts[i], den) }));
  const util = () => frac(ri(r, -20, 20), ri(r, 1, 6));
  const actions = Array.from({ length: m }, (_, j) => ({ id: "a" + j, u: Object.fromEntries(states.map((s) => [s.id, util()])) }));
  return { states, actions };
}
function gold({ states, actions }) {
  let L = 1n; for (const s of states) L = lcm(L, s.p[1]); for (const a of actions) for (const s of states) L = lcm(L, a.u[s.id][1]);
  const P = states.map((s) => s.p[0] * (L / s.p[1])); // integers summing to L
  const eu = actions.map((a) => states.reduce((acc, s, i) => acc + P[i] * (a.u[s.id][0] * (L / a.u[s.id][1])), 0n));
  const top = eu.reduce((x, y) => (y > x ? y : x));
  return { maximal: actions.filter((_, i) => eu[i] === top).map((a) => a.id), euInt: eu, L };
}
const affine = (prob, k, c) => ({ states: prob.states, actions: prob.actions.map((a) => ({ id: a.id, u: Object.fromEntries(Object.entries(a.u).map(([s, [n, d]]) => [s, frac(BigInt(k[0]) * n * BigInt(c[1]) + BigInt(c[0]) * BigInt(k[1]) * d, BigInt(k[1]) * d * BigInt(c[1]))])) })) });

test("the chosen set agrees with the integer-scaled gold on 2,000 seeded decisions, ties included", () => {
  const r = lcg(41); let ties = 0, multiAction = 0;
  for (let i = 0; i < 2000; i += 1) {
    const prob = randomProblem(r), got = expectedUtilities(prob), want = gold(prob);
    assert.deepEqual(got.maximal, want.maximal, JSON.stringify(prob.actions.map((a) => a.id)));
    for (const [j, a] of prob.actions.entries()) assert.equal(got.eu[a.id][0] * want.L * want.L, want.euInt[j] * got.eu[a.id][1], "EU of " + a.id); // integer EU is EU x L x L: probabilities and utilities are each scaled by L
    if (got.maximal.length > 1) ties += 1; if (prob.actions.length > 1) multiAction += 1;
  }
  assert.ok(ties > 0 && multiAction > 0, `ties and real choices were exercised: ${ties} ties, ${multiAction} multi-action`); // counts reported, not gated
});
test("a strictly dominated action is never chosen, and the dominated list is exactly the definition (1,500 seeded)", () => {
  const r = lcg(42); let sawDominated = 0;
  for (let i = 0; i < 1500; i += 1) {
    const prob = randomProblem(r), out = expectedUtilities(prob);
    const want = prob.actions.filter((a) => prob.actions.some((b) => b !== a && prob.states.every((s) => b.u[s.id][0] * a.u[s.id][1] > a.u[s.id][0] * b.u[s.id][1]))).map((a) => a.id);
    assert.deepEqual(out.dominated, want);
    for (const d of out.dominated) assert.ok(!out.maximal.includes(d), "a dominated action was chosen");
    if (want.length) sawDominated += 1;
  }
  assert.ok(sawDominated > 0, "dominance was exercised: " + sawDominated);
});
test("vNM uniqueness: a positive affine transform of the utilities leaves the choice unchanged; a negative one does not (1,000 seeded)", () => {
  const r = lcg(43); let flipped = 0;
  for (let i = 0; i < 1000; i += 1) {
    const prob = randomProblem(r), base = expectedUtilities(prob).maximal, k = [ri(r, 1, 7), ri(r, 1, 5)], c = [ri(r, -9, 9), ri(r, 1, 4)];
    assert.deepEqual(expectedUtilities(affine(prob, k, c)).maximal, base, "positive affine transform");
    const neg = expectedUtilities(affine(prob, [-k[0], k[1]], c)).maximal;
    if (prob.actions.length > 1 && JSON.stringify(neg) !== JSON.stringify(base)) flipped += 1;
  }
  assert.ok(flipped > 0, "CONTROL: reversing the sign of the utilities changes the choice, so the gold can tell: " + flipped);
});
test("CONTROL: maximin (the best worst case) is a different rule and disagrees with expected utility, so the gold can tell", () => {
  const states = [{ id: "s0", p: frac(9, 10) }, { id: "s1", p: frac(1, 10) }];
  const actions = [{ id: "safe", u: { s0: frac(1), s1: frac(1) } }, { id: "bet", u: { s0: frac(10), s1: frac(0) } }];
  assert.deepEqual(expectedUtilities({ states, actions }).maximal, ["bet"], "expected utility takes the bet: 9 against 1");
  const maximin = (acts) => { const w = acts.map((a) => Math.min(...states.map((s) => Number(a.u[s.id][0]) / Number(a.u[s.id][1])))); return acts.filter((_, i) => w[i] === Math.max(...w)).map((a) => a.id); };
  assert.deepEqual(maximin(actions), ["safe"]);
});
test("typed refusals: probabilities that do not sum to 1, a probability outside [0, 1], a missing utility, and empty lists", () => {
  const ok = { states: [{ id: "s", p: frac(1) }], actions: [{ id: "a", u: { s: frac(1) } }] };
  assert.deepEqual(expectedUtilities(ok).maximal, ["a"]);
  assert.throws(() => expectedUtilities({ ...ok, states: [{ id: "s", p: frac(1, 2) }] }), RangeError);
  assert.throws(() => expectedUtilities({ ...ok, states: [{ id: "s", p: frac(2) }] }), RangeError);
  assert.throws(() => expectedUtilities({ states: ok.states, actions: [{ id: "a", u: {} }] }), TypeError);
  assert.throws(() => expectedUtilities({ states: [], actions: [] }), TypeError);
});
