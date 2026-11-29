// janus/native/organs/fallacies.js — formal fallacies found by countermodel, circularity found by structure; no model, no reader.
// Giver: Stanford Encyclopedia of Philosophy, "Fallacies" (sep:fallacies), section «1. The core fallacies»; the syllogism rules are the
// traditional distribution rules (middle distributed, no illicit major or minor, quality rules), checked here against Venn-region countermodels.
//
// What it does, on STRUCTURED input only (an argument is { premises: [formula], conclusion: formula }; a formula is the many-valued.js language
// { atom } | { not } | { and: [f, g] } | { or: [f, g] }, plus { imp: [f, g] } which is translated to (not f) or g before any entailment is asked):
//   detect(arg)        names the propositional form (modus ponens / tollens, disjunctive syllogism, and their invalid look-alikes: affirming the
//                      consequent, denying the antecedent, affirming a disjunct). A FORMAL fallacy is reported only when many-valued.js classical
//                      entails() returns a counter-valuation; an invalid FORM with a valid INSTANCE (e.g. A -> A, A, so A) is reported as such,
//                      never convicted. The valid look-alikes are never flagged. An invalid argument that matches no named form is a bare
//                      non sequitur, with its counter-valuation.
//                      Begging the question (the conclusion is itself a premise, or one premise is classically equivalent to it) is reported
//                      as circularity: such an argument is VALID; its fault is that it cannot move anyone (SEP §1, petitio principii).
//   syllogism(code)    a categorical syllogism by its code ("AAA-1", "EIO-2", ...): the distribution and quality rules are checked, and validity
//                      is decided independently by entails() over the seven inhabited-region atoms of a three-term Venn diagram (with existential
//                      import for every term, the traditional reading, or without it, the Boolean reading). The counter-valuation is returned as
//                      the regions that are inhabited.
//   circularSupport()  over a declared support graph (givens, steps { claim, from: [claims] }): a conclusion that is reachable only through a
//                      chain that leans on itself is begged; one with an independent, well-founded route is not.
// What it is NOT: reading an argument out of prose (finding the premises, the conclusion, the conditional, the terms of a syllogism) is khora's
// reader, and a typed gap here; informal fallacies that turn on content (ad hominem, straw man, equivocation of a word) are not decided here.
// A form is matched by the SHAPE of formula trees (a canonical key of the tree), never by a string of language.
import { entails } from "./many-valued.js";

export const imp = (f, g) => ({ imp: [f, g] });
export function toClassical(f) {
  if (!f || typeof f !== "object") throw new TypeError("fallacies: a formula is { atom } | { not } | { and } | { or } | { imp }");
  if (f.atom !== undefined) return { atom: f.atom };
  if (f.not) return { not: toClassical(f.not) };
  if (f.and) return { and: [toClassical(f.and[0]), toClassical(f.and[1])] };
  if (f.or) return { or: [toClassical(f.or[0]), toClassical(f.or[1])] };
  if (f.imp) return { or: [{ not: toClassical(f.imp[0]) }, toClassical(f.imp[1])] };
  throw new TypeError("fallacies: a formula is { atom } | { not } | { and } | { or } | { imp }");
}
const key = (f) => JSON.stringify(f);
const same = (f, g) => key(f) === key(g);
const isNegOf = (f, g) => !!f.not && same(f.not, g);   // f is (not g)

export const VALID_FORMS = Object.freeze(["MODUS_PONENS", "MODUS_TOLLENS", "DISJUNCTIVE_SYLLOGISM"]);
export const FALLACIOUS_FORMS = Object.freeze(["AFFIRMING_THE_CONSEQUENT", "DENYING_THE_ANTECEDENT", "AFFIRMING_A_DISJUNCT"]);

/** the named two-premise forms the argument instantiates (by tree shape). */
export function formsOf({ premises, conclusion }) {
  const out = new Set();
  if (premises.length !== 2) return [];
  for (const [major, minor] of [[premises[0], premises[1]], [premises[1], premises[0]]]) {
    if (major.imp) {
      const [A, B] = major.imp;
      if (same(minor, A) && same(conclusion, B)) out.add("MODUS_PONENS");
      if (isNegOf(minor, B) && isNegOf(conclusion, A)) out.add("MODUS_TOLLENS");
      if (same(minor, B) && same(conclusion, A)) out.add("AFFIRMING_THE_CONSEQUENT");
      if (isNegOf(minor, A) && isNegOf(conclusion, B)) out.add("DENYING_THE_ANTECEDENT");
    }
    if (major.or) {
      for (const [A, B] of [[major.or[0], major.or[1]], [major.or[1], major.or[0]]]) {
        if (isNegOf(minor, A) && same(conclusion, B)) out.add("DISJUNCTIVE_SYLLOGISM");
        if (same(minor, A) && isNegOf(conclusion, B)) out.add("AFFIRMING_A_DISJUNCT");
      }
    }
  }
  return [...out].sort();
}

/** detect(arg) -> { valid, counter, forms, fallacies: [{ code, kind, counter? }], invalidFormValidInstance: [form] } */
export function detect(arg) {
  if (!arg || !Array.isArray(arg.premises) || !arg.conclusion) throw new TypeError("fallacies: an argument is { premises: [formula], conclusion: formula }");
  const P = arg.premises.map(toClassical), C = toClassical(arg.conclusion);
  const { valid, counter } = entails("classical", P, C);
  const forms = formsOf(arg), fallacies = [], invalidFormValidInstance = [];
  for (const f of forms) if (FALLACIOUS_FORMS.includes(f)) { if (valid) invalidFormValidInstance.push(f); else fallacies.push({ code: f, kind: "formal", counter }); }
  if (!valid && !fallacies.length) fallacies.push({ code: "NON_SEQUITUR", kind: "formal", counter });
  if (arg.premises.some((q) => same(q, arg.conclusion))) fallacies.push({ code: "BEGGING_THE_QUESTION", kind: "circular", how: "the conclusion is a premise" });
  else {
    const eqv = arg.premises.findIndex((q) => entails("classical", [toClassical(q)], C).valid && entails("classical", [C], toClassical(q)).valid);
    if (eqv >= 0) fallacies.push({ code: "BEGGING_THE_QUESTION", kind: "circular", how: "a premise is classically equivalent to the conclusion", premise: eqv });
  }
  return { valid, counter, forms, fallacies, invalidFormValidInstance };
}

// ---- categorical syllogisms ----
// Terms S (minor), M (middle), P (major). Region r = 4s + 2m + p for membership bits; region 0 (outside all three) is never mentioned, so the
// seven atoms r1..r7 ("region r is inhabited") fit many-valued.js's declared bound of seven.
const TERM_BIT = Object.freeze({ S: 4, M: 2, P: 1 });
const REGIONS = [1, 2, 3, 4, 5, 6, 7];
const ra = (r) => ({ atom: "r" + r });
const foldAnd = (fs) => fs.reduce((x, y) => ({ and: [x, y] }));
const foldOr = (fs) => fs.reduce((x, y) => ({ or: [x, y] }));
const inT = (r, t) => (r & TERM_BIT[t]) !== 0;
/** a categorical statement of type A|E|I|O with subject X and predicate Y, as a formula over region atoms */
export function categorical(type, X, Y) {
  if (type === "A") return foldAnd(REGIONS.filter((r) => inT(r, X) && !inT(r, Y)).map((r) => ({ not: ra(r) })));
  if (type === "E") return foldAnd(REGIONS.filter((r) => inT(r, X) && inT(r, Y)).map((r) => ({ not: ra(r) })));
  if (type === "I") return foldOr(REGIONS.filter((r) => inT(r, X) && inT(r, Y)).map(ra));
  if (type === "O") return foldOr(REGIONS.filter((r) => inT(r, X) && !inT(r, Y)).map(ra));
  throw new TypeError("fallacies: a categorical type is A, E, I or O");
}
const inhabited = (t) => foldOr(REGIONS.filter((r) => inT(r, t)).map(ra));
export const FIGURES = Object.freeze({ 1: [["M", "P"], ["S", "M"]], 2: [["P", "M"], ["S", "M"]], 3: [["M", "P"], ["M", "S"]], 4: [["P", "M"], ["M", "S"]] });
const DISTRIBUTES = Object.freeze({ A: [true, false], E: [true, true], I: [false, false], O: [false, true] });   // [subject, predicate]
const NEGATIVE = (t) => t === "E" || t === "O";
const UNIVERSAL = (t) => t === "A" || t === "E";

/** parse "AAA-1": a code of the mood and figure, read character by character (a code, not language). */
export function parseCode(code) {
  if (typeof code !== "string" || code.length !== 5 || code[3] !== "-") throw new TypeError("fallacies: a syllogism code is like AAA-1");
  const mood = [code[0], code[1], code[2]], fig = Number(code[4]);
  if (!mood.every((t) => DISTRIBUTES[t]) || !FIGURES[fig]) throw new TypeError("fallacies: a syllogism code is like AAA-1 (moods A E I O, figures 1-4)");
  return { mood, figure: fig };
}
const distributedIn = (type, [subj, pred], term) => (subj === term && DISTRIBUTES[type][0]) || (pred === term && DISTRIBUTES[type][1]);

/** the rule violations of a syllogism form; `existentialImport: false` adds the Boolean existential-fallacy rule. */
export function syllogismRules(code, { existentialImport = true } = {}) {
  const { mood: [maj, min, con], figure } = parseCode(code), [majT, minT] = FIGURES[figure], conT = ["S", "P"], out = [];
  if (!distributedIn(maj, majT, "M") && !distributedIn(min, minT, "M")) out.push("UNDISTRIBUTED_MIDDLE");
  if (distributedIn(con, conT, "P") && !distributedIn(maj, majT, "P")) out.push("ILLICIT_MAJOR");
  if (distributedIn(con, conT, "S") && !distributedIn(min, minT, "S")) out.push("ILLICIT_MINOR");
  if (NEGATIVE(maj) && NEGATIVE(min)) out.push("EXCLUSIVE_PREMISES");
  if ((NEGATIVE(maj) || NEGATIVE(min)) && !NEGATIVE(con)) out.push("AFFIRMATIVE_FROM_NEGATIVE");
  if (!NEGATIVE(maj) && !NEGATIVE(min) && NEGATIVE(con)) out.push("NEGATIVE_FROM_AFFIRMATIVES");
  if (!existentialImport && UNIVERSAL(maj) && UNIVERSAL(min) && !UNIVERSAL(con)) out.push("EXISTENTIAL_FALLACY");
  return out;
}

/** syllogism(code, { existentialImport }) -> { valid, counterRegions, fallacies, agree } ; validity by entails() over region atoms. */
export function syllogism(code, { existentialImport = true } = {}) {
  const { mood: [maj, min, con], figure } = parseCode(code), [majT, minT] = FIGURES[figure];
  const premises = [categorical(maj, ...majT), categorical(min, ...minT)];
  if (existentialImport) premises.push(inhabited("S"), inhabited("M"), inhabited("P"));
  const { valid, counter } = entails("classical", premises, categorical(con, "S", "P"));
  const fallacies = syllogismRules(code, { existentialImport });
  const counterRegions = counter ? REGIONS.filter((r) => counter["r" + r] === "T").map((r) => ["S", "M", "P"].filter((t) => inT(r, t)).join("") ) : null;
  return { code, valid, counterRegions, fallacies, agree: valid === (fallacies.length === 0) };
}
export const ALL_SYLLOGISM_CODES = Object.freeze(["A", "E", "I", "O"].flatMap((a) => ["A", "E", "I", "O"].flatMap((b) => ["A", "E", "I", "O"].flatMap((c) => [1, 2, 3, 4].map((f) => `${a}${b}${c}-${f}`)))));

// ---- circular support ----
/** circularSupport({ givens: [id], steps: [{ claim, from: [id] }], conclusion }) -> { wellFounded, begged } ; ids are opaque. */
export function circularSupport({ givens, steps, conclusion }) {
  if (!Array.isArray(givens) || !Array.isArray(steps)) throw new TypeError("fallacies: a support graph is { givens, steps: [{ claim, from }], conclusion }");
  const closure = (base, exclude) => {
    const have = new Set(base);
    for (let changed = true; changed;) { changed = false; for (const s of steps) if (s.claim !== exclude && !have.has(s.claim) && s.from.every((x) => have.has(x))) { have.add(s.claim); changed = true; } }
    return have;
  };
  const wellFounded = closure(givens).has(conclusion);
  // leaning on itself: with the conclusion assumed (but never re-derived), some step for the conclusion fires through a chain that uses it
  const leaning = closure([...givens, conclusion], conclusion), usesItself = (s) => s.from.length > 0 && s.from.every((x) => leaning.has(x));
  const selfSupported = steps.some((s) => s.claim === conclusion && usesItself(s) && !s.from.every((x) => closure(givens, conclusion).has(x)));
  return { wellFounded, begged: !wellFounded && selfSupported };
}
