// janus/native/organs/many-valued.js — propositional entailment under four truth-value regimes, no model, no reader, no imports.
// Giver: Stanford Encyclopedia of Philosophy, "Many-Valued Logic", §2.2 "From two to three truth values: gaps and gluts" and §2.3 "True, False, Neither, and Both";
// and "Paraconsistent Logic" §1 (priors/reasoning-taxonomy.json, givers sep:logic-manyvalued, sep:logic-paraconsistent).
//
// A value is a pair (told-true, told-false): T = (1,0), F = (0,1), B = (1,1) "both", N = (0,0) "neither" (Belnap, Dunn).
//   classical  atoms in {T, F}            designated {T}
//   K3         atoms in {T, F, N}         designated {T}        (gaps: no glut; excluded middle fails)
//   LP         atoms in {T, F, B}         designated {T, B}     (gluts: no gap; explosion fails)
//   FDE        atoms in {T, F, B, N}      designated {T, B}     (both: first-degree entailment)
// not (t,f) = (f,t); and (t1,f1),(t2,f2) = (t1&t2, f1|f2); or = (t1|t2, f1&f2).
// A formula is { atom: "p" } | { not: f } | { and: [f, g] } | { or: [f, g] }.  entails(logic, premises, conclusion) enumerates every valuation.
export const LOGICS = Object.freeze({
  classical: { atoms: ["T", "F"], designated: ["T"] },
  K3: { atoms: ["T", "F", "N"], designated: ["T"] },
  LP: { atoms: ["T", "F", "B"], designated: ["T", "B"] },
  FDE: { atoms: ["T", "F", "B", "N"], designated: ["T", "B"] },
});
const PAIR = Object.freeze({ T: [1, 0], F: [0, 1], B: [1, 1], N: [0, 0] });
const NAME = (t, f) => (t && f ? "B" : t ? "T" : f ? "F" : "N");
export const MAX_ATOMS = 7;

export function atomsOf(f, acc = new Set()) {
  if (f.atom !== undefined) acc.add(f.atom);
  else if (f.not) atomsOf(f.not, acc);
  else if (f.and) { atomsOf(f.and[0], acc); atomsOf(f.and[1], acc); }
  else if (f.or) { atomsOf(f.or[0], acc); atomsOf(f.or[1], acc); }
  else throw new TypeError("many-valued: a formula is { atom } | { not } | { and: [f, g] } | { or: [f, g] }");
  return acc;
}
export function value(f, v) {
  if (f.atom !== undefined) { if (!(f.atom in v)) throw new TypeError("many-valued: no value for atom " + f.atom); return PAIR[v[f.atom]]; }
  if (f.not) { const [t, x] = value(f.not, v); return [x, t]; }
  if (f.and) { const [t1, f1] = value(f.and[0], v), [t2, f2] = value(f.and[1], v); return [t1 & t2, f1 | f2]; }
  const [t1, f1] = value(f.or[0], v), [t2, f2] = value(f.or[1], v); return [t1 | t2, f1 & f2];
}
export const valueName = (f, v) => NAME(...value(f, v));

/** entails(logic, premises, conclusion) -> { valid, counter } ; counter is a valuation that makes every premise designated and the conclusion not. */
export function entails(logic, premises, conclusion) {
  const L = LOGICS[logic]; if (!L) throw new TypeError("many-valued: logic is one of " + Object.keys(LOGICS).join(", "));
  const atoms = [...new Set([...premises, conclusion].flatMap((f) => [...atomsOf(f)]))].sort();
  if (atoms.length > MAX_ATOMS) throw new RangeError(`many-valued: at most ${MAX_ATOMS} atoms (every valuation is enumerated)`);
  const des = new Set(L.designated), k = L.atoms.length;
  for (let m = 0; m < k ** atoms.length; m += 1) {
    const v = {}; let x = m; for (const a of atoms) { v[a] = L.atoms[x % k]; x = Math.floor(x / k); }
    if (premises.every((p) => des.has(valueName(p, v))) && !des.has(valueName(conclusion, v))) return { valid: false, counter: v };
  }
  return { valid: true, counter: null };
}
export const p = (a) => ({ atom: a });
export const not = (f) => ({ not: f });
export const and = (f, g) => ({ and: [f, g] });
export const or = (f, g) => ({ or: [f, g] });

// ---- the four values on their own (for a caller that carries a verdict, not a formula) ----
// A caller reading is / is-not / both / neither maps them to T / F / B / N. The TRUTH order is F < N, B < T with N and B incomparable (Belnap, Dunn):
// x <= y when y is told at least as true and told no more false.
export const VALUES = Object.freeze(["T", "F", "B", "N"]);
const pairOf = (x) => { if (!(x in PAIR)) throw new TypeError("many-valued: a value is one of T, F, B, N"); return PAIR[x]; };
export const leq = (x, y) => { const [t1, f1] = pairOf(x), [t2, f2] = pairOf(y); return t1 <= t2 && f1 >= f2; };
export const meet = (x, y) => { const [t1, f1] = pairOf(x), [t2, f2] = pairOf(y); return NAME(t1 & t2, f1 | f2); };
export const join = (x, y) => { const [t1, f1] = pairOf(x), [t2, f2] = pairOf(y); return NAME(t1 | t2, f1 & f2); };
export const negate = (x) => { const [t, f] = pairOf(x); return NAME(f, t); };
