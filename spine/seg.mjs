// janus/spine/seg.mjs — SEG (Structure · Differentiate): context, boundaries, intent.
// The first operator of janus's reason. One action per grain, in helix order (SEG·Ground/Figure/Pattern):
//   context    resplit the field: what already bears on this turn (the EOT record + the question)
//   boundaries resplit into clauses and reference candidates (the structure's joints)
//   intent     resplit the intent: the question's form and what it admits (reason or not)
// Pure orchestration over reasoning-flow's staged phases (structureOf, cuesOf — exported for the spine; flow() itself
// is unchanged). Takes an EOT record (khora's toEot output, as data — janus never imports khora's reader). No log write.
import { structureOf, cuesOf } from "../native/organs/reasoning-flow.js";

/** segment(record, { cuesTable, question }) -> { clauses, cues } — SEG. The record resplit into its joints and cues. */
export function segment(record, { cuesTable = null, question = null } = {}) {
  const S = structureOf(record);
  const cues = cuesOf(S, cuesTable, question);
  const clauses = [...new Set([S.root, ...S.m.nodes.map((n) => n.key).filter((k) => S.isClause(k))])];
  return { clauses, cues };
}
