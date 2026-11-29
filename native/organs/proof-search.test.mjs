// native/organs/proof-search.test.mjs — resolution and natural deduction against truth tables, written here and reached a DIFFERENT way.
// Gold A: a clause set is unsatisfiable iff no row of its truth table satisfies it; resolution must refute exactly those, and every refutation
//   must replay step by step (checkRefutation). Gold B: cnf(f) agrees with f on every row. Gold C: every natural-deduction proof the finder
//   returns passes the checker, and its conclusion is a classical consequence of its premises by truth table (a tautology when there are none).
// FALSIFIER: a tampered proof (one line's formula replaced, or an assumption cited from outside its closed subproof) is rejected; a
//   resolution "proof" with a wrong resolvent is rejected.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/proof-search.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { cnf, resolve, checkRefutation, proves, check, checkSequent, findProof, BOT, MAX_CLAUSES, DEFAULT_MAX_DEPTH } from "./proof-search.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const p = (a) => ({ atom: a }), not = (f) => ({ not: f }), and = (f, g) => ({ and: [f, g] }), or = (f, g) => ({ or: [f, g] }), imp = (f, g) => ({ imp: [f, g] });
const ev = (f, v) => f.atom !== undefined ? v[f.atom] : f.bot ? false : f.not ? !ev(f.not, v) : f.and ? ev(f.and[0], v) && ev(f.and[1], v) : f.or ? ev(f.or[0], v) || ev(f.or[1], v) : (!ev(f.imp[0], v) || ev(f.imp[1], v));
const atomsIn = (f, s = new Set()) => { if (f.atom !== undefined) s.add(f.atom); else for (const g of [f.not, ...(f.and || []), ...(f.or || []), ...(f.imp || [])]) if (g) atomsIn(g, s); return s; };
const rows = (atoms) => Array.from({ length: 1 << atoms.length }, (_, m) => Object.fromEntries(atoms.map((a, i) => [a, !!((m >> i) & 1)])));
const ttValid = (ps, c) => { const atoms = [...new Set([...ps, c].flatMap((f) => [...atomsIn(f)]))]; return rows(atoms).every((v) => !ps.every((f) => ev(f, v)) || ev(c, v)); };
const clauseTrue = (c, v) => c.some((l) => (l[0] === "+") === v[l.slice(1)]);
function rf(r, d, atoms = ["p", "q", "r"]) {
  if (d === 0 || r() < 0.3) return p(atoms[Math.floor(r() * atoms.length)]);
  const k = Math.floor(r() * 4);
  return k === 0 ? not(rf(r, d - 1, atoms)) : k === 1 ? and(rf(r, d - 1, atoms), rf(r, d - 1, atoms)) : k === 2 ? or(rf(r, d - 1, atoms), rf(r, d - 1, atoms)) : imp(rf(r, d - 1, atoms), rf(r, d - 1, atoms));
}

test("resolution refutes exactly the unsatisfiable clause sets (truth tables) on 1,500 seeded CNFs, and every refutation replays", () => {
  const r = lcg(61), n = { unsat: 0, sat: 0, proofSteps: 0, subsumedAway: 0 };
  for (let i = 0; i < 1500; i += 1) {
    const atoms = ["a", "b", "c", "d", "e"].slice(0, 2 + Math.floor(r() * 4)), clauses = [];
    for (let k = 0; k < 2 + Math.floor(r() * 12); k += 1) { const c = []; for (let j = 0; j < 1 + Math.floor(r() * 3); j += 1) c.push((r() < 0.5 ? "+" : "-") + atoms[Math.floor(r() * atoms.length)]); clauses.push(c); }
    const gold = !rows(atoms).some((v) => clauses.every((c) => clauseTrue(c, v))), res = resolve(clauses);
    assert.equal(res.unsat, gold, JSON.stringify(clauses));
    if (res.unsat) { const ck = checkRefutation(clauses, res.proof); assert.ok(ck.ok, ck.why); n.unsat += 1; n.proofSteps += res.proof.length; }
    else { n.sat += 1; if (res.saturated.length < new Set(clauses.map((c) => [...new Set(c)].sort().join(" "))).size) n.subsumedAway += 1; }
  }
  console.log("resolution seeded", n);
  assert.ok(n.unsat > 0 && n.sat > 0 && n.subsumedAway > 0, JSON.stringify(n));
});

test("cnf(f) agrees with f on every truth-table row for 1,000 seeded formulas with implication; bot is the empty clause", () => {
  const r = lcg(62); let clauses = 0;
  for (let i = 0; i < 1000; i += 1) { const f = rf(r, 3), C = cnf(f), atoms = [...atomsIn(f)]; clauses += C.length;
    for (const v of rows(atoms)) assert.equal(C.every((c) => clauseTrue(c, v)), ev(f, v), JSON.stringify(f)); }
  assert.deepEqual(cnf(BOT), [[]]); assert.deepEqual(cnf(not(BOT)), []); assert.ok(clauses > 0);
});

test("textbook entailments by resolution: modus ponens, the hypothetical syllogism, excluded middle; affirming the consequent is NOT refuted", () => {
  assert.ok(proves([imp(p("p"), p("q")), p("p")], p("q")).unsat);
  assert.ok(proves([imp(p("p"), p("q")), imp(p("q"), p("r"))], imp(p("p"), p("r"))).unsat);
  assert.ok(proves([], or(p("p"), not(p("p")))).unsat);
  const ac = proves([imp(p("p"), p("q")), p("q")], p("p")); assert.equal(ac.unsat, false); assert.ok(Array.isArray(ac.saturated));
  assert.ok(MAX_CLAUSES > 0);
});

test("the checker accepts a hand-written Fitch proof (p -> q, q -> r so p -> r) and the classical Peirce proof shape", () => {
  const P = p("p"), Q = p("q"), R = p("r");
  const proof = [
    { f: imp(P, Q), rule: "premise", refs: [], depth: 0 },
    { f: imp(Q, R), rule: "premise", refs: [], depth: 0 },
    { f: P, rule: "assume", refs: [], depth: 1 },
    { f: Q, rule: "impE", refs: [1, 3], depth: 1 },
    { f: R, rule: "impE", refs: [2, 4], depth: 1 },
    { f: imp(P, R), rule: "impI", refs: [[3, 5]], depth: 0 },
  ];
  const c = check(proof); assert.ok(c.ok, JSON.stringify(c.errors)); assert.ok(checkSequent(proof, [imp(P, Q), imp(Q, R)], imp(P, R)));
  const escaped = [...proof.slice(0, 6), { f: Q, rule: "R", refs: [4], depth: 0 }];
  const e = check(escaped); assert.equal(e.ok, false); assert.equal(e.errors[0].line, 7, "a line inside a closed subproof is not accessible");
  const unclosed = proof.slice(0, 5); assert.equal(check(unclosed).ok, false, "a proof may not end inside a subproof");
});

const TEXTBOOK = { "excluded middle": [[], or(p("p"), not(p("p")))], "double negation": [[], imp(not(not(p("p"))), p("p"))], "Peirce": [[], imp(imp(imp(p("p"), p("q")), p("p")), p("p"))],
  "contraposition": [[imp(p("p"), p("q"))], imp(not(p("q")), not(p("p")))], "De Morgan": [[not(and(p("p"), p("q")))], or(not(p("p")), not(p("q")))],
  "distribution": [[and(p("p"), or(p("q"), p("r")))], or(and(p("p"), p("q")), and(p("p"), p("r")))], "disjunctive syllogism": [[or(p("p"), p("q")), not(p("p"))], p("q")],
  "ex falso": [[p("p"), not(p("p"))], p("q")] };
test("the finder proves the textbook sequents; each proof checks and its conclusion follows by truth table", () => {
  for (const [name, [ps, goal]] of Object.entries(TEXTBOOK)) {
    const pr = findProof(ps, goal); assert.ok(pr, `${name}: found within depth ${DEFAULT_MAX_DEPTH}`); assert.ok(checkSequent(pr, ps, goal), name); assert.ok(ttValid(ps, goal), name);
  }
  assert.equal(findProof(...TEXTBOOK.Peirce, { maxDepth: 1 }), null, "below the bound the answer is null: not found, which is not unprovable");
});

test("seeded sequents: every found proof checks and is truth-table valid; invalid sequents are never proved; the found and the not-found are counted", () => {
  const r = lcg(63), n = { validTried: 0, found: 0, notFoundWithinBound: 0, invalidTried: 0, lines: 0, subproofRules: {} };
  for (let i = 0; i < 500; i += 1) {
    const ps = Array.from({ length: Math.floor(r() * 3) }, () => rf(r, 2)), goal = rf(r, 2), valid = ttValid(ps, goal);
    const pr = findProof(ps, goal);
    if (!valid) { n.invalidTried += 1; assert.equal(pr, null, "an invalid sequent is never proved"); continue; }
    n.validTried += 1;
    if (!pr) { n.notFoundWithinBound += 1; continue; }
    n.found += 1; n.lines += pr.length; assert.ok(checkSequent(pr, ps, goal));
    for (const L of pr) if (["impI", "notI", "RAA", "orE"].includes(L.rule)) n.subproofRules[L.rule] = (n.subproofRules[L.rule] || 0) + 1;
  }
  console.log("natural deduction seeded", n);
  assert.ok(n.found > 0 && n.invalidTried > 0, JSON.stringify(n));
  for (const rule of ["impI", "notI", "RAA", "orE"]) assert.ok(n.subproofRules[rule] > 0, `${rule} exercised: ${JSON.stringify(n.subproofRules)}`);
});

test("FALSIFIER: tampering any non-premise line's formula, or citing an assumption from outside its subproof, is rejected; a wrong resolvent is rejected", () => {
  const r = lcg(64); let tampered = 0, escaped = 0;
  for (let i = 0; i < 300; i += 1) {
    const ps = Array.from({ length: Math.floor(r() * 3) }, () => rf(r, 2)), goal = rf(r, 2); if (!ttValid(ps, goal)) continue;
    const pr = findProof(ps, goal); if (!pr) continue;
    const idx = pr.map((L, k) => k).filter((k) => pr[k].rule !== "premise"); if (!idx.length) continue; const k = idx[Math.floor(r() * idx.length)];
    const bad = pr.map((L, j) => (j === k ? { ...L, f: p("tampered") } : L));
    assert.equal(checkSequent(bad, ps, goal), false, "a tampered line is rejected"); tampered += 1;
    const a = pr.findIndex((L) => L.rule === "assume");
    if (a >= 0) { const esc = [...pr, { f: pr[a].f, rule: "R", refs: [a + 1], depth: 0 }]; if (!pr.slice(0, a).some((L) => L.depth === 0 && JSON.stringify(L.f) === JSON.stringify(pr[a].f))) { assert.equal(check(esc).ok, false); escaped += 1; } }
  }
  console.log("tamper falsifier", { tampered, escaped });
  assert.ok(tampered > 0 && escaped > 0);
  const res = proves([p("a")], p("a")); assert.ok(res.unsat);
  const forged = res.proof.map((s) => (s.from ? { ...s, clause: ["+zz"] } : s)); assert.equal(checkRefutation([["+a"], ["-a"]], forged).ok, false);
  assert.equal(checkRefutation([["+a"]], res.proof).ok, false, "a step that is not an input clause is rejected");
});
