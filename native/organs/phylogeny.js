// janus/native/organs/phylogeny.js — INFERENCE TO A TREE by maximum parsimony: Fitch's small-parsimony count on a rooted binary tree with discrete
// characters, every rooted binary topology on n <= 6 taxa enumerated by stepwise insertion, and the most parsimonious trees found by scoring them all.
// Trees are compared as UNROOTED topologies (their sets of nontrivial splits), since the Fitch score does not depend on where the root is put.
// No reader, no model of evolution, no imports; integers only.
//
// Giver (priors/reasoning-taxonomy.json; the SEP entry id and the heading verbatim):
//   sep:phylogenetic-inference «1. Phylogenetic Inference in Biology»   inferring a branching history from the characters of the living tips;
//       parsimony (the tree that needs the fewest changes) as one of the methods, beside likelihood and distance methods
//
// Shapes. A tree is a leaf (a taxon index 0..n-1) or a pair [left, right]. A character is an array, one state (a small integer) per taxon; a matrix is
// an array of characters. Fitch sets are bitmasks of states.
//
// WHAT THIS IS NOT. It does not read prose or sequences from files: the matrix is a caller's structured object. It is not a likelihood or Bayesian
// method and makes no claim that parsimony is statistically consistent (it is known not to be in some regions, e.g. long-branch attraction: not tested
// here). Exhaustive search stops at n = 6 (945 rooted trees): beyond it the search is refused, never silently heuristic.

export const MAX_TAXA = 6;
const isTree = (t) => (Array.isArray(t) ? t.length === 2 && isTree(t[0]) && isTree(t[1]) : Number.isInteger(t) && t >= 0);
export const leaves = (t) => (Array.isArray(t) ? [...leaves(t[0]), ...leaves(t[1])] : [t]);
function checkTree(t, n) { if (!isTree(t)) throw new TypeError("phylogeny: a tree is a taxon index or a pair [left, right]"); const L = leaves(t).sort((a, b) => a - b); if (n !== undefined && (L.length !== n || L.some((x, i) => x !== i))) throw new TypeError("phylogeny: the tree's leaves are the taxa 0..n-1, each once"); return t; }

/** Fitch on one character: { score, set } where set is the bitmask of the root's Fitch states */
export function fitch(tree, character) {
  const rec = (t) => {
    if (!Array.isArray(t)) { const s = character[t]; if (!Number.isInteger(s) || s < 0 || s > 30) throw new RangeError("phylogeny: a state is an integer 0..30"); return { score: 0, set: 1 << s }; }
    const a = rec(t[0]), b = rec(t[1]), i = a.set & b.set;
    return i ? { score: a.score + b.score, set: i } : { score: a.score + b.score + 1, set: a.set | b.set };
  };
  return rec(checkTree(tree));
}
/** the parsimony length of a tree for a whole matrix: the sum of Fitch scores */
export const parsimonyScore = (tree, matrix) => matrix.reduce((s, ch) => s + fitch(tree, ch).score, 0);

/** every rooted binary tree on taxa 0..n-1, by inserting taxon k on every edge (and above the root) of every tree on 0..k-1: (2n-3)!! trees */
export function allRootedTrees(n) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError("phylogeny: n is a positive integer");
  if (n > MAX_TAXA) throw new RangeError(`phylogeny: exhaustive search is refused above ${MAX_TAXA} taxa`);
  const insert = (t, k) => { const out = [[t, k]]; if (Array.isArray(t)) { for (const l of insert(t[0], k)) out.push([l, t[1]]); for (const r of insert(t[1], k)) out.push([t[0], r]); } return out; };
  let trees = [0]; for (let k = 1; k < n; k += 1) trees = trees.flatMap((t) => insert(t, k)); return trees;
}
/** the nontrivial splits of a tree on n taxa, each as the bitmask of the side WITHOUT taxon 0: an unrooted topology's signature */
export function splits(tree, n) {
  const full = (1 << n) - 1, out = new Set();
  const rec = (t) => { if (!Array.isArray(t)) return 1 << t; const m = rec(t[0]) | rec(t[1]); const c = m & 1 ? full ^ m : m, size = popcount(c); if (size > 1 && size < n - 1) out.add(c); return m; };
  rec(checkTree(tree, n)); return [...out].sort((a, b) => a - b);
}
const popcount = (x) => { let c = 0; while (x) { x &= x - 1; c += 1; } return c; };
export const unrootedKey = (tree, n) => splits(tree, n).join(",");
export const sameUnrooted = (a, b, n) => unrootedKey(a, n) === unrootedKey(b, n);

/** maximumParsimony(matrix, n): every rooted tree scored; { best, trees (rooted, optimal), unrooted (distinct optimal split-sets), scored } */
export function maximumParsimony(matrix, n) {
  if (!Array.isArray(matrix) || matrix.length === 0 || !matrix.every((ch) => Array.isArray(ch) && ch.length === n)) throw new TypeError("phylogeny: a matrix is a non-empty array of characters, each with one state per taxon");
  let best = Infinity, trees = [];
  const all = allRootedTrees(n);
  for (const t of all) { const s = parsimonyScore(t, matrix); if (s < best) { best = s; trees = [t]; } else if (s === best) trees.push(t); }
  return { minScore: best, trees, unrooted: [...new Set(trees.map((t) => unrootedKey(t, n)))], scored: all.length };
}
