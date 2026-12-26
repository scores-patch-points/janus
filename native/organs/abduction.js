// janus/native/organs/abduction.js — ABDUCTION in two faces, no reader, no model; imports only ./bayes.js.
//   A1  the missing premise: over propositional Horn rules, every SUBSET-MINIMAL set E of abducible atoms such that facts + E + rules entail the observation
//       and violate no declared integrity constraint (what would license this conclusion).
//   A2  the best explanation against Bayesian confirmation: the same exclusive, exhaustive hypotheses ranked by a declared explanatory score (the likelihood
//       P(E|H) by default, or a score the caller declares, e.g. simplicity) and by the posterior P(H|E), in exact rationals; where the two choices part.
//
// Givers (priors/reasoning-taxonomy.json; the SEP entry id and the heading verbatim):
//   sep:abduction «1.1 Deduction, induction, abduction»   abduction as the inference that supplies a premise from which the observation would follow
//   sep:abduction «2. Explicating Abduction»               the explanation must be adequate (it entails the observation) and is chosen among rivals
//   sep:abduction «4. Abduction versus Bayesian Confirmation Theory»  whether IBE is a heuristic for, a rival to, or at odds with Bayesian updating
//
// Method (A1): ATMS-style label propagation (de Kleer's assumption-based truth maintenance, recalled, not read): each atom's LABEL is the antichain of minimal
// abducible sets that derive it, computed to a least fixpoint (so cyclic rules terminate); an observation's candidates are the minimal unions of one label set
// per observed atom; the NOGOODS are the same product over each integrity constraint, and a candidate containing a nogood is dropped. Because Horn closure is
// monotone, "minimal among consistent explanations" equals "minimal explanation that is consistent", so this order is exact. The test's gold is brute force
// over every subset of the abducibles with forward chaining.
//
// WHAT THIS IS NOT. It does not read prose: atoms, rules and constraints are structured objects a caller declares. A1 returns every minimal licence and
// never picks one (choosing is A2's question, and it is the caller's). A2 is not a calibration claim: priors, likelihoods and scores are the caller's,
// exactly as bayes.js says of itself; it shows what follows from them, and that IBE's choice and the posterior's can differ (the base rate), not which is
// right. Peirce's and Lipton's views are RECEIVED through the SEP headings above, not adjudicated here.
import { frac, add, mul, div, cmp, eq, ZERO, ONE } from "./bayes.js";

// ---- sets of atoms as sorted unique arrays ----
import { standings } from "./action-logic.js"; import { measure, holds } from "./generalized-quantifiers.js"; import { rng } from "./nondeductive-math.js";
const uniqSorted = (xs) => [...new Set(xs)].sort();
const union = (a, b) => uniqSorted([...a, ...b]);
const subsetOf = (a, b) => { const B = new Set(b); return a.every((x) => B.has(x)); };
const keyOf = (s) => s.join("\u0001");
/** the minimal sets of a family (an antichain), canonically ordered */
export function minimize(family) {
  const seen = new Map(); for (const s of family) { const t = uniqSorted(s); seen.set(keyOf(t), t); }
  const all = [...seen.values()].sort((x, y) => x.length - y.length || (keyOf(x) < keyOf(y) ? -1 : keyOf(x) > keyOf(y) ? 1 : 0)), kept = [];
  for (const s of all) if (!kept.some((k) => subsetOf(k, s))) kept.push(s);
  return kept;
}
const labelKey = (L) => L.length + ":" + L.map(keyOf).join("\u0002");   // the count first: the empty label and the label holding only the empty set differ
/** the minimal unions taking one set from each family (the cross product of labels) */
function product(families) {
  let acc = [[]];
  for (const F of families) { const next = []; for (const a of acc) for (const b of F) next.push(union(a, b)); acc = minimize(next); if (acc.length === 0) return []; }
  return acc;
}

function check({ rules = [], facts = [], abducibles = [], constraints = [] }) {
  const isAtom = (a) => typeof a === "string" && a.length > 0;
  for (const r of rules) if (!r || !isAtom(r.head) || !Array.isArray(r.body) || !r.body.every(isAtom)) throw new TypeError("abduction: a rule is { head: atom, body: [atom...] }");
  for (const xs of [facts, abducibles]) if (!Array.isArray(xs) || !xs.every(isAtom)) throw new TypeError("abduction: facts and abducibles are arrays of atoms");
  for (const c of constraints) if (!Array.isArray(c) || c.length === 0 || !c.every(isAtom)) throw new TypeError("abduction: an integrity constraint is a non-empty array of atoms that may not all hold");
  return { rules, facts, abducibles, constraints };
}

/** forward chaining: the least model of facts + extra under the rules */
export function closure(theory, extra = []) {
  const { rules, facts } = check(theory), have = new Set([...facts, ...extra]);
  let grew = true; while (grew) { grew = false; for (const r of rules) if (!have.has(r.head) && r.body.every((b) => have.has(b))) { have.add(r.head); grew = true; } }
  return have;
}

/** each atom's label: the minimal abducible sets that derive it with the facts (least fixpoint) */
export function labels(theory) {
  const { rules, facts, abducibles, constraints } = check(theory), lab = new Map();
  const atoms = uniqSorted([...facts, ...abducibles, ...rules.flatMap((r) => [r.head, ...r.body]), ...constraints.flat()]);
  for (const a of atoms) lab.set(a, []);
  for (const h of abducibles) lab.set(h, [[h]]);
  for (const f of facts) lab.set(f, [[]]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const r of rules) {
      const got = product(r.body.map((b) => lab.get(b))); if (got.length === 0) continue;
      const merged = minimize([...lab.get(r.head), ...got]);
      if (labelKey(merged) !== labelKey(lab.get(r.head))) { lab.set(r.head, merged); changed = true; }
    }
  }
  return lab;
}

/**
 * explain(theory, observation) -> { explanations, nogoods, alreadyEntailed, inconsistentFacts }
 * theory = { rules, facts, abducibles, constraints }; observation = an atom or an array of atoms (a conjunction).
 * explanations: every subset-minimal set of abducibles that, with the facts, entails every observed atom and contains no nogood. [[]] means the facts already do.
 */
export function explain(theory, observation) {
  const obs = uniqSorted(Array.isArray(observation) ? observation : [observation]);
  if (obs.length === 0 || !obs.every((a) => typeof a === "string" && a.length)) throw new TypeError("abduction: an observation is an atom or a non-empty array of atoms");
  const t = check(theory), lab = labels(t), get = (a) => lab.get(a) ?? [];
  const nogoods = minimize(t.constraints.flatMap((c) => product(c.map(get))));
  const candidates = product(obs.map(get));
  const explanations = candidates.filter((E) => !nogoods.some((n) => subsetOf(n, E)));
  return { explanations, nogoods, alreadyEntailed: explanations.length === 1 && explanations[0].length === 0, inconsistentFacts: nogoods.some((n) => n.length === 0) };
}
/** A1 by its row's name: the premises (from the abducibles) whose addition would license the conclusion */
export const missingPremises = explain;

// =================================================================================== A2: IBE against the posterior
const isProb = (x) => Array.isArray(x) && x.length === 2 && typeof x[0] === "bigint" && cmp(x, ZERO) >= 0 && cmp(x, ONE) <= 0;
const argmaxIds = (rows, val) => { let best = null, ids = []; for (const r of rows) { const v = val(r), c = best === null ? 1 : cmp(v, best); if (c > 0) { best = v; ids = [r.id]; } else if (c === 0) ids.push(r.id); } return ids; };
const rankIds = (rows, val) => [...rows].sort((a, b) => cmp(val(b), val(a)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).map((r) => r.id);

/**
 * ibeVersusBayes(hypotheses, { by }) -> { posterior, ibe, bayes, agree, overlap, rankIBE, rankBayes }
 * hypotheses: [{ id, prior, likelihood, score? }], mutually exclusive and exhaustive (the priors sum to exactly 1, else refused). by: "likelihood" (default:
 * P(E|H) as the explanatory score) or "score" (a declared fraction per hypothesis). ibe and bayes are the SETS of top ids (ties kept); agree when the sets
 * are equal; overlap when they share an id. A zero total P(E) is refused: there is nothing to condition on.
 */
export function ibeVersusBayes(hypotheses, { by = "likelihood" } = {}) {
  if (!Array.isArray(hypotheses) || hypotheses.length === 0) throw new TypeError("abduction: hypotheses is a non-empty array");
  const ids = new Set(); for (const h of hypotheses) { if (ids.has(h.id)) throw new TypeError("abduction: hypothesis ids are unique"); ids.add(h.id); if (!isProb(h.prior) || !isProb(h.likelihood)) throw new RangeError("abduction: prior and likelihood are probabilities in [0, 1]"); if (by === "score" && !(Array.isArray(h.score) && typeof h.score[0] === "bigint")) throw new TypeError("abduction: by score needs a declared fraction score on every hypothesis"); }
  if (by !== "likelihood" && by !== "score") throw new TypeError("abduction: by is likelihood or score");
  const total = hypotheses.reduce((s, h) => add(s, h.prior), ZERO); if (!eq(total, ONE)) throw new RangeError("abduction: the priors of exclusive, exhaustive hypotheses sum to 1");
  const pE = hypotheses.reduce((s, h) => add(s, mul(h.prior, h.likelihood)), ZERO); if (eq(pE, ZERO)) throw new RangeError("abduction: P(E) is zero, so no posterior is defined");
  const posterior = Object.fromEntries(hypotheses.map((h) => [h.id, div(mul(h.prior, h.likelihood), pE)]));
  const sc = (h) => (by === "score" ? h.score : h.likelihood), po = (h) => posterior[h.id];
  const ibe = argmaxIds(hypotheses, sc), bayes = argmaxIds(hypotheses, po);
  const agree = ibe.length === bayes.length && ibe.every((x) => bayes.includes(x)), overlap = ibe.some((x) => bayes.includes(x));
  return { posterior, pE, ibe, bayes, agree, overlap, rankIBE: rankIds(hypotheses, sc), rankBayes: rankIds(hypotheses, po), by };
}
/** a declared simplicity score for an abductive explanation: 1 / (1 + |E|) (fewer assumed premises scores higher). A dial, not a measured virtue. */
export const simplicity = (E) => frac(1, 1 + E.length);

// ═══ RULES OF A THING NOBODY EXPLAINED: every rule that could be thought of, counted and priced; those that fit; what they are worth against luck. PURE, seeded; nothing is chosen
// The licence here is a RULE that accounts for every result met. explain() above was tried for it and ran out of time on 50 of 64 worlds (ONE-REASONER.md J4); no organ listed or priced rules (J7).
export const LIMIT = 200000; // rules of one part; past it the dearest class is left out and named, never cut in silence
const pairsOf = (xs, f) => { const o = []; for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) if (f(xs[i], xs[j])) o.push([xs[i], xs[j]]); return o; };
/** gives each domain its tests, standings and comparisons, and lists the quantities by class */
export function quantitiesOf(F, doms, { amounts = true } = {}) {
  const Q = []; doms.forEach((d, dom) => {
    d.tests = []; d.attrs.forEach((x, a) => { for (const v of x.vals) if (!(x.time && v > 1)) d.tests.push([a, "=", v]); if (!x.time && x.vals.length > 2) for (const v of x.vals) { if (!x.num) d.tests.push([a, "≠", v]); else if (v !== x.vals[0]) { d.tests.push([a, "≥", v]); } if (x.num && v !== x.vals.at(-1) && v !== x.vals[0]) d.tests.push([a, "≤", v]); } });
    d.stand = standings(F, d); d.pair = []; d.attrs.forEach((x, a) => { if (!x.cmp) return; d.pair.push([a, "same"], [a, "not"]); if (x.num) { d.pair.push([a, "less"], [a, "more"]); for (let k = -3; k <= 3; k++) if (k && x.vals.length > 2) d.pair.push([a, "gap", k]); } });
    const T = d.tests.map((_, i) => i), at = (i) => d.tests[i], eq = T.filter((i) => at(i)[1] === "="), put = (cls, q) => Q.push({ dom, cls, ...q }), two = pairsOf(T, (i, j) => at(i)[0] !== at(j)[0]);
    for (const u of T) put("count1", { t: "count", u: [u] }); put("count1", { t: "count", u: [] }); for (const p of two) put("count2", { t: "count", u: p });
    for (const [u, w] of pairsOf(eq, (i, j) => at(i)[0] === at(j)[0])) { put("gap1", { t: "gap", u: [u], w: [w] }); for (const z of eq) if (at(z)[0] !== at(u)[0]) put("gap2", { t: "gap", u: [u, z], w: [w, z] }); }
    const few = T.filter((i) => at(i)[1] === "=" || at(i)[1] === "≠");
    if (d.k !== "steps" || d.timed) d.stand.forEach((s, si) => {
      d.pair.forEach((p, pi) => { if (p[1] === "gap" && !s.dir) return; if ((p[1] === "less" || p[1] === "more") && s.k === "both" && !d.placed && !d.timed) return; put("pairs1", { t: "pairs", s: si, p: pi, u: [], w: [] }); for (const u of few) { if (d.attrs[at(u)[0]].time) continue; put("pairs2", { t: "pairs", s: si, p: pi, u: [u], w: [] }); if (s.dir) put("pairs2", { t: "pairs", s: si, p: pi, u: [], w: [u] }); else put("pairs2", { t: "pairs", s: si, p: pi, u: [u], w: [u] }); } });
      const m = eq.filter((i) => d.attrs[at(i)[0]].cmp || /^(from|to)\d|toHolds/.test(d.attrs[at(i)[0]].k)); // regex-ok: an attribute's own id, not language
      if (s.k !== "both") for (const u of m) for (const w of m) { if (!s.dir && u > w) continue; put("marked", { t: "pairs", s: si, p: null, u: [u], w: [w], ...(!s.dir && u !== w ? { either: true } : {}) }); if (u !== w && (s.k === "after" || s.k === "ahead" || s.k === "then" || s.k === "next")) put("without", { t: "without", s: si, u: [u], w: [w] }); } });
    d.attrs.forEach((x, a) => { if (x.time) return; if (x.vals.length > 1 && d.k !== "steps") for (const u of [[], ...eq.filter((i) => at(i)[0] !== a).map((i) => [i])]) put("different", { t: "different", a, u }); if (x.num && x.cmp) { for (const u of [[], ...eq.filter((i) => at(i)[0] !== a).map((i) => [i])]) put("together", { t: "together", a, u }); for (const [u, w] of pairsOf(eq, (i, j) => at(i)[0] === at(j)[0] && at(i)[0] !== a)) put("gap1", { t: "balance", a, u: [u], w: [w] }); }
      if (amounts && !x.num && x.cmp && x.vals.length > 2 && x.vals.length < 6 && d.placed) { const cls = d.attrs.map((y, b) => [y, b]).filter(([y]) => y.place).flatMap(([, b]) => pairsOf(eq.filter((i) => at(i)[0] === b), () => true)); if (!cls.length || d.k !== "things") return; // an amount nobody showed: 0 to 3 for each value, the least 0 or 1, not all alike
        const N = x.vals.length; for (let c = 0; c < 4 ** N; c++) { const w = Array.from({ length: N }, (_, i) => Math.floor(c / 4 ** i) % 4), lo = Math.min(...w); if (lo > 1 || w.every((v) => v === w[0])) continue; for (const [u, z] of cls) put("amount", { t: "balance", a, amount: w, u: [u], w: [z] }); } } });
    if (d.k !== "steps") d.attrs.forEach((x, a) => { if (x.time || (!x.place && !x.cmp) || x.vals.length < 2) return; for (const u of [[], ...eq.filter((i) => at(i)[0] !== a && !d.attrs[at(i)[0]].time).map((i) => [i])]) for (const [has, k] of [["=", 1], ["=", 2], ["=", 3], ["≥", 1], ["≥", 2], ["≤", 1], ["≤", 2]]) put("each", { t: "each", a, of: x.vals, u, has, k }); });
    if (d.placed || d.timed) { const line = F.dirs.map((_, i) => F.dirs.map((__, j) => (i === j ? 1 : 0))), diag = F.D === 2 ? [[1, 1], [1, -1]] : [], ways = d.timed ? [["turn", "turn"]] : [...(F.D > 1 ? line.map((v, i) => [`along${i}`, [v]]) : []), ["straight", line], ...(F.D === 2 ? [["corner", diag], ["any", [...line, ...diag]]] : [])]; for (const [name, dd] of ways) for (const u of few) put("run", { t: "run", name, d: dd, u: [u] }); } });
  return Q;
}
/**
 * spaceOf(F, doms, inputs, { habits }) → { Q, V, atoms: { q, op, n }, w: Float64Array of shares, tally }
 * inputs: cases without results. A quantity that is the same in every one tells nothing apart and is left out (counted in the tally). habits: { class: how many held rules used it }.
 */
export function spaceOf(F, doms, inputs, { read, habits = null, amounts = true, numbers = "counted", limit = LIMIT } = {}) {
  let Q = quantitiesOf(F, doms, { amounts }); const offered = Q.length, tabs = inputs.map(read); const kept = [];
  for (const q of Q) { const vs = tabs.map((t) => measure(F, q, t)), got = [...new Set(vs.filter((v) => v !== null))].sort((a, b) => a - b); if (got.length > 1) kept.push([q, vs, got]); }
  const make = (list) => { const n = new Map(), A = []; for (const [q] of list) { const k = `${q.dom}|${q.cls}`; n.set(k, (n.get(k) ?? 0) + 1); } const cls = [...n.keys()], h = (k) => (habits?.[k.split("|")[1]] ?? 0) + 0.5, all = cls.reduce((s, k) => s + h(k), 0);
    list.forEach(([q, , got], i) => { const k = `${q.dom}|${q.cls}`, ops = []; if (q.t === "gap" || q.t === "balance") ops.push(["≥", 1], ["=", 0], ["≤", -1], ["≥", 0], ["≤", 0]); else for (const v of got) { ops.push(["=", v]); if (v !== got[0] && v !== got.at(-1)) ops.push(["≥", v], ["≤", v]); }
      const u = ops.map(([, v]) => { if (numbers === "flat" || q.t === "gap" || q.t === "balance") return 1; const j = got.indexOf(v), r = Math.min(j, got.length - 1 - j); return 1 / (r + 1) / (r + 2) / (r ? 3 : 1); }), sum = u.reduce((x, y) => x + y, 0); // a number costs what it takes to count to it from the nearer end of those met: none and all are short to say, seventeen is long
      ops.forEach(([op, v], j) => A.push({ q: i, op, n: v, w: (h(k) / all / n.get(k)) * (u[j] / sum) })); }); return A; };
  let list = kept, A = make(list); const left = []; while (A.length > limit) { const c = new Map(); for (const [q] of list) c.set(q.cls, (c.get(q.cls) ?? 0) + 1); const big = [...c].sort((a, b) => b[1] - a[1])[0][0]; left.push(big); list = list.filter(([q]) => q.cls !== big); A = make(list); }
  return { Q: list.map((x) => x[0]), V: list.map((x) => x[1]), atoms: A, tally: { quantities_offered: offered, tell_nothing: offered - kept.length, quantities: list.length, rules_of_one_part: A.length, share_sum: +A.reduce((s, a) => s + a.w, 0).toFixed(9), left_out: left } };
}

export const lg = Math.log2, lfact = (n) => { let s = 0; for (let i = 2; i <= n; i++) s += lg(i); return s; }, H = (p) => (p <= 0 || p >= 1 ? 0 : -p * lg(p) - (1 - p) * lg(1 - p));
/** the bits luck would need: shown results dealt among their cases, and tries as one fixed chance each */
export function luckBits(shown, tried) { const of = (xs) => { const m = new Map(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return [...m.values()]; }; const n = tried.length; return lfact(shown.length) - of(shown).reduce((s, k) => s + lfact(k), 0) + of(tried).reduce((s, k) => s - k * lg(k / n), 0); }

// —— rules for a yes or no about a whole case ——
const W32 = 32;
function signatures(S, rows) { // for every rule of one part, which of the rows it is true of
  const n = rows.length, w = Math.max(1, Math.ceil(n / W32)), G = new Map(); const vals = S.V;
  S.atoms.forEach((a, i) => { const v = vals[a.q], s = new Array(w).fill(0); for (let r = 0; r < n; r++) if (holds(a, v[rows[r]])) s[r >> 5] |= 1 << (r & 31); const k = s.join(); let g = G.get(k); if (!g) G.set(k, (g = { s, w: 0, m: [] })); g.w += a.w; g.m.push(i); }); return [...G.values()].sort((a, b) => b.w - a.w || a.m[0] - b.m[0]); }
const bitsOf = (ys) => { const w = Math.max(1, Math.ceil(ys.length / W32)), s = new Array(w).fill(0); ys.forEach((y, r) => { if (y) s[r >> 5] |= 1 << (r & 31); }); return s; };
export const KEEP = 6000;
/** fitting(S, rows, ys) → { hyps: [{ not, gs, w }], total, left_out } : rules of one, two and three parts, said or denied, that agree with every row */
export function fitting(S, rows, ys) {
  const G = signatures(S, rows), full = bitsOf(ys.map(() => 1)), hyps = []; let total = 0; const w = full.length, add = (h) => { total += h.w; hyps.push(h); };
  for (const not of [false, true]) { const P = bitsOf(ys.map((y) => (not ? !y : y))), N = P.map((x, i) => ~x & full[i]), C = G.filter((g) => P.every((p, i) => (p & ~g.s[i]) === 0)).slice(0, 5000), left = C.map((g) => g.s.map((x, i) => x & N[i])); let any = false;
    const n = C.length, L = left.map((l) => Int32Array.from(l)), zero = L.map((l) => l.every((x) => !x));
    for (let i = 0; i < n; i++) { if (zero[i]) { any = true; add({ not, gs: [C[i]], w: C[i].w / 4 }); }
      const a = L[i], wi = C[i].w; for (let j = i; j < n; j++) { const b = L[j]; let ok = true; for (let k = 0; k < w; k++) if (a[k] & b[k]) { ok = false; break; } if (ok) { any = true; add({ not, gs: i === j ? [C[i]] : [C[i], C[j]], w: (wi * C[j].w * (i === j ? 1 : 2)) / 8 }); } } if (hyps.length > 400000) { hyps.sort((x, y) => y.w - x.w); hyps.length = 50000; } }
    if (!any && !not) { const m = Math.min(n, 260); for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) { let r = false; const u = new Int32Array(w); for (let k = 0; k < w; k++) { u[k] = L[i][k] & L[j][k]; if (u[k]) r = true; } if (!r) continue; for (let l = j + 1; l < m; l++) { let ok = true; for (let k = 0; k < w; k++) if (u[k] & L[l][k]) { ok = false; break; } if (ok) add({ not, gs: [C[i], C[j], C[l]], w: (6 * C[i].w * C[j].w * C[l].w) / 16 }); } } } }
  hyps.sort((a, b) => b.w - a.w); const kept = hyps.slice(0, KEEP), sum = kept.reduce((s, h) => s + h.w, 0); return { hyps: kept, total, left_out: total ? 1 - sum / total : 0 };
}
/** several results of which one always comes: one quantity that settles them all, a number or a side of a number for each. The quantity is paid for once, each result's number on top */
export function together(S, rows, ys, values) {
  const by = S.Q.map(() => []); S.atoms.forEach((a, i) => by[a.q].push(i)); const fits = values.map(() => ({ hyps: [], total: 0, left_out: 0 })); let total = 0;
  by.forEach((A, q) => { const V = S.V[q], share = A.reduce((s, i) => s + S.atoms[i].w, 0), own = values.map((v) => A.filter((i) => rows.every((r, k) => holds(S.atoms[i], V[r]) === (ys[k] === v)))); if (own.some((m) => !m.length)) return;
    const g = own.map((m) => ({ m, w: m.reduce((s, i) => s + S.atoms[i].w, 0) })), w = g.reduce((s, x) => s * (x.w / share), share); total += w; g.forEach((x, k) => { fits[k].hyps.push({ not: false, gs: [x], w }); fits[k].total += w; }); });
  if (!total) return null; for (const f of fits) { f.hyps.sort((a, b) => b.w - a.w || a.gs[0].m[0] - b.gs[0].m[0]); const kept = f.hyps.slice(0, KEEP); f.left_out = 1 - kept.reduce((s, h) => s + h.w, 0) / total; f.hyps = kept; } return { fits, total };
}
/** the share of fitting rules that say yes of a new case, given a reader of quantities for that case */
export function sayer(S, fit) {
  const groups = [...new Set(fit.hyps.flatMap((h) => h.gs))], qs = [...new Set(groups.flatMap((g) => g.m.map((i) => S.atoms[i].q)))], all = fit.hyps.reduce((s, h) => s + h.w, 0);
  return { qs, share: (value) => { const f = new Map(); for (const g of groups) { let y = 0; for (const i of g.m) { const a = S.atoms[i]; if (holds(a, value(a.q))) y += a.w; } f.set(g, Math.min(1, y / g.w)); } let s = 0; for (const h of fit.hyps) { let p = 1; for (const g of h.gs) p *= f.get(g); s += h.w * (h.not ? 1 - p : p); } return all ? s / all : null; } };
}

// —— where only one result was ever shown: what never happens in it ——
/** strict(...) → slots: rules true of every shown case, each weighed by how seldom a dealt arrangement that keeps the earlier ones has it */
export function strictSlots(ctx, S, goods, ns, seed, { deals = 255, most = 4, line = 5.6 } = {}) {
  const { F, maker, read } = ctx, taken = [], slots = []; let cand = S.atoms.map((_, i) => i).filter((i) => goods.every((r) => holds(S.atoms[i], S.V[S.atoms[i].q][r]))); const inputs = goods.filter((r) => r < ns).map((r) => ctx.inputs[r]); /* her own tries only strike rules out here: they were not drawn as the shown ones were */ if (!inputs.length) return { slots, taken };
  const keeps = (c) => { if (!taken.length) return true; const t = read(c); return taken.every((i) => holds(S.atoms[i], measure(F, S.Q[S.atoms[i].q], t))); };
  for (let level = 0; level < most; level++) {
    const r = rng(`${seed}|strict|${level}`), bits = new Float64Array(cand.length), qs = [...new Set(cand.map((i) => S.atoms[i].q))], per = Math.max(15, Math.floor((level ? deals * 2 : deals * 4) / inputs.length)); let moved = 0;
    for (const c0 of inputs) { const hit = new Int32Array(cand.length); let start = c0;
      const swaps = (c, n) => { for (let k = 0; k < n; k++) { const d = maker.clone(c); if (d.steps) { const e = maker.deal(d, r); if (keeps(e)) { c = e; moved++; } } else { const a = r.int(d.things.length), b = r.int(d.things.length); [d.things[a].marks, d.things[b].marks] = [d.things[b].marks, d.things[a].marks]; if (a !== b && keeps(d)) { c = d; moved++; } } } return c; };
      if (level) start = swaps(c0, 40); // back from the real case to a hidden start, then every deal forward from it: the real case is then one of them and the chance is exact
      for (let k = 0; k < per; k++) { const c = level ? swaps(start, 40) : maker.deal(c0, r), t = read(c), v = new Map(); for (const q of qs) v.set(q, measure(F, S.Q[q], t)); cand.forEach((i, j) => { if (holds(S.atoms[i], v.get(S.atoms[i].q))) hit[j]++; }); }
      cand.forEach((_, j) => { bits[j] += lg((per + 1) / (hit[j] + 1)); }); }
    if (level && !moved) break;
    const over = cand.map((i, j) => [i, bits[j] + lg(S.atoms[i].w), bits[j]]).sort((a, b) => b[1] - a[1] || a[0] - b[0]); if (!over.length) break;
    const worth = lg(over.reduce((s, x) => s + 2 ** x[1], 0)); if (worth < line) break; slots.push({ worth, bits: over[0][2], atoms: over.filter((x) => x[1] > over[0][1] - 10).slice(0, 40).map((x) => ({ i: x[0], over: x[1] })) }); taken.push(over[0][0]);
    cand = over.filter((x) => x[2] > 0 || level === 0).slice(0, 6000).map((x) => x[0]).filter((i) => !taken.includes(i)); }
  return { slots, taken };
}
/** rules made of one from each slot, that also refuse every try that was refused */
export function fromSlots(S, slots, rows, ys) {
  const G = new Map(), g = (i) => { if (!G.has(i)) G.set(i, { m: [i], w: S.atoms[i].w }); return G.get(i); }, T = (i, r) => holds(S.atoms[i], S.V[S.atoms[i].q][r]), bad = rows.filter((_, k) => !ys[k]), good = rows.filter((_, k) => ys[k]); let H0 = [{ gs: [], lw: 0 }];
  const lists = slots.map((s) => s.atoms.filter((a) => good.every((r) => T(a.i, r))).slice(0, 24)); lists.forEach((L) => { if (!L.length) return; H0 = H0.flatMap((h) => L.map((a) => ({ gs: [...h.gs, g(a.i)], lw: h.lw + a.over }))); if (H0.length > 20000) { H0.sort((a, b) => b.lw - a.lw); H0.length = 20000; } });
  const ok = []; for (const h of H0) { const miss = bad.filter((r) => h.gs.every((x) => T(x.m[0], r))); if (!miss.length && h.gs.length) ok.push(h); else if (h.gs.length < 5 && miss.length) h.miss = miss; }
  if (!ok.length) { const goodAtoms = S.atoms.map((_, i) => i).filter((i) => good.every((r) => T(i, r))); H0.sort((a, b) => b.lw - a.lw); for (const h of H0.slice(0, 60)) if (h.miss) for (const i of goodAtoms) if (h.miss.every((r) => !T(i, r))) ok.push({ gs: [...h.gs, g(i)], lw: h.lw + lg(S.atoms[i].w) }); }
  ok.sort((a, b) => b.lw - a.lw); const top = ok.slice(0, KEEP), m = top[0]?.lw ?? 0, hyps = top.map((h) => ({ not: false, gs: h.gs, w: 2 ** (h.lw - m) })); return { hyps, lw: top.length ? m + lg(hyps.reduce((s, h) => s + h.w, 0)) : -Infinity, total: hyps.reduce((s, h) => s + h.w, 0), left_out: 0 };
}
