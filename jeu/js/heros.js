/* Le héros, ses chapeaux, ses compagnons, et leurs animations. */
(function(){
'use strict';
const T=THREE,{Moule,C,G,maille,matV,matBrille,halo,toile}=Decor;
const COULEURS={
  haut:['#3b82f6','#ef4444','#22c55e','#f59e0b','#a855f7','#ec4899','#14b8a6','#f8fafc','#1f2540'],
  bas:['#1e3a8a','#111827','#065f46','#7c2d12','#4b5563','#6d28d9','#e2e8f0'],
  peau:['#ffd9b3','#f1c27d','#e0ac69','#c68642','#8d5524','#5c3a21','#ffdd55','#7ed6a5','#8fc7ff'],
  cheveux:['#4a2f1b','#1b1720','#d9a441','#c2462e','#e9e4da','#ff7ab0','#4aa8ff']
};
/* Chapeaux : dessinés autour du sommet de la tête (y=0) */
const CHAPEAUX=[
  {id:'aucun',nom:'Rien',prix:0,f(){}},
  {id:'casquette',nom:'Casquette',prix:40,f(m){m.boite(0,0.1,0,1.04,0.36,0.98,0.16,'#ff5a4f','#d23a3a');m.boite(0,-0.02,0.68,0.8,0.1,0.55,0.05,'#ff5a4f','#b92f33');m.boite(0,0.3,0,0.16,0.1,0.16,0.05,'#ffffff');}},
  {id:'bonnet',nom:'Bonnet à pompon',prix:60,f(m){m.boite(0,0.16,0,1.02,0.5,0.98,0.24,'#3f8cff','#2563c9');m.boite(0,-0.04,0,1.1,0.22,1.06,0.1,'#ffffff','#d8e2f5');m.forme(G.bille,0,0.52,0,0.38,0.38,0.38,'#ffffff','#d8e2f5');}},
  {id:'oreilles',nom:'Oreilles de chat',prix:80,f(m){for(const s of [1,-1]){m.forme(G.cone4,s*0.3,0.18,0,0.42,0.5,0.28,'#3a3550','#3a3550',0,0.78,0);m.forme(G.cone4,s*0.3,0.14,0.07,0.24,0.32,0.18,'#ff9ec7','#ff9ec7',0,0.78,0);}}},
  {id:'helice',nom:'Casquette à hélice',prix:100,anim:true,f(m){m.boite(0,0.08,0,1.02,0.34,0.98,0.16,'#ffd23f','#ef9f1e');m.boite(0,0.09,0,0.36,0.36,1.0,0.12,'#ff5a4f','#d23a3a');m.forme(G.cyl,0,0.36,0,0.08,0.26,0.08,'#8892b8');},f2(m){m.boite(0.3,0.5,0,0.56,0.05,0.17,0.02,'#37c98b');m.boite(-0.3,0.5,0,0.56,0.05,0.17,0.02,'#3f8cff');}},
  {id:'fleurs',nom:'Couronne de fleurs',prix:110,f(m){const c=['#ff6b8b','#ffd23f','#ffffff','#b07bff'];for(let i=0;i<10;i++){const a=i*Math.PI/5;m.forme(G.bille,Math.sin(a)*0.52,0.02,Math.cos(a)*0.49,0.24,0.2,0.24,c[i%4]);m.boite(Math.sin(a+0.3)*0.53,-0.02,Math.cos(a+0.3)*0.5,0.12,0.09,0.12,0.04,'#4fae3a');}}},
  {id:'sorcier',nom:'Chapeau de sorcier',prix:150,f(m){m.forme(G.cyl,0,0.02,0,1.7,0.09,1.7,'#5b3fc4','#3d2a8c');m.forme(G.cone,0,0.6,0,0.98,1.15,0.98,'#7a5be8','#4a33a5',-0.14);m.forme(G.cyl,0,0.14,0,0.98,0.15,0.98,'#ffd23f');m.forme(G.bille,0,1.14,-0.16,0.2,0.2,0.2,'#ffd23f');}},
  {id:'viking',nom:'Casque viking',prix:170,f(m){m.boite(0,0.12,0,1.06,0.46,1.02,0.22,'#aeb8d6','#7581a8');m.boite(0,0.0,0,1.12,0.15,1.08,0.05,'#e0a63a','#b97a1f');for(const s of [1,-1]){m.forme(G.cone,s*0.68,0.26,0,0.26,0.44,0.26,'#fff7e2','#d9c7a0',0,0,-s*1.05);m.forme(G.cone,s*0.88,0.54,0,0.17,0.44,0.17,'#fff7e2','#fff7e2',0,0,-s*0.12);}}},
  {id:'couronne',nom:'Couronne royale',prix:250,f(m){m.boite(0,0.08,0,0.92,0.24,0.88,0.06,'#ffd23f','#e39a12');for(let i=0;i<8;i++){const a=i*Math.PI/4;m.forme(G.cone4,Math.sin(a)*0.41,0.34,Math.cos(a)*0.39,0.24,0.34,0.24,'#ffe683','#ffc51f',0,a+0.78,0);if(i%2===0)m.forme(G.bille,Math.sin(a)*0.46,0.1,Math.cos(a)*0.44,0.14,0.14,0.14,i%4?'#3f8cff':'#ff4b6b');}}},
  {id:'licorne',nom:'Corne de licorne',prix:300,f(m){for(let i=0;i<5;i++)m.forme(G.cyl,0,0.06+i*0.16,0.2+i*0.045,0.3-i*0.056,0.17,0.3-i*0.056,['#ff9ed2','#ffe27a','#9ef0c8','#9ed4ff','#d6b0ff'][i],null,0.28);for(const s of [1,-1])m.forme(G.cone4,s*0.34,0.12,-0.05,0.26,0.36,0.2,'#ffffff','#e8def8',0,0.78,0);for(let i=0;i<4;i++)m.boite(0,0.1-i*0.2,-0.42-i*0.02,0.34,0.26,0.24,0.11,['#ff9ed2','#ffe27a','#9ed4ff','#d6b0ff'][i]);}},
  {id:'aureole',nom:'Auréole',prix:350,f(m){m.forme(new T.TorusGeometry(0.42,0.07,8,28),0,0.42,0,1,1,1,'#fff2a8','#ffd23f',Math.PI/2);}}
];
const AMIS=[
  {id:'aucun',nom:'Personne',prix:0,f(){}},
  {id:'poussin',nom:'Pipou le poussin',prix:120,f(m){m.boite(0,0,0,0.52,0.48,0.52,0.2,'#ffe25a','#ffbe2e');m.forme(G.cone4,0,-0.01,0.32,0.16,0.18,0.14,'#ff8a2a',null,Math.PI/2);m.boite(0,0.27,0,0.09,0.14,0.09,0.04,'#ffbe2e');yeux(m,0.12,0.07,0.265,0.08);for(const s of [1,-1])m.boite(s*0.29,-0.02,0,0.09,0.25,0.28,0.04,'#ffbe2e','#f59e0b');}},
  {id:'grenouille',nom:'Croa la grenouille',prix:160,f(m){m.boite(0,0,0,0.62,0.42,0.54,0.18,'#6fd45a','#3a9a3a');for(const s of [1,-1]){m.forme(G.bille,s*0.17,0.25,0.12,0.24,0.24,0.24,'#ffffff');m.forme(G.bille,s*0.17,0.27,0.215,0.11,0.13,0.07,'#1b1d3a');}m.boite(0,-0.05,0.27,0.34,0.05,0.03,0.015,'#1f5c28');}},
  {id:'chat',nom:'Minou le chat',prix:200,f(m){m.boite(0,0,0,0.56,0.48,0.5,0.17,'#ff9f4a','#e2742a');for(const s of [1,-1])m.forme(G.cone4,s*0.17,0.3,0,0.2,0.24,0.14,'#ff9f4a','#e2742a',0,0.78,0);yeux(m,0.13,0.06,0.255,0.085);m.boite(0,-0.04,0.265,0.08,0.05,0.03,0.02,'#ff7ab0');m.boite(0,0.05,-0.36,0.1,0.1,0.32,0.05,'#ff9f4a');m.boite(0,0.17,-0.5,0.1,0.3,0.1,0.05,'#ffffff','#ff9f4a');}},
  {id:'robot',nom:'Bip le robot',prix:280,f(m){m.boite(0,0,0,0.56,0.5,0.46,0.09,'#dfe6f7','#8f9cc4');m.boite(0,0.04,0.235,0.42,0.26,0.04,0.02,'#1b2348');for(const s of [1,-1]){m.boite(s*0.1,0.05,0.262,0.09,0.12,0.02,0.01,'#4df0ff');m.boite(s*0.31,0,0,0.08,0.18,0.18,0.03,'#ff6b57');}m.forme(G.cyl,0,0.34,0,0.04,0.2,0.04,'#8f9cc4');m.forme(G.bille,0,0.47,0,0.13,0.13,0.13,'#ff6b57');}},
  {id:'fantome',nom:'Bouh le fantôme',prix:340,f(m){m.boite(0,0.06,0,0.54,0.56,0.5,0.24,'#ffffff','#dfe3ff');for(let i=-1;i<2;i++)m.forme(G.cone,i*0.17,-0.28,0,0.2,0.2,0.28,'#dfe3ff','#c4ccff',Math.PI);yeux(m,0.12,0.1,0.24,0.1);m.boite(0,-0.04,0.25,0.1,0.1,0.03,0.04,'#1b1d3a');}},
  {id:'dragon',nom:'Braise le dragon',prix:500,f(m){m.boite(0,0,0,0.54,0.48,0.54,0.16,'#ef4f5f','#a8233f');m.boite(0,-0.06,0.3,0.36,0.24,0.2,0.08,'#ff7a6b','#c9354a');yeux(m,0.13,0.13,0.27,0.09);for(const s of [1,-1]){m.forme(G.cone4,s*0.16,0.32,-0.05,0.12,0.26,0.12,'#ffe9b8','#ffc95a',-0.3);m.boite(s*0.07,-0.04,0.405,0.04,0.04,0.02,0.01,'#5a0f22');}for(let i=0;i<3;i++)m.forme(G.cone4,0,0.2-i*0.14,-0.28-i*0.04,0.12,0.2,0.16,'#ffc95a',null,-0.9);},f2(m){for(const s of [1,-1])m.boite(s*0.46,0.12,-0.05,0.46,0.06,0.34,0.03,'#ffb14a','#e0702a');}}
];
function yeux(m,x,y,z,t){for(const s of [1,-1]){m.boite(s*x,y,z,t,t*1.35,0.03,0.014,'#1b1d3a');m.boite(s*x+t*0.18,y+t*0.32,z+0.013,t*0.36,t*0.36,0.02,0.008,'#ffffff');}}
const TRAINEES=[
  {id:'aucun',nom:'Aucune',prix:0,c:[]},
  {id:'nuage',nom:'Nuages',prix:50,c:['#ffffff','#e4ecff']},
  {id:'feuilles',nom:'Feuilles',prix:80,c:['#7bd653','#43a53d','#ffb347']},
  {id:'bulles',nom:'Bulles',prix:120,c:['#8fe6ff','#5ab6ff','#ffffff'],g:-3},
  {id:'or',nom:'Poudre d’or',prix:180,c:['#ffd23f','#fff2a8','#ff9d1c']},
  {id:'feu',nom:'Flammes',prix:240,c:['#ffcf3a','#ff7a1f','#e8380d'],g:-5},
  {id:'arc',nom:'Arc-en-ciel',prix:360,c:['#ff4b5c','#ff9d1c','#ffe23f','#3fd07a','#3f9cff','#a05cff'],ruban:true}
];
const VISAGES=[
  {id:'sourire',nom:'Sourire',prix:0},{id:'malin',nom:'Malin',prix:30},{id:'joie',nom:'Fou de joie',prix:50},{id:'lunettes',nom:'Lunettes noires',prix:90},{id:'robot',nom:'Robot',prix:110},{id:'chat',nom:'Museau',prix:110}
];
function dessine(x,id,ferme){
  x.clearRect(0,0,256,216);const n='#1b1d3a';x.lineCap='round';x.lineJoin='round';
  const oeil=(a,b,w,h)=>{if(ferme){x.strokeStyle=n;x.lineWidth=9;x.beginPath();x.moveTo(a-w,b+4);x.quadraticCurveTo(a,b+16,a+w,b+4);x.stroke();return;}x.fillStyle=n;x.beginPath();x.ellipse(a,b,w,h,0,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(a+w*0.32,b-h*0.38,w*0.4,0,7);x.fill();x.beginPath();x.arc(a-w*0.3,b+h*0.42,w*0.2,0,7);x.fill();};
  const joues=()=>{x.fillStyle='rgba(255,95,110,.38)';for(const a of [38,218]){x.beginPath();x.ellipse(a,134,19,12,0,0,7);x.fill();}};
  x.strokeStyle=n;
  if(id==='robot'){x.fillStyle='#1b2348';x.beginPath();x.roundRect?x.roundRect(22,44,212,124,28):x.rect(22,44,212,124);x.fill();x.fillStyle='#4df0ff';if(ferme){x.fillRect(66,92,34,8);x.fillRect(156,92,34,8);}else{x.fillRect(68,72,30,42);x.fillRect(158,72,30,42);}for(let i=0;i<5;i++)x.fillRect(84+i*19,134,12,12);return;}
  joues();
  if(id==='lunettes'){x.fillStyle=n;x.beginPath();x.moveTo(22,66);x.lineTo(234,66);x.lineTo(228,104);x.quadraticCurveTo(214,128,176,124);x.quadraticCurveTo(146,120,140,88);x.lineTo(116,88);x.quadraticCurveTo(110,120,80,124);x.quadraticCurveTo(42,128,28,104);x.closePath();x.fill();x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=8;for(const a of [52,162]){x.beginPath();x.moveTo(a,104);x.lineTo(a+22,78);x.stroke();}x.strokeStyle=n;x.lineWidth=9;x.beginPath();x.moveTo(104,156);x.quadraticCurveTo(136,176,160,148);x.stroke();return;}
  if(id==='joie'){x.lineWidth=11;for(const a of [76,180]){x.beginPath();x.moveTo(a-22,108);x.lineTo(a,82);x.lineTo(a+22,108);x.stroke();}}else{oeil(76,96,17,id==='malin'?18:25);oeil(180,96,17,id==='malin'?18:25);}
  x.lineWidth=9;x.strokeStyle=n;
  if(id==='malin'){x.beginPath();x.moveTo(50,62);x.lineTo(100,74);x.moveTo(206,62);x.lineTo(156,74);x.stroke();x.beginPath();x.moveTo(98,152);x.quadraticCurveTo(140,172,166,142);x.stroke();}
  else if(id==='chat'){x.fillStyle='#ff6f9c';x.beginPath();x.moveTo(114,128);x.lineTo(142,128);x.lineTo(128,144);x.closePath();x.fill();x.lineWidth=7;x.beginPath();x.moveTo(128,144);x.quadraticCurveTo(126,164,102,158);x.moveTo(128,144);x.quadraticCurveTo(130,164,154,158);x.stroke();x.lineWidth=4;for(const s of [1,-1])for(const d of [-7,7]){x.beginPath();x.moveTo(128+s*70,144+d*0.5);x.lineTo(128+s*114,144+d*1.8);x.stroke();}}
  else{x.fillStyle='#7d1f35';x.beginPath();x.moveTo(98,136);x.quadraticCurveTo(128,146,158,136);x.quadraticCurveTo(152,176,128,176);x.quadraticCurveTo(104,176,98,136);x.closePath();x.fill();x.stroke();x.fillStyle='#ff7a8c';x.beginPath();x.ellipse(128,167,15,7,0,0,7);x.fill();}
}
class Heros{
  constructor(scene,fantome){
    this.g=new T.Group();this.c=new T.Group();this.g.add(this.c);scene.add(this.g);this.fantome=fantome;this.phase=0;this.sq=0;this.sqv=0;this.vrille=0;this.cligne=2;this.temps=0;this.danse=false;
    const M=(col)=>{const m=new T.MeshLambertMaterial({color:C(col)});if(fantome){m.transparent=true;m.opacity=0.28;m.depthWrite=false;m.color.set('#ffffff');m.emissive.set('#8fb6ff');}return m;};
    this.m={haut:M('#3b82f6'),bas:M('#1e3a8a'),peau:M('#f1c27d'),cheveux:M('#4a2f1b'),semelle:M('#ffffff')};
    const bl=(w,h,d,r)=>new Moule().boite(0,0,0,w,h,d,r,'#ffffff').geo(),x=(g,m,a,b,c,p)=>{const q=new T.Mesh(g,m);q.position.set(a,b,c);q.castShadow=!fantome;q.receiveShadow=!fantome;(p||this.c).add(q);return q;};
    const J=(a,b)=>{const q=new T.Group();q.position.set(a,b,0);this.c.add(q);return q;};
    this.jg=J(-0.17,0.42);this.jd=J(0.17,0.42);for(const j of [this.jg,this.jd]){x(bl(0.27,0.36,0.3,0.09),this.m.bas,0,-0.14,0,j);x(bl(0.31,0.17,0.42,0.07),this.m.semelle,0,-0.335,0.05,j);}
    this.tronc=x(bl(0.68,0.54,0.46,0.15),this.m.haut,0,0.63,0);
    this.bg=J(-0.42,0.8);this.bd=J(0.42,0.8);for(const b of [this.bg,this.bd]){x(bl(0.23,0.38,0.27,0.1),this.m.haut,0,-0.13,0,b);x(bl(0.23,0.22,0.25,0.1),this.m.peau,0,-0.36,0,b);}
    this.tete=new T.Group();this.tete.position.y=0.86;this.c.add(this.tete);
    x(bl(0.98,0.84,0.9,0.22),this.m.peau,0,0.42,0,this.tete);
    this.chev=new T.Group();this.tete.add(this.chev);x(bl(1.04,0.3,0.96,0.14),this.m.cheveux,0,0.76,-0.02,this.chev);x(bl(1.03,0.56,0.3,0.14),this.m.cheveux,0,0.5,-0.36,this.chev);x(bl(0.4,0.2,0.2,0.09),this.m.cheveux,-0.18,0.69,0.42,this.chev);x(bl(0.34,0.16,0.18,0.08),this.m.cheveux,0.2,0.72,0.42,this.chev);
    if(!fantome){this.tv=['',''].map(()=>toile(256,216,()=>{}));this.mv=new T.MeshBasicMaterial({map:this.tv[0],transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});const v=new T.Mesh(new T.PlaneGeometry(0.86,0.73),this.mv);v.position.set(0,0.38,0.456);this.tete.add(v);}
    this.chapeau=new T.Group();this.chapeau.position.y=0.86;this.tete.add(this.chapeau);
    this.ami=new T.Group();if(!fantome)scene.add(this.ami);this.amiPos=new T.Vector3(0,1,0);
    this.etiq=null;
  }
  tenue(l){
    this.look=l;
    if(this.fantome)return;
    for(const k of ['haut','bas','peau','cheveux'])this.m[k].color.set(l[k]);
    this.tv.forEach((t,i)=>{dessine(t.image.getContext('2d'),l.visage,i===1);t.needsUpdate=true;});
    const pose=(g,d)=>{while(g.children.length){const q=g.children.pop();q.geometry&&q.geometry.dispose();}g.userData.anim=null;if(!d||d.id==='aucun')return;const m=new Moule();d.f(m);g.add(maille(m,matBrille));if(d.f2){const n=new Moule();d.f2(n);const q=maille(n,matBrille);g.add(q);g.userData.anim=q;}};
    pose(this.chapeau,CHAPEAUX.find(c=>c.id===l.chapeau));pose(this.ami,AMIS.find(c=>c.id===l.ami));
    this.trainee=TRAINEES.find(t=>t.id===l.trainee)||TRAINEES[0];
  }
  evt(e){if(e==='saut'){this.sqv+=5;}else if(e==='double'){this.vrille=1;this.sqv+=4;}else if(e==='pose')this.sqv-=6;else if(e==='rebond'){this.sqv+=8;this.vrille=1;}}
  /* p : état du joueur (moteur) */
  anime(dt,p,o){
    o=o||{};this.temps+=dt;const t=this.temps;this.g.position.set(p.x,p.y,p.z);
    let d=p.cap-this.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));this.g.rotation.y+=d*Math.min(1,dt*16);
    this.sqv+=(-this.sq*330-this.sqv*17)*dt;this.sq+=this.sqv*dt;const s=Math.max(-0.35,Math.min(0.35,this.sq));this.c.scale.set(1-s*0.6,1+s,1-s*0.6);
    const v=Math.hypot(p.vx,p.vz),lis=(q,a,k)=>q+(a-q)*Math.min(1,dt*(k||18)),R=(q,x,z,k)=>{q.rotation.x=lis(q.rotation.x,x,k);q.rotation.z=lis(q.rotation.z,z||0,k);};
    let inc=0,dy=0,tx=0;
    if(this.vrille>0){this.vrille=Math.max(0,this.vrille-dt*2.6);const e=1-this.vrille;this.c.rotation.x=(e*e*(3-2*e))*Math.PI*2;this.c.position.y=Math.sin(e*Math.PI)*0.25;}else{this.c.rotation.x=0;this.c.position.y=0;}
    if(this.danse){const b=t*7.5;dy=Math.abs(Math.sin(b))*0.22;R(this.jg,Math.sin(b)*0.5,0);R(this.jd,-Math.sin(b)*0.5,0);R(this.bg,0,-2.5+Math.sin(b*2)*0.35);R(this.bd,0,2.5+Math.sin(b*2)*0.35);tx=0.1;this.tete.rotation.z=Math.sin(b)*0.16;}
    else if(p.tElan>0){R(this.jg,0.9,0,40);R(this.jd,1.2,0,40);R(this.bg,1.6,-0.3,40);R(this.bd,1.6,0.3,40);inc=0.75;this.tete.rotation.z=0;}
    else if(!p.sol&&!o.pose){if(p.vent){R(this.jg,0.3+Math.sin(t*9)*0.4,-0.3);R(this.jd,0.3-Math.sin(t*9)*0.4,0.3);R(this.bg,0,-1.7+Math.sin(t*12)*0.2);R(this.bd,0,1.7-Math.sin(t*12)*0.2);}
      else if(p.vy>0){R(this.jg,-0.7,0);R(this.jd,0.45,0);R(this.bg,-2.6,-0.25);R(this.bd,-2.4,0.25);}else{R(this.jg,-0.35,-0.12);R(this.jd,0.35,0.12);R(this.bg,-0.3,-1.9-Math.sin(t*22)*0.25);R(this.bd,-0.3,1.9+Math.sin(t*22)*0.25);}this.tete.rotation.z=0;}
    else if(v>0.7){this.phase+=dt*v*1.75;const a=Math.min(1,v/6),w=Math.sin(this.phase);R(this.jg,w*1.05*a,0,40);R(this.jd,-w*1.05*a,0,40);R(this.bg,-w*1.1*a,-0.16,40);R(this.bd,w*1.1*a,0.16,40);dy=Math.abs(Math.cos(this.phase))*0.09*a;inc=0.13*a;this.tete.rotation.z=w*0.035;}
    else{R(this.jg,0,0);R(this.jd,0,0);const b=Math.sin(t*2.2);R(this.bg,b*0.05,-0.12-b*0.03);R(this.bd,b*0.05,0.12+b*0.03);this.tronc.scale.y=1+b*0.015;this.tete.position.y=0.86+b*0.012;this.tete.rotation.z=Math.sin(t*0.9)*0.04;}
    if(!this.vrille){this.c.position.y=dy;this.c.rotation.x=lis(this._i||0,inc,14);this._i=this.c.rotation.x;}
    this.tete.rotation.x=lis(this.tete.rotation.x,p.sol||o.pose?tx:(p.vy>0?-0.2:0.22),10);
    if(this.fantome)return;
    this.cligne-=dt;if(this.cligne<0)this.cligne=1.8+Math.random()*3;const f=this.cligne<0.12?1:0;if(this.mv.map!==this.tv[f]){this.mv.map=this.tv[f];}
    if(this.chapeau.userData.anim)this.chapeau.userData.anim.rotation.y+=dt*(6+v*3+(p.sol?0:16));
    // Le compagnon flotte derrière l'épaule
    const c=this.g.rotation.y,ax=p.x-Math.sin(c)*0.55-Math.cos(c)*1.2,az=p.z-Math.cos(c)*0.55+Math.sin(c)*1.2,k=Math.min(1,dt*(o.pose?20:6.5));
    if(this.amiPos.distanceTo(this.g.position)>14)this.amiPos.set(ax,p.y+1.5,az);
    this.amiPos.x+=(ax-this.amiPos.x)*k;this.amiPos.z+=(az-this.amiPos.z)*k;this.amiPos.y+=(p.y+1.45-this.amiPos.y)*k;
    this.ami.position.copy(this.amiPos);this.ami.position.y+=Math.sin(t*3.2)*0.12;this.ami.rotation.y=c;this.ami.rotation.z=Math.sin(t*2.1)*0.1;
    const w=this.ami.userData.anim;if(w){w.scale.y=1;w.rotation.z=Math.sin(t*16)*0.12;w.position.y=Math.sin(t*16)*0.03;}
  }
  montre(v){this.g.visible=v;}
}
window.Garderobe={COULEURS,CHAPEAUX,AMIS,TRAINEES,VISAGES,Heros,dessine};
})();
