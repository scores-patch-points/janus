// janus/native/organs/venn-diagrams.js — VENN-I diagrams for three terms: eight regions, shading (the region is empty) and x-sequences (something is in one
// of these regions); premise diagrams are unified and a conclusion is read off the diagram. Validity of all 256 categorical syllogism forms by diagram.
// No model, no reader, integers only.
//
// Giver (priors/reasoning-taxonomy.json, row Dg1; a hashed SEP page, the heading verbatim):
//   sep:diagrams «2. Diagrammatic Reasoning»   reasoning carried out ON the diagram: its marks are manipulated by rules and a conclusion is observed
//   (Venn's system and Shin's Venn-I are the same page's «3.1 Euler, Venn, Peirce, and Beyond»; used here, not claimed as row Dg1's heading)
//
// The frame. Terms are codes "S" (minor), "P" (major), "M" (middle); region r in 0..7 has bit 0 = inside S, bit 1 = inside P, bit 2 = inside M. A region
// set is an 8-bit mask. A categorical statement is { q, subj, pred } with q a CODE, never a word: "A" universal affirmative, "E" universal negative,
// "I" particular affirmative, "O" particular negative. Its diagram: A shades subj and not pred; E shades subj and pred; I puts an x-sequence over subj and
// pred; O an x-sequence over subj and not pred. A diagram is { shaded, xs: [mask...], inconsistent }.
// Rules (Shin's Venn-I, stated as set operations): unify = union of shadings and of x-sequences; ERASE every shaded region from every x-sequence (an x
// cannot live in an empty region); an x-sequence erased to nothing makes the diagram inconsistent. Reading off: a universal conclusion follows iff every
// region it shades is shaded; a particular one follows iff some x-sequence lies wholly inside its regions; an inconsistent diagram yields everything.
// Existential import (the traditional reading): each term is nonempty, drawn as an x-sequence over the term's four regions.
//
// WHAT THIS IS NOT. It reads no sentence: a caller states the quantifier code and the terms. It is not Euler circles, Peirce's or Shin's full system
// (disjunctions of diagrams are absent), and it decides only monadic statements over three terms. Validity "by diagram" is checked against brute force over
// the 256 models (which regions are inhabited) by the tests; the diagram is the method, the models are the gold.
export const TERMS = Object.freeze({ S: 0, P: 1, M: 2 });
export const QUANTS = Object.freeze(["A", "E", "I", "O"]);
export const FULL = 255;
export const termMask = (t) => { const k = TERMS[t]; if (k === undefined) throw new RangeError("venn-diagrams: a term is S, P or M"); let m = 0; for (let r = 0; r < 8; r += 1) if ((r >> k) & 1) m |= 1 << r; return m; };
const bits = (m) => { const out = []; for (let r = 0; r < 8; r += 1) if ((m >> r) & 1) out.push(r); return out; };
export { bits };

/** the regions a statement is about: for A and E the regions it shades, for I and O the regions its x-sequence spans */
export function regionsOf({ q, subj, pred }) {
  if (!QUANTS.includes(q)) throw new RangeError("venn-diagrams: a quantifier code is A, E, I or O"); if (subj === pred) throw new RangeError("venn-diagrams: subject and predicate differ");
  const s = termMask(subj), p = termMask(pred); return q === "A" || q === "O" ? s & ~p & FULL : s & p;
}
export const universal = (st) => st.q === "A" || st.q === "E";
export function diagramOf(st) { const R = regionsOf(st); return universal(st) ? { shaded: R, xs: [], inconsistent: false } : { shaded: 0, xs: [R], inconsistent: false }; }
/** the existential-import diagram of a term: an x-sequence over its four regions */
export const existsDiagram = (t) => ({ shaded: 0, xs: [termMask(t)], inconsistent: false });

/** unify diagrams: union the marks, erase shaded regions from every x-sequence, mark inconsistency, drop an x-sequence that contains another */
export function unify(diagrams) {
  let shaded = 0, xs = []; for (const d of diagrams) { shaded |= d.shaded; xs.push(...d.xs); }
  xs = xs.map((x) => x & ~shaded); const inconsistent = diagrams.some((d) => d.inconsistent) || xs.some((x) => x === 0);
  xs = [...new Set(xs)].filter((x, i, arr) => !arr.some((y, j) => j !== i && (y & x) === y && y !== x)).sort((a, b) => a - b);
  return { shaded, xs, inconsistent };
}
/** read a statement off a diagram (the diagram is taken as drawn: unify it first) */
export function follows(d, st) {
  if (d.inconsistent) return true; const R = regionsOf(st);
  return universal(st) ? (d.shaded & R) === R : d.xs.some((x) => (x & ~R) === 0);
}
/** validity by diagram: premises (statements) and a conclusion; existential import adds an x-sequence for each of S, P, M */
export function validByDiagram(premises, conclusion, { existentialImport = false } = {}) {
  const parts = premises.map(diagramOf); if (existentialImport) parts.push(...Object.keys(TERMS).map(existsDiagram));
  return follows(unify(parts), conclusion);
}

// ---- the 256 syllogism forms: mood (three codes: major premise, minor premise, conclusion) and figure 1..4 ----
const FIG = Object.freeze({ 1: [["M", "P"], ["S", "M"]], 2: [["P", "M"], ["S", "M"]], 3: [["M", "P"], ["M", "S"]], 4: [["P", "M"], ["M", "S"]] });
export function syllogism(mood, figure) {
  const f = FIG[figure]; if (!f || typeof mood !== "string" || mood.length !== 3) throw new RangeError("venn-diagrams: a mood of three codes and a figure 1..4");
  return { premises: [{ q: mood[0], subj: f[0][0], pred: f[0][1] }, { q: mood[1], subj: f[1][0], pred: f[1][1] }], conclusion: { q: mood[2], subj: "S", pred: "P" } };
}
export function allForms() { const out = []; for (const a of QUANTS) for (const b of QUANTS) for (const c of QUANTS) for (const fig of [1, 2, 3, 4]) out.push({ mood: a + b + c, figure: fig }); return out; }
/** every form valid by diagram, with and without existential import */
export function validForms({ existentialImport = false } = {}) { return allForms().filter(({ mood, figure }) => { const s = syllogism(mood, figure); return validByDiagram(s.premises, s.conclusion, { existentialImport }); }); }
