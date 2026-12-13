'use strict';
const defaults={music:85,sound:30,speed:100,offset:0,level:0};
let records={},prefs={...defaults};
try{
  let saved=JSON.parse(localStorage.getItem('kenmusic2')||'{}');
  Object.assign(prefs,saved.prefs);records=saved.records||{};
}catch{}
function save(){try{localStorage.setItem('kenmusic2',JSON.stringify({prefs,records}))}catch{}}
const pad=n=>String(n).padStart(6,'0').replace(/\B(?=(\d{3})+(?!\d))/g,',');
function level(l){
 prefs.level=l;
 document.querySelectorAll('[data-level]').forEach((b,k)=>b.setAttribute('aria-pressed',l===k));
 $('best').textContent=pad(records[l]||0);save()
}
document.querySelectorAll('[data-level]').forEach((b,k)=>b.onclick=()=>level(k));
level(prefs.level);
document.querySelectorAll('.wave').forEach(el=>[4,9,16,8,20,29,14,22,10,5].forEach((h,k)=>{
 let b=document.createElement('b');b.style.height=h/20+'em';b.style.animationDelay=(-.6*k)+'s';el.append(b)
}));
const titles={prefs:'設定',tutorial:'遊び方',paused:'一時停止',result:'リザルト',error:'お知らせ'};
let modal=null,focusBack;
function dialog(id){
 if(id&&!modal)focusBack=document.activeElement;
 const closeable=id==='prefs'||id==='tutorial';
 $('shade').hidden=!id;
 $('dismiss').hidden=!closeable;
 if(id){
   for(const k of Object.keys(titles))$(k).hidden=k!==id;
   $('dlgTitle').textContent=titles[id];
   document.querySelector('.panel').scrollTop=0;
   $('home').inert=true;$('game').inert=true;
   if(closeable)$('dismiss').focus({preventScroll:true});
   else $(id).querySelector('button').focus({preventScroll:true});
 }else{
   $('home').inert=false;$('game').inert=false;
   focusBack?.focus({preventScroll:true})
 }
 modal=id
}
function refreshSettings(){
 for(const k of ['sound','music','speed','offset']){
   $(k).value=prefs[k];
   $(k+'Val').textContent=k==='speed'?(prefs[k]/100).toFixed(2)+' 倍':k==='offset'?(prefs[k]>0?'+':'')+prefs[k]+' ms':prefs[k]+'%';
 }
}
for(const k of ['sound','music','speed','offset'])$(k).oninput=()=>{prefs[k]=Number($(k).value);refreshSettings();save()};
$('reset').onclick=()=>{prefs={...defaults,level:prefs.level};refreshSettings();save()};
$('settings').onclick=()=>{refreshSettings();dialog('prefs')};
$('how').onclick=()=>dialog('tutorial');
$('dismiss').onclick=$('gotit').onclick=()=>dialog(null);
$('shade').onclick=e=>{if(e.target===$('shade')&&!$('dismiss').hidden)dialog(null)};
let ac,source,trackGain,audioBuffer,loadTask;
let state='home',watch=false,chart=[],counts,combo,peak,cursor,points,units,travel,version=0;
let pausedAt=0,startClock=0,resumeClock=0,hold=false,finale=0;
const before=2.1,keys='dfjk';
function unlock(){
 if(!ac||ac.state==='closed'){
   ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
   trackGain=ac.createGain();trackGain.connect(ac.destination);
   ac.onstatechange=()=>{if((ac.state==='suspended'||ac.state==='interrupted')&&state==='active')pauseGame()};
 }
 const ready=ac.resume();
 const silent=ac.createBufferSource();silent.buffer=ac.createBuffer(1,1,ac.sampleRate);silent.connect(ac.destination);silent.start();
 return ready
}
async function decode(){
 let data;
 if(window.songBase64){
    const str=atob(window.songBase64);
    const b=new Uint8Array(str.length);for(let i=0;i<str.length;i++)b[i]=str.charCodeAt(i);data=b.buffer;
 }else{
   const response=await fetch('./music.mp3');
   if(!response.ok)throw new Error('audio '+response.status);
   data=await response.arrayBuffer();
 }
 return ac.decodeAudioData(data)
}
function stopMusic(){
 if(source){source.onended=null;try{source.stop()}catch{}source.disconnect();source=null}
}
function startMusic(from,delay){
 stopMusic();trackGain.gain.value=prefs.music*.01;
 source=ac.createBufferSource();source.buffer=audioBuffer;
 source.connect(trackGain);
 resumeClock=ac.currentTime+delay+.025;startClock=resumeClock-from;
 hold=delay>0;
 source.start(resumeClock+Math.max(0,-from),Math.max(0,from));
 state='active';
}
function chime(lane,grade){
 if(!prefs.sound||watch||grade>2)return;
 const t=ac.currentTime,osc=ac.createOscillator(),g=ac.createGain();
 const freq=[784,988,1175,1568][lane];
 osc.frequency.setValueAtTime(freq*1.46,t);
 osc.frequency.exponentialRampToValueAtTime(freq,t+.026);
 g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.21*prefs.sound/100,t+.004);
 g.gain.exponentialRampToValueAtTime(.0001,t+.115);osc.connect(g);g.connect(ac.destination);
 osc.start(t);osc.stop(t+.13);
}
function showCount(txt,small=false){
 const el=$('count');el.hidden=!txt;
 if(el.textContent!==txt)el.textContent=txt;
 el.classList.toggle('small',small)
}
async function begin(auto){
 const request=++version;
 stopMusic();dialog(null);cleanEffects();
 state='loading';watch=auto;points=units=cursor=peak=combo=finale=0;counts=[0,0,0,0];
 chart=buildChart(prefs.level);
 travel=[1.88,1.58,1.36][prefs.level]*100/prefs.speed;
 $('scoreLabel').textContent=watch?'AUTO PLAY':'SCORE';
 $('difficulty').textContent=levels[prefs.level];
 $('points').textContent=pad(0);$('progress').style.transform='scaleX(0)';
 $('home').hidden=true;$('game').hidden=false;$('guide').hidden=true;
 $('pause').disabled=true;
 showCount('曲を準備中…',true);
 size();skyFrame(-before,true);renderStage(-before,[],0,travel,0,watch);
 try{
    const ready=unlock();loadTask=loadTask||decode();
    const [,buf]=await Promise.all([ready,loadTask]);
    if(version!==request)return;
    audioBuffer=buf;startMusic(-before,0);$('pause').disabled=false;
    if(document.hidden)pauseGame()
 }catch(e){if(request!==version)return;loadTask=null;state='error';showCount('');dialog('error')}
}
function pauseGame(){
 if(state!=='active')return;
 pausedAt=hold&&ac.currentTime<resumeClock?pausedAt:ac.currentTime-startClock;
 state='paused';stopMusic();pointerLanes.clear();down.fill(0);
 $('status').textContent='ぶりぶりマッチョ２　'+(watch?'オートプレイ':levels[prefs.level]);
 dialog('paused');
}
async function resumeGame(){
 if(state!=='paused')return;
 const request=++version;
 try{
   state='loading';await unlock();if(request!==version)return;
   dialog(null);startMusic(pausedAt,pausedAt<-.8?0:1.65);
   if(document.hidden)pauseGame()
 }catch{state='error';dialog('error')}
}
function goHome(){
 version++;stopMusic();state='home';pointerLanes.clear();cleanEffects();
 $('game').hidden=true;$('home').hidden=false;dialog(null);level(prefs.level);size();
}
function finish(){
 state='result';stopMusic();pointerLanes.clear();down.fill(0);
 const best=records[prefs.level]||0;
 if(!watch&&points>best){records[prefs.level]=points;save()}
 $('resultTitle').textContent='ぶりぶりマッチョ２　／　'+levels[prefs.level];
 $('rank').textContent=watch?'♪':points>=950000?'S':points>=850000?'A':points>=700000?'B':points>=500000?'C':'D';
 $('total').textContent=pad(points);
 $('badge').textContent=watch?'オートプレイ・記録対象外':[counts[0]===chart.length?'ALL PERFECT':!counts[3]?'FULL COMBO':'',points>best?'ベストスコア更新！':''].filter(Boolean).join('　');
 document.querySelectorAll('.stats span').forEach((el,i)=>el.textContent=[...counts,peak][i]);dialog('result')
}
$('play').onclick=()=>begin(false);$('watch').onclick=()=>begin(true);
$('pause').onclick=pauseGame;$('resume').onclick=resumeGame;
$('restart').onclick=$('replay').onclick=()=>begin(watch);
document.querySelectorAll('.homeButton').forEach(b=>b.onclick=goHome);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame()});
window.addEventListener('pagehide',pauseGame);
window.addEventListener('blur',()=>{down.fill(0);pointerLanes.clear();pauseGame()});
const windowSet=[[.090,.153,.226],[.068,.122,.184],[.052,.096,.150]];
function mark(n,g,t){
 n.done=true;counts[g]++;
 if(g!==3){
   combo++;peak=Math.max(peak,combo);streak=t;
   if(t-n.time<.3){
     burst(n.lane,t,g);chime(n.lane,g);
     if(combo%25===0)celebration(t,false);
   }
   units+=[100,76,42][g];
   points=Math.round(1000000*units/(100*chart.length));
   $('points').textContent=pad(points);
 }else combo=0;
 flash={grade:g,time:t};
 while(cursor<chart.length&&chart[cursor].done)cursor++
}
function resolve(t){
 const lag=watch?0:windowSet[prefs.level][2];
 while(cursor<chart.length&&t>=chart[cursor].time+lag)mark(chart[cursor],watch?0:3,t);
}
function hit(lane,timeStamp){
 if(watch||state!=='active'||hold)return;
 // Use the event timestamp to compensate for queued input on busy touch screens.
 const delay=clamp((performance.now()-timeStamp)/1000,0,.06);
 const t=ac.currentTime-startClock-prefs.offset/1000-delay;
 const [perfect,great,good]=windowSet[prefs.level];
 resolve(t);
 let nearest,dist=good;
 for(let j=cursor;j<chart.length&&chart[j].time<=t+good;j++){
    const n=chart[j],diff=Math.abs(n.time-t);
    if(!n.done&&n.lane===lane&&diff<=dist){nearest=n;dist=diff}
 }
 if(nearest)mark(nearest,dist<=perfect?0:dist<=great?1:2,t);
 else keyTimes[lane]=t-.17;
}
const pointerLanes=new Map();
$('stage').addEventListener('pointerdown',e=>{
 e.preventDefault();if(state!=='active'||watch||hold)return;
 const f=clamp((e.clientY-topY)/fieldHeight,0,1);
 const lane=clamp(Math.floor((e.clientX-W/2)/(laneWidth*(.68+.32*f))+2),0,3);
 if(Math.abs(e.clientX-W/2)>laneWidth*2.3)return;
 pointerLanes.set(e.pointerId,lane);down[lane]++;
 hit(lane,e.timeStamp)
});
function release(e){
 if(pointerLanes.has(e.pointerId)){
   const lane=pointerLanes.get(e.pointerId);down[lane]=Math.max(0,down[lane]-1);pointerLanes.delete(e.pointerId)
 }
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
$('stage').oncontextmenu=e=>e.preventDefault();
window.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if((e.code==='Space'||e.key==='Escape')&&(state==='paused'||state==='active')){
   e.preventDefault();state==='active'?pauseGame():resumeGame();return
 }
 if(modal){if(e.key==='Escape'&&!$('dismiss').hidden)dialog(null);return}
 if(state==='active'&&!watch&&keys.includes(e.key.toLowerCase())){
   const k=keys.indexOf(e.key.toLowerCase());down[k]=1;hit(k,e.timeStamp)
 }
});
window.addEventListener('keyup',e=>{const k=keys.indexOf(e.key.toLowerCase());if(k!==-1)down[k]=0});
let prevSky=-100,prevWidth=0;
function frame(ms){
 requestAnimationFrame(frame);
 if(state==='home'){
    if(ms-prevSky>(less?800:32)||prevWidth!==W){skyFrame(ms/1000,false);prevSky=ms;prevWidth=W}
    return
 }
 if(state!=='active')return;
 const now=ac.currentTime;
 if(hold&&now>=resumeClock)hold=false;
 const pos=hold?pausedAt:now-startClock;
 const t=pos-prefs.offset/1000;
 if(hold){showCount(String(clamp(Math.ceil((resumeClock-now)/.55),1,3)))}
 else if(pos<-.23)showCount(String(clamp(Math.ceil((-.23-pos)/.63),1,3)));
 else showCount('');
 $('guide').hidden=pos>-.25||hold;
 if(!$('guide').hidden)$('guide').textContent=watch?'オートプレイ':'光がリングに重なったらタップ！';
 if(!hold){
   resolve(t);
   if(cursor===chart.length&&finale<3&&t>=205.28+1.16*finale){
     celebration(t,true);finale++
   }
 }
 if(ms-prevSky>31){skyFrame(t,true);prevSky=ms}
 renderStage(t,chart,cursor,travel,combo,watch);
 $('progress').style.transform='scaleX('+clamp(pos/audioBuffer.duration,0,1)+')';
 if(pos>=audioBuffer.duration)finish()
}
requestAnimationFrame(frame);

