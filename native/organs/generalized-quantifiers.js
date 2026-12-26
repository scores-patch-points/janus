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

// ═══ RULES OF A THING NOBODY EXPLAINED: a quantity over what is in a case, and a rule that compares it with a number
// A QUANTITY is a count over sets of elements (this organ's bitmasks), or a sum, a difference, a number of different values or a longest run over them. A difference goes
// below nothing and so is no set: rel(M, A, B) cannot take it (tried, ONE-REASONER.md J1), and `holds` compares the number itself.
export const NONE = -1000; // "has none": an element without this attribute
const maskOf = (T, U) => { let m = T.full; for (const u of U) m &= T.tests[u]; return m; };
function run(F, T, m, d) { // the longest run of elements in m, each the next along d
  let best = 0; const at = new Map(); for (let e = 0; e < T.n; e++) if ((m >>> e) & 1) at.set(d === "turn" ? e : T.E[e].p, e);
  if (d === "turn") { let k = 0; for (let e = 0; e < T.n; e++) { k = (m >>> e) & 1 ? k + 1 : 0; if (k > best) best = k; } return best; }
  for (const p of at.keys()) for (const v of d) { let k = 1, q = p; while ((q = F.go(q, v)) >= 0 && at.has(q)) k++; if (k > best) best = k; } return best;
}
/** measure(F, q, tables) → a whole number, or null where the case has nothing to measure */
export function measure(F, q, tables) {
  const T = tables[q.dom]; if (!T.n) return q.need ? null : 0;
  switch (q.t) {
    case "count": return pc(maskOf(T, q.u));
    case "gap": return pc(maskOf(T, q.u)) - pc(maskOf(T, q.w));
    case "pairs": { const R = T.stand[q.s], P = q.p == null ? null : T.pair[q.p], ux = maskOf(T, q.u), uy = maskOf(T, q.w); let k = 0; for (let x = 0; x < T.n; x++) if ((ux >>> x) & 1) k += pc(R[x] & (P ? P[x] : -1) & uy); if (q.either) for (let x = 0; x < T.n; x++) if ((uy >>> x) & 1) k += pc(R[x] & ux); return k; } // either: a standing with no direction holds whichever of the two is named first
    case "without": { const R = T.stand[q.s], ux = maskOf(T, q.u), uy = maskOf(T, q.w); let met = 0; for (let y = 0; y < T.n; y++) if ((uy >>> y) & 1) met |= R[y]; return pc(ux & ~met); } // in u, with none of w standing so before it
    case "different": { const m = maskOf(T, q.u), s = new Set(); for (let e = 0; e < T.n; e++) if ((m >>> e) & 1 && T.a[q.a][e] !== NONE) s.add(T.a[q.a][e]); return s.size; }
    case "together": { const m = maskOf(T, q.u); let s = 0; for (let e = 0; e < T.n; e++) if ((m >>> e) & 1 && T.a[q.a][e] !== NONE) s += T.a[q.a][e]; return s; }
    case "balance": { const m = maskOf(T, q.u), w = maskOf(T, q.w), col = T.a[q.a]; let s = 0; for (let e = 0; e < T.n; e++) { const v = col[e] === NONE ? 0 : q.amount ? q.amount[col[e]] : col[e]; if ((m >>> e) & 1) s += v; if ((w >>> e) & 1) s -= v; } return s; }
    case "each": { const m = maskOf(T, q.u), col = T.a[q.a], k = new Int32Array(q.of.length); for (let e = 0; e < T.n; e++) if ((m >>> e) & 1) { const i = q.of.indexOf(col[e]); if (i >= 0) k[i]++; } let s = 0; for (const v of k) if (q.has === "=" ? v === q.k : q.has === "≥" ? v >= q.k : v <= q.k) s++; return s; } // of the lines (or regions, or sorts), how many hold so many of these
    case "run": return run(F, T, maskOf(T, q.u), q.d);
    default: throw new Error("a quantity this organ does not know");
  }
}
const cmp = { "=": (v, n) => v === n, "≥": (v, n) => v >= n, "≤": (v, n) => v <= n };
export const holds = (atom, v) => v !== null && cmp[atom.op](v, atom.n);
/** a rule as a count quantifier by its code over a quantity, and, where it says only how many things lie in lines, as a claim the scene settler reads */
export function formOfRule(q, doms, atom) {
  const d = doms[q.dom], code = { "=": "EXACTLY", "≥": "ATLEAST", "≤": "ATMOST" }[atom.op], tests = (us) => (us ?? []).map((u) => { const [x, op, v] = d.tests[u]; return { by: d.attrs[x].k, op, v }; }), line = (name) => (String(name).startsWith("along") ? Number(String(name).slice(5)) : null);
  const of = { over: d.k, count: q.t, ...(q.u ? { u: tests(q.u) } : {}), ...(q.w ? { w: tests(q.w) } : {}), ...(q.s == null ? {} : { stand: { k: d.stand[q.s].k, ...(d.stand[q.s].d == null ? {} : { d: d.stand[q.s].d }) } }), ...(q.p == null ? {} : { pair: { by: d.attrs[d.pair[q.p][0]].k, op: d.pair[q.p][1] } }), ...(q.a == null ? {} : { by: d.attrs[q.a].k }), ...(q.has ? { has: q.has, k: q.k } : {}) };
  const HAS = { "=": "EXACTLY", "≥": "ATLEAST", "≤": "ATMOST" }, there = (n, D) => ({ q: n, v: "x", of: { beings: true }, f: { r: "co", a: { v: "x" }, b: { v: "l" } } });
  const along = q.t === "each" && d.k === "things" && !q.u.length ? line(d.attrs[q.a].k) : null, claim = along === null ? null : { q: [code, atom.n], v: "l", of: { lines: along }, f: there([HAS[q.has], q.k]) };
  return { q: [code, atom.n], of, ...(claim ? { claim } : {}) };
}
/** a form as plain nameless text, for the log and for a reader of it */
export function textOf(q, doms) {
  const d = doms[q.dom], a = (i) => d.attrs[i].k, U = (us) => us.map((u) => { const [x, op, v] = d.tests[u]; return `${a(x)}${op}${v}`; }).join("&") || "any", s = q.s == null ? "" : `${d.stand[q.s].k}${d.stand[q.s].d ?? ""}`;
  return q.t === "count" ? `how many ${d.k}[${U(q.u)}]` : q.t === "gap" ? `how many more ${d.k}[${U(q.u)}] than [${U(q.w)}]` : q.t === "pairs" ? `how many pairs of ${d.k} ${s}[${U(q.u)};${U(q.w)}]${q.p == null ? "" : ` ${d.pair[q.p][1]}${d.pair[q.p][2] ?? ""} ${a(d.pair[q.p][0])}`}` : q.t === "without" ? `how many ${d.k}[${U(q.u)}] with no [${U(q.w)}] ${s} it` : q.t === "each" ? `in how many of the ${q.of.length} ${a(q.a)} lie ${q.has}${q.k} ${d.k}[${U(q.u)}]` : q.t === "different" ? `how many different ${a(q.a)} in ${d.k}[${U(q.u)}]` : q.t === "together" ? `${a(q.a)} together in ${d.k}[${U(q.u)}]` : q.t === "balance" ? `${q.amount ? `amount(${q.amount.join(",")}) of ` : ""}${a(q.a)} in ${d.k}[${U(q.u)}] less [${U(q.w)}]` : `longest run ${q.name} of ${d.k}[${U(q.u)}]`;
}
