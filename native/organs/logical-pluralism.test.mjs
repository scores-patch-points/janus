// native/organs/logical-pluralism.test.mjs — one argument, six consequence relations: the textbook table and the inclusion order.
// Gold A: the textbook verdicts (SEP "Logical Pluralism" §1, "Many-Valued Logic" §2, "Paraconsistent Logic" §1, "Intuitionistic Logic" §1,
//   "Relevance Logic" §1; imp read materially in the four many-valued logics), stated here as data and compared with the organs.
// Gold B: the inclusions as theorems; every seeded argument must respect each one, and each strict gap must appear (some argument valid in the wider
//   logic and not the narrower), so the order is not an artefact of everything being invalid.
// EXPLORATORY: seeded arguments, nothing held out. Run: node --test native/organs/logical-pluralism.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { judge, judgeWith, JUDGES, INCLUSIONS, inclusionViolations, inScope, material } from "./logical-pluralism.js";

const P = { atom: "p" }, Q = { atom: "q" };
const not = (f) => ({ not: f }), and = (f, g) => ({ and: [f, g] }), or = (f, g) => ({ or: [f, g] }), imp = (f, g) => ({ imp: [f, g] });
const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
function rf(r, depth, atoms, withImp) {
  if (depth === 0 || r() < 0.3) return { atom: atoms[Math.floor(r() * atoms.length)] };
  const k = Math.floor(r() * (withImp ? 4 : 3)), x = () => rf(r, depth - 1, atoms, withImp);
  return k === 0 ? not(x()) : k === 1 ? and(x(), x()) : k === 2 ? or(x(), x()) : imp(x(), x());
}
//                                                   classical K3     LP     FDE    intuit. relevant
const TEXTBOOK = [
  ["explosion: p and not p / q", { premises: [and(P, not(P))], conclusion: Q }, [true, true, false, false, true, false]],
  ["excluded middle: / p or not p", { premises: [], conclusion: or(P, not(P)) }, [true, false, true, false, false, true]],
  ["disjunctive syllogism: p, not p or q / q", { premises: [P, or(not(P), Q)], conclusion: Q }, [true, true, false, false, true, false]],
  ["double negation elimination: not not p / p", { premises: [not(not(P))], conclusion: P }, [true, true, true, true, false, true]],
  ["Peirce: / ((p -> q) -> p) -> p", { premises: [], conclusion: imp(imp(imp(P, Q), P), P) }, [true, false, true, false, false, false]],
  ["double negation introduction: p / not not p", { premises: [P], conclusion: not(not(P)) }, [true, true, true, true, true, true]],
  ["modus ponens: p, p -> q / q", { premises: [P, imp(P, Q)], conclusion: Q }, [true, true, false, false, true, true]],
];
test("the textbook table: each argument's verdict per logic", () => {
  const rows = [];
  for (const [name, arg, want] of TEXTBOOK) {
    const got = judge(arg); rows.push(`${name.padEnd(46)} ${JUDGES.map((l) => `${l}:${got[l] ? "valid" : "invalid"}`).join(" ")}`);
    JUDGES.forEach((l, i) => assert.equal(got[l], want[i], `${name} under ${l}`));
    assert.deepEqual(inclusionViolations(arg, got), [], name);
  }
  console.log(rows.join("\n"));
});
function seededArguments(seed, n, withImp) {
  const r = lcg(seed), out = [];
  for (let i = 0; i < n; i += 1) out.push({ premises: Array.from({ length: Math.floor(r() * 3) }, () => rf(r, 2, ["p", "q", "r"], withImp)), conclusion: rf(r, 2, ["p", "q", "r"], withImp) });
  return out;
}
test("the inclusion order holds on 1,200 seeded arguments (800 with imp, 400 first-degree), and every strict gap is witnessed (FDE and relevant coincide on first-degree)", () => {
  const args = [...seededArguments(71, 800, true), ...seededArguments(72, 400, false)], validCount = Object.fromEntries(JUDGES.map((l) => [l, 0]));
  const gaps = Object.fromEntries(INCLUSIONS.map(([n, w]) => [`${n} < ${w}`, 0])), scoped = Object.fromEntries(INCLUSIONS.map(([n, w]) => [`${n} < ${w}`, 0]));
  for (const arg of args) {
    const v = judge(arg); assert.deepEqual(inclusionViolations(arg, v), [], JSON.stringify(arg));
    for (const l of JUDGES) if (v[l]) validCount[l] += 1;
    for (const [n, w, s] of INCLUSIONS) if (inScope(s, arg)) { scoped[`${n} < ${w}`] += 1; if (v[w] && !v[n]) gaps[`${n} < ${w}`] += 1; }
  }
  console.log("valid per logic:", JSON.stringify(validCount)); console.log("arguments in scope:", JSON.stringify(scoped)); console.log("strict-gap witnesses:", JSON.stringify(gaps));
  for (const l of JUDGES) assert.ok(validCount[l] > 0, l + " found something valid");
  for (const [k, n] of Object.entries(gaps)) if (k !== "FDE < relevant") assert.ok(n > 0, `the inclusion ${k} is strict: some argument is valid in the wider and not the narrower`);
  // FINDING: on first-degree arguments the relevant judge and FDE coincide (no gap either way): the first-degree fragment of R is FDE (Anderson-Belnap)
  assert.equal(gaps["FDE < relevant"], 0); assert.ok(scoped["FDE < relevant"] > 0);
  for (const arg of args) if (inScope(INCLUSIONS[6][2], arg)) { const v = judge(arg); assert.equal(v.relevant, v.FDE, JSON.stringify(arg)); }
});
test("K3 and LP are incomparable, and intuitionistic and relevant are incomparable: each pair has witnesses both ways in the textbook table", () => {
  const v = TEXTBOOK.map(([, arg]) => judge(arg));
  const both = (a, b) => v.some((x) => x[a] && !x[b]) && v.some((x) => x[b] && !x[a]);
  assert.ok(both("K3", "LP")); assert.ok(both("intuitionistic", "relevant")); assert.ok(both("intuitionistic", "LP"));
});
test("FALSIFIER: a pluralism whose intuitionistic judge is the classical truth table collapses the table and is caught by the excluded-middle row", () => {
  const fake = (arg) => ({ ...judge(arg), intuitionistic: judgeWith("classical", arg) });
  const lem = TEXTBOOK[1][1]; assert.equal(fake(lem).intuitionistic, true); assert.equal(TEXTBOOK[1][2][4], false, "the table says excluded middle is not intuitionistic");
  // and an inclusion stated the wrong way round (classical in intuitionistic) is refuted on the seeded arguments
  let broken = 0; for (const arg of seededArguments(73, 300, true)) { const v = judge(arg); if (v.classical && !v.intuitionistic) broken += 1; }
  console.log(`classical-valid, intuitionistic-invalid seeded arguments: ${broken}`); assert.ok(broken > 0);
});
test("the material reading and typed refusals", () => {
  assert.deepEqual(material(imp(P, Q)), or(not(P), Q)); assert.throws(() => judgeWith("modal", { premises: [], conclusion: P }), TypeError);
  assert.throws(() => material({ nand: [] }), TypeError);
});
