// janus/native/organs/concepts-by-place.mjs — A CONCEPT IS WHAT STANDS AT ITS PLACES, AND NO WORD IS IN IT (owner, 2026-12-30: "she needs to have a nameless level of the concepts tied to the omnilingual spans";
// "we need to assume things are in one language at a time"). For one text whose places are the same in every edition (the paragraphs of the Articles of a declaration).
//   layLanguage(held, { text, of, language, things }) → { held, joined, born, open, once }      pure; `held` is not changed, what comes back is a new list
//     text       what names the text; of: how many places it has
//     things     [[handle, [place, ...]], ...] of ONE language: one dictionary form and where it stands. The handle is the caller's; it is kept as an alias and never looked into
//     held       [{ id, born: { language, places }, places, aliases: [[language, handle, places], ...] }], [] before the first language
//     joined / born   ids that took a thing of this language / that began with it;   open: handles place cannot settle;   once: how many things stand at one place only
// ONE LANGUAGE AT A TIME. The first language's things are the concepts; each next language's things are laid to those held. All languages thrown together ran into one lump (measured, below).
// A THING IS LAID TO A CONCEPT when each is the other's best by the chance of sharing so many places (hypergeometric). A tie is no best: it stays open. So a concept has at most one thing of a language.
// AN ID IS GIVEN AT BIRTH AND KEPT: the hash of the text's name and the places it was born with. A language laid later adds aliases and may move `places` (where more than half its things stand); it never renames.
// A LANGUAGE LAID TWICE is taken out first and laid anew: its reader may have changed. A concept it leaves empty keeps its id and its places.
// MEASURED (nominated by place only; the check is the pinned Wiktionary, which this never sees): eval/concepts-by-place/RESULT.md.
// TYPED GAPS: two things of a language with the same places cannot be parted ("political", "status"): open. A thing that stands once is not laid. That the places are the same in every edition is told by the caller, not found.
//   Which language comes first still matters: ids agree only between logs that heard the languages in one order. One text only: whether two texts hold one concept is not asked here.
import { createHash } from "node:crypto";
const EVEN = 1e-9; // what two sums of floats may differ by and still be one chance
const LOG = [0, 0]; const logOf = (n) => { while (LOG.length <= n) LOG.push(LOG.at(-1) + Math.log(LOG.length)); return LOG[n]; }, ways = (n, k) => (k < 0 || k > n ? -Infinity : logOf(n) - logOf(k) - logOf(n - k));
/** ln of the chance that two things standing at a and b of n places share k or more of them */
export function chance(n, a, b, k) { let s = 0; for (let x = k; x <= Math.min(a, b); x++) s += Math.exp(ways(a, x) + ways(n - a, b - x) - ways(n, b)); return Math.log(Math.min(1, s)); }
const idOf = (text, places, nth) => `concept:${createHash("sha256").update(JSON.stringify([text, [...places].sort(), nth])).digest("hex").slice(0, 24)}`;
function bestOf(x, list, of, memo) { let low = -EVEN, who = -1, tie = false; list.forEach((y, i) => { let k = 0; for (const p of x) if (y.has(p)) k++; if (!k) return; const key = `${x.size},${y.size},${k}`; let c = memo.get(key); if (c === undefined) memo.set(key, c = chance(of, x.size, y.size, k)); if (c < low - EVEN) { low = c; who = i; tie = false; } else if (who >= 0 && Math.abs(c - low) <= EVEN) tie = true; }); return { who: tie ? -1 : who, tie }; }
const settled = (c) => { const n = new Map(); for (const [, , ps] of c.aliases) for (const p of ps) n.set(p, (n.get(p) ?? 0) + 1); const most = [...n].filter(([, k]) => k * 2 > c.aliases.length).map(([p]) => p).sort(); return most.length ? { ...c, places: most } : c; };

export function layLanguage(held, { text, of, language, things }) {
  if (!text || !language) throw new TypeError("layLanguage: which text and which language must be said"); if (!Number.isInteger(of) || of < 2) throw new TypeError("layLanguage: how many places the text has (`of`) must be said");
  const T = things.map(([handle, places]) => ({ handle, at: new Set(places.map(String)) })), seen = new Set(T.flatMap((t) => [...t.at])); if (seen.size > of) throw new RangeError(`layLanguage: ${seen.size} places are named, of ${of}`); if (new Set(T.map((t) => t.handle)).size < T.length) throw new TypeError("layLanguage: one handle was given twice");
  const C = held.map((c) => (c.aliases.some(([l]) => l === language) ? settled({ ...c, aliases: c.aliases.filter(([l]) => l !== language) }) : c)), again = T.filter((t) => t.at.size > 1), sets = C.map((c) => new Set(c.places)), memo = new Map(), joined = [], born = [], open = [];
  const same = new Map(); for (const t of again) { const k = JSON.stringify([...t.at].sort()); same.set(t, k); same.set(k, (same.get(k) ?? 0) + 1); }
  const to = again.map((t) => bestOf(t.at, sets, of, memo)), back = sets.map((s) => bestOf(s, again.map((t) => t.at), of, memo).who), out = C.slice(), births = new Map(); for (const c of C) { const k = JSON.stringify([...c.born.places].sort()); births.set(k, (births.get(k) ?? 0) + 1); }
  again.forEach((t, i) => { const places = [...t.at].sort(), k = same.get(t); if (same.get(k) > 1) return open.push(t.handle); const { who } = to[i];
    if (who >= 0 && back[who] === i) { out[who] = settled({ ...C[who], aliases: [...C[who].aliases, [language, t.handle, places]] }); return joined.push(C[who].id); }
    const nth = births.get(k) ?? 0; births.set(k, nth + 1); const id = idOf(text, places, nth); out.push({ id, born: { language, places }, places, aliases: [[language, t.handle, places]] }); born.push(id); });
  return { held: out, joined, born, open, once: T.length - again.length };
}
