/* Familiers — affichage des créatures 3D dans tout le jeu. Sans WebGL, les dessins 2D prennent le relais. */
'use strict';
/*CADRES*/const CADRES = {"braisoule":[8.5,-43.5,75,95],"axolune":[-2.5,-37.5,93,83],"glandours":[3,-51,54,106],"bondelin":[1,-51,50,106],"ventaile":[-3.5,-89,145,94],"epouvantin":[-1,-53,70,102],"samovarisson":[-4,-58,110,128],"parchemite":[-3.5,-49.5,105,103],"medusereine":[-0.5,-65.5,67,123],"lucioline":[-5,-70.5,60,71],"erabrenard":[-20,-62.5,104,131],"chagrume":[-2.5,-50.5,67,107],"coffracrabe":[5,-60.5,152,139],"lampoisson":[-2,-69,64,66],"crapaudion":[13,-58.5,118,131],"tatouille":[-2,-24.5,82,57],"cygnengrenage":[-12.5,-64.5,93,111],"yetichou":[3,-49.5,88,105],"nebuleine":[-8.5,-75.5,129,131],"geodin":[4,-48,90,104],"sapinel":[4,-62,90,126],"calderos":[3.5,-65,103,128],"auberis":[-3,-86.5,146,117],"belembre":[6,-43.5,80,95],"mareaxe":[-2.5,-41.5,95,91],"chenours":[3.5,-52,53,106],"bondelan":[8,-60,72,124],"mousseron":[-0.5,-49.5,79,103],"epouvantour":[-11.5,-62.5,99,123],"escabane":[0.5,-49,81,106],"grimoirex":[2,-73,104,126],"caillobu":[4,-49.5,112,105],"lanternelle":[-2.5,-84.5,103,89],"hiboulot":[-0.5,-52.5,83,111],"chabysse":[-6.5,-60.5,69,127],"cervolraie":[5,-77,80,76],"abyssalampe":[-2,-78.5,78,91],"marteaupe":[7,-46,132,96],"tatoulave":[-0.5,-39,103,88],"neigelou":[-0.5,-49,85,108],"yetitan":[5.5,-60,109,126],"astrionceau":[1,-49,92,108],"cristalezard":[-8.5,-39.5,101,87],"cerfaule":[7,-69,88,144],"mammaurore":[14.5,-61,123,138],"belicendre":[5,-57,102,128],"lunamaree":[-12.5,-79,87,102],"sylvours":[1,-60,78,132],"brisette":[-4.5,-52.5,99,107],"champiroi":[3.5,-60,83,128],"theirisson":[-3.5,-46,89,102],"escastel":[-2.5,-61,93,130],"meduson":[-1,-70.5,70,73],"megalithor":[3,-60.5,112,127],"erablin":[-7,-54,90,116],"horlohibou":[-6,-91,142,110],"crabourse":[2.5,-49.5,145,117],"raietoile":[6,-88,118,88],"grenote":[21,-48,120,108],"forgetaupe":[7,-59.5,154,123],"canarouage":[-4,-50,66,102],"borealoup":[-7.5,-61.5,99,133],"nuageline":[-8,-70,90,90],"constellion":[1.5,-68,105,148],"prismadrac":[-13,-67.5,136,141],"ilotortue":[0.5,-91.5,153,105],"corbatre":[-3.5,-102,161,112]};/*FIN*/
const Mon2D = { renderMon, monBounds, monPortrait, miniMon, bigMon };
const teinte = document.createElement('canvas'), Mon3D = { sprites: new Map(), portraits: new Map(), file: [], actif: false };
renderMon = function (ctx, sp, x, y, size, o = {}) {
  if (!V3.init()) return Mon2D.renderMon(ctx, sp, x, y, size, o); if (!V3.dispo(sp)) return;
  let r; try { r = V3.rendre(sp, size, o); } catch (e) { console.warn(e); return Mon2D.renderMon(ctx, sp, x, y, size, o); }
  let src = r.c; if (o.sil) { if (teinte.width < r.W || teinte.height < r.H) { teinte.width = Math.max(teinte.width, r.W); teinte.height = Math.max(teinte.height, r.H); } const g = teinte.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, teinte.width, teinte.height); g.drawImage(r.c, 0, 0, r.W, r.H, 0, 0, r.W, r.H); g.globalCompositeOperation = 'source-atop'; g.fillStyle = o.sil; g.fillRect(0, 0, r.W, r.H); src = teinte; }
  ctx.save(); ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(src, 0, 0, r.W, r.H, x - r.vw / 2, y - r.vh * r.by, r.vw, r.vh); ctx.restore();
};
monBounds = function (sp) { if (!V3.init()) return Mon2D.monBounds(sp); const b = CADRES[sp]; return b ? { x: b[0], y: b[1], w: b[2], h: b[3] } : { x: 0, y: -70, w: 140, h: 140 }; };
/* portraits : le cadre est rendu tout de suite, l'image arrive dès que la créature est sculptée */
monPortrait = function (sp, s = 96, o = {}) {
  if (!V3.init()) return Mon2D.monPortrait(sp, s, o); const cv = document.createElement('canvas'), d = Math.min(2, window.devicePixelRatio || 1), n = Math.round(s * d); cv.width = cv.height = n; cv.style.width = cv.style.height = s + 'px';
  const k = [sp, n, o.sil || '', !!o.gold].join('/'), pose = c => cv.getContext('2d').drawImage(c, 0, 0), old = Mon3D.portraits.get(k); if (old) { pose(old); return cv; }
  const peindre = () => { let c = Mon3D.portraits.get(k); if (!c) { c = document.createElement('canvas'); c.width = c.height = n; const b = monBounds(sp), q = n * .94 / Math.max(b.w, b.h); renderMon(c.getContext('2d'), sp, n / 2 - b.x * q, n / 2 - b.y * q, q * 100, { t: .5, ...o }); if (Mon3D.portraits.size > 260) Mon3D.portraits.delete(Mon3D.portraits.keys().next().value); Mon3D.portraits.set(k, c); } pose(c); };
  if (V3.dispo(sp, true)) peindre(); else { cv.classList.add('charge'); V3.charger(sp, true).then(() => Mon3D.plusTard(() => { peindre(); cv.classList.remove('charge'); })); } return cv;
};
/* petits travaux répartis sur plusieurs images pour garder le jeu fluide */
Mon3D.plusTard = f => { Mon3D.file.push(f); if (Mon3D.actif) return; Mon3D.actif = true; const go = () => { const t = performance.now(); while (Mon3D.file.length && performance.now() - t < 9) Mon3D.file.shift()(); if (Mon3D.file.length) requestAnimationFrame(go); else Mon3D.actif = false; }; requestAnimationFrame(go); };
/* figurines du monde : 4 directions × 8 images, en pleine résolution. W, H, pied : en pixels du monde */
const CAP = [.32, 2.75, -1.12, 1.12];
Mon3D.figurine = function (sp, frame, dir, gold, marche, big) {
  const z = Z, k = [sp, frame, dir, +!!gold, +marche, +!!big, z].join('/'), old = Mon3D.sprites.get(k); if (old) return old; if (!V3.dispo(sp, true)) return null; if (Mon3D.neuf > 1) return Mon3D.dernier.get(sp + dir) || null; Mon3D.neuf++;
  const W = big ? 108 : 60, H = big ? 96 : 54, c = document.createElement('canvas'); c.width = W * z; c.height = H * z; const b = monBounds(sp), t = Math.max(b.w * .8, b.h), px = big ? 62 : Math.min(33, 17 + t * .1); renderMon(c.getContext('2d'), sp, W * z / 2, H * z - 6 * z, px / t * 100 * z, { t: .5 + frame / 8 * (marche ? .5712 : 2.618), walk: marche ? 1 : 0, gold, yaw: CAP[dir], haut: .42 });
  if (Mon3D.sprites.size > 420) for (const q of [...Mon3D.sprites.keys()].slice(0, 120)) Mon3D.sprites.delete(q); Mon3D.sprites.set(k, c); Mon3D.dernier.set(sp + dir, c); return c;
};
Mon3D.neuf = 0; Mon3D.dernier = new Map();
/* pose une figurine sur le monde : (x, y) = pieds */
Mon3D.poser = function (g, sp, x, y, dir, o = {}) {
  if (!V3.init()) { const f = Math.floor(T * (o.marche ? 10 : 4)) % 8; return o.big ? g.drawImage(Mon2D.bigMon(sp, f), x - 42, y - 64) : g.drawImage(Mon2D.miniMon(sp, f, dir === 2, o.gold), x - 24, y - 38); }
  const c = Mon3D.figurine(sp, Math.floor(T * (o.marche ? 14 : 3.056)) % 8, dir, o.gold, !!o.marche, o.big); if (!c) return; const W = o.big ? 108 : 60, H = o.big ? 96 : 54; g.save(); g.imageSmoothingEnabled = true; g.drawImage(c, x - W / 2, y - H + 6, W, H); g.restore();
};
/* prépare d'avance l'équipe et les habitants d'une carte */
Mon3D.prechauffer = L => { if (V3.init()) for (const sp of new Set(L)) if (SPECIES[sp]) V3.charger(sp); };
/* si l'appareil peine en combat, on allège un peu la finesse du rendu */
Mon3D.mesure = { n: 0, s: 0 }; Mon3D.cadence = dt => { const m = Mon3D.mesure; m.n++; m.s += dt; if (m.n < 45) return; const a = m.s / m.n; m.n = m.s = 0; if (a > .03 && V3.qualite > .5) V3.qualite = Math.max(.5, V3.qualite - .15); };
