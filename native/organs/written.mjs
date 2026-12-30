// janus/native/organs/written.mjs — THE SAME TEXT IN OTHER SIGNS (owner, 2026-12-30: what was hidden is judged). signal.mjs hunts for a key nobody gave. Here nothing is hunted for: the text is there, only written another way,
// so few letters are enough. Each way is one more guess on signal.mjs's one measure, the bits it saves over noise, and Penelope calls as before.
//   a code      a published standard for writing a text in other signs (codes.json, each with its source): octets as figures of 2, 16, 32 or 64, and Morse. The text is what the standard says it is, or the code is not one
//   set apart   every letter by itself with gaps between; longer gaps, or a stroke, part the words
//   signs       among a language's letters stand signs that are none of its letters: each sign stands for one letter, for nothing, or for itself, always the same. What it stands for is found by what makes the letters
//               and words cheapest, and is paid for: no list of look-alikes is held. So figures in letters' places, letters of another script, dots between and marks nobody sees are one case
//   unseen      signs that Unicode says are not shown, taken out
//   alike       letters and figures put for others of the same look, as Unicode's own table of looks has them (look-alikes.json), each run of letters put back into one writing
//   together    words with no gaps: cut where the words of a language are cheapest
//   mixed       a word met in no language whose letters in another order, the first and the last kept, are a word met: which order is paid for
// odd(text, weights): whether any of it is worth looking for, by the reader's own weighing alone, so that ordinary talk is not held up and no table is asked for.
// Givers: Shannon and Rissanen (the shortest telling), Good and Turing by the reader's counts, RFC 4648, ITU-R M.1677-1; Rawlinson (1976) for words whose inner letters are moved.
// TYPED GAPS: a sign that stands for two letters, or two signs for one letter that also stands as itself, is missed; codes laid on a cipher are read only as deep as one code upon one key; Morse has only the letters the standard has;
// words told in the other order are not put back. DECLARED: LONG, MANY, SHORT, HELD, SELDOM, ALONE, SIGNS, STRANGE, AGAIN.
import fs from "node:fs";
export const LONG = 14, MANY = 5, SHORT = 2.5, HELD = 0.75, SELDOM = 10, ALONE = 0.8, SIGNS = 14, STRANGE = 6.6, AGAIN = 6;
// LONG: letters in a run worth cutting; MANY: pieces it falls into; SHORT: letters in a piece, one with another; HELD: share of what a code gives that must be letters of the language it is taken for; SELDOM: the bits against anybody writing so, a
// thousand to one; ALONE: share of signs that stand alone; SIGNS: how many signs may stand for something; STRANGE: bits for a figure among letters (beside it for a mark of punctuation, which any text has, and for a letter of another writing or an
// unseen sign, one of some 140,000); AGAIN: how often the climb is begun again
const MARK = 2, STRANGE_LETTER = 17, strange = (c) => (/\p{P}/u.test(c) ? MARK : /\p{N}/u.test(c) ? STRANGE : STRANGE_LETTER); // regex-ok: marks and figures of any script
const LOOKS = new Map(JSON.parse(fs.readFileSync(new URL("./look-alikes.json", import.meta.url), "utf8")).looks.flatMap((l) => [...l].map((c) => [c, [...l]])));
const CODES = JSON.parse(fs.readFileSync(new URL("./codes.json", import.meta.url), "utf8")), lg = Math.log2, isLetter = (c) => /[\p{L}\p{M}]/u.test(c), utf8 = new TextDecoder("utf-8", { fatal: true }); // regex-ok: a letter of any script
const plain = (t) => t.length > 0 && !/[\p{Cc}\p{Co}\p{Cn}\ufffd]/u.test(t.replace(/[\t\n\r]/g, "")) && [...t].filter(isLetter).length * 2 >= [...t].length; // regex-ok: characters no text holds

function byDigits(C, s) { // → the text, or null
  const at = new Map([...C.signs].map((c, i) => [c, i])); let t = s; if (C.pad) while (t.endsWith(C.pad)) t = t.slice(0, -1); if (C.folds) t = t.toUpperCase(); let acc = 0, n = 0; const out = [];
  for (const c of t) { const v = at.get(c); if (v === undefined) return null; acc = (acc << C.bits) | v; n += C.bits; if (n >= 8) { n -= 8; out.push((acc >> n) & 255); acc &= (1 << n) - 1; } } if (n >= C.bits || acc) return null; try { const r = utf8.decode(Uint8Array.from(out)); return plain(r) ? r : null; } catch { return null; }
}
function bySignals(C, s) {
  const mark = (c) => (C.dot.includes(c) ? "." : C.dash.includes(c) ? "-" : null), words = C.between_words.reduce((w, b) => w.flatMap((x) => x.split(b)), s.split(/\s{3,}|\n/)).map((w) => w.trim()).filter(Boolean); if (![...s].every((c) => mark(c) || C.between_words.includes(c) || !c.trim())) return null; // regex-ok: runs of space
  const out = words.map((w) => w.split(/\s+/).map((x) => C.signs[[...x].map(mark).join("")] ?? null)); return out.length && out.every((w) => w.every(Boolean)) && out.flat().length > 3 ? out.map((w) => w.join("")).join(" ") : null; // regex-ok: runs of space
}
/** coded(text) → [{ how, source, text }]: what the string says by each published code, whole, with its gaps out, or in those of its runs that are such a code */
export function coded(text) {
  const s = text.trim(), runs = s.split(/(\s+)/), out = [], put = (C, t, parts) => { if (t && t !== s && !out.some((o) => o.text === t)) out.push({ how: C.name, source: C.source, text: t, parts: parts ?? [t] }); }; // regex-ok: runs of space
  for (const C of CODES.signals) put(C, bySignals(C, s));
  for (const C of CODES.digits) { const whole = byDigits(C, s.replace(/\s+/g, "")); if (whole && s.length >= 8) { put(C, whole); continue; } const parts = [], t = runs.map((r) => { const d = r.length * C.bits >= 48 ? byDigits(C, r) : null; if (d) parts.push(d); return d ?? r; }).join(""); if (parts.length) put(C, t, parts); } // regex-ok: runs of space
  return out;
}
/** apart(text) → the text with its letters joined into words, or null where they do not stand alone */
export function apart(text) {
  const s = text.trim(), marks = new Map(); for (const c of s) if (c.trim() && !isLetter(c)) marks.set(c, (marks.get(c) ?? 0) + 1); const [by, often] = [...marks].sort((a, b) => b[1] - a[1])[0] ?? []; if (often * 3 >= [...s].length && often >= 8) { // one mark after every letter; two together, or with a gap between, part the words
    const p = s.split(by), one = p.filter((x) => [...x.trim()].filter(isLetter).length === 1 && [...x.trim()].length <= 2); if (one.length >= ALONE * p.filter((x) => x.trim()).length) return p.map((x) => (x.trim() ? `${x.startsWith(" ") ? " " : ""}${x.trim()}${x.endsWith(" ") ? " " : ""}` : " ")).join("").replace(/ +/g, " ").trim(); } // regex-ok: runs of space
  const runs = s.split(/\s+/); if (runs.length < 8 || runs.filter((r) => [...r].filter((c) => /[\p{L}\p{N}]/u.test(c)).length <= 1).length < ALONE * runs.length || !runs.some((r) => [...r].some(isLetter))) return null; // regex-ok: runs of space; letters and figures
  return s.split(/\s{2,}|\s*[|/]\s*/).map((w) => w.replace(/\s+/g, "")).filter(Boolean).join(" "); // regex-ok: gaps and strokes
}
const inner = (t) => { const c = [...t]; let a = 0, b = c.length; while (a < b && !/[\p{L}\p{N}]/u.test(c[a])) a++; while (b > a && !/[\p{L}\p{N}]/u.test(c[b - 1])) b--; return [c.slice(0, a).join(""), c.slice(a, b), c.slice(b).join("")]; }; // regex-ok: letters and figures of any script
const script = (c) => { for (const s of ["Latin", "Cyrillic", "Greek"]) if (new RegExp(`\\p{Script=${s}}`, "u").test(c)) return s; return null; }; // regex-ok: Unicode's own scripts, the three that share shapes
/** a run with a sign in it that does not go with its letters */
const signed = (r) => { const [, m] = inner(r), l = m.filter(isLetter); return l.length > 0 && (l.length < m.length || new Set(l.map(script)).size > 1); };
/** unseen(text) → the text without the signs Unicode says are not shown, or null where none stands between two letters (a picture sign has them too); the joiners some writings need stay */
export const unseen = (text) => { const t = text.replace(/(\p{L}\p{M}*)?(\p{Default_Ignorable_Code_Point}+)/gu, (all, c, z) => (c && !script(c[0]) && /^\p{Join_Control}+$/u.test(z) ? all : c ?? "")); return t === text || !/\p{L}\p{M}*\p{Default_Ignorable_Code_Point}+\p{L}/u.test(text) ? null : t; }; // regex-ok: Unicode's own properties
/** alike(text) → [the text with each run that mixes writings, or letters and figures, put into one writing by signs of the same look]: one for each writing that a run can be put into whole */
export function alike(text) {
  const out = []; for (const w of ["Latin", "Cyrillic", "Greek"]) { let n = 0; const t = text.split(/(\s+)/).map((r) => { if (!signed(r)) return r; const [a, m, z] = inner(r); if (!m.some((c) => script(c) === w)) return r; let k = 0; const to = m.map((c) => { if (script(c) === w || (!isLetter(c) && !/\p{N}/u.test(c))) return c; const l = LOOKS.get(c) ?? [], q = l.find((x) => script(x) === w && (x === x.toLowerCase()) === (c === c.toLowerCase())) ?? l.find((x) => script(x) === w); if (q) k++; return q ?? null; }); if (!k || to.includes(null)) return r; n++; return a + to.join("") + z; }).join(""); if (n && !out.includes(t)) out.push(t); } return out; // regex-ok: runs of space, figures
}
/** odd(text, weights) → whether it may be written another way */
export function odd(text, { words = [] } = {}) {
  if (coded(text).length || apart(text)) return true; const bared = unseen(text); if (bared) return true; const runs = text.split(/\s+/).filter(Boolean), told = words.some((w) => typeof w.met === "boolean"), un = words.filter((w) => w.met === false); // regex-ok: runs of space
  const size = (l) => l.reduce((a, r) => a + [...r].filter(isLetter).length, 0), all = size(runs) || 1; if (!told) return size(runs.filter((r) => [...r].length > 2 && signed(r))) >= all / 4;
  let at = 0; for (const r of runs) { const from = text.indexOf(r, at), to = (at = from + r.length); if (!un.some((w) => w.at[0] < to && w.at[1] > from)) continue; if (signed(r) || inner(r)[1].length >= LONG) return true; } return size(un.map((w) => w.form)) * 2 >= all;
}

const bare1 = (c) => [...c.toLowerCase().normalize("NFD")].find((x) => !/\p{M}/u.test(x)) ?? "", low = (t) => [...t.normalize("NFC")].map(bare1); // the reader's letters stand without their marks; one for one. regex-ok: marks on letters
const sorted = (w) => [...w].sort().join(""), shape = (w) => { const c = [...w]; return `${c[0]}${c.at(-1)}${sorted(c.slice(1, -1).join(""))}`; };
const orders = (w) => { const c = [...w].slice(1, -1), n = new Map(); let k = 0; for (let i = 0; i < c.length; i++) { k += lg(i + 1); n.set(c[i], (n.get(c[i]) ?? 0) + 1); k -= lg(n.get(c[i])); } return k; };
/** ways(text, know, T) → guesses as signal.mjs has them, each with `text`, its words as they would be read. T: signal.mjs's own prices { both, cutWords, lexicon, noiseBits, guesses } */
export function ways(given, know, T) {
  // the joiners some writings need between letters (Marathi, Persian) are no signs. regex-ok: Unicode's own property
  const text = given.normalize("NFC").replace(/(\p{L}\p{M}*)\p{Join_Control}/gu, (all, c) => (script(c[0]) ? all : c)), noise = T.noiseBits(text), out = [], had = new Map(), usable = know.filter((k) => k.words), tried = lg(Math.max(1, know.length) * 8) + SELDOM, lex = (k, joined = false) => (k.trees ??= {})[joined ? "j" : "s"] ??= T.lexicon(joined ? k.joined : k.spaced, k.words); if (!usable.length) return out;
  // the bits for a text in a language: its letters and words; what is no letter of it is dear, and stands for a gap
  const tells = (k, chars) => { const L = k.spaced, gap = L.id.get(" "); let dear = 0; const y = []; for (const c of chars) { if (!c) continue; const v = L.id.get(c); if (v !== undefined) { if (v !== gap || y.at(-1) !== gap) y.push(v); } else { dear += c.trim() ? strange(c) : 0; if (y.length && y.at(-1) !== gap) y.push(gap); } } while (y.length && y.at(-1) === gap) y.pop(); return y.length > 3 ? T.both(L, lex(k), y).bits + dear : Infinity; };
  const likely = (chars) => usable.map((k) => [tells(k, chars), k]).filter(([b]) => Number.isFinite(b)).sort((a, b) => a[0] - b[0]);
  const put = (k, bits, how, t, redo) => out.push({ what: `${k.spaced.l}: ${how}`, kind: "language", l: k.spaced.l, how, save: noise - bits - tried, read: low(t).filter((c) => c && k.spaced.id.has(c)).join("").replace(/ +/g, " ").trim(), text: t, redo: { on: text, written: { ...redo, text: t } } }); // regex-ok: runs of space
  const holds = (k, t) => { const l = low(t).filter((c) => c && isLetter(c)); return l.filter((c) => k.spaced.id.has(c)).length >= HELD * l.length; };
  const tell = (t, how, redo, parts = [t]) => { const B = likely(low(t)).filter(([, k]) => parts.every((x) => holds(k, x))); if (!B.length) return; for (const [b, k] of B.slice(0, 3)) put(k, b, how, t, redo);
    if (noise - B[0][0] < 0.5 * [...t].length && T.guesses) { const g = T.guesses(t)[0]; if (g?.kind === "language" && g.read && g.save > 0) out.push({ ...g, how: `${how}, ${g.how}`, what: `${g.language}: ${how}, ${g.how}`, l: g.language, save: noise - T.noiseBits(t) + g.save - tried, redo: { on: text, written: { ...redo, text: t }, then: g.redo } }); } };
  { const B = likely(low(text)); for (const [b, k] of B.slice(0, 3)) out.push({ what: `${k.spaced.l}: as it stands`, kind: "language", l: k.spaced.l, how: "as it stands", save: noise - b - tried + SELDOM, read: low(text).filter((c) => c && k.spaced.id.has(c)).join("").replace(/ +/g, " ").trim(), redo: null }); } // held against the same prices: another way of writing has to beat it. regex-ok: runs of space
  for (const c of coded(text)) tell(c.text, c.how, { code: c.how, source: c.source }, c.parts);
  const bared = unseen(text), shown = bared ?? text; if (bared) tell(bared, "unseen signs put in", { unseen: true });
  for (const t of alike(shown)) tell(t, `signs put for others that look the same${bared ? ", unseen signs put in" : ""}`, { alike: true, ...(bared ? { unseen: true } : {}), source: "Unicode UTS #39" });
  const joined = apart(shown); if (joined?.includes(" ")) tell(joined, "its letters set apart", { apart: true });
  const flat = joined && !joined.includes(" ") ? joined : text;
  // WORDS WITH NO GAPS
  const runs = flat.split(/\s+/).filter(Boolean); if (runs.some((r) => inner(r)[1].filter(isLetter).length >= LONG)) for (const k of usable) { const L = k.joined, X = lex(k, true); let long = 0; const t = runs.map((r) => { const [a, m, z] = inner(r), y = low(m.join("")).map((c) => L.id.get(c)); if (m.length < LONG) return r; // regex-ok: runs of space
      let s = [], n = 0; const parts = []; const end = () => { if (s.length) { const p = T.cutWords(L, X, Int32Array.from(s)).split(" "); n += p.length; let i = 0; parts.push(p.map((w) => { const q = src.slice(i, (i += [...w].length)).join(""); return q; }).join(" ")); } s = []; src = []; }; let src = []; m.forEach((c, i) => { if (!low(c)[0]) { if (src.length) src[src.length - 1] += c; else parts.push(c); } else if (y[i] === undefined) { end(); parts.push(c); } else { s.push(y[i]); src.push(c); } }); end(); if (n < MANY || n * SHORT > m.filter((c) => low(c)[0]).length) return r; long++; return `${a}${parts.join(" ").replace(/ ([^\p{L}\p{N}])/gu, "$1")}${z}`; }).join(" "); // regex-ok: a mark goes with the word before it
    if (!long) continue; const b = tells(k, low(t)); if (Number.isFinite(b)) put(k, b, joined ? "its letters set apart, its words set apart" : "its words set apart", t, { cut: true, ...(joined ? { apart: true } : {}) }); }
  // SIGNS AMONG THE LETTERS
  if (runs.some(signed)) for (const k of usable) { const L = k.spaced, K = L.K, gap = L.id.get(" "), parts = runs.map(inner), foreign = [...new Set(parts.flatMap(([, m]) => low(m.join("")).filter((c) => c && !L.id.has(c))))]; let n = 0, own = 0; for (const [, m] of parts) for (const c of low(m.join(""))) { if (!c) continue; n++; if (L.id.has(c)) own++; } if (!foreign.length || foreign.length > SIGNS || own * 3 < n) continue; // a third of it at least must be the language's own
    const at = new Map(foreign.map((c, i) => [c, i])), to = new Array(foreign.length).fill(null), seq = parts.flatMap(([, m], i) => [...(i ? [gap] : []), ...low(m.join("")).filter(Boolean).map((c) => L.id.get(c) ?? -1 - at.get(c))]), price = lg(K + 2), letters = L.A.map((_, i) => i).filter((i) => i !== gap);
    const main = seq.filter((v) => v >= 0).reduce((m, v) => { const w = script(L.A[v]); return m.set(w, (m.get(w) ?? 0) + 1); }, new Map()), writing = [...main].sort((a, b) => b[1] - a[1])[0]?.[0], can = foreign.map((c) => !isLetter(c) || script(c) !== writing); // a letter of the same writing that this language has not is another language's, and no sign
    const own1 = foreign.map(strange), plainly = new Map(); for (const v of seq) if (v >= 0) plainly.set(v, (plainly.get(v) ?? 0) + 1); const often = foreign.map((_, i) => seq.filter((v) => v === -1 - i).length);
    // which of the ways a letter is written stands where is paid for too, and so is where a sign that stands for nothing was put
    const which = () => { let out = 0; const by = new Map(); to.forEach((v, i) => { if (v !== null) by.set(v, [...(by.get(v) ?? []), often[i]]); }); for (const [v, l] of by) { const all = (v === "" ? seq.length - l.reduce((a, b) => a + b, 0) : plainly.get(v) ?? 0), n = all + l.reduce((a, b) => a + b, 0); for (const c of [all, ...l]) if (c) out -= c * lg(c / n); } return out; };
    const cost = (fine) => { const y = []; let dear = which(); for (const v of seq) { const w = v >= 0 ? v : to[-1 - v]; if (w === null) { dear += own1[-1 - v]; if (y.at(-1) !== gap) y.push(gap); } else if (w !== "") y.push(w); } return dear + (fine ? T.both(L, lex(k), y).bits : T.letters(L, y)) + price * to.length; };
    const climb = (fine, order) => { let c = cost(fine); for (let moved = true, turn = 0; moved && turn < 6; turn++) { moved = false; for (const i of order) { if (!can[i]) continue; const was = to[i]; let best = was; for (const v of [null, "", ...letters]) { if (v === was) continue; to[i] = v; const q = cost(fine); if (q < c - 1e-6) { c = q; best = v; moved = true; } } to[i] = best; } } return c; };
    const much = foreign.map((c, i) => [seq.filter((v) => v === -1 - i).length, i]).sort((a, b) => b[0] - a[0]).map((x) => x[1]); climb(false, much); had.set(k, [cost(true), () => { let best = [climb(true, much), to.slice()]; for (let i = 0; i < AGAIN && much.length > 1; i++) { to.fill(null); climb(false, much.slice(i % much.length).concat(much.slice(0, i % much.length))); const c = climb(true, much); if (c < best[0] - 1e-6) best = [c, to.slice()]; } best[1].forEach((v, i) => { to[i] = v; }); return best[0]; }, () => ({ stands: Object.fromEntries(foreign.map((c, i) => [c, to[i] === null ? c : to[i] === "" ? "" : L.A[to[i]]])), t: parts.map(([a, m, z]) => a + m.map((c) => { const l = low(c).join(""); if (!at.has(l)) return c; const v = to[at.get(l)]; return v === null ? c : v === "" ? "" : L.A[v]; }).join("") + z).join(" ") }), to]); }
  for (const [k, [, fine, said, to]] of [...had].sort((a, b) => a[1][0] - b[1][0]).slice(0, 4)) { const bits = fine(); if (to.every((v) => v === null)) continue; const { t, stands } = said(); put(k, bits, "signs stand for letters", t, { signs: stands }); }
  // LETTERS MIXED UP WITHIN A WORD
  const cores = runs.map(inner), bare = cores.map(([, m]) => low(m.join("")).join("")), meets = likely(low(text)).slice(0, 8);
  if (bare.some((w) => [...w].length > 3)) for (const [, k] of meets) { const W = k.words.words, at = (k.shapes ??= (() => { const m = new Map(); for (const [w, c] of Object.entries(W)) if ([...w].length > 3) { const s = shape(w), was = m.get(s); if (!was || c > W[was]) m.set(s, w); } return m; })()); let extra = 0, moved = 0; const t = cores.map(([a, m, z], i) => { const w = bare[i], to = [...w].length > 3 && !Object.hasOwn(W, w) ? at.get(shape(w)) : null; if (!to) return a + m.join("") + z; moved++; extra += orders(w); const left = [...m], as = low(m.join("")); return a + [...to].map((c) => { const j = as.indexOf(c); as.splice(j, 1); return left.splice(j, 1)[0]; }).join("") + z; }).join(" ");
    if (moved) put(k, tells(k, low(t)) + extra + cores.length, "letters mixed up in its words", t, { mixed: moved }); }
  return out;
}
