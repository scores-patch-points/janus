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
