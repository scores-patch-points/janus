// janus/native/organs/public-announcement.js — public announcement logic on Kripke models, no model (of the LLM kind), no reader, no imports.
// Giver: Stanford Encyclopedia of Philosophy, "Dynamic Epistemic Logic" §2.1 "Public Announcement Logic" and §2.3 "Moore sentences" (priors/reasoning-taxonomy.json).
// M = { worlds: [id...], val: { world: [atom...] }, acc: { agent: [[w, v]...] } }.
// Formulas: { p } atom | { not } | { and: [f, g] } | { K: [agent, f] } | { ann: [phi, psi] }, where ann is [phi]psi: "after truthfully announcing phi, psi".
// An announcement DELETES the worlds where phi is false; [phi]psi holds at w when phi is false there (nothing was announced) or psi holds at w in the smaller model.
export function holds(M, w, f) {
  if (f.p !== undefined) return (M.val[w] ?? []).includes(f.p);
  if (f.not) return !holds(M, w, f.not);
  if (f.and) return holds(M, w, f.and[0]) && holds(M, w, f.and[1]);
  if (f.K) { const [a, g] = f.K; return (M.acc[a] ?? []).filter(([x]) => x === w).every(([, v]) => !M.worlds.includes(v) || holds(M, v, g)); }
  if (f.ann) {
    const [phi, psi] = f.ann;
    if (!holds(M, w, phi)) return true;
    return holds(announce(M, phi), w, psi);
  }
  throw new TypeError("public-announcement: a formula is { p } | { not } | { and } | { K: [agent, f] } | { ann: [phi, psi] }");
}
/** The model after phi is publicly announced: keep only the worlds where phi is true, and the arrows between them. */
export function announce(M, phi) {
  const keep = new Set(M.worlds.filter((v) => holds(M, v, phi)));
  return { worlds: M.worlds.filter((v) => keep.has(v)), val: Object.fromEntries([...keep].map((v) => [v, M.val[v] ?? []])),
    acc: Object.fromEntries(Object.entries(M.acc).map(([a, rel]) => [a, rel.filter(([x, y]) => keep.has(x) && keep.has(y))])) };
}
export const atom = (p) => ({ p });
export const not = (f) => ({ not: f });
export const and = (f, g) => ({ and: [f, g] });
export const K = (a, f) => ({ K: [a, f] });
export const ann = (phi, psi) => ({ ann: [phi, psi] });
