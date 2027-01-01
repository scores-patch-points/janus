// janus/native/organs/link-gate.mjs — janus weaves the read's Structure link entries (the owner rule, 2026-11-29: khora writes Existence,
// janus Structure, penelope Interpretation). Moved from khora's pharos-gate (which computed them transiently and wove them as khora);
// khora still labels rows and binds pronouns in-memory for its own read, and hands the link DATA here — janus owns the ENTRIES.
//
//   weaveIdentityLinks({ P, pharosDir, log, doc, edges })   identity edges (SYN·Pattern), never merges (same-head stays in the read)
//   weaveKarakaEdges({ P, pharosDir, log, doc, edges })      karaka edges (SYN·Pattern), each written once per log
//   weaveBindings({ P, pharosDir, log, doc, bindings })      pronoun bindings (CON·Figure), the identity edges with their agreement
//
// P, pharosDir and log are INJECTED by the caller (janus never imports khora's reader or pharos's lib; the P module object comes
// from the caller that already holds it). Entries keep khora's exact cell/kind/addr/body so log readers (penelope's referent-graph,
// coherence-judgment, identity-def, anaphor-commit) see the same entries; only the writer is janus. Pure formatting + weave;
// the role/binding COMPUTATION stays where the read runs (khora, transiently) until the read pipeline itself moves.
import fs from "node:fs"; import path from "node:path";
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
// weave() writes an identical entry once; the bulk path keeps that, as khora's gate did before these writes moved here: an entry repeated within a call is written once
// (a confident binding is also among the guesses), and a kāraka edge, keyed by the edge and not by the document, once per log.
const keyOf = (P, x) => (typeof P.canonical === "function" ? P.canonical([x.cell, x.kind, x.addr, x.body]) : JSON.stringify([x.cell, x.kind, x.addr, x.body]));
const once = (P, batch) => { const m = new Map(); for (const x of batch) { const k = keyOf(P, x); if (!m.has(k)) m.set(k, x); } return [...m.values()]; };
// WHAT STANDS IS ASKED OF THE LOG, not of this process alone: remembered only here, every start wrote its edges again (75,257 written on one log, 26,168 different; 2027-01-01).
// Only janus's own file is read, and of it only what came since the last look. An edge that was taken back may be written again. A log library that cannot read one file leaves this process's memory.
const WOVEN = new Map();
function wovenEdges(P, pharosDir, log) {
  const where = `${pharosDir ?? ""}|${log ?? ""}`, held = WOVEN.get(where) ?? { keys: new Set(), n: 0 }; WOVEN.set(where, held);
  const mine = pharosDir ? path.join(pharosDir, `${WRITER}.phb`) : null; if (!mine || typeof P.fileEntries !== "function" || !fs.existsSync(mine)) return held.keys;
  const { entries } = P.fileEntries(mine); if (entries.length < held.n || entries.slice(held.n).some((e) => e.kind === "retract")) { held.n = 0; held.keys.clear(); }
  const gone = held.n ? new Set() : P.takenBack(entries);
  for (let i = held.n; i < entries.length; i++) { const e = entries[i]; if (e.kind === "karaka" && !gone.has(e.id)) held.keys.add(keyOf(P, e)); }
  held.n = entries.length; return held.keys;
}
// Links handed over without the log or the document are refused, not counted as none. What a link rests on is the caller's to say (`of`: entry ids); without it the
// link says so itself.
const given = (what, list, needs) => { const missing = Object.keys(needs).filter((k) => !needs[k]); if (missing.length && (list ?? []).some(Boolean)) throw new TypeError(`${what}: ${list.length} handed over without ${missing.join(" and ")} (nothing was written)`); return !missing.length; };
const ground = (x) => (Array.isArray(x.of) && x.of.length ? { of: x.of } : {}), ungrounded = (x) => (Array.isArray(x.of) && x.of.length ? {} : { gaps: [{ gap: "ground_not_given" }] });

/** weaveIdentityLinks: identity edges (same-head excluded, as khora's gate did). Returns how many were woven. */
export function weaveIdentityLinks({ P, pharosDir, log, doc, edges = [] } = {}) {
  if (!given("weaveIdentityLinks", edges, { P, doc })) return 0;
  const h = openAsJanus(P, pharosDir, log);
  declareKinds(P, h, ["identity"]);
  const batch = [];
  for (const e of edges ?? []) {
    if (!e || e.type === "same-head") continue;
    batch.push({ cell: "SYN·Pattern", kind: "identity", addr: `${doc}:${e.a}~${e.b}:${e.type}`, body: { a: `${doc}:${e.a}`, b: `${doc}:${e.b}`, type: e.type, n: e.n ?? 1, first: e.first ?? null, ...ungrounded(e) }, ...ground(e) });
  }
  weaveBatch(P, h, batch);
  return batch.length;
}

/** weaveKarakaEdges: karaka edges (already deduped head|role|arg by the caller, as khora's gate did). Returns how many were woven. */
export function weaveKarakaEdges({ P, pharosDir, log, doc, edges = [] } = {}) {
  if (!given("weaveKarakaEdges", edges, { P })) return 0;
  const h = openAsJanus(P, pharosDir, log);
  declareKinds(P, h, ["karaka"]);
  const batch = [];
  for (const e of edges ?? []) {
    if (!e?.head || !e?.role) continue;
    batch.push({ cell: "SYN·Pattern", kind: "karaka", addr: `edge:${e.head}:${e.role}:${e.arg}`, body: e });
  }
  const stands = wovenEdges(P, pharosDir, log), fresh = once(P, batch).filter((x) => !stands.has(keyOf(P, x)));
  weaveBatch(P, h, fresh);
  for (const x of fresh) stands.add(keyOf(P, x));   // remembered only after the write held
  return fresh.length;
}

/** weaveBindings: pronoun bindings (presence + guesses, as khora's gate did). Returns how many were woven. */
export function weaveBindings({ P, pharosDir, log, doc, bindings = [] } = {}) {
  if (!given("weaveBindings", bindings, { P, doc })) return 0;
  const h = openAsJanus(P, pharosDir, log);
  declareKinds(P, h, ["binding"]);
  const batch = [];
  for (const b of bindings ?? []) {
    if (!b) continue;
    batch.push({ cell: "CON·Figure", kind: "binding", addr: `bind:${doc}:${b.at?.[0] ?? ""}`, body: { pronoun: b.pronoun, ref: b.ref, agreement: b.agreement ?? {}, at: b.at ?? null, ...ungrounded(b) }, ...ground(b) });
  }
  const unique = once(P, batch);
  weaveBatch(P, h, unique);
  return unique.length;
}
