// janus/native/organs/generalized-quantifiers.js — type <1,1> generalized quantifiers as relations between finite sets, and their properties
// decided by brute force over every small model. No model of language, no reader, no imports.
// Giver: Stanford Encyclopedia of Philosophy, "Generalized Quantifiers" (sep:generalized-quantifiers), section «4. Generalizing the Universal
// and Existential Quantifier» (type <1,1> quantifiers; conservativity, extension, isomorphism closure, monotonicity, symmetry; the number
// triangle of van Benthem for quantifiers closed under CONS, EXT and ISOM).
//
// A quantifier is { code, rel(M, A, B) } over bitmask sets: M is the universe, A and B are subsets of M; elements are 0..n-1.
//   EVERY  A is inside B             SOME   A and B meet               NOQ  A and B do not meet (the quantifier the determiner "no" denotes)
//   NOT_EVERY  A is not inside B     MOST   |A and B| > |A minus B|     ATLEAST(n), ATMOST(n), EXACTLY(n)   on |A and B|
//   FEW(theta, reason)   proportional: |A and B| < theta |A| (false on an empty A). theta is a DECLARED dial: the caller gives it with its
//                        reason, and there is no default, because "few" has no fixed proportion (SEP §4 treats such vague determiners as
//                        context-dependent); every property below is checked for whatever theta is given.
//   Controls that are NOT natural determiner denotations, kept so the property checks are seen to fail: ONLY (B inside A, not conservative),
//   RESCHER (|A| > |B|, not conservative), MOST_OF_M (|A and B| > |M minus A|, not extensional), FIRST_IN (element 0 is in A and B, not
//   closed under isomorphism).
// properties(Q, n) checks, over every universe M inside {0..n-1}, every A, B inside M (and every M' containing M, every permutation):
//   CONS  Q_M(A,B) iff Q_M(A, A and B)       EXT  Q_M(A,B) iff Q_M'(A,B) for M inside M'      ISOM  closed under every bijection
//   RIGHT_UP / RIGHT_DOWN / LEFT_UP / LEFT_DOWN  monotone in B or A       SYM  Q_M(A,B) iff Q_M(B,A)
//   and returns a witness model for every property that fails.
// triangle(Q, n) and triangleProperties(T, n): for a quantifier closed under CONS, EXT and ISOM, Q(A,B) depends only on (|A minus B|, |A and B|);
//   the properties are then read off the number triangle (a second route, used by the tests to cross-check the brute force).
// Cited, NOT tested: MOST is not definable in first-order logic (Barwise & Cooper 1981; SEP «Generalized Quantifiers», on definability); a
//   finite brute force cannot establish a non-definability theorem, so none is claimed here.
// What it is NOT: reading a determiner out of a sentence (which word, which restrictor, which scope) is khora's reader and a typed gap here.
export const MAX_UNIVERSE = 6;
const pc = (x) => { let c = 0; while (x) { x &= x - 1; c += 1; } return c; };
const q = (code, rel) => Object.freeze({ code, rel });
export const EVERY = q("EVERY", (M, A, B) => (A & ~B) === 0);
export const SOME = q("SOME", (M, A, B) => (A & B) !== 0);
export const NOQ = q("NOQ", (M, A, B) => (A & B) === 0);
export const NOT_EVERY = q("NOT_EVERY", (M, A, B) => (A & ~B) !== 0);
export const MOST = q("MOST", (M, A, B) => pc(A & B) > pc(A & ~B));
const count = (n) => { if (!Number.isInteger(n) || n < 0) throw new TypeError("generalized-quantifiers: a count is a whole number"); return n; };
export const ATLEAST = (n) => q(`ATLEAST_${count(n)}`, (M, A, B) => pc(A & B) >= n);
export const ATMOST = (n) => q(`ATMOST_${count(n)}`, (M, A, B) => pc(A & B) <= n);
export const EXACTLY = (n) => q(`EXACTLY_${count(n)}`, (M, A, B) => pc(A & B) === n);
/** FEW([num, den], reason): the proportion dial is the caller's, declared with its reason. */
export function FEW(theta, reason) {
  if (!Array.isArray(theta) || theta.length !== 2 || !theta.every(Number.isInteger) || theta[1] <= 0 || theta[0] <= 0 || theta[0] > theta[1]) throw new TypeError("generalized-quantifiers: FEW takes a proportion [num, den] with 0 < num <= den");
  if (typeof reason !== "string" || !reason.length) throw new TypeError("generalized-quantifiers: FEW's proportion is a declared dial: give its reason");
  const [a, b] = theta;
  return Object.freeze({ code: `FEW_${a}/${b}`, reason, rel: (M, A, B) => pc(A) > 0 && pc(A & B) * b < a * pc(A) });
}
/** howMany(Q, k) → how many of k may be so for Q to hold, as [least, most]; null when none may. For a quantifier that only counts (closed under every bijection), asked of its
 *  own rel over whole sets; one whose counts have a hole in them is refused, never rounded. */
export function howMany(Q, k) { const M = 2 ** k - 1, ok = Array.from({ length: k + 1 }, (_, c) => c).filter((c) => Q.rel(M, M, 2 ** c - 1)); if (!ok.length) return null; if (ok.at(-1) - ok[0] + 1 !== ok.length) throw new RangeError("generalized-quantifiers: its counts have a hole in them"); return [ok[0], ok.at(-1)]; }
/** a quantifier by its code: ["SOME"], ["ATMOST", 2] */
export const byCode = ([code, n]) => { const f = { EVERY, SOME, NOQ, ATLEAST, ATMOST, EXACTLY }[code]; if (!f) throw new TypeError(`generalized-quantifiers: no quantifier ${code}`); return typeof f === "function" ? f(n) : f; };
// controls (not determiner denotations)
export const ONLY = q("ONLY", (M, A, B) => (B & ~A) === 0);
export const RESCHER = q("RESCHER", (M, A, B) => pc(A) > pc(B));
export const MOST_OF_M = q("MOST_OF_M", (M, A, B) => pc(A & B) > pc(M & ~A));
export const FIRST_IN = q("FIRST_IN", (M, A, B) => (A & B & 1) !== 0);

export const PROPERTIES = Object.freeze(["CONS", "EXT", "ISOM", "RIGHT_UP", "RIGHT_DOWN", "LEFT_UP", "LEFT_DOWN", "SYM"]);
function* subsetsOf(M) { for (let s = M; ; s = (s - 1) & M) { yield s; if (s === 0) return; } }
function permutations(n) { const out = []; const rec = (pre, rest) => { if (!rest.length) { out.push(pre); return; } rest.forEach((x, i) => rec([...pre, x], [...rest.slice(0, i), ...rest.slice(i + 1)])); }; rec([], [...Array(n).keys()]); return out; }
const apply = (perm, S) => { let out = 0; for (let i = 0; i < perm.length; i += 1) if ((S >> i) & 1) out |= 1 << perm[i]; return out; };

/** properties(Q, n) -> { CONS: bool, ..., witness: { PROPERTY: { M, A, B, ... } } } over every model with universe inside {0..n-1} */
export function properties(Q, n = 4) {
  if (!Number.isInteger(n) || n < 1 || n > MAX_UNIVERSE) throw new RangeError(`generalized-quantifiers: a universe of 1 to ${MAX_UNIVERSE} elements (every model is enumerated)`);
  const full = (1 << n) - 1, out = Object.fromEntries(PROPERTIES.map((p) => [p, true])), witness = {};
  const fail = (p, w) => { if (out[p]) { out[p] = false; witness[p] = w; } };
  const perms = permutations(n);
  for (const M of subsetsOf(full)) for (const A of subsetsOf(M)) for (const B of subsetsOf(M)) {
    const v = Q.rel(M, A, B);
    if (v !== Q.rel(M, A, A & B)) fail("CONS", { M, A, B });
    if (v !== Q.rel(M, B, A)) fail("SYM", { M, A, B });
    if (out.EXT) for (const M2 of subsetsOf(full)) if ((M2 & M) === M && Q.rel(M2, A, B) !== v) { fail("EXT", { M, M2, A, B }); break; }
    if (out.ISOM) for (const pm of perms) if (Q.rel(apply(pm, M), apply(pm, A), apply(pm, B)) !== v) { fail("ISOM", { M, A, B, perm: pm }); break; }
    for (const X of subsetsOf(M)) {
      if ((B & X) === B && B !== X) { const w = Q.rel(M, A, X); if (v && !w) fail("RIGHT_UP", { M, A, B, B2: X }); if (w && !v) fail("RIGHT_DOWN", { M, A, B: X, B2: B }); }
      if ((A & X) === A && A !== X) { const w = Q.rel(M, X, B); if (v && !w) fail("LEFT_UP", { M, A, B, A2: X }); if (w && !v) fail("LEFT_DOWN", { M, A: X, B, A2: A }); }
    }
  }
  return { ...out, witness };
}

/** triangle(Q, n): the set of (a, b) = (|A minus B|, |A and B|) with a + b <= n at which Q holds, read on canonical sets in a universe of n. */
export function triangle(Q, n = 4) {
  const M = (1 << n) - 1, T = new Set();
  for (let a = 0; a <= n; a += 1) for (let b = 0; a + b <= n; b += 1) { const AB = (1 << b) - 1, AmB = ((1 << a) - 1) << b; if (Q.rel(M, AB | AmB, AB)) T.add(`${a},${b}`); }
  return T;
}
/** triangleProperties(T, n): the monotonicity and symmetry of a CONS + EXT + ISOM quantifier, read off its number triangle. */
export function triangleProperties(T, n = 4) {
  const has = (a, b) => T.has(`${a},${b}`), out = { RIGHT_UP: true, RIGHT_DOWN: true, LEFT_UP: true, LEFT_DOWN: true, SYM: true };
  for (let a = 0; a <= n; a += 1) for (let b = 0; a + b <= n; b += 1) {
    if (a >= 1 && has(a, b) && !has(a - 1, b + 1)) out.RIGHT_UP = false;
    if (b >= 1 && has(a, b) && !has(a + 1, b - 1)) out.RIGHT_DOWN = false;
    if (a + b + 1 <= n && has(a, b) && !(has(a + 1, b) && has(a, b + 1))) out.LEFT_UP = false;
    if (a + b + 1 <= n && !has(a, b) && (has(a + 1, b) || has(a, b + 1))) out.LEFT_DOWN = false;
    for (let c = 0; a + b + c <= n; c += 1) if (has(a, b) !== has(c, b)) out.SYM = false;
  }
  return out;
}
