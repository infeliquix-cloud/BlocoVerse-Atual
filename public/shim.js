// Camada que dá ao jogo o "banco", as "salas" e o "usuário" usando o servidor próprio.
(()=>{const LS=localStorage;let uid=LS.getItem('bv_uid');if(!uid){uid=[...crypto.getRandomValues(new Uint8Array(8))].map(b=>b.toString(16).padStart(2,'0')).join('');LS.setItem('bv_uid',uid)}
const q=new URLSearchParams(location.search);if(q.get('owner')){LS.setItem('bv_owner',q.get('owner'));history.replaceState(null,'',location.pathname)}
let peer=null;const H={rooms:{},subs:{}};
const ready=new Promise(res=>{const es=new EventSource('/api/stream');es.onmessage=e=>{const m=JSON.parse(e.data);
if(m.t==='hello'){peer=m.peer;res()}
else if(m.t==='peers'){const r=H.rooms[m.room];if(r){r.peers=m.peers.map(p=>({peer:p.peer,presence:p.presence,isMe:p.peer===peer}));r.pc.forEach(f=>f({peers:r.peers.slice()}))}}
else if(m.t==='msg'){const r=H.rooms[m.room];if(r)(r.h[m.topic]||[]).forEach(f=>f({data:m.data,isMe:m.from===peer,peer:m.from}))}
else if(m.t==='snap')(H.subs[m.coll]||[]).forEach(f=>f({docs:m.docs.map(d=>({id:d.id,data:()=>d.data}))}))}});
const call=(op,b)=>ready.then(()=>fetch('/api/rpc',{method:'POST',headers:{'content-type':'application/json','x-uid':uid,'x-peer':peer,'x-owner':LS.getItem('bv_owner')||''},body:JSON.stringify(Object.assign({op},b))}).then(r=>r.json())).then(r=>{if(r.err){const e=new Error(r.err);e.code=r.err;throw e}return r});
const mkRoom=name=>{const r=H.rooms[name]={peers:[],pc:[],h:{}};return{onPeers(f){r.pc.push(f);f({peers:r.peers.slice()});return()=>{}},on(t,f){(r.h[t]=r.h[t]||[]).push(f);return()=>{}},emit:(t,d)=>call('emit',{room:name,topic:t,data:d}),presence:d=>call('presence',{room:name,data:d}),join:async n=>{const x=mkRoom(n);await call('join',{room:n});return x},leave:()=>{delete H.rooms[name];return call('leave',{room:name})}}};
const db={collection:n=>({onSnapshot(f){(H.subs[n]=H.subs[n]||[]).push(f);call('sub',{coll:n}).catch(()=>{});return()=>{}}}),doc:p=>({get:()=>call('get',{path:p}).then(r=>({exists:r.exists,data:()=>r.data})),set:d=>call('set',{path:p,data:d}),delete:()=>call('del',{path:p}),acquire:o=>call('acquire',{path:p,holder:o.holder,ttl:o.ttlMs})})};
window.claude={use:async n=>{await ready;return n==='room'?mkRoom(''):n==='db'?db:n==='user'?{id:async()=>uid,isOwner:async()=>(await call('owner',{})).owner}:null}};
window.__adopt=async(name,ph)=>{const r=await call('adopt',{name,ph});if(r.uid){uid=r.uid;LS.setItem('bv_uid',uid);return true}return false};
})();
