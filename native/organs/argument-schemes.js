// janus/native/organs/argument-schemes.js — Walton-style argument schemes with critical questions, built into a structured argumentation
// framework (ASPIC-lite) and evaluated by formal-argumentation.js; and the deductive / inductive / abductive type of an argument by its declared
// structure. No model, no reader.
// Giver: Stanford Encyclopedia of Philosophy, "Informal Logic" (sep:logic-informal), section «4. Testing Arguments»; and "Argument"
// (sep:argument), section «2. Types of Arguments». Scheme slots and critical questions follow Walton, Reed & Macagno, Argumentation Schemes
// (2008); the split of critical questions into assumptions and exceptions follows Gordon, Prakken & Walton, "The Carneades model" (2007).
//
// A scheme is { slots, conclusionSlot, premises (labels), cqs: [{ id, burden }] }. An INSTANCE is
//   { id, scheme, bindings: { slot: id }, conclusion: { claim, positive = true }, uses: [instance id], answers: { cqId: "holds" | "fails" | "open" } }
// where `uses` names the sub-arguments whose conclusions are premises here, and an answer says whether the critical question was met.
// The burden of a critical question is a DECLARED dial with its reason (BURDEN_REASON): an assumption ("proponent") undercuts when it fails
// or is left open; an exception ("opponent") undercuts only when it is shown to fail.
// framework(instances, { prefer }) builds:
//   - one argument node per instance, and one undercutter node per undercutting critical question, attacking the instance and every argument
//     built on it (an attack on a sub-argument is an attack on the whole, as in ASPIC+);
//   - rebuttals between instances with contradictory conclusions (same claim, opposite polarity), on the sub-argument that concludes it,
//     unless the attacked sub-argument is declared strictly preferred ({ prefer: [[stronger, weaker]] }, the caller's, never inferred here).
// evaluate() runs grounded, preferred and stable semantics from formal-argumentation.js and reports each instance and each claim.
// classify({ premises, conclusion, background, sample }) over many-valued.js formulas:
//   deductive   the premises classically entail the conclusion;
//   inductive   a declared sample: the premises are observed instances, the conclusion the conjunction over a strictly larger population;
//   abductive   the conclusion with the background entails every premise (it explains them) while the premises do not entail it;
//   otherwise a typed gap (`type_undeclared`), never a guess.
// What it is NOT: reading a scheme out of prose (which sentence is the expert's assertion, what the claim is) is khora's reader and a typed gap
// here; whether a critical question is met is the caller's declared answer; strength of an inductive or abductive argument is not scored.
import { grounded, preferred, stable, status } from "./formal-argumentation.js";
import { mark, rank as eoRank } from "./eo.js";
const UNARGUED = mark("NUL", "Ground");
import { entails } from "./many-valued.js";

export const BURDEN_REASON = "Carneades (Gordon, Prakken & Walton 2007): an assumption must be shown by the proponent, so it undercuts while open; an exception must be shown by the opponent, so it undercuts only once shown. Which questions are which is declared per scheme here, after Walton, Reed & Macagno (2008), and a caller may override it.";
export const ANSWERS = Object.freeze(["holds", "fails", "open"]);
const cq = (id, burden) => Object.freeze({ id, burden });
export const SCHEMES = Object.freeze({
  EXPERT_OPINION: Object.freeze({ slots: ["expert", "domain", "claim"], conclusionSlot: "claim", premises: ["expert is an expert in domain", "expert asserts claim", "claim is within domain"],
    cqs: [cq("EXPERTISE", "proponent"), cq("FIELD", "proponent"), cq("OPINION", "proponent"), cq("TRUSTWORTHINESS", "opponent"), cq("CONSISTENCY", "opponent"), cq("BACKUP_EVIDENCE", "opponent")] }),
  ANALOGY: Object.freeze({ slots: ["source", "target", "claimInSource", "claimInTarget"], conclusionSlot: "claimInTarget", premises: ["source is similar to target", "claimInSource holds of source"],
    cqs: [cq("CLAIM_IN_SOURCE", "proponent"), cq("RELEVANT_SIMILARITY", "proponent"), cq("RELEVANT_DIFFERENCE", "opponent"), cq("COUNTER_ANALOGY", "opponent")] }),
  CAUSE_TO_EFFECT: Object.freeze({ slots: ["cause", "effect"], conclusionSlot: "effect", premises: ["generally, if cause occurs then effect occurs", "cause occurs"],
    cqs: [cq("GENERALIZATION_STRENGTH", "proponent"), cq("CAUSE_OCCURS", "proponent"), cq("INTERFERING_CAUSE", "opponent")] }),
  PRACTICAL_REASONING: Object.freeze({ slots: ["agent", "goal", "action"], conclusionSlot: "action", premises: ["agent has goal", "doing action is a means to goal"],
    cqs: [cq("ALTERNATIVE_MEANS", "opponent"), cq("CONFLICTING_GOALS", "opponent"), cq("SIDE_EFFECTS", "opponent"), cq("FEASIBILITY", "proponent")] }),
});

const undercutKey = (instId, cqId) => `${instId}#${cqId}`;
/** whether a critical question undercuts, under its (declared or overridden) burden */
export function undercuts(burden, answer) {
  if (!ANSWERS.includes(answer)) throw new TypeError("argument-schemes: an answer is holds, fails or open");
  return answer === "fails" || (answer === "open" && burden === "proponent");
}

function checkInstances(instances, schemes) {
  const ids = new Set();
  for (const a of instances) {
    if (!a || typeof a.id !== "string" || ids.has(a.id)) throw new TypeError("argument-schemes: every instance has a distinct string id");
    ids.add(a.id);
    const s = schemes[a.scheme]; if (!s) throw new TypeError(`argument-schemes: ${a.id}: unknown scheme ${a.scheme} (a typed gap: declare it)`);
    for (const slot of s.slots) if (a.bindings?.[slot] === undefined) throw new TypeError(`argument-schemes: ${a.id}: slot ${slot} is unbound`);
    if (!a.conclusion || a.conclusion.claim !== a.bindings[s.conclusionSlot]) throw new TypeError(`argument-schemes: ${a.id}: the conclusion must be the ${s.conclusionSlot} slot`);
    for (const k of Object.keys(a.answers || {})) if (!s.cqs.some((q) => q.id === k)) throw new TypeError(`argument-schemes: ${a.id}: ${k} is not a critical question of ${a.scheme}`);
  }
  for (const a of instances) for (const u of a.uses || []) if (!ids.has(u)) throw new TypeError(`argument-schemes: ${a.id} uses ${u}, which is not an instance`);
  // sub-argument closure, refusing a cycle (an argument cannot be its own sub-argument)
  const byId = new Map(instances.map((a) => [a.id, a])), subs = new Map();
  const visit = (id, stack) => {
    if (subs.has(id)) return subs.get(id);
    if (stack.has(id)) throw new TypeError(`argument-schemes: ${id} is its own sub-argument`);
    stack.add(id); const out = new Set([id]); for (const u of byId.get(id).uses || []) for (const x of visit(u, stack)) out.add(x); stack.delete(id);
    subs.set(id, out); return out;
  };
  for (const a of instances) visit(a.id, new Set());
  return subs;   // id -> set of its sub-arguments, itself included
}

/** framework(instances, { prefer, schemes, burdens }) -> { af: { args, attacks }, undercutters: [{ node, target, cq, answer }], rebuttals: [[x, y]] } */
export function framework(instances, { prefer = [], schemes = SCHEMES, burdens = {} } = {}) {
  const subs = checkInstances(instances, schemes);
  const supers = (id) => instances.filter((b) => subs.get(b.id).has(id)).map((b) => b.id);   // id and every argument built on it
  const pos = (a) => a.conclusion.positive !== false;
  const strictly = new Set(prefer.map(([x, y]) => `${x}>${y}`));
  const args = instances.map((a) => a.id), attacks = new Set(), undercutters = [], rebuttals = [];
  for (const a of instances) for (const q of schemes[a.scheme].cqs) {
    const answer = (a.answers || {})[q.id] ?? "open", burden = burdens[a.scheme]?.[q.id] ?? q.burden;
    if (!undercuts(burden, answer)) continue;
    const node = undercutKey(a.id, q.id); args.push(node); undercutters.push({ node, target: a.id, cq: q.id, answer, burden });
    for (const s of supers(a.id)) attacks.add(JSON.stringify([node, s]));
  }
  for (const x of instances) for (const y of instances) {
    if (x.id === y.id || x.conclusion.claim !== y.conclusion.claim || pos(x) === pos(y)) continue;
    if (strictly.has(`${y.id}>${x.id}`)) continue;   // y is strictly preferred to x: x's rebuttal does not defeat y
    rebuttals.push([x.id, y.id]);
    for (const s of supers(y.id)) attacks.add(JSON.stringify([x.id, s]));
  }
  return { af: { args, attacks: [...attacks].map((s) => JSON.parse(s)).sort() }, undercutters, rebuttals };
}

/** evaluate(instances, options) -> { af, grounded, preferred, stable, instances: { id: status }, claims: { claim: { positive, negative } } } */
export function evaluate(instances, options = {}) {
  const built = framework(instances, options), { af } = built;
  const g = grounded(af), pr = preferred(af), st = stable(af);
  const inst = Object.fromEntries(instances.map((a) => [a.id, status(af, a.id)]));
  const claims = {};
  for (const a of instances) {
    // a side no argument was ever offered for is NUL·Ground (nothing in the field); otherwise the furthest status along the helix any argument for it reached
    const c = (claims[a.conclusion.claim] ||= { positive: UNARGUED, negative: UNARGUED }), side = a.conclusion.positive !== false ? "positive" : "negative";
    if (c[side] === UNARGUED || eoRank(inst[a.id]) > eoRank(c[side])) c[side] = inst[a.id];
  }
  return { ...built, grounded: g, preferred: pr, stable: st, instances: inst, claims };
}

/** classify({ premises, conclusion, background = [], sample }) -> { type, why } ; formulas in the many-valued.js language. */
export function classify({ premises, conclusion, background = [], sample } = {}) {
  if (!Array.isArray(premises) || !conclusion) throw new TypeError("argument-schemes: classify takes { premises: [formula], conclusion: formula }");
  if (entails("classical", [...background, ...premises], conclusion).valid) return { type: "deductive", why: "the premises classically entail the conclusion" };
  if (sample) {
    const { observed, population } = sample, set = new Set(population);
    if (!Array.isArray(observed) || !Array.isArray(population) || !observed.every((x) => set.has(x)) || observed.length >= set.size) throw new TypeError("argument-schemes: a sample is { observed: [atom], population: [atom] } with observed a strict part of population");
    const okPremises = premises.length === observed.length && premises.every((f, i) => f.atom === observed[i]);
    const conj = population.map((a) => ({ atom: a })).reduce((x, y) => ({ and: [x, y] }));
    if (!okPremises || JSON.stringify(conj) !== JSON.stringify(conclusion)) throw new TypeError("argument-schemes: a declared sample needs the observed atoms as premises and the conjunction over the population as conclusion");
    return { type: "inductive", why: `from ${observed.length} observed of ${set.size} to all` };
  }
  const explains = premises.length > 0 && premises.every((f) => entails("classical", [...background, conclusion], f).valid) && !premises.every((f) => entails("classical", background, f).valid);
  if (explains) return { type: "abductive", why: "the conclusion, with the background, entails every premise; the premises do not entail it" };
  return { type: "type_undeclared", why: "not deductive, no sample declared, and the conclusion does not explain the premises: a typed gap" };
}
