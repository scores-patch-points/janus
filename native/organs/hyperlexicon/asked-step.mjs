#!/usr/bin/env node
// janus/native/organs/hyperlexicon/asked-step.mjs — THE DICTIONARY BY THE LOG (owner, 2026-12-25: "repos should never call each other and all just write to an instances shared pharos"; "Through the log, the action of
// using the dictionary records there which keeps it hotter"). A part that wants a word looked up used to load this repo's reader of the store, or call its door. Now it writes what it asks as an entry, this step looks it
// up and writes the answer as an entry, and nobody loads or calls anybody. One process, and it loads no other part.
//   <part>.to_look_up → janus.looked_up   (INS·Figure)   on the log named "looked": every ask with no answer is answered, by an entry that rests on it
//     ask     { asks, n }            `asks`: a blob, a JSON list of the door's own asks (door.mjs: { op, ...args }), many in one entry
//     answer  { ask, n, dictionary, answers }   `answers`: a blob, a JSON list in the same order, each exactly what the door answers; the door's own refusals stand in it as they are
//             { ask, refused }       the whole ask could not be done (the store did not answer, the ask cannot be read). Nothing waits for ever, and nothing is answered with less than the dictionary holds
//             an ask that says pack: "br" has its list packed (brotli), and so is the answer, whose body says it too
//   `dictionary` is which one answered: the store's head, and the day its later layer goes through where it has one.
//   The same answers stand on the log once: the entry names their bytes by hash.
// usage: node native/organs/hyperlexicon/asked-step.mjs <logdir> [--stay] [--store <HyperlexiconBin folder> [--layer <folder>]]      env: PHAROS_LIB (the log library's module; no default), and HL_DOOR (this repo's own
//        door, already up) where no --store is named. With neither, it refuses. --stay goes on answering until it is stopped, or until whoever started it with a pipe on its input is gone.
// TYPED GAPS: --stay looks at the log up to a hundred times a second while there is work, five times when there is none; asks are answered one after another, in the order of the log.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url"; import { brotliCompressSync, brotliDecompressSync, constants as Z } from "node:zlib";
export const ASKS = ".to_look_up", ANSWER = "janus.looked_up", CELL = "INS·Figure", LOG = "looked", MOST = 400;
const said = (e) => String(e?.message ?? e).slice(0, 200), stampOf = (head, through) => (through ? `${head} through ${through}` : String(head));
/** the store in this process */
export async function byStore(store, layer = null) { const { openHyperlexiconBin } = await import("./bin.mjs"), { answer } = await import("./door.mjs"), held = openHyperlexiconBin(store), hl = layer ? (await import("./current.mjs")).withLayer(held, layer) : held;
  return { dictionary: async () => stampOf(hl.head, hl.layer?.through), batch: async (asks) => asks.map((a) => { try { return answer(hl, a); } catch (e) { return { refused: true, gap: "ask_failed", detail: said(e) }; } }) }; }
/** this repo's own door, which holds the store already. A request it misses is sent again, three times */
export function byDoor(address, { pause = 700 } = {}) { const at = address.replace(/\/$/, ""); // regex-ok: an address's last mark
  const again = async (f, left = 3) => { try { return await f(); } catch (e) { if (!left) throw new Error(`the dictionary did not answer: ${said(e)}`); await new Promise((ok) => setTimeout(ok, pause)); return again(f, left - 1); } };
  const json = async (p, body) => { const r = await fetch(at + p, { ...(body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`it said ${r.status}`); return r.json(); };
  return { dictionary: () => again(async () => { const s = await json("/v1/hyperlexicon"); if (!s.head) throw new Error("it does not say which it is"); return stampOf(s.head, s.current); }),
    batch: async (asks) => { const out = []; for (let i = 0; i < asks.length; i += MOST) { const some = asks.slice(i, i + MOST); out.push(...await again(async () => { const { answers } = await json("/v1/batch", { asks: some }); if (!Array.isArray(answers) || answers.length !== some.length) throw new Error("it gave no answers"); return answers; })); } return out; } }; }
/** an ask that says pack: "br" has its list packed on the log, and its answer is packed too (its body says so): what is written stays small */
const tight = (x, pack) => { const b = Buffer.from(JSON.stringify(x)); return pack ? brotliCompressSync(b, { params: { [Z.BROTLI_PARAM_QUALITY]: 9, [Z.BROTLI_PARAM_SIZE_HINT]: b.length } }) : b; }, loose = (b, pack) => { if (pack != null && pack !== "br") throw new Error(`no such way of packing: ${pack}`); return JSON.parse((pack ? brotliDecompressSync(b) : b).toString("utf8")); };
/** openStep({ P, dir, words }) → { answerAll() → how many were answered }. `words`: byStore or byDoor */
export function openStep({ P, dir, words }) {
  const h = P.open(LOG, { dir, writer: "janus", members: false, only: (k) => k === ANSWER || k.endsWith(ASKS) /* of the log, what is asked and answered here, and no more */ }), done = new Set(); if (!P.hasKind(h, ANSWER)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${ANSWER}`, body: { name: ANSWER, cell: CELL } });
  async function lookUp({ asks, pack }) { const list = loose(P.getBlob(h, asks), pack); if (!Array.isArray(list)) throw new Error("the asks are not a list"); const before = await words.dictionary(), out = await words.batch(list), dictionary = await words.dictionary(); if (before !== dictionary) throw new Error("the dictionary was changed while it was asked: ask again"); return { dictionary, out }; }
  async function answerAll() { const all = P.entries(h), gone = P.takenBack(all); let n = 0; for (const e of all) if (e.kind === ANSWER && e.by === "janus" && !gone.has(e.id)) done.add(e.body.ask);
    for (const e of all) if (e.kind.endsWith(ASKS) && !gone.has(e.id) && !done.has(e.id)) { let body; try { const { dictionary, out } = await lookUp(e.body); const { pack } = e.body; body = { ask: e.id, n: out.length, dictionary, ...(pack ? { pack } : {}), answers: P.putBlob(h, tight(out, pack)) }; } catch (x) { body = { ask: e.id, refused: said(x) }; }
      P.weave(h, { cell: CELL, kind: ANSWER, addr: `looked_up:${e.id}`, of: [e.id], body }); done.add(e.id); n++; }
    return n; }
  return { answerAll };
}
if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) { // run as a command, by whatever path
  const a = process.argv.slice(2), refuse = (why) => { console.error(`refused: ${why}`); process.exit(2); }, opt = (k) => { const i = a.indexOf(k); return i < 0 ? null : a.splice(i, 2)[1] ?? refuse(`${k} names nothing`); }, store = opt("--store"), layer = opt("--layer"), [dir, stay] = a, lib = process.env.PHAROS_LIB;
  if (!dir || a.length > 2 || (stay && stay !== "--stay")) refuse("usage: node asked-step.mjs <logdir> [--stay] [--store <folder> [--layer <folder>]]"); if (!lib) refuse("set PHAROS_LIB to the log library's module; no default"); if (!store && !process.env.HL_DOOR) refuse("name the store (--store) or this repo's door (HL_DOOR): without the dictionary nothing is looked up");
  let step; try { const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); step = openStep({ P, dir: path.resolve(dir), words: store ? await byStore(path.resolve(store), layer && path.resolve(layer)) : byDoor(process.env.HL_DOOR) }); } catch (e) { refuse(said(e)); }
  const input = fs.fstatSync(0); if (stay && (input.isFIFO() || input.isSocket())) { process.stdin.resume(); process.stdin.on("end", () => process.exit(0)); }
  let n = await step.answerAll(); console.log(JSON.stringify({ janus: "looked", answered: n }));
  let idle = 0; while (stay) { await new Promise((r) => setTimeout(r, idle < 250 ? 10 : 200)); n = await step.answerAll(); idle = n ? 0 : idle + 1; }
}
