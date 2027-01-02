// janus/native/organs/clock.mjs — WHAT TIME IS ASKED NOW, AND WHAT THE CLOCK SAYS. The time is an OBSERVATION: whoever hears a saying writes on its entry when it was heard
// (`instance.saying.clock { at, offset, zone }`; offset in minutes east of UTC). Nothing here reads a clock: the answer is worked from that record alone, so the same log
// gives the same answer word for word.
// WHICH QUESTION ASKS IT is decided from the reader's marks and from names that are not typed in for any language:
//   the standard's own names   CLDR, through the platform's Intl, names the fields of a date and time and says "today" and "now" in each language
//   the dictionary             its senses of a word of another language, read off the log (janus.to_sense → panini.senses): a sense that OPENS with a field's English name
// The marks must leave nothing else to be asked about: one asking word, only the copula, an article or the asking determiner, a personal pronoun that stands for no one, a word
// for the present, and ONE word for a part of the date or time. Anything more (a battle, a story, a place, a verb of its own, a past or a future) and it is not this organ's.
// No name of a field is typed here. CLDR names the fields in every language from the standard's codes; "date" and "time" are read off the platform's own option names
//   (`dateStyle`, `timeStyle`). DECLARED, typed in: those codes (CODES), and which format answers which (a day is told as a date, an hour or a minute as a time).
// NOT DONE: another place's time, a request ("tell me the time"), a question in a language whose reading marks no asking word (Chinese 几) and whose words the dictionary does not
//   hold as a phrase. Each is left unanswered by this organ.
const CODES = Object.freeze({ year: "year", month: "month", weekday: "weekday", day: "date", hour: "time", minute: "time" }); // the standard's field code → the format that answers it
const NAMED = Object.keys(CODES), NOW = Object.freeze([["day", "date"], ["second", "time"]]);
const STYLES = Object.keys(new Intl.DateTimeFormat("en", { dateStyle: "full", timeStyle: "full" }).resolvedOptions()).filter((k) => k.endsWith("Style")).map((k) => k.slice(0, -"Style".length)); // "date", "time"
const feat = (x, n) => x?.feats?.find((f) => f.name === n)?.value ?? null, has = (x, n, v) => String(feat(x, n) ?? "").split(",").includes(v), base = (r) => String(r ?? "").split(":")[0]; // regex-ok: a UD feature's and relation's own separators
const plain = (s) => String(s ?? "").toLowerCase().replaceAll("’", "'"), firstWord = (g) => plain(g).split(/[^\p{L}]+/u).filter(Boolean)[0]; // regex-ok: splits a gloss at whatever is not a letter, in any script

const tables = new Map();
/** what the standard calls the fields and the present in a language: { locale, english, fields: Map(name → what is given), present: Map(name → what is given) } */
function namesFor(language) {
  if (tables.has(language)) return tables.get(language);
  const of = (locale) => { const fields = new Map(), present = new Map(), D = new Intl.DisplayNames(locale, { type: "dateTimeField" }), R = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    for (const f of NAMED) fields.set(plain(D.of(f)), CODES[f]); for (const [unit, gives] of NOW) present.set(plain(R.format(0, unit)), gives); return { fields, present }; };
  let locale = null; try { locale = Intl.DateTimeFormat.supportedLocalesOf([language])[0] ?? null; } catch { /* no such tag */ }
  const en = of("en"); for (const f of NAMED) en.fields.set(f, CODES[f]); for (const style of STYLES) en.fields.set(style, style); // the codes are English words themselves
  const english = locale !== null && new Intl.Locale(locale).language === "en", own = english ? en : locale ? of(locale) : { fields: new Map(), present: new Map() };
  const t = { locale: locale ?? "en", english, ...own, glossFields: en.fields, glossPresent: en.present }; tables.set(language, t); return t;
}

/** what a word names: { present: "date"|"time" } | { field: "date"|"time"|… } | null. The dictionary is asked only where the standard's name in that language does not settle it. */
function naming(x, T, senses) {
  const w = plain(x.lemma); if (T.present.has(w)) return { present: T.present.get(w) }; if (x.upos === "NOUN" && T.fields.has(w)) return { field: T.fields.get(w), by: "the standard's name" };
  if (T.english) return null; // an English definition is not a translation: what it opens with does not name the word
  const list = senses(x.lemma), opens = (s) => (s.glosses ?? []).length ? firstWord(s.glosses.at(-1)) : null;
  for (const s of list) { const o = opens(s); if (o && T.glossPresent.has(o) && ["adv", "noun"].includes(s.pos)) return { present: T.glossPresent.get(o) }; }
  if (x.upos === "NOUN") for (const s of list) { const o = opens(s); if (s.pos === "noun" && o && T.glossFields.has(o)) return { field: T.glossFields.get(o), by: "the dictionary" }; }
  return null;
}

// AN IDIOM ("wie spät ist es?", "который час?") asks the time without a word for it, and no marks can find that. The dictionary does: the whole saying stands in it as a
// phrase, translated; and the English phrase that translation names is defined by the fields of a date and time (two or more of them). Both steps are the dictionary's.
const bare = (s) => String(s ?? "").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""), lowFirst = (s) => s.slice(0, 1).toLowerCase() + s.slice(1); // regex-ok: marks and spaces at either end, in any script
const phrases = (list) => list.filter((s) => s.pos === "phrase").flatMap((s) => (s.glosses ?? []).slice(-1));
export function idiom(text, answers, english) { // both: what the dictionary said of each word, off the log
  const whole = bare(text); if (!whole.includes(" ")) return null; // one word is no phrase
  for (const key of new Set([whole, lowFirst(whole)])) for (const gloss of phrases(answers.get(key) ?? [])) {
    const meant = bare(plain(gloss).split(/[;(]/u)[0]); if (!meant) continue; // regex-ok: the first of a definition's alternatives, cut at its own marks
    for (const def of phrases(english.get(meant) ?? [])) { const words = new Set(plain(def).split(/[^\p{L}]+/u)), named = [...STYLES, ...NAMED].filter((f) => words.has(f)); // regex-ok: a definition's words, in any script
      if (named.length >= 2) return { gives: named.some((f) => (CODES[f] ?? f) === "time") ? "time" : "date", by: "the dictionary's phrase" }; }
  }
  return null;
}

// WHAT IS LEFT TO BE ASKED once every mark is weighed; see the head of this file
function core(all, isMark, { language, senses, taken }) {
  const asking = all.filter((x) => has(x, "PronType", "Int")); if (asking.length !== 1 || !["DET", "PRON", "NUM"].includes(asking[0].upos)) return null;
  const rest = [], definite = new Set(), owned = []; let copula = false, points = false;
  for (const x of all) {
    if (x === asking[0]) continue;
    if (x.upos === "AUX") { if (isMark.has(x) && base(x.rel) !== "cop") return null; copula = true; continue; } // a helping verb of another kind ("will it be") says another thing
    if (x.upos === "DET" && isMark.has(x) && (has(x, "PronType", "Art") || feat(x, "Definite"))) { if (feat(x, "Definite") === "Def") definite.add(x.attachedTo); continue; }
    if (x.upos === "PRON" && has(x, "PronType", "Prs") && ["1", "3"].includes(feat(x, "Person")) && feat(x, "Poss") !== "Yes") continue;
    if (x.upos === "PRON" && has(x, "PronType", "Dem")) { points = true; continue; } // "est-ce": it may point at a day that was spoken of, so it is passed over only beside a word for the present (below)
    if (isMark.has(x) && base(x.rel) === "case") { owned.push(x); continue; }
    rest.push(x);
  }
  if (!rest.length || rest.length > 3) return null;
  const named = rest.map((x) => ({ x, n: naming(x, namesFor(language), senses) })); if (named.some((r) => !r.n)) return null;
  const units = named.filter((r) => r.n.field), now = named.filter((r) => r.n.present); if (points && !now.length) return null;
  const unit = units[0] ?? null, we = copula && all.some((x) => x.upos !== "DET" && feat(x, "Person") === "1" && has(x, "Number", "Plur")), inIt = (c) => we && unit?.x.key === c.attachedTo && asking[0].attachedTo === unit.x.key;
  if (units.length > 1 || owned.some((c) => !now.some((r) => r.x.key === c.attachedTo) && !inIt(c))) return null; // a case word only as the present's own ("today's"), or where it is said that we are in the time asked for ("En quelle année sommes-nous ?", 2027-01-02); "until what day is it" is another question
  if (unit && taken.some((t) => plain(t.as) !== plain(unit.x.lemma))) return null; // she takes "it" for something told of: the question is about that
  if (isMark.has(asking[0]) && base(asking[0].rel) === "det") { if (!unit || (asking[0].attachedTo !== unit.x.key && !(definite.has(unit.x.key) && now.some((r) => r.x.key === asking[0].attachedTo)))) return null; } // the reader may hang "what" on "today" in "what is the date today?"
  else if (!copula || (unit && !definite.has(unit.x.key) && !now.length)) return null; // "what is time?" asks what the word means; "what is the time?" asks the time
  return { gives: unit ? unit.n.field : now[0].n.present, by: unit ? unit.n.by : "the standard's name" };
}

/** asksNow(meaning, { language, senses, taken }) → { gives, by } | null. meaning: a clause with its words (nodes, arcs, markers); senses(lemma): the dictionary's senses;
 *  taken: whom Penelope takes its pronouns for, [{ as }] */
export function asksNow(meaning, { language, senses, taken = [] }) {
  const nodes = (meaning?.nodes ?? []), marks = (meaning?.markers ?? []), isMark = new Set(marks), all = [...nodes, ...marks].filter((x) => x.upos !== "PUNCT"), how = { language, senses, taken };
  if (!all.length || all.some((x) => ["Past", "Imp", "Pqp", "Fut"].includes(feat(x, "Tense")) || feat(x, "Polarity") === "Neg")) return null;
  const direct = core(all, isMark, how); if (direct) return direct;
  // ASKED THROUGH ANOTHER QUESTION ("do you know what day it is?"): the outer doing is a verb said of her (the second person, on the verb, its helper or its doer), and it
  // holds nothing but itself, its helpers and persons of the talk. What is left is then weighed as a question, and must say something is so (a copula of its own).
  const head = nodes.find((n) => !(meaning.arcs ?? []).some((a) => a.to === n.key && nodes.some((m) => m.key === a.from)));
  if (head?.upos !== "VERB") return null;
  const of = new Set((meaning.arcs ?? []).filter((a) => a.from === head.key).map((a) => a.to));
  const outer = all.filter((x) => x === head || (isMark.has(x) && x.attachedTo === head.key && base(x.rel) === "aux") || (of.has(x.key) && x.upos === "PRON" && has(x, "PronType", "Prs") && ["1", "2"].includes(feat(x, "Person"))));
  if (!outer.some((x) => feat(x, "Person") === "2")) return null;
  const inner = all.filter((x) => !outer.includes(x)); return inner.some((x) => x.upos === "AUX") ? core(inner, isMark, how) : null;
}

/** written(clock, gives, language) → the value as that language writes it, from the recorded instant and offset alone */
export function written(clock, gives, language) {
  const ms = Date.parse(clock?.at ?? ""); if (!Number.isFinite(ms) || !Number.isFinite(clock.offset)) return null;
  const how = { time: { timeStyle: "short" }, date: { dateStyle: "full" }, weekday: { weekday: "long" }, month: { month: "long" }, year: { year: "numeric" } }[gives];
  return how ? new Intl.DateTimeFormat(namesFor(language).locale, { ...how, timeZone: "UTC", calendar: "gregory" }).format(new Date(ms + clock.offset * 60000)) : null;
}
