// janus/spine/con.mjs — CON (Structure · Relate): references, roles, route.
// The second operator of janus's reason: bond the segmented cues into candidate readings. One action per grain:
//   references  bond mentions to what they point to (readings that take whole clauses as arguments)
//   roles       bond each cue to the reasoning it can take (kind + organ + taxonomy row)
//   route       bond the turn to its kind (each reading declares its row; the contested band stays open)
// Pure orchestration over reasoning-flow's readingsOf (exported for the spine). Takes the SEG outputs (S, cues) as data.
// The read-gate Structure links (karaka/identity/binding, native/organs/link-gate.mjs) are CON's other face — the bonds
// of khora's read, woven as janus; this module bonds the reasoner's own readings. No log write here.
import { readingsOf } from "../native/organs/reasoning-flow.js";

/** bond(S, cues) -> readings — CON. Every cue bonded to the readings that can take it (or left idle, honestly). */
export function bond(S, cues) {
  return readingsOf(S, cues);
}
