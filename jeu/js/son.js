/* Musique et bruitages, entièrement fabriqués par le navigateur. */
(function(){
'use strict';
let ac=null,mus=null,bru=null,rev=null,style=null,minuteur=null,pas=0,quand=0;
const S={musique:true,bruits:true};
const MORCEAUX={
  iles:{bpm:112,ton:60,gamme:[0,2,4,7,9],acc:[[0,4,7],[7,11,14],[9,12,16],[5,9,12]],onde:'triangle',g:3},
  canyon:{bpm:104,ton:57,gamme:[0,2,3,7,8],acc:[[0,3,7],[8,12,15],[5,8,12],[7,11,14]],onde:'square',g:11},
  glacier:{bpm:92,ton:62,gamme:[0,2,4,6,7,11],acc:[[0,4,7],[4,7,11],[9,12,16],[7,11,14]],onde:'sine',g:21},
  volcan:{bpm:132,ton:52,gamme:[0,1,3,5,7,8],acc:[[0,3,7],[1,5,8],[0,3,7],[10,13,17]],onde:'sawtooth',g:33},
  etoiles:{bpm:100,ton:59,gamme:[0,2,4,7,11],acc:[[0,4,11],[9,12,19],[5,9,16],[7,11,18]],onde:'triangle',g:47},
  bonbons:{bpm:124,ton:62,gamme:[0,2,4,5,7,9],acc:[[0,4,7],[5,9,12],[2,5,9],[7,11,14]],onde:'square',g:59},
  ocean:{bpm:84,ton:57,gamme:[0,2,4,7,9,11],acc:[[0,4,11],[5,9,16],[9,12,16],[7,11,14]],onde:'sine',g:71},
  cite:{bpm:126,ton:57,gamme:[0,3,5,7,10],acc:[[0,3,7],[8,12,15],[3,7,10],[10,14,17]],onde:'sawtooth',g:83},
  menu:{bpm:104,ton:60,gamme:[0,2,4,7,9],acc:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]],onde:'triangle',g:8}
};
const hz=n=>440*Math.pow(2,(n-69)/12);
function note(f,d,t,type,v,dest,f2,att){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+(att||0.008));g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g);g.connect(dest);o.start(t);o.stop(t+d+0.03);}
let bruitBlanc=null;function souffle(d,t,v,dest,fr,type,fr2){const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();s.buffer=bruitBlanc;f.type=type||'highpass';f.frequency.setValueAtTime(fr,t);if(fr2)f.frequency.exponentialRampToValueAtTime(fr2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0001,t+d);s.connect(f);f.connect(g);g.connect(dest);s.start(t,Math.random()*0.5,d+0.02);}
function compose(m){const R=Niveaux.hasard(m.g),l=[];let i=2;const motif=()=>{const q=[];for(let k=0;k<8;k++){if(R()<0.62){i+=Math.floor(R()*5)-2;i=Math.max(0,Math.min(m.gamme.length*2-1,i));q.push(m.gamme[i%m.gamme.length]+12*Math.floor(i/m.gamme.length));}else q.push(null);}return q;};const a=motif(),b=motif(),c=motif();for(const x of [a,b,a,c])l.push(...x);return l;}
function boucle(){
  if(!style)return;const m=MORCEAUX[style],d=30/m.bpm;
  if(quand<ac.currentTime-0.3)quand=ac.currentTime+0.05;
  while(quand<ac.currentTime+0.25){
    const k=pas%8,mes=Math.floor(pas/8)%4,tour=Math.floor(pas/32)%4,a=m.acc[mes],t=quand;
    if(k===0||k===3||k===6)note(hz(m.ton-24+a[0]),d*1.6,t,'triangle',0.2,mus);
    note(hz(m.ton+a[[0,1,2,1][k%4]]),d*0.9,t,'sine',0.045,rev);
    if(tour!==0||style==='menu'){const n=m.mel[pas%32];if(n!=null)note(hz(m.ton+12+n),d*1.5,t,m.onde,m.onde==='sawtooth'||m.onde==='square'?0.028:0.075,rev);}
    if(tour>1&&k%4===0)note(130,0.13,t,'sine',0.26,mus,45);
    if(tour>0)souffle(0.035,t,k%2?0.045:0.022,mus,7500);
    if(tour>1&&k%8===4)souffle(0.12,t,0.07,mus,1800,'bandpass');
    pas++;quand+=d;
  }
}
const Son={
  reglages:S,
  reveille(){
    if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
      mus=ac.createGain();bru=ac.createGain();const c=ac.createDynamicsCompressor();mus.connect(c);bru.connect(c);c.connect(ac.destination);rev=ac.createGain();rev.connect(mus);const r=ac.createDelay(1),f=ac.createGain();r.delayTime.value=0.27;f.gain.value=0.3;rev.connect(r);r.connect(f);f.connect(r);f.connect(mus);
      bruitBlanc=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const b=bruitBlanc.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1;
      for(const k in MORCEAUX)MORCEAUX[k].mel=compose(MORCEAUX[k]);minuteur=setInterval(boucle,90);Son.applique();}
    if(ac.state==='suspended')ac.resume();
  },
  applique(){if(ac){mus.gain.setTargetAtTime(S.musique&&!document.hidden?0.55:0,ac.currentTime,0.08);bru.gain.value=S.bruits&&!document.hidden?0.8:0;}},
  musique(s){if(style!==s){style=s;pas=0;if(ac)quand=ac.currentTime+0.1;}},
  joue(k,x){
    if(!ac||!S.bruits)return;const t=ac.currentTime,n=note;
    switch(k){
      case'saut':n(300,0.16,t,'square',0.07,bru,620);break;
      case'double':n(430,0.18,t,'square',0.07,bru,950);n(650,0.14,t+0.04,'triangle',0.08,bru,1300);break;
      case'elan':souffle(0.22,t,0.3,bru,900,'bandpass',3200);n(220,0.2,t,'sawtooth',0.05,bru,700);break;
      case'pose':souffle(0.07,t,0.12,bru,400,'lowpass');n(120,0.07,t,'sine',0.16,bru,70);break;
      case'rebond':n(190,0.34,t,'triangle',0.24,bru,980);break;
      case'piece':{const f=1+Math.min(12,x||0)*0.055;n(988*f,0.08,t,'square',0.055,bru);n(1319*f,0.2,t+0.06,'square',0.055,bru);break;}
      case'gemme':[784,988,1175,1568].forEach((f,i)=>n(f,0.32,t+i*0.07,'triangle',0.16,bru));break;
      case'mort':n(440,0.4,t,'square',0.09,bru,80);souffle(0.3,t,0.22,bru,1500,'lowpass',200);break;
      case'drapeau':[523,659,784,1047].forEach((f,i)=>n(f,0.22,t+i*0.08,'triangle',0.17,bru));break;
      case'slime':n(600,0.12,t,'square',0.09,bru,200);n(300,0.2,t+0.05,'triangle',0.18,bru,760);break;
      case'craque':souffle(0.14,t,0.2,bru,900,'bandpass',400);break;
      case'ecroule':souffle(0.4,t,0.22,bru,600,'lowpass',90);break;
      case'turbo':n(160,0.4,t,'sawtooth',0.07,bru,900);break;
      case'clic':n(660,0.06,t,'triangle',0.16,bru,880);break;
      case'non':n(200,0.16,t,'square',0.07,bru,140);break;
      case'achat':[659,784,1047,1319].forEach((f,i)=>n(f,0.16,t+i*0.06,'square',0.06,bru));break;
      case'etoile':n(784*(1+(x||0)*0.19),0.4,t,'triangle',0.24,bru);n(1568*(1+(x||0)*0.19),0.3,t+0.03,'sine',0.12,bru);break;
      case'fini':[523,523,523,659,784,659,784,1047].forEach((f,i)=>{n(f,0.24,t+[0,.1,.2,.32,.44,.56,.66,.78][i],'square',0.07,bru);n(f/2,0.24,t+[0,.1,.2,.32,.44,.56,.66,.78][i],'triangle',0.15,bru);});break;
    }
  }
};
document.addEventListener('visibilitychange',()=>Son.applique());
window.Son=Son;
})();
