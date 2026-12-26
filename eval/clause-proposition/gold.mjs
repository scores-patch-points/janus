// The parses the machine got wrong, corrected by hand; the same proposition step is run on them.
import fs from "node:fs";
import { CASES, judge, gold, machine } from "./run.mjs";
for (const n of Object.keys(JSON.parse(fs.readFileSync(new URL("./gold.json", import.meta.url))))) {
  const [, want] = CASES[n - 1];
  console.log(`#${n} machine=${judge(machine(n), want).ok} hand=${JSON.stringify(judge(gold(n), want))}`);
}
