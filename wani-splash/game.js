'use strict';
(()=>{
const $=id=>document.getElementById(id),app=$('app'),sea=$('sea').getContext('2d'),fx=$('fx').getContext('2d');
const pi=Math.PI,TAU=2*pi,rand=Math.random,sin=Math.sin,cos=Math.cos;
const clamp=x=>Math.min(1,Math.max(0,x)),ease=t=>1-(1-clamp(t))**3;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const atlas=new Image();
const images=Array.from({length:5},(_,i)=>{const img=new Image();img.src='toy'+i+'.png';return img});
let mode='title',modal='',w=0,h=0,unit=1,ratio=1,portrait=false,scene=null,initScene=false;
let time=0,last=performance.now(),elapsed=0,score=0,combo=0,maxCombo=0,hits=0,misses=0;
let next=0,prev=-1,counter=0,lastSec=0,msgEnd=0,paused='',resumeAt=0,saved=false,focusEl=null;
const slots=[],effects=[],duration=45;
const fmt=v=>v.toLocaleString('en-US');
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
let records=[];
try{records=JSON.parse(localStorage.getItem('wani.top5')||'[]').filter(a=>Number.isInteger(a.score)).slice(0,5)}catch(e){records=[]}
function layout(){
 w=app.clientWidth;h=app.clientHeight;portrait=w/h<=1.1;
 ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(2400000/(w*h)));
 unit=Math.min(w/1000,h/720);
 for(const c of [sea,fx]){c.canvas.width=Math.round(w*ratio);c.canvas.height=Math.round(h*ratio);c.setTransform(ratio,0,0,ratio,0,0)}
 if(scene)scene.resize(w,h,ratio);
 const cols=portrait?[2,3,2,3]:[3,4,3];
 let k=0;
 cols.forEach((count,r)=>{
  const gap=portrait?Math.min(w*.306,h*.225):Math.min(w*.226,h*.453);
  const y=portrait?[.309,.50,.69,.884][r]:[.376,.617,.864][r];
  for(let j=0;j<count;j++){
   let d=slots[k]||{id:k,seed:rand()*TAU,state:'empty',up:0,hit:0,kind:0,broken:false,cool:0};
   d.x=w*.5+(j-(count-1)/2)*gap*(.95+r*.029);d.base=d.y=y*h;
   d.face=d.x<w*.4?1:d.x>w*.6?-1:(k%2?-.4:.4);
   d.r=Math.min(gap*.415,h*(portrait?.093:.121))*(.94+r*.049);
   d.row=r;slots[k++]=d;
  }
 });
 effects.length=0;
}
function prepare(){
 if(initScene)return;initScene=true;
 try{scene=window.makeScene&&window.makeScene($('models'));if(scene)scene.resize(w,h,ratio)}
 catch(e){scene=null;$('models').hidden=true}
 if(!scene)atlas.src='views.webp';
 $('models').addEventListener('webglcontextlost',e=>{e.preventDefault();scene=null;atlas.src='views.webp';$('models').hidden=true});
}
window.addEventListener('resize',layout);
document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('contextmenu',e=>e.preventDefault());
layout();
const fullOk=document.fullscreenEnabled||document.webkitFullscreenEnabled;
function screen(s){
 mode=s;app.dataset.screen=s;
 const onTitle=s==='title',inRound=s==='play'||s==='count';
 $('title').hidden=!onTitle;$('hud').hidden=onTitle;
 $('hold').hidden=!inRound;$('zoom').hidden=!onTitle||!fullOk;
 $('audio').hidden=!(onTitle||inRound);
}
function say(label,len){
 let el=$('message');el.textContent=label;el.classList.remove('pop');msgEnd=time+len;
 if(label){void el.offsetWidth;el.classList.add('pop')}
}
function backTitle(){
 dismiss();saved=false;sound.stop();screen('title');say('',0);effects.length=0;
 app.classList.remove('fever');$('start').focus({preventScroll:true});
}
function begin(){
 dismiss();prepare();sound.stop();screen('count');app.classList.remove('fever');
 for(let d of slots)Object.assign(d,{state:'empty',cool:0,up:0,hit:0,broken:false});
 elapsed=-2.25;next=.03;prev=-1;counter=0;lastSec=45;
 score=combo=hits=maxCombo=misses=0;effects.length=0;
 $('sec').textContent='45';$('remaining').style.transform='scaleX(1)';update();
 say('3',.72);sound.cue('count');last=performance.now();
}
function update(){
 $('points').textContent=fmt(score);$('chain').textContent=combo;
 $('combo').hidden=combo<2;
}
function tick(dt){
 if(mode==='count'){
  let before=Math.ceil(-elapsed/.75);elapsed+=dt;
  if(elapsed>=0){dt=0;elapsed=0;screen('play');say('スタート！',.5);sound.play(0);sound.cue('go')}
  else if(before!==Math.ceil(-elapsed/.75)){say(String(Math.ceil(-elapsed/.75)),.72);sound.cue('count')}
 }
 if(mode==='finish'){
  elapsed+=dt;
  slots.forEach(d=>d.up=Math.max(0,d.up-dt*5));
  if(elapsed>=duration+1.25)result();
  return;
 }
 if(mode!=='play')return;
 elapsed+=dt;
 sound.sync(elapsed);
 let sec=Math.max(0,Math.ceil(duration-elapsed));
 if(sec!==lastSec){
  $('sec').textContent=sec;lastSec=sec;
  if(sec===10){app.classList.add('fever');say('フィーバー！',.65);burst(w*.5,h*.45,unit*100,'spark',25);sound.cue('sprint')}
  else if(sec<=5&&sec>0)sound.cue('tick');
 }
 $('remaining').style.transform='scaleX('+clamp(1-elapsed/duration)+')';
 if(elapsed>=duration){
  screen('finish');say('フィニッシュ！',1.18);sound.cue('finish');confetti();return;
 }
 for(let d of slots){
  d.y=d.base+sin(time*2.6+d.seed)*d.r*.026;
  if(d.state==='empty')continue;
  let a=elapsed-d.born;
  d.hit=clamp(1-(elapsed-d.punch)/.2);
  if(d.state==='live'){
   d.up=ease(a/.195)*(1+.12*sin(clamp(a/.37)*pi))+.026*sin(6.3*a);
   if(a>d.life){
    d.state='out';d.end=elapsed;d.initial=d.up;combo=0;misses++;update();
    sound.cue('dive',pan(d));burst(d.x,d.y,d.r,'water',6);
   }
  }else{
   d.up=d.initial*(1-ease((elapsed-d.end)/(d.state==='out'?.28:.3)));
   if(d.up<.012){d.up=0;d.state='empty';d.cool=elapsed+.15}
  }
 }
 if(elapsed>=next&&elapsed<duration-.53){
  const choices=slots.filter(d=>d.state==='empty'&&d.cool<=elapsed&&d.id!==prev);
  if(choices.length){
   let d=choices[Math.floor(rand()*choices.length)];
   let kind=(counter%9===4||sec<=10&&counter%5===2)?1:(counter%6===2&&counter>2)?2:0;
   if(elapsed>duration-1.3&&kind===2)kind=1;
   Object.assign(d,{born:elapsed,state:'live',kind,life:(1.95-.74*elapsed/duration)+(kind===2?.68:kind===1?.08:0),punch:-10,hit:0,broken:false,up:0});
   prev=d.id;counter++;sound.cue('show',pan(d));burst(d.x,d.y,d.r,'water',10);
  }
  next=elapsed+(sec<=10?.32+rand()*.096:(.89-elapsed*.0125)*(.92+rand()*.16));
 }
}
const pan=d=>(d.x/w-.5)*1.24;
function strike(d){
 if(mode!=='play'||modal||d.state!=='live'||elapsed-d.punch<.072)return;
 d.punch=elapsed;d.hit=1;
 const x=d.x,y=d.y-d.r*.88*d.up;
 effect('hammer',x,y,d.r,.235,{side:d.x>w*.76?-1:1});
 burst(x,y,d.r,'water',9);
 if(d.kind===2&&!d.broken){
  d.broken=true;d.life=Math.max(d.life,elapsed-d.born+.85);
  sound.cue('crack',pan(d));burst(x,y,d.r,'spark',6);
  effect('label',x,y-d.r*.52,d.r,.62,{text:'もう１回！',color:'#ffffff'});
  return;
 }
 d.state='hit';d.end=elapsed;d.initial=d.up;
 combo++;hits++;maxCombo=Math.max(combo,maxCombo);
 const add=(10+Math.min(5,Math.floor(combo/5))*2)*[1,5,3][d.kind]*(elapsed>=35?2:1);
 score+=add;update();sound.cue(d.kind===1?'gold':'bonk',pan(d),combo);
 burst(x,y,d.r,'spark',d.kind===1?21:9);
 effect('label',x,y-d.r*.48,d.r,.68,{text:'+'+add,color:d.kind===1?'#fff456':'#ffffff'});
 if(combo%10===0)effect('combo',w*.5,h*.23,unit*70,.74,{text:combo+' コンボ！',color:'#ffed28'});
}
function tap(x,y){
 if(mode!=='play'||modal)return;
 let best=1.22,dest=null,protectedHit=false;
 for(let d of slots){
  if(d.state==='empty')continue;
  const dx=(x-d.x)/d.r,dy=(y-d.y)/d.r;
  const val=(dx/1.08)**2+((dy+.8*d.up)/(.53+.64*d.up))**2;
  if(val<best&&d.up>.04){
   if(d.state!=='live'){protectedHit=true;continue}
   dest=d;best=val;
  }
 }
 if(dest)strike(dest);
 else if(!protectedHit){combo=0;update();sound.cue('miss',(x/w-.5)*1.2);burst(x,y,50*unit,'water',6);effect('ripple',x,y,68*unit,.36)}
}
function down(e){
 if(modal||e.target.closest('button')||mode!=='play')return;
 if(e.pointerType==='mouse'&&e.button!==0)return;
 e.preventDefault();sound.init();tap(e.clientX,e.clientY);
}
if(window.PointerEvent)app.addEventListener('pointerdown',down,{passive:false});
else{
 app.addEventListener('touchstart',e=>{if(!modal&&mode==='play'&&!e.target.closest('button')){e.preventDefault();sound.init();for(let p of e.changedTouches)tap(p.clientX,p.clientY)}},{passive:false});
 app.addEventListener('mousedown',down);
}
function dismiss(){
 $('dialog').hidden=true;modal='';$('content').innerHTML='';$('actions').innerHTML='';
 for(const el of document.querySelectorAll('.controls button,.corner button'))el.disabled=false;
 if(focusEl&&focusEl.isConnected)focusEl.focus({preventScroll:true});focusEl=null;
}
function answer(text,cls,fn,aria){
 const b=document.createElement('button');b.innerHTML=text;b.className=cls;
 if(aria)b.setAttribute('aria-label',aria);
 b.onclick=()=>{sound.init();sound.cue('tap');fn()};$('actions').appendChild(b);
}
function panel(id,heading,content,closable=true){
 if(!modal)focusEl=document.activeElement;
 modal=id;$('heading').textContent=heading;$('content').innerHTML=content;$('actions').innerHTML='';
 for(const el of document.querySelectorAll('.controls button,.corner button'))el.disabled=true;
 $('dialog').hidden=false;$('back').hidden=!closable;
 if(closable)$('back').focus({preventScroll:true});
}
function help(){
 panel('how','あそびかた','<p><em>45秒</em>でワニをたくさんタップ！</p><div class="rules">'+
 ['みどりのワニ','金のワニ','ヘルメット'].map((v,i)=>'<div class="rule"><canvas width="190" height="158" id="rule'+i+'"></canvas><b>'+v+'</b><em>'+['10 点','50 点','２回で 30 点'][i]+'</em></div>').join('')+
 '</div><p>５コンボごとに点数アップ！（25まで）<br>空ぶりや見のがしでコンボは０に。<br>さいごの<em>10秒</em>は得点が<em>２倍！</em></p>');
 for(let k=0;k<3;k++){
  const ctx=$('rule'+k).getContext('2d'),img=images[k];
  const paint=()=>ctx.drawImage(img,-5,k?-1:-16,200,200);
  if(img.naturalWidth)paint();else img.onload=paint;
 }
 answer(icon('play')+'スタート','mainBtn',begin);
}
function ranking(){
 panel('best','ランキング',records.length?records.map((a,i)=>'<div class="entry"><span>'+(i+1)+' 位</span><small>'+new Date(a.date).toLocaleDateString('ja-JP')+'</small><b>'+fmt(a.score)+' 点</b></div>').join(''):'<div class="empty">'+icon('cup')+'<br>まだ記録がないよ。<br>最初の１位をめざそう！</div>');
 answer(icon('play')+'スタート','mainBtn',begin);
}
function result(){
 mode='result';say('',0);
 const record=score>0&&(!records.length||score>records[0].score);
 let row={score,date:Date.now()};records.push(row);records.sort((a,b)=>b.score-a.score);records=records.slice(0,5);
 try{localStorage.setItem('wani.top5',JSON.stringify(records));saved=true}catch(e){saved=false}
 panel('result',record?'新記録！':'けっかはっぴょう', '<div class="bigScore">'+icon('cup')+'<strong>'+fmt(score)+'</strong>点</div><div class="medal '+(record?'record':'')+'">'+
 (record?'ハイスコア更新！':'ベスト　'+fmt(records[0].score)+' 点')+'</div><div class="stats"><div class="stat">たたいたワニ<b>'+hits+' 匹</b></div><div class="stat">最大コンボ<b>'+maxCombo+'</b></div></div>'+(!saved?'<small>記録は今回だけの保存です</small>':''),false);
 answer(icon('home'),'round',backTitle,'タイトルへ');answer('もう一度！','mainBtn',begin);
 $('actions').lastElementChild.focus({preventScroll:true});
}
function pause(which){
 if(modal||!['count','play'].includes(mode))return;
 paused=mode;resumeAt=elapsed;sound.stop();
 if(which==='mix'){mixer();return}
 panel('pause','ひとやすみ','<div class="bigScore">'+icon('star')+'<strong>'+fmt(score)+'</strong>点</div><p>のこり　'+Math.min(45,Math.ceil(45-elapsed))+' 秒</p>',false);
 answer(icon('home'),'round',backTitle,'タイトルへ');answer(icon('play')+'つづける','mainBtn',closePanel);
 $('actions').lastElementChild.focus({preventScroll:true});
}
function closePanel(){
 if(modal==='result'){backTitle();return}
 if(modal==='mix')sound.stop();
 dismiss();
 if(paused==='play'&&mode==='play')sound.play(resumeAt);
 paused='';last=performance.now();
}
function audioIcon(){
 const s=sound.settings;$('soundIcon').setAttribute('href',s.mute||(!s.bgm&&!s.se)?'#quiet':'#speaker');
}
function mixer(){
 let s=sound.settings;
 panel('mix','サウンド','<div class="mix">'+[['bgm','音楽'],['se','効果音']].map(a=>'<label>'+a[1]+'<input type="range" min="0" max="100" value="'+s[a[0]]+'" id="'+a[0]+'"></label>').join('')+'<button id="mute"></button></div>');
 const refresh=()=>{audioIcon();$('mute').innerHTML=s.mute?icon('speaker')+'音を出す':icon('quiet')+'音を消す'};
 for(let id of ['bgm','se']){
  $(id).oninput=e=>{s[id]=Number(e.target.value);s.mute=false;sound.volume();refresh()};
  $(id).onchange=()=>{if(id==='se')sound.cue('bonk');else if(mode==="title")sound.play(0)};
 }
 $('mute').onclick=()=>{s.mute=!s.mute;if(!s.mute&&s.bgm+s.se===0){s.bgm=74;s.se=82;$('bgm').value=74;$('se').value=82}sound.volume();refresh();sound.cue('tap')};refresh();
 answer('ＯＫ','mainBtn',closePanel);
}
function bind(id,fn){$(id).onclick=()=>{sound.init();sound.cue('tap');fn()}}
bind('start',begin);bind('how',help);bind('best',ranking);bind('back',closePanel);
bind('audio',()=>mode==='title'?mixer():pause('mix'));
bind('hold',()=>pause('pause'));
bind('zoom',async()=>{
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else await (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement);
 }catch(e){$('zoom').hidden=true}
});
function fullscreenChanged(){
 let on=!!(document.fullscreenElement||document.webkitFullscreenElement);
 $('zoomIcon').setAttribute('href',on?'#less':'#full');$('zoom').setAttribute('aria-label',on?'全画面を終了':'全画面表示');layout();
}
document.addEventListener('fullscreenchange',fullscreenChanged);document.addEventListener('webkitfullscreenchange',fullscreenChanged);
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause('pause');sound.stop()}last=performance.now()});
window.addEventListener('pagehide',()=>{pause('pause');sound.stop()});
window.addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.key==='Escape'){
  if(modal){sound.init();closePanel()}else pause('pause');
 }
 if(!modal&&mode==='play'&&/^[0-9]$/.test(e.key)){sound.init();const d=slots[(Number(e.key)+9)%10];strike(d)}
});
// The two transparent canvases keep particles in front of the toys and the ripples behind them.
function ellipse(c,x,y,a,b,color,width=0){
 c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);
 if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
}
function star(c,x,y,size,rotation,color,points=5){
 c.save();c.translate(x,y);c.rotate(rotation);c.beginPath();
 for(let i=0;i<points*2;i++){
  let r=i%2?size*(points===5?.54:.21):size;
  c.lineTo(sin(pi*i/points)*r,-cos(pi*i/points)*r);
 }
 c.closePath();c.lineJoin='round';c.lineWidth=.15*size;c.strokeStyle='#ffffff';c.stroke();c.fillStyle=color;c.fill();c.restore();
}
function effect(type,x,y,r,life,other={}){
 effects.push(Object.assign({type,x,y,r,life,t:time},other));
}
function burst(x,y,r,type,count){
 for(let i=0;i<(reduced?count*.33:count);i++){
  const a=TAU*i/count+rand()*.48,val=r*(.46+rand()*.91);
  effect(type,x,y,r*(.055+rand()*.093),.36+rand()*.28,{vx:cos(a)*val,vy:(sin(a)*.54-1)*val,fall:val*1.58,a});
 }
}
function confetti(){
 for(let i=0;i<(reduced?18:85);i++){
  effect('confetti',rand()*w,-rand()*h*.32,unit*(7+rand()*6),1.4+rand()*1.3,{vx:rand()*w*.23-w*.115,a:rand()*6,color:['#fff349','#ff6e35','#fff','#ff5685','#1ac7ff','#69ed42'][i%6]});
 }
}
function mallet(x,y,r,side,p){
 let c=fx;c.save();c.translate(x,y);c.scale(side*r,r);
 c.rotate(.68-.81*sin(p*pi));c.translate(0,-.29+.26*sin(p*pi));
 c.rotate(-.6);
 c.lineCap='round';c.strokeStyle='#7a330e';c.lineWidth=.165;c.beginPath();c.moveTo(0,0);c.lineTo(0,1.02);c.stroke();
 c.lineWidth=.119;c.strokeStyle='#ffad30';c.stroke();
 c.lineWidth=.048;c.strokeStyle='#ffe785';c.stroke();
 const grad=c.createLinearGradient(0,-.28,0,.29);grad.addColorStop(0,'#ffb644');grad.addColorStop(.31,'#ff4538');grad.addColorStop(.76,'#e51b38');grad.addColorStop(1,'#981733');
 c.fillStyle=grad;c.fillRect(-.4,-.28,.8,.56);
 for(let i of [-1,1]){
  ellipse(c,i*.405,0,.129,.305,'#ca2a28');ellipse(c,i*.434,-.015,.12,.302,'#ffcd1d');
  ellipse(c,i*.465,-.015,.117,.25,'#fff58e');
 }
 star(c,0,0,.176,.05,'#ffea19');c.restore();
}
function drawEffects(){
 const c=fx;c.clearRect(0,0,w,h);
 for(let j=effects.length-1;j>=0;j--){
  let o=effects[j],p=(time-o.t)/o.life;if(p>=1){effects.splice(j,1);continue}
  let {x,y,r}=o;c.save();c.globalAlpha=clamp((1-p)*3.6);
  if(o.type==='ripple'){ellipse(c,x,y,r*(.25+p),r*(.17+p*.48),'#fff',3*unit)}
  else if(o.type==='water'||o.type==='spark'){
   x+=o.vx*p;y+=o.vy*p*1.83+o.fall*p*p;
   if(o.type==='spark'){star(c,x,y,r*(1.38-p*.45),o.a+p*4,'#ffde10')}
   else{
    c.translate(x,y);c.rotate(o.vx/85);ellipse(c,0,0,r*.65,r,'#6beaff');ellipse(c,0,0,r*.65,r,'#fff',r*.12);
    ellipse(c,-r*.18,-r*.41,r*.23,r*.37,'#fff');
   }
  }else if(o.type==='confetti'){
   c.translate(x+p*o.vx+sin(o.a+p*13)*20,y+1.5*p*h);c.rotate(p*12);c.fillStyle=o.color;c.fillRect(-r*.42,-r,r*.94*cos(p*18),r*1.98);
  }else if(o.type==='hammer'){
   if(!reduced)mallet(x,y,r*.92,o.side,p);
  }else{
   let size=r*(o.type==='combo'?.66:o.text.length>=5?.32:.51);
   const scale=.62+.38*ease(p*6)+.15*sin(pi*clamp(p*3));
   c.textAlign='center';c.textBaseline='middle';c.font=size+'px pop,sans-serif';c.lineJoin='round';
   c.translate(x,Math.max(size*.9,y-r*.82*ease(p)));c.scale(scale,scale);c.rotate(-.09);
   c.lineWidth=size*.22;c.strokeStyle=o.type==='combo'?'#c33506':'#004c96';c.strokeText(o.text,0,0);
   c.fillStyle=o.color;c.fillText(o.text,0,0);
  }
  c.restore();
 }
}
function fallback(c,d){
 if(!images[3].naturalWidth)return;
 c.save();c.translate(d.x,d.y);c.scale(d.r,d.r);
 const view=atlas.complete&&atlas.naturalWidth>0;
 const art=(n,j)=>{if(view)c.drawImage(atlas,j*320,n*320,320,320,-1.4,-2.175,2.8,2.8)};
 const ring=()=>{if(view)art(4,Math.floor(d.seed*11/TAU));else c.drawImage(images[3],-1.4,-2.175,2.8,2.8)};
 ring();
 const toy=images[d.kind===2&&d.broken?4:d.kind];
 if(d.up>.012&&toy.naturalWidth){
  c.save();c.rotate(.06*sin(time*3+d.seed)+d.hit*.2*d.face);
  c.scale(.5+.5*d.up,d.up*(1-.3*d.hit));
  const turn=Math.round(5+2.53*d.face+2.37*sin(d.seed+time*2.4));
  if(view)art(d.kind===2&&d.broken?3:d.kind,turn);
  else c.drawImage(toy,-1.4,-2.175,2.8,2.8);
  c.restore();
  c.beginPath();c.rect(-1.3,.31,2.6,.5);c.clip();ring();
 }
 c.restore();
}
function water(){
 const c=sea;c.clearRect(0,0,w,h);
 for(let d of slots){
  let {x,y,r,seed}=d;
  c.save();c.translate(x,y);c.scale(r,r);
  c.save();c.scale(1,.52);
  const shadow=c.createRadialGradient(.056,.086,.85,.056,.086,1.19);
  shadow.addColorStop(0,'#03567755');shadow.addColorStop(.65,'#00497c98');shadow.addColorStop(1,'#00497300');
  ellipse(c,.056,.086,1.19,1.19,shadow);
  const water=c.createLinearGradient(0,-.64,0,.63);
  water.addColorStop(0,'#005790bb');water.addColorStop(.65,'#0dcacf33');water.addColorStop(1,'#6effef56');
  ellipse(c,0,0,.91,.91,water);
  if(d.up>.01){
   const contact=c.createRadialGradient(.02,.116,0,.02,.116,.76);
   contact.addColorStop(0,'#013e5299');contact.addColorStop(.52,'#035b755f');contact.addColorStop(1,'#04879300');
   ellipse(c,.02,.116,.76,.76,contact);
  }
  c.restore();
  c.strokeStyle='#ceffffa6';c.lineWidth=.017;
  const shimmer=(time*.92+seed)%1;
  c.globalAlpha=1-shimmer;
  c.beginPath();c.ellipse(0,.068,.42+.33*shimmer,.11+.126*shimmer,0,.26,2.77);c.stroke();
  c.globalAlpha=1;
  c.lineCap='round';
  for(let i=0;i<3;i++){
   const a=((time*.66+i/3+seed)%1),size=1+a*.43;
   c.globalAlpha=(1-a)*.88;
   c.strokeStyle='white';c.lineWidth=.018+.024*(1-a);
   for(let j=0;j<3;j++){
    const angle=time*.17+seed+i*1.8+2.09*j;
    c.beginPath();c.ellipse(0,.05,size,.52*size,0,angle,angle+1.08+.19*sin(time*2+seed));c.stroke();
   }
  }
  c.globalAlpha=1;
  if(d.kind===1&&d.up>.08){
   const glow=c.createRadialGradient(0,-.84,.4,0,-.84,1.44);
   glow.addColorStop(0,'#fff6a0');glow.addColorStop(.54,'#ffe83a88');glow.addColorStop(1,'#fff6a000');
   ellipse(c,0,-.84,1.44,1.44,glow);
   for(let i=0;i<6;i++){
    let a=i*pi/3+time*.66;star(c,1.079*cos(a),-.9+.91*sin(a),.109+.04*sin(time*12+i),a,'#fff899',4);
   }
  }
  c.restore();
  if(!scene)fallback(c,d);
 }
 for(let i=0;i<26;i++){
  const k=sin(time*1.64+i*4.12);
  if(k>.36){c.globalAlpha=.72*(k-.36);star(c,w*((i*.618+.22)%1),h*(.265+(i*.2787)% .72),unit*7,0,'#fff',4)}
 }
 c.globalAlpha=1;
 if(scene)try{scene.paint(slots,time)}catch(e){scene=null;atlas.src='views.webp';$('models').hidden=true}
}
function gleams(){
 const c=fx;c.clearRect(0,0,w,h);if(reduced)return;
 const layout=portrait?[[.33,.08],[.72,.16],[.18,.25],[.63,.37],[.80,.56],[.16,.65],[.82,.85]]:[[.17,.202],[.476,.18],[.457,.446],[.079,.466],[.686,.306],[.908,.247],[.892,.796],[.60,.716],[.47,.848]];
 layout.forEach(([x,y],i)=>{
  let p=(time*.42+i*.391)%1;
  if(p<.35){c.globalAlpha=sin(pi*p/.35)*.91;star(c,x*w,y*h,unit*(5+12*sin(p/.35*pi)),.5*p,'white',4)}
 });
 for(let i=0;i<16;i++){
  const p=(time*.31+i*.618)%1,sg=i%2===0?1:-1;
  const y=(portrait?.63:.887)*h-4*p*(1-p)*h*(.05+i%5*.013),x=(portrait?.50:.716)*w+sg*w*(.11+p*.16+i%3*.022);
  const r=(2+i%4*1.7)*unit;
  c.globalAlpha=sin(pi*p)*.81;ellipse(c,x,y,r,r*1.18,'#8bf7ff8c');ellipse(c,x,y,r,r*1.18,'#fff',unit*1.4);ellipse(c,x-r*.22,y-r*.5,r*.21,r*.28,'#fff');
 }
 c.globalAlpha=1;
}
let lastTitle=0;
function frame(now){
 requestAnimationFrame(frame);
 if(document.hidden||modal){last=now;return}
 let dt=Math.max(0,(now-last)/1000);last=now;
 if(mode==='play'&&dt>1.4){pause('pause');return}
 time+=dt;
 if(mode==='title'){
  if(now-lastTitle>33){gleams();lastTitle=now}return;
 }
 tick(dt);
 if(mode==='result')return;
 water();drawEffects();
 if(time>msgEnd&&$('message').textContent)$('message').textContent='';
}
screen('title');audioIcon();requestAnimationFrame(frame);
})();
