// janus/native/organs/reason-ledger.mjs — janus's half of the reasoning flow ON THE PHAROS (the owner rule, 2026-11-29: all work is done on the pharos; janus writes
// Structure entries (SEG CON SYN), khora writes Existence, Penelope writes DEF, EVA and REC). Through janus's ONE door (pharos-door.mjs), into the log `reason`:
//   reason-paths  SYN·Figure  the path of least surprise for one statement under the cue prior and trails handed in: a composed whole, with its bits, the margin,
//                             the cues it left unclaimed and the readings it composed (each reading's kind, organ, row, shape). Not a verdict on what was meant.
//   reason-slot   SEG·Ground  one open difference: a cue the least paths tie on, its candidate readings with their shapes, in the field of alternatives (the
//                             cell khora kernel/undecided.js lands a slot at; the body has the undecided record's fields, so Penelope can collapse it)
// janus READS what Penelope writes, never writes it: her reason-credit entries (REC·Pattern) fold into the trails (reasoning-flow.js::trailsFromCredits), and
// her reason-standing entries (EVA·Pattern) say which shapes the trails may count (the `admit` the flow is handed). Every status is an EO concept (eo.js).
import path from "node:path";
import { openDoor } from "./pharos-door.mjs";
import { STATUS, mayWrite } from "./eo.js";
import { trailsFromCredits } from "./reasoning-flow.js";

export const LOG = "reason";
export const KINDS = Object.freeze({
  "reason-paths": { cell: "SYN·Figure", why: "the path of least surprise for one statement under the cue prior and trails handed in: a composed whole with its bits; not a verdict on what was meant" },
  "reason-slot": { cell: "SEG·Ground", why: "an open difference: a cue the least paths tie on, with its candidate readings, held in the field of alternatives for someone to decide" },
});
for (const k of Object.values(KINDS)) if (!mayWrite("janus", { op: k.cell.split("·")[0] })) throw new Error(`reason-ledger: janus may not write ${k.cell} (the owner rule)`);

/** openLedger({ pointer, dir }) -> janus's door onto the `reason` log (off, with its reason, when there is no pointer). `dir` is the directory that HOLDS the logs
 *  (the same convention as Penelope's loom), so both write into one log: <dir>/reason; with no dir, pharos decides for both. */
export const openLedger = ({ pointer = null, dir = null } = {}) => openDoor({ pointer, dir: dir ? path.join(dir, LOG) : null, log: LOG });

const write = (D, kind, { addr, body, of = [] }) => {
  if (!D?.on) return { kind, addr, ok: false, id: null, refused: D?.why ?? "door off" };
  D.declare(kind, KINDS[kind].cell, KINDS[kind].why);
  const e = D.weave({ cell: KINDS[kind].cell, kind, addr, body, of });
  return { kind, addr, ok: !!e, id: e?.id ?? null, refused: e ? null : D.counts.lastReason };
};

/** layPaths(D, s, { addr, giver }) -> written entries: the reason-paths, then one reason-slot per tied cue. `s` is one sentence's flow result. */
export function layPaths(D, s, { addr, giver = "janus reasoning-flow.js" } = {}) {
  const f = s.flow ?? s, least = f.least;
  const p = write(D, "reason-paths", { addr, body: { statement: addr, status: least?.status ?? STATUS.untaken, surprise: least?.surprise ?? null, margin: f.margin ?? null, ties: f.ties ?? 0, show: least?.show ?? null,
    readings: (least?.readings ?? []).map((r) => ({ id: r.id, kind: r.kind, row: r.row, organ: r.organ, shape: r.shape, consumes: r.consumes, holes: r.holes })),
    unclaimed: (f.unclaimed ?? []).map((u) => ({ kind: u.kind, status: u.status })) } });
  const out = [p];
  const seen = new Set();   // one slot per open question: cues whose candidate readings are the same set (a subordinator and the arc it opens) are one difference
  for (const c of f.tied ?? []) {
    const cands = (f.readings ?? []).filter((r) => r.consumes.includes(c.cue)), key = cands.map((r) => r.id).sort().join(" ");
    if (seen.has(key)) continue; seen.add(key);
    out.push(write(D, "reason-slot", { addr: `${addr}#${c.cue}`, of: p.ok ? [p.id] : [], body: { status: STATUS.openSlot, statement: addr, cueKind: c.kind,
      question: "which reading of this cue", slot: `${addr}#${c.cue}`, cursor: addr, giver,
      candidates: [...cands.map((r) => ({ value: r.kind, via: r.id, features: { shape: r.shape } })), { value: "idle", via: null, features: { cueKind: c.kind } }] } }));
  }
  return out;
}

/** competencyFromLog(D) -> { trails, admit, credits, standings }: the trails folded from Penelope's credits, and the shapes her standings admit (EVA·Pattern) */
export function competencyFromLog(D, opts = {}) {
  const credits = D?.on ? D.ask(["reason-credit"]) ?? [] : [], standings = D?.on ? D.ask(["reason-standing"]) ?? [] : [];
  const latest = new Map(); for (const e of standings) latest.set(`${e.body?.head}|${e.body?.route}`, e.body);
  const admitted = new Set([...latest.values()].filter((b) => b?.status?.cell === "EVA·Pattern").map((b) => `${b.route}|${b.head}`));
  const T = trailsFromCredits(credits.map((e) => e.body), opts);
  return { trails: T, admit: (shape) => admitted.has(shape), credits: credits.length, admitted: admitted.size, fromLog: !!D?.on };
}

/** openSlots(D) -> the reason-slot entries no reason-collapse has taken yet (Penelope's collapses name the slot in `of`) */
export function openSlots(D) {
  if (!D?.on) return [];
  const all = D.ask(["reason-slot", "reason-collapse"]) ?? [], done = new Set(all.filter((e) => e.kind === "reason-collapse").flatMap((e) => e.of ?? []));
  return all.filter((e) => e.kind === "reason-slot" && !done.has(e.id));
}
