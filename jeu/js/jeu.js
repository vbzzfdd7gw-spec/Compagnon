/* Chef d'orchestre : écrans, commandes, caméra, sauvegarde. */
(function(){
'use strict';
const T=THREE,{Monde,P}=Moteur,{THEMES,Scene3D,Particules,C}=Decor,{COULEURS,CHAPEAUX,AMIS,TRAINEES,VISAGES,Heros}=Garderobe,N=Niveaux.liste;
const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
const borne=(x,a,b)=>Math.max(a,Math.min(b,x));

/* ---------- Sauvegarde (dans le navigateur) ---------- */
const lire=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}};
const ecrire=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const LOOK={nom:'Champion',haut:'#3b82f6',bas:'#1e3a8a',peau:'#f1c27d',cheveux:'#4a2f1b',visage:'sourire',chapeau:'aucun',ami:'aucun',trainee:'aucun'};
let S=lire('pc2',null),cadeau=false;
if(!S){ // première fois, ou ancienne version du jeu : on reprend le pseudo et les couleurs
  const v=lire('pc_look',null),r=lire('pc_best',null);S={look:{...LOOK},pieces:r!=null?100:0,achats:[],niv:{},tour:0,reglages:{}};cadeau=r!=null;
  if(v){S.look.nom=v.name||LOOK.nom;S.look.haut=v.shirt||LOOK.haut;S.look.bas=v.pants||LOOK.bas;S.look.peau=v.skin||LOOK.peau;}
  if(lire('pc_muted',false))S.reglages={musique:false,bruits:false};
}
S.look={...LOOK,...S.look};S.reglages={musique:true,bruits:true,facile:false,camera:true,fantome:true,qualite:'auto',...S.reglages};
const sauve=()=>ecrire('pc2',S);
const niv=i=>S.niv[i]||{};
const etoiles=i=>{const n=niv(i);return[!!n.fait,(n.gem||[]).filter(Boolean).length>=3,n.temps!=null&&n.temps<=N[i].cible];};
const totalEtoiles=()=>N.reduce((a,_,i)=>a+etoiles(i).filter(Boolean).length,0);
const ouvert=i=>i===0||N[i].libre||!!niv(i-1).fait||!!niv(i).fait;
const dernier=()=>{for(let i=0;i<N.length;i++)if(ouvert(i)&&!niv(i).fait)return i;return N.length-1;};

/* ---------- Rendu ---------- */
const vue=$('#vue'),R=new T.WebGLRenderer({canvas:vue,antialias:true,powerPreference:'high-performance'});
R.outputEncoding=T.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,0.15,700);
const hemi=new T.HemisphereLight(0xffffff,0x8a7fb0,0.7),soleil=new T.DirectionalLight(0xffffff,0.95);
soleil.castShadow=true;soleil.shadow.bias=-0.0006;soleil.shadow.normalBias=0.035;Object.assign(soleil.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:110});soleil.shadow.mapSize.set(2048,2048);scene.add(hemi,soleil,soleil.target);
const decor=new Scene3D(scene),part=new Particules(scene,260),heros=new Heros(scene),spectre=new Heros(scene,true);spectre.montre(false);
const ombre=new T.Mesh(new T.PlaneGeometry(1.5,1.5),new T.MeshBasicMaterial({map:Decor.texOmbre,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));ombre.rotation.x=-Math.PI/2;scene.add(ombre);
heros.tenue(S.look);
let W=1,H=1,palier=0;
const ratio=()=>{const d=window.devicePixelRatio||1,q=S.reglages.qualite;return q==='rapide'?Math.min(d,1):Math.min(d,palier===0?2:palier===1?1.35:1);};
function taille(){W=vue.clientWidth||innerWidth;H=vue.clientHeight||innerHeight;R.setPixelRatio(ratio());R.setSize(W,H,false);cam.aspect=W/H;cam.fov=cam.aspect<0.8?72:cam.aspect<1.2?64:56;cam.updateProjectionMatrix();}
function qualite(){const o=!(S.reglages.qualite==='rapide'||(S.reglages.qualite==='auto'&&palier>1));if(soleil.castShadow!==o)soleil.castShadow=o;taille();}
new ResizeObserver(taille).observe(vue);
function lumiere(i){const th=THEMES[i];hemi.color.copy(C(th.bas)).lerp(new T.Color(1,1,1),0.55);hemi.groundColor.copy(C(th.flanc)).lerp(new T.Color(1,1,1),0.15);hemi.intensity=th.ciel;soleil.color.copy(C(th.soleil));soleil.intensity=th.sol;}

/* ---------- État ---------- */
let etat='titre',monde=null,no=-1,mode='niveau',tour=null,chrono=0,acc=0,serie=0,tSerie=0,chemin=[],kChemin=0,film=[],filmLu=null,tFilm=0,haut=0,retourAtelier=null,ralenti=0;
const camera={yaw:0,ref:0,v:0,plus:0,ys:0,main:false,tang:0.42,dist:10,cible:new T.Vector3(0,1.5,0),d:10,libre:9,secousse:0};
const demo=Niveaux.Chantier().debut(8,8).n(3,-3,0.8,4,4).n(2.5,3,1.2,4,4,{p:'un'}).n(2.5,3,1,4,4,{mv:['r',1.5,1]}).n(3,-4,1.4,7,7).barre(2.8,1.2).fin();demo.nom='vitrine';demo.loin=30;
function vitrine(){
  const th=N[dernier()].monde;no=-1;mode='vitrine';monde=new Monde(demo,{});decor.batir(monde,th);lumiere(th);monde.p.cap=0;chemin=[];spectre.montre(false);heros.danse=false;heros.montre(true);
  part.l.length=0;camera.yaw=0.12;camera.tang=0.16;camera.cible.set(0,1.15,0);camera.d=camera.dist=7;Son.musique('menu');
}

/* ---------- Écrans ---------- */
const ECRANS=['titre','mondes','boutique','reglages','pause','victoire','finTour','atelier','aOptions'];
let avantReglages='titre';
function montre(id){
  for(const e of ECRANS)$('#'+e).hidden=e!==id;
  etat=id;const jeu=id==='jeu';$('#hud').hidden=!(jeu||id==='pause');$('#tactile').hidden=!(jeu&&tactile);document.body.classList.toggle('tact',tactile);
  majSolde();for(const k in touches)touches[k]=false;joy.x=joy.y=0;knob.style.transform='';
}
function majSolde(){$$('[data-pieces]').forEach(e=>e.textContent=S.pieces);$$('[data-etoiles]').forEach(e=>e.textContent=totalEtoiles()+'/'+N.length*3);}
function voile(f){const v=$('#voile');v.classList.add('on');setTimeout(()=>{f();requestAnimationFrame(()=>requestAnimationFrame(()=>v.classList.remove('on')));},230);}
let tb=0;function bulle(t){const b=$('#bulle');b.textContent=t;b.classList.add('on');clearTimeout(tb);tb=setTimeout(()=>b.classList.remove('on'),2400);}
let ta=0;function annonce(t,pt,ms){const a=$('#annonce');a.textContent='';if(pt){const s=document.createElement('small');s.textContent=pt;a.append(s);}a.append(t);a.classList.add('on');clearTimeout(ta);ta=setTimeout(()=>a.classList.remove('on'),ms||1500);}
const fmt=t=>{const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(1);};
function accueil(){voile(()=>{if(mode!=='vitrine'||!monde)vitrine();montre('titre');});}

function listeNiveaux(){
  const l=$('#listeMondes');l.textContent='';
  // Pour ceux qui ont déjà commencé, les nouveaux mondes d'abord
  const ordre=THEMES.map((_,m)=>m);if(niv(0).fait&&!niv(9).fait)ordre.unshift(...ordre.splice(5));
  ordre.forEach(m=>{const th=THEMES[m];
    const s=document.createElement('section');s.className='monde';const h=document.createElement('h3');h.textContent=th.nom;const d=document.createElement('div');s.append(h,d);l.append(s);
    N.forEach((n,i)=>{if(n.monde!==m)return;const b=document.createElement('button'),o=ouvert(i),e=etoiles(i);b.className='niv'+(o?'':' ferme');b.style.setProperty('--t',th.dessus);b.style.backgroundImage='url(img/n'+(i+1)+'.jpg)';
      b.innerHTML='<b></b>'+(o?'<span class="et3">'+e.map(x=>'<svg class="'+(x?'on':'')+'"><use href="#i-etoile"/></svg>').join('')+'</span>':'<span class="cad"><svg><use href="#i-cadenas"/></svg></span>')+(niv(i).temps!=null?'<span class="rec">'+fmt(niv(i).temps)+'</span>':n.neuf&&o?'<span class="rec neuf">Nouveau</span>':'');
      b.querySelector('b').textContent=(i+1)+'. '+n.nom;b.setAttribute('aria-label',n.nom+(o?', '+e.filter(Boolean).length+' étoiles sur 3':', verrouillé'));
      b.onclick=()=>{if(!o){Son.joue('non');bulle('Termine « '+N[i-1].nom+' » pour ouvrir ce niveau');return;}Son.joue('clic');voile(()=>lance(i));};d.append(b);});
  });
}

/* ---------- Lancer une partie ---------- */
function prepare(n,th){
  monde=new Monde(n,{facile:S.reglages.facile});decor.batir(monde,th);lumiere(th);chemin=n.chemin||[];kChemin=0;
  chrono=0;acc=0;serie=0;film=[];tFilm=0;haut=0;ralenti=0;part.l.length=0;monde.p.cap=Math.PI;heros.g.rotation.y=Math.PI;heros.danse=false;heros.montre(true);heros.amiPos.set(0,-99,0);
  camera.yaw=0;place();camera.d=camera.dist=cam.aspect<0.8?12.5:10.5;camera.libre=9;
  $('#astuce').classList.remove('on');$('#hPieces').textContent='0';astuce=null;Son.musique(THEMES[th].cle);
}
function lance(i){
  no=i;mode='niveau';tour=null;const d=N[i],n=d.f();n.nom=d.nom;const g=niv(i).gem||[];n.blocs.filter(b=>b.t==='gemme').forEach((b,k)=>{b.no=k;b.deja=!!g[k];});
  prepare(n,d.monde);filmLu=S.reglages.fantome?lire('pc2_f'+i,null):null;spectre.montre(!!filmLu);
  const a=$('#hAvance');a.hidden=false;a.innerHTML='<i></i>';chemin.forEach((b,k)=>{if(b.t==='drapeau'){const u=document.createElement('u');u.style.left=k/(chemin.length-1)*100+'%';u._b=b;a.append(u);}});
  hudGemmes();montre('jeu');annonce(d.nom,THEMES[d.monde].nom,1900);
}
function lanceTour(){
  mode='tour';no=-1;tour=Niveaux.Tour((Math.random()*1e9)|0);prepare(tour.niveau,3);filmLu=null;spectre.montre(false);$('#hAvance').hidden=true;hudGemmes();montre('jeu');annonce('Grimpe !',S.tour?'Record : '+S.tour+' m':'La lave monte',1700);
}
function lancePerso(n,th,fin){mode='perso';no=-1;tour=null;retourAtelier=fin;prepare(n,th);filmLu=null;spectre.montre(false);$('#hAvance').hidden=true;hudGemmes();montre('jeu');annonce(n.nom||'Mon niveau',null,1200);}
function rejoue(){if(mode==='niveau')lance(no);else if(mode==='tour')lanceTour();else if(mode==='perso')retourAtelier(true);}
function quitte(){if(mode==='perso'){voile(()=>retourAtelier(false));return;}voile(()=>{const l=mode==='niveau';vitrine();if(l){listeNiveaux();montre('mondes');}else montre('titre');});}
function hudGemmes(){const h=$('#hGemmes');h.hidden=!monde.gemmes.length;h.innerHTML=monde.gemmes.slice(0,8).map(g=>'<svg class="'+(g.pris||g.deja?'on':'')+'"><use href="#i-gemme"/></svg>').join('');}

/* ---------- Fin de niveau ---------- */
function gagne(){
  heros.danse=true;Son.joue('fini');const b=monde.p.sol||chemin[chemin.length-1]||monde.p,cols=['#ffd23f','#ff6152','#8b5cf6','#2fc672','#4aa8ff'];
  for(let i=0;i<5;i++)setTimeout(()=>part.jet(b.x+(Math.random()-0.5)*5,b.y+2.5,b.z+(Math.random()-0.5)*5,cols,26,{haut:10,f:5,d:1.5,s:0.26}),i*260);
  if(decor.arrivee){decor.arrivee.etoile.libre=true;}
  let gain=monde.nPieces,e,neuf=false;const t=chrono;
  if(mode==='niveau'){
    const n=S.niv[no]=S.niv[no]||{};if(!n.fait){gain+=25;n.fait=true;}
    n.gem=n.gem||[false,false,false];monde.gemmes.forEach(g=>{if(g.pris&&!n.gem[g.no]){n.gem[g.no]=true;gain+=10;}});
    neuf=n.temps==null||t<n.temps;if(neuf){n.temps=Math.round(t*10)/10;ecrire('pc2_f'+no,film);}
    e=etoiles(no);S.pieces+=gain;sauve();
  }else e=[true,monde.gemmes.every(g=>g.pris),true];
  setTimeout(()=>{
    if(!monde||!monde.fini)return;
    $('#vTitre').textContent=neuf&&no>=0&&mode==='niveau'?'Record battu, '+S.look.nom+' !':'Bravo, '+S.look.nom+' !';
    const l=mode==='niveau'?['Niveau terminé','3 gemmes','Moins de '+fmt(N[no].cible).replace('.0','')]:['Niveau terminé','Gemmes','Ton œuvre'];
    $('#vEtoiles').innerHTML=l.map(x=>'<li><svg><use href="#i-etoile"/></svg>'+x+'</li>').join('');
    $('#vTemps').textContent=fmt(t);$('#vRecord').textContent=mode==='niveau'?fmt(niv(no).temps):'–';$('#vPieces').textContent=mode==='niveau'?'+'+gain:monde.nPieces;
    const s=$('#vSuite');s.hidden=mode==='niveau'&&no>=N.length-1;s.textContent=mode==='niveau'?'Suivant':'Modifier';$('#vCarte').hidden=mode!=='niveau';
    montre('victoire');let k=0;[...$('#vEtoiles').children].forEach((li,i)=>{if(e[i]){const q=k++;setTimeout(()=>{li.classList.add('on');Son.joue('etoile',q);},350+q*330);}});
  },1500);
}
function perduTour(){const m=Math.floor(haut),r=m>S.tour;if(r)S.tour=m;S.pieces+=monde.nPieces;sauve();
  $('#tTitre').textContent=r?'Nouveau record !':'La lave t’a rattrapé';$('#tHaut').textContent=m;$('#tRecord').textContent=r?'Personne n’est monté aussi haut.':'Ton record : '+S.tour+' m';$('#tPieces').textContent='+'+monde.nPieces;setTimeout(()=>{if(mode==='tour')montre('finTour');},650);}

/* ---------- Commandes ---------- */
const touches={},joy={x:0,y:0};let veutSaut=false,veutElan=false,sautTenu=false;
let tactile=!!(window.matchMedia&&matchMedia('(pointer: coarse)').matches);
const manche=$('#manche'),knob=manche.querySelector('i');
const saisie=e=>/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
addEventListener('keydown',e=>{
  if(saisie(e))return;Son.reveille();
  if(etat==='jeu'){
    if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
    if(!e.repeat){if(e.code==='Space')veutSaut=true;if(e.code.startsWith('Shift')||e.code==='KeyE'||e.code==='KeyX')veutElan=true;
      if(e.code==='KeyR'&&monde&&!monde.fini&&!monde.p.mort)monde.meurt('retour');
      if(e.code==='Escape'||e.code==='KeyP'){pause();return;}}
    if(tactile){tactile=false;$('#tactile').hidden=true;document.body.classList.remove('tact');}
    touches[e.code]=true;
  }else if(etat==='pause'&&(e.code==='Escape'||e.code==='KeyP')){e.preventDefault();reprend();}
  else if(etat==='victoire'&&e.code==='Enter'&&document.activeElement===document.body){$('#vSuite').hidden?quitte():$('#vSuite').click();}
  else if(e.code==='Escape'&&(etat==='mondes'||etat==='boutique'||etat==='reglages'))retour();
});
addEventListener('keyup',e=>{touches[e.code]=false;});
addEventListener('blur',()=>{for(const k in touches)touches[k]=false;});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&etat==='jeu'&&!monde.fini)pause();});
/* Position d'un doigt dans le jeu, même si la page a été agrandie par le navigateur */
const lieu=e=>{const b=vue.getBoundingClientRect();return[(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height];};
const doigts=new Map();let stick=null,sx=0,sy=0,bouge=0;
vue.addEventListener('pointerdown',e=>{
  Son.reveille();if(document.activeElement&&document.activeElement!==vue)document.activeElement.blur();
  if(window.Atelier&&etat==='atelier'){Atelier.bas(e);return;}
  if(e.pointerType==='touch'&&!tactile){tactile=true;document.body.classList.add('tact');if(etat==='jeu')$('#tactile').hidden=false;}
  try{vue.setPointerCapture(e.pointerId);}catch(_){}
  const [ex,ey]=lieu(e);
  if(etat==='jeu'&&tactile&&ex<W*0.45&&ey>H*0.3&&stick===null){stick=e.pointerId;const r=66;sx=borne(ex,r+6,W*0.45);sy=borne(ey,r,H-r-6);manche.style.cssText='left:'+(sx-r)+'px;top:'+(sy-r)+'px;bottom:auto';bougeStick(e);return;}
  doigts.set(e.pointerId,[ex,ey]);
});
function bougeStick(e){let [x,y]=lieu(e);x-=sx;y-=sy;const l=Math.hypot(x,y),m=52;if(l>m){x*=m/l;y*=m/l;}knob.style.transform='translate('+x+'px,'+y+'px)';const q=Math.min(1,l/m),k=q<0.16?0:1/m;joy.x=x*k;joy.y=-y*k;if(q>0.75){joy.x/=q;joy.y/=q;const n=Math.hypot(joy.x,joy.y);joy.x/=n;joy.y/=n;}}
vue.addEventListener('pointermove',e=>{
  if(window.Atelier&&etat==='atelier'){Atelier.bouge(e);return;}
  if(e.pointerId===stick){bougeStick(e);return;}
  const d=doigts.get(e.pointerId);if(!d)return;const [ex,ey]=lieu(e),dx=ex-d[0],dy=ey-d[1];d[0]=ex;d[1]=ey;
  if(etat==='jeu'||etat==='victoire'){const s=e.pointerType==='touch'?0.0072:0.0055;camera.yaw-=dx*s;camera.ref-=dx*s;camera.main=true;camera.tang=borne(camera.tang+dy*s*0.7,-0.05,1.3);camera.libre=0;}
  else if(mode==='vitrine'){monde.p.cap+=dx*0.012;}
});
const leve=e=>{if(window.Atelier&&etat==='atelier'){Atelier.haut(e);}doigts.delete(e.pointerId);if(e.pointerId===stick){stick=null;joy.x=joy.y=0;knob.style.transform='';manche.style.cssText='';}};
vue.addEventListener('pointerup',leve);vue.addEventListener('pointercancel',leve);
vue.addEventListener('wheel',e=>{e.preventDefault();if(etat==='atelier'){Atelier.zoom(e.deltaY);return;}camera.dist=borne(camera.dist*(1+e.deltaY*0.001),5,20);},{passive:false});
vue.addEventListener('contextmenu',e=>e.preventDefault());
const bt=(id,f,g)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();Son.reveille();try{b.setPointerCapture(e.pointerId);}catch(_){}f();});for(const k of ['pointerup','pointercancel'])b.addEventListener(k,()=>g&&g());b.addEventListener('contextmenu',e=>e.preventDefault());};
bt('#tSaut',()=>{veutSaut=true;sautTenu=true;},()=>{sautTenu=false;});bt('#tElan',()=>{veutElan=true;});
let mPrec={};
function manette(){const l=navigator.getGamepads?navigator.getGamepads():[];let g=null;for(const q of l)if(q&&q.connected){g=q;break;}if(!g)return null;const b=i=>!!(g.buttons[i]&&g.buttons[i].pressed),z=v=>Math.abs(v)<0.18?0:v,f=i=>{const n=b(i),r=n&&!mPrec[i];mPrec[i]=n;return r;};
  if(f(0))etat==='jeu'?veutSaut=true:document.activeElement&&document.activeElement.click&&document.activeElement.click();if((f(2)|f(1)|f(5)|f(7))&&etat==='jeu')veutElan=true;if(f(9)){if(etat==='jeu')pause();else if(etat==='pause')reprend();}
  return{x:z(g.axes[0]||0)+(b(15)?1:0)-(b(14)?1:0),y:-z(g.axes[1]||0)+(b(12)?1:0)-(b(13)?1:0),cx:z(g.axes[2]||0),cy:z(g.axes[3]||0),a:b(0)};}

/* ---------- Zoom du navigateur ----------
   Safari ignore « user-scalable=no » : on refuse les gestes de zoom, et si la page est
   quand même agrandie, on recale le jeu exactement sur la partie visible de l'écran. */
for(const k of ['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(k,e=>e.preventDefault(),{passive:false});
document.addEventListener('touchmove',e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault();},{passive:false});
let tapT=0;document.addEventListener('touchend',e=>{const n=Date.now(),b=e.target.closest&&e.target.closest('button,input,select,textarea,label');if(n-tapT<350&&!b&&e.cancelable)e.preventDefault();tapT=n;},{passive:false});
const vv=window.visualViewport;
function recale(){const z=$('#jeu').style,s=vv.scale;if(s>1.01){z.width=vv.width*s+'px';z.height=vv.height*s+'px';z.transform='translate('+vv.offsetLeft+'px,'+vv.offsetTop+'px) scale('+1/s+')';}else if(z.transform)z.width=z.height=z.transform='';}
if(vv){vv.addEventListener('resize',recale);vv.addEventListener('scroll',recale);recale();}

/* ---------- Boutons ---------- */
const clic=(id,f)=>$(id).addEventListener('click',()=>{Son.reveille();Son.joue('clic');f();});
const joueVue=()=>vue.focus({preventScroll:true});
clic('#btJouer',()=>{if(!totalEtoiles()&&!niv(0).fait)voile(()=>{lance(0);joueVue();});else{listeNiveaux();montre('mondes');}});
clic('#btTour',()=>voile(()=>{lanceTour();joueVue();}));
clic('#btAtelier',()=>voile(()=>Atelier.ouvre()));
clic('#btBoutique',()=>{montre('boutique');rayon(onglet);});
clic('#btReglages',()=>{avantReglages='titre';reglages();});
function retour(){essai=null;heros.tenue(S.look);if(etat==='reglages'&&avantReglages==='pause'){montre('pause');return;}montre('titre');}
$$('[data-retour]').forEach(b=>b.addEventListener('click',()=>{Son.joue('clic');retour();}));
function pause(){if(monde.fini)return;montre('pause');}
function reprend(){montre('jeu');joueVue();}
clic('#btPause',pause);clic('#pReprendre',reprend);clic('#pDrapeau',()=>{reprend();if(!monde.p.mort)monde.meurt('retour');});clic('#pRecommencer',()=>voile(()=>{rejoue();joueVue();}));clic('#pReglages',()=>{avantReglages='pause';reglages();});clic('#pQuitter',quitte);
clic('#vCarte',quitte);clic('#vRejouer',()=>voile(()=>{rejoue();joueVue();}));clic('#vSuite',()=>{if(mode==='perso')quitte();else voile(()=>{lance(no+1);joueVue();});});
clic('#tRejouer',()=>voile(()=>{lanceTour();joueVue();}));clic('#tQuitter',quitte);
function reglages(){montre('reglages');const r=S.reglages;$('#rNom').value=S.look.nom;$('#rMusique').checked=r.musique;$('#rBruits').checked=r.bruits;$('#rFacile').checked=r.facile;$('#rCamera').checked=r.camera;$('#rFantome').checked=r.fantome;$('#rQualite').value=r.qualite;}
for(const [id,k] of [['#rMusique','musique'],['#rBruits','bruits'],['#rFacile','facile'],['#rCamera','camera'],['#rFantome','fantome']])$(id).addEventListener('change',e=>{S.reglages[k]=e.target.checked;sauve();sons();if(monde)monde.facile=S.reglages.facile;Son.joue('clic');});
$('#rNom').addEventListener('input',e=>{S.look.nom=e.target.value.trim()||'Champion';sauve();});
$('#rQualite').addEventListener('change',e=>{S.reglages.qualite=e.target.value;palier=0;sauve();qualite();});
function sons(){Son.reglages.musique=S.reglages.musique;Son.reglages.bruits=S.reglages.bruits;Son.applique();}

/* ---------- Boutique ---------- */
const RAYONS=[['chapeau','Chapeaux',CHAPEAUX],['ami','Compagnons',AMIS],['visage','Visages',VISAGES],['trainee','Traînées',TRAINEES],['couleurs','Couleurs',null]];
let onglet='chapeau',essai=null;const images={};
RAYONS.forEach(([k,n])=>{const b=document.createElement('button');b.textContent=n;b.setAttribute('role','tab');b.dataset.k=k;b.onclick=()=>{Son.joue('clic');essai=null;heros.tenue(S.look);rayon(k);};$('#onglets').append(b);});
const aMoi=(k,a)=>!a.prix||S.achats.includes(k+':'+a.id);
/* Petites photos 3D des articles, prises une seule fois */
function photos(liste,cle){
  if(images[cle])return images[cle];const c=document.createElement('canvas');c.width=152;c.height=140;const r=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true,preserveDrawingBuffer:true});r.outputEncoding=T.sRGBEncoding;const s=new T.Scene();s.add(new T.HemisphereLight(0xffffff,0x9a90c0,0.8));const l=new T.DirectionalLight(0xffffff,0.8);l.position.set(2,4,5);s.add(l);const k=new T.PerspectiveCamera(28,152/140,0.1,50),o={};
  for(const a of liste){if(a.id==='aucun'||!a.f)continue;const m=new Decor.Moule();a.f(m);if(a.f2)a.f2(m);const g=m.geo(),q=new T.Mesh(g,Decor.matBrille);s.add(q);const b=g.boundingSphere;k.position.set(b.center.x+b.radius*1.6,b.center.y+b.radius*1.3,b.center.z+b.radius*3.7);k.lookAt(b.center);r.render(s,k);const d=document.createElement('canvas');d.width=152;d.height=140;d.getContext('2d').drawImage(c,0,0);o[a.id]=d;s.remove(q);g.dispose();}
  r.dispose();r.forceContextLoss&&r.forceContextLoss();return images[cle]=o;
}
function rayon(k){
  onglet=k;$$('#onglets button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.k===k)));const z=$('#rayon');z.textContent='';$('#btAcheter').hidden=true;
  if(k==='couleurs'){
    for(const [c,n] of [['haut','T-shirt'],['bas','Pantalon'],['cheveux','Cheveux'],['peau','Peau']]){const s=document.createElement('section');s.className='teintes';const h=document.createElement('h3'),d=document.createElement('div');h.textContent=n;s.append(h,d);z.append(s);
      COULEURS[c].forEach((x,i)=>{const b=document.createElement('button');b.className='teinte';b.style.background=x;b.setAttribute('aria-label',n+' couleur '+(i+1));b.setAttribute('aria-pressed',String(S.look[c]===x));b.onclick=()=>{Son.joue('clic');S.look[c]=x;sauve();heros.tenue(S.look);d.querySelectorAll('button').forEach(q=>q.setAttribute('aria-pressed',String(q===b)));};d.append(b);});}
    return;
  }
  const liste=RAYONS.find(r=>r[0]===k)[2],ph=k==='chapeau'||k==='ami'?photos(liste,k):null;
  for(const a of liste){
    const b=document.createElement('button'),moi=aMoi(k,a),mis=(essai&&essai.k===k?essai.a.id:S.look[k])===a.id;b.className='art';b.setAttribute('aria-pressed',String(mis));
    const c=document.createElement('canvas');c.width=152;c.height=140;const x=c.getContext('2d');
    if(ph&&ph[a.id])x.drawImage(ph[a.id],0,0);
    else if(k==='visage'){const t=document.createElement('canvas');t.width=256;t.height=216;x.fillStyle=S.look.peau;x.beginPath();x.roundRect?x.roundRect(12,6,128,128,30):x.rect(12,6,128,128);x.fill();Garderobe.dessine(t.getContext('2d'),a.id,false);x.drawImage(t,16,14,120,101);}
    else if(a.c&&a.c.length){for(let i=0;i<9;i++){x.fillStyle=a.c[i%a.c.length];const s=34-i*3;x.save();x.translate(30+i*12,96-Math.sin(i*0.55)*46);x.rotate(i*0.5);x.fillRect(-s/2,-s/2,s,s);x.restore();}}
    else{x.strokeStyle='#aab2d8';x.lineWidth=10;x.beginPath();x.arc(76,70,34,0,7);x.moveTo(52,94);x.lineTo(100,46);x.stroke();}
    const n=document.createElement('span');n.textContent=a.nom;b.append(c,n);
    const p=document.createElement('span');if(moi){p.className='aToi';p.textContent=S.look[k]===a.id?'Porté':'À toi';}else{p.className='prix';p.innerHTML='<svg><use href="#i-piece"/></svg>'+a.prix;}b.append(p);
    b.onclick=()=>{
      if(moi){S.look[k]=a.id;essai=null;sauve();heros.tenue(S.look);Son.joue('clic');}
      else{essai={k,a};heros.tenue({...S.look,[k]:a.id});Son.joue('clic');}
      const y=z.scrollTop;rayon(k);z.scrollTop=y;
      if(essai){const q=$('#btAcheter');q.hidden=false;const ok=S.pieces>=a.prix;q.disabled=!ok;q.textContent=ok?'Acheter pour '+a.prix+' pièces':'Il te manque '+(a.prix-S.pieces)+' pièces';}
      heros.vrille=k==='trainee'?1:0;if(k==='trainee')demoTrainee=1.6;
    };z.append(b);
  }
}
let demoTrainee=0;
$('#btAcheter').addEventListener('click',()=>{if(!essai||S.pieces<essai.a.prix)return;const {k,a}=essai;S.pieces-=a.prix;S.achats.push(k+':'+a.id);S.look[k]=a.id;essai=null;sauve();heros.tenue(S.look);heros.evt('double');Son.joue('achat');part.jet(0,1.4,0.4,['#ffd23f','#ffffff','#ff6fb5'],30,{haut:7,f:4,d:1});majSolde();const y=$('#rayon').scrollTop;rayon(k);$('#rayon').scrollTop=y;});

/* ---------- Événements du moteur ---------- */
const poussiere=()=>{const th=decor.th;return[th.dessus,'#ffffff'];};
function evenements(){
  const p=monde.p;
  for(const e of monde.ev){
    switch(e.e){
      case'saut':heros.evt('saut');Son.joue('saut');part.jet(p.x,p.y+0.1,p.z,poussiere(),5,{f:3,haut:2,d:0.35,s:0.18});break;
      case'double':heros.evt('double');Son.joue('double');part.jet(p.x,p.y,p.z,['#ffffff','#cfe6ff'],9,{f:4.5,haut:0.5,g:2,d:0.4,s:0.2});break;
      case'elan':Son.joue('elan');part.jet(p.x,p.y+0.8,p.z,['#ffffff','#b79bff'],12,{f:3,haut:2,g:0,d:0.4});break;
      case'pose':heros.evt('pose');Son.joue('pose');part.jet(p.x,p.y+0.1,p.z,poussiere(),6,{f:3.4,haut:1.6,d:0.35,s:0.18});break;
      case'rebond':heros.evt('rebond');Son.joue('rebond');e.b.rv=-9;part.jet(p.x,p.y+0.2,p.z,['#ff6fb5','#ffffff'],14,{f:5,haut:6,d:0.5});break;
      case'piece':serie=tSerie>0?serie+1:0;tSerie=1.1;Son.joue('piece',serie);$('#hPieces').textContent=monde.nPieces;part.jet(e.b.x,e.b.y,e.b.z,['#ffd23f','#fff2a8'],6,{f:3,haut:4,d:0.4,s:0.16});break;
      case'gemme':Son.joue('gemme');part.jet(e.b.x,e.b.y,e.b.z,['#ff4fa3','#ffc0de','#ffffff'],26,{f:5,haut:6,d:0.9});hudGemmes();{const l=$$('#hGemmes svg');const i=monde.gemmes.indexOf(e.b);l[i]&&l[i].classList.add('pop');}break;
      case'slime':Son.joue('slime');heros.evt('rebond');$('#hPieces').textContent=monde.nPieces;part.jet(e.b.x,e.b.y+0.4,e.b.z,[decor.th.slime,'#ffffff','#ffd23f'],22,{f:6,haut:6});camera.secousse=0.12;break;
      case'drapeau':Son.joue('drapeau');annonce('Point de sauvegarde','',1100);part.jet(e.b.x,e.b.y+0.6,e.b.z,['#2fc672','#ffffff','#ffd23f'],30,{f:6,haut:8,d:1});$$('#hAvance u').forEach(u=>{if(u._b===e.b)u.classList.add('on');});break;
      case'craque':Son.joue('craque');part.jet(e.b.x,e.b.y-0.6,e.b.z,['#d9a066','#8f5a35'],6,{f:2,haut:0,d:0.6,e:e.b.w*0.8});break;
      case'ecroule':Son.joue('ecroule');break;
      case'turbo':Son.joue('turbo');break;
      case'mort':Son.joue('mort');heros.montre(false);camera.secousse=0.3;part.jet(p.x,Math.max(p.y+0.8,(decor.mer?decor.mer.position.y:-1e9)+0.3),p.z,e.cause==='lave'||(e.cause==='vide'&&decor.th.mer==='lave')?['#ff7a1f','#ffcf3a','#5a2a2a']:e.cause==='vide'&&decor.th.mer==='eau'?['#ffffff','#7fe3ea']:[S.look.haut,S.look.peau,S.look.bas,'#ffffff'],30,{f:6,haut:9,d:0.8,s:0.28});if(mode==='tour')perduTour();break;
      case'revient':if(mode!=='tour'){place();heros.montre(true);heros.sq=-0.3;part.jet(p.x,p.y+0.8,p.z,['#ffffff','#9fd8ff'],14,{f:3,haut:4,g:3,d:0.5});}break;
      case'fini':gagne();break;
    }
  }
  monde.ev.length=0;
}
/* Le chemin vu du héros : direction à prendre un peu plus loin devant lui, et pente. */
const bx=b=>b.bx!=null?b.bx:b.x,by=b=>b.by!=null?b.by:b.y,bz=b=>b.bz!=null?b.bz:b.z;
function axe(){
  if(chemin.length<2)return null;const p=monde.p;let mieux=1e9,s=0,f=0;
  for(let i=Math.max(0,kChemin-1);i<=Math.min(chemin.length-2,kChemin+1);i++){const a=chemin[i],b=chemin[i+1],dx=bx(b)-bx(a),dz=bz(b)-bz(a),l=dx*dx+dz*dz||1,u=borne(((p.x-bx(a))*dx+(p.z-bz(a))*dz)/l,0,1),e=Math.hypot(bx(a)+dx*u-p.x,(by(a)+(by(b)-by(a))*u-p.y)*0.7,bz(a)+dz*u-p.z);if(e<mieux){mieux=e;s=i;f=u;}}
  const o=chemin[s],o2=chemin[s+1],x0=bx(o)+(bx(o2)-bx(o))*f,y0=by(o)+(by(o2)-by(o))*f,z0=bz(o)+(bz(o2)-bz(o))*f;let reste=9,x=x0,y=y0,z=z0;
  for(let i=s+1;reste>0.01;i++){const fin=i>=chemin.length-1,a=chemin[Math.min(i,chemin.length-1)-1],b=chemin[Math.min(i,chemin.length-1)];let dx=bx(b)-x,dz=bz(b)-z,dy=by(b)-y,l=Math.hypot(dx,dz);if(fin&&l<reste){dx=bx(b)-bx(a);dz=bz(b)-bz(a);const m=Math.hypot(dx,dz)||1;x=bx(b)+dx/m*(reste-l);z=bz(b)+dz/m*(reste-l);y=by(b);break;}if(l<0.01)continue;const q=Math.min(1,reste/l);x+=dx*q;z+=dz*q;y+=dy*q;reste-=l;}
  return{yaw:Math.atan2(-(x-x0),-(z-z0)),pente:(y-y0)/9,lacet:borne((0.94-Math.hypot(x-x0,z-z0)/9)*2.4,0,1)};
}
const tour2=a=>Math.atan2(Math.sin(a),Math.cos(a));
const tang0=a=>borne(0.45-(a?a.pente:0)*0.35,0.34,0.6)+(a?a.lacet*0.22:0);
/* Placement immédiat : début de niveau et retour au drapeau, sans travelling à travers tout le niveau. */
function place(){const p=monde.p;let m=1e9;chemin.forEach((b,k)=>{const e=Math.hypot(b.x-p.x,b.y-p.y,b.z-p.z);if(e<m){m=e;kChemin=k;}});const a=axe();if(a&&S.reglages.camera)camera.yaw=a.yaw;else if(a&&!chrono)camera.yaw=a.yaw;camera.tang=tang0(a);camera.plus=a?a.lacet*3:0;camera.d=camera.dist+camera.plus;camera.v=0;camera.ref=camera.yaw;camera.main=false;camera.ys=p.y;camera.cible.set(p.x,p.y+1.45,p.z);}

/* ---------- Caméra ---------- */
const v1=new T.Vector3();
function cadre(dt){
  const p=monde.p;let ox=0,oy=0;
  if(mode==='vitrine'){
    const port=W<H,bq=etat==='boutique'||etat==='reglages',d=port?(bq?6.6:9.4):(bq?6:7.8);camera.d+=(d-camera.d)*Math.min(1,dt*4);camera.yaw=0.12+Math.sin(performance.now()/2600)*0.1;camera.tang=0.17;camera.cible.lerp(v1.set(0,bq?1.05:1.15,0),Math.min(1,dt*5));
    if(port){oy=bq?0.24*H:-0.02*H;}else ox=-Math.min(0.24*W,bq?280:330);
  }else{
    camera.libre+=dt;const v=Math.hypot(p.vx,p.vz),air=!p.sol,k=p.sol?chemin.indexOf(p.sol.tete||p.sol):-1;
    if(k>=0&&k!==kChemin){kChemin=k;const i=$('#hAvance i');if(i&&mode==='niveau')i.style.width='calc('+(k/(chemin.length-1)*100)+'% - 6px)';}
    // On ne reprend la main qu'une fois le joueur reparti, jamais pendant qu'il regarde autour de lui
    if(camera.main&&camera.libre>2.5&&v>3)camera.main=false;
    let vise=0;
    if(S.reglages.camera&&etat==='jeu'&&!camera.main&&!monde.fini&&!(p.mort>0)){
      const a=axe();
      if(a){camera.plus+=(a.lacet*3-camera.plus)*Math.min(1,dt*1.5);const recule=v>2&&(-Math.sin(a.yaw)*p.vx-Math.cos(a.yaw)*p.vz)<-0.25*v,ecart=p.sol&&k<0;
        if(!recule&&!ecart){vise=borne(tour2(a.yaw-camera.yaw)*2.8,-2,2);camera.tang+=(tang0(a)-camera.tang)*Math.min(1,dt*1.2);}}
      else if(v>3)vise=borne(Math.sin(Math.atan2(-p.vx,-p.vz)-camera.yaw)*0.9,-0.9,0.9);
    }
    // En plein saut la vue peut anticiper le virage, mais la direction du manche (ref) ne bouge pas
    if(air)vise*=0.7;
    camera.v+=(vise-camera.v)*Math.min(1,dt*(air?9:5));camera.yaw+=camera.v*dt;
    if(!air)camera.ref+=tour2(camera.yaw-camera.ref)*Math.min(1,dt*12);
    if(monde.fini){camera.yaw+=dt*0.5;camera.tang+=(0.2-camera.tang)*Math.min(1,dt*2);oy=(etat==='victoire'?0.2:0)*H;if(H<460&&W>H){oy=0;ox=etat==='victoire'?0.2*W:0;}}
    // La hauteur suit le sol, pas chaque petit saut
    if(p.sol||p.y<camera.ys)camera.ys=p.y;else if(p.y>camera.ys+2.6)camera.ys=p.y-2.6;
    if(!(p.mort>0))camera.cible.set(camera.cible.x+(p.x-camera.cible.x)*Math.min(1,dt*13),camera.cible.y+(camera.ys+1.45-camera.cible.y)*Math.min(1,dt*(p.vy<-14?14:6)),camera.cible.z+(p.z-camera.cible.z)*Math.min(1,dt*13));
    camera.d+=((monde.fini?8.5:camera.dist+camera.plus)-camera.d)*Math.min(1,dt*4);
  }
  const cb=Math.cos(camera.tang);cam.position.set(camera.cible.x+Math.sin(camera.yaw)*cb*camera.d,camera.cible.y+Math.sin(camera.tang)*camera.d,camera.cible.z+Math.cos(camera.yaw)*cb*camera.d);
  if(decor.mer&&cam.position.y<decor.mer.position.y+0.8)cam.position.y=decor.mer.position.y+0.8;
  if(camera.secousse>0){camera.secousse-=dt;const s=camera.secousse*0.7;cam.position.x+=(Math.random()-0.5)*s;cam.position.y+=(Math.random()-0.5)*s;}
  cam.lookAt(camera.cible);decalage(ox,oy);
  // Tout ce qui passe entre la caméra et le héros devient transparent
  cam.updateMatrixWorld(true);const c=Decor.coupe;c.force.value=mode==='vitrine'||p.mort>0?0:1;c.heros.value.set(p.x,p.y+0.9,p.z).applyMatrix4(cam.matrixWorldInverse);c.haut.value.set(0,1,0).transformDirection(cam.matrixWorldInverse);c.seuil.value=cam.position.y>p.y+0.6?-0.75:-99;
}
let oxA=0,oyA=0;function decalage(x,y){oxA+=(x-oxA)*0.12;oyA+=(y-oyA)*0.12;if(Math.abs(x-oxA)<1)oxA=x;if(Math.abs(y-oyA)<1)oyA=y;if(oxA||oyA)cam.setViewOffset(W,H,oxA,oyA,W,H);else if(cam.view&&cam.view.enabled)cam.clearViewOffset();}

/* ---------- Boucle ---------- */
let avant=performance.now(),astuce=null,tAst=0,tr=0,lent=0,nImg=0,capPrec=0;
function simule(dt){
  const m=manette();const ix=borne((touches.KeyD||touches.ArrowRight?1:0)-(touches.KeyA||touches.ArrowLeft?1:0)+joy.x+(m?m.x:0),-1,1),iy=borne((touches.KeyW||touches.ArrowUp?1:0)-(touches.KeyS||touches.ArrowDown?1:0)+joy.y+(m?m.y:0),-1,1);
  if(m&&(m.cx||m.cy)){camera.yaw-=m.cx*dt*2.6;camera.ref-=m.cx*dt*2.6;camera.main=true;camera.tang=borne(camera.tang+m.cy*dt*1.6,-0.05,1.3);camera.libre=0;}
  const s=Math.sin(camera.ref),c=Math.cos(camera.ref),i={x:-s*iy+c*ix,z:-c*iy-s*ix,saut:veutSaut,elan:veutElan,tenu:!!(touches.Space||sautTenu||(m&&m.a))};veutSaut=veutElan=false;
  acc+=dt;let n=0;while(acc>=P.DT){acc-=P.DT;monde.pas(i);i.saut=i.elan=false;if(!monde.fini&&!(mode==='tour'&&monde.p.mort))chrono+=P.DT;n++;if(mode==='tour'&&monde.p.mort)break;}
  if(!n){veutSaut=i.saut;veutElan=i.elan;}
  evenements();
  if(tSerie>0)tSerie-=dt;
  if(mode==='tour'){if(monde.p.sol)haut=Math.max(haut,monde.p.y);const y=Math.floor(haut);$('#hTemps').textContent=y+' m';if(kChemin>chemin.length-26){const l=tour.suite(14);monde.ajoute(l);decor.morceau(l);menage();}}
  else $('#hTemps').textContent=fmt(chrono);
  // Fantôme du meilleur temps
  if(mode==='niveau'&&!monde.fini){while(film.length/4<=chrono*10&&film.length<9600){const q=monde.p;film.push(Math.round(q.x*20),Math.round(q.y*20),Math.round(q.z*20),Math.round(q.cap*20));}
    if(filmLu){const k=chrono*10,a=Math.floor(k),f=k-a,j=a*4;if(j+7<filmLu.length){const L=o=>(filmLu[j+o]+(filmLu[j+4+o]-filmLu[j+o])*f)/20,x=L(0),y=L(1),z=L(2),vx=(filmLu[j+4]-filmLu[j])/2,vz=(filmLu[j+6]-filmLu[j+2])/2,vy=(filmLu[j+5]-filmLu[j+1])/2;spectre.montre(Math.hypot(x-monde.p.x,z-monde.p.z)>1.1);spectre.anime(dt,{x,y,z,vx,vy,vz,cap:filmLu[j+3]/20,sol:Math.abs(vy)<1.5,tElan:0});}else spectre.montre(false);}}
  else if(monde.fini)spectre.montre(false);
  // Panneaux d'aide
  let a=null;const p=monde.p;for(const q of monde.niv.mots||[])if(Math.hypot(q.x-p.x,q.z-p.z)<q.r&&Math.abs(q.y-p.y)<4)a=q;if(monde.fini)a=null;if(a!==astuce){astuce=a;const e=$('#astuce');e.classList.toggle('on',!!a);if(a){e.textContent=tactile?a.tactile:a.txt;clearTimeout(tAst);tAst=setTimeout(()=>e.classList.remove('on'),5000);}}
  $('#tElan').classList.toggle('vide',!p.elan);
  // Traces : poussière de course, élan, traînée achetée
  tr-=dt;if(tr<0&&!(p.mort>0)){tr=0.035;const v=Math.hypot(p.vx,p.vz),t=heros.trainee;if(p.tElan>0)part.jet(p.x,p.y+0.8,p.z,['#ffffff','#b79bff'],3,{f:0.8,haut:0,g:0,d:0.35,s:0.34,e:0.9});if(t&&t.c.length&&v>2)jetTrainee(p,t);else if(p.sol&&v>6&&Math.random()<0.4)part.jet(p.x,p.y+0.08,p.z,poussiere(),1,{f:0.8,haut:1.4,d:0.35,s:0.16});if(p.vent&&Math.random()<0.6)part.jet(p.x,p.y,p.z,'#ffffff',1,{f:1.5,haut:-3,g:0,d:0.4,s:0.14});}
}
function jetTrainee(p,t){if(t.ruban){t.c.forEach((c,i)=>part.jet(p.x,p.y+0.35+i*0.15,p.z,c,1,{f:0,haut:0,g:0,d:0.55,s:0.2,e:0}));}else part.jet(p.x-Math.sin(p.cap)*0.4,p.y+0.6,p.z-Math.cos(p.cap)*0.4,t.c,2,{f:1,haut:0.8,g:t.g==null?1.5:t.g,d:0.75,s:0.24,e:0.6});}
function menage(){const y=monde.lave-14;monde.solides=monde.solides.filter(b=>b.y>y);for(const k of ['slimes','barres'])monde[k]=monde[k].filter(b=>b.y>y);monde.pieces=monde.pieces.filter(b=>!b.pris&&b.y>y);decor.objets=decor.objets.filter(o=>{if(o.g.position.y<y-2&&o.g.position.y!==0){decor.racine.remove(o.g);return false;}return true;});}
function ombreSol(p){let h=-1e9;for(const b of monde.solides)if(b.on&&Math.abs(p.x-b.x)<b.w/2+0.15&&Math.abs(p.z-b.z)<b.d/2+0.15&&b.y<=p.y+0.3&&b.y>h)h=b.y;ombre.visible=h>-1e8&&!(p.mort>0)&&p.y-h<16;if(ombre.visible){ombre.position.set(p.x,h+0.03,p.z);const s=borne(1-(p.y-h)*0.045,0.5,1);ombre.scale.setScalar(s);ombre.material.opacity=soleil.castShadow?0.75:1;}}
function image(now){
  requestAnimationFrame(image);const brut=(now-avant)/1000;avant=now;const dt=borne(brut,0,0.05);
  if(!monde)return;
  if(etat==='jeu'||(etat==='victoire'&&mode!=='vitrine'))simule(dt);
  else if(mode==='vitrine'){monde.t+=dt;monde.place(dt);monde.p.sol=monde.solides[0];if(!doigts.size&&etat!=='boutique'){let c=monde.p.cap;c=Math.atan2(Math.sin(c),Math.cos(c));monde.p.cap=c*(1-Math.min(1,dt*1.5));}manette();
    if(demoTrainee>0&&heros.trainee.c.length){demoTrainee-=dt;tr-=dt;if(tr<0){tr=0.04;const a=demoTrainee*7;jetTrainee({x:Math.sin(a)*1.3,y:0.1+Math.sin(a*0.5)*0.4,z:Math.cos(a)*1.3,cap:a},heros.trainee);}}}
  else if(etat==='atelier'||etat==='aOptions'){Atelier.anime(dt,cam);}
  else manette();
  if(etat!=='pause'&&!(etat==='reglages'&&avantReglages==='pause')){
    const p=monde.p;if(etat!=='atelier'&&etat!=='aOptions'){heros.anime(dt,p,{pose:mode==='vitrine'});if(p.inv>0&&!(p.mort>0))heros.montre(Math.floor(p.inv*12)%2===0||p.inv<0.1);ombreSol(p);cadre(dt);
      if(decor.arrivee&&monde.fini&&mode!=='vitrine'){const e=decor.arrivee.etoile,b=decor.arrivee.g.position;e.position.lerp(v1.set(p.x-b.x,p.y-b.y+3.5,p.z-b.z),Math.min(1,dt*5));e.rotation.y+=dt*4;}}
    decor.anime(dt,cam);part.anime(dt);
  }
  const l=decor.th.lum,q=etat==='atelier'?Atelier.cible:camera.cible,g=2;const cx=Math.round(q.x/g)*g,cy=Math.round(q.y/g)*g,cz=Math.round(q.z/g)*g;soleil.position.set(cx+l[0]*1.1,cy+l[1]*1.1,cz+l[2]*1.1);soleil.target.position.set(cx,cy,cz);
  R.render(scene,cam);
  // Si l'appareil peine, on allège le dessin
  if(S.reglages.qualite==='auto'&&palier<2&&etat==='jeu'&&brut<0.5){nImg++;lent+=brut;if(nImg>=100){if(lent/nImg>0.0235){palier++;qualite();}nImg=0;lent=0;}}
}

/* ---------- C'est parti ---------- */
window.JEU={cadre,get monde(){return monde;},get etat(){return etat;},camera,cam,R,scene,decor,heros,ombre,part,spectre,lumiere,S,N,montre,bulle,voile,lance,lanceTour,lancePerso,accueil,photos,get W(){return W;},get H(){return H;},set monde(m){monde=m;},set mode(m){mode=m;},get mode(){return mode;},lire,ecrire,decalage,get chrono(){return chrono;},simule};
qualite();sons();
function demarre(d){
  vitrine();montre('titre');
  if(d&&d.n!=null&&N[d.n]){lance(d.n);const b=monde.solides.find(q=>q.t==='drapeau'&&Math.abs(q.x-d.x)<0.1&&Math.abs(q.z-d.z)<0.1);if(b){b.pris=true;monde.cp={x:b.x,y:b.y,z:b.z,b};monde.revient();place();}chrono=d.t||0;montre('pause');}
  image(performance.now());setTimeout(()=>$('#chargement').classList.add('parti'),120);
  if(niv(0).fait&&!S.vu20){S.vu20=true;sauve();setTimeout(()=>bulle('3 nouveaux mondes sont ouverts : touche Jouer !'),700);}
  if(cadeau){bulle('Le jeu a grandi ! 100 pièces offertes à un ancien champion.');sauve();}
}
const chaud=window.claude&&window.claude.hot;
if(chaud&&chaud.snapshot)chaud.snapshot(()=>(etat==='jeu'||etat==='pause')&&mode==='niveau'&&!monde.fini?{n:no,x:monde.cp.x,z:monde.cp.z,t:chrono}:{});
addEventListener('load',()=>{if(chaud&&chaud.ready)chaud.ready(demarre);else demarre(chaud&&chaud.data);});
if('serviceWorker' in navigator&&/github\.io$|^localhost$/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
