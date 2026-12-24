(function () {
  'use strict';
  var D = window.SX, E = window.ERAS, $ = function (s) { return document.querySelector(s); }, END = 2026, P = window.Paint;
  var N = D.N.map(function (n) { return { id: n[0], zh: n[1], board: n[2], txt: n[3], c: [] }; });
  var C = D.C.map(function (r, i) { return { i: i, id: r[0], n: r[1], zh: r[2], en: r[3], y0: r[4], y1: r[5], st: r[6], who: r[7], by: r[8], loc: r[9], par: r[10], txt: r[11], tex: r[12], fl: r[13], formal: r[14], q: r[15], fnote: r[16], kid: [], land: r[6] < 3 ? r[5] : null }; });
  var byId = {}; C.forEach(function (c) { byId[c.id] = c; N[c.n].c.push(c); c.par.forEach(function (p) { C[p].kid.push(c.i); }); });
  var Y = function (y) { return y < 0 ? '前' + -y : '' + y; }, esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var idea = function (c) { return /(^| )[CM]( |$)/.test(c.fl); };
  var ST = ['', '已证明', '已否定', '未解决', '有声明，待审'], fm = function (n) { return n >= 10 ? Math.round(n) : Math.round(n * 10) / 10; };
  var S = { t: END, tab: 'now', sel: null, nat: null, layer: 'four', play: false, path: null }, atlas, colr = P.theme();

  /* 四色：回溯给国家上色，相邻两国（取历年出现过的全部接壤）不同色 */
  var FOUR = [], fourOK = true;
  function fourColour(adj) {
    var o = N.map(function (_, i) { return i; }).sort(function (a, b) { return adj[b].size - adj[a].size; }), col = N.map(function () { return -1; }), steps = 0;
    (function go() { // 每次挑可选颜色最少的国
      if (++steps > 200000) return false; var best = -1, bf = 9, bc = null, cnt = [0, 0, 0, 0]; col.forEach(function (c) { if (c >= 0) cnt[c]++; });
      o.forEach(function (i) { if (col[i] >= 0) return; var f = [0, 1, 2, 3].filter(function (c) { return ![].concat(Array.from(adj[i])).some(function (j) { return col[j] === c; }); }); if (f.length < bf) { bf = f.length; best = i; bc = f; } });
      if (best < 0) return true; bc.sort(function (a, b) { return cnt[a] - cnt[b]; }); for (var k = 0; k < bc.length; k++) { col[best] = bc[k]; if (go()) return true; } col[best] = -1; return false;
    })(); return col;
  }
  function adjacency(frames) {
    var adj = N.map(function () { return new Set(); });
    frames.forEach(function (f) { var ks = Object.keys(f.n), S = ks.map(function (k) { return f.n[k]; }), PP = window.Geom.nations(S);
      PP.forEach(function (p, a) { for (var b = 0; b < S.length; b++) { if (b === a) continue; var s = S[a], q = S[b], dx = q.x - s.x, dy = q.y - s.y, k = (q.x * q.x + q.y * q.y - q.w - s.x * s.x - s.y * s.y + s.w) / 2, L = Math.hypot(dx, dy), on = []; for (var i = 0; i < p.length; i += 2) if (Math.abs(dx * p[i] + dy * p[i + 1] - k) / L < 0.05) on.push([p[i], p[i + 1]]); if (on.length > 1 && Math.hypot(on[0][0] - on[on.length - 1][0], on[0][1] - on[on.length - 1][1]) > 6) { adj[ks[a]].add(+ks[b]); adj[ks[b]].add(+ks[a]); } } }); });
    return adj;
  }
  var BOARD = { '基础': ['#cfd6e6', '#6f7fa8'], '代数': ['#f7cdd2', '#e0728a'], '几何': ['#cde5ba', '#77ae5b'], '分析': ['#bfe0ea', '#4a9ab5'], '应用': ['#fbe9ad', '#d9a92c'], '离散': ['#dcd1ec', '#9478c4'] };
  var BDARK = { '基础': ['#3b4660', '#7f8fb8'], '代数': ['#5d3a45', '#c0657a'], '几何': ['#3d5638', '#6fa056'], '分析': ['#25505f', '#5aa9c2'], '应用': ['#5e5330', '#b8952f'], '离散': ['#494063', '#8d78bf'] };
  var PLACE = [['希腊世界', '希', '#5b8fd0'], ['巴比伦与中国、印度、伊斯兰世界', '巴埃中印伊', '#e0982f'], ['意大利', '意', '#7fb55a'], ['法国', '法', '#4a5fa8'], ['德语国家', '德奥瑞', '#8c7a4e'], ['英国与爱尔兰', '英', '#c9577a'], ['俄国与苏联', '俄', '#b8433a'], ['北美', '美加', '#5bb0a4'], ['中东欧', '波匈捷', '#d98bb0'], ['日本', '日', '#ef7f5e'], ['其他', '荷北以澳土西', '#9aa7b3'], ['机器', '机', '#1d2433']], pl = {};
  PLACE.forEach(function (p, i) { p[1].split('').forEach(function (c) { pl[c] = i; }); });
  var AGE = [[-9999, '前 1800–500', '#5a2d6e'], [500, '500–1600', '#8d3b7a'], [1600, '1600–1800', '#c9506f'], [1800, '1800–1900', '#ea8157'], [1900, '1900–1950', '#f5b868'], [1950, '1950–2000', '#f9e09b'], [2000, '2000–2026', '#fffbd0']];
  var LAY = {
    four: ['四色', function () { return ''; }],
    board: ['板块', function (c) { return ''; }],
    age: ['年代', function (c) { for (var i = AGE.length - 1; i >= 0; i--) if (c.land >= AGE[i][0]) return AGE[i][2]; }],
    place: ['地方', function (c) { return c.loc ? PLACE[pl[c.loc]][2] : colr.none; }],
    formal: ['机器验证', function (c) { return c.formal ? '#2f9e8a' : idea(c) ? colr.none : colr === P.DARK ? '#5b4a2c' : '#f3dcae'; }],
    ac: ['选择公理', function (c) { return /AC=/.test(c.fl) ? '#c42a3a' : /ac/.test(c.fl) ? '#f2996e' : colr.none; }]
  };
  function landed(t) { return C.filter(function (c) { return c.land !== null && c.land <= t; }); }
  function drifting(t) { return C.filter(function (c) { return c.st > 0 && c.y0 <= t && !(c.land !== null && c.land <= t); }); }
  function claimed(c, t) { return c.st === 4 && t >= c.y1; }
  function score(c, t) { var seen = {}, q = [c.i], s = 0, n = 0, lv = {}; seen[c.i] = 0; lv[c.i] = 0; for (var h = 0; h < q.length; h++) C[q[h]].kid.forEach(function (k) { if (k in seen || C[k].land === null || C[k].land > t) return; seen[k] = seen[q[h]] + 1; q.push(k); s += Math.pow(0.5, seen[k] - 1); n++; }); return { s: s, n: n, lv: seen }; }
  function up(c) { var seen = {}, q = [c.i]; seen[c.i] = 0; for (var h = 0; h < q.length; h++) C[q[h]].par.forEach(function (k) { if (!(k in seen)) { seen[k] = seen[q[h]] + 1; q.push(k); } }); return seen; }

  /* ---------- 绘制 ---------- */
  var rel = null;
  function relate() { rel = null; if (S.path) { rel = { path: {} }; S.path.forEach(function (i) { rel.path[i] = 1; }); return; } if (S.sel === null) return; var c = C[S.sel]; rel = { up: up(c), dn: score(c, S.t).lv }; }
  function where(i) { var p = atlas.cp[i]; if (p) return p; for (var k in atlas.ip) if (D.I[k] === i) return atlas.ip[k]; return null; }
  function road(g, a, b, col, w, al) { var x0 = a.x, y0 = a.y, x1 = b.x, y1 = b.y, mx = (x0 + x1) / 2 + (y1 - y0) * 0.13, my = (y0 + y1) / 2 - (x1 - x0) * 0.13; g.globalAlpha = al; g.strokeStyle = colr.halo; g.lineWidth = w + 2 / atlas.scale(); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.globalAlpha = 1; }
  function paint(m, g) {
    colr = P.theme(); var dark = colr === P.DARK, lay = S.layer, s = m.scale(), k, bd = dark ? BDARK : BOARD;
    var bw = lay !== 'four' && lay !== 'board', nf = function (n) { return lay === 'board' ? bd[N[n].board][0] : bw ? colr.none : colr.land[FOUR[n]]; }, nb = function (n) { return lay === 'board' ? bd[N[n].board][1] : bw ? '#9fb0be' : colr.band[FOUR[n]]; };
    P.base(m, g, colr, { natFill: nf, natBand: nb, band: !bw, cityFill: function (i) { var c = C[i]; if (bw) return LAY[lay][1](c); var o = m.c[i]; return o && o.a > 2.2 ? (dark ? 'rgba(255,255,255,' : 'rgba(255,255,255,') + Math.min(dark ? .16 : .5, (o.a - 1) * (dark ? .016 : .045)) + ')' : ''; } });
    for (k in m.c) if (m.c[k].born && m.cp[k]) { g.globalAlpha = Math.min(1, m.c[k].born) * 0.75; g.fillStyle = colr.road[1]; g.fill(m.cp[k].path); g.globalAlpha = 1; }
    // 海岛
    for (k in m.ip) { var q = m.ip[k], cl = q.d; g.fillStyle = cl ? colr.dock : colr.isle; g.fill(q.path); g.strokeStyle = cl ? colr.dockLine : colr.isleLine; g.lineWidth = 1.5 / s; g.setLineDash(cl ? [] : [4 / s, 3 / s]); g.stroke(q.path); g.setLineDash([]); }
    var force = [], dim = !!rel, on = {};
    if (rel) {
      g.fillStyle = colr.mute; for (k in m.np) g.fill(m.np[k].path);
      var hi = function (i, col, a) { var p = m.cp[i]; if (!p) return; g.globalAlpha = 1; g.fillStyle = colr.frame; g.fill(p.path); g.globalAlpha = a; g.fillStyle = col; g.fill(p.path); g.globalAlpha = 1; };
      var big = 1 / Math.max(s, 0.5);
      if (rel.path) { S.path.forEach(function (i) { hi(i, colr.road[1], .5); on[i] = 1; }); for (var j = 1; j < S.path.length; j++) { var a = where(S.path[j - 1]), b = where(S.path[j]); if (a && b) road(g, a, b, colr.road[1], 2.6 * big, 1); } S.path.forEach(function (i, j) { var p = where(i); if (p) force.push(lab(i, p, 13, j === 0 || j === S.path.length - 1)); }); }
      else {
        var sel = where(S.sel); for (i in rel.dn) if (+i !== S.sel) hi(i, colr.road[1], Math.max(.1, .5 / rel.dn[i])); for (var i in rel.up) if (+i !== S.sel) hi(i, colr.road[0], Math.max(.13, .55 / rel.up[i]));
        var edges = []; for (i in rel.up) C[i].par.forEach(function (p) { edges.push([p, +i, 0, rel.up[i]]); }); for (i in rel.dn) C[i].par.forEach(function (p) { if (p in rel.dn) edges.push([p, +i, 1, rel.dn[p]]); });
        edges.sort(function (a, b) { return b[3] - a[3]; }).forEach(function (e) { if (e[2] && e[3] > 1) return; var a = where(e[0]), b = where(e[1]); if (a && b) road(g, a, b, colr.road[e[2] ? 1 : 0], (e[3] ? (e[3] === 1 ? 1.3 : .8) : 2.1) * big, e[3] ? (e[3] === 1 ? .8 : .4) : .95); });
        hi(S.sel, colr.road[1], 0); var sp = m.cp[S.sel]; if (sp) { g.strokeStyle = colr.ink; g.lineWidth = 2.6 / s; g.stroke(sp.path); }
        if (sel) force.push(lab(S.sel, sel, 15, 1)); on[S.sel] = 1;
        var near = C[S.sel].par.map(function (p) { return [p, 0]; }).concat(C[S.sel].kid.filter(function (i) { return i in rel.dn; }).sort(function (a, b) { return (m.c[b] || { a: 0 }).a - (m.c[a] || { a: 0 }).a; }).slice(0, 14).map(function (p) { return [p, 1]; })); var L2 = near.map(function (e) { var p = where(e[0]); if (!p) return null; on[e[0]] = 1; var l = lab(e[0], p, 12, 0); l.col = colr.road[e[1]]; return l; }).filter(Boolean);
        S._near = L2;
      }
    }
    var cl2 = []; if (!rel) for (k in m.cp) { var p2 = m.cp[k], w2 = Math.sqrt(p2.a) * s; if (w2 < 24) continue; cl2.push(lab(+k, p2, Math.max(10, Math.min(17, w2 * 0.13 + 4.2)), m.c[k].a > 5)); }
    cl2.forEach(function (l) { l.pr = l.w - l.lines.join('').length * 1; }); cl2.sort(function (a, b) { return b.pr - a.pr; }); cl2 = cl2.filter(function (l) { return l.w * 1.22 > l.fs * Math.max.apply(0, l.lines.map(function (t) { return t.length * (/[a-z]/i.test(t) ? .62 : 1); })) && l.w > l.fs * (l.lines.length * 1.1 + .5); });
    var top = cl2.filter(function (l) { return l.w > 34 && m.z < 3; }).sort(function (a, b) { return b.w - a.w; }).slice(0, 34), keep = [m.vw < 760 ? [70, 40, 150, 84] : [150, 88, 246, 128]]; var t = S.t, br = P.labels(m, g, colr, { keep: keep, top: top, natName: function (n) { return N[n].zh; }, natSub: null, dim: dim, force: force, cities: cl2, isle: function (k) { var c = C[D.I[k]], sm = m.vw < 560 && m.z < 1.6; if (sm || on[c.i]) return null; return { t: c.zh.replace(/（.*?）|猜想$/g, '').replace('是无理数吗', '').replace('有无穷多吗', '').replace(/存在性与.*/, ''), on: on[c.i], col: claimed(c, t) ? colr.dockLine : null }; } });
    if (rel && !rel.path && S._near) S._near.forEach(function (l) { var p = m.toScreen(l.x, l.y); g.font = '500 12px ' + P.SANS; var t = l.lines.join(''), w = g.measureText(t).width; if (br.free(p[0], p[1] + 11, w, 14)) { br.box.push([p[0], p[1] + 11, w, 14]); g.textAlign = 'center'; g.strokeStyle = colr.halo; g.lineWidth = 3.5; g.strokeText(t, p[0], p[1] + 11); g.fillStyle = l.col; g.fillText(t, p[0], p[1] + 11); g.beginPath(); g.arc(p[0], p[1], 2.6, 0, 7); g.fill(); } });
    P.frame(m, g, colr, m.vw < 560 ? { pad: 8 } : { pad: 22, n: '北　抽象', s: '南　应用', w: '西　离散', e: '东　连续' });
  }
  function lab(i, p, fs, big) { return { x: p.x, y: p.y, lines: P.split(C[i].zh), fs: fs, big: big, w: Math.sqrt(p.a || 0) * atlas.scale() }; }

  /* ---------- 时间轴：不等距 ---------- */
  var KN = [[-1800, 0], [-600, .035], [1500, .15], [1600, .185], [1800, .36], [1900, .57], [1950, .72], [2000, .88], [2026, 1]], tr = $('#track'), HIST = null;
  function x2t(x) { for (var i = 1; i < KN.length; i++) if (x <= KN[i][1]) return KN[i - 1][0] + (x - KN[i - 1][1]) / (KN[i][1] - KN[i - 1][1]) * (KN[i][0] - KN[i - 1][0]); return END; }
  function t2x(t) { for (var i = 1; i < KN.length; i++) if (t <= KN[i][0]) return KN[i - 1][1] + (t - KN[i - 1][0]) / (KN[i][0] - KN[i - 1][0]) * (KN[i][1] - KN[i - 1][1]); return 1; }
  function track() {
    var r = tr.getBoundingClientRect(), d = Math.min(2.5, devicePixelRatio || 1), w = r.width, h = r.height, g = tr.getContext('2d'); if (!w) return; tr.width = w * d; tr.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
    var B = Object.keys(BOARD), dark = colr === P.DARK, bd = dark ? BDARK : BOARD, H = h - 20, NB = 220; if (!HIST) { HIST = []; for (var i = 0; i <= NB; i++) { var f = atlas.F[atlas.frameAt(x2t(i / NB))], a = {}, s = 0; for (var k in f.c) { var b = N[C[k].n].board; a[b] = (a[b] || 0) + f.c[k].a; s += f.c[k].a; } HIST.push({ a: a, s: s, n: Object.keys(f.i).length }); } }
    var top = Math.pow(HIST[NB].s, .45), base = new Array(NB + 1).fill(H); B.forEach(function (b) { g.beginPath(); var nw = base.map(function (y, i) { return y - (HIST[i].a[b] || 0) / HIST[i].s * Math.pow(HIST[i].s, .45) / top * (H - 4); }); g.moveTo(0, base[0]); base.forEach(function (y, i) { g.lineTo(i / NB * w, y); }); for (var i = NB; i >= 0; i--) g.lineTo(i / NB * w, nw[i]); g.closePath(); g.fillStyle = bd[b][1]; g.globalAlpha = .78; g.fill(); g.globalAlpha = 1; base = nw; });
    g.strokeStyle = colr.ink2; g.lineWidth = .8; g.beginPath(); g.moveTo(0, H + .5); g.lineTo(w, H + .5); g.stroke(); g.fillStyle = colr.ink2; g.font = '500 11px ' + P.SANS; g.textBaseline = 'middle';
    var last = -99; [-1800, -500, 500, 1500, 1600, 1700, 1800, 1850, 1900, 1925, 1950, 1975, 2000, 2026].forEach(function (y) { var x = t2x(y) * w, s = Y(y), ww = g.measureText(s).width; g.textAlign = y === -1800 ? 'left' : y === END ? 'right' : 'center'; var l = y === -1800 ? x : y === END ? x - ww : x - ww / 2; if (l < last + 9 || (y !== END && x + ww / 2 > w - 36)) return; last = l + ww; g.fillText(s, x, H + 12); g.fillRect(x - (y === END ? 1 : 0), H, 1, 4); });
    if (w > 560) { g.font = '500 11px ' + P.SANS; g.textAlign = 'left'; var x = 8; B.forEach(function (b) { g.fillStyle = bd[b][1]; g.fillRect(x, 5, 9, 9); g.fillStyle = colr.ink2; g.fillText(b, x + 13, 10); x += 46; }); }
    var X = t2x(S.t) * w; g.strokeStyle = colr.road[1]; g.lineWidth = 2; g.beginPath(); g.moveTo(X, 0); g.lineTo(X, H + 3); g.stroke(); g.fillStyle = colr.road[1]; g.beginPath(); g.moveTo(X - 6, 0); g.lineTo(X + 6, 0); g.lineTo(X, 9); g.fill();
    tr.setAttribute('aria-valuenow', Math.round(S.t)); tr.setAttribute('aria-valuetext', Y(Math.round(S.t)) + '年');
  }
  function setT(t, quiet) { t = Math.max(-1800, Math.min(END, t)); var r = Math.round(t), ch = r !== Math.round(S.t); S.t = t; atlas.go(r); if (ch || !quiet) { plate(); if (rel) relate(); if (!S.play || !quiet || performance.now() - (setT.l || 0) > 350) { setT.l = performance.now(); if (S.tab !== 'way' && S.tab !== 'doc') body(); } } track(); if (!S.play) save(); }
  var td = false; tr.addEventListener('pointerdown', function (e) { td = true; tr.setPointerCapture(e.pointerId); play(false); mv(e); }); tr.addEventListener('pointermove', function (e) { if (td) mv(e); }); ['pointerup', 'pointercancel'].forEach(function (n) { tr.addEventListener(n, function () { td = false; }); });
  function mv(e) { var r = tr.getBoundingClientRect(); setT(x2t(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)))); }
  function stepYear(d) { var F = atlas.F, k = atlas.frameAt(Math.round(S.t)) + d; k = Math.max(0, Math.min(F.length - 1, k)); play(false); setT(F[k].t); }
  function play(on) { S.play = on; if (on && S.t >= END) { S.t = -1800; atlas.go(-1800, true); } $('#pi').setAttribute('d', on ? 'M3 2h4v12H3zM9 2h4v12H9z' : 'M4 2l10 6-10 6z'); $('#play').setAttribute('aria-label', on ? '暂停' : '播放'); if (!on) { save(); body(); } }
  $('#play').onclick = function () { play(!S.play); };
  function tick(dt) { if (!S.play) return; var x = t2x(S.t) + dt / 60000; if (x >= 1) { setT(END); play(false); return; } setT(x2t(x), true); }

  /* ---------- 图廓说明 ---------- */
  function plate() { var t = Math.round(S.t), l = landed(t), s = drifting(t), cl = s.filter(function (c) { return claimed(c, t); }).length; $('#year').innerHTML = (t < 0 ? '<small>公元前</small>' + -t : t) + '<small>年</small>'; $('#sum').innerHTML = '<b>' + l.length + '</b> 座城，<b>' + (s.length - cl) + '</b> 座岛' + (cl ? '，<b>' + cl + '</b> 座待核' : ''); if (S.layer !== 'four') legend(); }
  function legend() {
    var h = '', t = Math.round(S.t), l = landed(t), k = function (c, n, x) { return '<span class="k"><i class="' + (x || '') + '"' + (c ? ' style="background:' + c + '"' : '') + '></i>' + n + '</span>'; };
    if (S.layer === 'four') h = k('', '未解', 'isle') + k('', '有人宣布解决，待审', 'dock') + '<p>城越大，建在它上面的成果越多' + (fourOK ? '；相邻两国不同色，只用了四种颜色' : '') + '</p>';
    if (S.layer === 'board') h = Object.keys(BOARD).map(function (b) { return k((colr === P.DARK ? BDARK : BOARD)[b][1], b); }).join('');
    if (S.layer === 'age') h = AGE.map(function (a) { return k(a[2], a[1]); }).join('') + '<p>越深越早</p>';
    if (S.layer === 'place') { var n = {}; l.forEach(function (c) { var p = pl[c.loc]; n[p] = (n[p] || 0) + 1; }); h = PLACE.map(function (p, i) { return n[i] ? k(p[2], p[0] + ' ' + n[i]) : ''; }).join('') + ''; }
    if (S.layer === 'formal') { var th = l.filter(function (c) { return !idea(c); }), f = th.filter(function (c) { return c.formal; }).length; h = k('#2f9e8a', '已由计算机逐步验证') + k('#f3dcae', '未见登记') + k(colr.none, '理论或方法') + '<p>' + th.length + ' 条定理里至少有 <b>' + f + '</b> 条验证过。</p>'; }
    if (S.layer === 'ac') { var a = l.filter(function (c) { return /AC=/.test(c.fl); }).length, b = l.filter(function (c) { return /ac/.test(c.fl); }).length; h = k('#c42a3a', '等价于选择公理 ' + a) + k('#f2996e', '一般情形需要它的某种弱形式 ' + b) + '<p>不承认选择公理，红色的城会全部失守</p>'; }
    $('#legend').innerHTML = h;
  }
  $('#layers').innerHTML = Object.keys(LAY).map(function (k) { return '<button data-l="' + k + '">' + LAY[k][0] + '</button>'; }).join('');
  $('#layers').onclick = function (e) { var b = e.target.closest('button'); if (b) setLayer(b.dataset.l); };
  function setLayer(l) { S.layer = l; document.querySelectorAll('#layers button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.l === l); }); legend(); atlas.dirty = true; save(); }

  /* ---------- 右栏 ---------- */
  var body = function () {
    document.querySelectorAll('nav button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === S.tab && S.sel === null && S.nat === null); });
    var B = $('#body'), t = Math.round(S.t); B.innerHTML = S.sel !== null ? cityPage(C[S.sel], t) : S.nat !== null ? natPage(S.nat, t) : { now: nowPage, nat: natList, sea: seaPage, way: wayPage, doc: docPage }[S.tab](t);
    B.querySelectorAll('[data-tex]').forEach(function (e) { try { window.katex.render(e.dataset.tex, e, { displayMode: true, throwOnError: false }); } catch (x) { e.textContent = e.dataset.tex; } });
    if (S.tab === 'way' && S.sel === null && S.nat === null) wireWay();
  };
  var row = function (c, v, s) { return '<button class="row" data-c="' + c.i + '"><span class="nm">' + esc(c.zh) + (s ? '<small>' + s + '</small>' : '') + '</span><span class="v">' + v + '</span></button>'; };
  function nowPage(t) {
    var e = E[0]; E.forEach(function (x) { if (t >= x[0]) e = x; }); var i = E.indexOf(e), F = atlas.F[atlas.frameAt(t)], nx = i + 1 < E.length ? E[i + 1][0] : null;
    var top = Object.keys(F.c).map(function (k) { return [+k, F.c[k].a]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 10);
    var fr = t < 1500 ? 200 : t < 1800 ? 30 : t < 1900 ? 12 : t < 1950 ? 6 : 3, nw = landed(t).filter(function (c) { return c.land > t - fr; }).sort(function (a, b) { return b.land - a.land; }).slice(0, 14), sl = drifting(t).sort(function (a, b) { return a.y0 - b.y0; }).slice(0, 6);
    return '<p class="dim">' + Y(e[0]) + (nx ? '–' + Y(nx - (e[0] < 0 && nx < 0 ? 0 : 1)) : '') + '</p><h2>' + e[1] + '</h2><p class="lead">' + e[2] + '</p>' + (t >= 2026 ? '<div class="links"><button data-go="sea">看哪些岛停在近岸</button></div>' : '') +
      (nw.length ? '<h3>新立的城</h3>' + nw.map(function (c) { return row(c, Y(c.land), N[c.n].zh); }).join('') : '') +
      '<h3>此时最大的城</h3>' + top.map(function (x) { var q = score(C[x[0]], t); return row(C[x[0]], q.n + ' 项建在其上', Y(C[x[0]].land)); }).join('') + (sl.length ? '<h3>漂得最久的岛</h3>' + sl.map(function (c) { return row(c, '已 ' + (t - c.y0) + ' 年'); }).join('') : '');
  }
  function natArea(t) { var F = atlas.F[atlas.frameAt(t)], a = {}, s = 0; for (var k in F.c) { a[C[k].n] = (a[C[k].n] || 0) + F.c[k].a; s += F.c[k].a; } return { a: a, s: s }; }
  function spark(n) { var w = 96, h = 20, p = []; for (var i = 0; i <= 48; i++) { var A = natArea.c[i] || (natArea.c[i] = natArea(Math.round(x2t(.15 + .85 * i / 48)))); p.push([i / 48 * w, (A.a[n] || 0) / A.s]); } var m = Math.max.apply(0, p.map(function (q) { return q[1]; })); return '<svg width="' + w + '" height="' + h + '" aria-hidden="true"><path d="M' + p.map(function (q) { return q[0].toFixed(1) + ' ' + (h - 1 - q[1] / m * (h - 3)).toFixed(1); }).join('L') + '" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>'; } natArea.c = {};
  function natList(t) { var A = natArea(t); return '<p class="dim">' + Y(t) + ' 年，各国占全部陆地的份额。曲线是 1500 年以来份额的起落。</p>' + N.map(function (n, i) { return [i, (A.a[i] || 0) / A.s]; }).sort(function (a, b) { return b[1] - a[1]; }).map(function (x) { var n = N[x[0]]; return '<button class="row" data-n="' + x[0] + '" style="grid-template-columns:minmax(0,1fr) 100px 52px"><span class="nm">' + n.zh + '<small>' + n.board + '</small></span><span class="dim">' + spark(x[0]) + '</span><span class="v" style="text-align:right">' + (x[1] ? (x[1] * 100).toFixed(1) + '%' : '未立国') + '</span></button>'; }).join(''); }
  function natPage(i, t) {
    var n = N[i], A = natArea(t), l = n.c.filter(function (c) { return c.land !== null && c.land <= t; }).sort(function (a, b) { return a.land - b.land; }), s = n.c.filter(function (c) { return c.st > 0 && c.y0 <= t && !(c.land !== null && c.land <= t); }), br = {};
    l.forEach(function (c) { c.par.forEach(function (p) { if (C[p].n !== i) br[C[p].n] = (br[C[p].n] || 0) + 1; }); c.kid.forEach(function (k) { if (C[k].n !== i && C[k].land !== null && C[k].land <= t) br[C[k].n] = (br[C[k].n] || 0) + 1; }); });
    return '<button class="back" data-back="1">返回</button><h2>' + n.zh + '</h2><p class="lead">' + n.txt + '</p><p class="dim">' + n.board + '板块。' + (l.length ? Y(t) + ' 年有 ' + l.length + ' 座城，占全部陆地的 ' + ((A.a[i] || 0) / A.s * 100).toFixed(1) + '%。' : Y(t) + ' 年尚未立国。') + '</p>' +
      '<h3>往来最多的国</h3><div class="links">' + Object.keys(br).sort(function (a, b) { return br[b] - br[a]; }).slice(0, 8).map(function (k) { return '<button data-n="' + k + '">' + N[k].zh + ' ' + br[k] + '</button>'; }).join('') + '</div>' + (s.length ? '<h3>近海的岛</h3>' + s.map(function (c) { return row(c, claimed(c, t) ? '待审' : '已 ' + (t - c.y0) + ' 年'); }).join('') : '') + '<h3>城，按年代</h3>' + l.map(function (c) { return row(c, Y(c.land), esc(c.by || c.who)); }).join('');
  }
  function chips(L, max, t) { var a = L.slice(0, max), h = a.map(function (i) { return '<button data-c="' + i + '">' + esc(C[i].zh) + '</button>'; }).join(''); return '<div class="links">' + h + (L.length > max ? '<span class="dim">等 ' + L.length + ' 项</span>' : '') + '</div>'; }
  function cityPage(c, t) {
    var s = score(c, END), u = up(c), un = Object.keys(u).length - 1, roots = Object.keys(u).filter(function (i) { return !C[i].par.length; }), old = c.land !== null && c.land > t, sea = c.st === 3 || c.st === 4, h = '<button class="back" data-back="1">返回</button><h2>' + esc(c.zh) + '</h2><p class="dim">' + esc(c.en) + '</p>';
    var ch = ''; if (c.st) ch += '<span class="chip ' + (c.st === 3 ? 'blue' : c.st === 4 ? 'orange' : c.st === 2 ? 'red' : '') + '">' + ST[c.st] + '</span>'; if (/M~/.test(c.fl)) ch += '<span class="chip orange">声明附有 Lean 证明</span>'; if (/AC=/.test(c.fl)) ch += '<span class="chip red">等价于选择公理</span>'; if (/ac/.test(c.fl)) ch += '<span class="chip">一般情形需要选择公理的某种弱形式</span>'; if (c.formal) ch += '<span class="chip">已由 ' + esc(c.formal.replace(/lean/, 'Lean').replace(/rocq/, 'Rocq').replace(/metamath/, 'Metamath').replace(/isabelle/, 'Isabelle').replace(/mizar/, 'Mizar').replace(/hol_light/, 'HOL Light').replace(/\//g, '、')) + ' 验证</span>';
    h += ch + '<dl class="meta"><dt>分支</dt><dd><button data-n="' + c.n + '" style="color:var(--blue)">' + N[c.n].zh + '</button></dd>';
    if (c.st) { h += '<dt>提出</dt><dd>' + Y(c.y0) + ' 年，' + esc(c.who) + '</dd>'; if (c.st < 3) h += '<dt>' + (c.st === 2 ? '否定' : '解决') + '</dt><dd>' + Y(c.y1) + ' 年，' + esc(c.by) + '</dd><dt>漂了</dt><dd>' + (c.y1 - c.y0) + ' 年</dd>'; else if (c.st === 4) h += '<dt>声明</dt><dd>' + c.y1 + ' 年，' + esc(c.by) + '</dd><dt>已漂</dt><dd>' + (END - c.y0) + ' 年</dd>'; else h += '<dt>已漂</dt><dd>' + (END - c.y0) + ' 年，仍未靠岸</dd>'; } else h += '<dt>年份</dt><dd>' + Y(c.y0) + '</dd><dt>人物</dt><dd>' + esc(c.who) + '</dd>';
    h += '</dl>' + (c.tex ? '<div class="tex" data-tex="' + esc(c.tex) + '"></div>' : '') + '<p class="lead">' + esc(c.txt) + '</p>' + (old ? '<p class="dim">地图此刻停在 ' + Y(t) + ' 年，这座城还没有立起来。<button data-t="' + c.land + '" style="color:var(--blue);text-decoration:underline">去 ' + Y(c.land) + ' 年</button></p>' : '');
    h += '<h3 style="color:var(--blue)">它建在</h3>' + (c.par.length ? chips(c.par, 30) + (un > c.par.length ? '<p class="dim" style="margin-top:8px">一路追到底，它前后依靠 ' + un + ' 项成果，源头是' + roots.slice(0, 6).map(function (i) { return '<button data-c="' + i + '" style="color:var(--blue)">' + esc(C[i].zh) + '</button>'; }).join('、') + (roots.length > 6 ? '等' : '') + '。</p>' : '') : '<p class="dim">它是源头之一。</p>');
    if (!sea) h += '<h3 style="color:var(--red)">建在它上面</h3>' + (s.n ? chips(c.kid.filter(function (i) { return C[i].land !== null; }).sort(function (a, b) { return C[a].land - C[b].land; }), 40) + '<p class="dim" style="margin-top:8px">到今天，直接、间接共 ' + s.n + ' 项，影响分 ' + fm(s.s) + '。</p>' : '<p class="dim">图上暂时没有后续成果。</p>');
    var li = c.kid.filter(function (i) { return C[i].st > 2; }); if (li.length) h += '<h3>它望得见的岛</h3>' + chips(li, 20);
    h += '<p style="margin-top:20px"><button class="act" data-from="' + c.i + '">从这里寻路</button></p>' + (c.fnote ? '<p class="dim">形式化出处：' + esc(c.fnote) + '</p>' : c.q && c.formal ? '<p class="dim">形式化出处：<a href="https://1000-plus.github.io/all?length=-1#' + c.q + '" target="_blank" rel="noopener">1000+ 定理清单</a></p>' : ''); return h;
  }
  function seaPage(t) {
    var a = drifting(t), op = a.filter(function (c) { return !claimed(c, t); }).sort(function (x, y) { return x.y0 - y.y0; }), dk = a.filter(function (c) { return claimed(c, t); }).sort(function (x, y) { return x.y0 - y.y0; }), dn = C.filter(function (c) { return (c.st === 1 || c.st === 2) && c.land <= t; }).sort(function (x, y) { return (y.y1 - y.y0) - (x.y1 - x.y0); });
    var L = dn.slice(0, 26), rh = 17, W = 344, x0 = 118, H = L.length * rh + 18, X = function (y) { return x0 + (W - x0 - 28) * Math.max(0, Math.min(1, (t2x(y)))); };
    var svg = '<svg class="drift" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="猜想漂流的年数">' + [1500, 1800, 1900, 2000].map(function (y) { return '<path d="M' + X(y) + ' 0V' + (H - 14) + '" stroke="var(--line)"/><text x="' + X(y) + '" y="' + (H - 2) + '" font-size="10" text-anchor="middle" fill="var(--ink3)">' + y + '</text>'; }).join('') + L.map(function (c, i) { var y = i * rh + 9; return '<g data-c="' + c.i + '" style="cursor:pointer"><rect x="0" y="' + (y - 8) + '" width="' + W + '" height="' + rh + '" fill="transparent"/><text x="' + (x0 - 8) + '" y="' + (y + 4) + '" font-size="11.5" text-anchor="end" fill="var(--ink)">' + esc(c.zh.replace(/（.*?）/g, '').slice(0, 9)) + '</text><path d="M' + X(c.y0) + ' ' + y + 'H' + X(c.y1) + '" stroke="' + (c.st === 2 ? 'var(--red)' : 'var(--blue)') + '" stroke-width="3"/><circle cx="' + X(c.y1) + '" cy="' + y + '" r="3.6" fill="' + (c.st === 2 ? 'var(--red)' : 'var(--blue)') + '"/><text x="' + (X(c.y1) + 7) + '" y="' + (y + 3.6) + '" font-size="10" fill="var(--ink3)">' + (c.y1 - c.y0) + '</text></g>'; }).join('') + '</svg>';
    return '<h2>海上</h2><p class="lead">猜想提出的那一年，它成为一座岛；证明或否定的那一年，它登上大陆。</p>' + (dk.length ? '<h3 style="color:var(--orange)">停在近岸，等待核验　' + dk.length + '</h3><p class="dim">2026 年前后有人宣布解决，但还没有经过同行读懂和评审。标“Lean”的附有形式证明；即便机器核过，命题写得对不对、证明讲不讲得清，仍要人来看。状态截至 2026 年 12 月 23 日。</p>' + dk.map(function (c) { return row(c, /M~/.test(c.fl) ? 'Lean' : '手稿', '提出于 ' + Y(c.y0)); }).join('') : '') + '<h3 style="color:var(--blue)">仍在海上　' + op.length + '</h3>' + op.map(function (c) { return row(c, '已 ' + (t - c.y0) + ' 年', N[c.n].zh); }).join('') + (dn.length ? '<h3>漂得最久、终于上岸的</h3><p class="dim">蓝色为证明，红色为否定，数字是漂流的年数。横轴不等距。</p>' + svg + (dn.length > 26 ? '<p class="dim">另有 ' + (dn.length - 26) + ' 座漂得较短。</p>' : '') : '');
  }
  /* 寻路 */
  var W0 = { a: byId.pyth.i, b: byId.flth.i };
  function route(a, b) { var prev = {}, q = [a]; prev[a] = -1; for (var h = 0; h < q.length; h++) { if (q[h] === b) break; C[q[h]].par.concat(C[q[h]].kid).sort(function (x, y) { return C[y].kid.length - C[x].kid.length; }).forEach(function (k) { if (!(k in prev)) { prev[k] = q[h]; q.push(k); } }); } if (!(b in prev)) return null; var p = [b]; while (p[0] !== a) p.unshift(prev[p[0]]); return p; }
  function wayPage() {
    var p = S.path || route(W0.a, W0.b), h = '<h2>寻路</h2><p>任选两座城，看它们之间最短的一条路。</p><div class="pick"><input id="wa" aria-label="起点" autocomplete="off" value="' + esc(C[W0.a].zh) + '"><div class="sug" hidden></div></div><div class="pick"><input id="wb" aria-label="终点" autocomplete="off" value="' + esc(C[W0.b].zh) + '"><div class="sug" hidden></div></div>';
    h += '<div class="links">' + [['fang', 'tran'], ['magi', 'cfsg'], ['brid', 'poin'], ['pasf', 'rhyp'], ['syll', 'mlib'], ['liuh', 'gene']].map(function (x) { return '<button data-way="' + x + '">' + byId[x[0]].zh + '到' + byId[x[1]].zh.replace(/（.*/, '') + '</button>'; }).join('') + '</div>';
    if (!p) return h + '<p>两座城之间没有路。</p>'; var ns = {}; p.forEach(function (i) { ns[C[i].n] = 1; });
    return h + '<p style="margin-top:16px">走 <b>' + (p.length - 1) + '</b> 步，经过 <b>' + Object.keys(ns).length + '</b> 个国。</p><ol class="way">' + p.map(function (i, j) { var c = C[i], n = p[j + 1], r = ''; if (n !== undefined) r = C[n].par.indexOf(i) >= 0 ? '往后走：' + esc(C[n].zh) + '建在它上面' : '往回走：它建在' + esc(C[n].zh) + '上面'; return '<li><button data-c="' + i + '"><b>' + esc(c.zh) + '</b></button> <span class="dim">' + Y(c.land !== null ? c.land : c.y0) + '，' + N[c.n].zh + '</span><div class="how">' + r + '</div></li>'; }).join('') + '</ol>';
  }
  function setWay(a, b) { W0 = { a: a, b: b }; S.path = route(a, b); S.sel = null; S.nat = null; S.tab = 'way'; if (S.t < END) setT(END); relate(); atlas.focus(D.W / 2, D.H / 2, 1); body(); save(); }
  function wireWay() { [['#wa', 'a'], ['#wb', 'b']].forEach(function (w) { suggest($(w[0]), $(w[0]).nextElementSibling, function (r) { if (r.c === undefined) return; W0[w[1]] = r.c; setWay(W0.a, W0.b); }, true); }); }
  function docPage() {
    var f = C.filter(function (c) { return c.formal; }).length;
    return '<h2>说明与边界</h2><p>这是一张<b>编出来的</b>地图：' + C.length + ' 条成果由 AI（Claude）选定、撰写，年份、归属和依赖关系凭其知识整理，并用程序检查过次序，没有逐条请专家核对。会有错，也一定有偏心。欢迎在 <a href="https://github.com/wanglu2016/shuxue-jiangyu/issues" target="_blank" rel="noopener">GitHub</a> 指正。</p>' +
      '<h3>怎样读图</h3><ul><li><b>国</b>是分支，按今天的分科划定，古人并不这样分。</li><li><b>城</b>是定理、理论或方法。城的面积是 1 加上影响分的平方根。</li><li><b>影响分</b>：直接建在它上面的每项成果记 1 分，隔一层记 ½，再隔一层记 ¼，依此类推。它衡量在本图中的位置，不是重要性的定论。</li><li><b>岛</b>大小一律相同，因为没解决的问题，分量还称不出来。</li><li><b>方位</b>是大致的：西边离散，东边连续；北边抽象，南边应用。两国相邻只是排版的结果，真正的联系请看“往来最多的国”和道路。</li><li><b>陆地总面积</b>随成果增多而扩大，但早期放大过，不能跨年代比较大小。海岸和国界的曲折是随机地形，没有含义。</li><li><b>“建在”</b>指证明用到、概念承接或直接受启发，三者没有再分。</li></ul>' +
      '<h3>猜想的三种状态</h3><ul><li><b>上岸</b>：证明经同行读懂并认可，或可以直接验算。例如三维雅可比猜想的反例，本项目重新算过：行列式恒为 −2，而三个不同的点映到同一点。</li><li><b>近岸</b>：有公开的证明或反例，但还没有经过这一步，不论附不附 Lean 证明。</li><li><b>海上</b>：其余未决的问题。</li></ul><p>2026 年的状态查证到 12 月 23 日，变化很快，以最新消息为准。</p>' +
      '<h3>机器验证</h3><p>“已验证”共 ' + f + ' 条，来自 1000+ 定理清单（2026 年 7 月版）、Mathlib 源码（2026 年 12 月）和少数公开的形式化项目。没有标出的，不等于没有人做过。</p>' +
      '<h3>来源</h3><ul><li><a href="https://1000-plus.github.io/" target="_blank" rel="noopener">1000+ theorems</a>：形式化状态</li><li><a href="https://github.com/leanprover-community/mathlib4" target="_blank" rel="noopener">Mathlib</a>：定理核对，以及“机器图”的全部数据</li><li><a href="https://github.com/openai/math" target="_blank" rel="noopener">openai/math</a>：2026 年手稿与 Lean 清单</li><li><a href="https://www.quantamagazine.org/the-year-mathematics-changed-forever-20261223/" target="_blank" rel="noopener">Quanta：2026 年回顾</a></li><li><a href="https://www.scientificamerican.com/article/the-ai-riemann-hypothesis-proof-is-almost-certainly-true-independent-mathematicians-attest/" target="_blank" rel="noopener">科学美国人：黎曼猜想证明的核验</a></li><li><a href="https://en.wikipedia.org/wiki/Mathematics_and_artificial_intelligence" target="_blank" rel="noopener">维基百科：数学与人工智能</a></li></ul><h3>下载</h3><p><a href="data/cities.csv" download>全部数据（CSV）</a>，<a href="data/cities.json" download>JSON</a>，<a href="download/shuxue-jiangyu-site.zip">离线版（ZIP）</a></p><h3>键盘</h3><p>← → 逐个事件前进后退，空格播放，/ 搜索，Esc 返回。</p>';
  }
  /* ---------- 选择、搜索、联动 ---------- */
  function pick(i, fly) { S.sel = i; S.nat = null; S.path = null; var c = C[i]; if (S.t < (c.st ? c.y0 : c.land)) setT(c.land || c.y0); relate(); body(); $('#body').scrollTop = 0; atlas.dirty = true; if (fly) { atlas.build(); var tr = atlas.target, q = tr.c[i]; if (!q) for (var k in tr.i) if (D.I[k] === i) q = tr.i[k]; if (q && atlas.z > 1.05) atlas.focus(q.x, q.y); } save(); }
  function pickNat(n) { S.nat = n; S.sel = null; S.path = null; relate(); body(); $('#body').scrollTop = 0; atlas.dirty = true; save(); }
  function clear() { S.sel = null; S.nat = null; S.path = null; relate(); body(); atlas.dirty = true; save(); }
  $('#panel').addEventListener('click', function (e) { var b = e.target.closest('[data-c],[data-n],[data-back],[data-tab],[data-t],[data-go],[data-from],[data-way]'); if (!b) return; var d = b.dataset; if (d.c) pick(+d.c, true); else if (d.n) pickNat(+d.n); else if (d.back) clear(); else if (d.t) { setT(+d.t); } else if (d.from) { S.sel = null; setWay(+d.from, W0.b === +d.from ? W0.a : W0.b); } else if (d.way) { var x = d.way.split(','); setWay(byId[x[0]].i, byId[x[1]].i); } else { var tb = d.tab || d.go; S.tab = tb; if (tb === 'way') setWay(W0.a, W0.b); else clear(); $('#body').scrollTop = 0; } });
  var norm = function (s) { return s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\s'’–\-·.]/g, ''); };
  var IDX = C.map(function (c) { return { c: c.i, zh: c.zh, sub: Y(c.land !== null ? c.land : c.y0) + '　' + N[c.n].zh, k1: norm(c.zh), k: norm(c.zh + '|' + c.en + '|' + c.who + '|' + c.by + '|' + c.txt) }; }), IN = N.map(function (n, i) { return { n: i, zh: n.zh, sub: '国', k1: norm(n.zh), k: norm(n.zh) }; });
  function search(q, only) { q = norm(q); if (!q) return []; return (only ? [] : IN).concat(IDX).map(function (r) { var a = r.k1.indexOf(q), b = r.k.indexOf(q); return b < 0 ? null : [a === 0 ? 0 : a > 0 ? 1 : b < 60 ? 2 : 3, r]; }).filter(Boolean).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 12).map(function (x) { return x[1]; }); }
  function suggest(inp, box, cb, only) {
    var L = [], on = 0, show = function () { box.innerHTML = L.map(function (r, i) { return '<button tabindex="-1" class="' + (i === on ? 'on' : '') + '" data-i="' + i + '">' + esc(r.zh) + '<span>' + r.sub + '</span></button>'; }).join('') || '<p class="dim" style="padding:8px 12px;margin:0">图上没有这一条。换个说法，或搜人名试试。</p>'; box.hidden = !inp.value.trim(); };
    inp.oninput = function () { L = search(inp.value, only); on = 0; show(); }; inp.onfocus = function () { if (only) inp.select(); }; inp.onblur = function () { setTimeout(function () { box.hidden = true; }, 180); };
    inp.onkeydown = function (e) { e.stopPropagation(); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); on = (on + (e.key === 'ArrowDown' ? 1 : L.length - 1)) % Math.max(1, L.length); show(); } else if (e.key === 'Enter' && L[on]) { box.hidden = true; inp.blur(); cb(L[on]); } else if (e.key === 'Escape') { box.hidden = true; inp.blur(); } };
    box.onpointerdown = function (e) { var b = e.target.closest('button'); if (!b) return; e.preventDefault(); box.hidden = true; inp.blur(); cb(L[+b.dataset.i]); }; box.onclick = function (e) { e.stopPropagation(); };
  }
  suggest($('#q'), $('#sug'), function (r) { $('#q').value = ''; if (r.n !== undefined) pickNat(r.n); else pick(r.c, true); });
  document.addEventListener('keydown', function (e) { if (e.metaKey || e.ctrlKey || e.altKey || /INPUT/.test(e.target.tagName)) return; if (e.key === 'ArrowRight') stepYear(1); else if (e.key === 'ArrowLeft') stepYear(-1); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); play(!S.play); } else if (e.key === '/') { e.preventDefault(); $('#q').focus(); } else if (e.key === 'Escape') clear(); });
  function save() { var h = []; if (S.sel !== null) h.push('c=' + C[S.sel].id); else if (S.nat !== null) h.push('n=' + N[S.nat].id); else if (S.path) h.push('way=' + C[W0.a].id + ',' + C[W0.b].id); else if (S.tab !== 'now') h.push('tab=' + S.tab); if (Math.round(S.t) !== END) h.push('t=' + Math.round(S.t)); if (S.layer !== 'four') h.push('l=' + S.layer); try { history.replaceState(null, '', h.length ? '#' + h.join('&') : location.pathname + location.search); } catch (e) {} }
  function load() { var o = {}; location.hash.slice(1).split('&').forEach(function (x) { var p = x.split('='); if (p[1]) o[p[0]] = decodeURIComponent(p[1]); }); S.sel = S.nat = S.path = null; if (o.t && isFinite(+o.t)) S.t = Math.max(-1800, Math.min(END, +o.t)); if (LAY[o.l]) S.layer = o.l; if (o.tab && /^(now|nat|sea|doc)$/.test(o.tab)) S.tab = o.tab; if (o.c && byId[o.c]) { S.sel = byId[o.c].i; var c = C[S.sel]; if (S.t < (c.st ? c.y0 : c.land)) S.t = END; } N.forEach(function (n, i) { if (n.id === o.n) S.nat = i; }); if (o.way) { var w = o.way.split(','); if (byId[w[0]] && byId[w[1]]) { W0 = { a: byId[w[0]].i, b: byId[w[1]].i }; S.tab = 'way'; S.path = route(W0.a, W0.b); } } }

  /* ---------- 启动 ---------- */
  atlas = new Atlas($('#map'), D, { natOf: function (i) { return C[i].n; }, paint: paint, margin: innerWidth < 760 ? { l: 6, r: 6, t: 56, b: 10 } : { l: 26, r: 26, t: 30, b: 26 } }); window.__atlas = atlas; atlas.tick = tick;
  var F = atlas.F, t00 = performance.now(), adj = adjacency(F), c4 = fourColour(adj); if (c4.indexOf(-1) >= 0) { c4 = fourColour(adjacency([F[F.length - 1]])); fourOK = 'final'; } if (c4.indexOf(-1) >= 0) { fourOK = false; c4 = N.map(function (_, i) { return i % 4; }); } FOUR = c4; window.__four = [fourOK, Math.round(performance.now() - t00)];
  var tip = $('#tip'), cv = $('#map'); atlas.onview = function () { $('#plate').classList.toggle('boxed', atlas.z > 1.05); };
  atlas.onhover = function (h, p) {
    cv.classList.toggle('point', !!h); if (!h) { tip.hidden = true; return; } var t = Math.round(S.t);
    if (h.type === 'c') { var c = C[h.id]; tip.innerHTML = '<b>' + esc(c.zh) + '</b>' + (h.sea ? (claimed(c, t) ? '提出于 ' + Y(c.y0) + ' 年，' + c.y1 + ' 年有人宣布解决，待审' : '提出于 ' + Y(c.y0) + ' 年，已漂 ' + (t - c.y0) + ' 年') : Y(c.land) + ' 年，' + esc(c.by || c.who) + '<br>' + N[c.n].zh + '，' + score(c, t).n + ' 项成果建在其上'); } else tip.innerHTML = '<b>' + N[h.id].zh + '</b>';
    tip.hidden = false; var w = tip.offsetWidth, hh = tip.offsetHeight; tip.style.left = Math.min(atlas.vw - w - 6, p[0] + 14) + 'px'; tip.style.top = (p[1] + 18 + hh > atlas.vh ? p[1] - hh - 10 : p[1] + 18) + 'px';
  };
  atlas.onpick = function (h) { tip.hidden = true; if (!h) { if (S.sel !== null || S.nat !== null || S.path) clear(); } else if (h.type === 'c') { if (S.sel === h.id) clear(); else pick(h.id); } else pickNat(h.id); };
  $('#zi').onclick = function () { atlas.zoomAt(1.6, atlas.vw / 2, atlas.vh / 2); }; $('#zo').onclick = function () { atlas.zoomAt(1 / 1.6, atlas.vw / 2, atlas.vh / 2); }; $('#zf').onclick = function () { atlas.focus(D.W / 2, D.H / 2, 1); };
  window.addEventListener('resize', track); window.addEventListener('hashchange', function () { load(); atlas.go(Math.round(S.t)); relate(); setLayer(S.layer); plate(); body(); track(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { colr = P.theme(); atlas.dirty = true; track(); legend(); });
  load(); atlas.go(Math.round(S.t), true); relate(); setLayer(S.layer); plate(); body(); track();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { atlas.dirty = true; track(); });
  window.__app = { S: S, setT: setT, pick: pick, setLayer: setLayer, C: C, setWay: setWay };
})();
