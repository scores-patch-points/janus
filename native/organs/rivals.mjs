// janus/native/organs/rivals.mjs — WHAT FOLLOWS UNDER EACH READING OF A STARTLING PASSAGE (owner, 2026-12-27). Khôra was startled by a change of language and the reader read
// the sentences that hold the passage under each language still in the running (`reading`, with their EOT records). For each other reading the asker's talk is taken as it
// would stand had those sentences been read so, and what this saying asks is answered from it by follows.mjs, the same as ever. Nothing of that other talk is written; what
// is written is what followed under each, side by side. WHICH TO TAKE IS NOT SETTLED HERE: the weights are the reader's, the call is Penelope's.
//   janus.rivals (EVA·Figure) { saying, source, startle, read_as, agrees,
//     branches: [{ language, weight, stops: null | "no_reader" | "nothing_claimed" | "not_read", answers: [{ asked, kind: "inference" | "unanswered", body }] }] }
//   `stops`: where reasoning under that reading ends before it starts. `agrees`: every reading that does not stop answers what was asked alike.
// DECLARED: one passage is read otherwise at a time, the others as they were read. Whom a pronoun in a sentence read otherwise is on is not carried over.
import { answer } from "./follows.mjs"; import { clausesOf, entryFor } from "./clauses.mjs";
export const KINDS = Object.freeze({ "janus.rivals": "EVA·Figure" });
const OUT = new Set(["inference", "unanswered", "told_together"]);
/** what an answer says, whatever entries it rests on: two readings differ only where this differs */
export const gist = (a) => JSON.stringify(a.kind === "inference" ? [a.body.polarity, a.body.value ?? null, (a.body.fillers ?? []).map((f) => f.words ?? f.who)] : [a.body.verdict]);
const asked = (entries, obs) => entries.filter((e) => e.kind === "clause" && obs.has(e.body.observation) && (e.body.act ?? "statement") !== "statement" && e.body.relation === "root");

export async function reasonRivals(h, { P, saying, ...tools }) {
  const all = P.entries(h), s = all.find((e) => e.id === saying); if (!s) throw new Error("no such saying on the log");
  if (all.some((e) => e.kind === "janus.rivals" && e.body.saying === saying)) return;
  const source = s.body.source, startles = all.filter((e) => e.kind === "khora.startle" && e.body.source === source && !e.body.back); if (!startles.length) return;
  const byId = new Map(all.map((e) => [e.id, e])), seen = all.filter((e) => e.kind === "observation" && e.body.source === source);
  // observation → the reader's read of its sentence (the held text it was perceived from rests on both)
  const readOf = new Map(seen.map((o) => [o.id, (byId.get(o.body.held)?.of ?? []).find((id) => byId.get(id)?.kind === "panini.sentence_read")]));
  const now = new Set(seen.filter((o) => byId.get(readOf.get(o.id))?.body.saying === saying).map((o) => o.id));
  const out = [];
  for (const startle of startles) {
    const readings = all.filter((e) => e.kind === "reading" && e.of?.includes(startle.id) && e.body.sentences?.length); if (!readings.length) continue;
    const reads = new Set(readings[0].body.sentences.map((x) => x.read)), turned = seen.filter((o) => reads.has(readOf.get(o.id))); if (!turned.length) continue;
    const ids = new Set(turned.map((o) => o.id)), readAs = turned[0].body.records[0]?.language ?? null;
    const branches = [];
    for (const r of readings) {
      const b = { language: r.body.codec, weight: r.body.weight, stops: null, answers: [] }; branches.push(b);
      if (r.body.codec === readAs) { // the reading already reasoned over: what is on the log is its answer
        for (const q of asked(all, now)) { const a = all.findLast((e) => (e.kind === "inference" || e.kind === "unanswered") && e.body.asked === q.id); if (a) b.answers.push({ asked: q.id, kind: a.kind, body: a.body }); }
        continue; }
      const recordsOf = new Map();
      for (const o of turned) { const x = r.body.sentences.find((y) => y.read === readOf.get(o.id)), bytes = x?.records ? P.getBlob(h, x.records) : null; if (bytes) recordsOf.set(o.id, JSON.parse(bytes.toString("utf8"))); }
      if (recordsOf.size !== turned.length) { b.stops = "no_reader"; continue; }
      // the talk as it would stand: the same entries, those sentences read otherwise and cut again, and nothing that was concluded from the reading left behind
      let claimed = false; const clauses = new Map(); // observation → the clauses of the other reading
      for (const o of turned) clauses.set(o.id, recordsOf.get(o.id).flatMap((rec, i) => clausesOf(rec.meaning, rec.language).map((c, j) => { const e = entryFor(o, rec, i, c, j, []); if (e.body.asserted || e.body.act !== "statement") claimed = true; return { ...e, id: `rival:${r.id}:${o.id}:${i}:${j}`, at: o.at, by: "janus" }; })));
      if (!claimed) { b.stops = "nothing_claimed"; continue; }
      const gone = new Set(all.filter((e) => e.kind === "clause" && ids.has(e.body.observation)).map((e) => e.id));
      const there = all.filter((e) => !gone.has(e.id) && !(e.kind === "aliases" && gone.has(e.body.clause)) && !(OUT.has(e.kind) && (e.body.source === source && (e.kind === "told_together" || now.has(byId.get(e.body.asked)?.body.observation)))))
        .flatMap((e) => (ids.has(e.id) ? [{ ...e, body: { ...e.body, records: recordsOf.get(e.id) } }, ...clauses.get(e.id)] : [e]));
      const wrote = [], other = { ...P, entries: () => [...there, ...wrote], hasKind: () => true, weave: (_, e) => { const x = { ...e, id: `rival:${r.id}:${wrote.length}`, by: "janus" }; wrote.push(x); return x; } };
      await answer({}, { ...tools, P: other });
      // what was asked, each by its place: the saying's sentences in order, so the same question is the same question under every reading
      const q = asked([...there, ...wrote], now), mine = asked(all, now);
      for (const m of mine) { const x = q.filter((c) => c.body.observation === m.body.observation)[mine.filter((c) => c.body.observation === m.body.observation).indexOf(m)], a = x && wrote.findLast((e) => (e.kind === "inference" || e.kind === "unanswered") && e.body.asked === x.id);
        if (a) b.answers.push({ asked: m.id, kind: a.kind, body: { ...a.body, asked: m.id } }); }
    }
    // a reading under which what was asked cannot even be read leads nowhere: it stops there, it is no other answer
    for (const b of branches) if (!b.stops && b.language !== readAs && b.answers.length && b.answers.every((a) => a.kind === "unanswered" && a.body.verdict === "unread")) b.stops = "not_read";
    const open = branches.filter((b) => !b.stops), agrees = asked(all, now).every((q) => new Set(open.map((b) => { const a = b.answers.find((x) => x.asked === q.id); return a ? gist(a) : "none"; })).size <= 1);
    out.push({ startle, readings, body: { saying, source, startle: startle.id, read_as: readAs, agrees, branches } });
  }
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  for (const x of out) P.weave(h, { cell: KINDS["janus.rivals"], kind: "janus.rivals", addr: `rivals:${x.startle.id}:${saying}`, of: [x.startle.id, ...x.readings.map((r) => r.id)], body: x.body });
}
