#!/usr/bin/env node
// janus/native/organs/owed-step.mjs — JANUS'S STEP ON THE LOG FOR WHAT A SAYING LEAVES OPEN. One process; it is given the log's folder and nothing else, and loads no other part.
// It reads khôra's `observation` (the reader's records), penelope's `intent` (what the saying is for) and `said_to_her`, and writes one `janus.owed` for each saying:
//   places   where a saying asks: the doing, and the kāraka of the word that asks; "whether" where it asks and no word holds the place
//   claims   where it tells or requests: the doing, and the places it fills (a claim is left to be taken up or disputed; what else it leaves open is not known here)
//   to_her   the signs that it was said to her
//   takes    WHAT THE SAYING TAKES TO BE THERE, said without being asked or told (the owner, 2026-12-29: she "should be interrogating questions themselves on every turn"). "Who is the king of France?" leaves open who, and takes
//            it that France has a king, now. That was nowhere: the reader read the "the", the tie to France and the present time rightly, and nothing said what follows from them, so every part after it looked for who
//            and none asked whether (found 2026-12-29: the library gave a king out of a play, the web gave the president). One for each thing that is neither asked for nor newly brought in:
//              tied       with no article: what a question turns on, said to be something's ("король Франции"); weaker than definite
//              definite   the reader marks it definite ("the king")        possessed   something is said to have it ("my brother", "France's king")        named   it is called by a name
//            with what it is tied to (`of`: the places hung on it as its own), and the time the saying speaks of (`when`: the reader's tense on the doing, null where it marks none).
//              done       a doing that a question asks something ABOUT, and so takes to have happened: "Why did Canada invade Brazil?" takes it that Canada invaded Brazil (`of`: who and what stand in it, the asking word left out)
//              counted    a thing told by its place in a row ("his second prize") takes it that there are that many: the reader marks the word that counts (NumType=Ord)
//            NOT taken: what is brought in as new ("a king"), and the asking word. Whether a thing taken to be there IS there is not said here: it is a question in its own right, for whoever can meet it.
//   stage    WHERE THE SAYING STANDS, WITH NO CONTEXT AT ALL (the owner, 2026-12-29: "a question even without context has a stage. It is being asked by an asker to a chatbot on a date and time"): who said it, to
//            her, when it arrived (the saying's own record of it, written once as it was heard), the device's locale, and whether it is of an earlier talk. Copied from the saying, never taken from a clock here.
//            A thing taken to be there in the present is taken to be there THEN (`as_of`): "now" is the day it was asked. Recalled later, a saying keeps its own day: "we don't time travel when a past session we recall it".
// No word is in the entry: a doing and an asking word are named by their place. No list of words of any language is used.
//   node native/organs/owed-step.mjs <logdir>   env: PHAROS_LIB
// WHAT IS NOT KNOWN HERE (said on the entry): which empty place of a telling somebody expects to be filled (it needs counting; panini.owed is not in the saying's flow yet).
import { known, waiting } from "./link-step.mjs"; import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
export const WRITER = "janus", KIND = "janus.owed", CELL = "DEF·Ground", GAPS = Object.freeze(["expected_places_of_a_telling_unread", "whether_what_is_taken_is_there_unasked", "how_many_there_are_uncounted", "taken_without_a_mark_of_definiteness_unread"]);
const feat = (x, n) => x?.feats?.find((f) => f.name === n)?.value ?? null;
/** a feature that may hold several values at once ("Int,Rel": the German "wer" asks and relates) */
const has = (x, n, v) => String(feat(x, n) ?? "").split(",").includes(v);
export function leftOpen({ records, intent, toHer }) {
  const places = [], claims = [], takes = [];
  (records ?? []).forEach((rec, record) => {
    const nodes = new Map((rec.meaning?.nodes ?? []).map((n) => [n.key, n])), arcs = rec.meaning?.arcs ?? [], root = arcs.find((a) => !a.from)?.to; if (!root) return;
    const roleOf = (k) => arcs.find((a) => a.from && a.to === k)?.panini ?? null;
    // what is taken to be there: read off the reader's own marks (Definite, a possessor hung on it, a name's class), never a word
    const marks = rec.meaning?.markers ?? [], on = (k) => marks.filter((m) => m.attachedTo === k), when = feat(nodes.get(root), "Tense") ?? on(root).map((m) => feat(m, "Tense")).find(Boolean) ?? null, own = (k) => arcs.filter((a) => a.from === k && String(a.rel ?? "").split(":")[0] === "nmod").map((a) => a.to);
    // AN ASKING WORD, as the reader says it, in either of its two ways (found by reading eight languages, 2026-12-30: only the first was looked for, and only as the one value): the word's own mark (PronType Int, or Rel; a word may
    // carry both), or the reader's having told its role from the language's table of question words (`karakaVia` "wh-gloss:…": "warum", "почему")
    const told = new Set(arcs.filter((a) => String(a.karakaVia ?? "").startsWith("wh-gloss:")).map((a) => a.to)), asksInt = (k) => has(nodes.get(k), "PronType", "Int") || told.has(k), asks = (k) => asksInt(k) || has(nodes.get(k), "PronType", "Rel"), CORE = new Set(["kartṛ", "karman", "sampradāna"]);
    // a doing that is asked ABOUT: there is an asking word, it is not the doing itself, and the doing is a doing (the reader's class of it), not what a thing is said to be
    // IN A SAYING THAT ASKS, A JOINING WORD THAT JOINS ITS CLAUSE TO NOTHING IS WHAT ASKS (found in the reader's rows, 2026-12-30: "Perché …?", "Почему …?" and "Que nome …?" come as joining words hung on the root, with no
    // mark of asking). A joining word ties a clause to another; on the root there is no other. That it is an asking is Penelope's to say (`intent`), which the reader cannot know; so this is read here, by shape, with no word
    const joiner = intent === "asks" ? marks.find((m) => m.attachedTo === root && String(m.rel ?? "").split(":")[0] === "mark") ?? null : null;
    if (intent === "asks" && nodes.get(root)?.upos === "VERB" && ([...nodes.keys()].some((k) => k !== root && asks(k)) || joiner)) takes.push({ record, at: root, by: "done", of: arcs.filter((a) => a.from === root && CORE.has(a.karaka ?? a.panini) && !asks(a.to)).map((a) => a.to), when });
    for (const n of nodes.values()) if (!asks(n.key) && (on(n.key).some((m) => feat(m, "NumType") === "Ord") || arcs.some((a) => a.from === n.key && feat(nodes.get(a.to), "NumType") === "Ord"))) takes.push({ record, at: n.key, by: "counted", of: [], when });
    for (const n of nodes.values()) { if (asks(n.key)) continue; const def = on(n.key).some((m) => feat(m, "Definite") === "Def"), indef = on(n.key).some((m) => feat(m, "Definite") === "Ind"),
        // HAD BY SOMEBODY, however the language says it (found by reading eight languages, 2026-12-30: only English's way was looked for, and "my sister" was missed in all the others): a possessor hung on it, a word marked
        // as possessing that stands on it as a marker ("mi hermana", "ma sœur", "meine Schwester", "моя сестра"), or the thing's own ending saying whose it is (Turkish "kardeşim": the reader's [psor] features)
        had = arcs.some((a) => a.from === n.key && (a.rel === "nmod:poss" || feat(nodes.get(a.to), "Poss") === "Yes" || (String(a.rel ?? "").split(":")[0] === "nmod" && has(nodes.get(a.to), "PronType", "Prs")))) /* "o cachorro dela": a personal word hung on it as its own */ || on(n.key).some((m) => feat(m, "Poss") === "Yes" || (m.upos === "DET" && has(m, "PronType", "Prs"))) /* a personal word standing on it as a determiner can only say whose it is ("minha irmã", where the reader gives no Poss) */ || (n.feats ?? []).some((f) => String(f.name).endsWith("[psor]")),
        // TIED, WITH NO ARTICLE TO SAY SO: in a question, the thing the question turns on (its root, where that is no doing) that is said to be something's ("король Франции", "Fransa'nın kralı", "法国的国王") is taken to be there as
        // "the king of France" is, unless the reader marks it as newly brought in. Weaker than an article, and said to be: `by` "tied"
        tied = intent === "asks" && n.upos === "NOUN" && !indef && own(n.key).length > 0 && (n.key === root || (asksInt(root) && arcs.some((a) => a.from === root && a.to === n.key && String(a.rel ?? "").split(":")[0] === "nsubj"))) /* or the subject, where the asking word is what is said of it ("X's king is who?") */,
        by = def ? "definite" : had ? "possessed" : tied ? "tied" : n.upos === "PROPN" ? "named" : null; if (by) takes.push({ record, at: n.key, by, of: own(n.key), when }); }
    if (intent === "asks") {
      // an asking word: marked as one, or marked relative and hanging straight on the doing (the reader gives the asking word either way)
      const asking = [...nodes.values()].filter((n) => asksInt(n.key) || (has(n, "PronType", "Rel") && (n.key === root || arcs.some((a) => a.from === root && a.to === n.key))));
      if (asking.length) for (const n of asking) places.push({ record, doing: root, place: roleOf(n.key) ?? "kriyā", at: n.key });
      else if (joiner) places.push({ record, doing: root, place: joiner.karaka ?? "asked", at: joiner.key ?? null }); // which place it asks for the reader did not say: "asked"
      else places.push({ record, doing: root, place: "whether" });
    } else claims.push({ record, doing: root, filled: [...new Set(arcs.filter((a) => a.from === root && a.karaka).map((a) => a.karaka))] });
  });
  return { intent: intent ?? null, places, claims, takes, to_her: toHer ?? null };
}
/** where a saying stands: read off the saying's own entry */
export const stageOf = (saying) => ({ asker: saying?.body?.who ?? null, to: "her", at: saying?.body?.clock?.at ?? null, zone: saying?.body?.clock?.zone ?? null, locale: saying?.body?.locale?.tag ?? null, earlier: saying?.body?.earlier === true });
const heard = () => { const obs = new Map(), sayingOf = new Map(), intent = new Map(), toHer = new Map(), said = new Map(), due = new Set(), sayings = new Map(), readOf = new Map(), heldOf = new Map(); let last = null; return { obs, sayingOf, intent, toHer, said, due, take(e) {
  if (e.kind === "instance.saying") { sayings.set(e.id, e); last = e; }
  else if (e.kind === "panini.sentence_read") readOf.set(e.id, e.body.saying);
  else if (e.kind === "held_text") { const of = (e.of ?? []).find((id) => readOf.has(id)); if (of) heldOf.set(e.id, readOf.get(of)); }
  else if (e.kind === "observation" && e.by === "khora") { const saying = sayings.get(heldOf.get(e.body.held)) ?? last; // whose sentence it is, by what it rests on; the last saying before it only where it rests on none
    if (!saying || e.body.source !== `asker:${saying.body.who}`) return; obs.set(e.id, e); sayingOf.set(e.id, saying); due.add(e.id); }
  else if (e.kind === "intent" && e.by === "penelope") { intent.set(e.body.observation, e); if (obs.has(e.body.observation)) due.add(e.body.observation); }
  else if (e.kind === "said_to_her") { toHer.set(e.body.observation, e); if (obs.has(e.body.observation)) due.add(e.body.observation); }
  else if (e.by === WRITER && e.kind === KIND) said.set(e.addr, e); } }; };
/** says it of each saying that something new was said about; the others are not gone through */
export function sayOwed({ P, dir }) {
  const h = P.open("reading", { dir, writer: WRITER }), out = [];
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const K = known(P, h, heard);
  for (const id of waiting(K.due)) { const e = K.obs.get(id), saying = K.sayingOf.get(id);
    const intent = K.intent.get(id)?.body.intent ?? e.body.act?.replace("question", "asks") ?? null, toHer = K.toHer.get(id)?.body.signs ?? null;
    const stage = stageOf(saying), open = leftOpen({ records: e.body.records, intent, toHer }), body = { saying: saying.id, observation: e.id, source: e.body.source, stage, ...open, takes: open.takes.map((t) => (t.when === "Pres" && stage.at ? { ...t, as_of: stage.at } : t)), gaps: [...GAPS] }, addr = `owed:${e.id}`, prior = K.said.get(addr);
    if (prior && P.canonical(prior.body) === P.canonical(body)) continue;
    P.weave(h, { cell: CELL, kind: KIND, addr, body, of: prior ? [e.id, prior.id] : [e.id] }); out.push({ saying: saying.id, places: body.places.length, claims: body.claims.length, takes: body.takes.length });
  }
  return out;
}
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !lib) { console.error("refused: node native/organs/owed-step.mjs <logdir>, with PHAROS_LIB set"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); console.log(JSON.stringify({ janus: "owed", wrote: sayOwed({ P, dir: path.resolve(dir) }).length })); }
