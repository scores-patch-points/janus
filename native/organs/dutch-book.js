// janus/native/organs/dutch-book.js — COHERENCE of degrees of belief: are declared credences extendable to a probability on the worlds, and if not, the book
// of bets that loses in every world. EXACT rationals (./bayes.js), no model, no reader.
//
// Giver (priors/reasoning-taxonomy.json, row B3; a hashed SEP page, the headings verbatim):
//   sep:dutch-book «1.1 The Probability Axioms and the Dutch Book Theorem»  credences that violate the axioms admit a book that loses come what may
//   sep:dutch-book «1.3 The Converse Dutch Book Theorem»                    credences that satisfy them admit no such book
//
// The frame. n atoms give W = 2^n worlds (world w makes atom k true iff bit k of w is set). A proposition is a SET OF WORLDS, held as a bitmask over the
// W worlds (a Number; W <= 30). A credence is { prop, p } with p an exact fraction. A BET on A at price p with stake s (s may be negative: the agent sells)
// costs the agent s.p and pays s if A is true: in world w the agent nets s.(1_A(w) - p). A BOOK is a stake for each credence; it is a SURE LOSS when the
// agent's total net is < 0 in EVERY world.
//
// Two methods, one answer:
//   axioms(assign, W)   a credence on the FULL algebra (all 2^W propositions): P(everything) = 1, P(A) >= 0, P(A or B) = P(A) + P(B) for disjoint A, B.
//                       The Dutch book theorem says exactly these assignments are coherent.
//   coherence(creds, W) any PARTIAL assignment: an exact simplex (Bland's rule, no floats) on the LP
//                         max t  s.t.  for every world w: sum_i s_i (1_{A_i}(w) - p_i) + t <= 0,   sum_i |s_i| <= 1,   t <= 1.
//                       t* > 0: the s is a book losing at least t* in every world (scaled to integer stakes). t* = 0: the LP dual gives q >= 0 on the worlds
//                       with sum_w q_w 1_{A_i}(w) = p_i, a probability that extends the credences (de Finetti's alternative, Ville/Gordan): both are returned
//                       as certificates, and checkBook / checkExtension verify them world by world.
//
// WHAT THIS IS NOT. It does not say that a rational agent must be coherent (SEP §1.4 asks whether it can be rational to violate the axioms); it does not
// treat countable additivity (§3) or diachronic books (§4; conditionalization.js holds the norms over sequences). It reads no language: propositions are
// world sets a caller declares. It applies the arithmetic to credences a caller declares; where they come from is the caller's.
import { frac, add, mul, div, sub, eq, cmp, ZERO, ONE, show } from "./bayes.js";

export const worldsOf = (n) => { if (!(Number.isInteger(n) && n >= 0 && n <= 4)) throw new RangeError("dutch-book: 0..4 atoms (at most 16 worlds, a full algebra of 65536)"); return 1 << n; };
export const ALL = (W) => (W >= 31 ? (() => { throw new RangeError("dutch-book: at most 30 worlds"); })() : (2 ** W) - 1);
/** the proposition "atom k is true" on n atoms */
export const atom = (n, k) => { const W = worldsOf(n); let m = 0; for (let w = 0; w < W; w += 1) if ((w >> k) & 1) m |= 1 << w; return m; };
export const neg = (A, W) => ALL(W) & ~A;
export const meet = (A, B) => A & B;
export const join = (A, B) => A | B;
const holds = (A, w) => ((A >>> w) & 1) === 1;

/** the agent's net from a book in world w: sum_i s_i (1_{A_i}(w) - p_i) */
export function netIn(creds, stakes, w) { let t = ZERO; creds.forEach((c, i) => { t = add(t, mul(stakes[i], sub(holds(c.prop, w) ? ONE : ZERO, c.p))); }); return t; }
/** a book is a sure loss iff the net is < 0 in every world (each world evaluated) */
export function checkBook(creds, stakes, W) { const nets = []; for (let w = 0; w < W; w += 1) nets.push(netIn(creds, stakes, w)); return { sureLoss: nets.every((x) => cmp(x, ZERO) < 0), nets }; }
/** q is a probability on the worlds that gives every credence its value */
export function checkExtension(creds, q, W) {
  if (q.length !== W || q.some((x) => cmp(x, ZERO) < 0) || !eq(q.reduce(add, ZERO), ONE)) return false;
  return creds.every((c) => { let s = ZERO; for (let w = 0; w < W; w += 1) if (holds(c.prop, w)) s = add(s, q[w]); return eq(s, c.p); });
}

// ---- exact simplex: maximize c.x s.t. A x <= b, x >= 0, b >= 0 (the origin is feasible); Bland's rule, so it terminates ----
export function simplexMax(A, b, c) {
  const m = A.length, nv = c.length, cols = nv + m;
  const T = A.map((row, i) => [...row, ...Array.from({ length: m }, (_, j) => (i === j ? ONE : ZERO)), b[i]]);
  for (const x of b) if (cmp(x, ZERO) < 0) throw new RangeError("dutch-book: simplexMax needs b >= 0");
  const z = [...c.map((x) => sub(ZERO, x)), ...Array(m).fill(ZERO), ZERO];   // z-row: -c, objective value in the last cell
  const basis = Array.from({ length: m }, (_, i) => nv + i);
  for (let guard = 0; guard < 100000; guard += 1) {
    let e = -1; for (let j = 0; j < cols; j += 1) if (cmp(z[j], ZERO) < 0) { e = j; break; }
    if (e < 0) break;
    let r = -1, best = null;
    for (let i = 0; i < m; i += 1) if (cmp(T[i][e], ZERO) > 0) { const ratio = div(T[i][cols], T[i][e]); const k = best === null ? -1 : cmp(ratio, best); if (k < 0 || (k === 0 && basis[i] < basis[r])) { r = i; best = ratio; } }
    if (r < 0) throw new RangeError("dutch-book: unbounded LP");
    const pv = T[r][e]; T[r] = T[r].map((x) => div(x, pv));
    for (let i = 0; i < m; i += 1) if (i !== r && !eq(T[i][e], ZERO)) { const f = T[i][e]; T[i] = T[i].map((x, j) => sub(x, mul(f, T[r][j]))); }
    if (!eq(z[e], ZERO)) { const f = z[e]; for (let j = 0; j <= cols; j += 1) z[j] = sub(z[j], mul(f, T[r][j])); }
    basis[r] = e;
  }
  const x = Array(nv).fill(ZERO); basis.forEach((v, i) => { if (v < nv) x[v] = T[i][cols]; });
  return { value: z[cols], x, duals: z.slice(nv, nv + m) };
}

const lcmB = (a, b) => { const g = (x, y) => { while (y) [x, y] = [y, x % y]; return x; }; return (a / g(a, b)) * b; };

/**
 * coherence(creds, W): { coherent, extension? (a probability q on the W worlds), book? (integer stakes, one per credence), guaranteedLoss? (per world) }.
 * creds = [{ prop: bitmask over W worlds, p: fraction }]. Every certificate returned has been checked world by world before it is returned.
 */
export function coherence(creds, W) {
  if (!(Number.isInteger(W) && W >= 1 && W <= 30)) throw new RangeError("dutch-book: 1..30 worlds");
  const m = creds.length;
  if (m === 0) { const q = Array.from({ length: W }, (_, w) => (w === 0 ? ONE : ZERO)); return { coherent: true, extension: q }; }
  const M = creds.map((c) => Array.from({ length: W }, (_, w) => sub(holds(c.prop, w) ? ONE : ZERO, c.p)));
  const A = [], b = [];
  for (let w = 0; w < W; w += 1) { A.push([...M.map((row) => row[w]), ...M.map((row) => sub(ZERO, row[w])), ONE]); b.push(ZERO); }
  A.push([...Array(2 * m).fill(ONE), ZERO]); b.push(ONE);
  A.push([...Array(2 * m).fill(ZERO), ONE]); b.push(ONE);
  const c = [...Array(2 * m).fill(ZERO), ONE];
  const { value, x, duals } = simplexMax(A, b, c);
  if (cmp(value, ZERO) > 0) {
    const s = creds.map((_, i) => sub(x[i], x[m + i]));
    const L = s.reduce((acc, f) => lcmB(acc, f[1]), 1n), stakes = s.map((f) => frac(f[0] * (L / f[1])));
    const chk = checkBook(creds, stakes, W); if (!chk.sureLoss) throw new Error("dutch-book: internal: the LP book does not lose in every world");
    return { coherent: false, book: stakes, guaranteedLoss: chk.nets, margin: value };
  }
  const qraw = duals.slice(0, W), tot = qraw.reduce(add, ZERO);
  if (eq(tot, ZERO)) throw new Error("dutch-book: internal: a zero dual at t* = 0");
  const q = qraw.map((v) => div(v, tot));
  if (!checkExtension(creds, q, W)) throw new Error("dutch-book: internal: the LP dual is not an extension");
  return { coherent: true, extension: q };
}

/** a credence on the FULL algebra: assign is an array of 2^W fractions indexed by the proposition's bitmask. Returns the violated axioms (empty: coherent). */
export function axioms(assign, W) {
  const N = 2 ** W; if (assign.length !== N) throw new RangeError("dutch-book: axioms needs a value for every one of the 2^W propositions");
  const out = [];
  if (!eq(assign[N - 1], ONE)) out.push({ axiom: "normality", prop: N - 1, p: show(assign[N - 1]) });
  for (let A = 0; A < N; A += 1) if (cmp(assign[A], ZERO) < 0) out.push({ axiom: "nonnegativity", prop: A, p: show(assign[A]) });
  for (let A = 0; A < N; A += 1) for (let B = A; B < N; B += 1) if ((A & B) === 0 && !eq(assign[A | B], add(assign[A], assign[B]))) out.push({ axiom: "additivity", props: [A, B] });
  return out;
}
/** the full-algebra assignment generated by a probability q on the worlds */
export function algebraOf(q) { const W = q.length, N = 2 ** W, out = []; for (let A = 0; A < N; A += 1) { let s = ZERO; for (let w = 0; w < W; w += 1) if (holds(A, w)) s = add(s, q[w]); out.push(s); } return out; }
