// janus/native/organs/default-logic.js — Reiter default theories over propositional literals, and a skeptical inheritance network with specificity.
// No model, no reader, no imports.
// Givers (priors/reasoning-taxonomy.json): sep:logic-nonmonotonic «3.4 Default logic» (Reiter's defaults prerequisite : justification / consequent,
// extensions as fixpoints, credulous and skeptical consequence, the Nixon diamond) and «3.2 Inheritance networks» (Tweety, specificity);
// sep:reasoning-defeasible «4.2 Semantic Inheritance Networks» (paths, conflict, preemption by the more specific path).
//
// THE LANGUAGE is literals: { atom, pos }. Th(S) of a set of literals is S when it holds no complementary pair, else every literal of the language
// (the inconsistent extension). Over literals that IS classical consequence: a consistent set of literals entails a literal iff it contains it.
// A strict rule ("penguins are birds") is a default with no justification (penguin : / bird), Reiter's inference rule: it does NOT contrapose.
// A default is { pre: [lit...], just: [lit...], cons: [lit...] } (each array a conjunction; an empty pre is the truth constant). Normal: just = cons.
//   gamma(T, E)         the least set holding W, closed under Th, and under every default whose pre is in it and no justification is refuted by E
//   extensions(T)       every E with gamma(T, E) = E (Reiter's fixpoint), found by testing E = Th(W u cons(G)) for each subset G of D (MAX_DEFAULTS)
//   consequence(T, l)   credulous (in some extension) and skeptical (in every extension; a typed gap `no_extension` when there is none)
// THE NETWORK is { links: [{ from, to, pos }] }, acyclic, no node linked to another both ways. inherits(net, x, z) follows Horty, Thomason and
// Touretzky's skeptical inheritance with off-path preemption (as presented in Horty 1994, the account SEP's §4.2 surveys; received, not hashed):
// a compound path x ~ y -> z is supported when x ~ y is, y -> z is a link, x has no direct contrary link to z, and every supported conflicting path
// x ~ v with v -/-> z is preempted by some m with m -> z where m = x or a supported path runs x ~ m ~ v (m is more specific than v).
// WHAT THIS IS NOT: not first-order default logic (no variables, no disjunctive W); not a reading of "typically" in a text (defaults and links are the
// caller's, structured); not a claim about which nonmonotonic system is right (SEP surveys the disputes; this computes what each definition gives).
import { STATUS } from "./eo.js";
export const MAX_DEFAULTS = 14;   // declared bound: extensions() tests 2^|D| candidate generating sets

export const lit = (atom, pos = true) => Object.freeze({ atom, pos });
export const neg = (l) => lit(l.atom, !l.pos);
const key = (l) => (l.pos ? "+" : "-") + l.atom;
const unkey = (k) => lit(k.slice(1), k[0] === "+");
export const def = (pre, just, cons) => Object.freeze({ pre, just, cons });
export const normal = (pre, cons) => def(pre, cons, cons);

function checkTheory(T) {
  if (!T || !Array.isArray(T.W) || !Array.isArray(T.D)) throw new TypeError("default-logic: a theory is { W: [lit], D: [default] }");
  for (const d of T.D) for (const part of ["pre", "just", "cons"]) if (!Array.isArray(d[part])) throw new TypeError("default-logic: a default is { pre, just, cons }, each an array of literals");
  if (T.D.length > MAX_DEFAULTS) throw new RangeError(`default-logic: at most ${MAX_DEFAULTS} defaults (every subset is tested)`);
}
export function atomsOfTheory(T, extra = []) {
  const s = new Set(); const take = (l) => { if (!l || typeof l.atom !== "string" || typeof l.pos !== "boolean") throw new TypeError("default-logic: a literal is { atom, pos }"); s.add(l.atom); };
  T.W.forEach(take); T.D.forEach((d) => [...d.pre, ...d.just, ...d.cons].forEach(take)); extra.forEach(take); return [...s].sort();
}
/** Th over literals: { keys: Set, inconsistent } ; an inconsistent set is closed to every literal of the language. */
export function th(lits, atoms) {
  const ks = new Set(lits.map(key)), inconsistent = [...ks].some((k) => ks.has((k[0] === "+" ? "-" : "+") + k.slice(1)));
  return { keys: inconsistent ? new Set(atoms.flatMap((a) => ["+" + a, "-" + a])) : ks, inconsistent };
}
const holds = (S, l) => S.keys.has(key(l));
const sameSet = (A, B) => A.keys.size === B.keys.size && [...A.keys].every((k) => B.keys.has(k));

/** Reiter's Gamma: the least closed set containing W and closed under the defaults whose justifications E does not refute. */
export function gamma(T, E, atoms = atomsOfTheory(T)) {
  let S = th(T.W, atoms), grew = true; const used = new Set();
  while (grew) {
    grew = false;
    T.D.forEach((d, i) => {
      if (used.has(i) || !d.pre.every((l) => holds(S, l)) || d.just.some((b) => holds(E, neg(b)))) return;
      used.add(i); S = th([...[...S.keys].map(unkey), ...d.cons], atoms); grew = true;
    });
  }
  return { ...S, generating: [...used].sort((a, b) => a - b) };
}
/** every extension: { lits, inconsistent, generating (indices into D) }, deduplicated, in a canonical order. */
export function extensions(T) {
  checkTheory(T); const atoms = atomsOfTheory(T), seen = new Map();
  for (let m = 0; m < 2 ** T.D.length; m += 1) {
    const cons = T.D.flatMap((d, i) => ((m >> i) & 1 ? d.cons : []));
    const E = th([...T.W, ...cons], atoms), G = gamma(T, E, atoms);
    if (sameSet(E, G)) { const k = [...E.keys].sort().join(","); if (!seen.has(k)) seen.set(k, { lits: [...E.keys].sort().map(unkey), keys: [...E.keys].sort(), inconsistent: E.inconsistent, generating: G.generating }); }
  }
  return [...seen.values()].sort((a, b) => (a.keys.join() < b.keys.join() ? -1 : 1));
}
/** credulous and skeptical consequence of a literal. */
export function consequence(T, l) {
  const X = extensions(T), inE = X.map((e) => e.keys.includes(key(l)));
  return { extensions: X.length, credulous: inE.some(Boolean), skeptical: X.length ? inE.every(Boolean) : null, gap: X.length ? null : "no_extension" };
}
export const isNormal = (T) => T.D.every((d) => d.just.length === d.cons.length && d.just.every((b) => d.cons.some((c) => key(c) === key(b))));

// ---- the worked cases (SEP §3.2, §3.4) ----
const P = (a) => lit(a), N = (a) => lit(a, false);
export const EXAMPLES = Object.freeze({
  // Tweety with strict rules: penguin, penguin : / bird, penguin : / not flies, bird : flies / flies  -> one extension, flies refuted
  tweety: { W: [P("penguin")], D: [def([P("penguin")], [], [P("bird")]), def([P("penguin")], [], [N("flies")]), normal([P("bird")], [P("flies")])] },
  // Tweety with BOTH rules defeasible and normal: two extensions; plain default logic has no specificity
  tweetyNormal: { W: [P("penguin")], D: [def([P("penguin")], [], [P("bird")]), normal([P("penguin")], [N("flies")]), normal([P("bird")], [P("flies")])] },
  // the semi-normal repair: bird : flies and not penguin / flies  -> one extension again
  tweetySemiNormal: { W: [P("penguin")], D: [def([P("penguin")], [], [P("bird")]), normal([P("penguin")], [N("flies")]), def([P("bird")], [P("flies"), N("penguin")], [P("flies")])] },
  // the Nixon diamond: two extensions; pacifist credulously, not skeptically
  nixon: { W: [P("quaker"), P("republican")], D: [normal([P("quaker")], [P("pacifist")]), normal([P("republican")], [N("pacifist")])] },
  // a non-normal theory with no extension:  : p / not p
  noExtension: { W: [], D: [def([], [P("p")], [N("p")])] },
});

// ---- inheritance networks ----
function checkNet(net) {
  if (!net || !Array.isArray(net.links)) throw new TypeError("default-logic: a network is { links: [{ from, to, pos }] }");
  const out = new Map(); for (const { from, to, pos } of net.links) { if (typeof pos !== "boolean" || from === to) throw new TypeError("default-logic: a link is { from, to, pos } between two nodes"); if (!out.has(from)) out.set(from, []); out.get(from).push(to); }
  const pairs = new Set(net.links.map((l) => l.from + "\u0000" + l.to)); if (pairs.size !== net.links.length) throw new TypeError("default-logic: two links between one ordered pair of nodes");
  const state = new Map(), visit = (u) => { if (state.get(u) === 1) throw new RangeError("default-logic: the network has a cycle"); if (state.get(u) === 2) return; state.set(u, 1); (out.get(u) || []).forEach(visit); state.set(u, 2); };
  [...out.keys()].forEach(visit);
}
export function inheritanceReasoner(net, { preemption = true } = {}) {
  checkNet(net);
  const link = (a, b, pos) => net.links.some((l) => l.from === a && l.to === b && l.pos === pos);
  const posOut = (a) => net.links.filter((l) => l.from === a && l.pos).map((l) => l.to);
  const memo = new Map();
  const positivePaths = (x) => { const out = [], go = (path) => { out.push(path); for (const y of posOut(path[path.length - 1])) go([...path, y]); }; go([x]); return out.filter((p) => p.length >= 2); };
  /** supports(nodes, pos): the path nodes[0] ~ ... ~ nodes[-2] then a link of polarity pos to nodes[-1]; every earlier link positive. */
  function supports(nodes, pos) {
    const k = nodes.join("\u0000") + (pos ? "+" : "-"); if (memo.has(k)) return memo.get(k);
    let ok;
    const x = nodes[0], y = nodes[nodes.length - 2], z = nodes[nodes.length - 1];
    if (nodes.length === 2) ok = link(x, z, pos);
    else {
      ok = supports(nodes.slice(0, -1), true) && link(y, z, pos) && !link(x, z, !pos);
      if (ok) {
        // only paths ending at a node that links to z are consulted: such a node precedes z, so the recursion descends the order and ends
        const toLinkers = positivePaths(x).filter((p) => link(p[p.length - 1], z, true) || link(p[p.length - 1], z, false)).filter((p) => supports(p, true));
        const conflictors = [...new Set(toLinkers.filter((p) => link(p[p.length - 1], z, !pos)).map((p) => p[p.length - 1]))];
        const throughTo = (m, v) => toLinkers.some((p) => p[p.length - 1] === v && p.indexOf(m) >= 0 && p.indexOf(m) < p.length - 1);
        if (!preemption) ok = conflictors.length === 0;
        else ok = conflictors.every((v) => net.links.some((l) => l.to === z && l.pos === pos && (l.from === x || throughTo(l.from, v))));
      }
    }
    memo.set(k, ok); return ok;
  }
  /** inherits(x, z): "positive" | "negative" | "neither", with a witnessing path. */
  function inherits(x, z) {
    const cand = [[x], ...positivePaths(x)];
    for (const pos of [true, false]) for (const p of cand) if (p[p.length - 1] !== z && link(p[p.length - 1], z, pos) && supports([...p, z], pos)) return { status: STATUS.bond, sign: pos ? "+" : "-", path: [...p, z] };
    return { status: STATUS.untaken, sign: null, path: null };
  }
  return { supports, inherits };
}
export const inherits = (net, x, z, opts) => inheritanceReasoner(net, opts).inherits(x, z);
export const NETWORKS = Object.freeze({
  tweety: { links: [{ from: "tweety", to: "penguin", pos: true }, { from: "penguin", to: "bird", pos: true }, { from: "bird", to: "flies", pos: true }, { from: "penguin", to: "flies", pos: false }] },
  nixon: { links: [{ from: "nixon", to: "quaker", pos: true }, { from: "nixon", to: "republican", pos: true }, { from: "quaker", to: "pacifist", pos: true }, { from: "republican", to: "pacifist", pos: false }] },
});
