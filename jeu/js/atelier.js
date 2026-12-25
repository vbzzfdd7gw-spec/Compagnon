/* L'atelier : construire, essayer et partager ses propres niveaux. */
(function(){
'use strict';
const T=THREE,{Monde}=Moteur,{THEMES,C}=Decor,J=window.JEU,$=s=>document.querySelector(s);
/* Une case fait 2 × 1 × 2. Chaque pièce a une lettre, utilisée dans le code partagé. */
const PIECES=[
  ['b','Bloc'],['x','Gomme'],['g','Glace'],['r','Rebond'],['t','Fendu'],['c','Clignote'],['m','Mobile ↔'],['n','Mobile ↕'],['l','Lave'],['s','Glouton'],['o','Boulet'],['h','Hélice'],['v','Vent'],['p','Pièce'],['q','Gemme'],['f','Drapeau'],['d','Départ'],['a','Arrivée']
];
const PLEIN='bgrtcmnfda';
let cases=new Map(),theme=0,nom='Mon niveau',place=0,outil='b',etage=0,hist=[],actif=false;
const cible=new T.Vector3(0,1,0);let but=new T.Vector3(0,1,0),yaw=0.6,tang=0.7,dist=22;
const cle=(x,y,z)=>x+','+y+','+z;
const grille=new T.GridHelper(80,40,0xffffff,0xffffff);grille.material.transparent=true;grille.material.opacity=0.32;grille.visible=false;grille.position.set(1,0,1);J.scene.add(grille);
const curseur=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.04,1.04,2.04)),new T.LineBasicMaterial({color:0xffffff}));curseur.visible=false;J.scene.add(curseur);

const EXEMPLE='PC1|0|Mon niveau|d0,0,0;b1,0,0;b0,0,-1;b1,0,-1;p0,1,-3;b0,0,-4;b1,0,-4;b0,0,-5;s1,1,-5;b1,0,-5;m0,1,-8;p0,2,-8;r0,1,-11;b0,4,-14;b1,4,-14;q1,5,-14;f0,4,-15;b1,4,-15;t0,5,-18;t0,6,-20;b0,6,-22;b1,6,-22;a0,6,-23';
function code(){return'PC1|'+theme+'|'+nom.replace(/[|;]/g,' ')+'|'+[...cases].map(([k,t])=>t+k).join(';');}
function decode(s){const p=String(s).trim().split('|');if(p[0]!=='PC1'||p.length<4)return null;const m=new Map();for(const e of p.slice(3).join('|').split(';')){const q=/^([a-z])(-?\d+),(-?\d+),(-?\d+)$/.exec(e.trim());if(!q||!PIECES.some(x=>x[0]===q[1]))continue;const [x,y,z]=[+q[2],+q[3],+q[4]];if(Math.abs(x)>60||y<0||y>60||Math.abs(z)>60||m.size>=900)continue;m.set(cle(x,y,z),q[1]);}
  return m.size?{theme:Math.max(0,Math.min(THEMES.length-1,parseInt(p[1])||0)),nom:p[2].slice(0,22)||'Mon niveau',cases:m}:null;}
function garde(){J.ecrire('pc2_a'+place,code());}
function charge(i){place=i;const d=decode(J.lire('pc2_a'+i,null)||(i===0?EXEMPLE:'PC1|'+(i%5)+'|Niveau '+(i+1)+'|d0,0,0;b1,0,0;b0,0,-1;b1,0,-1'));cases=d.cases;theme=d.theme;nom=d.nom;hist=[];}

function niveau(essai){
  const bl=[],mots=[];let dep=null,arr=0;
  for(const [k,t] of cases){
    const [x,y,z]=k.split(',').map(Number),X=x*2+1,Z=z*2+1,Y=y+1,b=o=>bl.push(Object.assign({x:X,y:Y,z:Z,w:2,h:1,d:2,nu:true},o));
    switch(t){
      case'b':b({t:'bloc'});break;case'g':b({t:'glace'});break;case'r':b({t:'rebond',f0:20});break;case't':b({t:'tombe'});break;
      case'c':b({t:'clignote',per:3,ph:((x+z)%2+2)%2*0.5});break;
      case'm':b({t:'bloc',mv:['x',3,1.2,0]});break;case'n':b({t:'bloc',mv:['y',2,1.2,0]});break;
      case'l':b({t:'lave',y:y+0.7,h:0.7});break;
      case's':bl.push({t:'slime',x:X,y,z:Z,mv:['x',1.2,1.8,0]});break;
      case'o':bl.push({t:'boule',x:X,y:y+0.8,z:Z,r:0.8,mv:['x',3,1.8,0]});break;
      case'h':bl.push({t:'barre',x:X,y,z:Z,len:3.4,v:1.4,bras:2});break;
      case'v':bl.push({t:'vent',x:X,y,z:Z,w:2,d:2,h:8});break;
      case'p':bl.push({t:'piece',x:X,y:y+0.7,z:Z});break;case'q':bl.push({t:'gemme',x:X,y:y+0.9,z:Z});break;
      case'f':b({t:'drapeau'});break;case'a':b({t:'arrivee'});arr++;break;
      case'd':b({t:'bloc',col:'#ffffff'});dep={x:X,y:Y,z:Z};break;
    }
  }
  return{nom,blocs:bl,chemin:[],mots,depart:dep||{x:1,y:3,z:1},fond:-9,okD:!!dep,okA:arr>0};
}
function redessine(){const n=niveau();J.mode='atelier';J.monde=new Monde(n,{});J.decor.batir(J.monde,theme,{fond:false});J.lumiere(theme);}
function ouvre(){actif=true;J.heros.montre(false);J.heros.ami.visible=false;J.ombre.visible=false;J.spectre.montre(false);J.part.l.length=0;grille.visible=true;redessine();Son.musique('menu');J.montre('atelier');interfaceMaj();J.decalage(0,0);}
function ferme(){actif=false;grille.visible=curseur.visible=false;J.heros.ami.visible=true;J.heros.montre(true);}
function interfaceMaj(){
  const p=$('#aPlaces');p.textContent='';for(let i=0;i<3;i++){const b=document.createElement('button');b.textContent=i+1;b.setAttribute('role','tab');b.setAttribute('aria-label','Niveau '+(i+1));b.setAttribute('aria-selected',String(i===place));b.onclick=()=>{Son.joue('clic');garde();charge(i);etage=0;but.set(1,1,0);redessine();interfaceMaj();};p.append(b);}
  $('#aEtage').textContent=etage;grille.position.y=etage+0.01;
  document.querySelectorAll('#aPalette button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.t===outil)));
}
/* Dessins de la palette */
function palette(){
  const z=$('#aPalette'),im=J.photos(PIECES.map(([t,n])=>({id:t,f:m=>dessinPiece(m,t)})),'atelier');
  for(const [t,n] of PIECES){const b=document.createElement('button');b.dataset.t=t;const c=document.createElement('canvas');c.width=152;c.height=140;c.getContext('2d').drawImage(im[t],0,0);b.append(c,n);b.onclick=()=>{outil=t;Son.joue('clic');interfaceMaj();$('#aAide').textContent=AIDE[t]||'Touche la grille pour poser, touche un bloc pour empiler.';};z.append(b);}
}
const AIDE={x:'Touche une pièce pour l’enlever.',d:'Le départ : un seul par niveau.',a:'L’arrivée : pose-la au bout du parcours.',m:'Elle glisse de gauche à droite sur 3 cases.',n:'Elle monte et descend toute seule.',f:'Un point de sauvegarde pour les longs niveaux.',c:'Elle disparaît et revient.',t:'Elle tombe quand on marche dessus.',v:'Un courant d’air qui soulève le joueur.',s:'Saute-lui sur la tête pour l’écraser.',h:'Une hélice qui tourne : il faut sauter par-dessus.',o:'Un boulet qui roule de gauche à droite.',l:'Aïe, ça brûle !'};
function dessinPiece(m,t){
  const G=Decor.G,cube=(a,b)=>m.boite(0,0,0,2,1.1,2,0.2,a,b);
  switch(t){
    case'b':cube('#c98a58','#8a5636');m.boite(0,0.42,0,2.1,0.34,2.1,0.15,'#74d14c','#5cbc3f');break;
    case'x':m.boite(0,0,0,0.5,2.2,0.4,0.15,'#ff6152','#cc3535',0.6);m.forme(G.cyl,0,0,0,0.5,2.4,0.5,'#ff6152','#cc3535',0,0,Math.PI/2);break;
    case'g':cube('#d4f5ff','#8edcf7');break;case'r':m.boite(0,-0.2,0,2,0.7,2,0.2,'#3b3566','#231f45');m.boite(0,0.3,0,1.8,0.5,1.8,0.22,'#ff6fb5','#e0367f');break;
    case't':m.boite(-0.55,0,0,0.95,0.8,2,0.12,'#d9a066','#8f5a35',0.05);m.boite(0.55,-0.1,0,0.95,0.8,2,0.12,'#d9a066','#8f5a35',-0.08);break;
    case'c':cube('#5cf0f5','#1aa3b8');break;
    case'm':case'n':m.boite(0,0,0,2,0.6,2,0.2,'#ffd84a','#f0a51e');for(const s of [1,-1])t==='m'?m.forme(G.cone4,s*1.4,0,0,0.6,0.5,0.6,'#ffffff','#ffffff',0,0,-s*Math.PI/2):m.forme(G.cone4,0,s*0.85,0,0.7,0.5,0.7,'#ffffff','#ffffff',s<0?Math.PI:0);break;
    case'l':m.boite(0,0,0,2,0.8,2,0.2,'#ffb52e','#f0400f');break;
    case's':m.boite(0,0,0,1.5,1.1,1.4,0.45,'#ff7ab0','#ff7ab0');for(const s of [1,-1]){m.boite(s*0.32,0.15,0.68,0.34,0.42,0.1,0.05,'#ffffff');m.boite(s*0.3,0.12,0.74,0.16,0.24,0.06,0.03,'#1b1d3a');}break;
    case'o':m.forme(G.bille,0,0,0,1.5,1.5,1.5,'#6a5f8c','#2a2342');for(let i=0;i<6;i++){const a=i*Math.PI/3;m.forme(G.cone,Math.sin(a)*0.9,Math.cos(a)*0.9,0.1,0.4,0.5,0.4,'#f2f4ff','#a3a9cc',0,0,-a);}break;
    case'h':m.forme(G.cyl,0,-0.1,0,0.6,1.2,0.6,'#5b5488','#2a2550');for(let i=-2;i<3;i++)m.boite(i*0.6,0.35,0,0.62,0.4,0.4,0.1,i%2?'#ffffff':'#ff4b45');break;
    case'v':m.forme(G.cyl,0,-0.7,0,1.7,0.35,1.7,'#ffffff','#9fb4de');for(const [a,h] of [[-0.45,0.2],[0.05,0.6],[0.5,0.1]])m.forme(G.cone4,a,h,0,0.4,0.9,0.4,'#bfe6ff','#7fbdf0');break;
    case'p':m.forme(new T.CylinderGeometry(0.8,0.8,0.26,20),0,0,0,1,1,1,'#ffc51f','#ffc51f',Math.PI/2);m.boite(0,0,0,0.24,0.7,0.4,0.05,'#e89a00');break;
    case'q':m.forme(G.octa,0,0,0,1.5,2,1.5,'#ffb0d6','#e02f86',0,0.4);break;
    case'f':m.boite(0,-0.7,0,1.8,0.35,1.8,0.12,'#ffffff','#d8def2');m.forme(G.cyl,-0.4,0.3,0,0.14,2,0.14,'#c7cfe6');m.boite(0.25,0.85,0,1.2,0.75,0.1,0.04,'#2fd07a','#1b9350');break;
    case'd':m.boite(0,-0.5,0,2,0.6,2,0.2,'#ffffff','#c7cfe6');m.boite(0,0.55,0,0.9,0.8,0.8,0.2,'#f1c27d');m.boite(0,0.9,0,0.95,0.28,0.86,0.12,'#4a2f1b');break;
    case'a':m.boite(0,-0.7,0,2,0.35,2,0.14,'#ffd23f','#f0a51e');m.forme(Decor.geoEtoile,0,0.35,0,0.95,0.95,0.95,'#ffe06a','#ffb81f');break;
  }
}
/* Viser une case avec le doigt ou la souris */
const ray=new T.Raycaster(),pt=new T.Vector2();
function vise(e){
  const b=J.R.domElement.getBoundingClientRect();pt.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(pt,J.cam);const o=ray.ray.origin,d=ray.ray.direction;let best=null;
  for(const [k,t] of cases){const [x,y,z]=k.split(',').map(Number);let a=0,q=1e9,face=null,ok=true;const lo=[x*2,y,z*2],hi=[x*2+2,y+1,z*2+2],O=[o.x,o.y,o.z],D=[d.x,d.y,d.z];
    for(let i=0;i<3;i++){let m=(lo[i]-O[i])/D[i],n=(hi[i]-O[i])/D[i],f=-1;if(m>n){[m,n]=[n,m];f=1;}if(m>a){a=m;face=[i,f];}q=Math.min(q,n);if(a>q){ok=false;break;}}
    if(ok&&face&&(!best||a<best.a))best={a,c:[x,y,z],face,k};}
  const ts=(etage-o.y)/d.y;
  if(best&&(ts<0||best.a<ts+0.01||outil==='x')){const v=best.c.slice();v[best.face[0]]+=best.face[1];return{k:best.k,v};}
  if(ts>0&&ts<150){const p=ray.ray.at(ts,new T.Vector3());return{k:null,v:[Math.floor(p.x/2),etage,Math.floor(p.z/2)]};}
  return best?{k:best.k,v:best.c}:null;
}
function pose(e){
  const c=vise(e);if(!c)return;const av=new Map(cases);
  if(outil==='x'){if(!c.k)return;if(cases.get(c.k)==='d'){J.bulle('Le départ se déplace, il ne s’efface pas');Son.joue('non');return;}cases.delete(c.k);Son.joue('ecroule');}
  else{const [x,y,z]=c.v;if(y<0||y>60||Math.abs(x)>38||Math.abs(z)>38){Son.joue('non');return;}if(cases.size>=900){J.bulle('Ton niveau est plein : 900 pièces !');return;}
    if(outil==='d')for(const [k,t] of [...cases])if(t==='d')cases.set(k,'b');
    cases.set(cle(x,y,z),outil);Son.joue('pose');but.lerp(new T.Vector3(x*2+1,y+1,z*2+1),0.35);J.part.jet(x*2+1,y+0.6,z*2+1,['#ffffff','#ffd23f'],8,{f:4,haut:3,d:0.4});}
  hist.push(av);if(hist.length>60)hist.shift();garde();redessine();
}
const doigts=new Map();let parcouru=0,pince=0;
const A={
  get cible(){return cible;},
  ouvre(){charge(place);etage=0;but.set(1,2,-6);cible.copy(but);ouvre();},
  bas(e){try{J.R.domElement.setPointerCapture(e.pointerId);}catch(_){}doigts.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button});if(doigts.size===1)parcouru=0;else parcouru=99;pince=0;},
  bouge(e){
    const d=doigts.get(e.pointerId);if(!d){if(e.pointerType==='mouse')montreCurseur(e);return;}
    const dx=e.clientX-d.x,dy=e.clientY-d.y;d.x=e.clientX;d.y=e.clientY;parcouru+=Math.abs(dx)+Math.abs(dy);
    if(doigts.size>=2){const [a,b]=[...doigts.values()],l=Math.hypot(a.x-b.x,a.y-b.y);if(pince)dist=Math.max(7,Math.min(60,dist*pince/l));pince=l;glisse(dx/2,dy/2);}
    else if(d.b===2||e.shiftKey)glisse(dx,dy);
    else if(parcouru>9){yaw-=dx*0.007;tang=Math.max(0.12,Math.min(1.45,tang+dy*0.006));}
  },
  haut(e){const d=doigts.get(e.pointerId);doigts.delete(e.pointerId);if(d&&parcouru<=9&&e.type==='pointerup'&&d.b!==2)pose(e);},
  zoom(v){dist=Math.max(7,Math.min(60,dist*(1+v*0.001)));},
  anime(dt,cam){
    const J2=J.monde;J2.t+=dt;for(const b of J2.solides)if(b.t==='tombe')b.f=0;J2.place(dt);
    cible.lerp(but,Math.min(1,dt*8));const c=Math.cos(tang),D=dist*(J.W<J.H?1.35:1);cam.position.set(cible.x+Math.sin(yaw)*c*D,cible.y+Math.sin(tang)*D,cible.z+Math.cos(yaw)*c*D);if(cam.position.y<-7)cam.position.y=-7;cam.lookAt(cible);J.decalage(0,0);
  }
};
function glisse(dx,dy){const k=dist*0.0016,s=Math.sin(yaw),c=Math.cos(yaw);but.x+=(-dx*c-dy*s)*k;but.z+=(dx*s-dy*c)*k;but.x=Math.max(-70,Math.min(70,but.x));but.z=Math.max(-70,Math.min(70,but.z));}
function montreCurseur(e){const c=vise(e);curseur.visible=!!c&&actif;if(!c)return;const v=outil==='x'&&c.k?c.k.split(',').map(Number):c.v;curseur.position.set(v[0]*2+1,v[1]+0.5,v[2]*2+1);curseur.material.color.set(outil==='x'?'#ff6152':'#ffffff');}
const clic=(id,f)=>$(id).addEventListener('click',()=>{Son.reveille();Son.joue('clic');f();});
const etg=d=>{etage=Math.max(0,Math.min(60,etage+d));but.y=etage+1;interfaceMaj();};
clic('#aMonte',()=>etg(1));clic('#aDescend',()=>etg(-1));
clic('#aQuitter',()=>{garde();ferme();J.accueil();});
clic('#aEssayer',essaie);
function essaie(){const n=niveau(true);if(!n.okA){J.bulle('Il manque l’arrivée : choisis l’étoile dans la barre du bas');Son.joue('non');return;}garde();ferme();J.voile(()=>{J.lancePerso(n,theme,retour);});}
function retour(rejouer){if(rejouer){J.lancePerso(niveau(true),theme,retour);return;}ouvre();}
clic('#aPlus',()=>{$('#aNom').value=nom;$('#aTheme').value=theme;$('#aCode').value=code();$('#aInfo').textContent=cases.size+' pièces posées sur 900.';J.montre('aOptions');$('#atelier').hidden=false;});
clic('#aFerme',()=>{J.montre('atelier');});
THEMES.forEach((t,i)=>{const o=document.createElement('option');o.value=i;o.textContent=t.nom;$('#aTheme').append(o);});
$('#aNom').addEventListener('input',e=>{nom=e.target.value.trim()||'Mon niveau';garde();$('#aCode').value=code();});
$('#aTheme').addEventListener('change',e=>{theme=+e.target.value;garde();redessine();$('#aCode').value=code();});
clic('#aCopier',()=>{const z=$('#aCode');z.value=code();const ok=()=>{$('#aInfo').textContent='Code copié. Envoie-le à un copain !';},non=()=>{z.focus();z.select();$('#aInfo').textContent='Le code est sélectionné : copie-le à la main.';};try{navigator.clipboard.writeText(z.value).then(ok,non);}catch(e){non();}});
clic('#aCharger',()=>{const d=decode($('#aCode').value);if(!d){$('#aInfo').textContent='Ce code ne marche pas. Il doit commencer par PC1.';Son.joue('non');return;}hist.push(new Map(cases));cases=d.cases;theme=d.theme;nom=d.nom;if(![...cases.values()].includes('d'))cases.set('0,0,0','d');garde();redessine();$('#aNom').value=nom;$('#aTheme').value=theme;$('#aInfo').textContent='Niveau « '+nom+' » chargé.';});
let sur=0;clic('#aVider',()=>{if(Date.now()-sur>3000){sur=Date.now();$('#aInfo').textContent='Appuie encore une fois pour tout effacer.';return;}sur=0;hist.push(new Map(cases));cases=new Map([['0,0,0','d'],['1,0,0','b'],['0,0,-1','b'],['1,0,-1','b']]);garde();redessine();$('#aInfo').textContent='Tout est effacé. Annuler le ramène.';});
/* Annuler */
const an=document.createElement('button');an.className='b nuit petit';an.id='aAnnuler';an.textContent='Annuler';$('#aPlus').before(an);
function annule(){if(!hist.length){J.bulle('Rien à annuler');return;}cases=hist.pop();garde();redessine();}
clic('#aAnnuler',annule);
addEventListener('keydown',e=>{if(J.etat!=='atelier'||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();annule();}const p={KeyW:[0,30],KeyS:[0,-30],KeyA:[30,0],KeyD:[-30,0],ArrowUp:[0,30],ArrowDown:[0,-30],ArrowLeft:[30,0],ArrowRight:[-30,0]}[e.code];if(p&&!e.ctrlKey&&!e.metaKey){e.preventDefault();glisse(p[0],p[1]);}if(e.code==='PageUp')etg(1);if(e.code==='PageDown')etg(-1);});
let fait=false;const o0=A.ouvre;A.ouvre=()=>{if(!fait){fait=true;palette();}o0();};
A.decode=decode;A.niveau=niveau;
window.Atelier=A;
})();
