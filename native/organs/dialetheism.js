// janus/native/organs/dialetheism.js — what LP licenses about a declared inconsistent theory: its models with gluts, whether it is inconsistent yet
// non-trivial, and its minimally inconsistent models (LPm).
// Giver: Stanford Encyclopedia of Philosophy, "Dialetheism" (sep:dialetheism), §1 "Some Basic Concepts"; with Priest, "Minimally inconsistent LP",
// Studia Logica 50 (1991), and the many-valued organ (./many-valued.js) for LP's values and its entailment.
//
// A theory is an array of formulas { atom } | { not } | { and } | { or } over at most many-valued's MAX_ATOMS atoms. An LP model of it is a valuation of
// its atoms in {T, F, B} under which every formula is designated (T or B). A glut is an atom valued B (p and not p both designated).
//   inconsistent       the theory LP-entails A and not A for some atom A of its language
//   trivial            the theory LP-entails every literal (every atom and every negated atom) of its language; a fresh atom is never entailed in LP
//   models             every LP model, each with its glut set
//   minimal models     the models whose glut set is minimal under inclusion (Priest's LPm), and the fewest-gluts count
//   lpm(theory, A)     A is designated in every minimally inconsistent model (on a classically consistent theory this is classical consequence)
// Every answer is by enumerating all 3^n valuations; nothing is sampled.
// What it is NOT: it does NOT decide whether any contradiction is TRUE. That some sentence and its negation are both true is a philosophical thesis
// (dialetheism) the organ neither asserts nor denies; it computes only what the paraconsistent logic LP licenses about the formulas it is given.
// Not a belief-revision operator (it never drops a premise), and not a reader of sentences.
import { entails, valueName, atomsOf, not, and, MAX_ATOMS } from "./many-valued.js";

const DESIGNATED = new Set(["T", "B"]);
const LP_VALUES = ["T", "F", "B"];
const languageOf = (theory, extra = []) => [...new Set([...theory, ...extra].flatMap((f) => [...atomsOf(f)]))].sort();
function* valuations(atoms) {
  if (atoms.length > MAX_ATOMS) throw new RangeError(`dialetheism: at most ${MAX_ATOMS} atoms (every valuation is enumerated)`);
  for (let m = 0; m < 3 ** atoms.length; m += 1) { const v = {}; let x = m; for (const a of atoms) { v[a] = LP_VALUES[x % 3]; x = Math.floor(x / 3); } yield v; }
}
const glutsOf = (v) => Object.keys(v).filter((a) => v[a] === "B").sort();
/** models(theory, extra?) -> [{ valuation, gluts }] every LP model of the theory over its language (plus the atoms of extra formulas). */
export function models(theory, extra = []) {
  const out = [];
  for (const v of valuations(languageOf(theory, extra))) if (theory.every((f) => DESIGNATED.has(valueName(f, v)))) out.push({ valuation: v, gluts: glutsOf(v) });
  return out;
}
/** analyse(theory) -> the profile of the theory in LP */
export function analyse(theory) {
  const atoms = languageOf(theory), ms = models(theory);
  const contradictions = atoms.filter((a) => entails("LP", theory, and({ atom: a }, not({ atom: a }))).valid);
  const unentailed = atoms.flatMap((a) => [{ atom: a }, not({ atom: a })]).filter((l) => !entails("LP", theory, l).valid);
  const sub = (x, y) => x.every((g) => y.includes(g));
  const minimal = ms.filter((m) => !ms.some((o) => o.gluts.length < m.gluts.length && sub(o.gluts, m.gluts)));
  const fewest = ms.length ? Math.min(...ms.map((m) => m.gluts.length)) : null;
  // a model that designates some contradiction (a glut) while leaving some literal of the language undesignated
  const witness = ms.find((m) => m.gluts.length > 0 && m.gluts.length < atoms.length) ?? null;
  return {
    atoms, models: ms.length, classicallyConsistent: ms.some((m) => m.gluts.length === 0),
    inconsistent: contradictions.length > 0, entailedContradictions: contradictions,
    trivial: atoms.length > 0 && unentailed.length === 0, unentailedLiterals: unentailed,
    inconsistentButNonTrivial: contradictions.length > 0 && unentailed.length > 0,
    glutWitness: witness, minimalModels: minimal, fewestGluts: fewest,
  };
}
/** lpm(theory, conclusion) -> { valid, counter }: Priest's minimally inconsistent LP, over the language of the theory and the conclusion. */
export function lpm(theory, conclusion) {
  const ms = models(theory, [conclusion]), sub = (x, y) => x.every((g) => y.includes(g));
  const minimal = ms.filter((m) => !ms.some((o) => o.gluts.length < m.gluts.length && sub(o.gluts, m.gluts)));
  const bad = minimal.find((m) => !DESIGNATED.has(valueName(conclusion, m.valuation)));
  return { valid: !bad, counter: bad ? bad.valuation : null };
}
