/* Tout ce qui se voit dans un niveau : îles, ciel, mer, pièges animés, particules. */
(function(){
'use strict';
const T=THREE;
T.ColorManagement.legacyMode=false;
const K={};const C=h=>K[h]||(K[h]=new T.Color(h));
const hasard=Niveaux.hasard;

const THEMES=[
 {cle:'iles',nom:'Les Îles Vertes',haut:'#2f9bf0',bas:'#cdeeff',soleil:'#fff3d0',ciel:0.62,sol:0.95,mer:'eau',merA:'#1aa7cf',merB:'#7fe3ea',dessus:'#74d14c',dessus2:'#5cbc3f',flanc:'#b87a4b',flanc2:'#7d4a30',roche:'#8d6a58',accent:'#ff6b57',decor:['arbre','fleur','herbe','champi'],amb:'pollen',ambC:'#fffbd0',slime:'#ff7ab0',nuage:'#ffffff',lum:[18,34,14]},
 {cle:'canyon',nom:'Le Canyon Doré',haut:'#f0774a',bas:'#ffe2a6',soleil:'#ffd59a',ciel:0.6,sol:0.98,mer:'sable',merA:'#dd9548',merB:'#f6c377',dessus:'#f5bd62',dessus2:'#e5a447',flanc:'#cf5f41',flanc2:'#8c3530',roche:'#a8483a',accent:'#19a8a0',decor:['cactus','rocher','herbeS'],amb:'pollen',ambC:'#ffdf9a',slime:'#3cc4a4',nuage:'#ffe9c9',lum:[26,24,10]},
 {cle:'glacier',nom:'Le Glacier',haut:'#3b6fd6',bas:'#dff2ff',soleil:'#ffffff',ciel:0.72,sol:0.8,mer:'eau',merA:'#5aa9dc',merB:'#c9efff',dessus:'#ffffff',dessus2:'#e3f1fc',flanc:'#8db7e6',flanc2:'#4d74b8',roche:'#6d8fc7',accent:'#ff5f6d',decor:['sapin','rocherN','cristal'],amb:'neige',ambC:'#ffffff',slime:'#8f7bff',nuage:'#f4fbff',lum:[-16,30,18]},
 {cle:'volcan',nom:'Le Volcan',haut:'#2a1238',bas:'#d9503a',soleil:'#ffc79a',ciel:0.72,sol:0.85,mer:'lave',merA:'#e8380d',merB:'#ffc23a',dessus:'#b095b8',dessus2:'#957aa3',flanc:'#54405f',flanc2:'#2d2038',roche:'#3b2c47',accent:'#ffb020',decor:['basalte','rocherV','braise'],amb:'braise',ambC:'#ffb24a',slime:'#ffb020',nuage:'#7b3f55',lum:[14,30,-16]},
 {cle:'etoiles',nom:'Les Étoiles',haut:'#0a0a2e',bas:'#6b34a8',soleil:'#dcd2ff',ciel:0.75,sol:0.85,mer:null,dessus:'#c3b0ff',dessus2:'#a892f2',flanc:'#6a55c9',flanc2:'#38277f',roche:'#4b38a0',accent:'#3ff0d0',decor:['cristal','lampe','rocherE'],amb:'poussiere',ambC:'#d9ccff',slime:'#3ff0d0',nuage:null,lum:[16,32,16]},
 {cle:'bonbons',nom:'Bonbonville',haut:'#7d8dff',bas:'#ffdcee',soleil:'#fff4e0',ciel:0.68,sol:0.88,mer:'eau',merA:'#ff8fc4',merB:'#ffd9ec',dessus:'#8df0cd',dessus2:'#62d8b2',flanc:'#e8b071',flanc2:'#a5653a',roche:'#c98a52',accent:'#ff5fa8',decor:['sucette','canne','guimauve','berlingot'],amb:'pollen',ambC:'#ffffff',slime:'#9b6bff',nuage:'#ffd3ea',lum:[18,32,16]},
 {cle:'ocean',nom:'Le Fond des Mers',haut:'#0a4ea8',bas:'#3cc0d4',soleil:'#e2fbff',ciel:0.74,sol:0.78,mer:'sable',merA:'#2f93ad',merB:'#8fdcd2',dessus:'#ffe0a0',dessus2:'#f3c878',flanc:'#ff8573',flanc2:'#a8416c',roche:'#c4567a',accent:'#ffd23f',decor:['corail','algue','etoileMer','rocherM'],amb:'bulle',ambC:'#dffaff',slime:'#ff7a4d',nuage:null,lum:[8,36,10]},
 {cle:'cite',nom:'La Cité des Néons',haut:'#070a24',bas:'#2b2f86',soleil:'#cfd8ff',ciel:0.85,sol:0.75,mer:'neon',merA:'#141545',merB:'#ff3fb4',dessus:'#6673d6',dessus2:'#5360c2',flanc:'#343a86',flanc2:'#1a1d4c',roche:'#262a66',accent:'#35f0ff',decor:['antenne','neonR','neonB','caisse'],amb:'poussiere',ambC:'#8ff4ff',slime:'#3cf27a',nuage:null,lum:[14,32,18]}
];

/* ---------- Moule : fusionne plein de petites formes en un seul maillage ---------- */
const gabarit=(function(){const g=new T.BoxGeometry(1,1,1,3,3,3),p=g.attributes.position,l=[];for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],s=v.map(Math.sign),t=v.map(q=>Math.abs(q)>0.4?1:0);const n=Math.hypot(t[0],t[1],t[2]);l.push([s[0],s[1],s[2],s[0]*t[0]/n,s[1]*t[1]/n,s[2]*t[2]/n]);}return{l,i:Array.from(g.index.array)};})();
class Moule{
  constructor(){this.p=[];this.n=[];this.c=[];this.i=[];}
  get vide(){return !this.p.length;}
  boite(x,y,z,w,h,d,r,haut,bas,ry){
    const o=this.p.length/3,a=C(haut),b=C(bas||haut),co=Math.cos(ry||0),si=Math.sin(ry||0);r=Math.min(r,w/2,h/2,d/2);
    for(const q of gabarit.l){
      const px=q[0]*(w/2-r)+q[3]*r,py=q[1]*(h/2-r)+q[4]*r,pz=q[2]*(d/2-r)+q[5]*r,k=py/h+0.5;
      this.p.push(x+px*co+pz*si,y+py,z-px*si+pz*co);this.n.push(q[3]*co+q[5]*si,q[4],-q[3]*si+q[5]*co);
      this.c.push(b.r+(a.r-b.r)*k,b.g+(a.g-b.g)*k,b.b+(a.b-b.b)*k);}
    for(const i of gabarit.i)this.i.push(o+i);return this;
  }
  forme(g,x,y,z,sx,sy,sz,haut,bas,rx,ry,rz){
    const o=this.p.length/3,m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0)),new T.Vector3(sx,sy,sz)),nm=new T.Matrix3().getNormalMatrix(m),v=new T.Vector3(),a=C(haut),b=C(bas||haut);
    const P=g.attributes.position,N=g.attributes.normal;if(!g.boundingBox)g.computeBoundingBox();const y0=g.boundingBox.min.y,yh=g.boundingBox.max.y-y0||1;
    for(let i=0;i<P.count;i++){const k=(P.getY(i)-y0)/yh;v.fromBufferAttribute(P,i).applyMatrix4(m);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);this.c.push(b.r+(a.r-b.r)*k,b.g+(a.g-b.g)*k,b.b+(a.b-b.b)*k);}
    if(g.index)for(const i of g.index.array)this.i.push(o+i);else for(let i=0;i<P.count;i++)this.i.push(o+i);return this;
  }
  geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.computeBoundingSphere();return g;}
}
const matV=new T.MeshLambertMaterial({vertexColors:true});
/* Découpe : les blocs placés entre la caméra et le héros s'effacent en pointillés (coordonnées caméra). */
const coupe={force:{value:0},heros:{value:new T.Vector3(0,0,-10)},haut:{value:new T.Vector3(0,1,0)},seuil:{value:-0.75}};
matV.onBeforeCompile=s=>{s.uniforms.cF=coupe.force;s.uniforms.cH=coupe.heros;s.uniforms.cU=coupe.haut;s.uniforms.cS=coupe.seuil;
  s.fragmentShader='uniform float cF,cS;uniform vec3 cH,cU;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  if(cF>.5){vec3 q=-vViewPosition;float L=length(cH),k=dot(q,cH)/(L*L);
    if(k<1.-1.3/L&&dot(q-cH,cU)>cS){float e=smoothstep(1.15,1.75,length(q-cH*max(k,0.)));if(e<.98&&e<=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))+.02)discard;}}`);};
const matBrille=new T.MeshPhongMaterial({vertexColors:true,shininess:70,specular:0x666666});
const matFond=new T.MeshLambertMaterial({vertexColors:true});
const maille=(m,mat,o)=>{const x=new T.Mesh(m.geo?m.geo():m,mat||matV);x.castShadow=!(o&&o.sansOmbre);x.receiveShadow=true;return x;};

/* ---------- Petites formes de base ---------- */
const G={cone:new T.ConeGeometry(0.5,1,7),cone4:new T.ConeGeometry(0.5,1,4),cyl:new T.CylinderGeometry(0.5,0.5,1,10),tronc:new T.CylinderGeometry(0.36,0.5,1,7),bille:new T.IcosahedronGeometry(0.5,2),galet:new T.IcosahedronGeometry(0.5,0),octa:new T.OctahedronGeometry(0.5,0),tore:new T.TorusGeometry(0.5,0.09,8,28)};
const DECOR={
  arbre(m,x,y,z,s,R){const h=1.1+R()*0.7,v=R()<0.25?['#ffb347','#e8842b']:R()<0.5?['#62c84a','#3a9a3a']:['#7bd653','#43a53d'];m.forme(G.tronc,x,y+h*s/2,z,0.42*s,h*s,0.42*s,'#8a5a3a','#6b4129');
    const a=R()*3;m.boite(x,y+(h+0.55)*s,z,1.9*s,1.3*s,1.9*s,0.45*s,v[0],v[1],a);m.boite(x+0.1*s,y+(h+1.45)*s,z,1.25*s,0.95*s,1.25*s,0.38*s,v[0],v[1],a+0.6);},
  fleur(m,x,y,z,s,R){const c=['#ff6b8b','#ffd23f','#ffffff','#b07bff'][Math.floor(R()*4)];m.boite(x,y+0.16*s,z,0.06*s,0.34*s,0.06*s,0.02,'#4fae3a');for(let i=0;i<4;i++){const a=i*Math.PI/2+0.4;m.boite(x+Math.cos(a)*0.1*s,y+0.36*s,z+Math.sin(a)*0.1*s,0.15*s,0.08*s,0.15*s,0.04*s,c);}m.boite(x,y+0.39*s,z,0.12*s,0.1*s,0.12*s,0.04*s,'#ffc02e');},
  herbe(m,x,y,z,s,R){for(let i=0;i<4;i++){const a=R()*6.3,r=R()*0.16*s;m.forme(G.cone4,x+Math.cos(a)*r,y+0.15*s,z+Math.sin(a)*r,0.12*s,(0.28+R()*0.22)*s,0.12*s,'#8ee25f','#4fae3a',(R()-0.5)*0.5,a,(R()-0.5)*0.5);}},
  herbeS(m,x,y,z,s,R){for(let i=0;i<4;i++){const a=R()*6.3,r=R()*0.14*s;m.forme(G.cone4,x+Math.cos(a)*r,y+0.17*s,z+Math.sin(a)*r,0.09*s,(0.34+R()*0.25)*s,0.09*s,'#e8d27a','#b08a3a',(R()-0.5)*0.7,a,(R()-0.5)*0.7);}},
  champi(m,x,y,z,s,R){m.forme(G.tronc,x,y+0.16*s,z,0.2*s,0.34*s,0.2*s,'#fff4e0','#e6d2b5');m.boite(x,y+0.42*s,z,0.56*s,0.3*s,0.56*s,0.15*s,'#ff5b52','#d63a3a');m.boite(x+0.12*s,y+0.57*s,z+0.08*s,0.12*s,0.05*s,0.12*s,0.02,'#ffffff');m.boite(x-0.13*s,y+0.57*s,z-0.06*s,0.1*s,0.05*s,0.1*s,0.02,'#ffffff');},
  cactus(m,x,y,z,s,R){const h=1.3+R()*0.9,a=R()*6;m.boite(x,y+h*s/2,z,0.46*s,h*s,0.46*s,0.22*s,'#46b56a','#23804a',a);for(const k of [1,-1]){const q=0.45*k*s,hy=y+h*s*(0.45+R()*0.2);m.boite(x+Math.cos(a)*q,hy,z-Math.sin(a)*q,0.5*s,0.28*s,0.28*s,0.13*s,'#3fae62','#23804a',a);m.boite(x+Math.cos(a)*q*1.35,hy+0.28*s,z-Math.sin(a)*q*1.35,0.28*s,0.6*s,0.28*s,0.13*s,'#46b56a','#2a8c50',a);}m.boite(x,y+h*s+0.05*s,z,0.22*s,0.16*s,0.22*s,0.07*s,'#ff7ab0');},
  pierre(m,x,y,z,s,R,a,b){const n=1+Math.floor(R()*3);for(let i=0;i<n;i++){const q=(0.5+R()*0.6)*s;m.forme(G.galet,x+(R()-0.5)*0.6*s,y+q*0.28,z+(R()-0.5)*0.6*s,q*1.2,q*0.9,q,a,b,R()*3,R()*3,0);}},
  rocher(m,x,y,z,s,R){DECOR.pierre(m,x,y,z,s,R,'#e07a55','#a8483a');},
  rocherN(m,x,y,z,s,R){DECOR.pierre(m,x,y,z,s,R,'#ffffff','#7fa3d6');},
  rocherV(m,x,y,z,s,R){DECOR.pierre(m,x,y,z,s,R,'#6d5878','#2d2038');},
  rocherE(m,x,y,z,s,R){DECOR.pierre(m,x,y,z,s,R,'#9f8bf0','#4b38a0');},
  sapin(m,x,y,z,s,R){m.forme(G.tronc,x,y+0.3*s,z,0.34*s,0.6*s,0.34*s,'#7a5138','#5a3a28');const a=R()*2;for(let i=0;i<3;i++){const w=(1.7-i*0.45)*s,h=y+(0.85+i*0.62)*s;m.forme(G.cone,x,h,z,w,1.05*s,w,'#3d9c7a','#1f6b5c',0,a+i,0);m.forme(G.cone,x,h+0.24*s,z,w*0.62,0.62*s,w*0.62,'#ffffff','#e4f3ff',0,a+i,0);}},
  cristal(m,x,y,z,s,R){for(let i=0;i<3;i++){const h=(0.6+R()*0.9)*s;m.forme(G.octa,x+(R()-0.5)*0.6*s,y+h*0.42,z+(R()-0.5)*0.6*s,0.36*s,h*1.3,0.36*s,'#e9fdff','#54c8f0',(R()-0.5)*0.5,R()*3,(R()-0.5)*0.5);}},
  basalte(m,x,y,z,s,R){for(let i=0;i<4;i++){const h=(0.5+R()*1.6)*s;m.forme(G.cyl,x+(R()-0.5)*0.9*s,y+h/2,z+(R()-0.5)*0.9*s,0.5*s,h,0.5*s,'#7a6488','#2d2038',0,R()*3,0);}},
  braise(m,x,y,z,s,R){m.forme(G.galet,x,y+0.14*s,z,0.5*s,0.4*s,0.5*s,'#ffb13a','#d8300c',R(),R()*3,0);m.forme(G.galet,x+0.3*s,y+0.1*s,z+0.1*s,0.3*s,0.26*s,0.3*s,'#ff7a2a','#a5230c',R(),R()*3,0);},
  sucette(m,x,y,z,s,R){const c=[['#ff5fa8','#ffffff'],['#5fb8ff','#ffffff'],['#ffb52e','#fff2c8'],['#a06bff','#ffe0f4']][Math.floor(R()*4)],h=(1.7+R()*0.7)*s,a=R()*3;m.forme(G.cyl,x,y+h/2,z,0.13*s,h,0.13*s,'#ffffff','#e6d8f0');for(let i=0;i<4;i++){const r=(1.7-i*0.42)*s;m.forme(G.cyl,x,y+h+0.6*s,z,r,0.36*s+i*0.05*s,r,c[i%2],c[i%2],Math.PI/2,0,a);}},
  canne(m,x,y,z,s,R){const a=R()*6;for(let i=0;i<5;i++)m.forme(G.cyl,x,y+(0.12+i*0.24)*s,z,0.2*s,0.25*s,0.2*s,i%2?'#ffffff':'#ff4b5c');for(let i=0;i<4;i++){const q=i*0.8;m.boite(x+Math.cos(a)*(0.24-Math.cos(q)*0.24)*s,y+(1.25+Math.sin(q)*0.24)*s,z+Math.sin(a)*(0.24-Math.cos(q)*0.24)*s,0.2*s,0.2*s,0.2*s,0.08*s,i%2?'#ff4b5c':'#ffffff');}},
  guimauve(m,x,y,z,s,R){const c=['#ffffff','#ffc4e1','#c9e4ff'];for(let i=0;i<3;i++)m.boite(x+(R()-0.5)*0.7*s,y+0.17*s,z+(R()-0.5)*0.7*s,0.36*s,0.34*s,0.36*s,0.13*s,c[i],c[i],R()*3);},
  berlingot(m,x,y,z,s,R){const c=[['#ff8a3d','#ffd23f'],['#ff5fa8','#ff9fd0'],['#5fd0ff','#c0f0ff']][Math.floor(R()*3)];m.forme(G.octa,x,y+0.24*s,z,0.62*s,0.46*s,0.62*s,c[1],c[0],0.3,R()*3,0);},
  corail(m,x,y,z,s,R){const c=[['#ff6f91','#c2336b'],['#ffa04d','#d9582b'],['#b98bff','#6b3fc2']][Math.floor(R()*3)];for(let i=0;i<6;i++){const a=i*1.05+R()*0.5,h=(1+R()*1.1)*s,p=0.25+R()*0.45;m.forme(G.tronc,x+Math.cos(a)*h*p*0.45,y+h*0.46,z+Math.sin(a)*h*p*0.45,0.3*s,h,0.3*s,c[0],c[1],Math.sin(a)*p,0,-Math.cos(a)*p);m.forme(G.bille,x+Math.cos(a)*h*p*0.92,y+h*0.92,z+Math.sin(a)*h*p*0.92,0.34*s,0.34*s,0.34*s,c[0],c[0]);}},
  algue(m,x,y,z,s,R){for(let i=0;i<3;i++){const a=R()*6,r=0.24*s,h=0.36*s,n=3+Math.floor(R()*3);for(let k=0;k<n;k++)m.boite(x+Math.cos(a)*r+Math.sin(k*1.3+i)*0.1*s,y+(k+0.5)*h,z+Math.sin(a)*r,(0.22-k*0.02)*s,h*1.15,0.1*s,0.05*s,k%2?'#3fd08a':'#2fae7a','#1f7f63',a+k*0.3);}},
  etoileMer(m,x,y,z,s,R){const a=R()*6,c=R()<0.5?['#ff7a4d','#e04a2a']:['#ffd23f','#f0a51e'];for(let i=0;i<5;i++){const q=a+i*1.2566;m.boite(x+Math.cos(q)*0.2*s,y+0.07*s,z+Math.sin(q)*0.2*s,0.4*s,0.13*s,0.18*s,0.06*s,c[0],c[1],-q);}},
  rocherM(m,x,y,z,s,R){DECOR.pierre(m,x,y,z,s,R,'#ff9d8a','#a8416c');},
  antenne(m,x,y,z,s,R){const h=(1.6+R()*0.8)*s;m.boite(x,y+0.25*s,z,0.8*s,0.5*s,0.8*s,0.08*s,'#7c87e0','#3b428f');m.forme(G.cyl,x,y+h/2+0.4*s,z,0.1*s,h,0.1*s,'#c4ccff','#6d76c4');for(let i=0;i<2;i++)m.boite(x,y+h*(0.55+i*0.25)+0.4*s,z,(0.9-i*0.3)*s,0.07*s,0.07*s,0.03*s,'#c4ccff','#c4ccff',R()*3);m.forme(G.bille,x,y+h+0.5*s,z,0.26*s,0.26*s,0.26*s,'#ff6a7a','#ff3b5c');},
  neonR(m,x,y,z,s,R){m.forme(G.cyl,x,y+0.09*s,z,0.44*s,0.18*s,0.44*s,'#3b428f');m.forme(G.cyl,x,y+0.65*s,z,0.17*s,1*s,0.17*s,'#ffb3e2','#ff3fb4');},
  neonB(m,x,y,z,s,R){m.forme(G.cyl,x,y+0.09*s,z,0.44*s,0.18*s,0.44*s,'#3b428f');m.forme(G.cyl,x,y+0.65*s,z,0.17*s,1*s,0.17*s,'#d2ffff','#22d8f0');},
  caisse(m,x,y,z,s,R){m.boite(x,y+0.24*s,z,0.5*s,0.48*s,0.5*s,0.06*s,'#8d98f0','#434ba0',R()*3);m.boite(x,y+0.49*s,z,0.3*s,0.04*s,0.3*s,0.01,'#ffd23f');},
  lampe(m,x,y,z,s,R){m.forme(G.cyl,x,y+0.5*s,z,0.1*s,1*s,0.1*s,'#e6e0ff','#8a7ad6');m.forme(G.bille,x,y+1.15*s,z,0.42*s,0.42*s,0.42*s,'#fffbe0','#ffd76b');}
};
/* Une île : terre arrondie, dessus coloré qui déborde, rocher dessous */
function ile(m,b,th,R,o){
  o=o||{};const {x,y,z,w,d}=b,h=b.h||1,g=b.t==='glace',cap=g?'#d4f5ff':b.col||th.dessus,cap2=g?'#8edcf7':b.col||th.dessus2;
  m.boite(x,y-h/2-0.1,z,w-0.12,h,d-0.12,0.16,th.flanc,th.flanc2);
  m.boite(x,y-0.17,z,w,0.34,d,0.14,cap,cap2);
  if(!b.col&&Math.min(w,d)>=2.9){const cl=new T.Color().copy(C(cap)).lerp(C(g?'#ffffff':cap2),g?0.7:0.55),k='#'+cl.getHexString(),n=Math.floor(w*d/9)+1;for(let i=0;i<n;i++){const a=0.7+R()*1.5,c=0.7+R()*1.5;m.boite(x+(R()-0.5)*(w-a-0.7),y+0.001,z+(R()-0.5)*(d-c-0.7),a,0.03,c,0.015,k);}}
  if(b.nu)return;
  if(!g&&!o.net){const n=Math.floor((w+d)*0.8);for(let i=0;i<n;i++){const s=R()<0.5,k=R()<0.5?1:-1,l=0.35+R()*0.5,hh=0.22+R()*0.3;
    if(s)m.boite(x+(R()-0.5)*(w-0.9),y-0.3-hh/2,z+k*(d/2-0.02),l,hh+0.2,0.14,0.06,cap2);else m.boite(x+k*(w/2-0.02),y-0.3-hh/2,z+(R()-0.5)*(d-0.9),0.14,hh+0.2,l,0.06,cap2);}}
  const t=Math.min(w,d);
  m.boite(x,y-h-0.45,z,w*0.76,0.95,d*0.76,0.3,th.roche,th.flanc2);
  if(t>3.4)m.boite(x+(R()-0.5)*0.4,y-h-1.25,z+(R()-0.5)*0.4,w*0.46,1.2,d*0.46,0.35,th.flanc2,th.flanc2,R()*0.4);
  if(t>5.5)m.forme(G.cone,x,y-h-2.4,z,w*0.32,1.9,d*0.32,th.flanc2,th.roche,Math.PI,R(),0);
}

/* ---------- Textures dessinées ---------- */
function toile(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;}
const texHalo=toile(128,128,(x)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.35,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);});
const texOmbre=toile(64,64,(x)=>{const g=x.createRadialGradient(32,32,4,32,32,31);g.addColorStop(0,'rgba(10,12,40,.62)');g.addColorStop(0.7,'rgba(10,12,40,.45)');g.addColorStop(1,'rgba(10,12,40,0)');x.fillStyle=g;x.fillRect(0,0,64,64);});
const chevrons=(a,b)=>{const t=toile(64,64,(x)=>{x.fillStyle=a;x.fillRect(0,0,64,64);x.strokeStyle=b;x.lineWidth=13;x.lineJoin='miter';x.beginPath();x.moveTo(8,46);x.lineTo(32,22);x.lineTo(56,46);x.stroke();});t.wrapS=t.wrapT=T.RepeatWrapping;return t;};
const texFissure=toile(128,128,(x)=>{const R=hasard(5);x.fillStyle='#fff';x.fillRect(0,0,128,128);x.strokeStyle='rgba(60,25,15,.75)';x.lineWidth=4;for(let i=0;i<7;i++){let a=64+R()*16-8,b=64+R()*16-8,g=i*0.9+R();x.beginPath();x.moveTo(a,b);for(let k=0;k<4;k++){g+=(R()-0.5)*0.9;a+=Math.cos(g)*17;b+=Math.sin(g)*17;x.lineTo(a,b);}x.stroke();}});
const halo=(col,t,o)=>{const s=new T.Sprite(new T.SpriteMaterial({map:texHalo,color:C(col),blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:o||0.6,fog:false}));s.scale.setScalar(t);return s;};
const geoEtoile=(function(){const s=new T.Shape();for(let i=0;i<10;i++){const r=i%2?0.52:1.05,a=i*Math.PI/5+Math.PI/2;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}s.closePath();const g=new T.ExtrudeGeometry(s,{depth:0.28,bevelEnabled:true,bevelSize:0.12,bevelThickness:0.12,bevelSegments:2});g.center();return g;})();
const geoPiece=(function(){const m=new Moule();m.forme(new T.CylinderGeometry(0.42,0.42,0.14,18),0,0,0,1,1,1,'#ffc51f','#ffc51f',Math.PI/2);m.forme(new T.CylinderGeometry(0.3,0.3,0.18,18),0,0,0,1,1,1,'#ffe06a','#ffe06a',Math.PI/2);m.boite(0,0,0,0.12,0.34,0.22,0.03,'#e89a00');return m.geo();})();
const geoBille=new T.IcosahedronGeometry(0.5,3);
const matPiece=new T.MeshPhongMaterial({vertexColors:true,shininess:90,specular:0x886622,emissive:0x5a3500});
const matGemme=new T.MeshPhongMaterial({color:C('#ff4fa3'),emissive:C('#8a1050'),shininess:120,specular:0xffffff,flatShading:true});
const matGemmeVue=new T.MeshPhongMaterial({color:C('#b9c3e8'),transparent:true,opacity:0.45,flatShading:true});
const matEtoile=new T.MeshPhongMaterial({color:C('#ffd02e'),emissive:C('#7a4a00'),shininess:80,specular:0x997733});
const NOISE='float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}';

/* ---------- Ciel et mer ---------- */
function ciel(th){
  return new T.Mesh(new T.SphereGeometry(320,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{h:{value:C(th.haut)},b:{value:C(th.bas)},s:{value:C(th.soleil)},d:{value:new T.Vector3(...th.lum).normalize()},e:{value:th.cle==='etoiles'?1:th.cle==='volcan'?0.35:th.cle==='cite'?0.7:0},t:{value:0}},
    vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 v;uniform vec3 h,b,s,d;uniform float e,t;'+NOISE+'void main(){vec3 n=normalize(v);float y=max(n.y,0.);vec3 c=mix(b,h,pow(smoothstep(-.02,.75,n.y),.62));float a=max(dot(n,d),0.);c+=s*(smoothstep(.9965,.998,a)*.8+pow(a,40.)*.3+pow(a,6.)*.1)*(1.-e*.6);if(e>0.){vec2 g=vec2(atan(n.x,n.z)*28.,n.y*34.);vec2 i=floor(g),f=fract(g)-.5;float r=h2(i);vec2 o=vec2(h2(i+3.),h2(i+7.))-.5;float k=smoothstep(.09*r,.0,length(f-o*.6))*step(.55,r)*(.6+.4*sin(t*2.+r*40.));c+=vec3(1.,.95,.9)*k*e*smoothstep(-.3,.2,n.y+.3);float q=ns(n.xy*3.+n.z*2.)*ns(n.zy*5.);c+=vec3(.5,.18,.6)*q*q*e*.7;}gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}'}));
}
function mer(th,force){
  const type=force||th.mer;if(!type)return null;const l=type==='lave',a=l?'#e8380d':th.merA,b=l?'#ffc23a':th.merB;
  const m=new T.Mesh(new T.CircleGeometry(300,48),new T.ShaderMaterial({fog:false,uniforms:{t:{value:0},a:{value:C(a)},b:{value:C(b)},f:{value:C(th.bas)},c:{value:new T.Vector3()},k:{value:type==='sable'?0:l?2:type==='neon'?3:1}},
    vertexShader:'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:'varying vec3 w;uniform float t,k;uniform vec3 a,b,f,c;'+NOISE+'void main(){vec2 p=w.xz;float d=distance(w,c);vec3 o;if(k<.5){float n=ns(p*.05)*5.+ns(p*.16)*1.2;float r=sin(p.x*.22+n*2.4+p.y*.1);o=mix(a,b,smoothstep(-.7,.9,r)*.75+.1);}else if(k<1.5){vec2 q=p*.13;float n=ns(q+t*.12)+ns(q*2.1-t*.17)*.5;float v=abs(n-.75);float s=smoothstep(.075,.03,v);o=mix(a,b,smoothstep(.3,1.3,n)*.55);o=mix(o,vec3(1.),s*.5*smoothstep(110.,20.,d));}else if(k>2.5){vec2 q=abs(fract(p/9.)-.5);float g=min(.5-q.x,.5-q.y)*9.;float w=.06+d*.0016;o=a+b*(1.-smoothstep(w,w*2.2,g))*.95+b*exp(-g*1.6)*.22;vec2 r=fract(vec2(p.x/9.+.5,p.y*.02+t*.35*(h2(vec2(floor(p.x/9.+.5),2.))-.5)));o+=vec3(.2,.9,1.)*smoothstep(.12,.0,abs(r.x-.5)*9.-.02)*smoothstep(.06,.0,abs(r.y-.5));}else{vec2 q=p*.16;float n=ns(q+t*.1)+ns(q*2.3-t*.14)*.5;o=mix(a*.22,a*.62,smoothstep(.25,1.1,n));float v=abs(n-.74);o=mix(o,a*1.15,smoothstep(.16,.02,v)*.8);o=mix(o,b,smoothstep(.045,.01,v));}o=mix(o,f,smoothstep(45.,190.,d));gl_FragColor=vec4(o,1.);\n#include <encodings_fragment>\n}'}));
  m.rotation.x=-Math.PI/2;return m;
}
/* Poussières, neige, braises : des points qui tournent en boucle autour de la caméra */
function ambiance(th){
  const n=th.amb==='neige'?420:170,p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=Math.random()*40;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
  const v={pollen:[0.5,0.25,0.2,3],neige:[0.7,-2.2,0.4,5],braise:[0.4,1.9,0.3,4.5],poussiere:[0.15,0.1,0.1,3.4],bulle:[0.1,1.5,0.1,5.5]}[th.amb];
  const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:th.amb==='neige'?T.NormalBlending:T.AdditiveBlending,uniforms:{t:{value:0},c:{value:new T.Vector3()},k:{value:C(th.ambC)},v:{value:new T.Vector3(v[0],v[1],v[2])},s:{value:v[3]*(window.devicePixelRatio>1.5?1.7:1)}},
    vertexShader:'uniform float t,s;uniform vec3 c,v;varying float o;void main(){vec3 q=position+v*t+vec3(sin(t*.7+position.y),0.,cos(t*.6+position.x))*.5;q=mod(q-c,40.)-20.+c;vec4 e=viewMatrix*vec4(q,1.);o=smoothstep(20.,8.,-e.z)*smoothstep(.5,3.,-e.z);gl_PointSize=s*22./max(1.,-e.z);gl_Position=projectionMatrix*e;}',
    fragmentShader:'uniform vec3 k;varying float o;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(k,smoothstep(.5,.15,r)*o*.9);\n#include <encodings_fragment>\n}'}));
  m.frustumCulled=false;return m;
}

/* ---------- Objets animés ---------- */
const COMMUN={};const une=(k,f)=>COMMUN[k]||(COMMUN[k]=f());
function objetBloc(b,th){
  const g=new T.Group();let maj=null;const w=b.w,h=b.h,d=b.d;
  if(b.t==='tombe'){
    const m=new Moule();m.boite(0,-h*0.35,0,w,h*0.7,d,0.12,'#d9a066','#8f5a35');const x=maille(m,matV);g.add(x);
    const p=new T.Mesh(new T.PlaneGeometry(w-0.2,d-0.2),new T.MeshLambertMaterial({map:texFissure,color:C('#e6b27a')}));p.rotation.x=-Math.PI/2;p.position.y=0.012;p.receiveShadow=true;g.add(p);
    maj=(t,dt)=>{if(b.f>0&&b.on){g.position.x+=Math.sin(t*70)*0.05;g.rotation.z=Math.sin(t*50)*0.02;b.chute=0;}else if(!b.on){b.chute=(b.chute||0)+dt;g.position.y-=b.chute*b.chute*16;g.rotation.z=b.chute*0.6;g.visible=b.chute<1.4;}else{g.rotation.z=0;g.visible=true;const s=b.apparu!=null&&b.chute?Math.min(1,(b.apparu+=dt)*4):1;if(b.chute&&b.apparu==null)b.apparu=0;g.scale.setScalar(Math.max(0.05,s));if(s>=1){b.chute=0;b.apparu=null;}}};
  }else if(b.t==='clignote'){
    const mat=new T.MeshPhongMaterial({color:C('#38e0e8'),emissive:C('#0a6f86'),transparent:true,shininess:80});const m=new Moule();m.boite(0,-h/2,0,w,h,d,0.2,'#ffffff');const x=new T.Mesh(m.geo(),mat);x.castShadow=true;g.add(x);
    const li=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w,h,d)),new T.LineBasicMaterial({color:C('#e8ffff'),transparent:true}));li.position.y=-h/2;g.add(li);
    maj=(t)=>{const o=b.on?(b.alerte&&Math.floor(t*9)%2?0.35:0.92):0.07;mat.opacity=o;x.castShadow=b.on;li.material.opacity=b.on?1:0.3;};
  }else if(b.t==='rebond'){
    const m=new Moule();if(!b.nu)ile(m,{x:0,y:-0.35,z:0,w,d,h:0.9,t:'bloc'},th,hasard(3));m.boite(0,-0.25,0,w*0.86,0.5,d*0.86,0.2,'#3b3566','#231f45');g.add(maille(m));
    const c=new Moule();c.boite(0,0,0,w*0.8,0.34,d*0.8,0.17,'#ff6fb5','#e0367f');c.boite(0,0.15,0,w*0.42,0.1,d*0.42,0.05,'#ffffff');const x=maille(c,matBrille);x.position.y=-0.15;g.add(x);b.res=0;b.rv=0;
    maj=(t,dt)=>{b.rv+=(-b.res*260-b.rv*9)*dt;b.res+=b.rv*dt;x.position.y=-0.15+b.res;x.scale.y=1+b.res*0.8;};
  }else if(b.t==='tapis'||b.t==='turbo'){
    const tb=b.t==='turbo',m=new Moule();m.boite(0,-h/2-0.03,0,w,h,d,0.18,tb?'#3a3360':'#4a4f6e','#23203f');if(!b.nu)m.boite(0,-h-0.4,0,w*0.6,0.8,d*0.6,0.25,th.roche,th.flanc2);g.add(maille(m));
    const a=Math.abs(b.dir[0])>0.5,L=a?d:w,l=a?w:d;const tex=chevrons(tb?'#ff9d1c':'#5d6590',tb?'#fff2a8':'#b8c2ee');tex.repeat.set(Math.max(1,Math.round(L/2)),Math.round(l/1.6));
    const p=new T.Mesh(new T.PlaneGeometry(L-0.4,l-0.2),tb?new T.MeshBasicMaterial({map:tex}):new T.MeshLambertMaterial({map:tex}));p.rotation.order='YXZ';p.rotation.set(-Math.PI/2,Math.atan2(-b.dir[0],-b.dir[1]),0);p.position.y=0.015;p.receiveShadow=true;g.add(p);
    maj=(t)=>{tex.offset.y=-(t*(tb?1.6:(b.vit||4.5)/1.6))%1;};
  }else{ // plateforme mobile
    const m=new Moule();m.boite(0,-0.2,0,w,0.4,d,0.18,b.t==='glace'?'#d4f5ff':'#ffd84a',b.t==='glace'?'#8edcf7':'#f0a51e');m.boite(0,-0.45,0,w*0.84,0.4,d*0.84,0.16,'#4a4378','#2a2550');for(const [i,j] of [[1,1],[1,-1],[-1,1],[-1,-1]])m.boite(i*(w/2-0.35),0.0,j*(d/2-0.35),0.3,0.06,0.3,0.03,'#ffffff');
    g.add(maille(m));const fl=halo(b.mv&&b.mv[0]==='y'?'#7dffb0':'#6fd8ff',1.6,0.7);fl.position.y=-0.95;g.add(fl);maj=(t)=>{fl.scale.setScalar(1.4+Math.sin(t*14)*0.18);};
  }
  return{g,maj:(t,dt)=>{g.position.set(b.x,b.y,b.z);maj&&maj(t,dt);}};
}
function objetDrapeau(b){
  const g=new T.Group(),m=new Moule();m.boite(0,0.05,0,2.4,0.14,2.4,0.06,'#ffffff','#d8def2');m.boite(0,0.09,0,1.9,0.12,1.9,0.05,'#aab6dd');m.forme(G.cyl,1.6,1.5,-1.6,0.16,3,0.16,'#ffffff','#c7cfe6');m.forme(G.bille,1.6,3.05,-1.6,0.34,0.34,0.34,'#ffd23f','#f0a51e');g.add(maille(m));
  const geo=new T.PlaneGeometry(1.5,0.9,8,1),mat=new T.MeshLambertMaterial({color:C('#ff5a4f'),side:T.DoubleSide,emissive:C('#400a08')}),f=new T.Mesh(geo,mat);f.castShadow=true;f.position.set(1.6,1.0,-1.6);g.add(f);
  const ha=halo('#6bffb0',4,0);ha.position.y=0.6;g.add(ha);const p0=geo.attributes.position.array.slice();let k=0;
  return{g,maj:(t,dt)=>{g.position.set(b.x,b.y,b.z);if(b.pris&&k<1){k=Math.min(1,k+dt*2.2);mat.color.set('#2fd07a');}if(!b.pris&&k){k=0;mat.color.set('#ff5a4f');}const e=1-Math.pow(1-k,3);f.position.y=1.0+e*1.5;ha.material.opacity=b.pris?0.22+Math.sin(t*3)*0.05:0;
    const a=geo.attributes.position;for(let i=0;i<a.count;i++){const x=p0[i*3]+0.75;a.setXYZ(i,x,p0[i*3+1]-x*(0.12*(1-e)),Math.sin(t*5-x*3)*0.14*x);}a.needsUpdate=true;}};
}
function objetArrivee(b){
  const g=new T.Group(),m=new Moule();m.boite(0,0.15,0,3.6,0.4,3.6,0.16,'#ffffff','#ccd4f0');m.boite(0,0.3,0,2.7,0.3,2.7,0.12,'#ffd23f','#f0a51e');
  for(const [i,j] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const x=i*(b.w/2-0.6),z=j*(b.d/2-0.6);m.forme(G.cyl,x,1.1,z,0.3,2.2,0.3,'#ffffff','#b9c3e8');m.forme(G.bille,x,2.4,z,0.6,0.6,0.6,'#ff6b57','#d93a3a');}
  g.add(maille(m));const e=new T.Mesh(geoEtoile,matEtoile);e.castShadow=true;g.add(e);const ha=halo('#ffe27a',6,0.65);ha.position.y=2.4;g.add(ha);
  const ray=new T.Mesh(new T.CylinderGeometry(1.2,1.5,40,20,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float t;void main(){float a=(1.-u.y)*(1.-u.y)*(.28+.1*sin(u.x*25.+t*2.)+.06*sin(u.y*60.-t*6.));gl_FragColor=vec4(1.,.86,.42,a);}'}));ray.position.y=20;g.add(ray);
  return{g,etoile:e,maj:(t)=>{g.position.set(b.x,b.y,b.z);ray.visible=ha.visible=!e.libre;if(!e.libre){e.position.y=2.4+Math.sin(t*2)*0.18;e.rotation.y=t*1.4;}ray.material.uniforms.t.value=t;}};
}
function objetBarre(b){
  const g=new T.Group(),p=new Moule();p.forme(G.cyl,0,0.5,0,0.8,1,0.8,'#5b5488','#2a2550');p.forme(G.bille,0,1.05,0,0.7,0.7,0.7,'#ffd23f','#f0a51e');g.add(maille(p));
  const m=new Moule();for(const s of b.bras===1?[1]:[1,-1]){const n=Math.max(2,Math.round(b.len/0.8)),l=b.len/n;for(let i=0;i<n;i++)m.boite(s*(i+0.5)*l,0.55,0,l+0.02,0.44,0.44,0.12,i%2?'#ffffff':'#ff4b45',i%2?'#d5daef':'#c4242a');m.forme(G.bille,s*b.len,0.55,0,0.62,0.62,0.62,'#ff4b45','#a81c24');}
  const x=maille(m,matBrille);g.add(x);return{g,maj:()=>{g.position.set(b.x,b.y,b.z);x.rotation.y=b.a;}};
}
function objetBoule(b){
  const geo=une('boule',()=>{const m=new Moule();m.forme(G.bille,0,0,0,1.7,1.7,1.7,'#5a5078','#2a2342');const v=new T.IcosahedronGeometry(1,0).attributes.position,vu={};for(let i=0;i<v.count;i++){const q=new T.Vector3().fromBufferAttribute(v,i),k=q.toArray().map(n=>n.toFixed(2)).join();if(vu[k])continue;vu[k]=1;const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),q.clone().normalize()));q.normalize().multiplyScalar(0.94);m.forme(G.cone,q.x,q.y,q.z,0.42,0.42,0.42,'#f2f4ff','#a3a9cc',e.x,e.y,e.z);}return m.geo();});
  const g=new T.Group(),x=maille(geo,matBrille);x.scale.setScalar(b.r);g.add(x);let px=null,pz=0;return{g,maj:()=>{if(px!=null){x.rotation.z-=(b.x-px)/b.r;x.rotation.x+=(b.z-pz)/b.r;}px=b.x;pz=b.z;g.position.set(b.x,b.y,b.z);}};
}
function objetLaser(b){
  const g=new T.Group(),long=Math.max(b.w,b.d),x=b.w>b.d,m=new Moule();for(const s of [1,-1])m.boite(x?s*(long/2-0.12):0,-0.35,x?0:s*(long/2-0.12),0.34,1.5,0.34,0.08,'#6b6398','#2a2550');g.add(maille(m));
  const mat=new T.MeshBasicMaterial({color:C('#ff3b5c'),transparent:true}),r=new T.Mesh(new T.BoxGeometry(x?long-0.3:0.1,0.1,x?0.1:long-0.3),mat),h=new T.Mesh(new T.BoxGeometry(x?long-0.3:0.34,0.34,x?0.34:long-0.3),new T.MeshBasicMaterial({color:C('#ff3b5c'),transparent:true,opacity:0.35,blending:T.AdditiveBlending,depthWrite:false}));r.position.y=h.position.y=-0.2;g.add(r,h);
  return{g,maj:(t)=>{g.position.set(b.x,b.y,b.z);r.visible=b.on||(b.alerte&&Math.floor(t*16)%2===0);h.visible=b.on;mat.opacity=b.on?1:0.3;h.scale.y=1+Math.sin(t*30)*0.12;}};
}
function objetSlime(b,th){
  const g=new T.Group(),m=new Moule();m.boite(0,0.42,0,1.15,0.84,1.05,0.36,th.slime,th.slime);const x=new T.Mesh(m.geo(),une('sl'+th.cle,()=>new T.MeshPhongMaterial({color:C(th.slime),emissive:C(th.slime).clone().multiplyScalar(0.18),shininess:110,specular:0x777777})));x.castShadow=true;
  const y=new Moule();for(const s of [1,-1]){y.boite(s*0.24,0.55,0.5,0.26,0.32,0.1,0.05,'#ffffff');y.boite(s*0.22,0.53,0.555,0.12,0.18,0.06,0.03,'#1b1d3a');y.boite(s*0.25,0.78,0.52,0.3,0.07,0.08,0.03,'#1b1d3a','#1b1d3a',s*0.1);}y.boite(0,0.26,0.52,0.3,0.1,0.06,0.03,'#1b1d3a');const o=new T.Group();o.add(x,maille(y,matV,{sansOmbre:1}));g.add(o);let ecr=0;
  return{g,maj:(t,dt)=>{if(!b.vif){ecr+=dt;g.scale.set(1.5,Math.max(0.05,0.25-ecr),1.5);g.visible=ecr<0.3;return;}if(ecr){ecr=0;g.scale.setScalar(1);g.visible=true;}const h=Math.abs(Math.sin(t*5+b.bx));g.position.set(b.x,b.y+h*0.28,b.z);o.scale.set(1.08-h*0.14,0.86+h*0.24,1.08-h*0.14);const a=b.mv[0]==='x'?(b.sens>0?Math.PI/2:-Math.PI/2):(b.sens>0?0:Math.PI);let q=a-o.rotation.y;q=Math.atan2(Math.sin(q),Math.cos(q));o.rotation.y+=q*Math.min(1,dt*8);}};
}
function objetVent(b){
  const g=new T.Group(),m=new Moule();m.forme(G.cyl,0,0.06,0,b.w*0.95,0.3,b.w*0.95,'#ffffff','#9fb4de');m.forme(G.cyl,0,0.18,0,b.w*0.75,0.12,b.w*0.75,'#4a5a90');g.add(maille(m));
  const h=new Moule();for(let i=0;i<4;i++)h.boite(Math.cos(i*Math.PI/2)*b.w*0.18,0.3,Math.sin(i*Math.PI/2)*b.w*0.18,b.w*0.34,0.07,0.3,0.03,'#ffd23f','#f0a51e',-i*Math.PI/2);const x=maille(h);g.add(x);
  const c=new T.Mesh(new T.CylinderGeometry(b.w*0.52,b.w*0.42,b.h,24,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float t;'+NOISE+'void main(){float s=ns(vec2(u.x*22.,u.y*2.6-t*2.4));float a=smoothstep(.62,.8,s)*.65+.09;a*=smoothstep(1.,.65,u.y)*smoothstep(0.,.06,u.y);gl_FragColor=vec4(1.,1.,1.,a);}'}));c.position.y=b.h/2;g.add(c);
  return{g,maj:(t)=>{g.position.set(b.x,b.y,b.z);x.rotation.y=t*14;c.material.uniforms.t.value=t;}};
}
/* Grande roue et manège : la charpente qui porte les nacelles */
function objetRoue(b){
  const g=new T.Group(),m=new Moule(),L=b.w/2+0.42,c=['#ff5fa8','#ffd23f','#4ac8ff','#7be36a'],jante=new T.TorusGeometry(b.ray,0.13,8,44);
  for(const k of [1,-1]){m.forme(jante,0,0,k*L,1,1,1,'#ffffff','#ff9fd0');for(let i=0;i<b.n;i++){const a=i*2*Math.PI/b.n;m.forme(G.cyl,Math.cos(a)*b.ray/2,Math.sin(a)*b.ray/2,k*L,0.16,b.ray,0.16,c[i%4],c[i%4],0,0,a-Math.PI/2);m.forme(G.bille,Math.cos(a)*b.ray,Math.sin(a)*b.ray,k*L,0.42,0.42,0.42,c[i%4]);}}
  m.forme(G.cyl,0,0,0,0.42,L*2+0.5,0.42,'#6a63a8','#4a4378',Math.PI/2);for(const k of [1,-1])m.forme(G.bille,0,0,k*(L+0.2),0.9,0.9,0.9,'#ffd23f','#f0a51e');
  const x=maille(m,matBrille),z=b.ax==='Rz';x.rotation.order='YXZ';if(z)x.rotation.y=-Math.PI/2;g.add(x);
  // repère local : X = vers l'avant, Y = haut
  return{g,maj:(t)=>{g.position.set(b.x,b.y-0.35,b.z);const a=t*b.v;x.rotation.z=b.s>0?Math.PI-a:a;}};
}
function objetManege(b){
  const g=new T.Group(),m=new Moule(),p=new Moule();for(let i=0;i<b.n;i++){const a=i*2*Math.PI/b.n;m.boite(Math.cos(a)*b.ray/2,-0.75,Math.sin(a)*b.ray/2,b.ray,0.24,0.36,0.1,i%2?'#ffd23f':'#ff5fa8',null,-a);}
  m.forme(new T.TorusGeometry(b.ray,0.13,8,44),0,-0.78,0,1,1,1,'#ffffff','#ffffff',Math.PI/2);const x=maille(m,matBrille);g.add(x);
  p.forme(G.cyl,0,-1.5,0,1.3,1.7,1.3,'#ff9fd0','#a5458a');p.forme(G.cone,0,-3,0,1.3,1.4,1.3,'#a5458a','#6a2a6a',Math.PI);
  if(!b.libre){p.forme(G.cyl,0,0.4,0,0.36,2.4,0.36,'#ffffff','#ffd9ec');for(let i=0;i<8;i++){const a=i*Math.PI/4;p.boite(Math.cos(a)*0.62,1.55,Math.sin(a)*0.62,0.62,0.3,0.52,0.1,i%2?'#ffffff':'#ff4b7c',null,-a);}p.forme(G.cone,0,2.05,0,1.7,0.8,1.7,'#ff4b7c','#ff8fb4');p.forme(G.bille,0,2.6,0,0.36,0.36,0.36,'#ffd23f');}
  g.add(maille(p));return{g,maj:(t)=>{g.position.set(b.x,b.y,b.z);x.rotation.y=-t*b.v;}};
}
function objetLave(b){
  const g=new T.Group(),m=new Moule();m.boite(0,-b.h/2,0,b.w,b.h,b.d,0.14,'#ffb52e','#f0400f');const x=new T.Mesh(m.geo(),une('lave',()=>new T.MeshBasicMaterial({vertexColors:true})));g.add(x);const h=halo('#ff6a1f',Math.max(b.w,b.d)*1.5,0.4);h.position.y=0.2;g.add(h);
  return{g,maj:(t)=>{g.position.set(b.x,b.y,b.z);x.scale.y=1+Math.sin(t*4+b.x)*0.1;h.material.opacity=0.34+Math.sin(t*5+b.z)*0.08;}};
}

/* ---------- Un niveau complet à l'écran ---------- */
class Scene3D{
  constructor(scene){this.scene=scene;this.racine=null;}
  vide(){const vieux=this.racine;this.racine=null;if(!vieux)return;this.scene.remove(vieux);setTimeout(()=>this.jette(vieux),250);} // plus tard : le nouveau décor réutilise les mêmes shaders
  jette(vieux){const garde=new Set([matV,matBrille,matFond,matPiece,matGemme,matGemmeVue,matEtoile,...Object.values(COMMUN)]),gg=new Set([geoPiece,geoEtoile,geoBille,...Object.values(COMMUN),...Object.values(G)]);
    vieux.traverse(o=>{if(o.geometry&&!gg.has(o.geometry)&&!o.isSprite)o.geometry.dispose();if(o.material&&!garde.has(o.material))o.material.dispose();if(o.isInstancedMesh)o.dispose();});}
  /* monde : Moteur.Monde. o.fond=false pour l'atelier (pas de décor lointain) */
  batir(monde,theme,o){
    o=o||{};this.vide();const th=this.th=THEMES[theme],niv=monde.niv;this.monde=monde;const r=this.racine=new T.Group();this.scene.add(r);
    this.objets=[];this.t=0;const R=this.R=hasard(theme*31+7);
    this.ciel=ciel(th);this.ciel.renderOrder=-10;r.add(this.ciel);
    this.scene.fog=new T.Fog(C(th.bas),55,185);
    this.mer=mer(th,niv.montee?'lave':null);this.yMer=niv.montee?-20:(niv.fond==null?-10:niv.fond)+0.4;if(this.mer){this.mer.position.y=this.yMer;r.add(this.mer);}
    this.amb=ambiance(th);r.add(this.amb);
    const p=monde.pieces;this.nP=Math.max(300,p.length+20);this.pieces=new T.InstancedMesh(geoPiece,matPiece,niv.tour?1200:this.nP);this.pieces.frustumCulled=false;this.pieces.castShadow=false;r.add(this.pieces);
    this.gemmes=[];
    this.morceau(niv.blocs,o);
    if(o.fond!==false)this.lointain(niv,th);
    return this;
  }
  morceau(blocs,o){
    const th=this.th,m=new Moule(),R=this.R,r=this.racine,piege=b=>blocs.some(q=>(q.t==='barre'||q.t==='boule'||q.t==='slime'||q.t==='lave'||q.t==='laser')&&Math.abs(q.x-b.x)<b.w/2+1&&Math.abs(q.z-b.z)<b.d/2+1&&Math.abs((q.y||0)-b.y)<2.5);
    const ajoute=x=>{r.add(x.g);this.objets.push(x);return x;};
    for(const b of blocs){
      const fixe=(b.t==='bloc'||b.t==='glace'||b.t==='drapeau'||b.t==='arrivee')&&!b.mv;
      if(fixe){
        ile(m,b,th,R);
        if(b.t==='drapeau')ajoute(objetDrapeau(b));
        if(b.t==='arrivee')this.arrivee=ajoute(objetArrivee(b));
        if(b.nu||o&&o.fond===false)continue;
        const pg=piege(b);
        for(const [i,j] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
          if(R()<0.25)continue;const petit=th.decor.filter(d=>!['arbre','sapin','cactus','basalte','sucette','corail','antenne'].includes(d)),k=petit[Math.floor(R()*petit.length)];
          if(b.t==='glace'&&R()<0.6)continue;
          DECOR[k](m,b.x+i*(b.w/2-0.45-R()*0.3),b.y,b.z+j*(b.d/2-0.45-R()*0.3),0.75+R()*0.35,R);}
        if(Math.min(b.w,b.d)>=6&&!pg&&b.t==='bloc'){const gd=th.decor[0],i=R()<0.5?1:-1,j=R()<0.5?1:-1;DECOR[gd](m,b.x+i*(b.w/2-0.9),b.y,b.z+j*(b.d/2-0.9),0.9+R()*0.3,R);}
      }
      else if(Moteur.SOLIDES[b.t])ajoute(objetBloc(b,th));
      else if(b.t==='barre')ajoute(objetBarre(b));
      else if(b.t==='boule')ajoute(objetBoule(b));
      else if(b.t==='laser')ajoute(objetLaser(b));
      else if(b.t==='slime')ajoute(objetSlime(b,th));
      else if(b.t==='vent')ajoute(objetVent(b));
      else if(b.t==='lave')ajoute(objetLave(b));
      else if(b.t==='axeRoue')ajoute(objetRoue(b));
      else if(b.t==='axeManege')ajoute(objetManege(b));
      else if(b.t==='gemme'){const g=new T.Group(),x=new T.Mesh(G.octa,b.deja?matGemmeVue:matGemme);x.scale.set(0.95,1.3,0.95);x.castShadow=true;g.add(x);if(!b.deja)g.add(halo('#ff7ac0',2.4,0.5));r.add(g);this.gemmes.push({b,g,x});}
    }
    if(!m.vide)r.add(maille(m));
  }
  /* Îles et nuages autour du chemin, jamais dessus */
  lointain(niv,th){
    const R=hasard(niv.nom.length*97+niv.blocs.length),m=new Moule(),n=new Moule(),S=niv.blocs.filter(b=>Moteur.SOLIDES[b.t]);if(!S.length)return;
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y1=0;for(const b of S){x0=Math.min(x0,b.x);x1=Math.max(x1,b.x);z0=Math.min(z0,b.z);z1=Math.max(z1,b.z);y1=Math.max(y1,b.y);}
    const loin=(x,z,d)=>S.every(b=>Math.hypot(b.x-x,b.z-z)>d),petits=o=>{for(let i=0;i<5;i++){const k=th.decor[Math.floor(R()*th.decor.length)];DECOR[k](m,o.x+(R()-0.5)*(o.w-1.4),o.y,o.z+(R()-0.5)*(o.d-1.4),1.1+R()*0.9,R);}};
    for(let i=0,k=0;i<260&&k<(niv.tour?16:34);i++){const x=x0-55+R()*(x1-x0+110),z=z0-55+R()*(z1-z0+110);if(!loin(x,z,niv.loin||17))continue;k++;const w=6+R()*9,d=6+R()*9,b={x,y:-6+R()*(y1+14),z,w,d,h:1.4+R()*1.5,t:'bloc'};ile(m,b,th,R);petits(b);if(R()<0.4){const c={x:x+(R()-0.5)*w*0.4,y:b.y+1.6,z:z+(R()-0.5)*d*0.4,w:w*0.5,d:d*0.5,h:1.6,t:'bloc',nu:true};ile(m,c,th,R);petits(c);}}
    if(!m.vide){const q=maille(m,matFond,{sansOmbre:1});q.receiveShadow=false;this.racine.add(q);}
    if(th.nuage){for(let i=0,k=0;i<160&&k<26;i++){const x=x0-90+R()*(x1-x0+180),z=z0-90+R()*(z1-z0+180),y=R()<0.4?-7+R()*3:12+R()*(y1+26);if(!loin(x,z,24))continue;k++;const q=2+Math.floor(R()*3);for(let j=0;j<q+2;j++){const s=4+R()*5;n.forme(G.bille,x+(j-q/2)*3.2,y+R()*1.2,z+(R()-0.5)*3,s,s*0.55,s*0.8,th.nuage,th.bas);}}
      const q=new T.Mesh(n.geo(),new T.MeshLambertMaterial({vertexColors:true,emissive:C(th.nuage),emissiveIntensity:0.28}));this.racine.add(q);}
    if(th.cle==='etoiles'){const pl=(x,y,z,s,a,b,an)=>{const g=new T.Group(),q=new Moule();q.forme(new T.IcosahedronGeometry(0.5,4),0,0,0,s,s,s,a,b);const u=new T.Mesh(q.geo(),new T.MeshLambertMaterial({vertexColors:true,fog:false}));g.add(u);if(an){const v=new T.Mesh(new T.RingGeometry(s*0.68,s*0.95,48),new T.MeshBasicMaterial({color:C(an),side:T.DoubleSide,transparent:true,opacity:0.75,fog:false}));v.rotation.set(1.25,0.3,0);g.add(v);}g.position.set(x,y,z);this.racine.add(g);this.objets.push({g,maj:(t)=>{u.rotation.y=t*0.05;}});};
      const cx=(x0+x1)/2,cz=(z0+z1)/2;pl(cx-110,30,z0-90,62,'#ff9e7a','#a33a7a','#ffd9a8');pl(cx+120,64,cz-60,34,'#7ae8ff','#3458c8');pl(cx+60,-46,z1+90,50,'#b6f27a','#2f8f7a');}
    if(th.cle==='cite'){ // gratte-ciel aux fenêtres allumées
      const tx=toile(128,256,(c)=>{c.fillStyle='#10123a';c.fillRect(0,0,128,256);for(let i=0;i<8;i++)for(let j=0;j<20;j++){const q=R();c.fillStyle=q<0.42?'#1b1f58':q<0.72?'#ffd98a':q<0.88?'#7fe9ff':'#ff8fd6';c.fillRect(i*16+3,j*12.8+3,10,7);}});
      const n2=46,im=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({map:tx}),n2),M=new T.Matrix4();let k=0;for(let i=0;i<400&&k<n2;i++){const x=x0-100+R()*(x1-x0+200),z=z0-100+R()*(z1-z0+200);if(!loin(x,z,32))continue;const h=26+R()*46+y1*0.6,w=9+R()*8;M.makeScale(w,h,w);M.setPosition(x,this.yMer+h/2,z);im.setMatrixAt(k++,M);}im.count=k;im.frustumCulled=false;this.racine.add(im);}
    if(th.cle==='ocean'){ // méduses lumineuses
      const q=new Moule();q.forme(new T.SphereGeometry(0.5,18,9,0,6.3,0,1.6),0,0,0,2.4,2.2,2.4,'#ffd0f2','#d86bd0');for(let i=0;i<7;i++){const a=i*0.9;q.boite(Math.cos(a)*0.7,-0.9,Math.sin(a)*0.7,0.13,1.9-(i%3)*0.4,0.13,0.05,'#f3a6e6','#b04fc0');}const ge=q.geo(),mt=new T.MeshLambertMaterial({vertexColors:true,emissive:C('#7a2f86'),transparent:true,opacity:0.82});
      for(let i=0,k=0;i<120&&k<12;i++){const x=x0-24+R()*(x1-x0+48),z=z0-24+R()*(z1-z0+48),y=2+R()*(y1+8),s=0.9+R()*1.6,f=R()*6;if(!loin(x,z,11))continue;k++;const g=new T.Group(),u=new T.Mesh(ge,mt);g.add(u,halo('#ff9ff0',5,0.3));this.racine.add(g);this.objets.push({g,maj:()=>{const t=this.t;g.position.set(x+Math.sin(t*0.2+f)*2,y+Math.sin(t*0.6+f)*1.4,z);const w=1+Math.sin(t*1.8+f)*0.12;g.scale.set(s*w,s/w,s*w);}});}}
    if(th.cle==='volcan'){const g=new T.Group(),q=new Moule();q.forme(new T.CylinderGeometry(0.16,0.5,1,12,3),0,0,0,120,70,120,'#6a4a62','#2a1a38');g.add(new T.Mesh(q.geo(),new T.MeshLambertMaterial({vertexColors:true})));const h=halo('#ff7a2a',70,0.8);h.position.y=38;g.add(h);g.position.set((x0+x1)/2+20,14,z0-120);g.children[0].material.fog=true;this.racine.add(g);}
  }
  anime(dt,cam){
    this.t+=dt;const t=this.monde.t,tt=this.t;
    for(const o of this.objets)o.maj(t+0,dt);
    this.ciel.position.copy(cam.position);this.ciel.material.uniforms.t.value=tt;
    if(this.mer){const u=this.mer.material.uniforms;u.t.value=tt;u.c.value.copy(cam.position);this.mer.position.x=cam.position.x;this.mer.position.z=cam.position.z;if(this.monde.lave!=null)this.mer.position.y+=(this.monde.lave+0.2-this.mer.position.y)*Math.min(1,dt*8);}
    this.amb.material.uniforms.t.value=tt;this.amb.material.uniforms.c.value.copy(cam.position);
    const M=this._m||(this._m=new T.Matrix4()),q=this._q||(this._q=new T.Quaternion()),e=this._e||(this._e=new T.Euler()),v=this._v||(this._v=new T.Vector3()),s=this._s||(this._s=new T.Vector3());let n=0;
    for(const c of this.monde.pieces){if(c.pris)continue;e.set(0,tt*3+c.x+c.z,0);M.compose(v.set(c.x,c.y+Math.sin(tt*2.5+c.x*2)*0.08,c.z),q.setFromEuler(e),s.setScalar(1));this.pieces.setMatrixAt(n++,M);}
    this.pieces.count=n;this.pieces.instanceMatrix.needsUpdate=true;
    for(const o of this.gemmes){o.g.visible=!o.b.pris;o.g.position.set(o.b.x,o.b.y+Math.sin(tt*2+o.b.x)*0.12,o.b.z);o.x.rotation.y=tt*1.8;}
  }
}

/* ---------- Particules (cubes) ---------- */
class Particules{
  constructor(scene,n){this.n=n;this.l=[];this.m=new T.InstancedMesh(gabCube(),new T.MeshBasicMaterial(),n);this.m.frustumCulled=false;this.m.count=0;this.m.setColorAt(0,C('#ffffff'));scene.add(this.m);}
  jet(x,y,z,col,n,o){o=o||{};for(let i=0;i<n;i++){if(this.l.length>=this.n)this.l.shift();const a=Math.random()*6.283,f=(o.f||5)*(0.4+Math.random()*0.6),c=Array.isArray(col)?col[Math.floor(Math.random()*col.length)]:col;this.l.push({x:x+(Math.random()-0.5)*(o.e||0.3),y:y+(Math.random()-0.5)*(o.e||0.3),z:z+(Math.random()-0.5)*(o.e||0.3),vx:Math.cos(a)*f,vy:(o.haut==null?5:o.haut)*(0.5+Math.random()*0.7),vz:Math.sin(a)*f,g:o.g==null?16:o.g,v:0,d:(o.d||0.7)*(0.7+Math.random()*0.6),s:(o.s||0.24)*(0.6+Math.random()*0.8),c:C(c),r:Math.random()*6});}}
  anime(dt){const M=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();let n=0;this.l=this.l.filter(p=>(p.v+=dt)<p.d);for(const p of this.l){p.vy-=p.g*dt;const f=1-1.6*dt;p.vx*=f;p.vz*=f;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.r+=dt*7;const k=p.s*Math.min(1,(1-p.v/p.d)*2);M.compose(new T.Vector3(p.x,p.y,p.z),q.setFromEuler(e.set(p.r,p.r*0.7,0)),new T.Vector3(k,k,k));this.m.setMatrixAt(n,M);this.m.setColorAt(n,p.c);n++;}this.m.count=n;this.m.instanceMatrix.needsUpdate=true;if(this.m.instanceColor)this.m.instanceColor.needsUpdate=true;}
}
function gabCube(){return new T.BoxGeometry(1,1,1);}
window.Decor={coupe,THEMES,Moule,Scene3D,Particules,C,G,DECOR,ile,maille,matV,matBrille,halo,toile,texOmbre,texHalo,geoEtoile,matEtoile,matGemme,geoPiece,matPiece};
})();
