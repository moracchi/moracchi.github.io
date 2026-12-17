'use strict';
const defaults={music:85,sound:30,speed:100,offset:0,autoSync:true,level:0,song:0};
let records={},prefs={...defaults},boards={},persistent=true;
try{
  let saved=JSON.parse(localStorage.getItem('kenmusic2')||'{}');
  Object.assign(prefs,saved.prefs);records=saved.records||{};
  // Preserve the feel of existing manually calibrated games.
  if(saved.prefs?.autoSync===undefined&&prefs.offset!==0)prefs.autoSync=false;
}catch{persistent=false}
if(!songs[prefs.song])prefs.song=0;
if(!levels[prefs.level]||prefs.level>=(songs[prefs.song].charts?.length||3))prefs.level=0;
function save(){try{localStorage.setItem('kenmusic2',JSON.stringify({prefs,records}))}catch{persistent=false}}
function boardKey(id,l){return 'kenmusic.top10.'+songs[id].id+'.'+l}
function saveBoard(key,rows){
 boards[key]=rows;
 try{localStorage.setItem(key,JSON.stringify(rows))}catch{persistent=false}
}
function getBoard(id,l){
 const key=boardKey(id,l);
 if(boards[key])return boards[key];
 let rows=[];
 try{
   const stored=JSON.parse(localStorage.getItem(key)||'[]');
   if(Array.isArray(stored))rows=stored.filter(v=>Number.isInteger(v?.score)&&v.score>=0&&v.score<=1000000);
 }catch{persistent=false}
 // Older versions only recorded a personal best for the original track.
 if(id===0&&Number.isInteger(records[l])&&records[l]>0&&!rows.some(v=>v.score>=records[l])){
   rows.unshift({score:records[l],combo:null,date:null});saveBoard(key,rows.slice(0,10))
 }
 return boards[key]=rows.slice(0,10)
}
function rankAt(rows,index){return rows.findIndex(r=>r.score===rows[index].score)+1}
let latest=null,boardLevel=0,boardOrigin='home';
function renderBoard(){
 const songId=Number($('rankSong').value),rows=getBoard(songId,boardLevel);
 setLevels(document.querySelector('.boardLevels'),songs[songId],boardLevel);
 const body=$('scoreRows');body.replaceChildren();
 for(let i=0;i<rows.length;i++){
   const item=rows[i],rank=rankAt(rows,i),row=body.insertRow();
   row.dataset.rank=rank;
   const current=boardOrigin==='result'&&item===latest;
   if(current)row.className='here';
   const d=item.date?new Date(item.date):null;
   const date=d?(d.getMonth()+1)+'/'+d.getDate():'以前';
   for(const value of [rank+'位',pad(item.score),item.combo??'—',current?'今回':date])row.insertCell().textContent=value;
 }
 $('emptyBoard').hidden=rows.length>0;
 $('storageNote').textContent=persistent?'このブラウザの上位10件を表示。オートプレイは対象外です。':'このページを閉じると新しい記録は消えます。';
}
function showScores(){
 boardOrigin=state;boardLevel=prefs.level;$('rankSong').value=prefs.song;
 renderBoard();dialog('leaderboard')
}
function closePanel(){
 if(modal==='credits')dialog('picker');
 else if(modal==='leaderboard'&&boardOrigin==='result')dialog('result');
 else dialog(null)
}
$('showScores').onclick=$('afterScores').onclick=showScores;
$('boardBack').onclick=closePanel;
$('rankSong').onchange=()=>{boardLevel=songs[Number($('rankSong').value)].level;renderBoard()};
document.querySelectorAll('[data-board]').forEach((b,k)=>b.onclick=()=>{boardLevel=k;renderBoard()});
window.addEventListener('storage',e=>{
 if(!e.key||e.key.startsWith('kenmusic.top10.')){
   boards={};if(state==='home')refreshBest();if(modal==='leaderboard')renderBoard()
 }
});
const pad=n=>String(n).padStart(6,'0').replace(/\B(?=(\d{3})+(?!\d))/g,',');
function refreshBest(){
 const first=getBoard(prefs.song,prefs.level)[0];
 $('best').textContent=pad(first?.score||0);
 $('showScores').setAttribute('aria-label','ランキングを見る　'+song.title+'　'+levels[prefs.level]+'　'+(first?'1位 '+first.score+'点':'記録なし'))
}
function level(l){
 prefs.level=l;
 setLevels($('gameLevels'),song,l);
 refreshBest();save()
}
function selectSong(id,l){
 prefs.song=id;song=songs[id];
 $('songTitle').textContent=song.title;
 $('artist').textContent=song.artist;
 $('duration').textContent=formatTime(song.duration);
 $('choose').dataset.lv=song.level;
 $('choose').setAttribute('aria-label','曲を選ぶ　全'+songs.length+'曲　選択中　'+song.title+'　'+song.artist);
 level(l)
}
document.querySelectorAll('[data-level]').forEach((b,k)=>b.onclick=()=>level(k));
// A shared song link selects it once. Reloading then keeps the player's latest choice.
const launchUrl=new URL(location.href);
const linkedSong=songs.findIndex(s=>s.id===launchUrl.searchParams.get('song'));
if(linkedSong>=0){
 if(linkedSong!==prefs.song){
   prefs.song=linkedSong;
   prefs.level=songs[linkedSong].level;
 }
 launchUrl.searchParams.delete('song');
 try{history.replaceState(history.state,'',launchUrl.href)}catch{}
}
initPicker();selectSong(prefs.song,prefs.level);
document.querySelectorAll('.wave').forEach(el=>[4,9,16,8,20,29,14,22,10,5].forEach((h,k)=>{
 let b=document.createElement('b');b.style.height=h/20+'em';b.style.animationDelay=(-.6*k)+'s';el.append(b)
}));
const titles={picker:'曲を選ぶ',credits:'楽曲情報',prefs:'設定',tutorial:'遊び方',paused:'一時停止',result:'リザルト',leaderboard:'ランキング',error:'お知らせ'};
let modal=null,focusBack;
function dialog(id){
 if(id&&!modal)focusBack=document.activeElement;
 document.querySelector('.panel').classList.toggle('libraryPanel',id==='picker'||id==='credits');
 const closeable=id==='picker'||id==='credits'||id==='prefs'||id==='tutorial'||id==='leaderboard';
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
$('autoSync').onchange=()=>{prefs.autoSync=$('autoSync').checked;save()};
function refreshSettings(){
 $('autoSync').checked=prefs.autoSync;
 for(const k of ['sound','music','speed','offset']){
   $(k).value=prefs[k];
   $(k+'Val').textContent=k==='speed'?(prefs[k]/100).toFixed(2)+' 倍':k==='offset'?(prefs[k]>0?'+':'')+prefs[k]+' ms':prefs[k]+'%';
 }
}
for(const k of ['sound','music','speed','offset'])$(k).oninput=()=>{prefs[k]=Number($(k).value);refreshSettings();save()};
$('reset').onclick=()=>{prefs={...defaults,level:prefs.level,song:prefs.song};refreshSettings();save()};
$('settings').onclick=()=>{refreshSettings();dialog('prefs')};
$('how').onclick=()=>dialog('tutorial');
$('dismiss').onclick=$('gotit').onclick=closePanel;
$('shade').onclick=e=>{if(e.target===$('shade')&&!$('dismiss').hidden)closePanel()};
let ac,source,trackGain,audioBuffer,loadTask,loadedId;
let state='home',watch=false,chart=[],counts,combo,peak,cursor,points,units,travel,version=0;
let pausedAt=0,startClock=0,resumeClock=0,hold=false,finale=0;
const before=2.1,keys='dfjk';
// Sources are scheduled on the render clock. Read the playback position at
// the output device for both gameplay and input, including after a resume.
let lastOutput=-Infinity;
function playbackClock(nowMs=performance.now()){
 const renderTime=ac.currentTime;
 if(!prefs.autoSync)return renderTime;
 let estimate;
 if(typeof ac.getOutputTimestamp==='function'){
   try{
     const stamp=ac.getOutputTimestamp();
     const age=(nowMs-stamp.performanceTime)/1000;
     const sample=stamp.contextTime+age;
     if(stamp.contextTime>0&&stamp.performanceTime>0&&age>=-.5&&age<.15&&
        sample>=renderTime-.6&&sample<=renderTime+.012)estimate=Math.min(renderTime,sample);
   }catch{} // A suspended output device may not have a timestamp yet.
 }
 if(estimate===undefined){
   const reported=(ac.outputLatency||0)+(ac.baseLatency||0);
   estimate=renderTime-clamp(reported,0,.6)
 }
 // Ignore small backward jumps in the reported position.
 lastOutput=Math.min(renderTime,Math.max(lastOutput,estimate));
 return lastOutput
}
function tapClock(timeStamp){
 const nowMs=performance.now();
 if(timeStamp>1e12)timeStamp-=performance.timeOrigin;
 const queued=Number.isFinite(timeStamp)?clamp((nowMs-timeStamp)/1000,0,.10):0;
 return playbackClock(nowMs)-queued
}
function noteTime(outputTime){
 return outputTime-startClock-prefs.offset/1000
}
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
async function decode(track){
 let data;
 if(window.songData?.[track.id]){
    const str=atob(window.songData[track.id]);
    const b=new Uint8Array(str.length);for(let i=0;i<str.length;i++)b[i]=str.charCodeAt(i);data=b.buffer;
 }else{
   const response=await fetch('./'+track.file);
   if(!response.ok)throw new Error('audio '+response.status);
   data=await response.arrayBuffer();
 }
 if(track.packaged)data=await unpack(data);
 return ac.decodeAudioData(data)
}
function stopMusic(){
 if(source){source.onended=null;try{source.stop()}catch{}source.disconnect();source=null}
}
function startMusic(from,delay){
 stopMusic();trackGain.gain.value=prefs.music*.01;
 source=ac.createBufferSource();source.buffer=audioBuffer;
 source.connect(trackGain);
 lastOutput=-Infinity;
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
 travel=[1.88,1.58,1.36,1.19][prefs.level]*100/prefs.speed;
 $('scoreLabel').textContent=watch?'AUTO PLAY':'SCORE';
 $('playingTitle').textContent=song.title;
 $('difficulty').textContent=levels[prefs.level];
 $('points').textContent=pad(0);$('progress').style.transform='scaleX(0)';
 $('home').hidden=true;$('game').hidden=false;$('guide').hidden=true;
 $('pause').disabled=true;
 showCount('曲を準備中…',true);
 size();skyFrame(-before,true);renderStage(-before,[],0,travel,0,watch);
 try{
    const ready=unlock();
    if(loadedId!==song.id){
      loadedId=song.id;loadTask=null;audioBuffer=null;
    }
    loadTask=loadTask||decode(song);
    const [,buf]=await Promise.all([ready,loadTask]);
    if(version!==request)return;
    audioBuffer=buf;startMusic(-Math.max(before,travel+.05-chart[0].time),0);$('pause').disabled=false;
    if(document.hidden)pauseGame()
 }catch(e){if(request!==version)return;loadTask=null;state='error';showCount('');dialog('error')}
}
function pauseGame(){
 if(state!=='active')return;
 const now=playbackClock();
 pausedAt=hold&&now<resumeClock?pausedAt:now-startClock;
 state='paused';stopMusic();pointerLanes.clear();down.fill(0);
 $('status').textContent=song.title+'　'+(watch?'オートプレイ':levels[prefs.level]);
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
 const rows=getBoard(prefs.song,prefs.level),best=rows[0]?.score||0;
 latest=null;let rank=0;
 if(!watch){
   latest={score:points,combo:peak,date:Date.now()};
   const top=[latest,...rows].sort((a,b)=>b.score-a.score).slice(0,10);
   if(top.includes(latest))rank=rankAt(top,top.indexOf(latest));
   saveBoard(boardKey(prefs.song,prefs.level),top);
   if(prefs.song===0){records[prefs.level]=top[0].score;save()}
 }
 $('place').textContent=watch?'ランキングを見る':(rank?'今回 '+rank+'位　':'今回は圏外　')+'ランキングを見る';
 $('resultTitle').textContent=song.title+'　／　'+levels[prefs.level];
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
const windowSet=[[.090,.153,.226],[.068,.122,.184],[.052,.096,.150],[.045,.082,.125]];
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
 flash={grade:g,time:t,timing:!watch&&(g===1||g===2)?(t<n.time?'早い':'遅い'):''};
 while(cursor<chart.length&&chart[cursor].done)cursor++
}
function resolve(t){
 const lag=watch?0:windowSet[prefs.level][2];
 while(cursor<chart.length&&t>=chart[cursor].time+lag)mark(chart[cursor],watch?0:3,t);
}
function hit(lane,timeStamp){
 if(watch||state!=='active')return;
 const output=tapClock(timeStamp);
 if(hold&&output<resumeClock)return;
 hold=false;
 const t=noteTime(output);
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
 e.preventDefault();if(state!=='active'||watch||(hold&&playbackClock()<resumeClock))return;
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
 if(modal){if(e.key==='Escape'&&!$('dismiss').hidden)closePanel();return}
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
 const now=playbackClock();
 if(hold&&now>=resumeClock)hold=false;
 const pos=hold?pausedAt:now-startClock;
 const t=noteTime(hold?pausedAt+startClock:now);
 const duration=audioBuffer.duration;
 if(hold){showCount(String(clamp(Math.ceil((resumeClock-now)/.55),1,3)))}
 else if(pos<-2.14)showCount('');
 else if(pos<-.23)showCount(String(clamp(Math.ceil((-.23-pos)/.63),1,3)));
 else showCount('');
 $('guide').hidden=pos>-.25||hold;
 if(!$('guide').hidden)$('guide').textContent=watch?'オートプレイ':'光がリングに重なったらタップ！';
 if(!hold){
   // Allow queued touches to arrive before declaring a miss. The tap
   // itself still has to fall within the original scoring window.
   resolve(watch?t:t-.032);
   if(cursor===chart.length&&finale<3&&t>=chart[chart.length-1].time+.05+1.16*finale){
     celebration(t,true);finale++
   }
 }
 if(ms-prevSky>31){skyFrame(t,true);prevSky=ms}
 renderStage(t,chart,cursor,travel,combo,watch);
 $('progress').style.transform='scaleX('+clamp(pos/duration,0,1)+')';
 if(pos>=duration&&cursor===chart.length)finish()
}
requestAnimationFrame(frame);
