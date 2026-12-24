"""WordNet 3.0 (Princeton, local nltk_data zip) -> relation between two words, per part of speech: same (share a synset), narrower/broader
(hypernym path up to 3 steps), opposite (antonym pointer), siblings (share a direct hypernym), else none. usage: python3 -I wordnet-ties.py <wordnet.zip> words.json out.json
WordNet 3.0 is Princeton's (WordNet licence). Hypernym walk of 3 steps and first-sense siblings: declared, typed in"""
import zipfile, json, sys, itertools
Z = zipfile.ZipFile(sys.argv[1])
def load(pos):
    idx, data = {}, {}
    for l in Z.read(f'wordnet/index.{pos}').decode('latin-1').splitlines():
        if l.startswith(' '): continue
        p = l.split(); n = int(p[2]); pc = int(p[3]); syn_cnt = int(p[4 + pc]); idx[p[0]] = p[-syn_cnt:]
    for l in Z.read(f'wordnet/data.{pos}').decode('latin-1').splitlines():
        if l.startswith(' '): continue
        p = l.split(' | ')[0].split(); off = p[0]; wc = int(p[3], 16); words = [p[4 + 2*i].lower() for i in range(wc)]
        k = 4 + 2*wc; pc = int(p[k]); ptrs = [p[k+1+4*i:k+5+4*i] for i in range(pc)]
        data[off] = (words, [(s, o, st) for s, o, _, st in ptrs])
    return idx, data
W = {'noun': load('noun'), 'verb': load('verb'), 'adj': load('adj')}
def up(data, off, n=3):
    seen, front = {}, [off]
    for d in range(1, n + 1):
        nxt = [o for f in front for s, o, _ in data[f][1] if s in ('@', '@i')]
        for o in nxt: seen.setdefault(o, d)
        front = nxt
    return seen
def rel(a, b, pos):
    idx, data = W[pos]; A, B = idx.get(a.replace(' ', '_')), idx.get(b.replace(' ', '_'))
    if not A or not B: return {'r': 'unknown'}
    if set(A) & set(B): s = (set(A) & set(B)).pop(); return {'r': 'same', 'synset': ', '.join(data[s][0])}
    for x in A:
        for s, o, st in data[x][1]:
            if s == '!' and o in B: return {'r': 'opposite', 'synset': ', '.join(data[x][0]) + ' / ' + ', '.join(data[o][0])}
    for x, y in itertools.product(A, B):
        if y in up(data, x): return {'r': 'narrower', 'synset': ', '.join(data[x][0]) + ' -> ' + ', '.join(data[y][0])}
        if x in up(data, y): return {'r': 'broader', 'synset': ', '.join(data[y][0]) + ' -> ' + ', '.join(data[x][0])}
    for x, y in itertools.product(A[:1], B[:1]):   # first senses only: siblings under one direct broader word
        hx = {o for s, o, _ in data[x][1] if s == '@'}; hy = {o for s, o, _ in data[y][1] if s == '@'}
        if hx & hy: return {'r': 'siblings', 'synset': ', '.join(data[(hx & hy).pop()][0])}
    return {'r': 'none'}
pairs = json.load(open(sys.argv[2])); out = {f'{p}|{a}|{b}': rel(a, b, p) for p, a, b in pairs}
json.dump(out, open(sys.argv[3], 'w'), indent=1)
