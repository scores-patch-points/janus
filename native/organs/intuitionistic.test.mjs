// native/organs/intuitionistic.test.mjs — the G4ip prover against Kripke countermodels and against a classical truth table through Glivenko.
// Gold A (soundness, a different method): what the prover derives has no Kripke countermodel; a countermodel found means the prover must refuse.
// Gold B (Glivenko 1929): A is a classical tautology iff not-not-A is intuitionistically provable; the classical side is a plain truth table here.
// Gold C: SEP "Intuitionistic Logic" §1: excluded middle, double-negation elimination and Peirce's law are unprovable; not-not(p or not p) is provable.
// EXPLORATORY: seeded formulas, nothing held out. Run: node --test native/organs/intuitionistic.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { prove, countermodel, forces, rootedPosets, atomsOf, desugar, p, not, and, or, imp, BOT, MAX_WORLDS } from "./intuitionistic.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
function rf(r, depth, atoms = ["p", "q"]) {
  if (depth === 0 || r() < 0.2) return r() < 0.05 ? BOT : p(atoms[Math.floor(r() * atoms.length)]);
  const k = Math.floor(r() * 4), a = () => rf(r, depth - 1, atoms);
  return k === 0 ? not(a()) : k === 1 ? and(a(), a()) : k === 2 ? or(a(), a()) : imp(a(), a());
}
const boolOf = (f, v) => f.bot ? false : f.atom !== undefined ? v[f.atom] : f.not ? !boolOf(f.not, v) : f.and ? boolOf(f.and[0], v) && boolOf(f.and[1], v)
  : f.or ? boolOf(f.or[0], v) || boolOf(f.or[1], v) : !boolOf(f.imp[0], v) || boolOf(f.imp[1], v);
function tautology(f) { const atoms = [...atomsOf(f)]; for (let m = 0; m < 2 ** atoms.length; m += 1) { const v = {}; atoms.forEach((a, i) => { v[a] = !!((m >> i) & 1); }); if (!boolOf(f, v)) return false; } return true; }

test("soundness against Kripke models: on 1,200 seeded formulas, no prover-valid formula has a countermodel (up to 3 worlds), and every countermodel meets a refusal", () => {
  const r = lcg(41); let proved = 0, refuted = 0, open = 0;
  for (let i = 0; i < 1200; i += 1) {
    const f = rf(r, 3), ok = prove([], f), cm = countermodel([], f, 3);
    if (ok) { assert.equal(cm, null, "a proved formula has a countermodel: " + JSON.stringify(f)); proved += 1; }
    else if (cm) { assert.equal(forces(cm, 0, f), false); refuted += 1; } else open += 1;
  }
  console.log(`G4ip vs Kripke (<=3 worlds): ${proved} proved, ${refuted} refused with a countermodel, ${open} refused with none found up to 3 worlds`);
  assert.ok(proved > 0 && refuted > 0, "both branches exercised");
});
test("sequents with premises: 600 seeded premise sets, the same soundness relation", () => {
  const r = lcg(42); let proved = 0, refuted = 0;
  for (let i = 0; i < 600; i += 1) {
    const prem = Array.from({ length: 1 + Math.floor(r() * 2) }, () => rf(r, 2)), c = rf(r, 2), ok = prove(prem, c), cm = countermodel(prem, c, 3);
    if (ok) { assert.equal(cm, null, JSON.stringify({ prem, c })); proved += 1; } else if (cm) refuted += 1;
  }
  console.log(`sequents: ${proved} proved, ${refuted} refused with a countermodel`); assert.ok(proved > 0 && refuted > 0);
});
test("Glivenko: on 1,000 seeded formulas, A is a classical tautology exactly when not-not-A is G4ip-provable", () => {
  const r = lcg(43); let taut = 0, nontaut = 0, intuitionisticToo = 0;
  for (let i = 0; i < 1000; i += 1) {
    const f = rf(r, 3), t = tautology(f);
    assert.equal(prove([], not(not(f))), t, JSON.stringify(f));
    if (t) { taut += 1; if (prove([], f)) intuitionisticToo += 1; } else nontaut += 1;
  }
  console.log(`Glivenko: ${taut} tautologies (${intuitionisticToo} also provable without the double negation), ${nontaut} non-tautologies`);
  assert.ok(taut > 0 && nontaut > 0 && intuitionisticToo < taut, "some classical tautology is not intuitionistic");
});
test("textbook (SEP §1): excluded middle, double-negation elimination and Peirce are unprovable, each with a Kripke countermodel; their double negations and the weak laws are provable", () => {
  const P = p("p"), Q = p("q");
  for (const [name, f] of [["excluded middle", or(P, not(P))], ["double-negation elimination", imp(not(not(P)), P)], ["Peirce", imp(imp(imp(P, Q), P), P)],
    ["weak excluded middle not p or not not p", or(not(P), not(not(P)))], ["De Morgan not(p and q) -> (not p or not q)", imp(not(and(P, Q)), or(not(P), not(Q)))]]) {
    assert.equal(prove([], f), false, name); const cm = countermodel([], f, 3); assert.ok(cm, name + " has a countermodel"); assert.equal(forces(cm, 0, f), false);
    assert.ok(tautology(f), name + " is classical");
  }
  for (const [name, f] of [["not not (p or not p)", not(not(or(P, not(P))))], ["p -> not not p", imp(P, not(not(P)))], ["not not not p -> not p", imp(not(not(not(P))), not(P))],
    ["not (p or q) -> (not p and not q)", imp(not(or(P, Q)), and(not(P), not(Q)))], ["explosion", imp(and(P, not(P)), Q)], ["not not Peirce", not(not(imp(imp(imp(P, Q), P), P)))]]) {
    assert.equal(prove([], f), true, name); assert.equal(countermodel([], f, 3), null, name);
  }
  const lemModel = countermodel([], or(P, not(P)), 3);
  assert.equal(lemModel.up.length, 2, "the smallest countermodel to excluded middle has two worlds: p unforced at the root, forced above");
});
test("FALSIFIER: a G4ip whose (C -> D) -> B left rule skips its first premise proves Peirce, and the Kripke gold catches it", () => {
  // the broken rule: from Gamma, B |- G conclude Gamma, (C -> D) -> B |- G (as if C -> D were always available)
  const broken = (G, C) => {
    if (G.some((f) => f.bot) || G.some((f) => JSON.stringify(f) === JSON.stringify(C))) return true;
    for (let i = 0; i < G.length; i += 1) { const f = G[i]; if (f.imp && f.imp[0].imp) { const rest = G.filter((_, j) => j !== i); if (broken([...rest, f.imp[1]], C)) return true; } }
    if (C.imp) return broken([...G, C.imp[0]], C.imp[1]);
    return false;
  };
  const P = p("p"), Q = p("q"), peirce = desugar(imp(imp(imp(P, Q), P), P));
  assert.equal(broken([], peirce), true, "the broken prover derives Peirce");
  assert.ok(countermodel([], peirce, 3), "a Kripke countermodel exists, so the soundness gold refuses the broken prover");
  assert.equal(prove([], peirce), false);
});
test("the poset enumerator and bounds: rooted posets on 1..4 worlds counted, and typed refusals", () => {
  const counts = [1, 2, 3, 4].map((n) => rootedPosets(n).length);
  console.log(`rooted posets with climbing order on 1..4 worlds: ${counts.join(", ")}`);
  assert.deepEqual(counts.slice(0, 3), [1, 1, 2], "one world; a two-chain; on three worlds a chain or a fork");
  assert.throws(() => countermodel([], p("p"), MAX_WORLDS + 1), RangeError);
  assert.throws(() => prove([], { nand: [] }), TypeError);
});
