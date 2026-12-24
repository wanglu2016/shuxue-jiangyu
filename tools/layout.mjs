// 逐年算出每个国、每座城的位置与权重（倒着从今天往回算，保证版图稳定），以及海岛的位置。
// 用法: node tools/layout.mjs <输入json> <输出json>
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
vm.runInThisContext(fs.readFileSync(R + '/assets/geom.js', 'utf8'));
const G = globalThis.Geom, [, , IN, OUT] = process.argv, D = JSON.parse(fs.readFileSync(IN));
// D: {W,H,land, exp, nations:[{x,y}], cities:[{n}], frames:[{t, c:[[id,weight]], isl:[id]}], islands:[{n,r}]}
const { W, H } = D, N = D.nations.length; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const tot = f => f.c.reduce((s, c) => s + c[1], 0), last = D.frames.at(-1), Wf = tot(last);
const nat = D.nations.map(n => ({ x: n.x * W, y: n.y * H, bx: n.x * W, by: n.y * H, w: 0 }));
const city = D.cities.map(() => null), isl = D.islands.map(() => null);
const out = [];
function solveNations(f, iters, first) {
  const T = new Float64Array(N); for (const [i, w] of f.c) T[D.cities[i].n] += w;
  const s = D.land * Math.pow(tot(f) / Wf, D.exp) / tot(f);
  const live = []; for (let i = 0; i < N; i++) if (T[i] > 0) { nat[i].T = T[i] * s; if (nat[i].w <= 0) nat[i].w = nat[i].T / Math.PI; live.push(i); } else nat[i].w = 0;
  const S = live.map(i => nat[i]); let P;
  for (let k = 0; k < iters; k++) {
    P = G.nations(S); const cool = first ? Math.max(0.15, 1 - k / iters) : 0.5; let err = 0;
    S.forEach((n, i) => {
      const [a, cx, cy] = P[i].length ? G.area(P[i]) : [0, n.x, n.y];
      err = Math.max(err, Math.abs(a - n.T) / n.T);
      n.w = Math.max(n.T * 0.2, n.w + (n.T - a) / Math.PI * 0.55);
      const pull = first ? 0.35 * cool : 0.12, home = first ? 0.03 * cool + 0.002 : 0.05;
      n.x += (cx - n.x) * pull + (n.bx - n.x) * home; n.y += (cy - n.y) * pull + (n.by - n.y) * home;
      if (first && k < iters * 0.6) { n.x += (W * 0.51 - n.x) * 0.012; n.y += (H * 0.515 - n.y) * 0.012; }
    });
    if (!first && err < 0.02 && k > 6) break;
  }
  return [live, G.nations(S), S];
}
function solveCities(f, live, P, prev, iters) {
  const by = live.map(() => []), w = {}; for (const [i, v] of f.c) { by[live.indexOf(D.cities[i].n)].push(i); w[i] = v; }
  live.forEach((n, k) => {
    const poly = P[k], [A, cx, cy] = G.area(poly), L = by[k], sum = L.reduce((s, i) => s + w[i], 0);
    const old = prev[n], q = old ? Math.sqrt(A / old[0]) : 1;
    const S = L.map((i, j) => { let c = city[i];
      if (!c) { const a = j * 2.399963, r = Math.sqrt((j + 0.5) / L.length) * Math.sqrt(A / Math.PI) * 0.8; c = city[i] = { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), w: 0 }; }
      else if (old) { c.x = cx + (c.x - old[1]) * q; c.y = cy + (c.y - old[2]) * q; c.w *= q * q; }
      return c; });
    const T = L.map(i => w[i] / sum * A), avg = A / L.length;
    for (let it = 0; it < iters; it++) {
      const C = G.cities(S, poly); let err = 0;
      C.forEach((p, j) => { const c = S[j];
        if (!p.length) { c.w += avg * 0.08; c.x += (cx - c.x) * 0.02; c.y += (cy - c.y) * 0.02; err = 1; return; }
        const [a, x, y] = G.area(p); err = Math.max(err, Math.abs(a - T[j]) / T[j]);
        c.w += (T[j] - a) * 0.22; c.x += (x - c.x) * 0.45; c.y += (y - c.y) * 0.45; });
      const m = S.reduce((s, c) => s + c.w, 0) / S.length; for (const c of S) c.w -= m;
      if (err < 0.04 && it > 4) break;
    }
    prev[n] = [A, cx, cy];
  });
  for (let i = 0; i < city.length; i++) if (!(i in w)) city[i] = null;
  for (let n = 0; n < N; n++) if (!live.includes(n)) prev[n] = null;
}
function solveIslands(f, S, iters, first) {
  let mx = 0, my = 0, mw = 0; for (const n of S) { mx += n.x * n.w; my += n.y * n.w; mw += n.w; } mx /= mw; my /= mw;
  const live = f.isl.map(([i, dock]) => { const d = D.islands[i], h = nat[d.n], hx = h.w > 0 ? h.x : h.bx, hy = h.w > 0 ? h.y : h.by; let p = isl[i];
    if (!p) { let a = Math.atan2(hy - my, (hx - mx) * 0.8) + (rnd() - 0.5) * 0.5, r = Math.sqrt(h.w > 0 ? h.w : 1); p = isl[i] = { x: hx, y: hy };
      for (let k = 0; k < 400; k++) { p.x += Math.cos(a) * 6; p.y += Math.sin(a) * 6; if (S.every(n => Math.hypot(n.x - p.x, n.y - p.y) > Math.sqrt(n.w) + d.r + 10)) break; } }
    p.r = d.r; p.hx = hx; p.hy = hy; p.dock = dock; return p; });
  for (const k of isl.keys()) if (!f.isl.some(q => q[0] === k)) isl[k] = null;
  for (let it = 0; it < iters; it++) {
    const g = first ? 0.02 : 0.012;
    for (const p of live) { const ex = p.x - mx, ey = p.y - my, e = Math.hypot(ex, ey) || 1; p.x += (p.hx - p.x) * g + ex / e * 1.5; p.y += (p.hy - p.y) * g + ey / e * 1.5; }
    for (let r = 0; r < 3; r++) {
      for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) { const p = live[a], q = live[b], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, m = p.r + q.r + 17; if (d < m) { const u = (m - d) / 2 / d; p.x -= dx * u; p.y -= dy * u; q.x += dx * u; q.y += dy * u; } }
      for (const p of live) { for (const n of S) { const R = Math.sqrt(n.w) + (p.dock ? -p.r * 0.1 : p.r + 16), dx = p.x - n.x, dy = p.y - n.y, d = Math.hypot(dx, dy) || 1; if (d < R) { p.x += dx / d * (R - d); p.y += dy / d * (R - d); } }
        p.x = Math.min(W - p.r - 14, Math.max(p.r + 14, p.x)); p.y = Math.min(H - p.r - 14, Math.max(p.r + 14, p.y)); }
    }
  }
}
const prev = [];
for (let k = D.frames.length - 1; k >= 0; k--) {
  const f = D.frames[k], first = k === D.frames.length - 1;
  const [live, P, S] = solveNations(f, first ? 1600 : 60, first);
  if (first) { // 以今天的位置为家
    for (const n of nat) { n.bx = n.x; n.by = n.y; } }
  solveCities(f, live, P, prev, first ? 500 : 26);
  solveIslands(f, S, first ? 500 : 30, first);
  const r = v => Math.round(v * 10) / 10;
  out[k] = { t: f.t, n: live.map(i => [i, r(nat[i].x), r(nat[i].y), r(nat[i].w)]), c: f.c.map(([i, w]) => [i, r(city[i].x), r(city[i].y), r(city[i].w), Math.round(w * 100) / 100]), i: f.isl.map(([i, d]) => [i, r(isl[i].x), r(isl[i].y), d]) };
  if (k % 40 === 0) { const a = P.reduce((s, p) => s + G.area(p)[0], 0); console.log(f.t, live.length, f.c.length, f.isl.length, Math.round(a)); }
}
fs.writeFileSync(OUT, JSON.stringify(out));
