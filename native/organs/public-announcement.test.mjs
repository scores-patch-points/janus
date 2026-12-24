// native/organs/public-announcement.test.mjs — public announcement logic: the organ DELETES worlds; the gold TRANSLATES the announcement away.
// Gold: the PAL reduction axioms (SEP Dynamic Epistemic Logic §2.1), applied until no announcement is left, then evaluated by a separate plain epistemic evaluator:
//   [f]p <-> (f -> p)   [f]not g <-> (f -> not [f]g)   [f](g and h) <-> [f]g and [f]h   [f]K_a g <-> (f -> K_a [f]g)   [f][g]h <-> [f and [f]g]h
// The two routes share nothing but the model: one restricts it, the other never changes it. EXPLORATORY: seeded models, nothing held out.
// Run: node --test native/organs/public-announcement.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { holds, announce, atom, not, and, K, ann } from "./public-announcement.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const implies = (a, b) => not(and(a, not(b)));
function reduce(f) {
  if (f.p !== undefined) return f;
  if (f.not) return not(reduce(f.not));
  if (f.and) return and(reduce(f.and[0]), reduce(f.and[1]));
  if (f.K) return K(f.K[0], reduce(f.K[1]));
  const [phi, psi] = f.ann, ph = reduce(phi);
  if (psi.p !== undefined) return implies(ph, psi);
  if (psi.not) return implies(ph, not(reduce(ann(phi, psi.not))));
  if (psi.and) return and(reduce(ann(phi, psi.and[0])), reduce(ann(phi, psi.and[1])));
  if (psi.K) return implies(ph, K(psi.K[0], reduce(ann(phi, psi.K[1]))));
  return reduce(ann(and(phi, ann(phi, psi.ann[0])), psi.ann[1])); // [phi][chi]g
}
function plain(M, w, f) { // an evaluator that refuses announcements
  if (f.p !== undefined) return (M.val[w] ?? []).indexOf(f.p) >= 0;
  if (f.not) return !plain(M, w, f.not);
  if (f.and) return plain(M, w, f.and[0]) && plain(M, w, f.and[1]);
  if (f.K) return M.acc[f.K[0]].every(([x, y]) => x !== w || plain(M, y, f.K[1]));
  throw new Error("plain evaluator met an announcement");
}
function randomModel(r) {
  const n = 2 + Math.floor(r() * 4), worlds = Array.from({ length: n }, (_, i) => "w" + i);
  const val = Object.fromEntries(worlds.map((w) => [w, ["p", "q"].filter(() => r() < 0.5)]));
  const acc = {}; for (const a of ["a", "b"]) { const rel = []; for (const x of worlds) for (const y of worlds) if (x === y || r() < 0.4) rel.push([x, y]); acc[a] = rel; }
  return { worlds, val, acc };
}
function randomFormula(r, d) {
  if (d === 0 || r() < 0.2) return atom(["p", "q"][Math.floor(r() * 2)]);
  const k = Math.floor(r() * 4), g = () => randomFormula(r, d - 1);
  return k === 0 ? not(g()) : k === 1 ? and(g(), g()) : k === 2 ? K(["a", "b"][Math.floor(r() * 2)], g()) : ann(g(), g());
}
const hasAnn = (f) => f.ann !== undefined || (f.not && hasAnn(f.not)) || (f.and && (hasAnn(f.and[0]) || hasAnn(f.and[1]))) || (f.K && hasAnn(f.K[1]));

test("announcement by deleting worlds agrees with the reduction-axiom translation on 1,500 seeded models and formulas, at every world", () => {
  const r = lcg(51); let checked = 0, withAnn = 0, vacuous = 0, nontrivial = 0;
  for (let i = 0; i < 1500; i += 1) {
    const M = randomModel(r), f = randomFormula(r, 3), red = reduce(f); assert.ok(!hasAnn(red), "the translation is announcement-free");
    if (hasAnn(f)) withAnn += 1;
    let t = 0, fl = 0;
    for (const w of M.worlds) { const got = holds(M, w, f), want = plain(M, w, red); assert.equal(got, want, JSON.stringify({ M, w, f })); checked += 1; got ? (t += 1) : (fl += 1); }
    if (t && fl) nontrivial += 1;
  }
  assert.ok(withAnn > 0 && nontrivial > 0, `exercised: ${checked} world checks, ${withAnn} formulas with announcements, ${nontrivial} models where the formula is true at some worlds and false at others`);
});
test("a truthful announcement of an atom makes it known (a successful update), pinned", () => {
  const M = { worlds: ["w1", "w2"], val: { w1: ["p"], w2: [] }, acc: { a: [["w1", "w1"], ["w1", "w2"], ["w2", "w1"], ["w2", "w2"]] } };
  assert.equal(holds(M, "w1", K("a", atom("p"))), false, "before: a does not know p");
  assert.equal(holds(M, "w1", ann(atom("p"), K("a", atom("p")))), true, "after announcing p: a knows p");
  assert.deepEqual(announce(M, atom("p")).worlds, ["w1"]);
});
test("a Moore sentence is unsuccessful: after announcing 'p and a does not know p', it is no longer true (SEP Dynamic Epistemic Logic §2.3), pinned", () => {
  const M = { worlds: ["w1", "w2"], val: { w1: ["p"], w2: [] }, acc: { a: [["w1", "w1"], ["w1", "w2"], ["w2", "w1"], ["w2", "w2"]] } };
  const moore = and(atom("p"), not(K("a", atom("p"))));
  assert.equal(holds(M, "w1", moore), true, "true before");
  assert.equal(holds(M, "w1", ann(moore, moore)), false, "false after being announced: the announcement made a know p");
  assert.equal(holds(M, "w1", ann(moore, K("a", atom("p")))), true);
});
test("CONTROL: reading an announcement as a plain implication in the ORIGINAL model (no world is deleted) disagrees with the gold, so the gold can tell", () => {
  const wrong = (M, w, [phi, psi]) => !holds(M, w, phi) || holds(M, w, psi);
  const r = lcg(52); let differ = 0;
  for (let i = 0; i < 600; i += 1) { const M = randomModel(r), phi = randomFormula(r, 2), psi = K("a", randomFormula(r, 1)); for (const w of M.worlds) if (wrong(M, w, [phi, psi]) !== holds(M, w, ann(phi, psi))) differ += 1; }
  assert.ok(differ > 0, "the shortcut is wrong, so the gold can tell: " + differ);
});
test("a malformed formula is a typed refusal", () => {
  assert.throws(() => holds({ worlds: ["w"], val: { w: [] }, acc: {} }, "w", { or: [] }), TypeError);
});
