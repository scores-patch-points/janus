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
//   reasoning-flow.js names (defaults, causes, chances, obligations): each needs its own formalising step like this one.
import { proves, findProof, resolve, cnf } from "./proof-search.js";
import { reckon } from "./reckon.mjs";
import { currentClauses } from "./clauses.mjs";
import { worded } from "./aliases.mjs";

const base = (r) => String(r ?? "").split(":")[0], lo = (s) => String(s ?? "").toLowerCase(), feat = (x, n) => x?.feats?.find((f) => f.name === n)?.value ?? null;
export const KINDS = Object.freeze({ inference: "SYN·Figure", unanswered: "NUL·Figure" });
const NAMELESS = "▢";

/** formOf(meaning, { cues }) → { form } | { gap }. form: { one, pred, deny } | { every | some: kind, pred, deny } | { when: form, then: form, unless } */
export function formOf(m, { cues = null, polarity = null } = {}) {
  const node = new Map(m.nodes.map((n) => [n.key, n])), marks = (k) => (m.markers ?? []).filter((x) => x.attachedTo === k);
  const head = m.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && node.has(a.from)))?.key;
  if (!head) return { gap: "no_head" };
  // a clause with an asking word in it ("who", "what", "why") asks what fills a place; whether a claim follows is another question, and not this organ's
  if ([...m.nodes, ...(m.markers ?? [])].some((x) => feat(x, "PronType") === "Int")) return { gap: "asks_what_fills_a_place" };
  const neg = (x) => feat(x, "Polarity") === "Neg", negKids = (k) => m.arcs.filter((a) => a.from === k && neg(node.get(a.to)) && !m.arcs.some((b) => b.from === a.to));
  const term = (k, skip = []) => { const kids = m.arcs.filter((a) => a.from === k && !skip.includes(a) && !negKids(k).includes(a)).map((a) => `${a.karaka ?? base(a.rel)}:${term(a.to)}`).sort(); return lo(node.get(k).lemma) + (kids.length ? `(${kids.join(",")})` : ""); };
  const denied = (k, subj) => (marks(k).filter(neg).length + negKids(k).length + (subj && marks(subj).some((x) => feat(x, "PronType") === "Neg") ? 1 : 0)) % 2 === 1;
  const at = (k) => {
    const out = m.arcs.filter((a) => a.from === k), s = out.find((a) => a.karaka === "kartṛ") ?? out.find((a) => base(a.rel) === "nsubj");
    const hung = out.filter((a) => base(a.rel) === "advcl");
    if (!s) return { gap: "nothing_it_is_said_of", at: lo(node.get(k).lemma) };
    const sn = node.get(s.to), det = marks(s.to).filter((x) => base(x.rel) === "det"), pt = det.map((x) => feat(x, "PronType")), pred = term(k, [s, ...hung]), deny = denied(k, s.to), kind = term(s.to);
    let body;
    if (sn.upos === "PRON" && ["Int", "Rel"].includes(feat(sn, "PronType"))) return { gap: "asks_what_fills_a_place" };
    if (sn.upos === "PROPN" || sn.upos === "PRON") body = { one: lo(sn.lemma), pred, deny };
    else if (pt.includes("Tot") || pt.includes("Neg")) body = { every: kind, pred, deny };
    else if (pt.includes("Ind")) body = { some: kind, pred, deny };
    else if (det.some((x) => feat(x, "Definite") === "Def" || feat(x, "PronType") === "Dem")) body = { one: `the ${kind}`, pred, deny };
    else if (det.some((x) => feat(x, "Definite") === "Ind") || feat(sn, "Number") === "Plur") body = { every: kind, pred, deny, generic: true };
    else body = { one: kind, pred, deny };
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
  if (polarity) { const main = form.when ? form.then : form; main.deny = polarity === "deny"; }
  return { form };
}

const atom = (pred, who) => ({ atom: `${pred} @ ${who}` }), lit = (pred, who, deny) => (deny ? { not: atom(pred, who) } : atom(pred, who));
const ones = (f, acc = new Set()) => { if (f.when) { ones(f.when, acc); ones(f.then, acc); } else if (f.one) acc.add(f.one); return acc; };
/** a told form as formulas over the beings named */
function told(f, beings, fresh) {
  if (f.when) { const a = told(f.when, beings, fresh), c = told(f.then, beings, fresh); if (a.length !== 1 || c.length !== 1) return null; return [{ imp: [f.unless ? { not: a[0] } : a[0], c[0]] }]; }
  if (f.one) return [lit(f.pred, f.one, f.deny)];
  if (f.every) return beings.map((b) => ({ imp: [atom(f.every, b), lit(f.pred, b, f.deny)] }));
  const w = fresh(); return [{ and: [atom(f.some, w), lit(f.pred, w, f.deny)] }];
}

/** follows(premises: [{ id, form }], asked: form) → { verdict: "follows" | "denied" | "open" | "clash" | "unread", used, proof } */
export function follows(premises, asked) {
  let n = 0; const witnesses = [], fresh = () => { const w = `${NAMELESS}${++n}`; witnesses.push(w); return w; };
  const named = new Set(); for (const p of premises) ones(p.form, named); ones(asked, named);
  // what is asked of every one of a kind is asked of one that has no name and is only of that kind
  let goal, extra = [];
  if (asked.when) return { verdict: "unread", gap: "a_condition_asked" };
  if (asked.one) goal = atom(asked.pred, asked.one);
  else if (asked.every) { const x = fresh(); extra = [atom(asked.every, x)]; goal = atom(asked.pred, x); }
  else goal = null;
  const some = premises.filter((p) => p.form.some).map(() => fresh()); let si = 0;
  const beings = [...named, ...witnesses];
  if (!goal) { const all = beings.map((b) => ({ and: [atom(asked.some, b), atom(asked.pred, b)] })); if (!all.length) return { verdict: "open", used: [] }; goal = all.reduce((a, b) => ({ or: [a, b] })); }
  const fs = (list) => list.flatMap((p) => told(p.form, beings, () => some[si++ % Math.max(1, some.length)]) ?? []);
  const gives = (list, g) => { si = 0; try { return proves([...fs(list), ...extra], g).unsat === true; } catch { return null; } };
  si = 0; let clash; try { clash = resolve([...fs(premises), ...extra].flatMap(cnf)).unsat === true; } catch { return { verdict: "unread", gap: "search_bound_passed" }; }
  if (clash) return { verdict: "clash", used: least(premises, (l) => { si = 0; try { return resolve([...fs(l), ...extra].flatMap(cnf)).unsat === true; } catch { return false; } }).map((p) => p.id) };
  const yes = gives(premises, goal), no = yes ? false : gives(premises, { not: goal });
  if (yes == null || no == null) return { verdict: "unread", gap: "search_bound_passed" };
  if (!yes && !no) return { verdict: "open", used: [] };
  const g = yes ? goal : { not: goal }, used = least(premises, (l) => gives(l, g) === true);
  si = 0; let proof = null; try { proof = findProof([...fs(used), ...extra], g); } catch { proof = null; }
  return { verdict: (yes ? !asked.deny : asked.deny) ? "follows" : "denied", holds: yes, used: used.map((p) => p.id), proof: proof ? proof.map((l) => ({ says: show(l.f), by: l.rule, from: l.refs ?? [], depth: l.depth ?? 0 })) : null };
}
/** the fewest that still do it: each is taken away in turn, and one whose loss changes nothing is left out */
function least(list, still) { let keep = [...list]; for (const p of list) { const without = keep.filter((x) => x !== p); if (still(without)) keep = without; } return keep; }
export const show = (f) => (f.atom ? f.atom : f.bot ? "a contradiction" : f.not ? `not (${show(f.not)})` : f.and ? `(${show(f.and[0])}) and (${show(f.and[1])})` : f.or ? `(${show(f.or[0])}) or (${show(f.or[1])})` : `if (${show(f.imp[0])}) then (${show(f.imp[1])})`);

/** the words of one record in the order they were said, off the observation on the log (khora's record: meaning, and the surface's order) */
function rowsOf(rec) {
  const idOf = new Map(Object.entries(rec.surface.keyOfId).map(([id, key]) => [key, Number(id)])), form = new Map(rec.surface.lines.map((l) => l.split("\t")).map((c) => [Number(c[0]), c[1]]));
  const arc = new Map(rec.meaning.arcs.map((a) => [a.to, a]));
  return [...rec.meaning.nodes.map((n) => ({ ...n, karaka: arc.get(n.key)?.karaka ?? null })), ...(rec.meaning.markers ?? [])].map((x) => ({ id: idOf.get(x.key), form: form.get(idOf.get(x.key)), lemma: x.lemma, upos: x.upos, karaka: x.karaka ?? null })).sort((a, b) => a.id - b.id);
}

/** answer(h, { P, engine, senses, cues }) → the entries written. P is the log library; engine and senses are reckon.mjs's; cues is reasoning-flow.js cueTable's. */
export function answer(h, { P, engine = null, senses = null, cues = null } = {}) {
  for (const [kind, cell] of Object.entries(KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  const entries = worded(P.entries(h)), byId = new Map(entries.map((e) => [e.id, e])), clauses = currentClauses(entries);
  const done = new Set(entries.filter((e) => e.kind === "inference" || e.kind === "unanswered").map((e) => e.body.asked));
  const wrote = [];
  for (const q of clauses.filter((c) => (c.body.act ?? "statement") !== "statement" && c.body.relation === "root" && !done.has(c.id))) {
    const obs = byId.get(q.body.observation), rec = obs?.body.records?.[q.body.record], addr = (pol) => `inference:${pol}|${q.body.key}`;
    const none = (why) => wrote.push(P.weave(h, { cell: KINDS.unanswered, kind: "unanswered", addr: `unanswered:${q.id}`, of: [q.id], body: { asked: q.id, source: q.body.source, key: q.body.key, ...why } }));
    // Q1: a sum that was said
    let sum = { gap: "no_engine_handed_in" };
    if (engine && senses && rec) { try { sum = reckon(rowsOf(rec), { engine, senses }); } catch (e) { sum = { gap: "reckoning_failed", why: String(e?.message ?? e).slice(0, 160) }; } }
    if (!sum.gap) { wrote.push(P.weave(h, { cell: KINDS.inference, kind: "inference", addr: addr("affirm"), of: [q.id], body: { key: q.body.key, polarity: "affirm", supports: [{ premises: [] }], asked: q.id, source: q.body.source, method: "computation", row: "Q1", by: sum.engine, expression: sum.expression, value: sum.value, givers: sum.givers } })); continue; }
    // X2, Q2: a claim that is asked, from what the asker said
    const f = formOf(q.body.meaning, { cues, polarity: q.body.polarity });
    if (f.gap) { none({ verdict: "unread", gaps: [f, ...(sum.gap === "no_sum_said" ? [] : [{ sum }])] }); continue; }
    const said = clauses.filter((c) => c.body.asserted && c.body.relation === "root" && c.body.source === q.body.source), premises = [], unread = [];
    for (const c of said) { const pf = formOf(c.body.meaning, { cues, polarity: c.body.polarity }); if (pf.gap) unread.push({ clause: c.id, ...pf }); else premises.push({ id: c.id, form: pf.form, key: c.body.key, polarity: c.body.polarity }); }
    const r = follows(premises, f.form), pk = new Map(premises.map((p) => [p.id, p]));
    if (r.verdict === "follows" || r.verdict === "denied") { const polarity = r.verdict === "follows" ? "affirm" : "deny";
      wrote.push(P.weave(h, { cell: KINDS.inference, kind: "inference", addr: addr(polarity), of: [q.id, ...r.used], body: { key: q.body.key, polarity, supports: [{ premises: r.used.map((id) => ({ key: pk.get(id).key, polarity: pk.get(id).polarity })) }], asked: q.id, source: q.body.source, method: "deduction", row: f.form.every || f.form.some ? "Q2" : "X2", by: "janus proof-search.js (resolution; the steps by its proof finder)", rests: r.used, proof: r.proof, unread } })); }
    else none({ verdict: r.verdict, ...(r.gap ? { gaps: [{ gap: r.gap }] } : {}), ...(r.verdict === "clash" ? { clash: r.used } : {}), heard: premises.length, unread });
  }
  return wrote;
}
