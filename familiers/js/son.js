/* Familiers — sons et musique : tout est synthétisé, compositions originales écrites en degrés de gamme */
'use strict';
let AC = null, busM = null, busS = null, noiseBuf = null;
const OPT = Object.assign({ mus: .7, sfx: .8 }, (() => { try { return JSON.parse(localStorage.getItem('familiers.opt')) || {}; } catch (e) { return {}; } })());
function saveOpt() { try { localStorage.setItem('familiers.opt', JSON.stringify(OPT)); } catch (e) { } if (AC) { busM.gain.value = OPT.mus; busS.gain.value = OPT.sfx; } }
function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); const lim = AC.createDynamicsCompressor(); lim.connect(AC.destination); busM = AC.createGain(); busS = AC.createGain(); busM.gain.value = OPT.mus; busS.gain.value = OPT.sfx; busS.connect(lim);
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; busM.connect(lp); lp.connect(lim); const d = AC.createDelay(1), fb = AC.createGain(), w = AC.createGain(); d.delayTime.value = .27; fb.gain.value = .3; w.gain.value = .22; lp.connect(d); d.connect(fb); fb.connect(d); d.connect(w); w.connect(lim);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * .5, AC.sampleRate); const q = noiseBuf.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1; } catch (e) { AC = null; } }
  if (AC && AC.state === 'suspended') AC.resume(); return AC;
}
function tone(f, d, type = 'square', vol = .06, delay = 0, slide = 0, bus = busS, t = 0) {
  if (!AC || f <= 0) return; const o = AC.createOscillator(), g = AC.createGain(), t0 = t || AC.currentTime + delay; o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t0 + d);
  g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + .008); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + d + .02);
}
function noise(d, vol = .1, freq = 1200, delay = 0, type = 'bandpass', slide = 0, bus = busS, t = 0) { if (!AC) return; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), t0 = t || AC.currentTime + delay; s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t0); if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq + slide), t0 + d); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); s.connect(f); f.connect(g); g.connect(bus); s.start(t0); s.stop(t0 + d + .02); }
const arp = (n, d, ty, v, st) => n.forEach((f, i) => tone(f, d, ty, v, i * st));
const SFX = {
  sel: () => tone(880, .05, 'square', .035), ok: () => { tone(660, .06); tone(990, .08, 'square', .05, .06); }, bump: () => tone(110, .08, 'square', .05), text: () => tone(460 + Math.random() * 90, .025, 'triangle', .03),
  hit: () => { noise(.14, .3, 900, 0, 'lowpass', -600); tone(200, .12, 'sawtooth', .07, 0, -140); }, big: () => { noise(.3, .5, 1500, 0, 'lowpass', -1300); tone(240, .25, 'sawtooth', .11, 0, -190); tone(70, .35, 'square', .09); }, weak: () => { noise(.08, .16, 500, 0, 'lowpass'); },
  faint: () => tone(520, .7, 'triangle', .1, 0, -460), heal: () => arp([523, 659, 784, 1046], .2, 'triangle', .09, .1), lvl: () => arp([523, 659, 784, 1046, 1318], .13, 'square', .05, .08), item: () => arp([659, 784, 988, 1318], .16, 'square', .05, .09),
  catch: () => arp([587, 740, 880, 1175, 1480], .2, 'square', .055, .11), wobble: () => { tone(180, .1, 'triangle', .1); tone(1400, .05, 'sine', .04, .02); }, throw: () => tone(400, .3, 'triangle', .07, 0, 600), alert: () => { tone(988, .08, 'square', .06); tone(1318, .14, 'square', .06, .08); }, run: () => noise(.3, .15, 700, 0, 'bandpass', 1800),
  door: () => { noise(.15, .14, 300, 0, 'lowpass'); tone(330, .12, 'triangle', .06, .05); }, step: () => noise(.05, .03, 700), grass: () => noise(.1, .07, 3000), flame: () => { noise(1.2, .25, 300, 0, 'lowpass', 1500); arp([392, 523, 659, 784, 1046, 1318], .5, 'triangle', .07, .13); }, charge: () => tone(120, 1.2, 'sawtooth', .05, 0, 900), boom: () => { noise(.9, .6, 2600, 0, 'lowpass', -2500); tone(90, .8, 'sine', .25, 0, -55); }, save: () => arp([784, 1046], .12, 'triangle', .07, .1), stat: up => { for (let i = 0; i < 4; i++) tone(up ? 400 + i * 130 : 800 - i * 130, .08, 'square', .04, i * .05); },
  braise: () => noise(.6, .3, 500, 0, 'bandpass', 1300), onde: () => { noise(.6, .3, 1600, 0, 'lowpass', -1200); arp([700, 500, 620], .1, 'sine', .07, .1); }, seve: () => { for (let i = 0; i < 5; i++) noise(.08, .16, 3400 + i * 300, i * .08); }, pierre: () => { for (let i = 0; i < 4; i++) { noise(.16, .4, 300, i * .12, 'lowpass'); } }, vent: () => noise(.6, .28, 700, 0, 'bandpass', 2600), foudre: () => { for (let i = 0; i < 6; i++) tone(1200 + Math.random() * 1600, .05, 'sawtooth', .06, i * .055, -700); noise(.4, .3, 4500, .1, 'highpass'); }, givre: () => arp([2093, 1760, 2349, 1976, 2637], .16, 'sine', .06, .06), ombre: () => { tone(140, .7, 'sawtooth', .08, 0, -70); tone(147, .7, 'sawtooth', .07, 0, -80); }, lumiere: () => arp([784, 988, 1175, 1568, 1976], .4, 'sine', .06, .06), normal: () => noise(.14, .2, 1400, 0, 'bandpass', 900),
};
/* Cri propre à chaque espèce, dérivé de son nom et de sa carrure */
function cry(sp, pitch = 1) { if (!AC) return; const n = [...sp].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7), big = SPECIES[sp].tot, f = (1250 - Math.min(950, big * 2.1) + n % 260) * pitch, ty = ['square', 'sawtooth', 'triangle'][n % 3], k = 2 + n % 3; for (let i = 0; i < k; i++) { const s = ((n >> i) % 7 - 3) * .13; tone(f * (1 + ((n >> (i + 2)) % 5 - 2) * .11), .13 + big / 4200, ty, .055, i * .1, f * s); tone(f * .5, .12, 'triangle', .05, i * .1, f * s * .4); } if (big > 300) noise(.4, .12, 260, .04, 'lowpass'); }

/* Partitions : 1 caractère = une croche. 1-7 degrés, 8 9 a b c = au-dessus, x y z = 5 6 7 en dessous, . tenue, - silence */
const SONGS = {
  titre: { bpm: 96, key: 62, min: 0, ch: [0, 4, 5, 3, 0, 4, 3, 4], lead: '5...8.7.|6.5.2...|3...6.5.|4.3.1...|5...8.9.|a.9.7...|8.6.4.5.|5.......', w: 'triangle', d: 1, arp: 1 },
  village: { bpm: 108, key: 67, min: 0, ch: [0, 5, 3, 4, 0, 5, 1, 4], lead: '3.5.6.5.|3.1.2.3.|4.6.8.6.|5...--5.|3.5.6.8.|7.6.3.5.|6.4.2.4.|3.2.1...', w: 'square', d: 1, arp: 2 },
  route: { bpm: 132, key: 65, min: 0, ch: [0, 3, 0, 4, 5, 3, 1, 4], lead: '1.351.35|6.5.4.3.|1.358.75|6.5.....|8.7.6.5.|6.4.8.6.|5.4.2.4.|5.6.7.9.', w: 'square', d: 2, arp: 2 },
  foret: { bpm: 84, key: 57, min: 1, ch: [0, 5, 3, 4, 0, 2, 5, 4], lead: '1..3..5.|4..3..1.|4..6..8.|7...5...|8..7..5.|5..7..9.|8..6..4.|5.......', w: 'triangle', d: 0, arp: 1 },
  port: { bpm: 144, key: 60, min: 0, ch: [0, 0, 3, 4, 0, 5, 1, 4], lead: '5.3.5.8.|7.6.5.3.|4.6.8.6.|5.4.2...|3.5.8.a.|9.8.6...|4.2.4.6.|5.7.9.7.', w: 'sawtooth', d: 3, arp: 3 },
  volcan: { bpm: 120, key: 52, min: 1, ch: [0, 0, 5, 6, 0, 3, 5, 4], lead: '1..1..3.|2.1.z...|6..5..3.|4..2..7.|8..7..5.|6.5.4.3.|6.6.8.6.|5...7...', w: 'sawtooth', d: 2, arp: 2 },
  neige: { bpm: 88, key: 69, min: 0, ch: [0, 2, 3, 0, 5, 2, 3, 4], lead: '8..5..3.|7..5..2.|6..4..1.|5.......|a..8..6.|9..7..5.|8..6..4.|5...9...', w: 'sine', d: 1, arp: 1 },
  nuit: { bpm: 92, key: 55, min: 1, ch: [0, 5, 2, 6, 3, 0, 5, 4], lead: '5...3.1.|6...5.3.|7...5.3.|2...4...|6.5.4.1.|3.1.y...|1.3.6.8.|7.......', w: 'triangle', d: 1, arp: 1 },
  aube: { bpm: 104, key: 62, min: 0, ch: [0, 4, 5, 3, 0, 4, 3, 0], lead: '5...8...|7.8.9...|a...8.6.|8.6.4...|5.8.a.c.|b.a.9.7.|8.6.8.9.|8.......', w: 'triangle', d: 1, arp: 1 },
  maison: { bpm: 100, key: 65, min: 0, ch: [0, 3, 1, 4], lead: '3.1.x.1.|4.3.1...|2.4.6.4.|3.2.z...', w: 'triangle', d: 0, arp: 2 },
  repos: { bpm: 92, key: 72, min: 0, ch: [0, 5, 3, 4], lead: '5.3.1.3.|6...5.3.|4.6.8.6.|5...7...', w: 'sine', d: 0, arp: 1 },
  sanct: { bpm: 112, key: 57, min: 1, ch: [0, 6, 5, 4, 0, 2, 3, 4], lead: '1.5.1.5.|2.4.7.4.|1.3.6.3.|2.5.7...|8.5.3.5.|7.5.2.5.|6.4.1.4.|5.6.7.9.', w: 'square', d: 2, arp: 2 },
  sauvage: { bpm: 164, key: 57, min: 1, ch: [0, 0, 5, 6, 0, 0, 3, 4], lead: '1.1.3.5.|4.3.1.z.|6.6.5.3.|4.5.7...|8.8.7.5.|6.5.3.5.|4.6.8.6.|7.5.7.9.', w: 'square', d: 3, arp: 3, b: 2 },
  dresseur: { bpm: 172, key: 59, min: 1, ch: [0, 6, 5, 6, 0, 2, 3, 4], lead: '5.8.7.5.|4.2.4.7.|6.5.3.5.|7...9...|a.9.8.5.|7.5.2.7.|6.8.6.4.|5.7.9.7.', w: 'square', d: 3, arp: 3, b: 2 },
  gardien: { bpm: 176, key: 52, min: 1, ch: [0, 0, 5, 5, 3, 3, 4, 4], lead: '1.3.5.8.|7.8.5.3.|6.8.a.8.|6.5.3...|4.6.8.b.|a.8.6.4.|7.9.7.5.|7.9.b.9.', w: 'sawtooth', d: 3, arp: 3, b: 2 },
  boss: { bpm: 168, key: 50, min: 1, ch: [0, 5, 0, 6, 3, 0, 1, 4], lead: '8...7.5.|6...5.3.|1.3.5.3.|2.4.7...|b.a.8.6.|a.8.5.3.|2.4.6.9.|9.7.5.7.', w: 'sawtooth', d: 3, arp: 3, b: 2 },
  evo: { bpm: 150, key: 60, min: 0, ch: [0, 1, 2, 3, 4, 4], lead: '13513513|24624624|35735735|46846846|57957957|57957957', w: 'triangle', d: 2, arp: 3 },
  victoire: { bpm: 140, key: 65, min: 0, ch: [0, 3, 4, 0], lead: '5.5.5.8.|a.8.6.8.|9.7.9.b.|a.8.5.8.', w: 'square', d: 2, arp: 2 },
};
const DEG = { x: -3, y: -2, z: -1, 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 8, a: 9, b: 10, c: 11 }, SCL = [[0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10]];
let song = null, songName = '', step = 0, nextT = 0, songT = 0;
const hz = m => 440 * 2 ** ((m - 69) / 12), dg = (s, d) => s.key + SCL[s.min][((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
function music(n) { if (songName === n) return; songName = n; song = SONGS[n] ? { ...SONGS[n], L: SONGS[n].lead.replace(/\|/g, '') } : null; step = 0; if (AC) nextT = AC.currentTime + .06; }
setInterval(() => {
  if (!AC || AC.state !== 'running' || !song || document.hidden) return; if (nextT < AC.currentTime - .3) nextT = AC.currentTime + .05;
  while (nextT < AC.currentTime + .15) {
    const s = song, len = 30 / s.bpm, i = step % s.L.length, bar = i >> 3, b = i % 8, loop = Math.floor(step / s.L.length), ch = s.ch[bar % s.ch.length], c = s.L[i];
    if (c in DEG) { let k = 1; while (s.L[i + k] === '.' && k < 8) k++; const m = dg(s, DEG[c]), up = loop % 4 === 3 ? 12 : 0; if (loop % 4 !== 2 || s.b) { tone(hz(m + up), len * k * .95, s.w, s.w === 'sine' || s.w === 'triangle' ? .085 : .034, 0, 0, busM, nextT); tone(hz(m + up) * 1.004, len * k * .9, 'triangle', .03, 0, 0, busM, nextT); } }
    if (s.b ? b % 1 === 0 : b % 4 === 0 || (s.arp > 1 && b % 4 === 3)) tone(hz(dg(s, ch + (s.b && b % 4 === 3 ? 4 : 0)) - 24), len * (s.b ? .8 : 2), 'triangle', s.b ? .1 : .12, 0, 0, busM, nextT);
    const pat = [0, 2, 4, 7, 4, 2, 4, 2][b]; if (s.arp > 1 || b % 2 === 0) tone(hz(dg(s, ch + pat) - (s.key > 64 ? 12 : 0)), len * (s.arp === 1 ? 2.4 : .8), s.arp === 3 ? 'square' : 'triangle', s.arp === 3 ? .012 : .035, 0, 0, busM, nextT);
    if (s.d && b % 4 === 0) { tone(110, .12, 'sine', .12, 0, -70, busM, nextT); } if (s.d > 1 && b % 4 === 2) noise(.1, .07, 1900, 0, 'bandpass', 0, busM, nextT); if (s.d > 2 || (s.d && b % 2)) noise(.03, .025, 7000, 0, 'highpass', 0, busM, nextT);
    step++; nextT += len;
  }
}, 40);
