import {presentation,pathFor} from './film.js'
import {localRoom} from './local-room.js'
import {keyFor,readiness} from './controls.js'
import {countdown,shotAt,showLength} from './entrance.js'
import {advance} from './engine.mjs'
import {remoteFrame} from './motion.js'
let clockKey='',comboKey='',fpsTime=0,fpsCount=0,frameWork=0,meters=[]
let previous=null,arrived=0
import {names,moves,codes,combos,styles,game,step} from './engine.mjs'
import {draw,init,sample} from './display.js'
import Peer from 'peerjs'
const $=s=>document.querySelector(s),home=$('#home'),ui=$('#ui'),sel=$('#select'),modal=$('#modal'),nick=$('#nick')
let cfg={n:3,sec:60,sound:true,level:1,name:'INDRA'}
try{Object.assign(cfg,JSON.parse(localStorage.getItem('boxing1')||'{}'))}catch{}
const soundButton=$('.sound')
function soundLabel(){
 soundButton.setAttribute('aria-pressed',String(cfg.sound))
 $('.sound span').textContent=cfg.sound?'SUARA ON':'SUARA OFF'
}
soundLabel()
soundButton.onclick=()=>{cfg.sound=!cfg.sound;save();lobbySound()}
nick.value=cfg.name
function save(){cfg.name=nick.value.trim().toUpperCase()||'PLAYER';soundLabel();try{localStorage.setItem('boxing1',JSON.stringify(cfg))}catch{}}
const blank=()=>({at:-1,move:0,dodge:false,guard:false})
let mode,ids=[0,7],turn=0,g,active=false,paused=false,rendered=false,me=0,keys=blank(),other=blank(),aiTime=0,ac,peer,link,watch,session=0
function tone(freq,duration=.1,type='sine'){
 if(!cfg.sound||!ac)return
 const osc=ac.createOscillator(),vol=ac.createGain(),t=ac.currentTime
 osc.type=type;osc.frequency.value=freq;osc.frequency.exponentialRampToValueAtTime(freq*.65,t+duration)
 vol.gain.value=.15;vol.gain.exponentialRampToValueAtTime(.001,t+duration);osc.connect(vol);vol.connect(ac.destination);osc.start();osc.stop(t+duration)
}
const films=presentation(ui)
const music=new Audio(), clips={}
music.preload='metadata'
music.hidden=true
music.src='mix.m4a'
document.body.append(music)
let duckTimer,quiet=false
music.loop=true;music.volume=.32
function lobbySound(){
 music.volume=quiet?.045:!active?.34:shot>=0?.048:gate?.24:.165
 if(cfg.sound&&!document.hidden&&!(active&&paused)){
  if(music.paused)music.play().catch(()=>{})
 }
 else music.pause()
}
function unlock(){
 if(window.AudioContext&&!ac){
 ac=new AudioContext()
 for(const id of ['bell','ko','opening','crowd'])fetch(id+'.mp3').then(r=>r.arrayBuffer()).then(bytes=>ac.decodeAudioData(bytes)).then(buf=>clips[id]=buf).catch(()=>{})
 }
 if(ac?.state==='suspended')ac.resume()
 if(music.paused)lobbySound()
}
function cue(id){
 if(!cfg.sound||!ac)return
 clearTimeout(duckTimer);quiet=true;lobbySound()
 duckTimer=setTimeout(()=>{quiet=false;lobbySound()},id==='ko'?2100:1350)
 if(!clips[id]){new Audio(id+'.mp3').play().catch(()=>{});return}
 const src=ac.createBufferSource();src.buffer=clips[id];src.connect(ac.destination);src.start()
}
document.addEventListener('pointerdown',unlock,{capture:true,passive:true})
document.addEventListener('keydown',unlock,true)
document.addEventListener('visibilitychange',lobbySound)
let bellRound=0,koRound=0,shot=-1
let score,arena,pan
const house=$('#house')
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
function clearStage(){
 pan?.cancel();pan=null
 house.dataset.corner=-1
}
function stopShow(){
 score?.stop();arena?.stop();score=arena=null
}
function soundscape(){
 if(!cfg.sound||!ac||paused)return
 const elapsed=countdown-g.delay
 function play(id,offset,loop,volume){
 const src=ac.createBufferSource(),gain=ac.createGain()
 src.buffer=clips[id];src.loop=loop;gain.gain.value=volume
 src.connect(gain);gain.connect(ac.destination);src.start(0,offset)
 return {stop:()=>src.stop(),gain:gain.gain}
 }
 if(!arena&&clips.crowd)arena=play('crowd',0,true,shot<0?.084:.32)
 if(!score&&clips.opening&&shot>=0&&elapsed>=0&&elapsed<showLength)score=play('opening',elapsed,false,.73)
}
function intro(stage){
 if(stage===shot)return
 shot=stage
 films.stop();lobbySound()
 ui.classList.toggle('intro',stage>=0)
 ui.dataset.shot=stage
 films.stop();lobbySound()
 clearStage()
 house.dataset.corner=stage
 const solo=stage===0||stage===1
 if(!reduced&&(solo||stage===3)){
 const node=solo?house:$('#arena')
 const dir=stage===1?-1:1
 pan=node.animate(solo?[{transform:'scale(1.2) translateX('+dir*4+'%)'},{transform:'scale(1.4) translateX('+dir*-5+'%)'}]:[{transform:'scale(1)'},{transform:'scale(1.14)'}],{duration:solo?5000:3000,fill:'both',easing:'ease-in-out'})
 }
 const title=$('#cinema')
 title.innerHTML=stage<0?'':stage===3?'<small>BOXING LEGENDS　 /　 CHAMPIONSHIP SERIES</small>FIGHT NIGHT':stage===2?'<small>'+g.n+' RONDE　 /　'+g.sec+' DETIK</small>'+names[g.ids[0]]+' <em>VS</em> '+names[g.ids[1]]:'<small>'+(stage?'BLUE':'RED')+' CORNER　/　'+styles[g.ids[stage]%4].toUpperCase()+'</small>'+names[g.ids[stage]]+'<b></b>'
 if(stage>=0){
 title.animate([{opacity:0,transform:'translateY(35%)'}, {opacity:1,transform:'translateY(0)'}],{duration:380,easing:'ease-out'})
 if(!reduced)$('#lights').animate([{backgroundColor:'#fff7'},{backgroundColor:'transparent'}],270)
 tone(stage===2?73:94,.34,'triangle')
 }else{score?.stop();score=null}
 if(arena)arena.gain.setTargetAtTime(stage<0?.084:stage===2?.58:stage===1?.41:.30,ac.currentTime,.22)
}
$('#skip').onclick=()=>{if(!me&&g.delay>2)g.delay=2}

function pop(title,html,actions){
 modal.hidden=false;$('article').innerHTML='<h2>'+title+'</h2>'+html
 actions.forEach(([label,fn],i)=>{let el=document.createElement('button');el.textContent=label;if(!i)el.className='red';el.onclick=fn;$('article').append(el)})
}
function close(){
 const video=modal.querySelector('video')
 if(video){video.pause();video.removeAttribute('src');video.load();video.remove()}
 modal.hidden=true
}
function preview(side){
 const id=ids[0]
 close()
 pop(names[id],'<video class="replay" autoplay loop playsinline controls muted></video>',[[side?'Sudut merah':'Sudut biru',()=>preview(1-side)],['Kembali',close]])
 const video=$('.replay')
 video.muted=true;video.src=pathFor(id,side)
 video.onerror=()=>{if(video.isConnected)video.replaceWith('Video belum tersedia. Coba lagi.')}
 video.play().catch(()=>{})
}
let stopDiscovery,waitPeer
function disconnect(){session++;stopDiscovery?.();clearTimeout(waitPeer);clearTimeout(watch);link?.close();peer?.destroy();peer=link=null}
function menu(){films.dispose();clearStage();gate=null;stopShow();active=false;lobbySound();disconnect();close();ui.hidden=sel.hidden=true;home.hidden=false;me=0}
function options(play){
 pop('MATCH SETTINGS','<label>Jumlah ronde<input id=n type=number min=1 max=12 value='+cfg.n+'></label><label>Detik per ronde<input id=sec type=number min=10 max=600 value='+cfg.sec+'></label><small>1–12 ronde • 10–600 detik per ronde<br>Menang mayoritas ronde atau unggul saat selesai. Skor sama berarti seri.</small><label>Level AI<select id=l><option>Santai</option><option>Normal</option><option>Sulit</option></select></label><label>Suara<input id=s type=checkbox '+(cfg.sound?'checked':'')+'></label><small id=err></small>',[[play?'Mulai':'Simpan',()=>{
 for(let id of ['n','sec']){const x=$('#'+id);if(!x.value||!x.checkValidity()){$('#err').textContent='Masukkan bilangan bulat dalam batas di atas.';return}}
 Object.assign(cfg,{n:+$('#n').value,sec:+$('#sec').value,sound:$('#s').checked,level:$('#l').selectedIndex});save();close();lobbySound()
 if(play)start(game(ids,cfg.n,cfg.sec),0)
 }],['Kembali',close]])
 $('#l').selectedIndex=cfg.level
}
$('#settings').onclick=()=>options(false)
function face(id){return '<i class=face style="background-position:'+((583+132*(id%4))/1552*100)+'% '+((224+136*Math.floor(id/4))/821*100)+'%"></i>'}
function select(){lobbySound();
 close();home.hidden=ui.hidden=true;sel.hidden=false
 $('#title').innerHTML=mode==='view'?'FIGHTERS':turn?'PILIH <em>LAWAN</em>':'PILIH <em>PETINJU</em>'
 $('#grid').innerHTML=names.map((n,i)=>'<button title="'+n+'" class="'+(ids[turn]===i?'on':'')+'">'+face(i)+'</button>').join('')
 $('#grid').querySelectorAll('button').forEach((el,i)=>el.onclick=()=>{ids[turn]=i;select();tone(410)})
 $('#sides').innerHTML=ids.map((id,i)=>'<div class=side style="'+(i?'right':'left')+':3%">'+(i?'P2':'P1')+'<b>'+face(id)+'</b>'+names[id]+'<br><em>'+styles[id%4].toUpperCase()+'</em><small>'+combos[id].map(a=>moves[a]).join(' → ')+'</small></div>').join('')
 if(mode!=='ai')$('.side:last-child').innerHTML='<br><br>SKILL<br><em>'+['Heavy hands','Quick hands','Counter','Long reach'][ids[0]%4]+'</em><small>'+['Pukulan lebih kuat','Serangan lebih cepat','Bonus saat lawan menyerang','Jangkauan lebih jauh'][ids[0]%4]+'<br><br>Combo khas<br>'+combos[ids[0]].map(a=>codes[a]).join(' → ')+'</small>'
 $('#next').textContent=mode==='view'?'▶ Tonton intro':mode==='ai'?(turn?'Atur ronde':'Pilih lawan'):'Lanjut'
}
document.querySelectorAll('[data-mode]').forEach(el=>el.onclick=()=>{save();turn=0;mode=el.dataset.mode;select()})
$('#back').onclick=()=>{if(turn){turn=0;select()}else menu()}
$('#next').onclick=()=>{if(mode==='view')preview(0);else if(mode!=='ai')lobby();else if(!turn){turn=1;select()}else options(true)}
let gate=null
function releaseGuide(){
 if(!gate?.ready)return
 if(!me&&mode!=='ai')link.send({begin:true})
 gate=null;close();resetControls();$('#ring').style.transform=''
 last=fpsTime=performance.now();sample()
 intro(shotAt(g.delay))
}
function guide(){
 gate=readiness(mode==='ai')
 const touch=matchMedia('(pointer:coarse)').matches
 const combo=combos[g.ids[me]].map(i=>touch?moves[i]:codes[i]).join('　→　')
 const pairs=touch?[['◀ ▶','Geser analog'],['BLOCK','Tahan blok'],['DODGE','Hindari'],['JAB','Lurus depan'],['CROSS','Lurus belakang'],['HOOK','Melingkar'],['UPPER','Dari bawah']]:[['A / D',me?'Maju / Mundur':'Mundur / Maju'],['W','Jab'],['S','Tahan blok'],['Q','Cross'],['E','Hook'],['R','Uppercut'],['Shift','Hindari']]
 const cards=pairs.map(([key,label])=>'<div><kbd>'+key+'</kbd>'+label+'</div>').join('')
 pop('CARA MAIN','<small>'+names[g.ids[me]]+'　 /　 P'+(me+1)+'</small><div class="bindings">'+cards+'</div><small>COMBO KHAS　 <strong>'+combo+'</strong></small><p id="readyNote">Baca dulu. Waktu ronde belum berjalan.</p>',[['Saya siap',()=>{
 if(!gate||gate.local)return
 gate.confirm()
 if(mode!=='ai'){
 link.send({ready:true})
 $('article button').disabled=true
 $('#readyNote').textContent='Menunggu lawan siap…'
 }
 if(!me)releaseGuide()
 }],['Menu',menu]])
}
function start(state,idx){
 if(!rendered){init($('#ring'));rendered=true}
 close();sample();frameWork=0;fpsTime=performance.now();fpsCount=0;$('#fps').textContent='… FPS';previous=null;clockKey=comboKey=hudKey='';g=state;me=idx;active=true;paused=false;home.hidden=sel.hidden=true;ui.hidden=false;keys=blank();other=blank();aiTime=0;last=performance.now()
 $('#hud').innerHTML=g.ids.map((id,i)=>(i?'<div id=clock></div>':'')+'<div class=team><b>'+face(id)+'</b>'+names[id]+' <em id=w'+i+'></em><div class=bar><i class=trail></i><i id=h'+i+'></i></div><div class="bar st"><i id=s'+i+'></i></div></div>').join('')
 meters=g.f.map((_,i)=>({hp:$('#h'+i),st:$('#s'+i),score:$('#w'+i),health:-1,energy:-1,wins:-1}))
 $('#pause').textContent=mode==='ai'?'Ⅱ':'×'
 stopShow();films.load(g.ids);remote.length=0;resetControls();bellRound=koRound=0;shot=-2
 if(!idx)g.delay=countdown
 clearTimeout(watch)
 burst=force=0;tag=''
 $('#skip').hidden=!!idx
 intro(-1);guide()
}
function pause(){
 if(!active||paused||gate)return
 if(mode!=='ai'){menu();return}
 paused=true;films.stop();lobbySound();pan?.pause();stopShow();resetControls()
 pop('JEDA','<p>'+g.n+' ronde × '+g.sec+' detik</p><small>A/D atau ← → untuk bergerak • S untuk blok • Shift untuk menghindar<br>W Jab • Q Cross • E Hook • R Uppercut<br>HP memakai joystick dan tombol sentuh.</small>',[['Lanjut',()=>{close();paused=false;lobbySound();pan?.play();sample();fpsTime=performance.now();fpsCount=0;last=performance.now()}],['Ulang',()=>start(game(ids,g.n,g.sec),0)],['Menu',menu]])
}
$('#pause').onclick=pause
function end(){films.dispose();stopShow();active=false;lobbySound();disconnect()
 pop(g.w[0]===g.w[1]?'SERI':g.w[me]>g.w[1-me]?'KAMU MENANG':'KAMU KALAH','<p>'+names[g.ids[0]]+'　'+g.w.join(' – ')+'　'+names[g.ids[1]]+'</p><small>'+g.n+' ronde × '+g.sec+' detik</small>',[[mode==='ai'?'Tanding ulang':'Cari lawan',()=>mode==='ai'?start(game(ids,g.n,g.sec),0):lobby()],['Pilih petinju',()=>{turn=0;select()}],['Menu',menu]])}
function bot(dt){
 aiTime-=dt;if(aiTime>0)return
 const dist=g.f[1].x-g.f[0].x,l=cfg.level,r=Math.random()
 aiTime=(.41+Math.random()*.35)*[1.42,1,.64][l]
 other=blank()
 if(dist>2.14)other.move=-1
 else if(dist>1.86){if(r<.46)other.at=0;else other.move=-1}
 else if(r<.12)other.move=1
 else if(r<.23)other.guard=true
 else if(r<.3)other.dodge=true
 else other.at=Math.floor(Math.random()*4)
}
const remote=[];const pad=$('#pad'),down=new Set(),pending=[]
let finger=null,axis=0,dodgeTap=false
pad.innerHTML='<i></i>'
function resetControls(){
 keys=blank();pending.length=0;down.clear();finger=null;axis=0;dodgeTap=false
 pad.firstChild.style.transform='';pad.classList.remove('held')
 document.querySelectorAll('#keys button').forEach(b=>b.classList.remove('held'))
}
function steer(){
 keys.move=axis||Number(down.has('D')||down.has('ARROWRIGHT'))-Number(down.has('A')||down.has('ARROWLEFT'))
}
function press(k,v){
 k=keyFor(k)
 if(!active||paused||gate)return
 if(k==='ESCAPE'&&v){pause();return}
 if(v&&(g.delay>0||g.result))return
 if(v)down.add(k);else down.delete(k)
 if(codes.includes(k)&&v&&pending.length<3)pending.push(codes.indexOf(k))
 if(k==='SHIFT'&&v)dodgeTap=true
 if((k===' '||k==='SHIFT')&&v)pending.length=0
 keys.guard=down.has(' ');steer()
}
onkeydown=e=>{if(active&&!paused&&!gate&&!e.repeat){e.preventDefault();press(e.key.toUpperCase(),true)}}
onkeyup=e=>press(e.key.toUpperCase(),false)
window.addEventListener('blur',()=>{resetControls();if(mode==='ai')pause()})
;['BLOCK','DODGE',...moves].forEach((label,i)=>{
 const b=document.createElement('button'),k=[' ','SHIFT',...codes][i];b.textContent=label
 let owner=null
 b.onpointerdown=e=>{e.preventDefault();if(owner!==null)return;owner=e.pointerId;b.setPointerCapture(owner);b.classList.add('held');press(k,true)}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{if(owner===e.pointerId){owner=null;b.classList.remove('held');press(k,false)}}
 $('#keys').append(b)
})
pad.onpointerdown=e=>{if(finger!==null)return;e.preventDefault();finger=e.pointerId;pad.setPointerCapture(finger);pad.classList.add('held');pad.onpointermove(e)}
pad.onpointermove=e=>{
 if(finger!==e.pointerId)return
 const r=pad.getBoundingClientRect(),x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(.35*r.width)))
 axis=Math.sign(x)*Math.pow(Math.max(0,(Math.abs(x)-.085)/.915),.72)
 pad.firstChild.style.transform='translateX('+x*r.width*.31+'px)'
 steer()
}
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(finger===e.pointerId){finger=null;axis=0;steer();pad.classList.remove('held');pad.firstChild.style.transform=''}}
let hudKey='',last=0,net=0,burst=0,force=0,tag=''
function hit(i,sig,block,a=0){
 force=block?.14:sig?1.3:[.32,.7,.89,1][a];
 if(ac&&cfg.sound){const noise=ac.createBuffer(1,Math.floor(ac.sampleRate*.115),ac.sampleRate),samples=noise.getChannelData(0);let low=0;for(let j=0;j<samples.length;j++){low=low*.74+.26*(Math.random()*2-1);samples[j]=low*(.55+force)*Math.exp(-6*j/samples.length)}let src=ac.createBufferSource();src.buffer=noise;src.connect(ac.destination);src.start()}
 tone(block?105:66,.18,'triangle');burst=.16;tag=sig?'SIGNATURE!':block?'BLOCK':''
 if(!me&&link?.open)link.send({hit:[i,sig,block,a]})
}
function text(el,value){if(el.textContent!==value)el.textContent=value}
// Keep the authoritative clock and network alive if the host's tab is occluded.
let lastPaint=0
function frame(now){
 requestAnimationFrame(frame)
 lastPaint=performance.now()
 if(now>=last)tick(now,true)
}
function tick(now,paint){

 if(!active||paused||gate)return
 const stamp=performance.now()
 if(paint&&!fpsTime){fpsTime=now;fpsCount=0}
 else if(paint&&++fpsCount&&now-fpsTime>=1000){
  const renderStats=sample(false)
  $('#fps').textContent=Math.round(1000*renderStats.completed/(now-fpsTime))+' FPS'
  $('#fps').title=(renderStats.work/Math.max(1,renderStats.completed)).toFixed(1)+' ms render • P95 '+renderStats.p95.toFixed(1)+' ms • '+Math.round(1000*fpsCount/(now-fpsTime))+' Hz RAF • '+(renderStats.thread?'worker':'local')
  fpsTime=now;fpsCount=0;frameWork=0
 }
 if(now<last)return
 let dt=Math.min(1,(now-last)/1000);last=now
 if(g.delay>0||g.result){if(keys.guard||keys.move||down.size)resetControls();pending.length=0;remote.length=0;keys.at=-1;dodgeTap=false}
 if(keys.at<0&&pending.length)keys.at=pending.shift()
 keys.dodge=dodgeTap||down.has('SHIFT')
 if(!me){
 if(mode==='ai'){const inputs=[keys,other];advance(g,inputs,dt,hit,d=>{if(g.delay<=0)bot(d);else{other=blank();aiTime=.27}inputs[1]=other})}
 else {if(other.at<0&&remote.length)other.at=remote.shift();advance(g,[keys,other],dt,hit)}
 }
 if(!me&&g.delay<=0&&dt>=1/120)dodgeTap=false
 if(link?.open&&(now-net>33||g.done||me&&(keys.at>=0||dodgeTap))){
 if(me){link.send({input:keys});keys.at=-1;dodgeTap=false}else link.send({state:g})
 net=now
 }
 if(!paint)return
 const stage=shotAt(g.delay)
 intro(stage)
 soundscape()
 if(!g.result&&g.delay<=0&&bellRound!==g.round){bellRound=g.round;steer();cue('bell');arena?.gain.setTargetAtTime(.084,ac.currentTime,.16)}
 if(g.result.startsWith('KO')&&koRound!==g.round){koRound=g.round;cue('ko');arena?.gain.setTargetAtTime(.46,ac.currentTime,.1)}
 if(stage>=0){
  if(stage===3||stage===2||!films.sync(stage,g.delay))draw(g,now/1000)
  return
 }
 draw(me?remoteFrame(previous,g,(now-arrived)/1000):g,now/1000)
 burst-=dt;$('#ring').style.transform=burst>0?'translateX('+Math.sin(now*.12)*burst*burst*230*force+'px)':''
 let s=Math.ceil(g.t)
 const key=[s,g.round,g.w[0],g.w[1],g.f[me].chain.join('')].join('-')
 if(clockKey!==s+'-'+g.round)$('#clock').innerHTML=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+'<small>R '+g.round+' / '+g.n+'</small>'
 for(let i=0;i<2;i++){
 const b=g.f[i],v=meters[i],energy=Math.round(b.s)
 if(v.health!==b.h){v.hp.style.transform='scaleX('+b.h/100+')';v.hp.previousElementSibling.style.transform=v.hp.style.transform;v.health=b.h}
 if(v.energy!==energy){v.st.style.transform='scaleX('+energy/100+')';v.energy=energy}
 if(v.wins!==g.w[i]){text(v.score,(i===me?' • '+cfg.name.slice(0,7)+' ':' • ')+g.w[i]);v.wins=g.w[i]}
 }
 text($('#msg'),g.result||(g.delay>0?'ROUND '+g.round:g.sec-g.t<.52?'FIGHT!':burst>0?tag:''))
 let b=g.f[me],c=combos[b.id],len=[3,2,1].find(n=>b.chain.slice(-n).length===n&&b.chain.slice(-n).join()===c.slice(0,n).join())||0
 if(!me||Array.isArray(b.queue)){const buttons=$('#keys').children;if(buttons)for(let j=0;j<buttons.length;j++){const live=j===0?b.guard:j===1?b.dodge>0:b.a===j-2;buttons[j].classList.toggle('live',!!live);buttons[j].classList.toggle('queued',j>=2&&Array.isArray(b.queue)&&b.queue.includes(j-2))}}
 if(!hudKey||comboKey!==b.chain.join(''))$('footer').innerHTML='<span>'+c.map((a,j)=>j<len?'<em>'+moves[a]+'</em>':moves[a]).join(' → ')+'</span><small>A/D atau ← → Gerak　 •　 W Jab　Q Cross　E Hook　R Uppercut　 •　 Combo '+c.map(a=>codes[a]).join(' → ')+'　 •　 S Blok　 •　 Shift Hindar　 •　 Esc Jeda</small>'
 clockKey=s+'-'+g.round;comboKey=b.chain.join('');hudKey=key;frameWork+=performance.now()-stamp
 if(g.done){if(link&&!me){active=false;let tok=session;setTimeout(()=>{if(session===tok)end()},450)}else end()}
}
requestAnimationFrame(frame)
setInterval(()=>{
 const now=performance.now()
 if(!active||gate||paused||now-lastPaint<85||now-last<14)return
 // Some WebViews starve RAF even with the tab in front. Never queue worker draws.
 if(!document.hidden){tick(now,true);return}
 if(!link?.open)return
 tick(now,false)
 if(g.done&&active&&!me){active=false;const tok=session;setTimeout(()=>{if(session===tok)end()},300)}
},20)
function lobby(){lobbySound();
 pop(mode==='online'?'ONLINE 1V1':'PRIVATE ROOM','<p>'+cfg.n+' ronde × '+cfg.sec+' detik</p><small>Atur ronde lewat Settings di menu utama. Room mengikuti aturan host. Koneksi langsung WebRTC melalui PeerJS dapat memperlihatkan alamat IP ke lawan. Gunakan jaringan yang mengizinkan P2P.</small>'+(mode==='friend'?'<p><input id=code placeholder="Kode 6 digit" inputmode=numeric maxlength=6></p>':''),[...(mode==='friend'?[['Buat room',()=>connect(true)],['Gabung',()=>{if(/^\d{6}$/.test($('#code').value))connect(false,$('#code').value);else $('#code').placeholder='Isi 6 angka'}]]:[['Cari lawan',()=>connect(true)]]),['Menu',menu]])
}
function validId(x){return Number.isInteger(x)&&x>=0&&x<16}
function validState(x){
 return x&&[x.n,x.sec,x.round,x.delay,x.t,...(x.w||[])].every(Number.isFinite)&&x.ids?.length===2&&x.ids.every(validId)&&x.f?.length===2&&x.f.every(b=>validId(b.id)&&Array.isArray(b.chain)&&b.chain.length<=3&&b.chain.every(Number.isInteger)&&['x','h','s','p','a','dodge','walk','flash','power'].every(k=>Number.isFinite(b[k])))&&typeof x.result==='string'
}
function connect(host,code=String(100000+Math.floor(Math.random()*900000))){
 disconnect();g=null;let token=session,quick=mode==='online'
 let id='bl-iw26-v12-'+(quick?'quick-'+cfg.n+'-'+cfg.sec:'room-'+code)
 const waiting=t=>pop(t,'<p>'+(!quick?'ROOM '+code:'1V1 • '+cfg.n+' × '+cfg.sec+'s')+'</p><small>Pastikan kedua pemain membuka game ini. Tunggu hingga koneksi tersambung.</small>',[['Batal',menu]])
 waiting('Menghubungkan…')
 function fail(){if(session!==token)return;gate=null;films.dispose();clearStage();stopShow();active=false;lobbySound();disconnect();pop('Koneksi terputus','<small>Periksa kode, jaringan, dan akses PeerJS. Jika pencarian penuh, coba lagi atau gunakan room.</small>',[['Coba lagi',lobby],['Menu',menu]])}
 function timeout(ms){clearTimeout(watch);watch=setTimeout(fail,ms)}
 timeout(35000)
 let paired=false
 function startPeer(){
 if(token!==session||paired)return
 const p=peer=host?new Peer(id):new Peer()
 p.on('error',e=>{
 if(token!==session||paired)return
 if(quick&&host&&e.type==='unavailable-id')connect(false)
 else if(!link?.open)fail()
 })
 p.on('open',()=>{
 if(token!==session||paired)return
 if(host){waiting('Menunggu lawan');timeout(180000)}
 else wire(p.connect(id,{reliable:true}))
 })
 p.on('connection',c=>{if(!host||link||paired||token!==session)c.close();else wire(c)})
 }
 if(!quick&&window.BroadcastChannel&&window.crypto?.randomUUID){
 stopDiscovery=localRoom(id,host,c=>{
 if(token!==session||link){c.close();return}
 paired=true;clearTimeout(waitPeer);peer?.destroy();peer=null
 wire(c)
 })
 if(!host){waitPeer=setTimeout(startPeer,800);return}
 }
 startPeer()
 function wire(c){
 stopDiscovery?.();link=c;timeout(30000)
 c.on('error',fail);c.on('close',()=>{if(!g?.done)fail()})
 c.on('open',()=>{if(!host)c.send({pick:ids[0]})})
 c.on('data',m=>{
 if(token!==session)return
 try{
 if(gate)clearTimeout(watch);else timeout(25000)
 if(m.ready===true&&gate){
 gate.receive()
 if(!gate.local)$('#readyNote').textContent='Lawan sudah siap. Tekan Saya siap untuk mulai.'
 if(host)releaseGuide()
 return
 }
 if(!host&&m.begin===true&&gate?.local){gate.receive();releaseGuide();return}
 if(host){
 if(!active&&validId(m.pick)){start(game([ids[0],m.pick],cfg.n,cfg.sec),0);c.send({state:g})}
 const a=m.input
 if(active&&!gate&&a&&Number.isFinite(a.move)&&Math.abs(a.move)<=1&&[-1,0,1,2,3].includes(a.at)){
 if(a.at>=0&&g.delay<=0&&remote.length<3)remote.push(a.at)
 other={move:a.move,guard:!!a.guard,dodge:!!a.dodge,at:other.at}
 }
 }else if(validState(m.state)){
 if(!active)start(m.state,1);else {previous=g;arrived=performance.now();g=m.state}
 if(g.done){if(link&&!me){active=false;let tok=session;setTimeout(()=>{if(session===tok)end()},450)}else end()}
 }else if(active&&Array.isArray(m.hit))hit(...m.hit.slice(0,4))
 }catch{fail()}
 })
 }
}
