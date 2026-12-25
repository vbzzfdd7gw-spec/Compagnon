/* Familiers — atelier de sculpture : calcule les maillages en tâche de fond, sans écran */
'use strict';
const faux = new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : faux, set: () => true, apply: () => faux });
self.document = { createElement: () => ({ getContext: () => faux, style: {}, addEventListener() { } }), createElementNS: () => ({ style: {}, addEventListener() { } }) };
self.window = self;
importScripts('vendor/three.js', 'monstres.js', 'moteur3d.js', 'modeles3d.js');
onmessage = e => { const sp = e.data; try { const a = new V3.Atelier(); MODELES[sp](a); const g = a.sculpter(), T = []; for (const L of g) if (L) for (const k in L) T.push(k === 'index' ? L[k].buffer : L[k][0].buffer); postMessage({ sp, g }, T); } catch (x) { postMessage({ sp, g: null, x: String(x) }); } };
