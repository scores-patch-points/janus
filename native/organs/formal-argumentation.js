// janus/native/organs/formal-argumentation.js — Dung's abstract argumentation frameworks, no model, no reader, no imports.
// Giver: Stanford Encyclopedia of Philosophy, "Defeasible Reasoning", section "4.4 Formal Argumentation Theory"
// (priors/reasoning-taxonomy.json, giver sep:reasoning-defeasible). Handle: none claimed (a nomination is the owner's).
//
// An argumentation framework is { args: [id...], attacks: [[attacker, attacked]...] }. Which arguments survive is decided by the attack
// graph alone: nothing here reads a sentence, weighs a source, or calls a model.
//   grounded(af)   the skeptical extension: the least fixed point of F(S) = { a : every attacker of a is attacked by S }.
//   stable(af)     conflict-free sets that attack every argument outside them.
//   preferred(af)  the maximal admissible sets.
// The size is bounded (MAX_ARGS) because stable and preferred enumerate subsets; the bound is declared, and exceeding it throws.
import { STATUS } from "./eo.js";
export const MAX_ARGS = 14;

const check = (af) => {
  if (!af || !Array.isArray(af.args) || !Array.isArray(af.attacks)) throw new TypeError("formal-argumentation: an argumentation framework is { args, attacks }");
  if (af.args.length > MAX_ARGS) throw new RangeError(`formal-argumentation: at most ${MAX_ARGS} arguments (stable and preferred enumerate subsets)`);
  const ids = new Set(af.args);
  for (const [a, b] of af.attacks) if (!ids.has(a) || !ids.has(b)) throw new TypeError(`formal-argumentation: an attack names an argument that is not in the framework: ${a} -> ${b}`);
};
const attackers = (af, a) => af.attacks.filter(([, b]) => b === a).map(([x]) => x);

/** S attacks b when some member of S attacks b. */
export const attacks = (af, S, b) => af.attacks.some(([x, y]) => y === b && S.has(x));
export const conflictFree = (af, S) => !af.attacks.some(([x, y]) => S.has(x) && S.has(y));
/** S defends a when every attacker of a is attacked by S. */
export const defends = (af, S, a) => attackers(af, a).every((b) => attacks(af, S, b));
export const admissible = (af, S) => conflictFree(af, S) && [...S].every((a) => defends(af, S, a));

export function grounded(af) {
  check(af);
  let S = new Set();
  for (;;) {
    const T = new Set(af.args.filter((a) => defends(af, S, a)));
    if (T.size === S.size) return [...S].sort();
    S = T;
  }
}
function* subsets(args) { const n = args.length; for (let m = 0; m < (1 << n); m += 1) yield new Set(args.filter((_, i) => (m >> i) & 1)); }
export function stable(af) {
  check(af);
  const out = [];
  for (const S of subsets(af.args)) if (conflictFree(af, S) && af.args.every((a) => S.has(a) || attacks(af, S, a))) out.push([...S].sort());
  return out.sort();
}
export function preferred(af) {
  check(af);
  const adm = [...subsets(af.args)].filter((S) => admissible(af, S));
  const subset = (A, B) => [...A].every((x) => B.has(x));
  return adm.filter((S) => !adm.some((T) => T !== S && T.size > S.size && subset(S, T))).map((S) => [...S].sort()).sort();
}
/** The status of one argument as an EO concept (eo.js): SYN·Pattern when every admissible composition takes it in (the grounded extension, the whole the
 *  attack network composes unconditionally); SEG·Pattern when only some admissible cut takes it (some preferred extension, not every); NUL·Figure when no whole
 *  takes it in. The names of the cells are the cube's, read from pharos. */
export function status(af, a) {
  const g = grounded(af), p = preferred(af);
  if (g.includes(a)) return STATUS.composedAll;
  if (p.some((S) => S.includes(a))) return STATUS.someCut;
  return STATUS.untaken;
}
