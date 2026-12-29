// janus/native/organs/instruments.mjs — THE ENGINES reckon.mjs IS HANDED, each made to answer the same two questions: what do you document, and what is this?
//   { name, fns (reckon.mjs functionsOf, off the engine's own documentation), arith (the categories its arithmetic lives in, or null for all of it),
//     written(text) (whether the text is a sum in the engine's own notation: numbers, its signs between them, brackets, and nothing else),
//     quote (it takes an expression that holds a symbol as quoted text), evaluate(expression) → { value, type: "boolean" | "number" | "other", number? } | { refused } }
// Janus imports no engine: math.js is handed in as the loaded library, a Python tool as the address of its door (native/instruments/python-door.py), which
// whoever runs janus starts. DECLARED, typed in: PROBES (the numbers a found definition is checked at); MATHJS_ARITH (math.js's own names for the categories its arithmetic lives in); 14 digits shown, written out in full between 1e-9 and 1e15.
import { functionsOf } from "./reckon.mjs";
const MATHJS_ARITH = new Set(["Operators", "Arithmetic"]);

/** mathjsInstrument(the loaded math.js) */
export function mathjsInstrument(engine) {
  const docs = []; for (const name of Object.keys(engine)) { let d; try { d = engine.help(name).doc; } catch { continue; } if (typeof engine[name] === "function" && d?.syntax?.length) docs.push({ name, category: d.category, syntax: d.syntax, description: d.description }); }
  // DEFINITIONS, found and checked, never typed: the end of a sentence of a function's description that math.js itself parses as an expression in x alone, and
  // that gives what the function gives at PROBES. The longest such ending is the definition.
  const defs = new Map(), PROBES = [2, 3, 5];
  for (const d of docs) { if (!d.syntax.includes(`${d.name}(x)`)) continue;
    for (const sentence of String(d.description ?? "").split(". ")) { const w = sentence.replace(/\.$/, "").split(" "); let found = null; // regex-ok: the full stop that ends a line of documentation, not a word
      for (let i = 1; i < w.length - 1 && !found; i++) { const tail = w.slice(i).join(" "); try { const node = engine.parse(tail), syms = node.filter((n) => n.isSymbolNode).map((n) => n.name);
          if (node.isOperatorNode && syms.length && syms.every((x) => x === "x") && PROBES.every((x) => engine.equal(node.evaluate({ x }), engine[d.name](x)) === true)) found = tail; } catch { /* not an expression */ } }
      if (found) { defs.set(d.name, found); break; } } }
  const takesExpr = new Set(docs.filter((d) => d.syntax.some((x) => x.startsWith(`${d.name}(expr`))).map((d) => d.name));
  return { name: `mathjs ${engine.version}`, fns: functionsOf(docs), arith: MATHJS_ARITH, quote: true,
    // an expression that holds an unknown is not worked to a number: math.js rewrites it (its simplify). A function math.js's own documentation defines in its
    // own notation ("The square of x is x * x.") is first written out by that definition, so "square(x)" is "x ^ 2" and can be differentiated.
    symbolic(text) { return engine.simplify(engine.parse(text).transform((n) => (n.isFunctionNode && defs.has(n.fn?.name) && n.args.length === 1 ? engine.parse(defs.get(n.fn.name)).transform((y) => (y.isSymbolNode && y.name === "x" ? new engine.ParenthesisNode(n.args[0]) : y)) : n))).toString(); },
    defined: (name) => defs.has(name),
    written(text) { let n; try { n = engine.parse(text); } catch { return false; } let signs = 0, only = true; n.traverse((x) => { if (x.isOperatorNode && !x.implicit) { if (x.args.length > 1) signs++; } else if (x.isRelationalNode) signs++; else if (!(x.isParenthesisNode || (x.isConstantNode && typeof x.value === "number"))) only = false; }); return only && signs > 0; },
    evaluate(expression) { let v; try { v = engine.evaluate(expression); } catch (e) { if (!String(e?.message).startsWith("Undefined symbol")) throw e;
        // rewritten, not worked: if a function that takes a whole expression (its documentation calls the argument `expr`) is still standing, nothing was done
        const out = this.symbolic(expression), undone = engine.parse(out).filter((n) => n.isFunctionNode && takesExpr.has(n.fn?.name)).map((n) => n.fn.name);
        return undone.length ? { refused: `${undone[0]} was left standing: ${out}` } : { value: out, type: "other" }; }
      if (v && typeof v === "object" && v.isNode) return { value: engine.simplify(v).toString(), type: "other" }; return { value: engine.format(v, { precision: 14, lowerExp: -9, upperExp: 15 }), type: typeof v === "boolean" ? "boolean" : typeof v === "number" ? "number" : "other", ...(typeof v === "number" ? { number: v } : {}) }; } };
}
/** doorInstrument(address of a python-door.py) → the instrument, or throws when the door does not answer */
export async function doorInstrument(address) {
  const about = await (await fetch(`${address}/functions`)).json();
  return { name: `${about.name} (${about.version})`, fns: functionsOf(about.functions), arith: null, quote: false,
    async evaluate(expression) { return (await fetch(`${address}/evaluate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ expression }) })).json(); } };
}
