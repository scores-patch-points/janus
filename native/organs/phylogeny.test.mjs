// native/organs/phylogeny.test.mjs — Fitch parsimony and exhaustive maximum-parsimony search against golds the organ does not use.
// Gold (small parsimony): Sankoff's dynamic programme with unit costs (a cost vector per node, never a Fitch set), and, on small trees, brute force over
// EVERY labelling of the internal nodes. Fitch's root set must equal the set of root states Sankoff finds optimal. Gold (the search): the count of rooted
// trees (2n-3)!! and of unrooted topologies (2n-5)!!, and the root-invariance of the score inside each unrooted class. The measured row: how often the
// tree that GENERATED the characters (seeded mutation on a seeded tree) is the unique most parsimonious unrooted topology: a RATE, EXPLORATORY, by condition.
// FALSIFIER: a Fitch that charges at the intersection instead of the union is caught by the Sankoff gold.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/phylogeny.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { fitch, parsimonyScore, allRootedTrees, splits, unrootedKey, sameUnrooted, maximumParsimony, leaves } from "./phylogeny.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const dfact = (m) => { let p = 1; for (let x = m; x > 1; x -= 2) p *= x; return p; };

// ---- golds ----
function sankoff(tree, ch, k) {   // unit cost: cost(parent s) = sum over children of min_t (cost_child(t) + [s != t])
  const rec = (t) => { if (!Array.isArray(t)) return Array.from({ length: k }, (_, s) => (s === ch[t] ? 0 : Infinity)); const a = rec(t[0]), b = rec(t[1]); return Array.from({ length: k }, (_, s) => Math.min(...a.map((c, u) => c + (u === s ? 0 : 1))) + Math.min(...b.map((c, u) => c + (u === s ? 0 : 1)))); };
  const root = rec(tree), best = Math.min(...root); return { best, rootStates: root.map((c, s) => (c === best ? s : -1)).filter((s) => s >= 0) };
}
function bruteLabel(tree, ch, k) {   // every labelling of the internal nodes; count the edges whose ends differ
  const internals = []; const index = (t) => { if (!Array.isArray(t)) return; internals.push(t); index(t[0]); index(t[1]); }; index(tree);
  let best = Infinity;
  for (let m = 0; m < k ** internals.length; m += 1) {
    const lab = new Map(); let x = m; for (const node of internals) { lab.set(node, x % k); x = Math.floor(x / k); }
    const st = (t) => (Array.isArray(t) ? lab.get(t) : ch[t]); let c = 0; for (const node of internals) for (const kid of node) if (st(kid) !== st(node)) c += 1;
    best = Math.min(best, c);
  }
  return best;
}
const canonRooted = (t) => (Array.isArray(t) ? "(" + [canonRooted(t[0]), canonRooted(t[1])].sort().join("|") + ")" : String(t));
function randomTree(r, n) { const all = allRootedTrees(n); return all[Math.floor(r() * all.length)]; }
function evolve(r, tree, n, k, m, [pn, pd]) {   // each edge changes the state with chance pn/pd, to another state uniformly
  const out = Array.from({ length: m }, () => new Array(n));
  for (let j = 0; j < m; j += 1) { const go = (t, s) => { if (!Array.isArray(t)) { out[j][t] = s; return; } for (const kid of t) { let c = s; if (r() * pd < pn) c = (s + 1 + Math.floor(r() * (k - 1))) % k; go(kid, c); } }; go(tree, Math.floor(r() * k)); }
  return out;
}

test("Fitch equals Sankoff (unit costs) on 4,000 seeded trees and characters, its root set is exactly Sankoff's optimal root states, and both equal brute force on small trees", () => {
  const r = lcg(401); let n4 = 0, brute = 0, multiRoot = 0, zero = 0;
  for (let i = 0; i < 4000; i += 1) {
    const n = ri(r, 2, 6), k = ri(r, 2, 4), t = randomTree(r, n), ch = Array.from({ length: n }, () => ri(r, 0, k - 1)), f = fitch(t, ch), s = sankoff(t, ch, k);
    assert.equal(f.score, s.best, JSON.stringify({ t, ch }));
    const fset = [...Array(k).keys()].filter((x) => f.set & (1 << x)); assert.deepEqual(fset, s.rootStates, "the Fitch root set is the set of optimal root states");
    if (n <= 5 && k <= 3) { assert.equal(bruteLabel(t, ch, k), f.score); brute += 1; }
    if (fset.length > 1) multiRoot += 1; if (f.score === 0) zero += 1; n4 += 1;
  }
  console.log(`Fitch vs Sankoff: ${n4} characters; ${brute} also by brute-force labelling; ${multiRoot} with several optimal root states; ${zero} constant`);
  assert.ok(brute > 0 && multiRoot > 0 && zero > 0);
});

test("the search space: (2n-3)!! distinct rooted trees and (2n-5)!! unrooted topologies for n = 2..6; the score is root-invariant inside every unrooted class", () => {
  const r = lcg(402); let classes = 0;
  for (let n = 2; n <= 6; n += 1) {
    const all = allRootedTrees(n); assert.equal(all.length, dfact(2 * n - 3)); assert.equal(new Set(all.map(canonRooted)).size, all.length, "no tree twice");
    for (const t of all) assert.deepEqual(leaves(t).sort((a, b) => a - b), [...Array(n).keys()]);
    const keys = new Set(all.map((t) => unrootedKey(t, n))); if (n >= 3) assert.equal(keys.size, dfact(2 * n - 5));
    for (const t of all) assert.equal(splits(t, n).length, Math.max(0, n - 3), "a resolved unrooted tree has n-3 nontrivial splits");
    const matrix = Array.from({ length: 8 }, () => Array.from({ length: n }, () => ri(r, 0, 3))), byKey = new Map();
    for (const t of all) { const key = unrootedKey(t, n), s = parsimonyScore(t, matrix); if (byKey.has(key)) assert.equal(byKey.get(key), s, "the root does not change the Fitch score"); else { byKey.set(key, s); classes += 1; } }
  }
  assert.ok(classes > 0);
  assert.throws(() => allRootedTrees(7), RangeError, "exhaustive search is refused above six taxa");
});

test("textbook case: four taxa whose shared derived states group (0,1) against (2,3); MP recovers that split uniquely", () => {
  const matrix = [[0, 0, 1, 1], [0, 0, 1, 1], [1, 1, 0, 0], [0, 1, 0, 0]], mp = maximumParsimony(matrix, 4);
  assert.equal(mp.unrooted.length, 1); assert.equal(mp.minScore, 4);
  assert.ok(sameUnrooted(mp.trees[0], [[0, 1], [2, 3]], 4)); assert.equal(sameUnrooted([[0, 2], [1, 3]], [[0, 1], [2, 3]], 4), false);
  assert.equal(parsimonyScore([[0, 2], [1, 3]], matrix), 7);
});

test("MEASURED (EXPLORATORY): how often the generating tree is the unique most parsimonious unrooted topology, by mutation rate and number of characters", () => {
  const r = lcg(403), rows = []; let recovered = 0, tiedIn = 0, missed = 0;
  for (const n of [5, 6]) for (const p of [[1, 10], [1, 4], [1, 2]]) for (const m of [4, 16, 48]) {
    const trials = n === 5 ? 24 : 8; let uniq = 0, among = 0;
    for (let i = 0; i < trials; i += 1) {
      const t = randomTree(r, n), matrix = evolve(r, t, n, 4, m, p), mp = maximumParsimony(matrix, n), key = unrootedKey(t, n);
      // gold for the optimum: the Sankoff total of each optimal tree is the best, the generating tree's is no lower; on a condition's first trial, the least Sankoff total over EVERY tree
      const sk = (u) => matrix.reduce((s, ch) => s + sankoff(u, ch, 4).best, 0); assert.equal(sk(mp.trees[0]), mp.minScore); assert.ok(sk(t) >= mp.minScore);
      if (i === 0) assert.equal(Math.min(...allRootedTrees(n).map(sk)), mp.minScore);
      if (mp.unrooted.length === 1 && mp.unrooted[0] === key) uniq += 1; else if (mp.unrooted.includes(key)) among += 1;
    }
    recovered += uniq; tiedIn += among; missed += trials - uniq - among; rows.push(`n=${n} p=${p[0]}/${p[1]} chars=${m}: unique ${uniq}/${trials}, tied-in ${among}/${trials}`);
  }
  console.log("MP recovery of the generating tree (EXPLORATORY, seeded, k=4 states, equal rates on every edge):\n  " + rows.join("\n  "));
  assert.ok(recovered > 0 && tiedIn > 0 && missed > 0, `recovered ${recovered}, tied ${tiedIn}, missed ${missed}`);
});

test("FALSIFIER: a Fitch that charges a step at the intersection instead of the union is caught by the Sankoff gold", () => {
  const broken = (tree, ch) => { const rec = (t) => { if (!Array.isArray(t)) return { score: 0, set: 1 << ch[t] }; const a = rec(t[0]), b = rec(t[1]), i = a.set & b.set; return i ? { score: a.score + b.score + 1, set: i } : { score: a.score + b.score, set: a.set | b.set }; }; return rec(tree).score; };
  const r = lcg(404); let caught = 0, n = 0;
  for (let i = 0; i < 500; i += 1) { const nt = ri(r, 3, 6), t = randomTree(r, nt), ch = Array.from({ length: nt }, () => ri(r, 0, 2)); n += 1; if (broken(t, ch) !== sankoff(t, ch, 3).best) caught += 1; }
  console.log(`phylogeny falsifier: the broken Fitch disagrees with Sankoff on ${caught}/${n}`);
  assert.ok(caught > 0);
});

test("typed refusals: a malformed tree, a tree missing a taxon, a ragged matrix", () => {
  assert.throws(() => fitch([0, 1, 2], [0, 0, 0]), TypeError);
  assert.throws(() => splits([0, 2], 3), TypeError);
  assert.throws(() => maximumParsimony([[0, 1, 0], [1, 1]], 3), TypeError);
});
