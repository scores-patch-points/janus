#!/usr/bin/env node
// janus/native/organs/word-kin.mjs: WHAT A WORD IS KIN TO, by WordNet 3.0 (Princeton; its licence is in the file and in the answer): the English words that share one of its meanings, and the doings that say it.
// janus relates; it calls nobody the same. Which kin counts for what, and for whom, is the asker's (penelope organs/names-of.mjs).
//   kin("deny", "verb") -> the same of a doing: the verbs that share a meaning with it (does: none)
//   kin("slavery") -> { word, means: [how WordNet explains it, sense by sense], same: [{ word, own, its, means }], does: [{ word, sense, means, why }], giver }
//     same   a noun in one set with it. own, its: which of the asked word's meanings and which of the other's that set is, 1 being the first (so a tie by an out-of-the-way meaning of either can be told)
//     does   a verb. why "derived": WordNet ties a meaning of it to one of the noun's (own: which, the first it is tied to); "named": the words that explain it have the noun, or a noun in one set with its. `means` is that explanation, for whoever
//            reads it: "free from slavery" names slavery too, and says the contrary
// Answered on the log by asked-cut.mjs, as "kin". Other word-tie giver: word-ties.mjs (two given words, WordNet handed in).
// TYPED GAPS: English only. A meaning no other word shares has no kin here. Built by build-wordnet.py from the giver's own file.
import fs from "node:fs"; import { brotliCompressSync, brotliDecompressSync, constants as Z } from "node:zlib"; import { fileURLToPath } from "node:url";
const FILE = new URL("../data/wordnet-3.0.json.br", import.meta.url); let held = null;
function opened() {
  if (held) return held; const { synsets, source } = JSON.parse(brotliDecompressSync(fs.readFileSync(FILE)).toString("utf8")), of = new Map();
  synsets.forEach((s, i) => { for (const [w, n] of s[1]) { const k = `${s[0]}|${w}`; (of.get(k) ?? of.set(k, []).get(k)).push([n, i]); } });
  return held = { synsets, of, giver: source };
}
const tokens = (g) => new Set([...new Intl.Segmenter("en", { granularity: "word" }).segment(g.toLowerCase())].filter((x) => x.isWordLike).map((x) => x.segment));
let glossed = null; const saying = () => glossed ??= opened().synsets.flatMap((s, i) => (s[0] === "v" ? [[i, tokens(s[2])]] : []));
export function kin(word, p = "noun") {
  const { synsets: S, of, giver } = opened(), w = String(word).toLowerCase(), mine = [...(of.get(`${p === "verb" ? "v" : "n"}|${w}`) ?? [])].sort((a, b) => a[0] - b[0]), same = [], does = new Map();
  for (const [own, i] of mine) { for (const [x, its] of S[i][1]) if (x !== w) same.push({ word: x, own, its, means: S[i][2] }); if (p !== "verb") for (const d of S[i][3]) if (S[d][0] === "v") for (const [x, sense] of S[d][1]) if (!does.has(`${x}|${d}`)) does.set(`${x}|${d}`, { word: x, sense, own, means: S[d][2], why: "derived" }); }
  if (p !== "verb") { const names = new Set([w, ...same.map((x) => x.word)]); for (const [i, t] of saying()) if ([...names].some((x) => t.has(x))) for (const [x, sense] of S[i][1]) if (!does.has(`${x}|${i}`)) does.set(`${x}|${i}`, { word: x, sense, means: S[i][2], why: "named" }); }
  return { word: w, means: mine.map(([, i]) => S[i][2]), same, does: [...does.values()], giver };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const [a, b] = process.argv.slice(2);
  if (a === "--pack") { const t = Buffer.from(JSON.stringify(JSON.parse(fs.readFileSync(b, "utf8")))); fs.writeFileSync(FILE, brotliCompressSync(t, { params: { [Z.BROTLI_PARAM_QUALITY]: 11, [Z.BROTLI_PARAM_LGWIN]: 24, [Z.BROTLI_PARAM_SIZE_HINT]: t.length } })); console.log(fs.statSync(FILE).size); }
  else console.log(JSON.stringify(kin(a, b), null, 1)); }
