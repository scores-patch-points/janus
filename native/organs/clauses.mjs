// janus/native/organs/clauses.mjs — SEG·Figure: A STAND-IN, kept outside Penelope. From each stored EOT record's MEANING layer only (never surface, words in order, or parser
// rows), every clause is marked off with the part of the meaning that belongs to it. Which marks count comes from UD relation and feature names, never from a word list.
// env: PHAROS_LIB (the log library's module), needed only to open, segment or write a log. The reader's three measured tables are read off the log (tablesOff, below), never from a file of the reader's:
//   support-aux   which auxiliaries only carry tense, needed only when a clause is carried by a helper: missing there, it is a refusal
//   mood-marking  without it a clause with no mood anywhere on it is not asserted, and says that is unmeasured
//   helper-mood   without it a clause carried by a helper with no mood is not asserted, and says that is unmeasured
import { createHash } from "node:crypto";
import { referentIds } from "./referents.mjs";
import { worded, writeClause, keyDigest } from "./aliases.mjs";
import { joinOf, joinsOf } from "./reasoning-flow.js";
const need = (name, how) => { const v = process.env[name]; if (!v) throw new Error(`set ${name}: ${how}`); return v; };
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : new Proxy({}, { get: () => need("PHAROS_LIB", "the file URL of the log library's module") });
// which auxiliaries only carry tense, per language: measured from treebanks, never a word typed here
let support_ = null; const supportAux = () => { if (!support_) throw new Error("the reader's table support-aux is not on this log (panini.table): what only carries tense cannot be told, so nothing is cut"); return support_; };
/** isSupport(language) → (lemma) → does this helper only carry tense there: null while the reader's table is not on the log or has not measured that language */
export const isSupport = (language) => (support_?.[language] ? (w) => !!support_[language].support[String(w).toLowerCase()] : null);
// which languages never write the indicative, measured from their treebanks: there a missing mood says nothing
let UNMARKED = null;
// helpers a language never writes a mood on, counted from its treebanks, each marked a hedge or not by the reader's grammar pack (Panini reading/helper-mood.mjs):
// under one of these the missing mood says nothing, and the grammar's mark decides
let HELPERS = null;
/** tablesFrom({ "support-aux": table, "mood-marking": table, "helper-mood": table }): the three measured tables as the reader wrote them on the log. One that is not given stays as it was. */
export function tablesFrom(t = {}) { if (t["support-aux"]?.languages) support_ = t["support-aux"].languages; if (t["mood-marking"]?.languages) UNMARKED = t["mood-marking"].languages; if (t["helper-mood"]?.languages) HELPERS = t["helper-mood"].languages; }
// THE READER'S THREE MEASURED TABLES (which auxiliaries only carry tense; which languages never write the indicative; which helpers never carry a mood) reach janus as the
// reader's entries on the log (`panini.table { name, sha256, table: blob }`), the newest of each name (the reader writes one again only when it has changed). No path into the reader's checkout is handed in.
const TABLES = ["support-aux", "mood-marking", "helper-mood"], tabled = new Map();
/** tablesOff(P, h) → the names of the three that are not on that log: janus has them, as they stand there, for every clause cut after */
export function tablesOff(P, h) {
  const newest = new Map(); for (const e of P.entries(h)) if (e.kind === "panini.table" && (e.by ?? e.writer) === "panini") newest.set(e.body.name, e);
  const give = {}; for (const [name, e] of newest) { if (tabled.get(name) === e.body.sha256) continue; const b = P.getBlob(h, e.body.table); if (!b) continue; give[name] = JSON.parse(b.toString("utf8")); tabled.set(name, e.body.sha256); }
  if (Object.keys(give).length) tablesFrom(give);
  return TABLES.filter((n) => !newest.has(n));
}
// the UD values of VerbForm that are not finite, and the classes of word that can be what is predicated: closed sets of the annotation, declared
const NONFINITE = new Set(["Inf", "Ger", "Conv", "Sup", "Vnoun", "Part"]), PREDICATIVE = new Set(["VERB", "AUX", "ADJ"]);

const CLAUSAL = new Set(["conj", "ccomp", "xcomp", "advcl", "acl", "csubj", "parataxis"]);
const CORE = new Set(["kartṛ", "karman", "sampradāna"]);
// the core arguments of a verb, by UD relation: a negative word ON one of them denies the clause ("No one shall be held", "Nobody came", "gave no book"), where
// one on an adjunct does not ("with no fuss"). The same rule Zenodotus chat/engine.mjs clauseNegated reads.
const CORE_ARGUMENT = new Set(["nsubj", "obj", "iobj"]);
const kind = (rel) => String(rel).split(":")[0];
const feat = (x, name) => x?.feats?.find((f) => f.name === name)?.value ?? null;
const low = (s) => String(s ?? "").toLowerCase();
const negative = (x) => feat(x, "Polarity") === "Neg" || feat(x, "PronType") === "Neg";
// a discourse element ("No, ...", "Yes, ...") answers something said before; it is not this clause's own negation (UD: discourse)
const own = (rel) => kind(rel) !== "discourse";
const verbal = (n) => n.upos === "VERB" || n.upos === "AUX";

/** clausesOf(meaning, language, { report, act }) -> [{ meaning, key, polarity, asserted, relation, gaps }] — one for the main clause, each coordinated
 *  clause and each embedded one. `report`: the verbs that report speech, from the language's own cue prior; a content clause (`ccomp`) of one of them whose
 *  speaker is the asker (Person=1) in a statement is what the asker told, and stands asserted; any other report stays embedded, said by someone. */
export function clausesOf(m, language, { report = null, act = "statement" } = {}) {
  const node = new Map(m.nodes.map((n) => [n.key, n])), marker = new Map(m.markers.map((x) => [x.key, x]));
  const out = (k) => m.arcs.filter((a) => a.from === k);
  const root = m.arcs.find((a) => !a.from && kind(a.rel) === "root");
  if (!root) return [];
  const rootIsPred = (k) => k === root.to;
  // a coordinated verb heads its own clause; a coordinated noun ("Dana and Omar") stays inside the clause it is part of
  // … and so does a coordinated word that carries a copula or helper of its own ("has the right to social security and IS entitled to realization …": until 2026-12-29 "entitled" was left inside the first claim)
  const helpedItself = (n) => (n?.markers ?? []).some((k) => ["cop", "aux"].includes(kind(marker.get(k)?.rel)));
  // … and a word of doing joined to a word that describes a thing describes it too ("cruel, inhuman or DEGRADING treatment": the reader marks the joining as a describing, viśeṣaṇa): it is no clause. Until 2027-01-01 it was cut
  // out as one, and what was said of the treatment lost a word.
  const isClause = (a) => CLAUSAL.has(kind(a.rel)) && (kind(a.rel) !== "conj" || (verbal(node.get(a.to)) && a.panini !== "viśeṣaṇa") || helpedItself(node.get(a.to)) || out(a.to).some((b) => b.panini === "kartṛ"));
  const found = [];
  // BESIDE: a clause set beside one that is said on its own ("…; this will shall be expressed in elections … and shall be held by secret vote") is said on its own too, and so is one
  // coordinated with it. Until 2026-12-29 only a clause coordinated with the root was; one after a semicolon, and all that hung on it, was left as part of the root's claim.
  // A clause set beside a verb that reports speech ("Go home, she said") is what someone said, not what the teller states: it stands only when the language's reporting verbs are known and
  // this is not one. What is coordinated with a clause that does not stand does not stand either.
  const walkAll = (k, relation, underRoot, beside, above) => { found.push({ pred: k, relation, underRoot, beside, above }); const seek = (x) => { for (const a of out(x)) { if (isClause(a)) { const r = kind(a.rel); walkAll(a.to, r, rootIsPred(k), x === k && (relation === "root" || beside) && (r === "conj" || (r === "parataxis" && !!report && !report.has(low(node.get(k)?.lemma)))), k); } else seek(a.to); } }; seek(k); };
  walkAll(root.to, "root", false, false, null);

  const oneOf = new Map(), carrierOf = new Map(); // the doing -> the one it is said of (its own, or the one carried over from the doing it is joined to); the doing -> the word that carries its mood and tense
  return found.map(({ pred, relation, underRoot, beside, above }) => {
    const head = node.get(pred), gaps = [];
    const pArc = m.arcs.find((a) => a.to === pred && a.from != null && ["ccomp", "parataxis"].includes(kind(a.rel))), pNode = pArc ? node.get(pArc.from) : null;
    const pSubjArc = pArc ? m.arcs.find((a) => a.from === pArc.from && a.to != null && (a.karaka === "kartṛ" || kind(a.rel) === "nsubj")) : null, pSubj = pSubjArc ? node.get(pSubjArc.to) : null;
    const reportedBySpeaker = relation === "ccomp" && act === "statement" && !!report?.has(low(pNode?.lemma)) && feat(pSubj, "Person") === "1";
    const marks = (n) => n.markers.map((k) => marker.get(k)).filter(Boolean);
    const headMarks = marks(head);
    // the word carrying tense and mood: the predicate when finite, else its first finite auxiliary or copula
    // A JOINED DOING WITH NO HELPER OF ITS OWN SHARES THE ONE OF THE DOING IT IS JOINED TO ("has eaten and drunk", "was arrested and held", "shall be deprived … nor denied"; and a form the reader took for a
    // participle where it is the plain past: "sang and danced"): it is told as so as much as that one is. Until 2027-01-02 such a clause had nothing carrying its mood, and was never taken as told.
    const ownCarrier = feat(head, "VerbForm") === "Fin" ? head : headMarks.find((x) => ["aux", "cop"].includes(kind(x.rel)) && feat(x, "VerbForm") === "Fin") ?? null;
    const carrier = ownCarrier ?? (relation === "conj" && !headMarks.some((x) => ["aux", "cop"].includes(kind(x.rel))) ? carrierOf.get(above) ?? null : null); carrierOf.set(pred, carrier);
    // a helper that only carries tense ("did not sign") is no part of what is claimed: its tense is already in the key. Any other helper ("might sign") stays.
    const support = carrier && carrier !== head && feat(head, "VerbForm") !== "Fin" && supportAux()[language]?.support[String(carrier.lemma).toLowerCase()] ? carrier : null;
    if (carrier && carrier !== head && feat(head, "VerbForm") === "Inf" && !supportAux()[language]) gaps.push({ gap: "support_aux_unmeasured", language: language ?? null });
    // a coordinated clause is its own claim, so it is not part of the clause it hangs on; an embedded clause IS part of what the outer one says
    // THE ONE A JOINED DOING IS SAID OF. A doing joined to another with no subject of its own ("they are endowed with reason and should act …", "… deprived of his nationality nor denied the right …") is said
    // of the one its first doing is said of. That one is taken into this clause as it stands there (its words, its relation, its role), so that nobody a saying is about is lost where the sentence does not
    // repeat them. Until 2027-01-02 such a clause had no one it was said of (the gap `shared_subject_unread`), and nothing could be formed from it. A doing joined to a joined doing takes the same one.
    // DECLARED: the role is carried over as it is in the first doing; where the two doings differ in voice that is not read, and is a gap.
    const ownOne = out(pred).find((a) => ["nsubj", "csubj"].includes(kind(a.rel))) ?? null, theOne = ownOne ?? (relation === "conj" ? oneOf.get(above) ?? null : null), // NOT CARRIED where a thing or a name is joined to the same doing ("Hana cooked and Jonas washed the dishes", read with "Jonas" joined to "cooked"): a doing is not joined to a name, so the sentence was not read
    // clearly just there, and the name may be the second doing's own one. Carrying Hana over would say she washed the dishes. The gap stands: nobody is put where it is not clear who.
    unclear = relation === "conj" && out(above).some((a) => kind(a.rel) === "conj" && a.to !== pred && !isClause(a) && ["NOUN", "PROPN", "PRON"].includes(node.get(a.to).upos)), carried = !ownOne && theOne && !unclear ? { ...theOne, from: pred } : null; oneOf.set(pred, unclear && !ownOne ? null : theOne);
    const kids = (k) => [...out(k).filter((a) => !(kind(a.rel) === "conj" && isClause(a))), ...(k === pred && carried ? [carried] : [])];
    let denied = headMarks.some((x) => own(x.rel) && negative(x)) || feat(head, "Polarity") === "Neg";
    const negativeDet = (k) => marks(node.get(k)).some((x) => kind(x.rel) === "det" && negative(x)) || out(k).some((a) => kind(a.rel) === "det" && negative(node.get(a.to)));
    denied ||= kids(pred).some((a) => CORE_ARGUMENT.has(kind(a.rel)) && (negative(node.get(a.to)) || negativeDet(a.to))); // the one carried over too: "no one shall be deprived … nor denied …" denies the second doing as it does the first
    const nodes = [], arcs = [{ from: null, to: pred, rel: "root", cell: root.cell, panini: "kriyā" }], markers = [];
    const take = (k) => {
      const n = node.get(k); nodes.push(n); markers.push(...marks(n));
      for (const a of kids(k)) { if (k === pred && own(a.rel) && negative(node.get(a.to)) && !CORE.has(a.panini)) { denied = true; continue; } arcs.push(a); take(a.to); }
    };
    take(pred);
    // IDENTITY: the meaning itself, written the same way whatever order or node names it came with. Left out only: negation (it is the polarity), and the marks of HOW a role
    // was expressed rather than what it is (a passive auxiliary, the case word on a core role, voice, verb form, agreement on the predicate and its auxiliaries).
    // a total quantifier on this word ("all members", "everyone"): what is cut inside it widens what is spoken of (parthood.mjs). Read from UD features, not from words.
    const total = (n) => feat(n, "PronType") === "Tot" || marks(n).some((x) => kind(x.rel) === "det" && feat(x, "PronType") === "Tot");
    // the claim as a tree, the one thing both the key and parthood.mjs are written from
    const tree = (k, role) => {
      const n = node.get(k), isHead = k === pred;
      const skip = isHead ? new Set(["Voice", "VerbForm", "Mood", "Person", "Number", "Tense"]) : new Set();
      const feats = n.feats.filter((f) => !skip.has(f.name) && f.name !== "Polarity").map((f) => `${f.name}=${f.value}`).sort();
      const markers = marks(n).filter((x) => !(isHead && negative(x)) && !(isHead && x === support) && x.rel !== "aux:pass" && !(kind(x.rel) === "case" && CORE.has(role))).map((x) => `${kind(x.rel)}:${x.lemma}`).sort();
      const children = kids(k).filter((a) => !(isHead && negative(node.get(a.to)) && !CORE.has(a.panini))).map((a) => { const r = a.panini ?? kind(a.rel); return { role: r, rel: a.rel, node: tree(a.to, r) }; });
      return { lemma: n.lemma, upos: n.upos, feats, markers, total: total(n), children };
    };
    // each level is written ONCE, as JSON inside JSON and never as text inside text: quoting the level below again doubled its backslashes at every level (one claim of a real talk was
    // 470 MB of them, 2027-01-01). So the key grows with the claim and not with two to the power of its depth, and no claim is too deep to be written out.
    const written = (t) => `[${[t.lemma, t.upos, t.feats, t.markers].map((x) => JSON.stringify(x ?? null)).join(",")},[${t.children.map((c) => `[${JSON.stringify(c.role ?? null)},${written(c.node)}]`).sort().join(",")}]]`;
    const identity = { tense: feat(carrier, "Tense"), tree: tree(pred, null) };
    const key = `[${JSON.stringify(identity.tense ?? null)},${written(identity.tree)}]`;
    const isAssertive = relation === "root" || (relation === "conj" && underRoot) || reportedBySpeaker || beside;
    // in a language that never writes the indicative, a predicate with no mood on it or its helpers and not marked non-finite is taken as stated, and says it
    // was assumed (assertion_assumed): a command written without a mood mark is not told apart here
    const helpers = headMarks.filter((x) => ["aux", "cop"].includes(kind(x.rel)));
    const unmooded = ![head, ...helpers].some((x) => feat(x, "Mood")) && (PREDICATIVE.has(head.upos) || helpers.some((x) => kind(x.rel) === "cop")) && !NONFINITE.has(feat(carrier ?? head, "VerbForm"));
    const assumed = unmooded && !!UNMARKED?.[language]?.neverIndicative;
    // a clause carried by a finite helper with no mood ("Everyone shall …"): where the table lists the helper, a hedge ("may") states nothing and any other one states
    // the clause, and says it was taken as stated. A helper the table does not list is left as it was. The helper stays in the key: "shall X" is not "X".
    const bare = carrier && carrier !== head && !feat(carrier, "Mood") ? String(carrier.lemma).toLowerCase() : null;
    const helper = bare ? HELPERS?.[language]?.helpers[bare] ?? null : null;
    // A HEDGE DENIED THROUGH WHO OR WHAT ("No one may be compelled", "Nothing may be interpreted"): the denial is on the one spoken of, so it covers the helper: not even possibly. That states
    // something, where "may" alone states nothing. "may not" is left as it was: the denial may be inside the hedge ("it may not rain") and nothing here tells which.
    const deniedThroughArgument = kids(pred).some((a) => CORE_ARGUMENT.has(kind(a.rel)) && (negative(node.get(a.to)) || negativeDet(a.to)));
    const stated = helper?.hedge === false || (helper?.hedge === true && deniedThroughArgument);
    // A LANGUAGE THAT LEAVES BEING UNSAID ("Деньги под мостом"): a thing in the case of what something is said of, and the one place it is at, hung on it, with no doing and no helper anywhere. Said by itself it
    // tells where the thing is. A language that writes no case on its nouns (English "the money under the bridge") gives no such sign, and there it stays a thing named.
    const resting = head.upos === "NOUN" && feat(head, "Case") === "Nom" && !helpers.length && out(pred).filter((a) => node.get(a.to).upos !== "PUNCT").length === 1 && out(pred).some((a) => a.panini === "adhikaraṇa" && kind(a.rel) === "nmod") && !nodes.some((n) => ["VERB", "AUX"].includes(n.upos));
    const finite = (!!carrier && feat(carrier, "Mood") === "Ind") || assumed || stated || resting;
    if (!isAssertive) gaps.push({ gap: "embedded", relation, ...(helper?.hedge === true ? { helper: bare, hedge: true } : {}) }); /* "all agree that they may be held": what stands inside is hedged too, and says so */
    else if (resting) gaps.push({ gap: "assertion_assumed", language, unsaid: "being" });
    else if (assumed) gaps.push({ gap: "assertion_assumed", language });
    else if (stated) gaps.push({ gap: "assertion_assumed", language, helper: bare });
    else if (!finite) {
      gaps.push({ gap: "not_asserted", ...(helper?.hedge ? { hedge: bare } : {}) });
      if (unmooded && !UNMARKED) gaps.push({ gap: "mood_marking_unmeasured", language: language ?? null });
      if (bare && !HELPERS) gaps.push({ gap: "helper_mood_unmeasured", language: language ?? null });
      if (helper && helper.hedge === null) gaps.push({ gap: "hedges_unread", language: language ?? null, helper: bare });
    }
    if (relation === "conj" && !ownOne && !carried && !out(pred).some((a) => a.panini === "kartṛ")) gaps.push({ gap: "shared_subject_unread" }); // the first doing names nobody either: still not read
    const clause = { meaning: { nodes, markers, arcs }, key, polarity: denied ? "deny" : "affirm", asserted: isAssertive && finite && !gaps.some((g) => !["shared_subject_unread", "support_aux_unmeasured", "assertion_assumed"].includes(g.gap)), relation, gaps, ...(carried ? { carried: [carried.to] } : {}) };
    // the tree is for comparing claims; it is not enumerable, so an entry written from a clause does not carry it (the meaning already says it)
    return Object.defineProperty(clause, "identity", { value: identity, enumerable: false });
  });
}

export function openJanus(dir, name = "beliefs") {
  const h = P.open(name, { dir, writer: "janus" });
  if (!P.hasKind(h, "clause")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:clause", body: { name: "clause", cell: "SEG·Figure" } });
  return h;
}

/** currentClauses(entries) → the clauses that stand: of those at one address only the newest, since a later cutting supersedes the earlier one; and none that was
 *  taken back, or whose saying was */
export function currentClauses(entries) {
  // in commercial mode a clause that is non-commercial is not current, whenever it was cut: a log made in non-commercial mode and read in commercial mode gives only what may be used (mayUse, below)
  const by = new Map(), gone = P.takenBack(entries), may = mayUse(entries, gone); for (const e of worded(entries)) if (e.kind === "clause" && !gone.has(e.id) && !gone.has(e.body.observation) && may.has(e.id)) by.set(e.addr, e);
  return [...by.values()];
}

// only a statement a person made is asserted: a question asks, and the system's own saying is no new evidence for what it repeats (it would only be hearing itself)
export const entryFor = (o, rec, i, c, j, joins, prior = null) => {
  const own = o.body.source === "chat", act = o.body.act ?? "statement", barred = own ? { gap: "own_saying" } : act !== "statement" ? { gap: "not_a_statement", act } : null;
  return { cell: "SEG·Figure", kind: "clause", addr: `clause:${o.id}:${i}:${j}`, of: [o.id, ...joins, ...(prior ? [prior.id] : [])], body: { observation: o.id, source: o.body.source, ...(o.body.doc ? { doc: o.body.doc, sentences: o.body.records.length } : {}), language: rec.language, record: i, act, ...c, ...(barred ? { asserted: false, gaps: [...c.gaps, barred] } : {}) } };
};

// a clause goes into the log as referents and roles; what it was said with goes beside it (aliases.mjs)
const put = (h, o, { body, ...entry }, prior = null, place = null) => writeClause(P, h, body, entry, { prior, doc: o.body.doc ?? null, place });

/** placesOf(entries) -> Map(observation id -> where it was said): which text, who said it, and which time they said that text. No clock and no entry id is in it, so the same talk held again has
 *  the same places; the same words from another asker, or said again, are another place. The count is within one text, so a door that reads by document counts the same; a saying taken back
 *  still counts, so nothing later moves. An observation that names no document has no place here, and its clauses are named by their address. */
export function placesOf(entries) {
  const times = new Map(), out = new Map();
  for (const e of entries) { if (e.kind !== "observation" || !e.body?.doc) continue;
    const k = JSON.stringify([e.body.doc, e.body.source ?? null]), n = times.get(k) ?? 0; times.set(k, n + 1);
    out.set(e.id, createHash("sha256").update(`said\u0000${k}\u0000${n}`).digest("hex")); }
  return out;
}

// A record may carry what a word nobody had met was taken for (`taken`: whoever holds beliefs decided it before the saying was logged, and says so in an entry of their own). The claim is cut from that meaning; what was typed
// stays in the record beside it. It is on the observation itself, so whichever process cuts the saying first cuts the same claim.
const meant = (rec) => rec.taken?.meaning ?? rec.meaning;

// THE FRUIT OF THE POISON TREE (pharos taint; the owner, 2026-12-29). In commercial mode nothing is cut from an observation that is non-commercial, by its own word or by what it rests on: no clause,
// so no tie and no belief. In non-commercial mode (the default) everything is cut, and a clause rests on its observation, so whoever asks the log finds it tainted too. A log library that
// cannot tell (an older one) is refused in commercial mode, never silently taken as clean.
function mayUse(all, gone) {
  const m = typeof P.mode === "function" ? P.mode() : process.env.PHAROS_MODE === "commercial" ? "commercial" : "noncommercial"; if (m !== "commercial") return { has: () => true };
  if (typeof P.usable !== "function") throw new Error("commercial mode: this log library cannot tell what is non-commercial (no usable()); nothing is cut");
  return new Set(P.usable(all, "commercial", { takenBack: gone }).map((e) => e.id));
}
/** segment(h) -> clause entries written for every observation not yet cut (in commercial mode: every one that is not non-commercial). */
export function segment(h, { refer = null, only = null, reportFor = null } = {}) {
  const all = P.entries(h), gone = P.takenBack(all), done = new Set(all.filter((e) => e.kind === "clause").map((e) => e.body.observation));
  const wrote = [], places = placesOf(all), may = mayUse(all, gone);
  for (const o of all.filter((e) => e.kind === "observation" && !gone.has(e.id) && !done.has(e.id) && may.has(e.id) && (!only || e.body.doc === only))) {
    // `refer` (janus referents) may write who each pronoun or name is into the meaning; the clauses then rest on the joins it used as well
    const who = refer?.(o) ?? null, act = o.body.act ?? "statement";
    o.body.records.forEach((rec, i) => clausesOf(who?.[i]?.meaning ?? meant(rec), rec.language, { report: reportFor?.(rec.language) ?? null, act }).forEach((c, j) => wrote.push(put(h, o, entryFor(o, rec, i, c, j, who?.[i]?.of ?? []), null, places.has(o.id) ? `${places.get(o.id)}:${i}:${j}` : null))));
  }
  return wrote;
}

/** resegment(h, o, { records, refer }) -> { wrote, cut, held } — ONLY the records named are cut again (who is who has changed under them). A clause whose
 *  meaning and whose joins still stand is left as it is; the rest are superseded at the same address. */
export function resegment(h, o, { records, refer, stands = (a, b) => a === b, reportFor = null }) {
  const have = new Map(currentClauses(P.entries(h)).filter((e) => e.body.observation === o.id).map((e) => [e.addr, e]));
  const who = refer(o, records), wrote = []; let cut = 0, held = 0;
  for (const i of [...records].sort((a, b) => a - b)) {
    const rec = o.body.records[i], found = clausesOf(who[i]?.meaning ?? meant(rec), rec.language, { report: reportFor?.(rec.language) ?? null, act: o.body.act ?? "statement" }), joins = who[i]?.of ?? [];
    if (found.length !== [...have.values()].filter((e) => e.body.record === i).length) throw new Error(`record ${i} cuts into another number of clauses than before`);
    found.forEach((c, j) => {
      cut++; const prior = have.get(`clause:${o.id}:${i}:${j}`), next = entryFor(o, rec, i, c, j, joins, prior);
      const same = (prior.body.filed ?? prior.body.key) === (prior.body.filed ? keyDigest(next.body.key) : next.body.key) && prior.body.polarity === next.body.polarity && prior.body.asserted === next.body.asserted && referentIds(prior.body.meaning) === referentIds(next.body.meaning) && joins.every((x) => prior.of.some((y) => stands(y, x)));
      if (same) { held++; return; }
      wrote.push(put(h, o, next, prior));
    });
  }
  return { wrote, cut, held };
}

// HOW ONE CLAUSE FOLLOWS ANOTHER: `janus.follows_on` (CON·Figure), one for each clause and the one it hangs on or is joined to, and for each saying's main clause and the one said before it
// by the same teller:
//   { from, to: clause entry ids, rel: the reader's relation, or null across sayings, at: { observation, record, key } the place of the joining word, or null,
//     possible: [{ relation, belief: null }], standing, giver }
//   standing   one      the table gives the joining word one sense            several  more than one: all of them are in `possible`
//              unread   a joining word stands there and no table reads it     unsaid   no joining word stands there
//   giver      whose senses they are: "candidate" (the English table: given by a model session, its two books not read), "derived" (cue-transfer.mjs), or "received"
// Janus does not choose: `belief` is empty for whoever holds beliefs to fill. No word is in the entry; the joining word is where the reader saw it, reached by its place.
// NOT SEEN: a joining word the reader hangs elsewhere than on the clause it opens, or calls an ordinary adverb ("so", in English, is seen only because the table has it). A clause that is
// the content of another ("knows that ...") or is said of a thing ("the man who ...") is no thought following another and has no entry.
export const FOLLOWS_ON = "janus.follows_on", FOLLOWS_ON_CELL = "CON·Figure";
const headOf = (m) => m?.arcs?.find((a) => a.from == null)?.to ?? null;
/** writeFollowsOn(h, { P, cues, entries, clauses }) → the entries written; one already on the log for the same two clauses is not written again */
export function writeFollowsOn(h, { P, cues = null, entries = P.entries(h), clauses = currentClauses(entries) } = {}) {
  if (!P.hasKind(h, FOLLOWS_ON)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${FOLLOWS_ON}`, body: { name: FOLLOWS_ON, cell: FOLLOWS_ON_CELL } });
  const have = new Set(entries.filter((e) => e.kind === FOLLOWS_ON).map((e) => `${e.body.from}>${e.body.to}`)), order = new Map(entries.map((e, i) => [e.id, i])), byId = new Map(entries.map((e) => [e.id, e])), wrote = [], last = new Map(), of = new Map();
  for (const c of clauses) { const k = `${c.body.observation}:${c.body.record}`; if (!of.has(k)) of.set(k, []); of.get(k).push(c); }
  const put = (from, to, rel, j, o, record) => { if (have.has(`${from.id}>${to.id}`)) return; const senses = j?.senses ?? [];
    wrote.push(P.weave(h, { cell: FOLLOWS_ON_CELL, kind: FOLLOWS_ON, addr: `follows_on:${to.addr}`, of: [from.id, to.id], body: { from: from.id, to: to.id, rel, at: j?.key ? { observation: o, record, key: j.key } : null, possible: senses.map((relation) => ({ relation, belief: null })), standing: !j?.key ? "unsaid" : !senses.length ? "unread" : senses.length === 1 ? "one" : "several", giver: senses.length ? cues?.giver ?? null : null } })); };
  for (const [k, list] of [...of].sort(([, a], [, b]) => order.get(a[0].body.observation) - order.get(b[0].body.observation) || a[0].body.record - b[0].body.record)) {
    const o = list[0].body.observation, i = list[0].body.record, rec = byId.get(o)?.body.records?.[i], m = rec?.taken?.meaning ?? rec?.meaning; if (!m) continue; const at = new Map(list.map((c) => [headOf(c.body.meaning), c])), root = list.find((c) => c.body.relation === "root");
    if (root) { const who = list[0].body.doc ?? list[0].body.source, before = last.get(who); if (before) put(before, root, null, joinOf(m, headOf(root.body.meaning), cues), o, i); last.set(who, root); }
    for (const j of joinsOf(m, [...at.keys()], cues)) put(at.get(j.from), at.get(j.to), j.rel, j, o, i); }
  return wrote;
}
