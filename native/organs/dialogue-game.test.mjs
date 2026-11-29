// native/organs/dialogue-game.test.mjs — argument games (row E5) against the extension semantics of formal-argumentation.js, which reach acceptance a
// DIFFERENT way (a fixpoint of the defence function; maximal admissible sets by subset enumeration). The game organ never calls them.
// Checks: (1) P hasStrategy the grounded game for a iff a is in the grounded extension; the returned strategy is legal and hasStrategy by an independent walk, and every
// argument P moves in it is itself grounded. (2) P hasStrategy the credulous game iff a is in some preferred extension, and P's committed position is admissible.
// (3) The line-only credulous game is compared with preferred semantics and every disagreement is counted: a negative result, recorded with a pinned witness.
// FALSIFIER: the grounded game WITHOUT the rule that P may not repeat (a repeated position counted as a win for P) disagrees with the grounded extension.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/dialogue-game.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { groundedGame, credulousGame, lineGame } from "./dialogue-game.js";
import { grounded, preferred, admissible, MAX_ARGS } from "./formal-argumentation.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
function randomAF(r) {
  const n = 1 + Math.floor(r() * 7), args = Array.from({ length: n }, (_, i) => "a" + i), attacks = [];
  for (const x of args) for (const y of args) if (r() < 0.25) attacks.push([x, y]);
  return { args, attacks };
}
const attackersOf = (af, x) => af.attacks.filter(([, y]) => y === x).map(([u]) => u);
/** walk a grounded-game strategy: every O attack on every P argument is answered by a legal, unrepeated P attacker, down to the leaves */
function legalGroundedStrategy(af, node, usedP) {
  const att = attackersOf(af, node.arg), answered = new Set(node.replies.map((r) => r.attack));
  if (att.some((d) => !answered.has(d))) return false;
  return node.replies.every(({ attack, answer }) => af.attacks.some(([u, v]) => u === answer.arg && v === attack) && !usedP.has(answer.arg) && legalGroundedStrategy(af, answer, new Set([...usedP, answer.arg])));
}
const pArgs = (node, out = new Set()) => { out.add(node.arg); for (const r of node.replies) pArgs(r.answer, out); return out; };
const depth = (node) => (node.replies.length ? 1 + Math.max(...node.replies.map((r) => depth(r.answer))) : 0);

test("grounded game: P has a winning strategy iff the argument is grounded (1,500 seeded frameworks, every argument claimed); the strategy is legal", () => {
  const r = lcg(31); let hasStrategy = 0, losses = 0, deep = 0;
  for (let i = 0; i < 1500; i += 1) {
    const af = randomAF(r), G = new Set(grounded(af));
    for (const a of af.args) {
      const g = groundedGame(af, a);
      assert.equal((g.status.cell === "SYN·Figure"), G.has(a), `grounded game for ${a} in ${JSON.stringify(af)}`);
      if ((g.status.cell === "SYN·Figure")) {
        hasStrategy += 1; assert.ok(legalGroundedStrategy(af, g.strategy, new Set([a])), "the strategy is not a legal winning strategy");
        for (const x of pArgs(g.strategy)) assert.ok(G.has(x), "P moved an argument that is not grounded");
        if (depth(g.strategy) >= 2) deep += 1;
      } else losses += 1;
    }
  }
  console.log(`  grounded game: ${hasStrategy} won, ${losses} lost, ${deep} winning strategies of depth >= 2 (reinstatement)`);
  assert.ok(hasStrategy > 0 && losses > 0 && deep > 0);
});

test("credulous game (pooled, conflict-free commitments): P hasStrategy iff the argument is in some preferred extension; the position is admissible (1,500 seeded)", () => {
  const r = lcg(32); let hasStrategy = 0, losses = 0, credOnly = 0;
  for (let i = 0; i < 1500; i += 1) {
    const af = randomAF(r), P = preferred(af), G = new Set(grounded(af));
    for (const a of af.args) {
      const c = credulousGame(af, a), want = P.some((S) => S.includes(a));
      assert.equal((c.status.cell === "SYN·Figure"), want, `credulous game for ${a} in ${JSON.stringify(af)}`);
      if ((c.status.cell === "SYN·Figure")) { hasStrategy += 1; assert.ok(admissible(af, new Set(c.position)) && c.position.includes(a), "the committed position is not admissible"); if (!G.has(a)) credOnly += 1; }
      else losses += 1;
    }
  }
  console.log(`  credulous game: ${hasStrategy} won (${credOnly} credulous but not grounded), ${losses} lost`);
  assert.ok(hasStrategy > 0 && losses > 0 && credOnly > 0);
});

test("FINDING (negative): the credulous game with line rules only is not preferred semantics; every disagreement is a line-game win the preferred sets refuse", () => {
  // pinned witness: a is attacked by b and c; d answers b, e answers c, but d and e attack each other. In each line alone P answers and O runs out of
  // fresh attacks (O may not repeat), so the line game says P hasStrategy; no conflict-free position answers both, so a is in no preferred extension.
  const w = { args: ["a", "b", "c", "d", "e"], attacks: [["b", "a"], ["c", "a"], ["d", "b"], ["e", "c"], ["d", "e"], ["e", "d"]] };
  assert.equal(lineGame(w, "a").status.op === "SYN", true); assert.equal(credulousGame(w, "a").status.op === "SYN", false);
  assert.ok(!preferred(w).some((S) => S.includes("a")), "the witness is real");
  const r = lcg(33); let tooGenerous = 0, tooStrict = 0, agree = 0;
  for (let i = 0; i < 1500; i += 1) {
    const af = randomAF(r), P = preferred(af);
    for (const a of af.args) {
      const l = lineGame(af, a).status.op === "SYN", want = P.some((S) => S.includes(a));
      if (l === want) agree += 1; else if (l) tooGenerous += 1; else tooStrict += 1;
    }
  }
  console.log(`  line game vs preferred: ${agree} agree, ${tooGenerous} line-game hasStrategy with a in no preferred extension, ${tooStrict} line-game losses with a credulously accepted`);
  assert.equal(tooStrict, 0, "the line game never refuses a credulously accepted argument (it is only too generous)");
  assert.ok(tooGenerous > 0, "the seeded frameworks reach the gap the witness shows: " + tooGenerous);
});

test("FALSIFIER: without the rule that P may not repeat (a repeated P position counted as P's), the grounded game disagrees with the grounded extension", () => {
  const repeatOk = (af, a) => {
    const pHasStrategy = (c, usedP) => attackersOf(af, c).every((d) => attackersOf(af, d).some((e) => usedP.has(e) || pHasStrategy(e, new Set([...usedP, e]))));
    return pHasStrategy(a, new Set([a]));
  };
  const nixon = { args: ["q", "r"], attacks: [["q", "r"], ["r", "q"]] };
  assert.equal(groundedGame(nixon, "q").status.op === "SYN", false); assert.equal(repeatOk(nixon, "q"), true, "the mutual attack is won by repetition");
  const r = lcg(34); let differ = 0;
  for (let i = 0; i < 800; i += 1) { const af = randomAF(r), G = new Set(grounded(af)); for (const a of af.args) if (repeatOk(af, a) !== G.has(a)) differ += 1; }
  console.log(`  FALSIFIER: the repeat-permitting game disagrees with grounded in ${differ} claims`);
  assert.ok(differ > 0);
});

test("pinned: reinstatement in a chain, the Nixon diamond, a self-attacker, and an odd cycle", () => {
  const chain = { args: ["a", "b", "c"], attacks: [["a", "b"], ["b", "c"]] };
  const g = groundedGame(chain, "c"); assert.equal((g.status.cell === "SYN·Figure"), true); assert.deepEqual(g.strategy, { arg: "c", replies: [{ attack: "b", answer: { arg: "a", replies: [] } }] });
  const nixon = { args: ["q", "r"], attacks: [["q", "r"], ["r", "q"]] };
  assert.equal(groundedGame(nixon, "q").status.op === "SYN", false); assert.equal(credulousGame(nixon, "q").status.op === "SYN", true); assert.deepEqual(credulousGame(nixon, "r").position, ["r"]);
  const selfie = { args: ["s"], attacks: [["s", "s"]] };
  assert.equal(groundedGame(selfie, "s").status.op === "SYN", false); assert.equal(credulousGame(selfie, "s").status.op === "SYN", false);
  const odd = { args: ["x", "y", "z"], attacks: [["x", "y"], ["y", "z"], ["z", "x"]] };
  for (const a of odd.args) { assert.equal(groundedGame(odd, a).status.op === "SYN", false); assert.equal(credulousGame(odd, a).status.op === "SYN", false); }
});

test("declared bounds and typed refusals", () => {
  assert.throws(() => groundedGame({ args: ["a"], attacks: [] }, "z"), TypeError);
  assert.throws(() => credulousGame({ args: ["a"], attacks: [["a", "q"]] }, "a"), TypeError);
  assert.throws(() => lineGame({ args: ["a"] }, "a"), TypeError);
  assert.throws(() => groundedGame({ args: Array.from({ length: MAX_ARGS + 1 }, (_, i) => "x" + i), attacks: [] }, "x0"), RangeError);
});
