// native/organs/venn-diagrams.test.mjs — Venn-I diagrams against a gold that never draws a diagram.
// Gold: brute force over MODELS. A model is the set of the 8 regions that are inhabited (all 2^8 = 256 of them); a statement is true in a model by its
// definition (A: no inhabited region in subj-and-not-pred, and so on), an argument is valid iff every model of the premises is a model of the conclusion.
// The textbook counts: 15 forms valid with no existential import, 24 when every term is nonempty (the 9 "weakened" or conditional forms); the named lists
// are the traditional ones (Barbara, Celarent, ...). EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/venn-diagrams.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as V from "./venn-diagrams.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const TERM = ["S", "P", "M"];
const tm = (t) => { const k = TERM.indexOf(t); let m = 0; for (let r = 0; r < 8; r += 1) if ((r >> k) & 1) m |= 1 << r; return m; };   // written here, not imported
/** GOLD: truth of a statement in a model I (a mask of inhabited regions), from the definitions */
function truth({ q, subj, pred }, I) { const s = tm(subj), p = tm(pred), sp = s & p, snp = s & ~p & 255; return q === "A" ? (I & snp) === 0 : q === "E" ? (I & sp) === 0 : q === "I" ? (I & sp) !== 0 : (I & snp) !== 0; }
function validByModels(premises, conclusion, existentialImport = false) {
  for (let I = 0; I < 256; I += 1) {
    if (existentialImport && TERM.some((t) => (I & tm(t)) === 0)) continue;
    if (premises.every((p) => truth(p, I)) && !truth(conclusion, I)) return false;
  }
  return true;
}
const FIG = { 1: [["M", "P"], ["S", "M"]], 2: [["P", "M"], ["S", "M"]], 3: [["M", "P"], ["M", "S"]], 4: [["P", "M"], ["M", "S"]] };   // the figures, written here
const form = (mood, fig) => ({ premises: [{ q: mood[0], subj: FIG[fig][0][0], pred: FIG[fig][0][1] }, { q: mood[1], subj: FIG[fig][1][0], pred: FIG[fig][1][1] }], conclusion: { q: mood[2], subj: "S", pred: "P" } });

// the traditional lists (Barbara AAA-1, Celarent EAE-1, Darii AII-1, Ferio EIO-1; Cesare, Camestres, Festino, Baroco; Disamis, Datisi, Bocardo, Ferison;
// Camenes, Dimaris, Fresison) and the conditional ones (Barbari, Celaront; Cesaro, Camestros; Darapti, Felapton; Bamalip, Calemos, Fesapo)
const UNCONDITIONAL = ["AAA-1", "EAE-1", "AII-1", "EIO-1", "EAE-2", "AEE-2", "EIO-2", "AOO-2", "IAI-3", "AII-3", "OAO-3", "EIO-3", "AEE-4", "IAI-4", "EIO-4"];
const CONDITIONAL = ["AAI-1", "EAO-1", "EAO-2", "AEO-2", "AAI-3", "EAO-3", "AAI-4", "AEO-4", "EAO-4"];
const key = (f) => `${f.mood}-${f.figure}`;

test("ALL 256 FORMS: the diagram agrees with brute force over the 256 models, with and without existential import; 15 and 24 valid, the traditional lists exactly", () => {
  const forms = V.allForms(); assert.equal(forms.length, 256);
  for (const imp of [false, true]) for (const f of forms) {
    const s = V.syllogism(f.mood, f.figure), g = form(f.mood, f.figure);
    assert.deepEqual(s, g, "the organ's figure layout matches the one written here");
    assert.equal(V.validByDiagram(s.premises, s.conclusion, { existentialImport: imp }), validByModels(g.premises, g.conclusion, imp), `${key(f)} import ${imp}`);
  }
  const plain = V.validForms().map(key).sort(), withImport = V.validForms({ existentialImport: true }).map(key).sort();
  assert.equal(plain.length, 15); assert.equal(withImport.length, 24);
  assert.deepEqual(plain, [...UNCONDITIONAL].sort()); assert.deepEqual(withImport, [...UNCONDITIONAL, ...CONDITIONAL].sort());
  console.log(`syllogisms: 256 forms, ${plain.length} valid by diagram without import, ${withImport.length} with; diagram = models on all 512 decisions`);
});

test("TEXTBOOK diagrams: Barbara shades S-not-M and M-not-P and reads S-not-P shaded; Darii's x is pushed by shading into S-P-M; Darapti needs import", () => {
  const barbara = V.syllogism("AAA", 1), d = V.unify(barbara.premises.map(V.diagramOf));
  assert.equal(d.shaded & V.regionsOf(barbara.conclusion), V.regionsOf(barbara.conclusion)); assert.ok(V.follows(d, barbara.conclusion));
  const darii = V.syllogism("AII", 1), dd = V.unify(darii.premises.map(V.diagramOf));
  assert.deepEqual(dd.xs, [1 << 7], "the x-sequence over S-and-M is erased to the one region S, P, M"); assert.ok(V.follows(dd, darii.conclusion));
  const darapti = V.syllogism("AAI", 3); assert.equal(V.validByDiagram(darapti.premises, darapti.conclusion), false); assert.equal(V.validByDiagram(darapti.premises, darapti.conclusion, { existentialImport: true }), true);
  const undistributed = V.syllogism("AAA", 2); assert.equal(V.validByDiagram(undistributed.premises, undistributed.conclusion, { existentialImport: true }), false, "undistributed middle");
  assert.throws(() => V.diagramOf({ q: "U", subj: "S", pred: "P" }), RangeError); assert.throws(() => V.diagramOf({ q: "A", subj: "S", pred: "S" }), RangeError);
});

test("SEEDED, 3,000 arguments of 1..4 premises over S, P, M: reading the unified diagram agrees with the models; valid, invalid and inconsistent premises all occur", () => {
  const r = lcg(111), st = () => { const a = ri(r, 0, 2); let b = ri(r, 0, 1); if (b >= a) b += 1; return { q: V.QUANTS[ri(r, 0, 3)], subj: TERM[a], pred: TERM[b] }; };
  let valid = 0, invalid = 0, inconsistent = 0;
  for (let i = 0; i < 3000; i += 1) {
    const prem = Array.from({ length: ri(r, 1, 4) }, st), concl = st(), imp = r() < 0.3;
    const got = V.validByDiagram(prem, concl, { existentialImport: imp }), want = validByModels(prem, concl, imp);
    assert.equal(got, want, JSON.stringify({ prem, concl, imp }));
    const parts = prem.map(V.diagramOf); if (imp) parts.push(...TERM.map(V.existsDiagram));
    const d = V.unify(parts), satisfiable = Array.from({ length: 256 }, (_, I) => I).some((I) => prem.every((p) => truth(p, I)) && (!imp || TERM.every((t) => (I & tm(t)) !== 0)));
    assert.equal(d.inconsistent, !satisfiable, "a diagram is inconsistent iff the premises have no model");
    if (d.inconsistent) inconsistent += 1; else if (got) valid += 1; else invalid += 1;
  }
  assert.ok(valid > 0 && invalid > 0 && inconsistent > 0, `valid ${valid}, invalid ${invalid}, inconsistent ${inconsistent}`);
  console.log(`seeded arguments: ${valid} valid, ${invalid} invalid, ${inconsistent} with inconsistent premises`);
});

test("FALSIFIER: reading the diagram WITHOUT erasing x's from shaded regions loses valid forms (Darii among them); the count of 15 catches it", () => {
  const raw = (ds) => ({ shaded: ds.reduce((a, d) => a | d.shaded, 0), xs: ds.flatMap((d) => d.xs), inconsistent: false });
  const lost = V.allForms().filter(({ mood, figure }) => { const s = V.syllogism(mood, figure); return V.validByDiagram(s.premises, s.conclusion) && !V.follows(raw(s.premises.map(V.diagramOf)), s.conclusion); }).map(key);
  assert.ok(lost.length > 0 && lost.includes("AII-1"), lost.join(",")); console.log(`falsifier: no erasure loses ${lost.length} of 15 valid forms: ${lost.join(", ")}`);
});
