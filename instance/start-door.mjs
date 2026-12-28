#!/usr/bin/env node
// the dictionary's door (hyperlexicon): opened here if none answers, and asked a word
import fs from "node:fs"; import path from "node:path"; import { spawn } from "node:child_process";
const ROOT = process.env.INSTANCE_ROOT, cfg = JSON.parse(process.env.INSTANCE_CONFIG_JSON); if (!ROOT) throw new Error("refused: INSTANCE_ROOT is not set");
const told = (o) => { console.log(JSON.stringify(o)); process.exit(0); }, must = (ok, why) => { if (!ok) throw new Error(why); };
const RUN = path.join(ROOT, "run"), pf = path.join(RUN, "door.pid"), words = JSON.parse(fs.readFileSync(path.join(cfg.wiktionary.home, "base.json"), "utf8"));
const ask = () => fetch(`${cfg.door}/v1/hyperlexicon`, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()).catch(() => null), rest = (ms) => new Promise((r) => setTimeout(r, ms));
let up = await ask();
if (up && up.current !== words.through && fs.existsSync(pf)) { try { process.kill(+fs.readFileSync(pf, "utf8")); } catch { /* gone */ } fs.rmSync(pf); await rest(1000); up = await ask(); } // a door this instance opened, holding older words, is replaced
if (!up) { const c = spawn(process.execPath, ["--optimize-for-size", path.join(import.meta.dirname, "../native/organs/hyperlexicon/door.mjs"), "--bin", cfg.hyperlexicon, "--layer", cfg.wiktionary.layer, "--port", new URL(cfg.door).port], { detached: true, stdio: "ignore" }); c.unref(); fs.writeFileSync(pf, String(c.pid)); for (let i = 0; i < 120 && !up; i++) { await rest(500); up = await ask(); } }
must(up?.head, "its door did not open"); must(up.current === words.through, `its door answers with ${up.current ? `the words of ${up.current}` : "the store's own dated words only"}, not this instance's: stop that door and start again`);
const r = await fetch(`${cfg.door}/v1/batch`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ asks: [{ op: "names", surfaces: ["whined"], lang: "en" }] }), signal: AbortSignal.timeout(20000) }); must(r.ok, `the door answered ${r.status}`);
must((await r.json()).answers[0].surfaces.whined.written.some((x) => x.pos.includes("verb")), "it does not know whined is a verb");
told({ said: `${up.head.slice(0, 7)}, ${up.types} word forms`, lock: { hyperlexicon: up.head } });
