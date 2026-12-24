// janus/native/organs/eo.js — EVERY CONCEPT FROM THE EO PRIMITIVES (the owner, 2026-11-29: "those statuses need to be concepts developed from EO primitives, as do
// all concepts"). Pure, imports nothing. A status is never a word chosen for it: it is the OPERATOR that actually happened to the thing, at the GRAIN where it
// holds. Its names (terrain, stance) come from the cube, which lives in pharos (lib/cells.mjs: cellOf(op, grain)) and is read through janus's door; this file
// holds only the nine operators in their helix order and the three grains, the coordinates the cube is indexed by, never the cube's words.
//
// What each operator IS (EO canon, the nine as defined in the operator algebra; the reading of each for a computed result is ours, declared here once):
//   NUL  hold         encountered, nothing transformed            -> a thing no whole took in, a cue no reading claimed, a relation not found
//   SIG  attribute    a difference registered                     -> a tie noticed and left open, a cue flagged, an unknown
//   INS  instantiate  an instance with a stable identity made     -> a model, a countermodel, a witness, a plan that exists
//   SEG  resplit      a boundary drawn                            -> on one side of a partition some (not every) admissible cut draws
//   CON  bond         a connection established across a boundary  -> an attack, a support, a link that holds, a premise bonded to a conclusion
//   SYN  synthesize   an emergent whole produced from parts       -> a closure, a fixpoint, an extension, a strategy, a composed path
//   DEF  define       what holds within a frame                   -> designated under the frame handed in
//   EVA  evaluate     tested against definitions                  -> survives (or fails) a test of every case the frame allows: validity, a promotion
//   REC  learn rule   the frame restructured when evaluation breaks it -> a credit that changes what the next read counts as competent
// Grain: Figure = one specific thing; Pattern = across a whole (every case, every member, a kind); Ground = the ambient space (the field of alternatives).
// WHO WRITES WHICH CELL to the log is a separate rule (the owner, 2026-11-29 — THE RULE: khora writes Existence, janus Structure, penelope Interpretation;
// pharos docs/CUBE-LEDGER.md, enforced by pharos tools/domain-ledger.mjs). A concept may CONTAIN any of the nine: the concept is content; the cell of the entry that carries it is the writer's.

export const OPS = Object.freeze(["NUL", "SIG", "INS", "SEG", "CON", "SYN", "DEF", "EVA", "REC"]);   // the helix order: each depends on the ones before it
export const GRAINS = Object.freeze(["Ground", "Figure", "Pattern"]);
// THE RULE (the owner, 2026-11-29 — supersedes rule 14): three domains, three owners. khora writes Existence (NUL SIG INS), janus Structure (SEG CON SYN),
// penelope Interpretation (DEF EVA REC). The policy is pharos docs/CUBE-LEDGER.md, enforced by pharos tools/domain-ledger.mjs (each repo declares its own
// domain); this local slice is the closed operator set for mayWrite(), for entries only.
export const WRITES = Object.freeze({ khora: Object.freeze(OPS.slice(0, 3)), janus: Object.freeze(OPS.slice(3, 6)), penelope: Object.freeze(OPS.slice(6)) });

/** mark(op, grain) -> a frozen { cell: "OP·Grain", op, grain }. Throws on anything outside the nine and the three: a status is never a free word. */
export function mark(op, grain) {
  if (!OPS.includes(op)) throw new TypeError(`eo: no operator ${op}; a status is one of ${OPS.join(" ")}`);
  if (!GRAINS.includes(grain)) throw new TypeError(`eo: no grain ${grain}; one of ${GRAINS.join(" ")}`);
  return Object.freeze({ cell: `${op}·${grain}`, op, grain });
}
export const isMark = (x) => !!x && typeof x === "object" && OPS.includes(x.op) && GRAINS.includes(x.grain) && x.cell === `${x.op}·${x.grain}`;
/** rank(m): the operator's place in the helix (0 NUL .. 8 REC); comparing two statuses compares how far along the helix the thing got */
export const rank = (m) => OPS.indexOf(m.op);

/** chain(...marks) -> a frozen concept: marks in helix order (a later operator depends on the earlier ones; a chain out of order is refused) */
export function chain(...marks) {
  for (const m of marks) if (!isMark(m)) throw new TypeError("eo.chain: every part is a mark");
  for (let i = 1; i < marks.length; i += 1) if (rank(marks[i]) < rank(marks[i - 1])) throw new TypeError(`eo.chain: ${marks[i].cell} after ${marks[i - 1].cell} runs against the helix`);
  return Object.freeze({ chain: Object.freeze(marks.map((m) => m.cell)), last: marks[marks.length - 1] ?? null });
}

/** mayWrite(writer, m): may this holon write an ENTRY at this cell (rule 14)? A concept inside a body is not an entry. */
export const mayWrite = (writer, m) => !!WRITES[writer]?.includes(m.op);

// the statuses the organs use, each the operator that happened and its grain (declared once, so an organ never spells one)
export const STATUS = Object.freeze({
  untaken: mark("NUL", "Figure"),        // no whole took this thing in; no reading claimed this cue; nothing found
  tie: mark("SIG", "Figure"),            // a difference registered and left open (paths tied on this cue)
  openSlot: mark("SIG", "Ground"),       // an open question in the field of alternatives (khora undecided.js lands slots here)
  instance: mark("INS", "Figure"),       // an instance exists: a model, a countermodel, a witness, a plan
  someCut: mark("SEG", "Pattern"),       // inside a boundary that some, not every, admissible partition draws
  bond: mark("CON", "Figure"),           // a connection holds between two specific things
  bondAll: mark("CON", "Pattern"),       // a connection holds across every case
  composed: mark("SYN", "Figure"),       // a specific whole composed: a strategy, a path, a plan
  composedAll: mark("SYN", "Pattern"),   // inside the whole every admissible composition shares (a fixpoint, the grounded extension)
  designated: mark("DEF", "Figure"),     // holds within the frame handed in
  tested: mark("EVA", "Figure"),         // a specific reading decided by testing against definitions
  testedAll: mark("EVA", "Pattern"),     // survives a test of every case the frame allows (validity; a promotion past a null)
  learned: mark("REC", "Pattern"),       // the frame restructured: a credit that changes competency
});
