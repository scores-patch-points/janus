// janus/native/organs/follows.mjs — WHAT WAS ASKED, ANSWERED FROM WHAT WAS SAID, ON THE LOG. The typed gap proof-search.js names ("reading premises out of
// prose is a typed gap here") is closed for one kind of saying: a clause janus marked off (clauses.mjs) becomes a formula, and proof-search.js decides.
// Janus reads the instance's one log and writes to it; it is handed no other part's answer. For every clause that ASKS (its observation's act is not
// "statement") and has no answer yet:
//   a sum that was said    reckon.mjs, with the engine handed in (Q1)                    → `inference`, resting on nothing told, with the expression
//   a claim that is asked  the asker's own asserted clauses are the premises (X2, Q2)   → `inference` (it follows, or its denial follows), resting on the
//                          fewest premises that still give it (each one is taken away in turn; one whose loss changes nothing is not a reason)
//   neither                `unanswered`, with why. A clean nothing is a result (L3); nothing is guessed.
// `inference` is the entry Penelope weighs (beliefs.mjs weigh): { key, polarity, supports: [{ premises: [{ key, polarity }] }] }.
//
// HOW A CLAUSE BECOMES A FORMULA. Only from its EOT meaning: roles, relations and the grammar's closed features. Never a word list:
//   the one it is said of   the doer (kartṛ). A name, a pronoun or a definite thing is ONE; a thing under PronType=Tot or PronType=Neg, under an indefinite
//                           article, or bare and plural, is EVERY one of its kind; under PronType=Ind, SOME one.
//   what is said of it      the rest of the clause, as lemmas and roles.
//   a condition             a clause hung on it whose marker the language's cue table (native/data/reasoning-cues-<code>.json, handed in) gives the sense
//                           `condition` or `condition_negative`. With no table, or another sense, the clause is not formalised and says so.
//   every-one sayings are written out for each one named and one more that has no name, so the search stays propositional (proof-search.js has no quantifiers).
// DECLARED: two mentions are one kind, or one being, when their dictionary form is the same. Who a pronoun is, is not settled here. Premises are only what
//   the asker said on this log. Tense is not weighed. NOT DONE: sayings of two beings ("taller than"), counting quantifiers, the other reasoning organs
//   reasoning-flow.js names (causes, chances, obligations, counting quantifiers): each needs its own formalising step like this one.
// DEFAULTS (N3, default-logic.js). A saying of a kind with no "every" ("birds fly", "a bird flies"), or one with a sentence adverb the cue table gives the
//   sense `default` ("usually") or `default_negative` ("rarely": the rule is of the denial), is said AS A RULE. While everything told can hold together it
//   is reasoned with as if it had no exception, and the answer says it rests on a rule. When what was told cannot all hold, the sayings become a skeptical
//   inheritance network and the more specific rule wins (Tweety the penguin does not fly); where neither is more specific, nothing follows.
// PUZZLES (X2 by search). "Who ...?" asks which one fills the place of the one it is said of: every one named is tried, and the answer is each of whom it
//   follows, with what it rests on. Several it is said of, joined by "or" or "and" (the cue table's coordinators), are one of them at least, or each.
//   A comparative (Degree=Cmp) with the one it is compared to is a tie in an order; what an order is (it carries over; no two are each more than the other)
//   is written out for the beings named, up to MAX_ORDERED. A superlative (Degree=Sup) is the one more than every other named.
//   NOT DONE: what a speaker's saying shows about the speaker (knights and knaves), counting ("exactly one"), places other than the one it is said of.
// SUMS INSIDE REASONING (Q1 within X2). A clause said of a number, wherever it stands in what was told (alone, or as the condition or the outcome of an
//   "if"), is handed to the engines as a yes-or-no sum (reckon.mjs). What they settle joins the premises, and an answer that rests on it names the
//   expression, the value and the engine (`computed`). One no engine works is left unread and named; it is never taken as true or false.
//   DECLARED: in that network a saying with "every" is a link like any other (the network has no strict links).
import { proves, findProof, resolve, cnf } from "./proof-search.js";
import { inherits } from "./default-logic.js";
import { reckon } from "./reckon.mjs";
import { currentClauses } from "./clauses.mjs";
import { worded } from "./aliases.mjs";

const base = (r) => String(r ?? "").split(":")[0], lo = (s) => String(s ?? "").toLowerCase(), feat = (x, n) => x?.feats?.find((f) => f.name === n)?.value ?? null;
export const KINDS = Object.freeze({ inference: "SYN·Figure", unanswered: "NUL·Figure" });
const NAMELESS = "▢", SUM = "the numbers";

/** formOf(meaning, { cues }) → { form } | { gap }. form: { one, pred, deny } | { every | some: kind, pred, deny } | { when: form, then: form, unless } */
export function formOf(m, { cues = null, polarity = null } = {}) {
  const node = new Map(m.nodes.map((n) => [n.key, n])), marks = (k) => (m.markers ?? []).filter((x) => x.attachedTo === k);
  const head = m.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && node.has(a.from)))?.key;
  if (!head) return { gap: "no_head" };
  // a clause with an asking word in it ("who", "what", "why") asks what fills a place; whether a claim follows is another question, and not this organ's
  // a clause with an asking word in it asks what fills a place. When the place is the one it is said of ("who is mortal?"), each one named is tried (follows);
  // any other place ("what did he take?", "why") is not this organ's yet
  const asking = [...m.nodes, ...(m.markers ?? [])].filter((x) => feat(x, "PronType") === "Int"), headSubj = m.arcs.find((a) => a.from === head && (a.karaka === "kartṛ" || base(a.rel) === "nsubj"));
  if (asking.length && !(asking.length === 1 && headSubj && asking[0].key === headSubj.to && !m.arcs.some((a) => a.from === headSubj.to))) return { gap: "asks_what_fills_a_place" };
  const neg = (x) => feat(x, "Polarity") === "Neg", negKids = (k) => m.arcs.filter((a) => a.from === k && neg(node.get(a.to)) && !m.arcs.some((b) => b.from === a.to));
  const term = (k, skip = []) => { const kids = m.arcs.filter((a) => a.from === k && !skip.includes(a) && !negKids(k).includes(a)).map((a) => `${a.karaka ?? base(a.rel)}:${term(a.to)}`).sort(); return lo(node.get(k).lemma) + (kids.length ? `(${kids.join(",")})` : ""); };
  const denied = (k, subj) => (marks(k).filter(neg).length + negKids(k).length + (subj && marks(subj).some((x) => feat(x, "PronType") === "Neg") ? 1 : 0)) % 2 === 1;
  const at = (k) => {
    const out = m.arcs.filter((a) => a.from === k), s = out.find((a) => a.karaka === "kartṛ") ?? out.find((a) => base(a.rel) === "nsubj");
    const hung = out.filter((a) => base(a.rel) === "advcl"), subjects = out.filter((a) => base(a.rel) === "nsubj");
    const nameOf = (x) => { const n = node.get(x); return n.upos === "PROPN" || n.upos === "PRON" ? lo(n.lemma) : marks(x).some((y) => feat(y, "Definite") === "Def" || feat(y, "PronType") === "Dem") ? `the ${term(x)}` : term(x); };
    // a sentence adverb the cue table gives the sense `default` ("usually") is not part of what is said: it says the saying holds as a rule
    const asRule = out.filter((a) => node.get(a.to).upos === "ADV" && (cues?.adverbs?.get(lo(node.get(a.to).lemma)) ?? []).some((x) => x === "default" || x === "default_negative"));
    const ruleDenies = asRule.filter((a) => cues.adverbs.get(lo(node.get(a.to).lemma)).includes("default_negative")).length % 2 === 1;
    const under = (x, acc = new Set()) => { acc.add(x); for (const a of m.arcs) if (a.from === x && !acc.has(a.to)) under(a.to, acc); return acc; };
    let body;
    // a clause said of a NUMBER ("97 is prime", "17 times 3 is more than 50") is a sum: whether it holds is for the engines (reckon.mjs), wherever in the reasoning it stands
    const ofNumber = !s ? [...under(k)].some((x) => !hung.some((h) => under(h.to).has(x)) && node.get(x).upos === "NUM") : node.get(s.to).upos === "NUM";
    if (ofNumber) body = { calc: [...under(k)].filter((x) => !hung.some((h) => under(h.to).has(x))), pred: term(k, hung), deny: denied(k, null) };
    else if (!s) return { gap: "nothing_it_is_said_of", at: lo(node.get(k).lemma) };
    if (!body) {
    const sn = node.get(s.to), det = marks(s.to).filter((x) => base(x.rel) === "det"), pt = det.map((x) => feat(x, "PronType")), pred = term(k, [s, ...hung, ...asRule]), deny = denied(k, s.to), kind = term(s.to);
    // MORE and MOST (the grammar's Degree): "older than Bob" is a tie between two, in an order; "the oldest" is the one before every other in it
    const deg = feat(node.get(k), "Degree"), thanArc = deg === "Cmp" ? out.find((a) => a !== s && !hung.includes(a) && ["PROPN", "NOUN", "PRON"].includes(node.get(a.to).upos)) : null;
    const order = thanArc ? { order: lo(node.get(k).lemma), than: nameOf(thanArc.to) } : deg === "Sup" ? { order: lo(node.get(k).lemma), most: true } : null;
    // an asking pronoun, or a relative one with no clause above it to hang from (the reader gives "who" either way), in the place of the one it is said of
    if (sn.upos === "PRON" && (feat(sn, "PronType") === "Int" || (feat(sn, "PronType") === "Rel" && k === head))) body = { who: true, pred, deny, ...order };
    else if (sn.upos === "PRON" && feat(sn, "PronType") === "Rel") return { gap: "asks_what_fills_a_place" };
    else if (order && (sn.upos === "PROPN" || marks(s.to).some((x) => feat(x, "Definite") === "Def"))) body = { one: nameOf(s.to), pred, deny, ...order };
    else if (subjects.length > 1) {
      // several it is said of, joined by a word the cue table reads: "or" → one of them at least; "and" → each of them
      const cc = [...marks(k), ...subjects.flatMap((a) => marks(a.to))].filter((x) => base(x.rel) === "cc").map((x) => cues?.coordinators?.get(lo(x.lemma)) ?? []).find((x) => x.length === 1)?.[0];
      if (cc !== "disjunction" && cc !== "conjunction") return { gap: "joined_by_a_word_not_read" };
      const p2 = term(k, [...subjects, ...hung, ...asRule]); body = { [cc === "disjunction" ? "any" : "all"]: subjects.map((a) => ({ one: nameOf(a.to), pred: p2, deny })) };
    }
    if (body) { /* settled above */ }
    else if (sn.upos === "PROPN" || sn.upos === "PRON") body = { one: lo(sn.lemma), pred, deny };
    else if (pt.includes("Tot") || pt.includes("Neg")) body = { every: kind, pred, deny };
    else if (pt.includes("Ind")) body = { some: kind, pred, deny };
    else if (det.some((x) => feat(x, "Definite") === "Def" || feat(x, "PronType") === "Dem")) body = { one: `the ${kind}`, pred, deny };
    else if (det.some((x) => feat(x, "Definite") === "Ind") || feat(sn, "Number") === "Plur") body = { every: kind, pred, deny, generic: true };
    else body = { one: kind, pred, deny };
    if (asRule.length && body.every) { body.generic = true; body.flip = ruleDenies; } else if (asRule.length) return { gap: "a_rule_said_of_one", word: lo(node.get(asRule[0].to).lemma) };
    }
    for (const h of hung) {
      const mk = marks(h.to).find((x) => base(x.rel) === "mark"), senses = mk ? cues?.connectives?.get(lo(mk.lemma)) ?? null : null;
      if (!mk) return { gap: "hung_clause_unmarked" };
      if (!cues) return { gap: "no_reasoning_cues", word: lo(mk.lemma) };
      if (!senses || senses.length !== 1 || !["condition", "condition_negative"].includes(senses[0])) return { gap: "connective_not_a_condition", word: lo(mk.lemma), senses: senses ?? [] };
      const when = at(h.to); if (when.gap) return when;
      body = { when, then: body, unless: senses[0] === "condition_negative" };
    }
    return body;
  };
  const form = at(head);
  if (form.gap) return form;
  // whether the clause as a whole denies was settled where it was marked off (clauses.mjs); it is not decided twice
  const main = form.when ? form.then : form; if (polarity && !main.calc) main.deny = polarity === "deny";
  if (main.flip) main.deny = !main.deny; // "rarely": the rule is of the denial
  return { form };
}

const atom = (pred, who) => ({ atom: `${pred} @ ${who}` }), lit = (pred, who, deny) => (deny ? { not: atom(pred, who) } : atom(pred, who));
const more = (o) => `more ${o}`;
const ones = (f, acc = new Set()) => { if (f.when) { ones(f.when, acc); ones(f.then, acc); } else if (f.any || f.all) (f.any ?? f.all).forEach((g) => ones(g, acc)); else if (f.one) { acc.add(f.one); if (f.than) acc.add(f.than); } else if (f.than) acc.add(f.than); return acc; };
const orders = (f, acc = new Set()) => { if (f.when) { orders(f.when, acc); orders(f.then, acc); } else if (f.any || f.all) (f.any ?? f.all).forEach((g) => orders(g, acc)); else if (f.order) acc.add(f.order); return acc; };
export const MAX_ORDERED = 7; // declared bound: an order is written out for every three of the beings named
/** a told form as formulas over the beings named */
function told(f, beings, fresh) {
  if (f.when) { const a = told(f.when, beings, fresh), c = told(f.then, beings, fresh); if (a.length !== 1 || c.length !== 1) return null; return [{ imp: [f.unless ? { not: a[0] } : a[0], c[0]] }]; }
  if (f.calc) return [lit(f.pred, SUM, f.deny)];
  if (f.any || f.all) { const parts = (f.any ?? f.all).map((g) => told(g, beings, fresh)); if (parts.some((x) => !x || x.length !== 1)) return null; return f.all ? parts.flat() : [parts.map((x) => x[0]).reduce((a, b) => ({ or: [a, b] }))]; }
  if (f.order && f.one) return f.most ? beings.filter((b) => b !== f.one).map((b) => lit(more(f.order), `${f.one} | ${b}`, f.deny)) : [lit(more(f.order), `${f.one} | ${f.than}`, f.deny)];
  if (f.fact) return [lit(f.fact, SUM, !f.holds)];
  if (f.one) return [lit(f.pred, f.one, f.deny)];
  if (f.every) return beings.map((b) => ({ imp: [atom(f.every, b), lit(f.pred, b, f.deny)] }));
  const w = fresh(); return [{ and: [atom(f.some, w), lit(f.pred, w, f.deny)] }];
}

/** follows(premises: [{ id, form }], asked: form) → { verdict: "follows" | "denied" | "open" | "clash" | "unread", used, proof } */
export function follows(premises, asked) {
  let n = 0; const witnesses = [], fresh = () => { const w = `${NAMELESS}${++n}`; witnesses.push(w); return w; };
  const named = new Set(); for (const p of premises) ones(p.form, named); ones(asked, named);
  // what is asked of every one of a kind is asked of one that has no name and is only of that kind
  let goal; const extra = [];
  if (asked.when) return { verdict: "unread", gap: "a_condition_asked" };
  if (asked.calc) return { verdict: "unread", gap: "a_sum_no_engine_worked" };
  if (asked.any || asked.all) return { verdict: "unread", gap: "a_joined_saying_asked" };
  // what an order IS, written out for the beings named: if a is more than b and b more than c, a is more than c; and no two are each more than the other
  const os = new Set(); for (const p of premises) orders(p.form, os); orders(asked, os);
  if (os.size) { if (named.size > MAX_ORDERED) return { verdict: "unread", gap: "too_many_to_order" }; const B = [...named];
    for (const o of os) for (const a of B) for (const b of B) { if (a === b) continue; extra.push({ not: { and: [atom(more(o), `${a} | ${b}`), atom(more(o), `${b} | ${a}`)] } }); for (const c of B) if (c !== a && c !== b) extra.push({ imp: [{ and: [atom(more(o), `${a} | ${b}`), atom(more(o), `${b} | ${c}`)] }, atom(more(o), `${a} | ${c}`)] }); } }

  if (asked.one && asked.order && !asked.most) goal = atom(more(asked.order), `${asked.one} | ${asked.than}`);
  else if (asked.one && asked.most) return { verdict: "unread", gap: "a_most_asked_of_one" };
  else if (asked.one) goal = atom(asked.pred, asked.one);
  else if (asked.every) { const x = fresh(); extra.push(atom(asked.every, x)); goal = atom(asked.pred, x); }
  else goal = null;
  const some = premises.filter((p) => p.form.some).map(() => fresh()); let si = 0;
  const beings = [...named, ...witnesses];
  if (!goal) { const all = beings.map((b) => ({ and: [atom(asked.some, b), atom(asked.pred, b)] })); if (!all.length) return { verdict: "open", used: [] }; goal = all.reduce((a, b) => ({ or: [a, b] })); }
  const fs = (list) => list.flatMap((p) => told(p.form, beings, () => some[si++ % Math.max(1, some.length)]) ?? []);
  if (asked.who) return whoFills(premises, asked, [...named], extra, (list) => { si = 0; return fs(list); });
  const gives = (list, g) => { si = 0; try { return proves([...fs(list), ...extra], g).unsat === true; } catch { return null; } };
  si = 0; let clash; try { clash = resolve([...fs(premises), ...extra].flatMap(cnf)).unsat === true; } catch { return { verdict: "unread", gap: "search_bound_passed" }; }
  // N3: what was told cannot all hold without exception, and some of it was said as a rule ("birds fly"): the rules are defaults, and the more specific wins
  if (clash && premises.some((p) => p.form.generic) && (asked.one || asked.every)) { const d = byDefault(premises, asked); if (d) return d; }
  if (clash) return { verdict: "clash", used: least(premises, (l) => { si = 0; try { return resolve([...fs(l), ...extra].flatMap(cnf)).unsat === true; } catch { return false; } }).map((p) => p.id) };
  const yes = gives(premises, goal), no = yes ? false : gives(premises, { not: goal });
  if (yes == null || no == null) return { verdict: "unread", gap: "search_bound_passed" };
  if (!yes && !no) return { verdict: "open", used: [] };
  const g = yes ? goal : { not: goal }, used = least(premises, (l) => gives(l, g) === true);
  si = 0; let proof = null; try { proof = findProof([...fs(used), ...extra], g); } catch { proof = null; }
  return { verdict: (yes ? !asked.deny : asked.deny) ? "follows" : "denied", holds: yes, used: used.map((p) => p.id), proof: proof ? proof.map((l) => ({ says: show(l.f), by: l.rule, from: l.refs ?? [], depth: l.depth ?? 0 })) : null };
}
/** whoFills: each one named is tried in the asked place. The ones of whom it follows are the answer; that it follows of no other NAMED one is said, never that
 *  there is no other. "The oldest" is the one of whom it follows that it is more than every other named. */
function whoFills(premises, asked, beings, extra, fs) {
  let all; try { all = fs(premises); if (resolve([...all, ...extra].flatMap(cnf)).unsat === true) return { verdict: "clash", used: premises.map((p) => p.id) }; } catch { return { verdict: "unread", gap: "search_bound_passed" }; }
  const goalOf = (b) => { const gs = asked.most ? beings.filter((c) => c !== b).map((c) => atom(more(asked.order), `${b} | ${c}`)) : asked.order ? [atom(more(asked.order), `${b} | ${asked.than}`)] : [atom(asked.pred, b)]; if (!gs.length) return null; const g = gs.reduce((x, y) => ({ and: [x, y] })); return asked.deny ? { not: g } : g; };
  const gives = (list, g) => { try { return proves([...fs(list), ...extra], g).unsat === true; } catch { return null; } }, fillers = [];
  for (const b of beings) { if (b === asked.than) continue; const g = goalOf(b); if (!g) continue; const yes = gives(premises, g); if (yes == null) return { verdict: "unread", gap: "search_bound_passed" }; if (yes) fillers.push({ who: b, used: least(premises, (l) => gives(l, g) === true).map((p) => p.id) }); }
  if (!fillers.length) return { verdict: "open", used: [], tried: beings };
  return { verdict: "filled", fillers, used: [...new Set(fillers.flatMap((f) => f.used))], tried: beings, proof: null };
}
/** byDefault(premises, asked) → a verdict from default-logic.js's skeptical inheritance network, or null when the sayings do not make one.
 *  A saying of one being is a link from the being; a saying of a kind is a link from the kind; a denial is a negative link. A condition has no place in it. */
function byDefault(premises, asked) {
  if (premises.some((p) => p.form.when || p.form.some || p.form.calc || p.form.fact)) return null;
  const links = premises.map((p) => ({ from: p.form.one ?? p.form.every, to: p.form.pred, pos: !p.form.deny, id: p.id }));
  let r; try { r = inherits({ links: links.map(({ from, to, pos }) => ({ from, to, pos })) }, asked.one ?? asked.every, asked.pred); } catch (e) { return null; }
  if (!r.path) return { verdict: "open", used: [], method: "default" };
  const used = r.path.slice(1).map((to, i) => links.find((l) => l.from === r.path[i] && l.to === to)?.id).filter(Boolean), holds = r.sign === "+";
  const against = links.filter((l) => l.to === asked.pred && l.pos !== holds).map((l) => l.id);
  return { verdict: (holds ? !asked.deny : asked.deny) ? "follows" : "denied", holds, used, method: "default", path: r.path, sign: r.sign, overridden: against, proof: null };
}
/** the fewest that still do it: each is taken away in turn, and one whose loss changes nothing is left out */
function least(list, still) { let keep = [...list]; for (const p of list) { const without = keep.filter((x) => x !== p); if (still(without)) keep = without; } return keep; }
export const show = (f) => (f.atom ? f.atom : f.bot ? "a contradiction" : f.not ? `not (${show(f.not)})` : f.and ? `(${show(f.and[0])}) and (${show(f.and[1])})` : f.or ? `(${show(f.or[0])}) or (${show(f.or[1])})` : `if (${show(f.imp[0])}) then (${show(f.imp[1])})`);

/** the words of one record in the order they were said, off the observation on the log (khora's record: meaning, and the surface's order) */
function rowsOf(rec) {
  const idOf = new Map(Object.entries(rec.surface.keyOfId).map(([id, key]) => [key, Number(id)])), form = new Map(rec.surface.lines.map((l) => l.split("\t")).map((c) => [Number(c[0]), c[1]]));
  const arc = new Map(rec.meaning.arcs.map((a) => [a.to, a]));
  return [...rec.meaning.nodes.map((n) => ({ ...n, karaka: arc.get(n.key)?.karaka ?? null })), ...(rec.meaning.markers ?? [])].map((x) => ({ key: x.key, at: x.attachedTo ?? null, id: idOf.get(x.key), form: form.get(idOf.get(x.key)), lemma: x.lemma, upos: x.upos, feats: x.feats ?? [], karaka: x.karaka ?? null })).sort((a, b) => a.id - b.id);
}

/** answer(h, { P, engines, senses, cues }) → the entries written. P is the log library; engines (instruments.mjs) and senses are reckon.mjs's; cues is reasoning-flow.js cueTable's. */
export async function answer(h, { P, engines = [], senses = null, cues = null } = {}) {
  for (const [kind, cell] of Object.entries(KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  const entries = worded(P.entries(h)), byId = new Map(entries.map((e) => [e.id, e])), clauses = currentClauses(entries);
  const done = new Set(entries.filter((e) => e.kind === "inference" || e.kind === "unanswered").map((e) => e.body.asked));
  const wrote = [];
  for (const q of clauses.filter((c) => (c.body.act ?? "statement") !== "statement" && c.body.relation === "root" && !done.has(c.id))) {
    const obs = byId.get(q.body.observation), rec = obs?.body.records?.[q.body.record], addr = (pol) => `inference:${pol}|${q.body.key}`;
    const none = (why) => wrote.push(P.weave(h, { cell: KINDS.unanswered, kind: "unanswered", addr: `unanswered:${q.id}`, of: [q.id], body: { asked: q.id, source: q.body.source, key: q.body.key, ...why } }));
    // Q1: a sum that was said
    let sum = { gap: "no_engine_handed_in" };
    const whether = (q.body.act ?? "") === "question" && ![...rec?.meaning.nodes ?? [], ...rec?.meaning.markers ?? []].some((x) => feat(x, "PronType") === "Int");
    if (engines.length && senses && rec) { try { sum = await reckon(rowsOf(rec), { engines, senses, whether }); } catch (e) { sum = { gap: "reckoning_failed", why: String(e?.message ?? e).slice(0, 160) }; } }
    if (!sum.gap) { wrote.push(P.weave(h, { cell: KINDS.inference, kind: "inference", addr: addr("affirm"), of: [q.id], body: { key: q.body.key, polarity: "affirm", supports: [{ premises: [] }], asked: q.id, source: q.body.source, method: "computation", row: "Q1", by: sum.engine, expression: sum.expression, value: sum.value, givers: sum.givers, worked: sum.worked, tried: sum.tried } })); continue; }
    // X2, Q2: a claim that is asked, from what the asker said
    // a sum was said but not worked (a word no engine reads, a reach both ways): that is the answer; the numbers are not then reasoned about as beings
    if (!["no_sum_said", "no_engine_handed_in"].includes(sum.gap) && rec?.meaning.nodes.some((x) => x.upos === "NUM")) { none({ verdict: "unread", gaps: [{ sum }] }); continue; }
    const f = formOf(q.body.meaning, { cues, polarity: q.body.polarity });
    if (f.gap) { none({ verdict: "unread", gaps: [f, ...(sum.gap === "no_sum_said" ? [] : [{ sum }])] }); continue; }
    const said = clauses.filter((c) => c.body.asserted && c.body.relation === "root" && c.body.source === q.body.source), premises = [], unread = [];
    for (const c of said) { const pf = formOf(c.body.meaning, { cues, polarity: c.body.polarity }); if (pf.gap) unread.push({ clause: c.id, ...pf }); else premises.push({ id: c.id, form: pf.form, key: c.body.key, polarity: c.body.polarity }); }
    // every clause of what was told that is said of a number is handed to the engines; what they settle is a premise like any other, named as computed
    const computed = [], sums = (g, c, acc = []) => { if (g.when) { sums(g.when, c, acc); sums(g.then, c, acc); } else if (g.calc) acc.push({ g, c }); return acc; };
    for (const { g, c } of premises.flatMap((p) => sums(p.form, byId.get(p.id)))) { if (computed.some((x) => x.form.fact === g.pred)) continue;
      const r0 = byId.get(c.body.observation)?.body.records?.[c.body.record], keys = new Set(g.calc), rows = r0 ? rowsOf(r0).filter((x) => (keys.has(x.key) || keys.has(x.at)) && feat(x, "Polarity") !== "Neg") : [];
      let w = { gap: "no_engine_handed_in" }; if (engines.length && senses) { try { w = await reckon(rows, { engines, senses, whether: true }); } catch (e) { w = { gap: "reckoning_failed", why: String(e?.message ?? e).slice(0, 160) }; } }
      if (w.gap) unread.push({ clause: c.id, gap: "sum_not_worked", sum: w.gap, word: w.word }); else computed.push({ id: `computed:${computed.length}`, form: { fact: g.pred, holds: w.value === "true" }, of: c.id, expression: w.expression, value: w.value, by: w.engine }); }
    premises.push(...computed);
    const r = follows(premises, f.form), pk = new Map(premises.map((p) => [p.id, p]));
    if (r.verdict === "filled") { wrote.push(P.weave(h, { cell: KINDS.inference, kind: "inference", addr: addr("affirm"), of: [q.id, ...r.used.filter((id) => !pk.get(id).form.fact)], body: { key: q.body.key, polarity: "affirm", supports: [{ premises: r.used.filter((id) => !pk.get(id).form.fact).map((id) => ({ key: pk.get(id).key, polarity: pk.get(id).polarity })) }], asked: q.id, source: q.body.source, method: "search", row: "X2", by: "janus proof-search.js (each one named was tried in the asked place)", fillers: r.fillers.map((f) => ({ who: f.who, rests: f.used.filter((id) => !pk.get(id).form.fact) })), tried: r.tried, rests: r.used.filter((id) => !pk.get(id).form.fact), unread } })); continue; }
    if (r.verdict === "follows" || r.verdict === "denied") { const polarity = r.verdict === "follows" ? "affirm" : "deny";
      wrote.push(P.weave(h, { cell: KINDS.inference, kind: "inference", addr: addr(polarity), of: [q.id, ...r.used.filter((id) => !pk.get(id).form.fact)], body: { key: q.body.key, polarity, computed: r.used.filter((id) => pk.get(id).form.fact).map((id) => { const x = pk.get(id); return { expression: x.expression, value: x.value, by: x.by, of: x.of }; }), supports: [{ premises: r.used.filter((id) => !pk.get(id).form.fact).map((id) => ({ key: pk.get(id).key, polarity: pk.get(id).polarity })) }], asked: q.id, source: q.body.source, ...(r.method === "default" ? { method: "default", row: "N3", by: "janus default-logic.js (skeptical inheritance: the more specific rule wins)", path: r.path, sign: r.sign, overridden: r.overridden } : { method: "deduction", row: f.form.every || f.form.some ? "Q2" : "X2", by: "janus proof-search.js (resolution; the steps by its proof finder)", asRule: r.used.some((id) => pk.get(id).form.generic) }), rests: r.used.filter((id) => !pk.get(id).form.fact), proof: r.proof, unread } })); }
    else none({ verdict: r.verdict, ...(r.method ? { method: r.method } : {}), ...(r.gap ? { gaps: [{ gap: r.gap }] } : {}), ...(r.verdict === "clash" ? { clash: r.used } : {}), heard: premises.length - computed.length, unread });
  }
  return wrote;
}
