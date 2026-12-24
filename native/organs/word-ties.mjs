// janus/native/organs/word-ties.mjs — WHAT MAY TIE TWO WORDS. janus relates: for two words of one part of speech it offers how they may be tied, each offer
// with an id that a person can accept or refuse. It judges no passage and holds nothing; who accepts what is Penelope's (organs/asker.mjs, sameness.mjs).
// Givers: a dictionary (English Wiktionary through the reader's lexicon), each definition read by the reader's grammar; WordNet 3.0 (wordnet-ties.py).
//   SAME             one word, or a listed form of the other
//   SAME-IF options  a meaning of one word that says just the other; a shared WordNet synset; two definitions that each say the other
//   KIND narrower|broader, OPPOSITE, OPEN (no tie; never "different")
// DECLARED, typed in, not measured against a null: how a definition's alternatives are cut (its own ";"), the small set of function relations that add no
// difference (ALT), and the order the givers are asked.
// Medium: English only here. Another language needs its own lexicon, grammar and wordnet handed in; without them it is a typed gap.
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** WordNet relations for [pos, a, b] triples, read from a local WordNet 3.0 zip (WORDNET_ZIP). */
export function wordnetTies(pairs, { zip = process.env.WORDNET_ZIP } = {}) {
  if (!zip) throw new Error("word ties need WordNet 3.0: set WORDNET_ZIP to nltk_data's corpora/wordnet.zip");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wnties-"));
  try {
    const wf = path.join(dir, "words.json"), tf = path.join(dir, "ties.json"); fs.writeFileSync(wf, JSON.stringify(pairs));
    execFileSync("python3", ["-I", path.join(HERE, "wordnet-ties.py"), zip, wf, tf], { stdio: ["ignore", "ignore", "inherit"] });
    return JSON.parse(fs.readFileSync(tf, "utf8"));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

/** makeWordTies({ grammar: { rowsOf }, lexicon: { get, want }, wordnet: { "pos|a|b": { r, synset } } }) */
export function makeWordTies({ grammar: G, lexicon: lex, wordnet: WN = {} }) {
  const parsed = new Map(), unread = new Map(); // unread: definitions the reader failed on, with why. A failure is not a definition that says nothing
  function headsOfGloss(gloss, pos) {
    const k = pos + gloss; if (parsed.has(k)) return parsed.get(k);
    let heads = [];
    try {
      const rows = G.rowsOf(gloss), root = rows.find((r) => r.head === 0);
      const joined = root ? rows.filter((r) => r.head === root.id && ["conj", "appos", "parataxis"].includes(String(r.deprel).split(":")[0])) : [];
      heads = [root, ...joined].filter((r) => r && r.upos === (pos === "verb" ? "VERB" : "NOUN")).map((r) => String(r.lemma).toLowerCase()); // regex-ok: UD part-of-speech names
    } catch (e) { unread.set(gloss, String(e?.message ?? e)); }
    parsed.set(k, heads); return heads;
  }
  const senses = (w, pos) => (lex.get(w) ?? []).filter((e) => e.pos === pos).flatMap((e) => e.senses);
  const formOf = (a, b, pos) => senses(a, pos).some((s) => s.of === b);
  const saysIs = (a, b, pos) => senses(a, pos).map((s, i) => ({ i, gloss: s.gloss })).filter((s) => s.gloss && headsOfGloss(s.gloss, pos).includes(b));
  // BARE: a meaning of a has a part (cut where the dictionary itself separates alternatives) that the reader reads as just b, with at most an article or "to":
  // that meaning says a is b and adds no difference
  // What a definition SAYS a word is, read by the reader: each alternative (the dictionary's ";") is parsed; the word b standing at the root, or joined
  // to it as an alternative ("To buy, obtain by payment"), with NOTHING hanging on it, says a IS b. With something hanging on it ("A person, usually
  // male, who has duties ..."; "A medical doctor trained in ...") it says a is a KIND of b: the definition adds a difference.
  const ALT = new Set(["conj", "cc", "punct", "det", "case", "mark", "aux", "cop"]);
  const bareCache = new Map();
  function says(segment, b) {
    const k = segment + "\u0000" + b; if (bareCache.has(k)) return bareCache.get(k);
    let out = null;
    try {
      const rows = G.rowsOf(segment), root = rows.find((r) => r.head === 0), word = (r) => [r.lemma, r.form].some((x) => String(x).toLowerCase() === b);
      const at = root && (word(root) ? root : rows.find((r) => r.head === root.id && String(r.deprel).split(":")[0] === "conj" && word(r)));
      if (at) { const own = rows.filter((r) => r.head === at.id && !ALT.has(String(r.deprel).split(":")[0])); out = !own.length ? "same" : at === root ? "kind" : null; }   // a kind only when the word is the definition's own head
    } catch (e) { unread.set(segment, String(e?.message ?? e)); }
    bareCache.set(k, out); return out;
  }
  function bare(a, b, pos) {
    let kind = null;
    for (const [i, s] of senses(a, pos).entries()) for (const seg of String(s.gloss ?? "").split(";")) { const t = seg.trim().replace(/\.$/, ""); if (!t || !t.toLowerCase().includes(b)) continue; const r = says(t, b); if (r === "same") return { i, part: t, gloss: s.gloss, is: "same" }; if (r === "kind" && !kind) kind = { i, part: t, gloss: s.gloss, is: "kind" }; } // regex-ok: the dictionary's own separator between alternatives
    return kind;
  }
  // WordNet 3.0 (Princeton; local copy): a second giver. Same synset = same under that sense; antonym = opposite; hypernym path = one way.
  // Siblings under one broader word are NOT taken as opposite (teenager/youth, tourist/visitor are siblings there).
  const wn = (a, b, pos) => { const x = WN[`${pos}|${a}|${b}`]; if (x) return x; const y = WN[`${pos}|${b}|${a}`]; if (!y) return null; return { ...y, r: y.r === "narrower" ? "broader" : y.r === "broader" ? "narrower" : y.r }; };
  function slot(a, b, pos) {
    const w0 = a === b ? null : wn(a, b, pos);
    if (a === b) return { v: "SAME" };
    if (formOf(a, b, pos) || formOf(b, a, pos)) return { v: "SAME", why: "listed as a form" };
    const found = [[a, b], [b, a]].map(([x, y]) => [x, y, bare(x, y, pos)]).filter(([, , h]) => h);
    const options = found.filter(([, , h]) => h.is === "same").map(([x, y, h]) => ({ ids: [`meaning:${x}:wiktionary-${h.i + 1}:${y}`], text: `${x} #${h.i + 1} says just "${h.part}"` }));
    if (w0?.r === "same") options.push({ ids: [`meaning:${[a, b].sort()[0]}:wordnet:${w0.synset}`], text: `WordNet synset {${w0.synset}} (${a} / ${b})` });
    if (options.length) return { v: "SAME-IF", options };
    const kinds = found.filter(([, , h]) => h.is === "kind");
    if (kinds.length === 1) { const [x, y, h] = kinds[0]; return { v: "KIND", dir: x === a ? "narrower" : "broader", why: `${x} #${h.i + 1} is "${h.part.slice(0, 60)}": a kind of ${y}` }; }
    if (w0?.r === "opposite") return { v: "OPPOSITE", why: `WordNet antonyms: ${w0.synset}` };
    const ab = saysIs(a, b, pos), ba = saysIs(b, a, pos);
    if (ab.length && ba.length) return { v: "SAME-IF", options: [{ ids: [`meaning:${a}:wiktionary-${ab[0].i + 1}:${b}`, `meaning:${b}:wiktionary-${ba[0].i + 1}:${a}`], text: `${a} #${ab[0].i + 1} and ${b} #${ba[0].i + 1} each say the other` }] };
    if (ab.length || ba.length) return { v: "KIND", dir: ab.length ? "narrower" : "broader", why: ab.length ? `${a} is said to be a ${b}` : `${b} is said to be a ${a}` };
    if (w0?.r === "narrower" || w0?.r === "broader") return { v: "KIND", dir: w0.r, why: `WordNet: ${w0.synset}` };
    const failed = [...senses(a, pos), ...senses(b, pos)].map((s) => String(s.gloss ?? "")).filter((g) => g && [...unread.keys()].some((x) => g.includes(x)));
    return { v: "OPEN", ...(failed.length ? { gaps: [{ gap: "definitions_unread", count: failed.length, why: [...new Set(unread.values())].slice(0, 3) }] } : {}) };
  }
  /** the definitions heads of a word's first senses, for walking verb definitions (depth is the caller's) */
  const defines = (w, pos, n = 3) => senses(w, pos).slice(0, n).flatMap((s) => (s.gloss ? headsOfGloss(s.gloss, pos) : []));
  const glosses = (w, pos) => senses(w, pos).map((s) => s.gloss).filter(Boolean);
  return { slot, defines, glosses, unread: () => new Map(unread), want: (words) => lex.want(words) };
}
