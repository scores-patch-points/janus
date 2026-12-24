// native/organs/phasepost-calculus.test.mjs — computable functions built on six phaseposts, against native arithmetic, with knockouts and the desert cell.
// Golds: BigInt arithmetic on seeded inputs; the knockout table by exhaustive search of every construction up to a size; the integers against signed BigInt.
// EXPLORATORY: seeded and exhaustive-to-a-bound; "not found up to size k" is a bounded negative, never a proof of impossibility. Run: node --test native/organs/phasepost-calculus.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as K from "./phasepost-calculus.js";

const lcg = (seed) => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
const L = K.library(), v = (n, a) => K.run(L.get(n), a);

test("the six schemes each occupy their declared phasepost, in helix order (NUL INS SEG CON SYN EVA)", () => {
  assert.deepEqual(["Z", "S", "P", "C", "R", "M"].map((k) => K.CELL[k].cell), ["NUL·Figure", "INS·Figure", "SEG·Figure", "CON·Figure", "SYN·Pattern", "EVA·Pattern"]);
  const ranks = ["Z", "S", "P", "C", "R", "M"].map((k) => K.rank(K.CELL[k])); assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b), "Kleene's schemes fall in helix order");
  assert.ok(!Object.values(K.CELL).some((c) => c.op === K.DESERT.op && c.grain === K.DESERT.grain), "no scheme lands in the desert cell");
});

test("the library equals native arithmetic on seeded inputs; minimisation is partial and says so (beyond_fuel), never a wrong value", () => {
  const r = lcg(81), ri = (a, b) => a + Math.floor(r() * (b - a + 1)); let n = 0, partial = 0;
  const gold = { add: (a, b) => a + b, mul: (a, b) => a * b, pow: (x, k) => x ** k, monus: (a, b) => (a > b ? a - b : 0n), eq: (a, b) => (a === b ? 1n : 0n), lt: (a, b) => (a < b ? 1n : 0n), absdiff: (a, b) => (a > b ? a - b : b - a) };
  for (let i = 0; i < 400; i += 1) {
    for (const [name, g] of Object.entries(gold)) { const a = BigInt(ri(0, 9)), b = BigInt(ri(0, name === "pow" ? 4 : 9)); /* iterated addition costs about the size of the result: 9^4 fits the fuel, 9^5 = 59,049 does not (a stated cost of building from the six alone) */ assert.equal(v(name, [a, b]).value, g(a, b), `${name}(${a}, ${b})`); n += 1; }
    const x = BigInt(ri(0, 12)); assert.equal(v("pred", [x]).value, x > 0n ? x - 1n : 0n); assert.equal(v("sg", [x]).value, x > 0n ? 1n : 0n); assert.equal(v("nsg", [x]).value, x > 0n ? 0n : 1n);
    if (x <= 6n) { let f = 1n; for (let k = 2n; k <= x; k += 1n) f *= k; assert.equal(v("fact", [x]).value, f); }
    const a = BigInt(ri(0, 30)), b = BigInt(ri(0, 6)), d = v("div", [a, b]);
    if (b === 0n) { assert.equal(d.outcome, "beyond_fuel"); partial += 1; } else assert.equal(d.value, a / b);
    const h = v("half", [a]); if (a % 2n === 0n) assert.equal(h.value, a / 2n); else { assert.equal(h.outcome, "beyond_fuel"); partial += 1; }
    n += 6;
  }
  assert.ok(n > 0 && partial > 0, `checked ${n}, partial outcomes ${partial}`);
});

test("FINDING (negative): the operators one construction needs are not always a prefix of the helix (pred uses NUL SEG SYN, no INS, no CON)", () => {
  const ops = K.cellsOf(L.get("pred")).ops; assert.deepEqual(ops, ["NUL", "SEG", "SYN"]);
  const prefixOK = (os) => os.every((o, i) => ["NUL", "SIG", "INS", "SEG", "CON", "SYN", "DEF", "EVA", "REC"].indexOf(o) <= i + 3); void prefixOK;
  assert.ok([...L.values()].every((f) => K.conceptOf(f).chain.length >= 1), "every construction still reads as a concept in helix order");
  assert.ok([...L.values()].filter((f) => K.cellsOf(f).ops.includes("EVA")).every((f) => K.cellsOf(f).ops.includes("SYN")), "every function that searches (EVA) also iterates (SYN) in this library");
});

test("KNOCKOUTS by exhaustive search up to 7 nodes: what each missing scheme makes unreachable (a bounded negative per cell)", () => {
  const grid1 = [[0], [1], [2], [3]], grid2 = [0, 1, 2, 3].flatMap((a) => [0, 1, 2, 3].map((b) => [a, b]));
  const targets = { zero: [(x) => 0, 1, grid1], one: [(x) => 1, 1, grid1], succ: [(x) => x + 1, 1, grid1], pred: [(x) => Math.max(0, x - 1), 1, grid1], sg: [(x) => (x > 0 ? 1 : 0), 1, grid1], add: [(a, b) => a + b, 2, grid2], first: [(a, b) => a, 2, grid2] };
  const all = ["Z", "S", "P", "C", "R"], table = {};
  for (const drop of [null, ...all]) {
    const set = all.filter((x) => x !== drop), cands = K.constructions(set, { maxSize: 7 }), row = {};
    for (const [name, [f, ar, grid]] of Object.entries(targets)) row[name] = K.reaches(cands, f, ar, grid) ? 1 : 0;
    table[drop ?? "none"] = row;
  }
  console.log("reached (1) up to 7 nodes, by scheme left out:", JSON.stringify(table));
  for (const t of Object.keys(targets)) assert.equal(table.none[t], 1, `${t} is reachable with all five`);
  assert.equal(table.P.add, 0, "no projection: two arguments cannot be told apart"); assert.equal(table.P.first, 0);
  assert.equal(table.S.succ, 0, "no successor: nothing grows"); assert.equal(table.S.add, 0); assert.equal(table.S.one, 0);
  assert.equal(table.R.add, 0, "no recursion: no iteration"); assert.equal(table.R.pred, 0); assert.equal(table.R.sg, 0);
  assert.equal(table.C.add, 0, "no composition: no step function can be built from the successor");
  assert.equal(table.Z.add, 1, "add never needs zero: NUL is not used by every function");
});

test("the desert cell: a whole from the ambient is refused; integration is a cut (SEG·Pattern) then a composed sum (SYN·Pattern), equal to the direct sum", () => {
  const sq = L.get("mul"), f = (x) => run2(sq, x), run2 = (g, x) => K.run(g, [x, x]).value;
  assert.equal(K.integrate(f, { partition: [], measure: () => 1 }).gap, "no_partition");
  const pts = [...Array(10).keys()], part = pts.map((p) => [p]), I = K.integrate(f, { partition: part, measure: () => 1 });
  assert.equal(I.value, pts.reduce((s, p) => s + BigInt(p * p), 0n)); assert.deepEqual(I.chain.chain, ["SEG·Pattern", "SYN·Pattern"]);
  const coarse = K.integrate(f, { partition: [[0, 1, 2, 3, 4], [5, 6, 7, 8, 9]], measure: (c) => c.length });
  assert.ok(coarse.value !== I.value, "a coarser cut gives a different sum: the partition is part of the answer, as Riemann's is");
});

test("REC: the integers as a quotient of pairs of naturals equal signed arithmetic on seeded pairs, and the frame's own same() is the quotient", () => {
  const Zq = K.Z_FROM_N, r = lcg(83), ri = () => BigInt(Math.floor(r() * 21)); let n = 0;
  for (let i = 0; i < 1000; i += 1) {
    const a = Zq.of(ri(), ri()), b = Zq.of(ri(), ri()), va = Zq.value(a), vb = Zq.value(b);
    assert.equal(Zq.value(Zq.add(a, b)), va + vb); assert.equal(Zq.value(Zq.mul(a, b)), va * vb); assert.equal(Zq.value(Zq.neg(a)), -va);
    assert.equal(Zq.same(a, b), va === vb); n += 1;
  }
  assert.equal(Zq.cell.cell, "REC·Pattern"); assert.ok(n > 0);
});

test("FALSIFIERS: a successor that adds two, a projection off by one, and a recursion that stops one short each break the arithmetic gold", () => {
  const badS = () => Object.freeze({ ...K.S(), run: ([x]) => x + 2n }), add2 = K.R(K.P(1, 1), K.C(badS(), [K.P(2, 3)]));
  assert.notEqual(K.run(add2, [3, 4]).value, 7n);
  const swap = K.R(K.P(1, 1), K.C(K.S(), [K.P(1, 3)])); assert.notEqual(K.run(swap, [3, 4]).value, 7n, "projecting the counter, not the accumulator");
  assert.throws(() => K.P(0, 2), RangeError); assert.throws(() => K.C(K.S(), [K.P(1, 1), K.P(1, 1)]), TypeError);
  const DEF = new Map(); K.define(DEF, "add", L.get("add")); assert.throws(() => K.define(DEF, "add", L.get("mul")), /already holds/);
});
