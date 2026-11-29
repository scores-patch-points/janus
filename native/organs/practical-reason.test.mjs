// native/organs/practical-reason.test.mjs — practical reason (row T2) against golds that reach the same answer a DIFFERENT way, plus controls that must fail.
// Golds: (a) plans by iterative-deepening depth-first search over ACTION SEQUENCES with no state memory (the organ searches STATES breadth-first), and the
// necessary means by enumerating EVERY plan within the bound and intersecting the actions they use (the organ removes one action and re-plans);
// (b) coherence by asking whether ANY linear order of the options agrees with every strict preference (brute over permutations; the organ uses Tarjan's
// components), and the shortest money pump by enumerating every simple trade sequence (the organ uses breadth-first search); (c) the Pareto front by brute
// pairwise comparison (the organ sorts and sweeps), satisficing and maximizing by a direct scan over integer-scaled values.
// Pinned textbook case: the Sussman anomaly (Sussman 1975, received, not from the SEP page) in the move-block formulation: shortest plan 3.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/practical-reason.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { plan, necessaryMeans, applicable, apply, satisfies, preferenceCycles, moneyPump, satisfice, maximize, compareStopping, pareto, MAX_ATOMS, MAX_OPTIONS } from "./practical-reason.js";
import { frac } from "./bayes.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, xs, p) => xs.filter(() => r() < p);

// ---------- (a) instrumental ----------
function randomProblem(r) {
  const atoms = Array.from({ length: ri(r, 2, 5) }, (_, i) => "p" + i), m = ri(r, 1, 5);
  const actions = Array.from({ length: m }, (_, j) => ({ id: "a" + j, pre: pick(r, atoms, 0.3), add: pick(r, atoms, 0.35), del: pick(r, atoms, 0.25) }));
  return { init: pick(r, atoms, 0.3), goal: pick(r, atoms, 0.45), actions, bound: ri(r, 1, 5) };
}
const run = (init, seq, actions) => { let S = new Set(init); for (const id of seq) { const a = actions.find((x) => x.id === id); if (!applicable(S, a)) return null; S = apply(S, a); } return S; };
function iddfs({ init, goal, actions, bound }) {   // gold: sequences of actions, depth by depth, no memory of states
  const dfs = (S, d, path) => { if (satisfies(S, goal)) return path; if (d === 0) return null; for (const a of actions) if (applicable(S, a)) { const p = dfs(apply(S, a), d - 1, [...path, a.id]); if (p) return p; } return null; };
  for (let d = 0; d <= bound; d += 1) { const p = dfs(new Set(init), d, []); if (p) return p; }   // the first depth with a plan gives a shortest one
  return null;
}
function reachableStates({ init, actions }, steps = Infinity) {   // gold: the closure of the start under every action, by rounds of a fixpoint over sets of states
  const key = (S) => [...S].sort().join(","), all = new Map([[key(new Set(init)), new Set(init)]]);
  for (let grew = true, k = 0; grew && k < steps; k += 1) { grew = false; for (const S of [...all.values()]) for (const a of actions) if (applicable(S, a)) { const T = apply(S, a); if (!all.has(key(T))) { all.set(key(T), T); grew = true; } } }
  return [...all.values()];
}
function allPlans({ init, goal, actions, bound }) {   // gold: every sequence of length <= bound that runs and ends in the goal
  const out = []; const rec = (seq) => { const S = run(init, seq, actions); if (!S) return; if (satisfies(S, goal)) out.push(seq); if (seq.length < bound) for (const a of actions) rec([...seq, a.id]); };
  rec([]); return out;
}

test("(a) BFS plans are valid, shortest, and refuse exactly when no plan within the bound exists (iterative deepening, 1,500 seeded problems)", () => {
  const r = lcg(71); let found = 0, refusedBound = 0, refusedUnreach = 0, trivial = 0, longerExists = 0;
  for (let i = 0; i < 1500; i += 1) {
    const P = randomProblem(r), got = plan(P), want = iddfs(P);
    if (want === null) {
      assert.ok(got.refusal, "a plan was returned where none exists within the bound " + JSON.stringify(P));
      if (got.refusal === "goal_unreachable") { refusedUnreach += 1; assert.ok(!reachableStates(P).some((S) => satisfies(S, P.goal)), "goal_unreachable must mean no reachable state meets the goal"); }
      else { refusedBound += 1; assert.ok(reachableStates(P).length > reachableStates(P, P.bound).length, "beyond_bound must mean states remain past the bound (the search was cut)");
        if (reachableStates(P).some((S) => satisfies(S, P.goal))) longerExists += 1; }
    } else {
      assert.ok(!got.refusal, "a refusal where IDDFS finds a plan " + JSON.stringify(P));
      assert.equal(got.length, want.length, "BFS is not shortest " + JSON.stringify(P));
      const end = run(P.init, got.plan, P.actions); assert.ok(end && satisfies(end, P.goal), "the BFS plan does not execute to the goal");
      if (got.length === 0) trivial += 1; else found += 1;
    }
  }
  console.log(`  (a) plans: ${found} non-trivial, ${trivial} already met, ${refusedBound} beyond_bound (${longerExists} of them with a longer plan), ${refusedUnreach} goal_unreachable`);
  assert.ok(found > 0 && trivial > 0 && refusedBound > 0 && refusedUnreach > 0, `every branch exercised: ${found}/${trivial}/${refusedBound}/${refusedUnreach}`);
});

test("(a) necessary means = the actions every plan within the bound uses (exhaustive enumeration of plans, 600 seeded)", () => {
  const r = lcg(72); let withNecessary = 0, withoutNecessary = 0;
  for (let i = 0; i < 600; i += 1) {
    const P = randomProblem(r), plans = allPlans(P), got = necessaryMeans(P);
    if (!plans.length) { assert.ok(got.refusal); continue; }
    const want = P.actions.filter((a) => plans.every((p) => p.includes(a.id))).map((a) => a.id);
    assert.deepEqual(got.necessary, want, JSON.stringify(P));
    if (want.length) withNecessary += 1; else withoutNecessary += 1;
  }
  console.log(`  (a) necessary means: ${withNecessary} problems with one, ${withoutNecessary} without`);
  assert.ok(withNecessary > 0 && withoutNecessary > 0);
});

function blocks() {   // the move-block world for three blocks: on-X-Y, clear-X; move(X, from, to)
  const B = ["A", "B", "C"], places = [...B, "T"], actions = [];
  for (const x of B) for (const f of places) for (const t of places) {
    if (f === x || t === x || f === t) continue;
    const pre = [`on-${x}-${f}`, `clear-${x}`]; if (t !== "T") pre.push(`clear-${t}`);
    const add = [`on-${x}-${t}`]; if (f !== "T") add.push(`clear-${f}`);
    const del = [`on-${x}-${f}`]; if (t !== "T") del.push(`clear-${t}`);
    actions.push({ id: `move-${x}-${f}-${t}`, pre, add, del });
  }
  return actions;
}
test("(a) pinned: the Sussman anomaly needs exactly three moves, and the goal's conjuncts cannot be achieved one at a time", () => {
  const actions = blocks(), init = ["on-C-A", "on-A-T", "on-B-T", "clear-C", "clear-B"], goal = ["on-A-B", "on-B-C"];
  const got = plan({ init, goal, actions, bound: 6 });
  assert.equal(got.length, 3); assert.deepEqual(got.plan, ["move-C-A-T", "move-B-T-C", "move-A-T-B"]);
  assert.equal(iddfs({ init, goal, actions, bound: 6 }).length, 3, "the gold agrees");
  // achieving on-A-B first (shortest for that conjunct alone) leaves a state from which finishing costs more: the conjuncts interact (the anomaly)
  const first = plan({ init, goal: ["on-A-B"], actions, bound: 6 });
  const after = run(init, first.plan, actions), rest = plan({ init: [...after], goal, actions, bound: 6 });
  assert.ok(first.length + rest.length > 3, `subgoal-first costs ${first.length}+${rest.length}`);
  assert.equal(plan({ init, goal: ["on-A-B", "on-B-A"], actions, bound: 4 }).refusal, "goal_unreachable", "two blocks on each other: a proof by exhaustion");
});

test("CONTROL (a): a planner that ignores delete lists (the relaxed problem) returns plans that do not execute, so the gold can tell", () => {
  const r = lcg(73); let broken = 0, tried = 0;
  for (let i = 0; i < 1500; i += 1) {
    const P = randomProblem(r), relaxed = plan({ ...P, actions: P.actions.map((a) => ({ ...a, del: [] })) });
    if (relaxed.refusal) continue; tried += 1;
    const end = run(P.init, relaxed.plan, P.actions); if (!end || !satisfies(end, P.goal)) broken += 1;
  }
  console.log(`  CONTROL (a): ${broken} of ${tried} relaxed plans fail on the real problem`);
  assert.ok(broken > 0, "the relaxed planner was never caught: " + broken);
});

// ---------- (b) structural ----------
function randomPref(r) {
  const opts = Array.from({ length: ri(r, 2, 6) }, (_, i) => "o" + i), pref = [];
  for (const x of opts) for (const y of opts) if (x !== y && r() < 0.22) pref.push([x, y]);
  if (r() < 0.04) pref.push([opts[0], opts[0]]);
  return pref;
}
function* perms(xs) { if (xs.length <= 1) { yield xs; return; } for (let i = 0; i < xs.length; i += 1) for (const p of perms([...xs.slice(0, i), ...xs.slice(i + 1)])) yield [xs[i], ...p]; }
const linearizable = (pref) => { const opts = [...new Set(pref.flat())]; for (const p of perms(opts)) if (pref.every(([b, w]) => p.indexOf(b) < p.indexOf(w))) return true; return opts.length === 0; };
function shortestPumpBrute(pref, h) {   // every simple sequence of upgrades h -> ... -> h
  let best = null; const up = (x) => pref.filter(([, w]) => w === x).map(([b]) => b);
  const rec = (x, path) => { for (const y of up(x)) { if (y === h) { if (!best || path.length < best) best = path.length; } else if (!path.includes(y)) rec(y, [...path, y]); } };
  rec(h, [h]); return best;
}
test("(b) coherence = some linear order agrees with every strict preference; the money pump is shortest and real (brute, 1,500 seeded)", () => {
  const r = lcg(74); let cyclic = 0, coherent = 0, pumps = 0, safe = 0;
  for (let i = 0; i < 1500; i += 1) {
    const pref = randomPref(r), got = preferenceCycles(pref);
    assert.equal(got.coherent, linearizable(pref), JSON.stringify(pref));
    if (got.coherent) coherent += 1; else cyclic += 1;
    for (const h of [...new Set(pref.flat())]) {
      const pump = moneyPump(pref, h), want = shortestPumpBrute(pref, h);
      assert.equal(pump ? pump.fees : null, want, `pump from ${h}: ${JSON.stringify(pref)}`);
      if (pump) { pumps += 1; assert.equal(pump.path[0], h); assert.equal(pump.path.at(-1), h);
        for (const t of pump.trades) assert.ok(pref.some(([b, w]) => b === t.take && w === t.give), "every trade is to a strictly preferred option");
        assert.ok(got.cycles.some((c) => c.includes(h)), "a pumpable holding lies on a reported cycle"); }
      else safe += 1;
    }
  }
  console.log(`  (b) ${cyclic} cyclic, ${coherent} coherent; ${pumps} pumpable holdings, ${safe} safe`);
  assert.ok(cyclic > 0 && coherent > 0 && pumps > 0 && safe > 0);
});
test("(b) pinned: the textbook three-cycle A < B < C < A pumps three fees and returns to A; a total order pumps nothing", () => {
  const pref = [["B", "A"], ["C", "B"], ["A", "C"]], p = moneyPump(pref, "A");
  assert.deepEqual(p.path, ["A", "B", "C", "A"]); assert.equal(p.fees, 3);
  assert.deepEqual(preferenceCycles(pref), { coherent: false, cycles: [["A", "B", "C"]] });
  assert.equal(moneyPump([["B", "A"], ["C", "B"], ["C", "A"]], "A"), null);
});
test("CONTROL (b): checking only that no pair is preferred both ways misses the three-cycles, so the gold can tell", () => {
  const asym = (pref) => !pref.some(([b, w]) => b === w || pref.some(([x, y]) => x === w && y === b));
  const r = lcg(75); let missed = 0;
  for (let i = 0; i < 1500; i += 1) { const pref = randomPref(r); if (asym(pref) && !linearizable(pref)) missed += 1; }
  console.log(`  CONTROL (b): pairwise asymmetry passes ${missed} incoherent preferences`);
  assert.ok(missed > 0);
});

// ---------- (c) maximizing, satisficing, Pareto ----------
const fr = (r) => frac(ri(r, -12, 12), ri(r, 1, 5));
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a < 0 ? -a : a; };
test("(c) satisfice = first meeting the aspiration, maximize = all of greatest value; where they part is reported exactly (integer-scaled scan, 2,000 seeded)", () => {
  const r = lcg(76); let differ = 0, agree = 0, refused = 0;
  for (let i = 0; i < 2000; i += 1) {
    const options = Array.from({ length: ri(r, 1, 8) }, (_, j) => ({ id: "x" + j, value: fr(r) })), asp = fr(r);
    let L = asp[1]; for (const o of options) L = (L / gcd(L, o.value[1])) * o.value[1];
    const I = options.map((o) => o.value[0] * (L / o.value[1])), A = asp[0] * (L / asp[1]), top = I.reduce((a, b) => (b > a ? b : a));
    const k = I.findIndex((v) => v >= A), best = options.filter((_, j) => I[j] === top).map((o) => o.id);
    const c = compareStopping(options, asp);
    assert.deepEqual(maximize(options).maximal, best);
    if (k < 0) { assert.equal(satisfice(options, asp).refusal, "none_meets_aspiration"); refused += 1; continue; }
    assert.equal(c.satisficed.first, options[k].id);
    assert.equal(c.differ, !best.includes(options[k].id));
    assert.equal(c.shortfall[0] * L, (top - I[k]) * c.shortfall[1], "the shortfall is max - satisficed, exactly");
    if (c.differ) differ += 1; else agree += 1;
    assert.equal(satisfice(options, maximize(options).value).first, options[I.indexOf(top)].id, "with the aspiration at the maximum, satisficing finds the first maximal option");
  }
  console.log(`  (c) satisficing parted from maximizing in ${differ}, agreed in ${agree}, refused in ${refused}`);
  assert.ok(differ > 0 && agree > 0 && refused > 0);
});
test("(c) the Pareto front equals brute pairwise non-domination, and every maximizer of a strictly positive weighted sum is on it (1,500 seeded)", () => {
  const r = lcg(77); let withDominated = 0, allFront = 0;
  for (let i = 0; i < 1500; i += 1) {
    const m = ri(r, 1, 3), options = Array.from({ length: ri(r, 1, 9) }, (_, j) => ({ id: "y" + j, values: Array.from({ length: m }, () => frac(ri(r, 0, 4))) }));
    const dom = (a, b) => a.values.every((v, t) => v[0] >= b.values[t][0]) && a.values.some((v, t) => v[0] > b.values[t][0]);
    const want = options.filter((o) => !options.some((p) => p !== o && dom(p, o))).map((o) => o.id), got = pareto(options);
    assert.deepEqual(got.front, want, JSON.stringify(options.map((o) => o.values.map((v) => String(v[0])))));
    const w = Array.from({ length: m }, () => BigInt(ri(r, 1, 5))), score = (o) => o.values.reduce((s, v, t) => s + w[t] * v[0], 0n);
    const top = options.map(score).reduce((a, b) => (b > a ? b : a));
    for (const o of options) if (score(o) === top) assert.ok(got.front.includes(o.id), "a weighted-sum maximizer is dominated");
    if (got.dominated.length) withDominated += 1; else allFront += 1;
  }
  console.log(`  (c) Pareto: ${withDominated} sets with a dominated option, ${allFront} all on the front`);
  assert.ok(withDominated > 0 && allFront > 0);
});
test("CONTROL (c): keeping only the best on the first criterion is not the Pareto front, so the gold can tell", () => {
  const r = lcg(78); let differ = 0;
  for (let i = 0; i < 500; i += 1) {
    const options = Array.from({ length: ri(r, 2, 7) }, (_, j) => ({ id: "z" + j, values: [frac(ri(r, 0, 4)), frac(ri(r, 0, 4))] }));
    const top = options.reduce((a, o) => (o.values[0][0] > a ? o.values[0][0] : a), -1n), lex = options.filter((o) => o.values[0][0] === top).map((o) => o.id);
    if (JSON.stringify(lex) !== JSON.stringify(pareto(options).front)) differ += 1;
  }
  console.log(`  CONTROL (c): first-criterion filter differs from the front in ${differ} of 500`);
  assert.ok(differ > 0);
});
test("declared bounds and typed refusals", () => {
  assert.throws(() => plan({ init: [], goal: [] }), TypeError);
  assert.throws(() => plan({ init: Array.from({ length: MAX_ATOMS + 1 }, (_, i) => "q" + i), goal: [], actions: [] }), RangeError);
  assert.throws(() => plan({ init: [], goal: [], actions: [{ id: "a", pre: [], add: [], del: [] }, { id: "a", pre: [], add: [], del: [] }] }), TypeError);
  assert.throws(() => maximize(Array.from({ length: MAX_OPTIONS + 1 }, (_, i) => ({ id: "o" + i, value: frac(1) }))), RangeError);
  assert.throws(() => pareto([{ id: "a", values: [frac(1)] }, { id: "b", values: [frac(1), frac(2)] }]), TypeError);
  assert.throws(() => preferenceCycles([["a"]]), TypeError);
});
