// janus/native/organs/cue-transfer.mjs — WHAT A FUNCTION WORD OF ANOTHER LANGUAGE CAN MEAN, carried over the hyperlexicon's translation links (2026-11-29).
//
// reasoning-flow.js needs, per language, only what each function word CAN mean (a subordinator's senses, a modal's). English has a received table
// (priors/reasoning-cues-eng.json). Another language has none, and English is never applied to it (THE LAW OF TEXT). This organ derives one from a
// GIVER: the hyperlexicon's translation links (janus native/organs/hyperlexicon/, the channel `link:translation`, each link carrying its giver).
//
//   for each candidate word t of the target language (the caller hands them: e.g. the SCONJ, CCONJ and AUX lemmas of the language's UD grammar),
//   and each English cue word c of the source table,
//     shared(t, c) = | translation ball of t  ∩  translation ball of c |   (channel-fold.mjs balls at radius 1, each in its own language), plus 1
//                    when t's ball holds c's own lemma node, and 1 when c's ball holds t's (a direct link, written on either entry);
//     its NULL = the same count of t against null English words matched to c's ball size (seeded; the same p95 rule as word-evidence.mjs).
//   t inherits c's senses when shared(t, c) > the null's p95. Several cues passing with different senses are kept, all of them: the flow will
//   contest them, and the record decides. Every entry keeps its evidence (shared, null p95, n) and the store's head.
//
// The output is a ReasoningCues@1 table with standing DERIVED and the hyperlexicon as its giver, never mixed into the received English one.
// With no store the answer is the typed gap `hyperlexicon-absent`, never an empty table. Pure: the store handle is injected (anything with
// answer(ask) in the shape of hyperlexicon/bin.mjs: ops "names" and "relations").
import { makeFold, lemmaNodes } from "./hyperlexicon/channel-fold.mjs";

export const CUE_TRANSFER_SCHEMA = "CueTransfer@1";
const CLASSES = ["connectives", "coordinators", "modals", "sentence_adverbs", "attitudes", "quantifiers", "inference_adverbs"];
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/**
 * transferCues({ store, source, target, candidates, nullPool, nulls, seed, head }) -> { table } | { gap }
 *   store       the hyperlexicon handle (answer(ask)), or null -> { gap: "hyperlexicon-absent" }
 *   source      the English ReasoningCues@1 json (what each English cue CAN mean)
 *   target      the target language code as the store writes it (e.g. "fr")
 *   candidates  { word: class } the target words to place, each with the class it is asked under (connectives, modals, ...)
 *   nullPool    English words the null is drawn from (the caller's, any order; it is seeded here)
 */
export function transferCues({ store, source, target, candidates, nullPool = [], nulls = 40, seed = 20261129, head = null, sourceLang = "en" } = {}) {
  if (!store || typeof store.answer !== "function") return { gap: "hyperlexicon-absent", why: "no hyperlexicon store or door was handed in; the table for this language is not derived and English is not applied to it" };
  if (!source || source.schema !== "ReasoningCues@1") return { gap: "no_source_cues" };
  const foldT = makeFold(store, { lang: target }), foldS = makeFold(store, { lang: sourceLang });
  const ballT = (w) => foldT.ball(w, 1).nodes, ballS = (w) => foldS.ball(w, 1), lemmaS = (w) => new Set(lemmaNodes(store, w, sourceLang));
  // a direct link counts from either side: most languages' words carry no links of their own in the store, and the tie is written once, on the English entry
  const lemT = new Map(), lemmaT = (w) => { if (!lemT.has(w)) lemT.set(w, lemmaNodes(store, w, target)); return lemT.get(w); };
  const shared = (t, c) => { const A = ballT(t), B = ballS(c).nodes; let n = 0; for (const x of A) if (B.has(x)) n += 1; for (const l of lemmaS(c)) if (A.has(l)) n += 1; for (const l of lemmaT(t)) if (B.has(l)) n += 1; return n; };
  // the null: English words of a ball size near c's, in one seeded order (p95 as word-evidence.mjs takes it)
  const r = mulberry(seed), pool = [...nullPool]; for (let i = pool.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const sizeS = new Map(pool.map((w) => [w, ballS(w).nodes.size]));
  const nullOf = (t, c) => {
    const s = ballS(c).nodes.size, near = pool.filter((w) => w !== c && sizeS.get(w) > 0).sort((a, b) => Math.abs(sizeS.get(a) - s) - Math.abs(sizeS.get(b) - s)).slice(0, nulls);
    const xs = near.map((w) => shared(t, w)).sort((a, b) => a - b);
    return { n: xs.length, p95: xs.length ? xs[Math.min(xs.length - 1, Math.ceil(0.95 * xs.length) - 1)] : null, mean: xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null };
  };
  const table = { schema: "ReasoningCues@1", language: target, standing: "derived", givers: [{ id: "hyperlexicon:link:translation", head, how: "translation-ball overlap over a size-matched English null, p95" }], derivedFrom: source.language, entries: {} };
  for (const k of CLASSES) table[k] = {};
  const refused = [];
  for (const [t, cls] of Object.entries(candidates ?? {})) {
    if (!CLASSES.includes(cls)) { refused.push({ word: t, why: "unknown_class" }); continue; }
    if (ballT(t).size === 0 && lemmaT(t).length === 0) { refused.push({ word: t, why: "no_translation_links" }); continue; }
    const passed = [];
    for (const [c, senses] of Object.entries(source[cls] ?? {})) {
      const s = shared(t, c); if (s === 0) continue;
      const nl = nullOf(t, c); if (nl.p95 === null) continue;
      if (s > nl.p95) passed.push({ from: c, senses, shared: s, null: nl });
    }
    if (!passed.length) { refused.push({ word: t, why: "no_cue_above_null" }); continue; }
    table[cls][t] = [...new Set(passed.flatMap((p) => p.senses))];
    table.entries[t] = { class: cls, evidence: passed.map((p) => ({ from: p.from, shared: p.shared, nullP95: p.null.p95, nullN: p.null.n })) };
  }
  return { schema: CUE_TRANSFER_SCHEMA, table, refused };
}
