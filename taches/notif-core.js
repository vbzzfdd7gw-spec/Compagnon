// Mes Tâches : logique des rappels de deadline, partagée entre la page et le service worker
(function(g){
  const pad=n=>String(n).padStart(2,'0');
  const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d);};
  let dbp=null;
  const db=()=>dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open('mes-taches',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}));
  const get=async k=>{const d=await db();return new Promise(res=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(undefined);});};
  const set=async(k,v)=>{const d=await db();return new Promise(res=>{const tx=d.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=tx.onerror=()=>res();});};
  const DEF={on:false,lead:1,time:'09:00',late:true};
  // Tâches à rappeler maintenant
  function pending(tasks,s,now){
    const [h,m]=(s.time||'09:00').split(':').map(Number);
    if(now.getHours()*60+now.getMinutes()<h*60+m)return [];
    const today=parse(iso(now));
    return tasks.filter(t=>!t.done&&t.due).map(t=>({t,d:Math.round((parse(t.due)-today)/864e5)}))
      .filter(x=>x.d>=0?x.d<=s.lead:s.late);
  }
  function message(t,d){
    const title=d<0?`⚠️ En retard de ${-d} j`:d===0?"⏰ Deadline aujourd'hui":d===1?'⏰ Deadline demain':`⏰ Deadline dans ${d} jours`;
    const part=t.list==='perso'?'🏡 Perso':'💼 Travail';
    return {title:`${title} · ${t.title}`,body:`${part}${t.desc?' — '+t.desc:''}`};
  }
  // show(title, options) affiche une notification ; renvoie le nombre envoyé
  async function run(show,force){
    const s={...DEF,...(await get('settings')||{})};
    if(!s.on&&!force)return 0;
    const tasks=await get('tasks')||[];
    const now=new Date(),day=iso(now);
    const sent=(await get('sent'))||{};
    for(const k in sent)if(sent[k]!==day)delete sent[k];
    const list=pending(tasks,s,now).filter(x=>!sent[x.t.id+'|'+x.t.due]);
    for(const {t,d} of list){
      const msg=message(t,d);
      try{await show(msg.title,{body:msg.body,tag:'td-'+t.id,icon:'icon-192.png',badge:'icon-192.png',data:{url:'./'}});sent[t.id+'|'+t.due]=day;}catch(e){}
    }
    await set('sent',sent);
    return list.length;
  }
  g.NC={get,set,run,pending,message,DEF};
})(self);
