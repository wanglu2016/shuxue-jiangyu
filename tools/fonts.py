"""按页面实际用字裁剪思源字体。用法：python3 tools/fonts.py <noto-cjk 目录>"""
import sys, subprocess, glob
from pathlib import Path
R = Path(__file__).resolve().parents[1]; src = Path(sys.argv[1]); out = R / 'assets/fonts'; out.mkdir(exist_ok=True)
t = set(''.join(chr(i) for i in range(32, 127)))
for f in ['index.html', 'jiqi.html'] + glob.glob(str(R / 'assets/*.js')):
    p = R / f
    if p.exists(): t |= set(p.read_text(encoding='utf8'))
(R / 'data/build/chars.txt').write_text(''.join(sorted(c for c in t if ord(c) >= 32)), encoding='utf8')
for a, w, fam, wt in [('Serif', 'SemiBold', 'Noto Serif SC', 600), ('Serif', 'Black', 'Noto Serif SC', 900), ('Sans', 'Regular', 'Noto Sans SC', 400), ('Sans', 'Medium', 'Noto Sans SC', 500), ('Sans', 'Bold', 'Noto Sans SC', 700)]:
    n = f'Noto{a}SC-{w}'
    subprocess.run(['pyftsubset', str(src / a / 'SubsetOTF/SC' / (n + '.otf')), '--text-file=' + str(R / 'data/build/chars.txt'), '--flavor=woff2', '--layout-features=*', '--output-file=' + str(out / (n + '.woff2'))], check=True)
(out / 'fonts.css').write_text('/* 思源宋体、思源黑体，按本项目用字裁剪。SIL Open Font License 1.1，见 OFL.txt */\n' + ''.join(f"@font-face{{font-family:'{f}';font-weight:{w};font-display:swap;src:url('Noto{a}SC-{n}.woff2') format('woff2')}}\n" for a, n, f, w in [('Serif', 'SemiBold', 'Noto Serif SC', 600), ('Serif', 'Black', 'Noto Serif SC', 900), ('Sans', 'Regular', 'Noto Sans SC', 400), ('Sans', 'Medium', 'Noto Sans SC', 500), ('Sans', 'Bold', 'Noto Sans SC', 700)]), encoding='utf8')
