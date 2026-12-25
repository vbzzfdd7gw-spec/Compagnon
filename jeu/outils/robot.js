/* Robot testeur : joue chaque niveau du départ à l'arrivée et va chercher chaque gemme.
   Lancer : node jeu/outils/robot.js   (ou avec un numéro de niveau) */
const {Monde,P}=require('../js/moteur.js'),N=require('../js/niveaux.js');
const R=N.hasard(7);
function politique(m,de,vers,gemme){
  const b=vers,ob=gemme||b,grand=Math.max(de.w,de.d)>5.5;
  const pr={att:R()<0.45?0:R()*3.2,marge:0.1+R()*1.1,s2:R()<0.3?9:0.1+R()*0.75,el:R()<0.65?9:0.05+R()*0.9,tenu:R()<0.75?9:0.05+R()*0.3,lat:(R()-0.5)*0.8,vit:R()<0.7?1:0.4+R()*0.6,haut:0.4+R()*0.6,libre:[]};
  if(grand&&R()<0.8){const n=1+Math.floor(R()*3);for(let i=0;i<n;i++)pr.libre.push(R()*2.2);}
  const vents=m.vents.filter(v=>Math.hypot(v.x-de.x,v.z-de.z)<14&&Math.abs(v.y-de.y)<2).sort((a,b)=>Math.hypot(a.x-de.x,a.z-de.z)-Math.hypot(b.x-de.x,b.z-de.z));
  return{pr,vents,iv:0,phase:0,ta:-1,s2:false,el:false,t:0};
}
function joue(m,de,vers,gemme,max){
  const q=politique(m,de,vers,gemme),pr=q.pr,p=m.p;let air=0,tSaut=-1;const morts=m.morts;
  for(let k=0;k<max;k++){
    q.t+=P.DT;const i={x:0,z:0,tenu:true};
    const cible=gemme||vers;let tx=cible.x,tz=cible.z;
    if(!gemme&&vers.t!=='arrivee'){tx+=pr.lat;tz-=pr.lat;}
    if(q.t>=pr.att||m.p.tElan>0){
      while(q.iv<q.vents.length&&p.y>q.vents[q.iv].y+q.vents[q.iv].h*pr.haut)q.iv++;
      const v=q.vents[q.iv];if(v&&vers.y>de.y+4&&!gemme){tx=v.x;tz=v.z;}
      const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);
      if(d>0.12){const s=Math.min(1,d/0.6)*(p.sol?pr.vit:1);i.x=dx/d*s;i.z=dz/d*s;}
      if(p.sol){
        const b=p.sol;air=0;
        // bord dans la direction du mouvement ?
        const ex=(b.w/2-Math.abs(p.x-b.x)),ez=(b.d/2-Math.abs(p.z-b.z));
        const versX=Math.sign(dx)===Math.sign(p.x-b.x)&&Math.abs(dx)>0.4,versZ=Math.sign(dz)===Math.sign(p.z-b.z)&&Math.abs(dz)>0.4;
        const horsX=Math.abs(tx-b.x)>b.w/2,horsZ=Math.abs(tz-b.z)>b.d/2;
        const bord=(horsX&&versX&&ex<pr.marge)||(horsZ&&versZ&&ez<pr.marge);
        const haut=gemme&&d<0.6&&gemme.y>p.y+1.8;
        const mur=(horsX||horsZ)&&Math.hypot(p.vx,p.vz)<0.6&&q.t>pr.att+0.4;
        const libre=pr.libre.length&&q.t-pr.att>pr.libre[0]&&pr.libre.shift()!=null;
        if((b!==vers||gemme)&&(bord||haut||mur||libre)){i.saut=true;tSaut=q.t;q.s2=false;}
      }else{
        air+=P.DT;if(tSaut<0)tSaut=q.t;const ta=q.t-tSaut;
        if(ta>pr.tenu)i.tenu=false;
        if(!q.s2&&ta>pr.s2){i.saut=true;q.s2=true;}
        if(!q.el&&ta>pr.el){i.elan=true;q.el=true;}
      }
    }else if(p.sol){ // attendre au centre, en suivant la plateforme
      const b=p.sol,dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz);if(d>0.4&&b.t!=='tombe'&&b.t!=='tapis'){i.x=dx/d*0.4;i.z=dz/d*0.4;}
    }
    m.pas(i);
    if(m.morts>morts)return false;
    if(gemme){if(gemme.pris)return q.t;}
    else if(vers.t==='arrivee'){if(m.fini)return q.t;}
    else if(p.sol===vers&&p.surSol>0.05)return q.t;
    if(vers.t==='rebond'&&m.ev.some(e=>e.e==='rebond'&&e.b===vers))return q.t;
    m.ev.length=0;
  }
  return false;
}
function cherche(m,de,vers,gemme,essais,garde){
  const e0=m.etat();let ok=0,n=0,best=null,bt=1e9;
  for(;n<essais;n++){m.restaure(e0);const t=joue(m,de,vers,gemme,840);
    if(t){ok++;if(t<bt&&(!garde||t>0)){bt=t;best=m.etat();}if(ok>=12&&n>60)break;}}
  m.restaure(best||e0);return best?{taux:ok/n,t:bt}:null;
}
function niveau(l,nom){
  const m=new Monde(l,{}),c=l.chemin;let durs=[],faute=false,rate=[];
  for(let k=0;k<40;k++)m.pas({x:0,z:0});
  for(let k=0;k<c.length;k++){
    for(const g of l.cotes.filter(g=>g.de===c[k])){
      const e=m.etat();const a=cherche(m,c[k],g.b||c[k],g.g,1500);
      if(!a){console.log('  !! gemme impossible sur la plateforme',k);faute=true;}
      else{const retour=cherche(m,g.b||c[k],c[k],null,1200)||cherche(m,g.b||c[k],c[k+1],null,1500);if(!retour){console.log('  !! pas de retour de la gemme, plateforme',k);faute=true;}
        rate.push((a.taux*100).toFixed(0)+'%');}
      m.restaure(e);
    }
    if(k+1<c.length){const r=cherche(m,c[k],c[k+1],null,4000);
      if(!r){console.log('  !! passage impossible',k,'->',k+1,c[k].t,c[k+1].t);return false;}
      if(r.taux<0.05)durs.push(k+'→'+(k+1)+' '+c[k+1].t+' '+(r.taux*100).toFixed(1)+'%');}
  }
  console.log((m.fini?'OK ':'?? ')+nom.padEnd(24),'temps robot',m.t.toFixed(1)+'s','| gemmes',rate.join(' '),durs.length?'| durs: '+durs.join(', '):'');
  return m.fini&&!faute;
}
let bien=true;const seul=process.argv[2];
if(seul!=='tour')N.liste.forEach((n,i)=>{if(seul==null||+seul===i+1)bien=niveau(n.f(),(i+1)+'. '+n.nom)&&bien;});
if(seul==null||seul==='tour'){for(let g=1;g<=4;g++){const T=N.Tour(g*977),l=T.niveau;l.blocs.push(...T.suite(60));const m=new Monde(l,{}),c=T.chemin;let k=0;
  for(let j=0;j<40;j++)m.pas({x:0,z:0});
  for(;k<c.length-1;k++){m.lave=c[k].y-14;const r=cherche(m,c[k],c[k+1],null,3000);if(!r)break;}
  console.log(k===c.length-1?'OK ':'!! ','tour',g,'étages franchis',k,'/',c.length-1,k<c.length-1?JSON.stringify([c[k],c[k+1]],(q,v)=>q==='suit'?0:v):'');bien=bien&&k===c.length-1;}}
process.exit(bien?0:1);
