// native/organs/fallacies.test.mjs — formal fallacies against truth tables and Venn diagrams reached a DIFFERENT way, circularity against a path search.
// Gold A (propositional): plain boolean truth tables written here, not many-valued.js; a fallacy is flagged exactly when the gold finds the argument invalid.
// Gold B (syllogisms): a Venn diagram as an explicit SET of inhabited region types (all 256 diagrams over three terms), statements evaluated on sets;
//   the textbook counts: 24 valid moods-and-figures with existential import, 15 without (the Boolean reading).
// Gold C (circularity): a depth-first search for a derivation tree whose leaves are givens (well-founded), and for one whose leaves may be the conclusion.
// FALSIFIER: a detector that flags every argument of a fallacious SHAPE (no countermodel asked) convicts valid instances, and the gold sees it.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/fallacies.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { detect, formsOf, imp, syllogism, syllogismRules, ALL_SYLLOGISM_CODES, circularSupport, FALLACIOUS_FORMS, VALID_FORMS } from "./fallacies.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const p = (a) => ({ atom: a }), not = (f) => ({ not: f }), and = (f, g) => ({ and: [f, g] }), or = (f, g) => ({ or: [f, g] });
function rf(r, d, atoms = ["p", "q", "r"]) {
  if (d === 0 || r() < 0.3) return p(atoms[Math.floor(r() * atoms.length)]);
  const k = Math.floor(r() * 4);
  return k === 0 ? not(rf(r, d - 1, atoms)) : k === 1 ? and(rf(r, d - 1, atoms), rf(r, d - 1, atoms)) : k === 2 ? or(rf(r, d - 1, atoms), rf(r, d - 1, atoms)) : imp(rf(r, d - 1, atoms), rf(r, d - 1, atoms));
}
const ev = (f, v) => f.atom !== undefined ? v[f.atom] : f.not ? !ev(f.not, v) : f.and ? ev(f.and[0], v) && ev(f.and[1], v) : f.or ? ev(f.or[0], v) || ev(f.or[1], v) : (!ev(f.imp[0], v) || ev(f.imp[1], v));
const atomsIn = (f, s = new Set()) => { if (f.atom !== undefined) s.add(f.atom); else for (const g of [f.not, ...(f.and || []), ...(f.or || []), ...(f.imp || [])]) if (g) atomsIn(g, s); return s; };
function goldValid(premises, conclusion) {
  const atoms = [...new Set([...premises, conclusion].flatMap((f) => [...atomsIn(f)]))];
  for (let m = 0; m < 1 << atoms.length; m += 1) { const v = {}; atoms.forEach((a, i) => { v[a] = !!((m >> i) & 1); }); if (premises.every((f) => ev(f, v)) && !ev(conclusion, v)) return false; }
  return true;
}
const mk = { MP: (A, B) => ({ premises: [imp(A, B), A], conclusion: B }), MT: (A, B) => ({ premises: [imp(A, B), not(B)], conclusion: not(A) }),
  AC: (A, B) => ({ premises: [imp(A, B), B], conclusion: A }), DA: (A, B) => ({ premises: [imp(A, B), not(A)], conclusion: not(B) }),
  DS: (A, B) => ({ premises: [or(A, B), not(A)], conclusion: B }), AD: (A, B) => ({ premises: [or(A, B), A], conclusion: not(B) }) };

test("seeded argument forms: a formal fallacy is flagged exactly when the truth table finds a countermodel; the valid look-alikes are never flagged", () => {
  const r = lcg(41), n = { flagged: 0, lookalikeClean: 0, invalidFormValidInstance: 0, nonSequitur: 0 };
  for (let i = 0; i < 600; i += 1) for (const [name, make] of Object.entries(mk)) {
    const A = rf(r, 2), B = rf(r, 2), arg = make(A, B), d = detect(arg), g = goldValid(arg.premises, arg.conclusion);
    assert.equal(d.valid, g, `validity ${name} ${JSON.stringify(arg)}`);
    const formal = d.fallacies.filter((f) => f.kind === "formal");
    assert.equal(formal.length > 0, !g, `flagged iff invalid: ${name} ${JSON.stringify(arg)}`);
    for (const f of formal) { assert.ok(f.counter, "every formal fallacy carries a counter-valuation"); const v = Object.fromEntries(Object.entries(f.counter).map(([k, x]) => [k, x === "T"]));
      assert.ok(arg.premises.every((q) => ev(q, v)) && !ev(arg.conclusion, v), "the counter-valuation really is a countermodel"); }
    if (["MP", "MT", "DS"].includes(name)) { assert.ok(g, "a valid form is valid in every instance"); assert.equal(formal.length, 0); n.lookalikeClean += 1; }
    else if (g) { assert.ok(d.invalidFormValidInstance.length > 0 || d.forms.some((f) => VALID_FORMS.includes(f)), `a valid instance of an invalid form is named, not convicted: ${JSON.stringify(arg)}`); n.invalidFormValidInstance += 1; }
    else { n.flagged += 1; if (formal.some((f) => f.code === "NON_SEQUITUR")) n.nonSequitur += 1; }
  }
  console.log("fallacies propositional", n);
  assert.ok(n.flagged > 0 && n.lookalikeClean > 0 && n.invalidFormValidInstance > 0, `every branch exercised: ${JSON.stringify(n)}`);
  assert.equal(n.nonSequitur, 0, "an instance of a named fallacious form is named, never a bare non sequitur");
});

test("SEP / textbook cases: affirming the consequent and denying the antecedent convicted with a countermodel; modus ponens and tollens clean; A -> A, A so A is not convicted", () => {
  const P = p("rain"), Q = p("wet");
  const ac = detect(mk.AC(P, Q)); assert.deepEqual(ac.fallacies.map((f) => f.code), ["AFFIRMING_THE_CONSEQUENT"]); assert.deepEqual(ac.fallacies[0].counter, { rain: "F", wet: "T" });
  const da = detect(mk.DA(P, Q)); assert.deepEqual(da.fallacies.map((f) => f.code), ["DENYING_THE_ANTECEDENT"]);
  for (const g of [mk.MP, mk.MT, mk.DS]) { const d = detect(g(P, Q)); assert.ok(d.valid); assert.deepEqual(d.fallacies, []); }
  assert.deepEqual(detect(mk.AD(P, Q)).fallacies.map((f) => f.code), ["AFFIRMING_A_DISJUNCT"]);
  const degenerate = detect(mk.AC(P, P)); assert.ok(degenerate.valid); assert.deepEqual(degenerate.fallacies.filter((f) => f.kind === "formal"), []); assert.ok(degenerate.invalidFormValidInstance.includes("AFFIRMING_THE_CONSEQUENT"));
  assert.deepEqual(formsOf({ premises: [P], conclusion: Q }), [], "a one-premise argument has no two-premise form");
  assert.equal(detect({ premises: [P], conclusion: Q }).fallacies[0].code, "NON_SEQUITUR");
  assert.ok(FALLACIOUS_FORMS.length === 3 && VALID_FORMS.length === 3);
});

test("begging the question: the conclusion as a premise, or a premise equivalent to it, is reported as circular and the argument is VALID", () => {
  const P = p("p"), Q = p("q");
  const a = detect({ premises: [P, Q], conclusion: P }); assert.ok(a.valid); assert.equal(a.fallacies[0].code, "BEGGING_THE_QUESTION");
  const b = detect({ premises: [not(not(P))], conclusion: P }); assert.ok(b.valid); assert.equal(b.fallacies[0].how, "a premise is classically equivalent to the conclusion");
  const c = detect({ premises: [and(P, Q)], conclusion: P }); assert.ok(c.valid); assert.deepEqual(c.fallacies, [], "conjunction elimination is not circular: the premise says more");
});

// ---- syllogisms: gold by explicit Venn diagrams ----
const BIT = { S: 4, M: 2, P: 1 }, inT = (r, t) => (r & BIT[t]) !== 0;
const holds = (type, X, Y, D) => { const xy = [...D].some((r) => inT(r, X) && inT(r, Y)), xny = [...D].some((r) => inT(r, X) && !inT(r, Y));
  return type === "A" ? !xny : type === "E" ? !xy : type === "I" ? xy : xny; };
const FIG = { 1: [["M", "P"], ["S", "M"]], 2: [["P", "M"], ["S", "M"]], 3: [["M", "P"], ["M", "S"]], 4: [["P", "M"], ["M", "S"]] };
function vennValid(code, existentialImport) {
  const [a, b, c] = [code[0], code[1], code[2]], [mj, mn] = FIG[Number(code[4])];
  for (let m = 0; m < 256; m += 1) { const D = new Set([0, 1, 2, 3, 4, 5, 6, 7].filter((r) => (m >> r) & 1));
    if (existentialImport && !["S", "M", "P"].every((t) => [...D].some((r) => inT(r, t)))) continue;
    if (holds(a, ...mj, D) && holds(b, ...mn, D) && !holds(c, "S", "P", D)) return false; }
  return true;
}
test("all 256 syllogism forms: the rule check agrees with the countermodel route and with explicit Venn diagrams; 24 valid traditionally, 15 Boolean", () => {
  let trad = 0, bool = 0; const byRule = {};
  for (const code of ALL_SYLLOGISM_CODES) for (const ei of [true, false]) {
    const s = syllogism(code, { existentialImport: ei });
    assert.equal(s.valid, vennValid(code, ei), `${code} import=${ei}`); assert.ok(s.agree, `${code}: rules and countermodel agree`);
    if (!s.valid) assert.ok(s.counterRegions && s.fallacies.length, `${code}: an invalid form has a countermodel and a named rule`);
    if (s.valid) ei ? trad++ : bool++;
    for (const f of s.fallacies) byRule[f] = (byRule[f] || 0) + 1;
  }
  console.log("syllogisms", { trad, bool, byRule });
  assert.equal(trad, 24, "the traditional count"); assert.equal(bool, 15, "the Boolean count");
  for (const rule of ["UNDISTRIBUTED_MIDDLE", "ILLICIT_MAJOR", "ILLICIT_MINOR", "EXCLUSIVE_PREMISES", "AFFIRMATIVE_FROM_NEGATIVE", "NEGATIVE_FROM_AFFIRMATIVES", "EXISTENTIAL_FALLACY"]) assert.ok(byRule[rule] > 0, `${rule} exercised`);
});
test("textbook syllogisms: Barbara, Celarent, Darii, Ferio clean; AAA-2 undistributed middle; AAA-3 illicit minor; AEE-1 illicit major; Darapti needs existential import", () => {
  for (const c of ["AAA-1", "EAE-1", "AII-1", "EIO-1", "EAE-2", "AEE-4"]) { assert.ok(syllogism(c).valid, c); assert.ok(syllogism(c, { existentialImport: false }).valid, c); }
  assert.deepEqual(syllogismRules("AAA-2"), ["UNDISTRIBUTED_MIDDLE"]);
  assert.deepEqual(syllogismRules("AAA-3"), ["ILLICIT_MINOR"]);
  assert.deepEqual(syllogismRules("AEE-1"), ["ILLICIT_MAJOR"]);
  assert.ok(syllogism("AAI-3").valid); const d = syllogism("AAI-3", { existentialImport: false }); assert.equal(d.valid, false); assert.deepEqual(d.fallacies, ["EXISTENTIAL_FALLACY"]);
  assert.throws(() => syllogism("AAX-1"), TypeError); assert.throws(() => syllogism("AAA-5"), TypeError);
});

// ---- circular support: gold by path search ----
function goldSupport({ givens, steps, conclusion }) {
  const G = new Set(givens);
  const derive = (c, path, allowSelfLeaf) => { if (G.has(c)) return true; if (allowSelfLeaf && c === conclusion && path.size) return true; if (path.has(c)) return false;
    const np = new Set(path); np.add(c); return steps.some((s) => s.claim === c && s.from.every((x) => derive(x, np, allowSelfLeaf))); };
  const wf = derive(conclusion, new Set(), false);
  return { wellFounded: wf, begged: !wf && derive(conclusion, new Set(), true) };
}
test("circular support on 800 seeded support graphs agrees with a path-search gold; begged, well-founded and unsupported conclusions all appear", () => {
  const r = lcg(43), n = { begged: 0, wellFounded: 0, neither: 0, wellFoundedAndCyclic: 0 };
  for (let i = 0; i < 800; i += 1) {
    const ids = ["c0", "c1", "c2", "c3", "c4", "c5"], givens = ids.slice(4).filter(() => r() < 0.5), steps = [];
    for (let k = 0; k < 2 + Math.floor(r() * 6); k += 1) steps.push({ claim: ids[Math.floor(r() * 4)], from: ids.filter(() => r() < 0.3) });
    const g = { givens, steps, conclusion: "c0" }, got = circularSupport(g), want = goldSupport(g);
    assert.deepEqual(got, want, JSON.stringify(g));
    if (got.begged) n.begged++; else if (got.wellFounded) n.wellFounded++; else n.neither++;
    if (got.wellFounded && goldSupport({ ...g, givens: [] }).begged) n.wellFoundedAndCyclic++;
  }
  console.log("circular support", n);
  assert.ok(n.begged > 0 && n.wellFounded > 0 && n.neither > 0 && n.wellFoundedAndCyclic > 0, JSON.stringify(n));
  assert.deepEqual(circularSupport({ givens: [], steps: [{ claim: "god-exists", from: ["bible-true"] }, { claim: "bible-true", from: ["god-exists"] }], conclusion: "god-exists" }), { wellFounded: false, begged: true });
});

test("FALSIFIER: a shape-only detector (no countermodel asked) convicts valid instances; the truth-table gold catches it", () => {
  const shapeOnly = (arg) => formsOf(arg).some((f) => FALLACIOUS_FORMS.includes(f));
  const r = lcg(44); let wrong = 0;
  for (let i = 0; i < 400; i += 1) { const arg = mk.AC(rf(r, 2), rf(r, 2)); if (shapeOnly(arg) && goldValid(arg.premises, arg.conclusion)) wrong += 1; }
  console.log("shape-only false convictions", wrong);
  assert.ok(wrong > 0, "the shape-only detector is wrong on some valid instance, so the countermodel step is doing work");
});
