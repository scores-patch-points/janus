// native/organs/formal-argumentation.test.mjs — Dung frameworks against a gold that finds the same sets a DIFFERENT way, plus the controls that must fail.
// Gold: enumerate every subset; a COMPLETE extension is a conflict-free S with S = { a : S defends a }; the grounded extension is the INTERSECTION of all
// complete extensions, preferred = the MAXIMAL complete extensions (both are theorems of Dung 1995, restated in the SEP entry on defeasible reasoning §4.4).
// The organ reaches the grounded set by a fixpoint and the preferred sets as maximal admissible sets, so agreement is a check of two routes to one answer.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/formal-argumentation.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { grounded, stable, preferred, status, admissible, MAX_ARGS } from "./formal-argumentation.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const key = (arr) => JSON.stringify(arr);
function gold(af) {
  const args = af.args, n = args.length, subs = [];
  for (let m = 0; m < (1 << n); m += 1) subs.push(new Set(args.filter((_, i) => (m >> i) & 1)));
  const attackedBy = (S, b) => af.attacks.some(([x, y]) => y === b && S.has(x));
  const cf = (S) => !af.attacks.some(([x, y]) => S.has(x) && S.has(y));
  const F = (S) => new Set(args.filter((a) => af.attacks.filter(([, y]) => y === a).every(([x]) => attackedBy(S, x))));
  const eq = (A, B) => A.size === B.size && [...A].every((x) => B.has(x));
  const complete = subs.filter((S) => cf(S) && eq(S, F(S)));
  const groundedG = args.filter((a) => complete.every((S) => S.has(a))).sort();
  const sub = (A, B) => [...A].every((x) => B.has(x));
  const prefG = complete.filter((S) => !complete.some((T) => T !== S && T.size > S.size && sub(S, T))).map((S) => [...S].sort()).sort();
  const stableG = subs.filter((S) => cf(S) && args.every((a) => S.has(a) || attackedBy(S, a))).map((S) => [...S].sort()).sort();
  return { groundedG, prefG, stableG, completeN: complete.length };
}
function randomAF(r) {
  const n = Math.floor(r() * 8), args = Array.from({ length: n }, (_, i) => "a" + i), attacks = [];
  for (const x of args) for (const y of args) if (r() < 0.25) attacks.push([x, y]);
  return { args, attacks };
}

test("grounded, stable and preferred agree with the gold on 600 seeded frameworks (self-attacks and cycles included)", () => {
  const r = lcg(11); let nonTrivial = 0, withStable = 0, multiPref = 0;
  for (let i = 0; i < 600; i += 1) {
    const af = randomAF(r), g = gold(af);
    assert.equal(key(grounded(af)), key(g.groundedG), "grounded " + JSON.stringify(af));
    assert.equal(key(preferred(af)), key(g.prefG), "preferred " + JSON.stringify(af));
    assert.equal(key(stable(af)), key(g.stableG), "stable " + JSON.stringify(af));
    // theorems that hold for every framework
    for (const S of preferred(af)) assert.ok(admissible(af, new Set(S)));
    for (const S of stable(af)) assert.ok(preferred(af).some((P) => key(P) === key(S)), "every stable extension is preferred");
    for (const P of preferred(af)) assert.ok(grounded(af).every((a) => P.includes(a)), "grounded is inside every preferred extension");
    if (g.groundedG.length) nonTrivial += 1; if (g.stableG.length) withStable += 1; if (g.prefG.length > 1) multiPref += 1;
  }
  assert.ok(nonTrivial > 100 && withStable > 100 && multiPref > 20, `every case was exercised: ${nonTrivial} non-empty grounded, ${withStable} with a stable extension, ${multiPref} with several preferred`);
});

test("pinned cases: a chain is reinstated, a mutual attack is skeptically empty and credulously split, a self-attacker is never accepted", () => {
  const chain = { args: ["a", "b", "c"], attacks: [["a", "b"], ["b", "c"]] };
  assert.deepEqual(grounded(chain), ["a", "c"], "a defeats b, so c is reinstated");
  const nixon = { args: ["quaker", "republican"], attacks: [["quaker", "republican"], ["republican", "quaker"]] };
  assert.deepEqual(grounded(nixon), []);
  assert.deepEqual(preferred(nixon), [["quaker"], ["republican"]]);
  assert.deepEqual(stable(nixon), [["quaker"], ["republican"]]);
  assert.equal(status(nixon, "quaker").cell, "SEG·Pattern");
  const selfie = { args: ["s", "t"], attacks: [["s", "s"], ["s", "t"]] };
  assert.deepEqual(grounded(selfie), [], "a self-attacking argument defeats nothing it would otherwise defeat");
  assert.equal(status(selfie, "s").cell, "NUL·Figure");
  assert.deepEqual(stable(selfie), [], "the odd self-attack leaves no stable extension");
});

test("CONTROL: accepting only the unattacked arguments (one step, no reinstatement) disagrees with the gold, so the gold can tell", () => {
  const oneStep = (af) => af.args.filter((a) => !af.attacks.some(([, y]) => y === a)).sort();
  const chain = { args: ["a", "b", "c"], attacks: [["a", "b"], ["b", "c"]] };
  assert.notDeepEqual(oneStep(chain), gold(chain).groundedG);
  const r = lcg(12); let differ = 0;
  for (let i = 0; i < 300; i += 1) { const af = randomAF(r); if (key(oneStep(af)) !== key(gold(af).groundedG)) differ += 1; }
  assert.ok(differ > 20, "the one-step rule is wrong often enough to be seen: " + differ);
});

test("declared bounds and typed refusals: an attack on an unknown argument, a malformed framework, and a framework past the declared size", () => {
  assert.throws(() => grounded({ args: ["a"], attacks: [["a", "z"]] }), TypeError);
  assert.throws(() => grounded({ args: ["a"] }), TypeError);
  assert.throws(() => stable({ args: Array.from({ length: MAX_ARGS + 1 }, (_, i) => "x" + i), attacks: [] }), RangeError);
});
