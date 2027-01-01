#!/usr/bin/env node
// janus/native/organs/saying-step.mjs — JANUS'S STEP ON THE LOG FOR A SAYING (owner, 2026-12-25: "repos should never call each other and all just write to an instances
// shared pharos"). One process; it is handed the log's folder and which saying to fold, and nothing of any other part. What khôra perceived and what Penelope believes
// reach it as their entries on that log; what it finds leaves it as its own.
//   open       the instruments for the instance's language are made ready (the engine for sums, the table of what a connective can mean) and what
//              is missing is written: `janus.instruments { language, gaps }`, once for each change
//   segment    every observation not yet cut is cut into claims (clauses.mjs); beside each clause its reading with words is written, `janus.worded { clause, key, meaning }`,
//              so whoever holds beliefs reads a clause off the log and needs no code of janus's to join it to its words
//   answer     what was asked is answered from what was said (follows.mjs). Where working a sum needs what the dictionary says of a word, janus writes one ask for all the words
//              it lacks, `janus.to_sense { saying, record, language, words }`, and stops with nothing written from them; the reader, whose dictionary it is, answers with
//              `panini.senses { ask, language, senses }`; the instance starts this stage again and it goes on from the log, until every word it looks up is there
//   rivals     where khôra was startled by a change of language and the reader read the sentence under each language (`reading`), what follows under each: `janus.rivals`
//              (rivals.mjs). Which reading to take is not settled here
//   signal     where the reader's own price for each word (`panini.word_weights`) makes the saying dearer as words than as noise, or it holds no word at all, what else is in it: `janus.signal { saying, source, looked,
//              noise, words: { language, save }, letters, guesses }` (signal.mjs), every guess with the bits it saves. How letters run in each language is asked of the reader once for a log
//              (`janus.to_letters` → `panini.letters`). Ordinary talk writes nothing. Which guess to take is not settled here
//   links      the reader's link data on the log (`panini.link_data`, by writer panini) is folded into janus's karaka, binding and identity entries (link-gate.mjs)
//   empty      for every reading on the log that panini has said what its doings usually have (`panini.owed`, `panini.missed`), the slots that hold nothing, how surprising
//              that is and the chance the reader missed something there: `janus.empty` (empty-step.mjs). No kind and no verdict
//   left-open  for each saying, where it asks (the doing, and the place of the word that asks) and what each telling fills: `janus.owed` (owed-step.mjs)
//   nobody     for each read of a talk that panini has weighed (`panini.given_owed`, `panini.word_links`), each word that could point back with the weight on nobody and how
//              surprising it is that such a word was used if nobody was given: `janus.nobody_given` (nobody-given-step.mjs). No line is drawn
//   node native/organs/saying-step.mjs <logdir> <stage> <saying>     one stage, once
//   node native/organs/saying-step.mjs --stay                        one stage for every line `{ "dir", "stage", "saying" }` on stdin; answers `{ "done": true }` or
//                                                                    `{ "refused": true, "why" }`. The line names what to fold and carries no hand-off.
// Run again on the same log a stage adds nothing.
// env: PHAROS_LIB (the log library's module; no default). The reader's three tables for cutting clauses are read off the log (`panini.table`, clauses.mjs). KHORA_PRIORS_DIR and HYPERLEXICON_BIN only
// for a language with no received table of connectives; JANUS_KEEP (a folder) keeps a derived one. MATH_DOOR, or ELINOR_PYTHON with ELINOR_PY_MODULES, for a second engine.
// No dictionary and no reader of one is handed in: what a word means reaches janus as the reader's answer on the log, and each such use of the dictionary stands there.
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import readline from "node:readline"; import { spawn } from "node:child_process"; import { createRequire } from "node:module"; import { createHash } from "node:crypto"; import { fileURLToPath, pathToFileURL } from "node:url";
import { segment, openJanus, tablesOff } from "./clauses.mjs"; import { answer } from "./follows.mjs"; import { firstText, firstLaid } from "./first-laid.mjs"; import { mathjsInstrument, doorInstrument } from "./instruments.mjs"; import { cueTable, flow as reasoningFlow, trailsFromCredits } from "./reasoning-flow.js"; import { worded } from "./aliases.mjs"; import { supposedOf, SUPPOSED, SUPPOSED_CELL } from "./supposed.mjs";
const HERE = path.dirname(fileURLToPath(import.meta.url)), own = (...p) => path.join(HERE, "..", ...p), LOG = "khora";
export const KINDS = Object.freeze({ "janus.worded": "SIG·Figure", "janus.instruments": "INS·Ground", "janus.to_sense": "DEF·Ground", "janus.to_letters": "DEF·Ground", "janus.signal": "EVA·Figure", "reason-paths": "SYN·Figure", "reason-slot": "SEG·Ground", [SUPPOSED]: SUPPOSED_CELL });
const REASON_STATUS = Object.freeze({ openSlot: Object.freeze({ cell: "SIG·Ground", op: "SIG", grain: "Ground" }) });
const lib = () => { if (!process.env.PHAROS_LIB) throw new Error("set PHAROS_LIB to the log library's module: janus holds no log library of its own"); return import(process.env.PHAROS_LIB.startsWith("file:") ? process.env.PHAROS_LIB : pathToFileURL(path.resolve(process.env.PHAROS_LIB)).href); };
const declare = (P, h) => { for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } }); };
const reportOf = (cues) => { if (!cues?.attitudes) return null; const s = new Set(); for (const [w, senses] of cues.attitudes) if ((senses ?? []).includes("report")) s.add(String(w).toLowerCase()); return s; };

// THE INSTRUMENTS, made once for each language in this process (they hold no saying: an engine, a table). What is missing is a gap, said in order.
const made = new Map(), grounds = new Map() /* the folder of a saying's log → the first thing laid as it is read there */; let theFirst = null; /* what the log library names as the first thing, asked once */
async function instruments(language) {
  if (made.has(language)) return made.get(language);
  const gaps = [], cuesAt = own("data", `reasoning-cues-${language}.json`), defined = own("data", "reasoning-cues-by-definition.json"), read = fs.existsSync(cuesAt) ? JSON.parse(fs.readFileSync(cuesAt, "utf8")) : null;
  // every other language by the dictionary's own definitions of its words (made by Panini's scripts/build-cues-by-definition.mjs): derived, and said to be
  const byDefinition = !read && fs.existsSync(defined) ? JSON.parse(fs.readFileSync(defined, "utf8")).languages[language] ?? null : null, received = cueTable(read ?? (byDefinition ? { schema: "ReasoningCues@1", language, standing: "derived", ...byDefinition } : null));
  if (byDefinition) gaps.push(`what a connective can mean in ${language} is read off the dictionary's definitions, not received: a word it gives more than one sense is left unread`);
  // A LANGUAGE WITH NO RECEIVED TABLE: what its connectives can mean is DERIVED from the dictionary's translation links by cue-transfer.mjs (seeded, so the same store gives the
  // same table), from the function words of that language's grammar file. Kept where JANUS_KEEP names, by the store's head; never the English table applied to it.
  const derive = async () => {
    const bin = process.env.HYPERLEXICON_BIN ?? "", gf = path.join(process.env.KHORA_PRIORS_DIR ?? "", `ud-grammar-${language}.json.gz`), engAt = own("data", "reasoning-cues-eng.json");
    if (!fs.existsSync(path.join(bin, "manifest.json")) || !fs.existsSync(gf) || !fs.existsSync(engAt)) return { why: "no dictionary store, grammar file or source table in reach" };
    const { openHyperlexiconBin } = await import("./hyperlexicon/bin.mjs"), { transferCues } = await import("./cue-transfer.mjs"), store = openHyperlexiconBin(bin), G = JSON.parse(zlib.gunzipSync(fs.readFileSync(gf)));
    const target = String(G.file ?? "").split("_")[0] || language, keep = process.env.JANUS_KEEP ? path.join(process.env.JANUS_KEEP, `reasoning-cues-${language}-${String(store.head ?? "nohead").slice(0, 12)}.json`) : null;
    if (keep && fs.existsSync(keep)) return { table: JSON.parse(fs.readFileSync(keep, "utf8")) };
    const eng = JSON.parse(fs.readFileSync(engAt, "utf8")), candidates = {}, CLASS = { SCONJ: "connectives", CCONJ: "coordinators", AUX: "modals" };
    for (const k of Object.keys(G.forms ?? {})) { const [upos, lemma] = k.split("|"); if (CLASS[upos] && lemma) candidates[lemma.toLowerCase()] = CLASS[upos]; }
    const nullPool = Object.values(eng).filter((v) => v && typeof v === "object" && !Array.isArray(v)).flatMap((o) => Object.keys(o)).filter((w) => w.length > 2);
    const r = transferCues({ store, source: eng, target, candidates, nullPool, head: store.head ?? null }); if (!r.table) return { why: r.gap ?? "nothing derived" };
    if (keep) { fs.mkdirSync(path.dirname(keep), { recursive: true }); fs.writeFileSync(keep, JSON.stringify(r.table)); } return { table: r.table };
  };
  let cues = received; if (!cues) { let d; try { d = await derive(); } catch (e) { d = { why: String(e?.message ?? e).slice(0, 120) }; }
    if (d.table) { cues = cueTable(d.table); gaps.push(`what a connective can mean in ${language} is derived from the dictionary's translation links, not received: a word the dictionary gives more than one sense is left unread`); }
    else gaps.push(`no table of what a connective can mean for ${language} (${d.why}): a condition ("if") is not read`); }
  // every maths engine at hand is tried on each sum; where two work it, they must agree (reckon.mjs)
  const engines = []; try { engines.push(mathjsInstrument(createRequire(import.meta.url)(own("vendor/mathjs/math.js")))); } catch { gaps.push("math.js was not found in janus: it works no sums"); }
  let door = process.env.MATH_DOOR ?? null;
  if (!door && process.env.ELINOR_PYTHON && process.env.ELINOR_PY_MODULES) { try { const child = spawn(process.env.ELINOR_PYTHON, [own("instruments/python-door.py"), "--modules", process.env.ELINOR_PY_MODULES], { stdio: ["ignore", "pipe", "pipe"] }); process.on("exit", () => child.kill());
      door = await new Promise((yes, no) => { let out = "", err = ""; child.stdout.on("data", (d) => { out += d; if (out.includes("\n")) { try { yes(`http://127.0.0.1:${JSON.parse(out.split("\n")[0]).port}`); } catch (e) { no(e); } } }); child.stderr.on("data", (d) => (err += d)); child.on("exit", () => no(new Error(err.trim().split("\n").at(-1) || "it stopped"))); child.on("error", no); });
    } catch (e) { gaps.push(`the Python maths door did not start: ${String(e?.message ?? e).slice(0, 160)}`); } }
  if (door) { try { engines.push(await doorInstrument(door)); } catch (e) { gaps.push(`the Python maths door at ${door} did not answer: ${String(e?.message ?? e).slice(0, 120)}`); } }
  else if (!gaps.some((g) => g.includes("Python"))) gaps.push("no Python maths tool was handed in (ELINOR_PYTHON and ELINOR_PY_MODULES, or MATH_DOOR): sums are worked by math.js alone");
  const I = { gaps, cues, engines }; made.set(language, I); return I;
}

/** what janus's instruments cannot do, on the log: written when it differs from the newest there */
function noteInstruments(P, h, language, gaps) { const body = { language, gaps }, last = P.entries(h).findLast((e) => e.kind === "janus.instruments"); if (last && P.canonical(last.body) === P.canonical(body)) return;
  declare(P, h); P.weave(h, { cell: KINDS["janus.instruments"], kind: "janus.instruments", addr: `instruments:${language}`, body, ...(last ? { of: [last.id] } : {}) }); }

/** the language the instance talks in, off its newest record on the log; of a saying, off its own entry */
const languageOf = (P, h, saying = null) => { const all = P.entries(h), s = saying ? all.find((e) => e.id === saying) : null; return s?.body.language ?? (s ? all.findLast((e) => e.kind === "panini.language" && e.body.saying === saying)?.body.language : null) ?? all.findLast((e) => e.kind === "instance.record")?.body.language ?? "eng"; };

/** beside every split clause that has none: its reading with words, as a reader gets it (aliases.mjs worded). Also for clauses cut before this step existed. */
export function wordClauses(P, h) {
  const all = P.entries(h), have = new Set(all.filter((e) => e.kind === "janus.worded").map((e) => e.body.clause)), bare = all.filter((e) => e.kind === "clause" && e.body.split && !have.has(e.id)); if (!bare.length) return 0;
  declare(P, h); const want = new Set(bare.map((e) => e.id));
  for (const e of worded(all)) if (want.has(e.id)) P.weave(h, { cell: KINDS["janus.worded"], kind: "janus.worded", addr: `worded:${e.addr}`, of: [e.id], body: { clause: e.id, key: e.body.key, meaning: e.body.meaning } });
  return bare.length;
}

// WHAT THE DICTIONARY SAYS OF A WORD, off the log: the reader's answers (`panini.senses`) to janus's own asks under the instance's newest record, so a dictionary of another
// start is never mixed in. A word not there yet is noted and read as nothing said of it for the moment; known() then throws, and whoever was working with it writes nothing.
const heardOf = new Map(); // log, record and language → { taken: the answers taken in, words: Map(word → senses) }
function sensesOff(P, h, language) {
  const all = P.entries(h), record = all.findLast((e) => e.kind === "instance.record")?.id ?? null, k = `${h.dir}|${record}|${language}`; if (!heardOf.has(k)) heardOf.set(k, { taken: new Set(), words: new Map(), kinds: new Map() });
  const { taken, words, kinds } = heardOf.get(k), asks = new Set(all.filter((e) => e.kind === "janus.to_sense" && e.body.record === record && e.body.language === language).map((e) => e.id)), lacking = new Set(), unkinded = new Set(); let refused = null;
  for (const e of all) { if (e.kind !== "panini.senses" || (e.by ?? e.writer) !== "panini" || !asks.has(e.body.ask)) continue; if (e.body.refused) { refused = e.body.refused; continue; } if (taken.has(e.id)) continue;
    const b = P.getBlob(h, e.body.senses); if (!b) throw new Error("what the dictionary said is not in the log"); for (const [w, s] of Object.entries(JSON.parse(b.toString("utf8")))) words.set(w, s); if (e.body.kinds) { const k_ = P.getBlob(h, e.body.kinds); if (!k_) throw new Error("what the dictionary said is not in the log"); for (const [w, s] of Object.entries(JSON.parse(k_.toString("utf8")))) kinds.set(w, s); } taken.add(e.id); }
  if (refused) return { refused };
  const answers = { get: (w) => { if (words.has(w)) return words.get(w); lacking.add(w); return []; }, kinds: (w) => { if (kinds.has(w)) return kinds.get(w); unkinded.add(w); return []; } }; // the answers on the log, and a note of each word that is not among them
  const known = () => { if (lacking.size || unkinded.size) throw Object.assign(new Error("waiting for the dictionary's answer on the log"), { pending: true }); };
  return { answers, known, lacking, unkinded, record };
}

/** reason: for each sentence of the saying, the composed path of least surprise (`reason-paths`, SYN·Figure) and each cue it left tied, with its candidate readings
 *  (`reason-slot`, SEG·Ground), from the reader's own records and the competency Penelope's credits and standings put on the log. Re-run adds nothing. */
function reasonStage(P, h, saying, I, language) {
  const all = P.entries(h), reads = all.filter((e) => e.kind === "panini.sentence_read" && e.body.saying === saying).sort((a, b) => a.body.n - b.body.n);
  if (!reads.length) return;
  declare(P, h);
  // only a credit somebody else settled counts (`settled_by`): what Penelope called with no further word from anyone is her own guess, and would teach her that she was right.
  // A shape is admitted by its newest standing: one that no longer beats chance is let go.
  const credits = all.filter((e) => e.kind === "reason-credit" && e.body.settled_by).map((e) => e.body), admitted = new Set();
  for (const e of all) if (e.kind === "reason-standing") { const k = `${e.body.route}|${e.body.head}`; if (e.body.status?.cell === "EVA·Pattern" && e.body.settled) admitted.add(k); else admitted.delete(k); }
  const trails = trailsFromCredits(credits), have = new Set(all.filter((e) => e.kind === "reason-paths" || e.kind === SUPPOSED).map((e) => e.addr));
  for (const read of reads) {
    const bytes = P.getBlob(h, read.body.records); if (!bytes) continue;
    const records = JSON.parse(bytes.toString("utf8"));
    records.forEach((rec, i) => {
      const statement = `${saying}#s${read.body.n}.${i}`, addr = `reason-paths:${statement}`, sup = have.has(`supposed:${statement}`) ? null : supposedOf(rec, I.cues); // what it takes as given, and whether that takes something away (supposed.mjs)
      if (sup) P.weave(h, { cell: SUPPOSED_CELL, kind: SUPPOSED, addr: `supposed:${statement}`, of: [read.id], body: { saying, n: read.body.n, record: i, statement, language, ...sup } });
      if (have.has(addr)) return;
      const f = reasoningFlow(rec, { cues: I.cues, trails, admit: (shape) => admitted.has(shape) });
      if (!f.least || !(f.readings ?? []).length) return;
      const path = P.weave(h, { cell: KINDS["reason-paths"], kind: "reason-paths", addr, of: [read.id], body: {
        saying, n: read.body.n, record: i, statement, language, status: f.least.status, surprise: f.least.surprise, margin: f.margin ?? null, ties: f.ties, show: f.least.show,
        readings: (f.least.readings ?? []).map((r) => ({ id: r.id, kind: r.kind, row: r.row, organ: r.organ, shape: r.shape, consumes: r.consumes, holes: r.holes })),
        tied: (f.tied ?? []).map((c) => ({ cue: c.cue, kind: c.kind })), unclaimed: (f.unclaimed ?? []).map((u) => ({ kind: u.kind, status: u.status })) } });
      const seen = new Set();
      for (const c of f.tied ?? []) {
        const cands = (f.readings ?? []).filter((r) => r.consumes.includes(c.cue)), key = cands.map((r) => r.id).sort().join(" ");
        if (seen.has(key)) continue; seen.add(key);
        P.weave(h, { cell: KINDS["reason-slot"], kind: "reason-slot", addr: `reason-slot:${statement}:${c.cue}`, of: [path.id], body: {
          saying, n: read.body.n, record: i, statement, cue: c.cue, cueKind: c.kind, question: "which reading of this cue", slot: `${statement}#${c.cue}`, cursor: statement, giver: "janus reasoning-flow.js",
          candidates: [...cands.map((r) => ({ value: r.kind, via: r.id, features: { shape: r.shape } })), { value: "idle", via: null, features: { cueKind: c.kind } }], status: REASON_STATUS.openSlot } });
      }
    });
  }
}

/** signal: a saying that is no language's words is held up to what else it may be (signal.mjs). The letters are asked for only where there are letters to read */
async function signalStage(P, h, saying) {
  const all = P.entries(h), s = all.find((e) => e.id === saying), w = all.find((e) => e.kind === "panini.word_weights" && e.body.saying === saying); if (!s || !w || all.some((e) => e.kind === "janus.signal" && e.body.saying === saying)) return;
  const text = s.body.text, S = await import("./signal.mjs"), weights = JSON.parse(P.getBlob(h, w.body.weights).toString("utf8")), words = S.wordsSave(text, weights), ordinary = !!words.language && words.save >= 0, odd = S.odd(text, weights); // words cheap enough as words may still be a text in other signs (written.mjs): that is looked for then, and no key is hunted
  if (ordinary && !odd) { const go = S.series(text); if (!go) return; // ordinary words, with a series set in them
    declare(P, h); P.weave(h, { cell: KINDS["janus.signal"], kind: "janus.signal", addr: `signal:${saying}`, of: [saying, w.id], body: { saying, source: s.body.source, words: { language: words.language, save: +words.save.toFixed(1) }, series: go, guesses: [] } }); return; }
  let know = null, given = null;
  if (words.language || odd) { const sold = (typeof P.mode === "function" ? P.mode() : process.env.PHAROS_MODE) === "commercial", done = all.filter((e) => e.kind === "panini.letters" && !(sold && e.body.noncommercial?.length)); // in commercial mode, letters counted from what is non-commercial are as if never given
    const here = (e) => [e.body.bits, e.body.words].every((x) => !x || P.getBlob(h, x)); // what the reader made can be gone from where it was kept: it is asked for again, once, and made again
    given = done.findLast((e) => e.body.tables && here(e)) ?? done.find((e) => all.some((a) => a.id === e.body.ask && a.body.saying === saying)) ?? null;
    const answers = all.findLast((e) => e.kind === "step.stages" && e.body.part === "reader")?.body.stages.some((x) => x.answers?.["janus.to_letters"]); // a reader that does not say it answers this is not asked: nothing waits for ever
    if (!given && answers) { declare(P, h); P.weave(h, { cell: KINDS["janus.to_letters"], kind: "janus.to_letters", addr: `to_letters:${saying}`, of: [saying], body: { saying } }); return; }
    if (given?.body.tables && here(given)) know = S.tablesOf({ tables: given.body.tables, bits: zlib.gunzipSync(P.getBlob(h, given.body.bits)), words: given.body.words ? JSON.parse(zlib.gunzipSync(P.getBlob(h, given.body.words)).toString("utf8")) : null }); }
  const r = S.look(text, know, { hunt: !ordinary }); if (ordinary && !r.guesses.some((g) => g.redo?.written && g.save > words.save)) return; /* nothing in it but its words */ if (!words.language && !(r.guesses[0]?.save > 0)) return; // no word, and nothing in it either: a lone figure or mark is left to whoever reads those
  declare(P, h); P.weave(h, { cell: KINDS["janus.signal"], kind: "janus.signal", addr: `signal:${saying}`, of: [saying, w.id, ...(given ? [given.id] : [])], body: { saying, source: s.body.source, looked: r.looked, noise: r.noise, seed: r.seed, words: { language: words.language, save: +words.save.toFixed(1) }, letters: know?.length ?? 0, guesses: r.guesses.slice(0, 12) } });
}

/** fold({ dir, stage, saying }): one stage on the log at `dir` */
export async function fold({ dir, stage, saying = null }) {
  if (!dir) throw new Error("no log folder named"); dir = path.resolve(dir); const P = await lib();
  if (stage === "open") { const h = openJanus(dir, LOG), language = languageOf(P, h); noteInstruments(P, h, language, (await instruments(language)).gaps);
    wordClauses(P, h); return; } // a talk begun before this step existed: its clauses get their reading with words now
  if (stage === "segment") { const h = openJanus(dir, LOG), language = languageOf(P, h, saying), I = await instruments(language), report = reportOf(I.cues);
    tablesOff(P, h); segment(h, { reportFor: (lang) => (lang === language ? report : null) }); wordClauses(P, h); return; }
  if (stage === "reason") { const h = openJanus(dir, LOG), language = languageOf(P, h, saying), I = await instruments(language); reasonStage(P, h, saying, I, language); return; }
  if (stage === "answer" || stage === "rivals") { // `rivals`: what follows under each other reading of a startling passage (rivals.mjs), by the same instruments and dictionary
    const h = openJanus(dir, LOG), language = languageOf(P, h, saying), I = await instruments(language), D = sensesOff(P, h, language); tablesOff(P, h);
    if (D.refused) noteInstruments(P, h, language, [...I.gaps, D.refused]); // with no dictionary no sum is worked, and the reply carries why
    // the English side of the dictionary too: what an idiom of another language is translated by (clock.mjs)
    const E = language === "eng" ? D : sensesOff(P, h, "eng"), more = new Map([[language, D], ["eng", E]]), known = D.known ? () => { for (const X of more.values()) X.known?.(); } : null;
    // a talk may be told in one language and asked about in another: that language's words are asked of the dictionary too (nameless.mjs)
    const answersIn = (l) => { if (!more.has(l)) more.set(l, sensesOff(P, h, l)); return more.get(l).answers ?? null; };
    const run = stage === "answer" ? answer : (await import("./rivals.mjs")).reasonRivals;
    // THE GROUND: the first thing laid, as the reader read it on this instance's log (first-laid.mjs). Found once while this process lives; looked for again at each saying until it is there (a read of it by a
    // newer reader is taken up when this step is next started). Its clauses are formed with the table of connectives of the language it is read in, which need not be the one now spoken.
    let first = null; if (stage === "answer") { const at = path.resolve(dir); if (!grounds.has(at)) { const L = firstLaid(P, dir, await (theFirst ??= firstText(process.env.PHAROS_LIB))); if (L.clauses) grounds.set(at, L); else first = L; } const L = grounds.get(at); if (L) first = { ...L, cues: L.language && L.language !== language ? (await instruments(L.language)).cues : I.cues }; }
    try { await run(openJanus(dir, LOG), { P, saying, engines: I.engines, answers: D.answers ?? null, english: E.answers ?? null, known, cues: I.cues, language, answersIn, ...(first ? { first } : {}) }); }
    catch (e) { if (!e?.pending) throw e; declare(P, h);
      for (const [lang, X] of more) { const words = [...X.lacking ?? []].sort(), kinds = [...X.unkinded ?? []].sort(); if (!words.length && !kinds.length) continue;
        P.weave(h, { cell: KINDS["janus.to_sense"], kind: "janus.to_sense", addr: `to_sense:${saying}:${createHash("sha256").update(JSON.stringify(kinds.length ? [lang, words, kinds] : [lang, words])).digest("hex").slice(0, 32)}`, of: [saying, X.record].filter(Boolean), body: { saying, record: X.record, language: lang, words, ...(kinds.length ? { kinds } : {}) } }); } }
    return;
  }
  if (stage === "develop") { // every work on the log: its doings tied by referent (link-step.mjs), then what is open in it is generated towards (void-step.mjs)
    (await import("./link-step.mjs")).relateDoings({ P, dir });
    const all = P.entries(P.open("reading", { dir, writer: "janus" })), reads = new Set(all.filter((e) => e.kind === "panini.sentence_read" && e.body.saying === saying).map((e) => e.id)), held = new Set(all.filter((e) => e.kind === "held_text" && (e.of ?? []).some((id) => reads.has(id))).map((e) => e.id));
    (await import("./void-step.mjs")).sayVoids({ P, dir, only: new Set(all.filter((e) => e.kind === "observation" && held.has(e.body.held)).map((e) => e.body.doc)) }); return; }
  if (stage === "signal") { await signalStage(P, openJanus(dir, LOG), saying); return; }
  if (stage === "links") { const { foldLinks } = await import("./link-fold.mjs"); foldLinks({ P, dir }); return; } // `dir` here is the folder the reader's own front door writes its read to (the instance's log)
  if (stage === "empty") { const { sayEmpty } = await import("./empty-step.mjs"); sayEmpty({ P, dir }); return; } // which slots of a doing hold nothing, how surprising that is and the chance the reader missed it: janus.empty, from khôra's observation and panini.owed, panini.missed
  if (stage === "left-open") { const { sayOwed } = await import("./owed-step.mjs"); sayOwed({ P, dir }); return; } // where each saying asks and what each telling fills: janus.owed, from khôra's observation and Penelope's intent
  if (stage === "nobody") { const { sayNobodyGiven } = await import("./nobody-given-step.mjs"); sayNobodyGiven({ P, dir }); return; } // a word that asks for somebody nobody gave: janus.nobody_given, from panini.given_owed and panini.word_links
  throw new Error(`janus has no stage "${stage}"`);
}

// JANUS'S STAGES AND WHAT EACH NEEDS, janus's own to say (`--watch <logdir> [<front folder>]`: each is taken up whenever the log holds what it needs, and nobody tells janus;
// pharos lib/tend.mjs reads the marks). `answer` asks the reader what words mean and is not done until a run of it asks nothing new.
export const STAGES = Object.freeze([
  { stage: "open", needs: [] },
  { stage: "segment", needs: ["janus.open", "khora.perceive", "penelope.notes"] },
  { stage: "reason", needs: ["reader.read"], optional: "the open readings of a statement are not written:" },
  { stage: "answer", needs: ["janus.segment", "penelope.took-back", "penelope.earlier"], waits: ["janus.to_sense"] },
  { stage: "rivals", needs: ["janus.answer", "reader.rivals"], waits: ["janus.to_sense"], optional: "a change of language is not noticed:" },
  { stage: "signal", needs: ["reader.heard"], waits: ["janus.to_letters"], optional: "a saying that is no language is not looked into:" },
  { stage: "links", needs: ["penelope.say"], front: true },
  { stage: "develop", needs: ["janus.segment", "penelope.referents"], optional: "what is left open is not generated towards:" }, // void-step.mjs
  { stage: "empty", needs: ["reader.owed"], optional: "what a doing usually has, and what is missing here, is not written:" },
  { stage: "left-open", needs: ["penelope.notes"], optional: "what a saying leaves open is not written:" },
]);
async function watch() {
  const P = await lib(), { tend } = P;
  let over = false; process.stdin.resume(); process.stdin.on("end", () => { over = true; });
  const dir = path.resolve(process.argv[3]);
  await tend({ P, dir, front: process.argv[4] ? path.resolve(process.argv[4]) : dir, part: "janus", stages: STAGES, answeredBy: { "janus.to_sense": "panini.senses", "janus.to_letters": "panini.letters" }, fold, stop: () => over }); process.exit(0);
}

if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) { // run as a command, by whatever path
  if (process.argv[2] === "--watch") await watch();
  else if (process.argv[2] === "--stay") {
    for await (const line of readline.createInterface({ input: process.stdin })) { if (!line.trim()) continue; let out; try { await fold(JSON.parse(line)); out = { done: true }; } catch (e) { out = { refused: true, why: String(e?.message ?? e).slice(0, 400) }; } process.stdout.write(JSON.stringify(out) + "\n"); }
    process.exit(0); // the instance closed the line: nothing is left to fold
  } else {
    const [dir, stage, saying] = process.argv.slice(2); if (!dir || !stage) { console.error("refused: usage: node native/organs/saying-step.mjs <logdir> <stage> [saying] | --stay"); process.exit(2); }
    try { await fold({ dir, stage, saying: saying ?? null }); console.log(JSON.stringify({ done: true })); process.exit(0); } catch (e) { console.log(JSON.stringify({ refused: true, why: String(e?.message ?? e).slice(0, 400) })); process.exit(2); }
  }
}
