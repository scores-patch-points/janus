#!/usr/bin/env python3
"""python-door.py — ANY PYTHON MATHS TOOL, BEHIND ONE LOOPBACK DOOR, for janus's reckon.mjs.

    python python-door.py --modules sympy[,mpmath,...] [--port 0]

It prints one line of JSON ({"port": N}) when it is ready. It answers on 127.0.0.1 only:
    GET  /functions   every public callable of the named modules that has a docstring: its name, where it lives, how it is called, and the
                      first paragraph of its own documentation. Nothing about any function is typed in here.
    POST /evaluate    {"expression": "..."} in the shared notation (numbers, names, calls, + - * / ^ %, parentheses, quoted text).
                      → {"value", "type": "boolean" | "number" | "other", "number"?} or {"refused": why}
The expression is never handed to eval: it is parsed, and only the node kinds in ALLOWED are walked. A name is a function of the named modules, else a
symbol when a module makes symbols (an attribute `Symbol`), else it is refused. A whole number is made exact when a module has `Integer`.
DECLARED, typed in: ALLOWED; that "^" is the power sign; that a result with `doit` is carried out; the loopback address.
"""
import argparse, ast, importlib, inspect, json, operator, sys
from http.server import BaseHTTPRequestHandler, HTTPServer

ALLOWED = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv, ast.Pow: operator.pow, ast.Mod: operator.mod}

def load(names):
    mods = []
    for n in names:
        mods.append(importlib.import_module(n))
    return mods

def functions(mods):
    out, seen = [], set()
    for m in mods:
        for name in sorted(dir(m)):
            if name.startswith("_") or name in seen: continue
            f = getattr(m, name)
            doc = getattr(f, "__doc__", None)
            if not callable(f) or not doc or not doc.strip(): continue
            try:
                ps = list(inspect.signature(f).parameters.values())
                need = [p.name for p in ps if p.kind in (p.POSITIONAL_ONLY, p.POSITIONAL_OR_KEYWORD) and p.default is p.empty]
                syntax = "%s(%s%s)" % (name, ", ".join(need), ", ..." if any(p.kind == p.VAR_POSITIONAL for p in ps) else "")
            except (TypeError, ValueError):
                syntax = "%s(...)" % name
            seen.add(name)
            out.append({"name": name, "category": getattr(f, "__module__", None) or m.__name__, "syntax": [syntax], "description": " ".join(doc.strip().split("\n\n")[0].split())})
    return out

class Refused(Exception): pass

def evaluator(mods):
    def find(name):
        for m in mods:
            if not name.startswith("_") and hasattr(m, name): return getattr(m, name)
        return None
    symbol = next((getattr(m, "Symbol") for m in mods if hasattr(m, "Symbol")), None)
    integer = next((getattr(m, "Integer") for m in mods if hasattr(m, "Integer")), None)
    def walk(n):
        if isinstance(n, ast.Expression): return walk(n.body)
        if isinstance(n, ast.Constant):
            if isinstance(n.value, bool) or not isinstance(n.value, (int, float, str)): raise Refused("a constant of a kind not taken")
            if isinstance(n.value, str): return walk(ast.parse(n.value.replace("^", "**"), mode="eval"))
            return integer(n.value) if integer and isinstance(n.value, int) else n.value
        if isinstance(n, ast.Name):
            f = find(n.id)
            if f is not None and not callable(f): return f
            if symbol is None: raise Refused("unknown name %s" % n.id)
            return symbol(n.id)
        if isinstance(n, ast.BinOp) and type(n.op) in ALLOWED: return ALLOWED[type(n.op)](walk(n.left), walk(n.right))
        if isinstance(n, ast.UnaryOp) and isinstance(n.op, (ast.USub, ast.UAdd)): v = walk(n.operand); return -v if isinstance(n.op, ast.USub) else v
        if isinstance(n, (ast.Tuple, ast.List)): return [walk(e) for e in n.elts]
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and not n.keywords:
            f = find(n.func.id)
            if f is None or not callable(f): raise Refused("no function %s in the modules handed in" % n.func.id)
            return f(*[walk(a) for a in n.args])
        raise Refused("a form not taken: %s" % type(n).__name__)
    def evaluate(text):
        v = walk(ast.parse(str(text).replace("^", "**"), mode="eval"))
        if hasattr(v, "doit"): v = v.doit()
        out = {"value": str(v).replace("**", "^")}
        if isinstance(v, bool) or str(v) in ("True", "False"): out.update(type="boolean", value=str(v).lower())
        else:
            try:
                if getattr(v, "free_symbols", None): raise TypeError
                c = complex(v)
                if c.imag: raise TypeError
                out.update(type="number", number=c.real)
            except Exception: out["type"] = "other"
        return out
    return evaluate

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--modules", required=True); ap.add_argument("--port", type=int, default=0); a = ap.parse_args()
    names = [x for x in a.modules.split(",") if x]; mods = load(names); fns = functions(mods); ev = evaluator(mods)
    about = {"name": "python " + "+".join(names), "version": " ".join("%s %s" % (m.__name__, getattr(m, "__version__", "?")) for m in mods), "functions": fns}
    class H(BaseHTTPRequestHandler):
        def log_message(self, *a): pass
        def send(self, code, obj):
            b = json.dumps(obj).encode(); self.send_response(code); self.send_header("content-type", "application/json"); self.send_header("content-length", str(len(b))); self.end_headers(); self.wfile.write(b)
        def do_GET(self):
            self.send(200, about) if self.path == "/functions" else self.send(404, {"refused": "no such path"})
        def do_POST(self):
            if self.path != "/evaluate": return self.send(404, {"refused": "no such path"})
            try:
                body = json.loads(self.rfile.read(int(self.headers.get("content-length") or 0)) or b"{}")
                self.send(200, ev(body.get("expression", "")))
            except Refused as e: self.send(200, {"refused": str(e)})
            except Exception as e: self.send(200, {"refused": ("%s: %s" % (type(e).__name__, e))[:200]})
    s = HTTPServer(("127.0.0.1", a.port), H); print(json.dumps({"port": s.server_address[1]}), flush=True); s.serve_forever()

if __name__ == "__main__": main()
