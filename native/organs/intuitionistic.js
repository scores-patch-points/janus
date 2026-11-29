// janus/native/organs/intuitionistic.js — intuitionistic propositional provability two ways: a terminating sequent prover and a Kripke countermodel search.
// Giver: Stanford Encyclopedia of Philosophy, "Intuitionistic Logic" (sep:logic-intuitionistic), §1 "Rejection of Tertium Non Datur";
// with Dyckhoff, "Contraction-free sequent calculi for intuitionistic logic", JSL 57 (1992) (the calculus G4ip, also called LJT) and Kripke (1965).
//
// A formula is { atom } | { bot: true } | { not } | { and: [f, g] } | { or: [f, g] } | { imp: [f, g] }; not A is read as A -> bot.
// Method 1, prove(premises, conclusion): G4ip. Invertible rules first (and-left, or-left, imp-right, and-right, and the left rules for p -> B with p
//   present, (C and D) -> B, (C or D) -> B, bot -> B), then the choices (or-right, and the left rule for (C -> D) -> B, whose left premise is
//   Gamma, D -> B |- C -> D). Every rule lowers Dyckhoff's weight, so search terminates with no loop check.
// Method 2, countermodel(premises, conclusion, maxWorlds): every rooted finite poset with up to maxWorlds worlds (root 0, an order that only climbs
//   in index) and every persistent (upward-closed) valuation; it returns a model whose root forces every premise and not the conclusion, or null.
//   Bounded: null means "none up to this size", not "valid".
// What it is NOT: a theorem about a formula outside the propositional language; not first-order or Heyting arithmetic; not a reader of sentences.
// It does not argue for or against the rejection of excluded middle; it computes what the intuitionistic calculus derives.
export const BOT = Object.freeze({ bot: true });
export const p = (a) => ({ atom: a });
export const not = (f) => ({ not: f });
export const and = (f, g) => ({ and: [f, g] });
export const or = (f, g) => ({ or: [f, g] });
export const imp = (f, g) => ({ imp: [f, g] });

const SHAPE = "intuitionistic: a formula is { atom } | { bot } | { not } | { and } | { or } | { imp }";
export function atomsOf(f, acc = new Set()) {
  if (f === null || typeof f !== "object") throw new TypeError(SHAPE);
  if (f.atom !== undefined) acc.add(f.atom);
  else if (f.bot) { /* no atom */ }
  else if (f.not) atomsOf(f.not, acc);
  else if (f.and || f.or || f.imp) { const [x, y] = f.and || f.or || f.imp; atomsOf(x, acc); atomsOf(y, acc); }
  else throw new TypeError(SHAPE);
  return acc;
}
/** not A becomes A -> bot, so the prover and the forcing relation meet one negation */
export function desugar(f) {
  atomsOf(f);
  if (f.atom !== undefined || f.bot) return f;
  if (f.not) return imp(desugar(f.not), BOT);
  if (f.and) return and(desugar(f.and[0]), desugar(f.and[1]));
  if (f.or) return or(desugar(f.or[0]), desugar(f.or[1]));
  return imp(desugar(f.imp[0]), desugar(f.imp[1]));
}
const key = (f) => JSON.stringify(f);
const same = (a, b) => key(a) === key(b);

function g4(gamma, c, memo) {
  const k = gamma.map(key).sort().join("|") + "=>" + key(c);
  if (memo.has(k)) return memo.get(k);
  const r = g4step(gamma, c, memo); memo.set(k, r); return r;
}
function without(gamma, i) { return gamma.slice(0, i).concat(gamma.slice(i + 1)); }
function g4step(G, C, memo) {
  if (G.some((f) => f.bot)) return true;
  if (C.atom !== undefined && G.some((f) => same(f, C))) return true;
  // invertible left rules
  for (let i = 0; i < G.length; i += 1) {
    const f = G[i], rest = without(G, i);
    if (f.and) return g4([...rest, f.and[0], f.and[1]], C, memo);
    if (f.or) return g4([...rest, f.or[0]], C, memo) && g4([...rest, f.or[1]], C, memo);
    if (f.imp) {
      const [A, B] = f.imp;
      if (A.atom !== undefined && rest.some((g) => same(g, A))) return g4([...rest, B], C, memo);
      if (A.bot) return g4(rest, C, memo);
      if (A.and) return g4([...rest, imp(A.and[0], imp(A.and[1], B))], C, memo);
      if (A.or) return g4([...rest, imp(A.or[0], B), imp(A.or[1], B)], C, memo);
    }
  }
  // invertible right rules
  if (C.and) return g4(G, C.and[0], memo) && g4(G, C.and[1], memo);
  if (C.imp) return g4([...G, C.imp[0]], C.imp[1], memo);
  // the choices
  if (C.or && (g4(G, C.or[0], memo) || g4(G, C.or[1], memo))) return true;
  for (let i = 0; i < G.length; i += 1) {
    const f = G[i];
    if (f.imp && f.imp[0].imp) {
      const [[D1, D2], B] = [f.imp[0].imp, f.imp[1]], rest = without(G, i);
      if (g4([...rest, imp(D2, B)], imp(D1, D2), memo) && g4([...rest, B], C, memo)) return true;
    }
  }
  return false;
}
/** prove(premises, conclusion) -> boolean: G4ip derives premises |- conclusion. */
export function prove(premises, conclusion) {
  return g4(premises.map(desugar), desugar(conclusion), new Map());
}

// ---- Kripke models ----
/** every rooted poset on n worlds whose order only climbs in index: an array of up-sets, up[w] = the worlds w sees (itself included) */
export function rootedPosets(n) {
  const pairs = []; for (let i = 0; i < n; i += 1) for (let j = i + 1; j < n; j += 1) pairs.push([i, j]);
  const out = [];
  for (let m = 0; m < 2 ** pairs.length; m += 1) {
    const le = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j));
    pairs.forEach(([i, j], b) => { if ((m >> b) & 1) le[i][j] = true; });
    let ok = true;
    for (let i = 0; i < n && ok; i += 1) for (let j = 0; j < n && ok; j += 1) for (let k = 0; k < n && ok; k += 1) if (le[i][j] && le[j][k] && !le[i][k]) ok = false;
    for (let j = 0; j < n && ok; j += 1) if (!le[0][j]) ok = false;
    if (ok) out.push(le.map((row) => row.flatMap((x, j) => (x ? [j] : []))));
  }
  return out;
}
/** forces(model, w, f): model = { up, val } with val[atom] a Set of worlds closed upward. */
export function forces(M, w, f) {
  if (f.bot) return false;
  if (f.atom !== undefined) return M.val[f.atom].has(w);
  if (f.not) return M.up[w].every((v) => !forces(M, v, f.not));
  if (f.and) return forces(M, w, f.and[0]) && forces(M, w, f.and[1]);
  if (f.or) return forces(M, w, f.or[0]) || forces(M, w, f.or[1]);
  if (f.imp) return M.up[w].every((v) => !forces(M, v, f.imp[0]) || forces(M, v, f.imp[1]));
  throw new TypeError(SHAPE);
}
const upSets = (up, n) => { const out = []; for (let m = 0; m < 2 ** n; m += 1) { const s = new Set(); for (let w = 0; w < n; w += 1) if ((m >> w) & 1) s.add(w); if ([...s].every((w) => up[w].every((v) => s.has(v)))) out.push(s); } return out; };
export const MAX_WORLDS = 5;
/** countermodel(premises, conclusion, maxWorlds = 4) -> { up, val } | null (none up to maxWorlds). */
export function countermodel(premises, conclusion, maxWorlds = 4) {
  if (maxWorlds > MAX_WORLDS) throw new RangeError(`intuitionistic: at most ${MAX_WORLDS} worlds (every poset and persistent valuation is enumerated)`);
  const atoms = [...new Set([...premises, conclusion].flatMap((f) => [...atomsOf(f)]))].sort();
  for (let n = 1; n <= maxWorlds; n += 1) for (const up of rootedPosets(n)) {
    const U = upSets(up, n);
    for (let m = 0; m < U.length ** atoms.length; m += 1) {
      const val = {}; let x = m; for (const a of atoms) { val[a] = U[x % U.length]; x = Math.floor(x / U.length); }
      const M = { up, val };
      if (premises.every((f) => forces(M, 0, f)) && !forces(M, 0, conclusion)) return M;
    }
  }
  return null;
}
