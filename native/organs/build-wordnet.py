#!/usr/bin/env python3
"""build-wordnet.py: WordNet 3.0's nouns and verbs as word-kin.mjs reads them (native/data/wordnet-3.0.json.br, packed by `node word-kin.mjs --pack <json>`).
Each row: [part of speech, [[word, which of the word's senses this is], ...], what it means, the rows it is derivationally tied to]. Its licence travels in the file.
usage: python3 -I build-wordnet.py <nltk corpora/wordnet.zip> out.json"""
import zipfile,json,sys
Z=zipfile.ZipFile(sys.argv[1]); D={}; order=[]; I={}
for pos in('noun','verb'):
  for l in Z.read(f'wordnet/data.{pos}').decode('latin-1').splitlines():
    if l.startswith(' '):continue
    a,g=l.split(' | ',1); p=a.split(); wc=int(p[3],16); ws=[p[4+2*i].lower().replace('_',' ') for i in range(wc)]; k=4+2*wc; n=int(p[k])
    key=(pos[0],p[0]); order.append(key); D[key]=(ws,[tuple(p[k+1+4*i:k+5+4*i]) for i in range(n)],g.split('; "')[0].strip().rstrip(';'))
  for l in Z.read(f'wordnet/index.{pos}').decode('latin-1').splitlines():
    if l.startswith(' '):continue
    p=l.split(); n=int(p[2]); 
    for r,o in enumerate(p[-n:],1): I[((pos[0],o),p[0].replace('_',' '))]=r
at={k:i for i,k in enumerate(order)}
out=[]
for k in order:
  ws,pt,g=D[k]; der=sorted({at[(t[2],t[1])] for t in pt if t[0]=='+' and (t[2],t[1]) in at})
  out.append([k[0],[[w,I.get((k,w),0)] for w in ws],g,der])
json.dump({"source":"WordNet 3.0, Copyright 2006 by Princeton University. All rights reserved.","licence":Z.read("wordnet/LICENSE").decode("latin-1"),"synsets":out},open(sys.argv[2],'w'),separators=(',',':'),ensure_ascii=False)
