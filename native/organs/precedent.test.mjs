// native/organs/precedent.test.mjs — Horty's reason model against a gold that builds the WHOLE derived priority order on reasons (every reason for
// the plaintiff against every reason for the defendant, as explicit sets of factor names) and looks for a pair ordered both ways; forcing is then
// decided by trying every reason the other side has. The organ decides consistency by a pairwise criterion on cases, so agreement checks two routes.
// Textbook: a precedent with reason {p1} and defendant factor d1 forces {p1, d1}; adding d2 lets the court distinguish, on a reason that uses d2.
// FALSIFIER: a constraint that checks only that the precedent's reason holds (forgetting "at least as strong") over-forces, and the result model
// (the whole fact pattern must be matched) under-forces; the gold sees both.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/precedent.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { domain, consistent, permissible, forced, aFortiori, distinguish, MAX_FACTORS } from "./precedent.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const FACTORS = { p1: "P", p2: "P", p3: "P", d1: "D", d2: "D", d3: "D" }, dom = domain(FACTORS);
const sideOf = (s) => Object.keys(FACTORS).filter((f) => FACTORS[f] === s), opp = (s) => (s === "P" ? "D" : "P");
const powerset = (xs) => xs.reduce((acc, x) => acc.concat(acc.map((s) => [...s, x])), [[]]);
const within = (A, B) => A.every((x) => B.includes(x));
const REASONS = { P: powerset(sideOf("P")).filter((s) => s.length), D: powerset(sideOf("D")).filter((s) => s.length) };

// gold: U < V (V is preferred) when some case for V's side has its reason inside V and U inside the loser's facts
function less(base, U, uSide, V) { return base.some((c) => c.outcome === opp(uSide) && within(c.reason, V) && within(U, c.facts.filter((f) => FACTORS[f] === uSide))); }
function goldConsistent(base) { for (const U of REASONS.D) for (const V of REASONS.P) if (less(base, U, "D", V) && less(base, V, "P", U)) return false; return true; }
function goldForced(base, facts, side) { const avail = facts.filter((f) => FACTORS[f] === opp(side)); return powerset(avail).filter((R) => R.length).every((R) => !goldConsistent([...base, { facts, outcome: opp(side), reason: R }])); }
function randomCase(r) {
  const facts = Object.keys(FACTORS).filter(() => r() < 0.5), outcome = r() < 0.5 ? "P" : "D", mine = facts.filter((f) => FACTORS[f] === outcome);
  if (!mine.length) return null; const reason = mine.filter(() => r() < 0.5); return { facts, outcome, reason: reason.length ? reason : [mine[0]] };
}
function randomBase(r, wantConsistent) {
  const base = [];
  for (let k = 0; k < 1 + Math.floor(r() * 4); k += 1) { const c = randomCase(r); if (!c) continue; if (wantConsistent && !goldConsistent([...base, c])) continue; base.push(c); }
  return base;
}

test("consistency on 1,500 seeded case bases equals the gold built from the whole priority order on reasons", () => {
  const r = lcg(71), n = { consistent: 0, inconsistent: 0 };
  for (let i = 0; i < 1500; i += 1) { const base = randomBase(r, false), got = consistent(dom, base); assert.equal(got.consistent, goldConsistent(base), JSON.stringify(base)); n[got.consistent ? "consistent" : "inconsistent"] += 1; }
  console.log("precedent consistency", n); assert.ok(n.consistent > 0 && n.inconsistent > 0, JSON.stringify(n));
});

test("forcing on seeded consistent bases equals the gold; a fortiori implies forced; with a factor for the other side the two coincide (Horty 2011)", () => {
  const r = lcg(72), n = { forced: 0, free: 0, aFortiori: 0, forcedOnlyBecauseOtherSideHasNoFactor: 0, inconsistentBaseForcesBoth: 0 };
  for (let i = 0; i < 1200; i += 1) {
    const base = randomBase(r, true), facts = Object.keys(FACTORS).filter(() => r() < 0.5), side = r() < 0.5 ? "P" : "D";
    const f = forced(dom, base, facts, side), a = aFortiori(dom, base, facts, side), g = goldForced(base, facts, side);
    assert.equal(f.forced, g, JSON.stringify({ base, facts, side }));
    if (a.holds) assert.ok(f.forced, "a fortiori implies forced");
    const otherHas = facts.some((x) => FACTORS[x] === opp(side));
    if (otherHas) assert.equal(f.forced, a.holds, "with a factor for the other side, forced iff a fortiori"); else if (f.forced && !a.holds) n.forcedOnlyBecauseOtherSideHasNoFactor += 1;
    for (const R of f.openReasons) assert.ok(permissible(dom, base, facts, opp(side), R));
    n[f.forced ? "forced" : "free"] += 1; if (a.holds) n.aFortiori += 1;
  }
  const r2 = lcg(73);
  for (let i = 0; i < 200; i += 1) { const base = randomBase(r2, false); if (consistent(dom, base).consistent) continue; const facts = Object.keys(FACTORS).filter(() => r2() < 0.5);
    if (forced(dom, base, facts, "P").forced && forced(dom, base, facts, "D").forced) n.inconsistentBaseForcesBoth += 1; }
  console.log("precedent forcing", n);
  for (const [k, v] of Object.entries(n)) assert.ok(v > 0, `${k} exercised: ${JSON.stringify(n)}`);
});

test("textbook: precedent {p1, p2, d1} for P on reason {p1}: {p1, d1} is forced; {p1, d1, d2} is distinguishable on d2, and only reasons using d2 are open", () => {
  const c1 = { facts: ["p1", "p2", "d1"], outcome: "P", reason: ["p1"] };
  assert.equal(forced(dom, [c1], ["p1", "d1"], "P").forced, true); assert.deepEqual(aFortiori(dom, [c1], ["p1", "d1"], "P"), { holds: true, by: [0] });
  const x2 = ["p1", "d1", "d2"], f2 = forced(dom, [c1], x2, "P");
  assert.equal(f2.forced, false); assert.deepEqual(f2.openReasons.map((R) => R.join("+")).sort(), ["d1+d2", "d2"]);
  assert.equal(permissible(dom, [c1], x2, "D", ["d1"]), false, "deciding for D on d1 alone contradicts the precedent's priority");
  assert.deepEqual(distinguish(dom, c1, x2), { reasonHolds: true, distinguishingFactors: ["d2"], distinguishable: true });
  assert.deepEqual(distinguish(dom, c1, ["p2", "d2"]), { reasonHolds: false, distinguishingFactors: ["d2"], distinguishable: false }, "a precedent whose reason fails does not bind, so there is nothing to distinguish");
  const c2 = { facts: ["p2", "d1", "d2"], outcome: "D", reason: ["d1"] };
  assert.equal(consistent(dom, [c1, c2]).consistent, true, "a later case for D on {d1} where p1 was absent is consistent");
  const c3 = { facts: ["p1", "d1"], outcome: "D", reason: ["d1"] };
  assert.deepEqual(consistent(dom, [c1, c3]), { consistent: false, clash: [0, 1] });
  assert.throws(() => consistent(dom, [{ facts: ["p1"], outcome: "P", reason: ["d1"] }]), TypeError, "a reason must favour the outcome");
  assert.throws(() => domain({ x: "Q" }), TypeError); assert.ok(MAX_FACTORS >= 6);
});

test("distinguishing: with one precedent whose reason holds, distinguishable iff not forced; with several, a distinguishable precedent can still be forced by another", () => {
  const r = lcg(74), n = { single: 0, singleDistinguished: 0, distinguishedYetForced: 0 };
  for (let i = 0; i < 1500; i += 1) {
    const base = randomBase(r, true); if (!base.length) continue; const facts = Object.keys(FACTORS).filter(() => r() < 0.5);
    const c = base[0], d = distinguish(dom, c, facts), f = forced(dom, base, facts, c.outcome).forced;
    if (base.length === 1 && d.reasonHolds) { n.single += 1; assert.equal(d.distinguishable, !f, JSON.stringify({ c, facts })); if (d.distinguishable) n.singleDistinguished += 1; }
    if (base.length > 1 && d.distinguishable && f) n.distinguishedYetForced += 1;
  }
  console.log("precedent distinguishing", n); for (const [k, v] of Object.entries(n)) assert.ok(v > 0, `${k} exercised: ${JSON.stringify(n)}`);
});

test("FALSIFIER: a reason-holds-only constraint over-forces and the result model under-forces; the gold catches both", () => {
  const r = lcg(75); let over = 0, under = 0;
  for (let i = 0; i < 800; i += 1) {
    const base = randomBase(r, true), facts = Object.keys(FACTORS).filter(() => r() < 0.5), side = r() < 0.5 ? "P" : "D";
    if (!facts.some((x) => FACTORS[x] === opp(side))) continue;
    const g = goldForced(base, facts, side);
    const reasonOnly = base.some((c) => c.outcome === side && within(c.reason, facts));
    const resultModel = base.some((c) => c.outcome === side && within(c.facts.filter((x) => FACTORS[x] === side), facts) && within(facts.filter((x) => FACTORS[x] === opp(side)), c.facts));
    if (reasonOnly && !g) over += 1; if (!resultModel && g) under += 1;
    if (resultModel) assert.ok(g, "the result model's constraint is implied by the reason model's");
  }
  console.log("precedent falsifier", { over, under }); assert.ok(over > 0 && under > 0, `${over} over-forced, ${under} under-forced`);
});
