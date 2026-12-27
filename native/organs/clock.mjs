// janus/native/organs/clock.mjs — WHAT TIME IS ASKED NOW, AND WHAT THE CLOCK SAYS. The time is an OBSERVATION: whoever hears a saying writes on its entry when it was heard
// (`instance.saying.clock { at, offset, zone }`; offset in minutes east of UTC). Nothing here reads a clock: the answer is worked from that record alone, so the same log
// gives the same answer word for word.
// WHICH QUESTION ASKS IT is decided from the reader's marks and from names that are not typed in for any language:
//   the standard's own names   CLDR, through the platform's Intl, names the fields of a date and time and says "today" and "now" in each language
//   the dictionary             its senses of a word of another language, read off the log (janus.to_sense → panini.senses): a sense that OPENS with a field's English name
// The marks must leave nothing else to be asked about: one asking word, only the copula, an article or the asking determiner, a personal pronoun that stands for no one, a word
// for the present, and ONE word for a part of the date or time. Anything more (a battle, a story, a place, a verb of its own, a past or a future) and it is not this organ's.
// DECLARED, typed in: FIELDS, the instrument's own names for what it can give (the standard's field codes and its two style names, `date` and `time`), and the two offsets
//   "today" and "now" asked of the standard. These are the tool's names, matched as reckon.mjs matches an engine's.
// NOT DONE: a question about the time put inside another ("do you know what day it is?"), one that asks how late it is ("wie spät ist es?"), another place's time, a request
//   ("tell me the time"). Each is left unanswered by this organ.
const FIELDS = Object.freeze({ date: "date", time: "time", year: "year", month: "month", weekday: "weekday", day: "date", hour: "time", minute: "time" }); // field's name → what is given
const NAMED = ["year", "month", "weekday", "day", "hour", "minute"], NOW = Object.freeze([["day", "date"], ["second", "time"]]);
const feat = (x, n) => x?.feats?.find((f) => f.name === n)?.value ?? null, has = (x, n, v) => String(feat(x, n) ?? "").split(",").includes(v), base = (r) => String(r ?? "").split(":")[0]; // regex-ok: a UD feature's and relation's own separators
const plain = (s) => String(s ?? "").toLowerCase().replaceAll("’", "'"), firstWord = (g) => plain(g).split(/[^\p{L}]+/u).filter(Boolean)[0]; // regex-ok: splits a gloss at whatever is not a letter, in any script

const tables = new Map();
/** what the standard calls the fields and the present in a language: { locale, english, fields: Map(name → what is given), present: Map(name → what is given) } */
function namesFor(language) {
  if (tables.has(language)) return tables.get(language);
  const of = (locale) => { const fields = new Map(), present = new Map(), D = new Intl.DisplayNames(locale, { type: "dateTimeField" }), R = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    for (const f of NAMED) fields.set(plain(D.of(f)), FIELDS[f]); for (const [unit, gives] of NOW) present.set(plain(R.format(0, unit)), gives); return { fields, present }; };
  let locale = null; try { locale = Intl.DateTimeFormat.supportedLocalesOf([language])[0] ?? null; } catch { /* no such tag */ }
  const en = of("en"); for (const [name, gives] of Object.entries(FIELDS)) en.fields.set(name, gives);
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

/** asksNow(meaning, { language, senses, taken }) → { gives, by } | null. meaning: a clause with its words (nodes, arcs, markers); senses(lemma): the dictionary's senses;
 *  taken: whom Penelope takes its pronouns for, [{ as }] */
export function asksNow(meaning, { language, senses, taken = [] }) {
  const nodes = (meaning?.nodes ?? []), marks = (meaning?.markers ?? []), all = [...nodes, ...marks].filter((x) => x.upos !== "PUNCT");
  if (!all.length || all.some((x) => ["Past", "Imp", "Pqp", "Fut"].includes(feat(x, "Tense")) || feat(x, "Polarity") === "Neg")) return null;
  const asking = all.filter((x) => has(x, "PronType", "Int")); if (asking.length !== 1 || !["DET", "PRON", "NUM"].includes(asking[0].upos)) return null;
  const isMark = new Set(marks), rest = [], definite = new Set(), owned = []; let copula = false;
  for (const x of all) {
    if (x === asking[0]) continue;
    if (x.upos === "AUX") { if (isMark.has(x) && base(x.rel) !== "cop") return null; copula = true; continue; } // a helping verb of another kind ("will it be") says another thing
    if (x.upos === "DET" && isMark.has(x) && (has(x, "PronType", "Art") || feat(x, "Definite"))) { if (feat(x, "Definite") === "Def") definite.add(x.attachedTo); continue; }
    if (x.upos === "PRON" && has(x, "PronType", "Prs") && ["1", "3"].includes(feat(x, "Person")) && feat(x, "Poss") !== "Yes") continue;
    if (isMark.has(x) && base(x.rel) === "case") { owned.push(x); continue; }
    rest.push(x);
  }
  if (!rest.length || rest.length > 3) return null;
  const named = rest.map((x) => ({ x, n: naming(x, namesFor(language), senses) })); if (named.some((r) => !r.n)) return null;
  const units = named.filter((r) => r.n.field), now = named.filter((r) => r.n.present);
  if (units.length > 1 || owned.some((c) => !now.some((r) => r.x.key === c.attachedTo))) return null; // a case word only as the present's own ("today's")
  const unit = units[0] ?? null;
  if (unit && taken.some((t) => plain(t.as) !== plain(unit.x.lemma))) return null; // she takes "it" for something told of: the question is about that
  if (isMark.has(asking[0]) && base(asking[0].rel) === "det") { if (!unit || (asking[0].attachedTo !== unit.x.key && !(definite.has(unit.x.key) && now.some((r) => r.x.key === asking[0].attachedTo)))) return null; } // the reader may hang "what" on "today" in "what is the date today?"
  else if (!copula || (unit && !definite.has(unit.x.key) && !now.length)) return null; // "what is time?" asks what the word means; "what is the time?" asks the time
  return { gives: unit ? unit.n.field : now[0].n.present, by: unit ? unit.n.by : "the standard's name" };
}

/** written(clock, gives, language) → the value as that language writes it, from the recorded instant and offset alone */
export function written(clock, gives, language) {
  const ms = Date.parse(clock?.at ?? ""); if (!Number.isFinite(ms) || !Number.isFinite(clock.offset)) return null;
  const how = { time: { timeStyle: "short" }, date: { dateStyle: "full" }, weekday: { weekday: "long" }, month: { month: "long" }, year: { year: "numeric" } }[gives];
  return how ? new Intl.DateTimeFormat(namesFor(language).locale, { ...how, timeZone: "UTC", calendar: "gregory" }).format(new Date(ms + clock.offset * 60000)) : null;
}
