"""从 Mathlib 的 git 历史里，数出每个月末各目录的定理数。
用法：python3 tools/mathlib.py <mathlib3 裸库> <mathlib4 裸库>
2023 年 7 月及以前用 mathlib3（Lean 3），之后用 mathlib4（Lean 4，移植于该月完成）。"""
import sys, re, subprocess, json, collections
from pathlib import Path
R = Path(__file__).resolve().parents[1]; M3, M4 = sys.argv[1:3]
RX = re.compile(rb'^(?:@\[[^\]]*\]\s*)?(?:(?:private|protected|nonrec|noncomputable|public|scoped|local)\s+)*(?:theorem|lemma)\s', re.M)
DEF = re.compile(rb'^import\s+(?:all\s+)?(?:Mathlib)\.(\w+)', re.M)
def git(d, *a): return subprocess.run(['git', '-C', d, *a], check=True, capture_output=True).stdout.decode()
def camel(s): return ''.join(p[:1].upper() + p[1:] for p in s.split('_'))
class Blob:
    def __init__(s, d): s.p = subprocess.Popen(['git', '-C', d, 'cat-file', '--batch'], stdin=subprocess.PIPE, stdout=subprocess.PIPE); s.c = {}
    def n(s, h):
        if h not in s.c:
            s.p.stdin.write(h.encode() + b'\n'); s.p.stdin.flush(); sz = int(s.p.stdout.readline().split()[2]); t = s.p.stdout.read(sz); s.p.stdout.read(1)
            s.c[h] = (len(RX.findall(t)), t.count(b'\n'))
        return s.c[h]
SKIP = {'Tactic', 'Meta', 'Util', 'Lean', 'Testing', 'Deprecated', 'Init', 'Std', 'Control', 'Mathport', 'System', 'Basic'}
out = []
def month_ends(d, a, b):
    log = [l.split() for l in git(d, 'log', '--first-parent', '--format=%H %cI').splitlines()]; last = {}
    for h, t in log: last.setdefault(t[:7], h)
    return [(m, last[m]) for m in sorted(last) if a <= m <= b]
for d, a, b, root in [(M3, '2017-07', '2023-07', 'src/'), (M4, '2023-08', '2026-12', 'Mathlib/')]:
    B = Blob(d)
    for m, h in month_ends(d, a, b):
        cnt = collections.Counter(); files = lines = 0
        tree = git(d, 'ls-tree', '-r', h)
        rt = root if ('\t' + root) in tree else ''
        for l in tree.splitlines():
            meta, p = l.split('\t'); 
            if not p.endswith('.lean') or not p.startswith(rt): continue
            q = p[len(rt):-5].split('/')
            if len(q) < 2: continue
            q = [camel(x) for x in q] if d == M3 else q
            if q[0] in SKIP or (d == M3 and q[0] in ('Test', 'Archive', 'Docs', 'Counterexamples', 'Scripts', 'Leanpkg')): continue
            n, ln = B.n(meta.split()[2]); files += 1; lines += ln
            cnt[q[0] + '/' + q[1]] += n
        out.append(dict(m=m, h=h[:10], files=files, lines=lines, c=cnt)); 
        if m.endswith('12') or m == '2023-07' or m == '2023-08': print(m, files, lines, sum(cnt.values()), len(cnt))
json.dump(out, open(R / 'data/mathlib.json', 'w'), separators=(',', ':'))
# 目录之间的引用（今天）
f = out[-1]; top = collections.Counter()
for k, v in f['c'].items(): top[k.split('/')[0]] += v
print(top.most_common()); print([(k, v) for k, v in f['c'].most_common(330)])
