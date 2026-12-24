// native/organs/argument-schemes.test.mjs — schemes and critical questions as a structured framework, against a gold that builds the attack relation
// a DIFFERENT way (a predicate over pairs, sub-arguments by recursion) and evaluates it by brute force over every subset (complete extensions:
// grounded = their intersection, preferred = the maximal admissible sets); hand-computed small frameworks; the argument type against truth tables.
// FALSIFIER: a builder that forgets that an attack on a sub-argument reaches the whole, and one that drops open assumptions, disagree with the gold.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/argument-schemes.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { SCHEMES, framework, evaluate, classify, undercuts, BURDEN_REASON } from "./argument-schemes.js";
import { MAX_ARGS } from "./formal-argumentation.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const key = (x) => JSON.stringify(x);
const pick = (r, xs) => xs[Math.floor(r() * xs.length)];

// ---- gold: the attack relation as a predicate, sub-arguments by recursion, semantics by subset enumeration ----
function goldAF(instances, prefer = []) {
  const byId = Object.fromEntries(instances.map((a) => [a.id, a]));
  const contains = (y, a) => y === a || (byId[y].uses || []).some((u) => contains(u, a));   // a is a sub-argument of y
  const nodes = instances.map((a) => ({ id: a.id, inst: a }));
  for (const a of instances) for (const q of SCHEMES[a.scheme].cqs) { const ans = (a.answers || {})[q.id] ?? "open"; if (ans === "fails" || (ans === "open" && q.burden === "proponent")) nodes.push({ id: a.id + "#" + q.id, target: a.id }); }
  const pos = (a) => a.conclusion.positive !== false;
  const attacksP = (X, Y) => {
    if (!Y.inst) return false;   // undercutters are unattacked in this lite version
    if (X.target) return contains(Y.id, X.target);
    return instances.some((s) => contains(Y.id, s.id) && s.id !== X.id && s.conclusion.claim === X.inst.conclusion.claim && pos(s) !== pos(X.inst) && !prefer.some(([u, v]) => u === s.id && v === X.id));
  };
  const args = nodes.map((n) => n.id), attacks = [];
  for (const X of nodes) for (const Y of nodes) if (attacksP(X, Y)) attacks.push([X.id, Y.id]);
  return { args, attacks: attacks.sort() };
}
function goldSemantics(af) {
  const n = af.args.length, subs = [];
  for (let m = 0; m < 1 << n; m += 1) subs.push(new Set(af.args.filter((_, i) => (m >> i) & 1)));
  const att = (S, b) => af.attacks.some(([x, y]) => y === b && S.has(x)), cf = (S) => !af.attacks.some(([x, y]) => S.has(x) && S.has(y));
  const def = (S, a) => af.attacks.filter(([, y]) => y === a).every(([x]) => att(S, x));
  const adm = subs.filter((S) => cf(S) && [...S].every((a) => def(S, a)));
  const complete = adm.filter((S) => af.args.every((a) => S.has(a) || !def(S, a)));
  const grounded = af.args.filter((a) => complete.every((S) => S.has(a))).sort();
  const sub = (A, B) => [...A].every((x) => B.has(x));
  const preferred = adm.filter((S) => !adm.some((T) => T.size > S.size && sub(S, T))).map((S) => [...S].sort()).sort();
  return { grounded, preferred };
}
function randomInstances(r) {
  const k = 2 + Math.floor(r() * 3), out = [];
  for (let i = 0; i < k; i += 1) {
    const scheme = pick(r, Object.keys(SCHEMES)), s = SCHEMES[scheme], claim = pick(r, ["c0", "c1"]);
    const bindings = Object.fromEntries(s.slots.map((x) => [x, x === s.conclusionSlot ? claim : x + i]));
    const answers = Object.fromEntries(s.cqs.map((q) => { const u = r(); return [q.id, u < 0.8 ? "holds" : u < 0.9 ? "fails" : "open"]; }));
    const uses = out.filter(() => r() < 0.3).map((a) => a.id);
    out.push({ id: "a" + i, scheme, bindings, conclusion: { claim, positive: r() < 0.5 }, uses, answers });
  }
  const prefer = []; for (const x of out) for (const y of out) if (x !== y && r() < 0.15 && !prefer.some(([u, v]) => u === y.id && v === x.id)) prefer.push([x.id, y.id]);
  return { instances: out, prefer };
}

test("seeded instance sets: the framework equals the predicate-built gold, and grounded / preferred equal brute force over every subset", () => {
  const r = lcg(51), n = { cases: 0, skippedTooLarge: 0, undercut: 0, rebut: 0, subArgPropagation: 0, preferenceBlocked: 0, groundedNonEmpty: 0, severalPreferred: 0 };
  for (let i = 0; i < 400; i += 1) {
    const { instances, prefer } = randomInstances(r), gaf = goldAF(instances, prefer);
    if (gaf.args.length > MAX_ARGS) { n.skippedTooLarge += 1; continue; }
    const e = evaluate(instances, { prefer }), g = goldSemantics(gaf);
    assert.deepEqual(e.af.args.slice().sort(), gaf.args.slice().sort()); assert.deepEqual(e.af.attacks, gaf.attacks, key({ instances, prefer }));
    assert.deepEqual(e.grounded, g.grounded); assert.deepEqual(e.preferred, g.preferred);
    n.cases += 1; if (e.undercutters.length) n.undercut += 1; if (e.rebuttals.length) n.rebut += 1;
    if (instances.some((a) => (a.uses || []).length) && e.af.attacks.length) n.subArgPropagation += 1;
    if (prefer.some(([u, v]) => instances.find((a) => a.id === u).conclusion.claim === instances.find((a) => a.id === v).conclusion.claim && instances.find((a) => a.id === u).conclusion.positive !== instances.find((a) => a.id === v).conclusion.positive)) n.preferenceBlocked += 1;
    if (e.grounded.length) n.groundedNonEmpty += 1; if (e.preferred.length > 1) n.severalPreferred += 1;
  }
  console.log("argument-schemes seeded", n);
  for (const [k, v] of Object.entries(n)) if (k !== "skippedTooLarge") assert.ok(v > 0, `${k} exercised: ${JSON.stringify(n)}`);
});

const expert = (id, who, claim, positive, answers = {}) => ({ id, scheme: "EXPERT_OPINION", bindings: { expert: who, domain: "medicine", claim }, conclusion: { claim, positive },
  answers: { EXPERTISE: "holds", FIELD: "holds", OPINION: "holds", TRUSTWORTHINESS: "holds", CONSISTENCY: "holds", BACKUP_EVIDENCE: "holds", ...answers } });
test("hand-computed: dueling experts split credulously; a failed exception undercuts one; an open assumption undercuts, an open exception does not", () => {
  const duel = evaluate([expert("e1", "x", "safe", true), expert("e2", "y", "safe", false)]);
  assert.deepEqual(duel.af.attacks, [["e1", "e2"], ["e2", "e1"]]); assert.deepEqual(duel.grounded, []); assert.deepEqual(duel.preferred, [["e1"], ["e2"]]);
  assert.deepEqual([duel.claims.safe.positive.cell, duel.claims.safe.negative.cell], ["SEG·Pattern", "SEG·Pattern"]);
  const undercut = evaluate([expert("e1", "x", "safe", true), expert("e2", "y", "safe", false, { CONSISTENCY: "fails" })]);
  assert.deepEqual(undercut.grounded, ["e1", "e2#CONSISTENCY"], "the undercutter defeats e2, which reinstates e1");
  assert.equal(undercut.instances.e1.cell, "SYN·Pattern"); assert.equal(undercut.instances.e2.cell, "NUL·Figure");
  const openAssumption = evaluate([expert("e1", "x", "safe", true, { FIELD: "open" })]); assert.equal(openAssumption.instances.e1.cell, "NUL·Figure");
  const openException = evaluate([expert("e1", "x", "safe", true, { TRUSTWORTHINESS: "open" })]); assert.equal(openException.instances.e1.cell, "SYN·Pattern");
  const overridden = evaluate([expert("e1", "x", "safe", true, { TRUSTWORTHINESS: "open" })], { burdens: { EXPERT_OPINION: { TRUSTWORTHINESS: "proponent" } } }); assert.equal(overridden.instances.e1.cell, "NUL·Figure", "a caller may shift the burden, declared");
  const preferredOne = evaluate([expert("e1", "x", "safe", true), expert("e2", "y", "safe", false)], { prefer: [["e1", "e2"]] });
  assert.deepEqual(preferredOne.af.attacks, [["e1", "e2"]]); assert.deepEqual(preferredOne.grounded, ["e1"]);
  assert.ok(BURDEN_REASON.includes("Carneades")); assert.equal(undercuts("opponent", "open"), false); assert.equal(undercuts("proponent", "open"), true); assert.throws(() => undercuts("opponent", "maybe"), TypeError);
});
test("hand-computed chain: practical reasoning built on a causal argument falls when the causal sub-argument is undercut", () => {
  const cause = { id: "c", scheme: "CAUSE_TO_EFFECT", bindings: { cause: "smoking", effect: "harm" }, conclusion: { claim: "harm" }, answers: { GENERALIZATION_STRENGTH: "holds", CAUSE_OCCURS: "holds", INTERFERING_CAUSE: "fails" } };
  const act = { id: "q", scheme: "PRACTICAL_REASONING", bindings: { agent: "me", goal: "health", action: "quit" }, conclusion: { claim: "quit" }, uses: ["c"], answers: { ALTERNATIVE_MEANS: "holds", CONFLICTING_GOALS: "holds", SIDE_EFFECTS: "holds", FEASIBILITY: "holds" } };
  const e = evaluate([cause, act]);
  assert.deepEqual(e.af.attacks, [["c#INTERFERING_CAUSE", "c"], ["c#INTERFERING_CAUSE", "q"]]); assert.equal(e.instances.q.cell, "NUL·Figure");
  const ok = evaluate([{ ...cause, answers: { ...cause.answers, INTERFERING_CAUSE: "holds" } }, act]); assert.equal(ok.instances.q.cell, "SYN·Pattern");
  assert.throws(() => framework([{ ...cause, uses: ["c"] }]), TypeError, "an argument cannot be its own sub-argument");
  assert.throws(() => framework([{ ...cause, conclusion: { claim: "smoking" } }]), TypeError, "the conclusion must fill the scheme's conclusion slot");
  assert.throws(() => framework([{ ...cause, scheme: "AD_HOMINEM" }]), TypeError, "an undeclared scheme is a typed gap");
});

// ---- the argument type, against truth tables ----
const p = (a) => ({ atom: a }), not = (f) => ({ not: f }), and = (f, g) => ({ and: [f, g] }), or = (f, g) => ({ or: [f, g] });
const ev = (f, v) => f.atom !== undefined ? v[f.atom] : f.not ? !ev(f.not, v) : f.and ? ev(f.and[0], v) && ev(f.and[1], v) : ev(f.or[0], v) || ev(f.or[1], v);
const atomsIn = (f, s = new Set()) => { if (f.atom !== undefined) s.add(f.atom); else for (const g of [f.not, ...(f.and || []), ...(f.or || [])]) if (g) atomsIn(g, s); return s; };
const tt = (ps, c) => { const atoms = [...new Set([...ps, c].flatMap((f) => [...atomsIn(f)]))]; for (let m = 0; m < 1 << atoms.length; m += 1) { const v = {}; atoms.forEach((a, i) => { v[a] = !!((m >> i) & 1); }); if (ps.every((f) => ev(f, v)) && !ev(c, v)) return false; } return true; };
function rf(r, d) { if (d === 0 || r() < 0.3) return p(pick(r, ["p", "q", "r"])); const k = Math.floor(r() * 3); return k === 0 ? not(rf(r, d - 1)) : k === 1 ? and(rf(r, d - 1), rf(r, d - 1)) : or(rf(r, d - 1), rf(r, d - 1)); }
test("classify on 1,000 seeded arguments agrees with truth tables: deductive exactly when valid, abductive exactly when the conclusion explains every premise", () => {
  const r = lcg(52), n = { deductive: 0, abductive: 0, type_undeclared: 0 };
  for (let i = 0; i < 1000; i += 1) {
    const premises = Array.from({ length: 1 + Math.floor(r() * 2) }, () => rf(r, 2)), conclusion = rf(r, 2), c = classify({ premises, conclusion });
    const ded = tt(premises, conclusion), abd = !ded && premises.every((f) => tt([conclusion], f)) && !premises.every((f) => tt([], f));
    assert.equal(c.type, ded ? "deductive" : abd ? "abductive" : "type_undeclared", key({ premises, conclusion })); n[c.type] += 1;
  }
  console.log("classify seeded", n);
  for (const [k, v] of Object.entries(n)) assert.ok(v > 0, `${k} exercised: ${JSON.stringify(n)}`);
});
test("SEP «Types of Arguments» cases: modus ponens deductive; white swans inductive; rain explains the wet grass abductively; a full census is deductive", () => {
  const imp = (f, g) => or(not(f), g);
  assert.equal(classify({ premises: [imp(p("man"), p("mortal")), p("man")], conclusion: p("mortal") }).type, "deductive");
  const swans = ["s1", "s2", "s3", "s4", "s5"], all = swans.map(p).reduce(and);
  assert.equal(classify({ premises: swans.slice(0, 3).map(p), conclusion: all, sample: { observed: swans.slice(0, 3), population: swans } }).type, "inductive");
  assert.equal(classify({ premises: swans.map(p), conclusion: all, sample: { observed: swans.slice(0, 4), population: swans } }).type, "deductive", "a census entails its generalization, sample or not");
  assert.throws(() => classify({ premises: swans.slice(0, 3).map(p), conclusion: all, sample: { observed: swans, population: swans } }), TypeError, "a sample must be a strict part");
  assert.equal(classify({ premises: [p("wet")], conclusion: p("rain"), background: [imp(p("rain"), p("wet"))] }).type, "abductive");
  assert.equal(classify({ premises: [p("wet")], conclusion: p("rain") }).type, "type_undeclared", "with no background the hypothesis explains nothing: a typed gap");
});

test("FALSIFIER: forgetting sub-argument propagation, or dropping open assumptions, disagrees with the gold on seeded cases", () => {
  const r = lcg(53); let flat = 0, noOpen = 0, tried = 0;
  for (let i = 0; i < 300; i += 1) {
    const { instances, prefer } = randomInstances(r), gaf = goldAF(instances, prefer);
    if (gaf.args.length > MAX_ARGS) continue; tried += 1;
    const g = goldSemantics(gaf).grounded;
    const flatInst = instances.map((a) => ({ ...a, uses: [] }));   // the attack no longer reaches the arguments built on the attacked one
    if (key(evaluate(flatInst, { prefer }).grounded) !== key(g)) flat += 1;
    const closed = instances.map((a) => ({ ...a, answers: Object.fromEntries(Object.entries(a.answers).map(([k, v]) => [k, v === "open" ? "holds" : v])) }));
    if (key(evaluate(closed, { prefer }).grounded) !== key(g)) noOpen += 1;
  }
  console.log("argument-schemes falsifier", { tried, flat, noOpen });
  assert.ok(flat > 0 && noOpen > 0, `both broken builders are caught: ${flat} and ${noOpen} of ${tried}`);
});
