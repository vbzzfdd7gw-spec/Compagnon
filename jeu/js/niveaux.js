/* Les niveaux. Chaque plateforme est posée par rapport à la précédente : écart, décalage, hauteur, taille. */
(function(G){
'use strict';
const F=[[0,-1],[1,0],[0,1],[-1,0]];
function Chantier(){
  const blocs=[],chemin=[],cotes=[],mots=[];
  let cap=0,c=null;
  const f=()=>F[cap],r=()=>F[(cap+1)%4],odd=()=>cap%2===1;
  const axe=a=>a==='u'?'y':((a==='f')!==odd()?'z':'x');
  const pt=(av,lat)=>({x:c.x+f()[0]*av+r()[0]*lat,z:c.z+f()[1]*av+r()[1]*lat});
  function poser(x,y,z,w,l,o){
    o=o||{};const b={t:o.t||'bloc',x,y,z,w:odd()?l:w,h:o.h||1,d:odd()?w:l};
    if(o.mv)b.mv=[axe(o.mv[0]),o.mv[1],o.mv[2],o.mv[3]||0];
    if(b.t==='tapis'||b.t==='turbo'){const s=o.sens==='arriere'?-1:1,v=o.sens==='droite'?r():o.sens==='gauche'?r().map(q=>-q):f().map(q=>q*s);b.dir=v;if(o.vit)b.vit=o.vit;}
    for(const k of ['per','ph','f0','nu','col'])if(o[k]!=null)b[k]=o[k];
    blocs.push(b);return b;
  }
  const piece=(x,y,z,suit)=>blocs.push({t:'piece',x,y,z,suit:suit||null});
  const A={
    blocs,chemin,cotes,mots,
    debut(w,l){c=poser(0,0,0,w||8,l||8,{});chemin.push(c);return A;},
    /* n : plateforme suivante. ecart, décalage latéral, montée, largeur, longueur, options (p: pièces) */
    n(e,lat,up,w,l,o){
      o=o||{};const L=odd()?c.w:c.d,de=c,d=L/2+e+l/2,q=pt(d,lat);
      const b=poser(q.x,c.y+up,q.z,w,l,o);
      if(o.p==='arc')for(let i=1;i<=3;i++){const u=i/4,s=L/2+e*u,m=pt(s,lat*(0.15+u*0.7));piece(m.x,de.y+up*u+1.5+Math.sin(u*Math.PI)*1.1,m.z);}
      c=b;chemin.push(b);
      if(o.p==='un')piece(b.x,b.y+1,b.z,b.mv?b:null);
      if(o.p==='ligne'){const k=Math.max(2,Math.floor(l/1.9));for(let i=0;i<k;i++){const m=pt((i-(k-1)/2)*1.7,0);piece(m.x,b.y+1,m.z);}}
      if(o.p==='rond')for(let i=0;i<6;i++){const a=i*Math.PI/3,m=pt(Math.cos(a)*l*0.33,Math.sin(a)*w*0.33);piece(m.x,b.y+1,m.z);}
      return A;
    },
    /* Manège (cercle à plat) et grande roue (cercle debout) : plusieurs nacelles, la première est sur le chemin */
    tournant(genre,e,up,ray,v,o){
      o=o||{};const w=o.w||3,k=o.n||4,L=odd()?c.w:c.d,q=pt(L/2+e+ray+w/2,0),y=c.y+up,m=genre==='M',ax=m?'M':'R'+(odd()?'x':'z'),s=f()[0]||f()[1];let un=null;
      for(let i=0;i<k;i++){const b=poser(q.x,y,q.z,w,w,{h:0.7,nu:true});b.mv=[ax,ray,v,i*2*Math.PI/k,s];if(!i)un=b;b.tete=un;if(i%2===0||m)piece(b.x,b.y+1,b.z,b);}
      blocs.push({t:m?'axeManege':'axeRoue',x:q.x,y,z:q.z,ray,w,v,n:k,ax,s,libre:!!o.gemme});chemin.push(un);
      if(o.gemme){const b=poser(q.x,y,q.z,2.2,2.2,{nu:true,h:0.8}),g={t:'gemme',x:b.x,y:b.y+1.1,z:b.z};blocs.push(g);cotes.push({de:un,b,g});}
      c={x:q.x,y,z:q.z,w:2*ray+w,d:2*ray+w};return A;},
    manege(e,up,ray,v,o){return A.tournant('M',e,up,ray,v,o);},
    roue(e,up,ray,v,o){return A.tournant('R',e,up,ray,v,o);},
    tourne(s){cap=(cap+s+4)%4;return A;},
    drapeau(e,up,o){return A.n(e,0,up||0,5,5,Object.assign({t:'drapeau'},o));},
    arrivee(e,up,o){return A.n(e,0,up||0,8,8,Object.assign({t:'arrivee'},o));},
    /* petite plateforme hors du chemin, avec une gemme (lat>0 : à droite) */
    cache(e,av,up,o){o=o||{};const w=o.w||2.4,W=odd()?c.d:c.w,s=e<0?-1:1,q=pt(av,s*(W/2+Math.abs(e)+w/2));
      const b=poser(q.x,c.y+up,q.z,w,w,o),g={t:'gemme',x:b.x,y:b.y+1.1,z:b.z};if(b.mv)g.suit=b;blocs.push(g);cotes.push({de:c,b,g});return A;},
    gemme(av,lat,up){const q=pt(av,lat),g={t:'gemme',x:q.x,y:c.y+up,z:q.z};blocs.push(g);cotes.push({de:c,b:null,g});return A;},
    pieces(l){for(const [av,lat,up] of l){const q=pt(av,lat);piece(q.x,c.y+(up||1),q.z);}return A;},
    lave(av,lat,w,l){const q=pt(av,lat);blocs.push({t:'lave',x:q.x,y:c.y+0.32,z:q.z,w:odd()?l:w,h:0.4,d:odd()?w:l});return A;},
    barre(len,v,bras,av,lat){const q=pt(av||0,lat||0);blocs.push({t:'barre',x:q.x,y:c.y,z:q.z,len,v,bras:bras||2,ph:0.6});return A;},
    boule(a,amp,v,av,lat,ph,r){const q=pt(av||0,lat||0),R=r||0.8;blocs.push({t:'boule',x:q.x,y:c.y+R,z:q.z,r:R,mv:[axe(a),amp,v,ph||0]});return A;},
    laser(av,w,per,ph,haut){const q=pt(av,0);blocs.push({t:'laser',x:q.x,y:c.y+(haut||1.1),z:q.z,w:odd()?0.3:w,h:0.5,d:odd()?w:0.3,per,ph:ph||0});return A;},
    slime(a,amp,v,av,lat,ph){const q=pt(av||0,lat||0);blocs.push({t:'slime',x:q.x,y:c.y,z:q.z,mv:[axe(a),amp,v,ph||0]});return A;},
    vent(av,lat,w,h){const q=pt(av,lat);blocs.push({t:'vent',x:q.x,y:c.y,z:q.z,w,d:w,h});return A;},
    mot(txt,tactile){mots.push({x:c.x,z:c.z,y:c.y,r:Math.max(c.w,c.d)/2+0.6,txt,tactile:tactile||txt});return A;},
    fin(o){const n=Object.assign({blocs,chemin,cotes,mots,depart:{x:0,y:0,z:0}},o);let m=0;for(const b of chemin)m=Math.min(m,b.y-(b.mv&&(b.mv[0]==='y'||b.mv[0][0]==='R')?b.mv[1]:0));if(n.fond==null)n.fond=m-10;return n;}
  };
  return A;
}

const N=[];
/* ===== MONDE 1 : LES ÎLES VERTES ===== */
N.push({nom:'Premiers pas',monde:0,cible:45,f(){return Chantier().debut(9,9)
  .mot('Bouge avec ZQSD ou les flèches, saute avec Espace','Glisse le pouce à gauche pour bouger, touche le bouton pour sauter')
  .n(2,0,0,5,5,{p:'arc'}).n(2.4,1.5,0.6,4.5,4.5,{p:'arc'}).n(2.4,-2,0.8,4.5,4.5,{p:'un'})
  .n(1.5,0,0,6,8,{p:'ligne'}).slime('r',1.8,1.5,1).mot('Saute sur la tête des gloutons !')
  .cache(3,0,0.5)
  .drapeau(2.5,0.5).mot('Appuie deux fois pour un double saut','Touche deux fois pour un double saut')
  .n(3,0,3,5,5,{p:'arc'}).tourne(1).n(3.5,0,0.5,4,4,{p:'arc'}).n(3,0,2.8,4,4,{p:'un'})
  .n(3,0,0,4,4,{mv:['r',2.5,1]}).n(3,0,0.5,6,6,{p:'rond'}).cache(-3.5,1,1.5)
  .mot('Maj pour un élan : parfait pour les grands trous','Le bouton éclair donne un élan')
  .drapeau(5,0,{p:'arc'}).tourne(-1)
  .n(2.5,0,0,3.4,3.4,{t:'rebond',f0:20}).n(3,0,5,6,6,{p:'rond'}).gemme(0,0,4.2)
  .n(3,0,0.5,4,10,{p:'ligne'}).slime('r',1.3,1.8,1.5)
  .n(3,2,1,4,4,{p:'arc'}).arrivee(3,1)
  .fin();}});
N.push({nom:'Le vieux moulin',monde:0,cible:45,f(){return Chantier().debut(8,8)
  .n(2.5,0,0.5,4,4,{p:'arc'}).n(3,0,0,4,4,{mv:['r',3,1.1],p:'un'}).n(3,0,0.8,4,4,{mv:['u',1.4,1.2]})
  .n(3,0,1,10,10,{p:'rond'}).barre(4.4,1.1).mot('Saute par-dessus le bras du moulin')
  .cache(3,1,1)
  .drapeau(3,0.5).tourne(-1)
  .n(3,0,0.5,3,7,{p:'ligne'}).n(2.5,2.5,1.5,3,3,{p:'un'}).n(2.5,-2.5,1.5,3,3,{p:'un'}).n(2.5,2.5,1.5,3,3,{p:'un'})
  .n(3,0,1,7,9).slime('r',2.4,1.6,-1.5).slime('r',2.4,1.6,2,0,2).pieces([[-3,0],[0,0],[3.4,0]])
  .cache(-3.5,0,2)
  .drapeau(3,0).tourne(-1)
  .n(3.5,0,0,3,3,{mv:['f',1.8,1.2],p:'arc'}).n(4,0,0,3,3,{mv:['r',3,1.2,1.5]}).n(3.5,0,0.5,3.4,3.4,{t:'rebond',f0:22})
  .n(2.5,0,6,4,4,{p:'un'}).gemme(0,0,4)
  .n(3.5,0,0,11,11,{p:'rond'}).barre(4.9,1.35)
  .n(3,0,1.5,3,3,{p:'arc'}).arrivee(3,1.5)
  .fin();}});
/* ===== MONDE 2 : LE CANYON DORÉ ===== */
N.push({nom:'Pierres qui croulent',monde:1,cible:50,f(){return Chantier().debut(8,8).mot('Les dalles fendues tombent : ne traîne pas !')
  .n(2.5,0,0,3.4,3.4,{t:'tombe',p:'un'}).n(2.2,1,0.4,3.4,3.4,{t:'tombe',p:'un'}).n(2.2,-1,0.4,3.4,3.4,{t:'tombe',p:'un'})
  .n(2.5,0,0.5,6,6).slime('r',2,1.8).cache(3.6,0,1,{t:'tombe'})
  .n(3,0,0.5,3,3,{t:'tombe',p:'arc'}).n(3,-2,1.2,3,3,{t:'tombe'}).n(3,2,1.2,3,3,{t:'tombe',p:'un'})
  .drapeau(3,1).tourne(1)
  .n(1,0,0,4,14,{t:'tapis',sens:'arriere',vit:4,p:'ligne'}).lave(1,-1,2,1.2).lave(-4,1,2,1.2)
  .n(3,0,1,4,4,{p:'un'}).cache(-4,0,2)
  .n(4,0,0,3,3,{mv:['r',3.5,1.3],p:'arc'}).n(4,0,0,3,3,{mv:['r',3.5,1.3,3.14]})
  .drapeau(4,1,{p:'arc'}).tourne(1)
  .n(3,0,2.5,3,3,{t:'tombe'}).n(2.5,2.5,2,3,3,{t:'tombe',p:'un'}).n(2.5,-2.5,2,3,3,{t:'tombe',p:'un'}).n(2.5,0,2,5,5,{p:'rond'})
  .n(4,0,0,5,12,{p:'ligne'}).boule('r',3,1.7,-3).boule('r',3,1.7,2.5,0,2).gemme(5,0,4)
  .n(4,0,1,3,3,{t:'tombe',p:'arc'}).arrivee(3.5,1)
  .fin();}});
N.push({nom:'Le convoi des sables',monde:1,cible:50,f(){return Chantier().debut(8,8).mot('Les flèches jaunes te propulsent. Saute au bout !')
  .n(0.5,0,0,4,7,{t:'turbo'}).n(8,0,0,5,6,{p:'arc'}).n(0.5,0,0,4,7,{t:'turbo'}).n(9,0,1,6,6,{p:'arc'})
  .cache(4,0,2)
  .drapeau(3,0.5).tourne(-1)
  .n(3,0,0,4,4,{mv:['f',2.4,1.1],p:'un'}).n(5.5,0,0.5,4,4,{mv:['f',2.4,1.1,3.14],p:'un'}).n(4,0,0.5,4,4,{mv:['u',2,1.3]})
  .n(3.5,0,2,5,14,{p:'ligne'}).boule('r',2.6,2,-4).boule('r',2.6,2,0,0,1.6).boule('r',2.6,2,4,0,3.1)
  .cache(-3.5,4,1.5)
  .drapeau(3,1).tourne(1)
  .n(3,-3,0,3,3,{t:'tombe',p:'un'}).n(2.5,3,1.5,3,3,{t:'tombe',p:'un'}).n(2.5,-3,1.5,3,3,{t:'tombe',p:'un'})
  .n(3,2,0.5,3.4,3.4,{t:'rebond',f0:23}).n(3,0,7,9,9,{p:'rond'}).barre(4,1.6).gemme(0,0,4.1)
  .n(2,0,0,4,10,{t:'tapis',sens:'avant',vit:5}).n(7,0,0,5,5,{p:'arc'})
  .n(3,0,2.5,3,3,{p:'un'}).arrivee(3,1)
  .fin();}});
/* ===== MONDE 3 : LE GLACIER ===== */
N.push({nom:'Glissades',monde:2,cible:50,f(){return Chantier().debut(8,8).mot('Sur la glace, ça glisse : freine avant le bord !')
  .n(2.5,0,0,6,9,{t:'glace',p:'ligne'}).n(3,2,0.5,5,6,{t:'glace',p:'arc'}).n(3,-3,0.5,5,6,{t:'glace',p:'arc'})
  .cache(-3,0,1.5)
  .n(3,0,1,5,5,{p:'un'}).tourne(1)
  .n(2,0,0,5,14,{t:'glace',p:'ligne'}).lave(-1,-1.5,2,1.4).lave(4,1.5,2,1.4)
  .drapeau(3,0.5)
  .n(3,0,2.5,4,4,{t:'glace',p:'arc'}).n(3,0,2.5,4,4,{t:'glace',p:'un'}).n(3.5,0,0,4,4,{t:'glace',mv:['r',3,1.1]})
  .n(3.5,0,0.5,8,10,{t:'glace'}).slime('r',2.8,1.5,-2).slime('r',2.8,1.5,2,0,3.1).pieces([[-4,0],[0,-2],[0,2],[4,0]])
  .cache(3.5,2,1.5,{t:'glace'})
  .drapeau(3,0.5).tourne(-1)
  .n(3,0,0.5,3,3,{t:'clignote',per:3.2,ph:0}).n(2.6,0,0.6,3,3,{t:'clignote',per:3.2,ph:0.3,p:'un'}).n(2.6,0,0.6,3,3,{t:'clignote',per:3.2,ph:0.6,p:'un'})
  .n(3,0,0.5,10,10,{t:'glace',p:'rond'}).barre(4.4,1.2).gemme(-3.6,3.6,1.2)
  .n(3,0,1.5,4,4,{p:'arc'}).arrivee(4,1)
  .fin();}});
N.push({nom:'Le souffle du nord',monde:2,cible:55,f(){return Chantier().debut(8,8).mot('Entre dans le courant d’air, il te soulève !')
  .n(2.5,0,0,5,5).vent(0,0,3,9).pieces([[0,0,3],[0,0,5],[0,0,7]])
  .n(2,0,7,5,5,{p:'un'}).n(3.5,2,0.5,4,4,{t:'glace',p:'arc'}).n(3.5,-2,0.5,4,4,{t:'glace',p:'arc'})
  .n(3,0,0,5,5).vent(4.2,0,3,8).cache(-4,0,2)
  .n(4.5,0,6,5,5,{p:'un'}).drapeau(3,0).tourne(-1)
  .n(3.5,0,0,3,3,{mv:['u',2.2,1.2]}).n(3.5,0,2,3,8,{t:'glace',p:'ligne'}).boule('r',2.2,1.9,1)
  .n(3,0,2.5,3,3,{t:'tombe',p:'un'}).n(3,2.5,1.5,3,3,{t:'tombe',p:'un'}).n(3,-2.5,1.5,3,3,{t:'tombe'})
  .n(3,0,0.5,6,6,{p:'rond'}).cache(4.5,0,1.5,{mv:['f',2,1]})
  .drapeau(3,0.5).tourne(-1)
  .n(2.5,0,0,4,4).vent(5,0,3,7).vent(11,0,3,8).pieces([[5,0,4],[5,0,6],[11,0,5],[11,0,7]])
  .n(12,0,6,6,6,{p:'un'}).gemme(0,0,4.1)
  .n(3.5,0,0,4,12,{t:'glace',p:'ligne'}).laser(-2,4,2.6,0,0.75).laser(2.5,4,2.6,0.5,0.75)
  .n(4,0,1.5,3.5,3.5,{t:'glace',p:'arc'}).arrivee(4,1)
  .fin();}});
/* ===== MONDE 4 : LE VOLCAN ===== */
N.push({nom:'Pluie de braises',monde:3,cible:55,f(){return Chantier().debut(8,8)
  .n(3,0,0.5,4,4,{p:'arc'}).n(3,0,0.5,4,13,{p:'ligne'}).lave(-2.2,0,4,1.2).lave(2.8,0,4,1.4)
  .n(3.5,0,1,7,7,{p:'rond'}).boule('r',2.7,1.8,0).cache(3.4,0,1.5)
  .n(3.5,0,0.5,3,3,{t:'clignote',per:3,ph:0}).n(3,0,0.8,3,3,{t:'clignote',per:3,ph:0.33,p:'un'}).n(3,0,0.8,3,3,{t:'clignote',per:3,ph:0.66,p:'un'})
  .drapeau(3,0.5).tourne(1)
  .n(4,0,0,3,3,{mv:['r',3.4,1.5],p:'arc'}).n(4.5,0,0.5,3,3,{mv:['f',1.8,1.5],p:'un'}).n(4.5,0,0.5,3,3,{mv:['r',3.4,1.5,1.5]})
  .n(4,0,1,5,16,{p:'ligne'}).laser(-5,5,2.4,0).laser(-1,5,2.4,0.33).laser(3,5,2.4,0.66).cache(-4.5,-2,2)
  .drapeau(3,0.5).tourne(1)
  .n(3,0,3,3,3,{t:'tombe',p:'un'}).n(3,3,2.5,3,3,{t:'tombe',p:'un'}).n(3,-3,2.5,3,3,{t:'tombe',p:'un'})
  .n(3.5,0,0.5,11,11,{p:'rond'}).barre(4.9,1.7).gemme(0,0,4.1)
  .n(4.5,0,1.5,3,3,{t:'tombe',p:'arc'}).n(5,0,0,3,3,{p:'arc'}).arrivee(5,0.5)
  .fin();}});
N.push({nom:'La lave monte',monde:3,cible:55,f(){return Chantier().debut(8,8).mot('La lave monte : grimpe sans t’arrêter !')
  .n(2.5,0,1.5,5,5,{p:'un'}).tourne(1).n(2,0,2,4,4,{p:'un'}).tourne(1).n(2.5,0,2.2,4,4,{p:'un'}).tourne(1).n(2.5,0,2.2,4,4,{p:'un'}).tourne(1)
  .n(2.5,0,2.2,6,6).slime('r',2,1.6).cache(-3.5,0,1.5)
  .n(3,0,2.5,3.4,3.4,{t:'rebond',f0:22}).tourne(1).n(2.5,0,6,5,5,{p:'un'})
  .drapeau(3,1.5).tourne(1)
  .n(2.5,0,2.2,3,3,{t:'tombe',p:'un'}).n(2.5,1.5,2.2,3,3,{t:'tombe',p:'un'}).tourne(1).n(2.5,0,2.2,3,3,{t:'tombe',p:'un'}).n(2.5,-1.5,2.2,3,3,{t:'tombe',p:'un'})
  .n(3,0,2,6,6,{p:'rond'}).cache(4,0,2).vent(4.6,0,3,9).n(4.8,0,7,5,5,{p:'un'}).tourne(1)
  .drapeau(3,1)
  .n(3,0,2,3,3,{mv:['r',2.5,1.4]}).n(3,0,2.2,3,3,{mv:['r',2.5,1.4,3.14],p:'un'}).tourne(1)
  .n(3,0,2,3,3,{t:'clignote',per:2.8,ph:0}).n(2.6,0,2,3,3,{t:'clignote',per:2.8,ph:0.4,p:'un'})
  .n(3,0,2,5,5).gemme(0,0,4.7).n(3,0,2.8,4,4,{p:'arc'}).arrivee(3,2.5)
  .fin({montee:{v:0.95,avance:9,ecart:17}});}});
/* ===== MONDE 5 : LES ÉTOILES ===== */
N.push({nom:'Gravité légère',monde:4,cible:65,f(){return Chantier().debut(8,8).mot('Ici tu sautes deux fois plus haut. Vise bien !')
  .n(7,0,1,4,4,{p:'arc'}).n(8,3,2,4,4,{p:'arc'}).n(8,-3,3,4,4,{p:'arc'}).cache(7,0,2)
  .n(8,0,3,4,4,{mv:['r',4,0.9],p:'un'}).n(8,0,2,6,6,{p:'rond'}).slime('r',2,2)
  .drapeau(7,1).tourne(1)
  .n(8,0,5,4,4,{p:'arc'}).n(8,0,5,3,3,{t:'clignote',per:4,ph:0}).n(8,0,2,3,3,{t:'clignote',per:4,ph:0.4,p:'un'})
  .n(8,0,1,5,14,{p:'ligne'}).laser(-4,5,2.6,0).laser(0,5,2.6,0.33).laser(4,5,2.6,0.66).cache(-8,0,3)
  .drapeau(7,0).tourne(-1)
  .n(5,0,0,3.4,3.4,{t:'rebond',f0:21}).n(8,0,9,9,9,{p:'rond'}).barre(4,1.5).gemme(0,0,6)
  .n(9,2,1,3,3,{t:'tombe',p:'arc'}).n(9,-3,1,3,3,{t:'tombe',p:'arc'}).n(9,2,2,3,3,{t:'tombe',p:'arc'})
  .arrivee(8,1)
  .fin({gravite:0.5});}});
N.push({nom:'La dernière étoile',monde:4,cible:75,f(){return Chantier().debut(8,8)
  .n(4,0,0.5,3,3,{t:'tombe',p:'arc'}).n(4,2.5,1.5,3,3,{t:'clignote',per:3,ph:0,p:'un'}).n(4,-2.5,1.5,3,3,{t:'tombe',p:'un'})
  .n(4,0,1,7,10,{p:'ligne'}).slime('r',2.4,2.2,-2).boule('r',3,2.3,2).cache(4.6,0,2)
  .n(0.5,0,0,4,7,{t:'turbo'}).drapeau(10,1,{p:'arc'}).tourne(-1)
  .n(4,0,0,5,14,{t:'glace',p:'ligne'}).laser(-3,5,2.4,0,0.75).lave(1,-1.4,2,1.4).laser(4,5,2.4,0.5,0.75)
  .n(4.5,0,1,3,3,{t:'glace',mv:['r',3.5,1.6],p:'un'}).n(4.5,0,1,3,3,{mv:['u',2.5,1.5]}).n(4,0,2,5,5).cache(-5,0,2,{t:'tombe'})
  .drapeau(4,0.5).tourne(-1)
  .n(3,0,0,4,4).vent(5,0,3,9).n(5,0,8,11,11,{p:'rond'}).barre(4.9,1.9)
  .n(4,0,0.5,4,12,{t:'tapis',sens:'arriere',vit:4.5,p:'ligne'}).boule('r',2.4,2.2,-2).boule('r',2.4,2.2,3,0,1.6)
  .drapeau(4,1).tourne(1)
  .n(4,0,3,3,3,{t:'tombe',p:'un'}).n(3.5,0,3,3,3,{t:'clignote',per:2.8,ph:0.2,p:'un'}).n(3.5,0,3,3,3,{t:'tombe',p:'un'})
  .n(3.5,0,0.5,3.4,3.4,{t:'rebond',f0:24}).n(4,0,7.5,5,5,{p:'rond'}).gemme(0,0,4.7)
  .n(5.5,0,0,3,3,{p:'arc'}).n(5.5,0,1,3,3,{p:'arc'}).arrivee(5.5,1)
  .fin();}});

/* ===== MONDE 6 : BONBONVILLE ===== */
N.push({nom:'Pluie de sucre',monde:5,cible:50,f(){return Chantier().debut(9,9).mot('Bienvenue à Bonbonville ! Les coussins roses te font rebondir')
  .n(2.5,0,0,3.8,3.8,{t:'rebond',f0:20}).n(2.5,0,4,6,6,{p:'rond'}).cache(3,0,0.8)
  .n(2.5,0,0,3.8,3.8,{t:'rebond',f0:20}).n(2.5,1,4,5,5,{p:'un'})
  .drapeau(2.5,0.5).tourne(1)
  .n(2.5,0,0.5,6,13,{p:'ligne'}).slime('r',1.8,1.6,-3).slime('r',1.8,1.6,0.5,0,2).slime('r',1.8,1.6,4,0,4)
  .n(2.5,-2,1,3.6,3.6,{p:'un'}).n(2.5,2,1,3.6,3.6,{p:'un'}).n(2.5,-2,1,3.6,3.6,{p:'un'})
  .n(3,0,0,3.8,3.8,{t:'rebond',f0:23}).n(2.5,0,6.5,8,8,{p:'rond'}).slime('r',2.4,1.8).gemme(0,0,4.2)
  .drapeau(3,0.5).tourne(-1)
  .n(3,0,0,4,4,{mv:['r',2.5,1.1],p:'un'}).n(3,0,0.5,4,10,{t:'tapis',sens:'avant',vit:5,p:'ligne'}).n(5.5,0,0,5,5,{p:'arc'}).cache(-3.5,0,1.5)
  .n(3,0,1.5,4,4,{p:'arc'}).arrivee(3,1)
  .fin();}});
N.push({nom:'Le manège enchanté',monde:5,cible:60,f(){return Chantier().debut(8,8).mot('Saute sur le manège, laisse-toi porter, puis descends de l’autre côté')
  .manege(2,0,3.6,0.8,{n:4}).n(2,0,0.3,6,6,{p:'rond'}).cache(3.4,0,1)
  .n(3,0,0.8,4,4,{p:'arc'}).n(3,0,1.6,4,4,{mv:['u',1.6,1.1],p:'un'})
  .drapeau(3,1).tourne(1)
  .manege(2.2,0.5,4.2,-0.85,{n:4,w:2.8,gemme:1}).n(2.2,0,0.5,5,9,{p:'ligne'}).boule('r',2.7,1.7,0.5)
  .n(3,2,1.4,3.4,3.4,{t:'tombe',p:'un'}).n(3,-2,1.4,3.4,3.4,{t:'tombe',p:'un'})
  .drapeau(3,0.5).tourne(1)
  .n(2.5,0,0.5,10,10,{p:'rond'}).barre(4.4,1.25)
  .manege(2.2,0.5,3.6,0.9,{n:3,w:2.8}).n(2.2,0,0.5,4.5,4.5,{p:'un'}).manege(2.2,0.5,3.6,-0.9,{n:3,w:2.8})
  .n(2.5,0,0.5,5,5,{p:'un'}).gemme(0,0,4)
  .n(3,0,1.5,3.4,3.4,{p:'arc'}).arrivee(3,1)
  .fin();}});
N.push({nom:'La grande roue',monde:5,cible:60,f(){return Chantier().debut(8,8).mot('Monte dans une nacelle : elle te fait passer par-dessus !')
  .roue(1.6,0,3.4,0.8).n(1.8,0,1,6,6,{p:'rond'}).slime('r',1.9,1.7).cache(-3.4,0,1)
  .n(3,2,0.6,3.4,3.4,{t:'clignote',per:3.4,ph:0,p:'un'}).n(2.6,-2,0.6,3.4,3.4,{t:'clignote',per:3.4,ph:0.4,p:'un'})
  .drapeau(3,0.5).tourne(-1)
  .roue(1.6,2,3.8,0.85).n(1.8,0,2.5,5,5,{p:'un'}).gemme(0,0,4.2)
  .n(3,0,0,4,12,{t:'tapis',sens:'arriere',vit:3.5,p:'ligne'}).slime('r',1.2,1.8,-2).slime('r',1.2,1.8,3,0,2)
  .n(3,0,0.5,3.8,3.8,{t:'rebond',f0:23}).n(2.5,0,6.5,6,6,{p:'rond'}).cache(4,0,1.5,{mv:['f',1.6,1]})
  .drapeau(3,0.5).tourne(-1)
  .roue(1.6,0.5,3.4,0.95).roue(1.8,2,3.4,0.95)
  .n(1.8,0,1.5,5,5,{p:'un'}).n(3.5,0,1.5,3.4,3.4,{t:'tombe',p:'arc'}).arrivee(3.5,1)
  .fin();}});
/* ===== MONDE 7 : LE FOND DES MERS (on flotte) ===== */
N.push({nom:'Le récif de corail',monde:6,cible:55,f(){return Chantier().debut(8,8).mot('Sous l’eau, tu flottes : tes sauts vont plus haut et plus loin')
  .n(5,0,1,5,5,{p:'arc'}).n(6,3,1.5,4,4,{p:'arc'}).n(6,-3,1.5,4,4,{p:'arc'}).cache(5.5,0,2)
  .n(5.5,0,2,8,8,{p:'rond'}).slime('r',2.6,1.6,-1).slime('r',2.6,1.6,2,0,2)
  .drapeau(5,0.5).tourne(1)
  .n(6,0,3,4,4,{p:'un'}).n(6,0,3.5,4,4,{mv:['r',3,1],p:'un'}).n(6,0,2,4,4,{mv:['u',2,1]})
  .n(5,0,1,6,12,{p:'ligne'}).boule('r',2.9,1.5,-3).boule('r',2.9,1.5,2.5,0,2).gemme(4.8,0,5)
  .drapeau(5,1).tourne(-1)
  .n(5,0,0,3.8,3.8,{t:'rebond',f0:19}).n(6,0,7,6,6,{p:'rond'}).cache(-6,0,2)
  .n(7,2,1,3.6,3.6,{t:'tombe',p:'arc'}).n(7,-2,1,3.6,3.6,{t:'tombe',p:'arc'}).arrivee(6,1)
  .fin({gravite:0.6});}});
N.push({nom:'Les geysers',monde:6,cible:60,f(){return Chantier().debut(8,8).mot('Laisse-toi porter par les courants de bulles')
  .n(3.5,0,0,5,5).vent(0,0,3,10).pieces([[0,0,3],[0,0,5.5],[0,0,8]]).n(2.5,0,8,5,5,{p:'un'})
  .n(6,-3,1,4,4,{p:'arc'}).n(6,3,1,4,4,{p:'arc'}).cache(6,0,2.5)
  .drapeau(5,0.5).tourne(1)
  .n(3,0,0,5,5).vent(5.5,0,3,8).vent(12,0,3,10).pieces([[5.5,0,4],[5.5,0,6.5],[12,0,5],[12,0,8]]).n(13,0,8,6,6,{p:'rond'}).gemme(0,0,5.5)
  .n(6,0,1,3.4,3.4,{t:'clignote',per:4,ph:0,p:'un'}).n(6,0,1,3.4,3.4,{t:'clignote',per:4,ph:0.35,p:'un'})
  .drapeau(6,1).tourne(1)
  .manege(3.5,0.5,4.2,0.8,{n:4}).n(3.5,0,1,10,10,{p:'rond'}).barre(4.4,1.2).cache(-6,0,2)
  .n(4,0,0,5,5).vent(0,0,3,12).pieces([[0,0,4],[0,0,7],[0,0,10]]).n(2.5,0,10,5,5,{p:'un'})
  .n(7,0,1,3.6,3.6,{t:'tombe',p:'arc'}).arrivee(6,1)
  .fin({gravite:0.6});}});
N.push({nom:'L’épave engloutie',monde:6,cible:65,f(){return Chantier().debut(8,8)
  .n(5,0,0.5,5,14,{p:'ligne'}).boule('r',2.6,1.7,-4).boule('r',2.6,1.7,0,0,1.6).boule('r',2.6,1.7,4,0,3.1).mot('Attention aux vieux boulets du pirate !')
  .n(6,2,2,3.6,3.6,{t:'tombe',p:'arc'}).n(6,-3,2,3.6,3.6,{t:'tombe',p:'arc'}).cache(6,0,2)
  .drapeau(5,1).tourne(-1)
  .roue(3,2,4.4,0.75).n(3,0,2.5,7,7,{p:'rond'}).slime('r',2.3,2).gemme(0,0,6)
  .n(6,0,2,4,4,{mv:['f',2.4,1.1],p:'un'}).n(7,0,2,4,4,{mv:['r',4,1.1],p:'un'})
  .n(6,0,1,5,15,{p:'ligne'}).laser(-4.5,5,2.6,0).laser(0,5,2.6,0.33).laser(4.5,5,2.6,0.66)
  .drapeau(5,1).tourne(-1)
  .n(5,0,0,3.8,3.8,{t:'rebond',f0:20}).n(6,0,8,3.6,3.6,{t:'clignote',per:4,ph:0.1,p:'un'}).n(6,2,2,3.6,3.6,{t:'clignote',per:4,ph:0.5,p:'un'})
  .n(5,0,1.5,6,6,{p:'rond'}).cache(-6,0,2,{mv:['f',2,1]})
  .n(7,0,2,3.6,3.6,{t:'tombe',p:'arc'}).arrivee(6,1)
  .fin({gravite:0.6});}});
/* ===== MONDE 8 : LA CITÉ DES NÉONS ===== */
N.push({nom:'Les toits de la ville',monde:7,cible:55,f(){return Chantier().debut(8,8).mot('Bonds de toit en toit ! L’élan t’aide sur les longs vides')
  .n(4,0,0.5,6,6,{p:'arc'}).n(4,2,1.5,5,5,{p:'arc'}).n(4,-2,1.5,5,5,{p:'arc'}).cache(4,0,1.5)
  .n(3,0,0,4,4,{mv:['u',2.4,1.1],p:'un'}).n(3,0,2,8,8,{p:'rond'}).slime('r',2.6,2,-1.6).slime('r',2.6,2,1.8,0,2)
  .drapeau(3.5,0.5).tourne(-1)
  .n(3,0,0.5,4,14,{p:'ligne'}).laser(-3.5,4,2.6,0,0.75).laser(0.5,4,2.6,0.4,0.75).laser(4.5,4,2.6,0.8,0.75).gemme(5.9,0,4)
  .n(4,0,2,3.4,3.4,{t:'clignote',per:3,ph:0,p:'un'}).n(3.5,2,1.5,3.4,3.4,{t:'clignote',per:3,ph:0.35,p:'un'}).n(3.5,-2,1.5,3.4,3.4,{t:'clignote',per:3,ph:0.7,p:'un'})
  .drapeau(3.5,1).tourne(1)
  .n(6,0,0,4,4,{p:'arc'}).n(6,0,0,4,4,{p:'arc'}).cache(-4.5,0,2)
  .n(3,0,0.5,3.8,3.8,{t:'rebond',f0:22}).n(3,0,6,5,5,{p:'rond'}).arrivee(4,1)
  .fin();}});
N.push({nom:'Autoroute de lumière',monde:7,cible:55,f(){return Chantier().debut(8,8).mot('Pleins gaz sur les flèches, et saute au bout !')
  .n(0.5,0,0,5,9,{t:'turbo',p:'ligne'}).n(8,0,0.5,6,6,{p:'arc'}).n(0.5,0,0,5,9,{t:'turbo',p:'ligne'}).n(8.5,0,1,6,6,{p:'arc'}).cache(4,0,1.5)
  .drapeau(3,0.5).tourne(1)
  .n(1,0,0,5,16,{t:'tapis',sens:'avant',vit:4,p:'ligne'}).lave(-3.5,-1.4,2.2,1.4).lave(0.5,1.4,2.2,1.4).lave(4.5,-1.4,2.2,1.4)
  .n(5,0,0.5,5,5,{p:'un'}).n(3.5,0,0,4,4,{mv:['r',3.4,1.5],p:'un'}).n(4,0,0.5,4,4,{mv:['r',3.4,1.5,2]}).cache(-6.6,0,1.5)
  .drapeau(4,1).tourne(-1)
  .n(1,0,0,4,12,{t:'tapis',sens:'arriere',vit:4,p:'ligne'}).boule('r',2.4,2,-2).boule('r',2.4,2,3,0,1.6)
  .n(3,0,1,9,9,{p:'rond'}).barre(4,1.6).gemme(0,0,4.1)
  .n(0.5,0,0,5,9,{t:'turbo',p:'ligne'}).n(9,0,0,5,5,{p:'arc'}).n(3.5,0,1.5,3.4,3.4,{t:'tombe',p:'un'}).arrivee(3.5,1)
  .fin();}});
N.push({nom:'Le gratte-ciel',monde:7,cible:70,f(){return Chantier().debut(10,10).mot('Grimpe jusqu’au sommet de la tour !')
  .n(2.5,0,2,4,4,{p:'un'}).tourne(1).n(2.5,0,2.2,4,4,{p:'un'}).n(2.5,0,2.2,4,4,{mv:['r',2,1.2],p:'un'}).tourne(1)
  .n(3,0,2,6,6,{p:'rond'}).slime('r',1.9,1.8).cache(-3.6,0,1.5)
  .n(3,0,2.5,3.4,3.4,{t:'tombe',p:'un'}).tourne(1).n(2.5,0,2.4,3.4,3.4,{t:'tombe',p:'un'})
  .drapeau(3,1.5)
  .roue(1.6,2.5,3.6,0.9).n(1.8,0,3.5,6,6,{p:'rond'}).gemme(0,0,4.2).tourne(1)
  .n(2.6,0,2,3.4,3.4,{t:'clignote',per:3,ph:0,p:'un'}).n(2.6,1.5,2,3.4,3.4,{t:'clignote',per:3,ph:0.4,p:'un'}).tourne(1)
  .n(3,0,2,5,5).vent(4.6,0,3,9).pieces([[4.6,0,4],[4.6,0,6.5]]).n(4.8,0,7,6,6,{p:'un'})
  .drapeau(3,1).tourne(1)
  .n(3,0,0,4,4,{mv:['u',2.6,1.2],p:'un'}).n(3,0,2.5,5,10,{p:'ligne'}).laser(-2,5,2.4,0).laser(2,5,2.4,0.5).cache(-4,0,2)
  .tourne(1).n(3,0,0.5,3.8,3.8,{t:'rebond',f0:24}).n(2.8,0,7,5,5,{p:'un'}).n(3,0,2.5,4,4,{p:'arc'}).arrivee(3,1.5)
  .fin();}});
N.push({nom:'Le grand final',monde:7,cible:90,f(){return Chantier().debut(8,8).mot('Tout ce que tu as appris, d’un seul coup. Tu peux le faire !')
  .n(0.5,0,0,5,8,{t:'turbo'}).n(8,0,0.5,6,6,{p:'arc'})
  .manege(2.2,0.5,3.8,0.95,{n:4,w:2.8,gemme:1}).n(2.2,0,0.5,5,5,{p:'un'})
  .n(3.5,2,1.5,3.2,3.2,{t:'tombe',p:'un'}).n(3.5,-2,1.5,3.2,3.2,{t:'clignote',per:3,ph:0.2,p:'un'})
  .drapeau(3.5,1).tourne(1)
  .n(3,0,0.5,5,14,{t:'glace',p:'ligne'}).lave(-3,-1.4,2.2,1.4).laser(1,5,2.6,0.2,0.75).lave(4.5,1.4,2.2,1.4)
  .roue(1.8,1.5,3.6,0.95).n(1.8,0,2.5,9,9,{p:'rond'}).barre(4,1.6).cache(4,0,1.5)
  .n(3,0,0.5,3.8,3.8,{t:'rebond',f0:24}).n(3,0,7,5,5,{p:'un'})
  .drapeau(3.5,0.5).tourne(1)
  .n(1,0,0,4,14,{t:'tapis',sens:'arriere',vit:4,p:'ligne'}).boule('r',2.5,2,-3).boule('r',2.5,2,2.5,0,1.6)
  .n(3.5,0,0.5,4,4,{mv:['r',3.2,1.4],p:'un'}).n(4,0,1,4,4,{mv:['u',2.2,1.4],p:'un'})
  .n(3,0,2,5,5).vent(5,0,3,9).vent(11,0,3,10).pieces([[5,0,4],[5,0,7],[11,0,5],[11,0,8]]).n(12,0,8,7,7,{p:'rond'}).gemme(0,0,4.2)
  .drapeau(3.5,0.5).tourne(-1)
  .manege(2.2,0.5,3.6,-1,{n:3,w:2.8}).roue(1.8,2,3.6,1)
  .n(1.8,0,2,3.4,3.4,{t:'tombe',p:'un'}).n(4,0,2,3.2,3.2,{t:'clignote',per:3,ph:0,p:'un'}).n(4,0,2,3.2,3.2,{t:'tombe',p:'arc'}).arrivee(4,1)
  .fin();}});
// Les nouveaux mondes sont ouverts tout de suite : leur premier niveau n'attend pas les précédents
N.forEach((n,i)=>{n.libre=n.monde>4&&N[i-1].monde!==n.monde;n.neuf=n.monde>4;});

/* ===== LA TOUR INFINIE : des étages tirés au hasard ===== */
function hasard(g){let s=g>>>0||1;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function Tour(graine){
  const R=hasard(graine),T={y:0,a:0,k:0,p:0,chemin:[]},RAY=10;
  T.suite=function(n){
    const l=[];
    for(let i=0;i<n;i++){
      T.k++;const dur=Math.min(1,T.k/90),gros=T.k%12===0,w=gros?6:4.2-dur*1.4+R()*0.6;
      T.a+=(w+(gros?3.4:2.4)+R()*(0.8+dur*1.3)+1.4)/RAY;T.y+=1.5+R()*(0.7+dur*0.7);
      let t='bloc',o={};const q=R();
      if(!gros&&T.k>4){
        if(q<0.10+dur*0.18)t='tombe';
        else if(q<0.2+dur*0.28&&T.k>12){t='clignote';o={per:3,ph:R()};}
        else if(q<0.34+dur*0.3)o={mv:[R()<0.5?'y':(Math.abs(Math.cos(T.a))>0.7?'x':'z'),1.1+dur*0.6,1.1+dur*0.5,R()*6]};
        else if(q<0.42+dur*0.3)t='glace';
      }
      const b=Object.assign({t,x:Math.sin(T.a)*RAY,y:T.y,z:-Math.cos(T.a)*RAY,w,h:0.8,d:w,nu:true},o);l.push(b);T.chemin.push(b);
      while(T.y>T.p-14){T.p+=12;l.push({t:'bloc',x:0,y:T.p,z:0,w:6.4,h:12,d:6.4,nu:true,pilier:true,col:T.p%24?'#8f7391':'#a98bb0'});}
      if(R()<0.55)l.push({t:'piece',x:b.x,y:b.y+1.1,z:b.z,suit:b.mv?b:null});
      if(gros){if(R()<0.5)l.push({t:'slime',x:b.x,y:b.y,z:b.z,mv:['x',1.7,1.7,0]});else l.push({t:'barre',x:b.x,y:b.y,z:b.z,len:2.5,v:1.5,bras:1});for(let j=0;j<4;j++)l.push({t:'piece',x:b.x+(j%2?1.8:-1.8),y:b.y+1,z:b.z+(j<2?1.8:-1.8)});}
    }
    return l;
  };
  const sol={t:'bloc',x:0,y:0,z:-10,w:8,h:1,d:8,nu:true};T.chemin.push(sol);T.a=0.35;
  T.niveau={nom:'Tour infinie',tour:true,monde:3,blocs:[sol].concat(T.suite(30)),chemin:T.chemin,cotes:[],mots:[],depart:{x:0,y:0,z:-10},fond:-20,montee:{v:0.8,acc:0.006,avance:8,ecart:16}};
  return T;
}
G.Niveaux={liste:N,Chantier,Tour,hasard};
if(typeof module!=='undefined')module.exports=G.Niveaux;
})(typeof window!=='undefined'?window:globalThis);
