// The parses the machine got wrong, corrected by hand; the same proposition step is run on them.
import fs from "node:fs";
import { CASES, judge, gold, machine } from "./run.mjs";
for (const [n, conllu] of Object.entries(JSON.parse(fs.readFileSync(new URL("./gold.json", import.meta.url))))) {
  const [text, want] = CASES[n - 1];
  console.log(`#${n} machine=${judge(machine(text), want).ok} hand=${JSON.stringify(judge(gold(conllu), want))}`);
}
