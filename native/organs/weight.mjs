// janus/native/organs/weight.mjs — WEIGHT IS THE GIVERS. Wherever janus picks one candidate over others, or settles an answer from what was told, the only thing that gives a candidate weight is who gave the
// telling it rests on: the clause's giver (`body.source`, set where the saying was heard; nothing is heard without one). The owner, 2027-01-02: "A claim without a giver is nothing noise with no signal."
// So a telling with no giver weighs nothing, a candidate weighs what its tellings weigh, and where no candidate weighs anything there is nothing to pick by: the pick is an even draw by chance over all of
// them, and what is written says so (`weightless`). "It should mechanically collapse its ability to generate anything useful and produce any signal from noise": this is that collapse. It is no alarm and no
// guard beside the reasoning: it is what the pick is made of, so taking the givers out takes the answers with them.
// With a giver on any telling a candidate rests on, nothing here picks: the rule that stood at that place decides, exactly as it did.
// DECLARED: a clause names one giver, so a telling weighs one or nothing; how much one giver weighs against another is not janus's to say (Penelope weighs givers: her beliefs.mjs). Whom a telling is about
// (its for-whoms) gives no weight here yet. TYPED GAP: a clause carries no list of them; whom a word is on is Penelope's belief (whom_in_talk), and a talk with no such belief is reasoned over as it always was.
import { randomInt, createHash } from "node:crypto";

/** the giver of a telling, or null: the clause's `source`, where it is a string with something in it */
export const giverOf = (clause) => { const s = clause?.body?.source; return typeof s === "string" && s.trim() ? s : null; };
/** weightOfTelling(clause) → 0 where the clause has no giver (`source` missing, not a string, or blank); otherwise 1, the one giver a clause names */
export const weightOfTelling = (clause) => (giverOf(clause) == null ? 0 : 1);
/** weightOf(tellings) → what a candidate weighs: how many DIFFERENT givers stand behind the tellings it rests on. One giver telling a thing ten times is one giver (hyphae's rule for routes, one layer up:
 *  "two paths through one provider count as one"). TYPED GAP: two givers are two by their name alone; ten who copied one another are still counted as ten. One that rests on no telling weighs nothing */
export const weightOf = (tellings) => new Set((tellings ?? []).map(giverOf).filter((g) => g != null)).size;
/** sealOf(tellings) → the sum an answer is sealed with: a hash over each telling it rests on and who gave it, in one fixed order; null where it rests on no telling. Whoever words the answer works the sum out
 *  again from the log; where the two differ the answer was not made from those tellings by those givers, and it is noise. (The owner's radio handshake, one layer up: a mismatch "should read as noise";
 *  a mismatched engine "can give words that read well and are wrong", so a sum of what was meant goes with it.) */
export const sealOf = (tellings) => { const lines = (tellings ?? []).filter((c) => c?.id).map((c) => `${c.id}\u0000${giverOf(c) ?? ""}`).sort(); return lines.length ? createHash("sha256").update(lines.join("\n")).digest("hex") : null; };

/** draw(candidates, weightOf) → { pick, weightless }. Where every candidate weighs nothing: `pick` is one of them, each as likely as any other (crypto.randomInt: chance, with no seed to steer it), and
 *  `weightless` is true. Where any candidate weighs something: `weightless` is false and `pick` is null: nothing is picked here, the caller's own rule decides. No candidates: nothing to draw from. */
export function draw(candidates, weigh) {
  const all = [...(candidates ?? [])]; if (!all.length || all.some((c) => weigh(c) > 0)) return { pick: null, weightless: false };
  return { pick: all[randomInt(all.length)], weightless: true };
}
