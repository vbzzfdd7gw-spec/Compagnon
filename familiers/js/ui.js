/* Familiers — entrées, interpolations et interface HTML */
'use strict';
const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window; if (isTouch) document.body.classList.add('touch');
/* ================= Entrées ================= */
const DIRS = ['up', 'down', 'left', 'right'];
const held = { up: 0, down: 0, left: 0, right: 0, b: 0 };
let lastDir = null;
const handlers = [];
const worldQueue = [];
function press(b) {
  audio();
  if (DIRS.includes(b)) lastDir = b;
  if (handlers.length) handlers[handlers.length - 1](b);
  else worldQueue.push(b);
}
function keyBtn(e) {
  switch (e.code) {
    case 'ArrowUp': case 'KeyW': return 'up';
    case 'ArrowDown': case 'KeyS': return 'down';
    case 'ArrowLeft': case 'KeyA': return 'left';
    case 'ArrowRight': case 'KeyD': return 'right';
    case 'Space': case 'Enter': case 'NumpadEnter': case 'KeyJ': return 'a';
    case 'Escape': case 'Backspace': case 'KeyX': case 'KeyK': return 'b';
    case 'Tab': return 'm';
  }
  if (e.key && e.key.toLowerCase() === 'm') return 'm';
  if (e.key === 'z' && e.code !== 'KeyW') return 'up';
  if (e.key === 'q' && e.code !== 'KeyA') return 'left';
  return null;
}
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') $('nameOk').click(); return; }
  const b = keyBtn(e); if (!b) return;
  e.preventDefault();
  if (DIRS.includes(b) || b === 'b') held[b] = 1;
  if (!e.repeat || DIRS.includes(b)) press(b);
});
addEventListener('keyup', e => { const b = keyBtn(e); if (b && (DIRS.includes(b) || b === 'b')) held[b] = 0; });
addEventListener('blur', () => { for (const k in held) held[k] = 0; });

// manette tactile
(() => {
  const dp = $('dpad'); let cur = null;
  const parts = { up: dp.querySelector('.u'), down: dp.querySelector('.d'), left: dp.querySelector('.l'), right: dp.querySelector('.r') };
  const dirOf = e => { const r = dp.getBoundingClientRect(); const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; if (Math.hypot(x, y) < 12) return null; return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up'); };
  const set = d => { cur = d; for (const k of DIRS) { held[k] = k === d ? 1 : 0; parts[k].classList.toggle('on', k === d); } };
  dp.addEventListener('pointerdown', e => { e.preventDefault(); dp.setPointerCapture(e.pointerId); const d = dirOf(e); set(d); if (d) press(d); });
  dp.addEventListener('pointermove', e => { if (!dp.hasPointerCapture(e.pointerId)) return; const d = dirOf(e); if (d !== cur) { set(d); if (d) press(d); } });
  const up = () => set(null);
  dp.addEventListener('pointerup', up); dp.addEventListener('pointercancel', up);
  const btn = (id, b) => { const el = $(id); el.addEventListener('pointerdown', e => { e.preventDefault(); el.classList.add('on'); if (b === 'b') held.b = 1; press(b); });
    const off = () => { el.classList.remove('on'); if (b === 'b') held.b = 0; }; el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off); };
  btn('bA', 'a'); btn('bB', 'b'); btn('bM', 'm');
  $('dlg').addEventListener('pointerdown', e => { e.preventDefault(); press('a'); });
  $('cv').addEventListener('pointerdown', () => { if (handlers.length && $('menu').hidden && $('bmenu').hidden) press('a'); });
})();

/* ================= Interpolations ================= */
const tweens = [];
const EASE = { out: p => 1 - (1 - p) ** 3, inout: p => p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2, lin: p => p, back: p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2; }, in: p => p * p * p };
function tween(o, to, ms, e = EASE.out) { return new Promise(r => { const from = {}; for (const k in to) from[k] = o[k]; tweens.push({ o, from, to, ms, t: 0, e, r }); }); }
function updateTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const w = tweens[i]; w.t += dt; const p = Math.min(1, w.t / w.ms), k = w.e(p);
    for (const key in w.to) w.o[key] = w.from[key] + (w.to[key] - w.from[key]) * k;
    if (p >= 1) { tweens.splice(i, 1); w.r(); }
  }
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const irnd = (a, b) => Math.floor(rnd(a, b + 1));
const OV = { white: 0, black: 0, bars: 0, iris: 0 };

/* ================= Interface HTML ================= */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const typeChip = t => `<span class="tchip" style="background:${TYPES[t].c}">${TYPES[t].nom}</span>`;
function hpColor(p) { return p > .5 ? 'var(--hp-g)' : p > .2 ? 'var(--hp-y)' : 'var(--hp-r)'; }

function say(text, o = {}) {
  return new Promise(res => {
    const dlg = $('dlg'), who = dlg.querySelector('.who'), txt = dlg.querySelector('.txt'), nxt = dlg.querySelector('.nxt');
    text = text.replace(/\{nom\}/g, S ? S.name : '');
    dlg.hidden = false; who.hidden = !o.who; who.textContent = o.who || ''; nxt.hidden = true; txt.textContent = '';
    const face = dlg.querySelector('.face'); face.innerHTML = ''; face.hidden = !o.look && !o.sp; dlg.classList.toggle('hasface', !face.hidden);
    if (o.look) { const p = portrait(o.look, 184, o.mood || ''), c = document.createElement('canvas'); c.width = c.height = 184; c.getContext('2d').drawImage(p, 0, 0); face.appendChild(c); } else if (o.sp) face.appendChild(monPortrait(o.sp, 92, { gold: o.gold }));
    let i = 0, done = false, timer = null;
    const finishTyping = () => { done = true; clearInterval(iv); txt.textContent = text; if (!o.auto && !o.keep) nxt.hidden = false; if (o.keep) { const k = handlers.indexOf(h); if (k >= 0) handlers.splice(k, 1); res(); } else if (o.auto) timer = setTimeout(close, o.auto); };
    const h = b => { if (b !== 'a' && b !== 'b') return; if (!done) finishTyping(); else if (!o.keep) { SFX.sel(); close(); } };
    const close = () => { clearTimeout(timer); const k = handlers.indexOf(h); if (k >= 0) handlers.splice(k, 1); dlg.hidden = true; res(); };
    const iv = setInterval(() => { i += held.b ? 3 : 1; txt.textContent = text.slice(0, i); if (i % 3 === 0 && text[i - 1] !== ' ') SFX.text(); if (i >= text.length) finishTyping(); }, o.fast ? 10 : 18);
    handlers.push(h);
  });
}
function hideDlg() { $('dlg').hidden = true; }
async function ask(text, opts, o = {}) {
  await say(text, { ...o, keep: true });
  const r = await listMenu({ items: opts.map(l => ({ label: l })), center: true, cancel: o.cancel !== false, compact: true });
  hideDlg();
  return r;
}
let toastT = 0;
function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 1500); }
let placeT = 0;
function showPlace(name) { const el = $('place'); el.textContent = name; el.classList.add('on'); clearTimeout(placeT); placeT = setTimeout(() => el.classList.remove('on'), 2200); }

function listMenu(cfg) {
  return new Promise(res => {
    const el = $('menu'); el.hidden = false; el.classList.toggle('center', !!cfg.center); el.classList.toggle('grid', !!cfg.grid);
    el.style.width = cfg.compact ? 'min(220px,60vw)' : '';
    el.style.top = cfg.compact ? '' : ''; el.style.bottom = '';
    if (cfg.compact) { el.style.top = 'auto'; el.style.bottom = `calc(150px + var(--padH,0px) + env(safe-area-inset-bottom,0px))`; el.style.left = ''; el.classList.remove('center'); }
    let sel = Math.min(cfg.sel || 0, cfg.items.length - 1);
    el.innerHTML = (cfg.title ? `<h3><span>${cfg.title}</span>${cfg.right ? `<small>${cfg.right}</small>` : ''}</h3>` : '') + (cfg.html || '') + '<div class="list"></div>' + (cfg.items.some(i => i.desc) ? '<div class="desc"></div>' : '');
    if (cfg.onOpen) cfg.onOpen(el); const list = el.querySelector('.list'), desc = el.querySelector('.desc');
    const btns = cfg.items.map((it, i) => {
      const b = document.createElement('button'); b.className = 'it';
      if (it.disabled) b.setAttribute('disabled', '');
      if (it.icon) b.appendChild(it.icon);
      if (it.head) b.classList.add('head'); const g = document.createElement('span'); g.className = 'grow';
      g.innerHTML = `${it.label}${it.sub ? `<span class="sub">${it.sub}</span>` : ''}${it.hp != null ? `<span class="hpbar"><i style="width:${it.hp * 100}%;background:${hpColor(it.hp)}"></i></span>` : ''}`;
      b.appendChild(g);
      if (it.rt) { const r = document.createElement('span'); r.className = 'rt'; r.innerHTML = it.rt; b.appendChild(r); }
      b.addEventListener('click', () => { if (it.disabled && !cfg.allowDisabled) return; sel = i; done(i); });
      b.addEventListener('pointerenter', () => { if (!isTouch) { sel = i; render(); } });
      list.appendChild(b); return b;
    });
    const render = () => { btns.forEach((b, i) => b.classList.toggle('sel', i === sel)); if (desc) desc.textContent = cfg.items[sel].desc || ''; btns[sel].scrollIntoView({ block: 'nearest' }); if (cfg.onSel) cfg.onSel(sel); };
    const done = v => { handlers.pop(); el.hidden = true; el.style.top = el.style.bottom = el.style.width = ''; if (v >= 0) SFX.ok(); res(v); };
    handlers.push(b => {
      const cols = cfg.grid ? Math.max(1, btns.filter(q => q.offsetTop === btns[0].offsetTop).length) : 1;
      if (cfg.grid && (b === 'left' || b === 'right')) { sel = (sel + (b === 'left' ? btns.length - 1 : 1)) % btns.length; SFX.sel(); render(); }
      else if (cfg.grid && (b === 'up' || b === 'down')) { const q = sel + (b === 'up' ? -cols : cols); if (q >= 0 && q < btns.length) { sel = q; SFX.sel(); render(); } }
      else if (b === 'up') { sel = (sel - 1 + btns.length) % btns.length; SFX.sel(); render(); }
      else if (b === 'down') { sel = (sel + 1) % btns.length; SFX.sel(); render(); }
      else if (b === 'a') { if (!cfg.items[sel].disabled || cfg.allowDisabled) done(sel); else SFX.bump(); }
      else if (b === 'b' || b === 'm') { if (cfg.cancel !== false) { SFX.sel(); done(-1); } }
    });
    render();
  });
}
function gridMenu(items, cancel, title) {
  return new Promise(res => {
    const el = $('bmenu'); el.hidden = false; $('dlg').hidden = true; el.innerHTML = title ? `<div class="bt">${title}</div>` : '';
    let sel = Math.max(0, items.findIndex(i => !i.disabled));
    const btns = items.map((it, i) => {
      const b = document.createElement('button'); b.className = it.cls || ''; b.innerHTML = it.html;
      if (it.style) b.style.cssText = it.style;
      if (it.disabled) b.disabled = true;
      b.addEventListener('click', () => { if (!it.disabled) done(it.back ? -1 : i); });
      (it.back && el.querySelector('.bt') || el).appendChild(b); return b;
    });
    const render = () => btns.forEach((b, i) => b.classList.toggle('sel', i === sel));
    const done = v => { handlers.pop(); el.hidden = true; SFX.ok(); res(v); };
    const n = items.filter(i => !i.back).length;
    handlers.push(b => {
      const prev = sel;
      if (b === 'left' && sel % 2 === 1) sel--;
      else if (b === 'right' && sel % 2 === 0 && sel + 1 < n) sel++;
      else if (b === 'up' && sel >= 2) sel -= 2;
      else if (b === 'down' && sel + 2 < n) sel += 2;
      else if (b === 'a') { if (!items[sel].disabled) done(sel); }
      else if (b === 'b' && cancel) { SFX.sel(); done(-1); }
      if (prev !== sel) { SFX.sel(); render(); }
    });
    render();
  });
}


/* Cartes à choisir (apparence, premier familier) */
function cardMenu(title, cards) {
  return new Promise(res => {
    const el = $('cards'); el.hidden = false; el.innerHTML = `<h2>${title}</h2><div class="row"></div><button class="go">Choisir</button>`; const row = el.querySelector('.row'); let sel = Math.floor(cards.length / 2);
    const bs = cards.map((c, i) => { const b = document.createElement('button'); b.className = 'card box'; b.appendChild(c.art()); const d = document.createElement('div'); d.innerHTML = c.html; b.appendChild(d); b.onclick = () => { if (sel === i && !isTouch) return done(); sel = i; SFX.sel(); render(); }; row.appendChild(b); return b; });
    const render = () => { bs.forEach((b, i) => b.classList.toggle('sel', i === sel)); if (cards[sel].on) cards[sel].on(); }, done = () => { handlers.pop(); el.hidden = true; SFX.ok(); res(sel); };
    el.querySelector('.go').onclick = done; handlers.push(b => { if (b === 'left') { sel = (sel + cards.length - 1) % cards.length; SFX.sel(); render(); } else if (b === 'right') { sel = (sel + 1) % cards.length; SFX.sel(); render(); } else if (b === 'a') done(); }); render();
  });
}
