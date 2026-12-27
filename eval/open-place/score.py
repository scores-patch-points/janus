"""score.py: what the door said, against a key fixed beforehand. By code; no model is asked.   python3 score.py <questions.json> <plan.json> <name>=<out dir> [<name>=<out dir> ...]
RIGHT  who, whom, when, where: some right way to say it in the key holds all the longer words of what was said, or is held in it.   how many: the number.   yes or no: the same one.
       why: at least half of the longer words agree both ways (F1) with a way in the key.   WRONG: anything else that was said, and anything said where the key is "unstated".   STOP: nothing was said.
The interval is over notes drawn with replacement."""
import json, os, random, sys, unicodedata
def toks(s):
    out = ['']
    for c in unicodedata.normalize('NFC', str(s)).casefold(): out[-1] += c if c.isalnum() else ''; out += [] if c.isalnum() else ['']
    return [t for t in out if t]
def long(s): t = toks(s); return {x for x in t if len(x) > 3 or x.isdigit()} or set(t)
def right(q, said):
    k, a = q['kind'], q['answer']
    if a == 'unstated': return False
    if k == 'yesno' or a in ('yes', 'no'): return said == a
    if k == 'howmany': return bool(set(toks(said)) & {t for w in a for t in toks(w)[:1]})
    s = long(said)
    if k == 'why': return any(2 * len(s & long(w)) >= .5 * (len(s) + len(long(w))) for w in a)
    return any(long(w) <= s or s <= long(w) for w in a)
def said(m, qid):
    a = (m or {}).get('answers', {}).get(qid)
    if m is None or m.get('failed') or a is None: return None, 'not run: ' + str((m or {}).get('failed'))[:80]
    if isinstance(a, dict): return None, 'error: ' + a['error'][:80]
    s = next((x for x in reversed(a) if x.get('act') == 'question'), a[-1] if a else {})
    if s.get('filled'): return ' and '.join(str(f.get('words') or f.get('who')) for f in s['filled']), None
    if s.get('count'): return str(s['count']['value']), None
    if (s.get('answer') or {}).get('value') is not None: return str(s['answer']['value']), None
    if s.get('answer') and 'follows' in s['answer']: return ('yes' if s['answer']['follows'] else 'no'), None
    u = s.get('unanswered') or {}; return None, ('not heard as a question' if s.get('act') != 'question' else (u.get('laid') or {}).get('gap') or next((g.get('gap') for g in u.get('gaps') or [] if g.get('gap')), None) or u.get('verdict', 'said nothing'))
def boot(v, n=10000, seed=1):
    r = random.Random(seed); x = sorted((lambda s: sum(a for a, _ in s) / sum(b for _, b in s))([r.choice(v) for _ in v]) for _ in range(n)); return [round(100 * x[int(n * .025)], 1), round(100 * x[int(n * .975) - 1], 1)]
if __name__ == '__main__':
    N = json.load(open(sys.argv[1])); L = {x['id']: x['lang'] for x in json.load(open(sys.argv[2]))}; res = {}
    for arg in sys.argv[3:]:
        name, d = arg.split('='); rows = []
        for n in N:
            f = os.path.join(d, n['id'] + '.json'); m = json.load(open(f)) if os.path.exists(f) else None
            for i, q in enumerate(n['questions']):
                s, why = said(m, f'Q{i + 1}'); rows.append(dict(id=f"{n['id']} Q{i + 1}", note=n['id'], lang=L[n['id']], kind=q['kind'], q=q['q'], key=q['answer'], said=s, why=why, mark='stop' if s is None else 'right' if right(q, s) else 'wrong'))
        c = lambda rs: '/'.join(str(sum(r['mark'] == k for r in rs)) for k in ('right', 'wrong', 'stop')); print(f'== {name}: right/wrong/stop'); print('all', c(rows))
        for f in ('kind', 'lang'): print('  '.join(f'{v} {c([r for r in rows if r[f] == v])}' for v in dict.fromkeys(r[f] for r in rows)))
        for k in ('right', 'wrong'): print(f'share {k}, % and 95% interval', round(100 * sum(r['mark'] == k for r in rows) / len(rows), 1), boot([(sum(r['mark'] == k for r in rows if r['note'] == n['id']), len(n['questions'])) for n in N]))
        for r in rows:
            if r['said'] is not None: print(r['mark'].upper(), r['id'], r['lang'], r['kind'], '|', r['q'], '| SAID', r['said'], '| KEY', r['key'])
        t = {}
        for r in rows:
            if r['said'] is None: t[r['why']] = t.get(r['why'], 0) + 1
        print('stops:', sorted(t.items(), key=lambda x: -x[1])); res[name] = rows
    json.dump(res, open(os.environ.get('SCORES', '/dev/null'), 'w'), ensure_ascii=False, indent=1)
