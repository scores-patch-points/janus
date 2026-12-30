import test from "node:test"; import assert from "node:assert/strict";
import { beyond, both, costWords, guesses, lexicon, look, noiseBits, onward, patches, repeats, rng, series, shuffled, tablesOf, wordsSave, inStretches } from "./signal.mjs"; import { audit, redo, rerun } from "./signal-audit.mjs";
// a language made here, so that nothing is taken from outside: words of its own, drawn over and over, and its letters counted as the reader counts them
const WORDS = ["mano", "tirel", "so", "velka", "duri", "nam", "ostre", "pilano", "ke", "surat", "belim", "gona", "fihe", "rusta", "lo"], AZ = [..." abcdefghijklmnopqrstuvwxyz"];
const talk = (seed, n) => { const r = rng(seed), o = []; while (o.join(" ").length < n) o.push(WORDS[Math.floor(r() * WORDS.length)]); return o.join(" ").slice(0, n).trim(); };
function letters(spaces) { const A = spaces ? AZ : AZ.slice(1), K = A.length, id = new Map(A.map((c, i) => [c, i])), x = [...talk(1, 60000).replaceAll(" ", spaces ? " " : "")].map((c) => id.get(c)), bits = Buffer.alloc(K + K ** 4, 80), one = new Float64Array(K), four = new Map();
  x.forEach((v) => one[v]++); for (let i = 0; i < K; i++) bits[i] = Math.min(255, Math.round(-Math.log2((one[i] + 0.5) / (x.length + K / 2)) * 8));
  for (let i = 3; i < x.length; i++) { const h = (x[i - 3] * K + x[i - 2]) * K + x[i - 1]; let c = four.get(h); if (!c) four.set(h, (c = new Map([["n", 0]]))); c.set("n", c.get("n") + 1); c.set(x[i], (c.get(x[i]) ?? 0) + 1); }
  for (const [h, c] of four) for (let d = 0; d < K; d++) bits[K + h * K + d] = Math.min(255, Math.round(-Math.log2(((c.get(d) ?? 0) + 0.02) / (c.get("n") + 0.02 * K)) * 8));
  return { language: "made", spaces, letters: A, size: bits.length, bits }; }
const T = [letters(true), letters(false)], know = tablesOf({ tables: T.map(({ bits, ...t }) => t), bits: Buffer.concat(T.map((t) => t.bits)) });
const az = AZ.slice(1).join(""), shift = (t, key) => { let j = 0; return [...t].map((c) => (c === " " ? c : az[(az.indexOf(c) + key[j++ % key.length]) % 26])).join(""); };
const TEXT = talk(9, 160);

test("a text is read through letters standing for others, a key, its order and more than one of them", () => {
  const r = rng(3), p = shuffled([...az], r), swapped = [...TEXT].map((c) => (c === " " ? c : p[az.indexOf(c)])).join("");
  for (const [s, how] of [[swapped, /stand for others/], [shift(TEXT, [3, 11, 7]), /shifted by a key/], [[...TEXT].reverse().join(""), /backwards/], [[...shift(TEXT, [5, 2, 19])].reverse().join(""), /backwards, shifted/]]) { const g = look(s, know).guesses[0]; assert.equal(g.read, TEXT); assert.match(g.what, how); assert.ok(g.save > 50); }
});
test("a text that starts part of the way through noise is found where it is", () => { const r = rng(5), any = Array.from({ length: 80 }, () => az[Math.floor(r() * 26)]).join(""), g = look(any + TEXT.replaceAll(" ", ""), know).guesses[0]; assert.equal(g.kind, "language"); assert.equal(g.whole, false); assert.ok(g.read.includes(TEXT.replaceAll(" ", "").slice(20, 80))); });
test("noise saves nothing worth the name, with the letters handed in and without", () => { let most = -Infinity; for (let i = 0; i < 12; i++) { const r = rng(40 + i), A = i % 3 === 0 ? az : i % 3 === 1 ? "0123456789abcdef" : "HT", s = Array.from({ length: 200 }, () => A[Math.floor(r() * A.length)]).join(""); most = Math.max(most, look(s, i % 2 ? null : know).guesses[0]?.save ?? 0); } assert.ok(most < 10, `noise saved ${most} bits`); });
test("a string's own letters scrambled are no language", () => { const g = look(shuffled([...TEXT], rng(8)).join(""), know).guesses.find((x) => x.kind === "language"); assert.ok(!g || g.save < 10); });
test("an order that is no language is found with no letters handed in", () => { const g = look(Array.from({ length: 30 }, (_, i) => 12 + 5 * (i >> 1) + 2 * (i & 1)).join(" ")).guesses[0]; assert.equal(g.kind, "order"); assert.match(g.what, /numbers/); assert.ok(g.save > 50); });
test("the same string gives the same guesses", () => { const s = shift(TEXT, [3, 11, 7]); assert.deepEqual(look(s, know), look(s, know)); });
test("words are held against noise in the same bits; what stands in no word is priced as noise", () => {
  const w = (lp) => ({ languages: ["a", "b"], words: [{ at: [0, 4], form: "mano", lp }] }); assert.equal(wordsSave("mano", w([-2, -9])).language, "a"); assert.ok(wordsSave("mano", w([-2, -9])).save > 0); assert.ok(wordsSave("mano", w([-40, -41])).save < 0); assert.deepEqual(wordsSave("12 14", { languages: ["a"], words: [] }), { language: null, save: 0 });
  assert.ok(Math.abs(noiseBits("mano") - wordsSave("mano", w([0, 0])).save) < 1e-9); });
test("a reading that holds nowhere costs next to nothing over noise", () => { const L = know[0].joined, n = 50, y = new Int32Array(n).fill(-1), p = patches(L, y, new Float64Array(n).fill(1 / 26)).bits; assert.ok(p - n * Math.log2(26) < 3); });
test("a text that holds in places is found under a key and under swapped letters, and what is noise is left out", () => {
  const r = rng(11), junk = (n) => Array.from({ length: n }, () => az[Math.floor(r() * 26)]).join(""), joined = TEXT.replaceAll(" ", ""), p = shuffled([...az], r), swapped = [...TEXT].map((c) => (c === " " ? c : p[az.indexOf(c)])).join("");
  for (const [s, plain] of [[shift(joined, [4, 9, 17]) + junk(70), joined], [`${swapped} ${junk(60)}`, TEXT]]) { const g = look(s, know).guesses[0], read = g.read.split("·").sort((a, b) => b.length - a.length)[0]; assert.match(g.what, /in places/); assert.ok(plain.includes(read.slice(4, -4)) && read.length > plain.length * 0.6, g.read); }
});
test("two texts by turns, each shifted by its own step, are taken apart", () => {
  const a = talk(21, 110).replaceAll(" ", ""), b = talk(22, 110).replaceAll(" ", ""), x = shift(a, [5]), y = shift(b, [16]), n = Math.min(x.length, y.length), g = look(Array.from({ length: n }, (_, i) => x[i] + y[i]).join(""), know).guesses[0]; assert.match(g.what, /every 2 apart/); assert.ok(g.save > 50);
});
// the same language with its words handed in too, each with its count
const MADE = { once: 0.02, words: Object.fromEntries(WORDS.map((w) => [w, 1000])) }, worded = tablesOf({ tables: T.map(({ bits, ...t }) => t), bits: Buffer.concat(T.map((t) => t.bits)), words: { made: MADE } });
test("a reading is priced by the words it falls into, run together or apart, and letters that make no word are dearer", () => {
  for (const L of [worded[0].joined, worded[0].spaced]) { const X = lexicon(L, MADE), t = L.id.has(" ") ? TEXT : TEXT.replaceAll(" ", ""), y = [...t].map((c) => L.id.get(c)), odd = shuffled(y, rng(2)); assert.ok(costWords(L, X, y) < 0.8 * t.length * 1.5); assert.ok(costWords(L, X, odd) > 2 * costWords(L, X, y)); assert.ok(both(L, X, y).bits <= costWords(L, X, y) + 1 + 1e-9); }
});
test("how far out a value stands is Student's tail, in bits", () => { assert.ok(Math.abs(beyond(2.131, 15) - Math.log2(1 / 0.025)) < 0.05); assert.equal(beyond(-1, 15), 0); assert.ok(beyond(8, 15) > beyond(5, 15)); });
test("words help a short text through, and letters shuffled are no more a language for them", () => {
  const p = shuffled([...az], rng(6)), t = talk(31, 90).replaceAll(" ", ""), s = [...t].map((c) => p[az.indexOf(c)]).join(""), of = (k) => guesses(s, k, rng(1)).find((g) => g.read && g.how.startsWith("letters stand")); assert.equal(of(worded).read, t); assert.ok(of(worded).save > of(know).save);
  const g = look(shuffled([...s], rng(4)).join(""), worded).guesses.find((g) => g.kind === "language"); assert.ok(!g || g.save < 10);
});
test("a text whose letters have several signs each is read, and its signs shuffled are not", () => {
  const r = rng(12), t = talk(41, 420).replaceAll(" ", ""), marks = shuffled(Array.from({ length: 80 }, (_, i) => String.fromCharCode(33 + i)), r), of = {}; let q = 0; for (const c of new Set(t)) of[c] = marks.slice(q, (q += 2 + ("aeou".includes(c) ? 2 : 0))); const signs = [...t].map((c) => of[c][Math.floor(r() * of[c].length)]);
  const g = look(signs.join(""), worded).guesses[0]; assert.equal(g.how, "several signs"); assert.ok([...g.read].filter((c, i) => c === t[i]).length > 0.95 * t.length, g.read); assert.ok(!look(shuffled(signs, rng(3)).join(""), worded).guesses.some((g) => g.how === "several signs" && g.save > 0));
});
test("a short series is gone on with by the rule that has no miss, and one that follows none is left", () => {
  for (const [v, next] of [[[3, 6, 12, 24, 48], [96, 192, 384]], [[1, 1, 2, 3, 5, 8, 13], [21, 34, 55]], [[1, 4, 9, 16, 25, 36], [49, 64, 81]], [[20, 17, 14, 11], [8, 5, 2]], [[1, 3, 2, 5, 3, 7, 4, 9], [5, 11, 6]]]) { const g = onward(v); assert.deepEqual(g.next, next); assert.ok(rerun(g, v)); assert.ok(!rerun({ ...g, next: [next[0] + 1] }, v)); }
  assert.equal(onward([3, 9, 4, 1, 7, 7, 2]), null); assert.equal(series("Tom has 12 apples and 3 pears"), null); assert.deepEqual(series("what comes next: 2, 4, 6, 8, 10?").next, [12, 14, 16]);
});
test("a unit said over and over is found where it is, and noise repeats nothing worth the name", () => {
  const at = (t) => { const A = [...new Set(t)].sort(); return repeats([...t].map((c) => A.indexOf(c)), A); }, g = at("ATTGACGTC" + "CAG".repeat(12) + "TTGACATTAGC"); assert.equal(g.times, 12); assert.equal([..."CAG"].sort().join(""), [...g.unit].sort().join("")); assert.ok(g.save > 30);
  let most = -Infinity; for (let i = 0; i < 300; i++) { const r = rng(900 + i), A = ["ACGT", "HT", az][i % 3]; most = Math.max(most, at(Array.from({ length: 120 }, () => A[Math.floor(r() * A.length)]).join(""))?.save ?? 0); } assert.ok(most < 10, String(most));
});
test("every reading carries what it takes to redo it, and a key that was meddled with does not come out", () => {
  const r = rng(3), p = shuffled([...az], r), joined = TEXT.replaceAll(" ", ""), swapped = [...TEXT].map((c) => (c === " " ? c : p[az.indexOf(c)])).join(""), junk = Array.from({ length: 80 }, () => az[Math.floor(r() * 26)]).join("");
  for (const t of [swapped, [...swapped].reverse().join(""), shift(TEXT, [3, 11, 7]), [...shift(TEXT, [5, 2, 19])].reverse().join(""), shift(joined, [4, 9, 17]) + junk, junk + joined]) { const b = look(t, worded), g = b.guesses[0], all = audit(b, t).filter((c) => c.ok !== null); assert.equal(g.kind, "language"); assert.ok(redo(g).same, g.what); assert.ok(all.every((c) => c.ok), JSON.stringify(all.filter((c) => !c.ok)));
    const bad = JSON.parse(JSON.stringify(g)); if (bad.redo.letters) { const k = Object.keys(bad.redo.letters).find((k) => k !== " "); bad.redo.letters[k] = "#"; } else bad.redo.shifts[0]++; assert.equal(redo(bad).same, false); }
});
test("a reading with no spaces has its words set apart", () => { const p = shuffled([...az], rng(6)), t = talk(33, 150), s = [...t.replaceAll(" ", "")].map((c) => p[az.indexOf(c)]).join(""); assert.equal(look(s, worded).guesses[0].text, t); });

test("a saying in two languages, one after the other, is words: each stretch is worth what it is in its own, the change paid for; a word alone makes no stretch", () => {
  const text = "wabo kise wabo kise wabo kise wabo kise", of = (own) => ({ languages: ["a", "b"], words: text.split(" ").map((w, i) => ({ at: [i * 5, i * 5 + 4], lp: (own[i] ? [1e-14, 1e-3] : [1e-3, 1e-14]).map(Math.log) })) }), two = of([0, 0, 0, 0, 1, 1, 1, 1]), one = of([0, 0, 0, 1, 0, 0, 0, 0]);
  assert.ok(Math.abs(inStretches(text, two) - (8 * Math.log(1e-3) - Math.log(1835 * 2))) < 1e-9); assert.ok(wordsSave(text, two).save > 0); assert.ok(Math.abs(inStretches(text, one) - (7 * Math.log(1e-3) + Math.log(1e-14))) < 1e-9);
});
