// janus/native/organs/nameless.mjs — WHAT IS REASONED OVER HAS NO WORD IN IT (owner: "she thinks in EOT", "in nameless referents"; found 2026-12-29).
// The claim on the log is referents and roles (aliases.mjs), but the words were joined back to it before anything was reasoned, and two mentions were one kind or one being where they were SPELLED alike. So a talk told in one
// language could not be asked about in another, and what the reasoning rested on was a spelling nobody had said it rested on.
// Here every content word of what was told and asked is put away and a nameless mark stands in its place, before the reasoning and for all of it; the words come back on what is written, and nowhere earlier. Two words have one
// mark only by a TIE, and each tie says what it rests on:
//   same-word     the same dictionary form, in one language (as before, and now said); or a name, in any two
//   same-meaning  two languages: the dictionary's FIRST meaning of the one is said by the other word, or both are given by one and the same word, first in one of them at least ("perro": dog; "Hund": dog, hound; "weinen": weep, cry; "llorar": cry, weep). `ties()` hands them back
// A word for a number, and a word of the grammar (a helper, a case word, a joining word), stays as the reader gave it: they are read by the tables of their language, not reasoned about as things.
// TYPED GAPS: which of a word's meanings is meant is settled only so far as its use rules some out (whether anything is done-to): of those left the first is taken, in a tie across languages; a word is marked once, by its first use in the talk; two words of ONE language that mean the same ("sofa", "couch") are not tied; a case word is not carried across.
const lo = (s) => String(s ?? "").toLowerCase(), CONTENT = new Set(["NOUN", "PROPN", "VERB", "ADJ", "ADV"]), MARK = /⟦(\d+)⟧/g; // regex-ok: the marks made here, no language

/** an explanation without its bracketed asides, a bracket in a bracket too ("to drink (liquids (in a glass) by mouth)") */
export const unbracketed = (s) => { for (let was = null; was !== s; ) { was = s; s = s.replace(/\([^()]*\)/g, " "); } return s; }; // regex-ok: brackets, no language

/** nameless({ answersIn, home }) → marks for one call. answersIn(language) → what the dictionary said of that language's words, off the log, or null; home: the language the dictionary explains in (its explanations are words of that language) */
export function nameless({ answersIn = () => null, home = "eng" } = {}) {
  const at = new Map(), marks = [], ties = [];
  /** the words a word's FIRST meaning is given by, one for each class the dictionary has it in (the reader's class alone, where the dictionary has that one): the explanation up to its first stop, where that is one word (an
   *  article before it is the explaining language's grammar). Where the dictionary's reader says something was dropped (`gaps`), a second "to" is where the lost bracket was ("to work to do a specific task"). A first meaning the dictionary leaves blank is not made up for by the second ("perro", whose first came through empty, is no clothes peg) */
  // A MEANING THAT NEEDS SOMETHING DONE-TO IS NOT WHAT A DOING WITH NOTHING DONE-TO SAYS (2027-01-01). "esperar" is first "to hope", which the dictionary marks as needing what is hoped; "Martin esperó después de Irma" has
  // none, and its first meaning that can stand so is "to wait". So where the first meanings tie nothing (they are tried first, as ever: a dictionary's "transitive" is not kept to by every use, "Bruno kochte"), the first meaning that the word's own use allows is tried, by the dictionary's marks on the meaning (its closed labels, no word of a language); where
  // none is allowed, or the use is not known, the first as before. `use`: { doneTo: whether the doing has something it is done to }, read off the clause's own arcs.
  const fits = (x, use) => { if (!use || !x.tags?.length) return true; const t = new Set(x.tags), both = t.has("ambitransitive") || (t.has("transitive") && t.has("intransitive")); return both || (use.doneTo ? !t.has("intransitive") : !t.has("transitive")); };
  const given = (lang, w, upos, use = null) => { if (lang === home) return [[w]]; const first = new Map(), senses = answersIn(lang)?.get(w) ?? []; for (const x of [...senses.filter((x) => fits(x, use)), ...senses]) if (!first.has(x.pos)) first.set(x.pos, x); const own = first.get(POS[upos]), of = own ? [own] : [...first.values()];
    // the words its first meaning is given by, in order: a meaning is often said twice over ("to weep, cry"; "to cry, to weep")
    return of.map((s) => { const said = [], LOST = /(?<=\S) to /; for (const g of unbracketed(lo(s.glosses?.[0])).split(/[.:]/)[0].split(/[;,]/)) { const lost = s.gaps && LOST.test(g.trim()); said.push((lost ? g.trim().split(LOST)[0] : g).trim().replace(/^(?:to|a|an|the) /, "")); if (lost) break; } return said.filter((g) => g && !/\s/.test(g)); }).filter((l) => l.length); }; // regex-ok: the English the dictionary explains in, cut at its stops
  const POS = { NOUN: "noun", VERB: "verb", ADJ: "adj", ADV: "adv" };
  function mark(word, lang = home, upos = null, use = null) {
    const w = lo(word), k = `${lang}|${w}`; if (at.has(k)) return `⟦${at.get(k)}⟧`;
    let i = marks.findIndex((m) => m.some((x) => x.word === w && x.lang === lang)), basis = "same-word", by = null;
    if (i < 0) for (const [j, m] of marks.entries()) { for (const x of m) { if (x.lang === lang) continue; if (x.word === w && (upos === "PROPN" || x.upos === "PROPN")) { i = j; break; } if (upos === "PROPN" || x.upos === "PROPN") continue; // the two languages' readers may class one word unlike ("animal", an adjective in Spanish): the dictionary's class is what is gone by
        const met = (A, B) => A.flatMap((l) => B.flatMap((m) => l.filter((g) => m.includes(g) && (g === l[0] || g === m[0]))))[0], a = met(given(lang, w, upos), given(x.lang, x.word, x.upos)) ?? met(given(lang, w, upos, use), given(x.lang, x.word, x.upos, x.use)); if (a) { i = j; basis = "same-meaning"; by = a; break; } } if (i >= 0) { ties.push({ a: m[0].word, a_language: m[0].lang, b: w, b_language: lang, basis, ...(by ? { given_by: by } : {}) }); break; } }
    if (i < 0) { i = marks.length; marks.push([]); } marks[i].push({ word: w, lang, upos, ...(use ? { use } : {}) }); at.set(k, i); return `⟦${i}⟧`;
  }
  const word = (s, lang = null) => String(s).replace(MARK, (_, i) => (marks[i].find((x) => x.lang === lang) ?? marks[i][0]).word);
  const back = (v, lang = null) => (typeof v === "string" ? (v.includes("⟦") ? word(v, lang) : v) : Array.isArray(v) ? v.map((x) => back(x, lang)) : v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, back(x, lang)])) : v);
  const meaning = (m, lang) => (m?.nodes ? { ...m, nodes: m.nodes.map((n) => (CONTENT.has(n.upos) && n.lemma != null ? { ...n, lemma: mark(n.lemma, lang, n.upos, n.upos === "VERB" ? { doneTo: (m.arcs ?? []).some((a) => a.from === n.key && (a.karaka === "karman" || ["obj", "iobj"].includes(String(a.rel ?? "").split(":")[0])) && ["NOUN", "PROPN", "PRON"].includes(m.nodes.find((y) => y.key === a.to)?.upos)) } : null) } : n)) } : m);
  /** a table asked by word, asked by mark: any word the mark has that the table's language knows */
  const table = (t, lang) => (t ? { get: (k) => { if (!String(k).includes("⟦")) return t.get(k); const all = [...String(k).matchAll(MARK)]; if (all.length !== 1 || all[0][0] !== k) return t.get(word(k, lang)); const m = marks[all[0][1]], own = m.find((x) => x.lang === lang); return own ? t.get(own.word) : undefined; }, has: (k) => t.has(word(k, lang)) } : t);
  const cues = (c, lang) => (c ? { ...c, ...Object.fromEntries(["connectives", "coordinators", "modals", "adverbs", "attitudes", "quantifiers", "inference"].filter((n) => c[n]).map((n) => [n, table(c[n], lang)])) } : c);
  /** the ties across languages that what rests on these words rests on */
  const tiesOf = (words) => { const w = new Set(words.map(lo)); return ties.filter((t) => w.has(t.a) && w.has(t.b)); };
  return { mark, back, word, meaning, table, cues, ties, tiesOf, of: (k) => { const x = /^⟦(\d+)⟧$/.exec(k); return x ? marks[x[1]].map((y) => y.word) : [k]; } }; // regex-ok: a mark made here
}
