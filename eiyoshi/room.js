'use strict';
const $ = id => document.getElementById(id);
const room=$('room'), actor=$('actor'), sprite=$('sprite'), balloon=$('balloon'), words=$('words');
const random=(a,b)=>a+Math.random()*(b-a);
const pick=list=>list[Math.floor(random(0,list.length))];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const settings={
  get night(){try{return localStorage.getItem('eiyo.night')==='yes'}catch{return false}},
  set night(v){try{localStorage.setItem('eiyo.night',v?'yes':'no')}catch{}}
};
// Height in room units, alignment correction, accessible description.
const poses={
  idle:[50,0,'膝を抱えてひと休み'],sit:[50,0,'ひと休み'],blink:[50,0,'うとうと'],
  // The ponytail changes the silhouette. Keep her feet in the same spot on the rug.
  untie:[49.7,2.8,'髪ゴムに手をかける'],loose:[48.1,1.3,'長い髪をほどく'],
  gather:[48.2,1.9,'髪ゴムをくわえて髪を集める'],lift:[49.5,7.7,'両手で髪を持ち上げる'],
  tie:[48,8.6,'ポニーテールをきゅっと結ぶ'],pat:[49.7,6.4,'結び目を押さえてにっこり'],
  slipped:[50,.45,'メガネがずり落ちる'],bridge:[50,.45,'指でメガネを押し上げる'],adjust:[50,.45,'メガネの位置を直す'],
  cup:[50,.45,'両手でマグカップを包む'],tea:[50,.45,'温かいお茶をひとくち'],warm:[50,.45,'ほっとして微笑む'],
  yawn:[50,0,'あくび'],surprise:[49.5,0,'びっくり'],shy:[50,0,'目をそらして赤くなる'],blush:[50,0,'両手でほっぺを包んでにっこり'],
  rice:[50,0,'おにぎりを受け取る'],bite:[50,0,'ひとくち食べる'],chew:[50,0,'もぐもぐ'],
  cheers:[50,-6,'ビールで乾杯'],sip:[50,-3,'ビールをごくごく'],tipsy:[50,0,'ほろ酔いでゆらゆら'],
  phone:[36,0,'スマホを眺める'],scroll:[36,-4,'スマホを見てにっこり'],flat:[32,0,'ぺたんと寝転がる'],
  roll:[30.5,0,'仰向けでごろごろ'],pillow:[33,0,'まくらでうとうと'],sleep:[33,0,'すやすや'],
  w1:[60,1,'歩く'],w2:[60,0,'歩く'],w3:[60,1,'歩く'],w4:[60,0,'歩く'],
  stand:[61,0,'立つ'],stretch:[62,0,'大きく伸びる'],lean:[61,0,'ぐーっと伸びる'],crouch:[52,0,'しゃがむ']
};
const images={};
for(const name of Object.keys(poses)){
  const img=new Image();
  img.src='art/'+name+(name==='idle'?'.gif':'.webp');
  images[name]=img;
}
let pose='idle', x=.50, facing=1, clock=0, events=[], motion=null, night=false;
let scene='idle', bubblesUntil=0, lastFrame=0, quiet=false, loveCount=0, lastLove=-1e5, lastDrink=-1e5, lastMeal=-1e5;
let plan=[], direction=-1, lastLine='', noticeTimer, lastTea=-Infinity, lastTie=-Infinity;
const unit=()=>Math.min(room.clientHeight,room.clientWidth*(room.clientHeight>room.clientWidth?1.12:.76))*.01;
const portrait=()=>room.clientWidth<=room.clientHeight;
const actionKeys=['food','drink','love'];
const low=p=>['flat','roll','phone','scroll','pillow','sleep'].includes(p);
const tall=p=>['w1','w2','w3','w4','stand','stretch','lean'].includes(p);
function px(n){return n*unit()+'px'}
function position(at){
  x=clamp(at,portrait()?.432:.218,portrait()?.568:.782);
  actor.style.left=(x*100)+'%';
}
function fitBalloon(){
  balloon.style.marginLeft='';balloon.style.marginRight='';balloon.style.marginBottom='';
  const flip=x>(scene==='hair'?.46:.55);
  balloon.classList.toggle('flip',flip);
  const box=balloon.getBoundingClientRect(),width=room.clientWidth;
  const pad=Math.max(12,width*.028);
  const shift=clamp(0,pad-box.left,width-pad-box.right);
  if(flip)balloon.style.marginRight=-shift+'px';
  else balloon.style.marginLeft=shift+'px';
  let ceiling=10;
  if(!quiet){
    for(const el of [document.querySelector('h1'),$('tools')]){
      let b=el.getBoundingClientRect();
      if(box.right+shift>b.left && box.left+shift<b.right)ceiling=Math.max(ceiling,b.bottom+9);
    }
  }
  if(box.top<ceiling)balloon.style.marginBottom=box.top-ceiling+'px';
}
function show(name,dir=1,bob=0){
  if(reduced.matches&&name==='idle')name='sit';
  let [height,dx,desc]=poses[name];
  if(pose!==name||facing!==dir){
    pose=name;facing=dir;
    actor.dataset.pose=name;
    actor.classList.toggle('low',low(name));
    actor.classList.toggle('tall',tall(name));
    actor.style.setProperty('--size','calc('+height+' * var(--unit))');
    actor.style.setProperty('--side',dir);
    actor.style.setProperty('--dx',dx*dir+'%');
    sprite.src=images[name].src;
    sprite.alt=desc;
    if(balloon.classList.contains('saying'))fitBalloon();
  }
  actor.style.setProperty('--bob',reduced.matches?'0px':px(bob));
}
function say(line,ms=3400){
  if(Array.isArray(line))line=pick(line.filter(v=>v!==lastLine))||line[0];
  if(!line){silence();return}
  words.textContent=lastLine=line;
  balloon.classList.add('saying');
  fitBalloon();bubblesUntil=clock+ms;
}
function silence(){balloon.classList.remove('saying');bubblesUntil=0}
function notice(line,ms=2100){
  clearTimeout(noticeTimer);$('notice').textContent=line;$('notice').classList.add('show');
  noticeTimer=setTimeout(()=>$('notice').classList.remove('show'),ms);
}
function setToggle(id,value,labels){
  const el=$(id);el.setAttribute('aria-pressed',String(value));
  el.title=labels[Number(value)];el.setAttribute('aria-label',el.title);
}
function setNight(v){
  night=v;room.classList.toggle('night',v);radio.night(v);
  setToggle('time',v,['夜にする','朝にする']);
  document.querySelector('meta[name=theme-color]').content=v?'#814339':'#ffe1a7';
}
setNight(settings.night);
const dust=$('dust');
for(let i=0;i<29;i++){
  const p=document.createElement('i');
  let size=random(.23,.74);
  p.style.cssText='width:'+size+'vh;height:'+size+'vh;left:'+random(7,95)+'%;top:'+random(14,88)+'%;animation-duration:'+random(6,16)+'s;animation-delay:-'+random(0,13)+'s';
  dust.append(p);
}
// A single virtual clock is paused with the page. Starting an interaction cancels
// the previous plan, so old speech cannot interrupt a new reaction.
function after(ms,fn){events.push({when:clock+ms,fn});events.sort((a,b)=>a.when-b.when)}
function begin(name){
  events=[];motion=null;scene=name;silence();
  actor.dataset.scene=name;
  $('effects').replaceChildren();
}
function sequence(entries){
  for(const [at,frame,line,duration,fx] of entries){
    const play=()=>{
      if(typeof frame==='function'){frame();return}
      if(frame)show(frame);
      if(line!==undefined)say(line,duration);
      if(fx)fx();
    };
    if(at===0)play();else after(at,play);
  }
}
function mote(type,dx,up,size,color,delay=0,ms=1800,drift=0){
  if(reduced.matches&&delay>180)return;
  const p=document.createElement('span');
  p.className='fx';p.style.left=px(dx);p.style.bottom=px(up);p.style.fontSize=px(size);p.style.color=color;
  if(type==='heart'){let heart=new Image();heart.src='art/heart.webp';heart.alt='';p.append(heart)}
  else p.textContent=type;
  $('effects').append(p);
  const tilt=random(-17,17),move=reduced.matches?1:12;
  const anim=p.animate([
    {transform:'translate(-50%,0) scale(.32) rotate('+tilt+'deg)',opacity:0},
    {transform:'translate(-50%,-2vh) scale(1.07) rotate('+(-tilt*.4)+'deg)',opacity:1,offset:.24},
    {transform:'translate(calc(-50% + '+drift*.5+'vh),-'+move*.64+'vh) scale(1) rotate('+tilt+'deg)',opacity:1,offset:.64},
    {transform:'translate(calc(-50% + '+drift+'vh),-'+move+'vh) scale(.72) rotate('+tilt*.4+'deg)',opacity:0}
  ],{duration:ms,delay,fill:'both',easing:'ease-out'});
  anim.onfinish=()=>p.remove();
}
function popHearts(many=false){
  const side=x>.55?1:-1;
  const heartGroup=[[19,33,7.2],[12,43,5.8],[23,23,4.4],[3,49,4.6],[-18,30,5.6],[-8,46,4]];
  heartGroup.slice(0,many?6:3).forEach(([d,y,s],i)=>mote('heart',d*side,y,s,'',i*260,2350+150*i,side*random(-4,5)));
}
function shine(){
  [-18,18,-23,20].forEach((d,i)=>mote('✦',d,26+i*3,i===0?6:4,'#ffb122',i*260,1560,d*.13));
}
function doze(){
  if(pose!=='sleep')return;
  for(let i=0;i<3;i++)mote('z',-23+i*4.2,25+i*3.6,4.8+i*1.2,night?'#ffd68c':'#695144',i*540,2800,3);
  after(4020,doze);
}
function rest(ms,line){
  begin('idle');show('idle');if(line)say(line,Math.min(ms-250,4200));
  after(ms,advance);
}
function wake(){
  if(pose==='sleep'||pose==='pillow')return [[0,'pillow','…ん？',600],[570,'yawn','']];
  if(low(pose))return [[0,'flat',''],[300,'crouch']];
  if(tall(pose))return [[0,'crouch','']];
  return [];
}
function care(key){
  const interrupted=scene, finishingHair=scene==='hair'&&pose==='pat', start=wake();
  const t=start.length>1?(start[0][1]==='pillow'?950:520):start.length?260:0;
  const drunk=clock-lastDrink<25000, full=clock-lastMeal<24000;
  begin(key);sequence(start);
  const btn=$(key);btn.classList.add('pressed');setTimeout(()=>btn.classList.remove('pressed'),145);
  if(key==='love'){
    loveCount=clock-lastLove<25000?loveCount+1:1; lastLove=clock;
    if(interrupted==='love')popHearts(true);
    sequence([
      [t,'surprise',loveCount>1?'…また？':'…えっ？',750,()=>radio.fx('talk')],
      [t+740,'shy',finishingHair?'…似合ってる？':drunk?'お酒のせいだし。':loveCount>1?'ちょ、ずるい…':['急に、なに…','…見ないでよ。','顔、赤くないし。'],1510,()=>popHearts()],
      [t+2340,'blush',loveCount>=3?'…わたしも。':['…うれしい。','えへへ…','…ありがと。'],2900,()=>{popHearts(true);radio.fx('heart')}],
      [t+5390,'shy',''],[t+6630,()=>rest(4600,'…にやけてないし。')]
    ]);
  }else if(key==='food'){
    lastMeal=clock;
    sequence([
      [t,'rice',full?'別腹、あるよ。':drunk?'しめのおにぎり！':['いただきます。','…しゃけ？','わ、好きなやつ。'],1450,()=>radio.fx('rice')],
      [t+1570,'bite','ぱくっ。',730,()=>radio.fx('snack')],
      [t+2420,'chew','もぐもぐ…',2150,shine],
      [t+4820,'blush',['おいし。','ごちそうさま。','…しあわせ。'],2300,()=>radio.fx('spark')],
      [t+7350,'idle',''],[t+8630,()=>teaTime(true)]
    ]);
  }else{
    lastDrink=clock;
    sequence([
      [t,'cheers',drunk?'もう、ほろほろ…':['おつかれさま〜','かんぱ〜い。'],1620,()=>{radio.fx('toast');shine()}],
      [t+1730,'sip','ごく、ごく…',1800],
      [t+3710,'tipsy',['ぷはぁ〜。','…しみるぅ。'],2200,()=>{mote('♪',-17,32,7,'#ee9360',0,2600,-3);radio.fx('spark')}],
      [t+6200,'tipsy',['よってないってぇ。','なんか、ふわふわ。','…ほっぺ、あつい。'],3250,()=>{mote('♬',-20,34,6,'#ed7f77',0,2100,-2);mote('♪',-16,38,5,'#d78839',800,2700,4)}],
      [t+10100,'yawn','ふぁ…',1200],[t+11600,()=>nap(true)]
    ]);
  }
}
function walk(target,called=false){
  let wasLow=low(pose);begin('walk');
  let dist=target-x;
  if(Math.abs(dist)<.035){rest(4100,called?'ここでいい？':'…ついた。');return}
  const dir=dist>0?-1:1;
  const duration=clamp(Math.abs(dist)*room.clientWidth/unit()*62,1250,6200);
  const start=wasLow?990:680;
  sequence([
    [0,wasLow?'flat':'crouch',called?'よいしょ…':'',550],
    [start-530,'crouch',''],[start-290,'stand'],
    [start,()=>{silence();motion={start:clock,from:x,to:target,duration,dir}}],
    [start+duration,()=>{motion=null;position(target);show('stand')}],
    [start+duration+550,'crouch'],[start+duration+900,()=>rest(called?5600:3100,called?['はい、到着。','ここ、落ち着く。','…呼んだ？']:null)]
  ]);
}
function move(){
  const m=motion, p=clamp((clock-m.start)/m.duration,0,1);
  const span=m.duration/Math.max(4,Math.round(m.duration/960)*4);
  const stride=(clock-m.start)/span;
  position(m.from+(m.to-m.from)*p);
  const idx=Math.floor(stride)%4;
  show(['w1','w2','w3','w4'][idx],m.dir,-Math.pow(Math.sin(stride*Math.PI),2)*.97);
}
function phone(){
  begin('phone');
  sequence([
    [0,'flat'],[850,'phone',['ちょっとだけ…','何分たったっけ。','あと１本だけ。'],3200],
    [3610,'scroll'],[4110,'phone'],[6590,'scroll','…ふふっ。',1700],
    [7560,'phone'],[10100,'scroll'],[10500,'phone'],[12500,'flat','',0],
    [13800,'sit'],[14500,()=>glasses(false)]
  ]);
}
function retie(byTap=false){
  begin('hair');lastTie=clock;
  sequence([
    [0,'untie',byTap?'…髪、気になる？':['ちょっと、髪…','ゴム、ゆるんだ。'],1960],
    [770,'loose'],
    [2250,'gather',''],
    [2980,'lift'],
    [3910,'tie',undefined,0,()=>radio.fx('tap')],
    [4590,'pat',byTap?'…どう？':['よし。','ん、すっきり。'],2060],
    [6930,()=>rest(3300)]
  ]);
}
function glasses(byTap=false){
  begin('glasses');
  sequence([
    [0,'slipped',byTap?'…ずれてる？':'あれ…',1320],
    [1370,'bridge','',0,()=>radio.fx('tap')],
    [1980,'adjust',byTap?'…ありがと。':'見えた。',1460],
    [3600,()=>rest(2850)]
  ]);
}
function teaTime(afterMeal=false){
  begin('tea');lastTea=clock;
  sequence([
    [0,'cup',afterMeal?'食後のお茶〜。':night?'あったまろ。':['お茶にしよ。','ひと休み。'],2200],
    [2550,'tea',''],
    [4100,'warm',['はぁ〜…','…ほっとする。','おいし。'],2040],
    [6580,'cup',''],[7980,'tea'],[9160,'warm',undefined,0,()=>mote('♪',-16,29,5.3,'#dc9554',0,1850,-3)],
    [11040,()=>rest(2850)]
  ]);
}
function stretch(){
  begin('stretch');
  sequence([[0,'crouch'],[380,'stand'],[1100,'stretch','ん〜〜っ。',1600],[2520,'lean'],[4080,'stretch'],[4830,'stand'],[5830,'crouch'],[6260,()=>rest(3200)]]);
}
function lounge(){
  begin('roll');
  sequence([[0,'flat',['もう動けません。','床と、なかよし。','…つかれた。'],3200],[3400,'roll',''],[5600,'pillow','ごろごろ…',1950],
    [8070,'roll',''],[10100,'flat'],[12000,()=>rest(3500)]]);
}
function nap(tipsy=false){
  begin('nap');let wakeAt=tipsy?14500:night?26300:17500;
  sequence([
    [0,'pillow',tipsy?'…もう、むりぃ。':['あと５分だけ…','冬眠したい…','ちょっと寝る。'],2900],
    [3100,'sleep','',0,doze],[wakeAt,'pillow'],[wakeAt+1350,'yawn','ふあぁ…',1500],
    [wakeAt+3250,()=>rest(4300)]
  ]);
}
function stroll(){
  direction=x<.41?1:x>.59?-1:-direction;
  walk(.5+direction*(portrait()?.064:random(.139,.214)));
}
function advance(){
  if(!plan.length){
    plan=night?[teaTime,nap,stretch,stroll,phone,lounge,stroll,retie]
              :[phone,stroll,teaTime,lounge,stretch,stroll,nap,retie];
    if(!night&&Math.random()<.5)[plan[3],plan[4]]=[plan[4],plan[3]];
  }
  const fn=plan.shift();
  // Avoid repeating a gesture immediately after a tap or a meal.
  if((fn===teaTime&&clock-lastTea<63000)||(fn===retie&&clock-lastTie<46000))return advance();
  fn();
}
function chat(){
  radio.fx('talk');
  if(scene==='hair'){
    if(pose==='pat'){care('love');return}
    say(pose==='lift'||pose==='gather'?'…んむ。':'ちょっと待って。',1250);return;
  }
  if(scene==='tea'){say(pose==='tea'?'…あつっ。':'きみも飲む？',1960);return}
  if(scene==='glasses'){say('ちゃんと見えてるよ。',1850);return}
  if(pose==='sleep'||pose==='pillow'){
    begin('nap');show('pillow');say('…あと５分。',2500);
    after(2700,()=>{silence();show('sleep');doze()});after(12800,()=>rest(4800,'…おはよ。'));return;
  }
  if(scene==='drink'&&pose==='tipsy'){say(['しらふ、だよぉ。','…んふふ。'],2550);popHearts();return}
  if(actionKeys.includes(scene)){say(({food:'…ひとくちいる？',love:'も、もうっ…',drink:'おつかれ〜。'})[scene],2300);if(scene==='love')popHearts();return}
  if(scene==='phone'){say('…のぞいた？',2600);return}
  if(scene==='roll'){say('ここ、あいてるよ。',2800);return}
  begin('talk');show('surprise');say('ん？',870);
  after(950,()=>{show('idle');say(['さあね…','きみも休めば？','そこ、座る？','今日もおつかれ。','…なんか用？','ぼーっとしてた。'],3350)});
  after(5280,()=>rest(3600));
}
function tick(t){
  if(document.hidden){lastFrame=0;return}
  t=performance.now();
  if(lastFrame)clock+=t-lastFrame;
  lastFrame=t;
  while(events.length&&events[0].when<=clock){events.shift().fn()}
  if(motion)move();
  if(bubblesUntil&&clock>=bubblesUntil)silence();
  // Only walking needs a continuous display-rate callback.
  if(motion)frameId=requestAnimationFrame(tick);
  else timerId=setTimeout(tick,Math.max(18,Math.min(96,(events[0]?.when??clock+96)-clock)));
}
let frameId,timerId;
document.addEventListener('visibilitychange',()=>{
  cancelAnimationFrame(frameId);clearTimeout(timerId);lastFrame=0;
  if(!document.hidden)frameId=requestAnimationFrame(tick);
});
$('floor').addEventListener('click',e=>{
  const target=clamp(e.clientX/room.clientWidth,portrait()?.433:.235,portrait()?.567:.765);
  const ring=document.createElement('div');ring.className='ring';ring.style.left=target*100+'%';ring.style.top='var(--seat)';
  room.append(ring);setTimeout(()=>ring.remove(),770);
  radio.fx('tap');walk(target,true);
});
// The top of her head and the ponytail are touch targets when she is sitting.
// Keep the usual talk action for all other taps and keyboard activation.
function atRest(){return scene==='idle'||scene==='talk'}
function touchPet(e){
  if(e.detail&&atRest()){
    const b=sprite.getBoundingClientRect();
    const u=(e.clientX-b.left)/b.width, v=(e.clientY-b.top)/b.height;
    if(v<.35||(u>.73&&v<.69)){retie(true);return}
    if(u>.09&&u<.72&&v>=.37&&v<.55){glasses(true);return}
  }
  chat();
}
$('pet').addEventListener('click',touchPet);
for(const key of actionKeys)$(key).addEventListener('click',()=>care(key));
$('time').addEventListener('click',()=>{
  setNight(!night);settings.night=night;plan=[];radio.fx(night?'moon':'sun');
  if(scene==='idle')say(night?'もう夜かぁ。':'まぶし…',2600);
});
$('audio').addEventListener('click',async()=>{
  try{const on=await radio.toggle();setToggle('audio',on,['音を出す','音を消す'])}catch{notice('この端末では音を再生できません')}
});
function watch(on){
  quiet=on;room.classList.toggle('watching',on);$('restore').hidden=!on;
  for(const el of [$('care'),$('tools'),$('pet')])el.inert=on;
  if(on){
    notice('画面をタップするとボタンが戻ります',2800);
    if(document.fullscreenEnabled&&room.requestFullscreen){
      try{room.requestFullscreen({navigationUI:'hide'}).catch(()=>{})}catch{}
    }
  }else{
    $('notice').classList.remove('show');
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  }
}
$('watch').addEventListener('click',()=>watch(true));
$('restore').addEventListener('click',()=>watch(false));
document.addEventListener('fullscreenchange',()=>{if(quiet&&!document.fullscreenElement)watch(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&quiet){watch(false);return}
  if(quiet||e.repeat||e.ctrlKey||e.altKey||e.metaKey||!atRest())return;
  switch(e.key.toLowerCase()){
    case 'h':retie(true);break;
    case 'g':glasses(true);break;
    case 't':teaTime();break;
  }
});
window.addEventListener('resize',()=>{
  position(x);if(motion&&portrait())motion.to=clamp(motion.to,.433,.567);
  if(balloon.classList.contains('saying'))fitBalloon();
});
function arrive(){
  position(.5);show('idle');say(night?'もう、ねむい…':'ん〜、ねむい…',4280);
  sequence([[4460,'blink',''],[4700,'sit'],[5290,retie]]);
  frameId=requestAnimationFrame(tick);
}
arrive();
