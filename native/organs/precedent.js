// janus/native/organs/precedent.js — Horty's reason model of precedential constraint over factor sets. No model, no reader, no imports.
// Giver: Stanford Encyclopedia of Philosophy, "Precedent and Analogy in Legal Reasoning" (sep:legal-reas-prec), section «2. Precedent»
// (the reason model: Horty 2011, "Rules and reasons in the theory of precedent"; Horty & Bench-Capon 2012).
//
// Factors are declared with the side they favour: { factors: { id: "P" | "D" } } (plaintiff, defendant). A CASE is
//   { facts: [factor id], outcome: "P" | "D", reason: [factor id] }   where the reason (the premise of the case's rule) is a non-empty part of
//   the facts that favour the outcome. A fact situation X is a set of factors; X^s is its part favouring side s.
// The derived priority on reasons (Horty): a case c with outcome s gives U <_c V for every reason U favouring the other side with U inside
//   X_c^{other}, and every reason V favouring s that contains Premise(c): the court preferred its reason to everything the loser had, so to
//   anything weaker for the loser and anything stronger for the winner. A case base is INCONSISTENT when some U < V and V < U.
//   consistent(base)        decided by the pairwise criterion: cases c (outcome s), c' (outcome other) clash when Premise(c') is inside
//                           X_c^{other} and Premise(c) is inside X_{c'}^{s}. (The tests reach the same verdict by building the whole order.)
//   permissible(base, X, s, reason)   deciding X for s on that reason keeps the base consistent.
//   forced(base, X, s)      no permissible decision for the other side exists (every non-empty reason the other side has in X is barred,
//                           or it has none).
//   aFortiori(base, X, s)   some precedent for s has its reason hold in X, and X is at least as strong for s: X^{other} is inside its X_c^{other}.
//                           With a consistent base and an X that gives the other side some factor, forced and a fortiori coincide
//                           (Horty 2011); the tests check this on seeded bases rather than assuming it.
//   distinguish(c, X)       whether the precedent's reason holds in X, and the factors of X for the other side that the precedent lacked
//                           (the grounds on which X can be distinguished). A distinguishing factor is necessary, not sufficient: another
//                           precedent may still force the result, which is what forced() decides.
// What it is NOT: reading facts, factors or a holding out of an opinion is khora's reader and a typed gap here; which factors favour which
// side is the caller's declared dial; the result model and dimensions (magnitudes) are not here.
export const SIDES = Object.freeze(["P", "D"]);
export const MAX_FACTORS = 16;
const other = (s) => (s === "P" ? "D" : "P");

/** a domain from { id: side }; sets are bitmasks over the declared order of factors */
export function domain(factors) {
  const ids = Object.keys(factors || {}); if (!ids.length) throw new TypeError("precedent: declare the factors as { id: 'P' | 'D' }");
  if (ids.length > MAX_FACTORS) throw new RangeError(`precedent: at most ${MAX_FACTORS} factors`);
  for (const id of ids) if (!SIDES.includes(factors[id])) throw new TypeError(`precedent: factor ${id} favours P or D`);
  const bit = new Map(ids.map((id, i) => [id, 1 << i]));
  const sideMask = { P: ids.filter((i) => factors[i] === "P").reduce((m, i) => m | bit.get(i), 0), D: ids.filter((i) => factors[i] === "D").reduce((m, i) => m | bit.get(i), 0) };
  const set = (xs) => xs.reduce((m, x) => { if (!bit.has(x)) throw new TypeError(`precedent: ${x} is not a declared factor`); return m | bit.get(x); }, 0);
  const names = (m) => ids.filter((i) => m & bit.get(i));
  return Object.freeze({ ids, set, names, sideMask });
}
const sub = (a, b) => (a & ~b) === 0;
function internal(dom, c) {
  if (!c || !SIDES.includes(c.outcome) || !Array.isArray(c.facts) || !Array.isArray(c.reason)) throw new TypeError("precedent: a case is { facts, outcome: 'P' | 'D', reason }");
  const X = dom.set(c.facts), R = dom.set(c.reason);
  if (!R) throw new TypeError("precedent: a case's reason is non-empty");
  if (!sub(R, X & dom.sideMask[c.outcome])) throw new TypeError("precedent: a case's reason is a part of its facts that favours its outcome");
  return { X, R, s: c.outcome };
}
const clash = (dom, a, b) => a.s !== b.s && sub(b.R, a.X & dom.sideMask[b.s]) && sub(a.R, b.X & dom.sideMask[a.s]);

/** consistent(dom, base) -> { consistent, clash: [i, j] | null } */
export function consistent(dom, base) {
  const cs = base.map((c) => internal(dom, c));
  for (let i = 0; i < cs.length; i += 1) for (let j = i + 1; j < cs.length; j += 1) if (clash(dom, cs[i], cs[j])) return { consistent: false, clash: [i, j] };
  return { consistent: true, clash: null };
}
/** permissible(dom, base, facts, side, reason): deciding for `side` on `reason` keeps the base consistent */
export function permissible(dom, base, facts, side, reason) {
  return consistent(dom, [...base, { facts, outcome: side, reason }]).consistent;
}
/** forced(dom, base, facts, side) -> { forced, openReasons: [[factor id]] } : the reasons the other side could still decide on */
export function forced(dom, base, facts, side) {
  const X = dom.set(facts), avail = X & dom.sideMask[other(side)], open = [];
  for (let R = avail; R; R = (R - 1) & avail) if (permissible(dom, base, facts, other(side), dom.names(R))) open.push(dom.names(R));
  return { forced: open.length === 0, openReasons: open };
}
/** aFortiori(dom, base, facts, side) -> { holds, by: [case index] } */
export function aFortiori(dom, base, facts, side) {
  const X = dom.set(facts), by = [];
  base.forEach((c, i) => { const k = internal(dom, c); if (k.s === side && sub(k.R, X) && sub(X & dom.sideMask[other(side)], k.X & dom.sideMask[other(side)])) by.push(i); });
  return { holds: by.length > 0, by };
}
/** distinguish(dom, precedent, facts) -> { reasonHolds, distinguishingFactors: [factor id], distinguishable } */
export function distinguish(dom, precedent, facts) {
  const k = internal(dom, precedent), X = dom.set(facts), opp = dom.sideMask[other(k.s)];
  const extra = X & opp & ~(k.X & opp);
  return { reasonHolds: sub(k.R, X), distinguishingFactors: dom.names(extra), distinguishable: sub(k.R, X) && extra !== 0 };
}
