// janus/native/organs/reckon.mjs — Q1, COUNTING AND ARITHMETIC: a sum that was SAID becomes an expression, and the engines that were handed in work it out.
// Janus computes nothing by hand here: no + or * of its own. An ENGINE is an instrument (instruments.mjs): math.js (native/vendor/mathjs), or any Python
// maths tool behind the loopback door (native/instruments/python-door.py). Every engine handed in is tried, each on ITS OWN reading of the words, from its own
// documentation; where more than one works the sum, their answers must be one answer (reasoning-library.js's law: two methods, one answer), and the reply
// names each. Where none does, the gap says what each one refused, so the one who asked can hand in a tool that has it.
//   Input is one EOT record's words in the order they were said (lemma, part of speech, features, roles), never the text.
//   WHICH WORD NAMES WHICH OPERATION is not typed here. It is found from two givers, each named in the answer:
//     the engine's own documentation (every function's name, category, syntax and description), and
//     the dictionary (answers: word → [{ pos, glosses, of, tags }], the reader's answers to what janus asked on the log). A word names a function of the engine when
//       its dictionary sense is a verb or relation word whose definition IS an arithmetic function's name ("To multiply.", "Divided by."), or
//       the dictionary labels a sense of it as mathematics (MATH_TAGS) and it IS the function's name, or opens the function's description
//       ("Differentiate f ..."), or stands in the first sentence of the description ("Test whether a value is prime"). Where several functions fit, each
//       is worked and the ones the engine takes must agree.
//   A SUM WRITTEN IN NOTATION ("12 + 5", "(2 + 3) * 4") is no language's words, so no word of it is looked up: the longest stretch of what was written that the engine
//   itself parses as numbers and its signs (its `written`) is handed over whole, brackets and all, and stands as one number among whatever was said around it. A sign the
//   engine does not write (×, ÷) is the one whose operation the dictionary's sense of it names. A written sign is never read by its dictionary form ("+" was "and").
//   A number said as a word ("twelve") is the numeral its dictionary sense gives. A word of an open class that names no operation is a gap, never skipped.
//   HOW FAR a function said before its numbers reaches ("the square root of 144 plus 25") is not settled here: each reach is worked, and where they differ
//   the answer is both, named, never one of them.
//   A sum that asks WHETHER ("Is 97 prime?") is answered only by a function that gives yes or no.
// DECLARED, typed in: RELATING (the dictionary's parts of speech whose senses may name an operation); MATH_TAGS (the dictionary's own labels on a sense of
//   mathematics); OPEN; MANY (how many candidate functions one word may bring before it is called contested); that a function the engine writes between its
//   arguments ("x * y") is said between them, as is any function of exactly two that stands between two numbers, that any other is said before its numbers when numbers follow it and after its number otherwise, and that in
//   "take A from B" the one taken from (apādāna) is the first argument; that a one-letter word the reader did not mark a determiner or a person is a SYMBOL;
//   that "=" with nothing after it asks for the value, and between two written sides is the engines' ==; that a token the dictionary has as a word ("9/11"), or three numbers
//   and more joined by one "-" or "/" with no space (a date), is not a sum;
//   that a function of two handed one expression with one symbol in it is handed that symbol too; that two engines agree when their numbers are equal.
//   that a word defined as so many for every so many ("percent": "For every hundred") divides the number before it, and that a part so named, with a number after it and no operation between, is multiplied by it.
// NOT DONE: a sum whose value is wanted in the middle of other sums' words is still subject to how far those reach; equations said in words ("equals"), which percent one number is of another, units, numbers said in several words ("twenty four"), any language whose dictionary was not handed in.
const RELATING = new Set(["verb", "prep"]), MATH_TAGS = new Set(["arithmetic", "mathematics", "algebra", "calculus", "geometry", "number theory", "trigonometry", "mathematical analysis", "combinatorics", "statistics"]), MANY = 8;
const SIGNS = new Set(["+", "-", "*", "/", "^"]); // DECLARED: the signs of the notation every engine handed in reads
const OPEN = new Set(["NOUN", "VERB", "ADJ", "ADV", "PROPN", "INTJ", "X", "SYM"]);
const lo = (s) => String(s ?? "").toLowerCase(), words = (g) => lo(g).split(/[^\p{L}\p{N}]+/u).filter(Boolean); // regex-ok: splits a gloss at whatever is not a letter or digit, in any script

/** functionsOf(docs) → Map(name → { name, category, description, infix, arity }) from an engine's own documentation: [{ name, category, syntax, description }] */
export function functionsOf(docs) {
  const out = new Map();
  for (const d of docs) { if (!d?.syntax?.length) continue; const name = d.name;
    const call = d.syntax.find((s) => s.startsWith(name + "(")), inside = call ? call.slice(name.length + 1, call.indexOf(")")).split(",").map((x) => x.trim()).filter(Boolean) : null, arity = inside && !inside.includes("...") ? inside.length : null;
    const m = d.syntax.map((s) => s.match(/^x\s*(\S+)\s*y$/)).find(Boolean); // regex-ok: the engine's own syntax line "x <sign> y"
    out.set(lo(name), { name, category: d.category, description: d.description ?? "", first: lo(String(d.description ?? "").split(/[.:;(]/u)[0]), infix: m && !/^\p{L}+$/u.test(m[1]) ? m[1] : null, arity }); } // regex-ok: a sign, not a word ("x mod y" is a word); the first sentence of a description, cut at its first stop
  return out;
}

/** operationOf(word, { fns, answers }) → { fn, by } | { several } | null — which engine function a word names, and who says so.
 *  A sense counts only when it is the sense of a verb or of a relation word and its definition OPENS with the operation ("To multiply.", "Divided by."):
 *  a definition that merely mentions one ("the second half of a divided beat") names nothing. */
export function operationOf({ form, lemma }, { fns, answers, arith: cats = null }) {
  // an engine function counts only when the dictionary itself has its name as a verb of arithmetic: "fix" and "sign" are engine functions and ordinary words
  const arith = (w) => { const f = fns.get(lo(w)); return f && (!cats || cats.has(f.category)) && ((answers.meant ?? answers.get.bind(answers))(lo(w)) ?? []).some((s) => s.pos === "verb" && (s.tags ?? []).some((t) => MATH_TAGS.has(t))) ? f : null; };
  for (const w of new Set([lo(form), lo(lemma)])) if (arith(w)) return { fn: arith(w), by: "the engine's own name for it" };
  const ss = [...new Set([lo(form), lo(lemma)])].flatMap((w) => answers.get(w) ?? []);
  for (const s of ss) for (const o of s.of ?? []) if (arith(o)) return { fn: arith(o), by: `the dictionary: a form of "${o}"` };
  const base = (w) => arith(w) ?? (answers.get(w) ?? []).flatMap((s) => s.of ?? []).map(arith).find(Boolean) ?? null;
  const got = new Map();
  // the definition must BE the operation: its first clause is the operation alone ("To multiply."), or the operation and one relation word ("Divided by.")
  for (const s of ss.filter((x) => RELATING.has(x.pos))) { const g = s.glosses?.[0]; if (!g) continue;
    let w = words(g.split(/[;,.(:]/u)[0]); // regex-ok: the first clause of a definition, cut at its first mark of punctuation
    if (s.pos === "verb" && w.length > 1 && (answers.get(w[0]) ?? []).some((x) => x.pos === "particle")) w = w.slice(1);
    const f = w.length && w.length <= 2 ? base(w[0]) : null; if (!f || (w[1] && !(answers.get(w[1]) ?? []).some((x) => x.pos === "prep"))) continue;
    got.set(f.name, { fn: f, by: `the dictionary: "${g}"` }); }
  // a word of another language that the dictionary labels as mathematics and defines by an English word that itself names an operation ("mal": "times")
  if (!got.size && answers.meant) for (const s of ss.filter((x) => (x.tags ?? []).some((t) => MATH_TAGS.has(t)))) { const w = words(s.glosses?.[0] ?? "")[0], o = w ? operationOf({ form: w, lemma: w }, { fns, answers: { get: answers.meant }, arith: cats }) : null; if (o?.fn) got.set(o.fn.name, { fn: o.fn, by: `the dictionary: "${s.glosses[0]}"` }); }
  return got.size === 1 ? [...got.values()][0] : got.size > 1 ? { several: [...got.keys()] } : null;
}
const mathy = (w, answers) => (answers.get(lo(w)) ?? []).some((s) => (s.tags ?? []).some((t) => MATH_TAGS.has(t)));
/** namedOf(word, { fns, answers }) → { fns: [...], by } | { several } | null — a word the dictionary labels mathematics, against the engine's documentation */
export function namedOf({ form, lemma }, { fns, answers, whether = false, described = true }) {
  const ws = [...new Set([lo(form), lo(lemma), ...[lo(form), lo(lemma)].flatMap((w) => (answers.get(w) ?? []).flatMap((s) => (s.of ?? []).map(lo)))])].filter((w) => w && mathy(w, answers));
  if (!ws.length) return null;
  const own = ws.map((w) => fns.get(w)).filter(Boolean), opens = [...fns.values()].filter((f) => ws.includes(words(f.first)[0]));
  if (!whether && own.length) return { fns: [own[0]], by: "the engine's own name for it" };
  const verb = ws.some((w) => (answers.get(w) ?? []).some((x) => x.pos === "verb" && (x.tags ?? []).some((t) => MATH_TAGS.has(t)))); // only a verb of mathematics is taken as the word a description opens with ("Differentiate f ...")
  if (!whether && verb && opens.length && opens.length <= MANY) return { fns: opens, by: `the engine's description of ${opens.map((f) => f.name).join(", ")}` };
  if (!described) return whether && own.length ? { fns: [own[0]], by: "the engine's own name for it" } : null;
  const within = plainest([...new Set([...own, ...opens, ...[...fns.values()].filter((f) => words(f.first).some((x) => ws.includes(x)))])], ws, answers);
  return !within.length ? null : within.length > MANY ? { several: within.map((f) => f.name) } : { fns: within, by: `the engine's description of ${within.map((f) => f.name).join(", ")}` };
}
/** of functions described with the same word, the ones that describe it plainly: where one description has the word bare ("the sine of x") and another has
 *  a word of an open class put before it ("the inverse sine", "the hyperbolic sine"), the second is the word with something added, and was not what was said.
 *  DECLARED: CLOSED, the dictionary's parts of speech that add nothing to a word they stand before; a description's first word is the engine's verb. */
const CLOSED = new Set(["article", "det", "prep", "particle", "conj", "pron"]);
const plainest = (list, ws, answers) => { const bare = (f) => { const w = words(f.first), i = w.findIndex((x) => ws.includes(x)); return i <= 1 || (answers.get(w[i - 1]) ?? []).some((x) => CLOSED.has(x.pos)); }, plain = list.filter(bare); return plain.length ? plain : list; };
/** phraseOf(words said together, { fns }) → every function whose description's first sentence holds them together ("square root"), or null */
export function phraseOf(said, { fns, arith = null, answers = new Map() }) { const p = said.map(lo).join(" "), hit = [...fns.values()].filter((f) => (!arith || arith.has(f.category)) && ` ${words(f.first).join(" ")} `.includes(` ${p} `)); hit.splice(0, hit.length, ...plainest(hit, [lo(said[0])], answers)); return hit.length && hit.length <= MANY ? { fns: hit, by: `the engine's description of ${hit.map((f) => f.name).join(" and ")}` } : null; }

/** valueOf(row, { answers }) → a numeral string | null */
export function valueOf(r, { answers }) {
  if (/^\p{Nd}[\p{Nd}.,]*$/u.test(r.form)) return r.form.replace(/(\p{Nd}),(?=\p{Nd}{3}(\P{Nd}|$))/gu, "$1"); // regex-ok: digits, and a comma that groups thousands
  const got = new Set((answers.get(lo(r.form)) ?? []).filter((s) => s.pos === "num").flatMap((s) => (s.glosses ?? []).flatMap((g) => g.match(/\p{Nd}+/gu) ?? []))); // regex-ok: the numerals a dictionary sense writes
  if (got.size === 1) return [...got][0];
  // more than one numeral written over all its senses ("hundred": "equal to 100 (102), occurring after ninety-nine", and the "00" of a clock): the first sense that writes exactly one outside its brackets
  for (const x of (answers.get(lo(r.form)) ?? []).filter((x) => x.pos === "num")) { const n = (x.glosses ?? []).flatMap((g) => g.replace(/\([^)]*\)/g, " ").match(/\p{Nd}+/gu) ?? []); if (n.length === 1) return n[0]; if (n.length) return null; } // regex-ok: what a gloss puts in brackets, and the numerals it writes
  return null;
}
/** portionOf(word, { answers }) → { per, by } | null — a word said after a number that makes it so many FOR EVERY so many: its definition is a relation word and one number, and nothing else but words of a
 *  closed class ("For every hundred"); or its definition is one word that is defined so ("Prozent": "percent"). A word that names a set ("dozen": "a set of twelve") does not open with a relation word. */
export function portionOf({ form, lemma }, { answers }, seen = new Set()) {
  const meant = { get: (w) => (answers.meant ?? answers.get.bind(answers))(w) }, from = seen.size ? meant : answers; // the word itself is the asker's; every word of a definition is the giver's
  for (const w0 of new Set([lo(form), lo(lemma)])) { if (!w0 || seen.has(w0)) continue; seen.add(w0);
    for (const x of from.get(w0) ?? []) { const g = x.glosses?.[0]; if (!g) continue; const w = words(g.split(/[;,.(:]/u)[0]); // regex-ok: the first clause of a definition, cut at its first mark of punctuation
      if (w.length === 1 && seen.size < 3) { const p = portionOf({ form: w[0], lemma: w[0] }, { answers }, seen); if (p) return p; continue; }
      if (w.length < 2 || w.length > 4 || !(meant.get(w[0]) ?? []).some((y) => y.pos === "prep")) continue;
      const n = w.slice(1).map((y) => valueOf({ form: y }, { answers: meant })), at = n.filter((v) => v != null); if (at.length !== 1 || !w.slice(1).every((y, i) => n[i] != null || (meant.get(y) ?? []).some((z) => CLOSED.has(z.pos)))) continue;
      return { per: at[0], by: `the dictionary: "${g}"` }; } }
  return null;
}
/** signOf(form, E, { answers }) → the engine's own sign for a written one: itself, or by the dictionary: its first sense in mathematics is one word that a verb of arithmetic is defined by ("Multiplication." … "To perform multiplication"), or that is defined by a form of the verb ("division" … "dividing a number"). null when none, or more than one */
export function signOf(form, { fns, arith }, { answers }, between = false) {
  // a letter written for a sign ("12 x 5"), only where it stands between two figures: the dictionary enters it as another writing of the sign
  if (between && /\p{L}/u.test(form)) { const of = new Set((answers.get(lo(form)) ?? []).flatMap((s) => s.of ?? []).filter((o) => !/[\p{L}\p{N}]/u.test(o)).map((o) => signOf(o, { fns, arith }, { answers })).filter(Boolean)); return of.size === 1 ? [...of][0] : null; } // regex-ok: has it a letter; a sign has none
  const infix = [...fns.values()].filter((f) => f.infix); if (infix.some((f) => f.infix === form)) return form; if (/[\p{L}\p{N}]/u.test(form)) return null; // regex-ok: a sign has no letter or digit of any script in it
  const maths = (w) => (answers.get(lo(w)) ?? []).filter((s) => (s.tags ?? []).some((t) => MATH_TAGS.has(t))), named = maths(form).map((s) => words(s.glosses?.[0] ?? "")).find((w) => w.length === 1)?.[0]; if (!named) return null;
  const of = maths(named).flatMap((s) => words(s.glosses?.[0] ?? "")), hit = infix.filter((f) => (!arith || arith.has(f.category)) && /^\p{L}+$/u.test(f.name) && !f.infix.startsWith(".") && maths(f.name).some((s) => s.pos === "verb") && (maths(f.name).some((s) => s.pos === "verb" && words(s.glosses?.[0] ?? "").includes(named)) || of.some((w) => (answers.get(w) ?? []).some((s) => (s.of ?? []).map(lo).includes(lo(f.name)))))); // regex-ok: a name in letters; the engine's element-by-element signs are written with a dot
  return hit.length === 1 ? hit[0].infix : null;
}
const DATED = /^\p{Nd}+([-/])\p{Nd}+(\1\p{Nd}+)+$/u; // regex-ok: three numbers and more joined by one - or /, in any script's figures
/** notationIn(line, E, { answers }) → { text, from, to, alone } | null: the longest stretch of what was written that is a sum in the engine's notation. line: [{ id, form, upos }] as written, marks and all */
export function notationIn(line, E, { answers }) {
  if (!E?.written || !line?.some((t) => /\p{Nd}/u.test(t.form))) return null; // regex-ok: a figure of any script
  const number = (t) => /^[\p{Nd}.,]+$/u.test(t.form), within = (i) => [...line[i].form].length === 1 && !!line[i - 1] && !!line[i + 1] && number(line[i - 1]) && number(line[i + 1]), marks = line.map((t, i) => (/\p{L}/u.test(t.form) ? (within(i) ? undefined : null) : number(t) ? (valueOf(t, { answers }) ?? t.form) : /\p{Nd}/u.test(t.form) ? t.form : t.form === "=" ? "==" : ["(", ")"].includes(t.form) ? t.form : undefined)); // regex-ok: figures; a word is no part of a sum
  const signs = (i) => (marks[i] === undefined ? (marks[i] = signOf(line[i].form, E, { answers }, within(i))) : marks[i]); let best = null;
  for (let i = 0; i < line.length; i++) { let text = ""; for (let j = i; j < line.length && signs(j) != null; j++) { text += (text ? " " : "") + signs(j); if (best && j - i <= best.to - best.from) continue; if (j === i && (!/\p{Nd}/u.test(text) || number(line[i]) || DATED.test(text) || (answers.get(lo(text)) ?? []).length)) continue; if (E.written(text)) best = { text, from: i, to: j }; } } // regex-ok: a figure
  if (!best) return null; const rest = line.filter((t, i) => i < best.from || i > best.to), wants = line[best.to + 1]?.form === "=" && !line.slice(best.to + 2).some((t) => t.upos !== "PUNCT") ? line[best.to + 1].id : null;
  return { text: best.text, ids: new Set([...line.slice(best.from, best.to + 1).map((t) => t.id), ...(wants != null ? [wants] : [])]), at: line[best.from].id, alone: !rest.some((t) => t.upos !== "PUNCT" && t.id !== wants) };
}
const feat = (r, n) => r.feats?.find((f) => f.name === n)?.value ?? null;
const symbolOf = (r) => ([...String(r.form ?? "")].length === 1 && /^\p{L}$/u.test(r.form) && r.upos !== "DET" && !feat(r, "Person") ? r.form : null); // regex-ok: one letter of any script, a mark for an unknown, not a word of the language

/** readWith(rows, engine, { answers, whether }) → { toks, givers } | { gap } — the words of the sum, as this one engine's documentation names them */
function readWith(rows, E, { answers, whether, described, helpers = [] }) {
  const toks = [], givers = [], fns = E.fns, times = helpers.concat(E).flatMap((H) => [...H.fns.values()]).find((f) => f.name === "multiply" && f.infix);
  // SO MANY FOR EVERY SO MANY OF what is said next ("15 percent of 240"): the part is taken of the number that follows it with no operation said between; that it is then multiplied is what a part of a thing is
  const number = (t) => { if (toks.at(-1)?.portion && times) toks.push({ among: [{ name: times.name, arity: 2, infix: times.infix }] }); toks.push(t); };
  for (let i = 0; i < rows.length; i++) { const r = rows[i];
    // an asking word asks for the value and names no operation, nor does the word of quantity that stands right after it ("how much is")
    if (String(feat(r, "PronType") ?? "").split(",").includes("Int") && rows.some((x) => x.upos === "NUM" || x.written)) { if (rows[i + 1] && ["ADJ", "ADV", "DET"].includes(rows[i + 1].upos)) i++; continue; }
    let n = 0; while (rows[i + n] && OPEN.has(rows[i + n].upos) && rows[i + n].upos !== "NUM") n++;
    let two = null; for (; n >= 2 && !two; n--) two = phraseOf(rows.slice(i, i + n).map((x) => x.form), { fns, arith: E.arith, answers }); n++;
    if (two && two.fns.every((f) => !f.infix)) { const said = rows.slice(i, i + n).map((x) => x.form).join(" "); toks.push({ among: two.fns }); givers.push({ word: said, names: two.fns.map((f) => f.name).join(" or "), by: two.by }); i += n - 1; continue; }
    if (r.written) { number({ num: `(${r.form})`, syms: [], sum: r.form, ...(/[\p{Nd})]$/u.test(r.form) ? {} : { portion: true }) }); // regex-ok: written notation that ends in a sign and not a figure or a bracket ("20 %")
 givers.push({ word: r.form, names: "a sum as it was written", by: "the engine's own notation" }); continue; }
    if (r.upos === "NUM") { const v = valueOf(r, { answers }); if (v == null) return { gap: "number_unread", word: r.form }; number({ num: v, syms: [], from: r.karaka === "apādāna" }); continue; }
    if (toks.at(-1)?.num && !toks.at(-1).portion && !toks.at(-1).syms?.length) { const p = portionOf(r, { answers }); if (p) { const t = toks.pop(); toks.push({ ...t, num: `(${t.num} / ${p.per})`, portion: true }); givers.push({ word: r.form, names: `so many for every ${p.per}`, by: p.by }); continue; } }
    const sym = symbolOf(r); if (sym) { toks.push({ num: sym, syms: [sym], from: r.karaka === "apādāna" }); continue; }
    // a word this engine has no name for, that another engine names outright AND can write out by its own documented definition ("squared" is x ^ 2):
    // the other engine writes it out, in the notation both read, and this engine works the rest
    const lent = helpers.filter((H) => H !== E && H.symbolic && H.defined).map((H) => ({ H, o: operationOf(r, { fns: H.fns, answers, arith: H.arith }) })).find((x) => x.o?.fn && x.H.defined(x.o.fn.name));
    // the signs of the shared notation are every engine's: a word another engine names as one of them ("plus" is +) is written as the sign
    const sign = helpers.filter((H) => H !== E).map((H) => ({ H, o: operationOf(r, { fns: H.fns, answers, arith: H.arith }) })).find((x) => SIGNS.has(x.o?.fn?.infix));
    if (!lent && sign && !operationOf(r, { fns, answers, arith: E.arith })?.fn?.infix) { toks.push({ among: [{ name: sign.o.fn.name, arity: 2, infix: sign.o.fn.infix }] }); givers.push({ word: r.form, names: sign.o.fn.infix, by: `${sign.o.by}; ${sign.H.name} writes it ${sign.o.fn.infix}` }); continue; }
    if (lent && !operationOf(r, { fns, answers, arith: E.arith })?.fn) { const { H, o } = lent; toks.push({ among: [{ name: o.fn.name, arity: 1, infix: null, macro: (t) => `(${H.symbolic(`${o.fn.name}(${t})`)})` }] }); givers.push({ word: r.form, names: o.fn.name, by: `${o.by}; written out by ${H.name} as its documentation defines it` }); continue; }
    const op = operationOf(r, { fns, answers, arith: E.arith });
    if (op?.fn) { toks.push({ among: [op.fn] }); givers.push({ word: r.form, names: op.fn.name, by: op.by }); continue; }
    const named = OPEN.has(r.upos) ? namedOf(r, { fns, answers, whether, described }) : null;
    if (named?.fns) { toks.push({ among: named.fns }); givers.push({ word: r.form, names: named.fns.map((f) => f.name).join(" or "), by: named.by }); continue; }
    if ((op?.several || named?.several) && OPEN.has(r.upos)) return { gap: "operation_contested", word: r.form, among: op?.several ?? named.several };
    // a number said as a word that the reader did not mark as a number ("twelve"), by the dictionary's numeral for it
    const said = valueOf(r, { answers }); if (said != null && OPEN.has(r.upos)) { number({ num: said, syms: [], from: r.karaka === "apādāna" }); continue; }
    if (OPEN.has(r.upos)) return { gap: "word_names_no_operation", word: r.form };
  }
  if (!toks.some((t) => t.among || t.sum) || !toks.some((t) => t.num)) return { gap: "no_sum_said" };
  if (toks.length === 1 && toks[0].sum) toks[0].num = toks[0].sum; // alone it needs no brackets of ours
  return { toks, givers };
}

/** reckon(rows, { engines, answers, whether }) → { expression, value, givers, engine, worked, tried } | { gap, tried }. rows: [{ id, form, lemma, upos, feats, karaka }] in said order; line: what was written, every mark in it, [{ id, form, upos }]. */
export async function reckon(rows, { engines, answers: own, english = null, whether = false, line = null }) {
  // a definition is written in the giver's English whatever language the word is of ("Prozent": "percent"), so the words of a definition are looked up there (`meant`)
  const answers = !own || !english ? own : { get: (w) => own.get(w), meant: (w) => english.get(w) ?? own.get(w) };
  const sum = line && notationIn(line, engines.find((E) => E.written), { answers });
  if (sum) { rows = [...rows.filter((r) => !sum.ids.has(r.id)), { id: sum.at, form: sum.text, lemma: sum.text, upos: "NUM", feats: [], written: true }].sort((a, b) => a.id - b.id); if (sum.alone) { whether = false; rows = rows.filter((r) => r.written); } }
  // first by what settles a word outright (a dictionary definition that IS the operation, the engine's own name); an engine's descriptions are asked only
  // when no engine works the sum that way, so a loose match in one engine never contests a plain reading in another
  let worked = [], tried = [];
  for (const described of [false, true]) { worked = []; tried = [];
    for (const E of engines) { const r = await reckonWith(rows, E, { answers, whether, described, helpers: engines }); (r.gap ? tried : worked).push({ engine: E.name, ...r }); }
    if (worked.length) break; }
  if (!worked.length) { const first = tried.find((t) => t.gap !== "no_sum_said") ?? tried[0] ?? { gap: "no_engine_handed_in" }; return { ...first, tried }; }
  // two answers are one answer when their numbers are equal, or they are written alike, or an engine handed in works their difference to nothing
  const same = async (a, b) => { if (a.number != null && b.number != null) return a.number === b.number; if (a.value === b.value) return true;
    for (const E of engines) { try { const d = await E.evaluate(`(${a.value}) - (${b.value})`); if (!d.refused) return d.value === "0"; } catch { /* this engine cannot say */ } } return false; };
  let agree = true; for (const w of worked) if (!(await same(w, worked[0]))) agree = false;
  if (!agree) return { gap: "operation_contested", answers: worked.map((w) => `${w.engine}: ${w.expression} = ${w.value}`), tried };
  return { expression: worked[0].expression, value: worked[0].value, givers: worked[0].givers, engine: worked.map((w) => w.engine).join(" and "), worked: worked.map((w) => ({ engine: w.engine, expression: w.expression, value: w.value, givers: w.givers })), tried };
}
async function reckonWith(rows, E, { answers, whether, described, helpers }) {
  const read = readWith(rows, E, { answers, whether, described, helpers }); if (read.gap) return read;
  // where a word named more than one function, the sum is worked with each; the ones the engine takes must give one answer
  const open = read.toks.filter((t) => t.among?.length > 1), picks = open.reduce((acc, t) => acc.flatMap((c) => t.among.map((f) => new Map([...c, [t, f]]))), [new Map()]).slice(0, MANY * 2), got = []; let refused = null;
  // HOW FAR A FUNCTION REACHES is not settled by the order of the words: "the root of 144 plus 25" is root(144) + 25 or root(144 + 25). Both are worked.
  const T = read.toks, after = (i) => { let k = i + 2; while (T[k]?.among?.every((f) => !f.infix && (f.arity == null || f.arity === 1)) && !T[k + 1]?.num) k++; return k; }, // past words said after their number ("x cubed")
    reach = T.map((t, i) => i).filter((i) => T[i].among?.every((f) => !f.infix) && T[i + 1]?.num && T[after(i)]?.among?.some((f) => f.infix) && T[after(i) + 1]);
  const reaches = reach.slice(0, 3).reduce((acc, i) => acc.flatMap((c) => [c, new Set([...c, i])]), [new Set()]), readings = new Map();
  for (const wide of reaches) for (const pick of picks) { const r = await work(T.map((t, i) => (t.among ? { fn: pick.get(t) ?? t.among[0], wide: wide.has(i) } : { ...t })), E); if (!r.gap && !(whether && r.type !== "boolean")) { const k = [...wide].join(","); if (!readings.has(k)) readings.set(k, r); } }
  if (reach.length && readings.size < reaches.length) return { gap: "reach_contested", answers: [...readings.values()].map((r) => `${r.expression} = ${r.value}`), why: "how far the function reaches was not said, and not every reading could be worked" };
  if (readings.size > 1 && ![...readings.values()].every((r) => (r.number != null ? r.number === [...readings.values()][0].number : r.value === [...readings.values()][0].value))) return { gap: "reach_contested", answers: [...readings.values()].map((r) => `${r.expression} = ${r.value}`) };
  for (const pick of picks) { const r = await work(read.toks.map((t) => (t.among ? { fn: pick.get(t) ?? t.among[0] } : { ...t })), E);
    if (r.gap && r.gap !== "engine_refused") { if (!open.length) return r; refused ??= r; continue; } if (r.gap) { refused ??= r; continue; }
    if (whether && r.type !== "boolean") { refused ??= { gap: "not_a_yes_or_no", expression: r.expression, value: r.value }; continue; } got.push(r); }
  if (!got.length) return refused ?? { gap: "engine_refused" };
  if (!got.every((r) => (r.number != null && got[0].number != null ? r.number === got[0].number : r.value === got[0].value))) return { gap: "operation_contested", answers: got.map((r) => `${r.expression} = ${r.value}`) };
  return { ...got[0], ...(got.length > 1 ? { agreed: got.map((r) => r.expression) } : {}), givers: read.givers };
}
async function work(toks, E) {
  const call = (f, as) => { if (f.macro) return { num: f.macro(as[0].num), syms: as[0].syms };
    const syms = [...new Set(as.flatMap((a) => a.syms))], args = as.map((a) => a.num), also = f.arity === 2 && as.length === 1 && syms.length === 1 ? [syms[0]] : [];
    // an engine that takes an expression with an unknown as quoted text is handed it so, written out by the engine's own definitions first
    const quoted = E.quote && syms.length ? `${f.name}(${[...as.map((a) => (a.syms.length ? JSON.stringify(E.symbolic ? E.symbolic(a.num) : a.num) : a.num)), ...also.map((x) => JSON.stringify(x))].join(", ")})` : null;
    return { num: `${f.name}(${[...args, ...also].join(", ")})`, syms, quoted, handed: as.length === 1 ? as[0].num : null, handedSyms: as.length === 1 && as[0].syms.length > 0 && !as[0].num.includes("("), plainOf: as.length === 1 && !also.length ? f : null }; };
  // a function said after its number and with none after it ("3 squared")
  for (let i = 0; i < toks.length; i++) { const t = toks[i]; if (!t.fn || t.fn.infix || toks[i + 1]?.num || !toks[i - 1]?.num) continue; if (t.fn.arity != null && t.fn.arity !== 1) continue; toks.splice(i - 1, 2, call(t.fn, [toks[i - 1]])); i--; }
  // from the last said to the first: a function takes the numbers said after it; one the engine writes between its numbers is left there when it stands between two
  for (let i = toks.length - 1; i >= 0; i--) { const t = toks[i]; if (!t.fn) continue; if (t.fn.infix && toks[i - 1]?.num && toks[i + 1]?.num) continue;
    if (t.fn.arity === 2 && toks[i - 1]?.num && toks[i + 1]?.num) { toks.splice(i - 1, 3, call(t.fn, [toks[i - 1], toks[i + 1]])); i--; continue; } // a function of two said between its two ("x to the power of 3")
    if (t.wide) { let k = i + 1; while (toks[k + 1]?.fn?.infix && toks[k + 2]?.num) k += 2; const run = toks.slice(i + 1, k + 1); toks.splice(i + 1, run.length, { num: run.map((x) => x.num ?? x.fn.infix).join(" "), syms: [...new Set(run.flatMap((x) => x.syms ?? []))] }); }
    let n = 0; while (toks[i + 1 + n]?.num && (t.fn.arity == null || n < t.fn.arity)) n++;
    if (!n) return { gap: "operation_without_its_number", names: t.fn.name };
    let as = toks.slice(i + 1, i + 1 + n); if (n === 2 && as[1].from) as = [as[1], as[0]]; // the one taken from goes first
    toks.splice(i, n + 1, call(t.fn, as)); }
  const parts = []; for (const [i, t] of toks.entries()) { if (t.num) { if (toks[i - 1]?.num) return { gap: "two_numbers_and_nothing_between", at: t.num }; parts.push(t.num); } else parts.push(t.fn.infix); }
  // the outermost function of a sum with an unknown is handed its expression as quoted text, where the engine takes it so; one that only names what to do
  // to the unknown itself ("x squared") is left to the engine's rewriting
  const expression = toks.length === 1 && toks[0].quoted && !(toks[0].plainOf && E.symbolic && E.symbolic(toks[0].num) !== toks[0].num) ? toks[0].quoted : parts.join(" ");
  // a function that hands back the unknown it was handed has done nothing to it, and that is not what a word for an operation says
  try { const v = await E.evaluate(expression); if (toks.length === 1 && toks[0].handed && toks[0].handedSyms && v.value === toks[0].handed) return { gap: "engine_refused", expression, why: "it gave back the unknown it was handed" }; return v.refused ? { gap: "engine_refused", expression, why: String(v.refused).slice(0, 160) } : { expression, ...v, same: toks.length === 1 && toks[0].handed === v.value }; } catch (e) { return { gap: "engine_refused", expression, why: String(e?.message ?? e).slice(0, 160) }; }
}
