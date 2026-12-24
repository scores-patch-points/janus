// sessions-pharos-slice6.mjs — §6 of DESIGN-SESSIONS-ON-PHAROS.md, against the real pharos lib.
// A `sessions` pharos: frame + session + message weaves, a claim weave, merge in both orders
// (commutativity = "duplicated in parts or whole"), and a newer-epoch takeover serialized by an
// of-chain (pharos-native `heads` = the single holder). Run: node --test sessions-pharos-slice6.mjs
// (imports the log library handed in as PHAROS_LIB; without it every test is skipped).
import { test as run } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null;
const test = P ? run : (name) => run(name, { skip: "no log library given (PHAROS_LIB)" }, () => {});

// Real cells (see cells.json). REC·Figure for claim is provisional — the owner names the op.
const C = { session: "SEG·Figure", message: "SEG·Figure", claim: "REC·Figure", kindDecl: "DEF·Figure", retract: "NUL·Figure" };
const now = () => new Date().toISOString();

const ids = (h) => new Set(P.fold(h).entries.map((e) => e.id));
const sessions = (h) => P.fold(h, { kind: "session" }).entries.map((e) => e.addr).sort();

function fresh() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "sess-pharos-"));
  const A = path.join(root, "A"), B = path.join(root, "B");
  const a = P.open("sessions", { dir: A, writer: "nodeA", format: "jsonl" });
  const b = P.open("sessions", { dir: B, writer: "nodeB", format: "jsonl" });
  // The vocabulary, identically on both logs (same name -> same cell, so merge is clean).
  for (const h of [a, b]) {
    P.weave(h, { cell: C.kindDecl, kind: "kind", addr: "kind:session", body: { name: "session", cell: C.session } });
    P.weave(h, { cell: C.kindDecl, kind: "kind", addr: "kind:message", body: { name: "message", cell: C.message } });
    P.weave(h, { cell: C.kindDecl, kind: "kind", addr: "kind:claim", body: { name: "claim", cell: C.claim } });
  }
  return { root, A, B, a, b };
}

test("§6.1 — weave a session and two turns; fold lists it (see all sessions, one node)", () => {
  const { a } = fresh();
  const s1 = P.weave(a, { cell: C.session, kind: "session", addr: "ses:s1", body: { id: "s1", directory: "/proj/a", title: "fix login" } });
  P.weave(a, { cell: C.message, kind: "message", addr: "ses:s1#m1", body: { role: "user", text: "fix the login" }, of: [s1.id] });
  P.weave(a, { cell: C.message, kind: "message", addr: "ses:s1#m2", body: { role: "assistant", text: "which provider?" }, of: [s1.id] });
  assert.deepEqual(sessions(a), ["ses:s1"]);
  assert.equal(P.fold(a, { kind: "message" }).entries.length, 2);
});

test("§6.2 — merge a partial log in, both orders, same fold (duplicated in parts or whole)", () => {
  const { root, A, B } = fresh();
  const a = P.open("sessions", { dir: A, writer: "nodeA", format: "jsonl" });
  const b = P.open("sessions", { dir: B, writer: "nodeB", format: "jsonl" });
  P.weave(a, { cell: C.session, kind: "session", addr: "ses:s1", body: { id: "s1", directory: "/proj/a", title: "fix login" } });
  P.weave(b, { cell: C.session, kind: "session", addr: "ses:s2", body: { id: "s2", directory: "/proj/b", title: "add tests" } });
  // Freeze the pre-merge state so the two orders start identical.
  const A2 = path.join(root, "A2"), B2 = path.join(root, "B2");
  fs.cpSync(A, A2, { recursive: true }); fs.cpSync(B, B2, { recursive: true });
  const a2 = P.open("sessions", { dir: A2, writer: "nodeA", format: "jsonl" });
  const b2 = P.open("sessions", { dir: B2, writer: "nodeB", format: "jsonl" });
  P.merge(a, b); // A pulls B's partial log
  P.merge(b2, a2); // the reverse order
  assert.deepEqual(sessions(a), ["ses:s1", "ses:s2"]);
  assert.deepEqual(sessions(b2), ["ses:s1", "ses:s2"]);
  assert.deepEqual([...ids(a)].sort(), [...ids(b2)].sort()); // the same set, whichever order
  assert.equal(P.fold(a).conflicts.length, 0);
});

test("§6.3 — a claim weave is seen after merge; a newer-epoch of-chained claim takes over (perform work)", () => {
  const { a, b } = fresh();
  const s1 = P.weave(a, { cell: C.session, kind: "session", addr: "ses:s1", body: { id: "s1", directory: "/proj/a", title: "fix login" } });
  const turn = "ses:s1#turn1", cell = C.claim;
  const c1 = P.weave(a, { cell, kind: "claim", addr: turn, body: { node: "nodeA", epoch: 1, at: now() }, of: [s1.id] });
  P.merge(b, a); // B pulls: B sees nodeA's claim
  assert.deepEqual(P.heads(b, turn, cell), [c1.id]);
  const c2 = P.weave(b, { cell, kind: "claim", addr: turn, body: { node: "nodeB", epoch: 2, at: now() }, of: [c1.id] });
  P.merge(a, b); // A pulls: A's fold shows B now holds it (c1 is an ancestor of c2, so heads = [c2] only)
  assert.deepEqual(P.heads(a, turn, cell), [c2.id]);
  assert.deepEqual(P.heads(b, turn, cell), [c2.id]);
  // Release is chain-aware, not destructive. Retracting the head reverts to the
  // previous claimant (c1 stands again); freeing the turn needs the whole chain retracted.
  P.weave(b, { cell: C.retract, kind: "retract", addr: turn, body: null, of: [c2.id] });
  P.merge(a, b);
  assert.deepEqual(P.heads(a, turn, cell), [c1.id]);
  assert.deepEqual(P.heads(b, turn, cell), [c1.id]);
  P.weave(b, { cell: C.retract, kind: "retract", addr: turn, body: null, of: [c1.id] });
  P.merge(a, b);
  assert.deepEqual(P.heads(a, turn, cell), []);
  assert.deepEqual(P.heads(b, turn, cell), []);
});
