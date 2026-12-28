#!/usr/bin/env node
// layer.mjs — after a pull: what Wiktionary lists today that the hyperlexicon's store lacks, for its door to answer with (native/organs/hyperlexicon/current.mjs).
// The words arrive as plain records in the instance (wiktionary/compare.jsonl, written by whoever keeps the pack); they are used once and removed.
import fs from "node:fs"; import path from "node:path"; import readline from "node:readline";
import { openHyperlexiconBin } from "../native/organs/hyperlexicon/bin.mjs"; import { makeLayer } from "../native/organs/hyperlexicon/current.mjs";
const cfg = JSON.parse(process.env.INSTANCE_CONFIG_JSON), W = cfg.wiktionary, D = W.home, read = (f) => { try { return JSON.parse(fs.readFileSync(path.join(D, f), "utf8")); } catch { return null; } };
const t0 = Date.now(), base = read("base.json"), was = read("layer.json"), from = path.join(D, "compare.jsonl"), store = openHyperlexiconBin(cfg.hyperlexicon), layer = fs.existsSync(W.layer);
const tell = (m, how) => { fs.writeFileSync(path.join(D, "layer.json"), JSON.stringify({ of: base.sha256, store: store.head, through: base.through, words: m.words, rows: m.rows })); fs.rmSync(from, { force: true }); console.log(`${m.words} words the store lacks or lists otherwise (${how}, ${((Date.now() - t0) / 1000).toFixed(1)} s)`); };
// made once for a pack and a store: it is the same on every machine, so it is shipped with them and only checked here
if (was?.of === base.sha256 && was.store === store.head && layer) { console.log(`the layer is this pack's own: ${was.words} words`); process.exit(0); }
const lines = () => readline.createInterface({ input: fs.createReadStream(from), crlfDelay: Infinity })[Symbol.asyncIterator]();
const head = fs.existsSync(from) ? JSON.parse((await lines().next()).value) : null;
if (head?.of !== base.sha256 || (head.part && was?.store !== store.head)) { fs.rmSync(path.join(D, "layer.json"), { force: true }); console.error("NOT LAYERED: the words to compare with this store were not all given; run the install again"); process.exit(1); }
const words = async function* () { const it = lines(); await it.next(); for (let l; !(l = await it.next()).done; ) if (l.value) yield JSON.parse(l.value); };
if (!head.part) tell(await makeLayer({ store, words: words(), file: W.layer, through: base.through }), "all looked at");
else { // only the changed words are compared; the others stand as they were
  const gone = new Set(), part = `${W.layer}.part`, m = await makeLayer({ store, words: (async function* () { for await (const x of words()) { gone.add(x.w.normalize("NFC")); yield x; } })(), file: part, through: base.through });
  const [first, ...mine] = fs.readFileSync(part, "utf8").split("\n").filter(Boolean), kept = fs.readFileSync(W.layer, "utf8").split("\n").filter(Boolean).slice(1).filter((l) => !gone.has(JSON.parse(l)[0]));
  fs.writeFileSync(part, [first, ...kept, ...mine].join("\n") + "\n"); fs.renameSync(part, W.layer); tell({ words: kept.length + mine.length, rows: (was.rows ?? 0) + m.rows }, `${gone.size} looked at`); }
