// janus/native/organs/causal-model.js — STRUCTURAL CAUSAL MODELS over boolean variables, in exact rationals: intervention do(X=x), observation, the
// structural counterfactual by abduction-action-prediction, the backdoor criterion (d-separation by the moralised ancestral graph) and the adjustment.
// No reader, no model of the world; imports only ./bayes.js.
//
// Givers (priors/reasoning-taxonomy.json; the SEP entry id and the heading verbatim):
//   sep:causal-models «3.2 Structural Counterfactuals»  a counterfactual is evaluated by replacing the equation of the antecedent's variable and solving,
//       keeping the exogenous state the evidence implies (abduction, action, prediction: Pearl's three steps, recalled, not read)
//   sep:causal-models «4.7 Interventions»   an intervention sets a variable from outside, breaking its own equation; P(Y | do(X)) differs from P(Y | X)
//       when a common cause confounds them; the backdoor criterion says when the observational distribution identifies the interventional one
//
// Shapes. exogenous: { U: P(U=1) as a bayes.js fraction }, independent of each other (a Markovian model whose shared U is a declared confounder).
// endogenous: [{ name, parents: [names], table: [0|1 ...] }] with table[index] the value for the parents' values read as a binary number, the first
// parent most significant; or { name, parents, f(values) } for a declared function. The graph must be acyclic. An event or an assignment is { name: 0|1 }.
//
// WHAT THIS IS NOT. It does not read prose and does not discover a causal graph: the equations and the exogenous priors are the caller's, and this
// shows what FOLLOWS from them (Relate). It is not a calibration claim about any population. Lewis-style similarity semantics (C1) is a different row.
import { add, mul, div, sub, eq, ZERO, ONE } from "./bayes.js";

import { lg, lfact } from "./abduction.js";
const isProb = (x) => Array.isArray(x) && x.length === 2 && typeof x[0] === "bigint" && x[0] >= 0n && x[0] <= x[1];
export function makeModel({ exogenous = {}, endogenous = [] }) {
  const exo = Object.keys(exogenous).sort(), names = new Set(exo);
  for (const u of exo) if (!isProb(exogenous[u])) throw new RangeError(`causal-model: P(${u}=1) is a fraction in [0, 1]`);
  for (const v of endogenous) { if (!v || typeof v.name !== "string" || names.has(v.name)) throw new TypeError("causal-model: variable names are unique strings"); names.add(v.name); }
  for (const v of endogenous) {
    if (!Array.isArray(v.parents) || !v.parents.every((p) => names.has(p) && p !== v.name)) throw new TypeError(`causal-model: ${v.name}'s parents must be declared variables`);
    if (v.table !== undefined ? !(Array.isArray(v.table) && v.table.length === 2 ** v.parents.length && v.table.every((b) => b === 0 || b === 1)) : typeof v.f !== "function") throw new TypeError(`causal-model: ${v.name} needs a 0/1 table of length 2^parents, or a function f`);
  }
  const byName = new Map(endogenous.map((v) => [v.name, v])), order = [], state = new Map();
  const visit = (n) => { if (!byName.has(n) || state.get(n) === 2) return; if (state.get(n) === 1) throw new TypeError("causal-model: the graph has a cycle at " + n); state.set(n, 1); for (const p of byName.get(n).parents) visit(p); state.set(n, 2); order.push(byName.get(n)); };
  for (const v of endogenous) visit(v.name);
  return Object.freeze({ exogenous: Object.freeze({ ...exogenous }), exo, endogenous: Object.freeze([...endogenous]), order: Object.freeze(order) });
}
const valueOf = (v, vals) => { if (v.table) { let k = 0; for (const p of v.parents) k = k * 2 + vals[p]; return v.table[k]; } return v.f(vals) ? 1 : 0; };
/** solve the equations for one exogenous state u, with the variables in doAssign held from outside (their equations replaced) */
export function solve(model, u, doAssign = {}) { const vals = { ...u }; for (const v of model.order) vals[v.name] = v.name in doAssign ? doAssign[v.name] : valueOf(v, vals); return vals; }
/** the mutilated model: each intervened variable's equation replaced by its constant */
export function intervene(model, doAssign) {
  return makeModel({ exogenous: model.exogenous, endogenous: model.endogenous.map((v) => (v.name in doAssign ? { name: v.name, parents: [], table: [doAssign[v.name]] } : v)) });
}
/** every exogenous state with its probability (exact) */
export function worlds(model) {
  const out = [];
  for (let m = 0; m < 2 ** model.exo.length; m += 1) {
    const u = {}; let p = ONE; model.exo.forEach((name, i) => { const b = Math.floor(m / 2 ** i) % 2; u[name] = b; p = mul(p, b ? model.exogenous[name] : sub(ONE, model.exogenous[name])); });
    out.push({ u, p });
  }
  return out;
}
const holds = (vals, ev) => Object.entries(ev).every(([k, x]) => vals[k] === x);
/** prob(model, event, { given, do }) = P(event | given) in the model after do: exact; a zero-probability given is refused */
export function prob(model, event, { given = {}, do: d = {} } = {}) {
  const m = Object.keys(d).length ? intervene(model, d) : model; let num = ZERO, den = ZERO;
  for (const { u, p } of worlds(m)) { const v = solve(m, u); if (!holds(v, given)) continue; den = add(den, p); if (holds(v, event)) num = add(num, p); }
  if (eq(den, ZERO)) throw new RangeError("causal-model: the condition has probability zero");
  return div(num, den);
}
export const pDo = (model, event, doAssign) => prob(model, event, { do: doAssign });
export const pObs = (model, event, given) => prob(model, event, { given });
/**
 * counterfactual(model, { evidence, do, event }): "given the evidence, had do held, would the event?" by three steps:
 * abduction (the posterior over exogenous states given the evidence in the unmodified model), action (replace the equations), prediction.
 */
export function counterfactual(model, { evidence = {}, do: d = {}, event }) {
  const ws = worlds(model).filter(({ u }) => holds(solve(model, u), evidence)), tot = ws.reduce((s, w) => add(s, w.p), ZERO);
  if (eq(tot, ZERO)) throw new RangeError("causal-model: the evidence has probability zero");
  const posterior = ws.map((w) => ({ u: w.u, p: div(w.p, tot) })), acted = intervene(model, d);
  return { value: posterior.reduce((s, w) => (holds(solve(acted, w.u), event) ? add(s, w.p) : s), ZERO), posterior };
}

// ---- the graph ----
export function parentsOf(model) { const P = new Map(model.exo.map((u) => [u, []])); for (const v of model.endogenous) P.set(v.name, [...v.parents]); return P; }
export function descendants(model, xs) {
  const P = parentsOf(model), out = new Set(); let grew = true;
  while (grew) { grew = false; for (const [n, ps] of P) if (!out.has(n) && ps.some((p) => xs.includes(p) || out.has(p))) { out.add(n); grew = true; } }
  return out;
}
/** d-separation of xs and ys given zs, by the moralised ancestral graph (Lauritzen); cutOut removes the outgoing edges of those nodes first */
export function dSeparated(model, xs, ys, zs, { cutOut = [] } = {}) {
  const P = parentsOf(model); for (const [n, ps] of P) P.set(n, ps.filter((p) => !cutOut.includes(p)));
  const anc = new Set([...xs, ...ys, ...zs]); let grew = true;
  while (grew) { grew = false; for (const n of [...anc]) for (const p of P.get(n) ?? []) if (!anc.has(p)) { anc.add(p); grew = true; } }
  const adj = new Map([...anc].map((n) => [n, new Set()])), link = (a, b) => { adj.get(a).add(b); adj.get(b).add(a); };
  for (const n of anc) { const ps = (P.get(n) ?? []).filter((p) => anc.has(p)); for (const p of ps) link(n, p); for (let i = 0; i < ps.length; i += 1) for (let j = i + 1; j < ps.length; j += 1) link(ps[i], ps[j]); }
  const seen = new Set(xs.filter((x) => !zs.includes(x))), stack = [...seen];
  while (stack.length) { const n = stack.pop(); if (ys.includes(n)) return false; for (const m of adj.get(n)) if (!seen.has(m) && !zs.includes(m)) { seen.add(m); stack.push(m); } }
  return true;
}
/** the backdoor criterion for X on Y with the observed set Z (endogenous only): no Z descends from X, and Z blocks every path into X (X's outgoing edges cut) */
export function satisfiesBackdoor(model, X, Y, Z) {
  const endo = new Set(model.endogenous.map((v) => v.name)); if (!Z.every((z) => endo.has(z)) || Z.includes(X) || Z.includes(Y)) throw new TypeError("causal-model: Z is a set of observed (endogenous) variables other than X and Y");
  const D = descendants(model, [X]); if (Z.some((z) => D.has(z))) return false;
  return dSeparated(model, [X], [Y], Z, { cutOut: [X] });
}
/** backdoor adjustment: sum over z of P(event | x, z) P(z), from the OBSERVATIONAL distribution only; a stratum with P(x, z) = 0 < P(z) is refused (positivity) */
export function backdoorAdjust(model, { event, x, Z }) {
  let total = ZERO;
  for (let m = 0; m < 2 ** Z.length; m += 1) {
    const z = Object.fromEntries(Z.map((n, i) => [n, Math.floor(m / 2 ** i) % 2])), pz = prob(model, z); if (eq(pz, ZERO)) continue;
    if (eq(prob(model, { ...x, ...z }), ZERO)) throw new RangeError("causal-model: positivity fails: P(x, z) = 0 in a stratum with P(z) > 0");
    total = add(total, mul(prob(model, event, { given: { ...x, ...z } }), pz));
  }
  return total;
}

// ═══ RULES OF A THING NOBODY EXPLAINED: what a doing changes, found from cases: from where a place stands to the doing, onto what becomes of it
// prob() above takes a graph the caller declares over yes-or-no variables; it does not find one. This finds the tables that agree with every case met.
export function changeSpace(F, cases) {
  const nv = F.marks.reduce((a, m) => a * m.values.length, 1), code = (t) => (t ? F.marks.reduce((a, m) => a * m.values.length + (m.no.get(t.marks[m.id]) ?? 0), 0) : nv), some = cases.every((c) => F.no.has(c.steps?.[0]?.to)), from = cases.every((c) => F.no.has(c.steps?.[0]?.from)), empty = cases.some((c) => c.things.length < F.n), V = nv + (empty ? 1 : 0);
  const K = [], D = (p, q) => F.at[p].map((v, i) => v - F.at[q][i]).join(), Dr = (p, q) => F.at[p].map((v, i) => (((v - F.at[q][i]) % F.dirs[i]) + F.dirs[i]) % F.dirs[i]).join();
  const to = (c) => F.no.get(c.steps[0].to), fr = (c) => F.no.get(c.steps[0].from), units = F.dirs.flatMap((_, d) => [1, -1].map((s) => F.dirs.map((__, j) => (j === d ? s : 0))));
  if (some) { K.push(["stands to where it is done", (c, p) => D(p, to(c))], ["stands, coming round, to where it is done", (c, p) => Dr(p, to(c))], ["is, or touches, where it is done", (c, p) => (p === to(c) ? 1 : F.touches(p, to(c)) ? 2 : 0)], ["is where it is done", (c, p) => (p === to(c) ? 1 : 0)], ["steps from where it is done", (c, p) => F.at[p].reduce((s, v, i) => s + Math.abs(v - F.at[to(c)][i]), 0)]);
    F.dirs.forEach((n, d) => { if (F.D > 1) K.push([`along${d} the same as where it is done`, (c, p) => (F.at[p][d] === F.at[to(c)][d] ? 1 : 0)]); }); if (F.regions) K.push(["in one region with where it is done", (c, p) => (F.region[p] === F.region[to(c)] ? 1 : 0)]); if (from) K.push(["is where the doing starts or ends", (c, p) => (p === fr(c) ? 1 : p === to(c) ? 2 : 0)]); }
  for (const k of ["what", "who", "from", "to"]) if ((F.said?.[k]?.length ?? 0) > 1) K.push([`the doing's ${k}`, (c) => F.said[k].indexOf(c.steps?.[0]?.[k])]);
  const N0 = K.length - (F.said ? ["what", "who", "from", "to"].filter((k) => (F.said[k]?.length ?? 0) > 1).length : 0); K.push(["what is there", (c, p) => code(c.occ[p])]); units.forEach((u) => { const t = `(${u})`; K.push([`what is at ${t} of it`, (c, p) => { const q = F.go(p, u); return q < 0 ? -1 : code(c.occ[q]); }], [`what is, coming round, at ${t} of it`, (c, p) => code(c.occ[F.round(p, u)])]); });
  for (let v = 0; v < Math.min(V, 6); v++) K.push([`how many touching it hold ${v}`, (c, p) => { let k = 0; for (let q = 0; q < F.n; q++) if (F.touches(p, q) && code(c.occ[q]) === v) k++; return k; }]);
  F.dirs.forEach((n, d) => K.push([`along${d}`, (c, p) => F.at[p][d]])); if (F.regions) K.push(["region", (c, p) => F.region[p]]);
  const keys = K.map((_, i) => [i]); for (let i = N0; i < K.length; i++) for (let j = 0; j < i; j++) keys.push([j, i]);
  const guards = [null]; if (some) { const n = F.dirs, all = F.at.map((a) => a); const off = new Set(); for (const a of all) for (const b of all) off.add(a.map((v, i) => v - b[i]).join()); const O = [...off].filter((o) => F.D === 1 || o.split(",").reduce((s, v) => s + Math.abs(v), 0) <= 1); for (const o of O) for (let v = 0; v < V; v++) { const d = o.split(",").map(Number); guards.push([`(${o}) of where it is done holds ${v}`, (c) => { const q = F.go(to(c), d); return q >= 0 && code(c.occ[q]) === v; }]); if (F.D === 1 && d[0] > 0) guards.push([`(${o}), coming round, of where it is done holds ${v}`, (c) => code(c.occ[F.round(to(c), d)]) === v]); } }
  const acts = [["stays", (b) => b]]; for (let v = 0; v < V; v++) acts.push([v === nv ? "is emptied" : `becomes ${v}`, () => v]); if (nv > 1 && nv <= 8) for (let k = 1; k < nv; k++) acts.push([nv === 2 ? "turns over" : `goes on by ${k}`, (b) => (b === nv ? b : (b + k) % nv)]); if (from) acts.push(["takes what was where the doing starts", (b, c) => code(c.occ[fr(c)])]);
  units.forEach((u) => acts.push([`takes what was at (${u}) of it`, (b, c, p) => { const q = F.go(p, u); return q < 0 ? b : code(c.occ[q]); }]));
  return { nv, V, code, K, keys, guards, acts };
}
export function changes(F, C, cases, afters) { // every table that agrees with every case met
  const { K, keys, guards, acts, code } = C, n = cases.length, P = F.n, before = [], res = [], val = K.map(([, f]) => cases.map((c) => Array.from({ length: P }, (_, p) => f(c, p)))), G = guards.map((g) => cases.map((c) => (g ? g[1](c) : true)));
  cases.forEach((c, i) => { before.push(Array.from({ length: P }, (_, p) => code(c.occ[p]))); const o = F.occ(afters[i]); res.push(Array.from({ length: P }, (_, p) => code(o[p]))); });
  const okAct = cases.map((c, i) => Array.from({ length: P }, (_, p) => { let m = 0; acts.forEach((a, k) => { if (a[1](before[i][p], c, p) === res[i][p]) m |= 1 << k; }); return m; })), wa = acts.map((_, k) => (k ? 1 / (acts.length - 1) : 1)), out = []; let total = 0;
  const same = cases.map((_, i) => before[i].every((v, p) => v === res[i][p]));
  guards.forEach((g, gi) => { for (const pol of g ? [true, false] : [true]) { if (g && cases.some((_, i) => G[gi][i] !== pol && !same[i])) continue; const on = cases.map((_, i) => i).filter((i) => G[gi][i] === pol); if (!on.length || (g && on.length === n)) continue;
    keys.forEach((key, ki) => { const cls = new Map(); for (const i of on) for (let p = 0; p < P; p++) { const k = key.length === 1 ? val[key[0]][i][p] : `${val[key[0]][i][p]}/${val[key[1]][i][p]}`, m = cls.get(k); const x = m === undefined ? okAct[i][p] : m & okAct[i][p]; if (!x) return; cls.set(k, x); }
      let kept = 0; for (const m of cls.values()) if (m & 1) kept++; const t = cls.size, theta = (kept + 1) / (t + 2); let w = 1 / keys.length / (g ? 4 * (guards.length - 1) : 2); const table = new Map(); // which are left as they are is paid for as one choice among so many
      let lw = Math.log2(w) - Math.log2(t + 1) - (lfact(t) - lfact(kept) - lfact(t - kept)); for (const [k, m] of cls) { let s = 0; const ws = acts.map((_, a) => ((m >>> a) & 1 ? (a ? (1 - theta) : theta) * wa[a] : 0)); s = ws.reduce((x, y) => x + y, 0); if (!(m & 1)) { let y = 0; for (let a = 1; a < acts.length; a++) if ((m >>> a) & 1) y += wa[a]; lw += Math.log2(y); } table.set(k, ws.map((x) => x / s)); }
      out.push({ gi, pol, ki, lw, table, theta }); }); } });
  out.sort((a, b) => b.lw - a.lw || a.ki - b.ki || a.gi - b.gi); const top = out[0]?.lw ?? 0; out.length = Math.min(out.length, 400); for (const h of out) h.w = 2 ** (h.lw - top); total = out.reduce((s, h) => s + h.w, 0); return { hyps: out, lw: out.length ? top + lg(total) : -Infinity, total };
}
/** what a doing makes of a case: the likeliest after, and the share of fitting tables that say exactly that */
export function become(F, C, fit, c) {
  c.occ ??= F.occ(F.ground ?? c.things); const { K, keys, guards, acts, code } = C, P = F.n, dist = [], before = Array.from({ length: P }, (_, p) => code(c.occ[p])), val = new Map(), v = (k, p) => { const q = k * 64 + p; if (!val.has(q)) val.set(q, K[k][1](c, p)); return val.get(q); }, res = acts.map((a) => before.map((b, p) => a[1](b, c, p)));
  const per = fit.hyps.map((h) => { const g = guards[h.gi]; if (g && g[1](c) !== h.pol) return null; const key = keys[h.ki]; return Array.from({ length: P }, (_, p) => h.table.get(key.length === 1 ? v(key[0], p) : `${v(key[0], p)}/${v(key[1], p)}`) ?? null); });
  const probOf = (h, x, p, r) => { if (!x) return r === before[p] ? 1 : 0; const t = x[p]; if (!t) { let s = 0; acts.forEach((_, a) => { if (res[a][p] === r) s += a ? (1 - h.theta) / (acts.length - 1) : h.theta; }); return s; } let s = 0; for (let a = 0; a < acts.length; a++) if (t[a] && res[a][p] === r) s += t[a]; return s; };
  const guess = before.map((b, p) => { const m = new Map(); for (let r = 0; r < C.V; r++) { let s = 0; fit.hyps.forEach((h, i) => { s += h.w * probOf(h, per[i], p, r); }); m.set(r, s); } return [...m].sort((x, y) => y[1] - x[1] || x[0] - y[0])[0][0]; });
  let share = 0; fit.hyps.forEach((h, i) => { let q = h.w; for (let p = 0; p < P && q; p++) q *= probOf(h, per[i], p, guess[p]); share += q; });
  return { guess, share: share / fit.total, things: undo(F, C, guess, c) };
}
function undo(F, C, codes, c) { const ids = new Map(c.things.map((t) => [t.at, t.id])); return codes.flatMap((v, p) => { if (v === C.nv) return []; const marks = {}; let x = v; for (let i = F.marks.length - 1; i >= 0; i--) { const m = F.marks[i]; marks[m.id] = m.values[x % m.values.length]; x = Math.floor(x / m.values.length); } return [{ ...(ids.get(F.ids[p]) ? { id: ids.get(F.ids[p]) } : {}), at: F.ids[p], marks }]; }); }
