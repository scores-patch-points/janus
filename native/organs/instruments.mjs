// janus/native/organs/instruments.mjs — THE ENGINES reckon.mjs IS HANDED, each made to answer the same two questions: what do you document, and what is this?
//   { name, fns (reckon.mjs functionsOf, off the engine's own documentation), arith (the categories its arithmetic lives in, or null for all of it),
//     quote (it takes an expression that holds a symbol as quoted text), evaluate(expression) → { value, type: "boolean" | "number" | "other", number? } | { refused } }
// Janus imports no engine: math.js is handed in as the loaded library, a Python tool as the address of its door (native/instruments/python-door.py), which
// whoever runs janus starts. DECLARED, typed in: MATHJS_ARITH (math.js's own names for the categories its arithmetic lives in); 14 digits shown, written out in full between 1e-9 and 1e15.
import { functionsOf } from "./reckon.mjs";
const MATHJS_ARITH = new Set(["Operators", "Arithmetic"]);

/** mathjsInstrument(the loaded math.js) */
export function mathjsInstrument(engine) {
  const docs = []; for (const name of Object.keys(engine)) { let d; try { d = engine.help(name).doc; } catch { continue; } if (typeof engine[name] === "function" && d?.syntax?.length) docs.push({ name, category: d.category, syntax: d.syntax, description: d.description }); }
  return { name: `mathjs ${engine.version}`, fns: functionsOf(docs), arith: MATHJS_ARITH, quote: true,
    evaluate(expression) { const v = engine.evaluate(expression); return { value: engine.format(v, { precision: 14, lowerExp: -9, upperExp: 15 }), type: typeof v === "boolean" ? "boolean" : typeof v === "number" ? "number" : "other", ...(typeof v === "number" ? { number: v } : {}) }; } };
}
/** doorInstrument(address of a python-door.py) → the instrument, or throws when the door does not answer */
export async function doorInstrument(address) {
  const about = await (await fetch(`${address}/functions`)).json();
  return { name: `${about.name} (${about.version})`, fns: functionsOf(about.functions), arith: null, quote: false,
    async evaluate(expression) { return (await fetch(`${address}/evaluate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ expression }) })).json(); } };
}
