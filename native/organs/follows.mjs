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
// No word is reasoned over (nameless.mjs): every content word is a nameless mark before anything is laid out, and the words come back only on what is written. DECLARED: two mentions are one kind, or one being, by a tie, and what the tie
// rests on is written with the answer (`ties`): the same dictionary form in one language, a name in any, or across languages the dictionary's first meaning. Who a pronoun is, is not settled here: it is Penelope's belief (whom_in_talk on the log), and the one she takes it for is reasoned over, named, and rested on. Premises are only what
//   the asker said on this log. Tense is not weighed. NOT DONE: sayings of two beings ("taller than"), counting quantifiers, the other reasoning organs
//   reasoning-flow.js names (causes, chances, obligations, counting quantifiers): each needs its own formalising step like this one.
// A PLAINER SAYING. Who sold the corn at the market sold the corn: a circumstance (an `obl` or `nmod` that is neither doer nor what is acted on) may be left out and what is
//   left is still so. parthood.mjs states the rule; here it is a line of the proof, "if (the whole) then (the plainer)", so a denial goes the other way by itself (who
//   did not sell the corn did not sell it at the market). Not where leaving it out claims more: under a total, a denial, a comparison, a superlative or an ordinal
//   ("every apple in the bowl", "the tallest man in the village"), nor what completes an adjective ("full of water"), nor under a modal. TYPED GAPS: a describing word
//   is never left out (a fake coin is no coin), and a circumstance that undoes the saying ("in a dream") is not known for one. Whether what one asker told can all be
//   true together (`told_together`) is still looked at without these lines.
// DEFAULTS (N3, default-logic.js). A saying of a kind with no "every" ("birds fly", "a bird flies"), or one with a sentence adverb the cue table gives the
//   sense `default` ("usually") or `default_negative` ("rarely": the rule is of the denial), is said AS A RULE. While everything told can hold together it
//   is reasoned with as if it had no exception, and the answer says it rests on a rule. When what was told cannot all hold, the sayings become a skeptical
//   inheritance network and the more specific rule wins (Tweety the penguin does not fly); where neither is more specific, nothing follows.
// MODALS (M1, M2). A helping verb the cue table reads as a modal ("may", "must", "should", "will") makes another claim than the bare one: "Tom may leave"
//   does not say that Tom leaves. Only a word with the one sense `possibility` licenses a step: what is so can be so. The others wait for their organs.
// BECAUSE. A clause hung by a connective whose one sense is `cause` says both are so; the reason is kept on the form and nothing more is drawn from it.
// HOW MANY (Q1 over what was told). quantityOf reads a count told of someone ("Tom has 3 apples") and a count asked ("how many apples do Tom and Mary
//   have?"); the answer is the told number, or an engine's sum of each one's, said to be read that way. A told saying that may have changed a count
//   (another verb, more to it) stops the answer, and is named.
// PUZZLES (X2 by search). "Who ...?" asks which one fills the place of the one it is said of: every one named is tried, and the answer is each of whom it
//   follows, with what it rests on. Several it is said of, joined by "or" or "and" (the cue table's coordinators), are one of them at least, or each.
//   A comparative (Degree=Cmp) with the one it is compared to is a tie in an order; what an order is (it carries over; no two are each more than the other)
//   is written out for the beings named, up to MAX_ORDERED. A superlative (Degree=Sup) is the one more than every other named.
//   IN TIME (2026-12-30): "Dan finished before Eve" is the same kind of tie, in the order of that doing, and "after" is it turned round, not an order of its own; the one who did it "first" is before every other the order
//   was told of, "last" after every other. Which way a word goes is the reader's to say: it marks the order on the reading (`time_order`, between nodes), and no word of order is known here. What is drawn is the order and no more:
//   that Eve finished is not drawn. NOT DONE: two different doings ("ate before Eve slept"), a time in place of a doer ("before noon"), "did Dan finish first".
//   NOT DONE: what a speaker's saying shows about the speaker (knights and knaves), counting ("exactly one"), places other than the one it is said of
//   (one such place IS done: what a thing named was plainly said to be, "My name is Sam. What is my name?", from that very saying and no rule).
// SUMS INSIDE REASONING (Q1 within X2). A clause said of a number, wherever it stands in what was told (alone, or as the condition or the outcome of an
//   "if"), is handed to the engines as a yes-or-no sum (reckon.mjs). What they settle joins the premises, and an answer that rests on it names the
//   expression, the value and the engine (`computed`). One no engine works is left unread and named; it is never taken as true or false.
//   DECLARED: in that network a saying with "every" is a link like any other (the network has no strict links).
// TELLINGS THAT CANNOT ALL BE TRUE (none of them said as a rule). Everything could be proved from them, so nothing is. But they stop only a question whose answer RESTS on
//   them: each of the fewest that cannot all hold is left out in turn, and when, some way round, the answer is not the one the other tellings give, the question rests on
//   them and is not answered (`unanswered`, verdict `clash`, with the tellings and `bears`). Any other question is answered from the tellings outside them, as if they had
//   not been said, and they are named beside the answer (`apart`). That they cannot all be true is written when it is first told, with no question needed (`told_together`,
//   the newest for an asker stands; looked at again only when what they told has changed). Which of them to give up is not janus's to choose: a teller may take one back
//   (the log's `retract`), and whether a later saying does that is a belief of whoever holds beliefs.
//   DECLARED: the fewest are found one set after another, each left out before the next is looked for; two sets that share a telling are found as one and then the other
//   only as far as the search over what is left shows them.
// NO WORD THAT CHANGES WHAT IS SAID IS LEFT OUT OF THE FORM (2026-12-25). What is said keeps, on every word under it, the marks that are more than agreement: the case word ("on",
//   "under", "before"), the joining word of a clause folded in ("that", "whether", "unless", whatever class or relation the reader gave it), "and" or "or", a denial, a helping
//   verb, "every", "this". They had been dropped, so "Omar slept on the table" answered "Did Omar sleep under the table?" with yes. A core role's own case word says only the role and is
//   left out, as in the claim's key (clauses.mjs), and so is the article.
// EACH ANSWER IS WORKED TWICE. The kinds of question and their two methods are reasoning-library.js's. A deduction is proved by resolution and then looked for in every valuation of
//   what the proof rests on (many-valued.js); when they differ nothing is answered (`methods_disagree`). `methods` on the entry names both.
import { proves, findProof, resolve, cnf } from "./proof-search.js";
import { inherits } from "./default-logic.js";
import { reckon, valueOf } from "./reckon.mjs";
import { currentClauses, isSupport, writeFollowsOn } from "./clauses.mjs";
import { asksNow, idiom, written } from "./clock.mjs";
import { openPlace, toldFrom, kindAsked, whereAsked } from "./open-place.mjs";
import { withoutTheCause, whereTheyDiffer, testAsked } from "./told-causes.mjs";
import { agree } from "./reasoning-library.js";
import { worded } from "./aliases.mjs";
import { nameless } from "./nameless.mjs";
import { kindPath } from "./told-kinds.mjs";
import { createHash } from "node:crypto";
import { draw, weightOf, weightOfTelling, sealOf } from "./weight.mjs";

const base = (r) => String(r ?? "").split(":")[0], lo = (s) => String(s ?? "").toLowerCase(), feat = (x, n) => x?.feats?.find((f) => f.name === n)?.value ?? null;
export const KINDS = Object.freeze({ inference: "SYN·Figure", unanswered: "NUL·Figure", told_together: "EVA·Figure", "janus.ground": "SIG·Ground" });
const NOMINAL = ["NOUN", "PROPN", "PRON"], NAMELESS = "▢", SUM = "the numbers", ROLE_SAYS_IT = new Set(["kartṛ", "karman", "sampradāna"]);
/** WHEN IT IS SAID TO BE SO, from the grammar's Tense on what is said and on the helping verbs on it: "past: ", "fut: ", or nothing (present, or a language that marks none:
 *  there the two cannot be told apart). In a passive the participle's own tense is not the clause's ("is married"), so the helpers' is read where they have one. A past or a future
 *  saying is another claim than a present one, and so is being of a kind then. A helping verb of the clause is read where the reader hung it, on what is said or on the one it is said of:
 *  in "Was Lena a nurse?" it hangs "was" on Lena (a fault of the reading, the reader's to mend). NOT DONE: that what is so of every time holds then too ("all men are mortal" says nothing of one who was a man). */
export function whenOf(m, k) { const n = m.nodes.find((x) => x.key === k), of = new Set([k, ...m.arcs.filter((a) => a.from === k && (a.karaka === "kartṛ" || base(a.rel) === "nsubj")).map((a) => a.to)]), on = (m.markers ?? []).filter((x) => of.has(x.attachedTo)), helpers = on.filter((x) => ["aux", "cop"].includes(base(x.rel))), passive = feat(n, "Voice") === "Pass" || on.some((x) => x.rel === "aux:pass");
  const T = (passive && helpers.some((x) => feat(x, "Tense")) ? helpers : [n, ...helpers]).map((x) => feat(x, "Tense")); return T.some((t) => ["Past", "Imp", "Pqp"].includes(t)) ? "past: " : T.includes("Fut") ? "fut: " : ""; }
const timed = (t) => (t ? { time: t } : {});

const DONE_TO = new Set(["obj", "iobj"]); // what a doing is done to or for: with the one it is said of, the places whose determiner of none denies the clause (clauses.mjs CORE_ARGUMENT)
export const MAX_CUTS = 6; // declared bound: every way of leaving out this many is tried; a saying with more is only itself
/** formOf(meaning, { cues, polarity, order }) → `order`: the reading's own marks of which came first (`time_order` on its record), or none. → { form, less } | { gap }. less: [[pred, a plainer pred that is so whenever it is]], when there are any. form: { one, pred, deny } | { every | some: kind, pred, deny } | { when: form, then: form, unless } */
export function formOf(m, { cues = null, polarity = null, order: order_ = null } = {}) {
  // a word that only makes it a question ("est-ce que", "czy") is no part of what is said: with it left on, nothing told could be the same saying
  const whether = whetherWords(m); if (whether.size && whether.size < m.nodes.length) m = { ...m, nodes: m.nodes.filter((n) => !whether.has(n.key)), arcs: m.arcs.filter((a) => !whether.has(a.to)), markers: (m.markers ?? []).filter((x) => !whether.has(x.attachedTo)) };
  const node = new Map(m.nodes.map((n) => [n.key, n])), marks = (k) => (m.markers ?? []).filter((x) => x.attachedTo === k);
  // what singles a thing out: the article, or the pointing word itself ("this box" is not taken to be "that box")
  const the = (k) => { const on = marks(k), dem = on.find((x) => base(x.rel) === "det" && feat(x, "PronType") === "Dem"); return dem ? `${lo(dem.lemma)} ` : on.some((x) => feat(x, "Definite") === "Def" || feat(x, "PronType") === "Dem") ? "the " : ""; };
  // what stands on a word of what is said and is more than agreement, written before it: see NO WORD THAT CHANGES WHAT IS SAID
  // `carried`: this thing is what the doing is done to or for, and its determiner of none ("has NO right") is the saying's denial, counted where the denial is counted (denied(); clauses.mjs counts it the same): it is no
  // part of the thing's name. Until 2027-01-01 it stood in the name, and "Ann has no car" was never set against "Ann has a car".
  const said = (k, role = null, carried = false) => { const n = node.get(k), kept = marks(k).filter((x) => { const b = base(x.rel); return x.upos !== "PUNCT" && b !== "cop" && b !== "punct" && !(b === "case" && ROLE_SAYS_IT.has(role)) && !(b === "det" && (feat(x, "Definite") || feat(x, "PronType") === "Art" || (carried && feat(x, "PronType") === "Neg"))); }).map((x) => lo(x.lemma)).sort(), kase = !kept.length && !ROLE_SAYS_IT.has(role) ? feat(n, "Case") : null;
    return [...(feat(n, "Polarity") === "Neg" ? ["¬"] : []), ...(kase && kase !== "Nom" ? [`[${kase}]`] : []), ...kept].map((w) => `${w} `).join(""); };
  const head = m.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && node.has(a.from)))?.key;
  if (!head) return { gap: "no_head" };
  // a clause with an asking word in it ("who", "what", "why") asks what fills a place; whether a claim follows is another question, and not this organ's
  // a clause with an asking word in it asks what fills a place. When the place is the one it is said of ("who is mortal?"), each one named is tried (follows);
  // any other place ("what did he take?", "why") is not this organ's yet
  const asking = [...m.nodes, ...(m.markers ?? [])].filter((x) => asksBy(x)), headSubj = m.arcs.find((a) => a.from === head && (a.karaka === "kartṛ" || base(a.rel) === "nsubj"));
  if (whereAsked(m)) return { gap: "asks_what_fills_a_place" }; // "where is the money?": only what was told as a place answers it, and that is open-place.mjs's to lay
  const afterKind = kindAsked(m); // "what is a goat?" asks after the kind (open-place.mjs)
  // the asking word is itself what is said, by the copula, of a thing named ("what is Biscuit?" read with the asking word as head): the same question as "what is my name?"
  // in the reader's other parse. It asks what was said of that thing.
  if (asking.length === 1 && asking[0].key === head && headSubj && !m.arcs.some((a) => a.from === head && a !== headSubj && node.get(a.to).upos !== "PUNCT") && [...marks(head), ...m.arcs.filter((a) => a.from === head).map((a) => ({ rel: a.rel }))].some((x) => base(x.rel) === "cop")) {
    const sn = node.get(headSubj.to), kids = (k) => m.arcs.filter((a) => a.from === k).map((a) => `${a.karaka ?? base(a.rel)}:${said(a.to, a.karaka)}${kids2(a.to)}`).sort(), kids2 = (k) => lo(node.get(k).lemma) + (kids(k).length ? `(${kids(k).join(",")})` : "");
    if (["NOUN", "PROPN"].includes(sn.upos) || (sn.upos === "PRON" && feat(sn, "Person") === "1" && feat(sn, "PronType") === "Prs")) return { form: { who: true, pred: null, deny: polarity === "deny", ofOne: sn.upos !== "NOUN" ? lo(sn.lemma) : the(headSubj.to) + kids2(headSubj.to), saidOnly: true, ...(afterKind === headSubj.to ? { ofKind: kids2(headSubj.to) } : {}), ...timed(whenOf(m, head)) } };
  }
  // the asking word hangs on a thing named, as when or where or how it is ("when is my birthday?": an asking adverb, the copula, and nothing else said): it asks what was
  // said of that very thing, like the two above. DECLARED: whether what was said of it is a time or a place is not checked; the asker's own words are given back.
  if (asking.length === 1 && asking[0].upos === "ADV" && !headSubj && ["NOUN", "PROPN"].includes(node.get(head).upos) && m.arcs.some((a) => a.from === head && a.to === asking[0].key) && marks(head).some((x) => base(x.rel) === "cop" || x.upos === "AUX")) {
    const kidsW = (k) => m.arcs.filter((a) => a.from === k && a.to !== asking[0].key && node.get(a.to).upos !== "PUNCT").map((a) => `${a.karaka ?? base(a.rel)}:${said(a.to, a.karaka)}${termW(a.to)}`).sort(), termW = (k) => lo(node.get(k).lemma) + (kidsW(k).length ? `(${kidsW(k).join(",")})` : ""), hn = node.get(head);
    return { form: { who: true, pred: null, deny: polarity === "deny", ofOne: hn.upos === "PROPN" ? lo(hn.lemma) : the(head) + termW(head), saidOnly: true, ...timed(whenOf(m, head)) } };
  }
  if (asking.length && !(asking.length === 1 && headSubj && asking[0].key === headSubj.to && !m.arcs.some((a) => a.from === headSubj.to))) return { gap: "asks_what_fills_a_place" };
  const neg = (x) => feat(x, "Polarity") === "Neg", negKids = (k) => m.arcs.filter((a) => a.from === k && neg(node.get(a.to)) && !m.arcs.some((b) => b.from === a.to));
  const term = (k, skip = [], top = true) => { const kids = m.arcs.filter((a) => a.from === k && !skip.includes(a) && !(top && negKids(k).includes(a)) && node.get(a.to).upos !== "PUNCT").map((a) => `${a.karaka ?? base(a.rel)}:${said(a.to, a.karaka, top && DONE_TO.has(base(a.rel)))}${term(a.to, skip, false)}`).sort(); return lo(node.get(k).lemma) + (kids.length ? `(${kids.join(",")})` : ""); };
  // PLAINER SAYINGS (see the head of this file): the same with one or more of its circumstances left out. `pre` is what stands before the saying in the claim (when it is so, a word on its head)
  let of = null; const less = [], measured = (x) => [node.get(x), ...marks(x), ...m.arcs.filter((a) => a.from === x).map((a) => node.get(a.to))].some((y) => ["Tot", "Neg"].includes(feat(y, "PronType")) || ["Cmp", "Sup"].includes(feat(y, "Degree")) || feat(y, "NumType") === "Ord" || feat(y, "Polarity") === "Neg");
  const cuts = (k, skip, top = true) => m.arcs.filter((a) => a.from === k && !skip.includes(a)).flatMap((a) => { const held = top ? ["Cmp", "Sup"].includes(feat(node.get(k), "Degree")) : measured(k); if (held) return []; const n = node.get(a.to);
    return [...(["obl", "nmod"].includes(base(a.rel)) && !["kartṛ", "karman"].includes(a.karaka) && ["VERB", "NOUN"].includes(node.get(k).upos) && NOMINAL.includes(n.upos) && !measured(a.to) ? [a] : []), ...(NOMINAL.includes(n.upos) ? cuts(a.to, skip, false) : [])]; }); // never inside a clause hung on this one: who refused to sell at the market may sell
  /** whenAmong(k, skip) → { way: "earlier" | "later", to, arc, words } | { way: "first" | "last", arc, words } | { gap } | null: the order the reading marks on a doing (`time_order`), and the one it ties the doer to */
  const whenAmong = (k, skip) => { const found = (order_ ?? []).flatMap((x) => { const arc = x.doing === k ? m.arcs.find((a) => a.from === k && a.to === x.at && !skip.includes(a)) : null; const beside = arc && x.than && x.than !== x.at ? m.arcs.find((a) => a.from === k && a.to === x.than && !skip.includes(a)) : null; /* the one it is tied to, hung on the doing itself ("depois de Oscar" as some readings give it): part of the order, and no other place of the doing */ return arc && node.has(x.at) && (!x.than || node.has(x.than)) ? [{ way: x.way, arc, arcs: [arc, ...(beside ? [beside] : []), ...m.arcs.filter((a) => a.from === k && a !== arc && a !== beside && !skip.includes(a) && (x.words ?? []).includes(a.to))] /* and whatever else hangs on the doing that the reader names as saying only the order ("het" of "het eerst") */, words: x.words ?? [], ...(x.than ? { to: x.than } : {}) }] : []; }), both = found.find((x) => !x.way);
    return both ? { gap: "which_came_first_is_not_told", word: lo(node.get(both.arc.to).lemma) } : found.length === 1 ? found[0] : null; };
  const saying = (k, skip, pre = "") => { const p = term(k, skip), c = cuts(k, skip); if (c.length <= MAX_CUTS) for (let b = 1; b < 1 << c.length; b++) { const q = term(k, [...skip, ...c.filter((_, i) => b & (1 << i))]); if (q !== p && !less.some((x) => x[0] === pre + p && x[1] === pre + q)) less.push([pre + p, pre + q]); } return p; };
  const noneOn = (x) => marks(x).some((y) => base(y.rel) === "det" && feat(y, "PronType") === "Neg");
  const denied = (k, subj) => (marks(k).filter(neg).length + negKids(k).length + (subj && marks(subj).some((x) => feat(x, "PronType") === "Neg") ? 1 : 0) + m.arcs.filter((a) => a.from === k && a.to !== subj && DONE_TO.has(base(a.rel)) && noneOn(a.to)).length) % 2 === 1;
  const at = (k) => {
    const out = m.arcs.filter((a) => a.from === k), s = out.find((a) => a.karaka === "kartṛ") ?? out.find((a) => base(a.rel) === "nsubj");
    const hung = out.filter((a) => base(a.rel) === "advcl"), subjects = out.filter((a) => base(a.rel) === "nsubj");
    const also = subjects.flatMap((a) => m.arcs.filter((b) => b.from === a.to && base(b.rel) === "conj"));
    const t = whenOf(m, k); // when what is said of this clause's one is said to be so
    const nameOf = (x) => { const n = node.get(x); return n.upos === "PROPN" || n.upos === "PRON" ? lo(n.lemma) : the(x) + term(x); };
    // a sentence adverb the cue table gives the sense `default` ("usually") is not part of what is said: it says the saying holds as a rule
    const asRule = out.filter((a) => node.get(a.to).upos === "ADV" && (cues?.adverbs?.get(lo(node.get(a.to).lemma)) ?? []).some((x) => x === "default" || x === "default_negative"));
    const ruleDenies = asRule.filter((a) => cues.adverbs.get(lo(node.get(a.to).lemma)).includes("default_negative")).length % 2 === 1;
    // a helping verb the cue table reads as a modal ("may", "must", "will") says how the saying holds, not that it does: what is said under it is another
    // claim than the bare one. Only where the table gives the word one sense, possibility, is anything drawn: what is so, can be so (follows).
    const modal = marks(k).filter((x) => base(x.rel) === "aux" && cues?.modals?.has(lo(x.lemma))).map((x) => lo(x.lemma)).sort(), under0 = modal.length ? `${modal.join("+")}: ` : "";
    const under = (x, acc = new Set()) => { acc.add(x); for (const a of m.arcs) if (a.from === x && !acc.has(a.to)) under(a.to, acc); return acc; };
    let body;
    // WHAT A THING IS SAID TO BE. Where what is said is itself a thing named, joined by the copula ("what is my name?"), the asking word may stand for what is said of
    // that thing and not for the one it is said of: the grammar does not settle which. Both readings are kept; the second is tried only when the first fills nothing (follows).
    const nominal = (x) => (["NOUN", "PROPN"].includes(node.get(x).upos) || (node.get(x).upos === "PRON" && feat(node.get(x), "Person") === "1" && feat(node.get(x), "PronType") === "Prs")) && (marks(x).some((y) => base(y.rel) === "cop") || m.arcs.some((a) => a.from === x && base(a.rel) === "cop"));
    // a clause said of a NUMBER ("97 is prime", "17 times 3 is more than 50") is a sum: whether it holds is for the engines (reckon.mjs), wherever in the reasoning it stands
    const ofNumber = !s ? [...under(k)].some((x) => !hung.some((h) => under(h.to).has(x)) && node.get(x).upos === "NUM") : node.get(s.to).upos === "NUM";
    if (ofNumber) body = { calc: [...under(k)].filter((x) => !hung.some((h) => under(h.to).has(x))), pred: term(k, hung), deny: denied(k, null) };
    else if (!s) return { gap: "nothing_it_is_said_of", at: lo(node.get(k).lemma) };
    if (!body) {
    const sn = node.get(s.to), det = marks(s.to).filter((x) => base(x.rel) === "det"), pt = det.map((x) => feat(x, "PronType")), headSays = marks(k).filter((x) => base(x.rel) === "case" || (k === head && base(x.rel) === "mark")).map((x) => `${lo(x.lemma)} `).sort().join(""), bare = headSays + saying(k, [s, ...hung, ...asRule], t + headSays), pred = t + bare, deny = denied(k, s.to), kind = term(s.to), when = whenAmong(k, [s, ...hung, ...asRule]); if (when?.gap) return when;
    // MORE and MOST (the grammar's Degree): "older than Bob" is a tie between two, in an order; "the oldest" is the one before every other in it
    const deg = feat(node.get(k), "Degree"), thanArc = deg === "Cmp" ? out.find((a) => a !== s && !hung.includes(a) && ["PROPN", "NOUN", "PRON"].includes(node.get(a.to).upos)) : null;
    const order = thanArc ? { order: t + lo(node.get(k).lemma), than: nameOf(thanArc.to) } : deg === "Sup" ? { order: t + lo(node.get(k).lemma), most: true }
      : when ? { order: `${t}when: ${term(k, [s, ...hung, ...asRule, ...when.arcs])}`, ...(when.to ? { than: nameOf(when.to), ...(when.way === "later" ? { turned: true } : {}) } : when.way === "first" ? { most: true } : { most: true, turned: true }), did: t + headSays + term(k, [s, ...hung, ...asRule, ...when.arcs]), byOrder: when.words } : null; // did: the doing itself, which was said too; byOrder: the words the order was read from
    // an asking pronoun, or a relative one with no clause above it to hang from (the reader gives "who" either way), in the place of the one it is said of
    if (sn.upos === "PRON" && (asksBy(sn) || (feat(sn, "PronType") === "Rel" && k === head))) body = { who: true, pred, deny, ...order, ...(nominal(k) && !order ? { ofOne: the(k) + bare, ...(afterKind === k ? { ofKind: bare } : {}) } : {}) };
    else if (sn.upos === "PRON" && feat(sn, "PronType") === "Rel") return { gap: "asks_what_fills_a_place" };
    // ONE THING WITH NOTHING ON IT THAT SAYS WHICH, in an order (2027-01-01): "Greta cantou depois de Ines" where the reader took Greta for the thing of that name ("greta", a crack), "Hector sang before Alba" with "hector" a thing. Whether
    // such a word is a name cannot be told from the sentence (the reader's own rule for it made names of "Kitchen puts out good food" and "Seleção afasta os torcedores", and of no name, on 366 dev sentences), and here it need not be:
    // whichever it is, it is one, and the same word said again is the same one. Only a single thing with no word hung on it; a kind ("dogs", "every dog") stays a kind.
    else if (order && (sn.upos === "PROPN" || marks(s.to).some((x) => feat(x, "Definite") === "Def") || (sn.upos === "NOUN" && feat(sn, "Number") === "Sing" && !marks(s.to).length && !m.arcs.some((a) => a.from === s.to)))) body = { one: nameOf(s.to), pred, deny, ...order };
    else if (subjects.length > 1 || also.length) {
      // several it is said of, joined by a word the cue table reads: "or" → one of them at least; "and" → each of them. The reader may hang the second on the first
      // ("Ann or Bob": Bob joined to Ann) instead of on what is said; either way it is one more that it is said of, never dropped.
      if (also.length && [...subjects, ...also].some((a) => !["PROPN", "PRON"].includes(node.get(a.to).upos))) return { gap: "several_it_is_said_of_not_named" };
      subjects.push(...also);
      const cc = [...marks(k), ...subjects.flatMap((a) => marks(a.to))].filter((x) => base(x.rel) === "cc").map((x) => cues?.coordinators?.get(lo(x.lemma)) ?? []).find((x) => x.length === 1)?.[0];
      if (cc !== "disjunction" && cc !== "conjunction") return { gap: "joined_by_a_word_not_read" };
      const p2 = t + saying(k, [...subjects, ...hung, ...asRule], t); body = { [cc === "disjunction" ? "any" : "all"]: subjects.map((a) => ({ one: nameOf(a.to), pred: p2, deny })) };
    }
    if (body) { /* settled above */ }
    else if (sn.upos === "PROPN" || sn.upos === "PRON") body = { one: lo(sn.lemma), pred, deny };
    else if (pt.includes("Tot") || pt.includes("Neg")) body = { every: t + kind, pred, deny };
    else if (pt.includes("Ind")) body = { some: t + kind, pred, deny };
    else if (det.some((x) => feat(x, "Definite") === "Def" || feat(x, "PronType") === "Dem")) body = { one: the(s.to) + kind, pred, deny };
    // A KIND IN A LANGUAGE THAT MARKS NO NUMBER (Chinese 狗, Japanese 犬): a common noun with nothing on it that singles one out, in a clause where no word carries Number at
    // all, is read as its kind, the same defeasible reading the bare plural gets where number is marked. Decided by the reader's features, never by the language's name.
    // A COUNTED DOER ("Two boys climbed the tower") is not a rule about every boy: so many of them did it, and what is drawn is that some did. Counting quantifiers are still not done: how many is not reasoned with
    // (met 2027-01-01: read as a rule, it named nobody who had climbed, and what nobody may do was not seen to be done).
    else if (!det.length && m.arcs.some((a) => a.from === s.to && base(a.rel) === "nummod" && node.get(a.to).upos === "NUM")) body = { some: t + kind, pred, deny };
    else if (det.some((x) => feat(x, "Definite") === "Ind") || feat(sn, "Number") === "Plur" || (sn.upos === "NOUN" && !det.length && ![...m.nodes, ...(m.markers ?? [])].some((x) => feat(x, "Number")))) body = { every: t + kind, pred, deny, generic: true };
    // a determiner the reader gives no feature (Chinese 每个) is not read, and not dropped: it stands in the name
    else body = { one: det.map((x) => `${lo(x.lemma)} `).sort().join("") + kind, pred, deny };
    // an order the claim made here cannot hold (the one it is said of is no name and no definite thing: a kind, or a name the reader took for another word) is not dropped: the saying is not read, and says so.
    // Dropped, "Clara slept before Marta" with Clara unread left "Emil slept after Marta" alone, and Marta was the first (2026-12-30)
    if (when && !body.order) return { gap: "an_order_said_of_no_one_named", word: lo(sn.lemma) };
    if (asRule.length && body.every) { body.generic = true; body.flip = ruleDenies; } else if (asRule.length) return { gap: "a_rule_said_of_one", word: lo(node.get(asRule[0].to).lemma) };
    // WHAT IS SAID, JOINED TO ANOTHER THING SAID OF THE SAME ONE ("a baker or a singer"): a joined word with no one of its own that it is said of. The joining word is read
    // by the cue table: "or" → one of them at least; "and" → each. Denied, "or" is neither (each denied); a denied "and" could be either one and is not read.
    const joined = out.filter((a) => base(a.rel) === "conj" && !m.arcs.some((b) => b.from === a.to && (b.karaka === "kartṛ" || base(b.rel) === "nsubj")));
    if (joined.length && (body.one || body.every) && !body.order) {
      const cc = [...marks(k), ...joined.flatMap((a) => marks(a.to))].filter((x) => base(x.rel) === "cc").map((x) => cues?.coordinators?.get(lo(x.lemma)) ?? []).find((x) => x.length === 1)?.[0];
      if (cc !== "disjunction" && cc !== "conjunction") return { gap: "joined_by_a_word_not_read" };
      if (deny && cc === "conjunction") return { gap: "a_denial_over_things_joined" };
      if (cc === "disjunction" && !deny && !body.one) return { gap: "one_or_another_said_of_a_kind" };
      const parts = [saying(k, [s, ...hung, ...asRule, ...joined], t), ...joined.map((a) => term(a.to))].map((pr) => ({ ...body, pred: t + pr }));
      body = { [cc === "disjunction" && !deny ? "any" : "all"]: parts, joined: "said" };
    }
    // the same, said of several ("Ann and Bob are each a knight or a knave"): the second thing said is never dropped, or "or" is heard as its first half and the answer is a plain yes (2026-12-29). "And" of each is each of
    // them both; "or" of each one apart is a shape the claims here cannot hold, and says so.
    else if (joined.length && (body.any || body.all) && !body.order) {
      const cc = [...marks(k), ...joined.flatMap((a) => marks(a.to))].filter((x) => base(x.rel) === "cc").map((x) => cues?.coordinators?.get(lo(x.lemma)) ?? []).find((x) => x.length === 1)?.[0];
      if (cc !== "conjunction" || deny || !body.all) return { gap: "several_things_said_of_several" };
      const first = term(k, [...subjects, ...hung, ...asRule, ...joined]); body = { all: body.all.flatMap((b) => [first, ...joined.map((a) => term(a.to))].map((pr) => ({ ...b, pred: t + pr }))), joined: "said" };
    }
    }
    if (t && !body.calc) body.time = t;
    if (modal.length) { for (const b of body.any ?? body.all ?? [body]) { if (b.calc || b.order) return { gap: "a_modal_on_a_sum_or_an_order", word: modal[0] }; b.bare = b.pred; b.pred = under0 + b.pred; b.can = modal.length === 1 && (cues.modals.get(modal[0]) ?? []).join() === "possibility"; } }
    // WHAT MUST BE (obligations: the organ this file named as not done; the owner, 2027-01-01: demands are first premises, and a thing done against one is found by the same search that finds
    // a contradiction). A saying under ONE helping verb the cue table gives the sense `obligation` ("must", "shall", "should"), or the sense `permission` where it is denied ("nobody may"),
    // said of every one or of no one (the grammar's PronType Tot or Neg, on the word or on its determiner), is a DEMAND ON EVERYONE. It says what must be, not what is: nothing is drawn from it
    // as if it were so, and it is never set against a telling as a contradiction. What it asks is kept beside the form (`demand`): the bare saying, and whether it is forbidden.
    // TYPED GAPS: "shall" and "must" have a second sense in the table (future, necessity) and are read as a demand here whenever they are said of every one; a demand on one named ("Tom must
    // leave") is not read; plain "everyone left" is still read as one called "everyone", as before.
    // WHO IT IS SAID OF, said beside the form (`of`), and the form is as it always was, so what is told in a talk is read as before: every one or no one (a word of all or of none, whatever class the reader gave
    // it, or a kind under such a determiner), a kind, or one thing; with what is said of them, each thing said by itself, and with no time and no helping word in it. Whoever holds a saying as a demand by where
    // it stands in a text (the first thing laid: first-laid.mjs, answer()) reads from this of whom it is asked and what is asked ("Everyone has the right to education": of each one, that they have it).
    // `open`: the one it is said of is a word that stands for another ("they") and nobody has said for whom.
    if (k === head && s && !body.any && !body.who && !body.order && !body.calc) { const parts = body.all ?? [body], b0 = parts[0], sn1 = node.get(s.to), own = feat(sn1, "PronType"), onIt = marks(s.to).filter((x) => base(x.rel) === "det").map((x) => feat(x, "PronType")), none = own === "Neg" || onIt.includes("Neg"), each1 = (own === "Tot" || own === "Neg") || (sn1.upos === "PRON" && (onIt.includes("Tot") || onIt.includes("Neg")));
      const bareOf = (x) => { const q = x.bare ?? x.pred; return t && q.startsWith(t) ? q.slice(t.length) : q; };
      if (parts.every((x) => x.pred && (x.one ?? x.every) !== undefined && (x.one ?? x.every) === (b0.one ?? b0.every))) of = { preds: parts.map(bareOf), none, ...(each1 ? { everyone: true } : b0.every ? { every: b0.every } : { one: b0.one, ...(sn1.upos === "PRON" && own !== "Tot" && own !== "Neg" ? { open: true } : {}) }), ...(modal.length ? { helped: modal[0] } : {}) }; }
    if (modal.length === 1 && s && !body.any && !body.who && !body.order && !body.calc) { const parts = body.all ?? [body], b0 = parts[0], senses = cues.modals.get(modal[0]) ?? [], sn1 = node.get(s.to), own = feat(sn1, "PronType"), onIt = marks(s.to).filter((x) => base(x.rel) === "det").map((x) => feat(x, "PronType")), everyone = sn1.upos === "PRON" && (own === "Tot" || own === "Neg" || onIt.includes("Tot") || onIt.includes("Neg")), ofAKind = !!b0.every && !b0.generic && (onIt.includes("Tot") || onIt.includes("Neg"));
      const forbids = (marks(k).filter(neg).length + negKids(k).length + (onIt.includes("Neg") ? 1 : 0) + (own === "Neg" && !neg(sn1) ? 1 : 0)) % 2 === 1, timeless = (p) => (t && p.startsWith(t) ? p.slice(t.length) : p) /* what must be has no time of its own: it is asked of a doing whenever that is told of */;
      // several things joined under one demand ("held in slavery or servitude", denied: neither) are each demanded; one "or" another that is NOT denied demands neither by itself, and is not read (body.any)
      // THINGS JOINED INSIDE WHAT IS FORBIDDEN ("held in slavery or servitude", "subjected to arbitrary arrest, detention or exile") are each forbidden: the saying is written out once for each of them, so
      // that who was held in slavery has done what the demand names. Only under a ban (of what must be done, one of several would do), and only where one place of the doing holds them. A describing word
      // before the first of them is read as said of each ("arbitrary … detention"). DECLARED: that reading; a second place with things joined is left as it was said.
      const joinsOf = (x) => m.arcs.filter((a) => a.from === x && base(a.rel) === "conj"), chain = (x, acc = []) => { for (const a of joinsOf(x)) { acc.push(a); chain(a.to, acc); } return acc; }, places = m.arcs.filter((a) => a.from === k && a !== s && !hung.includes(a) && !asRule.includes(a) && !negKids(k).includes(a) && node.get(a.to).upos !== "PUNCT"), held = places.filter((a) => joinsOf(a.to).length);
      // A thing joined to another that has no case word, determiner or describing word of its own is described as the one it is joined to ("arbitrary arrest, detention or exile": each arbitrary; "to cruel … treatment or
      // punishment": the punishment so described too, and never any punishment at all); one that has its own ("to torture or TO cruel treatment") is a phrase of its own and borrows nothing. Describing words that are
      // themselves joined ("inhuman or degrading") are each written out. Too many ways to write it out (more than the cuts follows() allows): it is not written out, and the saying stands as one.
      const each = forbids && parts.length === 1 && held.length === 1 ? (() => { const A = held[0], every1 = chain(A.to), joined = new Set(every1), members = [A.to, ...every1.map((a) => a.to)], own = (x) => m.arcs.filter((a) => a.from === x && !joined.has(a) && node.get(a.to).upos !== "PUNCT"), describing = (x) => own(x).filter((a) => base(a.rel) === "amod");
        const itself = (x) => marks(x).some((y) => ["case", "det"].includes(base(y.rel))) || describing(x).length > 0, lent = (x) => { const f = every1.find((a) => a.to === x)?.from ?? null; return f == null || itself(x) ? [] : [...describing(f), ...lent(f)]; };
        const show = (a) => `${a.karaka ?? base(a.rel)}:${said(a.to, a.karaka)}${term(a.to, every1, false)}`, ways = (a) => { const more = base(a.rel) === "amod" ? chain(a.to) : []; return more.length ? [a.to, ...more.map((c) => c.to)].map((x) => `${a.karaka ?? base(a.rel)}:${said(a.to, a.karaka)}${term(x, [...every1, ...more], false)}`) : [show(a)]; };
        const headSays1 = marks(k).filter((x) => base(x.rel) === "case" || (k === head && base(x.rel) === "mark")).map((x) => `${lo(x.lemma)} `).sort().join(""), rest = places.filter((a) => a !== A).map(show), out = [];
        for (const M of members) { const lists = [...own(M), ...lent(M)].map(ways); if (lists.reduce((n, l) => n * l.length, 1) > 1 << MAX_CUTS) return null; const asA = said(A.to, A.karaka) + lo(node.get(M).lemma); /* the case word of the first of them, before each */
          for (const kids of lists.reduce((acc, l) => acc.flatMap((w) => l.map((x) => [...w, x])), [[]])) out.push(headSays1 + lo(node.get(k).lemma) + `(${[...rest, `${A.karaka ?? base(A.rel)}:${asA}${kids.length ? `(${[...kids].sort().join(",")})` : ""}`].sort().join(",")})`); }
        return [...new Set(out)]; })() : null;
      if ((everyone || ofAKind) && parts.every((b) => b.bare && (b.one || b.every) === (b0.one || b0.every)) && (senses.includes("obligation") || (senses.includes("permission") && forbids))) body.demand = { preds: each ?? parts.map((b) => timeless(b.bare)), forbids, ...(everyone ? { everyone: true } : { every: b0.every }), by: modal[0] }; }
    for (const h of hung) {
      const mk = marks(h.to).find((x) => base(x.rel) === "mark"), senses = mk ? cues?.connectives?.get(lo(mk.lemma)) ?? null : null;
      if (!mk) return { gap: "hung_clause_unmarked" };
      if (!cues) return { gap: "no_reasoning_cues", word: lo(mk.lemma) };
      // "because": both are said to be so, and the one is given as the reason of the other (the reason is kept; nothing is drawn from it yet)
      if (senses?.length === 1 && senses[0] === "cause") { const why = at(h.to); if (why.gap) return why; body = { all: [body, why], because: true }; continue; }
      if (!senses || senses.length !== 1 || !["condition", "condition_negative"].includes(senses[0])) return { gap: "connective_not_a_condition", word: lo(mk.lemma), senses: senses ?? [] };
      const when = at(h.to); if (when.gap) return when;
      body = { when, then: body, unless: senses[0] === "condition_negative" };
    }
    return body;
  };
  const form = at(head);
  if (form.gap) return form;
  // whether the clause as a whole denies was settled where it was marked off (clauses.mjs); it is not decided twice
  const main = form.when ? form.then : form.because ? form.all[0] : form; if (polarity && !main.calc && !main.any && !main.all) main.deny = polarity === "deny";
  // A DENIAL OVER THINGS JOINED (the clause's polarity, which the meaning itself does not carry). Of several it is said of, each is denied ("Ann or Bob is not tall": one of
  // them is not). Of several things said of one, a denied "or" is neither; a denied "and" could be either one and is not read.
  else if (polarity === "deny" && (main.any || main.all)) {
    const parts = (main.any ?? main.all).map((b) => ({ ...b, deny: true }));
    if (main.joined !== "said") { if (main.any) main.any = parts; else main.all = parts; }
    else if (main.any) { delete main.any; main.all = parts; }
    else if (!main.all.every((b) => b.deny)) return { gap: "a_denial_over_things_joined" };
  }
  if (main.flip) main.deny = !main.deny; // "rarely": the rule is of the denial
  const plain = !form.when && !form.because && !form.any; return { form, ...(less.length ? { less } : {}), ...(of && plain ? { of } : {}) };
}

const atom = (pred, who) => ({ atom: `${pred} @ ${who}` }), lit = (pred, who, deny) => (deny ? { not: atom(pred, who) } : atom(pred, who));
const more = (o) => `more ${o}`, pair = (f, a, b) => (f.turned ? `${b} | ${a}` : `${a} | ${b}`); // turned: "after" and "last" are the order of "before" and "first", from its other end
const ones = (f, acc = new Set()) => { if (f.when) { ones(f.when, acc); ones(f.then, acc); } else if (f.any || f.all) (f.any ?? f.all).forEach((g) => ones(g, acc)); else if (f.one) { acc.add(f.one); if (f.than) acc.add(f.than); } else if (f.than) acc.add(f.than); return acc; };
const orders = (f, acc = new Set()) => { if (f.when) { orders(f.when, acc); orders(f.then, acc); } else if (f.any || f.all) (f.any ?? f.all).forEach((g) => orders(g, acc)); else if (f.order) acc.add(f.order); return acc; };
export const MAX_ORDERED = 7; // declared bound: an order is written out for every three of the beings named
/** a told form as formulas over the beings named */
function told(f, beings, fresh) {
  if (f.everyone) return beings.map((b) => lit(f.pred, b, f.deny)); // what a demand asks of everyone, written out for each one named (breaks())
  if (f.when) { const a = told(f.when, beings, fresh), c = told(f.then, beings, fresh); if (a.length !== 1 || c.length !== 1) return null; return [{ imp: [f.unless ? { not: a[0] } : a[0], c[0]] }]; }
  if (f.calc) return [lit(f.pred, SUM, f.deny)];
  if (f.any || f.all) { const parts = (f.any ?? f.all).map((g) => told(g, beings, fresh)); if (parts.some((x) => !x || (f.any && x.length !== 1))) return null; return f.all ? parts.flat() : [parts.map((x) => x[0]).reduce((a, b) => ({ or: [a, b] }))]; }
  if (f.order && f.one) return (f.did && !f.deny ? (x) => [lit(f.did, f.one), ...x] : (x) => x)(f.most ? beings.filter((b) => b !== f.one).map((b) => lit(more(f.order), pair(f, f.one, b), f.deny)) : [lit(more(f.order), pair(f, f.one, f.than), f.deny)]);
  if (f.fact) return [lit(f.fact, SUM, !f.holds)];
  if (f.one) return [lit(f.pred, f.one, f.deny), ...(f.can && !f.deny ? [{ imp: [atom(f.bare, f.one), atom(f.pred, f.one)] }] : [])];
  if (f.every) return beings.map((b) => ({ imp: [atom(f.every, b), lit(f.pred, b, f.deny)] }));
  const w = fresh(); return [{ and: [atom(f.some, w), lit(f.pred, w, f.deny)] }];
}

/** THE LINES A PROOF RESTS ON, and no others: what was handed to the search and never drawn on (the ways an order goes, written out for every pair named) is
 *  not part of the argument. Lines are kept when the last line reaches them through what each line cites (a cited sub-proof keeps all its lines), then renumbered. */
function onlyUsed(proof) {
  const keep = new Set(), walk = (n) => { if (keep.has(n)) return; keep.add(n); for (const r of proof[n - 1].refs ?? []) { if (Array.isArray(r)) { for (let i = r[0]; i <= r[1]; i++) walk(i); } else walk(r); } };
  walk(proof.length); const no = new Map([...keep].sort((a, b) => a - b).map((n, i) => [n, i + 1]));
  return proof.filter((_, i) => keep.has(i + 1)).map((l) => ({ ...l, refs: (l.refs ?? []).map((r) => (Array.isArray(r) ? r.map((x) => no.get(x)) : no.get(r))) }));
}

/** follows(premises: [{ id, form, less }], asked: form, less: the asked one's own) → { verdict: "follows" | "denied" | "open" | "clash" | "unread", used, proof } */
export function follows(premises, asked, less = asked.less ?? []) {
  if (less.length && !asked.less) asked = { ...asked, less }; // carried with what is asked, so every narrower asking below has it too
  let n = 0; const witnesses = [], fresh = () => { const w = `${NAMELESS}${++n}`; witnesses.push(w); return w; };
  const named = new Set(); for (const p of premises) ones(p.form, named); ones(asked, named);
  // what is asked of every one of a kind is asked of one that has no name and is only of that kind
  let goal; const extra = [];
  if (asked.when) return { verdict: "unread", gap: "a_condition_asked" };
  if (asked.calc) return { verdict: "unread", gap: "a_sum_no_engine_worked" };
  if (asked.any || asked.all) return { verdict: "unread", gap: "a_joined_saying_asked" };
  if (asked.can && asked.one) extra.push({ imp: [atom(asked.bare, asked.one), atom(asked.pred, asked.one)] });
  // what an order IS, written out for the beings named: if a is more than b and b more than c, a is more than c; and no two are each more than the other
  const os = new Set(); for (const p of premises) orders(p.form, os); orders(asked, os);
  if (os.size) { if (named.size > MAX_ORDERED) return { verdict: "unread", gap: "too_many_to_order" }; const B = [...named];
    for (const o of os) for (const a of B) for (const b of B) { if (a === b) continue; extra.push({ not: { and: [atom(more(o), `${a} | ${b}`), atom(more(o), `${b} | ${a}`)] } }); for (const c of B) if (c !== a && c !== b) extra.push({ imp: [{ and: [atom(more(o), `${a} | ${b}`), atom(more(o), `${b} | ${c}`)] }, atom(more(o), `${a} | ${c}`)] }); } }

  if (asked.one && asked.order && !asked.most) goal = atom(more(asked.order), pair(asked, asked.one, asked.than));
  else if (asked.one && asked.most) return { verdict: "unread", gap: "a_most_asked_of_one" };
  else if (asked.one) goal = atom(asked.pred, asked.one);
  else if (asked.every) { const x = fresh(); extra.push(atom(asked.every, x)); goal = atom(asked.pred, x); }
  else goal = null;
  const some = premises.filter((p) => p.form.some).map(() => fresh()); let si = 0;
  const beings = [...named, ...witnesses];
  // a plainer saying is so whenever the fuller one is; only between two that were both said or asked here
  const preds = (f, acc) => { if (f.when) { preds(f.when, acc); preds(f.then, acc); } else if (f.any || f.all) (f.any ?? f.all).forEach((g) => preds(g, acc)); else if (f.pred) acc.add(f.pred); return acc; }, spoken = premises.reduce((acc, p) => preds(p.form, acc), preds(asked, new Set())), written = new Set();
  for (const [p, q] of [...premises.flatMap((x) => x.less ?? []), ...less]) { if (!spoken.has(p) || !spoken.has(q) || written.has(`${p}\n${q}`)) continue; written.add(`${p}\n${q}`); for (const b of beings) extra.push({ imp: [atom(p, b), atom(q, b)] }); }
  if (!goal) { const all = beings.map((b) => ({ and: [atom(asked.some, b), atom(asked.pred, b)] })); if (!all.length) return { verdict: "open", used: [] }; goal = all.reduce((a, b) => ({ or: [a, b] })); }
  const fs = (list) => list.flatMap((p) => told(p.form, beings, () => some[si++ % Math.max(1, some.length)]) ?? []);
  const gives = (list, g) => { si = 0; try { return proves([...fs(list), ...extra], g).unsat === true; } catch { return null; } };
  si = 0; let clash; try { clash = resolve([...fs(premises), ...extra].flatMap(cnf)).unsat === true; } catch { return { verdict: "unread", gap: "search_bound_passed" }; }
  // N3: what was told cannot all hold without exception, and some of it was said as a rule ("birds fly"): the rules are defaults, and the more specific wins
  if (clash) {
    const cannot = (l) => { si = 0; try { return resolve([...fs(l), ...extra].flatMap(cnf)).unsat === true; } catch { return false; } }, core = least(premises, cannot), rules = core.filter((p) => p.form.generic);
    if (!rules.length) return apart(premises, asked, core, cannot);
    const d = asked.one || asked.every ? byDefault(premises, asked) : null; if (d && d.verdict !== "open") return d;
    // WHAT THE CLASH DOES NOT TOUCH. The rules among the sayings that cannot all hold are rules with exceptions: nothing is drawn from them as if they had none.
    // Everything else told still stands, and a question the clash has nothing to do with is answered from it; the rules set aside are named with the answer.
    const r = follows(premises.filter((p) => !rules.includes(p)), asked), aside = [...new Set([...(r.setAside ?? []), ...rules.map((p) => p.id)])];
    return ["follows", "denied", "filled"].includes(r.verdict) ? { ...r, setAside: aside } : d ?? { ...r, setAside: aside };
  }
  if (asked.who) {
    // a kind asked after is filled by what was told of every one of that kind ("A wug is a bird."), never by the ones named that are of it; with nothing told of the kind it stays open, for the dictionary to say
    if (asked.ofKind) {
      const by = new Map(); for (const p of premises) if (p.form.every === asked.ofKind && p.form.pred && (p.form.time ?? "") === (asked.time ?? "") && !p.form.deny && !p.form.order && !p.form.can && !p.form.who) by.set(p.form.pred, [...(by.get(p.form.pred) ?? []), p.id]);
      return by.size ? { verdict: "filled", place: "said", of: asked.ofKind, fillers: [...by].map(([who, used]) => ({ who, used })), used: [...by.values()].flat(), tried: [], proof: null } : { verdict: "open", used: [], tried: [] };
    }
    const r = asked.saidOnly ? { verdict: "open", used: [], tried: [] } : whoFills(premises, asked, [...named], extra, (list) => { si = 0; return fs(list); });
    if (r.verdict !== "open" || !asked.ofOne || asked.deny) return r;
    // the other reading of a question about what a thing is: the asking word stands for what was SAID of the thing named. Only what was told of that very thing, plainly
    // and not denied, fills it; nothing is drawn through rules here (NOT DONE: what follows of it by a rule).
    const toldOf = premises.filter((p) => p.form.one === asked.ofOne && p.form.pred && (p.form.time ?? "") === (asked.time ?? "") && !p.form.deny && !p.form.order && !p.form.can && !p.form.who);
    if (!toldOf.length) return r;
    const by = new Map(); for (const p of toldOf) by.set(p.form.pred, [...(by.get(p.form.pred) ?? []), p.id]);
    return { verdict: "filled", place: "said", of: asked.ofOne, fillers: [...by].map(([who, used]) => ({ who, used })), used: toldOf.map((p) => p.id), tried: r.tried ?? [], proof: null };
  }
  const yes = gives(premises, goal), no = yes ? false : gives(premises, { not: goal });
  if (yes == null || no == null) return { verdict: "unread", gap: "search_bound_passed" };
  if (!yes && !no) return { verdict: "open", used: [] };
  const g = yes ? goal : { not: goal }, used = least(premises, (l) => gives(l, g) === true);
  // a saying made as a rule ("birds fly") does not give that EVERY one does: a rule may have exceptions, and "every" allows none
  if (yes && !asked.deny && asked.every && !asked.generic && used.some((p) => p.form.generic)) return { verdict: "open", used: used.map((p) => p.id), gap: "said_only_as_a_rule" };
  si = 0; let proof = null; try { proof = findProof([...fs(used), ...extra], g); } catch { proof = null; }
  // THE SECOND METHOD: the same conclusion, from what the proof rests on and nothing else, in every valuation. With no proof written out it is tried on the premises used.
  const second = twice(proof ? onlyUsed(proof).filter((l) => l.rule === "premise").map((l) => l.f) : [...fs(used), ...extra], g); if (second.differ) return { verdict: "unread", gap: "methods_disagree", used: used.map((p) => p.id) };
  return { methods: second.methods, verdict: (yes ? !asked.deny : asked.deny) ? "follows" : "denied", holds: yes, used: used.map((p) => p.id), proof: proof ? onlyUsed(proof).map((l) => ({ says: show(l.f), by: l.rule, from: l.refs ?? [], depth: l.depth ?? 0 })) : null };
}
/** WHAT A CONTRADICTION AMONG TELLINGS BEARS ON. `core` is the fewest of the premises that cannot all hold (none of them said as a rule). Everything can be proved from
 *  them, so nothing is: but a question is only stopped by them when its answer RESTS on them. That is tried, not guessed.
 *  ALL SUCH SETS ARE TAKEN ONCE, HERE: after `core`, each further set of the fewest tellings that cannot all hold (none a rule) is found among what is left, the way
 *  cannotStand() finds them, and left out too. `rest` is what was told outside every one of them. Then, for each set by itself, each of its tellings is left out in turn
 *  (what is left of the set can hold) and the question is put to `rest` with what is left of that one set: the other sets are not in it. The question rests on a set
 *  when, some way round, the answer is not the one `rest` gives: it is drawn through one of the set's tellings (`through`), or it changes with which one is left out
 *  (`differs`). Then the verdict is `clash`, and `used` holds the tellings of the sets it rests on and of no other. Otherwise the question is answered from `rest`, as
 *  if the sets had not been said, and they are named beside the answer (`apart`); they change nothing in it.
 *  COST: the tries are one for each telling in a set, each over `rest` and that one set. (Before, each try was put to everything but the one telling, and every other
 *  set in it was taken apart again inside the try: the work multiplied with each further set.)
 *  NOT DONE: when `rest` itself gives `clash` (rules with exceptions in it, and a contradiction found only once they are set aside), that verdict is returned as it is.
 *  → { verdict: "clash", used: [ids of the sets it rests on], bears } | the verdict of follows() over the rest, with `apart: [ids of every set]` */
function apart(premises, asked, core, cannot) {
  const at = new Map(premises.map((p, i) => [p, i])), told = (a, b) => at.get(a) - at.get(b), idsOf = (list) => [...new Set(list)].sort(told).map((p) => p.id);
  const cores = [core]; let rest = premises.filter((p) => !core.includes(p)), scan = rest;
  // a set that holds a saying made as a rule is no such set (follows() reasons with it by default): its rules are looked past, and stay in `rest`
  while (scan.length && cannot(scan)) { const c = least(scan, cannot); if (!c.length) break; const rules = c.filter((p) => p.form.generic);
    if (rules.length) scan = scan.filter((p) => !rules.includes(p)); else { cores.push(c); scan = scan.filter((p) => !c.includes(p)); rest = rest.filter((p) => !c.includes(p)); } }
  cores.sort((a, b) => Math.min(...a.map((p) => at.get(p))) - Math.min(...b.map((p) => at.get(p)))); // in the order they were told: the set whose first telling came first, first
  const r0 = follows(rest, asked); if (r0.verdict === "clash") return r0;
  const drawn = (r) => ["follows", "denied", "filled"].includes(r.verdict), sign = (r) => JSON.stringify([r.verdict, r.holds ?? null, (r.fillers ?? []).map((f) => f.who).sort()]);
  const inRest = new Set(rest), byId = new Map(premises.map((p) => [p.id, p])), on = []; let bears = null;
  for (const c of cores) for (const out of c) { const r = follows(premises.filter((p) => inRest.has(p) || (c.includes(p) && p !== out)), asked);
    if (r.verdict === "clash") { on.push(...c, ...r.used.map((id) => byId.get(id)).filter(Boolean)); bears ??= r.bears ?? "through"; break; } // what is left of the set cannot hold with the rest, and the question rests on that
    if (sign(r) !== sign(r0)) { on.push(...c); bears ??= drawn(r) && !drawn(r0) ? "through" : "differs"; break; } }
  if (on.length) return { verdict: "clash", used: idsOf(on), bears };
  return { ...r0, apart: [...new Set([...idsOf(cores.flat()), ...(r0.apart ?? [])])] };
}
/** cannotStand(premises) → [[premise, ...], ...]: each set of the fewest tellings that cannot all hold, found one after another (a set found is left out before the next is
 *  looked for), none of them holding a saying made as a rule (those are rules with exceptions: follows() reasons with them by default). Empty when all can hold. */
export function cannotStand(premises) {
  const told0 = premises.filter((p) => !p.form?.demand), named = new Set(); for (const p of told0) ones(p.form, named); const os = new Set(); for (const p of told0) orders(p.form, os); const extra = [];
  if (os.size) { if (named.size > MAX_ORDERED) return []; const B = [...named];
    for (const o of os) for (const a of B) for (const b of B) { if (a === b) continue; extra.push({ not: { and: [atom(more(o), `${a} | ${b}`), atom(more(o), `${b} | ${a}`)] } }); for (const c of B) if (c !== a && c !== b) extra.push({ imp: [{ and: [atom(more(o), `${a} | ${b}`), atom(more(o), `${b} | ${c}`)] }, atom(more(o), `${a} | ${c}`)] }); } }
  let n = 0; const some = told0.filter((p) => p.form.some).map(() => `${NAMELESS}${++n}`), beings = [...named, ...some]; let si = 0;
  // A PLAINER SAYING IS SO WHENEVER THE FULLER ONE IS (formOf `less`), here as where a question is answered (follows()): between two that were both told, and between a telling and what a demand asks.
  // Until 2027-01-01 it was known only to the answering: "held in slavery for ten years" was not set against "no one shall be held in slavery", nor "painted it at night" against "did not paint it".
  const predsOf = (f, acc) => { if (f.when) { predsOf(f.when, acc); predsOf(f.then, acc); } else if (f.any || f.all) (f.any ?? f.all).forEach((g) => predsOf(g, acc)); else if (f.pred) acc.add(f.pred); return acc; }, spoken = told0.reduce((acc, p) => predsOf(p.form, acc), new Set());
  const pairs = [...new Map(told0.flatMap((p) => p.less ?? []).map((x) => [x.join("\n"), x])).values()].filter(([a]) => spoken.has(a)), plainer = (has) => pairs.filter(([, b]) => has(b)).flatMap(([a, b]) => beings.map((x) => ({ imp: [atom(a, x), atom(b, x)] })));
  extra.push(...plainer((b) => spoken.has(b)));
  const unsat = (list, more = []) => { si = 0; try { return resolve([...list.flatMap((p) => told(p.form, beings, () => some[si++ % Math.max(1, some.length)]) ?? []), ...extra, ...more].flatMap(cnf)).unsat === true; } catch { return false; } };
  const found = []; let left = premises.filter((p) => !p.form?.demand); /* a demand says what must be, not that it is so: it is no telling among the tellings */
  while (left.length && unsat(left)) { const core = least(left, unsat); if (!core.length) break; if (!core.some((p) => p.form.generic)) found.push(core); left = left.filter((p) => !core.includes(p)); }
  const at = new Map(premises.map((p, i) => [p, i])); // in the order they were told: the set whose first telling came first, first
  const out = found.map((core) => [...core].sort((a, b) => at.get(a) - at.get(b))).sort((a, b) => at.get(a[0]) - at.get(b[0]));
  // WHAT WAS TOLD AS SO, AGAINST WHAT WAS TOLD MUST BE, is found HERE, by this search and in this pass, not by a step of its own (the owner, 2027-01-01: no guard that could be taken out and leave her
  // as able as before). What is left once the tellings that cannot all be true are set aside is put to each demand (formOf `demand`), read as if everyone named kept it; the fewest tellings that
  // cannot hold with that are a WRONG, not a disproof: the demand stands, the tellings stand, and nothing is reasoned away. `broken` hangs on what is returned: [{ demand: id, by: [ids] }].
  // A DEMAND IS ASKED OF A DOING WHENEVER IT IS TOLD OF: the tellings carry their time in what is said ("past: …"), the demand carries none, so what it asks is written out for each time the
  // tellings speak in. TYPED GAP: from when a demand holds is not read; a deed told of from before the rule is set against it too.
  const D = premises.filter((p) => p.form?.demand), broken = [];
  if (D.length) { const facts = left.filter((p) => !p.form.demand), timesOf = (f, acc) => { if (f.when) { timesOf(f.when, acc); timesOf(f.then, acc); } else if (f.any || f.all) (f.any ?? f.all).forEach((g) => timesOf(g, acc)); else acc.add(f.time ?? ""); return acc; }, times = new Set([""]); for (const p of facts) timesOf(p.form, times);
    // what the tellings speak of at all, and what is so whenever they are: a demand that asks nothing of any of it is not put to them (they can all be true, and so can it: nothing shared, nothing to find). With a ground of many demands this is most of them
    const reach = new Set([...spoken, ...pairs.map(([, b]) => b)]);
    for (const d of D) { const q = d.form.demand, asked = [...times].flatMap((t) => (q.preds ?? [q.pred]).map((pr) => t + pr));
      // WHAT IS ASKED IN FULL IS ASKED IN PLAIN TOO, where it is asked to be so and not forbidden ("the right to rest and leisure, including holidays with pay": the right to rest and leisure). The demand's own
      // plainer sayings (formOf `less`), with whatever stood before its saying taken off as it was taken off the saying itself. A ban on the fuller thing bans nothing plainer.
      const plain = q.forbids ? [] : (d.less ?? []).flatMap(([a, b]) => { const pr = (q.preds ?? [q.pred]).find((x) => a.endsWith(x)); if (!pr) return []; const pre = a.slice(0, a.length - pr.length); return b.startsWith(pre) ? [[pr, b.slice(pre.length)]] : []; }), askedPlain = [...times].flatMap((t) => plain.map(([a, b]) => [t + a, t + b]));
      if (!asked.some((pr) => reach.has(pr)) && !askedPlain.some(([, b]) => reach.has(b))) continue;
      const asIf = asked.map((pr) => ({ id: d.id, form: q.everyone ? { everyone: true, pred: pr, deny: q.forbids } : q.every ? { every: q.every, pred: pr, deny: q.forbids } : { one: q.one, pred: pr, deny: q.forbids } })), more = [...plainer((b) => asked.includes(b) && !spoken.has(b)), ...askedPlain.filter(([, b]) => reach.has(b)).flatMap(([a, b]) => beings.map((x) => ({ imp: [atom(a, x), atom(b, x)] })))];
      // EVERY WRONG AGAINST IT, not the first alone: the tellings of one are set aside and the rest are put to it again (two people held in slavery are two wrongs against one demand)
      const mine = []; let rest = facts; while (rest.length && unsat([...asIf, ...rest], more)) { const by = least(rest, (L) => unsat([...asIf, ...L], more)); if (!by.length) break; mine.push(by.sort((a, b) => at.get(a) - at.get(b))); rest = rest.filter((p) => !by.includes(p)); }
      for (const by of mine.sort((a, b) => at.get(a[0]) - at.get(b[0]))) broken.push({ demand: d.id, by: by.map((p) => p.id) }); /* in the order they were told */ } }
  Object.defineProperty(out, "broken", { value: broken }); /* beside the sets, not one of them: who only asks which tellings cannot all be true gets what they always got */ return out;
}

/** breaks(premises) → [{ demand: id, by: [ids] }]: what cannotStand found of tellings against demands; it is that search's own finding, and no search of its own */
export const breaks = (premises) => cannotStand(premises).broken;
/** twice(premises, conclusion) → { methods, differ }: the library's two methods for a deduction; past the second one's reach (its atoms) only the first is named */
function twice(premises, conclusion) { const problem = { premises, conclusion }; try { const r = agree("deduction", problem); return { methods: r.results.map((x) => x.method), differ: !r.agree || r.results[0].answer !== true }; } catch (e) { if (e instanceof RangeError) return { methods: ["resolution"], differ: false }; throw e; } }
/** whoFills: each one named is tried in the asked place. The ones of whom it follows are the answer; that it follows of no other NAMED one is said, never that
 *  there is no other. "The oldest" is the one of whom it follows that it is more than every other named. */
function whoFills(premises, asked, beings, extra, fs) {
  let all; try { all = fs(premises); if (resolve([...all, ...extra].flatMap(cnf)).unsat === true) return { verdict: "clash", used: premises.map((p) => p.id) }; } catch { return { verdict: "unread", gap: "search_bound_passed" }; }
  // THE FIELD OF AN ORDER: those it was told of. "The oldest" is asked among them; one named in the talk whose age was never spoken of is not in it
  // (of such a one nothing follows either way, and counting it would leave every "most" unanswerable once anything else had been said).
  const field = new Set(), walk = (f) => { if (!f || typeof f !== "object") return; if (f.order === asked.order && f.one) { field.add(f.one); if (f.than) field.add(f.than); } for (const k of ["when", "then"]) walk(f[k]); for (const g of f.any ?? f.all ?? []) walk(g); };
  if (asked.most) for (const p of premises) walk(p.form);
  const goalOf = (b) => { if (asked.most && !field.has(b)) return null; const gs = asked.most ? beings.filter((c) => c !== b && field.has(c)).map((c) => atom(more(asked.order), pair(asked, b, c))) : asked.order ? [atom(more(asked.order), pair(asked, b, asked.than))] : [atom(asked.pred, b)]; if (!gs.length) return null; const g = gs.reduce((x, y) => ({ and: [x, y] })); return asked.deny ? { not: g } : g; };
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

/** a word that asks: its mark is Int, alone or beside another ("Int,Rel", as the trees of several languages write a word that may do either) */
function asksBy(x) { return String(feat(x, "PronType") ?? "").split(",").includes("Int"); }
/** quantityOf(meaning) → { pred, of: [names], thing, value | asked } | null — a clause that says, or asks, HOW MANY of a thing the one(s) it is said of have:
 *  the thing is what the clause acts on (karman, or the object), and its number is a numeral hung on it, or an asking word under it ("how many"). */
export function quantityOf(m, { answers = null } = {}) {
  const node = new Map(m.nodes.map((n) => [n.key, n])), head = m.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && node.has(a.from)))?.key; if (!head) return null;
  const out = (k) => m.arcs.filter((a) => a.from === k), s = out(head).find((a) => a.karaka === "kartṛ") ?? out(head).find((a) => base(a.rel) === "nsubj"), o = out(head).find((a) => a.karaka === "karman") ?? out(head).find((a) => base(a.rel) === "obj");
  if (!s || !o || s.to === o.to || node.get(o.to).upos !== "NOUN" || (m.markers ?? []).some((x) => x.attachedTo === head && feat(x, "Polarity") === "Neg") || out(head).some((a) => feat(node.get(a.to), "Polarity") === "Neg")) return null;
  const under = (x, acc = []) => { for (const a of out(x)) { acc.push(node.get(a.to)); under(a.to, acc); } return acc; }, below = under(o.to), num = out(o.to).map((a) => node.get(a.to)).filter((n) => n.upos === "NUM");
  const asked = below.some((n) => asksBy(n)) || (m.markers ?? []).some((x) => asksBy(x) && (x.attachedTo === o.to || below.some((n) => n.key === x.attachedTo)));
  const of = [s.to, ...out(s.to).filter((a) => base(a.rel) === "conj").map((a) => a.to)].map((k) => lo(node.get(k).lemma)), rest = out(head).filter((a) => a !== s && a !== o);
  if (!asked && num.length !== 1) return null; if (below.some((n) => n.upos !== "NUM" && !asked) ) return null;
  const value = asked ? null : valueOf({ form: num[0].lemma }, { answers: answers ?? new Map() }); if (!asked && value == null) return null;
  return { pred: lo(node.get(head).lemma), of, thing: lo(node.get(o.to).lemma), plain: rest.length === 0, ...timed(whenOf(m, head)), ...(asked ? { asked: true } : { value }) };
}

/** a source the reader hung on the thing counted ("took [2 books from Tom]") hung on the doing instead: where a thing is taken from is a slot of the taking. The reading itself is not changed. */
const rehung = (m) => { const node = new Map(m.nodes.map((n) => [n.key, n])), head = m.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && node.has(a.from)))?.key, o = m.arcs.find((a) => a.from === head && a.karaka === "karman"); return !o || !m.arcs.some((a) => a.from === o.to && a.karaka === "apādāna") ? m : { ...m, arcs: m.arcs.map((a) => (a.from === o.to && a.karaka === "apādāna" ? { ...a, from: head } : a)) }; };
/** whetherWords(meaning) → the keys of the words that only make it a question ("czy", "est-ce que": the reader's PartType=Int, with the words that are one with it): they say nothing that would have to be accounted for */
export function whetherWords(m) { const out = new Set((m?.nodes ?? []).filter((n) => feat(n, "PartType") === "Int").map((n) => n.key)); for (const a of m?.arcs ?? []) if (out.has(a.from)) out.add(a.to); return out; }

/** remainsAsked(meaning, { answers }) → { thing } | null — HOW MANY ARE LEFT: a number asked of the one thing a clause is said of, and what is said of it is that it remains. DECLARED: "remain" is typed in, as a base form of
 *  the giver's own English, and no word of any language beside it: the word said (or what it is a form of) has a definition one clause of which is that word alone ("leftover, remaining"; "quedar": "to be left; to remain"). */
const REMAIN = "remain";
export function remainsAsked(m, { answers = null } = {}) {
  if (!answers) return null; const node = new Map(m.nodes.map((n) => [n.key, n])), head = m.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && node.has(a.from)))?.key; if (!head) return null;
  const out = m.arcs.filter((a) => a.from === head && node.get(a.to).upos !== "PUNCT"); if (out.length !== 1 || node.get(out[0].to).upos !== "NOUN") return null; const t = out[0].to, below = m.arcs.filter((a) => a.from === t).map((a) => a.to), asks = (x) => x && asksBy(x);
  if (!below.some((k) => asks(node.get(k)) || m.arcs.some((a) => a.from === k && asks(node.get(a.to)))) && !(m.markers ?? []).some((x) => asks(x) && (x.attachedTo === t || below.includes(x.attachedTo)))) return null;
  const n = node.get(head), said = [...new Set([lo(n.form ?? n.lemma), lo(n.lemma)])], is = (w) => w === REMAIN || (answers.get(w) ?? []).some((s) => (s.of ?? []).map(lo).includes(REMAIN));
  const tells = said.some((w) => (answers.get(w) ?? []).some((s) => (s.glosses ?? []).slice(-1).some((g) => lo(g).split(/[;,.(:]/u).some((c) => { const p = c.split(/[^\p{L}]+/u).filter(Boolean); return p.length && is(p.at(-1)) && p.slice(0, -1).every((x) => (answers.get(x) ?? []).some((y) => y.pos === "particle")); })))); // regex-ok: cuts a definition at its marks of punctuation and into words, in any script
  return tells ? { thing: lo(node.get(t).lemma) } : null;
}

/** movedOf(meaning, { answers, cues }) → { thing, value, from, to } | null — a clause that says so many of a thing PASS from one to another, by the slots alone: the doer sends them to the one they are meant for
 *  (kartṛ and sampradāna: "gives 5 apples to Mary"), or has them from the one they come from (kartṛ and apādāna: "takes 5 apples from Mary"). Whether they then are no longer the first one's is not in the slots
 *  ("shows 5 apples to Mary" has the same ones), so what is drawn from it is drawn under that supposition and says so (answer). Not a future, a wish or a may; nor a doing with neither slot ("eats", "buys"). */
export function movedOf(m0, { answers = null, cues = null } = {}) {
  const m = rehung(m0), q = quantityOf(m, { answers }); if (!q || q.asked || q.of.length !== 1 || q.time === "fut: ") return null;
  const node = new Map(m.nodes.map((n) => [n.key, n])), head = m.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && node.has(a.from))).key, out = m.arcs.filter((a) => a.from === head);
  if ((m.markers ?? []).some((x) => x.attachedTo === head && base(x.rel) === "aux" && cues?.modals?.has(lo(x.lemma))) || ["Cnd", "Imp", "Sub", "Pot"].includes(feat(node.get(head), "Mood")) || out.some((a) => base(a.rel) === "advcl")) return null;
  const at = (k) => out.filter((a) => a.karaka === k && ["PROPN", "NOUN", "PRON"].includes(node.get(a.to).upos)).map((a) => lo(node.get(a.to).lemma)), to = at("sampradāna"), from = at("apādāna"); if (to.length + from.length !== 1) return null;
  return { thing: q.thing, value: q.value, from: to.length ? q.of[0] : from[0], to: to.length ? to[0] : q.of[0] };
}

/** the words of one record in the order they were said, off the observation on the log (khora's record: meaning, and the surface's order) */
function rowsOf(rec) {
  const idOf = new Map(Object.entries(rec.surface.keyOfId).map(([id, key]) => [key, Number(id)])), form = new Map(rec.surface.lines.map((l) => l.split("\t")).map((c) => [Number(c[0]), c[1]]));
  const arc = new Map(rec.meaning.arcs.map((a) => [a.to, a]));
  return [...rec.meaning.nodes.map((n) => ({ ...n, karaka: arc.get(n.key)?.karaka ?? null })), ...(rec.meaning.markers ?? [])].map((x) => ({ key: x.key, at: x.attachedTo ?? null, id: idOf.get(x.key), form: form.get(idOf.get(x.key)), lemma: x.lemma, upos: x.upos, feats: x.feats ?? [], karaka: x.karaka ?? null })).sort((a, b) => a.id - b.id);
}

/** the words of what a clause says of its one, as they were said and in their order (the one it is said of, the copula and the marks left out): "Sam", "a dog" */
function saidWords(c, byId) {
  const rec = byId.get(c?.body.observation)?.body.records?.[c.body.record], m = c?.body.meaning; if (!rec || !m) return null;
  const node = new Map(m.nodes.map((n) => [n.key, n])), head = m.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && node.has(a.from)))?.key, s = m.arcs.find((a) => a.from === head && (a.karaka === "kartṛ" || base(a.rel) === "nsubj")); if (!head) return null;
  const keep = new Set(), walk = (k) => { keep.add(k); for (const a of m.arcs) if (a.from === k && a !== s && !keep.has(a.to)) walk(a.to); }; walk(head);
  const rows = rowsOf(rec).filter((x) => (keep.has(x.key) && node.get(x.key)?.upos !== "PUNCT") || (keep.has(x.at) && x.upos === "DET"));
  return rows.length && rows.every((x) => x.form) ? rows.map((x) => x.form).join(" ") : null;
}

/** a name as the asker wrote it ("Anna", not its dictionary form "anna"), from the first telling the answer rests on that has it */
function nameWords(f, byId) { for (const id of f.used) { const c = byId.get(id), rec = byId.get(c?.body.observation)?.body.records?.[c.body.record], x = rec ? rowsOf(rec).find((y) => y.upos === "PROPN" && lo(y.lemma) === f.who) : null; if (x?.form) return { words: x.form }; } return {}; }

/** answer(h, { P, engines, answers, cues, known }) → the entries written. P is the log library; engines (instruments.mjs) and answers (what the dictionary said of each word, off the log) are reckon.mjs's; cues is reasoning-flow.js cueTable's.
 *  `known()` says whether every word looked up was there: it throws, marked `pending`, when a word was looked up whose senses are not there yet. It is called after each
 *  sum is worked and before anything resting on it is written, so nothing is written from a word that was not known; the call is made again when the answer is on the log. */
export async function answer(h, { P: log, engines = [], answers: said_, english = null, cues: cues_ = null, known = null, language = null, answersIn = null, ground = null, first = null } = {}) {
  for (const [kind, cell] of Object.entries(KINDS)) if (!log.hasKind(h, kind)) log.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  // FROM HERE TO WHAT IS WRITTEN NO CONTENT WORD IS IN WHAT IS REASONED OVER (nameless.mjs): `clauses` and `byId` hold marks; `rawOf` the records as they were read, for the sum, the clock and the dictionary, which are asked of words
  const read = worded(log.entries(h)), rawOf = new Map(read.map((e) => [e.id, e])), clausesRaw = currentClauses(read), here = language ?? clausesRaw.at(-1)?.body.language ?? "eng", words_ = said_ ?? null;
  const N = nameless({ answersIn: (l) => (l === here ? words_ : null) ?? answersIn?.(l) ?? null }), langOf = (e, i) => e?.body.records?.[i]?.language ?? e?.body.language ?? here;
  const bare = new Map(clausesRaw.map((c) => [c.id, { ...c, body: { ...c.body, meaning: N.meaning(c.body.meaning, langOf(rawOf.get(c.body.observation), c.body.record)) } }])), clauses = clausesRaw.map((c) => bare.get(c.id));
  const entries = read.map((e) => bare.get(e.id) ?? (e.kind === "observation" && e.body.records ? { ...e, body: { ...e.body, records: e.body.records.map((x, i) => ({ ...x, meaning: N.meaning(x.meaning, langOf(e, i)), ...(x.taken?.meaning ? { taken: { ...x.taken, meaning: N.meaning(x.taken.meaning, langOf(e, i)) } } : {}) })) } } : e)), byId = new Map(entries.map((e) => [e.id, e]));
  const P = { ...log, weave: (g, e) => { const t = e.kind === "inference" ? N.tiesOf([rawOf.get(e.body.asked), ...(e.body.rests ?? []).map((id) => rawOf.get(id))].flatMap((c) => (c?.body.meaning?.nodes ?? []).map((n) => n.lemma))) : []; return log.weave(g, { ...e, body: { ...N.back(e.body, here), ...(t.length ? { ties: t } : {}) } }); } }, cues = N.cues(cues_, here),
    /** which came first, as the reader marked it on the record this clause was cut from (on its other reading, where a word never met was taken for another) */
    orderOf = (c) => { const r = rawOf.get(c.body.observation)?.body.records?.[c.body.record]; return cues ? (r?.taken?.meaning ? r.second?.time_order : r?.time_order) ?? null : null; }, answers = words_ ? { get: N.table(words_, here).get, kinds: words_.kinds ? (w) => words_.kinds(N.word(w, here)).map((k) => ({ ...k, is: N.mark(k.is, here, "NOUN") })) : undefined } : null;
  known?.(); // a tie across languages rests on what the dictionary says: nothing is reasoned over before it has answered
  writeFollowsOn(h, { P: log, cues: cues_, entries: read, clauses: clausesRaw }); // how one clause follows another, for whoever weighs who is spoken of next
  // EVERY ANSWER IS SEALED (weight.mjs sealOf): an inference that rests on tellings carries a sum over those tellings and who gave each. Whoever words it works the sum out again from the log.
  const tellingById = new Map(clausesRaw.map((c) => [c.id, c])), sealed = (h_, input) => { const seal = sealOf((input.of ?? []).map((id) => tellingById.get(id)).filter((c) => c && c.id !== input.body?.asked)); return P.weave(h_, seal ? { ...input, body: { ...input.body, seal } } : input); };
  // A QUESTION WITH NO ANSWER STAYS OPEN (2026-12-29; until then `unanswered` closed it for good): when its asker has told something since, it is asked again of all that is now told. An answer found then is an
  // inference like any other, on the question it answers; where there is still none, nothing is written again. Only what stood `open`, and only in the language now spoken (the words looked up are that language's).
  const done = new Set(entries.filter((e) => e.kind === "inference").map((e) => e.body.asked)), was = new Map(); { const at = new Map(entries.map((e, i) => [e.id, i])), last = new Map(); for (const c of clauses) if (c.body.asserted) last.set(c.body.source, Math.max(last.get(c.body.source) ?? -1, at.get(c.id)));
    for (const e of entries) if (e.kind === "unanswered") { was.set(e.body.asked, e); const q = byId.get(e.body.asked); if (e.body.verdict !== "open" || q?.body.language !== here || !(last.get(e.body.source) > at.get(e.id))) done.add(e.body.asked); } }
  const wrote = [];
  // WEIGHT IS THE GIVERS (weight.mjs; the owner, 2027-01-02: "A claim without a giver is nothing noise with no signal."). An answer settled from what was told weighs what the tellings it rests on weigh:
  // one for each whose clause names its giver, nothing for one that names none. Until now the giver was only the key the tellings were gathered under (`toldOf`): with none named every telling fell into one
  // pool and was reasoned over as before. Now, at each place below where an answer is settled from tellings, the candidates are weighed; where any weighs something the proof, the search or the count decides
  // exactly as it did; where none does there is nothing to pick by, and the answer is an even draw by chance over the candidates, written as `weightless` with what it was drawn among (`drawn`), for whoever
  // words the reply to say so. "It should mechanically collapse its ability to generate anything useful and produce any signal from noise."
  // What rests on NO telling (the clock, a sum that was said, the first thing laid by itself) is not weighed here: whether it should be is the owner's to say.
  /** the tellings among what an answer rests on: the asker's clauses, and for a sum worked out of a telling the telling it is of. A dictionary step and a saying of the first thing laid are no telling. */
  const tellingsOf = (ids, pk = null) => [...new Set(ids ?? [])].flatMap((id) => { const p = pk?.get(id); if (p?.dictionary || p?.ground) return []; const c = byId.get(p?.form?.fact ? p.of : id); return c?.kind === "clause" ? [c] : []; });
  /** a yes or a no settled from tellings: the two answers are the candidates, and the one found rests on the tellings. → { polarity, less: what is added to the body } */
  const whetherBy = (polarity, tellings) => { if (!tellings.length) return { polarity, less: {} }; const d = draw([{ polarity, on: tellings }, { polarity: polarity === "affirm" ? "deny" : "affirm", on: [] }], (c) => weightOf(c.on)); return d.weightless ? { polarity: d.pick.polarity, less: { weightless: true, drawn: ["affirm", "deny"] } } : { polarity, less: {} }; };
  /** one value settled from tellings among several the tellings hold: [[value, the tellings it rests on], …], the one found first. → { value, less } */
  const valueBy = (found) => { const d = found[0][1].length ? draw(found, ([, on]) => weightOf(on)) : { weightless: false }; return d.weightless ? { value: d.pick[0], less: { weightless: true, drawn: found.map(([v]) => v) } } : { value: found[0][0], less: {} }; };
  // WHOM A PRONOUN IS ON is a belief Penelope holds on this log (her whom-talk.mjs, kind whom_in_talk; the newest for a word stands). Janus does not settle it: it reasons over
  // the one she takes the word for, names that belief in what it writes and rests the answer on it, so a changed belief is a changed ground. A word she holds open is not
  // reasoned over at all. The one meant is found among what the asker said by its form, and stands in the formula under its dictionary form like any other mention.
  const whomAt = new Map(); for (const e of entries) if (e.kind === "whom_in_talk") whomAt.set(`${e.body.observation}:${e.body.record}:${e.body.key}`, e);
  // a belief is of one word: where the place it names holds another word (a second reading of the same sentence numbers its words otherwise), it says nothing of the word that stands there
  const beliefAt = (observation, record, key) => { const e = whomAt.get(`${observation}:${record}:${key}`), r0 = e ? byId.get(observation)?.body.records?.[record] : null; if (!r0?.surface) return e ?? null; const id = Object.entries(r0.surface.keyOfId).find(([, k]) => k === key)?.[0], form = r0.surface.lines.map((l) => l.split("\t")).find((c) => c[0] === id)?.[1]; return form != null && e.body.word != null && lo(form) !== lo(e.body.word) ? null : e; };
  const lemmaOfForm = (source, word) => { const w = lo(word); for (const c of clauses) { if (c.body.source !== source) continue; const r0 = byId.get(c.body.observation)?.body.records?.[c.body.record]; if (!r0) continue; const x = rowsOf(r0).find((y) => lo(y.form) === w && y.upos !== "PRON"); if (x) return lo(x.lemma); } return N.mark(word, here); };
  const third = (n) => n.upos === "PRON" && feat(n, "Person") === "3" && feat(n, "PronType") === "Prs";
  const sameTalk = new Map(); for (const e of entries) if (e.kind === "penelope.same_talk" && e.by === "penelope") sameTalk.set(e.body.source, e); // which earlier talks of the same person she takes this one for
  /** meant(clause) -> { meaning (each pronoun she takes for someone standing as that one), taken: [{ word, as, standing, belief, entry }], open: [{ word, possible }], many: Map(key -> entry) } */
  const meant = (c) => { const m = c.body.meaning, taken = [], open = [], many = new Map(); if (!m || !whomAt.size) return { meaning: m, taken, open, many };
    const nodes = m.nodes.map((n) => { if (!third(n)) return n; const e = beliefAt(c.body.observation, c.body.record, n.key); if (!e) return n;
      if (e.body.standing === "many") { many.set(n.key, e); return n; } if (!e.body.to) { open.push({ word: e.body.word, possible: e.body.possible.map((x) => x.word), entry: e.id }); return n; }
      const as = lemmaOfForm(c.body.source, e.body.to); taken.push({ word: e.body.word, as, said: e.body.to, standing: e.body.standing, belief: e.body.possible[0]?.belief ?? null, entry: e.id }); return { ...n, lemma: as }; });
    return { meaning: { ...m, nodes }, taken, open, many }; };
  // WHAT ONE ASKER TOLD, as premises: every asserted main clause of theirs that stands, as a formula; with what could not be read, and what the engines settled of the sums in it.
  // Worked once for each asker in one call.
  // WHAT IS TOLD AS SO: a clause the cutter took as told (clauses.mjs `asserted`), whether it heads the sentence, is what the speaker says they say, or is JOINED or SET BESIDE one that is told ("… was questioned
  // and was released", "…; this will shall be expressed …"). Until 2027-01-02 a joined clause was cut and marked told, and then never taken as a telling: nothing followed from it and nothing was set against it.
  const toldAsSo = (c) => c.body.asserted && ["root", "ccomp", "conj", "parataxis"].includes(c.body.relation);
  const toldOf = new Map(); // asker -> the asserted main clauses of theirs that stand, in the order they were told
  for (const c of clauses) if (toldAsSo(c)) { if (!toldOf.has(c.body.source)) toldOf.set(c.body.source, []); toldOf.get(c.body.source).push(c); }
  const toldMemo = new Map(), toldBy = (source) => { if (!toldMemo.has(source)) toldMemo.set(source, (async () => {
    const said = toldOf.get(source) ?? [], premises = [], unread = [];
    const toldWhom = new Map(); // premise id -> whom its pronouns were taken for; named in the answer only when that premise is one it rests on
    for (const c of said) { const cm = meant(c); if (cm.open.length) { unread.push({ clause: c.id, gap: "whom_is_open", word: cm.open.map((x) => x.word).join(", ") }); continue; } if (cm.taken.length) toldWhom.set(c.id, cm.taken); const pf = formOf(cm.meaning, { cues, polarity: c.body.polarity, order: orderOf(c) }); if (pf.gap) unread.push({ clause: c.id, ...pf }); else premises.push({ id: c.id, form: pf.form, less: pf.less, key: c.body.key, polarity: c.body.polarity }); }
    // every clause of what was told that is said of a number is handed to the engines; what they settle is a premise like any other, named as computed
    const computed = [], sums = (g, c, acc = []) => { if (g.when) { sums(g.when, c, acc); sums(g.then, c, acc); } else if (g.calc) acc.push({ g, c }); return acc; };
    for (const { g, c } of premises.flatMap((p) => sums(p.form, byId.get(p.id)))) { if (computed.some((x) => x.form.fact === g.pred)) continue;
      const r0 = rawOf.get(c.body.observation)?.body.records?.[c.body.record], keys = new Set(g.calc), rows = r0 ? rowsOf(r0).filter((x) => (keys.has(x.key) || keys.has(x.at)) && feat(x, "Polarity") !== "Neg") : [];
      let w = { gap: "no_engine_handed_in" }; if (engines.length && answers) { try { w = await reckon(rows, { engines, answers: words_, english, whether: true }); known?.(); } catch (e) { if (e?.pending) throw e; w = { gap: "reckoning_failed", why: String(e?.message ?? e).slice(0, 160) }; } }
      if (w.gap) unread.push({ clause: c.id, gap: "sum_not_worked", sum: w.gap, word: w.word }); else computed.push({ id: `computed:${computed.length}`, form: { fact: g.pred, holds: w.value === "true" }, of: c.id, expression: w.expression, value: w.value, by: w.engine }); }
    premises.push(...computed);
    return { premises, unread, toldWhom, computed, heard: said.map((c) => c.id) }; })()); return toldMemo.get(source); };
  // WHETHER WHAT EACH ASKER TOLD CAN ALL BE TRUE TOGETHER is looked at whenever what they told has changed (a new telling, or one taken back), with no question needed, and kept on
  // the log: `told_together`, the newest for an asker stands. `clash` is each set of the fewest tellings that cannot all hold; `found` those not in the entry before (the
  // contradiction is new), each with the telling that completed it. Whether a question rests on such a set is settled when the question is asked (apart(), above).
  // COST: the log is gone through once for all askers (what each told, the newest entry for each, the beliefs about whom by the observation they are of), not once for
  // each asker: an asker whose tellings have not changed costs a fingerprint of their own tellings and no more. What is written, and the fingerprint, are as before.
  const lastTogether = new Map(), whomOfObs = new Map(), whomNo = new Map();
  for (const e of entries) if (e.kind === "told_together") lastTogether.set(e.body.source, e);
  for (const e of whomAt.values()) { whomNo.set(e, whomNo.size); if (!whomOfObs.has(e.body.observation)) whomOfObs.set(e.body.observation, []); whomOfObs.get(e.body.observation).push(e); }
  // THE GROUND'S DEMANDS ARE EVERYONE'S FIRST PREMISES (the owner, 2027-01-01). Whoever runs the instance names the tellers that are its ground (JANUS_GROUND, ids joined by commas; no default:
  // with none named there is no ground here, and everything is as before). What they told as what must be is set before what each asker told, and a telling against it is found like any other.
  const GROUND = (ground ?? (process.env.JANUS_GROUND ? process.env.JANUS_GROUND.split(",") : [])).filter((g) => toldOf.has(g)), firsts = []; for (const g of GROUND) firsts.push(...(await toldBy(g)).premises.filter((p) => p.form.demand));
  // THE FIRST THING LAID IS THE GROUND WITH NOBODY NAMING IT (first-laid.mjs): the log library pins it by its bytes, the reader read it on this instance's log, and it is cut as every saying is. Each main clause
  // of it that says what must be is a first premise here, formed by the formOf that forms every telling and with the marks every telling has. `first`: { read, sha256, language, cues, clauses } or { gap, asked? };
  // null: whoever called looked for none. What was taken from it is written down once for each change (`janus.ground`): a ground that is not read yet is said, and nothing is held in its place.
  const saidOf = new Map(), groundFacts = []; let laidAs = null;
  if (first) { let unformed = 0, byPlace = 0, unheld = 0; if (first.clauses) { const fc = N.cues(first.cues ?? cues_, first.language ?? here);
      for (const c of first.clauses) { if (c.held ? !["root", "ccomp", "conj", "parataxis"].includes(c.relation) : !c.asserted || (c.relation !== "root" && c.relation !== "ccomp")) continue; const pf = formOf(N.meaning(c.meaning, c.language ?? first.language ?? here), { cues: fc, polarity: c.polarity, order: null }); if (pf.gap) { unformed++; continue; }
        // A DEMAND BY HOW IT IS SAID (a helping word of obligation, said of every one: formOf `demand`), or BY WHERE IT STANDS: the log library pins by hand which sayings of the first text are demands (`held`).
        // A pinned saying is asked as it stands, of whom it is said: of each one ("Everyone has the right to education": who is told to have no such right is told against it), of each of a kind, or of the one
        // thing it names ("Elementary education shall be compulsory"). No word of obligation is needed for it, in any language; and whether the reader took it as told to be so does not matter: it is not told
        // to be so, it is asked. Not taken: one said of a word that stands for another, with nobody saying for whom (`open`).
        const o = pf.of, d = pf.form.demand ?? (c.held && o && !o.open ? { preds: o.preds, forbids: !!(pf.form.all ?? [pf.form])[0].deny /* whether the saying denies was settled where it was cut (clauses.mjs), a word of none on the one it is said of counted there: it is not counted twice */, ...(o.everyone ? { everyone: true } : o.every ? { every: o.every } : { one: o.one }), by: "held" } : null); if (!d) { if (c.held) unheld++; continue; }
        if (!pf.form.demand) { byPlace++; const nm = N.meaning(c.meaning, c.language ?? first.language ?? here);
          // the same saying as what IS SO, for a question the tellings leave open ("Does Ann have the right to education?"): only where it is said as so, with no helping word ("Education shall be free" does not say that it is)
          if (!o.helped) for (const pr of o.preds) groundFacts.push({ id: c.id, key: c.key, polarity: "affirm", less: pf.less ?? [], ground: { said: c.said ?? null, ...(c.at != null ? { at: c.at } : {}) }, words: [...nm.nodes, ...(nm.markers ?? [])].map((x) => lo(x.lemma)), form: { ...(o.everyone ? { everyone: true } : o.every ? { every: o.every } : { one: o.one }), pred: pr, deny: d.forbids } }); }
        firsts.push({ id: c.id, form: { ...pf.form, demand: d }, less: pf.less, key: c.key, polarity: c.polarity }); saidOf.set(c.id, { said: c.said ?? null, ...(c.at != null ? { at: c.at } : {}) }); } }
    const body = first.clauses ? { sha256: first.sha256, read: first.read, language: first.language ?? null, clauses: first.clauses.length, demands: saidOf.size, ...(byPlace ? { byPlace } : {}), unformed, ...(unheld ? { heldNotTaken: unheld } : {}) } : { ...(first.sha256 ? { sha256: first.sha256 } : {}), gap: first.gap, ...(first.asked ? { asked: first.asked } : {}), ...(first.why ? { why: first.why } : {}) };
    const was = entries.findLast((e) => e.kind === "janus.ground"); const flat = (b) => JSON.stringify(Object.entries(b).sort(([x], [y]) => (x < y ? -1 : 1))); /* as written and as read back, whatever order its names come in */ laidAs = was && flat(was.body) === flat(body) ? was.id : log.weave(h, { cell: KINDS["janus.ground"], kind: "janus.ground", addr: "ground:first", ...(was ? { of: [was.id] } : {}), body }).id; }
  for (const [source, mine] of toldOf) { if (GROUND.includes(source)) continue;
    const last = lastTogether.get(source), now = mine.map((c) => c.id);
    const whomOf = [...new Set(mine.map((c) => c.body.observation))].flatMap((o) => whomOfObs.get(o) ?? []).sort((a, b) => whomNo.get(a) - whomNo.get(b)).map((e) => e.id); // a changed belief about whom a word is on changes what was told
    const over = createHash("sha256").update(JSON.stringify(firsts.length ? [now, whomOf, firsts.map((p) => p.id)] : [now, whomOf])).digest("hex"); if (last?.body.over === over) continue;
    const t = await toldBy(source), at = new Map(t.premises.map((p, i) => [p.id, i])), told_ = (id) => !String(id).startsWith("computed:");
    // a set is the same set when it holds the same claims (the claim's fingerprint and polarity), whichever sayings made them: the same thing told again is no new contradiction
    const name = (ids) => [...new Set(ids.map((id) => (byId.has(id) ? `${byId.get(id).body.filed ?? byId.get(id).body.key}:${byId.get(id).body.polarity}` : String(id) /* a premise from the first thing laid is no entry here: it is named by where it stands in that read */)))].sort().join("|");
    const stood = cannotStand([...firsts, ...t.premises]), cores = stood.map((core) => core.map((p) => p.id).sort((a, b) => at.get(a) - at.get(b))), was = new Set((last?.body.clash ?? []).map(name));
    const found = cores.filter((ids, i) => !was.has(name(ids.filter(told_))) && cores.findIndex((x) => name(x.filter(told_)) === name(ids.filter(told_))) === i).map((ids) => ({ clash: ids.filter(told_), completed: ids.filter(told_).at(-1) ?? null }));
    const sums = t.computed.filter((x) => cores.some((ids) => ids.includes(x.id))).map((x) => ({ expression: x.expression, value: x.value, by: x.by, of: x.of }));
    // WHAT WAS TOLD AS SO AGAINST WHAT WAS TOLD MUST BE (breaks()): `broken` is every such wrong as things stand, `broke` those not in the entry before, each with the telling that completed it
    const broken = stood.broken.map((b) => ({ demand: b.demand, by: b.by.filter(told_), ...(saidOf.has(b.demand) ? { first: true, ...saidOf.get(b.demand) } : {}) })).filter((b) => b.by.length), wasBroken = new Set((last?.body.broken ?? []).map((b) => name([b.demand, ...b.by]))), broke = broken.filter((b) => !wasBroken.has(name([b.demand, ...b.by]))).map((b) => ({ ...b, completed: [b.demand, ...b.by].sort((x, y) => (at.get(x) ?? -1) - (at.get(y) ?? -1)).at(-1) }));
    wrote.push(P.weave(h, { cell: KINDS.told_together, kind: "told_together", addr: `told_together:${source}`, of: [...new Set([...cores.flat().filter(told_), ...broken.flatMap((b) => [b.demand, ...b.by]).filter((id) => byId.has(id)), ...(laidAs && broken.some((b) => b.first) ? [laidAs] : [])])], body: { source, over, heard: now.length, read: t.premises.length - t.computed.length, stands: !cores.length, clash: cores.map((ids) => ids.filter(told_)), found, ...(broken.length ? { broken, broke } : {}), ...(sums.length ? { computed: sums } : {}), by: "janus proof-search.js (resolution over what the asker told; the fewest that cannot all hold)" } }));
  }
  // WHEN THE SAYING A CLAUSE IS OF WAS HEARD, off the log: observation → held text → the reader's read of the sentence → the instance's saying (clock.mjs)
  const clockOf = (obs) => { const held = byId.get(obs?.body.held); for (const id of held?.of ?? []) { const s = byId.get(byId.get(id)?.body.saying); if (s?.body.clock) return { clock: s.body.clock, saying: s }; } return null; };
  for (const q of clauses.filter((c) => (c.body.act ?? "statement") !== "statement" && c.body.relation === "root" && !done.has(c.id))) {
    const obs = byId.get(q.body.observation), rec = obs?.body.records?.[q.body.record], addr = (pol) => `inference:${pol}|${q.body.key}`;
    // WHAT KIND OF THING IS ASKED, when nothing told settles it (read from features only; it changes no verdict, it says why there is nothing to answer from):
    //   asker         someone in the asked saying is the one asking (Person=1): only the asker's own word could settle it
    //   here_and_now  it is said in the present (Tense=Pres) with a pointing adverb in it (ADV, PronType=Dem): it asks about the place and moment of the talk, which no saying holds
    // DECLARED: a pointing adverb that points back into the talk ("who lives there?") is taken the same way; a word for the moment the reader gives no such feature ("today") is not seen.
    const everyQ = [...(q.body.meaning?.nodes ?? []), ...(q.body.meaning?.markers ?? [])], about = everyQ.some((x) => feat(x, "Person") === "1" && feat(x, "PronType") === "Prs") ? "asker" : everyQ.some((x) => x.upos === "ADV" && feat(x, "PronType") === "Dem") && everyQ.some((x) => feat(x, "Tense") === "Pres") ? "here_and_now" : null;
    const qm = meant(q), whom = [...qm.taken]; // whom the asked saying's pronouns are taken for; what is told may add its own below
    // THE QUESTION LAID ON WHAT WAS TOLD (open-place.mjs), wherever the ways of this organ came to nothing: any place of a doing may be the open one. What it finds is an inference like the others, resting on
    // the tellings it was laid on and on each belief about whom a word is on; what stood in its way is said with the rest (`laid`). Not over a contradiction, nor over a count that may have changed.
    // SHE ANSWERS ONLY WHAT SHE HAS UNDERSTOOD WHOLE (owner, 2026-12-27). A word of the question that no telling used here accounts for, or a telling that
    // shares a word with the question and could not be read, holds the answer, and the hold says which. "Are Juniper and Pip goats?" was answered yes from
    // "Juniper is a goat." with Pip never looked at. DECLARED: words are the doing's and the beings' (the meaning's nodes, the asking word aside), matched by
    // dictionary form; an unread telling that shares no word with the question holds nothing. A word read as the order asked after ("last", "antes")
    // is accounted for by the order the tellings were laid in, whatever words they told it by.
    const held = (used, defined = [], byOrder = []) => {
      const whether = whetherWords(qm.meaning);
      const asked = (qm.meaning?.nodes ?? []).filter((n) => n.upos !== "PUNCT" && !whether.has(n.key) && !asksBy(n) && feat(n, "PronType") !== "Rel");
      const surface = (c) => byId.get(c.body.observation)?.body.records?.[c.body.record]?.surface, lines = (sf) => (sf?.lines ?? []).map((l) => l.split("\t"));
      const own = new Map(lines(rec?.surface).map((x) => [Number(x[0]), x[1]])), written = new Map(Object.entries(rec?.surface?.keyOfId ?? {}).map(([id, key]) => [key, own.get(Number(id))]));
      const gaps = [];
      if (used && !used.some((id) => String(id).startsWith("computed:"))) {
        const had = new Set(used.flatMap((id) => { const c = byId.get(id); if (!c?.body.meaning) return []; const m = meant(c).meaning; return [...m.nodes, ...(m.markers ?? [])].map((x) => lo(x.lemma)); }).concat(defined.flatMap((s) => s.words ?? [s.from, s.to])));
        for (const n of asked) if (!had.has(lo(n.lemma)) && !byOrder.includes(n.key)) gaps.push({ gap: "not_understood_whole", word: written.get(n.key) ?? n.lemma });
      }
      const words = new Set(asked.flatMap((n) => N.of(lo(n.lemma))));
      for (const c of toldOf.get(q.body.source) ?? []) { if (used?.includes(c.id)) continue; const cm = meant(c); if (!cm.open.length && !formOf(cm.meaning, { cues, polarity: c.body.polarity, order: orderOf(c) }).gap) continue;
        const sf = surface(c); if (lines(sf).some((x) => words.has(lo(x[1])) || words.has(lo(x[2])))) gaps.push({ gap: "not_understood_whole", said: sf.text }); }
      return gaps;
    };
    const laid = () => { const at = (t, k) => (t ? beliefAt(t.observation, t.record, k) : beliefAt(q.body.observation, q.body.record, k)), r = openPlace({ meaning: rec?.taken?.meaning ?? rec?.meaning ?? q.body.meaning, polarity: q.body.polarity, told: toldFrom(clauses.filter((c) => c.body.source === q.body.source && (c.body.act ?? "statement") === "statement"), byId), whomAt: at, cues, whenOf, support: isSupport(q.body.language), weigh: (t) => weightOfTelling(byId.get(t.id)) }); if (r.verdict === "open") return { laid: r };
      const hold = held(r.used); if (hold.length) return { verdict: "open", gaps: hold };
      const used = r.used.map((id) => byId.get(id)), polarity = r.verdict === "denied" ? "deny" : "affirm", asOf = r.rests.map((id) => byId.get(id)).map((e) => ({ word: e.body.word, as: lo(e.body.to), said: e.body.to, standing: e.body.standing, belief: e.body.possible?.[0]?.belief ?? null, entry: e.id }));
      const body = { key: q.body.key, polarity, supports: [{ premises: used.map((c) => ({ key: c.body.key, polarity: c.body.polarity })) }], asked: q.id, source: q.body.source, ...(asOf.length ? { whom: asOf } : {}), row: "X2", by: "janus open-place.mjs (the question laid on what was told)", place: r.place, ...(r.askers_own ? { askers_own: r.askers_own } : {}), rests: r.used, unread: [], ...(r.weightless ? { weightless: true, drawn: r.drawn } : {}) };
      return { wrote: sealed(h, { cell: KINDS.inference, kind: "inference", addr: addr(polarity), of: [q.id, ...r.used, ...r.rests], body: { ...body, ...(r.verdict === "filled" ? { method: "search", fillers: r.fillers, tried: [] } : r.verdict === "count" ? { method: "quantity", thing: r.thing, value: r.value, expression: r.value, each: [], reading: null } : { method: "deduction", proof: null }) } }) }; };
    const none = (why0) => { let why = why0; if (why.verdict !== "clash" && !(why.gaps ?? []).some((g) => g.gap === "a_count_may_have_changed")) { const x = laid(); if (x.wrote) { wrote.push(x.wrote); return; } why = { ...why, ...x }; } const mine = clauses.filter((c) => c.body.source === q.body.source && toldAsSo(c)), headOf = (m) => m?.arcs?.find((a) => a.from == null)?.to, denied = (c) => (k) => clauses.some((x) => x.body.observation === c.body.observation && x.body.record === c.body.record && headOf(x.body.meaning) === k && x.body.polarity === "deny"), cf = why.verdict === "clash" ? null : withoutTheCause({ meaning: qm.meaning, denied: denied(q), told: mine.map((c) => ({ id: c.id, meaning: meant(c).meaning, denied: denied(c) })), cues }); if (cf?.follows !== undefined) { const used = cf.rests.map((id) => byId.get(id)).filter(Boolean), w = whetherBy(cf.follows ? "affirm" : "deny", tellingsOf(cf.rests)), polarity = w.polarity; wrote.push(sealed(h, { cell: KINDS.inference, kind: "inference", addr: addr(polarity), of: [q.id, ...new Set(cf.rests)], body: { key: q.body.key, polarity, supports: [{ premises: used.map((c) => ({ key: c.body.key, polarity: c.body.polarity })) }], asked: q.id, source: q.body.source, method: "counterfactual", row: "X2", by: "janus told-causes.mjs (causal-model.js: abduction, action, prediction on the told cause)", rests: cf.rests, unread: [], ...w.less } })); return; } if (cf) why = { ...why, verdict: "open", gaps: [{ gap: cf.gap }], because: cf.rests }; if (why.verdict === "open" && !(why.gaps ?? []).length) { const hold = held(null); if (hold.length) why = { ...why, gaps: hold }; }
      // WHY, AND NO REASON WAS TOLD: where the ones it happened to differ, in what was told, from the ones it did not. No answer: a thing to test, and it is written as one
      if (["open", "unread"].includes(why.verdict)) { const w = whereTheyDiffer({ meaning: qm.meaning, told: toldFrom(clauses.filter((c) => c.body.source === q.body.source && (c.body.act ?? "statement") === "statement"), byId) }); if (w) { const { gap = "no_reason_told", ...rest } = w; why = { ...why, verdict: "open", gaps: [{ gap }], why: rest }; }
        // how to test it, asked next: the last thing this asker was left without a reason for, and what was told to differ
        else if (testAsked(qm.meaning, { answers })) { known?.(); const last = P.entries(h).findLast((e) => e.kind === "unanswered" && e.body.source === q.body.source && e.body.why); if (last) why = { ...why, verdict: "open", gaps: [{ gap: "how_to_test_it" }], why: { ...last.body.why, how: true, about: last.id } }; } }
      if (was.has(q.id)) return; // still open, and said so already
      wrote.push(P.weave(h, { cell: KINDS.unanswered, kind: "unanswered", addr: `unanswered:${q.id}`, of: [q.id, ...new Set(whom.map((x) => x.entry))], body: { asked: q.id, source: q.body.source, key: q.body.key, ...(whom.length ? { whom } : {}), ...(about ? { about } : {}), ...why } })); };
    // WHAT TIME IS ASKED NOW is answered from when the saying was heard, before anything told is reasoned from. With no dictionary nothing is read of the words (hyperlexicon.mjs rule).
    const heard = q.body.act === "question" && answers ? clockOf(obs) : null, qRaw = rawOf.get(q.id);
    if (heard) { const sensesNow = (w) => words_.get(w) ?? []; let now = asksNow(qRaw.body.meaning, { language: q.body.language, senses: sensesNow, taken: qm.taken }); known?.();
      if (!now && english) { now = idiom(rec?.surface?.text, words_, english); known?.(); }
      const value = now ? written(heard.clock, now.gives, q.body.language) : null;
      if (value) { wrote.push(sealed(h, { cell: KINDS.inference, kind: "inference", addr: addr("affirm"), of: [q.id, heard.saying.id], body: { key: q.body.key, polarity: "affirm", supports: [{ premises: [] }], asked: q.id, source: q.body.source, method: "clock", by: "janus clock.mjs (when the saying was heard, as the standard writes it)", gives: now.gives, named_by: now.by, value, heard: heard.clock } })); continue; } }
    if (qm.open.length) { none({ verdict: "open", gaps: qm.open.map((x) => ({ gap: "whom_is_open", word: `${x.word}: ${x.possible.join(", ")}` })), heard: 0 }); continue; }
    // Q1: a sum that was said
    let sum = { gap: "no_engine_handed_in" };
    const whether = (q.body.act ?? "") === "question" && ![...rec?.meaning.nodes ?? [], ...rec?.meaning.markers ?? []].some((x) => asksBy(x));
    if (engines.length && answers && rec) { try { sum = await reckon(rowsOf(rawOf.get(q.body.observation).body.records[q.body.record]), { engines, answers: words_, english, whether, line: (rec.surface?.lines ?? []).map((l) => l.split("\t")).map((c) => ({ id: Number(c[0]), form: c[1], upos: c[3] })) }); known?.(); } catch (e) { if (e?.pending) throw e; sum = { gap: "reckoning_failed", why: String(e?.message ?? e).slice(0, 160) }; } }
    if (!sum.gap) { wrote.push(sealed(h, { cell: KINDS.inference, kind: "inference", addr: addr("affirm"), of: [q.id], body: { key: q.body.key, polarity: "affirm", supports: [{ premises: [] }], asked: q.id, source: q.body.source, method: "computation", row: "Q1", by: sum.engine, expression: sum.expression, value: sum.value, givers: sum.givers, worked: sum.worked, tried: sum.tried } })); continue; }
    // X2, Q2: a claim that is asked, from what the asker said
    // a sum was said but not worked (a word no engine reads, a reach both ways): that is the answer; the numbers are not then reasoned about as beings
    if (["operation_contested", "reach_contested", "engine_refused", "not_a_yes_or_no"].includes(sum.gap) || (!["no_sum_said", "no_engine_handed_in"].includes(sum.gap) && rec?.meaning.nodes.some((x) => x.upos === "NUM"))) { none({ verdict: "unread", gaps: [{ sum }] }); continue; }
    // Q1 over what was told: HOW MANY of a thing someone has, from the numbers told of each one asked about; several asked about together are added by an engine
    let qa = quantityOf(qm.meaning, { answers }); known?.();
    // "How many are left?" names no one: it is asked of the one whose count was told, where only one was told of and some of them passed on since. Whom it was taken for goes with the answer.
    const left = qa ? null : remainsAsked({ ...qm.meaning, nodes: qm.meaning.nodes.map((n) => ({ ...n, form: rec ? rowsOf(rec).find((x) => x.key === n.key)?.form : null })) }, { answers }); known?.();
    if (left) { const all = (toldOf.get(q.body.source) ?? []).map((c) => { const cm = meant(c); return { cm, t: quantityOf(rehung(cm.meaning), { answers }) }; }).filter((x) => x.t && !x.t.asked && x.t.thing === left.thing), had = all.filter((x) => x.t.plain && x.t.of.length === 1); known?.();
      if (had.length < all.length && new Set(had.map((x) => `${x.t.of[0]}|${x.t.pred}`)).size === 1) qa = { pred: had[0].t.pred, of: had[0].t.of, thing: left.thing, plain: true, asked: true, taken: had[0].t.of[0] }; }
    if (qa?.asked) { const mine = clauses.filter((c) => toldAsSo(c) && c.body.source === q.body.source), told = mine.map((c) => { const cm = meant(c); return { c, cm, t: quantityOf(rehung(cm.meaning), { answers }) }; }).filter((x) => x.t && !x.t.asked && x.t.thing === qa.thing); known?.();
      const same = told.filter((x) => x.t.pred === qa.pred && (x.t.time ?? "") === (qa.time ?? "") && x.t.plain && x.t.of.length === 1), other = told.filter((x) => !same.includes(x));
      // a word that may stand for more than one ("they"): of those Penelope keeps as possible, the ones a count of this thing was told of are the ones it is read as, and that reading is named
      const mq = qm.meaning, nq = new Map(mq.nodes.map((n) => [n.key, n])), hq = mq.nodes.find((n) => !mq.arcs.some((a) => a.to === n.key && nq.has(a.from)))?.key, sq = mq.arcs.filter((a) => a.from === hq).find((a) => a.karaka === "kartṛ") ?? mq.arcs.filter((a) => a.from === hq).find((a) => base(a.rel) === "nsubj"), ofKeys = sq ? [sq.to, ...mq.arcs.filter((a) => a.from === sq.to && base(a.rel) === "conj").map((a) => a.to)] : []; // the keys of the ones it is asked of, in quantityOf's own order
      const asOf = qa.of.flatMap((who, i) => { const e = ofKeys[i] ? qm.many.get(ofKeys[i]) : null; if (!e) return [who]; const got = [...new Set(e.body.possible.map((x) => lemmaOfForm(q.body.source, x.word)))].filter((w) => same.some((x) => x.t.of[0] === w)).sort((a, b) => same.findIndex((x) => x.t.of[0] === a) - same.findIndex((x) => x.t.of[0] === b)); /* in the order they were told of */ if (!got.length) return [who]; whom.push({ word: e.body.word, as: got.join(", "), said: got.map((g) => e.body.possible.find((x) => lemmaOfForm(q.body.source, x.word) === g).word).join(" and "), standing: "many", belief: null, entry: e.id }); return got; });
      const per = asOf.map((who) => ({ who, said: same.filter((x) => x.t.of[0] === who) }));
      const lacking = per.filter((p) => !p.said.length).map((p) => p.who), differing = per.filter((p) => new Set(p.said.map((x) => x.t.value)).size > 1).map((p) => p.who);
      // a saying of the same thing with a number in it, under another verb or with more to it ("gave Mary 2 apples"), may have changed the count: it is not reasoned with yet, so nothing is answered past it
      // WHAT WAS PASSED ON SINCE ("Tom has 12 apples. He gives 5 apples to Mary."): the last count told of the one asked about, and after it so many of the same thing that passed from them or to them (movedOf).
      // The sum is given with what it supposes, that they went with the doing, and with the count if they did not: both stand on the log, and neither is held over the other. Every telling with a number of
      // this thing must be one or the other, or nothing is answered.
      if (other.length && asOf.length === 1) {
        const who = asOf[0], has = told.filter((x) => x.t.pred === qa.pred && x.t.plain && x.t.of.length === 1 && !x.cm.open.length && x.t.time !== "fut: "), start = has.filter((x) => x.t.of[0] === who).at(-1), later = start ? told.filter((x) => mine.indexOf(x.c) > mine.indexOf(start.c) && !has.includes(x)) : [], moves = later.map((x) => ({ x, m: x.cm.open.length ? null : movedOf(x.cm.meaning, { answers, cues }) })), own = moves.filter(({ m }) => m && (m.from === who) !== (m.to === who)); known?.();
        const E = engines.find((e) => e.fns.get("add")?.infix && e.fns.get("subtract")?.infix), rests_ = told.filter((x) => !has.includes(x) && !later.includes(x));
        if (start && E && own.length && moves.every(({ m }) => m) && !rests_.length) {
          const expression = [start.t.value, ...own.map(({ m }) => `${E.fns.get(m.from === who ? "subtract" : "add").infix} ${m.value}`)].join(" "); let v; try { v = await E.evaluate(expression); } catch (e) { v = { refused: String(e?.message ?? e) }; }
          if (!v.refused && !(v.number < 0)) { const used = [start.c, ...own.map(({ x }) => x.c)], w = valueBy([[v.value, used], ...(String(start.t.value) === String(v.value) ? [] : [[start.t.value, [start.c]]])]); /* the two counts held here are the candidates: with what passed on, and without */ for (const { cm } of [start, ...own.map(({ x }) => x)]) for (const t of cm.taken) if (!whom.some((w) => w.entry === t.entry)) whom.push(t);
            wrote.push(sealed(h, { cell: KINDS.inference, kind: "inference", addr: addr("affirm"), of: [q.id, ...used.map((c) => c.id), ...new Set(whom.map((x) => x.entry))], body: { key: q.body.key, polarity: "affirm", supports: [{ premises: used.map((c) => ({ key: c.body.key, polarity: c.body.polarity })) }], asked: q.id, source: q.body.source, ...(whom.length ? { whom } : {}), method: "quantity", row: "Q1", by: E.name, thing: qa.thing, expression, value: w.value, each: [{ who, value: w.value }], rests: used.map((c) => c.id), reading: null, ...w.less, ...(qa.taken ? { asked_of: nameWords({ used: [start.c.id], who }, byId).words ?? who } : {}), supposes: { moved: own.map(({ x }) => x.c.id), otherwise: start.t.value } } })); continue; } }
      }
      if (other.length) { none({ verdict: "unread", gaps: [{ gap: "a_count_may_have_changed" }], unread: other.map((x) => ({ clause: x.c.id, gap: "not_reasoned_with_yet" })) }); continue; }
      if (lacking.length || differing.length) { none({ verdict: lacking.length ? "open" : "clash", gaps: [{ gap: lacking.length ? "no_number_told_of" : "two_numbers_told_of", word: (lacking.length ? lacking : differing).join(", ") }], heard: same.length, ...(differing.length ? { clash: per.flatMap((p) => p.said.map((x) => x.c.id)) } : {}) }); continue; }
      const vals = per.map((p) => p.said[0].t.value), used = per.map((p) => p.said[0].c); let total = { value: vals[0], expression: vals[0], by: "what was told" };
      if (vals.length > 1) { const E = engines.find((e) => e.fns.get("add")?.infix); if (!E) { none({ verdict: "unread", gaps: [{ gap: "no_engine_adds" }] }); continue; } const expression = vals.join(` ${E.fns.get("add").infix} `); let v; try { v = await E.evaluate(expression); } catch (e) { v = { refused: String(e?.message ?? e) }; } if (v.refused) { none({ verdict: "unread", gaps: [{ gap: "engine_refused" }] }); continue; } total = { value: v.value, expression, by: E.name }; }
      // the numbers held here are the candidates: the one answered with, and each one's own where several were added
      const w = valueBy([[total.value, used], ...per.filter((p) => String(p.said[0].t.value) !== String(total.value)).map((p) => [p.said[0].t.value, [p.said[0].c]])].filter(([v], i, all) => all.findIndex(([u]) => String(u) === String(v)) === i));
      wrote.push(sealed(h, { cell: KINDS.inference, kind: "inference", addr: addr("affirm"), of: [q.id, ...used.map((c) => c.id), ...new Set(whom.map((x) => x.entry))], body: { key: q.body.key, polarity: "affirm", supports: [{ premises: used.map((c) => ({ key: c.body.key, polarity: c.body.polarity })) }], asked: q.id, source: q.body.source, ...(whom.length ? { whom } : {}), ...w.less, method: "quantity", row: "Q1", by: total.by, thing: qa.thing, expression: total.expression, value: w.value, each: per.map((p) => ({ who: p.who, value: p.said[0].t.value })), rests: used.map((c) => c.id), reading: vals.length > 1 ? "each one's count taken as their own, and added" : null } })); continue; }
    const f = formOf(qm.meaning, { cues, polarity: q.body.polarity, order: orderOf(q) });
    if (f.gap) { none({ verdict: "unread", gaps: [f, ...(sum.gap === "no_sum_said" ? [] : [{ sum }])] }); continue; }
    let { premises, unread, toldWhom, computed } = await toldBy(q.body.source);
    let r = follows(premises, f.form, f.less);
    // A TALK SHE KNOWS THIS ONE TO BE. Which earlier talk this is, is Penelope's belief on this log (her `penelope.same_talk`; the newest for this asker stands), not janus's. A question
    // its own talk leaves open is asked once more of that talk's tellings together with its own, and of no other talk's: another talk's farmer may be another farmer. What is drawn
    // then names her belief and rests on it, so a changed belief is a changed ground. With no such entry nothing here is done.
    const same = sameTalk.get(q.body.source), carried = [];
    if (r.verdict === "open" && same?.body.also?.length) { const wide = { premises: [...premises], unread: [...unread], toldWhom: new Map(toldWhom), computed: [...computed] };
      for (const [n, src] of same.body.also.entries()) { if (src === q.body.source) continue; const t = await toldBy(src), re = (id) => (String(id).startsWith("computed:") ? `computed:${n + 1}:${id.slice(9)}` : id);
        wide.premises.push(...t.premises.map((x) => ({ ...x, id: re(x.id) }))); wide.unread.push(...t.unread); wide.computed.push(...t.computed.map((x) => ({ ...x, id: re(x.id) }))); for (const [k, v] of t.toldWhom) wide.toldWhom.set(k, v); }
      const rw = follows(wide.premises, f.form, f.less); if (["follows", "denied", "filled"].includes(rw.verdict)) { r = rw; ({ premises, unread, toldWhom, computed } = wide); carried.push(same); } }
    // A KIND UNDER A KIND, off the dictionary (told-kinds.mjs): only where the tellings leave open whether something is a thing of a named kind. The steps go to the same
    // proof as sayings of every one of a kind; what rests on them says so.
    let dictionary = [];
    const headOf_ = (m) => { const has = new Set((m?.nodes ?? []).map((n) => n.key)); return m?.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && has.has(a.from))); }, asked_ = headOf_(qm.meaning);
    if (r.verdict === "open" && answers?.kinds && (f.form.one ?? f.form.every) !== undefined && asked_?.upos === "NOUN" && f.form.pred === lo(asked_.lemma)) {
      const seeds = premises.flatMap((p) => { const c = byId.get(p.id), m = c ? meant(c).meaning : null, n = m ? headOf_(m) : null; if (n?.upos !== "NOUN" || p.form.deny || p.form.when || (p.form.one !== f.form.one) || (p.form.every !== f.form.every)) return []; /* only what was told of the one asked about */ return [{ word: lo(n.lemma), one: (m.markers ?? []).some((x) => x.attachedTo === n.key && base(x.rel) === "det" && feat(x, "Definite") === "Ind") }]; });
      const steps = seeds.length ? kindPath(seeds, f.form.pred, answers.kinds) : null; known?.();
      if (steps) { const more = steps.map((s, i) => ({ id: `dictionary:${i}`, key: `dictionary:${s.from}:${s.to}`, polarity: "affirm", less: [], dictionary: s, form: { every: s.from, pred: s.to, deny: false } })), rk = follows([...premises, ...more], f.form, f.less);
        if (["follows", "denied"].includes(rk.verdict)) { r = rk; premises = [...premises, ...more]; dictionary = steps; } }
    }
    // WHAT THE FIRST THING LAID HOLDS OF EVERY ONE ("Everyone has the right to education"), only where what was told, and the dictionary, leave the question open: it goes to the same proof as the tellings, and
    // what rests on it says so (`ground`: its sentence as written and its place in the pinned text). It is no entry of this log and no telling of the asker's.
    let ground = [];
    if (r.verdict === "open" && groundFacts.length) { const rg = follows([...premises, ...groundFacts], f.form, f.less); if (["follows", "denied"].includes(rg.verdict) && rg.used.some((id) => groundFacts.some((g) => g.id === id))) { r = rg; premises = [...premises, ...groundFacts]; ground = groundFacts.filter((g) => rg.used.includes(g.id)); } }
    const pk = new Map(premises.map((p) => [p.id, p]));
    for (const id of r.used ?? []) for (const t of toldWhom.get(id) ?? []) if (!whom.some((x) => x.entry === t.entry)) whom.push(t);
    const W = { ...(whom.length ? { whom } : {}), ...(carried.length ? { carried: { from: carried[0].body.also, belief: carried[0].id } } : {}), ...(r.apart ? { apart: r.apart.filter((id) => !pk.get(id)?.form.fact) } : {}) }, restsOn = [...new Set([...whom.map((x) => x.entry), ...carried.map((e) => e.id)])]; // `apart`: tellings that cannot all be true, which this answer does not rest on
    if (["filled", "follows", "denied"].includes(r.verdict)) { /* the one asked about is one of every one: a saying of every one speaks of them, though it does not name them */ const askedOne = ground.some((g) => g.form.everyone) ? (() => { const m = qm.meaning, hd = m?.arcs.find((a) => a.from == null)?.to, sa = m?.arcs.find((a) => a.from === hd && base(a.rel) === "nsubj"), under = (x, acc = []) => { acc.push(x); for (const a of m.arcs) if (a.from === x) under(a.to, acc); return acc; }, keys = sa ? new Set(under(sa.to)) : new Set(); return [...(m?.nodes ?? []).filter((n) => keys.has(n.key)), ...(m?.markers ?? []).filter((x) => keys.has(x.attachedTo))].map((x) => lo(x.lemma)); })() : [];
      const hold = held(r.used, [...dictionary, ...ground.map((g) => ({ words: [...g.words, ...(g.form.everyone ? askedOne : [])] }))], f.form.byOrder); if (hold.length) { none({ verdict: "open", gaps: hold, heard: premises.length - computed.length }); continue; } }
    if (r.verdict === "filled") { /* each one tried in the asked place is a candidate (whoFills: every one named), resting on the tellings it follows of them from; one of whom nothing followed rests on none */
      const names = [...new Set([...r.fillers.map((f) => f.who), ...(r.tried ?? [])])], d = tellingsOf(r.used, pk).length ? draw(names, (who) => weightOf(tellingsOf(r.fillers.find((f) => f.who === who)?.used, pk))) : { weightless: false }, fillers = d.weightless ? [r.fillers.find((f) => f.who === d.pick) ?? { who: d.pick, used: [] }] : r.fillers, less = d.weightless ? { weightless: true, drawn: names } : {};
      wrote.push(sealed(h, { cell: KINDS.inference, kind: "inference", addr: addr("affirm"), of: [q.id, ...r.used.filter((id) => !pk.get(id).form.fact), ...restsOn], body: { key: q.body.key, polarity: "affirm", supports: [{ premises: r.used.filter((id) => !pk.get(id).form.fact).map((id) => ({ key: pk.get(id).key, polarity: pk.get(id).polarity })) }], asked: q.id, source: q.body.source, ...W, method: "search", row: "X2", by: r.place === "said" ? "janus follows.mjs (what the asker said of the thing named)" : "janus proof-search.js (each one named was tried in the asked place)", ...(r.place ? { place: r.place, saidOf: r.of } : {}), ...less, fillers: fillers.map((f) => ({ who: f.who, ...(r.place === "said" && f.used.length ? { words: saidWords(byId.get(f.used[0]), byId) } : nameWords(f, byId)), rests: f.used.filter((id) => !pk.get(id).form.fact) })), tried: r.tried, rests: r.used.filter((id) => !pk.get(id).form.fact && !pk.get(id).dictionary && !pk.get(id).ground), unread } })); continue; }
    if (r.verdict === "follows" || r.verdict === "denied") { const w = whetherBy(r.verdict === "follows" ? "affirm" : "deny", tellingsOf(r.used, pk)), polarity = w.polarity;
      wrote.push(sealed(h, { cell: KINDS.inference, kind: "inference", addr: addr(polarity), of: [q.id, ...r.used.filter((id) => !pk.get(id).form.fact && !pk.get(id).dictionary && !pk.get(id).ground), ...restsOn], body: { key: q.body.key, polarity, ...W, ...w.less, ...(dictionary.length ? { dictionary } : {}), ...(ground.length ? { ground: ground.map((g) => g.ground) } : {}), computed: r.used.filter((id) => pk.get(id).form.fact).map((id) => { const x = pk.get(id); return { expression: x.expression, value: x.value, by: x.by, of: x.of }; }), supports: [{ premises: r.used.filter((id) => !pk.get(id).form.fact && !pk.get(id).dictionary && !pk.get(id).ground).map((id) => ({ key: pk.get(id).key, polarity: pk.get(id).polarity })) }], asked: q.id, source: q.body.source, ...(r.setAside ? { setAside: r.setAside } : {}), ...(r.method === "default" ? { method: "default", row: "N3", by: "janus default-logic.js (skeptical inheritance: the more specific rule wins)", path: r.path, sign: r.sign, overridden: r.overridden } : { method: "deduction", row: f.form.every || f.form.some ? "Q2" : "X2", by: "janus proof-search.js (resolution; the steps by its proof finder)", asRule: r.used.some((id) => pk.get(id).form.generic) }), ...(r.methods ? { methods: r.methods } : {}), ...(r.used.some((id) => { const x = pk.get(id).form; return x.when || x.any || x.all; }) ? { wordsBy: cues?.giver ?? null } : {}), rests: r.used.filter((id) => !pk.get(id).form.fact && !pk.get(id).dictionary && !pk.get(id).ground), proof: r.proof, unread } })); }
    else none({ verdict: r.verdict, ...(r.method ? { method: r.method } : {}), ...(r.gap ? { gaps: [{ gap: r.gap }] } : {}), ...(r.gap && r.used?.length && r.verdict !== "clash" ? { looked_at: r.used.filter((id) => !pk.get(id)?.form.fact) } : {}), ...(r.verdict === "clash" ? { clash: r.used.filter((id) => !pk.get(id)?.form.fact), bears: r.bears ?? null } : {}), ...(r.apart ? { apart: W.apart } : {}), heard: premises.length - computed.length, unread });
  }
  return wrote;
}
