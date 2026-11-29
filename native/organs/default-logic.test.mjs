// native/organs/default-logic.test.mjs — Reiter extensions and skeptical inheritance, against golds that find them another way.
// Gold A (brute force over candidate sets, not over defaults): every consistent set of literals of the language (3^k of them) and the inconsistent set
//   are tested for E = Gamma(E), with Gamma written again here as Reiter's quasi-inductive chain E_0 = W, E_{i+1} = Th(E_i) u {cons : pre in E_i, no
//   justification refuted by E}, run |D| + 1 rounds.
// Gold B (operational, Antoniou's process tree): sequences of distinct defaults, each applicable to In(P) = Th(W u cons(P)); a process is successful when
//   In(P) meets no member of Out(P) = {not b : b a justification in P}, closed when every default applicable to In(P) is in P; extensions = In of the
//   closed successful processes.
// Gold C (theorems): a normal theory always has an extension, and two distinct extensions of a normal theory are jointly inconsistent (Reiter 1980).
// Gold D (inheritance): the textbook verdicts (Tweety does not fly, Nixon is neither); on positive-only networks supported iff reachable; never both.
// FALSIFIERS: Gamma that tests justifications against the set being built instead of E; inheritance without preemption.
// EXPLORATORY: seeded theories, nothing held out. Run: node --test native/organs/default-logic.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as DL from "./default-logic.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const K = (l) => (l.pos ? "+" : "-") + l.atom, NK = (l) => (l.pos ? "-" : "+") + l.atom;
const canon = (X) => X.map((e) => e.keys.join(",")).sort();

// an independent Th: a Set of keys, inconsistent -> all
const closeG = (keys, atoms) => { const bad = [...keys].some((k) => keys.has((k[0] === "+" ? "-" : "+") + k.slice(1))); return bad ? new Set(atoms.flatMap((a) => ["+" + a, "-" + a])) : new Set(keys); };
function goldGamma(T, E, atoms, refuteAgainstSelf = false) {
  let S = closeG(new Set(T.W.map(K)), atoms);
  for (let round = 0; round <= T.D.length; round += 1) {
    const next = new Set(S), against = refuteAgainstSelf ? S : E;
    for (const d of T.D) if (d.pre.every((l) => S.has(K(l))) && d.just.every((b) => !against.has(NK(b)))) d.cons.forEach((c) => next.add(K(c)));
    S = closeG(next, atoms);
  }
  return S;
}
function goldBrute(T, refuteAgainstSelf = false) {
  const atoms = DL.atomsOfTheory(T), out = new Set();
  const cands = [closeG(new Set(atoms.flatMap((a) => ["+" + a, "-" + a])), atoms)];
  for (let m = 0; m < 3 ** atoms.length; m += 1) { const s = new Set(); let x = m; for (const a of atoms) { const t = x % 3; x = Math.floor(x / 3); if (t === 1) s.add("+" + a); if (t === 2) s.add("-" + a); } cands.push(s); }
  for (const E of cands) { const G = goldGamma(T, E, atoms, refuteAgainstSelf); if (G.size === E.size && [...E].every((k) => G.has(k))) out.add([...E].sort().join(",")); }
  return [...out].sort();
}
function goldProcess(T) {
  const atoms = DL.atomsOfTheory(T), out = new Set();
  const inOf = (P) => closeG(new Set([...T.W.map(K), ...P.flatMap((i) => T.D[i].cons.map(K))]), atoms);
  const applicable = (In, d) => d.pre.every((l) => In.has(K(l))) && d.just.every((b) => !In.has(NK(b)));
  const go = (P) => {
    const In = inOf(P), Out = new Set(P.flatMap((i) => T.D[i].just.map(NK)));
    if ([...Out].some((k) => In.has(k))) return;   // failed: no extension of this process can succeed
    const next = T.D.map((d, i) => i).filter((i) => !P.includes(i) && applicable(In, T.D[i]));
    if (next.length === 0) { out.add([...In].sort().join(",")); return; }
    for (const i of next) go([...P, i]);
  };
  go([]); return [...out].sort();
}
function randomTheory(r, { normalOnly = false } = {}) {
  const atoms = ["p", "q", "r", "s"].slice(0, ri(r, 2, 4)), L = () => DL.lit(atoms[ri(r, 0, atoms.length - 1)], r() < 0.6);
  const W = Array.from({ length: ri(r, 0, 2) }, L), D = Array.from({ length: ri(r, 1, 5) }, () => {
    const pre = Array.from({ length: ri(r, 0, 1) }, L), cons = [L()];
    if (normalOnly || r() < 0.4) return DL.normal(pre, cons);
    return DL.def(pre, Array.from({ length: ri(r, 0, 2) }, L), cons);
  });
  return { W, D };
}

test("the worked cases: Tweety (strict rules), Tweety all-normal (no specificity: two extensions), the semi-normal repair, the Nixon diamond, a theory with no extension", () => {
  const E = DL.EXAMPLES, flies = DL.lit("flies"), notFlies = DL.lit("flies", false), pac = DL.lit("pacifist");
  assert.equal(DL.extensions(E.tweety).length, 1); assert.deepEqual(DL.consequence(E.tweety, notFlies), { extensions: 1, credulous: true, skeptical: true, gap: null });
  assert.equal(DL.extensions(E.tweetyNormal).length, 2); assert.equal(DL.consequence(E.tweetyNormal, flies).skeptical, false); assert.equal(DL.consequence(E.tweetyNormal, flies).credulous, true);
  assert.equal(DL.extensions(E.tweetySemiNormal).length, 1); assert.equal(DL.consequence(E.tweetySemiNormal, notFlies).skeptical, true);
  assert.equal(DL.isNormal(E.nixon), true); assert.equal(DL.isNormal(E.tweetySemiNormal), false);
  const nx = DL.consequence(E.nixon, pac); assert.equal(nx.extensions, 2); assert.equal(nx.credulous, true); assert.equal(nx.skeptical, false);
  assert.equal(DL.consequence(E.nixon, DL.lit("pacifist", false)).credulous, true);
  assert.deepEqual(DL.consequence(E.noExtension, DL.lit("p")), { extensions: 0, credulous: false, skeptical: null, gap: "no_extension" });
  for (const [name, T] of Object.entries(E)) { assert.deepEqual(canon(DL.extensions(T)), goldBrute(T), name + " brute"); assert.deepEqual(canon(DL.extensions(T)), goldProcess(T), name + " process"); }
});

test("Gold A and Gold B: on 1,500 seeded theories (normal and non-normal) the organ's extensions equal the candidate-set brute force and the process tree", () => {
  const r = lcg(91); const tally = { none: 0, one: 0, many: 0, inconsistent: 0, nonNormal: 0 };
  for (let t = 0; t < 1500; t += 1) {
    const T = randomTheory(r), got = canon(DL.extensions(T));
    assert.deepEqual(got, goldBrute(T), "brute " + JSON.stringify(T)); assert.deepEqual(got, goldProcess(T), "process " + JSON.stringify(T));
    got.length === 0 ? tally.none++ : got.length === 1 ? tally.one++ : tally.many++;
    if (DL.extensions(T).some((e) => e.inconsistent)) tally.inconsistent++; if (!DL.isNormal(T)) tally.nonNormal++;
  }
  assert.ok(tally.none > 0 && tally.one > 0 && tally.many > 0 && tally.inconsistent > 0 && tally.nonNormal > 0, JSON.stringify(tally));
  console.log("default theories:", JSON.stringify(tally));
});

test("Gold C: every seeded normal theory has an extension, distinct extensions are jointly inconsistent, and credulous/skeptical follow from the extension list", () => {
  const r = lcg(92); let multi = 0, n = 0;
  for (let t = 0; t < 800; t += 1) {
    const T = randomTheory(r, { normalOnly: true }), X = DL.extensions(T); n += 1;
    assert.ok(X.length >= 1, "a normal theory with no extension: " + JSON.stringify(T));
    for (let i = 0; i < X.length; i += 1) for (let j = i + 1; j < X.length; j += 1) { multi += 1; const u = new Set([...X[i].keys, ...X[j].keys]); assert.ok([...u].some((k) => u.has((k[0] === "+" ? "-" : "+") + k.slice(1))), "two extensions of a normal theory that are jointly consistent"); }
    for (const a of DL.atomsOfTheory(T)) { const l = DL.lit(a), c = DL.consequence(T, l), inAll = X.every((e) => e.keys.includes("+" + a)), inSome = X.some((e) => e.keys.includes("+" + a)); assert.equal(c.skeptical, inAll); assert.equal(c.credulous, inSome); }
  }
  assert.ok(multi > 0, `normal theories ${n}, pairs of distinct extensions checked ${multi}`); console.log(`normal theories ${n}: ${multi} pairs of distinct extensions, all jointly inconsistent`);
});

test("FALSIFIER (default logic): testing justifications against the set being built, not the extension, disagrees with the process-tree gold", () => {
  const r = lcg(93); let caught = 0, n = 0;
  for (let t = 0; t < 1500; t += 1) { const T = randomTheory(r); n += 1; if (JSON.stringify(goldBrute(T, true)) !== JSON.stringify(goldProcess(T))) caught += 1; }
  assert.ok(caught > 0, `the broken Gamma is caught on ${caught} of ${n} theories`); console.log(`broken Gamma caught on ${caught} of ${n}`);
  const T = DL.EXAMPLES.noExtension; assert.notDeepEqual(goldBrute(T, true), goldProcess(T), "the broken Gamma gives : p / not p an extension");
});

test("Gold D (inheritance): Tweety does not fly by specificity, Nixon is neither, and the textbook verdicts survive extending the chains", () => {
  const R = DL.inheritanceReasoner(DL.NETWORKS.tweety);
  assert.equal(R.inherits("tweety", "flies").sign, "-"); assert.deepEqual(R.inherits("tweety", "flies").path, ["tweety", "penguin", "flies"]);
  assert.equal(R.inherits("tweety", "bird").sign, "+"); assert.equal(R.inherits("bird", "flies").sign, "+");
  assert.equal(DL.inherits(DL.NETWORKS.nixon, "nixon", "pacifist").status.cell, "NUL·Figure");
  // a longer specific chain: tweety -> emperor -> penguin -> seabird -> bird -> flies, penguin -/-> flies
  const long = { links: [["tweety", "emperor"], ["emperor", "penguin"], ["penguin", "seabird"], ["seabird", "bird"], ["bird", "flies"]].map(([from, to]) => ({ from, to, pos: true })).concat([{ from: "penguin", to: "flies", pos: false }]) };
  assert.equal(DL.inherits(long, "tweety", "flies").sign, "-");
  // the off-path case: the more specific node is a sibling, not on the path; tweety -> penguin -> bird, tweety -> bird, bird -> flies, penguin -/-> flies
  const off = { links: [{ from: "tweety", to: "penguin", pos: true }, { from: "penguin", to: "bird", pos: true }, { from: "tweety", to: "bird", pos: true }, { from: "bird", to: "flies", pos: true }, { from: "penguin", to: "flies", pos: false }] };
  assert.equal(DL.inherits(off, "tweety", "flies").sign, "-");
});

function randomNet(r, { positiveOnly = false } = {}) {
  const n = ri(r, 3, 7), links = [];
  for (let a = 0; a < n; a += 1) for (let b = a + 1; b < n; b += 1) if (r() < 0.35) links.push({ from: "n" + a, to: "n" + b, pos: positiveOnly || r() < 0.7 });
  return { n, links };
}
test("Gold D on 600 seeded acyclic networks: never both verdicts; on positive-only networks supported iff reachable; a direct link always decides", () => {
  const r = lcg(94); const tally = { positive: 0, negative: 0, neither: 0, reach: 0 };
  for (let t = 0; t < 600; t += 1) {
    const positiveOnly = t % 3 === 0, net = randomNet(r, { positiveOnly }), R = DL.inheritanceReasoner(net);
    const reach = (a, b) => { const seen = new Set([a]), st = [a]; while (st.length) { const u = st.pop(); for (const l of net.links) if (l.from === u && !seen.has(l.to)) { seen.add(l.to); st.push(l.to); } } return a !== b && seen.has(b); };
    for (let a = 0; a < net.n; a += 1) for (let b = a + 1; b < net.n; b += 1) {
      const x = "n" + a, z = "n" + b, w = R.inherits(x, z), v = w.sign === "+" ? "positive" : w.sign === "-" ? "negative" : "neither"; tally[v] += 1; if (v === "neither") assert.equal(w.status.cell, "NUL·Figure"); else assert.equal(w.status.cell, "CON·Figure");
      const posPath = (() => { for (const pos of [true, false]) { const paths = []; const go = (p) => { const last = p[p.length - 1]; for (const l of net.links) if (l.from === last && l.pos) go([...p, l.to]); paths.push(p); }; go([x]); if (paths.some((p) => net.links.some((l) => l.from === p[p.length - 1] && l.to === z && l.pos === pos) && R.supports([...p, z], pos))) return pos; } return null; })();
      // never both: if some supported path is positive, no supported path is negative
      const supported = (pos) => { const paths = []; const go = (p) => { const last = p[p.length - 1]; for (const l of net.links) if (l.from === last && l.pos) go([...p, l.to]); paths.push(p); }; go([x]); return paths.some((p) => net.links.some((l) => l.from === p[p.length - 1] && l.to === z && l.pos === pos) && R.supports([...p, z], pos)); };
      assert.ok(!(supported(true) && supported(false)), "both verdicts supported: " + JSON.stringify({ net, x, z }));
      if (positiveOnly) { assert.equal(v === "positive", reach(x, z), "positive-only reachability " + JSON.stringify({ net, x, z })); tally.reach += 1; }
      const direct = net.links.find((l) => l.from === x && l.to === z); if (direct) assert.equal(v, direct.pos ? "positive" : "negative");
      assert.ok(posPath === null || v !== "neither");
    }
  }
  assert.ok(tally.positive > 0 && tally.negative > 0 && tally.neither > 0 && tally.reach > 0, JSON.stringify(tally)); console.log("inheritance verdicts:", JSON.stringify(tally));
});

test("FALSIFIER (inheritance): without preemption Tweety becomes 'neither', which the textbook gold rejects", () => {
  assert.equal(DL.inherits(DL.NETWORKS.tweety, "tweety", "flies", { preemption: false }).status.cell, "NUL·Figure");
  assert.notEqual(DL.inherits(DL.NETWORKS.tweety, "tweety", "flies", { preemption: false }).sign, "-");
});

test("refusals: a malformed theory, too many defaults, a cyclic network", () => {
  assert.throws(() => DL.extensions({ W: [] }), /default-logic/);
  assert.throws(() => DL.extensions({ W: [], D: Array.from({ length: DL.MAX_DEFAULTS + 1 }, () => DL.normal([], [DL.lit("p")])) }), /at most/);
  assert.throws(() => DL.inherits({ links: [{ from: "a", to: "b", pos: true }, { from: "b", to: "a", pos: true }] }, "a", "b"), /cycle/);
});
