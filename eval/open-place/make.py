"""make.py: the made-up data, by fresh calls that are told nothing of what is tested.   python3 make.py plan <set> <langs,> <seed> <prefix> | notes <set> | questions <set>"""
import json, os, random, sys
import call
D = os.path.dirname(os.path.abspath(__file__)) + '/data/'; NAME = dict(en='English', es='Spanish', fr='French', ru='Russian', tr='Turkish', de='German', it='Italian', pt='Portuguese')
TOPICS = ['work', 'housing', 'family', 'health', 'money', 'a dispute between neighbours or relatives', 'a journey', 'a school or a club']; KINDS = ['who', 'whom', 'when', 'where', 'howmany', 'why', 'yesno', 'notsaid']
def plan(name, langs, seed, prefix):
    """every note gets six of the eight kinds, so that over the set each kind comes equally often"""
    r = random.Random(seed); n = len(langs); T = (TOPICS * n)[:n]; r.shuffle(T); own = set(r.sample(range(n), n // 4)); left = {k: 0 for k in KINDS}; out = []
    for i, l in enumerate(langs):
        ks = sorted(KINDS, key=lambda k: (left[k], r.random()))[:6]
        for k in ks: left[k] += 1
        out.append(dict(id=f'{prefix}{i + 1:02d}', lang=l, topic=T[i], voice='I' if i in own else 'third', kinds=[k for k in KINDS if k in ks]))
    json.dump(out, open(D + f'{name}.plan.json', 'w'), indent=1)
NOTE = """Write {n} short private notes, each about different made-up people. They are the kind of thing somebody would write in a private diary or message about ordinary life. No real people, companies or events; use invented names and varied places.
Each note: 8 to 10 plain sentences, 90 to 130 words, natural wording, in the language asked. Do not write lists or dialogue lines; no quotation marks.
Each note must hold, worked in naturally:
- 4 or 5 people, some of them also referred to by pronouns and by a description (the landlord, her brother, the older nurse);
- at least one thing somebody says or claims that the note does not confirm, one denial or thing that did not happen, one change of mind or reversal, one thing someone may, must or can do, and one reason given for something;
- at least two times at which something happened, and at least two places where something happened;
- at least one number of people or things (small, countable).
The notes to write:
{list}
Answer with JSON only: a list of {{"id", "text"}}."""
WORDS = ('in your own ordinary words; do not copy whole sentences.', "in the note's own words: use the same verb and the same names or nouns as the sentence that answers it, as somebody does who has the note fresh in mind.") # the second only for a set whose name ends in `words` (exploratory)
KIND = dict(who='a question that asks who did something or who is something', whom='a question that asks to, for, with or about whom, or whom somebody did something to', when='a question that asks when something happened or will happen', where='a question that asks where something happened or where somebody or something is',
  howmany='a how many question about people or things, whose answer is a number the note states', why='a why question whose reason the note gives', yesno='a yes or no question about what happened, was denied, was only claimed, or was taken back',
  notsaid='a who, when, where or yes or no question that sounds natural but whose answer the note does not give, or that the note only reports as what somebody claims')
ASK = """Below are {n} short notes. For each, write 6 questions that the writer of the note, or somebody close to them, might ordinarily ask about it some weeks later. Write in the same language as the note. The kinds wanted are listed with each note, one question of each kind, in that order:
{kinds}
Except for "notsaid", each question must be answerable from the note alone by a careful reader, with one right answer. Ask about different parts of the note, {words} In a note told by "I", the questions are asked by that same person (use I, me, my), and "I" is never the answer.
Make about half of the yes/no answers "no" over the whole set.
Answer with JSON only: a list of {{"id", "questions": [{{"kind", "q", "answer"}}]}}. "answer" is: for yesno, "yes" or "no"; for notsaid, "unstated"; for howmany, a list of the ways to write the number, figure first; for who and whom, a list of every way the note names or describes that person; for when and where, a list of the ways to say it that are right, shortest first, each in the words of the note; for why, a list with one item, the clause of the note that gives the reason, copied exactly.

{notes}"""
SYS = 'You write careful test material. You answer with valid JSON and nothing else.'
def batches(x, n): return [x[i:i + n] for i in range(0, len(x), n)]
if __name__ == '__main__':
    what, name = sys.argv[1:3]
    if what == 'plan': plan(name, sys.argv[3].split(','), int(sys.argv[4]), sys.argv[5]); sys.exit()
    P = json.load(open(D + f'{name}.plan.json')); by = {x['id']: x for x in P}; jobs = []
    if what == 'notes':
        for i, b in enumerate(batches(P, 6)): jobs.append((i, SYS, NOTE.format(n=len(b), list='\n'.join(f'- id {x["id"]}: in {NAME[x["lang"]]}; about {x["topic"]}; told {"by I" if x["voice"] == "I" else "in the third person"}' for x in b)), 'notes'))
    else:
        S = json.load(open(D + f'{name}.notes.json'))
        for i, b in enumerate(batches(S, 6)): jobs.append((i, SYS, ASK.format(words=WORDS[name.endswith('words')], n=len(b), kinds='\n'.join(f'- {k}: {v}' for k, v in KIND.items()), notes='\n\n'.join(f'id {x["id"]} (kinds: {", ".join(by[x["id"]]["kinds"])}):\n{x["text"]}' for x in b)), 'questions'))
    r = call.many(jobs, 2); out = [x for i in sorted(r) for x in call.js(r[i])]; assert {x['id'] for x in out} == set(by), 'some are missing'
    if what == 'questions': assert all([q['kind'] for q in x['questions']] == by[x['id']]['kinds'] for x in out), 'kinds differ'
    json.dump(out, open(D + f'{name}.{what}.json', 'w'), ensure_ascii=False, indent=1); print(len(out), what)
