"""把 data/mathlib.json 排成第二张图：国是 Mathlib 的一级目录，城是二级目录，面积严格等比于定理条数。"""
import json, re, subprocess, base64, struct, collections, sys
from pathlib import Path
R = Path(__file__).resolve().parents[1]
F = json.load(open(R / 'data/mathlib.json')); N = []; cid = {}; C = []
for l in open(R / 'data/mathlib-names.txt', encoding='utf8'):
    l = l.strip()
    if l[0] == '@':
        a = l[1:].split(' ', 4); N.append([a[0], a[1], a[4], float(a[2]), float(a[3])]); C.append([len(N) - 1, '', '其余']); cid[a[0] + '/'] = len(C) - 1
    else:
        for k, v in re.findall(r'(\w+)=(.*?)(?= \w+=|$)', l): C.append([len(N) - 1, k, v]); cid[N[-1][0] + '/' + k] = len(C) - 1
ni = {n[0]: i for i, n in enumerate(N)}; frames = []; meta = []; miss = collections.Counter()
for t, f in enumerate(F):
    c = collections.Counter()
    for k, v in f['c'].items():
        k = k.replace('Category/', 'CategoryTheory/') if k.startswith('Category/') else k.replace('ProbabilityTheory/', 'Probability/'); d = k.split('/')[0]
        if d not in ni: miss[d] += v; continue
        if v: c[cid.get(k, cid[d + '/'])] += v
    frames.append(dict(t=t, c=[[i, v] for i, v in sorted(c.items())], isl=[])); meta.append([f['m'], f['files'], f['lines'], sum(c.values())])
print('未归类', miss)
D = dict(W=1500, H=1140, land=900000, exp=1, nations=[dict(x=.14 + .74 * n[3], y=.12 + .76 * n[4]) for n in N], cities=[dict(n=c[0]) for c in C], frames=frames, islands=[])
json.dump(D, open(R / 'data/build/in2.json', 'w')); subprocess.run(['node', str(R / 'tools/layout.mjs'), str(R / 'data/build/in2.json'), str(R / 'data/build/out2.json')], check=True)
buf = bytearray(); put = lambda *v: buf.extend(struct.pack('<%dh' % len(v), *v)); q = lambda v, s: max(-32768, min(32767, round(v * s)))
O = json.load(open(R / 'data/build/out2.json')); L = O[-1]['n']  # 整体平移，使今天的大陆居中
sx = 760 - (min(x - w ** .5 for _, x, _, w in L) + max(x + w ** .5 for _, x, _, w in L)) / 2; sy = 590 - (min(y - w ** .5 for _, _, y, w in L) + max(y + w ** .5 for _, _, y, w in L)) / 2
for f in O:
    for r in f['n'] + f['c']: r[1] += sx; r[2] += sy
for f in O:
    put(f['t'], len(f['n']), len(f['c']), 0)
    for i, x, y, w in f['n']: put(i, q(x, 10), q(y, 10), q(max(w, 0) ** .5, 40))
    for i, x, y, w, a in f['c']: put(i, q(x, 10), q(y, 10), q((abs(w) ** .5) * (1 if w >= 0 else -1), 40), q(a, 1))
# 引用：今天各国之间
imp = collections.Counter(); M4 = Path(sys.argv[1]) if len(sys.argv) > 1 else None
if M4:
    for p in (M4 / 'Mathlib').rglob('*.lean'):
        s = p.relative_to(M4 / 'Mathlib').parts
        if len(s) < 2 or s[0] not in ni: continue
        for a in re.findall(r'^(?:public )?(?:meta )?import (?:all )?Mathlib\.(\w+)\.', p.read_text(encoding='utf8'), re.M):
            if a in ni and a != s[0]: imp[ni[s[0]], ni[a]] += 1
    json.dump([[a, b, n] for (a, b), n in imp.items()], open(R / 'data/mathlib-imports.json', 'w'))
I = json.load(open(R / 'data/mathlib-imports.json'))
# 对照：第一张图各国的定理，有多少验证过
E = json.load(open(R / 'data/cities.json', encoding='utf8')); NN = json.load(open(R / 'data/nations.json', encoding='utf8')); cmp = []
for n in NN:
    th = [e for e in E if e['nat'] == n[0] and e['st'] in ('done', 'proved', 'disproved') and not set(e['fl']) & {'C', 'M'}]; cmp.append([n[1], len(th), sum(bool(e.get('formal')) for e in th), n[2]])
js = 'window.JX={W:1500,H:1140,N:%s,C:%s,M:%s,I:%s,K:%s,F:"%s"};' % (*[json.dumps(v, ensure_ascii=False, separators=(',', ':')) for v in ([n[:3] for n in N], C, meta, I, cmp)], base64.b64encode(bytes(buf)).decode())
open(R / 'assets/jiqi-data.js', 'w', encoding='utf8').write(js); print(len(js) // 1024, 'KB', len(C), meta[0], meta[-1], sorted(I, key=lambda x: -x[2])[:6]); print(sorted(cmp, key=lambda c: -c[2] / max(1, c[1])))
