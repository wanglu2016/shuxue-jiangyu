/* 版图几何：国界是“圆 ∩ 加权 Voronoi 胞”，城界是国内的加权 Voronoi 胞；离线布局与网页共用这一份。 */
(function (root) {
  'use strict';
  function clip(P, a, b, c) { // 保留 a*x+b*y<=c
    var n = P.length, o = [], i, x0, y0, d0, x1, y1, d1, t;
    if (n < 6) return o;
    x0 = P[n - 2]; y0 = P[n - 1]; d0 = a * x0 + b * y0 - c;
    for (i = 0; i < n; i += 2) {
      x1 = P[i]; y1 = P[i + 1]; d1 = a * x1 + b * y1 - c;
      if ((d0 <= 0) !== (d1 <= 0)) { t = d0 / (d0 - d1); o.push(x0 + t * (x1 - x0), y0 + t * (y1 - y0)); }
      if (d1 <= 0) o.push(x1, y1);
      x0 = x1; y0 = y1; d0 = d1;
    }
    return o;
  }
  function area(P) { // [面积, 重心x, 重心y]
    var n = P.length, s = 0, cx = 0, cy = 0, i, j, k;
    for (i = 0, j = n - 2; i < n; j = i, i += 2) { k = P[j] * P[i + 1] - P[i] * P[j + 1]; s += k; cx += (P[j] + P[i]) * k; cy += (P[j + 1] + P[i + 1]) * k; }
    if (Math.abs(s) < 1e-9) return [0, P[0] || 0, P[1] || 0];
    return [Math.abs(s) / 2, cx / (3 * s), cy / (3 * s)];
  }
  var SEG = 64, CS = [];
  for (var i = 0; i < SEG; i++) CS.push(Math.cos(i / SEG * 2 * Math.PI), Math.sin(i / SEG * 2 * Math.PI));
  function disc(x, y, r) { var P = new Array(SEG * 2); for (var i = 0; i < SEG * 2; i += 2) { P[i] = x + r * CS[i]; P[i + 1] = y + r * CS[i + 1]; } return P; }
  // S: [{x,y,w}]，返回每个点的胞；base(i) 给出初始多边形
  function cells(S, base, ball) {
    return S.map(function (s, i) {
      var P = base(s, i);
      for (var j = 0; j < S.length && P.length; j++) {
        if (j === i) continue;
        var q = S[j], dx = q.x - s.x, dy = q.y - s.y;
        if (ball) { if (q.w <= 0) continue; var r = Math.sqrt(q.w) + Math.sqrt(Math.max(0, s.w)); if (dx * dx + dy * dy > r * r) continue; }
        P = clip(P, 2 * dx, 2 * dy, q.x * q.x + q.y * q.y - q.w - s.x * s.x - s.y * s.y + s.w);
      }
      return P;
    });
  }
  function nations(S) { return cells(S, function (s) { return s.w > 0 ? disc(s.x, s.y, Math.sqrt(s.w)) : []; }, true); }
  function cities(S, P) { return cells(S, function () { return P; }, false); }
  root.Geom = { clip: clip, area: area, disc: disc, nations: nations, cities: cities };
})(typeof window !== 'undefined' ? window : globalThis);
