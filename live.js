'use strict';
(function(root){
function createSession({Peer,code,host,index,onState,onStatus,initial=null,now=Date.now,retryMs=1500}){
 let peer=null,link=null,clients=new Map(),state=initial,closed=false,retry=null,watch=null,last=0,offset=0,epoch=0,lastState=false;
 const status=(s)=>onStatus?.(s),send=(c,m)=>{if(c?.open)try{c.send(m)}catch{}};
 const packet=()=>({type:'state',state,at:now()});
 function publish(next){if(!host)return;state=next;for(const c of clients.values())send(c,packet())}
 function reconnect(){if(closed)return;clearTimeout(retry);retry=setTimeout(start,retryMs)}
 function start(){if(closed)return;clearTimeout(retry);const id=++epoch;try{peer?.destroy()}catch{}clients.clear();link=null;lastState=false;last=now();status('Подключение…');if(!Peer){status('Не удалось загрузить PeerJS. Проверьте интернет.');return}
 try{peer=host?new Peer(code,{host:'0.peerjs.com',port:443,path:'/',secure:true}):new Peer({host:'0.peerjs.com',port:443,path:'/',secure:true})}catch{status('Ошибка подключения');reconnect();return}
 const current=()=>!closed&&id===epoch;
 peer.on('open',()=>{if(!current())return;if(host){status('Комната онлайн');return}const c=link=peer.connect(code,{reliable:true,metadata:{index}});last=now();c.on('open',()=>{if(!current())return;last=now();send(c,{type:'hello',index});status('Подключено')});c.on('data',m=>{if(!current()||!m)return;last=now();if(m.type==='state'){if(!lastState)offset=m.at-now();lastState=true;status('Подключено');onState?.(m.state)}else if(m.type==='pong'){offset=m.at-(m.sent+now())/2}});c.on('close',()=>{if(current()){status('Связь потеряна');reconnect()}});c.on('error',()=>{if(current()){status('Ошибка связи');reconnect()}})});
 peer.on('connection',c=>{if(!host||!current()){c.close();return}let key;c.on('data',m=>{if(!current()||!m)return;if(m.type==='hello'&&Number.isInteger(m.index)&&m.index>=0&&m.index<15){key=m.index;const old=clients.get(key);clients.set(key,c);if(old&&old!==c)old.close();send(c,packet());status('Комната онлайн · '+clients.size+' подключено')}else if(m.type==='ping')send(c,{type:'pong',sent:m.sent,at:now()})});c.on('close',()=>{if(current()&&clients.get(key)===c){clients.delete(key);status('Комната онлайн · '+clients.size+' подключено')}})});
 peer.on('error',()=>{if(current()){status('Не удалось подключиться. Повторяем…');reconnect()}});peer.on('disconnected',()=>{if(current()){status('Связь с брокером потеряна');reconnect()}});
 }
 function resume(){if(closed)return;if(!peer||peer.destroyed||peer.disconnected||(!host&&(!link?.open||now()-last>12000)))start();else if(!host)send(link,{type:'ping',sent:now()})}
 watch=setInterval(()=>{if(!host&&link?.open){if(now()-last>15000)start();else send(link,{type:'ping',sent:now()})}else if(!host&&now()-last>20000&&peer)start()},5000);
 start();return {publish,reconnect:start,resume,now:()=>now()+offset,close(){closed=true;epoch++;clearTimeout(retry);clearInterval(watch);peer?.destroy()}}
}
root.PartyLiveCore={createSession};if(typeof document==='undefined')return;
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let session=null,room=null,isHost=false,listener=null,latest=null;
function status(s){let el=document.getElementById('liveStatus');if(!el){el=document.createElement('div');el.id='liveStatus';el.style.cssText='padding:8px;font-size:13px;text-align:center';document.querySelector('main')?.prepend(el)}el.textContent=s+' ';const b=document.createElement('button');b.textContent='Переподключиться';b.className='secondary';b.onclick=()=>session?.reconnect();el.append(b)}
function connect(l,host,index,fn){if(!l||!Number.isInteger(l.s)||(!host&&!Number.isInteger(index)))return false;listener=fn;if(session&&room===l.s&&host===isHost)return true;session?.close();room=l.s;isHost=host;latest=host?get('party:live:'+room,null):null;session=createSession({Peer:root.Peer,code:'partybox-'+room.toString(36),host,index,initial:latest,onStatus:status,onState:s=>{latest=s;listener?.(s)}});return true}
function publish(s){if(!session||!isHost)return;latest=s;set('party:live:'+room,s);session.publish(s)}
root.PartyLive={connect,publish,now:()=>session?.now()??Date.now(),close(){session?.close();session=null;room=null},get active(){return !!session},get latest(){return latest}};
addEventListener('pagehide',()=>{session?.close();session=null});addEventListener('pageshow',e=>{if(e.persisted)location.reload()});addEventListener('online',()=>session?.resume());document.addEventListener('visibilitychange',()=>{if(!document.hidden)session?.resume()});
})(globalThis);
