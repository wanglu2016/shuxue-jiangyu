"""读 data/cities/*.txt，检查引用与年份，配上“1000+ 定理”清单里的形式化状态，写出 data/cities.json 与 data/cities.csv。
每行：代号|名称|英文名|年份|人物|地方|依赖|说明|公式|标记
年份：1801；1637>1995（提出>解决）；1946>!2026（被否定）；1742>（未决）；1859>~2026（有声明，待审）。
标记：C 理论/概念  M 方法  AC= 等价于选择公理  ac 需要某种选择公理  M~ 声明附有 Lean 形式证明"""
import re, glob, json, csv, sys, unicodedata
from pathlib import Path
R = Path(__file__).resolve().parents[1]
E, nat, warn = [], None, []
for f in sorted(glob.glob(str(R / 'data/cities/*.txt'))):
    for n, l in enumerate(open(f, encoding='utf8'), 1):
        l = l.rstrip('\n')
        if not l: continue
        if l[0] == '@': nat = l[1:]; continue
        p = l.split('|')
        if len(p) > 10:  # 公式里可能含竖线
            p = p[:8] + ['|'.join(p[8:-1]), p[-1]]
        assert len(p) == 10, (f, n, len(p), l)
        i, zh, en, y, who, loc, dep, txt, tex, fl = p
        m = re.match(r'^(-?\d+)(?:(>)([!~]?)(-?\d+)?)?$', y); assert m, (i, y)
        y0 = int(m[1]); y1 = int(m[4]) if m[4] else (None if m[2] else y0)
        st = 'open' if m[2] and not m[4] else {'!': 'disproved', '~': 'claimed', '': 'proved', None: 'done'}[m[3] if m[2] else None]
        if ' > ' in who: a, b = who.split(' > ')
        else: a, b = (who, '')
        E.append(dict(id=i, nat=nat, zh=zh, en=en, y0=y0, y1=y1, st=st, who=a, by=b, loc=loc, dep=[d for d in dep.split(',') if d], txt=txt, tex=tex, fl=fl.split()))
ids = {}
for e in E:
    assert e['id'] not in ids, ('重复', e['id']); ids[e['id']] = e
names = {}
for e in E:
    if e['zh'] in names: warn.append(('重名', e['zh']))
    names[e['zh']] = 1
END = 2026
for e in E:
    d2 = []
    for d in e['dep']:
        r = d if d in ids else d[:-1] if d[-1] in '0123456789' and d[:-1] in ids else None
        if not r: warn.append(('找不到', e['id'], d)); continue
        if r == e['id']: warn.append(('自引', r)); continue
        p = ids[r]; end = e['y1'] or END
        if p['y0'] > end or (p['st'] in ('done',) and p['y1'] > end): warn.append(('年份倒置', e['id'], end, r, p['y0'])); continue
        if p['st'] in ('proved', 'disproved') and p['y1'] > end: warn.append(('  提示：依赖时尚未证明', e['zh'], end, p['zh'], p['y1']))
        d2.append(r)
    e['dep'] = list(dict.fromkeys(d2))
# 环检查
col = {}
def dfs(v, path):
    col[v] = 1
    for d in ids[v]['dep']:
        if col.get(d) == 1: warn.append(('成环', path + [v, d]))
        elif d not in col: dfs(d, path + [v])
    col[v] = 2
sys.setrecursionlimit(5000)
for v in ids:
    if v not in col: dfs(v, [])
# 形式化状态
norm = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', s.replace('ł','l').replace('Ł','L').replace('&ndash;','')).encode('ascii', 'ignore').decode().lower()).replace('theorem', '')
T = json.load(open(R / 'data/thm1000.json', encoding='utf8'))
by = {}
for q, t, msc, full in T: by.setdefault(norm(t), (q, t, full))
alias = {'rhyp': None}
hit = 0
for e in E:
    k = by.get(norm(e['en']))
    if k and e['id'] not in alias:
        e['q'] = k[0]; e['ftitle'] = k[1]
        e['formal'] = sorted(s for s, v in k[2].items() if v == 'formalized'); hit += 1
for r in csv.DictReader(open(R / 'data/formal.csv', encoding='utf8')):
    e = ids[r['id']]
    if not e.get('formal'): e['formal'] = [r['system']]; e['fnote'] = r['evidence']
for w in warn: print(*w)
print(len(E), '座城；', hit, '条对上 1000+ 清单，其中已形式化', sum(bool(e.get('formal')) for e in E))
import collections
print(collections.Counter(e['st'] for e in E)); print(collections.Counter(e['nat'] for e in E)); print(collections.Counter(e['loc'] for e in E))
json.dump(E, open(R / 'data/cities.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0)
