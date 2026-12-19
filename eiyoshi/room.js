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
  idle:[50,0,'膝を抱えてひと休み'],sit:[50,0,'ひと休み'],blink:[50,-.6,'うとうと'],
  untie:[49.7,2.8,'髪ゴムに手をかける'],loose:[48.1,1.3,'長い髪をほどく'],
  gather:[48.2,1.9,'髪ゴムをくわえて髪を集める'],lift:[49.5,7.7,'両手で髪を持ち上げる'],
  tie:[48,8.6,'ポニーテールをきゅっと結ぶ'],pat:[49.7,6.4,'結び目を押さえてにっこり'],
  slipped:[50,.45,'メガネがずり落ちる'],bridge:[50,.45,'指でメガネを押し上げる'],adjust:[50,.45,'メガネの位置を直す'],
  cup:[50,.45,'両手でマグカップを包む'],tea:[50,.45,'温かいお茶をひとくち'],warm:[50,.45,'ほっとして微笑む'],
  hand:[50,-2.9,'手を上げる'],elbows:[50,-2.5,'髪に手を伸ばす'],offer:[50,-2.5,'手を差し出す'],
  yawn:[50.2,0,'あくび'],surprise:[49.5,4,'びっくり'],shy:[50,2,'目をそらして赤くなる'],blush:[50,2.2,'両手でほっぺを包んでにっこり'],
  rice:[50.3,.5,'おにぎりを受け取る'],raiseRice:[50,8.2,'おにぎりを口へ運ぶ'],bite:[50.3,.5,'ひとくち食べる'],
  chew:[50.3,.5,'もぐもぐ'],lastBite:[50,8.2,'最後のひとくち'],thanks:[50,8.2,'手を合わせてごちそうさま'],
  mug:[50,3.2,'ジョッキを受け取る'],cheers:[50,1.1,'ビールで乾杯'],tilt:[50,7.8,'ジョッキを傾ける'],
  sip:[50,7.8,'ビールをごくごく'],empty:[50,2,'ジョッキを下ろす'],tipsy:[50,2,'ほろ酔いでゆらゆら'],
  // From standing to sitting. Keep both soles planted until she sits back.
  stand:[61,0,'立つ'],bend:[60,-4,'膝をゆるめる'],dip:[58,-9,'腰を曲げる'],squat:[55,-9,'両膝に手をつく'],
  sink:[52.8,-6,'ゆっくり腰を落とす'],crouch:[51,-3,'しゃがむ'],brace:[48.5,-.5,'手をついて腰を下ろす'],hug:[49.3,2.6,'膝を引き寄せる'],
  openArms:[61,-3.6,'腕を浮かせる'],spread:[61,-7.2,'両腕を広げる'],raise:[61.4,-4.7,'両腕を上げる'],
  stretch:[62,-2.8,'大きく伸びる'],lean:[61,-18,'ぐーっと伸びる'],
  // The walking cycle is centered on the hips, even while the ponytail trails behind.
  front:[60.8,4,'正面を向く'],pivot:[60.6,12,'足をそろえて向きを変える'],
  step:[60.1,14,'一歩踏み出す'],trail:[60.6,14.5,'後ろ足を上げる'],pass:[60.5,12,'足を運ぶ'],stride:[60.1,14,'大きく一歩'],
  w1:[60,9,'歩く'],w2:[60.5,7,'歩く'],w3:[60,10,'歩く'],w4:[60.4,5,'足をそろえる'],
  // Weight moves from the hip to a hand, then palms, knees, forearms and chin.
  palm:[48.6,0,'片手を床につく'],swivel:[46.3,-1.5,'脚を横に流す'],kneel:[43.2,-.5,'両手をついて身を乗り出す'],
  lower:[39.6,0,'肘を曲げて体を下ろす'],prop:[35,-.7,'肘をついて脚を伸ばす'],chin:[32.4,.8,'腕にあごをのせる'],
  flat:[32,0,'ぺたんと寝転がる'],reachPhone:[34.3,-1.7,'スマホに手を伸ばす'],
  phone:[36.8,-3.2,'スマホを眺める'],scroll:[36.8,-5.6,'スマホを見てにっこり'],
  turn:[34,-1,'膝を曲げて寝返り'],side:[34,-1.3,'横向きでひと休み'],recline:[33.5,-1,'肩を返す'],
  back:[31.5,0,'仰向けになる'],roll:[30.5,0,'仰向けでごろごろ'],cuddle:[33.2,0,'まくらを引き寄せる'],
  pillow:[33,-2,'まくらでうとうと'],sleep:[33,-2,'すやすや']
};
const images={};
for(const name of Object.keys(poses)){
  const img=new Image();
  img.decoding='async';
  img.src='art/'+name+(name==='idle'?'.gif':'.webp');
  img.decode?.().catch(()=>{});
  images[name]=img;
}
let pose='idle', x=.50, facing=1, clock=0, events=[], motion=null, night=false;
let scene='idle', bubblesUntil=0, lastFrame=0, quiet=false, loveCount=0, lastLove=-1e5, lastDrink=-1e5, lastMeal=-1e5;
let plan=[], direction=-1, lastLine='', noticeTimer, lastTea=-Infinity, lastTie=-Infinity;
const portrait=()=>room.clientWidth<=room.clientHeight;
function unit(){
  const {clientHeight:h,clientWidth:w}=room;
  const height=h<=340&&w>h?h*.91:h;
  return Math.min(height,w*(portrait()?1.12:.76))*.01;
}
const actionKeys=['food','drink','love'];
const low=p=>['kneel','lower','prop','chin','flat','turn','side','recline','back','roll','reachPhone','phone','scroll','cuddle','pillow','sleep'].includes(p);
const tall=p=>['stand','bend','dip','squat','front','pivot','openArms','spread','raise','stretch','lean',...walking].includes(p);
// Follow the horizontal shift of weight while she unfolds her legs. Vertical
// movement is drawn in the cels so hands and feet stay on the ground.
const weight={palm:1.4,swivel:3.4,kneel:6.4,lower:9.4,prop:11.6};
// Leave enough room on the rug for a full-length sleeping pose on narrow displays.
function margin(){
  return Math.max(portrait()?.444:.235,40*unit()/room.clientWidth);
}
function px(n){return n*unit()+'px'}
function position(at){
  const edge=margin();
  x=clamp(at,edge,1-edge);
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
    pose=name;facing=dir;shownAt=clock;
    actor.dataset.pose=name;
    actor.classList.toggle('low',low(name));
    actor.classList.toggle('tall',tall(name));
    actor.style.setProperty('--size','calc('+height+' * var(--unit))');
    actor.style.setProperty('--side',dir);
    actor.style.setProperty('--dx',dx*dir+'%');
    actor.style.setProperty('--shift','calc('+(-(weight[name]??(low(name)?12.4:0)))+' * var(--unit))');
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
// Only adjacent drawings are linked. A new tap discards timings, never the pose
// already on screen. Directed links let her finish retying her hair or put a
// glass down instead of playing a sip or a bite backwards.
const links=new Map();
function join(names,both=true){
  const frames=names.split(' ');
  function edge(a,b){
    if(!links.has(a))links.set(a,[]);
    links.get(a).push(b);
  }
  for(let i=1;i<frames.length;i++){
    edge(frames[i-1],frames[i]);
    if(both)edge(frames[i],frames[i-1]);
  }
}
join('stand bend dip squat sink crouch brace hug sit');
join('stand openArms spread raise stretch lean');
join('stand pivot');
join('stand front pivot-R');
const walking=['pass','step','w1','trail','w2','stride','w3','w4'];
for(const suffix of ['','-R']){
  const name=k=>k+suffix;
  for(const k of walking){
    const stop=['w1','w3','stride','trail'].includes(k)?'step':'pivot';
    join(name(k)+' '+name(stop),false);
  }
}
join('sit palm swivel kneel lower prop chin flat');
join('flat turn side recline back roll');
join('side cuddle pillow sleep');
join('chin reachPhone phone scroll');
join('sit blink');
join('sit yawn');
join('sit hand untie');
join('untie loose gather lift tie pat elbows hand',false);
join('sit slipped bridge adjust hand',false);
join('sit surprise');
join('surprise shy',false);
join('shy blush');
join('shy hand',false);
join('sit offer cup tea');
join('tea warm cup',false);
join('offer rice raiseRice bite chew lastBite thanks blush',false);
join('rice offer',false);
join('raiseRice rice',false);
join('chew offer',false);
join('thanks sit',false);
join('offer mug cheers tilt sip empty tipsy yawn',false);
join('cheers mug offer',false);
join('empty hand',false);
join('tipsy hand',false);

// Exposure lengths in milliseconds. Pause as she shifts her weight, speed up
// between contacts, then let the hands, shoulders or ponytail settle last.
const exposure={
  stand:165,bend:125,dip:95,squat:88,sink:85,crouch:100,brace:122,hug:123,sit:139,
  openArms:114,spread:108,raise:134,stretch:165,front:110,pivot:124,step:85,
  palm:155,swivel:122,kneel:108,lower:95,prop:109,chin:130,flat:159,
  turn:146,side:204,recline:130,back:150,cuddle:214,pillow:330,reachPhone:230,phone:120,
  hand:125,elbows:127,offer:139,untie:120,gather:155,lift:135,tie:133,pat:170,
  mug:192,tilt:147,empty:239,raiseRice:157,lastBite:245,thanks:220
};
const baseName=id=>id.replace(/-R$/,'');
const currentNode=()=>pose==='idle'?'sit':pose+(facing<0?'-R':'');
function route(from,to){
  if(from===to)return [];
  const queue=[[from]], visited=new Set([from]);
  for(let i=0;i<queue.length;i++){
    const path=queue[i];
    for(const n of links.get(path[path.length-1])||[]){
      if(visited.has(n))continue;
      if(n===to)return [...path.slice(1),to];
      visited.add(n);
      queue.push([...path,n]);
    }
  }
  throw new Error('Missing animation path '+from+' to '+to);
}
let shownAt=-1000;
function travel(target,done){
  const dest=target==='idle'?'sit':target;
  const frames=route(currentNode(),dest);
  if(!frames.length&&target!==pose)frames.push(dest);
  const scale=reduced.matches ? .58 : 1;
  // If the connection is slow, wait on the current drawing instead of
  // stretching the last loaded character image to fit the next frame.
  function play(){
    if(!frames.length){done();return}
    const node=frames[0], id=frames.length===1&&target==='idle'?'idle':baseName(node);
    if(images[id].complete===false)return after(40,play);
    frames.shift();
    show(id,node.endsWith('-R')?-1:1);
    if(frames.length)after((exposure[id]||110)*scale,play);
    else done();
  }
  const wait=frames.length?Math.max(0,68*scale-(clock-shownAt)):0;
  if(wait>0)after(wait,play);else play();
}
// Each line and each sound starts when its drawing actually arrives. A slow
// load or a long wake-up therefore cannot skip the next action.
function sequence(entries){
  function next(i){
    if(i>=entries.length)return;
    const [at,frame,line,duration,fx]=entries[i];
    const play=()=>{
      if(typeof frame==='function'){frame();return}
      travel(frame,()=>{
        if(line!==undefined)say(line,duration);
        if(fx)fx();
        next(i+1);
      });
    };
    const hold=at-(entries[i-1]?.[0]||0);
    if(hold>0)after(hold,play);else play();
  }
  next(0);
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
  begin('idle');
  travel('idle',()=>{
    if(line)say(line,Math.min(ms-250,4200));
    after(ms,advance);
  });
}
function care(key){
  const interrupted=scene, finishingHair=scene==='hair'&&pose==='pat';
  const drunk=clock-lastDrink<25000, full=clock-lastMeal<24000;
  begin(key);
  if(pose==='sleep')say('…ん？',600);
  const btn=$(key);btn.classList.add('pressed');setTimeout(()=>btn.classList.remove('pressed'),145);
  if(key==='love'){
    loveCount=clock-lastLove<25000?loveCount+1:1; lastLove=clock;
    if(interrupted==='love'&&['surprise','blush','shy'].includes(pose))popHearts(true);
    sequence([
      [0,'surprise',loveCount>1?'…また？':'…えっ？',750,()=>radio.fx('talk')],
      [740,'shy',finishingHair?'…似合ってる？':drunk?'お酒のせいだし。':loveCount>1?'ちょ、ずるい…':['急に、なに…','…見ないでよ。','顔、赤くないし。'],1510,()=>popHearts()],
      [2340,'blush',loveCount>=3?'…わたしも。':['…うれしい。','えへへ…','…ありがと。'],2900,()=>{popHearts(true);radio.fx('heart')}],
      [5390,'shy',''],[6630,()=>rest(4600,'…にやけてないし。')]
    ]);
  }else if(key==='food'){
    lastMeal=clock;
    sequence([
      [0,'rice',full?'別腹、あるよ。':drunk?'しめのおにぎり！':['いただきます。','…しゃけ？','わ、好きなやつ。'],1450,()=>radio.fx('rice')],
      [1570,'bite','ぱくっ。',730,()=>radio.fx('snack')],
      [2420,'chew','もぐもぐ…',2150,shine],
      [3950,'lastBite',''],[4660,'thanks',['おいし。','ごちそうさま。','…しあわせ。'],2300,()=>radio.fx('spark')],
      [7020,'idle',''],[8370,()=>teaTime(true)]
    ]);
  }else{
    lastDrink=clock;
    sequence([
      [0,'cheers',drunk?'もう、ほろほろ…':['おつかれさま〜','かんぱ〜い。'],1620,()=>{radio.fx('toast');shine()}],
      [1730,'sip','ごく、ごく…',1800],
      [3630,'empty',''],[4120,'tipsy',['ぷはぁ〜。','…しみるぅ。'],2200,()=>{mote('♪',-17,32,7,'#ee9360',0,2600,-3);radio.fx('spark')}],
      [6200,'tipsy',['よってないってぇ。','なんか、ふわふわ。','…ほっぺ、あつい。'],3250,()=>{mote('♬',-20,34,6,'#ed7f77',0,2100,-2);mote('♪',-16,38,5,'#d78839',800,2700,4)}],
      [10100,'yawn','ふぁ…',1200],[11600,()=>nap(true)]
    ]);
  }
}
function walk(target,called=false){
  begin('walk');
  const edge=margin();
  target=clamp(target,edge,1-edge);
  const dist=target-x;
  if(Math.abs(dist)<.035){rest(4100,called?'ここでいい？':'…ついた。');return}
  const dir=dist>0?-1:1;
  if(called&&['sit','idle','blink'].includes(pose))say('よいしょ…',490);
  travel(dir===1?'pivot':'pivot-R',()=>{
    silence();
    function startWalking(){
      if(walking.some(id=>images[id].complete===false)){after(60,startWalking);return}
      const distance=Math.abs(target-x)*room.clientWidth/unit();
      const steps=clamp(Math.round(distance/16),2,20);
      const duration=clamp(distance*39+400,steps*385,steps*660);
      motion={start:clock,from:x,to:target,duration,dir,steps,called};
    }
    after(136,startWalking);
  });
}
// Accelerate into the first step and shorten the final step. Both the drawing
// and the contact point follow the same distance, including on short walks.
function move(){
  const m=motion, p=clamp((clock-m.start)/m.duration,0,1);
  const ramp=Math.min(.2,.6/m.steps);
  const progress=(p<ramp?p*p/(2*ramp):p>1-ramp?1-ramp-(1-p)**2/(2*ramp):p-ramp/2)/(1-ramp);
  position(m.from+(m.to-m.from)*progress);
  if(p>=1){
    motion=null;
    show('w4',m.dir);
    const line=m.called?['はい、到着。','ここ、落ち着く。','…呼んだ？']:null;
    after(145,()=>travel('stand',()=>{
      after(340,()=>rest(m.called?5600:3100,line));
    }));
    return;
  }
  const stride=progress*m.steps;
  const n=Math.floor(stride), f=stride-n;
  const swing=n%2?'w2':'pass', contact=n%2?'stride':n%4?'w3':'w1';
  const poseId=f<.22?swing:f<.46?'step':f<.72?contact:'trail';
  show(poseId,m.dir,-.48*(1+Math.cos(2*Math.PI*f)));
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
    [6890,()=>rest(3300)]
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
  sequence([[0,'stand'],[430,'stretch','ん〜〜っ。',1600],[1960,'lean'],[3520,'stretch'],[4280,'stand'],[4950,()=>rest(3200)]]);
}
function lounge(){
  begin('roll');
  sequence([[0,'flat',['もう動けません。','床と、なかよし。','…つかれた。'],3000],
    [3240,'roll',''],[5090,'side','ごろごろ…',1860],[7260,'roll',''],
    [9130,'flat'],[10850,()=>rest(3500)]]);
}
function nap(tipsy=false){
  begin('nap');const wakeAt=tipsy?14500:night?26300:17500;
  sequence([
    [0,'pillow',tipsy?'…もう、むりぃ。':['あと５分だけ…','冬眠したい…','ちょっと寝る。'],2900],
    [3100,'sleep','',0,doze],[wakeAt,'pillow'],[wakeAt+1080,'yawn','ふあぁ…',1500],
    [wakeAt+2980,()=>rest(4300)]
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
  if(scene==='walk'||scene==='stretch'||(scene==='idle'&&!atRest())){
    say(scene==='walk'?'てくてく…':scene==='stretch'?'ん〜っ。':'よいしょ。',1100);return;
  }
  if(scene==='hair'){
    if(pose==='pat'){care('love');return}
    say(pose==='lift'||pose==='gather'?'…んむ。':'ちょっと待って。',1250);return;
  }
  if(scene==='tea'){say(pose==='tea'?'…あつっ。':'きみも飲む？',1960);return}
  if(scene==='glasses'){say('ちゃんと見えてるよ。',1850);return}
  if(pose==='sleep'||pose==='pillow'){
    begin('nap');
    sequence([[0,'pillow','…あと５分。',2500],[2700,'sleep','',0,doze],[12800,()=>rest(4800,'…おはよ。')]]);return;
  }
  if(scene==='drink'&&pose==='tipsy'){say(['しらふ、だよぉ。','…んふふ。'],2550);popHearts();return}
  if(actionKeys.includes(scene)){say(({food:'…ひとくちいる？',love:'も、もうっ…',drink:'おつかれ〜。'})[scene],2300);if(scene==='love')popHearts();return}
  if(scene==='phone'){say('…のぞいた？',2600);return}
  if(scene==='roll'){say('ここ、あいてるよ。',2800);return}
  begin('talk');
  sequence([[0,'surprise','ん？',870],
    [950,'idle',['さあね…','きみも休めば？','そこ、座る？','今日もおつかれ。','…なんか用？','ぼーっとしてた。'],3350],
    [5280,()=>rest(3600)]]);
}
function tick(t){
  if(document.hidden){lastFrame=0;return}
  t=performance.now();
  if(lastFrame)clock+=t-lastFrame;
  lastFrame=t;
  while(events.length&&events[0].when<=clock){events.shift().fn()}
  if(motion)move();
  if(bubblesUntil&&clock>=bubblesUntil)silence();
  // Display-rate timing for movement, quiet timers for long holds.
  const remaining=(events[0]?.when??clock+110)-clock;
  if(motion||remaining<145)frameId=requestAnimationFrame(tick);
  else timerId=setTimeout(tick,Math.min(94,remaining-114));
}
let frameId,timerId;
document.addEventListener('visibilitychange',()=>{
  cancelAnimationFrame(frameId);clearTimeout(timerId);lastFrame=0;
  if(!document.hidden)frameId=requestAnimationFrame(tick);
});
$('floor').addEventListener('click',e=>{
  const edge=margin(),target=clamp(e.clientX/room.clientWidth,edge,1-edge);
  const ring=document.createElement('div');ring.className='ring';ring.style.left=target*100+'%';ring.style.top='var(--seat)';
  room.append(ring);setTimeout(()=>ring.remove(),770);
  radio.fx('tap');walk(target,true);
});
// The top of her head and the ponytail are touch targets when she is sitting.
// Keep the usual talk action for all other taps and keyboard activation.
function atRest(){return (scene==='idle'||scene==='talk')&&['idle','sit','blink','surprise'].includes(pose)}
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
  position(x);
  if(motion){
    const edge=margin();
    motion.to=clamp(motion.to,edge,1-edge);
    motion.from=clamp(motion.from,edge,1-edge);
  }
  if(balloon.classList.contains('saying'))fitBalloon();
});
function arrive(){
  position(.5);show('idle');say(night?'もう、ねむい…':'ん〜、ねむい…',4280);
  sequence([[4460,'blink',''],[4700,'sit'],[5290,retie]]);
  frameId=requestAnimationFrame(tick);
}
arrive();
