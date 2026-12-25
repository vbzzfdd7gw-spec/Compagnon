/* Familiers — les 30 créatures : dessin vectoriel articulé (pose, souffle, attaque, douleur) */
'use strict';
function hex2rgb(h) { if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mix(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return '#' + A.map((v, i) => Math.max(0, Math.min(255, Math.round(v + (B[i] - v) * t))).toString(16).padStart(2, '0')).join(''); }
const lighten = (c, t) => mix(c, '#fff8e0', t), darken = (c, t) => mix(c, '#1c0f33', t);
const rgba = (h, a) => { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; };

let C = null;                                  // contexte courant
const POSE = { t: 0, atk: 0, hurt: 0, walk: 0 };
const TAU = Math.PI * 2;
const sn = (f, a = 1, p = 0) => Math.sin(POSE.t * f + p) * a;
const headRot = () => POSE.atk * .28 - POSE.hurt * .22 + sn(1.3, .03);

/* --- Primitives : chaque forme reçoit dégradé, ombre cel-shading, reflet et contour teinté --- */
function paint(p, col, bb, lw = 2.8) {
  const [x0, y0, x1, y1] = bb, r = Math.max(x1 - x0, y1 - y0) / 2;
  const g = C.createLinearGradient(x0, y0, x0 + (x1 - x0) * .55, y1);
  g.addColorStop(0, lighten(col, .3)); g.addColorStop(.45, col); g.addColorStop(1, darken(col, .2));
  C.fillStyle = g; C.fill(p);
  if (r > 4) {
    const crescent = (dx, dy, fill) => { const q = new Path2D(); q.rect(x0 - 80, y0 - 80, x1 - x0 + 160, y1 - y0 + 160); q.addPath(p, new DOMMatrix([1, 0, 0, 1, dx, dy])); C.fillStyle = fill; C.fill(q, 'evenodd'); };
    C.save(); C.clip(p);
    crescent(-r * .14, -r * .2, rgba(darken(col, .75), .24));
    crescent(r * .06, r * .09, 'rgba(255,255,245,.3)');
    C.restore();
  }
  if (lw) { C.lineWidth = lw; C.lineJoin = 'round'; C.strokeStyle = darken(col, .72); C.stroke(p); }
}
function E(x, y, rx, ry, col, rot = 0, lw) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); const m = Math.max(rx, ry); const cx = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot)); const w = rx * cx + ry * s, h = rx * s + ry * cx; void m; paint(p, col, [x - w, y - h, x + w, y + h], lw); }
function F(x, y, rx, ry, col, rot = 0) { C.beginPath(); C.ellipse(x, y, rx, ry, rot, 0, TAU); C.fillStyle = col; C.fill(); }
const bbox = pts => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
function B(pts, col, lw) { // forme lisse fermée
  const p = new Path2D(), n = pts.length, md = i => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
  p.moveTo(...md(0)); for (let i = 1; i <= n; i++) p.quadraticCurveTo(...pts[i % n], ...md(i)); p.closePath(); paint(p, col, bbox(pts), lw);
}
function Pg(pts, col, lw) { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); paint(p, col, bbox(pts), lw); }
function curve(pts, k = 7) { // Catmull-Rom échantillonnée
  const o = [], g = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); }
  o.push(pts[pts.length - 1]); return o;
}
function taper(pts, w0, w1, col, lw, belly = 0) { // membre, queue, corne… effilé
  const s = curve(pts), n = s.length, L = [], R = [];
  for (let i = 0; i < n; i++) { const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = i / (n - 1), w = (w0 + (w1 - w0) * u + belly * Math.sin(u * Math.PI)) / 2; L.push([s[i][0] - dy / l * w, s[i][1] + dx / l * w]); R.unshift([s[i][0] + dy / l * w, s[i][1] - dx / l * w]); }
  const all = [...L, ...R], p = new Path2D(); all.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath();
  if (w1 > 4) { p.moveTo(s[n - 1][0] + w1 / 2, s[n - 1][1]); }
  paint(p, col, bbox(all), lw);
}
function line(pts, w, col) { C.beginPath(); curve(pts, 5).forEach((q, i) => i ? C.lineTo(...q) : C.moveTo(...q)); C.lineWidth = w; C.lineCap = C.lineJoin = 'round'; C.strokeStyle = col; C.stroke(); }
function GR(x, y, r, fn, sx = 1, sy = 1) { C.save(); C.translate(x, y); C.rotate(r); C.scale(sx, sy); fn(); C.restore(); }
function glow(x, y, r, col, a = .5) { const g = C.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); C.fillStyle = g; C.beginPath(); C.arc(x, y, r, 0, TAU); C.fill(); }
function cloud(x, y, rx, ry, n, col, lw, k = 1.32) { // laine, fumée, feuillage
  const p = new Path2D(), P = i => [x + Math.cos(i / n * TAU - 1.4) * rx, y + Math.sin(i / n * TAU - 1.4) * ry];
  p.moveTo(...P(0)); for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU - 1.4, j = k + sn(1.8, .03, i * 2); p.quadraticCurveTo(x + Math.cos(a) * rx * j, y + Math.sin(a) * ry * j, ...P(i + 1)); } p.closePath();
  paint(p, col, [x - rx * 1.1, y - ry * 1.1, x + rx * 1.1, y + ry * 1.1], lw);
}
function swirl(x, y, r, col, w = 2.2) { const pts = []; for (let i = 0; i <= 8; i++) { const a = i * .8, q = r * (1 - i / 10); pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } line(pts, w, col); }
function flame(x, y, s, seed = 0, cols = ['#e8452c', '#ff9d35', '#ffe98a']) {
  glow(x, y - s * .4, s * 2.2, cols[1], .35);
  cols.forEach((col, k) => { const z = s * [1, .68, .36][k], f = sn(9, .16, seed), g = sn(7, .14, seed * 2.1), y0 = y + s * .5 - k * .8;
    C.beginPath(); C.moveTo(x, y0); C.bezierCurveTo(x - z * .95, y0 - z * .1, x - z * .7, y0 - z * 1.1, x + z * (f - .1), y0 - z * (2.1 + g)); C.bezierCurveTo(x + z * .1, y0 - z * 1.45, x + z * .45, y0 - z * 1.35, x + z * (.45 + f), y0 - z * (1.6 + f)); C.bezierCurveTo(x + z * .95, y0 - z * .8, x + z * .85, y0 - z * .1, x, y0); C.fillStyle = col; C.fill();
    if (!k) { C.lineWidth = 2; C.strokeStyle = darken(col, .5); C.stroke(); } });
}
function leaf(x, y, len, w, rot, col) { GR(x, y, rot, () => { const p = new Path2D(); p.moveTo(0, 0); p.quadraticCurveTo(len * .45, -w, len, 0); p.quadraticCurveTo(len * .45, w, 0, 0); paint(p, col, [0, -w / 2, len, w / 2], 2); C.beginPath(); C.moveTo(2, 0); C.lineTo(len * .8, 0); C.lineWidth = 1.1; C.strokeStyle = darken(col, .4); C.stroke(); }); }
function gem(x, y, w, h, col, rot = 0) { GR(x, y, rot, () => { Pg([[0, -h], [w, -h * .35], [w * .7, h * .5], [-w * .7, h * .5], [-w, -h * .35]], col, 2.2); C.beginPath(); C.moveTo(0, -h); C.lineTo(-w * .15, h * .5); C.lineTo(-w * .7, h * .5); C.lineTo(-w, -h * .35); C.fillStyle = 'rgba(255,255,255,.28)'; C.fill(); }); }
function eye(x, y, r, iris = '#7a4a2a', fierce = 0) {
  const blink = (POSE.t + .4) % 3.7 < .13;
  C.lineCap = 'round'; C.strokeStyle = '#1c1228';
  if (POSE.hurt > .3) { C.lineWidth = r * .42; C.beginPath(); C.moveTo(x - r * .7, y - r * .7); C.lineTo(x + r * .5, y); C.lineTo(x - r * .7, y + r * .7); C.stroke(); return; }
  if (blink) { C.lineWidth = r * .42; C.beginPath(); C.arc(x, y - r * .3, r * .8, .35, Math.PI - .35); C.stroke(); return; }
  F(x, y, r * .8, r, '#1c1228'); F(x + r * .06, y + r * .28, r * .55, r * .56, iris); F(x + r * .06, y + r * .45, r * .36, r * .28, lighten(iris, .5));
  F(x, y - r * .02, r * .3, r * .42, '#120a1c'); F(x + r * .25, y - r * .42, r * .29, r * .31, '#fff'); F(x - r * .28, y + r * .4, r * .13, r * .13, '#fff');
  const f = Math.max(fierce, POSE.atk); if (f > .2) { C.lineWidth = r * .42; C.beginPath(); C.moveTo(x - r * 1.05, y - r * (1.15 + .1 * f)); C.lineTo(x + r * .95, y - r * (1.15 - .75 * f)); C.stroke(); }
}
function glowEye(x, y, rx, ry, col) { const q = (POSE.t + .2) % 4.1 < .12 || POSE.hurt > .3 ? .18 : 1; glow(x, y, rx * 3, col, .6); F(x, y, rx, ry * q, col); F(x, y, rx * .55, ry * .5 * q, '#fff'); }
function mouth(x, y, w, fang) {
  const o = POSE.atk;
  if (o > .25) { const p = new Path2D(); p.ellipse(x, y + w * .3 * o, w * .9, w * .9 * o + 1, 0, 0, TAU); C.fillStyle = '#5a1530'; C.fill(p); F(x, y + w * .75 * o, w * .5, w * .32 * o, '#ff8a94'); if (fang) { C.fillStyle = '#fff'; C.beginPath(); C.moveTo(x - w * .6, y - w * .4 * o); C.lineTo(x - w * .35, y + w * .25); C.lineTo(x - w * .1, y - w * .5 * o); C.moveTo(x + w * .1, y - w * .5 * o); C.lineTo(x + w * .35, y + w * .25); C.lineTo(x + w * .6, y - w * .4 * o); C.fill(); } }
  else { C.beginPath(); if (POSE.hurt > .3) { C.moveTo(x - w * .7, y + w * .4); C.quadraticCurveTo(x, y - w * .4, x + w * .7, y + w * .4); } else { C.moveTo(x - w, y); C.quadraticCurveTo(x, y + w, x + w, y); } C.lineWidth = 1.9; C.lineCap = 'round'; C.strokeStyle = '#1c1228'; C.stroke(); }
}
const blush = (x, y, r = 4, c = '#ff6f86') => F(x, y, r, r * .62, rgba(c, .42));
const leg = (x, y, w, col, ph = 0, foot) => { const s = sn(9, 5 * POSE.walk, ph), up = Math.max(0, sn(9, 3 * POSE.walk, ph + 1.5)); taper([[x, y], [x - 1 + s * .4, y * .5], [x + s, -4 - up]], w * 1.25, w, col); E(x + s + w * .18, -3.5 - up, w * .72, 3.8, foot || col, 0, 2.2); };
function ramHorn(x, y, r, w, col, turns = 8) { const pts = []; for (let i = 0; i <= turns; i++) { const a = -1.2 - i * .62, q = r * (1 - i / (turns * 1.5)); pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } taper(pts, w, 2, col, 2.4); for (let i = 1; i < turns - 1; i++) { const [a, b] = pts[i], d = Math.hypot(a - x, b - y) || 1, k = w * .42 * (1 - i / turns); line([[a - (a - x) / d * k, b - (b - y) / d * k], [a + (a - x) / d * k, b + (b - y) / d * k]], 1.3, darken(col, .4)); } }
function crack(pts, col = '#ff9a35', w = 2.4) { C.save(); C.shadowColor = col; C.shadowBlur = 9; C.beginPath(); pts.forEach((q, i) => i ? C.lineTo(...q) : C.moveTo(...q)); C.lineWidth = w + sn(3, .6); C.lineJoin = C.lineCap = 'round'; C.strokeStyle = col; C.stroke(); C.lineWidth = w * .4; C.strokeStyle = '#fff3b8'; C.stroke(); C.restore(); }
function wing(x, y, len, rot, col, n = 6, step = .2, tip) { for (let i = n - 1; i >= 0; i--) { const l = len * (1 - i * .085); GR(x, y, rot + i * step, () => { const p = new Path2D(); p.moveTo(0, -3); p.quadraticCurveTo(l * .6, -len * .15, l, 0); p.quadraticCurveTo(l * .55, len * .13, 0, 4); p.closePath(); paint(p, i % 2 ? darken(col, .07) : col, [0, -len * .1, l, len * .1], 2); if (tip) F(l * .82, 0, l * .13, len * .045, tip); }); } }
function star(x, y, r, col) { C.beginPath(); for (let k = 0; k < 8; k++) { const q = k % 2 ? r * .38 : r, a = k * Math.PI / 4; C.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } C.closePath(); C.fillStyle = col; C.fill(); }

const M = {};
/* ===== Lignée de la braise : agneau de cendre → bélier de basalte ===== */
M.braisoule = () => {
  const b = sn(2.4, 1.2), dk = '#6d4553';
  leg(-17, -20, 7, darken(dk, .2), 0); leg(13, -20, 7, darken(dk, .2), 3);
  flame(-37, -38 + b, 8, 1); glow(-4, -34, 46, '#ff9a3a', .28);
  cloud(-5, -33 + b, 28, 21, 11, '#ffdca6'); swirl(-15, -37 + b, 7, '#f79a4e'); swirl(5, -29 + b, 6, '#f79a4e'); swirl(-3, -46 + b, 5, '#f79a4e');
  leg(-9, -18, 8, dk, 3); leg(8, -18, 8, dk, 0);
  GR(20, -47 + b * 1.4, headRot(), () => {
    E(-13, 1 + sn(2.4, 1), 10, 5, dk, -.45); E(2, 0, 15.5, 14.5, '#85586a'); F(10, 6, 7.5, 5.5, '#b98797'); F(15, 3, 1.8, 1.4, '#3a2030');
    cloud(-2, -13, 13, 8, 7, '#ffb866'); flame(-1, -21, 6, 2); eye(6, -1, 5, '#ff9a2a'); mouth(12, 8, 3); blush(1, 6, 3.6);
  });
};
M.belembre = () => {
  const b = sn(2.2, 1.3), dk = '#573543';
  leg(-22, -32, 9, darken(dk, .2), 0); leg(17, -32, 9, darken(dk, .2), 3);
  flame(-44, -48 + b, 11, 1); glow(0, -46, 56, '#ff7a2a', .28);
  cloud(-6, -45 + b, 34, 22, 12, '#ffb65e'); cloud(8, -52 + b, 22, 20, 10, '#ff8a3e');
  swirl(-20, -46 + b, 8, '#d9572c'); swirl(-4, -38 + b, 6, '#d9572c'); swirl(10, -44 + b, 7, '#c23f24');
  leg(-13, -29, 10, dk, 3); leg(12, -29, 10, dk, 0);
  GR(29, -66 + b * 1.4, headRot(), () => {
    E(-9, 6, 9, 4.6, dk, -.5); B([[-13, -13], [8, -15], [25, 2], [22, 13], [6, 13], [-13, 9]], '#7a4c5c'); F(17, 7, 6.5, 4.5, '#a87484'); F(21, 3, 1.8, 1.5, '#2a1424');
    flame(2, -18, 9, 2); flame(-8, -14, 7, 5); eye(8, -2, 5, '#ffb03a', .4); mouth(17, 9, 3.2);
    ramHorn(-6, -1, 14, 9, '#e9c99a', 7);
  });
};
M.belicendre = () => {
  const b = sn(1.8, 1.4), dk = '#3d3148';
  leg(-30, -36, 13, darken(dk, .25), 0, '#6b5a72'); leg(20, -36, 13, darken(dk, .25), 3, '#6b5a72');
  glow(0, -54, 78, '#ff5a1a', .32); [[-46, -52, 12, 1], [-34, -66, 13, 3], [-18, -73, 14, 5], [0, -78, 15, 7]].forEach(([x, y, s, q]) => flame(x, y + b, s, q));
  B([[-48, -40], [-46, -66], [-16, -76], [22, -78], [36, -54], [26, -28], [-14, -26], [-42, -26]].map(([x, y]) => [x, y + b]), '#54445f');
  Pg([[-40, -62 + b], [-24, -74 + b], [-8, -66 + b], [-14, -52 + b], [-34, -50 + b]], '#6b5876'); Pg([[-4, -70 + b], [16, -74 + b], [22, -58 + b], [6, -50 + b]], '#6b5876');
  crack([[-38, -42 + b], [-26, -48 + b], [-18, -40 + b], [-8, -46 + b], [2, -38 + b]]); crack([[8, -46 + b], [14, -36 + b], [24, -40 + b]]);
  leg(-19, -34, 15, dk, 3, '#7a6884'); leg(14, -34, 15, dk, 0, '#7a6884'); crack([[-20, -22], [-16, -16], [-20, -10]], '#ff9a35', 1.8); crack([[14, -22], [18, -16], [14, -10]], '#ff9a35', 1.8);
  GR(36, -76 + b * 1.3, headRot(), () => {
    flame(-14, -10, 14, 2); flame(-4, -18, 14, 4); flame(-20, 4, 12, 6);
    B([[-17, -17], [10, -19], [31, 0], [30, 14], [10, 17], [-16, 12]], '#54445f'); Pg([[-6, -17], [10, -17], [24, -4], [8, -5]], '#75617f'); crack([[2, 8], [10, 5], [16, 9]], '#ff9a35', 1.6);
    F(27, 4, 2, 1.7, '#ff9a35'); glowEye(11, -1, 4.4, 3.4, '#ffbe3a'); mouth(22, 11, 4, 1);
    ramHorn(-8, -2, 22, 15, '#d8a878', 9); glow(-2, -22, 13, '#ff8a2a', .5);
  });
};
/* ===== Lignée de l'onde : axolotl lunaire → esprit des marées ===== */
const gills = (x, y, n, len, side, col, w = 6) => { for (let i = 0; i < n; i++) { const a = side * (.55 + i * .42) - 1.57 + sn(2.6, .1, i + side); const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len; taper([[x, y], [(x + ex) / 2 + side * 2, (y + ey) / 2 - 2], [ex, ey]], w, 2.4, col, 2); for (let k = 1; k < 4; k++) F(x + (ex - x) * k / 3.6 - side * 1.5, y + (ey - y) * k / 3.6, 2.3, 1.7, lighten(col, .45)); } };
const moon = (x, y, r, rot = -.4, col = '#ffe99a') => GR(x, y, rot, () => { C.beginPath(); C.arc(0, 0, r, .6, TAU - .6); C.quadraticCurveTo(-r * .35, 0, Math.cos(.6) * r, Math.sin(.6) * r); C.fillStyle = col; C.fill(); });
M.axolune = () => {
  const b = sn(2.2, 1.2), s = sn(3, 5), col = '#c5aef0';
  B([[-24, -20], [-42, -34 + s], [-60, -42 + s], [-62, -24 + s], [-46, -10 + s * .6], [-24, -8]], '#59cfc4'); taper([[-20, -17], [-40, -21 + s * .7], [-57, -31 + s]], 17, 3, col);
  leg(-15, -14, 7, darken(col, .15), 0); leg(12, -14, 7, darken(col, .15), 3);
  B([[-28, -12], [-26, -32], [0, -36], [22, -28], [20, -8], [-6, -5]].map(([x, y]) => [x, y + b * .6]), col); F(0, -11 + b * .5, 16, 5, '#f1e8ff');
  [[-16, -27], [-6, -30], [-20, -20]].forEach(([x, y]) => star(x, y + b, 3, '#fff2b0')); leg(-7, -12, 7, col, 3); leg(15, -12, 7, col, 0);
  GR(23, -39 + b * 1.4, headRot(), () => {
    gills(-9, -9, 3, 20, -1, '#2fb7b0'); gills(12, -11, 2, 15, 1, '#2fb7b0', 5);
    B([[-23, 2], [-18, -20], [6, -24], [25, -10], [25, 9], [6, 17], [-16, 14]], lighten(col, .08)); F(10, 9, 12, 5, '#f1e8ff'); moon(3, -13, 4.6);
    eye(-1, -2, 5, '#2fb7b0'); eye(16, -3, 5, '#2fb7b0'); mouth(10, 7, 4.2); blush(-7, 5); blush(21, 4, 3);
  });
};
M.mareaxe = () => {
  const b = sn(2, 1.5), s = sn(2.6, 6), col = '#9a8ae6';
  B([[-24, -26], [-46, -50 + s], [-72, -66 + s], [-76, -38 + s], [-58, -16 + s], [-26, -10]], '#3dbdc2'); taper([[-20, -23], [-44, -28 + s * .6], [-68, -48 + s]], 23, 3, col);
  leg(-19, -24, 9, darken(col, .2), 0); leg(15, -26, 9, darken(col, .2), 3);
  B([[-6, -44], [-18, -62 + s * .4], [2, -60], [14, -70 + s * .4], [18, -46]], '#3dbdc2');
  B([[-34, -18], [-28, -44], [2, -50], [30, -42], [28, -18], [-4, -10]].map(([x, y]) => [x, y + b * .6]), col); F(2, -18 + b * .5, 21, 6, '#e4defc');
  [[-20, -36], [-8, -41], [-24, -26], [6, -38]].forEach(([x, y]) => star(x, y + b, 3.4, '#fff2b0')); leg(-10, -20, 10, col, 3); leg(18, -21, 10, col, 0);
  GR(31, -58 + b * 1.4, headRot(), () => {
    gills(-10, -9, 3, 30, -1, '#1f9fae', 7); gills(12, -13, 2, 22, 1, '#1f9fae', 6);
    B([[-22, 3], [-17, -21], [6, -25], [29, -10], [30, 7], [8, 16], [-15, 14]], lighten(col, .08)); F(15, 8, 13, 5, '#e4defc'); moon(5, -14, 5.6);
    eye(1, -2, 5, '#22c0c8', .3); eye(19, -3, 4.8, '#22c0c8', .3); mouth(18, 7, 4.4, 1);
  });
};
M.lunamaree = () => {
  const b = sn(1.6, 4), col = '#6f6bdc'; GR(0, -8 + b, 0, () => {
    glow(-6, -70, 82, '#8fe0ff', .32); C.save(); C.shadowColor = '#ffe99a'; C.shadowBlur = 18; moon(-14, -72, 50, 2.5 + sn(.8, .06), '#fff0b4'); C.restore();
    const S = [[24, -88], [2, -84], [-16, -62], [4, -40], [20, -22], [-6, -6], [-38, -12], [-60, -34 + sn(2, 6)]];
    [[-60, -34, 2.6], [-60, -34, 3.7]].forEach(([x, y, a], i) => GR(x, y + sn(2, 6), a + sn(2, .15, i), () => B([[0, -4], [14, -18], [38, -12], [30, 2], [8, 7]], '#35c3cf')));
    B([[-14, -70], [-40, -84 + sn(2, 3)], [-46, -58], [-34, -44], [-12, -52]], '#35c3cf'); taper(S, 22, 7, col, 2.8, 7);
    curve(S, 3).forEach(([x, y], i) => { if (i > 3 && i < 18 && i % 3 === 0) star(x - 3, y - 2, 3.6, '#fff2b0'); });
    for (let k = 0; k < 2; k++) { C.globalAlpha = .75; line([[-44, -30 + k * 20], [-10, -20 + sn(2, 5, k) + k * 18], [26, -40 + k * 22], [46, -26 + sn(2, 6, k) + k * 14]], 4.5 - k, '#b9f2ff'); C.globalAlpha = 1; }
    B([[4, -44], [30, -50 + sn(2.4, 5)], [44, -30 + sn(2.4, 5)], [24, -28]], '#35c3cf');
    GR(28, -92, headRot(), () => {
      gills(-12, -7, 4, 36, -1, '#1f9fae', 8); gills(10, -14, 3, 27, 1, '#1f9fae', 7);
      B([[-22, 4], [-17, -21], [6, -26], [30, -11], [33, 6], [10, 16], [-14, 15]], lighten(col, .1)); F(18, 8, 13, 5, '#dcd8ff'); C.save(); C.shadowColor = '#ffe99a'; C.shadowBlur = 12; moon(4, -14, 7); C.restore();
      eye(2, -1, 5, '#35e0e8', .6); eye(20, -2, 4.8, '#35e0e8', .6); mouth(20, 7, 4.6, 1);
    });
  });
};
/* ===== Lignée de la sève : ourson-gland → ours-chêne ===== */
const acorn = (w, h, col = '#8a5a34') => { const p = new Path2D(); p.moveTo(-w, 0); p.bezierCurveTo(-w * 1.05, -h * 1.25, w * 1.05, -h * 1.25, w, 0); p.quadraticCurveTo(0, h * .38, -w, 0); paint(p, col, [-w, -h, w, h * .2]); C.save(); C.clip(p); C.strokeStyle = darken(col, .35); C.lineWidth = 1.4; for (let i = -6; i < 7; i++) { C.beginPath(); C.moveTo(i * 7 - 16, -h * 1.1); C.lineTo(i * 7 + 14, h * .4); C.moveTo(i * 7 + 16, -h * 1.1); C.lineTo(i * 7 - 14, h * .4); C.stroke(); } C.restore(); };
M.glandours = () => {
  const b = sn(2.3, 1.2), col = '#d59a5c'; E(-20, -14, 6, 6, col);
  E(-10, -5, 10, 6, darken(col, .15)); E(11, -5, 10, 6, darken(col, .15));
  B([[-22, -8], [-22, -34], [0, -44], [21, -34], [22, -8], [0, 1]].map(([x, y]) => [x, y + b * .4]), col); F(4, -18, 13, 13, '#f8e4bd');
  taper([[-15, -32 + b], [-22, -24], [-20, -15 + sn(2.3, 1.5)]], 10, 9, col); taper([[15, -32 + b], [24 + POSE.atk * 10, -27 - POSE.atk * 10], [25 + POSE.atk * 14, -18 - POSE.atk * 20]], 10, 9, col);
  GR(3, -52 + b * 1.4, headRot(), () => {
    E(-17, -12, 6.5, 6.5, col); E(19, -13, 6.5, 6.5, col); F(-17, -12, 3, 3, '#f3b98a');
    E(1, 0, 23, 19, lighten(col, .08)); F(9, 7, 9.5, 7, '#f8e4bd'); F(11, 3.4, 3, 2.2, '#3d2418');
    GR(1, -9, 0, () => { acorn(22, 17); taper([[0, -15], [1, -21], [5, -25]], 5, 3.4, '#6a4326', 2); }); leaf(4, -31, 17, 7, -.35 + sn(2, .1), '#6cc24a');
    eye(1, 0, 4.6, '#5a8a2a'); eye(17, 0, 4.6, '#5a8a2a'); mouth(11, 8.5, 3); blush(-6, 7);
  });
};
M.chenours = () => {
  const b = sn(2, 1.4), col = '#b87c46';
  leg(-14, -22, 15, darken(col, .2), 0); leg(12, -22, 15, darken(col, .2), 3); taper([[-22, -50], [-32, -38], [-28, -24 + sn(2, 2)]], 13, 11, darken(col, .12));
  B([[-28, -18], [-28, -52], [0, -64], [28, -52], [27, -18], [0, -8]].map(([x, y]) => [x, y + b * .4]), col); F(5, -31, 16, 17, '#f0d6a4');
  cloud(0, -58 + b, 27, 11, 11, '#5fae45'); [[-20, -54, 2.3], [-6, -50, 1.8], [10, -50, 1.4], [22, -54, .8]].forEach(([x, y, a], i) => leaf(x, y + b, 15, 6, a + sn(2, .1, i), i % 2 ? '#7cc957' : '#4a9a3a'));
  GR(5, -76 + b * 1.4, headRot(), () => {
    E(-19, -11, 7, 7, col); E(20, -12, 7, 7, col); E(1, 0, 24, 20, lighten(col, .06)); F(11, 7, 11, 7.5, '#f0d6a4'); F(14, 3, 3.4, 2.5, '#3d2418');
    GR(1, -8, 0, () => { taper([[-12, -13], [-20, -27], [-17, -36]], 6, 2.5, '#6a4326', 2.2); taper([[12, -13], [21, -27], [28, -33]], 6, 2.5, '#6a4326', 2.2); acorn(25, 19, '#7d4f2c'); }); leaf(-17, -42, 14, 6, -1.9 + sn(2, .1), '#6cc24a'); leaf(28, -40, 14, 6, -.5 + sn(2, .1), '#6cc24a');
    eye(1, 0, 4.6, '#6aa52a', .5); eye(18, 0, 4.6, '#6aa52a', .5); mouth(13, 9, 3.6, 1);
  });
  taper([[22, -50 + b], [34 + POSE.atk * 10, -42 - POSE.atk * 14], [32 + POSE.atk * 20, -28 - POSE.atk * 30]], 14, 13, col); for (let i = 0; i < 3; i++) F(29 + i * 4 + POSE.atk * 20, -21 - POSE.atk * 30, 1.6, 3, '#fff3d6');
};
M.sylvours = () => {
  const b = sn(1.6, 1.6), col = '#8a5a38', bark = '#6b4a34';
  leg(-34, -40, 17, darken(col, .25), 0); leg(22, -40, 17, darken(col, .25), 3); glow(-14, -84, 62, '#b6f06a', .2);
  taper([[-14, -60], [-18, -82], [-14, -96 + b]], 20, 10, bark); taper([[-14, -76], [-32, -90], [-38, -98 + b]], 9, 5, bark, 2.2);
  cloud(-34, -96 + b, 22, 15, 9, '#4a9a3a'); cloud(8, -102 + b, 22, 16, 9, '#58ad42'); cloud(-14, -112 + b, 27, 18, 11, '#74c653');
  [[-28, -112], [-6, -120], [10, -104], [-38, -96]].forEach(([x, y], i) => { E(x, y + b, 3.6, 4.4, i % 2 ? '#ffcf5a' : '#ff9a6a', 0, 1.6); });
  B([[-52, -30], [-48, -62], [-14, -76], [26, -70], [38, -44], [22, -24], [-20, -20]].map(([x, y]) => [x, y + b * .6]), col); F(-4, -28, 28, 7, '#d2a873');
  B([[-48, -52], [-34, -72], [-4, -76], [8, -62], [-14, -54]].map(([x, y]) => [x, y + b]), '#5f9a40'); [[-36, -48], [-20, -44], [2, -50]].forEach(([x, y]) => line([[x, y], [x + 4, y + 7], [x + 1, y + 14]], 2, darken(col, .4)));
  leg(-24, -37, 20, col, 3, bark); const k = POSE.atk; taper([[20, -48], [28 + k * 16, -28 - k * 26], [28 + k * 26, -6 - k * 44]], 24, 19, bark); leaf(18, -46, 18, 8, .4, '#6cc24a'); for (let i = 0; i < 3; i++) taper([[22 + i * 7 + k * 26, -5 - k * 44], [26 + i * 7 + k * 28, 0 - k * 46]], 5, 2, '#f4e6c4', 1.6);
  GR(40, -68 + b * 1.3, headRot(), () => {
    E(-15, -17, 8, 8, col); E(14, -20, 7, 7, darken(col, .1)); E(0, 0, 25, 21, lighten(col, .08)); B([[4, 0], [18, -4], [33, 2], [32, 13], [14, 16], [4, 12]], '#dcb27c'); F(30, 2, 4.4, 3.2, '#2b1710');
    Pg([[-20, -10], [-10, -25], [10, -25], [20, -10], [8, -13], [-6, -13]], bark); leaf(-6, -24, 18, 8, -2.3, '#6cc24a'); leaf(4, -25, 18, 8, -1, '#83d45e'); C.save(); C.shadowColor = '#c8ff7a'; C.shadowBlur = 10; F(0, -18, 3.4, 4.2, '#d9ff8a'); C.restore();
    eye(6, -4, 4.8, '#8fd43a', .8); mouth(24, 10, 4.6, 1);
  });
};
/* ===== Prairie : lièvre des collines ===== */
M.bondelin = () => {
  const b = sn(3, 1.4), col = '#e6c792', w = sn(4, .08); cloud(-25, -22 + b, 7, 7, 6, '#fff7e6', 2);
  leg(12, -15, 6, darken(col, .15), 3); B([[-26, -8], [-26, -30], [-2, -38], [18, -28], [16, -8], [-4, -3]].map(([x, y]) => [x, y + b * .5]), col); F(8, -15, 9, 10, '#fff4dc'); E(-13, -14 + b * .4, 12, 11, lighten(col, .05)); E(-8, -3.6, 11, 4.4, col); leg(8, -14, 6.5, col, 0);
  GR(17, -42 + b * 1.4, headRot(), () => {
    GR(-6, -11, -.5 + w, () => { taper([[0, 0], [-4, -18], [-1, -34]], 11, 9, darken(col, .08)); swirl(-1, -37, 6.5, '#b97c48', 3.4); });
    E(2, 0, 16, 14, lighten(col, .08)); F(11, 5, 7, 5, '#fff4dc'); F(16, 1.6, 2.3, 1.7, '#e0687e');
    GR(5, -11, .12 - w, () => { taper([[0, 0], [2, -19], [6, -35]], 11, 9, col); taper([[1, -5], [2, -18], [4, -28]], 5, 3, '#f4a9b0', 0); swirl(7, -38, 6.5, '#b97c48', 3.4); });
    eye(6, -1, 5, '#8a5428'); mouth(14, 5.5, 2.4); blush(1, 6);
  });
};
M.bondelan = () => {
  const b = sn(2.6, 1.5), col = '#c99a5e'; cloud(-36, -44 + b, 8, 8, 7, '#fff7e6', 2); leg(16, -36, 7, darken(col, .2), 3); taper([[-22, -34], [-34, -20], [-18, -6]], 15, 7, darken(col, .2));
  B([[-36, -28], [-30, -52], [0, -56], [28, -56], [26, -30], [-4, -26]].map(([x, y]) => [x, y + b * .5]), col); cloud(18, -44 + b, 13, 14, 8, '#fff0d0'); swirl(-18, -42 + b, 8, '#8f5c30', 3);
  E(-20, -34 + b * .4, 15, 13, lighten(col, .06)); taper([[-20, -26], [-30, -14], [-12, -5]], 13, 7, col); E(-8, -4, 11, 4.2, col); leg(20, -34, 8, col, 0);
  GR(27, -68 + b * 1.3, headRot(), () => {
    taper([[-4, -10], [-14, -26], [-10, -44]], 5, 2.2, '#7a5230', 2); taper([[-12, -24], [-22, -32], [-24, -40]], 4, 2, '#7a5230', 1.8);
    GR(-9, -8, -1.15 + sn(3, .06), () => { taper([[0, 0], [-1, -20], [3, -38]], 12, 6, darken(col, .1)); });
    B([[-16, 2], [-12, -14], [6, -16], [23, -2], [21, 9], [2, 13]], lighten(col, .08)); F(16, 5, 6.5, 4.4, '#fff0d0'); F(21, .8, 2.3, 1.8, '#5a2a2a');
    taper([[6, -11], [12, -28], [22, -44]], 5.4, 2.2, '#7a5230', 2); taper([[13, -29], [6, -38], [6, -46]], 4, 2, '#7a5230', 1.8); leaf(22, -44, 9, 5, -.8, '#8fd45e');
    GR(-1, -11, -.55 - sn(3, .06), () => { taper([[0, 0], [1, -22], [6, -42]], 13, 6, col); taper([[1, -6], [2, -20], [5, -32]], 5, 2, '#f0a59a', 0); }); eye(7, -2, 4.8, '#7ab52a', .4); mouth(17, 6, 3);
  });
};
/* ===== Ciel ===== */
M.brisette = () => {
  const b = -Math.abs(sn(3, 3)), col = '#7fd6dc', fl = sn(8, .4) - POSE.atk * .9; GR(0, b, 0, () => {
    line([[-4, -8], [-5, 1]], 3, '#d9853a'); line([[7, -8], [8, 1]], 3, '#d9853a'); [-.3, 0, .3].forEach((a, i) => leaf(-18, -24, 24, 7, Math.PI + a, i % 2 ? '#3f9fb8' : '#5cbdce'));
    B([[-24, -14], [-24, -40], [0, -56], [23, -42], [24, -14], [0, -2]], col); F(9, -18, 13, 12, '#fffbe8');
    taper([[2, -50], [-2, -66], [10, -72], [14, -63]], 7, 2.5, '#ffd15a', 2); taper([[-4, -49], [-14, -60], [-9, -69]], 6, 2, '#ffd15a', 2);
    GR(-8, -31, .2 + fl, () => wing(0, 0, 27, 2.55, '#4aaec6', 4, .2, '#c9f4f2')); F(12, -36, 10, 9, '#fffbe8');
    eye(12, -36, 5.4, '#2a8aa0'); Pg([[20, -36], [34, -31], [20, -27]], '#ffb03a', 2.2); if (POSE.atk > .3) Pg([[20, -28], [31, -25], [19, -23]], '#e8902a', 2); blush(12, -26, 4);
  });
};
M.ventaile = () => {
  const b = sn(3, 5), f = sn(5, .32) - POSE.atk * .5, col = '#3f9fc0'; GR(0, -20 + b, 0, () => {
    C.globalAlpha = .55; line([[-62, -20], [-30, -10 + sn(3, 5)], [10, -6]], 3, '#dffaff'); line([[-50, -78], [-20, -86 + sn(3, 4)], [16, -80]], 2.4, '#dffaff'); C.globalAlpha = 1;
    wing(2, -48, 70, -1.05 + f, darken(col, .18), 7, -.17, '#9fe6ea'); [-.36, -.12, .12, .36].forEach((a, i) => leaf(-20, -26, 42, 10, 2.75 + a, i % 2 ? '#2a7f9f' : col));
    line([[4, -20], [8, -6], [14, 2]], 4, '#e09a3a'); line([[-4, -20], [-2, -6], [4, 2]], 4, '#e09a3a'); B([[-28, -24], [-16, -48], [12, -60], [27, -48], [18, -24], [-6, -14]], col); F(10, -32, 12, 14, '#fff6dc');
    wing(-4, -48, 78, -2.75 - f, col, 8, .17, '#c9f4f2');
    GR(20, -64, headRot(), () => { [-2.5, -2.1, -1.7].forEach((a, i) => leaf(-3, -7, 26 - i * 3, 7, a + sn(3, .06, i), '#ffd15a')); E(0, 0, 16, 14, '#fff6dc'); F(-5, -7, 11, 7, col, -.2); Pg([[10, -7], [27, 0], [25, 9], [10, 5]], '#ffb03a', 2.4); if (POSE.atk > .3) Pg([[10, 6], [22, 12], [8, 12]], '#e8902a', 2); eye(5, -2, 4.6, '#e8902a', .9); });
  });
};
/* ===== Sous-bois ===== */
const cap = (w, h, col, spots) => { const p = new Path2D(); p.moveTo(-w, 0); p.bezierCurveTo(-w * 1.1, -h * 1.35, w * 1.1, -h * 1.35, w, 0); p.quadraticCurveTo(0, h * .32, -w, 0); paint(p, col, [-w, -h, w, h * .2]); C.save(); C.shadowColor = '#d8ffb0'; C.shadowBlur = 7; spots.forEach(([x, y, r]) => F(x * w, y * h, r, r * .8, '#f2ffd2')); C.restore(); };
M.mousseron = () => {
  const b = sn(2.4, 1.2); E(-10, -4, 8, 5, '#d1ab7c'); E(10, -4, 8, 5, '#d1ab7c'); B([[-20, -4], [-15, -40], [15, -40], [20, -4], [0, 1]], '#f8e8c6');
  taper([[-14, -24], [-23, -18 + b], [-22, -11 + b]], 7, 6, '#f8e8c6'); taper([[14, -24], [24 + POSE.atk * 6, -18 - POSE.atk * 14], [23 + POSE.atk * 10, -11 - POSE.atk * 24]], 7, 6, '#f8e8c6');
  eye(1, -21, 4.7, '#2f8f7a'); eye(13, -21, 4.7, '#2f8f7a'); mouth(7, -12, 3); blush(-6, -14, 3.5);
  GR(0, -34 + b, sn(1.6, .05), () => { cap(37, 31, '#2f9f8c', [[-.52, -.42, 5.5], [.08, -.72, 7], [.6, -.4, 5], [-.1, -.22, 4], [.3, -.16, 3]]); taper([[-2, -30], [-5, -39], [2, -45]], 4, 2, '#8fdc5a', 1.8); });
  for (let i = 0; i < 4; i++) { const u = (POSE.t * .35 + i * .25) % 1; F(-28 + i * 19 + sn(2, 3, i), -34 - u * 36, 1.7, 1.7, rgba('#eaff9a', 1 - u)); }
};
M.champiroi = () => {
  const b = sn(1.9, 1.5); leg(-13, -16, 13, '#b98f66', 0); leg(12, -16, 13, '#b98f66', 3); B([[-30, -8], [-22, -62], [22, -62], [31, -8], [0, 0]].map(([x, y]) => [x, y]), '#ecd6ac');
  B([[-30, -12], [-26, -46], [-12, -52], [-16, -26], [-20, -6]], '#4a8f5a'); B([[30, -12], [26, -46], [16, -52], [20, -26], [24, -6]], '#4a8f5a'); cloud(9, -24, 14, 13, 8, '#fff6e2');
  taper([[-20, -46], [-34, -36 + b], [-32, -22 + b]], 11, 10, '#ecd6ac'); eye(1, -44, 5, '#2f8f7a', .4); eye(17, -44, 5, '#2f8f7a', .4); F(10, -37, 4, 3, '#d9a878'); mouth(10, -31, 3.6);
  GR(34 + POSE.atk * 8, -34, .12 + POSE.atk * .5 + sn(1.9, .03), () => { taper([[0, 34], [1, 0], [-2, -46]], 5, 4.5, '#7a5230', 2); GR(-2, -46, 0, () => { cap(12, 11, '#c4569a', [[-.3, -.5, 2.4], [.35, -.45, 2]]); glow(0, -5, 24, '#ffa0e0', .35); }); });
  taper([[21, -46], [33 + POSE.atk * 6, -42], [35 + POSE.atk * 8, -34]], 11, 10, '#ecd6ac');
  GR(0, -58 + b, sn(1.4, .03), () => { cap(47, 32, '#1f8478', [[-.6, -.32, 6], [-.2, -.66, 7], [.34, -.6, 7], [.7, -.28, 5], [.06, -.26, 5]]); GR(0, -29, 0, () => { cap(26, 21, '#2fa08e', [[-.4, -.42, 4], [.4, -.46, 4]]); Pg([[-15, -14], [-17, -31], [-7, -22], [0, -37], [7, -22], [17, -31], [15, -14]], '#ffcf4a', 2.4); F(0, -21, 2.8, 3.4, '#ff6a8a'); }); });
};
/* ===== Étangs ===== */
const bell = (w, h, col) => { const p = new Path2D(); p.moveTo(-w, 0); p.bezierCurveTo(-w * 1.05, -h * 1.35, w * 1.05, -h * 1.35, w, 0); for (let i = 0; i < 6; i++) { const x = w - i * w / 3; p.quadraticCurveTo(x - w / 6, h * .22 + sn(3, 1.4, i), x - w / 3, 0); } p.closePath(); paint(p, col, [-w, -h, w, h * .15]); F(-w * .42, -h * .66, w * .2, h * .14, 'rgba(255,255,255,.65)', -.6); };
const tent = (x, y, len, w, col, i) => taper([0, 1, 2, 3].map(k => [x + sn(2.4, k * 3, i + k * .7), y + len * k / 3]), w, 1.6, col, 2);
M.meduson = () => GR(0, -20 + sn(2, 4), 0, () => {
  glow(0, -30, 46, '#7fd0ff', .28); for (let i = 0; i < 5; i++) tent(-19 + i * 9.5, -20, 28 + (i % 2) * 7, 7, i % 2 ? '#ffb3d6' : '#8fc4ff', i);
  bell(31, 36, '#6fa8f5'); [[-18, -10], [-6, -7], [19, -10]].forEach(([x, y]) => F(x, y - 20 + 4, 2.4, 2.4, 'rgba(255,240,170,.8)')); GR(0, 0, 0, () => { eye(1, -17, 5, '#3a5ad0'); eye(16, -17, 5, '#3a5ad0'); mouth(9, -9, 3); blush(-7, -9); blush(23, -9, 3); });
}, 1, 1);
M.medusereine = () => GR(0, -34 + sn(1.7, 5), 0, () => {
  glow(0, -46, 74, '#b69aff', .32); for (let i = 0; i < 7; i++) tent(-30 + i * 10, -34, 54 + (i % 3) * 9, 8, ['#ffa8d2', '#8f9dff', '#b7e2ff'][i % 3], i);
  C.globalAlpha = .8; B([[-34, -38], [-42, -10 + sn(2, 4)], [-20, -18], [-6, 2 + sn(2, 4, 1)], [8, -16], [26, 0 + sn(2, 4, 2)], [40, -14], [34, -38]], '#d9b8ff'); C.globalAlpha = 1;
  GR(0, -32, 0, () => { bell(44, 46, '#7b7bea'); [[-28, -13], [-16, -8], [-30, -26], [30, -13], [28, -28]].forEach(([x, y], i) => F(x, y, 3, 3, i % 2 ? '#ffe99a' : '#b9f2ff')); eye(0, -17, 5.6, '#e05aa8', .3); eye(18, -17, 5.6, '#e05aa8', .3); mouth(10, -7, 3.6); });
  [[-20, -72, 7, 13], [0, -81, 9, 19], [20, -72, 7, 13]].forEach(([x, y, w, h], i) => gem(x, y, w, h, ['#ff9ed0', '#ffe07a', '#ff9ed0'][i], (i - 1) * .25)); glow(0, -88, 20, '#ffe99a', .45);
});
/* ===== Pierres ===== */
const rune = (x, y, s, col) => { C.save(); C.shadowColor = col; C.shadowBlur = 10; C.strokeStyle = col; C.lineWidth = 2.2; C.lineCap = 'round'; C.beginPath(); C.moveTo(x, y - s); C.lineTo(x, y + s); C.moveTo(x - s * .7, y - s * .3); C.lineTo(x, y + s * .3); C.lineTo(x + s * .7, y - s * .3); C.stroke(); C.restore(); };
M.caillobu = () => {
  const b = sn(1.8, 2.4), k = POSE.atk; Pg([[-22, -6], [-14, -13], [0, -11], [2, -2], [-20, 0]], '#7f7d92'); Pg([[4, -10], [18, -13], [25, -5], [22, 0], [4, 0]], '#7f7d92');
  Pg([[-46, -28 - b], [-38, -38 - b], [-29, -34 - b], [-28, -23 - b], [-40, -20 - b]], '#8c8aa0');
  Pg([[-28, -14], [-32, -40], [-18, -58], [8, -62], [28, -48], [31, -24], [22, -11]].map(([x, y]) => [x, y + b * .4]), '#a3a1b8'); Pg([[-32, -40], [-18, -58], [-4, -50], [-14, -34]].map(([x, y]) => [x, y + b * .4]), '#b9b7cc', 1.6);
  B([[-22, -55], [-4, -70], [22, -60], [30, -44], [12, -52], [-4, -46]].map(([x, y]) => [x, y + b * .4]), '#6fb84e'); taper([[2, -62], [0, -71], [6, -76]], 3.4, 2, '#4a8a34', 1.8); E(8, -78 + b * .4, 4.4, 4.4, '#ffd76a', 0, 1.8);
  glowEye(4, -36, 4.6, 5, '#6af0ff'); glowEye(20, -36, 4.6, 5, '#6af0ff'); mouth(13, -24, 3.6); rune(-16, -28, 6, '#6af0ff');
  Pg([[33, -26], [42, -36], [51, -28], [47, -17], [35, -16]].map(([x, y]) => [x + k * 16, y - b - k * 12]), '#8c8aa0');
};
M.megalithor = () => {
  const b = sn(1.4, 3), k = POSE.atk, g = '#6af0ff'; glow(0, -60, 78, g, .18);
  Pg([[-30, -3], [-32, -20], [-14, -25], [-4, -14], [-6, 0]], '#6d6b80'); Pg([[8, 0], [6, -14], [16, -25], [34, -20], [33, -3]], '#6d6b80');
  Pg([[-66, -46 - b], [-56, -66 - b], [-41, -61 - b], [-40, -38 - b], [-54, -30 - b]], '#7f7d92'); rune(-53, -49 - b, 7, g);
  Pg([[-26, -30], [-22, -46], [22, -46], [27, -30], [14, -23], [-14, -23]].map(([x, y]) => [x, y + b * .3]), '#7f7d92'); C.save(); C.shadowColor = g; C.shadowBlur = 14; line([[-18, -49 + b * .4], [18, -49 + b * .4]], 3, g); C.restore();
  Pg([[-38, -54], [-42, -82], [-22, -97], [22, -97], [42, -82], [37, -54], [12, -48], [-14, -48]].map(([x, y]) => [x, y + b * .6]), '#97959f'); Pg([[-42, -82], [-22, -97], [-6, -88], [-20, -72]].map(([x, y]) => [x, y + b * .6]), '#b3b1c0', 1.6); rune(0, -70 + b * .6, 11, g); [-24, 25].forEach(x => rune(x, -68 + b * .6, 5, g));
  B([[-42, -84], [-28, -104], [-8, -98], [-16, -90], [-30, -78]].map(([x, y]) => [x, y + b * .6]), '#5fa845');
  GR(4, -108 + b, headRot() * .7, () => { Pg([[-19, 6], [-22, -14], [-8, -27], [14, -26], [25, -11], [20, 8]], '#a9a7b8'); Pg([[-22, -14], [-8, -27], [2, -18], [-8, -8]], '#c3c1d2', 1.4); Pg([[-14, -23], [-19, -40], [-5, -28]], '#8c8aa0'); Pg([[8, -28], [22, -41], [20, -20]], '#8c8aa0'); Pg([[-4, -9], [24, -9], [20, 0], [0, 0]], '#33304a', 1.6); glowEye(5, -4.5, 4, 2.8, g); glowEye(17, -4.5, 4, 2.8, g); });
  Pg([[42, -40], [44, -62], [59, -67], [70, -48], [58, -32]].map(([x, y]) => [x + k * 18, y - b - k * 16]), '#8c8aa0'); rune(56 + k * 18, -50 - b - k * 16, 7, g);
};
/* ===== Lueurs ===== */
M.lucioline = () => GR(0, -26 + sn(3, 5), 0, () => {
  const w = sn(26, .35), a = .75 + sn(4, .25); C.globalAlpha = .7; E(-10, -40, 22, 8, '#d8f4ff', .9 + w, 1.6); E(2, -42, 22, 8, '#e8faff', 1.5 - w, 1.6); C.globalAlpha = 1;
  glow(-22, -14, 46 * a, '#ffe24a', .6); E(-21, -14, 18, 13, '#ffe25a', .35); [-28, -21, -14].forEach(x => line([[x + 3, -26 + (x + 28) * .3], [x - 1, -14], [x + 1, -3 + (x + 28) * .1]], 2, '#e0a02a'));
  taper([[2, -12], [-1, -4], [4, 2]], 3, 2, '#3a2e5a', 1.4); taper([[8, -13], [8, -4], [13, 1]], 3, 2, '#3a2e5a', 1.4); E(2, -21, 12, 11, '#5a4a8a'); cloud(9, -18, 7, 6, 6, '#fff0b8', 1.8);
  GR(17, -32, headRot(), () => { taper([[-3, -11], [-9, -22], [-17, -24 + sn(3, 2)]], 3, 1.6, '#3a2e5a', 1.4); taper([[6, -11], [9, -23], [17, -27 + sn(3, 2, 1)]], 3, 1.6, '#3a2e5a', 1.4); glow(-17, -24, 9, '#ffe24a', .8); glow(17, -27, 9, '#ffe24a', .8); F(-17, -24, 3, 3, '#fff3a0'); F(17, -27, 3, 3, '#fff3a0'); E(0, 0, 15, 13.5, '#6e5ca6'); eye(1, -1, 4.8, '#ffcf3a'); eye(11, -1, 4.4, '#ffcf3a'); mouth(8, 6, 2.4); });
});
M.lanternelle = () => GR(0, -30 + sn(2, 5), 0, () => {
  const f = sn(5, .13) + POSE.atk * .3; glow(0, -50, 88, '#ffd84a', .3);
  const W = (s, dk) => { C.save(); C.translate(0, -48); C.scale(s * (1 - f * .6), 1); const col = dk ? '#4a3f8f' : '#5d50ad'; B([[2, 8], [16, 34], [44, 44], [52, 20], [28, 2]], darken(col, .1)); B([[2, 0], [18, -44], [62, -56], [72, -24], [40, 6]], col); [[42, -26, 13], [33, 22, 8]].forEach(([x, y, r]) => { glow(x, y, r * 2.1, '#ffe24a', .55); E(x, y, r, r * 1.1, '#ffdf5a', 0, 2); F(x, y, r * .5, r * .58, '#fff6c0'); F(x, y, r * .2, r * .34, '#7a3a9a'); }); line([[6, -6], [30, -40], [60, -48]], 1.7, '#a99cf0'); C.restore(); };
  W(-1, 1); W(1, 0); taper([[2, -44], [-2, -22], [2, 2]], 17, 5, '#ffe25a'); [-34, -24, -14].forEach(y => line([[-6, y], [0, y + 2], [6, y]], 2, '#e0a02a')); cloud(2, -50, 14, 10, 8, '#fff0b8');
  GR(5, -66, headRot(), () => { [[-1, -4], [1, 6]].forEach(([s, x], i) => { taper([[x, -10], [x + s * 10, -26], [x + s * 24, -31 + sn(2, 2, i)]], 4, 1.6, '#3a2e5a', 1.6); for (let k = 0; k < 4; k++) line([[x + s * (9 + k * 4), -23 - k * 2.4], [x + s * (13 + k * 4), -16 - k * 3]], 1.5, '#ffdf5a'); }); E(0, 0, 15, 13, '#6e5ca6'); eye(-3, -1, 4.8, '#ffcf3a', .3); eye(9, -1, 4.8, '#ffcf3a', .3); mouth(4, 6, 2.8); });
});
/* ===== Brumes d'ombre ===== */
M.chagrume = () => {
  const b = sn(2.3, 1.2), col = '#6a5596'; for (let i = 0; i < 4; i++) { const u = (POSE.t * .4 + i * .25) % 1; F(-40 + sn(2, 5, i), -46 - u * 30, 8 * (1 - u) + 2, 7 * (1 - u) + 2, rgba('#a98fe0', .4 * (1 - u))); }
  taper([[-18, -14], [-38, -16], [-42, -36 + sn(2.4, 3)], [-30, -46]], 11, 5, col); cloud(-31, -47 + sn(2.4, 2), 8, 7, 7, '#a08ad6', 2);
  leg(-13, -13, 7, darken(col, .2), 0); leg(9, -13, 7, darken(col, .2), 3); B([[-24, -8], [-22, -30], [2, -36], [20, -28], [17, -8], [-4, -4]].map(([x, y]) => [x, y + b * .5]), col); cloud(13, -24 + b, 9, 8, 7, '#a08ad6', 2); leg(-6, -12, 7.5, col, 3, '#a08ad6'); leg(13, -12, 7.5, col, 0, '#a08ad6');
  GR(17, -42 + b * 1.4, headRot(), () => { Pg([[-15, -6], [-19, -29], [-2, -16]], col); Pg([[5, -16], [20, -30], [19, -6]], col); Pg([[-13, -10], [-15, -22], [-6, -15]], '#d59ae0', 0); Pg([[9, -15], [17, -23], [16, -10]], '#d59ae0', 0); E(1, 0, 20, 16.5, lighten(col, .07)); F(9, 7, 8, 5, '#a08ad6'); F(10, 3.6, 2.3, 1.7, '#2a1a40'); eye(-1, -1, 5.6, '#ffd84a'); eye(15, -1, 5.2, '#ffd84a'); mouth(10, 6.4, 2.6, 1); star(6, -10, 3.4, '#e9d4ff'); });
};
M.chabysse = () => {
  const b = sn(1.9, 1.4), col = '#3d3268', vi = '#b08aff';
  for (let k = 0; k < 2; k++) { const p = [[-32, -40], [-54, -36 - k * 14], [-62, -64 - k * 14 + sn(2, 5, k)], [-46, -86 - k * 8 + sn(2, 5, k)]]; taper(p, 11, 5, col); cloud(p[3][0], p[3][1], 10, 9, 8, '#8f74d6', 2); glow(p[3][0], p[3][1], 24, vi, .4); }
  leg(-26, -34, 9, darken(col, .25), 0); leg(20, -34, 9, darken(col, .25), 3);
  B([[-40, -28], [-36, -52], [-6, -54], [30, -58], [33, -34], [8, -24], [-20, -26]].map(([x, y]) => [x, y + b * .6]), col); [[-22, -42], [-8, -44], [6, -42]].forEach(([x, y]) => { C.save(); C.shadowColor = vi; C.shadowBlur = 8; moon(x, y + b, 5, .3, '#c9a8ff'); C.restore(); });
  leg(-18, -31, 10.5, col, 3, '#5d4e92'); leg(26, -32, 10.5, col, 0, '#5d4e92'); cloud(26, -51 + b, 14, 13, 9, '#8f74d6', 2.2);
  GR(36, -70 + b * 1.3, headRot(), () => { Pg([[-14, -6], [-20, -31], [-2, -16]], col); Pg([[3, -15], [14, -33], [17, -8]], col); B([[-19, 3], [-15, -16], [4, -19], [24, -4], [23, 10], [3, 15]], lighten(col, .08)); F(17, 6, 7.5, 5, '#8f74d6'); F(22, 1.6, 2.4, 1.9, '#1a1030'); taper([[-8, 8], [-16, 16], [-26, 15 + sn(2, 2)]], 6, 2, '#8f74d6', 1.8); glowEye(1, -3, 4.8, 3.6, '#ffd84a'); glowEye(14, -3, 4.2, 3.4, '#ffd84a'); mouth(18, 8, 3.8, 1); });
};
/* ===== Neiges ===== */
M.neigelou = () => {
  const b = sn(2.4, 1.2), col = '#dcebfb'; B([[-18, -22], [-34, -26], [-48, -44 + sn(4, 4)], [-34, -50 + sn(4, 4)], [-22, -36]], '#a9cdf2');
  leg(-14, -14, 7.5, '#a9c0e0', 0); leg(9, -14, 7.5, '#a9c0e0', 3); B([[-25, -9], [-23, -32], [2, -37], [20, -30], [18, -9], [-4, -5]].map(([x, y]) => [x, y + b * .5]), col); cloud(13, -25 + b, 12, 11, 8, '#ffffff', 2.2); leg(-7, -13, 8, col, 3, '#8fb8ea'); leg(13, -13, 8, col, 0, '#8fb8ea');
  GR(18, -45 + b * 1.4, headRot(), () => { Pg([[-14, -7], [-15, -28], [0, -16]], '#8fb8ea'); Pg([[5, -16], [19, -28], [18, -7]], '#8fb8ea'); B([[-22, 3], [-17, -17], [3, -20], [22, -12], [25, 4], [8, 16], [-14, 14]], col); F(2, -11, 12, 7, '#a9cdf2'); F(11, 6, 9, 6.5, '#fff'); F(15, 2, 3, 2.2, '#2a3a5a'); gem(3, -13, 3.6, 6, '#6fe0ff'); eye(-1, -1, 5.2, '#3a8ad8'); eye(15, -3, 4.8, '#3a8ad8'); mouth(13, 7.6, 3, 1); blush(-6, 6, 3.6, '#7ab8ff'); });
};
M.borealoup = () => {
  const b = sn(1.8, 1.5), col = '#c9dcf4'; const au = ['#6af0c0', '#6ac8ff', '#b48aff'];
  leg(-28, -40, 10, '#8fa8d0', 0); leg(22, -40, 10, '#8fa8d0', 3); glow(-6, -74, 76, '#6af0d0', .25);
  au.forEach((c, i) => { C.save(); C.shadowColor = c; C.shadowBlur = 14; C.globalAlpha = .88; taper([[-30, -50 + b], [-54, -56 - i * 8 + sn(2, 4, i)], [-66, -78 - i * 7 + sn(2, 7, i)], [-84 + i * 8, -86 - i * 10 + sn(2, 8, i + 1)]], 15, 2, c, 1.8, 5); C.restore(); });
  B([[-42, -34], [-38, -60], [-8, -62], [30, -68], [34, -40], [6, -30], [-22, -30]].map(([x, y]) => [x, y + b * .6]), col); [[-30, -60], [-18, -64], [-6, -64]].forEach(([x, y], i) => gem(x, y + b * .6, 5, 11 + i * 2, '#7fe4ff', -.35));
  leg(-20, -37, 12, col, 3, '#7fa8e4'); leg(28, -38, 12, col, 0, '#7fa8e4'); [[14, -76, 1.9], [10, -70, 2.35], [12, -60, 2.8], [16, -52, 3.3]].forEach(([x, y, a], i) => { C.save(); C.shadowColor = au[i % 3]; C.shadowBlur = 10; C.globalAlpha = .9; const q = -a + sn(2, .1, i); taper([[x + 12, y + 6], [x + 10 + Math.cos(q) * 20, y + Math.sin(q) * 20], [x + 8 + Math.cos(q + .3) * 42, y + Math.sin(q + .3) * 42]], 14, 2, au[i % 3], 1.8); C.restore(); }); cloud(27, -55 + b, 16, 16, 9, '#fff', 2.4);
  GR(38, -80 + b * 1.3, headRot(), () => { Pg([[-12, -7], [-17, -33], [1, -16]], '#7fa8e4'); Pg([[4, -15], [14, -34], [17, -9]], '#7fa8e4'); B([[-19, 5], [-15, -16], [4, -19], [18, -9], [33, 0], [31, 10], [8, 15], [-12, 14]], col); F(18, 8, 13, 5, '#fff'); F(-1, -11, 11, 6, '#a9c6ee'); F(31, 1.6, 3.4, 2.6, '#1f2c4a'); gem(4, -14, 4.6, 9, '#6fe0ff'); eye(6, -2, 4.8, '#3ad8d0', .8); mouth(24, 10, 4.4, 1); });
};
/* ===== Volcan ===== */
M.tatouille = () => {
  const b = sn(2.2, 1.1), col = '#e8b088', sh = '#8f4a44'; taper([[-24, -12], [-38, -8], [-50, -14 + sn(3, 3)]], 10, 2.5, sh); leg(-14, -11, 7, darken(col, .2), 0); leg(12, -11, 7, darken(col, .2), 3); F(0, -10, 24, 8, '#f8dcb8');
  GR(28, -21 + b, headRot(), () => { E(-7, -13, 5, 8, '#d08a70', -.4); B([[-14, 2], [-10, -14], [6, -14], [25, 1], [24, 8], [4, 12]], col); F(24, 3.4, 2.6, 2.2, '#4a2028'); Pg([[-12, -7], [-6, -16], [6, -14], [4, -5]], sh); eye(6, -2, 4.7, '#e0562a'); mouth(16, 7, 2.6); blush(4, 6, 3.4); });
  const p = [[-32, -12], [-28, -40], [-2, -50], [22, -36], [24, -12], [-4, -6]].map(([x, y]) => [x, y + b]); glow(-4, -30, 42, '#ff7a2a', .22); B(p, sh); [-19, -7, 5].forEach((x, i) => crack([[x + 1, -42 + Math.abs(i - 1) * 3 + b], [x - 3, -27 + b], [x + 1, -13 + b]])); leg(-8, -10, 8, col, 3); leg(14, -10, 8, col, 0);
};
M.tatoulave = () => {
  const b = sn(1.7, 1.5), col = '#c98a6a', sh = '#5d3440'; taper([[-38, -24], [-58, -16], [-74, -26 + sn(2.4, 4)]], 17, 6, sh); [[-54, -26], [-65, -30]].forEach(([x, y]) => Pg([[x - 5, y + 6], [x, y - 9], [x + 5, y + 5]], '#ff8a3a', 1.8)); E(-77, -29 + sn(2.4, 4), 9, 8, '#7a4650'); crack([[-82, -31], [-76, -28 + sn(2.4, 4)], [-71, -33]], '#ff9a35', 1.6);
  leg(-24, -20, 13, darken(col, .25), 0); leg(22, -20, 13, darken(col, .25), 3); F(0, -18, 34, 11, '#eac59a'); glow(-4, -52, 66, '#ff5a1a', .3);
  GR(42, -34 + b, headRot(), () => { E(-10, -17, 6, 10, '#a8604e', -.4); B([[-18, 4], [-14, -18], [8, -19], [34, -1], [34, 9], [6, 16]], col); Pg([[-17, -8], [-9, -22], [9, -21], [20, -8], [4, -6]], sh); crack([[-6, -16], [1, -11], [8, -15]], '#ff9a35', 1.5); taper([[26, -2], [32, -12], [31, -20]], 7, 2, '#f8e2ba', 1.8); eye(9, -1, 4.8, '#ff8a2a', .9); F(34, 4, 2.6, 2, '#3a1820'); mouth(23, 10, 4, 1); });
  B([[-46, -20], [-42, -58], [-6, -74], [32, -56], [36, -20], [-6, -12]].map(([x, y]) => [x, y + b]), sh); [[-32, -56, -.6], [-14, -69, -.25], [6, -70, .1], [24, -58, .5]].forEach(([x, y, r], i) => GR(x, y + b, r, () => { Pg([[-8, 5], [0, -17], [8, 5]], '#7a4650', 2.2); Pg([[-3.4, -5], [0, -17], [3.4, -5]], '#ffb04a', 0); void i; })); [-28, -11, 7, 23].forEach((x, i) => crack([[x + 1, -55 + (i % 3) * -4 + b], [x - 4, -38 + b], [x + 1, -21 + b]], '#ff8a2a', 3)); leg(-15, -18, 15, col, 3); leg(24, -18, 15, col, 0);
};
/* ===== Esprits ===== */
M.cerfaule = () => {
  const b = sn(1.6, 1.3), col = '#a8763f'; glow(20, -108, 60, '#c8f58a', .28); leg(-28, -44, 7, darken(col, .25), 0, '#3c2a20'); leg(18, -44, 7, darken(col, .25), 3, '#3c2a20'); leaf(-40, -58 + b, 20, 8, 2.5, '#6cc24a');
  B([[-44, -46], [-38, -66], [-6, -66], [26, -72], [34, -52], [8, -38], [-22, -40]].map(([x, y]) => [x, y + b * .5]), col); [[-28, -56], [-16, -60], [-22, -49], [-6, -56]].forEach(([x, y]) => F(x, y + b, 2.6, 2.2, '#ffeec4')); leg(-20, -42, 8.4, col, 3, '#4a3426'); leg(26, -44, 8.4, col, 0, '#4a3426');
  taper([[20, -60 + b], [31, -78 + b], [38, -92 + b]], 26, 16, col); [[14, -76], [18, -68], [24, -60], [28, -52]].forEach(([x, y], i) => leaf(x, y + b, 21, 8, 1.9 - i * .25 + sn(2, .07, i), i % 2 ? '#8fd45e' : '#58ad42'));
  GR(40, -98 + b * 1.2, headRot() * .8, () => { const an = (s, d) => { taper([[2, -8], [s * 10, -26], [s * 24, -38], [s * 25, -58]], 6.5, 2.4, d, 2); taper([[s * 12, -28], [s * 6, -42], [s * 10, -54]], 5, 2, d, 1.8); taper([[s * 23, -38], [s * 38, -42], [s * 44, -52]], 5, 2, d, 1.8); [[25, -58, -1.4], [10, -54, -1.8], [44, -52, -.9], [24, -42, -.4], [36, -43, 1]].forEach(([x, y, a], i) => leaf(s * x, y, 13, 6, a * s + (s < 0 ? Math.PI * .1 : 0) + sn(2, .12, i), i % 2 ? '#a4e06a' : '#5fb848')); }; an(-1, '#6a4a30'); E(-12, -3, 10, 4.6, col, .5); B([[-12, 5], [-9, -12], [6, -14], [25, 1], [24, 10], [4, 13]], lighten(col, .08)); F(19, 6, 6.5, 4.6, '#f4dfb8'); F(24, 3, 2.6, 2.2, '#2b1a14'); an(1, '#7d5838'); C.save(); C.shadowColor = '#d9ff8a'; C.shadowBlur = 10; leaf(2, -4, 8, 4, -1.5, '#e2ff9a'); C.restore(); eye(7, -2, 4.6, '#7ac52a', .3); mouth(17, 9, 2.8); });
};
M.corbatre = () => {
  const b = sn(1.8, 5), f = sn(3.4, .2) - POSE.atk * .45, col = '#352f45'; GR(0, -18 + b, 0, () => {
    glow(0, -60, 92, '#ff4a2a', .22); wing(8, -64, 84, -.85 + f, darken(col, .25), 8, -.16, '#ff7a3a'); for (let i = 0; i < 5; i++) leaf(-20, -34, 54, 11, 2.35 + i * .2 + sn(2, .05, i), i % 2 ? '#463e5a' : col);
    line([[2, -28], [6, -10], [16, -3]], 5, '#b86a3a'); line([[-8, -28], [-6, -10], [4, -3]], 5, '#b86a3a'); B([[-32, -30], [-20, -62], [12, -78], [32, -64], [22, -32], [-6, -20]], col); crack([[2, -58], [10, -50], [4, -42], [12, -34]], '#ff6a2a', 2.2); [0, 1, 2].forEach(i => leaf(22 - i * 7, -66 + i * 4, 20, 8, 1.2 + i * .22, '#544a6e')); wing(-6, -64, 94, -2.9 - f, col, 9, .16, '#ff8a4a');
    GR(28, -84, headRot(), () => { [-2.7, -2.3, -1.9, -1.5].forEach((a, i) => leaf(-4, -7, 31 - i * 4, 7, a + sn(3, .06, i), i % 2 ? '#ff6a3a' : '#544a6e')); E(0, 0, 18, 15.5, col); Pg([[10, -9], [38, 1], [35, 11], [10, 5]], '#c9793f', 2.4); if (POSE.atk > .3) Pg([[10, 6], [30, 16], [8, 14]], '#9a5a30', 2); glowEye(6, -3, 5, 3.8, '#ff5a2a'); Pg([[-3, -11], [2, -21], [8, -11]], '#ffb04a', 1.8); });
    for (let i = 0; i < 8; i++) { const u = (POSE.t * .4 + i / 8) % 1; F(-60 + i * 16 + sn(1.5, 8, i), -10 - u * 80, 2.2, 2.2, rgba(i % 2 ? '#ff8a3a' : '#8a8296', 1 - u)); }
  });
};
M.auberis = () => {
  const b = sn(1.5, 5), f = sn(2.4, .14) - POSE.atk * .3; GR(0, -16 + b, 0, () => {
    glow(0, -70, 104, '#ffd98a', .5); C.save(); C.translate(14, -112); C.rotate(POSE.t * .25); C.shadowColor = '#ffe08a'; C.shadowBlur = 16; for (let i = 0; i < 12; i++) { C.rotate(TAU / 12); Pg([[-3, -31], [0, -44 - (i % 2) * 8], [3, -31]], '#ffd76a', 0); } C.beginPath(); C.arc(0, 0, 29, 0, TAU); C.lineWidth = 4; C.strokeStyle = '#ffe9a8'; C.stroke(); C.restore();
    wing(4, -52, 82, -1.1 + f, '#ffc9a0', 8, -.15, '#ff9ab0'); for (let i = 0; i < 6; i++) { const a = 2.5 + i * .17; taper([[-22, -34], [-22 + Math.cos(a) * 34, -34 + Math.sin(a) * 34 + sn(2, 3, i)], [-22 + Math.cos(a - .3) * 74, -34 + Math.sin(a - .3) * 74 + sn(2, 6, i)]], 10, 3, ['#ffb0a8', '#ffd98a', '#c9b4ff'][i % 3], 1.8); E(-22 + Math.cos(a - .3) * 74, -34 + Math.sin(a - .3) * 74 + sn(2, 6, i), 5, 5, '#fff3c0', 0, 1.6); }
    B([[-36, -32], [-22, -54], [10, -58], [32, -46], [24, -24], [-8, -16]], '#fff6e6'); taper([[20, -40], [36, -58], [20, -80], [24, -104]], 25, 12, '#fff6e6'); wing(-6, -52, 96, -2.75 - f, '#fff0d8', 9, .15, '#ffc07a'); [[4, -34], [14, -40], [12, -28]].forEach(([x, y]) => star(x, y, 4, '#ffd76a'));
    GR(26, -112, headRot(), () => { [-2.6, -2.15, -1.7].forEach((a, i) => { taper([[-4, -8], [-4 + Math.cos(a) * 16, -8 + Math.sin(a) * 18], [-4 + Math.cos(a) * 31, -8 + Math.sin(a) * 26 + sn(2, 2, i)]], 5, 2, '#ffc46a', 1.6); F(-4 + Math.cos(a) * 31, -8 + Math.sin(a) * 26 + sn(2, 2, i), 3.6, 3.6, '#ff9ab0'); }); E(0, 0, 15.5, 13, '#fffaf0'); Pg([[10, -5], [31, 3], [10, 8]], '#ffb04a', 2.2); F(6, -9, 6, 3, '#ffd76a', .2); eye(5, -1, 4.8, '#e88a3a', .2); });
  });
};

/* ---------------- Rendu ---------------- */
const monBuf = document.createElement('canvas'), monCtx = monBuf.getContext('2d'), goldBuf = document.createElement('canvas');
/* size = pixels pour 100 unités. o : flip, t, atk, hurt, walk, sil, alpha, sx, sy, rot */
function renderMon(ctx, sp, x, y, size, o = {}) {
  const sc = size / 100, bw = Math.ceil(310 * sc), bh = Math.ceil(270 * sc), by = bh * .83;
  if (monBuf.width < bw || monBuf.height < bh) { monBuf.width = Math.max(bw, monBuf.width); monBuf.height = Math.max(bh, monBuf.height); }
  const prev = C; C = monCtx; C.setTransform(1, 0, 0, 1, 0, 0); C.globalAlpha = 1; C.globalCompositeOperation = 'source-over'; C.shadowBlur = 0; C.clearRect(0, 0, bw + 2, bh + 2);
  POSE.t = o.t || 0; POSE.atk = Math.max(0, Math.min(1, o.atk || 0)); POSE.hurt = o.hurt || 0; POSE.walk = o.walk || 0;
  C.save(); C.translate(bw / 2, by); C.rotate(o.rot || 0); C.scale(sc * (o.flip ? -1 : 1) * (o.sx == null ? 1 : o.sx), sc * (o.sy == null ? 1 : o.sy)); M[sp](); C.restore();
  if (o.gold) { goldBuf.width = bw; goldBuf.height = bh; goldBuf.getContext('2d').drawImage(monBuf, 0, 0, bw, bh, 0, 0, bw, bh); C.save(); C.setTransform(1, 0, 0, 1, 0, 0); C.globalCompositeOperation = 'color'; C.fillStyle = 'rgba(255,186,40,.8)'; C.fillRect(0, 0, bw, bh); C.globalCompositeOperation = 'destination-in'; C.drawImage(goldBuf, 0, 0); C.restore(); }
  if (o.sil) { C.save(); C.globalCompositeOperation = 'source-atop'; C.fillStyle = o.sil; C.fillRect(0, 0, bw, bh); C.restore(); }
  C = prev; ctx.save(); ctx.globalAlpha = o.alpha == null ? 1 : o.alpha; ctx.drawImage(monBuf, 0, 0, bw, bh, x - bw / 2, y - by, bw, bh); ctx.restore();
}
/* Portrait cadré automatiquement (menus, bestiaire) */
const boundsCache = {};
function monBounds(sp) {
  if (boundsCache[sp]) return boundsCache[sp];
  const c = document.createElement('canvas'); c.width = 290; c.height = 240; const g = c.getContext('2d', { willReadFrequently: true }); renderMon(g, sp, 145, 206, 100, { t: .5 });
  const d = g.getImageData(0, 0, 290, 240).data; let a = 290, b = 240, e = 0, f = 0; for (let y = 0; y < 240; y += 2) for (let x = 0; x < 290; x += 2) if (d[(y * 290 + x) * 4 + 3] > 150) { a = Math.min(a, x); b = Math.min(b, y); e = Math.max(e, x); f = Math.max(f, y); }
  return boundsCache[sp] = { x: (a + e) / 2 - 145, y: (b + f) / 2 - 206, w: e - a, h: f - b };
}
function monPortrait(sp, s = 96, o = {}) {
  const cv = document.createElement('canvas'), d = Math.min(2, window.devicePixelRatio || 1); cv.width = cv.height = s * d; cv.style.width = cv.style.height = s + 'px';
  const b = monBounds(sp), k = s * d * .92 / Math.max(b.w, b.h); renderMon(cv.getContext('2d'), sp, s * d / 2 - b.x * k, s * d / 2 - b.y * k, k * 100, { t: .5, ...o }); return cv;
}
/* Petite version pixelisée pour le monde (images mises en cache) */
const miniCache = {};
function miniMon(sp, frame, flip, gold) {
  const k = sp + frame + flip + !!gold; if (miniCache[k]) return miniCache[k];
  const c = document.createElement('canvas'); c.width = 48; c.height = 42; const b = monBounds(sp), big = Math.max(b.w, b.h), px = Math.min(27, 15 + big * .1) ;
  renderMon(c.getContext('2d'), sp, 24, 38, px / big * 100, { t: .5 + frame * .175, walk: 1, flip, gold }); return miniCache[k] = crisp(c);
}
/* Version géante pour les Esprits rencontrés dans le monde */
function bigMon(sp, frame) { const k = 'G' + sp + frame; if (miniCache[k]) return miniCache[k]; const c = document.createElement('canvas'); c.width = 84; c.height = 72; const b = monBounds(sp); renderMon(c.getContext('2d'), sp, 42, 64, 50 / Math.max(b.w, b.h) * 100, { t: .5 + frame * .3 }); return miniCache[k] = crisp(c); }
/* Bords nets, couleurs franches et contour sombre : rendu pixel art */
function crisp(c) {
  const g = c.getContext('2d'), W = c.width, H = c.height, im = g.getImageData(0, 0, W, H), d = im.data, on = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) { const a = d[i * 4 + 3]; if (a > 120) { on[i] = 1; for (let k = 0; k < 3; k++) { const v = (d[i * 4 + k] - 128) * 1.16 + 138; d[i * 4 + k] = Math.max(0, Math.min(255, Math.round(v / 12) * 12)); } d[i * 4 + 3] = 255; } else d[i * 4 + 3] = 0; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (on[i]) continue; if ((x && on[i - 1]) || (x < W - 1 && on[i + 1]) || (y && on[i - W]) || (y < H - 1 && on[i + W])) { d[i * 4] = 38; d[i * 4 + 1] = 24; d[i * 4 + 2] = 48; d[i * 4 + 3] = 255; } }
  g.putImageData(im, 0, 0); return c;
}
