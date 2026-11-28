// edit-weave: the WHOLE path through the pharos, by kind, with real khora output replayed as khora (frozen fixture of weaveFramedReading on 'Please trim this clip. Then make the pacing better. Delete it.').
// khora -> [text, text-codec, text-reading] -> janus eot-weave -> [text-eot] -> janus edit-weave -> [edit-intent]. Janus imports nothing of khora. Needs $PHAROS_LIB, $ACT_PRIOR and the English grammar priors.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import crypto from "node:crypto";
import { openDoor } from "./pharos-door.mjs"; import { weaveEot } from "./eot-weave.mjs"; import { weaveEdits, weaveProposals, shapeFor, SHAPE_READS, INTENT_KIND, INTENT_CELL, PROPOSAL_KIND, PROPOSAL_CELL } from "./edit-weave.mjs"; import { PRIORS } from "./nl-eot.mjs";
const FIX = JSON.parse(fs.readFileSync(new URL("./fixtures/khora-command.fixture.json", import.meta.url), "utf8")), LIB = process.env.PHAROS_LIB ?? "", ACT = process.env.ACT_PRIOR ?? "/home/user/Zenodotus/derived-priors/act-priors/act-prior-en.json";
const haveEng = fs.readdirSync(PRIORS).some((f) => f.startsWith("ud-parser-eng-")) && fs.existsSync(path.join(PRIORS, "ud-grammar-eng.json.gz"));
const skip = !LIB || !fs.existsSync(LIB) ? "pharos library not found (set PHAROS_LIB)" : !fs.existsSync(ACT) ? "no act prior (set ACT_PRIOR)" : !haveEng ? "no English grammar priors" : false;
const act = skip ? null : JSON.parse(fs.readFileSync(ACT, "utf8")).forms, sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
async function replay() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "jedit-")), p = path.join(d, "pharos.json"); fs.writeFileSync(p, JSON.stringify({ lib: LIB, sha256: sha(LIB) }));
  const khora = await openDoor({ pointer: p, dir: path.join(d, "log"), log: "fold", writer: "khora" }), janus = await openDoor({ pointer: p, dir: path.join(d, "log"), log: "fold" }); let textId = null;
  for (const e of FIX) { if (e.kind === "kind") { khora.declare(e.body.name, e.body.cell, e.body.why); continue; } const w = khora.weave({ cell: e.cell, kind: e.kind, addr: e.addr, body: e.body, of: e.kind === "text" ? [] : [textId] }); assert.ok(w, khora.counts.lastReason); if (e.kind === "text") textId = w.id; }
  return janus;
}
test("the whole path by kind: khora's entries -> text-eot -> one edit-intent per sentence at CON·Figure, of the text-eot, with the verbs, primitives and gaps the sentences carry", { skip }, async () => {
  const j = await replay(); assert.equal(weaveEot(j).written, 1); const r = weaveEdits(j, { act, selection: "clip-7" }); assert.deepEqual([r.written, r.refused], [3, 0], r.why);
  const got = j.ask([INTENT_KIND]); assert.equal(got.length, 3); assert.ok(got.every((e) => e.cell === INTENT_CELL && e.of.length === 1 && e.addr.includes("#")));
  const by = got.map((e) => e.body); assert.deepEqual(by.map((b) => [b.verb, b.status]), [["trim", "needs_params"], ["make", "gap"], ["delete", "gap"]]);
  assert.equal(by[0].theme.bound, "clip-7"); assert.deepEqual(by[1].gaps.map((g) => g.gap), ["unconsumed_structure", "no_criterion"], "'Then' (advmod) is not read, so even the criterion gap is not the only gap"); assert.deepEqual(by[2].gaps.map((g) => g.gap), ["referent_unresolved"]);
  assert.ok(!JSON.stringify(by).includes('"verdict"'), "nothing decided");
});
test("idempotent; a stated salient referent resolves 'delete it' but nothing else changes; a declared criterion removes ONLY the no_criterion gap (the sentence Then-make-the-pacing-better still carries an unread advmod); with no act prior every sentence is the typed gap no_act_prior", { skip }, async () => {
  const j = await replay(); weaveEot(j); weaveEdits(j, { act, selection: "c" }); assert.deepEqual([weaveEdits(j, { act, selection: "c" }).written, j.ask([INTENT_KIND]).length], [0, 3]);
  const k = await replay(); weaveEot(k); weaveEdits(k, { act, selection: "c", salient: "clip-3", criteria: { "pacing|good": { measure: "outlier_gaps", direction: "fewer" } } });
  assert.deepEqual(k.ask([INTENT_KIND]).map((e) => [e.body.verb, e.body.status, e.body.theme.bound]), [["trim", "needs_params", "c"], ["make", "gap", null], ["delete", "needs_params", "clip-3"]]);
  const n = await replay(); weaveEot(n); weaveEdits(n, { act: null, selection: "c" }); assert.ok(n.ask([INTENT_KIND]).every((e) => e.body.gaps.some((g) => g.gap === "no_act_prior")));
});
test("a text with no text-eot (no declared language, so eot-weave wrote a gap) yields no intent, never a guess; a door that is off writes nothing and says why", { skip }, async () => {
  const j = await replay(); assert.deepEqual([weaveEdits(j, { act }).written, j.ask([INTENT_KIND]).length], [0, 0]);
  const off = weaveEdits({ on: false, why: "no pointer" }); assert.deepEqual([off.written, off.refused, off.why], [0, 1, "no pointer"]);
});

// SYNTHETIC word timings (seconds): 16 words from 1.2 s, each 0.3 long with 0.2 gaps, then one 2.0 s hole, then 16 more
const talk = (t0, n) => Array.from({ length: n }, (_, i) => ({ start: +(t0 + i * 0.5).toFixed(3), end: +(t0 + i * 0.5 + 0.3).toFixed(3) }));
test("proposals are NOMINATIONS at SEG·Figure, of the intent: 'trim this clip' (bound) gets trim_to_speech spans from the clip's own gaps; 'make the pacing better' with a declared criterion gets one proposal per outlier gap; nothing without word timing; idempotent; no verdict word", { skip }, async () => {
  const a = talk(1.2, 16), b = talk(a.at(-1).end + 2.0, 16), words = [...a, ...b], j = await replay(); weaveEot(j);
  weaveEdits(j, { act, selection: "clip-7", criteria: { "pacing|good": { measure: "outlier_gaps", direction: "fewer" } } });
  assert.match(weaveProposals(j, { clips: {} }).why, /no_words/); assert.equal(j.ask([PROPOSAL_KIND]).length, 0);
  const r = weaveProposals(j, { clips: { "clip-7": { start: 0, end: 12 } }, words }); assert.equal(r.refused, 0, r.why); const ps = j.ask([PROPOSAL_KIND]); assert.ok(ps.every((e) => e.cell === PROPOSAL_CELL && e.of.length === 1 && e.addr.startsWith("proposal:")));
  const trim = ps.find((e) => e.body.method === "trim_to_speech"), gap = ps.filter((e) => e.body.method === "outlier_gaps"); assert.equal(trim.body.clip, "clip-7"); assert.deepEqual(trim.body.spans[0], { from: 0, to: 1 }); assert.equal(gap.length, 1); assert.ok(gap[0].body.saves > 1.5);
  assert.deepEqual([weaveProposals(j, { clips: { "clip-7": { start: 0, end: 12 } }, words }).written, j.ask([PROPOSAL_KIND]).length], [0, ps.length]); assert.ok(!JSON.stringify(ps.map((e) => e.body)).includes("verdict"));
});

// ---- khora's shape by kind: text-roles (kāraka), text-polarity, text-question (khora the-fold/pharos-roles.mjs), REAL output frozen from weaveFramedReading on six sentences
const ORDERS = JSON.parse(fs.readFileSync(new URL("./fixtures/penelope-role-rec.fixture.json", import.meta.url), "utf8"));
const SHAPE = JSON.parse(fs.readFileSync(new URL("./fixtures/khora-shape.fixture.json", import.meta.url), "utf8"));
async function replayShape(drop = [], { orders = false } = {}) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "jshape-")), p = path.join(d, "pharos.json"); fs.writeFileSync(p, JSON.stringify({ lib: LIB, sha256: sha(LIB) }));
  const khora = await openDoor({ pointer: p, dir: path.join(d, "log"), log: "fold", writer: "khora" }), janus = await openDoor({ pointer: p, dir: path.join(d, "log"), log: "fold" }); let textId = null;
  for (const e of SHAPE) { if (drop.includes(e.kind) || (e.kind === "kind" && drop.includes(e.body.name))) continue; if (e.kind === "kind") { khora.declare(e.body.name, e.body.cell, e.body.why); continue; } const w = khora.weave({ cell: e.cell, kind: e.kind, addr: e.addr, body: e.body, of: e.kind === "text" ? [] : [textId] }); assert.ok(w, khora.counts.lastReason); if (e.kind === "text") textId = w.id; }
  // penelope's orders, replayed as penelope: REAL frozen bodies of her role-decision organ (fixtures/penelope-role-rec.fixture.json); janus imports nothing of penelope
  if (orders) { const pen = await openDoor({ pointer: p, dir: path.join(d, "log"), log: "fold", writer: "penelope" }); pen.declare("role-rec", "REC·Figure", "the order for whoever acts for the asker (test replay)"); for (const e of ORDERS.entries) assert.ok(pen.weave({ cell: e.cell, kind: e.kind, addr: e.addr, body: e.body, of: [textId] }), pen.counts.lastReason); }
  return janus;
}
test("with khora's shape by kind: the theme is the KARMAN, 'Never delete this clip.' is a prohibition by khora's polarity, 'Should I trim this clip?' is a QUESTION (deliberative) by khora's question reader, and each intent says which source it used", { skip }, async () => {
  const j = await replayShape(); weaveEot(j); weaveEdits(j, { act, selection: "clip-7" }); const by = j.ask([INTENT_KIND]).map((e) => e.body), at = (verb, n = 0) => by.filter((b) => b.verb === verb)[n];
  assert.equal(by.length, 7); assert.equal(by[0].basis.theme, "karaka:karman (khora text-roles)"); assert.equal(by[0].theme.lemma, "clip"); assert.equal(by[0].theme.bound, "clip-7");
  const never = by[3]; assert.deepEqual([never.verb, never.status, never.polarity, never.basis.polarity], ["delete", "prohibition", "-", "khora text-polarity"]);
  const q = by[4]; assert.equal(q.status, "gap"); assert.equal(q.question.form, "deliberative"); assert.ok(q.gaps.some((g) => g.gap === "question")); assert.equal(q.basis.question, "khora text-question");
  assert.ok(by.every((b) => b.question == null || b === q), "only the question is a question"); assert.equal(by[5].status, "gap", "a passive statement of fact (it has its own subject) is not a request");
  const rel = by[6]; assert.ok(rel.gaps.some((g) => g.gap === "parse_inconsistent"), "khora flags the relative-clause sentence (root_not_predicate) and janus asks nothing on it"); assert.equal(rel.status, "gap"); assert.deepEqual(rel.consistency.gaps, ["root_not_predicate"]);
  assert.ok(by[1].gaps.some((g) => g.gap === "parse_inconsistent"), "KNOWN FALSE FLAG, kept: 'Then make the pacing better.' is flagged karman_contested because the resultative xcomp is labelled karman beside the object; the parse is right");
});
test("FALSE IF the shape is decoration: without khora's three kinds the same sentences still read, but every basis says the fallback (ud:obj, own check, none given), and the question is caught only by the stand-in (a subject), never named a question", { skip }, async () => {
  const j = await replayShape([...SHAPE_READS]); weaveEot(j); weaveEdits(j, { act, selection: "clip-7" }); const by = j.ask([INTENT_KIND]).map((e) => e.body);
  assert.ok(by.filter((b) => b.verb !== null).every((b) => b.basis.theme === "ud:obj (no text-roles given)" && b.basis.question === "none given")); assert.ok(by.every((b) => b.consistency === undefined), "no flag without khora's entry"); assert.equal(by[4].question, undefined); assert.ok(by[4].gaps.some((g) => g.gap === "unconsumed_structure")); assert.equal(by[3].status, "prohibition", "the fallback check still finds 'never'");
});
test("shapeFor keys khora's (s, id) rows by the record's own node keys and never crosses sentences; nothing given is null", () => {
  const rec = { surface: { keyOfId: { 1: "n2", 2: "n1" } } }; assert.equal(shapeFor(rec, 0, {}), null);
  const s = shapeFor(rec, 1, { roles: { rows: [{ s: 1, id: 2, panini: "karman", karaka: "karman" }, { s: 0, id: 2, panini: "kartṛ", karaka: "kartṛ" }] }, polarity: { negated: [{ s: 1, id: 1 }, { s: 2, id: 1 }] }, question: { sentences: [{ s: 1, form: "wh", admits: "person", modality: "assertive" }] } });
  assert.deepEqual([...s.roles], [["n1", { panini: "karman", karaka: "karman" }]]); assert.deepEqual([...s.negated], ["n2"]); assert.equal(s.question.form, "wh");
});

test("FALSE IF khora's role is taken as decided: with no role-rec every theme says `nominated`; with Penelope's orders by kind, sentence 0 is `decided` for the asker (same theme, now hers to stand on) and sentence 3 carries the gap roles_differ and asks nothing of an editor", { skip }, async () => {
  const a = await replayShape(); weaveEot(a); weaveEdits(a, { act, selection: "clip-7" }); const plain = a.ask([INTENT_KIND]).map((e) => e.body); assert.ok(plain.every((b) => !b.basis || b.basis.theme_standing.startsWith("nominated")));
  const j = await replayShape([], { orders: true }); weaveEot(j); weaveEdits(j, { act, selection: "clip-7" }); const by = j.ask([INTENT_KIND]).map((e) => e.body);
  assert.equal(by[0].basis.theme_standing, "decided: role-rec (penelope) for asker:mina"); assert.deepEqual(by[0].roles, { standing: "decided", for_whom: "asker:mina" }); assert.equal(by[0].theme.lemma, plain[0].theme.lemma); assert.equal(by[0].status, plain[0].status);
  assert.ok(by[3].gaps.some((g) => g.gap === "roles_differ")); assert.equal(by[3].status, "gap"); assert.equal(by[3].roles.standing, "differ"); assert.deepEqual(by[3].roles.about, [{ role: "karman", why: "unlinked" }]); assert.equal(by[3].basis.theme_standing, "undecided: role-rec orders to ask the asker");
  assert.ok(by[2].basis.theme_standing.startsWith("nominated"), "a sentence she has not ordered on stays a nomination");
});
test("shapeFor keys Penelope's order by the record's node keys: `use` gives the asker's token as a key (or a ref outside the text), `ask` gives the parting roles; any other act is no decision", () => {
  const rec = { surface: { keyOfId: { 4: "n9" } } }; assert.deepEqual(shapeFor(rec, 0, { decision: { act: "use", for_whom: "g", roles: [{ role: "karman", id: 4 }, { role: "karaṇa", ref: "selection:x" }] } }).decision, { act: "use", forWhom: "g", roles: [{ role: "karman", key: "n9", ref: null }, { role: "karaṇa", key: null, ref: "selection:x" }] });
  assert.deepEqual(shapeFor(rec, 0, { decision: { act: "ask", for_whom: "g", about: [{ role: "karman", why: "differs", asker: { id: 2 } }] } }).decision, { act: "ask", forWhom: "g", about: [{ role: "karman", why: "differs" }] }); assert.equal(shapeFor(rec, 0, { decision: { act: "apply" } }).decision, null);
});
