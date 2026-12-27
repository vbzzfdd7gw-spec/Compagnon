/* Moteur de jeu : physique, pièges et règles. Aucun affichage ici, pour pouvoir le tester sans navigateur. */
(function(G){
'use strict';
const P={R:0.4,H:1.7,V:8.6,G:32,J:12.6,J2:11.8,DT:1/120,ELAN:23,TELAN:0.16};
const SOLIDES={bloc:1,glace:1,rebond:1,tombe:1,clignote:1,tapis:1,turbo:1,drapeau:1,arrivee:1};

/* Un bloc : {t, x, y (dessus), z, w, h, d, ...}. mv:[axe, amplitude, vitesse, phase] le fait bouger. */
class Monde{
  constructor(niv,opts){
    this.niv=niv;this.facile=!!(opts&&opts.facile);
    this.t=0;this.ev=[];this.g=P.G*(niv.gravite||1);
    this.solides=[];this.laves=[];this.boules=[];this.lasers=[];this.barres=[];this.slimes=[];this.vents=[];this.pieces=[];this.gemmes=[];
    this.ajoute(niv.blocs);
    const d=niv.depart||{x:0,y:0,z:0};
    this.cp={x:d.x,y:d.y,z:d.z,b:null};
    this.fini=false;this.morts=0;this.nPieces=0;this.nGemmes=0;
    this.lave=niv.montee?d.y-(niv.montee.avance||9):null;
    this.p={x:d.x,y:d.y,z:d.z,vx:0,vy:0,vz:0,sol:null,coy:0,buf:0,sauts:0,elan:true,tElan:0,rElan:0,turbo:0,mort:0,inv:0,cap:0,dirX:0,dirZ:-1,surSol:0,tenu:false,saute:false,sx:d.x,sy:d.y,sz:d.z,ys:d.y,vent:false};
    this.place(0);
  }
  ajoute(blocs){
    // positions de repos d'abord : les pièces qui suivent une plateforme s'y accrochent
    for(const b of blocs){
      if(SOLIDES[b.t]){b.bx=b.x;b.by=b.y;b.bz=b.z;b.dx=b.dy=b.dz=0;b.on=true;b.f=0;this.solides.push(b);}
      else if(b.t==='lave')this.laves.push(b);
      else if(b.t==='boule'){b.bx=b.x;b.by=b.y;b.bz=b.z;this.boules.push(b);}
      else if(b.t==='laser'){b.on=true;this.lasers.push(b);}
      else if(b.t==='barre')this.barres.push(b);
      else if(b.t==='slime'){b.bx=b.x;b.bz=b.z;b.vif=true;this.slimes.push(b);}
      else if(b.t==='vent')this.vents.push(b);
      else if(b.t==='piece'){b.pris=false;if(b.suit){b.ox=b.x-b.suit.x;b.oy=b.y-b.suit.y;b.oz=b.z-b.suit.z;}this.pieces.push(b);}
      else if(b.t==='gemme'){b.pris=false;if(b.suit){b.ox=b.x-b.suit.x;b.oy=b.y-b.suit.y;b.oz=b.z-b.suit.z;}this.gemmes.push(b);}
    }
  }
  /* Position de tout ce qui bouge à l'instant t (toujours la même pour un t donné). */
  place(dt){
    const t=this.t;
    for(const b of this.solides){
      if(b.mv){
        const A=b.mv[1],an=t*b.mv[2]+(b.mv[3]||0),o=A*Math.sin(an),a=b.mv[0];let ox=0,oy=0,oz=0;
        if(a==='x')ox=o;else if(a==='y')oy=o;else if(a==='z')oz=o;
        else if(a==='M'){ox=A*Math.cos(an);oz=o;} // manège : cercle à plat
        else{oy=o;const h=-A*Math.cos(an)*b.mv[4];if(a==='Rx')ox=h;else oz=h;} // grande roue : on monte devant, on descend derrière
        const x=b.bx+ox,y=b.by+oy,z=b.bz+oz;
        b.dx=x-b.x;b.dy=y-b.y;b.dz=z-b.z;b.x=x;b.y=y;b.z=z;
      }
      if(b.t==='clignote'){const u=(t/(b.per||3)+(b.ph||0))%1;b.on=u<0.62;b.alerte=u>0.44&&u<0.62;}
      if(b.t==='tombe'&&b.f>0){b.f+=dt;if(b.f>0.75&&b.on){b.on=false;this.ev.push({e:'ecroule',b});}if(b.f>3.4){b.f=0;b.on=true;}}
    }
    for(const b of this.boules){const o=b.mv[1]*Math.sin(t*b.mv[2]+(b.mv[3]||0)),a=b.mv[0];b.x=b.bx+(a==='x'?o:0);b.y=b.by+(a==='y'?o:0);b.z=b.bz+(a==='z'?o:0);}
    for(const b of this.slimes){const o=b.mv[1]*Math.sin(t*b.mv[2]+(b.mv[3]||0));b.sens=Math.cos(t*b.mv[2]+(b.mv[3]||0))>0?1:-1;if(b.mv[0]==='x')b.x=b.bx+o;else b.z=b.bz+o;}
    for(const b of this.lasers){const u=(t/(b.per||2.6)+(b.ph||0))%1;b.on=u<0.5;b.alerte=u>0.86;}
    for(const l of [this.pieces,this.gemmes])for(const c of l)if(c.suit&&!c.pris){c.x=c.suit.x+c.ox;c.y=c.suit.y+c.oy;c.z=c.suit.z+c.oz;}
    for(const b of this.barres)b.a=(b.ph||0)+t*b.v;
  }
  touche(b,m){
    const p=this.p,s=m||0;
    return Math.abs(p.x-b.x)<P.R+b.w/2-s&&Math.abs(p.z-b.z)<P.R+b.d/2-s&&p.y<b.y-s&&p.y+P.H>b.y-b.h+s;
  }
  pas(i){
    const dt=P.DT,p=this.p,ev=this.ev;
    this.t+=dt;this.place(dt);
    if(p.mort>0){p.mort-=dt;if(p.mort<=0)this.revient();return;}
    if(this.fini)i={x:0,z:0};
    if(p.inv>0)p.inv-=dt;
    // Transporté par la plateforme
    let g=p.sol;
    if(g&&g.on){p.x+=g.dx;p.y+=g.dy;p.z+=g.dz;
      if(g.t==='tapis'){p.x+=g.dir[0]*(g.vit||4.5)*dt;p.z+=g.dir[1]*(g.vit||4.5)*dt;}}
    // Direction voulue
    let ix=i.x||0,iz=i.z||0;const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il;}
    if(il>0.1){p.dirX=ix/Math.min(1,il)||0;p.dirZ=iz/Math.min(1,il)||0;const n=Math.hypot(p.dirX,p.dirZ)||1;p.dirX/=n;p.dirZ/=n;p.cap=Math.atan2(p.dirX,p.dirZ);}
    if(p.turbo>0)p.turbo-=dt;
    if(p.rElan>0)p.rElan-=dt;
    // Élan
    if(i.elan&&p.elan&&p.rElan<=0&&!this.fini){p.elan=false;p.tElan=P.TELAN;p.rElan=0.45;p.vx=p.dirX*P.ELAN;p.vz=p.dirZ*P.ELAN;p.vy=0;p.saute=false;ev.push({e:'elan'});}
    if(p.tElan>0){p.tElan-=dt;if(p.tElan<=0){p.vx*=0.45;p.vz*=0.45;}}
    else{
      const v=P.V*(p.turbo>0?1.75:1),glace=g&&g.t==='glace';
      const k=Math.min(1,(g?(glace?1.7:14):(il>0.1?6.5:2.2))*dt);
      p.vx+=(ix*v-p.vx)*k;p.vz+=(iz*v-p.vz)*k;
      // Saut, saut double
      p.coy=g?0.13:p.coy-dt;p.buf=i.saut?0.14:p.buf-dt;
      if(p.buf>0&&!this.fini){
        if(p.coy>0){p.vy=P.J;p.coy=0;p.buf=0;p.sauts=1;p.sol=g=null;p.saute=true;ev.push({e:'saut'});}
        else if(p.sauts<2){p.vy=P.J2;p.buf=0;p.sauts=2;p.saute=true;ev.push({e:'double'});}
      }
      if(p.saute&&!i.tenu&&p.vy>4.5){p.vy-=60*dt;}
      if(p.vy<=0)p.saute=false;
      p.vy-=this.g*(p.vy<0?1.18:1)*dt;
      p.vent=false;
      for(const b of this.vents)if(Math.abs(p.x-b.x)<b.w/2+0.2&&Math.abs(p.z-b.z)<b.d/2+0.2&&p.y>b.y-0.5&&p.y<b.y+b.h){
        const reste=b.y+b.h-p.y;p.vy=Math.min(p.vy+(this.g+46)*dt,Math.min(11,reste*2.6+0.5));p.vent=true;p.sauts=1;p.elan=true;}
      if(p.vy<-34)p.vy=-34;
    }
    // Déplacement axe par axe
    const y0=p.y;
    p.x+=p.vx*dt;this.pousse('x','w');
    p.z+=p.vz*dt;this.pousse('z','d');
    p.y+=p.vy*dt;
    const avant=p.sol;p.sol=null;
    for(const b of this.solides){
      if(!b.on||!this.touche(b))continue;
      if(p.vy<=0.01&&y0>=b.y-0.45-Math.max(0,b.dy)){
        const choc=-p.vy;p.y=b.y;p.vy=0;p.sol=b;p.sauts=0;p.elan=true;
        if(!avant&&choc>3)ev.push({e:'pose',b,choc});
        if(b.t==='rebond'){p.vy=b.f0||21;p.sol=null;p.sauts=1;p.saute=false;p.coy=0;ev.push({e:'rebond',b});}
        else if(b.t==='tombe'){if(!b.f){b.f=0.001;ev.push({e:'craque',b});}}
        else if(b.t==='turbo'){if(p.turbo<=0.5)ev.push({e:'turbo'});p.turbo=0.9;}
        else if(b.t==='drapeau'){if(this.cp.b!==b){const neuf=!b.pris;b.pris=true;this.cp={x:b.x,y:b.y,z:b.z,b};if(neuf)ev.push({e:'drapeau',b});}}
      }else if(p.vy>0&&p.y+P.H>b.y-b.h&&y0+P.H<=b.y-b.h+0.35){p.y=b.y-b.h-P.H-0.001;p.vy=0;p.saute=false;}
    }
    if(p.sol){p.surSol+=dt;const b=p.sol;p.ys=p.y;
      if(p.surSol>0.12&&!b.mv&&(b.t==='bloc'||b.t==='drapeau'||b.t==='glace')){const mx=Math.max(0,b.w/2-0.6),mz=Math.max(0,b.d/2-0.6);
        p.sx=b.x+Math.max(-mx,Math.min(mx,p.x-b.x));p.sz=b.z+Math.max(-mz,Math.min(mz,p.z-b.z));p.sy=b.y;}
      if(b.t==='arrivee'&&!this.fini&&Math.hypot(p.x-b.x,p.z-b.z)<1.7){this.fini=true;ev.push({e:'fini',b});}
    }else p.surSol=0;
    // Dangers
    if(this.lave!=null&&!this.fini){const m=this.niv.montee,auto=p.y-(m.ecart||15);this.lave=Math.max(this.lave+(m.v+(m.acc||0)*this.t)*dt,auto);if(p.y<this.lave)return this.meurt('lave');}
    if(p.y<Math.max(this.niv.fond==null?-14:this.niv.fond,p.ys-15))return this.meurt('vide');
    for(const b of this.laves)if(this.touche(b,0.08))return this.meurt('lave');
    if(p.inv<=0&&!this.fini){
      for(const b of this.boules){const dx=p.x-b.x,dz=p.z-b.z,dy=Math.max(p.y+0.3,Math.min(p.y+P.H-0.3,b.y))-b.y,r=b.r+0.28;if(dx*dx+dy*dy+dz*dz<r*r)return this.meurt('boule');}
      for(const b of this.lasers)if(b.on&&this.touche(b,0.1))return this.meurt('laser');
      for(const b of this.barres){
        if(p.y>b.y+0.78||p.y+P.H<b.y+0.32)continue;
        const dx=p.x-b.x,dz=p.z-b.z,co=Math.cos(b.a),si=Math.sin(b.a),l=dx*co-dz*si,n=dx*si+dz*co;
        if(Math.abs(n)<0.5&&Math.abs(l)<b.len+0.25&&(b.bras!==1||l>-0.4))return this.meurt('barre');
      }
      for(const b of this.slimes){
        if(!b.vif)continue;const dx=p.x-b.x,dz=p.z-b.z;
        if(Math.abs(dx)<0.95&&Math.abs(dz)<0.95&&p.y<b.y+1.05&&p.y+P.H>b.y){
          if((p.vy<-0.5&&p.y>b.y+0.35)||p.tElan>0){b.vif=false;p.vy=13;p.tElan=0;p.sauts=1;p.elan=true;this.nPieces+=3;ev.push({e:'slime',b});}
          else return this.meurt('slime');
        }
      }
    }
    // Ramassage
    for(const c of this.pieces)if(!c.pris){const dx=p.x-c.x,dy=p.y+0.85-c.y,dz=p.z-c.z;if(dx*dx+dz*dz<1.3&&dy*dy<1.8){c.pris=true;this.nPieces++;ev.push({e:'piece',b:c});}}
    for(const c of this.gemmes)if(!c.pris){const dx=p.x-c.x,dy=p.y+0.85-c.y,dz=p.z-c.z;if(dx*dx+dz*dz<1.7&&dy*dy<2.2){c.pris=true;this.nGemmes++;ev.push({e:'gemme',b:c});}}
  }
  pousse(a,l){
    const p=this.p;
    for(const b of this.solides){
      if(!b.on||!this.touche(b))continue;
      const h=b.y-p.y;
      if(h<=0.42&&p.vy<=5){p.y=b.y;continue;}
      const m=b[l]/2+P.R+0.001;p[a]=p[a]<b[a]?b[a]-m:b[a]+m;
      if(p.tElan>0)p.tElan=0.001;
      p['v'+a]=0;
    }
  }
  meurt(cause){const p=this.p;p.mort=0.75;p.sol=null;this.morts++;this.ev.push({e:'mort',cause});}
  revient(){
    const p=this.p,c=this.facile&&!this.niv.montee?{x:p.sx,y:p.sy,z:p.sz}:this.cp;
    Object.assign(p,{x:c.x,y:c.y+0.02,z:c.z,ys:c.y,vx:0,vy:0,vz:0,sol:null,mort:0,inv:1.4,tElan:0,turbo:0,sauts:0,elan:true,buf:0,coy:0});
    if(this.lave!=null)this.lave=Math.min(this.lave,c.y-(this.niv.montee.avance||9));
    for(const b of this.solides)if(b.t==='tombe'){b.f=0;b.on=true;}
    this.ev.push({e:'revient'});
  }
  /* Photo de l'état, pour le robot testeur. */
  etat(){return{t:this.t,p:Object.assign({},this.p),cp:this.cp,fini:this.fini,morts:this.morts,np:this.nPieces,ng:this.nGemmes,lave:this.lave,
    f:this.solides.map(b=>[b.x,b.y,b.z,b.on,b.f]),s:this.slimes.map(b=>b.vif),pc:this.pieces.map(b=>b.pris),gm:this.gemmes.map(b=>b.pris)};}
  restaure(e){this.t=e.t;this.p=Object.assign({},e.p);this.cp=e.cp;this.fini=e.fini;this.morts=e.morts;this.nPieces=e.np;this.nGemmes=e.ng;this.lave=e.lave;this.ev.length=0;
    this.solides.forEach((b,i)=>{[b.x,b.y,b.z,b.on,b.f]=e.f[i];});this.slimes.forEach((b,i)=>b.vif=e.s[i]);this.pieces.forEach((b,i)=>b.pris=e.pc[i]);this.gemmes.forEach((b,i)=>b.pris=e.gm[i]);}
}
G.Moteur={P,SOLIDES,Monde};
if(typeof module!=='undefined')module.exports=G.Moteur;
})(typeof window!=='undefined'?window:globalThis);
