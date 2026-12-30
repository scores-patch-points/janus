// janus/native/organs/signal.mjs — WHAT IS IN THIS? (owner, 2026-12-29: "give her text that is in cipher and just stray data and have her use all her Janus skills to find the signal from noise, NL is just one
// of her capacities".) Guesses about a string compete on one measure: the bits it takes to say all of it, each symbol priced before it is seen, the guess's own key paid for. Noise is each symbol by its own
// frequency. What saves bits over that holds something; nothing here says which guess is taken (Penelope calls) and no kind of string is told to it.
//   order      each symbol told by the ones before it, by its place in a round, by what stood so many places back; numbers told by the ones before them
//   language   the symbols as letters of a language, through undoings laid one on another: other letters stood for, shifts by a key, read backwards, by columns, every so many apart, signs of several marks, several signs for a letter,
//              in some places and not in others, some words and not others
// How letters run in each language is handed in (the reader's `panini.letters`, off the log); with none, order alone is tried.
// Givers: Rissanen (the shortest description), Solomonoff (weights 2^-bits), Dawid (each symbol priced before it is seen), Friedman (coincidences tell a key's length), Jakobsen (a letter key climbed by swaps), Kirkpatrick (cooling), Viterbi (the likeliest way through),
// Herbster and Warmuth (which guess is on may change on the way). For reading what was hidden: al-Kindi (how often each letter comes gives it away), Shannon (a key can be known only from a text long enough to pay for it),
// Turing and Good (evidence weighed as a sum of logarithms), Forsyth and Safavi-Naini (a letter key found by cooling), Hauer, Hayward and Kondrak (letters and words together), Fisher (the same search on the marks shuffled).
// MEASURED (code frozen first, run once, new texts and keys, 14 languages, 2026-12-29): of 42 texts in seven kinds of cipher 41 read at 150 symbols and 38 at 100 (35 without the words handed in, two of those wrong); one at 150
// was read as the language next door (Czech as Slovak). 17 of 18 found where noise or a second text is mixed in. 0 of 840 ordinary sentences claimed, 0 of 52 strings of noise, 0 of 24 of babble read as a language.
// Of 16 in four kinds nothing was built for, 5 said to hold something: none with a stray letter after every four, none written up and down three rails.
// One letter with several signs (54 signs, 400 letters): 4 of 12 new texts read, none wrongly, 0 of 12 shuffled copies and 0 of 16 strings of noise claimed. The search fails, not the price. On practice the published 408 signs of 1969
// read with 402 letters right; her one sealed try at them, before the search was mended, had failed.
// NOT DONE: those two; a key longer than 12; a cipher that hides how often its letters come; a string under some twenty symbols says little. Only the first LOOKED symbols are looked at (a bound on cost).
import { odd, ways } from "./written.mjs"; export { odd };
const STEP = 8; // the reader's tables: eighths of a bit
const lg = Math.log2;
export function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const shuffled = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ── ITS OWN ORDER: each ant smells one trail (the symbols just before; the place in a round of k; what stood k ago) and prices the next symbol from what followed that smell so far
export function trails(x, K, { most = 24 } = {}) {
  const n = x.length, T = [{ name: "noise", smell: () => 0 }]; for (let o = 1; o <= 3; o++) T.push({ name: `after the last ${o}`, smell: (i) => { let h = 0; for (let j = 1; j <= o; j++) h = h * (K + 1) + (i - j < 0 ? K : x[i - j]); return h; } });
  for (let k = 2; k <= Math.min(most, n >> 2); k++) { T.push({ name: `place in a round of ${k}`, k, smell: (i) => i % k }); T.push({ name: `the one ${k} ago`, k, smell: (i) => (i < k ? K : x[i - k]) }); T.push({ name: `the one ${k} ago and the last`, k, smell: (i) => (i < k ? K : x[i - k]) * (K + 1) + (i ? x[i - 1] : K) }); }
  // a step from an earlier one, whatever that one was: only where the symbols have an order of their own (digits)
  const base = new Float64Array(K).fill(0), price0 = new Float64Array(n); for (let i = 0; i < n; i++) { price0[i] = (base[x[i]] + 0.5) / (i + K / 2); base[x[i]]++; }
  const seen0 = (i) => price0[i];
  return T.map((t) => { let bits = 0; if (t.name === "noise") { for (let i = 0; i < n; i++) bits -= lg(price0[i]); return { ...t, bits, key: 0 }; }
    const C = new Map(); for (let i = 0; i < n; i++) { const s = t.smell(i); let c = C.get(s); if (!c) C.set(s, (c = { n: 0, m: new Map() })); const v = c.m.get(x[i]) ?? 0, D = c.m.size; bits -= lg((v + (D || 1) * seen0(i)) / (c.n + (D || 1))); c.n++; c.m.set(x[i], v + 1); } return { ...t, bits, key: lg(T.length) }; });
}

// ── AS NUMBERS: the string's numbers, each foretold from the ones before; a miss is priced by how large misses have been
export function numbers(text, noise) {
  const M = [...text.matchAll(/-?\d+(?:\.\d+)?/g)], N = M.map((m) => m[0]); if (N.length < 12 || N.join("").length / text.replace(/\s/g, "").length < 0.3) return []; // regex-ok: numerals
  const dec = Math.max(...N.map((s) => (s.split(".")[1] ?? "").length)), v = N.map((s) => Math.round(+s * 10 ** dec)), n = v.length; if (v.some((q) => !Number.isSafeInteger(q))) return [];
  const W = [["about a middle", null, 0], ["the last", (i) => v[i - 1], 1], ["the last and its step", (i) => 2 * v[i - 1] - v[i - 2], 2]]; for (let k = 2; k <= Math.min(24, n >> 2); k++) { W.push([`the one ${k} ago`, (i) => v[i - k], k]); W.push([`the one ${k} ago, and the drift`, (i) => v[i - k] + v[i - 1] - v[i - 1 - k], k + 1]); }
  // ALL of the string is paid for, as noise pays for all of it: what stands between the numbers (told by the one before it), then each number, then any spelling that is not the plain one
  const between = []; let p = 0; for (const m of M) { between.push(...text.slice(p, m.index), "#"); p = m.index + m[0].length; } between.push(...text.slice(p)); const kinds = new Set(between).size, C = new Map(); let frame = 0, last = "";
  for (const c of between) { let q = C.get(last); if (!q) C.set(last, (q = { n: 0, m: new Map() })); const w = q.m.get(c) ?? 0; frame -= lg((w + 0.5) / (q.n + kinds / 2)); q.n++; q.m.set(c, w + 1); last = c; }
  let odd = 0; N.forEach((s, i) => { const plain = s === (v[i] / 10 ** dec).toFixed(dec); frame -= lg(((plain ? i - odd : odd) + 0.5) / (i + 1)); if (!plain) { odd++; frame += 2 * lg(s.length + 1) + 2; } }); frame += 2 * lg(dec + 1);
  // two-sided geometric misses, their size learned as it goes; the first ones: far from the middle so far
  const price = (f, from) => { let bits = 0, s = 0, c = 0, sum = 0, dev = 0; for (let i = 0; i < n; i++) { const mid = i ? Math.round(sum / i) : 0, wide = i ? (dev + 10) / (i + 0.1) : 100, use = f && i >= from; const e = Math.abs(v[i] - (use ? f(i) : mid)), m = use ? (c ? (s + 1) / (c + 0.5) : wide) : wide, q = m / (m + 1); bits -= lg((1 - q) / (1 + q)) + e * lg(q); if (use) { s += e; c++; } sum += v[i]; dev += Math.abs(v[i] - mid); } return bits; };
  return W.map(([name, f, from]) => ({ name: `numbers: ${name}`, save: noise - frame - price(f, from) - lg(W.length) }));
}

// ── A SERIES SOMEBODY SETS, too short to pay for itself as a string: four numbers or more, told by a rule that has no miss once it has what it starts from. What the rule foretold rightly is worth the bits those numbers
// would have cost with no rule. Two rules that go on alike are one; `lead` is over the best that goes on otherwise.
const MORE = 3, RULES = [["step", 2, (v, i) => 2 * v[i - 1] - v[i - 2]], ["times", 2, (v, i) => (v[i - 2] ? (v[i - 1] * v[i - 1]) / v[i - 2] : NaN)], ["sum of two", 2, (v, i) => v[i - 1] + v[i - 2]], ["growing step", 3, (v, i) => 3 * v[i - 1] - 3 * v[i - 2] + v[i - 3]], ["again", 1, (v, i) => v[i - 1]], ...[2, 3, 4, 5].flatMap((k) => [[`${k} by turns`, 2 * k, (v, i) => 2 * v[i - k] - v[i - 2 * k]], [`every ${k}`, k, (v, i) => v[i - k]]])];
/** onward(v) -> { rule, by, next, save, lead } | null: the rule that tells the numbers v, what it goes by, and the MORE it foretells */
export function onward(v) {
  const wide = v.map((x, i) => { const b = v.slice(0, i), mid = b.length ? b.reduce((p, q) => p + q, 0) / b.length : 0; return lg(1 + 2 * Math.abs(x - mid)); }), near = (p, q) => Math.abs(p - q) <= 1e-9 * Math.max(1, Math.abs(p), Math.abs(q)), tidy = (x) => +x.toPrecision(12);
  const out = RULES.map(([rule, from, f]) => { if (v.length < from + 2) return null; let save = -lg(RULES.length); for (let i = from; i < v.length; i++) { if (!near(f(v, i), v[i])) return null; save += wide[i]; } const w = [...v]; for (let k = 0; k < MORE; k++) w.push(tidy(f(w, w.length))); if (!w.every(Number.isFinite)) return null; const n = v.length, k = +(/\d+/.exec(rule)?.[0] ?? 1); // regex-ok: the number in a rule's own name
    return { rule, by: rule === "step" ? [tidy(v[1] - v[0])] : rule === "times" ? [tidy(v[1] / v[0])] : rule.endsWith("by turns") ? Array.from({ length: k }, (_, j) => tidy(v[j + k] - v[j])) : rule === "growing step" ? [tidy(v[2] - 2 * v[1] + v[0])] : [], next: w.slice(n), of: v, save }; }).filter(Boolean).sort((a, b) => b.save - a.save);
  const top = out[0]; if (!top) return null; const other = out.find((o) => o.next.some((x, i) => !near(x, top.next[i]))); return { ...top, save: +top.save.toFixed(1), lead: +(top.save - Math.max(0, other?.save ?? 0)).toFixed(1) };
}
/** series(text) -> onward of the longest run of numerals with nothing but marks and spaces between, or null */
export function series(text) { let best = []; for (const m of text.matchAll(/-?\d+(?:\.\d+)?(?:[\s,;]+-?\d+(?:\.\d+)?){3,}/g)) { const v = m[0].split(/[\s,;]+/).map(Number); if (v.length > best.length) best = v; } return best.length ? onward(best) : null; } // regex-ok: numerals and what may stand between them in a list
// ── THE SAME AGAIN AND AGAIN, somewhere in it: a unit said over and over with no miss ("CAGCAGCAG" in a longer string). Paid for: where it starts, how long the unit is, how often it comes; the unit itself costs what noise asks
export function repeats(x, A) {
  const n = x.length; let best = null; for (let k = 1; k <= Math.min(24, n >> 1); k++) for (let i = k, from = k; i <= n; i++) if (i === n || x[i] !== x[i - k]) { const same = i - from; if (same >= 2 * k && (!best || same > best.same)) best = { k, at: from - k, same }; from = i + 1; }
  if (!best) return null; const { k, at, same } = best, c = new Float64Array(A.length); for (const v of x) c[v]++; let save = -2 * lg(n) - lg(24); for (let i = at + k; i < at + k + same; i++) save -= lg(c[x[i]] / n); return { save, unit: x.slice(at, at + k).map((v) => A[v]).join(""), at, times: Math.floor(same / k) + 1 };
}

// ── AS SOMETHING SHE KNOWS: the symbols as letters of a language, through undoings that may be laid one on another: who stands for whom, a shift by place, the order read in
const cost4 = (L, y) => { const { K, b4, b1 } = L; let s = 0; for (let i = 0; i < y.length; i++) s += i < 3 ? b1[y[i]] : b4[((y[i - 3] * K + y[i - 2]) * K + y[i - 1]) * K + y[i]]; return s / STEP; };
/** patches: the reading holds in places and noise in others; which of the two is on is carried along and may change at any symbol (Herbster and Warmuth's fixed share). say[i]: the noise price of symbol i, as a chance */
export const TURNS = 1 / 64, WELL = 0.4; // DECLARED: WELL, bits a symbol
export function patches(L, y, say, { where = false } = {}) {
  const { K, b1, b4 } = L, n = y.length; let on = 0.5, bits = 0; const pl = new Float64Array(n);
  for (let i = 0; i < n; i++) { pl[i] = y[i] < 0 ? 0 : 2 ** -((i < 3 || y[i - 1] < 0 || y[i - 2] < 0 || y[i - 3] < 0 ? b1[y[i]] : b4[((y[i - 3] * K + y[i - 2]) * K + y[i - 1]) * K + y[i]]) / STEP); const p = on * pl[i] + (1 - on) * say[i]; bits -= lg(p); on = (on * pl[i]) / p; on = on * (1 - TURNS) + (1 - on) * TURNS; }
  if (!where) return { bits, where: null };
  // which stretches are read: the likeliest way through as a whole (Viterbi), so a name in a text that is read stays in it, and noise is left out where leaving and coming back is worth its price
  const stay = lg(1 - TURNS), turn = lg(TURNS), from = [new Uint8Array(n), new Uint8Array(n)]; let A = 0, B = 0; // A: read, B: noise
  for (let i = 0; i < n; i++) { const [a, b] = [A, B], ar = a + stay >= b + turn, br = b + stay >= a + turn; from[0][i] = ar ? 0 : 1; from[1][i] = br ? 1 : 0; A = Math.max(a + stay, b + turn) + (pl[i] ? lg(pl[i]) : -1e9); B = Math.max(b + stay, a + turn) + lg(say[i]); }
  const W = new Float64Array(n); for (let i = n - 1, st = A >= B ? 0 : 1; i >= 0; i--) { W[i] = st ? 0 : 1; st = from[st][i]; } return { bits, where: W };
}
/** relabel: the best standing-for of the symbols of x (0..S-1) by letters of L. Two letters change places at a time; a change for the worse is taken now and then, seldomer as it cools (Metropolis; Kirkpatrick),
 *  and at the end only changes for the better. Found on practice texts of 150 letters: 3 in 4 runs of 25,000 changes reach the right reading, where as long a climb by betterment alone reaches 6 in 10 */
export function relabel(L, x, S, rnd, { starts = 1, steps = 25000, hot = 8, cold = 3, fixed = null } = {}) {
  const { K, b1, b4 } = L, n = x.length; if (S > K) return null; const f = new Array(S).fill(0), at = Array.from({ length: S }, () => []); for (let i = 0; i < n; i++) { f[x[i]]++; at[x[i]].push(i); }
  const letters = Array.from(b1, (_, i) => i).sort((p, q) => b1[p] - b1[q]).filter((c) => c !== fixed?.letter), syms = f.map((_, i) => i).sort((p, q) => f[q] - f[p]).filter((v) => v !== fixed?.symbol), N = syms.length; if (N > letters.length || !N) return null;
  const y = new Int32Array(n), gram = (i) => (i < 3 ? b1[y[i]] : b4[((y[i - 3] * K + y[i - 2]) * K + y[i - 1]) * K + y[i]]), g = new Int32Array(n), stamp = new Int32Array(n), buf = new Int32Array(n), val = new Int32Array(n); let mark = 0, best = null;
  const G = syms.map((v) => { const q = new Set(); for (const i of at[v]) for (let j = i; j < Math.min(n, i + 4); j++) q.add(j); return Int32Array.from(q); }); // the places whose price a symbol has a hand in
  if (fixed) for (const i of at[fixed.symbol]) y[i] = fixed.letter;
  for (let run = 0; run < starts; run++) {
    const slot = letters.slice(), put = (j) => { if (j < N) for (const i of at[syms[j]]) y[i] = slot[j]; }, swap = (p, q) => { const t = slot[p]; slot[p] = slot[q]; slot[q] = t; put(p); put(q); }; for (let j = 0; j < N; j++) put(j); let c = 0; for (let i = 0; i < n; i++) c += g[i] = gram(i); // the commonest symbol the commonest letter
    const step = (p, q, T) => { swap(p, q); mark++; let d = 0, m = 0; for (const j of [p, q]) if (j < N) for (const i of G[j]) { if (stamp[i] === mark) continue; stamp[i] = mark; const w = gram(i); d += w - g[i]; buf[m] = i; val[m++] = w; } if (d < 0 || (T && rnd() < Math.exp(-d / T))) { c += d; for (let i = 0; i < m; i++) g[buf[i]] = val[i]; return d < 0; } swap(p, q); return false; };
    for (let t = 0; t < steps; t++) { const p = Math.floor(rnd() * N), q = Math.floor(rnd() * slot.length); if (p !== q) step(p, q, STEP * hot * (cold / hot) ** (t / steps)); }
    for (let moved = true; moved;) { moved = false; for (let p = 0; p < N; p++) for (let q = p + 1; q < slot.length; q++) if (step(p, q, 0)) moved = true; }
    if (!best || c < best.c) best = { c, y: y.slice() };
  }
  let key = 0; for (let i = 0; i < N; i++) key += lg(letters.length - i); return { bits: best.c / STEP, y: best.y, key };
}

/** many: one letter, SEVERAL SIGNS. Each sign stands for any letter, told by how common the letter is; which of a letter's signs was written is paid for as well, or a text of nothing but "e" and "n" would come out cheapest
 *  (without that price the wrong readings of 24 practice texts in 24 looked better than the right ones). One sign changes its letter, or two change places, cooled as above. MEASURED on practice: 54 signs over 400 symbols, three starts in ten come to the right reading */
export function many(L, x, S, rnd, { starts = 1, steps = 150000, hot = 8, cold = 3 } = {}) {
  const { K, b1, b4 } = L, n = x.length, at = Array.from({ length: S }, () => []); x.forEach((v, i) => at[v].push(i));
  const G = at.map((a) => { const q = new Set(); for (const i of a) for (let j = i; j < Math.min(n, i + 4); j++) q.add(j); return Int32Array.from(q); });
  // which of a letter's signs was written is paid for too: Dirichlet's price of N picks among h signs; the part each sign has in it is the same whatever it stands for
  const H = new Int32Array(K), N = new Int32Array(K), half = new Float64Array(2 * n + S + 2); for (let i = 1; i < half.length; i++) half[i] = i < 3 ? (i === 1 ? Math.log(Math.PI) / 2 : 0) : half[i - 2] + Math.log(i / 2 - 1); // log Gamma(i/2)
  const E = STEP / Math.LN2, F = (h, m) => (h ? E * (half[2 * m + h] - half[h]) : 0), own = at.reduce((a, q) => a + E * (half[2 * q.length + 1] - half[1]), 0);
  const cum = new Float64Array(K); let s = 0; for (let c = 0; c < K; c++) cum[c] = s += 2 ** (-b1[c] / STEP); const draw = () => { const r = rnd() * s; let c = 0; while (c < K - 1 && cum[c] < r) c++; return c; };
  const y = new Int32Array(n), g = new Int32Array(n), stamp = new Int32Array(n), buf = new Int32Array(n * 2), val = new Int32Array(n * 2); let mark = 0, best = null;
  const gram = (i) => (i < 3 ? b1[y[i]] : b4[((y[i - 3] * K + y[i - 2]) * K + y[i - 1]) * K + y[i]]), put = (v, c) => { for (const i of at[v]) y[i] = c; };
  for (let run = 0; run < starts; run++) {
    const to = Int32Array.from({ length: S }, draw); for (let v = 0; v < S; v++) put(v, to[v]); let c = 0; for (let i = 0; i < n; i++) c += g[i] = gram(i); H.fill(0); N.fill(0); to.forEach((a, v) => { c += b1[a]; H[a]++; N[a] += at[v].length; }); for (let a = 0; a < K; a++) c += F(H[a], N[a]); c -= own;
    const step = (v, a, w, b, T) => { const pa = to[v], pb = w < 0 ? 0 : to[w]; put(v, a); if (w >= 0) put(w, b); mark++; const nv = at[v].length, nw = w < 0 ? 0 : at[w].length, dh = w < 0 ? 1 : 0, f0 = F(H[a], N[a]) + F(H[pa], N[pa]); H[pa] -= dh; H[a] += dh; N[pa] += nw - nv; N[a] += nv - nw; let d = F(H[a], N[a]) + F(H[pa], N[pa]) - f0 + b1[a] - b1[pa] + (w < 0 ? 0 : b1[b] - b1[pb]), m = 0; for (const j of w < 0 ? [v] : [v, w]) for (const i of G[j]) { if (stamp[i] === mark) continue; stamp[i] = mark; const q = gram(i); d += q - g[i]; buf[m] = i; val[m++] = q; }
      if (d < 0 || (T && rnd() < Math.exp(-d / T))) { c += d; to[v] = a; if (w >= 0) to[w] = b; for (let i = 0; i < m; i++) g[buf[i]] = val[i]; return d < 0; } H[pa] += dh; H[a] -= dh; N[pa] -= nw - nv; N[a] -= nv - nw; put(v, pa); if (w >= 0) put(w, pb); return false; };
    for (let t = 0; t < steps; t++) { const T = STEP * hot * (cold / hot) ** (t / steps), v = Math.floor(rnd() * S); if (rnd() < 0.7) { const a = draw(); if (a !== to[v]) step(v, a, -1, 0, T); } else { const w = Math.floor(rnd() * S); if (to[v] !== to[w]) step(v, to[w], w, to[v], T); } }
    for (let moved = true; moved;) { moved = false; for (let v = 0; v < S; v++) for (let a = 0; a < K; a++) if (a !== to[v] && step(v, a, -1, 0, 0)) moved = true; }
    if (!best || c < best.c) { let key = 0; for (const v of to) key += b1[v] / STEP; best = { c, y: y.slice(), key, to: to.slice() }; }
  }
  return { bits: best.c / STEP - best.key, y: best.y, key: best.key, to: best.to };
}
const ringText = (L, g) => L.A.filter((c) => c !== " " && (!g || g.has(c))).join(""), spansOf = (W) => { const out = []; W.forEach((w, i) => { if (w > 0.5) { if (out.length && out.at(-1)[1] === i) out.at(-1)[1] = i + 1; else out.push([i, i + 1]); } }); return out; };
/** shifts: the letters in their own order, moved along by a step that depends on the place in a round of k */
export function shifts(L, x0, k, rnd = null, starts = 1, ringed = null) {
  const ring = L.A.map((c, i) => [c, i]).filter(([c]) => c !== " " && (!ringed || ringed.has(c))).map((a) => a[1]), R = ring.length, pos = new Map(ring.map((v, i) => [v, i])); let j = 0; const cls = x0.map((v) => (pos.has(v) ? j++ % k : -1)), y = Int32Array.from(x0), sh = new Array(k).fill(0);
  const put = (c, s) => { for (let i = 0; i < x0.length; i++) if (cls[i] === c) y[i] = ring[(pos.get(x0[i]) + s) % R]; };
  for (let c = 0; c < k; c++) { let b = Infinity, bs = 0; for (let s = 0; s < R; s++) { let q = 0; for (let i = 0; i < x0.length; i++) if (cls[i] === c) q += L.b1[ring[(pos.get(x0[i]) + s) % R]] / STEP; if (q < b) { b = q; bs = s; } } sh[c] = bs; put(c, bs); }
  let best = null; for (let g = 0; g < starts; g++) { if (g) for (let c = 0; c < k; c++) if (rnd() < 0.5) { sh[c] = Math.floor(rnd() * R); put(c, sh[c]); }
  let c0 = cost4(L, y), moved = true; while (moved) { moved = false; for (let c = 0; c < k; c++) { let bs = sh[c]; for (let s = 0; s < R; s++) { put(c, s); const q = cost4(L, y); if (q < c0 - 1e-6) { c0 = q; bs = s; moved = true; } } sh[c] = bs; put(c, bs); } }
  if (!best || c0 < best.bits) best = { bits: c0, y: Int32Array.from(y), sh: [...sh] }; else { best.sh.forEach((v, c) => { sh[c] = v; put(c, v); }); } }
  return { ...best, key: k * lg(R) + lg(k + 1) * 2 + 1 };
}
/** columns: written in rows of k, read off column by column in some order */
export function columns(L, x, k, rnd, { starts = 3 } = {}) {
  const n = x.length, rows = Math.ceil(n / k), full = n % k || k; const build = (o) => { const y = new Int32Array(n); let p = 0; for (const c of o) { const h = c < full ? rows : rows - 1; for (let r = 0; r < h; r++) y[r * k + c] = x[p++]; } return y; }; let best = null;
  for (let s = 0; s < starts; s++) { let o = shuffled(Array.from({ length: k }, (_, i) => i), rnd), c = cost4(L, build(o)), moved = true; while (moved) { moved = false; const tries = []; for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) if (a !== b) { const m = [...o], [q] = m.splice(a, 1); m.splice(b, 0, q); tries.push(m); if (a < b) { const w = [...o]; [w[a], w[b]] = [w[b], w[a]]; tries.push(w); } } for (const m of tries) { const d = cost4(L, build(m)); if (d < c - 1e-6) { c = d; o = m; moved = true; } } } if (!best || c < best.bits) best = { bits: c, y: build(o), o }; }
  let key = 2 * lg(k + 1); for (let i = 2; i <= k; i++) key += lg(i); return { ...best, key };
}

// ── AS WORDS (Hauer, Hayward and Kondrak: letters and words together tell more than either). A reading is priced by the words it falls into, spaces or none: every way of cutting it is summed (the forward pass).
// A word never met is expected as often as one-time words were counted (Good and Turing), and is paid for letter by letter.
const PACE = 2.5, ENDS = 1 / 5; // PACE only keeps the sums within range; DECLARED: ENDS, a word never met ends at any letter one time in five
/** lexicon(L, { once, words }) → the words as a tree of L's letters, each with its chance */
export function lexicon(L, { once, words }) {
  const { K, id } = L, W = Object.entries(words).map(([w, c]) => [[...w].map((x) => id.get(x)), c]).filter(([w]) => !w.includes(undefined)), all = W.reduce((a, [, c]) => a + c, 0), size = 1 + W.reduce((a, [w]) => a + w.length, 0), next = new Int32Array(size * K), chance = new Float64Array(size); let n = 1;
  for (const [w, c] of W) { let at = 0; for (const v of w) at = next[at * K + v] ||= n++; chance[at] += c / all; } const unmet = Math.min(0.5, Math.max(0.01, once)); return { next: next.subarray(0, n * K), chance, unmet, gap: id.get(" ") ?? -1 };
}
/** costWords(L, X, y) → bits for the reading y (letters of L) as words of the lexicon X among words never met */
export function costWords(L, X, y) {
  const { K, b1, b4 } = L, { next, chance, unmet, gap } = X, n = y.length, up = 2 ** PACE, B = new Float64Array(n + 2), U = new Float64Array(n + 2); B[0] = 1; // B: a word begins here; U: inside a word never met
  const lift = costWords.lift ??= Float64Array.from({ length: 64 }, (_, i) => 2 ** (PACE * i));
  for (let i = 0; i < n; i++) { const b = B[i], u = U[i] + b * unmet; if (u > 0) { const g = i < 3 ? b1[y[i]] : b4[((y[i - 3] * K + y[i - 2]) * K + y[i - 1]) * K + y[i]], q = u * 2 ** (-g / STEP) * up; if (gap < 0) { U[i + 1] += q * (1 - ENDS); B[i + 1] += q * ENDS; } else if (y[i] === gap) B[i + 1] += q; else U[i + 1] += q; }
    if (b > 0) for (let j = i, at = 0; j < n && j - i < 40; j++) { at = next[at * K + y[j]]; if (!at) break; const c = chance[at]; if (!c) continue; if (gap < 0) B[j + 1] += b * (1 - unmet) * c * lift[j + 1 - i]; else if (j + 1 === n) B[n] += b * (1 - unmet) * c * lift[n - i]; else if (y[j + 1] === gap) B[j + 2] += b * (1 - unmet) * c * lift[j + 2 - i]; } }
  return PACE * n - lg(B[n] + U[n]);
}
/** cutWords(L, X, y) -> the reading with its words set apart: the cheapest way of cutting it (Viterbi) */
export function cutWords(L, X, y) {
  const { K, b1, b4 } = L, { next, chance, unmet } = X, n = y.length, c = new Float64Array(n + 1).fill(Infinity), from = new Int32Array(n + 1); c[0] = 0; const own = (i) => (i < 3 ? b1[y[i]] : b4[((y[i - 3] * K + y[i - 2]) * K + y[i - 1]) * K + y[i]]) / STEP;
  for (let i = 0; i < n; i++) { let q = c[i] - lg(unmet) - lg(ENDS); for (let j = i; j < n; j++) { q += own(j) - (j > i ? lg(1 - ENDS) : 0); if (q < c[j + 1]) { c[j + 1] = q; from[j + 1] = i; } } for (let j = i, at = 0; j < n; j++) { at = next[at * K + y[j]]; if (!at) break; if (chance[at] > 0) { const w = c[i] - lg((1 - unmet) * chance[at]); if (w < c[j + 1]) { c[j + 1] = w; from[j + 1] = i; } } } }
  const out = []; for (let j = n; j > 0; j = from[j]) out.unshift([...y.slice(from[j], j)].map((v) => L.A[v]).join("")); return out.join(" ");
}
/** both(L, X, y) → { bits, score }: what is paid is whichever of the two tells it cheaper (one bit says which, the two summed); what a key is mended by is the two together, halved */
export function both(L, X, y) { const a = cost4(L, y), b = costWords(L, X, y), m = Math.min(a, b); return { bits: m + 1 - lg(1 + 2 ** (m - Math.max(a, b))), score: (a + b) / 2 }; }
/** mended(L, X, y0, rnd) → the reading with its letters changing places while its letters and words together get cheaper: cooled as relabel is, from where the letters alone had come to */
export function mended(L, X, y0, rnd, { starts = 2, steps = 8000, hot = 8, cold = 1.5 } = {}) {
  const { K } = L, y = Int32Array.from(y0), at = Array.from({ length: K }, () => []); y.forEach((v, i) => at[v].push(i)); const here = at.map((a, v) => (a.length && v !== X.gap ? v : -1)).filter((v) => v >= 0), to = Array.from({ length: K }, (_, i) => i), free = to.filter((v) => v !== X.gap);
  const put = (v) => { for (const i of at[v]) y[i] = to[v]; }, swap = (a, b) => { [to[a], to[b]] = [to[b], to[a]]; put(a); put(b); }; const own = (z) => both(L, X, z).score; let c = own(y), best = { score: c, y: y.slice() };
  const step = (a, b, T) => { swap(a, b); const d = own(y) - c; if (d < -1e-6 || (T && rnd() < 2 ** (-d / T))) { c += d; if (c < best.score - 1e-6) best = { score: c, y: y.slice() }; return d < -1e-6; } swap(a, b); return false; };
  for (let run = 0; run < starts; run++) { for (let t = 0; t < steps; t++) { const a = here[Math.floor(rnd() * here.length)], b = free[Math.floor(rnd() * free.length)]; if (a !== b) step(a, b, hot * (cold / hot) ** (t / steps)); }
  for (let moved = true; moved;) { moved = false; for (const a of here) for (const b of free) if (a !== b && step(a, b, 0)) moved = true; } }
  return { ...best, bits: both(L, X, best.y).bits };
}

// ── A DEALT CONTROL. The price of a key (about 90 bits) is asked in full of a short text, though few keys come near: at 100 letters she had the right reading 18 times in 24 and could claim 9. So the same search is
// given the same symbols shuffled, DEALT times, and how far the true order stands out is what it is worth (Fisher's exchange of labels, by Student's tail). Standing out is not enough: babble with a language's rhythm
// and no words ("basudinekosar") stands out as far as a text does. It must fall into words too: 48 strings of babble in 48 were dearer as words than as letters, however their key was mended.
export const DEALT = 16;
/** beyond(t, v) → bits: how seldom Student's t with v degrees of freedom goes as far as t */
export function beyond(t, v) { if (!(t > 0)) return 0; const f = (x) => (1 + (x * x) / v) ** (-(v + 1) / 2); let all = 0, out = 0; for (let i = 0, x = 0; i < 6000; i++) { const w = 0.002 + x * 0.004, m = f(x + w / 2) * w; all += 2 * m; if (x >= t) out += m; x += w; } return Math.max(0, lg(all / Math.max(out, 1e-300))); }

/** guesses(text, know, rnd) → every guess with the bits it saves over noise, the best first. know: [{ spaced, joined }] by language */
export function guesses(text, know, rnd, { deep = 3 } = {}) {
  const cs = [...text], A = [...new Set(cs)].sort(), id = new Map(A.map((c, i) => [c, i])), x = cs.map((c) => id.get(c)), own = trails(x, A.length), noise = own[0].bits, G = own.slice(1).map((t) => ({ what: t.name, kind: "order", save: noise - t.bits - t.key }));
  const go = series(text); for (const q of numbers(text, noise)) G.push({ what: q.name, kind: "order", save: q.save, ...(go ? { onward: go } : {}) });
  { const q = go ? null : repeats(x, A); if (q) G.push({ what: `"${q.unit}" ${q.times} times over`, kind: "order", save: q.save, repeats: { unit: q.unit, at: q.at, times: q.times } }); }
  const lexOf = (L) => { const k = know.find((k) => k.spaced === L || k.joined === L); return k?.words ? ((k.trees ??= {})[k.spaced === L ? "s" : "j"] ??= lexicon(L, k.words)) : null; }; // a language's words as a tree, made once
  const tried = lg(know.length * 4), add = (L, r, how, redo = null) => r && G.push({ redo, what: `${L.l}: ${how}`, kind: "language", l: L.l, how, save: noise - r.bits - r.key - tried, read: [...r.y].map((c) => L.A[c]).join("") });
  const sp = id.get(" "), spaced = sp !== undefined && cs.filter((c) => c === " ").length / cs.length > 0.08, orders = [["", x], ["backwards", [...x].reverse()]];
  const direct = (L, order) => { const y = order.map((v) => L.id.get(A[v])); return y.some((v) => v === undefined) ? null : y; };
  for (const { spaced: Ls, joined: Lj } of know) { const L = spaced ? Ls : Lj; if (!L) continue;
    for (const [n, o] of orders) { const d = direct(L, o); if (d) add(L, { bits: cost4(L, d), y: d, key: 0 }, n || "as it stands", { order: n || "as written", letters: {} }); }
  }
  // what noise asks for each symbol where it stands, so that a reading of a part is held against noise there
  const say = new Float64Array(x.length); { const c = new Float64Array(A.length); x.forEach((v, i) => { say[i] = (c[v] + 0.5) / (i + A.length / 2); c[v]++; }); }
  // THE RING a shift goes round: a language's own letters, or those that at least half of the languages written like it have (no æ, no letter strayed into its counts)
  const ringsOf = (LS) => { const common = new Map(LS.map((L) => { const m = L.A.filter((c) => c !== " "), near = LS.filter((o) => m.filter((c) => o.id.has(c)).length > m.length / 2); return [L, new Set(m.filter((c) => near.filter((o) => o.id.has(c)).length * 2 >= near.length))]; })); return (L) => { const c = common.get(L), all = L.A.length - (L.id.has(" ") ? 1 : 0); return c.size === all ? [null] : [null, c]; }; };
  const LJ = know.map((k) => k.joined).filter(Boolean), ringsJ = ringsOf(LJ), ringOf = (L, g) => { const ring = L.A.map((c, i) => [c, i]).filter(([c]) => c !== " " && (!g || g.has(c))).map((q) => q[1]), pos = new Int32Array(L.K).fill(-1); ring.forEach((v, i) => { pos[v] = i; }); return { ring, pos, R: ring.length }; }, RJ = LJ.flatMap((L) => ringsJ(L).map((g) => [L, ringOf(L, g)]));
  // where a reading already saves WELL bits a symbol, and holds in ALL BUT A TENTH of the string, the dearer hunts are not walked; a strong text with noise after it is still looked into
  const told = () => { const g = G.filter((g) => g.kind === "language" && g.read && g.save > WELL * x.length).sort((a, b) => b.save - a.save)[0], k = g && know.find((k) => (spaced ? k.spaced : k.joined)?.l === g.l), L = k && (spaced ? k.spaced : k.joined); if (!L) return false; const W = patches(L, [...g.read].map((c) => L.id.get(c)), say, { where: true }).where; let n = 0; for (const v of W) n += v; return n >= 0.9 * x.length; };
  // EVERY k-th TAKEN APART: each strand is a language's or noise, whichever is cheaper, and strands need not agree; each may be shifted by a step of its own
  for (let k = 2; k <= 6; k++) { let bits = 0; const Y = [], who = [], how = []; for (let q = 0; q < k; q++) { const at = x.map((_, i) => i).filter((i) => i % k === q), z = at.map((i) => x[i]); let b = 0; for (const i of at) b -= lg(say[i]); let B = null; for (const { joined: L } of know) { const y = L && direct(L, z); if (y) for (const [n, o] of [["", y], ["backwards", [...y].reverse()]]) { const c = cost4(L, o) + lg(know.length * 2) + 1; if (c < b) { b = c; B = [L, o, n]; } } }
      for (const [L, { ring, pos, R }] of RJ) { const d = direct(L, z), pp = d?.map((v) => pos[v]); if (!pp || pp.some((v) => v < 0)) continue; for (const [n, o] of [["", pp], ["backwards", [...pp].reverse()]]) for (let s = 1; s < R; s++) { const y = o.map((v) => ring[(v + s) % R]), c = cost4(L, y) + lg(know.length * 2) + 2 + lg(R); if (c < b) { b = c; B = [L, y, n ? "backwards, shifted" : "shifted", ring.map((v) => L.A[v]).join(""), s]; } } } bits += b + 1; if (B) { Y.push(B[1].map((c) => B[0].A[c]).join("")); who.push(B[0].l + (B[2] ? " backwards" : "")); how.push({ strand: q, language: B[0].l, order: B[2].startsWith("backwards") ? "backwards" : "as written", ...(B[3] ? { ring: B[3], shifts: [B[4]] } : {}) }); } }
    if (who.length) G.push({ what: `${who.join("+")}: every ${k} apart`, kind: "language", l: who.join("+"), how: `every ${k} apart`, redo: { every: k, each: how }, save: noise - bits - lg(5), strands: Y }); }
  // WORDS AMONG NOISE: each word is the language's or it is not, and how often is learned as it goes
  if (spaced) { const ws = text.split(" "), cnt = new Map(); for (const c of cs) cnt.set(c, (cnt.get(c) ?? 0) + 1); let at = 0, seen = 0; const price = [], run = new Map(); for (const w of ws) { let b = 0; for (const c of [...w, " "]) { if (at === cs.length) break; b -= lg(((run.get(c) ?? 0) + 0.5) / (at + A.length / 2)); run.set(c, (run.get(c) ?? 0) + 1); at++; } price.push(b); }
    for (const { spaced: L } of know) { if (!L) continue; let bits = 0, yes = 1, all = 2, hist = [L.id.get(" ")], kept = []; for (let i = 0; i < ws.length; i++) { const y = [...ws[i], ...(i < ws.length - 1 ? [" "] : [])].map((c) => L.id.get(c)); let b = Infinity; if (!y.some((v) => v === undefined)) { const h = [...hist, ...y]; b = 0; for (let j = hist.length; j < h.length; j++) b += (j < 3 ? L.b1[h[j]] : L.b4[((h[j - 3] * L.K + h[j - 2]) * L.K + h[j - 1]) * L.K + h[j]]) / STEP; }
        const pl = yes / all, a = Number.isFinite(b) ? pl * 2 ** -b : 0, z = (1 - pl) * 2 ** -price[i]; bits -= lg(a + z); const own = a / (a + z); yes += own; all++; if (own > 0.5) { hist = [...hist, ...y].slice(-3); kept.push(ws[i]); } } if (kept.length < ws.length) G.push({ what: `${L.l}: some of the words`, kind: "language", l: L.l, how: "some of the words", save: noise - bits - tried, kept: kept.join(" ") }); } }
  const LS = know.map((k) => (spaced ? k.spaced : k.joined)).filter(Boolean), rings = ringsOf(LS);
  // MORE ANTS WHERE THE SCENT IS STRONGER: every language and key length once and cheaply, then the best trails walked again from many starts
  const again = (Q, n, f) => Q.sort((a, b) => a[0] - b[0]).slice(0, n).forEach(f), S1 = [], C1 = [];
  if (!told()) for (const { spaced: Ls, joined: Lj } of know) { const L = spaced ? Ls : Lj, d = L && direct(L, x); if (!d) continue; const back = [...d].reverse(); for (let k = 1; k <= 12; k++) for (const [n, o] of k > 1 ? [["", d], ["backwards, ", back]] : [["", d]]) for (const g of rings(L)) { const q = shifts(L, o, k, null, 1, g); S1.push([q.bits + q.key, L, o, k, n, g]); } let w = 0; for (const v of d) w += L.b1[v] / STEP; if (w - noise < 0.15 * x.length) for (let k = 2; k <= 9; k++) { const q = columns(L, d, k, rnd, { starts: 3 }); C1.push([q.bits + q.key, L, d, k]); } }
  again(S1, 16 * deep, ([, L, d, k, n, g]) => { const r = shifts(L, d, k, rnd, k < 3 ? 1 : 12, g); add(L, r, `${n}shifted by a key of ${k}`, { order: n ? "backwards" : "as written", ring: ringText(L, g), shifts: r.sh }); }); again(C1, 4 * deep, ([, L, d, k]) => { const r = columns(L, d, k, rnd, { starts: 4 * k }); add(L, r, `read off by ${k} columns`, { order: { columns: r.o }, letters: {} }); });
  // who stands for whom: every language quickly, then the likeliest again with more starts and in both orders
  if (!told() && A.length <= 40 && A.length > 9) { const fix = (L) => (spaced ? { symbol: sp, letter: L.id.get(" ") } : null), Q = [], quick = (L, o) => { const r = relabel(L, o, A.length, rnd, { starts: 3, steps: 8000, hot: 12, fixed: fix(L) }), X = r && lexOf(L); return r ? (X ? mended(L, X, r.y, rnd, { starts: 1, steps: 3000 }).score : r.bits) + r.key : null; };
    for (const { spaced: Ls, joined: Lj } of know) { const L = spaced ? Ls : Lj; if (!L) continue; for (const [n, o] of orders) { const q = quick(L, o); if (q !== null) Q.push([q, L, n, o]); } }
    Q.sort((a, b) => a[0] - b[0]); for (const e of Q.slice(0, Q.length >> 1)) e[0] = Math.min(e[0], quick(e[1], e[3])); // // the likeliest languages are those whose words, too, begin to show; the better half are tried twice, as one short climb in twenty goes astray
    for (const [, L, n, o] of Q.sort((a, b) => a[0] - b[0]).slice(0, 3 * deep)) add(L, relabel(L, o, A.length, rnd, { starts: 6, fixed: fix(L) }), `letters stand for others${n ? ", backwards" : ""}`, { order: n || "as written", letters: {} }); }
  // IN PLACES: a shift that may grow by the same step each letter, either way round, holding in some stretches and not in others
  { const P = []; for (const L of LS) for (const g of rings(L)) { const ring = L.A.map((c, i) => [c, i]).filter(([c]) => c !== " " && (!g || g.has(c))).map((q) => q[1]), R = ring.length, pos = new Map(ring.map((v, i) => [v, i])), d = x.map((v) => L.id.get(A[v]) ?? -1); if (d.filter((v) => v >= 0).length < x.length / 2) continue;
      for (const back of [0, 1]) { const o = back ? [...d].reverse() : d, sy = back ? [...say].reverse() : say, pp = o.map((v) => pos.get(v) ?? -1); for (let step = 0; step < R; step++) for (let a = 0; a < R; a++) { const y = new Int32Array(o.length); for (let i = 0; i < y.length; i++) y[i] = pp[i] < 0 ? o[i] : ring[(pp[i] + a + step * i) % R]; const q = patches(L, y, sy).bits; P.push([q, L, y, sy, a, step, back, R, ring]); if (P.length > 4000) { P.sort((u, v) => u[0] - v[0]); P.length = 6; } } } }
    for (const [q, L, y, sy, a, step, back, R, ring] of P.sort((u, v) => u[0] - v[0]).slice(0, 6)) { const W = patches(L, y, sy, { where: true }).where, kept = [...y].map((c, i) => (W[i] > 0.5 ? L.A[c] : "·")).join("").replace(/·+/g, "·"); G.push({ redo: { order: back ? "backwards" : "as written", ring: ring.map((c) => L.A[c]).join(""), shifts: [a], grows: step, spans: spansOf(W) }, what: `${L.l}: in places${back ? ", backwards" : ""}${a || step ? `, shifted${step ? ` by ${step} more each letter` : ""}` : ""}`, kind: "language", l: L.l, how: "in places", save: noise - q - 2 * lg(R) - 2 - lg(know.length), kept }); } } // regex-ok: runs of a filler mark of her own
  const spans = (y, L) => spansOf(patches(L, y, say, { where: true }).where), dots = (y, L) => { const W = patches(L, y, say, { where: true }).where; return [...y].map((c, i) => (W[i] > 0.5 ? L.A[c] : "·")).join("").replace(/·+/g, "·"); }; // regex-ok: runs of a filler mark of her own
  // LETTERS STANDING FOR OTHERS, IN PLACES: climbed on a half as if that were all, then held to the whole and mended there, noise where noise is cheaper
  if (!told() && A.length <= 40 && A.length > 9 && x.length >= 80) { const n = x.length, half = Math.ceil(n / 2), Q = [], fix = (L) => (spaced ? { symbol: sp, letter: L.id.get(" ") } : null);
    for (const from of [0, (n - half) >> 1, n - half]) { const w = x.slice(from, from + half); for (const L of LS) { const r = relabel(L, w, A.length, rnd, { steps: 8000, hot: 12, fixed: fix(L) }); if (r) Q.push([r.bits, L, w]); } }
    const mended = Q.sort((p, q) => p[0] - q[0]).slice(0, 2 * deep).map(([, L, w]) => { const r = relabel(L, w, A.length, rnd, { starts: 4, fixed: fix(L) }), to = new Array(A.length).fill(-1); w.forEach((v, i) => { to[v] = r.y[i]; }); const free = Array.from(L.b1, (_, i) => i).filter((c) => !to.includes(c)).sort((p, q) => L.b1[p] - L.b1[q]); to.forEach((v, i) => { if (v < 0) to[i] = free.shift(); });
      const y = new Int32Array(n), held = () => { for (let i = 0; i < n; i++) y[i] = to[x[i]]; return patches(L, y, say).bits; }; let c0 = held(); for (let moved = true; moved;) { moved = false; for (let p = 0; p < A.length; p++) { if (p === sp && spaced) continue; for (let q = p + 1; q < A.length + free.length; q++) { if (q === sp && spaced) continue; const swap = () => { if (q < A.length) [to[p], to[q]] = [to[q], to[p]]; else [to[p], free[q - A.length]] = [free[q - A.length], to[p]]; }; swap(); const c = held(); if (c < c0 - 1e-6) { c0 = c; moved = true; } else swap(); } } } held(); return [c0, L, y, r.key]; });
    for (const [q, L, y, key] of mended) G.push({ redo: { order: "as written", letters: {}, spans: spans(y, L) }, what: `${L.l}: in places, letters stand for others`, kind: "language", l: L.l, how: "in places", save: noise - q - key - 1 - tried, kept: dots(y, L) }); }
  // A KEYED SHIFT IN PLACES: the key is climbed on a half of the string (the first, the middle, the last) as if that were all, and the likeliest are then held to the whole, noise where noise is cheaper
  { const Q = [], n = x.length, half = Math.ceil(n / 2); if (!told() && n >= 60) for (const L of LS) for (const g of rings(L)) { const { ring, pos, R } = ringOf(L, g), d = x.map((v) => L.id.get(A[v]) ?? -1); if (d.some((v) => v < 0)) continue; for (const from of [0, (n - half) >> 1, n - half]) { const w = d.slice(from, from + half); let own = 0, before = 0; for (let i = from; i < from + half; i++) own -= lg(say[i]); for (let i = 0; i < from; i++) if (pos[d[i]] >= 0) before++;
        for (let k = 2; k <= 8; k++) { const r = shifts(L, w, k, null, 1, g); Q.push([r.bits + r.key - own, L, ring, pos, R, d, Array.from({ length: k }, (_, c) => r.sh[(((c - before) % k) + k) % k])]); } } }
    const done = Q.sort((u, v) => u[0] - v[0]).slice(0, 4 * deep).map(([, L, ring, pos, R, d, sh]) => { const k = sh.length, y = new Int32Array(n), held = () => { let j = 0; for (let i = 0; i < n; i++) y[i] = pos[d[i]] < 0 ? d[i] : ring[(pos[d[i]] + sh[j++ % k]) % R]; return patches(L, y, say).bits; }; let c0 = held(); for (let moved = true; moved;) { moved = false; for (let c = 0; c < k; c++) { let bs = sh[c]; for (let s = 0; s < R; s++) { sh[c] = s; const q = held(); if (q < c0 - 1e-6) { c0 = q; bs = s; moved = true; } } sh[c] = bs; } } held(); return [c0, L, y, k, R, ring, sh]; }).sort((u, v) => u[0] - v[0]).slice(0, 4);
    for (const [q, L, y, k, R, ring, sh] of done) G.push({ redo: { order: "as written", ring: ring.map((c) => L.A[c]).join(""), shifts: [...sh], spans: spans(y, L) }, what: `${L.l}: in places, shifted by a key of ${k}`, kind: "language", l: L.l, how: "in places", save: noise - q - k * lg(R) - 2 * lg(k + 1) - 1 - lg(know.length), kept: dots(y, L) }); }
  // SIGNS OF MORE THAN ONE MARK: read by twos and threes, a sign standing for a letter; the list of signs is paid for
  for (const g of [2, 3, 4, 5, 6]) { if (x.length % g || spaced) continue; const z = []; for (let i = 0; i < x.length; i += g) z.push(x.slice(i, i + g).join(",")); const B = [...new Set(z)], S = B.length; if (S < 10 || S > 32 || z.length < 60) continue; const m = new Map(B.map((c, i) => [c, i])), y = z.map((c) => m.get(c)), list = S * lg(A.length ** g) - Array.from({ length: S }, (_, i) => lg(i + 1)).reduce((a, b) => a + b, 0), Q = [];
    for (const { joined: L } of know) { const r = L && relabel(L, y, S, rnd, { steps: 8000, hot: 12 }); if (r) Q.push([r.bits, L]); } for (const [, L] of Q.sort((a, b) => a[0] - b[0]).slice(0, deep)) { const r = relabel(L, y, S, rnd, { starts: 6 }); r.key += Math.max(0, list); add(L, r, `signs of ${g} marks stand for letters`, { order: "as written", marks: g, letters: {} }); } }
  // what was read is held up to every other language: near ones ("konnen wir" in Dutch letters) are told apart by the reading, not by which was climbed first
  const top = G.filter((g) => g.read).sort((a, b) => b.save - a.save)[0]; if (top && top.save > 0) { const own = know.map((k) => (spaced ? k.spaced : k.joined)).find((L) => L?.l === top.l), was = cost4(own, [...top.read].map((c) => own.id.get(c)));
    for (const k of know) { const L = spaced ? k.spaced : k.joined; if (!L || L.l === top.l) continue; const y = [...top.read].map((c) => L.id.get(c)); if (y.some((v) => v === undefined)) continue; G.push({ ...top, what: `${L.l}: ${top.how}`, l: L.l, save: top.save + was - cost4(L, y) }); } }
  // HELD UP BY WORDS: the readings that save the most by their letters are priced again by the words they fall into; where letters stand for others, the key is mended by the words
  const byWords = G.filter((g) => g.kind === "language" && g.read).sort((a, b) => b.save - a.save).slice(0, 4 * deep);
  for (const g of byWords) { const k = know.find((k) => (spaced ? k.spaced : k.joined)?.l === g.l); if (!k?.words) continue; const L = spaced ? k.spaced : k.joined, X = lexOf(L), y = [...g.read].map((c) => L.id.get(c)), was = cost4(L, y);
    const r = g.how.startsWith("letters stand") ? mended(L, X, y, rnd) : { bits: both(L, X, y).bits, y }; g.save += was - r.bits; g.read = [...r.y].map((c) => L.A[c]).join(""); }
  const g = G.filter((g) => g.kind === "language" && g.read && g.how.startsWith("letters stand")).sort((a, b) => b.save - a.save)[0], k = g && know.find((k) => (spaced ? k.spaced : k.joined)?.l === g.l);
  if (g && k?.words && !G.some((o) => o !== g && o.save > Math.max(0, g.save))) { const L = spaced ? k.spaced : k.joined, y = [...g.read].map((c) => L.id.get(c)), at = x.map((_, i) => i).filter((i) => !spaced || x[i] !== sp), fix = spaced ? { symbol: sp, letter: L.id.get(" ") } : null, o = g.how.endsWith("backwards") ? [...x].reverse() : x;
    if (costWords(L, lexOf(L), y) < cost4(L, y)) { const find = (z) => relabel(L, z, A.length, rnd, { starts: 2, steps: 12000, fixed: fix }).bits, mine = find(o), dealt = Array.from({ length: DEALT }, () => { const z = [...x], d = shuffled(at.map((i) => x[i]), rnd); at.forEach((i, j) => { z[i] = d[j]; }); return find(z); }), m = dealt.reduce((a, b) => a + b) / DEALT, sd = Math.sqrt(dealt.reduce((a, b) => a + (b - m) ** 2, 0) / (DEALT - 1));
      const t = (m - mine) / (sd * Math.sqrt(1 + 1 / DEALT) + 1e-9), lift = beyond(t, DEALT - 1) - tried - g.save; if (lift > 0) for (const q of G) if (q.kind === "language" && q.read && q.how.startsWith("letters stand")) { q.save += lift; q.control = { mine: +mine.toFixed(1), shuffled: dealt.map((v) => +v.toFixed(1)), t: +t.toFixed(2), lift: +lift.toFixed(1) }; } } } // those of its own kind keep their distance from it
  return G.sort((a, b) => b.save - a.save);
}

export const LOOKED = 600;
/** tablesOf({ tables, bits, words }) -> [{ spaced, joined }]: the reader's letters as handed over, one pair for each language */
export function tablesOf({ tables, bits, words = null }) {
  const by = new Map(); let at = 0;
  for (const t of tables) { const K = t.letters.length, L = { l: t.language, A: t.letters, id: new Map(t.letters.map((c, i) => [c, i])), K, b1: bits.subarray(at, at + K), b4: bits.subarray(at + K, at + t.size) }; at += t.size; if (!by.has(t.language)) by.set(t.language, {}); by.get(t.language)[t.spaces ? "spaced" : "joined"] = L; }
  if (words) for (const [l, x] of by) x.words = words[l] ?? null;
  return [...by.values()].filter((x) => x.spaced && x.joined);
}
/** noiseBits(text) -> what the string costs as noise */
export function noiseBits(text) { const cs = [...text], K = new Set(cs).size, c = new Map(); let bits = 0; cs.forEach((x, i) => { const v = c.get(x) ?? 0; bits -= lg((v + 0.5) / (i + K / 2)); c.set(x, v + 1); }); return bits; }
/** inStretches(text, weights) -> what the words are worth (ln) told as stretches, one language at a time, every change paid for: one word in 461 that open or stand after a mark begins a run of two foreign words or more, one in 1,835 elsewhere
 *  (counted in the open trees of 43 languages, 7.58 million words). So a saying in two languages, one after the other, is words and no cipher (owner, 2026-12-30: things are in one language at a time) */
export const INSIDE = Object.freeze({ open: 461, elsewhere: 1835 });
export function inStretches(text, { languages, words }) {
  const K = languages.length; let on = words[0].lp.slice(), come = new Array(K).fill(-Infinity); // on: in the language; come: just come to it, and the next word is in it too
  for (let t = 1; t < words.length; t++) { const e = words[t].lp, open = /\p{P}/u.test(text.slice(words[t - 1].at[1], words[t].at[0])), into = Math.max(...on) - Math.log((open ? INSIDE.open : INSIDE.elsewhere) * K), kept = on.map((v, i) => Math.max(v, come[i]) + e[i]); come = e.map((x) => into + x); on = kept; } // regex-ok: punctuation of any script
  return Math.max(...on);
}
/** wordsSave(text, weights) -> { language, save }: what is saved by taking the string for words of the likeliest language, or of several one after another, by the reader's own price of each word; what stands in no word is priced as noise is */
export function wordsSave(text, { languages, words }) {
  const cs = [...text], K = new Set(cs).size, c = new Map(); let at = 0, noise = 0, rest = 0; const inWord = (i) => words.some((w) => w.at[0] <= i && i < w.at[1]);
  cs.forEach((x, i) => { const v = c.get(x) ?? 0, b = -lg((v + 0.5) / (i + K / 2)); c.set(x, v + 1); noise += b; if (!inWord(at) && x !== " ") rest += b; at += x.length; });
  if (!words.length) return { language: null, save: 0 }; let best = 0; const lp = languages.map((_, j) => words.reduce((a, w) => a + w.lp[j], 0)); lp.forEach((v, j) => { if (v > lp[best]) best = j; });
  return { language: languages[best], save: noise + Math.max(lp[best], inStretches(text, { languages, words })) / Math.LN2 - rest };
}
/** severally(own, know, rnd) -> guesses with one letter having several signs. A sign is a mark, a pair or three of them, or a group between spaces where all are as long. Tried only where there are more signs than letters and each is met
 *  FEW times or more on the whole: fewer cannot pay for the list of what they stand for. The signs that best save by letters are mended by the words they then fall into */
export const FEW = 2.5, CLEAR = 40;
export function severally(own, know, rnd) {
  const G = [], groups = own.split(" ").filter(Boolean), marks = [...own].filter((c) => c.trim()), K = new Set(marks).size, by = (g) => Array.from({ length: marks.length / g }, (_, i) => marks.slice(i * g, i * g + g).join("")), size = [...groups[0] ?? ""].length;
  const kinds = [["signs", marks]]; if (groups.length > 1 && size > 1 && groups.every((w) => [...w].length === size)) kinds.push(["groups", groups]); else if (K <= 16) for (const g of [2, 3]) if (marks.length % g === 0) kinds.push([`signs of ${g} marks`, by(g)]);
  const noise = noiseBits(own), ways = lg(know.length * kinds.length * 2);
  for (const [name, z] of kinds) { const A = [...new Set(z)], S = A.length, n = z.length, id = new Map(A.map((c, i) => [c, i])), x = z.map((c) => id.get(c)); if (n < FEW * S || S <= 26) continue;
    const say = Math.min(noise, noiseBits(x.map((v) => String.fromCodePoint(0x4e00 + v)).join(""))), Q = []; for (const { joined: L, words } of know) if (S > L.K) Q.push([Infinity, L, words, null]);
    // one start in three or so comes to the right reading, and until one does the right language looks like any other: so none is dropped before each has had four; then the best eight have four more. Once one saves CLEAR bits the rest is not run
    let clear = false; for (const [most, rounds] of [[Q.length, 4], [8, 4]]) { for (let i = 0; i < rounds && !clear; i++) for (const e of Q.slice(0, most)) { const t = many(e[1], x, S, rnd), c = t.bits + t.key; if (c < e[0]) { e[0] = c; e[3] = t; } if (say - c > CLEAR) { clear = true; break; } } Q.sort((a, b) => a[0] - b[0]); }
    for (const [, L, words, q] of Q.slice(0, 2).filter((e) => e[3])) { let bits = q.bits + q.key, y = q.y;
      if (words) { const X = lexicon(L, words), at = A.map(() => []); x.forEach((v, i) => at[v].push(i)); const to = Int32Array.from(q.to), own = at.reduce((a, q) => a + picks(1, q.length), 0), side = () => { const N = new Map(); let p = -own; to.forEach((c, v) => { const e = N.get(c) ?? [0, 0]; e[0]++; e[1] += at[v].length; N.set(c, e); p += L.b1[c] / STEP; }); for (const [h, m] of N.values()) p += picks(h, m); return p; }, now = () => both(L, X, y);
        let b = now(), c = b.score + side(); bits = Math.min(bits, b.bits + side());
        for (let moved = true, sweeps = 0; moved && sweeps < 3; sweeps++) { moved = false; for (let v = 0; v < S; v++) for (let a = 0; a < L.K; a++) { const was = to[v]; if (a === was) continue; to[v] = a; for (const i of at[v]) y[i] = a; const e = now(), d = e.score + side(); if (d < c - 1e-6) { c = d; moved = true; bits = e.bits + side(); } else { to[v] = was; for (const i of at[v]) y[i] = was; } } }
        if (costWords(L, X, y) >= cost4(L, y)) continue; } // letters that fall into no words are babble
      G.push({ what: `${L.l}: each letter has several signs${name === "signs" ? "" : `, ${name}`}`, kind: "language", l: L.l, how: "several signs", redo: { order: "as written", ...(name === "signs" ? {} : name === "groups" ? { groups: true } : { marks: [...z[0]].length }), letters: {} }, save: say - bits - ways, read: [...y].map((c) => L.A[c]).join("") }); } }
  return G;
}
/** picks(h, m) -> bits for m picks among h signs, each told by the picks before it, but for the part that is the same whatever a sign stands for (Dirichlet) */
const picks = (h, m) => { let b = 0; for (let i = 0; i < m; i++) b += lg(i + h / 2); return b; };
/** taken(on, redo) -> the signs of the string in the order they are read in */
export function taken(on, { order = "as written", marks = 0, groups = false }) {
  const z = groups ? on.split(" ").filter(Boolean) : marks ? [...on].filter((c) => c.trim()).reduce((a, c, i) => (i % marks ? (a[a.length - 1] += c) : a.push(c), a), []) : [...on];
  if (order === "backwards") return z.reverse(); if (!order.columns) return z; const k = order.columns.length, n = z.length, rows = Math.ceil(n / k), full = n % k || k, y = new Array(n); let p = 0; for (const c of order.columns) for (let r = 0; r < (c < full ? rows : rows - 1); r++) y[r * k + c] = z[p++]; return y;
}
/** look(text, know) -> { looked, noise, guesses }: the best guesses first. The same string and tables give the same guesses (seeded by the string). `letters` true where letters would be of use and were not handed in.
 *  Whether it is the same text in other signs is asked first (written.mjs); where that reads it, or `hunt` is false, no key is hunted for */
export function look(text, know = null, { hunt = true } = {}) {
  const own = [...text].slice(0, LOOKED).join(""), marks = own.toLowerCase(), said = [...marks.normalize("NFD")].filter((c) => /[\p{L}\p{N} ]/u.test(c)).join("").replace(/ +/g, " ").trim(); // regex-ok: letters and figures of any script, runs of spaces
  const seed = [...own].reduce((a, c) => (a * 31 + c.codePointAt(0)) | 0, 7), pick = (G) => G.map(({ what, kind, l = null, how = null, save, text: told = null, read = null, kept = null, strands = null, onward = null, repeats = null, redo = null, control = null }) => ({ what, kind, language: l, how, save: +save.toFixed(1), read: read ?? kept, whole: !!read, ...(told ? { text: told } : {}), ...(strands ? { strands } : {}), ...(onward ? { onward } : {}), ...(repeats ? { repeats } : {}), ...(redo ? { redo } : {}), ...(control ? { control } : {}) }));
  const heard = (t) => [...t.toLowerCase().normalize("NFD")].filter((c) => /[\p{L}\p{N} ]/u.test(c)).join("").replace(/ +/g, " ").trim(), other = know?.length ? pick(ways(text, know, { both, cutWords, lexicon, noiseBits, letters: cost4, guesses: hunt ? (t) => pick(guesses(heard(t), know, rng(seed))) : null })) : [], read = other.some((g) => g.save > WELL * marks.length); // regex-ok: letters and figures of any script, runs of spaces
  const order = pick(guesses(own, [], rng(seed))), G = [...order.filter((g) => g.kind === "order"), ...other]; if (know?.length && said.length > 1 && hunt && !read) G.push(...pick(guesses(said, know, rng(seed))).filter((g) => g.kind === "language"));
  if (know?.length && hunt && !G.some((g) => g.kind === "language" && g.save > WELL * said.length)) G.push(...pick(severally(own, know, rng(seed))));
  const seen = new Set(), out = G.sort((a, b) => b.save - a.save || (a.what < b.what ? -1 : 1)).filter((g) => { const k = `${g.kind}|${g.language}|${g.how === "as it stands"}|${g.read ?? g.what}`; return !seen.has(k) && seen.add(k); });
  // HOW IT IS REDONE BY HAND, from this entry alone (signal-audit.mjs does so, and calls nothing here): the string it was done on, the order it is taken in, and the key
  for (const g of out) { if (!g.redo || g.redo.written) continue; const on = g.how === "several signs" ? own : said, R = g.redo, full = R.letters && !Object.keys(R.letters).length ? taken(on, R) : null; g.redo = { on, ...R };
    if (full) { const key = {}, text = g.read, at = R.spans ? R.spans.flatMap(([a, b]) => Array.from({ length: b - a }, (_, i) => a + i)) : full.map((_, i) => i), letters = [...(R.spans ? text.replaceAll("·", "") : text)]; at.forEach((i, j) => { key[full[i]] = letters[j]; }); g.redo.letters = Object.fromEntries(Object.entries(key).sort((a, b) => (a[0] < b[0] ? -1 : 1))); } }
  // the best reading as a telling: its words set apart where the string had none apart, and of a reading in places what stands together
  for (const g of out.slice(0, 3)) { if (g.text) continue; const k = g.kind === "language" && g.read && know?.find((k) => k.joined.l === g.language); if (!k?.words) continue; const L = k.joined, X = lexicon(L, k.words), apart = (t) => (t.includes(" ") ? t.trim() : cutWords(L, X, Int32Array.from([...t], (c) => L.id.get(c)))); g.text = g.read.split("·").filter((t) => [...t].length >= 12).map(apart).join(". ") || null; }
  return { looked: [...own].length, noise: +noiseBits(own).toFixed(1), guesses: out, seed };
}
