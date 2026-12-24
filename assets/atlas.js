/* 地图引擎：解码逐帧数据、平滑过渡、地形扰动、绘制、点选。两张图共用。 */
(function () {
  'use strict';
  var G = window.Geom;
  function decode(b64) {
    var s = atob(b64), u = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    var v = new Int16Array(u.buffer), p = 0, F = [];
    while (p < v.length) {
      var f = { t: v[p++], n: {}, c: {}, i: {} }, nn = v[p++], nc = v[p++], ni = v[p++], k;
      for (k = 0; k < nn; k++, p += 4) f.n[v[p]] = { x: v[p + 1] / 10, y: v[p + 2] / 10, w: Math.pow(v[p + 3] / 40, 2) };
      for (k = 0; k < nc; k++, p += 5) { var w = v[p + 3] / 40; f.c[v[p]] = { x: v[p + 1] / 10, y: v[p + 2] / 10, w: w < 0 ? -w * w : w * w, a: v[p + 4] / 100 }; }
      for (k = 0; k < ni; k++, p += 4) f.i[v[p]] = { x: v[p + 1] / 10, y: v[p + 2] / 10, d: v[p + 3] };
      F.push(f);
    }
    return F;
  }
  /* 地形扰动：把整张平面轻轻揉皱，国界和海岸就不再是直线；相邻两国共用同一条边，揉完仍然严丝合缝。 */
  var GS = 4, GW, GH, DX, DY;
  function hash(x, y, s) { var h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 * 2 - 1; }
  function noise(x, y, s) { var a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hash(a, b, s) * (1 - u) + hash(a + 1, b, s) * u) * (1 - v) + (hash(a, b + 1, s) * (1 - u) + hash(a + 1, b + 1, s) * u) * v; }
  function terrain(W, H) {
    GW = Math.ceil(W / GS) + 3; GH = Math.ceil(H / GS) + 3; DX = new Float32Array(GW * GH); DY = new Float32Array(GW * GH);
    for (var j = 0; j < GH; j++) for (var i = 0; i < GW; i++) {
      var x = i * GS, y = j * GS, a = 0, b = 0, amp = 13, f = 1 / 95;
      for (var o = 0; o < 4; o++) { a += noise(x * f, y * f, o + 1) * amp; b += noise(x * f + 40, y * f + 17, o + 11) * amp; amp *= 0.5; f *= 2.15; }
      DX[j * GW + i] = a; DY[j * GW + i] = b;
    }
  }
  function wx(x, y, D) { var u = Math.max(0, Math.min(GW - 2.001, x / GS)), v = Math.max(0, Math.min(GH - 2.001, y / GS)), i = u | 0, j = v | 0, k = j * GW + i; u -= i; v -= j; return (D[k] * (1 - u) + D[k + 1] * u) * (1 - v) + (D[k + GW] * (1 - u) + D[k + GW + 1] * u) * v; }
  function warpPt(x, y) { return [x + wx(x, y, DX), y + wx(x, y, DY)]; }
  function trace(ctx, P, seg) {
    var n = P.length, i, j, m, k, x, y, x0, y0, x1, y1;
    for (i = 0; i < n; i += 2) {
      j = (i + 2) % n; x0 = P[i]; y0 = P[i + 1]; x1 = P[j]; y1 = P[j + 1];
      // 端点次序统一，保证相邻两块取样点相同
      m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / seg));
      for (k = 0; k < m; k++) { x = x0 + (x1 - x0) * k / m; y = y0 + (y1 - y0) * k / m; if (i + k === 0) ctx.moveTo(x + wx(x, y, DX), y + wx(x, y, DY)); else ctx.lineTo(x + wx(x, y, DX), y + wx(x, y, DY)); }
    }
    ctx.closePath();
  }
  function Atlas(canvas, data, opt) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.W = data.W; this.H = data.H; this.F = decode(data.F); this.opt = opt;
    this.natOf = opt.natOf; this.islCity = data.I || []; this.n = {}; this.c = {}; this.i = {}; this.target = null;
    this.z = 1; this.ox = 0; this.oy = 0; this.hover = null; this.sel = null; this.dirty = true; this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    terrain(this.W, this.H); this.resize(); this.events();
    var me = this, last = 0;
    this.loop = function (ts) { var dt = Math.min(80, ts - last); last = ts; if (me.tick) me.tick(dt); if (me.step(dt) || me.dirty) { me.dirty = false; me.draw(); } requestAnimationFrame(me.loop); };
    if (!window.__still) requestAnimationFrame(this.loop);
  }
  var A = Atlas.prototype;
  A.frameAt = function (t) { var F = this.F, a = 0, b = F.length - 1; while (a < b) { var m = (a + b + 1) >> 1; if (F[m].t <= t) a = m; else b = m - 1; } return a; };
  A.go = function (t, now) { this.target = this.F[this.frameAt(t)]; if (now || this.still) this.snap(); this.moving = true; this.dirty = true; };
  A.snap = function () { var f = this.target, me = this, k; this.n = {}; this.c = {}; this.i = {}; for (k in f.n) this.n[k] = Object.assign({}, f.n[k]); for (k in f.c) this.c[k] = Object.assign({}, f.c[k]); for (k in f.i) this.i[k] = { x: f.i[k].x, y: f.i[k].y, d: f.i[k].d, r: 1 }; this.build(); this.dirty = true; };
  function vanish(S, x, y) { var m = Infinity; for (var k in S) { var q = S[k], d = (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y) - q.w; if (d < m) m = d; } return m === Infinity ? 0 : -m; }
  A.step = function (dt) {
    var f = this.target; if (!f || !this.moving) return false;
    var a = 1 - Math.exp(-dt / 150), k, o, q, still = true, me = this;
    for (k in f.n) { q = f.n[k]; o = this.n[k]; if (!o) o = this.n[k] = { x: q.x, y: q.y, w: Math.min(1, Math.max(0.01, vanish(this.n, q.x, q.y))) }; }
    for (k in this.n) { o = this.n[k]; q = f.n[k]; if (!q) { o.w *= 1 - a; if (o.w < 2) delete this.n[k]; still = false; continue; } var e = Math.abs(q.x - o.x) + Math.abs(q.y - o.y) + Math.abs(q.w - o.w) / (20 + Math.sqrt(q.w)); if (e > 0.12) still = false; o.x += (q.x - o.x) * a; o.y += (q.y - o.y) * a; o.w += (q.w - o.w) * a; }
    var byN = {}; for (k in this.c) (byN[this.natOf(+k)] || (byN[this.natOf(+k)] = {}))[k] = this.c[k];
    for (k in f.c) if (!this.c[k]) { q = f.c[k]; var peers = byN[this.natOf(+k)] || {}; o = this.c[k] = { x: q.x, y: q.y, w: vanish(peers, q.x, q.y) - 1, a: q.a, born: 1 }; still = false; }
    for (k in this.c) { o = this.c[k]; q = f.c[k]; if (!q) { o.w -= Math.max(20, 400 * a); o.dead = (o.dead || 0) + dt; if (o.dead > 420 || !this.n[this.natOf(+k)]) delete this.c[k]; still = false; continue; } o.dead = 0; o.x += (q.x - o.x) * a; o.y += (q.y - o.y) * a; o.w += (q.w - o.w) * a; o.a = q.a; if (o.born) { o.born *= 1 - a * 0.35; if (o.born < 0.03) o.born = 0; else still = false; } }
    for (k in f.i) if (!this.i[k]) { q = f.i[k]; this.i[k] = { x: q.x, y: q.y, r: 0, d: q.d }; }
    for (k in this.i) { o = this.i[k]; q = f.i[k]; if (!q) { var c = f.c[this.islCity[k]]; if (c) { o.x += (c.x - o.x) * a; o.y += (c.y - o.y) * a; } o.r *= 1 - a * 0.8; if (o.r < 0.05) delete this.i[k]; still = false; continue; } if (Math.abs(q.x - o.x) + Math.abs(q.y - o.y) + Math.abs(1 - o.r) > 0.1) still = false; o.d = q.d; o.x += (q.x - o.x) * a; o.y += (q.y - o.y) * a; o.r += (1 - o.r) * a; }
    this.moving = !still; this.build(); return true;
  };
  A.build = function () {
    var ks = Object.keys(this.n), me = this, P = G.nations(ks.map(function (k) { return me.n[k]; })), by = {}, k;
    this.np = {}; this.cp = {}; this.ip = {};
    for (k in this.c) { var n = this.natOf(+k); (by[n] || (by[n] = [])).push(k); }
    ks.forEach(function (n, j) {
      var p = P[j]; if (p.length < 6) return;
      var path = new Path2D(); trace(path, p, 4); var a = G.area(p), c = warpPt(a[1], a[2]);
      me.np[n] = { poly: p, path: path, a: a[0], x: c[0], y: c[1] };
      var L = by[n]; if (!L) return;
      G.cities(L.map(function (i) { return me.c[i]; }), p).forEach(function (q, i) { if (q.length < 6) return; var t = new Path2D(); trace(t, q, 5); var b = G.area(q), d = warpPt(b[1], b[2]); me.cp[L[i]] = { path: t, a: b[0], x: d[0], y: d[1], poly: q }; });
    });
    for (k in this.i) { var o = this.i[k], t = new Path2D(), R = (this.opt.isleR || 12.5) * o.r; if (R > 0.6) { trace(t, G.disc(o.x, o.y, R), 3); var c = warpPt(o.x, o.y); this.ip[k] = { path: t, x: c[0], y: c[1], r: R, d: o.d }; } }
  };
  A.resize = function () { var r = this.cv.parentNode.getBoundingClientRect(), d = Math.min(2.5, window.devicePixelRatio || 1); this.vw = r.width; this.vh = r.height; this.dpr = d; this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d); var m = this.opt.margin || { l: 26, r: 26, t: 26, b: 26 }; this.m = m; this.s0 = Math.min((this.vw - m.l - m.r) / this.W, (this.vh - m.t - m.b) / this.H); this.bx = m.l + (this.vw - m.l - m.r - this.W * this.s0) / 2; this.by = m.t + (this.vh - m.t - m.b - this.H * this.s0) / 2; this.clampPan(); this.dirty = true; };
  A.scale = function () { return this.s0 * this.z; };
  A.toScreen = function (x, y) { var s = this.scale(); return [this.bx + this.ox + x * s, this.by + this.oy + y * s]; };
  A.toWorld = function (x, y) { var s = this.scale(); return [(x - this.bx - this.ox) / s, (y - this.by - this.oy) / s]; };
  A.clampPan = function () { var s = this.scale(), w = this.W * s, h = this.H * s, px = this.vw * 0.35, py = this.vh * 0.35; this.ox = Math.max(-(w - px) - this.bx, Math.min(this.vw - px - this.bx, this.ox)); this.oy = Math.max(-(h - py) - this.by, Math.min(this.vh - py - this.by, this.oy)); if (this.z <= 1.001) { this.ox = 0; this.oy = 0; } };
  A.zoomAt = function (f, x, y) { var z = Math.max(1, Math.min(9, this.z * f)), k = z / this.z; this.ox = x - this.bx - (x - this.bx - this.ox) * k; this.oy = y - this.by - (y - this.by - this.oy) * k; this.z = z; this.clampPan(); this.dirty = true; if (this.onview) this.onview(); };
  A.focus = function (x, y, z) { // 平滑移到某处
    var me = this, z0 = this.z, w0 = this.toWorld(this.vw / 2, this.vh / 2), z1 = Math.max(z || this.z, 1), t0 = performance.now(), D = this.still ? 1 : 520;
    cancelAnimationFrame(this.fr); (function go(t) { var u = Math.min(1, Math.max(0, (t - t0) / D)); u = u * u * (3 - 2 * u); me.z = z0 * Math.pow(z1 / z0, u); var s = me.scale(), cx = w0[0] + (x - w0[0]) * u, cy = w0[1] + (y - w0[1]) * u; me.ox = me.vw / 2 - me.bx - cx * s; me.oy = me.vh / 2 - me.by - cy * s; me.clampPan(); me.dirty = true; if (u < 1) me.fr = requestAnimationFrame(go); else if (me.onview) me.onview(); })(t0);
  };
  A.hit = function (px, py) {
    var w = this.toWorld(px, py), g = this.g, k, p, best = null, bd = 1e9; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    for (k in this.ip) { p = this.ip[k]; var d = Math.hypot(p.x - w[0], p.y - w[1]); if (d < Math.max(p.r + 3, 13 / this.scale()) && d < bd) { bd = d; best = { type: 'c', id: this.islCity[k], sea: 1 }; } }
    if (!best) for (k in this.np) if (g.isPointInPath(this.np[k].path, w[0], w[1])) { best = { type: 'n', id: +k }; for (var c in this.cp) if (this.natOf(+c) === +k && g.isPointInPath(this.cp[c].path, w[0], w[1])) { best = { type: 'c', id: +c }; break; } break; }
    g.restore(); return best;
  };
  A.events = function () {
    var cv = this.cv, me = this, P = {}, moved = 0, dist = 0;
    var pos = function (e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('wheel', function (e) { e.preventDefault(); var p = pos(e); me.zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), p[0], p[1]); }, { passive: false });
    cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); P[e.pointerId] = pos(e); moved = Object.keys(P).length > 1 ? 99 : 0; dist = 0; });
    cv.addEventListener('pointermove', function (e) {
      var p = pos(e), q = P[e.pointerId], ids = Object.keys(P);
      if (!q) { if (e.pointerType === 'mouse' && me.onhover) me.onhover(me.hit(p[0], p[1]), p); return; }
      if (ids.length === 2) { P[e.pointerId] = p; var a = P[ids[0]], b = P[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dist) me.zoomAt(d / dist, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); dist = d; return; }
      moved += Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]); if (moved > 5) { cv.classList.add('drag'); me.ox += p[0] - q[0]; me.oy += p[1] - q[1]; me.clampPan(); me.dirty = true; if (me.onhover) me.onhover(null, p); } P[e.pointerId] = p;
    });
    var up = function (e) { var had = P[e.pointerId]; delete P[e.pointerId]; dist = 0; cv.classList.remove('drag'); if (had && moved <= 5 && e.type === 'pointerup' && me.onpick) { var p = pos(e); me.onpick(me.hit(p[0], p[1]), p); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', function () { if (me.onhover) me.onhover(null); });
    cv.addEventListener('dblclick', function (e) { var p = pos(e); me.zoomAt(1.8, p[0], p[1]); });
    window.addEventListener('resize', function () { me.resize(); });
  };
  A.draw = function () { this.opt.paint(this, this.g); };
  Atlas.warp = warpPt; Atlas.decode = decode;
  window.Atlas = Atlas;
})();
