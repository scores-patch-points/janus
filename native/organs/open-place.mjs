// janus/native/organs/open-place.mjs — A QUESTION IS A READING WITH AN OPEN PLACE. What is settled in it is laid on what was told, doing on doing, place on place, being on being; what stands in the told
// one where the question has its asking word is the answer. With no asking word nothing is open but whether it is so, and a doing told plainly, or plainly denied, settles it.
// follows.mjs calls this where it would otherwise stop: there a clause is one string said of one being, so a place other than that being cannot be opened. owed-step.mjs says where a saying asks and
// link-step.mjs how a doing's places are filled, each for one record by itself; neither lays two readings on one another, which is all that is new here.
//
// ONE ACT FOR EVERY PLACE AND LANGUAGE. It reads the reader's roles (kāraka), relations and closed features, the beliefs Penelope holds about whom a word is on, and the cue table's senses. It holds no word
// of any language, no question mark, no capital letter, no kind of question.
//
// WHAT IS HELD TO, so that nothing is guessed:
//   the doing      the same dictionary form, the same particles, the same time (whenOf), the same helping verbs of mood ("may take" is not "took"), the same denial
//   plainly told   a main clause janus marked as asserted, or a clause hung on one that says it is so (a reason, a time, a concession, a relative clause). NOT plain, and so no answer: what somebody
//                  said, thought or wanted, what is under a condition, a purpose, a possibility. "Ana says Leo took it" does not say who took it. A question that itself asks what Ana says is laid on the
//                  whole of it, the saying included.
//   the places     each settled place of the question has its fellow in the told doing: the same kāraka, the same case word where the role is not a core one, the same being. The told doing may say more
//                  (parthood.mjs: the fuller gives the plainer); under a denial it may not, for there it goes the other way. For yes or no a describing adverb that was told and not asked also stops
//                  it ("nearly confessed" is not "confessed").
//   the being      the asker is the asker; a name is a name; a pronoun only where Penelope HOLDS whom it is on, and the answer rests on that belief; a thing described is the thing described so before, with
//                  the same owner, unless two such things were told of. Two mentions in apposition are one being.
//   what fills it  a being, a number, a time the reader itself knew for one, a place, a reason. A filler that is a pronoun nobody holds is not an answer: the ones it may be are named and left to Penelope.
//   two fillers    from two tellings: which was meant is not settled here; both are named and left. Told both ways: said so.
// "The text does not say" is never given: that nothing was found does not show that nothing was said.
// WEIGHT IS THE GIVERS (weight.mjs; the owner, 2027-01-02: "A claim without a giver is nothing noise with no signal."). `weigh(told)` is handed in by whoever holds the log (follows.mjs: one where the
// telling's clause names its giver, nothing where it names none). At each place below where one telling is taken to answer (whether it is so, what fills the place, where a thing is), the candidates are
// weighed by the tellings they rest on. Where any weighs something the rule that stands there decides, as it always did. Where none does, the answer is an even draw by chance over them and is returned
// marked `weightless`: nothing was given by anyone, so nothing is known. The stops (told both ways, several fill it) stay stops: no pick is made there to draw. With no `weigh` handed in (a reading laid
// on readings with no log behind them) nothing is weighed.
//
// openPlace({ meaning, polarity, told, whomAt, cues, whenOf }) → { verdict: "filled", place, fillers: [{ who, words, rests }], used, rests }        what fills the open place
//                                                              | { verdict: "count", value, thing, used, rests }                                the number told of the thing asked about
//                                                              | { verdict: "follows" | "denied", used, rests }                                 it was told, or plainly denied
//                                                              | { verdict: "open", gap, place, near?, rivals? }                                 not settled, with what stood in the way
//   `askers_own`: the places the question adds and the telling does not have.   told: [{ id, rec, meaning, key: the clause's head, asserted, polarity, gaps, all: every clause of the record by its head }], what one asker told; whomAt(told | null, key) → the belief on the log
import { draw } from "./weight.mjs";
const base = (r) => String(r ?? "").split(":")[0], lo = (s) => String(s ?? "").normalize("NFC").toLowerCase(), feat = (x, n) => x?.feats?.find((f) => f.name === n)?.value ?? null;
const CORE = new Set(["kartṛ", "karman", "sampradāna"]), NOMINAL = new Set(["NOUN", "PROPN", "PRON", "NUM"]), CLAUSAL = new Set(["ccomp", "xcomp", "advcl", "acl", "csubj", "parataxis"]);
const HOLDS = new Set(["cause", "temporal", "concession", "contrast"]), HEDGES = new Set(["possibility", "probability", "default", "default_negative"]); // senses of the cue table: a clause so hung is said to be so; an adverb so meant keeps the saying from being plain
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/** one meaning, ready to be walked */
function graph(m) {
  const node = new Map(m.nodes.map((n) => [n.key, n])), marks = new Map(), kids = new Map(), up = new Map();
  for (const x of m.markers ?? []) (marks.get(x.attachedTo) ?? marks.set(x.attachedTo, []).get(x.attachedTo)).push(x);
  for (const a of m.arcs) { if (a.from && node.has(a.from) && node.has(a.to)) { up.set(a.to, a); if (node.get(a.to).upos !== "PUNCT" && !["discourse", "punct"].includes(base(a.rel))) (kids.get(a.from) ?? kids.set(a.from, []).get(a.from)).push(a); } }
  const g = { m, node, up, marks: (k) => marks.get(k) ?? [], kids: (k) => kids.get(k) ?? [], head: m.nodes.find((n) => !up.has(n.key))?.key ?? null };
  g.under = (k, acc = new Set()) => { if (acc.has(k)) return acc; acc.add(k); for (const a of g.kids(k)) g.under(a.to, acc); return acc; };
  return g;
}
// WHAT A THING IS CALLED OR MADE is a being, not a doing of its own ("is called Miso"): a noun or name hung as `xcomp` with nobody of its own and no helping word fills a place.
const namedThere = (g, a) => base(a.rel) === "xcomp" && ["NOUN", "PROPN"].includes(g.node.get(a.to).upos) && !g.marks(a.to).some((x) => ["aux", "cop", "mark"].includes(base(x.rel))) && !g.kids(a.to).some((c) => ["nsubj", "csubj"].includes(base(c.rel)));
const isDoing = (g, a) => (CLAUSAL.has(base(a.rel)) && !namedThere(g, a)) || (base(a.rel) === "conj" && ["VERB", "AUX"].includes(g.node.get(a.to).upos));
/** the words of a place: all that is under it, but no circumstance of another kind the reader hung on it ("on the steps in Dunmorrow on Monday": the day is no part of where) */
const spanOf = (g, k, role, acc = new Set()) => { acc.add(k); for (const a of g.kids(k)) if (!acc.has(a.to) && !(role !== "hetu" && role !== "prayojana" && ["kāla", "adhikaraṇa"].includes(a.karaka) && a.karaka !== role && base(a.rel) !== "nummod")) spanOf(g, a.to, role, acc); return acc; };
const roleOf = (a) => a.karaka ?? a.panini ?? base(a.rel);
const cased = (g, k) => g.marks(k).filter((x) => base(x.rel) === "case").map((x) => lo(x.lemma)).sort();
/** kindAsked(meaning) → the key of the thing whose KIND is asked after, or null. "What is a goat?" and "what are wugs?" ask after the kind; "who is a goat?" after the ones that are one.
 *  Read off the reader's marks only: an asking pronoun that asks after no person (Animacy=Nhum, or Inan as some treebanks say), tied by the subject arc to a noun under an indefinite article, or bare and plural. */
export function kindAsked(m) {
  const nodes = m?.nodes ?? [], node = new Map(nodes.map((n) => [n.key, n])), thing = new Set([...nodes, ...(m?.markers ?? [])].filter((x) => String(feat(x, "PronType") ?? "").split(",").includes("Int") && ["Nhum", "Inan"].includes(feat(x, "Animacy"))).map((x) => x.key));
  if (!thing.size) return null;
  const aKind = (k) => { const n = node.get(k); if (n?.upos !== "NOUN") return false; const det = (m.markers ?? []).filter((x) => x.attachedTo === k && String(x.rel).split(":")[0] === "det"); return det.some((d) => feat(d, "Definite") === "Ind") || (!det.length && feat(n, "Number") === "Plur"); };
  for (const a of m.arcs ?? []) { if (!(a.karaka === "kartṛ" || String(a.rel).split(":")[0] === "nsubj")) continue; const k = thing.has(a.to) ? a.from : thing.has(a.from) ? a.to : null; if (k != null && aKind(k)) return k; }
  return null;
}
const marked = (x, v) => String(feat(x, "PronType") ?? "").split(",").includes(v);
/** whereAsked(meaning, beings) → { of, at, role } | null: a saying made of nothing but an asking adverb whose slot the reader gave as a place, the one it is asked of, and at most a word for being. Three readings of it occur
 *  in the reader's languages and are one question: the asking word as what is said ("where" the head), hung on the thing ("Où est l'argent ?"), or both hung on a verb that is the copula of what was told ("¿Dónde está el dinero?"; `beings`: those words, off the tellings). */
export function whereAsked(m, beings = null) {
  const node = new Map((m?.nodes ?? []).map((n) => [n.key, n])), kids = (k) => m.arcs.filter((a) => a.from === k && !["PUNCT"].includes(node.get(a.to)?.upos)), head = m?.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && node.has(a.from)))?.key; if (!head) return null;
  const slot = (k) => m.arcs.find((a) => a.to === k)?.karaka ?? null, asks = (k) => { const n = node.get(k); return n.upos === "ADV" && (marked(n, "Int") || marked(n, "Rel")) && !kids(k).some((a) => base(a.rel) !== "nsubj") && slot(k) === "adhikaraṇa"; }, is = (k) => NOMINAL.has(node.get(k).upos), below = kids(head);
  if (asks(head)) return below.length === 1 && is(below[0].to) ? { of: below[0].to, at: head, role: slot(head) } : null;
  const w = below.filter((a) => asks(a.to)); if (w.length !== 1) return null; const rest = below.filter((a) => a !== w[0]);
  if (is(head)) return rest.some((a) => ["nsubj", "csubj", "obj", "obl", "advcl", "conj", "parataxis"].includes(base(a.rel))) ? null : { of: head, at: head, role: slot(w[0].to) };
  return ["VERB", "AUX"].includes(node.get(head).upos) && beings?.has(lo(node.get(head).lemma)) && rest.length === 1 && base(rest[0].rel) === "nsubj" && is(rest[0].to) ? { of: rest[0].to, at: head, role: slot(w[0].to) } : null;
}
/** the words that ask, in a saying that asks: marked as asking, or marked relative and hanging straight on what is asked, where none is marked as asking (owed-step.mjs reads it so too: the reader gives the asking word either way). One inside a clause that only hangs on the asked one
 *  ("when she fell", "that she took") does not ask: it is looked at only where no other does, and then only in a clause that is itself what is said or wanted ("who do you think took it?") */
function askingIn(g) { const all = [...g.m.nodes, ...(g.m.markers ?? [])].filter((x) => marked(x, "Int") || (marked(x, "Rel") && (x.key === g.head || g.up.get(x.key)?.from === g.head))).map((x) => { const rels = []; for (let k = g.node.has(x.key) ? x.key : x.attachedTo; k; k = g.up.get(k)?.from) { const a = g.up.get(k); if (a && isDoing(g, a)) rels.push(base(a.rel)); } return { x, rels }; });
  const near = all.filter((w) => !w.rels.length || w.rels.every((b) => b === "xcomp")), sure = near.filter((w) => marked(w.x, "Int")), main = sure.length ? sure : near; return (main.length ? main : all.filter((w) => marked(w.x, "Int") && w.rels.every((b) => ["ccomp", "xcomp"].includes(b)))).map((w) => w.x); }

/** the helping verbs that say how it holds and not that it does: those the cue table reads as mood where the head is not a finished form, and any over a bare infinitive that is not mere support */
function moods(g, k, cues, support) {
  const bare = feat(g.node.get(k), "VerbForm") === "Inf";
  return g.marks(k).filter((x) => base(x.rel) === "aux" && x.rel !== "aux:pass" && !(support?.(lo(x.lemma))) && (bare || (cues?.modals?.has(lo(x.lemma)) && cues.giver !== "derived"))).map((x) => lo(x.lemma)).concat(["Cnd", "Pot", "Nec", "Des", "Imp", "Sub"].includes(feat(g.node.get(k), "Mood")) ? [feat(g.node.get(k), "Mood")] : []).sort();
}

export function openPlace({ meaning, polarity, told, whomAt = () => null, cues = null, whenOf, support = null, weigh = null }) {
  const weighs = (ts) => ts.reduce((sum, t) => sum + weigh(t), 0); // what a candidate weighs: the sum over the tellings it rests on
  // a kind asked after is not an open place among the things told of: those that are of the kind do not say what the kind is
  if (kindAsked(meaning)) return { verdict: "open" };
  if (!meaning) return { verdict: "open", gap: "nothing_read" };
  const Q = graph(meaning), T = told.map((t) => ({ ...t, g: t.g ?? (t.g = graph(t.meaning)) })), rests = new Set(); if (!Q.head) return { verdict: "open", gap: "no_head" };
  const asking = askingIn(Q).filter((x) => !(x.attachedTo === Q.head && ["AUX", "PART"].includes(x.upos))); // an asking word that only helps the doing asks whether, and opens no place
  // TWO PLACES ASKED AT ONCE ("who took what?") are not one open place: which one the answer would fill is not settled by taking the first. Until 2027-01-02 this stop stood behind the comment above, on its
  // line, and never ran: the first asking word was taken and the other read as if it were a thing told of.
  if (asking.length > 1) return { verdict: "open", gap: "asks_of_two_places" };
  const at = asking[0] ?? null, atNode = at ? (Q.node.has(at.key) ? at.key : at.attachedTo) : null, path = new Set(); for (let k = atNode; k; k = Q.up.get(k)?.from) path.add(k);
  const where = at ? whereAsked(meaning, new Set(T.flatMap((t) => (t.meaning.markers ?? []).filter((x) => base(x.rel) === "cop").map((x) => lo(x.lemma))))) : null; if (at && atNode === Q.head && !where) return { verdict: "open", gap: "asks_what_is_said" };
  // THE ASKING WORD LEFT IN FRONT AND ITS CASE WORD LEFT BEHIND ("who did Ines lend the ladder to?"): the reader hangs the case word on the doing by itself. The asked place is then the one the told doing
  // marks with that case word.
  const left = at && Q.up.get(atNode)?.from === Q.head ? Q.kids(Q.head).filter((a) => base(a.rel) === "obl" && Q.node.get(a.to).upos === "ADP" && !Q.kids(a.to).length && !Q.marks(a.to).length) : [], stranded = left.length === 1 ? { k: left[0].to, c: lo(Q.node.get(left[0].to).lemma) } : null;
  if (!at && polarity === "deny") return { verdict: "open", gap: "a_denial_asked" }; // "didn't he go?": what a yes to it says is not one thing in every language

  // ---- who is who. A mention is { g, k, t }: t is what was told, or null for the question
  const belief = (x, k) => whomAt(x.t, k), one = (x) => x.g.node.get(x.k), tokens = (x) => new Set([x.k, ...x.g.kids(x.k).filter((a) => ["flat", "compound"].includes(base(a.rel)) && x.g.node.get(a.to).upos === "PROPN").map((a) => a.to)].map((k) => lo(x.g.node.get(k).lemma)));
  const formsAt = (word) => { const out = []; for (const t of T) for (const n of t.g.m.nodes) if (n.upos !== "PRON" && t.form(n.key) === lo(word)) out.push({ g: t.g, k: n.key, t }); return out; };
  /** what a mention stands for: the asker, or a mention that is no pronoun, with the belief it rests on; null when nobody holds it */
  const stands = (x, seen = 0) => { const n = one(x); if (seen > 4) return null;
    if (n.upos !== "PRON") return { x, on: [] };
    if (feat(n, "Person") === "1") return { asker: feat(n, "Number") ?? "Sing", on: [] };
    if (feat(n, "PronType") === "Rel") { let k = x.k; while (k && !(base(x.g.up.get(k)?.rel) === "acl")) k = x.g.up.get(k)?.from; const head = k ? x.g.up.get(k).from : null; return head ? stands({ ...x, k: head }, seen + 1) : null; }
    if (["Ind", "Neg", "Tot", "Int", "Dem"].some((v) => marked(n, v))) return null;
    const e = belief(x, x.k); if (!e || e.body.standing !== "held" || !e.body.to) return null; const f = formsAt(e.body.to); return f.length ? { x: f[0], on: [e.id] } : null; };
  const owner = (x) => { const a = x.g.kids(x.k).find((b) => b.rel === "nmod:poss" || (base(b.rel) === "nmod" && feat(x.g.node.get(b.to), "Poss") === "Yes")); if (a) return { x: { ...x, k: a.to } };
    const d = x.g.marks(x.k).find((m) => base(m.rel) === "det" && feat(m, "Poss") === "Yes"); if (!d) return null; if (feat(d, "Person") === "1") return { asker: feat(d, "Number[psor]") ?? "Sing", on: [] }; const e = belief(x, d.key); if (!e || e.body.standing !== "held" || !e.body.to) return { none: true }; const f = formsAt(e.body.to); return f.length ? { x: f[0], on: [e.id] } : { none: true }; };
  const mods = (x) => x.g.kids(x.k).filter((a) => !["nmod:poss", "appos", "acl"].includes(a.rel) && !["appos", "acl", "flat"].includes(base(a.rel)) && !path.has(a.to) && feat(x.g.node.get(a.to), "Poss") !== "Yes").map((a) => ({ a, k: a.to, w: `${base(a.rel) === "nmod" ? cased(x.g, a.to).join("+") + ":" : ""}${lo(x.g.node.get(a.to).lemma)}` }));
  const known = new Map();
  /** are these two mentions one? true (with the beliefs it rests on) or null: not shown. `on` collects them */
  const isOne = (p, q, depth = 0) => { if (depth > 5) return null; const a = stands(p), b = stands(q); if (!a || !b) return null; const on = [...a.on, ...b.on];
    if (a.asker || b.asker) return a.asker && b.asker && a.asker === b.asker ? on : null;
    const x = a.x, y = b.x; if (x.g === y.g && x.k === y.k) return on; const direct = alike(x, y, depth); if (direct) return [...on, ...direct];
    for (const c of joined(y, depth)) { const d = alike(x, c.x, depth); if (d) return [...on, ...c.on, ...d]; } return null; };
  /** the same name, or the plainer description (x) of what the fuller one (y) describes, with the same owner; null when it is not shown */
  const alike = (x, y, depth) => { const n = one(x), m = one(y);
    if (n.upos === "PROPN" && m.upos === "PROPN") { const s = tokens(x), t = tokens(y); return [...s].every((w) => t.has(w)) || [...t].every((w) => s.has(w)) ? [] : null; }
    if (n.upos === "PRON" || m.upos === "PRON" || lo(n.lemma) !== lo(m.lemma)) return null; if (feat(n, "Number") && feat(m, "Number") && feat(n, "Number") !== feat(m, "Number")) return null;
    const have = new Set(mods(y).map((c) => c.w)); if (!mods(x).every((c) => have.has(c.w))) return null; if (x.g.kids(x.k).some((a) => base(a.rel) === "acl")) return null; // a thing singled out by a clause of its own is not looked for here
    const o = owner(x), r = owner(y); if (o) { if (!r || o.none || r.none) return null; if (o.asker || r.asker) return o.asker && o.asker === r.asker ? [] : null; const same_ = isOne(o.x, r.x, depth + 1); return same_ ? [...(o.on ?? []), ...(r.on ?? []), ...same_] : null; } return []; };
  /** the mentions told to be one with this one, by apposition */
  const joined = (y, depth) => { const key = `${T.indexOf(y.t)}:${y.k}`; if (known.has(key)) return known.get(key); known.set(key, []); const out = [], seen = new Set([key]), work = [{ x: y, on: [] }];
    while (work.length && out.length < 24) { const { x, on } = work.shift(); for (const t of T) for (const a of t.g.m.arcs) { if (base(a.rel) !== "appos" || !t.g.node.has(a.from) || !NOMINAL.has(t.g.node.get(a.to).upos)) continue;
        for (const [here, there] of [[a.from, a.to], [a.to, a.from]]) { const h = { g: t.g, k: here, t }, o = { g: t.g, k: there, t }, id = `${T.indexOf(t)}:${there}`; if (seen.has(id)) continue; const w = h.g === x.g && h.k === x.k ? [] : alike(h, x, depth + 1) ?? alike(x, h, depth + 1); if (w) { seen.add(id); const e = { x: o, on: [...on, ...w] }; out.push(e); work.push(e); } } } }
    known.set(key, out); return out; };
  /** two things told of that both answer to this description and are not one: which is meant is not settled */
  const oneOfTwo = (x, y) => { const n = one(x); if (!["NOUN"].includes(n.upos)) return false; const y0 = stands(y)?.x; if (!y0 || one(y0).upos !== "NOUN") return false; for (const t of T) for (const m of t.g.m.nodes) { if (m.upos !== "NOUN" || lo(m.lemma) !== lo(n.lemma)) continue; const z = { g: t.g, k: m.key, t }; if (alike(x, z, 0) && !alike(y0, z, 0) && !alike(z, y0, 0)) return true; } return false; };

  // ---- one doing laid on another. Returns { binds, on, extra } or { miss } saying what did not meet
  const placesOf = (x) => { const own = x.g.kids(x.k).filter((a) => !(base(a.rel) === "conj" && isDoing(x.g, a)) && base(a.rel) !== "parataxis" && !(feat(x.g.node.get(a.to), "Polarity") === "Neg" && !x.g.kids(a.to).length) && base(a.rel) !== "expl").map((a) => ({ a, k: a.to }));
    if (x.t && !own.some(({ a }) => ["nsubj", "csubj"].includes(base(a.rel)) || a.karaka === "kartṛ")) { const s = sharedSubject(x); if (s) own.push(s); } return own; };
  /** a doing joined to another and with nobody of its own has the other's (Universal Dependencies: a shared subject hangs on the first), where nothing on the two differs in person or number and neither is a passive */
  const sharedSubject = (x) => { const a = x.g.up.get(x.k); if (!a || base(a.rel) !== "conj") return null; const p = a.from, s = x.g.kids(p).find((b) => base(b.rel) === "nsubj"), fin = (k) => [x.g.node.get(k), ...x.g.marks(k).filter((y) => ["aux", "cop"].includes(base(y.rel)))]; if (!s) return x.g.up.get(p) && base(x.g.up.get(p).rel) === "conj" ? sharedSubject({ ...x, k: p }) : null;
    if (s.rel === "nsubj:pass" || x.g.marks(x.k).some((y) => y.rel === "aux:pass")) return null; for (const f of ["Person", "Number"]) { const u = fin(p).map((y) => feat(y, f)).find(Boolean), v = fin(x.k).map((y) => feat(y, f)).find(Boolean); if (u && v && u !== v) return null; } return { a: s, k: s.to, shared: true }; };
  const parts = (x) => x.g.kids(x.k).filter((a) => base(a.rel) === "compound").map((a) => lo(x.g.node.get(a.to).lemma)).sort();
  /** ONE THING OR ANOTHER ("a knight or a knave", "Ann or Bob took it"): what a thing is joined to by a word the cue table reads as "or", whichever of them the reader hung the other on. What was told of the two together was told of
   *  neither by itself, so it answers a question about both and never one about the first (found 2026-12-29: "Is Ann a knight?" got a plain yes) */
  const orElse = (x) => { const up = x.g.up.get(x.k), top = up && base(up.rel) === "conj" ? up.from : x.k, all = [top, ...x.g.kids(top).filter((a) => base(a.rel) === "conj").map((a) => a.to)];
    return all.length > 1 && all.some((k) => x.g.marks(k).some((m) => base(m.rel) === "cc" && cues?.coordinators?.get(lo(m.lemma))?.includes("disjunction"))) ? all.map((k) => lo(x.g.node.get(k).lemma)).sort() : []; };
  const lay = (q, t) => {
    const n = one(q), m = one(t); if (lo(n.lemma) !== lo(m.lemma)) return { miss: "another_doing" }; if (!same(parts(q), parts(t))) return { miss: "another_doing" }; if (!same(orElse(q), orElse(t))) return { miss: "one_or_another", near: 1 };
    if (whenOf(q.g.m, q.k) !== whenOf(t.g.m, t.k)) return { miss: "another_time" }; const qm = moods(q.g, q.k, cues, support), tm = moods(t.g, t.k, cues, support), may = !qm.length && tm.length > 0; if (!may && !same(qm, tm)) return { miss: "another_mood" }; // asked plainly and told only as what may be: no answer, and it is laid on to the end so that it can be said to have come near
    const across = stranded && !q.t && q.k === Q.head, qs = placesOf(q).filter((p) => !across || (p.k !== stranded.k && p.k !== atNode)), ts = placesOf(t), used = new Set(), on = [], binds = [], own = []; let miss = null, whom = null;
    for (const p of [...qs].sort((a, b) => Number(path.has(a.k)) - Number(path.has(b.k)))) { let hit = null;
      for (const [i, r] of ts.entries()) { if (used.has(i) || !fits(q, p, t, r)) continue; const got = put(q, p, t, r); if (got?.on) { hit = got; used.add(i); break; } if (got?.miss && !whom) whom = got; }
      // A CIRCUMSTANCE THE ASKER PUTS IN and the telling does not have ("how many posts did he put up for the fence?"), in a question that takes the doing as done and opens another place of it: nothing told
      // differs from it, so it is the asker's word. It is named in the answer, and only a doing told of once in all the talk is taken for the one meant (below).
      if (!hit && !whom && at && !q.t && q.k === Q.head && !path.has(p.k) && ["obl", "advmod", "advcl", "nmod"].includes(base(p.a.rel)) && !CORE.has(p.a.karaka === "karman" ? null : p.a.karaka) && !ts.some((r, i) => !used.has(i) && r.a.karaka && r.a.karaka === p.a.karaka)) { own.push(p.a); continue; }
      if (!hit) { miss = whom?.miss ?? "a_place_with_no_fellow"; return { miss, near: 1, place: roleOf(p.a), ...(whom?.rivals ? { rivals: whom.rivals } : {}) }; }
      on.push(...hit.on); if (hit.bind) binds.push(hit.bind); }
    // the told filler hangs on the doing, or (the reader's other way) on a thing the doing is done to; hung on a thing, only a name is taken, since a noun there may only say which thing it is ("the key to the shed")
    if (across) { const has = (k) => NOMINAL.has(t.g.node.get(k).upos) && same(cased(t.g, k), [stranded.c]), direct = ts.filter((r, i) => !used.has(i) && has(r.k)), hung = [...used].flatMap((i) => t.g.kids(ts[i].k)).filter((a) => has(a.to) && t.g.node.get(a.to).upos === "PROPN").map((a) => ({ a, k: a.to })), may = [...direct, ...hung];
      if (may.length !== 1) return { miss: may.length ? "several_could_fill_it" : "a_place_with_no_fellow", near: 1, place: "obl" };
      binds.push({ y: { g: t.g, k: may[0].k, t: t.t }, a: may[0].a, place: roleOf(may[0].a) }); used.add(ts.indexOf(may[0])); }
    if (may) return { miss: "hedge", near: 1 }; return { binds, on, own, extra: ts.filter((_, i) => !used.has(i)).map((r) => r.a) }; };
  /** may this told place be the fellow of the asked one: the same kāraka, or where the reader gave none the same relation; and the same case word where the role is no core one */
  const fits = (q, p, t, r) => { const a = p.a, b = r.a, clauseA = isDoing(q.g, a), clauseB = isDoing(t.g, b), open = p.k === atNode && !feat(at, "Poss"); if (open && Q.node.has(at.key) && at.upos === "ADV") return a.karaka != null && (a.karaka === b.karaka || (a.karaka === "hetu" && b.karaka === "prayojana" && base(b.rel) === "advcl"));
    if (clauseA !== clauseB) return false; if ((a.karaka || b.karaka) ? a.karaka !== b.karaka : a.panini !== b.panini) return false;
    if (clauseA) return base(a.rel) === base(b.rel) && same(q.g.marks(p.k).filter((x) => base(x.rel) === "mark").map((x) => lo(x.lemma)).sort(), t.g.marks(r.k).filter((x) => base(x.rel) === "mark").map((x) => lo(x.lemma)).sort());
    const bare = (z) => ["nsubj", "obj", "iobj"].includes(base(z.rel)); return CORE.has(a.karaka) && ((bare(a) && bare(b)) || (a.karaka !== "karman" && (bare(a) || bare(b)))) ? true : same(cased(q.g, p.k), cased(t.g, r.k)) && feat(q.g.node.get(p.k), "Case") === feat(t.g.node.get(r.k), "Case"); };
  const put = (q, p, t, r) => { const x = { g: q.g, k: p.k, t: q.t }, y = { g: t.g, k: r.k, t: t.t };
    if (path.has(p.k)) return isDoing(q.g, p.a) ? layIn(x, y) : bindIn(x, y, p.a, r.a);
    if (isDoing(q.g, p.a)) return layIn(x, y);
    if (!NOMINAL.has(one(x).upos)) return lo(one(x).lemma) === lo(one(y).lemma) && !x.g.kids(x.k).length && !y.g.kids(y.k).length ? { on: [] } : null; // an adverb is itself or it is another
    if (!same(orElse(x), orElse(y))) return { miss: "one_or_another" };
    const on = isOne(x, y); if (on) return oneOfTwo(x, y) ? { miss: "one_of_two" } : { on };
    const e = [x, y].map((z) => [z, one(z)]).find(([z, n]) => n.upos === "PRON" && feat(n, "Person") !== "1" && !stands(z)); return e ? { miss: "whom_is_open", rivals: belief(e[0], e[0].k)?.body.possible?.map((c) => c.word) ?? [] } : { miss: "not_shown_to_be_one" }; };
  const layIn = (x, y) => { const c = (z) => [...z.g.marks(z.k), ...z.g.kids(z.k).filter((a) => !z.g.kids(a.to).length).map((a) => z.g.node.get(a.to))].filter((w) => feat(w, "Polarity") === "Neg").length % 2; if (c(x) !== c(y)) return { miss: "denied_in_one" }; const r = lay(x, y); return r.miss ? { miss: r.miss } : { on: r.on, bind: r.binds[0] }; };
  // ---- the open place itself
  const bindIn = (x, y, a, b) => { const inside = x.k !== atNode || !Q.node.has(at.key);
    if (!inside) { const lower = x.g.kids(x.k).filter((c) => NOMINAL.has(x.g.node.get(c.to).upos)); if (lower.length === 1 && at.upos === "ADV") return numberOf({ ...x, k: lower[0].to }, y); if (lower.length) return { miss: "asks_with_more_on_it" }; return { on: [], bind: { y, a: b, place: roleOf(a) } }; }
    // the asking word is on a thing named. Whose: the owner of that thing. How many: the number on it. Which: the thing as it was told.
    const step = x.g.kids(x.k).find((c) => path.has(c.to)), number = feat(at, "NumType") === "Card" || (at.upos === "ADV" && step && !NOMINAL.has(x.g.node.get(step.to).upos));
    if (number) return numberOf(x, y);
    if (step && step.to === atNode && base(step.rel) === "nmod") { const o = alikeBare(x, y) ? owner(y) : null; return o?.x && !o.on?.length ? { on: alikeBare(x, y), bind: { y: o.x, a: { rel: "nmod:poss" }, place: "sambandha" } } : { miss: "whose_is_open" }; }
    if (!step) { const on = alikeBare(x, y); return on && (mods(y).length > mods(x).length || y.g.kids(y.k).some((c) => base(c.rel) === "appos")) ? { on, bind: { y, a: b, place: roleOf(a) } } : { miss: "which_is_open" }; }
    return { miss: "asks_with_more_on_it" }; };
  const alikeBare = (x, y) => { const y0 = stands(y); if (!y0?.x || one(y0.x).upos !== "NOUN") return null; const n = one(x), m = one(y0.x); if (lo(n.lemma) !== lo(m.lemma)) return null; const have = new Set(mods(y0.x).map((c) => c.w)); return mods(x).every((c) => have.has(c.w)) ? y0.on : null; };
  const numberOf = (x, y) => { const on = alikeBare(x, y); if (!on) return { miss: "another_thing_counted" }; const group = (k) => [k, ...y.g.kids(k).filter((c) => base(c.rel) === "compound").flatMap((c) => group(c.to))], nums = group(y.k).flatMap((k) => y.g.kids(k)).filter((c) => base(c.rel) === "nummod" && y.g.node.get(c.to).upos === "NUM"); return nums.length === 1 ? { on, bind: { y: { ...y, k: nums[0].to }, thing: lo(one(x).lemma), number: true } } : { miss: "no_number_told_of_it" }; };

  // ---- what was plainly told, and what each told doing is
  const found = [], near = [];
  const hedged = (g, k) => g.kids(k).some((a) => (cues?.adverbs?.get(lo(g.node.get(a.to).lemma)) ?? []).some((s) => HEDGES.has(s))), senses = (g, k) => g.marks(k).filter((x) => base(x.rel) === "mark").flatMap((x) => cues?.connectives?.get(lo(x.lemma)) ?? []);
  const finite = (g, k) => [g.node.get(k), ...g.marks(k).filter((x) => ["aux", "cop"].includes(base(x.rel)))].some((x) => feat(x, "VerbForm") === "Fin" && ["Ind", null].includes(feat(x, "Mood")));
  const under = (t, k) => t.g.kids(k).some((a) => base(a.rel) === "advcl" && senses(t.g, a.to).some((s) => s.startsWith("condition")) && !senses(t.g, a.to).includes("temporal"));
  const seek = (t, k, how) => { const g = t.g; found.push({ t, k, how: how !== "plain" ? how : hedged(g, k) ? "hedged" : under(t, k) ? "conditional" : "plain" });
    const go = (x, inside) => { for (const a of g.kids(x)) { if (!isDoing(g, a)) { go(a.to, inside); continue; } const b = base(a.rel), s = senses(g, a.to);
          const next = b === "conj" ? (how === "main" ? null : inside) : inside === "plain" && b === "advcl" && finite(g, a.to) && (a.karaka === "hetu" || (s.length && s.every((v) => HOLDS.has(v)))) ? "plain" : inside === "plain" && a.rel === "acl:relcl" && finite(g, a.to) ? "plain" : b === "ccomp" ? (t.all.get(a.to)?.main ? "plain" : "said_by_someone") : "not_said_to_be_so";
          if (b === "conj" && t.all.get(a.to)?.asserted != null && t.all.get(a.to).main) continue; // a clause joined to the main one is a main clause of its own
          seek(t, a.to, next ?? inside); } }; go(k, found.at(-1).how === "plain" ? "plain" : found.at(-1).how); };
  for (const t of T) if (t.main) seek(t, t.key, t.asserted ? "plain" : t.hedge ? "hedge" : "not_said_to_be_so");

  // WHERE A THING IS, asked with nothing but the thing, the asking word and a word for being ("Where is the money?"): there is no doing to lay it on. It is laid on what was told of that very thing by a
  // copula, where the reader gave what is said the same slot the asking word has (a place: "under the bridge"; not "a gift", not "for Tom"). A telling whose case word the reader has no slot for is taken
  // only where none with the slot was told, and says so (`unsorted`): the words are the teller's own. Of two such tellings the later does not win here: things move, and which holds now was not said.
  if (where) {
    const x = { g: Q, k: where.of, t: null }, got = [];
    // a language may leave being unsaid: "Деньги под мостом" is a thing with its place hung on it, and says no doing (`bare`)
    for (const f of found) { if (f.how !== "plain" || (f.t.all.get(f.k)?.polarity ?? "affirm") !== polarity) continue; const g = f.t.g, own = g.kids(f.k).find((a) => base(a.rel) === "nsubj"), bare = own ? null : NOMINAL.has(g.node.get(f.k).upos) && f.k === g.head && g.kids(f.k).filter((a) => a.karaka === where.role).length === 1 ? g.kids(f.k).find((a) => a.karaka === where.role) : null;
      const s = own ?? (bare ? { to: f.k } : null), at = bare ? bare.to : f.k, n = g.node.get(at); if (!s || !NOMINAL.has(n.upos) || whenOf(meaning, where.at) !== whenOf(f.t.meaning, f.k)) continue;
      const role = f.t.meaning.arcs.find((a) => a.to === at)?.karaka ?? null, sorted = role === where.role; if (!sorted && (role || !cased(g, f.k).length)) continue;
      const y = { g, k: s.to, t: f.t }, on = isOne(x, y); if (!on) { if (one(y).upos === "PRON" && !stands(y)) near.push({ miss: "whom_is_open", f, rivals: belief(y, y.k)?.body.possible?.map((c) => c.word) ?? [] }); continue; }
      if (oneOfTwo(x, y)) { near.push({ miss: "one_of_two", f }); continue; }
      const out = bare ? new Set() : g.under(s.to), keep = [...g.under(at)].filter((k) => !out.has(k)); got.push({ sorted, on, f, who: lo(n.lemma), words: f.t.words(keep, "cop") }); }
    const best = got.some((z) => z.sorted) ? got.filter((z) => z.sorted) : got, asked = { place: where.role };
    if (!best.length) { const n = near[0]; return { verdict: "open", gap: n?.miss ?? "no_place_told_of_it", ...asked, ...(n ? { near: [n.f.t.id], ...(n.rivals?.length ? { rivals: n.rivals } : {}) } : {}) }; }
    const all = [...new Set(best.map((z) => z.words))], used = [...new Set(best.map((z) => z.f.t.id))]; if (all.length > 1) return { verdict: "open", gap: "several_fill_it", ...asked, near: used, rivals: all };
    // every telling of where it is, sorted or not, is a candidate: with no giver on any of them the reader's sorting picks nothing either
    const chance = weigh ? draw(got, (z) => weighs([z.f.t])) : null; if (chance?.weightless) { const z = chance.pick; return { verdict: "filled", ...asked, ...(z.sorted ? {} : { unsorted: true }), fillers: [{ who: z.who, words: z.words, rests: [z.f.t.id] }], used: [z.f.t.id], rests: [...new Set([...z.on, ...rests])], weightless: true, drawn: [...new Set(got.map((c) => c.words))] }; }
    return { verdict: "filled", ...asked, ...(best[0].sorted ? {} : { unsorted: true }), fillers: [{ who: best[0].who, words: best[0].words, rests: used }], used, rests: [...new Set([...best[0].on, ...rests])] };
  }
  const hits = []; for (const f of found) { const r = lay({ g: Q, k: Q.head, t: null }, { g: f.t.g, k: f.k, t: f.t }); if (r.miss) { if (r.near) near.push({ ...r, f }); continue; }
    if (r.own.length && found.filter((z) => lo(z.t.g.node.get(z.k).lemma) === lo(Q.node.get(Q.head).lemma)).length > 1) { near.push({ miss: "asked_with_more_than_was_told", f }); continue; }
    const pol = f.t.all.get(f.k)?.polarity ?? "affirm"; if (f.how !== "plain" && !(f.how === "hedge" && moods(Q, Q.head, cues, support).length)) { near.push({ miss: f.how, f }); continue; } hits.push({ ...r, pol, f }); }
  const place = at ? (Q.up.get(atNode) ? roleOf(Q.up.get(atNode)) : null) : "whether", rowsAsked = { place }, usedOf = (h) => [h.f.t.id];
  const stop = (gap, more = {}) => ({ verdict: "open", gap, ...rowsAsked, ...more }), nearest = () => { const order = ["whom_is_open", "one_of_two", "one_or_another", "said_by_someone", "conditional", "hedged", "hedge", "not_said_to_be_so"]; const n = [...near].sort((a, b) => { const i = (z) => { const j = order.indexOf(z.miss); return j < 0 ? 99 : j; }; return i(a) - i(b); })[0]; return n ? stop(n.miss, { near: [...new Set(near.filter((z) => z.miss === n.miss).map((z) => z.f.t.id))], ...(n.place ? { at: n.place } : {}), ...(n.rivals?.length ? { rivals: n.rivals } : {}) }) : stop(found.length ? "no_such_doing_told" : "nothing_told"); };
  const doneWith = (h) => { for (const e of h.on) rests.add(e); return h; };

  if (!at) {
    const adverb = (h) => h.extra.some((a) => h.f.t.g.node.get(a.to).upos === "ADV" && a.karaka == null), clausal = (h) => h.extra.some((a) => ["ccomp", "xcomp"].includes(base(a.rel)));
    const yes = hits.filter((h) => h.pol === "affirm" && !adverb(h) && !clausal(h)), no = hits.filter((h) => h.pol === "deny" && !h.extra.length);
    if (yes.length && no.length) return stop("told_both_ways", { near: [...yes, ...no].flatMap(usedOf) });
    if (hits.some((h) => h.pol === "affirm") && no.length) return stop("told_both_ways", { near: hits.flatMap(usedOf) }); if (yes.length && hits.some((h) => h.pol === "deny")) return stop("told_both_ways", { near: hits.flatMap(usedOf) });
    const h = yes[0] ?? no[0]; if (!h) return hits.length ? stop("told_with_more_on_it", { near: hits.flatMap(usedOf) }) : nearest(); doneWith(h);
    // the two answers are the candidates: that it is so rests on the tellings that say so, that it is not on those that deny it. Where neither weighs anything the answer is drawn between the two
    const chance = weigh ? draw([{ verdict: "follows", on: yes }, { verdict: "denied", on: no }], (c) => weighs(c.on.map((x) => x.f.t))) : null; if (chance?.weightless) return { verdict: chance.pick.verdict, ...rowsAsked, used: usedOf(h), rests: [...rests], weightless: true, drawn: ["follows", "denied"] };
    return { verdict: yes.length ? "follows" : "denied", ...rowsAsked, used: usedOf(h), rests: [...rests] };
  }
  const want = hits.filter((h) => h.pol === polarity && h.binds.length); if (!want.length) return hits.length ? stop("told_the_other_way", { near: hits.flatMap(usedOf) }) : nearest();
  const fillers = []; let open = null;
  // A BEING IS KNOWN BY ITS PLACE, not only by its word class: an adjective with a determiner of its own that stands where a thing named stands (nsubj, obj, iobj) is one ("the rich bought it"; "the key",
  // where the reader took the word for an adjective).
  const standsAsOne = (b) => one(b.y).upos === "ADJ" && ["nsubj", "obj", "iobj"].includes(base(b.a.rel)) && b.y.g.marks(b.y.k).some((m) => base(m.rel) === "det");
  // AN ADVERB TOLD AND NOT ASKED, that nobody here has weighed, may take back what the doing says ("almost caught") or only colour it ("quickly caught"). A yes stops at it (above). Where a place is asked, the
  // answer is then the telling as it was told and no bare name, so it claims no more than was said. No word is named here.
  const coloured = (h) => h.extra.some((a) => h.f.t.g.node.get(a.to).upos === "ADV" && a.karaka == null), asTold = (h) => h.f.t.words([...h.f.t.g.under(h.f.k)]);
  for (const h of want) for (const b of h.binds) {
    if (b.number) { fillers.push({ h, number: true, value: lo(one(b.y).lemma), words: b.y.t.words([b.y.k]), thing: b.thing }); continue; }
    const n = one(b.y), role = b.a.karaka ?? null;
    if (["kāla", "adhikaraṇa", "hetu", "prayojana"].includes(role) && at.upos === "ADV") { // when, where, why: every such place of that one doing together
      const all = h.f.t.g.kids(h.f.k).filter((a) => a.karaka === role && (isDoing(h.f.t.g, a) ? role !== "adhikaraṇa" && (role !== "kāla" || finite(h.f.t.g, a.to)) : NOMINAL.has(h.f.t.g.node.get(a.to).upos) && h.f.t.g.node.get(a.to).upos !== "PRON" && (role !== "kāla" || h.f.t.g.node.get(a.to).upos === "NUM" /* a number carries no sort for the reader to reach the label by ("at nine", "in 1990"): where it named the place a time, that stands. Until 2027-01-01 "The shop opens at nine. When does the shop open?" stayed open */ || /time/.test(String(a.karakaVia))))); // regex-ok: how the reader says it reached the label (karakaVia), not language
      if (!all.length) { open ??= stop("the_place_is_not_known_for_one", { near: usedOf(h) }); continue; }
      fillers.push({ h, who: all.map((a) => lo(h.f.t.g.node.get(a.to).lemma)).join(", "), words: all.map((a) => h.f.t.words([...spanOf(h.f.t.g, a.to, role)], isDoing(h.f.t.g, a) && role === "hetu" ? "mark" : null)).join(", ") }); continue; }
    if (!NOMINAL.has(n.upos) && !standsAsOne(b)) { open ??= stop("not_a_being", { near: usedOf(h) }); continue; }
    const s = stands(b.y); if (!s) { open ??= stop("whom_is_open", { near: usedOf(h), rivals: belief(b.y, b.y.k)?.body.possible?.map((c) => c.word) ?? [] }); continue; } if (s.asker) { open ??= stop("the_asker_fills_it", { near: usedOf(h) }); continue; }
    const kin = [s.x, ...joined(s.x, 0).map((c) => c.x)], named = kin.find((z) => one(z).upos === "PROPN"), say = (z) => { const keep = new Set([z.k]); for (const a of z.g.kids(z.k)) if (!["acl", "appos", "parataxis", "conj"].includes(base(a.rel)) || (base(a.rel) === "conj" && !isDoing(z.g, a))) z.g.under(a.to, keep); return z.t.words([...keep], "case"); };
    fillers.push({ h, x: s.x, on: s.on, who: lo(one(named ?? s.x).lemma), words: named && named !== s.x ? `${say(named)}, ${say(s.x)}` : say(s.x) }); }
  if (!fillers.length) return open ?? nearest();
  const first0 = fillers[0]; { const first = first0; if (fillers.some((f) => (first.number ? f.value !== first.value : first.x && f.x ? !isOne(first.x, f.x) && !isOne(f.x, first.x) : f.words !== first.words))) return stop(first.number ? "two_numbers_told_of" : "several_fill_it", { near: want.flatMap(usedOf), rivals: [...new Set(fillers.map((f) => f.words))] }); }
  if (open) return open;
  // every filler found is a candidate, resting on the telling it was found in. Where none weighs anything the one taken is drawn among them, and not the first
  const chance = weigh ? draw(fillers, (f) => weighs([f.h.f.t])) : null, first = chance?.weightless ? chance.pick : first0, less = chance?.weightless ? { weightless: true, drawn: [...new Set(fillers.map((f) => f.words))] } : {};
  doneWith(first.h); for (const e of first.on ?? []) rests.add(e); const used = [...new Set(fillers.flatMap((f) => usedOf(f.h)))];
  const own = [...new Set(first.h.own.map(roleOf))]; if (own.length) rowsAsked.askers_own = own;
  if (coloured(first.h)) { rowsAsked.asked = rowsAsked.place; rowsAsked.place = "said"; first.words = asTold(first.h); }
  if (first.number) return { verdict: "count", ...rowsAsked, value: first.words, thing: first.thing, used, rests: [...rests], ...less };
  return { verdict: "filled", ...rowsAsked, fillers: [{ who: first.who, words: first.words, rests: used }], used, rests: [...rests], ...less };
}

/** toldFrom(clauses, byId) → what one asker told, as openPlace takes it: one for each main clause (`clauses`: every clause that stands of theirs, embedded ones too), in the order they were told */
export function toldFrom(clauses, byId) {
  const of = new Map(), headOf = (m) => m?.arcs?.find((a) => a.from == null)?.to ?? null, out = [];
  for (const c of clauses) { const k = `${c.body.observation}:${c.body.record}`; (of.get(k) ?? of.set(k, []).get(k)).push(c); }
  for (const list of of.values()) { const c0 = list[0], rec = byId.get(c0.body.observation)?.body.records?.[c0.body.record], meaning = rec?.taken?.meaning ?? rec?.meaning; if (!meaning) continue; // the whole sentence: a clause by itself does not say what it hangs on
    const idOf = new Map(Object.entries(rec.surface.keyOfId).map(([id, key]) => [key, Number(id)])), rows = new Map(rec.surface.lines.map((l) => l.split("\t")).map((r) => [Number(r[0]), r[1]])), all = new Map(list.map((c) => [headOf(c.body.meaning), { id: c.id, polarity: c.body.polarity, asserted: c.body.asserted, main: (["root", "conj"].includes(c.body.relation) || (c.body.relation === "ccomp" && c.body.asserted === true)) && !(c.body.gaps ?? []).some((g) => g.gap === "embedded") }]));
    const form = (key) => lo(rows.get(idOf.get(key))), words = (keys, without = null) => { const keep = new Set(keys); for (const x of meaning.markers ?? []) if (keep.has(x.attachedTo) && base(x.rel) !== without && x.upos !== "PUNCT") keep.add(x.key); return [...keep].map((k) => idOf.get(k)).filter((i) => i != null && meaning.nodes.concat(meaning.markers ?? []).find((n) => idOf.get(n.key) === i)?.upos !== "PUNCT").sort((a, b) => a - b).map((i) => rows.get(i)).join(" "); };
    for (const c of list) { const key = headOf(c.body.meaning), x = all.get(key); if (!x.main) continue; out.push({ id: c.id, observation: c.body.observation, record: c.body.record, key, meaning, main: true, asserted: c.body.asserted, hedge: (c.body.gaps ?? []).some((g) => g.gap === "not_asserted" && g.hedge), all, form, words }); } }
  return out;
}
