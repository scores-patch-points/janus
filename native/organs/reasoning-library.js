// janus/native/organs/reasoning-library.js — THE LIBRARY: each question janus can answer without a model, with TWO independent methods that must give the same answer.
// Pure. Imports only janus's own pure reasoners; no reader, no model, no request.
//
// A HEAD is a question kind; a METHOD is one way to answer it. Methods of one head are alternatives for the SAME answer, so which one runs first can change the work spent
// and must never change the answer (the formicary law: a permutation, never a filter). That is checked at run time by `agree`, not assumed.
//   solveWith(head, methodId, problem, { budget })  one attempt: { resolved, work, answer }. An attempt whose declared cost exceeds the budget is NOT run: it spends the
//                                                   budget and resolves nothing, which is what a caller who gives up looks like.
//   agree(head, problem, { cap })                   every method whose cost is within `cap`, run, with whether their answers match.
// COST is a DECLARED MODEL (an operation count), not wall-clock, so it is the same on every machine. Each model says what it counts. The structural default order of a
// head's methods is ALPHABETICAL BY ID: a rule, not a tuned choice.
import { grounded } from "./formal-argumentation.js";
import { entails, valueName, atomsOf, leq as vleq, meet as vmeet } from "./many-valued.js";
import { posterior, frac, show as showFrac } from "./bayes.js";
import { expectedUtilities } from "./decision.js";
import { holds } from "./public-announcement.js";
import { proves } from "./proof-search.js";

const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
export const fsize = (f) => (f.atom !== undefined || f.p !== undefined ? 1 : f.not ? 1 + fsize(f.not) : f.and ? 1 + fsize(f.and[0]) + fsize(f.and[1]) : f.or ? 1 + fsize(f.or[0]) + fsize(f.or[1]) : f.K ? 1 + fsize(f.K[1]) : 1 + fsize(f.ann[0]) + fsize(f.ann[1]));
const annCount = (f) => (f.ann ? 1 + annCount(f.ann[0]) + annCount(f.ann[1]) : f.not ? annCount(f.not) : f.and ? annCount(f.and[0]) + annCount(f.and[1]) : f.K ? annCount(f.K[1]) : 0);
export const key = (answer) => JSON.stringify(answer);
export const sizeClass = (size) => Math.floor(Math.log2(size + 1)); // log-scale buckets: no tuned threshold

// ---------- grounded extension of an argumentation framework ----------
function groundedByEnumeration(af) { // the intersection of ALL complete extensions (Dung 1995), by enumerating every subset
  const args = af.args, n = args.length, ok = [];
  const attacked = (S, b) => af.attacks.some(([x, y]) => y === b && S.has(x));
  for (let m = 0; m < (1 << n); m += 1) {
    const S = new Set(args.filter((_, i) => (m >> i) & 1));
    if (af.attacks.some(([x, y]) => S.has(x) && S.has(y))) continue;
    const F = args.filter((a) => af.attacks.filter(([, y]) => y === a).every(([x]) => attacked(S, x)));
    if (F.length === S.size && F.every((a) => S.has(a))) ok.push(S);
  }
  return args.filter((a) => ok.every((S) => S.has(a))).sort();
}
// ---------- first-degree entailment ----------
function fdeByOrder(p) { // the Belnap lattice: A entails B iff the MEET of the premises is <= B under every valuation
  const atoms = [...new Set([...p.premises, p.conclusion].flatMap((f) => [...atomsOf(f)]))].sort(), V = ["T", "F", "B", "N"];
  for (let m = 0; m < 4 ** atoms.length; m += 1) {
    const v = {}; let x = m; for (const a of atoms) { v[a] = V[x % 4]; x = Math.floor(x / 4); }
    const meet = p.premises.map((f) => valueName(f, v)).reduce((acc, y) => vmeet(acc, y), "T");
    if (!vleq(meet, valueName(p.conclusion, v))) return false;
  }
  return true;
}
// ---------- Bayes' rule ----------
const fr = ([n, d]) => frac(n, d);
function posteriorByRatio({ prior, like, likeNot }) { try { return showFrac(posterior({ prior: fr(prior), likelihood: fr(like), likelihoodNot: fr(likeNot) })); } catch (e) { if (e instanceof RangeError) return "undefined"; throw e; } }
function posteriorByCounting({ prior: [a, b], like: [c, d], likeNot: [e, f] }) { // an explicit integer population, counted
  const N = BigInt(b) * BigInt(d) * BigInt(f), H = (N * BigInt(a)) / BigInt(b), nH = N - H, HE = (H * BigInt(c)) / BigInt(d), nHE = (nH * BigInt(e)) / BigInt(f);
  if (HE + nHE === 0n) return "undefined";
  const g = gcd(HE, HE + nHE) || 1n, n = HE / g, dd = (HE + nHE) / g; return dd === 1n ? String(n) : `${n}/${dd}`;
}
// ---------- expected-utility choice ----------
const lcm = (a, b) => (a / gcd(a, b)) * b;
function choiceByIntegers({ states, actions }) {
  let L = 1n; for (const s of states) L = lcm(L, s.p[1]); for (const a of actions) for (const s of states) L = lcm(L, a.u[s.id][1]);
  const eu = actions.map((a) => states.reduce((acc, s) => acc + s.p[0] * (L / s.p[1]) * (a.u[s.id][0] * (L / a.u[s.id][1])), 0n));
  const top = eu.reduce((x, y) => (y > x ? y : x)); return actions.filter((_, i) => eu[i] === top).map((a) => a.id);
}
// ---------- public announcement ----------
const implies = (a, b) => ({ not: { and: [a, { not: b }] } });
function reduceAnn(f) { // the reduction axioms: announcements translated away
  if (f.p !== undefined) return f; if (f.not) return { not: reduceAnn(f.not) }; if (f.and) return { and: [reduceAnn(f.and[0]), reduceAnn(f.and[1])] }; if (f.K) return { K: [f.K[0], reduceAnn(f.K[1])] };
  const [phi, psi] = f.ann, ph = reduceAnn(phi);
  if (psi.p !== undefined) return implies(ph, psi);
  if (psi.not) return implies(ph, { not: reduceAnn({ ann: [phi, psi.not] }) });
  if (psi.and) return { and: [reduceAnn({ ann: [phi, psi.and[0]] }), reduceAnn({ ann: [phi, psi.and[1]] })] };
  if (psi.K) return implies(ph, { K: [psi.K[0], reduceAnn({ ann: [phi, psi.K[1]] })] });
  return reduceAnn({ ann: [{ and: [phi, { ann: [phi, psi.ann[0]] }] }, psi.ann[1]] });
}
function plainEval(M, w, f) {
  if (f.p !== undefined) return (M.val[w] ?? []).includes(f.p); if (f.not) return !plainEval(M, w, f.not); if (f.and) return plainEval(M, w, f.and[0]) && plainEval(M, w, f.and[1]);
  if (f.K) return (M.acc[f.K[0]] ?? []).every(([x, y]) => x !== w || plainEval(M, y, f.K[1])); throw new Error("reasoning-library: an announcement reached the plain evaluator");
}
// ---------- does it follow, classically: resolution against every valuation ----------
/** a formula with "if" in it, written with not and or alone, as many-valued.js takes it */
export const plainOf = (f) => (f.imp ? { or: [{ not: plainOf(f.imp[0]) }, plainOf(f.imp[1])] } : f.not ? { not: plainOf(f.not) } : f.and ? { and: f.and.map(plainOf) } : f.or ? { or: f.or.map(plainOf) } : f);
const atomsIn = (p) => [...new Set([...p.premises, p.conclusion].map(plainOf).flatMap((f) => [...atomsOf(f)]))].length;
/** The library. `cost` counts what its `says` says; `size` is the quantity the log-scale class buckets. */
export const HEADS = Object.freeze({
  grounded: { rows: ["E1"], size: (p) => p.af.args.length, methods: [
    { id: "complete-enumeration", says: "every subset times (arguments + attacks + 1)", cost: (p) => 2 ** p.af.args.length * (p.af.args.length + p.af.attacks.length + 1), run: (p) => groundedByEnumeration(p.af) },
    { id: "fixpoint", says: "(arguments + 1) rounds times (arguments + attacks + 1)", cost: (p) => (p.af.args.length + 1) * (p.af.args.length + p.af.attacks.length + 1), run: (p) => grounded(p.af) },
  ], example: { problem: { af: { args: ["d1", "j2", "j3"], attacks: [["j2", "d1"], ["j3", "j2"]] } }, answer: ["d1", "j3"] } },
  "entails-fde": { rows: ["P1", "P2"], size: (p) => new Set([...p.premises, p.conclusion].flatMap((f) => [...atomsOf(f)])).size, methods: [
    { id: "designation", says: "4^atoms valuations times total formula size", cost: (p) => 4 ** [...new Set([...p.premises, p.conclusion].flatMap((f) => [...atomsOf(f)]))].length * (p.premises.reduce((s, f) => s + fsize(f), 0) + fsize(p.conclusion)), run: (p) => entails("FDE", p.premises, p.conclusion).valid },
    { id: "lattice-order", says: "4^atoms valuations times total formula size", cost: (p) => 4 ** [...new Set([...p.premises, p.conclusion].flatMap((f) => [...atomsOf(f)]))].length * (p.premises.reduce((s, f) => s + fsize(f), 0) + fsize(p.conclusion)), run: (p) => fdeByOrder(p) },
  ], example: { problem: { premises: [{ and: [{ atom: "p" }, { not: { atom: "p" } }] }], conclusion: { atom: "q" } }, answer: false } },
  posterior: { rows: ["I1"], size: (p) => Number(BigInt(p.prior[1]) * BigInt(p.like[1]) * BigInt(p.likeNot[1])), methods: [
    { id: "counting", says: "the size of the explicit population (the product of the three denominators)", cost: (p) => Number(BigInt(p.prior[1]) * BigInt(p.like[1]) * BigInt(p.likeNot[1])), run: (p) => posteriorByCounting(p) },
    { id: "ratio", says: "a constant: eight exact fraction operations", cost: () => 8, run: (p) => posteriorByRatio(p) },
  ], example: { problem: { prior: [1, 2], like: [3, 4], likeNot: [1, 4] }, answer: "3/4" } },
  deduction: { rows: ["X2"], size: atomsIn, methods: [
    { id: "resolution", says: "a declared stand-in: total formula size squared", cost: (p) => (p.premises.reduce((s, f) => s + fsize(plainOf(f)), 0) + fsize(plainOf(p.conclusion))) ** 2, run: (p) => proves(p.premises, p.conclusion).unsat === true },
    { id: "valuations", says: "2^atoms valuations times total formula size", cost: (p) => 2 ** atomsIn(p) * (p.premises.reduce((s, f) => s + fsize(plainOf(f)), 0) + fsize(plainOf(p.conclusion))), run: (p) => entails("classical", p.premises.map(plainOf), plainOf(p.conclusion)).valid },
  ], example: { problem: { premises: [{ atom: "p" }, { imp: [{ atom: "p" }, { atom: "q" }] }], conclusion: { atom: "q" } }, answer: true } },
  "eu-maximal": { rows: ["T1"], size: (p) => p.states.length * p.actions.length, methods: [
    { id: "fractions", says: "three operations per (action, state) pair", cost: (p) => 3 * p.states.length * p.actions.length, run: (p) => expectedUtilities(p).maximal },
    { id: "integer-scaled", says: "three operations per pair plus one pass for the common denominator", cost: (p) => 3 * p.states.length * p.actions.length + p.states.length, run: (p) => choiceByIntegers(p) },
  ], example: { problem: { states: [{ id: "s", p: frac(1) }], actions: [{ id: "a", u: { s: frac(2) } }, { id: "b", u: { s: frac(1) } }] }, answer: ["a"] } },
  announce: { rows: ["E2"], size: (p) => fsize(p.f), methods: [
    { id: "reduction", says: "the size of the formula after every announcement is translated away, times worlds", cost: (p) => fsize(reduceAnn(p.f)) * p.M.worlds.length, run: (p) => plainEval(p.M, p.w, reduceAnn(p.f)) },
    { id: "restriction", says: "formula size times worlds times (1 + 2 per announcement)", cost: (p) => fsize(p.f) * p.M.worlds.length * (1 + 2 * annCount(p.f)), run: (p) => holds(p.M, p.w, p.f) },
  ], example: { problem: { M: { worlds: ["w1", "w2"], val: { w1: ["p"], w2: [] }, acc: { a: [["w1", "w1"], ["w1", "w2"], ["w2", "w1"], ["w2", "w2"]] } }, w: "w1", f: { ann: [{ p: "p" }, { K: ["a", { p: "p" }] }] } }, answer: true } },
});
export const headIds = () => Object.keys(HEADS);
export const methodIds = (head) => HEADS[head].methods.map((m) => m.id); // already in the structural default (alphabetical) order
/** The class a problem belongs to: its head and a log-scale bucket of its size. */
export const classOf = (head, problem) => `${head}/b${sizeClass(HEADS[head].size(problem))}`;

export function solveWith(head, methodId, problem, { budget }) {
  if (!Number.isFinite(budget) || budget <= 0) throw new TypeError("reasoning-library: budget is declared, a positive number of work units");
  const h = HEADS[head]; if (!h) throw new TypeError("reasoning-library: no head " + head);
  const m = h.methods.find((x) => x.id === methodId); if (!m) throw new TypeError(`reasoning-library: head ${head} has no method ${methodId}`);
  const cost = m.cost(problem);
  if (cost > budget) return { resolved: false, work: budget, cost, answer: undefined };
  return { resolved: true, work: cost, cost, answer: m.run(problem) };
}
/** Every method within `cap`, actually run; do their answers match? */
export function agree(head, problem, { cap = Infinity } = {}) {
  const res = HEADS[head].methods.filter((m) => m.cost(problem) <= cap).map((m) => ({ method: m.id, cost: m.cost(problem), answer: m.run(problem) }));
  return { agree: res.every((r) => key(r.answer) === key(res[0].answer)), results: res };
}
/** The catalogue, joined to the taxonomy's rows by id (the taxonomy is passed in: this file reads no file). */
export function catalog(taxonomy = null) {
  return headIds().map((id) => ({ head: id, rows: HEADS[id].rows, methods: methodIds(id), example: HEADS[id].example,
    rowNames: taxonomy ? HEADS[id].rows.map((r) => taxonomy.rows.find((x) => x.id === r)?.name ?? null) : undefined,
    rowStatus: taxonomy ? HEADS[id].rows.map((r) => taxonomy.rows.find((x) => x.id === r)?.status ?? null) : undefined }));
}
