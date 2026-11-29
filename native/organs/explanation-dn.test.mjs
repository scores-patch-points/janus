// native/organs/explanation-dn.test.mjs — the DN model against a gold that shares nothing with resolution: brute force over every truth assignment.
// Gold: an engine written here that decides consistency and entailment by enumerating all 2^n assignments of the atoms; every verdict (dnExplains,
// irrelevance, asymmetry) is recomputed with it and compared with the organ's resolution engine on seeded explanantia. SEP worked cases: the flagpole
// (asymmetry), the birth-control pills (irrelevance against a background law), a derivation with no essential law. FALSIFIER: an engine that does unit
// propagation only (incomplete outside Horn clauses: it misses reasoning by cases) must disagree with the truth-table gold, and the gold must catch it.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/explanation-dn.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { dnExplains, irrelevance, asymmetry, resolutionSatisfiable, RESOLUTION, clausesOf } from "./explanation-dn.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, xs) => xs[Math.floor(r() * xs.length)];

// ---- the gold: truth tables ----
const pos = (l) => l[0] !== "-", base = (l) => (pos(l) ? l : l.slice(1));
function models(clauses) {
  const atoms = [...new Set(clauses.flat().map(base))].sort(), out = [];
  for (let m = 0; m < 1 << atoms.length; m += 1) { const v = Object.fromEntries(atoms.map((a, i) => [a, !!(m & (1 << i))])); if (clauses.every((c) => c.some((l) => v[base(l)] === pos(l)))) out.push(v); }
  return { atoms, out };
}
function truthEntails(cs, lit) { const atoms = [...new Set([...cs.flat().map(base), base(lit)])].sort(); for (let m = 0; m < 1 << atoms.length; m += 1) { const v = Object.fromEntries(atoms.map((a, i) => [a, !!(m & (1 << i))])); if (cs.every((c) => c.some((l) => v[base(l)] === pos(l))) && v[base(lit)] !== pos(lit)) return false; } return true; }
const GOLD = { consistent: (cs) => models(cs).out.length > 0, entails: truthEntails };
// ---- the broken engine: unit propagation only ----
function unitSat(cs) {
  const val = new Map(); let changed = true;
  while (changed) { changed = false; for (const c of cs) { const open = c.filter((l) => !val.has(base(l))), sat = c.some((l) => val.has(base(l)) && val.get(base(l)) === pos(l)); if (sat) continue; if (open.length === 0) return false; if (open.length === 1) { val.set(base(open[0]), pos(open[0])); changed = true; } } }
  return true;
}
const UNIT = { consistent: unitSat, entails: (cs, lit) => !unitSat([...cs, [lit[0] === "-" ? lit.slice(1) : "-" + lit]]) };

function randomCase(r) {
  const atoms = Array.from({ length: ri(r, 2, 5) }, (_, i) => "p" + i), lit = () => (r() < 0.35 ? "-" : "") + pick(r, atoms);
  const laws = Array.from({ length: ri(r, 1, 3) }, (_, i) => ({ id: "L" + i, rules: Array.from({ length: ri(r, 1, 2) }, () => ({ head: lit(), body: Array.from({ length: ri(r, 1, 2) }, lit) })) }));
  return { explanans: { laws, conditions: Array.from({ length: ri(r, 1, 3) }, lit) }, explanandum: lit(), background: r() < 0.3 ? [{ id: "B", rules: [{ head: lit(), body: [lit()] }] }] : [] };
}

test("resolution decides satisfiability exactly as truth tables do on 4,000 seeded clause sets", () => {
  const r = lcg(201); let sat = 0, unsat = 0;
  for (let i = 0; i < 4000; i += 1) {
    const atoms = Array.from({ length: ri(r, 1, 6) }, (_, j) => "q" + j);
    const cs = Array.from({ length: ri(r, 1, 14) }, () => Array.from({ length: ri(r, 1, 3) }, () => (r() < 0.5 ? "-" : "") + pick(r, atoms)));
    const g = GOLD.consistent(cs); assert.equal(resolutionSatisfiable(cs), g, JSON.stringify(cs)); if (g) sat += 1; else unsat += 1;
  }
  console.log(`resolution vs truth tables: ${sat} satisfiable, ${unsat} unsatisfiable`);
  assert.ok(sat > 0 && unsat > 0);
});

test("every DN verdict (explains, essential laws, irrelevance, asymmetry) under resolution equals the truth-table gold on 1,500 seeded explanantia", () => {
  const r = lcg(202); const seen = { explains: 0, R1: 0, R2: 0, inconsistent: 0, irrelevant: 0, asymmetric: 0, conditionsAlone: 0 };
  for (let i = 0; i < 1500; i += 1) {
    const { explanans, explanandum, background } = randomCase(r);
    const a = dnExplains(explanans, explanandum), b = dnExplains(explanans, explanandum, GOLD);
    assert.deepEqual(a, b, JSON.stringify({ explanans, explanandum }));
    const ia = irrelevance(explanans, explanandum, background), ib = irrelevance(explanans, explanandum, background, GOLD); assert.deepEqual(ia, ib);
    const sa = asymmetry(explanans, explanandum), sb = asymmetry(explanans, explanandum, GOLD); assert.deepEqual(sa, sb);
    if (a.explains) seen.explains += 1; if (a.failed.includes("R1_not_entailed")) seen.R1 += 1; if (a.failed.includes("R2_no_essential_law")) seen.R2 += 1;
    if (!a.consistent) seen.inconsistent += 1; if (ia.length) seen.irrelevant += 1; if (sa.length) seen.asymmetric += 1; if (a.conditionsAlone) seen.conditionsAlone += 1;
  }
  console.log("DN verdicts:", JSON.stringify(seen));
  for (const [k, v] of Object.entries(seen)) assert.ok(v > 0, `branch ${k}: ${JSON.stringify(seen)}`);
});

test("SEP worked cases: the flagpole runs both ways; a one-way law does not; the pills are irrelevant against the background law; a law-free derivation is refused", () => {
  // the flagpole: height h, sun's angle a, shadow s; the trigonometric law gives any one from the other two
  const trig = { id: "trig", rules: [{ head: "s", body: ["h", "a"] }, { head: "h", body: ["s", "a"] }, { head: "a", body: ["h", "s"] }] };
  const flag = { laws: [trig], conditions: ["h", "a"] };
  assert.equal(dnExplains(flag, "s").explains, true, "the height and the angle DN-explain the shadow");
  assert.deepEqual(asymmetry(flag, "s"), ["h", "a"], "and the shadow with the angle DN-explains the height: DN cannot tell the direction");
  assert.deepEqual(asymmetry({ laws: [{ id: "oneWay", rules: [{ head: "s", body: ["h", "a"] }] }], conditions: ["h", "a"] }, "s"), [], "a law stated one way only does not reverse (material conditional)");
  // the pills (SEP §2's irrelevance counterexample, recalled): men who take birth-control pills do not get pregnant; John is a man and takes them
  const pills = { laws: [{ id: "pillLaw", rules: [{ head: "-pregnant", body: ["man", "pills"] }] }], conditions: ["man", "pills"] };
  assert.equal(dnExplains(pills, "-pregnant").explains, true, "DN accepts it");
  assert.deepEqual(irrelevance(pills, "-pregnant"), [], "without background every premise is needed");
  assert.deepEqual(irrelevance(pills, "-pregnant", [{ id: "menLaw", rules: [{ head: "-pregnant", body: ["man"] }] }]), [{ kind: "law", id: "pillLaw" }, { kind: "condition", id: "pills" }], "against the background law the pills do no work");
  const noLaw = dnExplains({ laws: [{ id: "idle", rules: [{ head: "q", body: ["r"] }] }], conditions: ["e"] }, "e");
  assert.deepEqual(noLaw.failed, ["R2_no_essential_law"]); assert.equal(noLaw.conditionsAlone, true);
  const incoherent = dnExplains({ laws: [{ id: "L", rules: [{ head: "-c", body: ["c"] }] }], conditions: ["c"] }, "z");
  assert.ok(incoherent.failed.includes("explanans_inconsistent"), "an inconsistent explanans entails anything and is refused");
  assert.deepEqual(clausesOf(flag).length, 5);
});

test("FALSIFIER: unit propagation in place of resolution misses reasoning by cases; the truth-table gold catches it on seeded explanantia and on a named case", () => {
  const r = lcg(203); let caught = 0, n = 0;
  for (let i = 0; i < 1500; i += 1) { const { explanans, explanandum } = randomCase(r); n += 1; if (JSON.stringify(dnExplains(explanans, explanandum, UNIT)) !== JSON.stringify(dnExplains(explanans, explanandum, GOLD))) caught += 1; }
  // by cases on a and b: each of the four combinations gives e, so e follows; unit propagation finds no unit clause to start from once -e is added
  const cases = { laws: [{ id: "byCases", rules: [{ head: "e", body: ["a", "b"] }, { head: "e", body: ["a", "-b"] }, { head: "e", body: ["-a", "b"] }, { head: "e", body: ["-a", "-b"] }] }], conditions: ["c"] };
  assert.equal(dnExplains(cases, "e").explains, true); assert.equal(dnExplains(cases, "e", GOLD).explains, true); assert.equal(dnExplains(cases, "e", UNIT).entails, false, "the broken engine misses it");
  // a mutated organ output (an essential law dropped from the verdict) is caught too
  const good = dnExplains({ laws: [{ id: "L", rules: [{ head: "e", body: ["c"] }] }], conditions: ["c"] }, "e"), mutated = { ...good, essentialLaws: [] };
  assert.notDeepEqual(mutated, dnExplains({ laws: [{ id: "L", rules: [{ head: "e", body: ["c"] }] }], conditions: ["c"] }, "e", GOLD));
  console.log(`DN falsifier: unit propagation disagrees with the gold on ${caught}/${n} seeded explanantia`);
  assert.ok(caught > 0);
  assert.equal(RESOLUTION.entails([["p"], ["-p", "q"]], "q"), true);
});

test("typed refusals: a law without rules, a duplicate law id, a malformed literal", () => {
  assert.throws(() => dnExplains({ laws: [{ id: "L", rules: [] }], conditions: [] }, "e"), TypeError);
  assert.throws(() => dnExplains({ laws: [{ id: "L", rules: [{ head: "e", body: [] }] }, { id: "L", rules: [{ head: "e", body: [] }] }], conditions: [] }, "e"), TypeError);
  assert.throws(() => dnExplains({ laws: [], conditions: ["--p"] }, "e"), TypeError);
});
