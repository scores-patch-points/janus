// janus/native/organs/reckon.mjs — Q1, COUNTING AND ARITHMETIC: a sum that was SAID becomes an expression, and an engine that was handed in works it out.
// Janus computes nothing by hand here: no + or * of its own. The engine is math.js (native/vendor/mathjs), handed in by whoever runs janus.
//   Input is one EOT record's words in the order they were said (lemma, part of speech, features, roles), never the text.
//   WHICH WORD NAMES WHICH OPERATION is not typed here. It is found from two givers, each named in the answer:
//     the engine's own documentation (every function's name, category and syntax: math.help), and
//     the dictionary (senses(word) → [{ pos, glosses, of, tags }], handed in): a word names an operation when its own form, the form it is a form of, or a word
//     of one of its senses is the name of an engine function in the categories of ARITH (declared below, the engine's own category names).
//   A number said as a word ("twelve") is the numeral its dictionary sense gives. A word of an open class that names no operation is a gap, never skipped.
// DECLARED, typed in: ARITH (which engine categories are arithmetic); RELATING (the dictionary's parts of speech whose senses may name an operation); MATH_TAGS (the dictionary's own labels on a sense of arithmetic); that a function the
//   engine writes between its arguments ("x * y") is said between them, that one it writes around a single argument is said before its number when a number
//   follows it and after its number otherwise, and that in "take A from B" the one taken from (apādāna) is the first argument.
// NOT DONE: variables, equations, calculus, units, numbers said in several words ("twenty four"), any language whose dictionary was not handed in.
const ARITH = new Set(["Operators", "Arithmetic"]), RELATING = new Set(["verb", "prep"]), MATH_TAGS = new Set(["arithmetic", "mathematics"]);
const OPEN = new Set(["NOUN", "VERB", "ADJ", "ADV", "PROPN", "INTJ", "X", "SYM"]);
const lo = (s) => String(s ?? "").toLowerCase(), words = (g) => lo(g).split(/[^\p{L}\p{N}]+/u).filter(Boolean); // regex-ok: splits a gloss at whatever is not a letter or digit, in any script

/** functionsOf(engine) → Map(name → { name, category, infix, arity }) read off the engine's own documentation */
export function functionsOf(engine) {
  const out = new Map();
  for (const name of Object.keys(engine)) { let d; try { d = engine.help(name).doc; } catch { continue; } if (!d?.syntax?.length || typeof engine[name] !== "function") continue;
    const call = d.syntax.find((s) => s.startsWith(name + "(")), arity = call ? call.slice(name.length + 1, call.indexOf(")")).split(",").filter((x) => x.trim()).length : null;
    const m = d.syntax.map((s) => s.match(/^x\s*(\S+)\s*y$/)).find(Boolean); // regex-ok: the engine's own syntax line "x <sign> y"
    out.set(lo(name), { name, category: d.category, description: d.description ?? "", infix: m && !/^\p{L}+$/u.test(m[1]) ? m[1] : null, arity }); } // regex-ok: a sign, not a word ("x mod y" is a word)
  return out;
}

/** operationOf(word, { fns, senses }) → { fn, by } | { several } | null — which engine function a word names, and who says so.
 *  A sense counts only when it is the sense of a verb or of a relation word and its definition OPENS with the operation ("To multiply.", "Divided by."):
 *  a definition that merely mentions one ("the second half of a divided beat") names nothing. */
export function operationOf({ form, lemma }, { fns, senses }) {
  // an engine function counts only when the dictionary itself has its name as a verb of arithmetic: "fix" and "sign" are engine functions and ordinary words
  const arith = (w) => { const f = fns.get(lo(w)); return f && ARITH.has(f.category) && (senses(lo(w)) ?? []).some((s) => s.pos === "verb" && (s.tags ?? []).some((t) => MATH_TAGS.has(t))) ? f : null; };
  for (const w of new Set([lo(form), lo(lemma)])) if (arith(w)) return { fn: arith(w), by: "the engine's own name for it" };
  const ss = [...new Set([lo(form), lo(lemma)])].flatMap((w) => senses(w) ?? []);
  for (const s of ss) for (const o of s.of ?? []) if (arith(o)) return { fn: arith(o), by: `the dictionary: a form of "${o}"` };
  const base = (w) => arith(w) ?? (senses(w) ?? []).flatMap((s) => s.of ?? []).map(arith).find(Boolean) ?? null;
  const got = new Map();
  // the definition must BE the operation: its first clause is the operation alone ("To multiply."), or the operation and one relation word ("Divided by.")
  for (const s of ss.filter((x) => RELATING.has(x.pos))) { const g = s.glosses?.[0]; if (!g) continue;
    let w = words(g.split(/[;,.(:]/u)[0]); // regex-ok: the first clause of a definition, cut at its first mark of punctuation
    if (s.pos === "verb" && w.length > 1 && (senses(w[0]) ?? []).some((x) => x.pos === "particle")) w = w.slice(1);
    const f = w.length && w.length <= 2 ? base(w[0]) : null; if (!f || (w[1] && !(senses(w[1]) ?? []).some((x) => x.pos === "prep"))) continue;
    got.set(f.name, { fn: f, by: `the dictionary: "${g}"` }); }
  return got.size === 1 ? [...got.values()][0] : got.size > 1 ? { several: [...got.keys()] } : null;
}
/** phraseOf(two words, { fns }) → every arithmetic function whose own description holds the two words together ("square root"), or null. More than one
 *  is not chosen between here: reckon works the sum with each, and they must agree (reasoning-library.js's law: two methods, one answer). */
export function phraseOf(a, b, { fns }) { const p = `${lo(a)} ${lo(b)}`, hit = [...fns.values()].filter((f) => ARITH.has(f.category) && lo(f.description).includes(p)); return hit.length ? { fns: hit, by: `the engine's description of ${hit.map((f) => f.name).join(" and ")}` } : null; }

/** valueOf(row, { senses }) → a numeral string | null */
function valueOf(r, { senses }) {
  if (/^\p{Nd}[\p{Nd}.,]*$/u.test(r.form)) return r.form.replace(/(\p{Nd}),(?=\p{Nd}{3}(\P{Nd}|$))/gu, "$1"); // regex-ok: digits, and a comma that groups thousands
  const got = new Set((senses(lo(r.form)) ?? []).filter((s) => s.pos === "num").flatMap((s) => (s.glosses ?? []).flatMap((g) => g.match(/\p{Nd}+/gu) ?? []))); // regex-ok: the numerals a dictionary sense writes
  return got.size === 1 ? [...got][0] : null;
}

/** reckon(rows, { engine, senses }) → { expression, value, givers } | { gap, ... }. rows: [{ form, lemma, upos, feats, karaka }] in said order. */
export function reckon(rows, { engine, senses, fns = functionsOf(engine) }) {
  const toks = [], givers = [];
  for (let i = 0; i < rows.length; i++) { const r = rows[i];
    const two = rows[i + 1] && OPEN.has(r.upos) && OPEN.has(rows[i + 1].upos) ? phraseOf(r.form, rows[i + 1].form, { fns }) : null;
    if (two && two.fns.every((f) => !f.infix && f.arity === two.fns[0].arity)) { toks.push({ fn: two.fns[0], among: two.fns }); givers.push({ word: `${r.form} ${rows[i + 1].form}`, names: two.fns.map((f) => f.name).join(" or "), by: two.by }); i++; continue; }
    if (r.upos === "NUM") { const v = valueOf(r, { senses }); if (v == null) return { gap: "number_unread", word: r.form }; toks.push({ num: v, from: r.karaka === "apādāna" }); continue; }
    const op = operationOf(r, { fns, senses });
    if (op?.fn) { toks.push({ fn: op.fn }); givers.push({ word: r.form, names: op.fn.name, by: op.by }); continue; }
    if (op?.several && OPEN.has(r.upos)) return { gap: "operation_contested", word: r.form, among: op.several };
    if (OPEN.has(r.upos)) return { gap: "word_names_no_operation", word: r.form };
  }
  if (!toks.some((t) => t.fn) || !toks.some((t) => t.num)) return { gap: "no_sum_said" };
  // where a phrase named more than one function, the sum is worked with each; the ones the engine takes must give one answer
  const open = toks.filter((t) => t.among?.length > 1), picks = open.reduce((acc, t) => acc.flatMap((c) => t.among.map((f) => new Map([...c, [t, f]]))), [new Map()]).slice(0, 16), got = [];
  for (const pick of picks) { const r = work(toks.map((t) => (pick.has(t) ? { fn: pick.get(t) } : { ...t })), engine); if (r.gap && r.gap !== "engine_refused") return r; if (!r.gap) got.push(r); }
  if (!got.length) return { gap: "engine_refused", among: open.flatMap((t) => t.among.map((f) => f.name)) };
  if (new Set(got.map((r) => r.value)).size > 1) return { gap: "operation_contested", answers: got.map((r) => `${r.expression} = ${r.value}`) };
  return { ...got[0], ...(got.length > 1 ? { agreed: got.map((r) => r.expression) } : {}), givers, engine: `mathjs ${engine.version}` };
}
function work(toks, engine) {
  // a function written around one argument takes the number said after it, else the one said before it
  for (let i = 0; i < toks.length; i++) { const t = toks[i]; if (!t.fn || t.fn.infix || t.fn.arity !== 1) continue;
    if (toks[i + 1]?.num) toks.splice(i, 2, { num: `${t.fn.name}(${toks[i + 1].num})` }); else if (toks[i - 1]?.num) { toks.splice(i - 1, 2, { num: `${t.fn.name}(${toks[i - 1].num})` }); i--; } else return { gap: "operation_without_its_number", names: t.fn.name }; }
  // a function of two said BEFORE both its numbers ("subtract 5 from 12"): the one taken from goes first
  if (toks[0]?.fn && toks.length === 3 && toks[1].num && toks[2].num) { const [a, b] = toks[2].from ? [toks[2], toks[1]] : [toks[1], toks[2]]; toks.splice(0, 3, { num: `${toks[0].fn.name}(${a.num}, ${b.num})` }); }
  const parts = []; for (const [i, t] of toks.entries()) { if (t.num) { if (toks[i - 1]?.num) return { gap: "two_numbers_and_nothing_between", at: t.num }; parts.push(t.num); } else if (t.fn.infix && toks[i - 1]?.num && toks[i + 1]?.num) parts.push(t.fn.infix); else return { gap: "operation_without_its_numbers", names: t.fn.name }; }
  const expression = parts.join(" ");
  try { const v = engine.evaluate(expression); return { expression, value: engine.format(v, { precision: 14 }) }; } catch (e) { return { gap: "engine_refused", expression, why: String(e?.message ?? e).slice(0, 160) }; }
}
