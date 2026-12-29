// janus/native/organs/own-note.mjs — SEG·Figure: A NOTE ON EACH THING ALONE, and the cut it licenses.
//
// Every falsifier of a proposed sameness that has worked here reads each side's OWN nature; every one that
// failed needed the two sides to share something. Measured on CD2CR train (prereg 55fcf126bc3e844d5a76,
// 3,636 referents, 20,551 cross-document candidate pairs, 419 identities, base rate 0.0204):
//
//   what a falsifier needs        coverage
//   each side's own nature        0.972
//   a shared neighbour            0.150
//   a shared word                 ~0.12
//
// So the note is written about ONE referent, before any pair is in view, and serves every later question.
//
//   noteOf(nodes)                  -> { upos: Set, feats: Map<name, Set<value>> }   from the reader's own rows
//   clashes(a, b)                  -> [{ property, a, b }]  properties both notes assert and NONE shared
//   writeNote(P, h, { ref, note }) -> one `own_note` entry (SEG·Figure)
//   denyClashes(P, h, { pairs })   -> a `same_referent` DENY per clashing property, its premise naming it
//
// WHICH PROPERTIES COUNT IS NOT DECIDED HERE (rule 13: no hand-set lines). janus records that two notes
// disagree and on what; Penelope's trust set says whether that property may rule (referent-beliefs.mjs
// sameFor, trusting [...]). A denier trusted for Number is a different reading of one log from a denier
// trusted for upos, and which reading is better is a measurement, not a constant in this file.
//
// What was measured, for whoever sets that trust (CD2CR train, denial correctness against a base of 0.9796):
//   Number 6,646 denials, 59 wrong, 0.9911 | upos 7,324 / 63, 0.9914 | Degree 5 / 0, 1.0000
//   Person 12 / 2, 0.8333 | PronType 10 / 2, 0.8000 — BELOW the base rate, asserted for ~100 of 3,636
//
// HELD DATA THEN REFUSED `Degree` (prereg 5037af6fea80900cf873: CorefUD 1.4's Dutch-OpenBoek,
// English-FantasyCoref, French-LitBankFr and Latin-CorefLat, none opened before that run, notes unchanged,
// nothing retuned). On FantasyCoref `Degree` reads 0.8667 against that corpus's base of 0.9820 — BELOW it:
// 45 denials, 6 wrong. Its 1.0000 above rested on FIVE denials, too few to judge. `Number` and `upos` held
// above base on all four. So COUNT THE DENIALS BEHIND A RATE before trusting it; a perfect score on a
// handful is the one held data took away. Those four collections are no longer unseen for this question.
// Together Number+Degree+upos denied 12,180 of 20,551 pairs losing 111 of 419 identities, against a dealt
// null (20 deals) of 248 lost (232-271) and survivor precision 0.0205 (0.0177-0.0223) against its 0.0368:
// fewer identities lost than every deal, and precision above every deal. On an embedding's own nominations
// (prereg 8e1063e4, 40-subtopic subset) it denied 443 of 951 keeping 67 of 77, precision 0.081 -> 0.132,
// above the highest of twenty deals at every k tried.
//
// READ THAT LAST FIGURE WITH THIS, which a peer session was right to ask for. The dealt null shuffles WHICH
// pairs are denied, and the embedding's RANKING is itself informative, so the harder baseline is keeping its
// own nearest N at the same survivor count:
//     k=1  notes 508 holding 67, 0.1319    vs  top-508 by cosine holding 60, 0.1181   notes beat, NARROWLY
//     k=3  notes 1,290 holding 88, 0.0682  vs  top-1,290 holding 88, 0.0682            AN EXACT TIE
//     k=5  notes 1,765 holding 95, 0.0538  vs  top-1,765 holding 94, 0.0533            a tie in effect
// The notes are NOT better than a tighter nearness cut on their own. What IS better is the two together,
// because they are independent sources: ranked AND noted gives 275 pairs holding 54, precision 0.1964 at
// k=1 (0.1104 at k=3, 0.0931 at k=5) — about half again what either reaches alone. The composition is the
// result worth carrying; the dealt-null figure alone overstates the notes.
//
// AND ALL OF IT IS ONE CORPUS. A peer landed a same-meaning organ scoring 70.2% on 1,000 held-back MCL-WiC
// pairs and 53.4% on 1,593 SemCor pairs, its 87%-confidence band running at 60%: one collection flattered
// it. `upos` is this result's same exposure. The notes have NOT been run on a second corpus.
//
// NOT shown: the surviving precision is a narrower funnel, not a decision; `upos` does much of the extra
// work and PROPN/NOUN is exactly the "London" / "the city" shape, so it may not carry on a corpus with more
// of those. A clash is a REFUSAL TO HOLD, never a claim that two things are different in the world.
import { sameReferent } from "./aliases.mjs";
import { mayWrite } from "./eo.js";

export const NOTE_KINDS = Object.freeze({ own_note: "SEG·Figure" });
/** the name a note denier writes under: `<DENIER_PREFIX>:<property>`, so each property may be trusted alone. */
export const DENIER_PREFIX = "janus-own-note";
for (const cell of Object.values(NOTE_KINDS)) if (!mayWrite("janus", { op: cell.split("·")[0] })) throw new Error(`own-note: janus may not write ${cell} (the owner rule)`);

/** noteOf(nodes) -> what these mention rows say this thing is, on its own. Nothing about any other thing. */
export function noteOf(nodes) {
  const upos = new Set(), feats = new Map();
  for (const n of nodes ?? []) {
    if (n?.upos) upos.add(n.upos);
    for (const f of n?.feats ?? []) {
      const name = f?.name, value = f?.value;
      if (!name || value == null) continue;
      (feats.get(name) ?? feats.set(name, new Set()).get(name)).add(String(value));
    }
  }
  return { upos, feats };
}

/** clashes(a, b) -> every property BOTH notes assert where they share no value. Silence is never a clash. */
export function clashes(a, b) {
  const out = [];
  if (a?.upos?.size && b?.upos?.size && ![...a.upos].some((x) => b.upos.has(x)))
    out.push({ property: "upos", a: [...a.upos].sort(), b: [...b.upos].sort() });
  for (const [name, av] of a?.feats ?? []) {
    const bv = b?.feats?.get(name);
    if (!av.size || !bv?.size) continue;                       // one side silent: no clash, by construction
    if (![...av].some((x) => bv.has(x))) out.push({ property: name, a: [...av].sort(), b: [...bv].sort() });
  }
  return out;
}

const declare = (P, h) => { for (const [kind, cell] of Object.entries(NOTE_KINDS))
  if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } }); };

/** writeNote(P, h, { ref, note, of }) -> the note as one entry, so it is written once and read many times. */
export function writeNote(P, h, { ref, note, of = [] }) {
  if (!ref) throw new TypeError("writeNote: the referent's address is needed");
  declare(P, h);
  return P.weave(h, { cell: NOTE_KINDS.own_note, kind: "own_note", addr: `own_note:${ref}`, of,
    body: { ref, upos: [...(note?.upos ?? [])].sort(), feats: Object.fromEntries([...(note?.feats ?? [])].map(([k, v]) => [k, [...v].sort()])) } });
}

/** notesFrom(entries) -> Map ref -> note, read back off the log (a note is written once, consulted always). */
export function notesFrom(entries) {
  const out = new Map();
  for (const e of entries ?? []) if (e?.kind === "own_note" && e.body?.ref)
    out.set(e.body.ref, { id: e.id, upos: new Set(e.body.upos ?? []), feats: new Map(Object.entries(e.body.feats ?? {}).map(([k, v]) => [k, new Set(v)])) });
  return out;
}

/** denyClashes(P, h, { pairs, notes, by }) -> one DENY per clashing property. The property is in the premise,
 *  so whoever reads the log can trust a Number denier and not a upos one, or neither. Each denial RESTS ON
 *  (`of`) the two notes it read; it does NOT use `premises`, which sameFor resolves as pairs that must be
 *  held and which would therefore drop the denial entirely. */
export function denyClashes(P, h, { pairs, notes, by = DENIER_PREFIX }) {
  const out = [];
  for (const [a, b] of pairs ?? []) {
    for (const c of clashes(notes?.get(a), notes?.get(b))) {
      const rests = [notes.get(a)?.id, notes.get(b)?.id].filter(Boolean);
      out.push({ a, b, property: c.property, clash: c,
        entry: sameReferent(P, h, { a, b, by: `${by}:${c.property}`, polarity: "deny", of: rests }) });
    }
  }
  return out;
}
