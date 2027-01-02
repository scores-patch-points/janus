// open-place.test.mjs — a question laid on what was told. Run: node --test native/organs/open-place.test.mjs
// The readings below are written out by hand as the reader gives them (its rows, relations, features and kāraka), so the test needs no reader and no log.
import { test } from "node:test"; import assert from "node:assert/strict";
import { openPlace, toldFrom } from "./open-place.mjs"; import { whenOf } from "./follows.mjs";

/** rows "id form lemma UPOS Feat=Val|… head rel kāraka?" → a record with its meaning, and the clauses janus cut from it: { head id: { polarity, asserted, main } } */
const MARK = new Set(["case", "mark", "aux", "cop", "det", "cc", "punct"]);
function read(text) {
  const rows = text.trim().split("\n").map((l) => l.trim().split(/\s+/)).map(([id, form, lemma, upos, feats, head, rel, karaka, via]) => ({ id: +id, key: `n${id}`, form, lemma, upos, feats: feats === "_" ? [] : feats.split("|").map((f) => { const [name, value] = f.split("="); return { name, value }; }), head: +head, rel, karaka, via }));
  const isMark = (r) => MARK.has(r.rel.split(":")[0]);
  const meaning = { nodes: rows.filter((r) => !isMark(r)).map(({ key, lemma, upos, feats }) => ({ key, lemma, upos, feats, markers: [] })), markers: rows.filter(isMark).map(({ key, lemma, upos, feats, rel, head }) => ({ key, lemma, upos, feats, rel, attachedTo: `n${head}` })),
    arcs: rows.filter((r) => !isMark(r)).map((r) => ({ from: r.head ? `n${r.head}` : null, to: r.key, rel: r.rel, ...(r.karaka ? { karaka: r.karaka, karakaVia: r.via ?? "relation" } : {}) })) };
  return { meaning, surface: { text: rows.map((r) => r.form).join(" "), keyOfId: Object.fromEntries(rows.map((r) => [r.id, r.key])), lines: rows.map((r) => [r.id, r.form, r.lemma, r.upos, "_", "_", r.head, r.rel, "_", "_"].join("\t")) } };
}
const talk = (...said) => { const byId = new Map(), clauses = []; said.forEach(([text, heads], i) => { const rec = read(text), o = `o${i}`; byId.set(o, { id: o, body: { records: [rec] } });
  for (const [head, c] of Object.entries(heads)) clauses.push({ id: `${o}.${head}`, body: { observation: o, record: 0, relation: c.main === false ? "ccomp" : "root", polarity: c.deny ? "deny" : "affirm", asserted: c.asserted ?? true, gaps: [...(c.main === false ? [{ gap: "embedded" }] : []), ...(c.hedge ? [{ gap: "not_asserted", hedge: c.hedge }] : [])], meaning: { arcs: [{ from: null, to: `n${head}` }] } } }); }); return toldFrom(clauses, byId); };
const ask = (q, told, { deny = false, held = {}, cues = null } = {}) => openPlace({ meaning: read(q).meaning, polarity: deny ? "deny" : "affirm", told, cues, whenOf, whomAt: (t, key) => { const w = held[`${t ? t.observation : "q"}:${key}`]; return w ? { id: `belief ${w}`, body: { standing: w.standing ?? "held", to: w.to ?? w, possible: w.possible ?? [] } } : null; } });

const PAST = "Mood=Ind|Tense=Past|VerbForm=Fin", INF = "VerbForm=Inf", WHO = "PronType=Int";
const LEO = `1 Leo Leo PROPN Number=Sing 2 nsubj kartṛ
  2 took take VERB ${PAST} 0 root
  3 the the DET _ 4 det
  4 key key NOUN Number=Sing 2 obj karman
  5 from from ADP _ 7 case
  6 the the DET _ 7 det
  7 kitchen kitchen NOUN Number=Sing 2 obl apādāna
  8 on on ADP _ 9 case
  9 Monday Monday PROPN Number=Sing 2 obl kāla time
  10 because because SCONJ _ 12 mark
  11 Ana Ana PROPN Number=Sing 12 nsubj kartṛ
  12 slept sleep VERB ${PAST} 2 advcl hetu`;
const leo = () => talk([LEO, { 2: {}, 12: { main: false } }]);
const WHO_TOOK = `1 Who who PRON ${WHO} 2 nsubj kartṛ
  2 took take VERB ${PAST} 0 root
  3 the the DET _ 4 det
  4 key key NOUN Number=Sing 2 obj karman`;
const did = (who, what = "key", extra = "") => `1 Did do AUX ${PAST} 3 aux
  2 ${who} ${who} PROPN Number=Sing 3 nsubj kartṛ
  3 take take VERB ${INF} 0 root
  4 the the DET _ 5 det
  5 ${what} ${what} NOUN Number=Sing 3 obj karman${extra}`;
const support = (w) => w === "do" || w === "have";
const askS = (q, told, more = {}) => openPlace({ meaning: read(q).meaning, polarity: "affirm", told, whenOf, support, whomAt: () => null, ...more });

test("one act opens every place: who, what, when, where from, why; and the answer rests on the telling", () => {
  const who = ask(WHO_TOOK, leo()); assert.equal(who.verdict, "filled"); assert.equal(who.fillers[0].words, "Leo"); assert.deepEqual(who.used, ["o0.2"]);
  const open = (word, rel, role) => askS(`1 ${word} ${word} ADV ${WHO} 4 advmod ${role}
    2 did do AUX ${PAST} 4 aux
    3 Leo Leo PROPN Number=Sing 4 nsubj kartṛ
    4 take take VERB ${INF} 0 root
    5 the the DET _ 6 det
    6 key key NOUN Number=Sing 4 obj karman`, leo());
  assert.equal(open("When", "advmod", "kāla").fillers[0].words, "on Monday"); assert.equal(open("Why", "advmod", "hetu").fillers[0].words, "Ana slept");
  assert.equal(open("Where", "advmod", "adhikaraṇa").verdict, "open", "no place of that role was told, and the one it was taken from is not where it was done");
});
test("yes when it was told, and nothing when another did it: that Leo took it does not say that Ana did not", () => {
  assert.equal(askS(did("Leo"), leo()).verdict, "follows"); const a = askS(did("Ana"), leo()); assert.equal(a.verdict, "open"); assert.equal(a.gap, "not_shown_to_be_one"); assert.equal(askS(did("Leo", "lamp"), leo()).verdict, "open");
});
test("FALSIFIER: 'Ana says Leo took it' does not answer 'who took it?', nor whether he did", () => {
  const says = talk([`1 Ana Ana PROPN Number=Sing 2 nsubj kartṛ
    2 says say VERB Mood=Ind|Tense=Pres|VerbForm=Fin 0 root
    3 Leo Leo PROPN Number=Sing 4 nsubj kartṛ
    4 took take VERB ${PAST} 2 ccomp
    5 the the DET _ 6 det
    6 key key NOUN Number=Sing 4 obj karman`, { 2: {}, 4: { main: false } }]);
  for (const r of [ask(WHO_TOOK, says), askS(did("Leo"), says)]) { assert.equal(r.verdict, "open"); assert.equal(r.gap, "said_by_someone"); assert.deepEqual(r.near, ["o0.2"]); }
  const mia = talk([LEO.replace("1 Leo Leo", "1 Mia Mia"), { 2: {}, 12: { main: false } }]).map((t) => ({ ...t, id: "o9.2" })); // the same told of another: near for another reason, and not named among what stopped this one
  const mixed = askS(did("Leo"), [...mia, ...says]); assert.equal(mixed.gap, "said_by_someone"); assert.deepEqual(mixed.near, ["o0.2"]);
});
const denied = (extra = "") => talk([`1 Leo Leo PROPN Number=Sing 4 nsubj kartṛ
  2 did do AUX ${PAST} 4 aux
  3 not not PART Polarity=Neg 4 advmod
  4 take take VERB ${INF} 0 root
  5 the the DET _ 6 det
  6 key key NOUN Number=Sing 4 obj karman${extra}`, { 4: { deny: true } }]);
test("a denial told is a no; a denial of more than was asked is not", () => {
  assert.equal(askS(did("Leo"), denied()).verdict, "denied"); const who = ask(WHO_TOOK, denied()); assert.equal(who.verdict, "open", "who did not take it is not who took it");
  assert.equal(askS(did("Leo"), denied("\n  7 on on ADP _ 8 case\n  8 Monday Monday PROPN Number=Sing 4 obl kāla time")).verdict, "open", "not on Monday is not never");
});
test("told both ways is said so, and neither is chosen", () => {
  const both = [...leo(), ...denied().map((t) => ({ ...t, id: "o1.4" }))]; const r = askS(did("Leo"), both); assert.equal(r.verdict, "open"); assert.equal(r.gap, "told_both_ways"); assert.deepEqual(r.near.sort(), ["o0.2", "o1.4"]);
});
test("may take is not took, and a hedge or a condition is no plain telling", () => {
  const may = talk([`1 Leo Leo PROPN Number=Sing 3 nsubj kartṛ
    2 may may AUX VerbForm=Fin 3 aux
    3 take take VERB ${INF} 0 root
    4 the the DET _ 5 det
    5 key key NOUN Number=Sing 3 obj karman`, { 3: { asserted: false, hedge: "possibility" } }]);
  assert.equal(ask(WHO_TOOK, may).verdict, "open"); assert.equal(askS(did("Leo"), may).verdict, "open");
  { const might = talk([`1 Leo Leo PROPN Number=Sing 4 nsubj kartṛ
    2 might might AUX VerbForm=Fin 4 aux
    3 have have AUX ${INF} 4 aux
    4 taken take VERB Tense=Past|VerbForm=Part 0 root
    5 the the DET _ 6 det
    6 key key NOUN Number=Sing 4 obj karman`, { 4: { asserted: false, hedge: "possibility" } }]), r = askS(did("Leo"), might);
    assert.equal(r.gap, "hedge", "it came near, and was told only as what may be"); assert.equal(r.near.length, 1); assert.notEqual(askS(did("Mia"), might).gap, "hedge", "of somebody else it says nothing"); }
  const cues = { giver: "received", connectives: new Map([["if", ["condition"]]]), modals: new Map([["may", ["possibility"]]]), adverbs: new Map([["perhaps", ["possibility"]]]) };
  const perhaps = talk([`${LEO}\n  13 perhaps perhaps ADV _ 2 advmod`, { 2: {} }]); assert.equal(ask(WHO_TOOK, perhaps, { cues }).gap, "hedged");
  const iff = talk([LEO.replace("because because", "if if"), { 2: {} }]); assert.equal(ask(WHO_TOOK, iff, { cues }).gap, "conditional");
});
test("an adverb told and not asked stops a yes: nearly took is not took", () => {
  assert.equal(askS(did("Leo"), talk([`${LEO}\n  13 nearly nearly ADV _ 2 advmod`, { 2: {} }])).gap, "told_with_more_on_it");
});
test("asked who, an adverb nobody weighed keeps the answer to the telling itself, whatever the adverb: no bare name", () => {
  for (const w of ["nearly", "almost", "quickly", "zorply"]) { const r = ask(WHO_TOOK, talk([`1 Leo Leo PROPN Number=Sing 3 nsubj kartṛ
    2 ${w} ${w} ADV _ 3 advmod
    3 took take VERB ${PAST} 0 root
    4 the the DET _ 5 det
    5 key key NOUN Number=Sing 3 obj karman`, { 3: {} }])); assert.equal(r.verdict, "filled"); assert.equal(r.place, "said"); assert.equal(r.fillers[0].words, `Leo ${w} took the key`); }
  const plain = ask(WHO_TOOK, leo()); assert.equal(plain.fillers[0].words, "Leo"); assert.notEqual(plain.place, "said");
});
test("a being is known by its place: an adjective with its own determiner fills it, one without does not", () => {
  const told = (det) => talk([`1 ${det ? "The the DET Definite=Def 2 det" : "The the ADV _ 3 advmod kāla"}
    2 rich rich ADJ Degree=Pos 3 nsubj kartṛ
    3 took take VERB ${PAST} 0 root
    4 the the DET _ 5 det
    5 key key NOUN Number=Sing 3 obj karman`, { 3: {} }]);
  const r = ask(WHO_TOOK, told(true)); assert.equal(r.verdict, "filled"); assert.equal(r.fillers[0].words, "The rich"); assert.equal(ask(WHO_TOOK, told(false)).gap, "not_a_being");
});
test("two who did it: both are named and neither is chosen", () => {
  const two = [...leo(), ...talk([LEO.replace("1 Leo Leo", "1 Mia Mia"), { 2: {} }]).map((t) => ({ ...t, id: "o1.2" }))]; const r = ask(WHO_TOOK, two); assert.equal(r.gap, "several_fill_it"); assert.deepEqual(r.rivals, ["Leo", "Mia"]);
});
const SHE = `1 She she PRON Number=Sing|Person=3|PronType=Prs 2 nsubj kartṛ
  2 took take VERB ${PAST} 0 root
  3 the the DET _ 4 det
  4 key key NOUN Number=Sing 2 obj karman`, ANA = `1 Ana Ana PROPN Number=Sing 2 nsubj kartṛ
  2 slept sleep VERB ${PAST} 0 root`;
test("a pronoun answers only when Penelope holds whom it is on, and the answer rests on that belief", () => {
  const told = talk([ANA, { 2: {} }], [SHE, { 2: {} }]);
  const held = ask(WHO_TOOK, told, { held: { "o1:n1": "Ana" } }); assert.equal(held.verdict, "filled"); assert.equal(held.fillers[0].words, "Ana"); assert.deepEqual(held.rests, ["belief Ana"]);
  assert.equal(ask(WHO_TOOK, told).gap, "whom_is_open");
  const lean = ask(WHO_TOOK, told, { held: { "o1:n1": { to: "Ana", standing: "leaning", possible: [{ word: "Ana" }, { word: "Mia" }] } } }); assert.equal(lean.gap, "whom_is_open"); assert.deepEqual(lean.rivals, ["Ana", "Mia"]);
});
test("how many: the number told of that thing, and not a number told of another", () => {
  const boughs = talk([`1 Greta Greta PROPN Number=Sing 2 nsubj kartṛ
    2 lost lose VERB ${PAST} 0 root
    3 three three NUM NumType=Card 5 nummod
    4 large large ADJ _ 5 amod
    5 boughs bough NOUN Number=Plur 2 obj karman`, { 2: {} }]);
  const q = (thing) => `1 How how ADV ${WHO} 2 advmod
    2 many many ADJ _ 3 amod
    3 ${thing}s ${thing} NOUN Number=Plur 6 obj karman
    4 did do AUX ${PAST} 6 aux
    5 Greta Greta PROPN Number=Sing 6 nsubj kartṛ
    6 lose lose VERB ${INF} 0 root`;
  const r = askS(q("bough"), boughs); assert.equal(r.verdict, "count"); assert.equal(r.value, "three"); assert.equal(askS(q("tree"), boughs).verdict, "open");
});
test("the same act in a language whose asking word is another's: a question of whom in Russian, answered by case and role", () => {
  const told = talk([`1 Лев Лев PROPN Case=Nom|Number=Sing 2 nsubj kartṛ
    2 встретил встретить VERB Mood=Ind|Tense=Past|VerbForm=Fin 0 root
    3 Анну Анна PROPN Case=Acc|Number=Sing 2 obj karman`, { 2: {} }]);
  const r = ask(`1 Кого кто PRON Case=Acc|PronType=Int 2 obj karman
    2 встретил встретить VERB Mood=Ind|Tense=Past|VerbForm=Fin 0 root
    3 Лев Лев PROPN Case=Nom|Number=Sing 2 nsubj kartṛ`, told); assert.equal(r.verdict, "filled"); assert.equal(r.fillers[0].words, "Анну");
});
test("which word asks: one marked relative that hangs on the doing asks; one in a clause that only hangs on the question does not; a helper that asks opens no place", () => {
  const lent = talk([`1 Leo Leo PROPN Number=Sing 2 nsubj kartṛ
    2 lent lend VERB ${PAST} 0 root
    3 Mia Mia PROPN Number=Sing 2 iobj sampradāna
    4 two two NUM NumType=Card 5 nummod
    5 blood blood NOUN Number=Sing 6 compound samāsa
    6 pots pot NOUN Number=Plur 2 obj karman`, { 2: {} }]);
  const whom = askS(`1 To to ADP _ 2 case
    2 whom whom PRON PronType=Rel 5 obl sampradāna
    3 did do AUX ${PAST} 5 aux
    4 Leo Leo PROPN Number=Sing 5 nsubj kartṛ
    5 lend lend VERB ${INF} 0 root`, lent); assert.equal(whom.verdict, "filled"); assert.equal(whom.fillers[0].words, "Mia", "the same place, however the language marks it");
  const many = askS(`1 How how ADV ${WHO} 2 advmod
    2 many many ADJ _ 3 amod
    3 pots pot NOUN Number=Plur 6 obj karman
    4 did do AUX ${PAST} 6 aux
    5 Leo Leo PROPN Number=Sing 6 nsubj kartṛ
    6 lend lend VERB ${INF} 0 root`, lent); assert.equal(many.value, "two", "a number on a part of the thing's name counts the thing");
  const slept = ask(`1 Who who PRON ${WHO} 2 nsubj kartṛ
    2 slept sleep VERB ${PAST} 0 root
    3 when when ADV ${WHO} 5 advmod
    4 Leo Leo PROPN Number=Sing 5 nsubj kartṛ
    5 came come VERB ${PAST} 2 advcl kāla`, talk([ANA, { 2: {} }])); assert.notEqual(slept.gap, "asks_of_two_places");
  assert.equal(askS(`1 Leo Leo PROPN Number=Sing 2 nsubj kartṛ
    2 took take VERB ${PAST} 0 root
    3 mi mi AUX ${WHO} 2 aux
    4 key key NOUN Number=Sing 2 obj karman`, leo(), { support: (w) => w === "mi" }).verdict, "follows");
});
test("that nothing was found is a stop that names what is missing, never 'the text does not say'", () => {
  const r = ask(WHO_TOOK, talk([ANA, { 2: {} }])); assert.deepEqual([r.verdict, r.gap], ["open", "no_such_doing_told"]); assert.equal(ask(WHO_TOOK, []).gap, "nothing_told");
});

// ---- through janus's own step, on a log
const LIB = process.env.PHAROS_LIB, P = LIB ? await import(LIB.startsWith("file:") ? LIB : `file://${LIB}`) : null;
test("on a log: the answer is an inference resting on the telling and on the belief; a belief that names another word than the one standing there is not used", { skip: P ? false : "PHAROS_LIB was not given" }, async () => {
  const fs = await import("node:fs"), os = await import("node:os"), path = await import("node:path"), { currentClauses, segment, openJanus } = await import("./clauses.mjs"), { answer } = await import("./follows.mjs");
  for (const [word, kind] of [["She", "inference"], ["the", "unanswered"]]) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "open-place-")), k = P.open("khora", { dir, writer: "khora" }); const declare = (h, name, cell) => { if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } }); };
    declare(k, "observation", "INS·Figure"); const say = (rows, act, n) => P.weave(k, { cell: "INS·Figure", kind: "observation", addr: `obs:${n}`, body: { source: "asker:test", act, language: "eng", records: [{ language: "eng", ...read(rows) }], gaps: [] } }).id;
    say(ANA, "statement", 0); const she = say(`${SHE}\n  5 on on ADP _ 6 case\n  6 Monday Monday PROPN Number=Sing 2 obl kāla time`, "statement", 1); const pen = P.open("khora", { dir, writer: "penelope" }); declare(pen, "whom_in_talk", "EVA·Figure");
    const belief = P.weave(pen, { cell: "EVA·Figure", kind: "whom_in_talk", addr: `whom:${she}:0:n1`, of: [she], body: { observation: she, record: 0, key: "n1", word, to: "Ana", standing: "held", possible: [{ word: "Ana", belief: 1 }] } }).id;
    say(`1 When when ADV ${WHO} 2 advmod kāla\n  2 took take VERB ${PAST} 0 root\n  3 Ana Ana PROPN Number=Sing 2 nsubj kartṛ\n  4 the the DET _ 5 det\n  5 key key NOUN Number=Sing 2 obj karman`, "question", 2); const h = openJanus(dir, "khora"); segment(h); const wrote = await answer(openJanus(dir, "khora"), { P }), q = wrote.find((e) => ["inference", "unanswered"].includes(e.kind)); assert.equal(q?.kind, kind, `${word}: ${JSON.stringify(q?.body)}`);
    if (kind === "inference") { assert.equal(q.body.method, "search"); assert.equal(q.body.fillers[0].words, "on Monday"); const told = currentClauses(P.entries(h)).find((c) => c.body.observation === she); assert.ok(q.of.includes(told.id) && q.of.includes(belief), "it rests on what was told and on the belief"); }
    else assert.equal(q.body.laid.gap, "whom_is_open"); fs.rmSync(dir, { recursive: true, force: true }); }
});

test("an asking word left in front, its case word behind: the told filler with that case word, hung on the doing or (a name) on what is done", () => {
  const q = `1 Who who PRON ${WHO} 4 reparandum karman
    2 did do AUX ${PAST} 4 aux
    3 Ines Ines PROPN Number=Sing 4 nsubj kartṛ
    4 lend lend VERB ${INF} 0 root
    5 the the DET _ 6 det
    6 ladder ladder NOUN Number=Sing 4 obj karman
    7 to to ADP _ 4 obl karman`;
  const told = talk([`1 Ines Ines PROPN Number=Sing 2 nsubj kartṛ
    2 lent lend VERB ${PAST} 0 root
    3 the the DET _ 4 det
    4 ladder ladder NOUN Number=Sing 2 obj karman
    5 to to ADP _ 6 case
    6 Calloway Calloway PROPN Number=Sing 4 nmod sampradāna`, { 2: {} }]);
  const lay = (t) => openPlace({ meaning: read(q).meaning, polarity: "affirm", told: t, whenOf, support: (w) => w === "do" });
  const r = lay(told);
  assert.equal(r.verdict, "filled", r.gap); assert.equal(r.fillers[0].words, "Calloway");
  const shed = talk([`1 Ines Ines PROPN Number=Sing 2 nsubj kartṛ
    2 lent lend VERB ${PAST} 0 root
    3 the the DET _ 4 det
    4 ladder ladder NOUN Number=Sing 2 obj karman
    5 to to ADP _ 6 case
    6 shed shed NOUN Number=Sing 4 nmod sampradāna`, { 2: {} }]);
  assert.equal(lay(shed).verdict, "open");
});

const IS = "Mood=Ind|Tense=Pres|VerbForm=Fin", at = (thing, word, place, role = "") => `1 the the DET _ 2 det
  2 ${thing} ${thing} NOUN Number=Sing 6 nsubj kartṛ
  3 is be AUX ${IS} 6 cop
  4 ${word} ${word} ADP _ 6 case
  5 the the DET _ 6 det
  6 ${place} ${place} NOUN Number=Sing 0 root ${role}`, WHERE = (thing) => `1 Where where ADV PronType=Rel 0 root adhikaraṇa
  2 is be AUX ${IS} 1 cop
  3 the the DET _ 4 det
  4 ${thing} ${thing} NOUN Number=Sing 1 nsubj kartṛ`;
test("where a thing is: what was told of it as a place, and nothing told of it that is no place", () => {
  const r = ask(WHERE("money"), talk([at("money", "under", "bridge", "adhikaraṇa"), { 6: {} }])); assert.equal(r.verdict, "filled"); assert.equal(r.fillers[0].words, "under the bridge");
  assert.equal(ask(WHERE("money"), talk([at("money", "for", "boy", "sampradāna"), { 6: {} }])).verdict, "open", "for whom it is does not say where");
  assert.equal(ask(WHERE("ring"), talk([at("money", "under", "bridge", "adhikaraṇa"), { 6: {} }])).verdict, "open", "another thing");
  assert.equal(ask(WHERE("money"), talk([at("money", "under", "bridge", "adhikaraṇa"), { 6: { deny: true } }])).verdict, "open", "where it is not");
  const two = ask(WHERE("money"), talk([at("money", "under", "bridge", "adhikaraṇa"), { 6: {} }], [at("money", "in", "box", "adhikaraṇa"), { 6: {} }])); assert.equal(two.gap, "several_fill_it"); assert.equal(two.rivals.length, 2);
});
test("where, in the reader's two other shapes, and with a case word it has no slot for", () => {
  const cop = `1 Dónde dónde ADV PronType=Int 2 advmod adhikaraṇa
  2 está estar VERB ${IS} 0 root
  3 el el DET _ 4 det
  4 dinero dinero NOUN Number=Sing 2 nsubj kartṛ`, told = (role) => talk([`1 el el DET _ 2 det
  2 dinero dinero NOUN Number=Sing 6 nsubj kartṛ
  3 está estar AUX ${IS} 6 cop
  4 bajo bajo ADP _ 6 case
  5 el el DET _ 6 det
  6 puente puente NOUN Number=Sing 0 root ${role}`, { 6: {} }]);
  assert.equal(ask(cop, told("adhikaraṇa")).fillers[0].words, "bajo el puente"); const r = ask(cop, told("")); assert.equal(r.verdict, "filled"); assert.equal(r.unsorted, true);
});
test("where, in a language that leaves being unsaid: the thing told with its place hung on it", () => {
  const told = talk([`1 Деньги деньги NOUN Case=Nom 0 root
  2 под под ADP _ 3 case
  3 мостом мост NOUN Case=Ins 1 nmod adhikaraṇa`, { 1: {} }]), q = `1 Где где ADV PronType=Int,Rel 2 advmod adhikaraṇa
  2 деньги деньги NOUN Case=Nom 0 root`;
  assert.equal(ask(q, told).fillers[0].words, "под мостом"); assert.equal(ask(q.replaceAll("деньги", "ключ"), told).verdict, "open");
});
test("told of one or another, it is told of neither by itself; asked of both together it is", () => {
  const cues = { giver: "received", connectives: new Map(), coordinators: new Map([["or", ["disjunction"]], ["oder", ["disjunction"]], ["and", ["conjunction"]]]) }, each = (a, or, b, n = "knight", m = "knave") => `1 Ann Ann PROPN _ 5 nsubj kartṛ\n  2 ${a} ${a} CCONJ _ 3 cc\n  3 Bob Bob PROPN _ 1 conj kartṛ\n  4 are be AUX Mood=Ind|VerbForm=Fin 5 cop\n  5 ${n} ${n} NOUN Number=Sing 0 root\n  6 ${or} ${or} CCONJ _ 7 cc\n  7 ${m} ${m} NOUN Number=Sing 5 conj`,
    q = "1 Is be AUX Mood=Ind|VerbForm=Fin 3 cop\n  2 Ann Ann PROPN _ 3 nsubj kartṛ\n  3 knight knight NOUN Number=Sing 0 root";
  for (const or of ["or", "oder"]) assert.equal(ask(q, talk([each("and", or), { 5: {} }]), { cues }).gap, "one_or_another", or);
  const took = (s) => `1 Ann Ann PROPN _ ${s ? 4 : 2} nsubj kartṛ\n  ${s ? `2 ${s} ${s} CCONJ _ 3 cc\n  3 Bob Bob PROPN _ 1 conj kartṛ\n  4 slept sleep VERB Mood=Ind|VerbForm=Fin 0 root` : "2 slept sleep VERB Mood=Ind|VerbForm=Fin 0 root"}`;
  assert.equal(ask(took(null), talk([took("or"), { 4: {} }]), { cues }).gap, "one_or_another"); assert.equal(ask(took(null), talk([took("and"), { 4: {} }]), { cues }).verdict, "follows"); assert.equal(ask(took("or"), talk([took("or"), { 4: {} }]), { cues }).verdict, "follows");
});

test("a number in the place the reader named a time is the time asked for: numbers carry no sort, so none is asked of them; a thing there that was not reached as a time is still not taken", () => {
  const shop = (word, upos, feats) => `1 The the DET _ 2 det\n  2 shop shop NOUN Number=Sing 3 nsubj kartṛ\n  3 opens open VERB Mood=Ind|Tense=Pres|VerbForm=Fin 0 root\n  4 at at ADP _ 5 case\n  5 ${word} ${word} ${upos} ${feats} 3 obl kāla learned-role:V|open|obl|at|other`;
  const WHEN = `1 When when ADV ${WHO} 5 advmod kāla\n  2 does do AUX Mood=Ind|Tense=Pres|VerbForm=Fin 5 aux\n  3 the the DET _ 4 det\n  4 shop shop NOUN Number=Sing 5 nsubj kartṛ\n  5 open open VERB ${INF} 0 root`;
  const r = askS(WHEN, talk([shop("nine", "NUM", "NumType=Card"), { 3: {} }])); assert.equal(r.verdict, "filled"); assert.equal(r.fillers[0].words, "at nine"); assert.deepEqual(r.used, ["o0.3"]);
  const d = askS(WHEN, talk([shop("door", "NOUN", "Number=Sing"), { 3: {} }])); assert.equal(d.verdict, "open"); assert.equal(d.gap, "the_place_is_not_known_for_one", "\"at the door\" under a label of time the reader did not reach by a time: as before");
});

test("two places asked at once are not one open place: it stops and says so, and does not take the first asking word", () => {
  // FAILS WITHOUT THE MEND OF 2027-01-02: the stop stood behind a comment on its line and never ran; "who took what?" was then read with "what" as a thing told of
  const whoWhat = ask(`1 Who who PRON ${WHO} 2 nsubj kartṛ
    2 took take VERB ${PAST} 0 root
    3 what what PRON ${WHO} 2 obj karman`, leo()); assert.deepEqual([whoWhat.verdict, whoWhat.gap], ["open", "asks_of_two_places"]);
  const whenWhere = ask(`1 When when ADV ${WHO} 4 advmod kāla
    2 did do AUX ${PAST} 4 aux
    3 Leo Leo PROPN Number=Sing 4 nsubj kartṛ
    4 take take VERB ${INF} 0 root
    5 what what PRON ${WHO} 4 obj karman`, leo()); assert.equal(whenWhere.gap, "asks_of_two_places", "another pair of places, another order");
  const rus = ask(`1 Кто кто PRON ${WHO} 3 nsubj kartṛ
    2 что что PRON ${WHO} 3 obj karman
    3 взял взять VERB ${PAST} 0 root`, leo()); assert.equal(rus.gap, "asks_of_two_places", "in a language it was not written from");
  // one asking word still opens its place, and a second that only hangs in a clause on the question still does not ask
  assert.equal(ask(WHO_TOOK, leo()).verdict, "filled"); assert.equal(ask(WHO_TOOK, leo()).fillers[0].words, "Leo"); assert.equal(askS(did("Leo"), leo()).verdict, "follows");
});
test("weight is the givers: with a giver on the telling each answer is the one it was with nothing weighed; with none it is an even draw, marked weightless", () => {
  const one = () => 1, none = () => 0, plain = (r) => { const { weightless, drawn, ...rest } = r; return rest; };
  const asks = [[WHO_TOOK, leo], [did("Leo"), leo], [did("Ana"), leo], [WHERE("money"), () => talk([at("money", "under", "bridge", "adhikaraṇa"), { 6: {} }])], [did("Leo"), () => denied()]];
  for (const [q, told] of asks) { const was = askS(q, told()), now = askS(q, told(), { weigh: one }); assert.deepEqual(plain(now), plain(was)); assert.ok(!("weightless" in now), "with a giver nothing is marked"); }
  // whether it is so: the two answers are drawn between, whichever was told
  for (const told of [leo, denied]) { const got = Array.from({ length: 60 }, () => askS(did("Leo"), told(), { weigh: none })); assert.ok(got.every((r) => r.weightless === true && r.used.length === 1)); assert.deepEqual([...new Set(got.map((r) => r.verdict))].sort(), ["denied", "follows"], "FALSIFIER: sixty runs gave one answer"); }
  // what was not told stays a stop, and is not drawn
  const other = askS(did("Ana"), leo(), { weigh: none }); assert.equal(other.verdict, "open"); assert.ok(!("weightless" in other));
  // what fills a place: drawn among the fillers found
  const who = askS(WHO_TOOK, leo(), { weigh: none }); assert.equal(who.verdict, "filled"); assert.equal(who.weightless, true); assert.deepEqual(who.drawn, ["Leo"]);
  // told by two, one with a giver: the candidate weighs something and the rule decides
  const both = () => talk([LEO, { 2: {}, 12: { main: false } }], [LEO, { 2: {}, 12: { main: false } }]), mixed = askS(WHO_TOOK, both(), { weigh: (t) => (t.observation === "o1" ? 1 : 0) }); assert.ok(!("weightless" in mixed)); assert.equal(mixed.fillers[0].words, "Leo");
  // where a thing is: every telling of it is a candidate, the one the reader sorted and the one it did not
  const places = () => talk([at("money", "under", "bridge", "adhikaraṇa"), { 6: {} }], [at("money", "chez", "box"), { 6: {} }]), sorted = askS(WHERE("money"), places()); assert.equal(sorted.fillers[0].words, "under the bridge");
  const drawn = Array.from({ length: 60 }, () => askS(WHERE("money"), places(), { weigh: none })); assert.ok(drawn.every((r) => r.weightless === true)); assert.deepEqual([...new Set(drawn.map((r) => r.fillers[0].words))].sort(), ["chez the box", "under the bridge"], "FALSIFIER: sixty runs gave one place");
});
