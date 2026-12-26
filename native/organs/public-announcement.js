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
/** join(M, N, { told, most }) — announcing only takes states away; this is how a model comes to hold one more thing nobody knows yet. A state of the join is a state of M with
 *  a state of N. `told` (formulas) is announced as the states are made, so what cannot be is never kept: join(M, N, { told }) = announce(join(M, N), all of told). `gone[i]`
 *  counts the states that fell first to told[i]. An agent tells two joined states apart when they could tell either half apart, so both models must say what each agent sees.
 *  `most` is a declared bound on the states kept; past it a RangeError, never a part of the answer. */
export const MAX_JOINED = 300000;
export function join(M, N, { told = [], most = MAX_JOINED } = {}) {
  const agents = Object.keys(M.acc); if (agents.length !== Object.keys(N.acc).length || agents.some((a) => !N.acc[a])) throw new TypeError("public-announcement: both models say what each agent sees, or neither does");
  const worlds = [], val = {}, acc = {}, gone = told.map(() => 0), name = (a, b) => `${a} ${b}`;
  let inA = new Set(), inB = inA; const w0 = "", one = { worlds: [w0], val: { [w0]: { includes: (p) => inA.has(p) || inB.has(p) } }, acc: {} }, sets = N.worlds.map((b) => new Set(N.val[b] ?? []));   // the state being looked at: what is so in either half
  for (const a of M.worlds) { inA = new Set(M.val[a] ?? []); for (const [k, b] of N.worlds.entries()) {
    inB = sets[k]; const i = told.findIndex((f) => !holds(one, w0, f));
    if (i >= 0) { gone[i] += 1; continue; }
    if (worlds.length >= most) throw new RangeError(`public-announcement: more than ${most} states`);
    const w = name(a, b); worlds.push(w); val[w] = [...inA, ...inB];
  } }
  if (agents.length) { const kept = new Set(worlds); for (const g of agents) acc[g] = M.acc[g].flatMap(([x, y]) => N.acc[g].map(([u, v]) => [name(x, u), name(y, v)])).filter(([p, q]) => kept.has(p) && kept.has(q)); }
  return { worlds, val, acc, gone };
}
/** tell(parts, said, { most, pair }) — SEVERAL THINGS NOBODY KNOWS, AND WHAT IS SAID OF THEM. parts: { name: model }, what each may be by itself (no two share an atom; a state's
 *  id holds no space). said: [{ id, f }]. The answer is that of joining all of them and announcing all that was said; it is only reached in an order that keeps few states.
 *  First each saying is announced alone, over the one or two parts it speaks of once what is settled is put in: what falls is a STEP that rests on that one saying and on the
 *  steps before it that its parts rest on. When no saying alone moves anything, the parts still tied together are joined one after another (`together`: how many states fell to
 *  each saying). → { left: { name: [states] }, ways (how many whole states; null past the bound), steps: [{ n, by, who, gone, given }], together, over }  ways 0: not all can be so. */
export function tell(parts, said, { most = MAX_JOINED, pair = 10000 } = {}) {
  const now = { ...parts }, names = Object.keys(parts), owner = new Map(), steps = [], together = [], T = { p: null }, F = { p: undefined, never: true };
  for (const n of names) for (const w of parts[n].worlds) for (const p of parts[n].val[w] ?? []) owner.set(p, n);
  let seen = new Map(); const settledAtom = (p) => { if (!seen.has(p)) { const M = now[owner.get(p)], k = M ? M.worlds.filter((w) => M.val[w].includes(p)).length : 0; seen.set(p, !k ? F : k === M.worlds.length ? T : null); } return seen.get(p); };
  const put = (f) => { if (f.p !== undefined) return settledAtom(f.p) ?? f; if (f.not) { const g = put(f.not); return g === T ? F : g === F ? T : g === f.not ? f : g.not ?? { not: g }; } if (!f.and) throw new TypeError("public-announcement: tell takes atoms, not and and"); const [a, b] = f.and.map(put); return a === F || b === F ? F : a === T ? b : b === T ? a : a === f.and[0] && b === f.and[1] ? f : { and: [a, b] }; };
  const speaks = (f, acc = new Set()) => { if (f.p != null) { if (owner.has(f.p)) acc.add(owner.get(f.p)); } else if (f.not) speaks(f.not, acc); else f.and?.forEach((g) => speaks(g, acc)); return acc; };
  const none = (over = false) => ({ left: Object.fromEntries(names.map((n) => [n, over ? now[n].worlds : []])), ways: over ? null : 0, steps, together, over });
  const last = new Map(), of = said.map((s) => [...speaks(s.f)]), cut = (n, i, keep) => { const M = now[n], gone = M.worlds.filter((w) => !keep.has(w)); if (!gone.length) return false; steps.push({ n: steps.length + 1, by: said[i].id, who: n, gone, given: [...new Set(of[i].flatMap((x) => last.get(x) ?? []))].sort((a, b) => a - b) }); last.set(n, [...(last.get(n) ?? []), steps.length]); now[n] = announceOn(M, keep); seen = new Map(); return true; };
  const announceOn = (M, keep) => ({ worlds: M.worlds.filter((w) => keep.has(w)), val: M.val, acc: {} });
  const todo = new Set(said.keys()), open = new Map(said.map((s, i) => [i, s.f]));
  while (todo.size) { const i = Math.min(...todo); todo.delete(i); if (!open.has(i)) continue; const f = put(open.get(i)); if (f === T) { open.delete(i); continue; }
    if (f === F) { steps.push({ n: steps.length + 1, by: said[i].id, who: null, gone: [], given: [...new Set(of[i].flatMap((x) => last.get(x) ?? []))].sort((a, b) => a - b) }); return none(); }
    open.set(i, f); const who = [...speaks(f)], moved = [];
    if (who.length === 1) { if (cut(who[0], i, new Set(announce(now[who[0]], f).worlds))) moved.push(who[0]); open.delete(i); }
    else if (who.length === 2 && now[who[0]].worlds.length * now[who[1]].worlds.length <= pair) { const J = join(now[who[0]], now[who[1]], { told: [f], most: pair }).worlds.map((w) => w.split(" ")); who.forEach((n, k) => { if (cut(n, i, new Set(J.map((w) => w[k])))) moved.push(n); }); }
    if (moved.some((n) => !now[n].worlds.length)) return none(); if (moved.length) for (const [j] of open) if (of[j].some((n) => moved.includes(n))) todo.add(j); }
  // what no saying settles alone: the parts still tied, joined, the fewest states first and then whatever lets the most be said
  const left = Object.fromEntries(names.map((n) => [n, now[n].worlds])), rest = [...open].map(([i, f]) => ({ i, f: put(f) })).filter((x) => x.f !== T).map((x) => ({ ...x, who: [...speaks(x.f)] })); let free = new Set(rest.flatMap((x) => x.who)), ways = names.filter((n) => !free.has(n)).reduce((a, n) => a * now[n].worlds.length, 1);
  while (free.size) { const size = (n) => now[n].worlds.length, start = [...free].sort((a, b) => size(a) - size(b) || names.indexOf(a) - names.indexOf(b))[0], inn = [start]; free.delete(start); let M = now[start];
    for (;;) { const near = [...free].filter((n) => rest.some((x) => !x.done && x.who.includes(n) && x.who.some((y) => inn.includes(y)))); if (!near.length) break;
      const ready = (n) => rest.filter((x) => !x.done && x.who.includes(n) && x.who.every((y) => y === n || inn.includes(y))).length, n = near.sort((a, b) => size(a) / (1 + ready(a)) - size(b) / (1 + ready(b)) || names.indexOf(a) - names.indexOf(b))[0], say = rest.filter((x) => !x.done && x.who.includes(n) && x.who.every((y) => y === n || inn.includes(y))).sort((a, b) => a.who.length - b.who.length || a.i - b.i);
      try { M = join(M, now[n], { told: say.map((x) => x.f), most }); } catch (e) { if (e instanceof RangeError) return none(true); throw e; } inn.push(n); free.delete(n);
      say.forEach((x, k) => { x.done = true; if (M.gone[k]) together.push({ by: said[x.i].id, with: n, gone: M.gone[k] }); }); if (!M.worlds.length) return none(); }
    ways *= M.worlds.length; const cols = inn.map(() => new Set()); for (const w of M.worlds) w.split(" ").forEach((x, k) => cols[k].add(x)); inn.forEach((n, k) => { left[n] = now[n].worlds.filter((w) => cols[k].has(w)); }); }
  return { left, ways, steps, together, over: false };
}
export const atom = (p) => ({ p });
export const not = (f) => ({ not: f });
export const and = (f, g) => ({ and: [f, g] });
export const K = (a, f) => ({ K: [a, f] });
export const ann = (phi, psi) => ({ ann: [phi, psi] });
