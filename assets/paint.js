/* 地图画法：仿中国地图册的政区图——浅蓝海面、近岸水线、四色国土、国界内侧色带、斜体注海。两张图共用。 */
(function () {
  'use strict';
  var LIGHT = { sea: '#d3e8f2', water: ['#c4dfed', '#b3d5e7', '#9fc8df'], coast: '#2b79a8', grid: 'rgba(43,121,168,.16)', land: ['#f7cdd2', '#fbe9ad', '#cde5ba', '#dcd1ec'], band: ['#e58c9c', '#e3ba4d', '#86ba6b', '#a48bcb'], border: '#8a4a63', city: 'rgba(255,255,255,.82)', ink: '#14233a', ink2: '#40526a', halo: 'rgba(255,255,255,.86)', seaInk: '#1f6a99', isle: '#fff8e6', isleLine: '#1f6a99', dock: '#ffb25e', dockLine: '#a65312', road: ['#1d5aa6', '#c42a3a'], mute: 'rgba(240,246,250,.66)', none: '#eceff2' };
  var DARK = { sea: '#0d1c2a', water: ['#11273a', '#15324a', '#1a405c'], coast: '#5fa9d2', grid: 'rgba(120,180,215,.12)', land: ['#5d3a45', '#5e5330', '#3d5638', '#494063'], band: ['#a05c6d', '#9d8440', '#6a9458', '#7d6ba6'], border: '#d9a6b8', city: 'rgba(8,16,26,.5)', ink: '#f3f0e6', ink2: '#c3cbd3', halo: 'rgba(10,20,32,.8)', seaInk: '#8cc5e6', isle: '#2b3a48', isleLine: '#8cc5e6', dock: '#a05a1c', dockLine: '#ffc98c', road: ['#7db6f2', '#ff8088'], mute: 'rgba(11,22,34,.62)', none: '#2a3641' };
  var SERIF = '"Noto Serif SC","Source Han Serif SC","Songti SC","SimSun",serif', SANS = '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
  function base(m, g, C, o) {
    var d = m.dpr, s = m.scale(), k, p; g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = C.sea; g.fillRect(0, 0, m.vw, m.vh);
    // 经纬网
    g.strokeStyle = C.grid; g.lineWidth = 1; g.beginPath();
    for (var i = 1; i < 16; i++) { var a = m.toScreen(i * m.W / 16, 0)[0]; g.moveTo(a, 0); g.lineTo(a, m.vh); }
    for (i = 1; i < 10; i++) { a = m.toScreen(0, i * m.H / 10)[1]; g.moveTo(0, a); g.lineTo(m.vw, a); } g.stroke();
    var world = function () { var q = m.toScreen(0, 0); g.setTransform(d * s, 0, 0, d * s, d * q[0], d * q[1]); }; world(); m.world = world;
    g.lineJoin = 'round'; [44, 27, 13].forEach(function (w, i) { g.strokeStyle = C.water[i]; g.lineWidth = w / Math.sqrt(m.z); for (k in m.np) g.stroke(m.np[k].path); });
    g.strokeStyle = C.coast; g.lineWidth = 3 / s; for (k in m.np) g.stroke(m.np[k].path);
    for (k in m.np) { g.fillStyle = o.natFill(+k); g.fill(m.np[k].path); }
    for (k in m.cp) { var f = o.cityFill(+k); if (f) { g.fillStyle = f; g.fill(m.cp[k].path); } }
    g.strokeStyle = C.city; g.lineWidth = Math.min(1.3, 0.8 * Math.sqrt(m.z)) / s; for (k in m.cp) g.stroke(m.cp[k].path);
    for (k in m.np) { p = m.np[k]; g.save(); g.clip(p.path); if (o.band !== false) { g.globalAlpha = 0.6; g.strokeStyle = o.natBand(+k); g.lineWidth = Math.min(15, 11 / Math.sqrt(s)); g.stroke(p.path); g.globalAlpha = 1; } g.restore(); }
    g.strokeStyle = C.border; g.lineWidth = 1.15 / s; g.setLineDash([9 / s, 3 / s, 1.6 / s, 3 / s]); for (k in m.np) g.stroke(m.np[k].path); g.setLineDash([]);
  }
  function onLand(m, x, y, w) { for (var j = -1; j < 2; j++) { var p = m.toWorld(x + j * w, y); for (var k in m.n) { var n = m.n[k]; if ((n.x - p[0]) * (n.x - p[0]) + (n.y - p[1]) * (n.y - p[1]) < n.w) return true; } } return false; }
  function labels(m, g, C, o) {
    var d = m.dpr, s = m.scale(), box = (o.keep || []).slice(), k; g.setTransform(d, 0, 0, d, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    function free(x, y, w, h) { if (x + w / 2 < 0 || x - w / 2 > m.vw || y + h / 2 < 0 || y - h / 2 > m.vh) return false; for (var i = 0; i < box.length; i++) { var b = box[i]; if (Math.abs(b[0] - x) * 2 < b[2] + w && Math.abs(b[1] - y) * 2 < b[3] + h) return false; } return true; }
    function text(t, x, y, col, lw) { g.strokeStyle = C.halo; g.lineWidth = lw; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }
    function put(l, force) { // 一座城的标注
      var p = m.toScreen(l.x, l.y), fs = l.fs; g.font = (l.bold ? '700 ' : '500 ') + fs + 'px ' + SANS;
      var L = l.lines, w = 0; L.forEach(function (t) { w = Math.max(w, g.measureText(t).width); }); var h = L.length * fs * 1.16 + 7;
      if (!force && !free(p[0], p[1], w + 3, h)) return false; box.push([p[0], p[1], w + 3, h]);
      var y = p[1] - h / 2 + 2.5; g.beginPath(); g.arc(p[0], y, l.big ? 3.2 : 2.1, 0, 7); g.fillStyle = l.big ? C.halo : C.ink; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.2; if (l.big) { g.stroke(); g.beginPath(); g.arc(p[0], y, 1.2, 0, 7); g.fillStyle = C.ink; g.fill(); }
      L.forEach(function (t, i) { text(t, p[0], y + 5 + fs * 0.62 + i * fs * 1.16, l.col || C.ink, 3); }); return true;
    }
    (o.force || []).forEach(function (l) { put(l, true); });
    (o.top || []).forEach(function (l) { put(l); });
    var ns = Object.keys(m.np).map(function (k) { return [k, m.np[k].a]; }).sort(function (a, b) { return b[1] - a[1]; });
    ns.forEach(function (e) {
      var p = m.np[e[0]], t = o.natName(+e[0]), n = t.length, r = Math.sqrt(p.a) * s, fs = Math.max(11, Math.min(r * 0.7 / Math.max(n, 2.8), 31)), sp = fs * (n < 4 ? 0.26 : 0.1);
      if (r < 24) { if (r * 1.9 < 11 * n) { fs = 11; sp = 0; } }
      g.font = '900 ' + fs + 'px ' + SERIF; g.letterSpacing = sp + 'px'; var w = g.measureText(t).width, c = m.toScreen(p.x, p.y), y = c[1], x = c[0] + sp / 2;
      g.globalAlpha = o.dim ? 0.5 : m.z > 3 ? 0.55 : 1; var hh = r * 0.4, tr = [0, -.35, .35, -.65, .65, -.9, .9], H0 = fs * 1.12;
      for (var ti = 0; ti < tr.length; ti++) if (free(c[0], c[1] + tr[ti] * hh, w * 0.96, H0)) { y = c[1] + tr[ti] * hh; break; }
      var sub = o.natSub && fs > 14 && o.natSub(+e[0]), H = fs * 1.15 + (sub ? 13 : 0);
      if (free(c[0], y, w * 0.94, H)) { box.push([c[0], y, w, H]); if (sub) y -= 6; g.strokeStyle = C.halo; g.lineWidth = Math.max(3, fs * 0.17); g.strokeText(t, x, y); g.fillStyle = C.ink; g.fillText(t, x, y); g.letterSpacing = '0px'; if (sub) { g.font = '500 11px ' + SANS; text(sub, c[0], y + fs * 0.62 + 6, C.ink2, 3); } }
      g.letterSpacing = '0px'; g.globalAlpha = 1;
    });
    // 海岛：左斜宋体，地图册里专用来注水域
    if (o.isle) for (k in m.ip) { var I = o.isle(+k); if (!I) continue; var q = m.ip[k], c = m.toScreen(q.x, q.y), fs2 = Math.min(15, 10.5 * Math.sqrt(Math.max(1, m.z * 0.8)) * Math.max(0.95, Math.min(1.1, m.s0 / 0.62))); g.font = '600 ' + fs2 + 'px ' + SERIF; var w2 = g.measureText(I.t).width, h2 = fs2 * 1.05, R2 = q.r * s, cand = [[0, R2 + fs2 * .72], [0, -R2 - fs2 * .72], [R2 + w2 / 2 + 4, 0], [-R2 - w2 / 2 - 4, 0]], got = null;
      for (var pass = 0; pass < 2 && !got; pass++) for (var ci = 0; ci < 4 && !got; ci++) { var X = c[0] + cand[ci][0], Yy = c[1] + cand[ci][1]; if ((I.on || free(X, Yy, w2, h2)) && (pass || !onLand(m, X, Yy, w2 * .3))) got = [X, Yy]; }
      if (!got) continue; c = [got[0], c[1]]; var yy = got[1]; box.push([c[0], yy, w2, fs2 * 1.05]); g.save(); g.translate(c[0], yy); g.transform(1, 0, 0.2, 1, 0, 0); g.globalAlpha = o.dim && !I.on ? 0.4 : 1; text(I.t, 0, 0, I.col || C.seaInk, 3); g.restore(); }
    if (!o.dim) (o.cities || []).forEach(function (l) { put(l); });
    return { free: free, box: box };
  }
  // 图廓：内外两道线，四边注明方向的含义
  function frame(m, g, C, T) {
    var d = m.dpr, w = m.vw, h = m.vh, b = T.pad || 20; g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = C.frame; g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b); g.fillRect(0, 0, b, h); g.fillRect(w - b, 0, b, h);
    g.strokeStyle = C.ink; g.lineWidth = 1.6; g.strokeRect(3.5, 3.5, w - 7, h - 7); g.lineWidth = 0.8; g.strokeRect(b, b, w - 2 * b, h - 2 * b);
    g.beginPath(); for (var i = 0; i <= 16; i++) { var x = m.toScreen(i * m.W / 16, 0)[0]; if (x > b && x < w - b) { g.moveTo(x, b); g.lineTo(x, b - 5); g.moveTo(x, h - b); g.lineTo(x, h - b + 5); } } for (i = 0; i <= 10; i++) { var y = m.toScreen(0, i * m.H / 10)[1]; if (y > b && y < h - b) { g.moveTo(b, y); g.lineTo(b - 5, y); g.moveTo(w - b, y); g.lineTo(w - b + 5, y); } } g.stroke();
    g.font = '500 11px ' + SANS; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.ink2;
    var put = function (t, x, y, r) { g.save(); g.translate(x, y); if (r) g.rotate(r); var ww = g.measureText(t).width; g.fillStyle = C.frame; g.fillRect(-ww / 2 - 7, -7, ww + 14, 13); g.fillStyle = C.ink2; g.fillText(t, 0, 0.5); g.restore(); };
    if (T.n) { put(T.n, w / 2, b / 2 + 2); put(T.s, w / 2, h - b / 2 - 2); put(T.w, b / 2 + 2, h / 2, -Math.PI / 2); put(T.e, w - b / 2 - 2, h / 2, Math.PI / 2); }
  }
  function split(t) { t = t.replace(/（.*?）/g, ''); if (t.length <= 6 || /[a-zA-Z]{4}/.test(t) && t.length < 12) return [t]; var c = t.search(/[–的与、 ]/), n = t.length, m = c > 1 && c < n - 2 ? c + 1 : Math.ceil(n / 2); if (Math.abs(m - n / 2) > n * 0.28) m = Math.ceil(n / 2); return [t.slice(0, m).trim(), t.slice(m).trim()]; }
  window.Paint = { LIGHT: LIGHT, DARK: DARK, base: base, labels: labels, frame: frame, split: split, SERIF: SERIF, SANS: SANS };
  LIGHT.frame = '#fbfdfe'; DARK.frame = '#13222f';
  window.Paint.theme = function () { var t = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); return t === 'dark' ? DARK : LIGHT; };
})();
