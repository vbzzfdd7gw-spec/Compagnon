/* Familiers — décor : palettes régionales, tuiles pixel art, arbres, bâtiments, personnages, portraits */
'use strict';
const TS = 16;
function hash(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function px(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
function disc(c, cx, cy, rx, ry, col) { c.fillStyle = col; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) { const d = (y + .5 - cy) / ry; if (Math.abs(d) > 1) continue; const w = Math.round(rx * Math.sqrt(1 - d * d)); if (w > 0) c.fillRect(Math.round(cx - w), y, w * 2, 1); } }
const tileCache = {};
function cached(key, w, h, fn) { if (tileCache[key]) return tileCache[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return tileCache[key] = c; }

const THEMES = {
  prairie: { g: '#7cc45a', gd: '#66ae49', gl: '#9bd975', p: '#ecd5a0', pd: '#d6b980', pl: '#f7e7bf', t: ['#2c6e35', '#4a9a40', '#6dbb50', '#a6e678'], w: ['#4a9fe0', '#3987c8', '#a9dcff'], shore: '#d3b57e', amb: null, sky: ['#5cb4f2', '#bfe8ff', '#fff6dc'], far: ['#a5cfe6', '#86c0a4', '#4d9a5a'], floor: ['#a3df78', '#5aa646'], part: 'pollen' },
  foret: { g: '#4f9358', gd: '#3f7d4b', gl: '#6db06c', p: '#b59d78', pd: '#98805f', pl: '#cbb691', t: ['#1d5140', '#2f7a52', '#469a62', '#86cf84'], w: ['#3a8a94', '#2d747f', '#96d8d4'], shore: '#8f8562', amb: ['#142a4a', .36], sky: ['#1f4a4a', '#4a8a6a', '#b6d89a'], far: ['#3f7a6a', '#2f6454', '#1f4a40'], floor: ['#5fa05f', '#2f6a48'], part: 'spore' },
  plage: { g: '#f0dcaa', gd: '#dcc48c', gl: '#fbeecb', p: '#d9b98a', pd: '#c2a070', pl: '#eed4a8', t: ['#4a8a5a', '#74b060', '#a3cf70', '#dcefa0'], w: ['#35b0d0', '#2797bd', '#c4f6fa'], shore: '#fff6d8', amb: null, sky: ['#3fa8e8', '#a6e6f6', '#fff2d0'], far: ['#8fcdea', '#46b4d2', '#2f9cc4'], floor: ['#fbe9bd', '#dcbc84'], part: 'ecume' },
  volcan: { g: '#6b5560', gd: '#5a4652', gl: '#806873', p: '#9a7f76', pd: '#836a64', pl: '#b3968a', t: ['#3a2a3a', '#7a3f3c', '#b85c3c', '#ffab55'], w: ['#ff7a2a', '#e2502a', '#ffe07a'], shore: '#3a2a30', amb: ['#2a1030', .22], sky: ['#3a1f3f', '#a8443a', '#ffb45a'], far: ['#6a3048', '#4f2640', '#371c34'], floor: ['#8a6a68', '#4a3540'], part: 'braise' },
  neige: { g: '#e6f0fb', gd: '#cbdcf0', gl: '#ffffff', p: '#c2d2e6', pd: '#a9bdd8', pl: '#d9e6f4', t: ['#6f94c4', '#94b8de', '#bcd8f0', '#ffffff'], w: ['#6ab4e6', '#559fd6', '#dcf5ff'], shore: '#f8fcff', amb: ['#2a3f7a', .1], sky: ['#6f9ade', '#c0daf6', '#fff0f0'], far: ['#b9cdec', '#96b1de', '#7492c4'], floor: ['#f8fcff', '#b9d0ec'], part: 'neige' },
  nuit: { g: '#4b5f86', gd: '#3e5076', gl: '#6379a2', p: '#8a86a6', pd: '#736f92', pl: '#a39fbe', t: ['#26335c', '#3d5388', '#5a75ae', '#a9c4ee'], w: ['#2b4a8a', '#223d78', '#8ab4f0'], shore: '#5a6080', amb: ['#0c0c34', .46], sky: ['#141436', '#38356e', '#7a5a92'], far: ['#34376e', '#262a58', '#1a1d44'], floor: ['#5a6c96', '#2f3d66'], part: 'etoile' },
  aube: { g: '#8fcf8a', gd: '#74b878', gl: '#b8e8a0', p: '#f0d2b8', pd: '#d8b49e', pl: '#ffe8d2', t: ['#3a6a5a', '#5a9a68', '#86c07a', '#ffd8a0'], w: ['#6aa8e8', '#5590d8', '#ffe6d2'], shore: '#e8c8a8', amb: null, sky: ['#7a8ae0', '#ffb0a0', '#fff0c0'], far: ['#c79ac8', '#a585b8', '#6a8a98'], floor: ['#b4e09a', '#6aa878'], part: 'pollen' },
  dedans: { g: '#caa27a', gd: '#b58c66', gl: '#dcb98f', p: '#d95f5a', pd: '#b84a4a', pl: '#f0a070', t: ['#333', '#444', '#555', '#666'], w: ['#4a9fe0', '#3987c8', '#a9dcff'], shore: '#caa27a', amb: null, sky: ['#3a2a4a', '#6a4a6a', '#a87a7a'], far: ['#5a3f5a', '#4a3450', '#3a2a44'], floor: ['#caa27a', '#8a6048'], part: 'pollen' },
};
const isGround = t => '.,fTrsLk'.includes(t);

function groundTile(c, X, Y, x, y, G, th) {
  px(c, X, Y, 16, 16, G.g);
  for (let i = 0; i < 7; i++) { const a = X + Math.floor(hash(x, y, i) * 14), b = Y + Math.floor(hash(x, y, i + 20) * 13);
    if (th === 'plage') px(c, a, b, i % 3 ? 2 : 3, 1, i % 2 ? G.gd : G.gl);
    else if (th === 'neige') { px(c, a, b, 3, 1, i % 2 ? G.gd : G.gl); if (i === 2) px(c, a + 1, b + 1, 3, 1, G.gd); }
    else if (th === 'volcan') { px(c, a, b, 2, 1, i % 2 ? G.gd : G.gl); if (i === 3 && hash(x, y, 77) < .12) { px(c, a, b, 4, 1, '#ff8a3a'); px(c, a + 3, b + 1, 2, 1, '#e2502a'); } }
    else if (i < 4) { px(c, a, b, 1, 2, G.gd); px(c, a + 2, b, 1, 2, G.gd); px(c, a + 1, b + 1, 1, 2, G.gd); } else px(c, a, b, 1, 1, G.gl); }
  if (hash(x >> 2, y >> 2, 9) < .35) { c.fillStyle = rgba(G.gd, .22); c.fillRect(X, Y, 16, 16); }
}
function pathTile(c, X, Y, x, y, G, tile) {
  px(c, X, Y, 16, 16, G.p);
  for (let i = 0; i < 6; i++) { const a = X + Math.floor(hash(x, y, i + 40) * 13), b = Y + Math.floor(hash(x, y, i + 60) * 14); px(c, a, b, i % 3 ? 2 : 3, 1, i % 2 ? G.pd : G.pl); if (i === 0) px(c, a, b + 1, 2, 1, G.pd); }
  const g = (dx, dy) => isGround(tile(x + dx, y + dy)), N = g(0, -1), Q = g(0, 1), W = g(-1, 0), E_ = g(1, 0);
  for (let i = 0; i < 16; i++) { const h = 1 + Math.floor(hash(x * 16 + i, y * 16, 7) * 2.6), k = 1 + Math.floor(hash(x * 16, y * 16 + i, 8) * 2.6);
    if (N) { px(c, X + i, Y, 1, h, G.g); px(c, X + i, Y + h, 1, 1, G.pd); } if (Q) { px(c, X + i, Y + 16 - h, 1, h, G.g); px(c, X + i, Y + 15 - h, 1, 1, G.pl); } if (W) { px(c, X, Y + i, k, 1, G.g); px(c, X + k, Y + i, 1, 1, G.pd); } if (E_) { px(c, X + 16 - k, Y + i, k, 1, G.g); px(c, X + 15 - k, Y + i, 1, 1, G.pl); } }
  [[N && W, 0, 0], [N && E_, 12, 0], [Q && W, 0, 12], [Q && E_, 12, 12]].forEach(([ok, a, b]) => { if (ok) disc(c, X + a + (a ? 4 : 0), Y + b + (b ? 4 : 0), 5, 5, G.g); });
}
function plankTile(c, X, Y, x, y) { px(c, X, Y, 16, 16, '#5a3a28'); for (let i = 0; i < 4; i++) { const col = ['#b98352', '#a9744a', '#c08d5c', '#ae7a4c'][(i + y + x) % 4]; px(c, X, Y + i * 4, 16, 3, col); px(c, X, Y + i * 4, 16, 1, '#d2a272'); px(c, X + 2 + (i * 5 + x * 3) % 12, Y + i * 4 + 1, 1, 1, '#5a3a28'); } }
function cliffTile(c, X, Y, x, y, tile, G) {
  const face = tile(x, y + 1) !== 'k'; px(c, X, Y, 16, 16, '#7a5f64'); for (let i = 0; i < 5; i++) px(c, X + Math.floor(hash(x, y, i + 5) * 13), Y + Math.floor(hash(x, y, i + 15) * 13), 3, 1, i % 2 ? '#8f7274' : '#66504f');
  if (tile(x, y - 1) !== 'k') { px(c, X, Y, 16, 2, '#a88a86'); px(c, X, Y + 2, 16, 1, '#8f7274'); }
  if (face) { px(c, X, Y + 5, 16, 11, '#4f3a44'); px(c, X, Y + 5, 16, 1, '#2f2230'); for (let i = 0; i < 4; i++) { const a = X + i * 4, h = 7 + Math.floor(hash(x * 4 + i, y, 3) * 4); px(c, a, Y + 6, 3, h, i % 2 ? '#5f4852' : '#6b525a'); px(c, a, Y + 6, 1, h - 1, '#7d626a'); } px(c, X, Y + 15, 16, 1, '#2a1e2a'); }
  if (tile(x - 1, y) !== 'k') px(c, X, Y, 1, 16, '#3a2a36'); if (tile(x + 1, y) !== 'k') px(c, X + 15, Y, 1, 16, '#3a2a36');
}
/* Eau (ou lave) : 8 images × masque de rives, mises en cache */
function waterTile(ctx, X, Y, x, y, tile, T, G, th) {
  const w = (dx, dy) => { const t = tile(x + dx, y + dy); return t === '~' || t === 'P'; }, m = (w(0, -1) ? 0 : 1) | (w(0, 1) ? 0 : 2) | (w(-1, 0) ? 0 : 4) | (w(1, 0) ? 0 : 8), v = (x * 7 + y * 13) % 4, f = Math.floor(T * (th === 'volcan' ? 3 : 5)) % 8;
  ctx.drawImage(cached(`w${th}${m}_${v}_${f}`, 16, 16, c => {
    px(c, 0, 0, 16, 16, G.w[0]); for (let i = 0; i < 3; i++) px(c, Math.floor(hash(v, i, 80) * 11), Math.floor(hash(v, i, 90) * 13), 5, 2, G.w[1]);
    for (let i = 0; i < 2; i++) { const a = (Math.floor(hash(v, i, 120) * 16) + f * 2 + i * 7) % 20 - 4, b = 3 + i * 7 + Math.round(Math.sin(f / 8 * 6.28 + i + v)); [0, 1, 1, 0].forEach((d, k) => px(c, a + k, b - d, 1, 1, G.w[2])); }
    if (th === 'volcan') { const r = 1 + (f % 4) * .7; disc(c, 4 + v * 3, 9, r, r, G.w[2]); }
    const k = f % 4 < 2 ? 1 : 0; if (m & 1) { px(c, 0, 0, 16, 3, G.shore); px(c, 0, 3, 16, 1 + k, G.w[2]); } if (m & 2) { px(c, 0, 14, 16, 2, G.shore); px(c, 0, 13 - k, 16, 1 + k, G.w[2]); } if (m & 4) { px(c, 0, 0, 2, 16, G.shore); px(c, 2, 0, 1 + k, 16, G.w[2]); } if (m & 8) { px(c, 14, 0, 2, 16, G.shore); px(c, 13 - k, 0, 1 + k, 16, G.w[2]); }
  }), X, Y);
}
/* Hautes herbes : 4 images de balancement × 3 variantes */
function blades(c, ox, by, n, h, sway, G, v) { for (let i = 0; i < n; i++) { const bx = ox + i * 2 + (i % 2), hh = h - Math.floor(hash(i, v, 5) * 3), lean = (i % 3) - 1; for (let j = 0; j < hh; j++) { const o = Math.round(lean * j / 4) + (j > hh - 4 ? sway : 0), col = j >= hh - 2 ? G.t[3] : j > hh * .5 ? G.t[2] : j > 1 ? G.t[1] : G.t[0]; px(c, bx + o, by - j, j < hh * .6 ? 2 : 1, 1, col); } } }
function tallTile(ctx, X, Y, x, y, T, G, th, front) {
  const v = Math.floor(hash(x, y, 33) * 5), s = Math.round(Math.sin(T * 2.2 + x * .7 + y * .5) * 1.4);
  ctx.drawImage(cached(`h${th}${v}_${s}_${front ? 1 : 0}`, 24, 28, c => {
    if (!front) { px(c, 4, 10, 16, 16, mix(G.t[1], G.g, .35)); for (let i = 0; i < 12; i++) px(c, 4 + Math.floor(hash(v, i, 3) * 14), 10 + Math.floor(hash(v, i, 4) * 15), 2, 1, i % 2 ? G.t[1] : mix(G.t[2], G.g, .4)); }
    const tuft = (bx, by, h, k) => { for (let i = 0; i < 5; i++) { const len = h - Math.abs(i - 2) * 1.6 - (hash(k, i, v) * 2 | 0), dir = (i - 2) * .32; for (let j = 0; j < len; j++) { const u = j / len, q = Math.round(bx + (i - 2) * 1.5 + dir * j * .6 + (u > .55 ? s : 0)); px(c, q, by - j, u < .55 ? 2 : 1, 1, u > .78 ? G.t[3] : u > .42 ? G.t[2] : u > .12 ? G.t[1] : G.t[0]); } } };
    const L = [[7, 15, 8], [16, 16, 9], [11, 20, 10], [19, 21, 8], [5, 24, 10], [14, 25, 10]]; L.forEach(([a, b, h], i) => { if (!front || i > 2) tuft(a + Math.round(hash(v, i, 61) * 3 - 1.5), b + Math.round(hash(v, i, 62) * 2 - 1), h, i); }); if (v === 2 && !front) { px(c, 12, 12, 2, 2, G.t[3]); }
  }), X - 4, Y - 10);
}
const FLC = ['#f0524a', '#f6d23a', '#ffffff', '#f48cc8', '#9a7bf0'];
function flowerTile(ctx, X, Y, x, y, T, G, th) {
  const v = Math.floor(hash(x, y, 44) * 4), f = Math.floor(T * 1.8 + x) % 2;
  ctx.drawImage(cached(`f${th}${v}${f}`, 16, 16, c => [[3, 4], [10, 2], [6, 10], [12, 11]].forEach(([a, b], i) => { const col = FLC[Math.floor(hash(v, i, 400) * 5)], q = b + ((f + i) % 2);
    if (th === 'plage') { if (i % 2) { disc(c, a + 1, q + 1, 2, 2, ['#ffb0a0', '#fff0e0', '#f0a0c0', '#e0c0ff'][v]); px(c, a, q, 1, 3, '#d98a80'); } else { px(c, a, b, 1, 3, '#ff9a5a'); px(c, a - 1, b + 1, 3, 1, '#ff9a5a'); } }
    else if (th === 'neige') { px(c, a, q - 1, 1, 4, '#8fd0ff'); px(c, a - 1, q, 3, 2, '#c9ecff'); px(c, a, q, 1, 1, '#fff'); }
    else if (th === 'volcan') { px(c, a, b + 1, 1, 3, '#3a2a3a'); px(c, a - 1, q, 3, 2, '#ff8a3a'); px(c, a, q - 1, 1, 2, '#ffe07a'); }
    else if (th === 'foret') { px(c, a, b + 2, 1, 2, '#e8dcc0'); px(c, a - 1, b, 3, 2, ['#5ad0c0', '#c07ae0', '#f0a05a', '#5ab0f0'][(v + i) % 4]); px(c, a - 1, b, 1, 1, f ? '#fff' : '#e0ffff'); }
    else { px(c, a, q + 2, 1, 3, '#3f8a32'); px(c, a - 1, q, 3, 1, col); px(c, a, q - 1, 1, 3, col); px(c, a, q, 1, 1, i % 2 ? '#f4a83a' : '#fff0a0'); } })), X, Y);
}
/* Arbres hauts : 26×34, triés en profondeur avec les personnages */
function treeSprite(th, v) {
  return cached(`T${th}${v}`, 28, 36, c => {
    const X = 14, B_ = 34; disc(c, X, B_ - 1, 10, 3, 'rgba(15,25,35,.28)');
    const trunk = (a, b, l) => { px(c, X - 3, B_ - 10, 6, 10, a); px(c, X - 2, B_ - 10, 4, 9, b); px(c, X - 2, B_ - 10, 1, 9, l); };
    const leafy = (o, a, b, l, h) => { [[0, 14, 12, 11], [-5, 18, 7, 7], [5, 18, 7, 7]].forEach(([x, y, rx, ry]) => disc(c, X + x, y, rx + 1, ry + 1, o)); [[0, 14, 12, 11], [-5, 18, 7, 7], [5, 18, 7, 7]].forEach(([x, y, rx, ry]) => disc(c, X + x, y, rx, ry, a)); disc(c, X - 2, 12, 9, 8, b); disc(c, X + 5, 17, 4, 3, b); disc(c, X - 4, 9, 5, 4, l); px(c, X - 6, 7, 2, 1, h); px(c, X - 3, 6, 2, 1, h); for (let i = 0; i < 9; i++) px(c, X - 9 + Math.floor(hash(i, v, 2) * 18), 7 + Math.floor(hash(i, v, 3) * 15), 2, 1, i % 2 ? a : l); };
    const pine = (o, a, b, l, snow) => { trunk('#33222a', '#6a4a3a', '#8a6248'); [[5, 6], [12, 9], [19, 12]].forEach(([y, w]) => { for (let k = 0; k < 10; k++) { const q = Math.round(w * (k + 1) / 10); px(c, X - q - 1, y + k - 3, q * 2 + 2, 1, o); } }); [[5, 6], [12, 9], [19, 12]].forEach(([y, w]) => { for (let k = 0; k < 9; k++) { const q = Math.max(1, Math.round(w * (k + 1) / 10)); px(c, X - q, y + k - 3, q * 2, 1, a); px(c, X - q, y + k - 3, q, 1, b); if (snow && k > 5) px(c, X - q, y + k - 4, q * 2 - (k % 2) * 3, 1, k > 6 ? snow : '#fff'); } px(c, X - 2, y - 1, 2, 2, l); }); if (snow) px(c, X - 1, 1, 2, 3, '#fff'); };
    if (th === 'plage') { for (let i = 0; i < 20; i++) { const a = X - 3 + Math.round(Math.sin(i / 20 * 1.6) * 4); px(c, a - 1, B_ - i - 1, 5, 1, '#5a3a28'); px(c, a, B_ - i - 1, 3, 1, i % 4 === 0 ? '#8a6040' : '#b98a5a'); } const hx = X + 1, hy = 13; [[-1, .1, 12], [1, .1, 12], [-1, .75, 11], [1, .75, 11], [-.5, -.85, 11], [.5, -.85, 11]].forEach(([dx, dy, l], j) => { for (let i = 0; i < l; i++) { const a = Math.round(hx + dx * i), b = Math.round(hy + dy * i * .65 + i * i * .045); px(c, a - 1, b - 1, 3, 4, '#1f5a3a'); } for (let i = 0; i < l; i++) { const a = Math.round(hx + dx * i), b = Math.round(hy + dy * i * .65 + i * i * .045); px(c, a, b, 2, 2, j % 2 ? '#4aa84e' : '#3a9444'); px(c, a, b, 1, 1, '#8fdc6a'); } }); disc(c, hx - 1, hy + 3, 2, 2, '#7a4a2a'); disc(c, hx + 3, hy + 3, 2, 2, '#8a5a34'); }
    else if (th === 'volcan') { trunk('#1f1620', '#3f2f3a', '#5a4450'); [[-1, 24], [1, 21], [-1, 16], [1, 13]].forEach(([d, y], i) => { for (let k = 0; k < 9 - i; k++) { px(c, X + d * k - 1, y - k, 3, 2, '#1f1620'); px(c, X + d * k, y - k, 1, 1, '#5a4450'); } if (v % 2) disc(c, X + d * (9 - i), y - 9 + i, 2, 2, i % 2 ? '#ff8a3a' : '#e2502a'); }); px(c, X - 1, 8, 3, 18, '#2f222c'); }
    else if (th === 'neige') pine('#1f3f5a', '#3f7a8a', '#5596a0', '#8fc4c4', '#dcebfa');
    else if (th === 'nuit' && v < 9) { v % 2 ? pine('#121838', '#26386a', '#34508a', '#5a7ab8') : (trunk('#181428', '#3a3050', '#54466e'), leafy('#121838', '#24386a', '#32508a', '#4c70aa', '#8ab0e8')); }
    else if (th === 'foret') { if (v % 3 === 0) pine('#123526', '#24654a', '#358258', '#5cae74'); else { trunk('#2a1c1c', '#5f4232', '#7f5c44'); leafy('#123526', '#27694a', '#37885a', '#55a86c', '#9ad890'); if (v === 1) [[4, 27], [22, 29]].forEach(([a, b]) => { px(c, a, b, 1, 3, '#e8dcc0'); px(c, a - 1, b - 1, 3, 1, '#c07ae0'); }); } }
    else { if (v === 3) pine('#174226', '#2c7a46', '#43985a', '#74c47c'); else { trunk('#3a2418', '#7a5234', '#9d6f48'); leafy('#1c5229', '#348c3f', '#4cab4b', '#7ccc5e', '#c2ee94'); if (v === 1) [[7, 14], [19, 12], [14, 20], [10, 9]].forEach(([a, b]) => { px(c, a, b, 2, 2, '#ff6a5a'); px(c, a, b, 1, 1, '#ffc0b0'); }); } }
  });
}
function rockSprite(th) { const p = th === 'neige' ? ['#4a5f86', '#8fa9cf', '#c2d6ee', '#fff'] : th === 'volcan' ? ['#221722', '#4f3e4a', '#6f5863', '#ff8a3a'] : th === 'plage' ? ['#5a4a44', '#a89080', '#cbb5a2', '#efe0cf'] : ['#33384a', '#878da0', '#b2b8c8', '#e4e8f0']; return cached('r' + th, 18, 18, c => { disc(c, 9, 15, 8, 2.5, 'rgba(15,25,35,.28)'); disc(c, 9, 10, 8, 7, p[0]); disc(c, 9, 10, 7, 6, p[1]); disc(c, 8, 8.5, 5, 4, p[2]); px(c, 5, 6, 3, 1, p[3]); px(c, 10, 12, 4, 1, p[0]); if (th === 'prairie' || th === 'foret') { px(c, 3, 5, 6, 2, '#5fae4a'); px(c, 4, 4, 4, 1, '#8fd46a'); } }); }
function lampSprite(on = 1) { return cached('L' + on, 16, 34, c => { disc(c, 8, 32, 5, 1.6, 'rgba(15,25,35,.3)'); px(c, 6, 12, 4, 20, '#241c34'); px(c, 7, 13, 2, 18, '#5a4f78'); px(c, 5, 29, 6, 3, '#241c34'); px(c, 3, 3, 10, 10, '#241c34'); px(c, 4, 4, 8, 8, on ? '#ffd76a' : '#4a4560'); px(c, 6, 5, 4, 6, on ? '#fff6c8' : '#5f5a78'); px(c, 5, 1, 6, 2, '#241c34'); px(c, 7, 0, 2, 1, '#241c34'); }); }
function fenceTile(c, X, Y, l, r) { px(c, X + 5, Y + 3, 6, 12, '#4a3022'); px(c, X + 6, Y + 4, 4, 10, '#c9935e'); px(c, X + 6, Y + 4, 1, 10, '#e6b884'); [7, 11].forEach(y => { const a = l ? 0 : 6, b = r ? 16 : 10; px(c, X + a, Y + y - 1, b - a, 3, '#4a3022'); px(c, X + a, Y + y, b - a, 1, '#d9a873'); }); }
function signTile(c, X, Y) { px(c, X + 7, Y + 9, 3, 6, '#4a2e1a'); px(c, X + 1, Y + 1, 14, 9, '#3a2414'); px(c, X + 2, Y + 2, 12, 7, '#c79058'); px(c, X + 2, Y + 2, 12, 1, '#e6b884'); px(c, X + 4, Y + 4, 8, 1, '#6a4326'); px(c, X + 4, Y + 6, 6, 1, '#6a4326'); }

/* ===== Bâtiments ===== */
function buildingSprite(b, th) {
  return cached(`B${b.kind}${b.roof}${b.w}${b.h}${th}`, b.w * 16 + 12, b.h * 16 + 26, c => {
    const X = 6, Y = 22, W = b.w * 16, H = b.h * 16, OL = '#2a1c30', snow = th === 'neige'; c.fillStyle = 'rgba(20,20,40,.26)'; c.fillRect(X + 3, Y + H - 2, W + 2, 4);
    const dx = X + b.door[0] * 16, dy = Y + b.door[1] * 16;
    const win = (x, y, w = 10, h = 10) => { px(c, x - 1, y - 1, w + 2, h + 2, OL); px(c, x, y, w, h, '#ffdf8a'); px(c, x, y, w, 3, '#fff3c4'); px(c, x + (w >> 1), y, 1, h, '#8a5a3a'); px(c, x, y + (h >> 1), w, 1, '#8a5a3a'); px(c, x - 2, y + h + 1, w + 4, 2, '#8a5a3a'); };
    const door = (col) => { px(c, dx + 1, dy - 2, 14, 18, OL); px(c, dx + 2, dy - 1, 12, 17, col); px(c, dx + 2, dy - 1, 12, 2, lighten(col, .35)); px(c, dx + 7, dy + 1, 2, 15, darken(col, .3)); px(c, dx + 11, dy + 7, 2, 2, '#ffd76a'); px(c, dx, dy + 15, 16, 1, '#d9c3a0'); };
    if (b.kind === 'phare') {
      for (let y = 0; y < H; y++) { const w = Math.round(W * .3 + y / H * W * .13); px(c, X + W / 2 - w - 1, Y + y, w * 2 + 2, 1, OL); const s = Math.floor(y / 20) % 2; px(c, X + W / 2 - w, Y + y, w * 2, 1, s ? '#c2485a' : '#efe8ee'); px(c, X + W / 2 - w, Y + y, Math.round(w * .5), 1, s ? '#dc6a76' : '#ffffff'); px(c, X + W / 2 + w - Math.round(w * .4), Y + y, Math.round(w * .4), 1, s ? '#9a3450' : '#cfc4d8'); }
      const cx = X + W / 2; px(c, cx - 28, Y - 2, 56, 5, OL); px(c, cx - 27, Y - 1, 54, 3, '#5a4f78'); px(c, cx - 15, Y - 17, 30, 16, OL); px(c, cx - 14, Y - 16, 28, 14, b.lit ? '#ffe98a' : '#4a4a78'); [-8, 0, 8].forEach(k => px(c, cx + k, Y - 16, 1, 14, OL)); for (let k = 0; k < 7; k++) px(c, cx - 17 + k * 2, Y - 18 - k, 34 - k * 4, 1, '#c2485a'); [34, 66].forEach(y => win(cx - 4, Y + y, 8, 9)); door('#5a4060'); return;
    }
    if (b.kind === 'sanct') {
      px(c, X, Y + 20, W, H - 20, OL); px(c, X + 1, Y + 21, W - 2, H - 22, '#d8d0e0'); for (let y = 21; y < H - 2; y += 6) for (let x = 0; x < W - 4; x += 12) px(c, X + 2 + x + ((y / 6 | 0) % 2) * 6, Y + y, 1, 5, '#b8aec8'); for (let y = 26; y < H - 2; y += 6) px(c, X + 1, Y + y, W - 2, 1, '#b8aec8');
      for (let k = 0; k < 20; k++) { const q = Math.round(k * W / 2 / 19); px(c, X + W / 2 - q - 3, Y + 1 + k, q * 2 + 6, 1, OL); px(c, X + W / 2 - q - 2, Y + 1 + k, q * 2 + 4, 1, k % 5 === 4 ? darken(b.roof, .3) : b.roof); px(c, X + W / 2 - q - 2, Y + 1 + k, 3, 1, lighten(b.roof, .4)); } px(c, X - 3, Y + 20, W + 6, 4, OL); px(c, X - 2, Y + 21, W + 4, 2, lighten(b.roof, .2)); if (snow) px(c, X - 2, Y + 19, W + 4, 2, '#fff');
      [4, W / 2 - 24, W / 2 + 16, W - 12].forEach(x => { px(c, X + x - 1, Y + 24, 10, H - 25, OL); px(c, X + x, Y + 24, 8, H - 26, '#f4eef6'); px(c, X + x + 5, Y + 24, 3, H - 26, '#c4b8d2'); px(c, X + x - 1, Y + 24, 10, 3, '#fffaf0'); }); disc(c, X + W / 2, Y + 13, 6, 6, OL); disc(c, X + W / 2, Y + 13, 5, 5, '#fff3c4'); disc(c, X + W / 2, Y + 14, 2, 3, b.roof); door(b.roof); [[-9, 0], [19, 0]].forEach(([k]) => { px(c, dx + k, dy + 4, 6, 9, OL); px(c, dx + k + 1, dy + 5, 4, 7, b.roof); px(c, dx + k + 2, dy + 2, 2, 3, '#ffe98a'); }); return;
    }
    const rh = Math.round(H * .54), wy = Y + rh, wall = b.kind === 'labo' ? '#eef0f6' : '#f8e8c8', wd = b.kind === 'labo' ? '#c4cbdb' : '#dcc196';
    px(c, X + 1, wy - 2, W - 2, H - rh + 1, OL); px(c, X + 2, wy - 1, W - 4, H - rh - 1, wall); px(c, X + 2, Y + H - 5, W - 4, 3, wd); for (let x = 16; x < W - 4; x += 16) px(c, X + x, wy, 1, H - rh - 2, wd); px(c, X + 2, wy, W - 4, 3, 'rgba(60,30,60,.22)');
    const R = b.roof, RD = darken(R, .28), RL = lighten(R, .32); if (b.kind !== 'labo') { px(c, X + W - 21, Y - 12, 11, 20, OL); px(c, X + W - 20, Y - 11, 9, 19, '#b06a54'); px(c, X + W - 20, Y - 11, 9, 2, '#d08a70'); px(c, X + W - 20, Y - 5, 9, 1, '#8a4a3c'); }
    for (let j = 0; j < rh + 1; j++) { const ins = Math.max(0, Math.round((rh * .42 - j) * .85)); px(c, X - 4 + ins, Y - 2 + j, W + 8 - ins * 2, 1, OL); if (j && j < rh) px(c, X - 3 + ins, Y - 2 + j, W + 6 - ins * 2, 1, j % 5 === 4 ? RD : R); }
    for (let j = 1; j < rh - 2; j += 5) { const ins = Math.max(0, Math.round((rh * .42 - j) * .85)); for (let x = ins + ((j / 5 | 0) % 2 ? 0 : 3); x < W + 4 - ins; x += 6) { px(c, X - 2 + x, Y - 2 + j, 1, 4, RD); px(c, X - 1 + x, Y - 2 + j, 3, 1, RL); } } px(c, X - 4, Y + rh - 2, W + 8, 2, OL); if (snow) { const i0 = Math.round(rh * .42 * .85); px(c, X - 3 + i0, Y - 3, W + 6 - i0 * 2, 4, '#fff'); for (let x = 0; x < W + 4; x += 5) px(c, X - 2 + x, Y + rh - 5, 5, 3 + (x % 3), '#f4faff'); }
    for (let i = 0; i < b.w; i++) if (i !== b.door[0] && (b.w < 6 || Math.abs(i - b.door[0]) > 1 || 1)) win(X + i * 16 + 3, wy + 5);
    door(b.kind === 'labo' ? '#7c90b8' : b.kind === 'centre' ? '#4fa58c' : '#96603a');
    const cx = X + W / 2, sy = wy - 12; if (b.kind === 'centre') { disc(c, cx, sy, 9, 9, OL); disc(c, cx, sy, 8, 8, '#fffaf0'); disc(c, cx - 2, sy - 1, 3, 3, '#ff7a94'); disc(c, cx + 2, sy - 1, 3, 3, '#ff7a94'); for (let k = 0; k < 5; k++) px(c, cx - 4 + k, sy + 1 + k, 9 - k * 2, 1, '#ff7a94'); }
    if (b.kind === 'boutique') { for (let i = 0; i < W - 4; i += 6) { px(c, X + 2 + i, wy - 1, 6, 6, (i / 6) % 2 ? '#fffaf0' : R); px(c, X + 2 + i + 1, wy + 5, 4, 1, (i / 6) % 2 ? '#fffaf0' : R); } px(c, cx - 11, sy - 6, 22, 12, OL); px(c, cx - 10, sy - 5, 20, 10, '#fff3c4'); disc(c, cx - 1, sy + 1, 4, 3, '#c46a3a'); px(c, cx + 3, sy - 1, 3, 3, '#c46a3a'); px(c, cx - 2, sy - 4, 1, 2, '#a8a0b0'); px(c, cx + 1, sy - 4, 1, 2, '#a8a0b0'); }
    if (b.kind === 'labo') { px(c, X + 12, Y + 4, 30, 9, OL); px(c, X + 13, Y + 5, 28, 7, '#8fc4ec'); px(c, X + 13, Y + 5, 28, 2, '#d6efff'); px(c, X + W - 22, Y - 12, 2, 14, OL); disc(c, X + W - 21, Y - 13, 4, 3, '#dfe4f0'); disc(c, X + W - 21, Y - 13, 2, 1, '#e8606a'); }
    if (b.kind === 'maison') { px(c, X + 3, Y + H - 7, 12, 4, '#7a4a2a'); ['#f0524a', '#f6d23a', '#f48cc8'].forEach((q, i) => px(c, X + 4 + i * 4, Y + H - 10, 3, 3, q)); }
  });
}
function fountain(ctx, X, Y, T) { ctx.drawImage(cached('font', 48, 34, c => { disc(c, 24, 22, 23, 11, '#3a3450'); disc(c, 24, 21, 22, 10, '#cfc8dc'); disc(c, 24, 20, 19, 8, '#8a82a0'); disc(c, 24, 21, 18, 7, '#4fb0e8'); disc(c, 20, 19, 8, 2, '#a9e2ff'); px(c, 21, 6, 6, 15, '#3a3450'); px(c, 22, 6, 4, 14, '#e8e2f0'); disc(c, 24, 7, 9, 3, '#3a3450'); disc(c, 24, 6, 8, 2.4, '#d8d0e4'); disc(c, 24, 6, 6, 1.4, '#7ad0ff'); }), X, Y - 2); for (let i = 0; i < 10; i++) { const u = (T * .9 + i / 10) % 1, d = i % 2 ? 1 : -1; px(ctx, Math.round(X + 24 + d * u * (8 + i % 4 * 3)), Math.round(Y + 2 - Math.sin(u * 3.14) * 9 + u * u * 16), 1, 2, i % 3 ? '#c9f0ff' : '#ffffff'); } }
function ashWall(ctx, X, Y, T, x) { for (let i = 0; i < 9; i++) { const u = (T * .5 + hash(i, x, 1)) % 1, a = Math.floor(hash(i, x, 2) * 13); ctx.globalAlpha = 1 - u; px(ctx, X + a, Y + 14 - Math.round(u * 26), 2 + i % 3, 2, i % 4 ? '#4a4058' : '#ff7a3a'); } ctx.globalAlpha = .82; for (let i = 0; i < 4; i++) disc(ctx, X + 2 + i * 4, Y + 11 + Math.sin(T * 2 + i + x) * 2, 5, 6, i % 2 ? '#3a3048' : '#51465f'); ctx.globalAlpha = 1; }

/* ===== Personnages : 16×24 ===== */
function charSprite(lk, dir, step) {
  const K = LOOKS[lk]; return cached(`P${lk}${dir}${step}`, 20, 28, c => {
    const OL = '#251a30', X = 2, Y = 3, S = dir > 1, f = dir === 3 ? 1 : -1, bob = step ? 1 : 0, P = [], R = (x, y, w, h, col) => P.push([x, y, w, h, col]), H = K.hair, st = K.style, hd = darken(H, .28), hl = lighten(H, .28), td = darken(K.top, .25), long = st === 'long' || st === 'queue' || st === 'couettes';
    disc(c, X + 8, Y + 23, 6, 1.8, 'rgba(15,15,35,.3)');
    if (K.x === 'cape') R(3, 12 + bob, 10, 9, darken(K.top, .1));
    if (long && dir === 1) R(4, 9 + bob, 8, 6, H); if (st === 'long' && dir !== 1) R(S ? (f > 0 ? 2 : 10) : 3, 7 + bob, S ? 4 : 10, 7, hd);
    if (st === 'queue') R(S ? (f > 0 ? 0 : 13) : (dir ? 6 : 12), 6 + bob, 3, 8, hd); if (st === 'couettes' && !S) { R(1, 6 + bob, 2, 6, hd); R(13, 6 + bob, 2, 6, hd); } if (st === 'couettes' && S) R(f > 0 ? 2 : 12, 6 + bob, 2, 6, hd);
    if (!S) { R(5, 18 + (step === 1 ? -1 : 0), 2, 4, K.legs); R(9, 18 + (step === 2 ? -1 : 0), 2, 4, K.legs); R(5, 21 + (step === 1 ? -1 : 0), 2, 1, '#5a3a30'); R(9, 21 + (step === 2 ? -1 : 0), 2, 1, '#5a3a30'); }
    else { const a = step === 1 ? 2 : step === 2 ? -2 : 0; R(7 - a, 18, 2, 4, darken(K.legs, .3)); R(7 + a, 18, 2, 4, K.legs); R(7 + a + (f > 0 ? 0 : -1), 21, 3, 1, '#5a3a30'); }
    if (!S) { R(4, 12 + bob, 8, 7, K.top); const w = step === 1 ? 1 : step === 2 ? -1 : 0; R(2, 13 + bob + w, 2, 5, td); R(12, 13 + bob - w, 2, 5, td); R(2, 17 + bob + w, 2, 1, K.skin); R(12, 17 + bob - w, 2, 1, K.skin); } else { R(5, 12 + bob, 6, 7, K.top); const w = step === 1 ? -2 : step === 2 ? 2 : 0; R(7 + w, 13 + bob, 2, 5, td); R(7 + w, 17 + bob, 2, 1, K.skin); }
    R(3, 3 + bob, 10, 9, K.skin); P.forEach(([x, y, w, h]) => px(c, X + x - 1, Y + y - 1, w + 2, h + 2, OL)); P.forEach(([x, y, w, h, q]) => px(c, X + x, Y + y, w, h, q));
    const y = Y + 3 + bob, x = X; px(c, x + (S ? 5 : 4), y + 15, S ? 6 : 8, 1, td); px(c, x + (S ? 5 : 4), y + 9, S ? 6 : 8, 2, K.acc); if (!S && !dir) px(c, x + 9, y + 11, 2, 3, K.acc); if (K.x === 'cape' && !dir) { px(c, x + 3, y + 9, 2, 9, darken(K.top, .3)); px(c, x + 11, y + 9, 2, 9, darken(K.top, .3)); }
    if (dir === 0) { px(c, x + 5, y + 5, 2, 3, OL); px(c, x + 9, y + 5, 2, 3, OL); px(c, x + 5, y + 5, 1, 1, '#fff'); px(c, x + 9, y + 5, 1, 1, '#fff'); px(c, x + 4, y + 8, 1, 1, '#f2958a'); px(c, x + 11, y + 8, 1, 1, '#f2958a'); } else if (S) { const e = f > 0 ? 10 : 4; px(c, x + e, y + 5, 2, 3, OL); px(c, x + e + (f > 0 ? 1 : 0), y + 5, 1, 1, '#fff'); px(c, x + e, y + 8, 1, 1, '#f2958a'); }
    if (st !== 'chauve' && st !== 'capuche') { if (dir === 1) { px(c, x + 3, y, 10, long ? 9 : 7, H); px(c, x + 4, y + 1, 5, 1, hl); px(c, x + 3, y + 6, 10, 1, hd); } else { px(c, x + 3, y, 10, 3, H); px(c, x + 4, y, 5, 1, hl); if (S) px(c, x + (f > 0 ? 3 : 9), y + 1, 4, long ? 7 : 5, H); else { px(c, x + 3, y + 3, 1, 4, H); px(c, x + 12, y + 3, 1, 4, H); px(c, x + 5, y + 3, 3, 1, H); px(c, x + 10, y + 3, 1, 1, H); } } px(c, x + 4, y - 1, 8, 1, H); px(c, x + 4, y - 2, 8, 1, OL); }
    if (st === 'meche') { px(c, x + 8, y - 3, 4, 3, H); px(c, x + 9, y - 4, 3, 1, OL); px(c, x + 11, y - 2, 2, 1, hl); } if (st === 'boucle') [[2, 1], [2, 4], [13, 1], [13, 4], [4, -2], [7, -3], [10, -2]].forEach(([a, b]) => { px(c, x + a - 1, y + b, 3, 2, H); px(c, x + a, y + b, 1, 1, hl); }); if (st === 'chignon') { disc(c, x + (S ? 8 - f * 4 : 8), y - 3, 3.5, 3, OL); disc(c, x + (S ? 8 - f * 4 : 8), y - 3, 2.5, 2.2, H); } if (st === 'crete') { px(c, x + 6, y - 5, 4, 5, OL); px(c, x + 7, y - 4, 3, 5, H); px(c, x + 7, y - 4, 1, 3, '#ffe07a'); }
    if (st === 'chauve') { px(c, x + 3, y + 4, 1, 4, H); px(c, x + 12, y + 4, 1, 4, H); if (dir === 1) px(c, x + 3, y + 5, 10, 3, H); }
    if (st === 'chapeau') { px(c, x + 1, y - 1, 14, 4, OL); px(c, x + 2, y, 12, 2, K.acc); px(c, x + 3, y - 5, 10, 5, OL); px(c, x + 4, y - 4, 8, 4, K.acc); px(c, x + 4, y - 1, 8, 1, darken(K.acc, .4)); } if (st === 'bonnet') { px(c, x + 2, y - 3, 12, 6, OL); px(c, x + 3, y - 2, 10, 4, K.acc); px(c, x + 3, y + 1, 10, 2, lighten(K.acc, .5)); disc(c, x + 8, y - 4, 2.4, 2, '#fff'); }
    if (st === 'capuche') { px(c, x + 2, y - 2, 12, 11, OL); px(c, x + 3, y - 1, 10, 10, K.top); px(c, x + 4, y - 1, 5, 1, lighten(K.top, .3)); if (dir !== 1) { px(c, x + (S ? (f > 0 ? 7 : 3) : 5), y + 3, 6, 5, '#1a1222'); const E1 = S ? [f > 0 ? 10 : 4] : [6, 9]; E1.forEach(a => px(c, x + a, y + 4, 2, 2, '#ff8a3a')); } }
    if (K.x === 'couronne') { px(c, x + 3, y, 10, 1, K.acc); if (dir !== 1) px(c, x + (S ? (f > 0 ? 10 : 5) : 8), y - 1, 1, 2, '#fff'); [3, 7, 12].forEach(a => px(c, x + a, y - 1, 1, 1, K.acc)); } if (K.x === 'lunettes' && dir !== 1) { if (S) px(c, x + (f > 0 ? 8 : 3), y + 5, 5, 1, '#c9a03a'); else { px(c, x + 4, y + 4, 8, 1, '#c9a03a'); px(c, x + 7, y + 5, 2, 1, '#c9a03a'); } } if (K.x === 'barbe' && dir !== 1) px(c, x + (S ? (f > 0 ? 7 : 3) : 4), y + 8, S ? 6 : 8, 2, H);
  });
}
/* ===== Portraits dessinés (dialogues et duels) ===== */
function portrait(lk, s = 96, mood = '') {
  return cached(`Q${lk}${s}${mood}`, s, s, g => {
    const K = LOOKS[lk], old = C, H = K.hair, sk = K.skin, st = K.style; C = g; POSE.t = 1; POSE.atk = POSE.hurt = POSE.walk = 0; g.save(); g.scale(s / 100, s / 100); g.translate(50, 54);
    if (st === 'long') B([[-32, -10], [-26, -36], [0, -42], [28, -36], [33, -8], [35, 34], [18, 40], [-20, 40], [-36, 32]], darken(H, .15)); if (st === 'queue') taper([[20, -26], [40, -18], [38, 8], [44, 30]], 20, 4, H); if (st === 'couettes') [-1, 1].forEach(q => taper([[q * 24, -20], [q * 40, -10], [q * 36, 22]], 17, 4, H)); if (st === 'chignon') E(4, -41, 15, 13, H);
    if (K.x === 'cape') B([[-46, 60], [-38, 24], [-18, 12], [20, 12], [40, 24], [48, 60]], '#1c1626'); B([[-40, 62], [-34, 30], [-12, 22], [14, 22], [35, 30], [41, 62]], K.top); taper([[0, 14], [0, 28]], 17, 19, darken(sk, .1), 2.4); B([[-24, 30], [-13, 21], [0, 27], [14, 21], [25, 30], [2, 41]], K.acc); if (K.x !== 'couronne') taper([[7, 34], [13, 44], [10, 56]], 11, 9, K.acc); else gem(1, 40, 6, 9, lighten(K.acc, .3));
    [-1, 1].forEach(q => E(q * 26, -2, 5, 7, sk)); B([[-27, -8], [-24, -30], [0, -36], [25, -30], [27, -8], [18, 15], [0, 25], [-18, 15]], sk);
    const evil = ['scoria', 'morvane', 'cendreux'].includes(lk) || mood === 'duel', iris = { nola: '#c2405a', sylve: '#5fae3a', corail: '#1fa8c8', braseor: '#ff8a2a', boreas: '#4ab0e8', scoria: '#ff6a2a', morvane: '#d9482f', cendreux: '#ff8a3a', ambre: '#c47a2a' }[lk] || (K.top === '#f0f4fa' ? '#3f6ac0' : darken(K.top, .2));
    if (st === 'capuche') { B([[-25, -22], [25, -22], [27, 0], [0, 6], [-27, 0]], '#1c1426', 0); }
    [-11, 12].forEach((x, i) => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, -3, 7, 8.4, 0, 0, TAU); g.fill(); F(x + 1, -2, 5, 7, iris); F(x + 1, -1, 2.5, 4, '#1c1228'); F(x + 3, -5.4, 2.1, 2.5, '#fff'); F(x - 1, 2, 1.2, 1.2, '#fff'); line([[x - 8, -8 + (i ? 2 : 0) * (evil ? 1 : 0)], [x, -12.5], [x + 8, -8 + (i ? 0 : 2) * (evil ? 1 : 0)]], 2.8, '#241830'); line(evil ? (i ? [[x - 7, -13], [x + 7, -18]] : [[x - 7, -18], [x + 7, -13]]) : [[x - 7, -17], [x, -19.5], [x + 7, -17]], 2.6, darken(H, .35)); });
    line([[0, 6], [2, 8], [0, 9]], 1.6, darken(sk, .45)); if (K.x === 'masque') B([[-24, 4], [0, 9], [25, 4], [17, 17], [0, 26], [-17, 17]], K.acc); else if (mood === 'triste') line([[-5, 17], [1, 14], [7, 17]], 2.2, '#7a3040'); else line(evil ? [[-6, 14], [2, 16], [9, 12]] : [[-6, 13], [1, 17], [8, 13]], 2.4, '#7a3040'); F(-18, 7, 5, 3, 'rgba(240,110,110,.35)'); F(19, 7, 5, 3, 'rgba(240,110,110,.35)');
    if (K.x === 'barbe') cloud(0, 19, 18, 9, 9, H); if (K.x === 'moustache') { taper([[1, 11], [-9, 14], [-17, 10]], 6, 1.5, H, 1.8); taper([[1, 11], [11, 14], [19, 10]], 6, 1.5, H, 1.8); }
    const fr = () => { B([[-30, -4], [-31, -26], [-14, -43], [12, -44], [31, -28], [31, -4], [25, -16], [16, -23], [9, -12], [-2, -24], [-10, -13], [-17, -22], [-24, -14]], H); line([[-18, -33], [-4, -38], [10, -37]], 3, lighten(H, .4)); };
    if (st === 'boucle') { [[-28, -12], [-28, -26], [-18, -37], [-4, -42], [11, -41], [24, -33], [30, -20], [30, -6], [-10, -31], [8, -30], [-29, 2]].forEach(([x, y]) => E(x, y, 10.5, 10, H)); } else if (st === 'crete') { Pg([[-13, -28], [-20, -48], [-8, -42], [-4, -54], [4, -43], [14, -52], [14, -40], [23, -42], [15, -27]], H); } else if (st === 'chauve') [-1, 1].forEach(q => cloud(q * 27, -6, 7, 12, 6, H)); else if (st !== 'capuche') fr();
    if (st === 'meche') taper([[2, -38], [18, -52], [34, -46]], 17, 3, H); if (st === 'chapeau') { E(0, -26, 41, 9, K.acc); B([[-24, -26], [-22, -50], [0, -48], [22, -50], [24, -26], [0, -20]], K.acc); line([[-22, -29], [0, -25], [22, -29]], 5, darken(K.acc, .45)); } if (st === 'bonnet') { B([[-31, -20], [-25, -48], [0, -52], [26, -48], [31, -20], [0, -26]], K.acc); taper([[-30, -20], [0, -25], [31, -20]], 12, 12, lighten(K.acc, .5)); cloud(0, -49, 8, 7, 7, '#fff'); } if (st === 'capuche') { const p = new Path2D(); p.moveTo(-36, 34); p.bezierCurveTo(-46, -30, -26, -52, 0, -52); p.bezierCurveTo(28, -52, 46, -30, 36, 34); p.quadraticCurveTo(26, 24, 26, 0); p.bezierCurveTo(26, -30, -26, -30, -26, 0); p.quadraticCurveTo(-26, 24, -36, 34); paint(p, K.top, [-40, -52, 40, 34]); }
    if (K.x === 'lunettes') { [-11, 12].forEach(x => { g.beginPath(); g.arc(x, -2, 10.5, 0, TAU); g.lineWidth = 2.4; g.strokeStyle = '#d9a03a'; g.stroke(); g.fillStyle = 'rgba(220,240,255,.18)'; g.fill(); }); line([[-1, -3], [2, -3]], 2.4, '#d9a03a'); } if (K.x === 'couronne') { line([[-27, -21], [0, -28], [28, -21]], 3.4, K.acc); if (lk === 'sylve') [-20, -8, 8, 20].forEach((x, i) => leaf(x, -25, 14, 7, -1.57 + x * .03, i % 2 ? '#8fd45e' : '#d9f08a')); else if (lk === 'corail') [-20, 0, 20].forEach(x => E(x, -26, 5, 5, x ? '#ffe2a0' : '#ff8fa8', 0, 2)); else [-20, 0, 20].forEach(x => gem(x, -28, 4.5, x ? 9 : 14, '#a8f0f0')); }
    g.restore(); C = old;
  });
}
