// janus/native/organs/link-gate.mjs — janus weaves the read's Structure link entries (the owner rule, 2026-11-29: khora writes Existence,
// janus Structure, penelope Interpretation). Moved from khora's pharos-gate (which computed them transiently and wove them as khora);
// khora still labels rows and binds pronouns in-memory for its own read, and hands the link DATA here — janus owns the ENTRIES.
//
//   weaveIdentityLinks({ P, pharosDir, log, doc, edges })   identity edges (SYN·Pattern), never merges (same-head stays in the read)
//   weaveKarakaEdges({ P, pharosDir, log, doc, edges })      karaka edges (SYN·Pattern), deduped by head|role|arg
//   weaveBindings({ P, pharosDir, log, doc, bindings })      pronoun bindings (CON·Figure), the identity edges with their agreement
//
// P, pharosDir and log are INJECTED by the caller (janus never imports khora's reader or pharos's lib; the P module object comes
// from the caller that already holds it). Entries keep khora's exact cell/kind/addr/body so log readers (penelope's referent-graph,
// coherence-judgment, identity-def, anaphor-commit) see the same entries; only the writer is janus. Pure formatting + weave;
// the role/binding COMPUTATION stays where the read runs (khora, transiently) until the read pipeline itself moves.
import { mayWrite } from "./eo.js";

export const WRITER = "janus";
export const KINDS = Object.freeze({
  "karaka": { cell: "SYN·Pattern", why: "the read's relations (head|role|arg), deduped; the ARG is a referent" },
  "identity": { cell: "SYN·Pattern", why: "identity edges between referents (never merges); the kinds a perspective may collapse" },
  "binding": { cell: "CON·Figure", why: "pronoun bindings: the identity edges, with their agreement label" },
});
for (const k of Object.values(KINDS)) if (!mayWrite("janus", { op: k.cell.split("·")[0] })) throw new Error(`link-gate: janus may not write ${k.cell} (the owner rule)`);

const openAsJanus = (P, pharosDir, log) => P.open(log ?? "khora", { dir: pharosDir, writer: WRITER });
const declareKinds = (P, h, kinds) => {
  const missing = typeof P.missingKinds === "function" ? new Set(P.missingKinds(h, kinds)) : null;
  for (const kind of kinds) {
    if (missing ? missing.has(kind) : !P.entries(h).some((e) => e.kind === "kind" && e.addr === `kind:${kind}`)) {
      P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell: KINDS[kind].cell } });
    }
  }
};
// bulk path, as khora's gate does: weave() rebuilds the whole log's view per call, so entries go in one batch
const weaveBatch = (P, h, batch) => {
  if (!batch.length) return;
  if (typeof P.weaveMany === "function") P.weaveMany(h, batch);
  else for (const x of batch) P.weave(h, x);
};

/** weaveIdentityLinks: identity edges (same-head excluded, as khora's gate did). Returns how many were woven. */
export function weaveIdentityLinks({ P, pharosDir, log, doc, edges = [] } = {}) {
  if (!P || !doc) return 0;
  const h = openAsJanus(P, pharosDir, log);
  declareKinds(P, h, ["identity"]);
  const batch = [];
  for (const e of edges ?? []) {
    if (!e || e.type === "same-head") continue;
    batch.push({ cell: "SYN·Pattern", kind: "identity", addr: `${doc}:${e.a}~${e.b}:${e.type}`, body: { a: `${doc}:${e.a}`, b: `${doc}:${e.b}`, type: e.type, n: e.n ?? 1, first: e.first ?? null } });
  }
  weaveBatch(P, h, batch);
  return batch.length;
}

/** weaveKarakaEdges: karaka edges (already deduped head|role|arg by the caller, as khora's gate did). Returns how many were woven. */
export function weaveKarakaEdges({ P, pharosDir, log, doc, edges = [] } = {}) {
  if (!P) return 0;
  const h = openAsJanus(P, pharosDir, log);
  declareKinds(P, h, ["karaka"]);
  const batch = [];
  for (const e of edges ?? []) {
    if (!e?.head || !e?.role) continue;
    batch.push({ cell: "SYN·Pattern", kind: "karaka", addr: `edge:${e.head}:${e.role}:${e.arg}`, body: e });
  }
  weaveBatch(P, h, batch);
  return batch.length;
}

/** weaveBindings: pronoun bindings (presence + guesses, as khora's gate did). Returns how many were woven. */
export function weaveBindings({ P, pharosDir, log, doc, bindings = [] } = {}) {
  if (!P || !doc) return 0;
  const h = openAsJanus(P, pharosDir, log);
  declareKinds(P, h, ["binding"]);
  const batch = [];
  for (const b of bindings ?? []) {
    if (!b) continue;
    batch.push({ cell: "CON·Figure", kind: "binding", addr: `bind:${doc}:${b.at?.[0] ?? ""}`, body: { pronoun: b.pronoun, ref: b.ref, agreement: b.agreement ?? {}, at: b.at ?? null } });
  }
  weaveBatch(P, h, batch);
  return batch.length;
}
