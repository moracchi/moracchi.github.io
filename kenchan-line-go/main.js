"use strict";
const $=s=>document.getElementById(s);
const icons={
 play:'<path fill="currentColor" stroke="none" d="M5 3q0-2 2-1l15 9q1.5 1 0 2L7 22q-2 1-2-1z"/>',
 cup:'<path d="M6 4H2v3q0 5 6 5M18 4h4v3q0 5-6 5M6 3h12v4q0 8-6 8T6 7ZM12 15v4m-5 2h10M9 19h6"/><path d="m12 5 1 2 2 .3-1.5 1.6.4 2-1.9-1-1.9 1 .4-2L9 7.3l2-.3Z" fill="white" stroke="none"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9c0-4 6-4 6-.2 0 2.5-3 2-3 5m0 3v.1"/>',
 home:'<path d="M2 11 12 3l10 8m-17-1v11h5v-7h4v7h5V10"/>',
 cap:'<path d="M4 13 1 8 12 3l11 5-3 5v3q-8 8-16 0zm0 1h16M12 8v2m-1-1h2"/>',
 sound:'<path d="M2 9h5l5-5v16l-5-5H2z" fill="currentColor"/><path d="M16 8q3 4 0 8m3-11q6 7 0 14"/>',
 mute:'<path d="M2 9h5l5-5v16l-5-5H2z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
 horn:'<path d="M2 9h6l9-5v16l-9-5H2zm3 6 2 5h3l-2-5m13-7q3 4 0 8"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 clock:'<circle cx="12" cy="13" r="8"/><path d="M10 2h4m-2 3V2m0 7v4l3 1m3-7 2-2"/>',
 speed:'<path d="M3 18a10 10 0 1 1 18 0H3zm9-4 5-6M6 12h.01M9 8h.01"/>',
 cam:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
 brake:'<circle cx="12" cy="12" r="9"/><path d="M9 9h6v6H9z" fill="currentColor"/>',
 fast:'<path d="m4 5 7 7-7 7m9-14 7 7-7 7" stroke-width="3"/>',
 star:'<path fill="currentColor" d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',
 x:'<path d="m6 6 12 12M6 18 18 6"/>'
};
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[n]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
const fmt=n=>Math.round(n).toLocaleString('ja-JP');
const storage='kenchanGO2026-v1';
let data={},localOnly=false;
try{data=JSON.parse(localStorage.getItem(storage))||{}}catch{localOnly=true}
let muted=!!data.muted,run=null,screenId='home',dialogType='',last=0,runId,currentPlayer='けんちゃん',selected=0,lastEvent='',timer,holder=null;
$('name').value=String(data.player||'けんちゃん').slice(0,10);
function save(){
 try{localStorage.setItem(storage,JSON.stringify(data));localOnly=false}catch{localOnly=true}
}
function syncSound(){
 $('sound').innerHTML=icon(muted?'mute':'sound');
 $('sound').setAttribute('aria-label',muted?'音を出す':'音を消す')
}
function toggleSound(){
 muted=!muted;data.muted=muted;syncSound();fx.mute();if(!muted)fx.click();save();
 if($('audioToggle'))$('audioToggle').innerHTML=icon(muted?'mute':'sound')+(muted?'音を出す':'音を消す')
}
syncSound();$('sound').onclick=toggleSound;
document.addEventListener('pointerdown',()=>fx.start(),{capture:true});
document.addEventListener('contextmenu',e=>{if(e.target!==$('name'))e.preventDefault()});
const board=i=>data['scores'+i]||[];
const displayTime=t=>floor(t/60)+':'+String(floor(t%60)).padStart(2,'0')+'.'+floor(t*10)%10;
function page(id){
 for(let s of ['home','courses','play'])$(s).hidden=s!==id;
 screenId=id;$('sound').hidden=id==='play';hideModal();
 if(id!=='play'){holder=null;fx.stop();run=null;$('float').hidden=true}
}
function dialog(kind,title,html,close=true,wide=false){
 $('heading').textContent=title;$('body').innerHTML=html;$('sheet').className=(wide?'wide ':'')+(kind==='arrived'?'arrival':'');
 $('close').hidden=!close;$('dialog').hidden=false;$('sheet').scrollTop=0;dialogType=kind
}
function hideModal(){$('dialog').hidden=true;dialogType=''}
function goHome(){fx.click();page('home')}
function menu(){
 page('courses');fx.click();
 $('cards').innerHTML=lines.map((l,i)=>'<button class="card" data-line="'+i+'" style="--tint:'+l.color+'"><div class="coverpic"><img src="'+l.art+'.webp" alt=""><span class="level">'+l.level+'</span><span class="highlight">'+['千葉ポートタワー','数字のブロック街','東京スカイツリー'][i]+'</span></div><div class="detail"><h3>'+l.name+'</h3><p>'+l.legs.length+'駅停車　'+(l.distance/1000).toFixed(1)+' km</p><small>'+l.stations[0]+' 発 ・ '+l.stations[l.stations.length-1]+' 行</small><div class="record">'+icon('cup')+'ベスト<b>'+(board(i).length?fmt(board(i)[0].score)+' 点':'未走行')+'</b></div></div></button>').join('');
 for(let b of $('cards').children)b.onclick=()=>start(+b.dataset.line)
}
$('name').onfocus=e=>e.target.select();$('name').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('name').onchange=()=>{data.player=$('name').value.trim().slice(0,10)||'けんちゃん';save()};
$('choose').onclick=menu;document.querySelector('[data-home]').onclick=goHome;
$('help').onclick=()=>{
 fx.click();
 dialog('help','あそびかた','<p><b>① 好きな路線で出発！</b><br>「加速」を長押しして出発。指を離すと加速が止まり、自然に少しずつ減速するよ。「定速」で今の速さをキープ！ 次の駅も「加速」を押すまでタイムは進まないよ。</p>'+
 '<p><b>② 駅の間でボーナス</b><br>青いゲートを指定速度で通ると300点。踏切の75m手前から、合図に合わせて「警笛」を鳴らすと150点。各区間で1回ずつ挑戦！</p>'+
 '<p><b>③ オレンジの停車位置をねらおう</b><br>黄色の針は今ブレーキをかけたときの予想停止位置。緑の中央で「ブレーキ」を止まるまで長押し！ 5mより前で止まったら「加速」で少しずつ進もう。</p>'+
 '<p><b>④ 早く、ぴったり止めよう</b><br>誤差50cm以内で1,000点、1.5m以内で800点、3m以内で550点、5m以内で300点。早い到着で最大500点。5mを超えると停車・タイムは0点。8m通過で自動停止するよ。</p>'+
 '<p><b>⑤ 全駅の合計で勝負</b><br>1.5m以内が続くと2駅目から75点ずつ、最大300点の連続ボーナス。同じ端末・ブラウザの運転士と路線ごとに競おう。</p><p class="minor">駅名は実在のものを使用。距離や風景、名所の位置はゲーム用にアレンジしています。</p><button id="howStart" class="cta playAgain">路線をえらぶ</button>');
 $('howStart').onclick=menu
};
$('records').onclick=()=>ranking(selected);
function ranking(i,fromResult=false){
 selected=i;fx.click();
 dialog('records','ランキング','<div class="tabs">'+lines.map((c,j)=>'<button class="'+(i===j?'active':'')+'" data-tab="'+j+'">'+c.name+'</button>').join('')+'</div><div id="rows"></div><p class="minor">'+(localOnly?'ブラウザの保存機能が使えないため、今回は画面を閉じるまでの記録です。':'このブラウザの上位10件。得点が同じときは合計タイムで勝負！')+'</p><div class="tact"><button class="ghost" id="rankBack">'+(fromResult?'結果に戻る':'タイトル')+'</button><button class="cta" id="rankPlay">この路線で運転</button></div>',true,true);
 let list=board(i);
 if(list.length){
 $('rows').innerHTML='<table><thead><tr><th>順位</th><th>運転士</th><th>評価</th><th>タイム</th><th>得点</th></tr></thead><tbody>'+list.map((r,j)=>'<tr class="'+(r.id===runId?'me':'')+'"><td class="n">'+(j+1)+'</td><td class="who"></td><td>'+r.grade+'</td><td>'+displayTime(r.time)+'</td><td class="value">'+fmt(r.score)+'</td></tr>').join('')+'</tbody></table>';
 document.querySelectorAll('.who').forEach((e,j)=>e.textContent=list[j].name)
 }else $('rows').innerHTML='<div class="empty">'+icon('cup')+'まだ記録がないよ。最初の完走をめざそう！</div>';
 for(let e of document.querySelectorAll('[data-tab]'))e.onclick=()=>ranking(+e.dataset.tab,fromResult);
 $('rankBack').onclick=fromResult?()=>summary(false):goHome;
 $('rankPlay').onclick=()=>start(i)
}
$('close').onclick=()=>{
 if(dialogType==='paused'){resume();return}
 if(dialogType==='records'&&run?.mode==='finished'){summary(false);return}
 hideModal();fx.click()
};
function celebrate(count){
 if(!count)return;
 let e=document.createElement('div');e.className='confetti';$('app').appendChild(e);
 for(let j=0;j<count;j++){
 let a=document.createElement('i');
 a.style.cssText='background:'+['#ffe342','#ff6948','#0bf5cd','#fff5cc','#52bcff'][j%5]+';left:'+Math.random()*100+'%;animation-delay:'+Math.random()*.51+'s;animation-duration:'+(1.25+Math.random()*.95)+'s;--dx:'+(Math.random()*42-21)+'vw';
 e.appendChild(a)
 }
 setTimeout(()=>e.remove(),2900)
}
function popup(msg,bad=false){
 let el=$('float');el.hidden=true;el.textContent=msg;el.className=bad?'bad':'';void el.offsetWidth;el.hidden=false;
 clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,1720)
}
let loading=null;
function endLoading(){
 if(loading)clearTimeout(loading.timeout);
 loading=null;$('splash').hidden=true
}
function loadFailure(error){
 endLoading();
 console.warn('運転画面を表示できませんでした',error);
 holder=null;page('courses');
 // This can also happen on a direct retry from the home-screen leaderboard.
 if(!$('cards').children.length)menu();
 dialog('failure','出発できませんでした',
 '<p>画面の準備がうまくいきませんでした。ほかのタブを閉じて、もう一度お試しください。</p>'+
 '<div class="tact"><button id="backToMenu">路線をえらぶ</button><button class="cta" id="retryLite">軽量モードで再試行</button></div>');
 $('backToMenu').onclick=hideModal;
 $('retryLite').onclick=()=>start(selected,true)
}
function start(i,lite=false){
 if(loading)return;
 const job={index:-2};
 loading=job;holder=null;selected=i;run=null;hideModal();
 const splash=$('splash');splash.textContent='出発準備中…';splash.hidden=false;
 function step(){
 if(loading!==job)return;
 try{
 if(job.index===-2){
 page('play');
 if(lite){initialized=false;useSoftware();initialized=true}
 resetView(i,true);$('play').classList.remove('exterior')
 }
 // Yield between chunks even if Safari has suspended animation callbacks.
 getChunk(job.index++);
 if(job.index<=horizon()){
 splash.textContent='出発準備中… '+Math.floor((job.index+2)*100/(horizon()+3))+'%';
 setTimeout(step,0);return
 }
 run=makeRun(lines[i]);runId=null;lastEvent='';
 let root=$('lineBar');root.querySelectorAll('i').forEach(e=>e.remove());
 for(let q of course.stops){
 let d=document.createElement('i');d.style.left=100*q/course.distance+'%';root.append(d)
 }
 $('lineCode').parentElement.style.borderColor=course.color;
 layoutDashboard();ready();endLoading()
 }catch(e){loadFailure(e)}
 }
 try{
 job.timeout=setTimeout(()=>{if(loading===job)loadFailure(Error('Startup timeout'))},12000);
 fx.start();fx.click();
 currentPlayer=$('name').value.trim().slice(0,10)||'けんちゃん';data.player=currentPlayer;save();
 setTimeout(step,0)
 }catch(e){loadFailure(e)}
}
let dashTop=0;
function adjust(){
 if(loading||screenId!=='play'||!run)return;
 try{layoutDashboard();renderGame()}catch(e){loadFailure(e)}
}
function layoutDashboard(){
 resizeView();dashTop=$('dashboard').getBoundingClientRect().top;$('play').style.setProperty('--dash',dashTop+'px');
 let b=document.querySelector('.station').getBoundingClientRect();
 $('lineBar').style.cssText='top:'+(b.bottom+16)+'px;left:'+(b.x+12)+'px;width:'+(b.width-24)+'px';
 if(W<=600)$('lineBar').style.top=($('head').getBoundingClientRect().bottom+16)+'px';
 $('mission').style.top=max($('lineBar').getBoundingClientRect().bottom+17,H*.2)+'px';
}
function ready(){
 holder=null;run.mode='ready';run.elapsed=0;run.v=0;setPower(run,0);run.gate=run.horn=null;
 $('ready').hidden=false;$('float').hidden=true;$('goalTag').hidden=true;
 $('firstTip').innerHTML='<b>'+course.stations[run.index]+' 発</b>　'+course.stations[course.stations.length-1]+' 行　<span>「加速」を長押しで出発！</span>';
 renderGame()
}
function depart(){
 fx.start();fx.cue('go');startLeg(run);$('ready').hidden=true;last=performance.now();lastEvent=''
}
function gameEvent(name,value){
 if(name==='arrive'){arrived(value);return}
 if(name==='short'){fx.vent();popup('あと '+value.toFixed(1)+' m　少し加速！',true);return}
 let msg=name==='horn'?(value?'警笛成功！ +150':'警笛チャンス終了'):(value?'速度ぴったり！ +300':run.gate.v+' km/h　速度ゲート通過');
 if(value){fx.cue('ok');celebrate(14)}
 else fx.cue('miss');
 popup(msg,!value)
}
function task(s,left){
 let gate=s.gate-run.pos,horn=s.horn-run.pos,html='',kind='',message='';
 let activeHorn=run.horn===null&&horn>=0&&horn<=75;
 $('whistle').classList.toggle('ready',activeHorn);
 if(run.mode==='run'){
 let predicted=left-run.v*run.v/(2*course.brake);
 if(left<57&&run.v===0)html='「加速」で少しずつ進もう';
 else if(left<=6&&run.v>0&&run.control>=0&&predicted<max(1.5,run.v*.27)){html='ブレーキで停車！';kind='loud'}
 else if(left<max(55,run.v*run.v/(2*course.brake)+42)){
 if(run.control<0){html='停止予想　<b>'+distanceText(left-run.v*run.v/(2*run.brakeForce))+'</b>'}
 else if(predicted<=max(.6,run.v*(which===0?.19:.16))){html='今だ！ ブレーキ長押し';kind='loud';message='brake'}
 else{html='ブレーキまで <b>'+Math.ceil(predicted)+' m</b>';kind='active'}
 }else if(activeHorn){html=icon('horn')+'警笛を鳴らそう！ <b>+150</b>';kind='active';message='horn'}
 else if(!run.gate&&gate>0&&(gate<=horn||run.horn!==null)){
 html=icon('speed')+'速度ゲート <b>'+s.lo+'〜'+s.hi+' km/h</b> あと '+Math.ceil(gate)+' m';
 kind=run.v*3.6>=s.lo-.5&&run.v*3.6<s.hi+.5?'active':'';
 if(which===0&&kind&&!run.holdSpeed)html=icon('speed')+'今がチャンス！ <b>「定速」でキープ</b>'
 }else if(run.horn===null&&horn>75)html=icon('horn')+'警笛の合図まで '+Math.ceil(horn-75)+' m';
 else if(left>95&&run.elapsed<s.goal)html=icon('clock')+'目標まで <b>'+Math.ceil(s.goal-run.elapsed)+' 秒</b>'
 }
 if(message&&message!==lastEvent)fx.cue('warn');
 lastEvent=message;
 const m=$('mission');if(m.dataset.html!==html){m.innerHTML=html;m.dataset.html=html}m.className=kind
}
function distanceText(d){
 return abs(d)<.05?'ぴったり':abs(d).toFixed(1)+' m '+(d>=0?'手前':'通過')
}
function syncUI(){
 let s=course.sections[run.index],left=s.end-run.pos,v=run.v,kmh=round(v*3.6),braking=run.control<0;
 $('stopCount').textContent=course.kana[run.index+1];$('staId').textContent=(run.index+1)+'/'+course.legs.length;
 $('station').textContent=s.station;$('distance').textContent=abs(left)<30?left.toFixed(1):Math.ceil(left);
 $('score').textContent=fmt(run.total+(run.mode==='run'?((run.gate?.ok?300:0)+(run.horn?150:0)):0));
 $('clock').textContent=run.elapsed.toFixed(1);
 $('goal').textContent='目標 '+s.goal+'秒';document.querySelector('.timing').classList.toggle('late',run.elapsed>s.goal);
 $('vel').textContent=kmh;
 $('comboTag').textContent=run.combo>=2?run.combo+' 駅連続！':'';
 let f=clamp(v*3.6/course.cap);$('rush').style.opacity=f>.82?((f-.82)*2).toFixed(2):'0';
 document.querySelector('.hand').style.transform='rotate('+(-129+258*f)+'deg)';document.querySelector('.ring').style.setProperty('--fill',258*f+'deg');
 $('gear').textContent=braking?'ブレーキ':run.control>0?'加速中':run.holdSpeed?'定速':v?'惰行':'停車中';
 $('accel').classList.toggle('pressed',run.control===1);$('brake').classList.toggle('pressed',braking);$('hold').classList.toggle('lit',run.holdSpeed);
 let per=clamp(run.pos/course.distance)*100+'%';$('trainDot').style.left=per;$('lineBar').firstElementChild.style.width=per;
 $('lineBar').querySelectorAll('i').forEach((e,i)=>e.classList.toggle('done',i<=run.index));
 let distance=v*v/(2*(braking?run.brakeForce:course.brake)),gap=left-distance;
 let range=clamp((gap)/max(10,v*1.93),-1,1);
 $('pin').style.left=(50-range*49)+'%';
 let band=50*min(.5,1.5/max(10,v*1.93));
 document.querySelector('.zone').style.width=max(7,band*2)+'%';
 $('ahead').textContent=distance.toFixed(1)+' m';
 $('aidLabel').textContent='制動距離';
 let status=gap<-1.5?'late':abs(gap)<=1.5?'best':'';
 $('brakeAid').className=status;
 $('advice').textContent=run.mode==='ready'?'加速を長押し！':abs(gap)<.5?'ぴったり！':gap>40?'黄の針を中央へ':distanceText(gap);
 if(!braking&&gap<max(.65,v*.2)&&v>0)$('advice').textContent='ブレーキ！';
 task(s,left);if(typeof showSpot==='function')showSpot(run);
 if(left<=max(125,distance+60)&&left>0&&run.mode==='run'){
 let pos=projectTarget(s.end),yLimit=dashTop-12;
 let e=$('goalTag');e.hidden=false;e.style.left=clamp(pos?pos[0]:W/2,70,W-70)+'px';e.style.top=clamp(pos?pos[1]:yLimit,H*.39,yLimit)+'px';
 e.querySelector('b').textContent=left<10?left.toFixed(1)+' m':'停車位置'
 }else $('goalTag').hidden=true
}
function renderGame(){
 if(!run||run.mode==='finished')return;
 drawView(run);syncUI()
}
function arrived(v){
 fx.stop();fx.vent();holder=null;$('float').hidden=true;renderGame();
 let label=['ぴったり停車！','おみごと！','ナイス停車！','停車成功！','行き過ぎ！'][v.rating];
 fx.cue(v.rating===0?'perfect':v.rating===4?'miss':'ok');celebrate([96,56,30,15,0][v.rating]);
 let final=run.index===course.legs.length-1;
 let details=[['target','停車位置',v.delta===0?'ぴったり':v.rating===0?round(abs(v.delta)*100)+' cm '+(v.delta<0?'手前':'通過'):abs(v.delta).toFixed(2)+' m '+(v.delta<0?'手前':'通過'),v.precision],['clock',v.time&&v.seconds<=v.goal?'快速到着！':'到着タイム',v.seconds.toFixed(1)+'秒 / 目標'+v.goal+'秒',v.time],['speed','速度ゲート',v.passing+' km/h',v.speed],['horn','警笛',v.horn?'成功':'見送り',v.horn],['star','連続ボーナス',v.streak+'駅連続',v.combo]];
 dialog('arrived',v.station+'駅　'+(run.index+1)+' / '+course.legs.length,
 '<div class="award"><div class="verdict">'+(v.rating<2?icon('star'):'')+label+(v.rating<2?icon('star'):'')+'</div><div class="big" id="counter">0</div><div class="sum">合計 '+fmt(run.total)+' 点</div></div><div class="breakdown">'+details.map(([ic,a,b,c],j)=>'<div style="animation-delay:'+(.09*j)+'s">'+icon(ic)+a+'<span>'+b+'</span><strong>+'+fmt(c)+'</strong></div>').join('')+'</div><div class="tact"><button class="cta" id="nextLeg">'+icon(final?'cup':'play')+(final?'総合結果を見る':course.stations[run.index+2]+'へ進む')+'</button></div>',false);
 animateScore(v.points);
 if(v.time&&v.seconds<=v.goal){
 let chip=document.querySelector('.breakdown').children[1];
 chip.classList.add('express');
 chip.querySelector('svg').outerHTML=icon('fast');
 fx.cue('quick')
 }
 if(final)finishRecord();
 $('nextLeg').onclick=()=>{
 if(final){summary(true);return}
 run.index++;run.pos=course.sections[run.index].start;hideModal();ready()
 }
}
function animateScore(pts){
 const el=$('counter');let t=performance.now();
 function animate(now){if(!el.isConnected)return;
 let x=clamp((now-t)/665);el.innerHTML=fmt(pts*(1-(1-x)**3))+'<small>点</small>';
 if(x<1)requestAnimationFrame(animate)}
 requestAnimationFrame(animate)
}
function finishRecord(){
 runId=Date.now();
 let row={name:currentPlayer,score:run.total,grade:scoreRank(run),time:run.clock,err:run.results.reduce((s,x)=>s+abs(x.delta),0),id:runId};
 let full=ranked(board(which),row);run.rank=full.findIndex(a=>a.id===row.id)+1;
 data['scores'+which]=full.slice(0,10);save()
}
function summary(first){
 run.mode='finished';
 if(first){fx.cue('win');celebrate(130)}
 let title=run.rank===1?'ランキング 1位！':run.rank<=10?'ランキング '+run.rank+'位':'完走！';
 dialog('summary',course.name+'　総合結果',
 '<div class="award"><div class="verdict">'+icon('cup')+title+' <b class="grade">'+scoreRank(run)+'</b></div><div class="big" id="counter"></div><div class="sum">'+(course.distance/1000).toFixed(1)+' km　'+displayTime(run.clock)+'　ぴったり '+run.results.filter(x=>x.rating===0).length+' 駅</div></div>'+
 '<table><thead><tr><th>到着駅</th><th>停車誤差</th><th>タイム</th><th>得点</th></tr></thead><tbody>'+run.results.map(v=>'<tr><td>'+v.station+'</td><td>'+(v.delta>0?'+':'')+v.delta.toFixed(2)+' m</td><td>'+v.seconds.toFixed(1)+' 秒</td><td class="value">'+fmt(v.points)+'</td></tr>').join('')+'</tbody></table><div class="tact"><button class="ghost" id="change">路線選択</button><button class="cta" id="showTop">'+icon('cup')+'ランキング</button></div><button id="retry" style="margin:12px auto 0">もう一度運転する</button>',false,true);
 animateScore(run.total);
 $('change').onclick=menu;$('showTop').onclick=()=>ranking(which,true);$('retry').onclick=()=>start(which)
}
function pause(){
 if(dialogType||!run||!['run','ready'].includes(run.mode))return;
 if(holder!==null){setPower(run,0);holder=null;syncUI()}
 fx.stop();
 dialog('paused','一時停止','<p>'+course.name+'　次は '+course.stations[run.index+1]+'駅</p>'+
 '<p>黄色の針が緑の中央に来たら、ブレーキを止まるまで長押し。速度ゲートと警笛の合図でも得点できるよ。</p><div class="tact"><button class="ghost" id="audioToggle">'+icon(muted?'mute':'sound')+(muted?'音を出す':'音を消す')+'</button><button id="resume" class="cta">'+icon('play')+'続ける</button></div><div class="tact"><button id="again">最初から</button><button id="exit">路線選択へ</button></div>');
 $('resume').onclick=resume;$('audioToggle').onclick=toggleSound;
 $('again').onclick=()=>start(which);$('exit').onclick=menu
}
function resume(){fx.start();fx.click();hideModal();last=performance.now();renderGame()}
$('pause').onclick=pause;
$('cam').onclick=()=>{
 if(dialogType||!run)return;
 viewMode=(viewMode+1)%3;$('play').classList.toggle('exterior',viewMode>0);renderGame();fx.click();popup(['運転席','追いかけ','車両カメラ'][viewMode])
};
function horn(){
 if(dialogType||!run)return;
 fx.start();fx.horn();ringHorn(run,gameEvent)
}
$('whistle').onclick=horn;
// Integrate up to each physical input so even a very short tap lasts only
// as long as the finger was down. Neither departure nor release queues power.
function advance(){
 let now=performance.now(),dt=clamp((now-last)*.001,0,.45);last=now;
 while(dt>0&&run?.mode==='run'&&!dialogType){
 let step=min(dt,1/120);physics(run,step,gameEvent);dt-=step
 }
}
function press(n,id){
 if(dialogType||!run||!['run','ready'].includes(run.mode))return;
 if(run.mode==='ready'){if(n!==1)return;depart()}
 else advance();
 if(run.mode!=='run')return;
 fx.start();fx.click();holder=id;setPower(run,n);syncUI()
}
function lift(id){
 if(holder!==id||!run)return;
 advance();holder=null;
 if(run.mode!=='run')return;
 setPower(run,0);syncUI()
}
for(let [name,val] of [['accel',1],['brake',-1]]){
 let e=$(name);
 e.onpointerdown=ev=>{
 if(ev.button!==0)return;
 ev.preventDefault();if(e.setPointerCapture)try{e.setPointerCapture(ev.pointerId)}catch{}
 press(val,ev.pointerId)
 };
 e.onpointermove=ev=>{
 if(holder!==ev.pointerId)return;
 const b=e.getBoundingClientRect();
 if(ev.clientX<b.left-10||ev.clientX>b.right+10||ev.clientY<b.top-10||ev.clientY>b.bottom+10)lift(ev.pointerId)
 };
 e.onlostpointercapture=ev=>lift(ev.pointerId)
}
for(let type of ['pointerup','pointercancel'])window.addEventListener(type,ev=>lift(ev.pointerId),true);
$('hold').onclick=()=>{
 if(dialogType||run?.mode!=='run')return;
 advance();if(run.mode!=='run'||!run.v)return;
 holder=null;const hold=!run.holdSpeed;
 setPower(run,0);run.holdSpeed=hold;fx.click();syncUI()
};
document.addEventListener('keydown',e=>{
 if(loading||e.target===$('name')||e.repeat)return;
 if(e.key==='Escape'){
 if(dialogType&&!$('close').hidden)$('close').click();else if(screenId==='play')pause();else if(screenId==='courses')goHome();
 return
 }
 if(screenId!=='play'||dialogType)return;
 if(e.code==='Space'){e.preventDefault();horn()}
 if(e.key==='ArrowUp')press(1,'up');if(e.key==='ArrowDown')press(-1,'down');
 if(e.key==='c')$('hold').click();if(e.key==='p')pause()
});
document.addEventListener('keyup',e=>{if(e.key==='ArrowUp')lift('up');if(e.key==='ArrowDown')lift('down')});
window.addEventListener('resize',adjust);
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
canvas.addEventListener('webglcontextlost',e=>{
 if(e.target!==canvas||!gpu)return;
 e.preventDefault();
 try{
 if(run&&run.mode==='run')pause();
 initialized=false;useSoftware();initialized=true;resizeView();
 if(run&&!loading)renderGame()
 }catch(error){loadFailure(error)}
});
for(let i=0;i<=24;i++){
 let tick=document.createElement('i');tick.style.transform='rotate('+(-129+i*258/24)+'deg)';
 if(i%3===0)tick.style.background='#fff';document.querySelector('.ticks').appendChild(tick)
}
function frame(){
 requestAnimationFrame(frame);
 try{
 if(screenId==='play'&&run?.mode==='run'&&!dialogType){
 advance();
 if(run.mode==='run'){
 let k=feature(run.pos),d=abs(run.pos-course.sections[run.index].horn);
 if(k==='rail'&&abs(pose(run.pos-2).yaw-pose(run.pos+2).yaw)>.037)k='curve';
 fx.update(run.v*3.6,k,run.control,run.pos,k==='tunnel'?1:0,clamp(1-d/48));
 renderGame()
 }
 }
 }catch(e){loadFailure(e)}
}
requestAnimationFrame(frame)
