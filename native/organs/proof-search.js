// janus/native/organs/proof-search.js — mechanical proof search for propositional logic: resolution refutation, and a Fitch-style natural
// deduction CHECKER with a small proof FINDER. No model, no reader, no imports.
// Giver: Stanford Encyclopedia of Philosophy, "Automated Reasoning" (sep:reasoning-automated), section «2. Deduction Calculi» (resolution,
// subsumption, saturation); and "Natural Deduction Systems in Logic" (sep:natural-deduction), section «2. Natural Deduction Systems»
// (Fitch-style subproofs, introduction and elimination rules).
//
// A formula is { atom } | { not: f } | { and: [f, g] } | { or: [f, g] } | { imp: [f, g] } | { bot: true }.
//   cnf(f)                clauses (sorted arrays of literal keys "+a" / "-a"), tautologies dropped; { bot } is the empty clause.
//   resolve(clauses)      given-clause saturation with forward and backward subsumption. Returns { unsat: true, proof } where proof is the list
//                         of input and resolvent steps that reach the empty clause, or { unsat: false, saturated }. The bound MAX_CLAUSES is
//                         declared; past it the search throws (it never answers "satisfiable" for a search it did not finish).
//   checkRefutation(input, proof)   replays every step: an input step is an input clause, a resolvent is the resolvent of its parents on its pivot.
//   proves(premises, goal)          refutes premises together with the negated goal.
// Natural deduction: a proof is an array of lines { f, rule, refs, depth } (line numbers are 1-based). Rules: premise, assume, R (reiteration),
//   andI, andE, orI, orE, impI, impE, notI, notE (from A and not A, bot), RAA (from a subproof assuming not A and reaching bot, A).
//   A subproof is referred to as [first, last]; it must start with `assume`, end at its own last line, be closed, and sit in a scope open where
//   it is cited. A cited line must be earlier and in a scope still open. check(proof) -> { ok, errors, premises, conclusion }.
//   findProof(premises, goal, { maxDepth })   a goal-directed intercalation search (introductions on the goal, eliminations on what is at
//   hand, RAA for atoms and disjunctions, iterative deepening). It returns a proof or null; null means NOT FOUND WITHIN THE DECLARED BOUND,
//   never "unprovable". Every proof it returns is passed through check() before it is returned.
// What it is NOT: reading premises out of prose is khora's reader and a typed gap here; first-order quantifiers, equality and unification are
// not here (propositional only).
export const MAX_CLAUSES = 20000;
export const DEFAULT_MAX_DEPTH = 10;
const fkey = (f) => JSON.stringify(f);
const same = (f, g) => fkey(f) === fkey(g);
export const BOT = Object.freeze({ bot: true });

// ---- clausal form ----
const normClause = (lits) => { const s = [...new Set(lits)].sort(); for (const l of s) if (s.includes((l[0] === "+" ? "-" : "+") + l.slice(1))) return null; return s; };
const disj = (C1, C2) => { const out = []; for (const a of C1) for (const b of C2) { const c = normClause([...a, ...b]); if (c) out.push(c); } return out; };
function cnfOf(f, positive) {
  if (!f || typeof f !== "object") throw new TypeError("proof-search: a formula is { atom } | { not } | { and } | { or } | { imp } | { bot }");
  if (f.atom !== undefined) return [[(positive ? "+" : "-") + f.atom]];
  if (f.bot) return positive ? [[]] : [];
  if (f.not) return cnfOf(f.not, !positive);
  if (f.and) return positive ? [...cnfOf(f.and[0], true), ...cnfOf(f.and[1], true)] : disj(cnfOf(f.and[0], false), cnfOf(f.and[1], false));
  if (f.or) return positive ? disj(cnfOf(f.or[0], true), cnfOf(f.or[1], true)) : [...cnfOf(f.or[0], false), ...cnfOf(f.or[1], false)];
  if (f.imp) return positive ? disj(cnfOf(f.imp[0], false), cnfOf(f.imp[1], true)) : [...cnfOf(f.imp[0], true), ...cnfOf(f.imp[1], false)];
  throw new TypeError("proof-search: a formula is { atom } | { not } | { and } | { or } | { imp } | { bot }");
}
const ckey = (c) => c.join(" ");
export function cnf(f) { const seen = new Set(), out = []; for (const c of cnfOf(f, true)) { const c2 = normClause(c); if (c2 && !seen.has(ckey(c2))) { seen.add(ckey(c2)); out.push(c2); } } return out; }
const subsumes = (a, b) => a.length <= b.length && a.every((l) => b.includes(l));
const comp = (l) => (l[0] === "+" ? "-" : "+") + l.slice(1);

/** resolve(clauses) -> { unsat: true, proof: [{ id, clause, from, pivot }] } | { unsat: false, saturated: [clause] } */
export function resolve(clauses) {
  const store = [], unprocessed = [], processed = [];
  const add = (clause, from, pivot) => { const id = store.length; store.push({ id, clause, from, pivot }); return id; };
  const proofOf = (id) => { const need = new Set(), visit = (i) => { if (need.has(i)) return; need.add(i); if (store[i].from) store[i].from.forEach(visit); }; visit(id); return [...need].sort((a, b) => a - b).map((i) => store[i]); };
  for (const c of clauses) { const n = normClause(c); if (!n) continue; const id = add(n, null, null); if (!n.length) return { unsat: true, proof: proofOf(id) }; unprocessed.push(id); }
  while (unprocessed.length) {
    unprocessed.sort((a, b) => store[a].clause.length - store[b].clause.length || a - b);
    const g = unprocessed.shift(), G = store[g].clause;
    if (processed.some((p) => subsumes(store[p].clause, G))) continue;   // forward subsumption
    for (let i = processed.length - 1; i >= 0; i -= 1) if (subsumes(G, store[processed[i]].clause)) processed.splice(i, 1);   // backward
    processed.push(g);
    for (const p of processed) for (const l of G) {
      const P = store[p].clause; if (!P.includes(comp(l))) continue;
      const res = normClause([...G.filter((x) => x !== l), ...P.filter((x) => x !== comp(l))]); if (!res) continue;
      if (processed.some((q) => subsumes(store[q].clause, res)) || unprocessed.some((q) => subsumes(store[q].clause, res))) continue;
      const id = add(res, [g, p], l.slice(1));
      if (!res.length) return { unsat: true, proof: proofOf(id) };
      if (store.length > MAX_CLAUSES) throw new RangeError(`proof-search: more than ${MAX_CLAUSES} clauses (the declared bound); the search is not finished`);
      unprocessed.push(id);
    }
  }
  return { unsat: false, saturated: processed.map((i) => store[i].clause) };
}
/** checkRefutation(input, proof) -> { ok, why } */
export function checkRefutation(input, proof) {
  const inputs = new Set(input.map((c) => normClause(c)).filter(Boolean).map(ckey)), byId = new Map();
  for (const s of proof) {
    if (!s.from) { if (!inputs.has(ckey(s.clause))) return { ok: false, why: `step ${s.id} is not an input clause` }; }
    else {
      const [a, b] = s.from.map((i) => byId.get(i)); if (!a || !b) return { ok: false, why: `step ${s.id} cites a step not earlier in the proof` };
      const x = "+" + s.pivot, y = "-" + s.pivot, [P, N] = a.clause.includes(x) && b.clause.includes(y) ? [a, b] : b.clause.includes(x) && a.clause.includes(y) ? [b, a] : [null, null];
      if (!P) return { ok: false, why: `step ${s.id}: the parents do not clash on ${s.pivot}` };
      const want = normClause([...P.clause.filter((l) => l !== x), ...N.clause.filter((l) => l !== y)]);
      if (!want || ckey(want) !== ckey(s.clause)) return { ok: false, why: `step ${s.id} is not the resolvent of its parents` };
    }
    byId.set(s.id, s);
  }
  const last = proof[proof.length - 1]; if (!last || last.clause.length) return { ok: false, why: "the proof does not end in the empty clause" };
  return { ok: true, why: null };
}
export const proves = (premises, goal) => resolve([...premises, { not: goal }].flatMap(cnf));

// ---- natural deduction: the checker ----
export function check(proof) {
  const errors = [], err = (n, why) => errors.push({ line: n, why });
  if (!Array.isArray(proof) || !proof.length) return { ok: false, errors: [{ line: 0, why: "an empty proof" }], premises: [], conclusion: null };
  const chain = [], scopeOf = [], scopes = [];   // chain[k]: open scope ids at line k; scopeOf[k]: innermost scope
  let stack = [];
  proof.forEach((L, i) => {
    const n = i + 1, d = L.depth;
    if (!Number.isInteger(d) || d < 0) { err(n, "a depth is a whole number"); chain[n] = stack.slice(); scopeOf[n] = stack[stack.length - 1] ?? null; return; }
    if (L.rule === "assume") { if (d < 1 || d > stack.length + 1) err(n, "an assumption opens exactly one new subproof"); stack = stack.slice(0, Math.max(0, d - 1)); const id = scopes.length; scopes.push({ id, start: n, last: n, parent: stack.slice() }); stack.push(id); }
    else { if (d > stack.length) err(n, "a line deeper than the open subproofs"); stack = stack.slice(0, d); }
    chain[n] = stack.slice(); scopeOf[n] = stack[stack.length - 1] ?? null;
    for (const s of stack) scopes[s].last = n;
  });
  const prefix = (a, b) => a.length <= b.length && a.every((x, i) => b[i] === x);
  const line = (k, r) => { if (!Number.isInteger(r) || r < 1 || r >= k) return null; return prefix(chain[r], chain[k]) ? proof[r - 1].f : null; };
  const sub = (k, ref) => {
    if (!Array.isArray(ref) || ref.length !== 2) return null; const [a, b] = ref;
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a || b >= k || proof[a - 1].rule !== "assume") return null;
    const s = scopes.find((x) => x.start === a); if (!s || s.last !== b || scopeOf[b] !== s.id || chain[k].includes(s.id) || !prefix(s.parent, chain[k])) return null;
    return { A: proof[a - 1].f, end: proof[b - 1].f };
  };
  proof.forEach((L, i) => {
    const n = i + 1, f = L.f, refs = L.refs || [], R = (j) => line(n, refs[j]), S = (j) => sub(n, refs[j]);
    if (!f || typeof f !== "object") return err(n, "no formula");
    const ok = (() => {
      switch (L.rule) {
        case "premise": return L.depth === 0 && refs.length === 0;
        case "assume": return refs.length === 0;
        case "R": { const a = R(0); return !!a && same(a, f); }
        case "andI": { const a = R(0), b = R(1); return !!(a && b && f.and && same(f.and[0], a) && same(f.and[1], b)); }
        case "andE": { const a = R(0); return !!(a && a.and && (same(a.and[0], f) || same(a.and[1], f))); }
        case "orI": { const a = R(0); return !!(a && f.or && (same(f.or[0], a) || same(f.or[1], a))); }
        case "orE": { const a = R(0), s1 = S(1), s2 = S(2); return !!(a && a.or && s1 && s2 && same(s1.A, a.or[0]) && same(s2.A, a.or[1]) && same(s1.end, f) && same(s2.end, f)); }
        case "impI": { const s = S(0); return !!(s && f.imp && same(s.A, f.imp[0]) && same(s.end, f.imp[1])); }
        case "impE": { const a = R(0), b = R(1); return !!(a && b && ((a.imp && same(a.imp[0], b) && same(a.imp[1], f)) || (b.imp && same(b.imp[0], a) && same(b.imp[1], f)))); }
        case "notI": { const s = S(0); return !!(s && f.not && same(s.A, f.not) && s.end.bot); }
        case "notE": { const a = R(0), b = R(1); return !!(f.bot && a && b && ((b.not && same(b.not, a)) || (a.not && same(a.not, b)))); }
        case "RAA": { const s = S(0); return !!(s && s.A.not && same(s.A.not, f) && s.end.bot); }
        default: return false;
      }
    })();
    if (!ok) err(n, `${L.rule} does not justify this line`);
  });
  const last = proof[proof.length - 1];
  if (last.depth !== 0) err(proof.length, "the last line is inside an open subproof");
  return { ok: errors.length === 0, errors, premises: proof.filter((L) => L.rule === "premise").map((L) => L.f), conclusion: last.depth === 0 ? last.f : null };
}
/** a proof proves the sequent when it checks, its premises are among the given ones, and it concludes the goal */
export function checkSequent(proof, premises, goal) {
  const c = check(proof); return c.ok && c.premises.every((q) => premises.some((g) => same(g, q))) && !!c.conclusion && same(c.conclusion, goal);
}

// ---- natural deduction: the finder ----
const hyp = (f) => ({ k: "hyp", f });
function closeCtx(ctx) {
  for (let changed = true; changed;) {
    changed = false;
    for (const pl of [...ctx.values()]) {
      const f = pl.f, put = (g, plan) => { if (!ctx.has(fkey(g))) { ctx.set(fkey(g), plan); changed = true; } };
      if (f.and) { put(f.and[0], { k: "andE", f: f.and[0], src: pl }); put(f.and[1], { k: "andE", f: f.and[1], src: pl }); }
      if (f.imp && ctx.has(fkey(f.imp[0]))) put(f.imp[1], { k: "impE", f: f.imp[1], imp: pl, ant: ctx.get(fkey(f.imp[0])) });
      if (f.not && ctx.has(fkey(f.not))) put(BOT, { k: "notE", f: BOT, a: ctx.get(fkey(f.not)), na: pl });
    }
  }
  return ctx;
}
const extend = (ctx, plans) => { const c = new Map(ctx); for (const pl of plans) if (!c.has(fkey(pl.f))) c.set(fkey(pl.f), pl); return closeCtx(c); };

function search(ctx, goal, d, failed) {
  const gk = fkey(goal); if (ctx.has(gk)) return ctx.get(gk);
  if (ctx.has(fkey(BOT))) return { k: "efq", f: goal, bot: ctx.get(fkey(BOT)) };
  if (d <= 0) return null;
  const state = gk + "|" + [...ctx.keys()].sort().join(","); if ((failed.get(state) ?? -1) >= d) return null;
  const go = () => {
    if (goal.and) { const a = search(ctx, goal.and[0], d - 1, failed); if (!a) return null; const b = search(ctx, goal.and[1], d - 1, failed); return b && { k: "andI", f: goal, a, b }; }
    if (goal.imp) { const body = search(extend(ctx, [hyp(goal.imp[0])]), goal.imp[1], d - 1, failed); return body && { k: "impI", f: goal, A: goal.imp[0], body }; }
    if (goal.not) { const body = search(extend(ctx, [hyp(goal.not)]), BOT, d - 1, failed); return body && { k: "notI", f: goal, A: goal.not, body }; }
    if (goal.or) for (const side of [0, 1]) { const inner = search(ctx, goal.or[side], d - 1, failed); if (inner) return { k: "orI", f: goal, inner }; }
    for (const pl of ctx.values()) {   // eliminations on what is at hand
      const f = pl.f;
      if (f.or && !ctx.has(fkey(f.or[0])) && !ctx.has(fkey(f.or[1]))) {
        const L = search(extend(ctx, [hyp(f.or[0])]), goal, d - 1, failed); if (!L) continue;
        const Rr = search(extend(ctx, [hyp(f.or[1])]), goal, d - 1, failed); if (Rr) return { k: "orE", f: goal, dis: pl, A: f.or[0], B: f.or[1], left: L, right: Rr };
      }
      if (f.imp && !ctx.has(fkey(f.imp[1])) && !ctx.has(fkey(f.imp[0]))) {
        const a = search(ctx, f.imp[0], d - 1, failed); if (!a) continue;
        const r = search(extend(ctx, [{ k: "impE", f: f.imp[1], imp: pl, ant: a }]), goal, d - 1, failed); if (r) return r;
      }
      if (goal.bot && f.not && !f.not.bot) { const x = search(ctx, f.not, d - 1, failed); if (x) return { k: "notE", f: BOT, a: x, na: pl }; }
    }
    if ((goal.atom !== undefined || goal.or) && !ctx.has(fkey({ not: goal }))) { const body = search(extend(ctx, [hyp({ not: goal })]), BOT, d - 1, failed); if (body) return { k: "raa", f: goal, body }; }
    return null;
  };
  const out = go(); if (!out) failed.set(state, d); return out;
}

function emit(plan, premises) {
  const lines = [], scopes = [new Map()];
  const lookup = (k) => { for (let i = scopes.length - 1; i >= 0; i -= 1) if (scopes[i].has(k)) return scopes[i].get(k); return null; };
  const push = (L) => { lines.push(L); const n = lines.length; scopes[scopes.length - 1].set(fkey(L.f), n); return n; };
  const sub = (A, body, depth) => {
    scopes.push(new Map()); const a = push({ f: A, rule: "assume", refs: [], depth: depth + 1 });
    let r = go(body, depth + 1); if (r < a) r = push({ f: body.f, rule: "R", refs: [r], depth: depth + 1 });
    scopes.pop(); return [a, lines.length];
  };
  const go = (pl, depth) => {
    const known = lookup(fkey(pl.f)); if (known) return known;
    switch (pl.k) {
      case "hyp": throw new Error("proof-search: internal: a hypothesis that is not on a line");
      case "andE": { const s = go(pl.src, depth); return push({ f: pl.f, rule: "andE", refs: [s], depth }); }
      case "impE": { const i = go(pl.imp, depth), a = go(pl.ant, depth); return push({ f: pl.f, rule: "impE", refs: [i, a], depth }); }
      case "notE": { const a = go(pl.a, depth), n = go(pl.na, depth); return push({ f: BOT, rule: "notE", refs: [a, n], depth }); }
      case "andI": { const a = go(pl.a, depth), b = go(pl.b, depth); return push({ f: pl.f, rule: "andI", refs: [a, b], depth }); }
      case "orI": { const a = go(pl.inner, depth); return push({ f: pl.f, rule: "orI", refs: [a], depth }); }
      case "impI": { const s = sub(pl.A, pl.body, depth); return push({ f: pl.f, rule: "impI", refs: [s], depth }); }
      case "notI": { const s = sub(pl.A, pl.body, depth); return push({ f: pl.f, rule: "notI", refs: [s], depth }); }
      case "raa": { const s = sub({ not: pl.f }, pl.body, depth); return push({ f: pl.f, rule: "RAA", refs: [s], depth }); }
      case "orE": { const i = go(pl.dis, depth), s1 = sub(pl.A, pl.left, depth), s2 = sub(pl.B, pl.right, depth); return push({ f: pl.f, rule: "orE", refs: [i, s1, s2], depth }); }
      case "efq": { if (pl.f.bot) return go(pl.bot, depth); const s = pl.f.not ? sub(pl.f.not, pl.bot, depth) : sub({ not: pl.f }, pl.bot, depth); return push({ f: pl.f, rule: pl.f.not ? "notI" : "RAA", refs: [s], depth }); }
      default: throw new Error("proof-search: internal: unknown plan " + pl.k);
    }
  };
  for (const q of premises) push({ f: q, rule: "premise", refs: [], depth: 0 });
  const r = go(plan, 0); if (r !== lines.length) push({ f: plan.f, rule: "R", refs: [r], depth: 0 });
  return lines;
}

/** findProof(premises, goal, { maxDepth }) -> Fitch lines that check, or null (not found within the declared bound). */
export function findProof(premises, goal, { maxDepth = DEFAULT_MAX_DEPTH } = {}) {
  const ctx = closeCtx(new Map(premises.map((q) => [fkey(q), hyp(q)])));
  for (let d = 0; d <= maxDepth; d += 1) {
    const plan = search(ctx, goal, d, new Map());
    if (plan) { const proof = emit(plan, premises); if (!checkSequent(proof, premises, goal)) throw new Error("proof-search: internal: the finder built a proof the checker rejects"); return proof; }
  }
  return null;
}
