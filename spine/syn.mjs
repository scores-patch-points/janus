// janus/spine/syn.mjs — SYN (Structure · Generate): evidence, reason, record.
// The third operator of janus's reason: synthesize the bonded readings into the composed path. One action per grain:
//   evidence  synthesize the evidence (every compatible set of readings, scored in bits of surprise)
//   reason    synthesize the conclusion (the least-surprise path; a tie is CONTESTED, never picked by a table)
//   record    synthesize the record (the tree, the margin, the runners-up — the composed whole, SYN·Figure)
// Pure orchestration over reasoning-flow's searchPaths + treeOf (exported for the spine) with makeTrails competency.
// Persistence (reason-paths/reason-slot) stays in reason-ledger.mjs (the ledger, not the spine). No log write here.
import { searchPaths, treeOf, makeTrails } from "../native/organs/reasoning-flow.js";
import { STATUS } from "../native/organs/eo.js";

/** compose(S, cues, readings, { trails, keep }) -> { least, margin, tied, tree } — SYN. The conclusion synthesized. */
export function compose(S, cues, readings, { trails = null, keep = 4 } = {}) {
  const T = trails ?? makeTrails();
  const idle = new Map(cues.map((c) => [c.id, T.bitsIdle(c.kind)]));
  const cost = new Map(readings.map((r) => [r.id, T.bitsReading(r.shape)]));
  const { paths: uniq } = searchPaths(cues, readings, (c) => idle.get(c.id), (r) => cost.get(r.id));
  const eps = 1e-9, top = uniq[0], tied = uniq.filter((p) => p.surprise <= top.surprise + eps), runner = uniq.find((p) => p.surprise > top.surprise + eps);
  const inAll = (id) => tied.every((p) => p.readings.some((r) => r.id === id));
  const least = tied.find((p) => p.readings.every((r) => inAll(r.id))) ?? top;
  return { least: { ...least, status: STATUS.composed, tree: treeOf(S, least.readings) }, margin: runner ? runner.surprise - top.surprise : null, tied: tied.length, alternatives: uniq.slice(1, 1 + keep) };
}
