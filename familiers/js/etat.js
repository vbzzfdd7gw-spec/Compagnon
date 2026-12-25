/* Familiers — état de la partie, statistiques, calculs purs, sauvegarde */
'use strict';
let S = null;
const SAVE = 'familiers.v2';
const xpAt = l => Math.floor(.8 * l ** 3), ppMax = id => { const m = MOVES[id]; return m.kind ? 15 : m.tier === 3 ? 8 : m.tier === 2 ? 15 : 25; };
const mult = s => s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
const evoAt = (sp, lv) => { while (SPECIES[sp].evo && lv >= SPECIES[sp].evo[1]) sp = SPECIES[sp].evo[0]; return sp; };
function movesAt(sp, lv) { const L = SPECIES[sp].learn.filter(q => q[0] <= lv).map(q => q[1]), out = []; for (const id of [...L].reverse()) { if (out.length >= 4) break; if (MOVES[id].kind && out.some(q => MOVES[q].kind)) continue; if (id === 'heurt' && L.length > 4) continue; out.push(id); } return out.reverse(); }
function newMon(sp, lv, o = {}) { const m = { sp, lv, xp: xpAt(lv), iv: o.iv != null ? o.iv : Math.floor(Math.random() * 12) + 4, gold: !!o.gold, st: null, moves: movesAt(sp, lv).map(id => ({ id, pp: ppMax(id) })) }; m.hp = maxHp(m); return m; }
const maxHp = m => Math.floor((2 * SPECIES[m.sp].base.hp + m.iv) * m.lv / 100) + m.lv + 10;
const stat = (m, k) => Math.floor((2 * SPECIES[m.sp].base[k] + m.iv) * m.lv / 100) + 5;
const monName = m => SPECIES[m.sp].nom;
/* a, d : { mon, stg:{atk,def,spd} } */
function calcDmg(a, d, id, r = null, crit = false) {
  const mv = MOVES[id]; if (!mv.pow) return { dmg: 0, e: 1 }; const e = eff(mv.type, SPECIES[d.mon.sp].types), stab = SPECIES[a.mon.sp].types.includes(mv.type) ? 1.4 : 1;
  const A = stat(a.mon, 'atk') * mult(crit ? Math.max(0, a.stg.atk) : a.stg.atk) * (a.mon.st === 'brule' ? .7 : 1), D = stat(d.mon, 'def') * mult(crit ? Math.min(0, d.stg.def) : d.stg.def);
  const base = ((2 * a.mon.lv / 5 + 2) * mv.pow * A / D) / 50 + 2; return { dmg: Math.max(1, Math.floor(base * stab * e * (crit ? 1.5 : 1) * (r == null ? .87 + Math.random() * .13 : r))), e };
}
const speedOf = f => stat(f.mon, 'spd') * mult(f.stg.spd) * (f.mon.st === 'engourdi' ? .6 : 1);
const xpGain = (foe, trainer) => Math.max(1, Math.floor(SPECIES[foe.sp].tot * .31 * foe.lv / 7 * (trainer ? 1.5 : 1)));
function catchRate(m, ball) { return Math.max(.03, Math.min(1, SPECIES[m.sp].capt / 255 * ball * (.35 + .9 * (1 - m.hp / maxHp(m))) * (m.st ? (m.st === 'brule' ? 1.3 : 1.7) : 1))); }
function aiPick(f, t, smart) { const L = f.mon.moves.filter(m => m.pp > 0); if (!L.length) return 'heurt'; const sc = L.map(m => { const v = MOVES[m.id]; if (v.pow) return calcDmg(f, t, m.id, .93).dmg * v.acc / 100 / maxHp(t.mon) * 100 + 4; if (v.kind === 'soin') return f.mon.hp < maxHp(f.mon) * .45 ? 60 : 0; if (v.kind === 'etat') return t.mon.st ? 0 : 22; const g = v.kind === 'buff' ? f.stg[v.stat] : -t.stg[v.stat]; return g > 0 ? 2 : 16; }); if (Math.random() < smart) return L[sc.indexOf(Math.max(...sc))].id; let tot = sc.reduce((a, b) => a + b, 0), r = Math.random() * tot; for (let i = 0; i < L.length; i++) if ((r -= sc[i]) <= 0) return L[i].id; return L[0].id; }

function newGame(name, look) { return { v: 2, name, look, map: 'i_maison', x: 5, y: 6, dir: 1, ret: { map: 'val', x: 6, y: 12 }, team: [], box: [], bag: {}, gold: 500, seen: {}, caught: {}, golds: {}, beaten: {}, visited: {}, centres: {}, got: {}, spirits: {}, flames: 0, time: 0, starter: null, heal: { map: 'i_maison', x: 5, y: 6, ret: { map: 'val', x: 6, y: 12 } } }; }
function saveGame() { if (!S) return false; try { localStorage.setItem(SAVE, JSON.stringify(S)); return true; } catch (e) { return false; } }
function loadGame() { try { const s = JSON.parse(localStorage.getItem(SAVE)); return s && s.v === 2 && MAPS[s.map] ? s : null; } catch (e) { return null; } }
const addItem = (id, n = 1) => S.bag[id] = (S.bag[id] || 0) + n, useItem = id => { if (--S.bag[id] <= 0) delete S.bag[id]; };
function register(m) { S.seen[m.sp] = S.caught[m.sp] = 1; if (m.gold) S.golds[m.sp] = 1; }
function receive(m) { register(m); if (S.team.length < 6) { S.team.push(m); return 'team'; } S.box.push(m); return 'box'; }
const healMon = m => { m.hp = maxHp(m); m.st = null; m.moves.forEach(v => v.pp = ppMax(v.id)); }, healAll = () => S.team.forEach(healMon), alive = () => S.team.filter(m => m.hp > 0);
const RIVAL = { braisoule: 'axolune', axolune: 'glandours', glandours: 'braisoule' };
function teamOf(T, boost = 0) { return T.team.map(([sp, lv]) => { lv += boost; return newMon(evoAt(sp === '@' ? RIVAL[S.starter] || 'axolune' : sp, sp === '@' || boost ? lv : 1), lv, { iv: T.flame || T.boss ? 9 : T.rival ? 8 : 5 }); }); }
