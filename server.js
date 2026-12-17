// BlocoVerse - servidor sem dependências (só Node). Multiplayer, contas, amigos e chat.
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000,OWNER=process.env.OWNER_KEY||'',DATA=process.env.DATA_FILE||path.join(__dirname,'data.json');
let docs={},accn={};try{const j=JSON.parse(fs.readFileSync(DATA,'utf8'));docs=j.docs||{};accn=j.accn||{}}catch(e){}
let dirty=0;setInterval(()=>{if(dirty){dirty=0;fs.writeFile(DATA,JSON.stringify({docs,accn}),()=>{})}},3000);
const clients=new Map(),rooms=new Map(),locks={},tries={};setInterval(()=>{for(const k in tries)delete tries[k]},6e4);
const nz=s=>String(s||'').replace(/\s/g,'').toLowerCase();
const send=(c,o)=>{try{c.res.write('data: '+JSON.stringify(o)+'\n\n')}catch(e){}};
const room=n=>{if(!rooms.has(n))rooms.set(n,new Map());return rooms.get(n)};
const bpeers=n=>{const r=room(n),arr=[...r].map(([id,p])=>({peer:id,presence:p}));r.forEach((_,id)=>{const c=clients.get(id);c&&send(c,{t:'peers',room:n,peers:arr})});if(!r.size)rooms.delete(n)};
const snapTo=(c,coll)=>send(c,{t:'snap',coll,docs:Object.keys(docs).filter(k=>k.startsWith(coll+'/')&&k.split('/').length===2).map(k=>({id:k.split('/')[1],data:docs[k]}))});
const touch=p=>{dirty=1;const coll=p.split('/')[0];clients.forEach(c=>{if(c.subs.has(coll))snapTo(c,coll)})};
const chk=(uid,p,w,owner)=>{if(typeof p!=='string'||!p.split('/').every(s=>/^[A-Za-z0-9_.~:@+-]{1,200}$/.test(s))||p.split('/').length<2)throw'bad_path';const[a,b]=p.split('/');
 if(a==='accn')throw'forbidden';if(a==='acct'&&b!==uid)throw'forbidden';if(a==='players'&&w&&b!==uid)throw'forbidden';if((a==='mod'||a==='codes'||a==='config'||a==='powers')&&w&&!(OWNER&&owner===OWNER))throw'forbidden'};
function rpc(c,uid,owner,b){switch(b.op){
case'join':{if(typeof b.room!=='string'||b.room.length>60)throw'bad';const r=room(b.room);if(!r.has(c.id))r.set(c.id,{});c.rooms.add(b.room);bpeers(b.room);return{}}
case'leave':{room(b.room).delete(c.id);c.rooms.delete(b.room);bpeers(b.room);return{}}
case'presence':{if(!c.rooms.has(b.room))throw'not_joined';const d=b.data&&typeof b.data==='object'?b.data:{};if(JSON.stringify(d).length>1500)throw'too_big';const r=room(b.room);r.set(c.id,Object.assign({},r.get(c.id),d));bpeers(b.room);return{}}
case'emit':{if(!c.rooms.has(b.room))throw'not_joined';if(!/^[a-z][a-z0-9_.-]{0,47}$/.test(b.topic)||JSON.stringify(b.data||{}).length>2000)throw'bad';room(b.room).forEach((_,id)=>{const x=clients.get(id);x&&send(x,{t:'msg',room:b.room,topic:b.topic,data:b.data,from:c.id})});return{}}
case'sub':{if(!['players','reqs','friends','mod','names','codes','config','powers'].includes(b.coll))throw'forbidden';c.subs.add(b.coll);snapTo(c,b.coll);return{}}
case'get':{chk(uid,b.path,0,owner);return{exists:docs[b.path]!==undefined,data:docs[b.path]}}
case'set':{chk(uid,b.path,1,owner);if(!b.data||typeof b.data!=='object'||JSON.stringify(b.data).length>3e5)throw'bad';docs[b.path]=b.data;if(b.path.startsWith('acct/')&&b.data.name&&b.data.ph)accn[nz(b.data.name)]={uid:b.path.slice(5),ph:b.data.ph};touch(b.path);return{}}
case'del':{chk(uid,b.path,1,owner);delete docs[b.path];if(b.path.startsWith('acct/'))for(const k in accn)if(accn[k].uid===b.path.slice(5))delete accn[k];touch(b.path);return{}}
case'acquire':{chk(uid,b.path,1,owner);const L=locks[b.path];if(L&&L.exp>Date.now()&&L.holder!==b.holder)return{acquired:false};locks[b.path]={holder:b.holder,exp:Date.now()+Math.min(+b.ttl||4000,3e4)};return{acquired:true}}
case'owner':return{owner:!!OWNER&&owner===OWNER};
case'adopt':{const k=nz(b.name);if((tries[k]=(tries[k]||0)+1)>8)throw'rate';const a=accn[k];return a&&a.ph===b.ph?{uid:a.uid}:{}}
default:throw'unknown_op'}}
const MIME={'.html':'text/html;charset=utf-8','.js':'text/javascript','.png':'image/png','.css':'text/css'};
http.createServer((req,res)=>{const u=new URL(req.url,'http://x');
if(u.pathname==='/api/stream'){const c={id:crypto.randomBytes(6).toString('hex'),res,subs:new Set(),rooms:new Set()};res.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache','connection':'keep-alive','x-accel-buffering':'no'});clients.set(c.id,c);send(c,{t:'hello',peer:c.id});room('').set(c.id,{});c.rooms.add('');bpeers('');
 const ka=setInterval(()=>res.write(':\n\n'),20000);req.on('close',()=>{clearInterval(ka);clients.delete(c.id);c.rooms.forEach(n=>{room(n).delete(c.id);bpeers(n)})});return}
if(u.pathname==='/api/rpc'&&req.method==='POST'){let s='';req.on('data',d=>{s+=d;if(s.length>4e5)req.destroy()});req.on('end',()=>{let out;try{const c=clients.get(req.headers['x-peer']),uid=String(req.headers['x-uid']||'');if(!c||!/^[A-Za-z0-9_-]{6,64}$/.test(uid))throw'no_session';out=rpc(c,uid,req.headers['x-owner'],JSON.parse(s))}catch(e){out={err:typeof e==='string'?e:'error'}}res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(out))});return}
let f=path.join(__dirname,'public',u.pathname==='/'?'index.html':decodeURIComponent(u.pathname));if(!f.startsWith(path.join(__dirname,'public'))){res.writeHead(403);return res.end()}
fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);return res.end('404')}res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});res.end(d)})
}).listen(PORT,()=>console.log('BlocoVerse na porta '+PORT));
