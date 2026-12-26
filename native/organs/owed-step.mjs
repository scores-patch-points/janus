#!/usr/bin/env node
// janus/native/organs/owed-step.mjs — JANUS'S STEP ON THE LOG FOR WHAT A SAYING LEAVES OPEN. One process; it is given the log's folder and nothing else, and loads no other part.
// It reads khôra's `observation` (the reader's records), penelope's `intent` (what the saying is for) and `said_to_her`, and writes one `janus.owed` for each saying:
//   places   where a saying asks: the doing, and the kāraka of the word that asks; "whether" where it asks and no word holds the place
//   claims   where it tells or requests: the doing, and the places it fills (a claim is left to be taken up or disputed; what else it leaves open is not known here)
//   to_her   the signs that it was said to her
// No word is in the entry: a doing and an asking word are named by their place. No list of words of any language is used.
//   node native/organs/owed-step.mjs <logdir>   env: PHAROS_LIB
// WHAT IS NOT KNOWN HERE (said on the entry): which empty place of a telling somebody expects to be filled (it needs counting; panini.owed is not in the saying's flow yet).
import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
export const WRITER = "janus", KIND = "janus.owed", CELL = "DEF·Ground", GAPS = Object.freeze(["expected_places_of_a_telling_unread"]);
const feat = (x, n) => x?.feats?.find((f) => f.name === n)?.value ?? null;
export function leftOpen({ records, intent, toHer }) {
  const places = [], claims = [];
  (records ?? []).forEach((rec, record) => {
    const nodes = new Map((rec.meaning?.nodes ?? []).map((n) => [n.key, n])), arcs = rec.meaning?.arcs ?? [], root = arcs.find((a) => !a.from)?.to; if (!root) return;
    const roleOf = (k) => arcs.find((a) => a.from && a.to === k)?.panini ?? null;
    if (intent === "asks") {
      // an asking word: marked as one, or marked relative and hanging straight on the doing (the reader gives the asking word either way)
      const asking = [...nodes.values()].filter((n) => feat(n, "PronType") === "Int" || (feat(n, "PronType") === "Rel" && (n.key === root || arcs.some((a) => a.from === root && a.to === n.key))));
      if (asking.length) for (const n of asking) places.push({ record, doing: root, place: roleOf(n.key) ?? "kriyā", at: n.key });
      else places.push({ record, doing: root, place: "whether" });
    } else claims.push({ record, doing: root, filled: [...new Set(arcs.filter((a) => a.from === root && a.karaka).map((a) => a.karaka))] });
  });
  return { intent: intent ?? null, places, claims, to_her: toHer ?? null };
}
export function sayOwed({ P, dir }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), out = [];
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  let saying = null;
  for (const e of all) {
    if (e.kind === "instance.saying") { saying = e; continue; }
    if (e.kind !== "observation" || e.by !== "khora" || gone.has(e.id) || !saying || e.body.source !== `asker:${saying.body.who}`) continue;
    const intent = all.findLast((x) => x.kind === "intent" && x.by === "penelope" && x.body.observation === e.id)?.body.intent ?? e.body.act?.replace("question", "asks") ?? null, toHer = all.findLast((x) => x.kind === "said_to_her" && x.body.observation === e.id)?.body.signs ?? null;
    const body = { saying: saying.id, observation: e.id, source: e.body.source, ...leftOpen({ records: e.body.records, intent, toHer }), gaps: [...GAPS] }, addr = `owed:${e.id}`, prior = all.findLast((x) => x.addr === addr && x.by === WRITER);
    if (prior && P.canonical(prior.body) === P.canonical(body)) continue;
    P.weave(h, { cell: CELL, kind: KIND, addr, body, of: prior ? [e.id, prior.id] : [e.id] }); out.push({ saying: saying.id, places: body.places.length, claims: body.claims.length });
  }
  return out;
}
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !lib) { console.error("refused: node native/organs/owed-step.mjs <logdir>, with PHAROS_LIB set"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); console.log(JSON.stringify({ janus: "owed", wrote: sayOwed({ P, dir: path.resolve(dir) }).length })); }
