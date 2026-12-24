import re,glob,json,collections,sys
out=[]
for f in glob.glob(''+sys.argv[1]+'/_thm/*.md'):
    s=open(f,encoding='utf8').read()
    t=re.search(r'^# (.+)$',s,re.M); m=re.search(r"msc_classification: '?(\w+)",s)
    sys=[k for k in ('lean','rocq','isabelle','metamath','mizar','hol_light') if re.search(rf'^{k}:\n(?:.*\n)*?- status: formalized',s,re.M)]
    full={}
    cur=None
    for line in s.splitlines():
        k=re.match(r'^(\w+):',line)
        if k: cur=k[1]
        st=re.match(r'^\s*- status: (\w+)',line)
        if st: full[cur]=st[1]
    out.append((f.split('/')[-1][:-3],t[1] if t else '?',m[1] if m else '?',full))
json.dump(out,open('data/thm1000.json','w'),ensure_ascii=False)
print(len(out),collections.Counter(tuple(sorted(set(x[3].values()))) for x in out))
print(collections.Counter(k for x in out for k,v in x[3].items() if v=='formalized'))
by=collections.defaultdict(list)
for q,t,m,fu in out:
    n=sum(v=='formalized' for v in fu.values())
    by[m].append(t.replace(' theorem','~')+('*' if n else ''))
for m in sorted(by): print(m,'; '.join(sorted(by[m])))
