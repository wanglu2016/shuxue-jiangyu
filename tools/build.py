"""由 data/cities.json 算出每一年的影响分与面积，调用 layout.mjs 排版图，写出 assets/data.js 与 data/cities.csv。"""
import json, collections, subprocess, csv, base64, struct
from pathlib import Path
R = Path(__file__).resolve().parents[1]
E = json.load(open(R / 'data/cities.json', encoding='utf8')); N = json.load(open(R / 'data/nations.json', encoding='utf8'))
ni = {n[0]: i for i, n in enumerate(N)}; idx = {e['id']: i for i, e in enumerate(E)}
END = 2026
land = [e['y1'] if e['st'] in ('done', 'proved', 'disproved') else None for e in E]
isl = [i for i, e in enumerate(E) if e['st'] != 'done']
par = [[idx[d] for d in e['dep']] for e in E]
kids = [[] for _ in E]
for i, p in enumerate(par):
    for d in p: kids[d].append(i)
def influence(v, y):
    seen = {v: 0}; q = [v]; s = 0.0
    for x in q:
        for c in kids[x]:
            if c not in seen and land[c] is not None and land[c] <= y: seen[c] = seen[x] + 1; q.append(c); s += 0.5 ** (seen[c] - 1)
    return s, len(seen) - 1
years = sorted({y for y in land if y is not None} | {e['y0'] for e in E if e['st'] != 'done'} | {END})
frames = []
for y in years:
    c = [[i, 1 + influence(i, y)[0] ** 0.5] for i in range(len(E)) if land[i] is not None and land[i] <= y]
    s = [[k, 1 if (E[i]['st'] == 'claimed' and y >= E[i]['y1']) else 0] for k, i in enumerate(isl) if E[i]['y0'] <= y and not (land[i] is not None and land[i] <= y)]
    frames.append(dict(t=y, c=c, isl=s))
D = dict(W=1500, H=1140, land=905000, exp=0.62, nations=[dict(x=.15 + .72 * n[3], y=.13 + .75 * n[4]) for n in N], cities=[dict(n=ni[e['nat']]) for e in E], frames=frames, islands=[dict(n=ni[E[i]['nat']], r=12.5) for i in isl])
(R / 'data/build').mkdir(exist_ok=True)
json.dump(D, open(R / 'data/build/in.json', 'w'))
subprocess.run(['node', str(R / 'tools/layout.mjs'), str(R / 'data/build/in.json'), str(R / 'data/build/out.json')], check=True)
O = json.load(open(R / 'data/build/out.json'))
buf = bytearray()
def put(*v): buf.extend(struct.pack('<%dh' % len(v), *v))
q = lambda v, s: max(-32768, min(32767, round(v * s)))
for f in O:
    put(f['t'], len(f['n']), len(f['c']), len(f['i']))
    for i, x, y, w in f['n']: put(i, q(x, 10), q(y, 10), q(max(w, 0) ** .5, 40))
    for i, x, y, w, a in f['c']: put(i, q(x, 10), q(y, 10), q((abs(w) ** .5) * (1 if w >= 0 else -1), 40), q(a, 100))
    for i, x, y, d in f['i']: put(i, q(x, 10), q(y, 10), d)
fin = [influence(i, END) for i in range(len(E))]
C = [[e['id'], ni[e['nat']], e['zh'], e['en'], e['y0'], e['y1'], {'done': 0, 'proved': 1, 'disproved': 2, 'open': 3, 'claimed': 4}[e['st']], e['who'], e['by'], e['loc'], par[i], e['txt'], e['tex'], ' '.join(e['fl']), '/'.join(e.get('formal', [])), e.get('q', ''), e.get('fnote', '')] for i, e in enumerate(E)]
js = 'window.SX={W:1500,H:1140,N:%s,C:%s,I:%s,F:"%s"};' % tuple([json.dumps(v, ensure_ascii=False, separators=(',', ':')) for v in ([n[:3] + [n[5]] for n in N], C, isl)] + [base64.b64encode(bytes(buf)).decode()])
open(R / 'assets/data.js', 'w', encoding='utf8').write(js)
w = csv.writer(open(R / 'data/cities.csv', 'w', encoding='utf-8-sig', newline=''))
w.writerow('代号 分支 名称 英文名 提出年 解决年 状态 提出者 解决者 地方 依赖 影响分 后续成果数 说明 公式 机器验证'.split())
for i, e in enumerate(E):
    w.writerow([e['id'], N[ni[e['nat']]][1], e['zh'], e['en'], e['y0'], e['y1'] or '', dict(done='已立', proved='已证', disproved='已否定', open='未决', claimed='有声明待审')[e['st']], e['who'], e['by'], e['loc'], ' '.join(E[p]['zh'] for p in par[i]), round(fin[i][0], 1), fin[i][1], e['txt'], e['tex'], '/'.join(e.get('formal', []))])
print(len(js) // 1024, 'KB', len(O), '帧')
