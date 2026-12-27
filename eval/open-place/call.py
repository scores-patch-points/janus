"""call.py: one fresh call to the frontier model, headless, on the login already here: no tools, no MCP, no settings, no memory, nothing kept. Answers are kept by the hash of what was asked, so a stopped run goes on.
KF_MODEL names the model; KF_CALLS the folder of kept answers; KF_EMPTY an empty folder to stand in."""
import concurrent.futures as cf, hashlib, json, os, re, subprocess, threading, time
MODEL, KEEP, EMPTY = os.environ['KF_MODEL'], os.environ['KF_CALLS'], os.environ['KF_EMPTY']; os.makedirs(KEEP, exist_ok=True); os.makedirs(EMPTY, exist_ok=True); stop = threading.Event()
class Stopped(Exception): pass

def path_of(system, prompt, tag=''): return f'{KEEP}/{hashlib.sha256(json.dumps([MODEL, system, prompt, tag]).encode()).hexdigest()[:24]}.json'
def ask(system, prompt, name='', tag=''):
    f = path_of(system, prompt, tag)
    if os.path.exists(f): return json.load(open(f))['text']
    for again in range(3):
        if stop.is_set(): raise Stopped()
        env = {k: os.environ[k] for k in ('HOME', 'PATH', 'USER') if k in os.environ} | {'TERM': 'dumb'}
        try: r = subprocess.run(['claude', '-p', '--model', MODEL, '--tools', '', '--safe-mode', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--system-prompt', system, '--output-format', 'json'], input=prompt, capture_output=True, text=True, cwd=EMPTY, env=env, timeout=300)
        except subprocess.TimeoutExpired: print('no answer in 300 s', name, flush=True); continue
        try: d = json.loads(r.stdout)
        except Exception: d = {'is_error': True, 'result': (r.stdout + r.stderr)[-400:]}
        if not d.get('is_error') and d.get('num_turns') == 1:
            json.dump(dict(name=name, system=system, prompt=prompt, tag=tag, text=d['result'], models=list(d.get('modelUsage', {})), ms=d.get('duration_ms'), usage={k: d['usage'].get(k) for k in ('input_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens', 'output_tokens')}), open(f, 'w'), ensure_ascii=False); return d['result']
        print('call failed', name, str(d.get('result'))[:300], flush=True)
        if re.search(r'limit|credit|login|auth|billing', str(d.get('result')), re.I): stop.set(); raise Stopped()
        time.sleep(10)
    raise RuntimeError(f'no answer: {name}')

def js(text):
    """the JSON in an answer"""
    t = re.sub(r'^```(?:json)?|```$', '', text.strip(), flags=re.M).strip(); a = min([i for i in (t.find('{'), t.find('[')) if i >= 0]); return json.JSONDecoder().raw_decode(t[a:])[0]

def many(jobs, at_once=4):
    """jobs: [(key, system, prompt, name)] → {key: text}; what was not answered is left out and said"""
    out = {}
    with cf.ThreadPoolExecutor(at_once) as ex:
        fs = {ex.submit(ask, s, p, n): k for k, s, p, n in jobs}
        for f in cf.as_completed(fs):
            try: out[fs[f]] = f.result()
            except Stopped: pass
            except Exception as e: print('left out', fs[f], str(e)[:200], flush=True)
    print(f'{len(out)} of {len(jobs)} answered', flush=True); return out
