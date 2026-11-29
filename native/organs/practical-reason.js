// janus/native/organs/practical-reason.js — PRACTICAL REASON beyond maximizing: what follows, for what to do, from declared goals, actions and preferences.
// No model, no reader. Imports only the exact-fraction helpers of bayes.js; every comparison of value is exact (BigInt fractions), never a float.
//
// Giver (priors/reasoning-taxonomy.json, row T2; a hashed SEP page, the headings verbatim):
//   sep:practical-reason «4. Instrumental and Structural Rationality»  means-end reasoning (the instrumental principle) and the coherence of preferences
//   sep:practical-reason «5. Maximizing Rationality»                   maximizing set beside satisficing (an option that is good enough) and many criteria
//
// Three organs, each over STRUCTURED input only:
//   (a) INSTRUMENTAL  plan({ init, goal, actions, bound })   STRIPS over atoms: a state is a set of atoms; an action { id, pre, add, del } applies when every
//                     atom of `pre` holds, and yields (state - del) + add. Breadth-first search over states returns a SHORTEST plan, or a typed refusal:
//                     `goal_unreachable` (every reachable state was visited and none meets the goal: a proof, not a guess) or `beyond_bound` (the search
//                     was cut at the declared bound). necessaryMeans(...) names the actions without which no plan within the bound exists (the "necessary
//                     means" of the instrumental principle, read as: every plan within the bound uses it).
//   (b) STRUCTURAL    preferenceCycles(pref) and moneyPump(pref, holding): a strict preference is [[better, worse], ...]. A cycle in it is an intransitive
//                     (structurally incoherent) preference; from a held option on a cycle, a shortest sequence of trades, each to a strictly preferred
//                     option for one unit of fee, returns the agent to what it held, poorer by the number of trades (the money pump).
//   (c) MAXIMIZING    satisfice / maximize / compareStopping: the first option (in the declared search order) whose value meets a declared aspiration,
//                     against every option of greatest value; reports where they differ and the exact shortfall. pareto(options): the options no other
//                     option weakly beats on every criterion and strictly beats on one.
//
// WHAT THIS IS NOT. It does not say what anyone ought to want: goals, actions, preferences, values, aspirations and the bound are the CALLER's, declared.
// It does not adjudicate between maximizing and satisficing (SEP §5 leaves that open); it shows where they part. It reads no sentence. The money pump is
// the textbook argument against cyclic preference, computed; whether a cyclic agent is irrational is the philosophers' question, not this organ's.
// Exceeding a declared size bound throws a RangeError; malformed input throws a TypeError.
import { cmp, sub } from "./bayes.js";

export const MAX_ATOMS = 16;          // states are keyed by their sorted atoms; the bound is declared so the state space stays enumerable
export const MAX_OPTIONS = 64;

// ---------- (a) instrumental: STRIPS means-end search ----------
const keyOf = (S) => [...S].sort().join("\u0001");
function checkPlanning({ init, goal, actions }) {
  if (!Array.isArray(init) || !Array.isArray(goal) || !Array.isArray(actions)) throw new TypeError("practical-reason: a planning problem is { init, goal, actions, bound }");
  const atoms = new Set([...init, ...goal]);
  for (const a of actions) {
    if (!a || typeof a.id !== "string" || !Array.isArray(a.pre) || !Array.isArray(a.add) || !Array.isArray(a.del)) throw new TypeError("practical-reason: an action is { id, pre, add, del }");
    for (const x of [...a.pre, ...a.add, ...a.del]) atoms.add(x);
  }
  if (atoms.size > MAX_ATOMS) throw new RangeError(`practical-reason: at most ${MAX_ATOMS} atoms`);
  if (new Set(actions.map((a) => a.id)).size !== actions.length) throw new TypeError("practical-reason: action ids are distinct");
}
export const applicable = (S, a) => a.pre.every((x) => S.has(x));
export const apply = (S, a) => { const T = new Set(S); for (const x of a.del) T.delete(x); for (const x of a.add) T.add(x); return T; };
export const satisfies = (S, goal) => goal.every((x) => S.has(x));

/** Shortest plan by breadth-first search over states. Returns { plan, length, explored } or { refusal, explored, bound }. */
export function plan({ init, goal, actions, bound = Infinity }) {
  checkPlanning({ init, goal, actions });
  if (!(bound === Infinity || (Number.isInteger(bound) && bound >= 0))) throw new TypeError("practical-reason: the bound is a non-negative integer");
  const start = new Set(init);
  if (satisfies(start, goal)) return { plan: [], length: 0, explored: 1 };
  const seen = new Map([[keyOf(start), null]]);
  let frontier = [start], depth = 0, cut = false;
  while (frontier.length) {
    // at the bound, the search is CUT only if some unvisited state lies one step on; otherwise the reachable space is exhausted and the refusal is a proof
    if (depth >= bound) { cut = frontier.some((S) => actions.some((a) => applicable(S, a) && !seen.has(keyOf(apply(S, a))))); break; }
    const next = [];
    for (const S of frontier) for (const a of actions) {
      if (!applicable(S, a)) continue;
      const T = apply(S, a), k = keyOf(T);
      if (seen.has(k)) continue;
      seen.set(k, [keyOf(S), a.id]);
      if (satisfies(T, goal)) {
        const steps = []; let cur = k;
        while (seen.get(cur)) { const [prev, id] = seen.get(cur); steps.push(id); cur = prev; }
        return { plan: steps.reverse(), length: steps.length, explored: seen.size };
      }
      next.push(T);
    }
    frontier = next; depth += 1;
  }
  return { refusal: cut ? "beyond_bound" : "goal_unreachable", explored: seen.size, bound };
}
/** The actions every plan within the bound needs: removing one leaves no plan of length <= bound. */
export function necessaryMeans({ init, goal, actions, bound }) {
  const base = plan({ init, goal, actions, bound });
  if (base.refusal) return { refusal: base.refusal, necessary: [] };
  return { necessary: actions.filter((a) => plan({ init, goal, actions: actions.filter((b) => b !== a), bound }).refusal).map((a) => a.id) };
}

// ---------- (b) structural: cyclic preference and the money pump ----------
function checkPref(pref) {
  if (!Array.isArray(pref)) throw new TypeError("practical-reason: a preference is [[better, worse], ...]");
  for (const p of pref) if (!Array.isArray(p) || p.length !== 2) throw new TypeError("practical-reason: a preference pair is [better, worse]");
}
const optionsOf = (pref) => [...new Set(pref.flat())].sort();
const upgrades = (pref, x) => pref.filter(([, w]) => w === x).map(([b]) => b);   // options strictly preferred to x
/** Strongly connected components of size > 1 (or a self-preference) are the cycles. Tarjan's algorithm. */
export function preferenceCycles(pref) {
  checkPref(pref);
  const opts = optionsOf(pref), index = new Map(), low = new Map(), on = new Set(), stack = [], comps = []; let i = 0;
  const succ = (x) => pref.filter(([b]) => b === x).map(([, w]) => w);
  const visit = (v) => {
    index.set(v, i); low.set(v, i); i += 1; stack.push(v); on.add(v);
    for (const w of succ(v)) { if (!index.has(w)) { visit(w); low.set(v, Math.min(low.get(v), low.get(w))); } else if (on.has(w)) low.set(v, Math.min(low.get(v), index.get(w))); }
    if (low.get(v) === index.get(v)) { const c = []; let w; do { w = stack.pop(); on.delete(w); c.push(w); } while (w !== v); if (c.length > 1 || pref.some(([b, x]) => b === v && x === v)) comps.push(c.sort()); }
  };
  for (const v of opts) if (!index.has(v)) visit(v);
  return { coherent: comps.length === 0, cycles: comps.sort() };
}
/** Shortest money pump from `holding`: a list of trades, each to a strictly preferred option, back to `holding`; fees = trades. null when there is none. */
export function moneyPump(pref, holding) {
  checkPref(pref);
  const prev = new Map(), q = [holding]; const seen = new Set([holding]);
  // BFS on the upgrade graph; the first time `holding` is reached again closes the shortest pump
  while (q.length) {
    const x = q.shift();
    for (const y of upgrades(pref, x)) {
      if (y === holding) { const path = [holding]; let c = x; const back = []; while (c !== holding) { back.push(c); c = prev.get(c); } path.push(...back.reverse(), holding); return { trades: path.slice(1).map((to, k) => ({ give: path[k], take: to })), fees: path.length - 1, path }; }
      if (!seen.has(y)) { seen.add(y); prev.set(y, x); q.push(y); }
    }
  }
  return null;
}

// ---------- (c) maximizing, satisficing and many criteria ----------
function checkOptions(options) {
  if (!Array.isArray(options) || !options.length) throw new TypeError("practical-reason: options are a non-empty list");
  if (options.length > MAX_OPTIONS) throw new RangeError(`practical-reason: at most ${MAX_OPTIONS} options`);
  for (const o of options) if (!o || typeof o.id !== "string" || !Array.isArray(o.value)) throw new TypeError("practical-reason: an option is { id, value: fraction }");
}
/** The first option, in the declared order, whose value meets the aspiration; or the typed refusal `none_meets_aspiration`. */
export function satisfice(options, aspiration) {
  checkOptions(options);
  const k = options.findIndex((o) => cmp(o.value, aspiration) >= 0);
  return k < 0 ? { refusal: "none_meets_aspiration", searched: options.length } : { first: options[k].id, value: options[k].value, searched: k + 1 };
}
export function maximize(options) {
  checkOptions(options);
  let top = options[0].value; for (const o of options) if (cmp(o.value, top) > 0) top = o.value;
  return { maximal: options.filter((o) => cmp(o.value, top) === 0).map((o) => o.id), value: top, searched: options.length };
}
/** Where satisficing and maximizing part: differ is true when the satisficed option is not among the maximal; shortfall = max - satisficed value. */
export function compareStopping(options, aspiration) {
  const s = satisfice(options, aspiration), m = maximize(options);
  if (s.refusal) return { satisficed: s, maximized: m, differ: true, shortfall: null };
  return { satisficed: s, maximized: m, differ: !m.maximal.includes(s.first), shortfall: sub(m.value, s.value), searchSaved: m.searched - s.searched };
}
/** Pareto front over vectors of fractions { id, values: [fraction...] }: sort by the first criterion, then keep an option unless a kept one dominates it. */
export function pareto(options) {
  if (!Array.isArray(options) || !options.length) throw new TypeError("practical-reason: options are a non-empty list");
  if (options.length > MAX_OPTIONS) throw new RangeError(`practical-reason: at most ${MAX_OPTIONS} options`);
  const m = options[0].values?.length;
  for (const o of options) if (!o || typeof o.id !== "string" || !Array.isArray(o.values) || o.values.length !== m || !m) throw new TypeError("practical-reason: every option carries the same number of criteria, at least one");
  const dom = (a, b) => a.values.every((v, i) => cmp(v, b.values[i]) >= 0) && a.values.some((v, i) => cmp(v, b.values[i]) > 0);
  // descending lexicographic order: no option can be dominated by one that comes after it, so one sweep against the kept front suffices
  const order = [...options].sort((a, b) => { for (let i = 0; i < m; i += 1) { const c = cmp(b.values[i], a.values[i]); if (c) return c; } return 0; });
  const front = [];
  for (const o of order) if (!front.some((f) => dom(f, o))) front.push(o);
  const ids = new Set(front.map((o) => o.id));
  return { front: options.filter((o) => ids.has(o.id)).map((o) => o.id), dominated: options.filter((o) => !ids.has(o.id)).map((o) => o.id) };
}
