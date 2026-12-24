import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { propositionOf, solve } from "../../native/organs/clause-proposition.mjs";
// This repo stands alone: the parser, the record builder and the trained model are handed in by whoever runs this. No defaults.
//   CP_PARSER  a module exporting loadModel and eotFromText      CP_EOT  a module exporting toEot and parseConllu
//   CP_MODEL   the parser model (JSON) that loadModel reads
const need = (name) => { const v = process.env[name]; if (!v) throw new Error(`clause-proposition eval: set ${name} (see the top of run.mjs); there is no default`); return path.resolve(v); };
const P = await import(pathToFileURL(need("CP_PARSER")).href);
const E = await import(pathToFileURL(need("CP_EOT")).href);
const model = P.loadModel(JSON.parse(fs.readFileSync(need("CP_MODEL"), "utf8")));
const is = (s, x, v, n = false) => ({ speaker: s, expr: { op: "is", who: [x], value: v }, negated: n });
const two = (s, a, b, op, n = false) => ({ speaker: s, expr: { op, who: [a, b] }, negated: n });
// first ten shaped the table; last ten were written at the same time and not used to change it (weak hold-out: one author)
export const CASES = [
  ["Ana says that Ben is lying.", is("ana","ben",false)],
  ["Ben says that Ana and Cy are the same kind.", two("ben","ana","cy","same")],
  ["Cy says that Ana tells the truth.", is("cy","ana",true)],
  ["Ana says that Ben is a liar.", is("ana","ben",false)],
  ["Ben says that Cy is honest.", is("ben","cy",true)],
  ["Cy says that Ana is not lying.", is("cy","ana",false,true)],
  ["Ana says that Ben and Cy are different.", two("ana","ben","cy","differ")],
  ["Ben says that Ana tells lies.", is("ben","ana",false)],
  ["Cy says that Ben is not honest.", is("cy","ben",true,true)],
  ["Ana says that Cy is truthful.", is("ana","cy",true)],
  ["Ana said Ben was lying.", is("ana","ben",false)],
  ["Ben says Ana and Cy are alike.", two("ben","ana","cy","same")],
  ["Cy says Ana never lies.", is("cy","ana",false,true)],
  ["According to Ana, Ben is a liar.", is("ana","ben",false)],
  ["Ben says that Cy does not tell the truth.", is("ben","cy",true,true)],
  ["Ana says that Ben isn't truthful.", is("ana","ben",true,true)],
  ["Cy claims that Ben is honest.", is("cy","ben",true)],
  ["Ben says that both Ana and Cy are liars.", { speaker: "ben", expr: { op: "all", who: ["ana","cy"], value: false }, negated: false }],
  ["Ana says that Ben always tells the truth.", is("ana","ben",true)],
  ["Ben says that he is honest.", is("ben","ben",true)],
];
const norm = (p) => p.gap ? p.gap : JSON.stringify([p.speaker, p.expr.op, p.expr.who, p.expr.value ?? null, p.negated]);
const show = (r) => { const by = new Map(r.meaning.nodes.map((n) => [n.key, n.lemma])); return r.meaning.arcs.map((a) => `${a.rel}(${by.get(a.from) ?? "ROOT"},${by.get(a.to)})`).join(" "); };
export const judge = (rec, want) => { const got = propositionOf(rec); return { ok: !got.gap && norm(got) === norm(want), got: norm(got) }; };
export const machine = (text) => P.eotFromText(model, text, { toEot: E.toEot, parseConllu: E.parseConllu })[0];
export const gold = (conllu) => E.toEot(E.parseConllu(conllu)[0], { language: "eng", source: "gold" });
export { show };
if (process.argv[1].endsWith("run.mjs")) {
  const tally = [0, 0];
  CASES.forEach(([text, want], i) => { const r = machine(text), j = judge(r, want); if (j.ok) tally[i < 10 ? 0 : 1]++; else console.log(`#${i + 1} ${text}\n   got ${j.got}\n   ${show(r)}`); });
  console.log("first ten:", tally[0], "/10  held back:", tally[1], "/10");
  const puzzle = CASES.slice(0, 3).map(([t]) => propositionOf(machine(t)));
  console.log("puzzle:", JSON.stringify(solve(puzzle)));
}
