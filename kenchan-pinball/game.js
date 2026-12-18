'use strict';
const $=id=>document.getElementById(id);
const game=$('game'),panel=$('dialog'),layer=$('overlay'),scene=new PlayRenderer($('stage'));
const surface=$('surface').getContext('2d'),fx=$('effects').getContext('2d');
const pad=[$('left'),$('right')],buttons=$('balls').children;
let paused=false,modal='',clock=0,delta=0,lastFrame=0,screenScale=1,tall=false;
const fmt=n=>n.toLocaleString('en-US');
const dbKey='kpin.scores.v1',nameKey='kpin.name',soundKey='kpin.sound';
let permanent=true;
function read(k,d){try{const value=localStorage.getItem(k);return value==null?d:JSON.parse(value)}catch{permanent=false;return d}}
function write(k,val){try{localStorage.setItem(k,JSON.stringify(val))}catch{permanent=false}}
let board=read(dbKey,[]),nameTag=read(nameKey,'けんちゃん'),soundOn=read(soundKey,true);
if(!Array.isArray(board))board=[];
board=board.filter(r=>r&&typeof r.name==='string'&&Number.isFinite(r.score)).sort((a,b)=>b.score-a.score).slice(0,10);
let high=board.length?board[0].score:0,recordId=null;
function place(id,x,y,w,h,f){
 const s=$(id).style;
 s.left=x+'px';s.top=y+'px';s.width=w?w+'px':'auto';s.height=h?h+'px':'auto';s.fontSize=f+'px'
}
function layout(){
 const w=game.clientWidth,h=game.clientHeight;
 if(w<10||h<10)return;
 tall=w/h<1.11;game.classList.toggle('tall',tall);
 let th,ty;
 if(!tall){
  th=Math.min(h*.996,w*.812);ty=h*.505;
  const center=(w-.739*th)/4,space=center*2;
  const bw=Math.min(space*1.03,h*.434),hw=Math.min(space*.835,h*.325);
  const cmd=Math.min(h*.329,space*.83);
  place('brand',center+.01*w,h*.302,bw,bw*1.066,bw/11);
  place('hud',w-center-h*.009,h*.358,hw,0,hw/11.3);
  place('ranking',w-center-h*.009,h*.593,hw*.963,0,hw*.087);
  place('utility',w-center-h*.009,h*.115,0,0,Math.max(19,Math.min(h*.035,space*.115)));
  place('command',center,h*.623,cmd,0,cmd/7.6);
  place('status',center,h*.53,0,0,Math.min(space*.076,h*.028));
  let padSize=Math.min(space*.625,h*.207);
  for(let j=0;j<2;j++)place(pad[j].id,j?w-center:center,h*.834,padSize,padSize,padSize/6)
 }else{
  th=Math.min(h*.732,w*1.292);ty=h*.531;
  const head=ty-th/2,bw=Math.min(w*.454,head*1.878),hw=Math.min(w*.501,head*2.36);
  place('brand',w*.232,head*.482,bw,bw*.458,bw/12.5);
  place('hud',w*.73,head*.339,hw,0,hw/20.3);
  let u=Math.min(w*.036,head*.147);
  place('utility',w*.566,head*.822,0,0,u);
  let r=Math.min(head*.125,w*.031);
  place('ranking',w*.831,head*.818,r*8.84,0,r);
  const cmd=Math.min(w*.405,h*.277),fy=ty+th/2;
  place('command',w/2,fy+(h-fy)*.345,cmd,0,cmd/7.85);
  place('status',w*.298,head*.877,0,0,Math.min(w*.028,head*.126));
  let padSize=Math.min(w*.226,h*.146);
  for(let j=0;j<2;j++)place(pad[j].id,j?w*.862:w*.138,h-padSize*.69,padSize,padSize,padSize/6)
 }
 place('board',w/2,ty,th*.784,th,th*.02);
 const ch=Math.max(400,Math.round(Math.min(2000,th*Math.min(window.devicePixelRatio||1,2.5))));
 for(const id of ['stage','surface','effects']){
  const c=$(id);if(c.height!==ch||c.width!==Math.round(ch*.784)){c.width=Math.round(ch*.784);c.height=ch}
 }
 screenScale=ch/1000;surface.setTransform(screenScale,0,0,screenScale,0,0);fx.setTransform(screenScale,0,0,screenScale,0,0);
}
const sim=new Pinball(eventGame);
let ac,vol;
function audioReady(){
 if(!soundOn)return;
 try{
  if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();vol=ac.createGain();vol.gain.value=.5;vol.connect(ac.destination)}
  if(ac.state!=='running')ac.resume().catch(()=>{});
 }catch{}
}
function note(hz,len=.14,amp=.07,type='sine',delay=0,end=0){
 if(!ac||!soundOn||ac.state!=='running')return;
 const t=ac.currentTime+delay,osc=ac.createOscillator(),g=ac.createGain();
 osc.type=type;osc.frequency.setValueAtTime(hz,t);
 if(end)osc.frequency.exponentialRampToValueAtTime(end,t+len);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 osc.connect(g);g.connect(vol);osc.start(t);osc.stop(t+len+.01)
}
function melody(notes,d=.077,amp=.10){notes.forEach((n,i)=>note(n,.31,amp,'triangle',d*i))}
function soundUI(){ $('sound').setAttribute('aria-pressed',String(soundOn));$('sound').setAttribute('aria-label',soundOn?'音を消す':'音を出す') }
const sparkleColors=['#ffe527','#ff496a','#f2fffe','#4bffbe','#24e6ff','#fc86fb'];
let particles=[],texts=[],traces=[],rings=[],floater='',until=0,ride=-5,ranked=false,priority=0;
function tell(text,len=1,level=1){
 if(priority>level&&until>clock)return;
 floater=text;until=clock+len;priority=level
}
function spray(x,y,z,count=18,col){
 for(let i=0;i<count;i++){
  const ang=Math.random()*TAU,sp=100+Math.random()*295;
  particles.push({x,y,z,vx:co(ang)*sp,vy:si(ang)*sp,vz:170+Math.random()*365,birth:clock,life:.37+Math.random()*.35,r:3+Math.random()*6,col:col||sparkleColors[i%6],star:i%3===0})
 }
 if(particles.length>200)particles.splice(0,particles.length-200)
}
function eventGame(ev,x,y,value,id){
 if(value>0){
  if(ev!=='train'){
   let [u,v]=project(x,y,92);
   texts.push({x:Math.max(75,Math.min(707,u)),y:Math.max(131,v),value,birth:clock,hot:sim.hot});
   if(texts.length>6)texts.shift()
  }
  if(ev!=='road')spray(x,y,68,ev==='pop'?21:11);
 }
 switch(ev){
 case 'launch':traces=[];melody([330,494,659,988],.055);break;
 case 'tick':note(235,.07,.028,'triangle',0,120);break;
 case 'flipHit':note(330,.085,.084,'triangle',0,730);spray(x,y,45,7,'#fffd96');break;
 case 'pop':
  rings.push({x,y,r:TABLE.targets[id][2],birth:clock});
  note([523,659,784,880,987][id]*(sim.hot?1.26:1),.21,.14,'sine');note(262,.10,.1,'triangle',0,121);
  break;
 case 'star':melody([784,1046],.052);break;
 case 'kick':note(420,.139,.094,'triangle',0,880);break;
 case 'pencil':melody([660,784,988],.03,.055);break;
 case 'road':note(195,.36,.11,'triangle',0,1000);tell('高速ダッシュ！',.83);break;
 case 'train':ride=clock;melody([784,988,784,988,1175,1047],.11);tell('総武線ボーナス！ +'+fmt(value),1.8,4);break;
 case 'fever':spray(0,536,82,65);melody([523,659,784,1047,1319],.087);tell('フィーバー！  2倍',1.62,3);break;
 case 'soup':tell('スープでセーブ！',1.13,2);break;
 case 'save':spray(x,y,39,23);melody([440,659,880]);tell('ナイスセーブ！',.94,3);break;
 case 'next':note(440,.49,.1,'triangle',0,210);traces=[];tell('あと '+sim.balls+' 球！',1.1,7);break;
 case 'rescue':spray(x,y,51,13);break;
 case 'end':melody([523,659,784,1047,988,1047],.135);finish();break
 }
}
function put(el,v){if(el.textContent!==v)el.textContent=v}
function hud(){
 let num=fmt(sim.score),best=fmt(Math.max(high,sim.score));
 put($('score'),num);put($('best'),best);
 $('score').style.fontSize=(tall?Math.min(1.87,12.3/num.length):Math.min(2.13,15/num.length))+'em';
 $('best').style.fontSize=Math.min(1.1,(tall?7.4:8.3)/best.length)+'em';
 for(let i=0;i<3;i++)buttons[i].classList.toggle('lost',i>=sim.balls);
 $('balls').setAttribute('aria-label','のこり'+sim.balls+'球');
 let active=sim.stage==='live'||sim.stage==='next';game.classList.toggle('active',active);
 $('start').hidden=active;$('stop').hidden=!active;
 const status=$('status');
 status.hidden=!active;status.classList.toggle('hot',sim.hot);
 if(active)put(status,sim.hot?'得点 2倍  あと'+Math.ceil(sim.fever)+'秒':sim.guard>0?'セーブ中  '+Math.ceil(sim.guard)+'秒':sim.combo>1?sim.combo+' コンボ！':'のこり '+sim.balls+' 球')
}
function pathStar(g,x,y,r,col,rot=0){
 g.beginPath();
 for(let i=0;i<10;i++){let a=i*Math.PI/5-Math.PI/2+rot,k=i%2?.48*r:r;g.lineTo(x+k*co(a),y+k*si(a))}
 g.closePath();g.fillStyle=col;g.fill()
}
function oval(g,x,y,w,h,color,lw=0){
 g.beginPath();g.ellipse(x,y,w,h,0,0,TAU);
 if(lw){g.lineWidth=lw;g.strokeStyle=color;g.stroke()}
 else{g.fillStyle=color;g.fill()}
}
function glow(g,x,y,r,col){
 const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,col);grad.addColorStop(1,col.slice(0,7)+'00');
 g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2)
}
function caption(g,txt,x,y,size,color='white',outline='#0b3377'){
 g.save();g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.font='1000 '+size+'px "Hiragino Sans","Noto Sans CJK JP",sans-serif';
 g.lineWidth=size*.22;g.strokeStyle=outline;g.strokeText(txt,x,y+2);g.strokeText(txt,x,y);g.lineWidth=size*.025;g.strokeStyle=color;g.strokeText(txt,x,y);g.fillStyle=color;g.fillText(txt,x,y);g.restore()
}
function drawTrain(g,t){
 let x=900-1150*(t/2.3);
 g.save();g.translate(x,131);g.lineJoin='round';
 for(let i=0;i<3;i++){
  let xx=i*122;
  g.fillStyle='#183569';g.fillRect(xx+6,6,109,19);
  g.fillStyle='#eefaff';g.strokeStyle='#173968';g.lineWidth=3;
  g.beginPath();if(g.roundRect)g.roundRect(xx,-24,120,45,8);else g.rect(xx,-24,120,45);g.fill();g.stroke();
  for(let j=0;j<5;j++){g.fillStyle='#143868';g.fillRect(xx+7+j*22,-17,17,19);g.fillStyle='#59a9ed';g.fillRect(xx+8+j*22,-16,12,13)}
  g.fillStyle='#ffd104';g.fillRect(xx,3,119,10)
 }
 g.restore()
}
function paint(dt){
 const g=surface,b=sim.b,live=sim.stage==='live',ready=sim.stage==='ready',visible=ready||live;
 g.clearRect(0,0,784,1000);fx.clearRect(0,0,784,1000);scene.begin(g);
 const t=clock;
 // Chasing rail lights, star targets and the bonus meter.
 for(let s of [-1,1])for(let j=0;j<18;j++){
  let p=(j+t*(sim.hot?23:8)+s*5)%9;
  if(p>3.1)continue;
  const [x,y]=project(315*s,206+j*39,28);
  g.globalAlpha=1-p/3.1;glow(g,x,y,sim.hot?29:18,sim.hot?'#ffec35ff':'#ffffffec');oval(g,x,y,5.5,5,'#fff')
 }
 g.globalAlpha=1;
 if(sim.guard>0){
  let [x,y]=project(0,902,39);
  g.save();g.shadowColor='#03edff';g.shadowBlur=13;g.lineCap='round';g.strokeStyle='#cfffff';g.lineWidth=6;
  g.beginPath();g.moveTo(x-112,y-8);g.quadraticCurveTo(x,y+8,x+112,y-8);g.stroke();g.restore()
 }
 for(let i=0;i<3;i++){
  let x=(i-1)*118;
  if(sim.stars[i]||sim.t<sim.starWait){
   let [u,v,k]=project(x,104,24);
   glow(g,u,v,28,'#ffd447ef');pathStar(g,u,v,15*k,'#fff88f')
  }else scene.draw('star',x,104,39+si(t*3.1+i)*4,si(t*2+i)*.13,-.35+.21*si(t*2.7+i),.17)
 }
 for(let i=-2;i<=2;i++){
  let [x,y]=project(i*43,621-i*i*3,21.5);
  if(i+2<sim.charge||ready){
   g.globalAlpha=ready?.58+si(4*t-i)*.28:1;
   glow(g,x,y,26,'#fcbd02ed');pathStar(g,x,y,17,sim.hot?'#fffb68':'#ffde13',-.07*i);g.globalAlpha=1;
  }
 }
 let [mx,my]=project(169,481,132);
 glow(g,mx,my,40,'#51ffe9d1');scene.draw('gem',169,480,142+5*si(t*3),t*1.55,.14);
 // Wavering steam above the corn soup.
 for(let i=-1;i<=1;i++){
  let k=(t*.8+i*.31+1)%1,[x,y]=project(-169+i*15,476,115+59*k);
  g.strokeStyle='rgba(255,255,255,'+(.66-k*.6)+')';g.lineWidth=3.6;g.lineCap='round';
  g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+11,y-9,x-9,y-14,x+1,y-22);g.stroke()
 }
 for(const f of sim.flips){
  const a=f.side<0?f.angle:Math.PI-f.angle,x=165*f.side;
  let p=project(x+3,824,22),q=project(x+3+145*co(a),824+145*si(a),22);
  g.lineCap='round';g.strokeStyle='#06144d66';g.lineWidth=36;
  g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke();
  scene.draw(f.side<0?'left':'right',x,817,23,a,0,f.down?.27:0)
 }
 if(visible){
  const bz=41+b.z+(ready?4+3*si(t*3):0);
  const [x,y,k]=project(b.x,b.y,bz),[xx,yy]=project(b.x+4,b.y+5,22);
  if(live&&dt>0){traces.unshift({x,y,t});if(traces.length>14)traces.pop()}
  g.save();g.lineCap='round';
  for(let i=traces.length-1;i>0;i--){
   let u=traces[i],v=traces[i-1],fr=Math.max(0,1-(t-u.t)/.16);
   g.strokeStyle=sim.hot?'#fff33c':'#ddfdff';g.globalAlpha=fr*.67;g.lineWidth=1+fr*21;
   g.beginPath();g.moveTo(u.x,u.y);g.lineTo(v.x,v.y);g.stroke()
  }
  g.restore();
  oval(g,xx,yy,19*k,15*k,'#04144968');glow(g,x,y,sim.hot?54:34,sim.hot?'#fff62dfc':'#b5faffba');
  oval(g,x,y,20*k,20*k,'#0d3478',2.3);
  scene.draw('ball',b.x,b.y,bz,b.spin);
  if(ready){
   const r=5+4*si(t*4);pathStar(fx,x-10,y-13,r,'#fff',t);
   oval(fx,x,y,27+si(t*4)*3,26+si(t*4)*3,'#fffbc6ae',2.5)
  }
 }
 if(t-ride<2.3)drawTrain(fx,t-ride);
 rings=rings.filter(r=>t-r.birth<.3);
 for(let r of rings){
  let [x,y,k]=project(r.x,r.y,55),a=(t-r.birth)/.30;
  fx.globalAlpha=1-a;oval(fx,x,y,k*(r.r+a*52),k*(r.r+a*52)*.85,'#fff8ac',9-7*a);
  glow(fx,x,y,98,'#fff28586')
 }
 fx.globalAlpha=1;
 particles=particles.filter(p=>t-p.birth<p.life);
 for(const p of particles){
  let a=t-p.birth;
  const [x,y]=project(p.x+a*p.vx,p.y+a*p.vy,p.z+p.vz*a-640*a*a);
  fx.globalAlpha=Math.min(1,(p.life-a)*5);
  if(p.star)pathStar(fx,x,y,p.r,p.col,a*7);else oval(fx,x,y,p.r*.54,p.r*.54,p.col)
 }
 fx.globalAlpha=1;
 texts=texts.filter(x=>t-x.birth<.63);
 for(let l of texts){
  let a=t-l.birth;fx.globalAlpha=Math.min(1,(.63-a)*6);
  caption(fx,'+'+fmt(l.value),l.x,l.y-99*a,30+5*si(a*5),l.hot?'#ffff5c':'white',l.hot?'#c24905':'#18419c')
 }
 fx.globalAlpha=1;
 if(live&&sim.combo>=3&&(Math.abs(b.x)>105||Math.abs(b.y-540)>52)){
  caption(fx,sim.combo+' コンボ',392,515,32,'#fff790','#1246a7')
 }
 if(until>t&&(!live||b.y<585||b.y>734||Math.abs(b.x)>220)){
  let a=Math.min(1,(until-t)*4);fx.globalAlpha=a;
  caption(fx,floater,392,652+(1-a)*15,Math.min(42,530/floater.length),'#fff864','#af3b0c');
  fx.globalAlpha=1
 }
}
const pointers=new Map(),keys=new Set();
function press(){
 sim.flips.forEach((f,i)=>{
  let down=Array.from(pointers.values()).includes(i)||keys.has(i);
  if(down&&!f.down){note(190,.082,.108,'triangle',0,76);f.minUp=.074}
  f.down=down;pad[i].classList.toggle('pressed',down)
 })
}
function release(){pointers.clear();keys.clear();press()}
function touchStart(e){
 if(paused||e.button>0)return;
 const btn=e.target.closest('button');
 if(btn&&!pad.includes(btn))return;
 e.preventDefault();audioReady();
 let i=btn?pad.indexOf(btn):Number(e.clientX>=game.getBoundingClientRect().left+game.clientWidth/2);
 pointers.set(e.pointerId,i);press();
 try{game.setPointerCapture(e.pointerId)}catch{}
}
game.addEventListener('pointerdown',touchStart);
for(let event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,e=>{if(pointers.delete(e.pointerId))press()});
game.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('gesturestart',e=>{if(!modal)e.preventDefault()},{passive:false});
window.addEventListener('blur',autoPause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()});
window.addEventListener('pagehide',autoPause);
function autoPause(){release();if(!modal&&(sim.stage==='live'||sim.stage==='next'))pauseMenu()}
function start(){
 audioReady();hide();particles=[];traces=[];texts=[];rings=[];ride=-4;until=0;priority=0;recordId=null;ranked=false;
 sim.start();hud()
}
function openPanel(which,html){
 release();modal=which;paused=true;layer.hidden=false;
 game.setAttribute('inert','');panel.innerHTML=html;panel.scrollTop=0;
 const first=panel.querySelector('button');if(first)first.focus({preventScroll:true})
}
function hide(){
 release();modal='';paused=false;layer.hidden=true;game.removeAttribute('inert');lastFrame=performance.now();delta=0;
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
}
function home(){
 hide();sim.reset();hud();ride=-4;until=0;traces=[];particles=[];texts=[];rings=[]
}
const ico=s=>'<svg aria-hidden="true"><use href="#'+s+'"/></svg>';
const action=(id,label,cls='mainBtn raised')=>'<button class="'+cls+'" id="'+id+'">'+label+'</button>';
function pauseMenu(){
 openPanel('pause','<h2 id="caption">ひとやすみ</h2><img class="happy" src="ken.webp" alt=""><strong class="result">'+fmt(sim.score)+'</strong><p>のこり '+sim.balls+' 球</p>'+action('resume',ico('play')+'つづける')+action('restart','はじめから','white raised')+action('toHome','タイトルにもどる','link'));
 $('resume').onclick=()=>{audioReady();hide()};$('restart').onclick=()=>abandon(true);$('toHome').onclick=()=>abandon(false)
}
function abandon(newGame){
 openPanel('abandon','<h2 id="caption">いまのゲームをやめる？</h2><p>とちゅうのスコアは<br>ランキングにのこらないよ。</p>'+action('cancel','つづける')+action('ok',newGame?'はじめからあそぶ':'タイトルにもどる','link'));
 $('cancel').onclick=hide;$('ok').onclick=newGame?start:home
}
function help(){
 openPanel('help','<h2 id="caption">あそびかた</h2><div class="rules"><p><b>① スタートで発射！</b><br>画面のひだり・みぎをタップして、フリッパーで球をはじこう。両方いっしょに押してもOK！</p><p><b>② 星を5こ集めよう</b><br>数字や色鉛筆に当てて星をためると、10秒間は得点が2倍！ 高速道路の先にある星を3こ取ると、総武線ボーナス！</p><p><b>③ チャンスは3球</b><br>発射から10秒間は、落ちても自動で復活。コーンスープに当てると、1球につき1回、セーブ時間が残り5秒以上になるよ。</p></div><p class="hint">キーボードは ← → で操作、スペースで開始・一時停止</p>'+action('done','わかった！'));
 $('done').onclick=hide
}
function showRanks(after=false){
 const rows=board.length?'<ol>'+board.map((r,i)=>'<li class="'+(r.id===recordId?'highlight':'')+'"><b>'+(i+1)+'</b><span></span><b>'+fmt(r.score)+'</b></li>').join('')+'</ol>':'<img class="happy" src="ken.webp" alt=""><p>まだ記録はないよ。<br>最初のスコアをめざそう！</p>';
 openPanel(after?'results':'ranks','<h2 id="caption">'+ico('cup')+'ランキング</h2>'+rows+'<p class="hint">'+(permanent?'このブラウザの上位10件':'このページを閉じるまでの記録')+'</p>'+action('done',after?'もういちど！':sim.stage==='ready'?'もどる':'つづける')+(after?action('toHome','タイトルにもどる','link'):''));
 panel.querySelectorAll('li span').forEach((el,i)=>el.textContent=board[i].name);
 $('done').onclick=after?start:hide;if(after)$('toHome').onclick=home
}
function rename(){
 if(!recordId||!$('nickname'))return;
 const value=Array.from($('nickname').value.trim()).slice(0,10).join('')||'けんちゃん';
 const r=board.find(r=>r.id===recordId);
 if(r){r.name=value;nameTag=value;write(dbKey,board);write(nameKey,value)}
}
function finish(){
 if(ranked)return;
 ranked=true;const previous=high;
 recordId=String(Date.now())+'-'+Math.random().toString(36).slice(2,6);
 let r={name:nameTag,score:sim.score,id:recordId};
 board.unshift(r);board.sort((a,b)=>b.score-a.score);board=board.slice(0,10);write(dbKey,board);
 let pos=board.indexOf(r)+1;high=board[0].score;
 const title=sim.score>previous?'ベスト更新！':'ゲーム終了！';
 openPanel('finish','<h2 id="caption">'+title+'</h2><strong class="result">'+fmt(sim.score)+'</strong><p class="hint">最高 '+sim.longest+' コンボ  ／  セーブ '+sim.saves+' 回</p>'+(pos?'<p class="new">ランキング '+pos+' 位！</p><label>なまえ<input id="nickname" type="text" autocomplete="off" maxlength="10" enterkeyhint="done" aria-label="ランキングのなまえ"></label><p class="hint">'+(permanent?'記録は自動で保存されるよ':'記録はこのページを閉じるまでだよ')+'</p>':'<p>あと '+fmt(Math.max(1,board[9].score-sim.score))+' 点でランクイン！</p>')+action('again','もういちど！')+action('see',ico('cup')+'ランキング','white raised')+action('toHome','タイトルにもどる','link'));
 if(pos){
  $('nickname').value=nameTag;
  $('nickname').onchange=rename;
  $('nickname').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){rename();e.target.blur()}}
 }
 $('again').onclick=()=>{rename();start()};$('see').onclick=()=>{rename();showRanks(true)};$('toHome').onclick=()=>{rename();home()}
}
function back(){
 if(modal==='finish'||modal==='results'){rename();home()}
 else if(modal==='abandon')pauseMenu();
 else if(modal)hide()
}
$('start').onclick=start;$('stop').onclick=pauseMenu;$('ranking').onclick=()=>showRanks();$('help').onclick=help;
$('sound').onclick=()=>{
 soundOn=!soundOn;write(soundKey,soundOn);soundUI();audioReady();
 if(vol)vol.gain.value=soundOn?.5:0;
 if(soundOn)melody([523,784])
};
layer.addEventListener('click',e=>{if(e.target===layer&&modal!=='finish')back()});
function sideFor(code){return ['KeyA','ArrowLeft','KeyZ'].includes(code)?0:['KeyD','ArrowRight','KeyM','Slash'].includes(code)?1:-1}
window.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.code==='Escape'){if(modal)back();else if(sim.stage==='live'||sim.stage==='next')pauseMenu();return}
 if(e.code==='Space'){
  e.preventDefault();if(e.repeat)return;
  if(!modal){if(sim.stage==='ready')start();else pauseMenu()}
  else if(modal==='pause')hide();
  else if(modal==='finish'||modal==='results'){rename();start()}
  else back();
  return
 }
 if(modal)return;
 let i=sideFor(e.code);
 if(i>=0){e.preventDefault();if(!e.repeat){keys.add(i);press()}}
});
window.addEventListener('keyup',e=>{if(keys.delete(sideFor(e.code)))press()});
let nextHUD=0;
function loop(now){
 const dt=lastFrame?Math.min(.054,Math.max(0,(now-lastFrame)/1000)):0;
 if(!paused&&sim.stage==='ready'&&dt<.030&&lastFrame&&!sim.flips.some(f=>f.minUp>0||f.down)){requestAnimationFrame(loop);return}
 lastFrame=now;
 if(!paused){
  clock+=dt;delta+=dt;
  while(delta>=TABLE.dt&&!paused){
   for(const f of sim.flips)f.minUp=Math.max(0,(f.minUp||0)-TABLE.dt);
   if(sim.stage==='ready'){
    for(const f of sim.flips)f.angle=f.down||f.minUp>0?Math.max(TABLE.raised,f.angle-14*TABLE.dt):Math.min(TABLE.rest,f.angle+9*TABLE.dt)
   }else sim.step();
   delta-=TABLE.dt
  }
  if(clock>nextHUD){hud();nextHUD=clock+.045}
  paint(dt)
 }
 requestAnimationFrame(loop)
}
function fit(){layout();paint(0)}
window.addEventListener('resize',fit);
if(window.visualViewport)window.visualViewport.addEventListener('resize',fit);
if(window.ResizeObserver)new ResizeObserver(fit).observe(game);
soundUI();hud();fit();requestAnimationFrame(loop);
