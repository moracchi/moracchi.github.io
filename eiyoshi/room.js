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
  untie:[49,2.5,'髪ゴムに手をかける'],loose:[48.1,1.3,'長い髪をほどく'],
  gather:[48.2,1.9,'髪ゴムをくわえて髪を集める'],lift:[49.5,8.6,'両手で髪を持ち上げる'],
  tie:[48,7.6,'ポニーテールをきゅっと結ぶ'],pat:[49.3,6,'結び目を押さえてにっこり'],
  slipped:[50,.45,'メガネがずり落ちる'],bridge:[50,.45,'指でメガネを押し上げる'],adjust:[50,.45,'メガネの位置を直す'],
  cup:[50,.45,'両手でマグカップを包む'],tea:[50,.45,'温かいお茶をひとくち'],warm:[50,.45,'ほっとして微笑む'],
  hand:[50,-2.9,'手を上げる'],elbows:[50,-2.5,'髪に手を伸ばす'],offer:[50,-2.5,'手を差し出す'],
  yawn:[50.2,0,'あくび'],surprise:[49.5,4,'びっくり'],shy:[50,2,'目をそらして赤くなる'],blush:[50,2.2,'両手でほっぺを包んでにっこり'],
  rice:[50.3,.5,'おにぎりを受け取る'],raiseRice:[49,7.7,'おにぎりを口へ運ぶ'],bite:[50.3,.5,'ひとくち食べる'],
  chew:[50.3,.5,'もぐもぐ'],lastBite:[49,7.7,'最後のひとくち'],thanks:[49,7.7,'手を合わせてごちそうさま'],
  mug:[50,3.2,'ジョッキを受け取る'],cheers:[50,1.1,'ビールで乾杯'],tilt:[50,7.8,'ジョッキを傾ける'],
  sip:[50,7.8,'ビールをごくごく'],empty:[50,2,'ジョッキを下ろす'],tipsy:[50,2,'ほろ酔いでゆらゆら'],
  // From standing to sitting. Keep both soles planted until she sits back.
  stand:[61,6,'立つ'],bend:[60,1.5,'膝をゆるめる'],dip:[58,-4.5,'腰を曲げる'],squat:[55,-5.5,'両膝に手をつく'],
  sink:[52.8,-3.5,'ゆっくり腰を落とす'],crouch:[51,-2,'しゃがむ'],brace:[48.5,-.5,'手をついて腰を下ろす'],hug:[49.3,2.6,'膝を引き寄せる'],
  openArms:[61,2.4,'腕を浮かせる'],spread:[61,-2.1,'両腕を広げる'],raise:[61.4,1.2,'両腕を上げる'],
  stretch:[62,3.3,'大きく伸びる'],lean:[61,-12.5,'ぐーっと伸びる'],
  // The walking cycle is centered on the hips, even while the ponytail trails behind.
  front:[60.8,7.5,'正面を向く'],pivot:[60.6,11.4,'足をそろえて向きを変える'],
  step:[60.1,12.8,'一歩踏み出す'],trail:[60.6,13,'後ろ足を上げる'],pass:[60.5,12,'足を運ぶ'],stride:[60.1,14,'大きく一歩'],
  w1:[60,9,'歩く'],w2:[60.5,7,'歩く'],w3:[60,10,'歩く'],w4:[60.4,5,'足をそろえる'],
  // Weight moves from the hip to a hand, then palms, knees, forearms and chin.
  palm:[48.6,0,'片手を床につく'],swivel:[46.3,-1.5,'脚を横に流す'],kneel:[43.2,-2.6,'両手をついて身を乗り出す'],
  lower:[39.6,1.6,'肘を曲げて体を下ろす'],prop:[35,-.7,'肘をついて脚を伸ばす'],chin:[32.4,2.1,'腕にあごをのせる'],
  flat:[32,0,'ぺたんと寝転がる'],reachPhone:[34.3,-1.7,'スマホに手を伸ばす'],
  phone:[36.8,-3.2,'スマホを眺める'],scroll:[36.8,-5.6,'スマホを見てにっこり'],
  turn:[34,-1,'膝を曲げて寝返り'],side:[34,-1.3,'横向きでひと休み'],recline:[33.5,-1,'肩を返す'],
  back:[31.5,0,'仰向けになる'],roll:[30.5,0,'仰向けでごろごろ'],cuddle:[33.2,0,'まくらを引き寄せる'],
  peek:[49.8,-1.6,'そっと目を上げる'],look:[49.8,-2.1,'こちらをちらっと見る'],soft:[49.8,-2.6,'目が合って微笑む'],
  hide:[49.6,-1.3,'赤くなって顔を隠す'],pout:[49.9,-1.7,'ほっぺを膨らませる'],wave:[49.8,-2.1,'小さく手を振る'],
  shoulder:[50,2.6,'肩に手をあてる'],shrug:[50,3.1,'首を傾けて肩を回す'],exhale:[49.1,8,'息を吐いて肩をほぐす'],
  smooth:[48.8,1,'ほどいた髪をなでる'],down:[48.8,1.8,'髪を下ろしてくつろぐ'],downBlink:[48.3,-1,'長い髪のままうとうと'],
  phoneLow:[31.5,0,'仰向けでスマホを持つ'],phoneUp:[31.9,0,'顔の上でスマホを見る'],
  bonk:[31.5,0,'おでこにスマホが落ちる'],ouch:[31.2,0,'おでこをさする'],
  murmur:[33,-2,'すやすや寝言を言う'],dream:[33,-2,'夢の中でにっこり'],
  temple:[50,1.3,'こめかみに手を添える'],comb:[50,.3,'指で前髪をすく'],tuck:[50,.2,'髪を耳にかける'],
  sleepy:[50,1.2,'眠そうに手を上げる'],rub:[50,-.1,'目をこする'],rubMore:[50.5,-1.9,'首をかしげて目をこする'],
  pillow:[33,-2,'まくらでうとうと'],sleep:[33,-2,'すやすや']
};
const images={}, retryAt={};
const ready=id=>images[id]?.complete!==false&&!!images[id]?.src&&images[id].naturalWidth!==0;
// Let the current route jump ahead of the background queue. Decode only
// drawings we're about to use, not every pose in the room at launch.
function prepare(id,soon=true){
  let img=images[id];
  if(!img){
    img=images[id]=new Image();
    img.decoding='async';
    img.fetchPriority=soon?'high':'low';
    img.src='art/'+id+(id==='idle'?'.gif':'.webp');
  }else if(soon){
    img.fetchPriority='high';
    if(img.complete&&img.naturalWidth===0&&clock>=(retryAt[id]??0)){
      retryAt[id]=clock+15000;
      img.src=img.src;
    }
  }
  if(soon)img.decode?.().catch(()=>{});
  return img;
}
function preload(){
  for(const id of ['idle','sit','peek','look','hand','offer','surprise','blink'])prepare(id);
  const queue=Object.keys(poses).filter(id=>!images[id]);
  function loadNext(){
    while(queue.length){
      const id=queue.shift();
      if(images[id])continue;
      const img=prepare(id,false);
      if(img.complete===false){
        img.onload=img.onerror=loadNext;
        return;
      }
    }
  }
  for(let i=0;i<6;i++)loadNext();
}
let pose='idle', x=.50, facing=1, clock=0, events=[], motion=null, night=false;
let scene='idle', bubblesUntil=0, lastFrame=0, quiet=false, loveCount=0, lastLove=-1e5, lastDrink=-1e5, lastMeal=-1e5;
let lastLine='', noticeTimer, lastTea=-Infinity;
let userMuted=false, unlockedOnce=false, pendingRankUp=0;

// Connect voice speaking visual feedback
if(window.voice){
  voice.onState(speaking=>{
    balloon.classList.toggle('speaking',speaking);
    actor.classList.toggle('speaking',speaking);
  });
}

// This browser remembers a single number. No account, streak or overdue care.
const bondKey='eiyo.bond.v1';
function recall(){
  try{
    const n=Number(localStorage.getItem(bondKey));
    if(Number.isInteger(n)&&n>=0&&n<=36)return n;
  }catch{}
  return 0;
}
let bond=recall(),nextCompany=65000;
let asking=false,nextInvite=42000;
const credited=new Map();
const closeness=()=>bond>=36?4:bond>=18?3:bond>=8?2:bond>=3?1:0;
function connect(kind,points=1,cooldown=18000){
  if(clock-(credited.get(kind)??-Infinity)<cooldown)return;
  credited.set(kind,clock);
  const prevLevel=closeness();
  bond=Math.min(36,Math.max(bond,recall())+points);
  try{localStorage.setItem(bondKey,String(bond))}catch{}
  const nextLevel=closeness();
  if(nextLevel>prevLevel)pendingRankUp=nextLevel;
}
window.addEventListener('storage',event=>{
  if(event.key!==bondKey&&event.key!==null)return;
  const saved=recall();
  if(!saved&&bond)clearBondState();
  bond=saved;
  if(prefs.open)renderBond();
});
const heartLines=[
  ['……なに？',['急に、なに…','…見ないでよ。','顔、赤くないし。'],['…ありがと。','…ちょっとだけね。']],
  ['…またぁ？',['そういうの、ずるい。','ちょっと、近い。'],['…や、嫌じゃない。','顔、ゆるんだ…。']],
  ['…私に？',['油断してた…。','にやけるじゃん。'],['ふふ、もらった。','…もう一個、ある？']],
  ['…待ってた。',['やっぱ、照れる。','今日も、ずるい。'],['…もう一回。','…隣、来てよ。']],
  ['…きた。',['待ってたの、バレた？','ほんとはね。'],['…私も、すき。','会いたかった。','ぎゅってして。']]
];
const repeats=['ちょ、ちょっと…','もう、ずるい。','もう一個もらった。','…まだ、いいよ。','ん。お返し。'];
const hellos=[
  ['ん〜、ねむい…','…おつかれ。','ぼーっとしよ。'],
  ['…また来たの？','あ、きみか。','そこ空いてるよ。'],
  ['あ、おかえり。','だらだらしよ。','ちょうど休憩中。'],
  ['待ってた。ちょっと。','隣、取っといたよ。','おかえり、こっち。'],
  ['…やっと来た。','おかえり。くっつこ。','動くのやだ。来て。']
];
const rankUpLines={
  1:['…きみといるの、悪くないかも。','new_rank_1'],
  2:['なんか、きみの前だと力ぬけるな。','new_rank_2'],
  3:['…ねぇ。もっと近くに来ても、いいよ。','new_rank_3'],
  4:['ずっと一緒にいてくれて、ありがと。…大好きだよ。','new_rank_4']
};
function greeting(){
  const level=closeness();
  if(night&&Math.random()<.58){
    return [['もう、ねむい…','夜ふかし？'],['きみも眠れない？','まだ起きてたの。'],
      ['ふたりで夜ふかし。','おかえり、お疲れ。'],['眠るまでいて。','…隣で寝る？'],
      ['…寝たふりしてた。','寝落ちするまで、ね。']][level];
  }
  return hellos[level];
}
const portrait=()=>room.clientWidth<=room.clientHeight;
function unit(){
  const {clientHeight:h,clientWidth:w}=room;
  return Math.max(.01,portrait()?Math.min(h*.01,w*.0112):Math.min(h*.0094,w*.0076));
}
const actionKeys=['food','drink','love'];
const sleeping=p=>['sleep','dream','murmur'].includes(p);
const low=p=>sleeping(p)||['phoneLow','phoneUp','bonk','ouch','kneel','lower','prop','chin','flat','turn','side','recline','back','roll','reachPhone','phone','scroll','cuddle','pillow','sleep'].includes(p);
const tall=p=>['stand','bend','dip','squat','front','pivot','openArms','spread','raise','stretch','lean',...walking].includes(p);
// Follow the horizontal shift of weight while she unfolds her legs. Vertical
// movement is drawn in the cels so hands and feet stay on the ground.
const weight={palm:1.2,swivel:4,kneel:7.6,lower:12,prop:15,chin:16.3,flat:15.8,turn:14.7,side:13.5};
// Leave enough room on the rug for a full-length sleeping pose on narrow displays.
function margin(){
  return Math.min(.5,Math.max(portrait()?.444:.235,40*unit()/Math.max(1,room.clientWidth)));
}
function px(n){return n*unit()+'px'}
function position(at){
  if(!room.clientWidth||!room.clientHeight||!Number.isFinite(at))return;
  const edge=margin();
  x=clamp(at,edge,1-edge);
  actor.style.left=(x*100)+'%';
}
function fitBalloon(){
  balloon.style.marginLeft='';balloon.style.marginRight='';balloon.style.marginBottom='';
  const flip=x>(scene==='hair'?.46:.55);
  balloon.classList.toggle('flip',flip);
  // The bubble is still scaling in when we measure it. Fit its final bounds.
  const width=room.clientWidth;
  const w=balloon.offsetWidth,h=balloon.offsetHeight;
  const left=actor.offsetLeft+balloon.offsetLeft,top=actor.offsetTop+balloon.offsetTop;
  const overhang=Math.sin(Math.PI/45);
  const box={left:left-h*overhang,right:left+w+h*overhang,top:top-w*overhang};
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
function show(name,dir=1){
  if(reduced.matches&&name==='idle')name='sit';
  if(!ready(name))return;
  let [height,dx,desc]=poses[name];
  if(pose!==name||facing!==dir){
    if(sleeping(pose)&&!sleeping(name))$('effects').replaceChildren();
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
}
function say(line,ms=3400,hint){
  if(Array.isArray(line))line=pick(line.filter(v=>v!==lastLine))||line[0];
  if(!line){silence();return}
  balloon.setAttribute('aria-hidden','false');
  words.textContent=lastLine=line;
  balloon.classList.add('saying');
  fitBalloon();
  const vDur=window.voice?voice.durationMs(line,hint):0;
  const effectiveMs=Math.max(ms,vDur?vDur+560:ms);
  bubblesUntil=clock+effectiveMs;
  if(window.voice&&radio.isOn()){
    voice.speak(line,hint);
  }
}
function silence(stopVoice=false){
  balloon.classList.remove('saying');
  balloon.setAttribute('aria-hidden','true');
  bubblesUntil=0;
  if(stopVoice&&window.voice)voice.stop();
}
function notice(line,ms=2100){
  const box=$('notice');
  clearTimeout(noticeTimer);box.textContent=line;box.classList.add('show');
  noticeTimer=setTimeout(()=>{
    box.classList.remove('show');
    noticeTimer=setTimeout(()=>{box.textContent=''},300);
  },ms);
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
  if(motion?.jointed){
    if(motion.feet)braking={feet:motion.feet,start:clock,end:clock+180};
    show('pivot',motion.dir);
  }
  events=[];motion=null;asking=false;scene=name;silence(true);
  rememberAction(name);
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
join('untie elbows loose gather lift tie pat hand',false);
join('sit slipped bridge adjust hand',false);
join('sit peek look soft wave');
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
join('tilt mug',false);
join('empty hand',false);
join('tipsy hand',false);

// New idle gestures share the same seated, reclined and sleeping anchors.
join('look hide peek');
join('look pout sit');
join('pout blink');
join('soft shy',false);
join('soft hide',false);
join('blush hide',false);
join('blush soft',false);
join('shy soft',false);
join('shy hide',false);
join('hand temple comb tuck');
join('tuck temple',false);
join('sit sleepy rub rubMore');
join('rubMore sleepy',false);
join('sleepy blink');
join('sit shoulder shrug exhale');
join('exhale shoulder',false);
join('loose smooth down downBlink');
join('smooth gather',false);
join('roll phoneLow phoneUp');
join('phoneUp bonk ouch roll',false);
join('sleep murmur dream sleep');

// Exposure lengths in milliseconds. Pause as she shifts her weight, speed up
// between contacts, then let the hands, shoulders or ponytail settle last.
const exposure={
  peek:145,look:166,soft:158,temple:148,comb:136,shoulder:163,shrug:130,sleepy:156,
  smooth:170,down:180,phoneLow:225,ouch:265,sleep:205,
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
  if(braking){
    after(braking.end-clock,()=>travel(target,done));
    return;
  }
  if(target==='idle'&&reduced.matches)target='sit';
  const dest=target==='idle'?'sit':target;
  const frames=route(currentNode(),dest);
  if(!frames.length&&target!==pose)frames.push(dest);
  for(const node of frames)prepare(baseName(node));
  if(target==='idle')prepare('idle');
  let budget=1400;
  const scale=reduced.matches ? .58 : 1;
  // If the connection is slow, wait on the current drawing instead of
  // stretching the last loaded character image to fit the next frame.
  function play(){
    if(!frames.length){done();return}
    const node=frames[0], id=frames.length===1&&target==='idle'?'idle':baseName(node);
    if(!ready(id)){
      if(images[id].complete===false&&budget>0){
        budget-=40;
        return after(40,play);
      }
      // A missing in-between can be skipped. Never play a reaction, its
      // dialogue or sound if the actual target drawing wasn't available.
      if(frames.length===1){
        if(dest!=='sit'){rest(3200);return}
        if(ready('sit'))show('sit');
        else if(ready('idle')&&!reduced.matches)show('idle');
        done();return;
      }
      frames.shift();play();return;
    }
    frames.shift();
    show(id,node.endsWith('-R')?-1:1);
    if(frames.length)after((exposure[id]||110)*scale,play);
    else done();
  }
  const wait=frames.length?Math.max(0,68*scale-(clock-shownAt)):0;
  if(wait>0)after(wait,play);else play();
}
// Each line and each sound starts when its drawing actually arrives.
// Voice-aware pacing ensures the next spoken line never clips the tail of the current voice!
function sequence(entries){
  for(const e of entries){
    if(typeof e[1]==='string')prepare(e[1],false);
    if(window.voice&&typeof e[2]==='string'&&e[2])voice.prefetch(e[2],e[5]);
  }
  function next(i){
    if(i>=entries.length)return;
    const [at,frame,line,duration,fx,hint]=entries[i];
    const play=()=>{
      if(typeof frame==='function'){frame();return}
      travel(frame,()=>{
        if(line!==undefined)say(typeof line==='function'?line():line,duration,hint);
        if(fx)fx();
        next(i+1);
      });
    };
    let hold=at-(entries[i-1]?.[0]||0);
    // Avoid cutting off an actively playing voice before the next spoken beat or final transition
    const hasSpokenLine=line!==undefined&&line!=='';
    const isEnding=typeof frame==='function';
    if(window.voice&&radio.isOn()&&(hasSpokenLine||isEnding)){
      const rem=voice.remainingMs();
      if(rem>0){
        const pad=hasSpokenLine?150:220;
        hold=Math.max(hold,rem+pad);
      }
    }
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
  if(!sleeping(pose))return;
  for(let i=0;i<3;i++)mote('z',-23+i*4.2,25+i*3.6,4.8+i*1.2,night?'#ffd68c':'#695144',i*540,2800,3);
  after(4020,doze);
}
function celebrateRankUp(lv){
  const entry=rankUpLines[lv];
  if(!entry){rest(3500);return}
  const [text,vid]=entry;
  begin('talk');
  sequence([
    [0,'soft'],
    [380,'blush',text,3200,()=>{radio.fx('rankup');popHearts(lv>=3);},vid],
    [3600,lv>=3?'wave':'soft'],
    [4700,()=>rest(4100)]
  ]);
}
function rest(ms,line){
  if(pendingRankUp&&!line){
    const lv=pendingRankUp;
    pendingRankUp=0;
    after(320,()=>celebrateRankUp(lv));
    return;
  }
  begin('idle');
  travel('idle',()=>{
    if(line)say(line,Math.min(ms-250,4200));
    if(pendingRankUp){
      const lv=pendingRankUp;
      pendingRankUp=0;
      after(Math.max(2200,window.voice?voice.remainingMs()+500:2200),()=>celebrateRankUp(lv));
      return;
    }
    after(ms*random(.84,1.36),advance);
  });
}
let lastHeartMote=-Infinity;
const eating=()=>['rice','raiseRice','bite','chew','lastBite'].includes(pose);
const drinking=()=>['mug','cheers','tilt','sip','empty','tipsy'].includes(pose);
const responding=()=>['surprise','shy','blush','soft'].includes(pose);
let received=false;
function receiveHeart(){
  loveCount=clock-lastLove<25000?loveCount+1:1;
  lastLove=clock;
  received=true;
}
function care(key){
  ensureAudioOn();
  const invited=asking;
  const finishingHair=scene==='hair'&&pose==='pat', eyeContact=scene==='gaze'&&['look','soft'].includes(pose);
  const drunk=clock-lastDrink<25000, full=clock-lastMeal<24000;
  const btn=$(key);btn.classList.add('pressed');setTimeout(()=>btn.classList.remove('pressed'),145);
  // A second tap adds to the current reaction instead of rewinding the clip.
  if(scene===key&&!(key==='food'&&received&&!eating())&&!(key==='drink'&&received&&pose==='yawn')){
    if(key==='love'&&clock-lastHeartMote>380){
      if(received&&responding()){
        receiveHeart();lastHeartMote=clock;
        mote('heart',x>.55?16:-16,35,6,'',0,1700,1);
        if(pose==='blush')say(loveCount>=3&&closeness()>=2?'…わたしも。':repeats[closeness()],1650);
      }
    }
    if(key==='food'&&['bite','chew','lastBite'].includes(pose))say('…まだ、もぐもぐ。',1400);
    if(key==='drink'&&pose==='tipsy')say('もう、ふわふわ〜。',1850);
    return;
  }
  begin(key);
  received=false;
  if(sleeping(pose))say('…ん？',600);
  if(key==='love'){
    const level=closeness(),[hello,flustered,smile]=heartLines[level];
    const first=()=>invited?'…くれた。':eyeContact?'…目、合った。':clock-lastLove<25000?['…また？','またぁ？','お、まただ。','もう一個？','…もっと。'][level]:hello;
    const second=()=>finishingHair?'…似合ってる？':drunk?'お酒のせいだし。':invited?'言わせないでよ…':loveCount>1?repeats[level]:flustered;
    const third=()=>invited?'…えへへ。すき。':drunk&&level>=2?'すきぃ…なんてね。':loveCount>=3&&level>=2?'…わたしも。':smile;
    const settle=[
      [[4250,'hide',''],[5350,'peek','…見た？',1650]],
      [[4650,'shy',''],[5480,'hide','…今の、内緒。',1800]],
      [[4990,'shy',''],[5860,'soft','ふふっ。',1480]],
      [[5200,'soft',''],[6190,'look','もうちょい、ここ。',2140]],
      [[5490,'soft',''],[6440,'wave',invited?'こっち、おいで。':'…今度は私から。',2180,
        ()=>mote('heart',0,40,7.8,'',0,2080,4)]]
    ][level];
    sequence([
      [0,eyeContact||level>=3?'soft':'surprise',first,920,()=>{receiveHeart();radio.fx('talk')}],
      [1050,'shy',second,1650,()=>{connect('heart',2,16000);popHearts()}],
      [2700,'blush',third,1850+level*315,()=>{popHearts(level>=2);radio.fx('heart')}],
      ...settle,[settle[1][0]+2400,()=>rest(4150)]
    ]);
  }else if(key==='food'){
    sequence([
      [0,'rice',full?'別腹、あるよ。':drunk?'しめのおにぎり！':closeness()>=2?['半分こ、する？','好きなの覚えてた？','きみが握ってくれたの？']:['いただきます。','…しゃけ？','わ、好きなやつ。','わ、梅おにぎりだ。'],1550,()=>{received=true;radio.fx('rice')}],
      [1650,'bite','ぱくっ。',850,()=>{lastMeal=clock;connect('meal',2,24000);radio.fx('snack')}],
      [2550,'chew','もぐもぐ…',2150,shine],
      [4100,'lastBite',''],[4800,'thanks',['おいし。','ごちそうさま。','…しあわせ。'],2300,()=>radio.fx('spark')],
      [7150,'idle',''],[8450,()=>clock-lastTea>40000&&Math.random()<.72?teaTime(true):rest(3900,['…お腹いっぱい。','エネルギー、ほきゅう完了。'])]
    ]);
  }else{
    const tipsyLines=closeness()>=2
      ?['よってないってぇ。','なんか、ふわふわ。','…ほっぺ、あつい。','栄養士だって、飲みたい夜はあるのぉ…','えへへ、きみの顔、ちかい…']
      :['よってないってぇ。','なんか、ふわふわ。','…ほっぺ、あつい。','栄養士だって、飲みたい夜はあるのぉ…'];
    sequence([
      [0,'cheers',drunk?'もう、ほろほろ…':['おつかれさま〜','かんぱ〜い。','休肝日は、またあした…'],1750,()=>{received=true;radio.fx('toast');shine()}],
      [1850,'sip','ごく、ごく…',1800,()=>{lastDrink=clock}],
      [3750,'empty',''],[4250,'tipsy',['ぷはぁ〜。','…しみるぅ。'],2200,()=>{mote('♪',-17,32,7,'#ee9360',0,2600,-3);radio.fx('spark')}],
      [6400,'tipsy',tipsyLines,3350,()=>{mote('♬',-20,34,6,'#ed7f77',0,2100,-2);mote('♪',-16,38,5,'#d78839',800,2700,4)}],
      [10350,'yawn','ふぁ…',1350],[11900,()=>nap(true)]
    ]);
  }
}
// Each foot has its own contact point on the rug. Between heel strikes,
// only the free foot moves horizontally in world coordinates.
const jointed=!!window.CSS?.supports('clip-path','polygon(0 0,100% 0,100% 100%)');
const upper=['pivot','pass','step','trail'];
const ankleHeight=18.55;
let braking=null;
const feet=['far','near'].map(id=>{
  const sock=$(id+'Sock');
  sock.innerHTML='<path fill="url(#cotton)" d="M-1.57 0Q-.1 .28 1.59 .03C1.75 1.5 2.46 2.8 1.91 3.82Q1.48 4.99 -.56 4.87L-2.35 4.8Q-4.57 4.68 -4.12 3.4C-3.8 2.2 -2.18 2.81 -1.57 0Z"/><path d="M-1.95 1.55Q-1.42 1.77 -.6 1.72M1.93 3.24Q1.5 4.5 -.62 4.45L-2.5 4.38" fill="none" stroke="#bba7ae" stroke-width=".15"/>';
  return {leg:$(id+'Leg'),sock};
});
function footAt(i,q,count,length){
  const k=Math.round(q), planted=k%2===i;
  const start=Math.max(0,k-.5),end=Math.min(count,k+.5);
  const t=planted?0:(q-start)/(end-start);
  const contact=n=>clamp(n,0,count)*length+(i?-1:1)*(n<=0||n>=count?1.6:.78);
  const a=planted?contact(k):contact(k-1),b=planted?a:contact(k+1);
  const reach=Math.min(1,Math.abs(b-a)/19);
  const lift=Math.sin(Math.PI*t)**2*reach;
  return {x:q*length-a-(b-a)*(.5-.5*Math.cos(Math.PI*t)),lift,angle:-19*Math.sin(2*Math.PI*t)*reach};
}
function drawLeg(i,foot,rise){
  const {leg,sock}=feet[i],{x,lift,angle}=foot;
  const hip=i?1.85:-1.6,top=4.7-rise,y=ankleHeight-3.3*lift;
  const knee=(hip+x)*.5-.38-3.55*lift,mid=(top+y)/2;
  leg.setAttribute('d',
    'M'+(hip-2.7)+' '+top+
    ' Q'+(hip-2.75)+' '+(top+1.7)+' '+(knee-2.38)+' '+(mid-1.2)+
    ' Q'+(knee-2.92)+' '+mid+' '+(knee-2.3)+' '+(mid+1.42)+
    ' L'+(x-1.55)+' '+(y+.65)+' L'+(x+1.55)+' '+(y+.65)+
    ' Q'+(knee+2.44)+' '+(mid+2.1)+' '+(knee+2.24)+' '+mid+
    ' Q'+(hip+3.1)+' '+(top+2.9)+' '+(hip+2.72)+' '+top+'Z');
  sock.setAttribute('transform','translate('+x+' '+y+') rotate('+angle+')');
}
// When an interaction interrupts a stride, put the raised foot down
// before following the next route. New taps can replace the pending route.
function settleFeet(){
  const t=clamp((clock-braking.start)/(braking.end-braking.start),0,1);
  const blend=t*t*(3-2*t);
  actor.style.setProperty('--rise','0px');
  braking.feet.forEach(({x,lift,angle},i)=>{
    const offset=(i?1.65:-1.65)-x;
    drawLeg(i,{x:x+offset*blend,angle:angle*(1-blend),
      lift:lift*(1-blend)+.27*Math.sin(Math.PI*t)*Math.min(1,Math.abs(offset)/6)},0);
  });
  if(t>=1){
    braking=null;
    actor.classList.remove('gait');
  }
}
function drawWalk(m,q){
  const phase=q%2, stride=Math.sin(phase*Math.PI);
  const name=stride>.75?'trail':stride>.18?'step':stride<-.65?'pivot':'pass';
  const rise=(.5-stride*stride)*.85*Math.min(1,m.length/11);
  show(name,m.dir);
  actor.classList.add('gait');
  const correction={pass:0,step:.38,trail:-.32,pivot:-.05};
  actor.style.setProperty('--rise','calc('+(-rise-correction[name])+' * var(--unit))');
  m.feet=feet.map((_,i)=>{
    const foot=footAt(i,q,m.count,m.length);
    if(m.offsets){
      const weight=Math.max(0,1-(q-m.phase)/Math.min(.66,m.steps))**2;
      foot.x+=m.offsets[i]*weight;
    }
    drawLeg(i,foot,rise);
    return foot;
  });
}

function endWalk(m){
  motion=null;
  actor.classList.remove('gait');
  show(m.jointed?'pivot':'w4',m.dir);
  if(m.called)connect('walk',1,25000);
  const line=m.called?['はい、到着。','ここ、落ち着く。','…呼んだ？']:null;
  after(145,()=>travel('stand',()=>{
    after(340,()=>rest(m.called?5600:3100,line));
  }));
}
// Rebase on the visible hip position, even if the viewport changed during
// the stand-up sequence. Keep the current foot forward on a redirected walk.
function planWalk(target,dir,called){
  const edge=margin(),to=clamp(target,edge,1-edge);
  const distance=Math.abs(to-x)*room.clientWidth/unit();
  const animate=jointed&&!reduced.matches&&upper.every(ready);
  if(distance<.8||(to-x)*dir>0){position(to);endWalk({dir,called,jointed:animate});return}
  const phase=motion?.stride??0;
  const ideal=Math.round(distance/(animate?13:16)+phase%1);
  const steps=(animate?Math.max(ideal,Math.ceil(distance/17+phase%1)):clamp(ideal,1,20))-phase%1;
  const count=Math.round(steps+phase);
  const length=distance/steps;
  const offsets=motion?.feet?.map((foot,i)=>foot.x-footAt(i,phase,count,length).x);
  const duration=clamp(distance*39+220,Math.max(180,steps*385),Math.max(350,steps*660));
  motion={start:clock,from:x,to,duration,dir,steps,called,phase,count,length,offsets,jointed:animate,stride:phase,short:distance<12,portrait:portrait()};
}
function walk(target,called=false){
  const edge=margin();
  target=clamp(target,edge,1-edge);
  const dist=target-x;
  if(motion&&Math.abs(motion.to-target)<.005){
    motion.called=motion.called||called;
    return;
  }
  const dir=dist>0?-1:1;
  if(motion&&dir===motion.dir&&Math.abs(dist)>.01){
    planWalk(target,dir,called);return;
  }
  begin('walk');
  if(Math.abs(dist)<.035){rest(4100,called?'ここでいい？':'');return}
  for(const id of walking)prepare(id);
  if(called&&['sit','idle','blink'].includes(pose))say('よいしょ…',650);
  travel(dir===1?'pivot':'pivot-R',()=>{
    silence();
    const deadline=clock+1450;
    function startWalking(){
      if(!room.clientWidth||!room.clientHeight){after(100,startWalking);return}
      if(walking.some(id=>images[id].complete===false)&&clock<deadline){after(60,startWalking);return}
      if(!['pass','step','trail','w4'].every(ready)){rest(3200);return}
      planWalk(target,dir,called);
    }
    after(136,startWalking);
  });
}
function move(){
  const m=motion,p=clamp((clock-m.start)/m.duration,0,1);
  const ramp=Math.min(.2,.6/m.steps);
  const progress=(p<ramp?p*p/(2*ramp):p>1-ramp?1-ramp-(1-p)**2/(2*ramp):p-ramp/2)/(1-ramp);
  position(m.from+(m.to-m.from)*progress);
  if(p>=1){endWalk(m);return}
  const stride=m.stride=m.phase+progress*m.steps;
  if(m.jointed){drawWalk(m,stride);return}
  const n=Math.floor(stride),f=stride-n;
  const swing=n%2?'w2':'pass',contact=n%2?'stride':n%4?'w3':'w1';
  // A short shuffle uses bent knees. Avoid the full split stride and
  // settle on the support leg before drawing both feet together.
  let id=f<.22?swing:f<.46?'step':f<.72?contact:'trail';
  if(m.short)id=progress<.28?'pass':progress<.55?'w2':progress<.82?'trail':'w4';
  else if(m.steps*(1-progress)<.095)id='pass';
  if(!ready(id))id=f<.22?'pass':'step';
  show(id,m.dir);
}
// The eyes meet briefly at first. As she gets comfortable she holds the
// gaze and sometimes initiates a little wave. Responding to it is optional.
function gaze(){
  begin('gaze');
  const level=closeness(), smiles=level>=2||Math.random()<.18+.17*level;
  const pause=Math.round(random(730,1140)+level*225);
  sequence([
    [0,'peek'],[540,'look'],
    [pause,smiles?'soft':'hide',Math.random()<.5?'':smiles?'…ふふ。':'…見てないし。',1800],
    [pause+1370,smiles&&level>=3?'wave':smiles?'look':'peek'],
    [pause+2630,()=>rest(3200)]
  ]);
}
function bangs(){
  begin('bangs');
  sequence([[0,'temple'],[455,'comb'],[1060,'tuck',Math.random()<.5?'前髪、のびた。':'',1950],
    [1920,'temple'],[2260,()=>rest(3000)]]);
}
function rubEyes(){
  begin('rub');
  sequence([[0,'sleepy'],[540,'rub'],[870,'rubMore'],[1190,'rub'],[1550,'rubMore'],
    [2040,'sleepy',Math.random()<.6?['…ねむ。','目、しぱしぱ。']:'',1620],[2670,'blink'],[3160,()=>rest(3700)]]);
}
function shoulders(){
  begin('shoulders');
  sequence([[0,'shoulder'],[660,'shrug'],[1370,'exhale'],[2030,'shoulder'],
    [2410,'shrug'],[3060,'exhale',Math.random()<.65?['ふぅ…。','肩、こった。']:'',1860],
    [3930,'shoulder'],[4360,()=>rest(3500)]]);
}
function sulk(){
  begin('pout');
  sequence([[0,'look'],[500,'pout',Math.random()<.6?['…むぅ。','べつに。']:'',1650],
    [2310,'blink'],[2580,()=>rest(3100)]]);
}
function mishap(){
  begin('oops');
  sequence([[0,'roll'],[570,'phoneLow'],[1650,'phoneUp',['…あと１本。','寝る前に、ね。'],1720],
    [4010,'bonk','あぅっ。',880,()=>radio.fx('tap')],
    [4950,'ouch',closeness()>=2?['…なでて。','笑ったでしょ。']:['…いった。','今の、見た？'],2480],
    [7780,'roll',''],[9200,'side'],[10800,()=>rest(4100)]]);
}
function phone(){
  begin('phone');
  const longer=Math.random()<.5;
  sequence([
    [0,'flat'],[850,'phone',['ちょっとだけ…','何分たったっけ。','あと１本だけ。'],3100],
    [3610,'scroll'],[4110,'phone'],[6590,'scroll','…ふふっ。',1490],
    [7560,'phone'],...(longer?[[10100,'scroll'],[10700,'phone']]:[]),
    [longer?12500:9400,'flat',''],
    [longer?13900:10800,()=>{
      const r=Math.random();
      if(r<.24&&available('nap'))nap();
      else if(r<.56&&available('glasses'))glasses(false);
      else if(r<.81&&available('rub'))rubEyes();
      else rest(3900);
    }]
  ]);
}
function retie(byTap=false,letDown=false){
  begin('hair');
  const pause=letDown?Math.round(random(8800,14500)):0;
  const start=byTap?'…髪、気になる？':letDown?'ちょっと、ほどこ。':['ちょっと、髪…','ゴム、ゆるんだ。'];
  sequence([
    [0,'untie',start,1960],
    [770,'loose'],
    ...(letDown?[[1770,'smooth'],[2760,'down',''],[4790,'downBlink'],[5230,'down'],
      [6860,'downBlink'],[8590,'down',closeness()>=2?'下ろすのも、あり？':'…らく。',1880],
      [pause+1410,'smooth','']]:[]),
    [pause+2250,'gather',''],
    [pause+2980,'lift'],
    [pause+3910,'tie',undefined,0,()=>radio.fx('tap')],
    [pause+4590,'pat',byTap?'…どう？':['よし。','ん、すっきり。'],2060,()=>{if(byTap)connect('hair')}],
    [pause+6930,()=>rest(3300)]
  ]);
}
function glasses(byTap=false){
  begin('glasses');
  sequence([
    [0,'slipped',byTap?'…ずれてる？':'あれ…',1320],
    [1370,'bridge','',0,()=>radio.fx('tap')],
    [1980,'adjust',byTap?'…ありがと。':'見えた。',1460,()=>{if(byTap)connect('glasses')},byTap?'glasses':undefined],
    [3600,()=>rest(2850)]
  ]);
}
function teaTime(afterMeal=false){
  begin('tea');lastTea=clock;
  const startTea=afterMeal?'食後のお茶〜。':night?'あったまろ。':closeness()>=2?['お茶にしよ。','ひと休み。','きみのぶんも、いれたよ。']:['お茶にしよ。','ひと休み。'];
  sequence([
    [0,'cup',startTea,2200],
    [2550,'tea',''],
    [4100,'warm',['はぁ〜…','…ほっとする。','おいし。','ふぅ…、からだに染みる。'],2200],
    [6680,'cup',''],[8080,'tea'],[9260,'warm',undefined,0,()=>mote('♪',-16,29,5.3,'#dc9554',0,1850,-3)],
    [11140,()=>rest(2850)]
  ]);
}
function stretch(){
  begin('stretch');
  sequence([[0,'stand'],[430,'stretch','ん〜〜っ。',1650],[1960,'lean'],[3520,'stretch'],[4280,'stand'],[4950,()=>rest(3200)]]);
}
function lounge(){
  begin('roll');
  sequence([[0,'flat',['もう動けません。','床と、なかよし。','…つかれた。'],3000],
    [3240,'roll',''],[5090,'side','ごろごろ…',1860],[7260,'roll',''],
    [9130,'flat'],[10850,()=>rest(3500)]]);
}
function sleepLine(){
  return [
    ['…おかわり。','…あと５分。','…しゃけぇ。'],['…おむすび。','ん〜、あと５分。'],
    ['…はんぶんこ。','きみのぶんも…。'],['…となり、来て。','…好き、かも。'],
    ['…すきぃ。','ぎゅー…して。','もうちょっと、一緒…。']
  ][closeness()];
}
function nap(tipsy=false){
  begin('nap');
  const wakeAt=Math.round(tipsy?random(14000,18600):night?random(24000,33300):random(15800,21900));
  const mumble=Math.round(random(6700,8600));
  sequence([
    [0,'pillow',tipsy?'…もう、むりぃ。':['あと５分だけ…','冬眠したい…','ちょっと寝る。'],2900],
    [3100,'sleep','',0,doze],
    ...(Math.random()<.80?[[mumble,'murmur',sleepLine,2100],[mumble+920,'dream'],[mumble+2500,'sleep','']]:[]),
    [wakeAt,'pillow'],[wakeAt+1080,'yawn','ふあぁ…',1700],
    [wakeAt+3050,()=>rest(4300)]
  ]);
}
function stroll(){
  const side=x<.415?1:x>.585?-1:Math.random()<.5?-1:1;
  const far=margin();
  let target=.5+side*random(.105,.235);
  if(Math.abs(x-.5)>.12&&Math.random()<.35)target=random(.455,.545);
  if(Math.abs(clamp(target,far,1-far)-x)<.035)target=x<.5?1-far:far;
  walk(clamp(target,far,1-far));
}
// Day and night weights, minimum separation (seconds), and the actual action.
// A small recency history also includes gestures started by the user.
const habits={
  gaze:[16,14,25,gaze],bangs:[9,6,49,bangs],shoulders:[7,7,56,shoulders],
  rub:[6,12,43,rubEyes],pout:[5,4,63,sulk],hair:[11,9,49,()=>retie(false,Math.random()<(night ? .64 : .39))],
  phone:[12,9,53,phone],walk:[15,10,31,stroll],nap:[8,17,76,nap],roll:[10,10,49,lounge],
  stretch:[8,5,57,stretch],tea:[8,10,65,teaTime],glasses:[5,4,57,glasses],
  oops:[4,5,160,mishap]
};
const seenAt=new Map(),recent=[];
function rememberAction(id){
  if(!Object.prototype.hasOwnProperty.call(habits,id))return;
  recent.unshift(id);
  recent.length=Math.min(3,recent.length);
  seenAt.set(id,clock);
}
function available(id){
  return !recent.includes(id)&&clock-(seenAt.get(id)??-Infinity)>=habits[id][2]*1000;
}
// A quiet invitation only at the end of a rest. It carries no points
// and expires without a reminder, including in hands-free viewing mode.
function invite(){
  begin('gaze');
  nextInvite=clock+random(165000,265000);
  sequence([
    [0,'peek'],[670,'look','…ねえ。',1400],
    [2210,'pout',['…ハート、ほしい。','…ハート、ちょうだい。'],3300,()=>{
      asking=true;
      mote('heart',x>.55?16:-16,32,5.8,'',0,2950,2);
    }],
    [5600,'look',''],[7190,'soft'],[8480,()=>rest(3600)]
  ]);
}
function advance(){
  if(closeness()===4&&clock>=nextInvite&&clock-lastLove>35000&&available('gaze')){
    invite();return;
  }
  const options=[];
  let sum=0;
  for(const [id,[dayWeight,nightWeight,,action]] of Object.entries(habits)){
    if(!available(id))continue;
    let weight=night?nightWeight:dayWeight;
    const age=clock-(seenAt.get(id)??-45000);
    weight*=1+Math.min(age/125000,2.2);
    if(id==='gaze')weight*=1+closeness()*.15;
    if(!seenAt.size&&['gaze','bangs','shoulders','hair','rub','pout'].includes(id))weight*=3;
    if(id==='nap'&&recent[0]==='rub')weight*=2.5;
    if(id==='stretch'&&recent[0]==='nap')weight*=3;
    if(id==='tea'&&recent[0]==='walk')weight*=1.7;
    if(id==='walk'&&recent[0]==='stretch')weight*=2;
    sum+=weight;
    options.push({end:sum,action});
  }
  const draw=Math.random()*sum;
  const chosen=options.find(o=>draw<o.end);
  if(chosen)chosen.action();
  else rest(3800);
}
function chat(){
  ensureAudioOn();
  radio.fx('talk');
  if(scene==='walk'||scene==='stretch'||(scene==='idle'&&!atRest())){
    say(scene==='walk'?'てくてく…':scene==='stretch'?'ん〜っ。':'よいしょ。',1100);return;
  }
  if(scene==='gaze'){
    if(asking){say('…そう、あのハート。',1560);return}
    const familiar=closeness()>=2;
    connect('gaze',2);
    begin('talk');
    sequence(familiar?
      [[0,'soft','…気づいた？',1350],[1650,'wave','こっち、おいで。',2050],[4000,()=>rest(3400)]]:
      [[0,'hide','…見てた？',1800],[2150,'peek',''],[2850,()=>rest(3400)]]);
    return;
  }
  if(scene==='hair'){
    if(pose==='pat'){care('love');return}
    if(['down','smooth','downBlink'].includes(pose)){
      connect('hair');say(['…なに？','たまには、ね。','…こっちも好き？','きみ、髪下ろす派？','じゃ、もう少しこのまま。'][closeness()],2150);return;
    }
    say(pose==='lift'||pose==='gather'?'…んむ。':'ちょっと待って。',1250);return;
  }
  if(scene==='tea'){say(pose==='tea'?'…あつっ。':['…お茶。','ひと休み中。','きみも飲む？','ちょっと飲む？','ひとくち、どーぞ。'][closeness()],1960);return}
  if(scene==='glasses'){say(['ちゃんと見えてるよ。','…指紋つくよ。','きみの顔も見えた。','近っ。…まあ、いいか。','…もっと近くてもいいよ。'][closeness()],2050);return}
  if(scene==='nap'&&(sleeping(pose)||pose==='pillow')){
    begin('nap');
    if(sleeping(pose)){
      sequence([[0,'murmur',sleepLine,2050],[980,'dream'],[2400,'sleep','',0,doze],[11500,()=>rest(4800,'…おはよ。')]]);
    }else{
      sequence([[0,'pillow','…あと５分。',2500],[2700,'sleep','',0,doze],[12800,()=>rest(4800,'…おはよ。')]]);
    }
    return;
  }
  if(actionKeys.includes(scene)){
    if(!received)return;
    if(scene==='food'){say(eating()?'…ひとくちいる？':'…お腹いっぱい。',2000);return}
    if(scene==='drink'&&!drinking())return;
    if(scene==='drink'&&pose!=='tipsy'){say('おつかれ〜。',2300);return}
    if(clock-lastHeartMote>650){
      lastHeartMote=clock;
      say(scene==='drink'?closeness()>=3?['…くっつこ。','肩かしてぇ。']:['しらふ、だよぉ。','…んふふ。']:repeats[closeness()],2300);
      popHearts();
    }
    return;
  }
  if(scene==='roll'&&pose==='roll'){mishap();return}
  const reactions={phone:['…のぞいた？','気になる？','これ、見て。','こっち来て。見せる。','一緒に見よ。枕、半分ね。'][closeness()],roll:'ここ、あいてるよ。',oops:pose==='ouch'?'…いたかった。':'あっ、ちょっと。',bangs:'はねてる？',rub:'…起きてるよ。',pout:'むぅ〜。',shoulders:'…肩、貸して。'};
  if(reactions[scene]){say(reactions[scene],2150);connect('chat');return}
  const level=closeness();
  connect('chat');
  begin('talk');
  const answers=[
    ['さあね…','…なんか用？','ぼーっとしてた。','ちゃんと、ごはん食べた？','水分、とってる？'],
    ['きみも休めば？','そこ、座る？','今日もおつかれ。','野菜も、ちょっとは食べてね。','今日も、よくがんばったね。'],
    ['もうちょい、こっち。','休憩、付き合うよ。','今日も会えたね。','献立、考えるのつかれたぁ…','きみといると、ほっとする。'],
    ['きみの隣、眠くなる。','くっついて、いい？','今日も隣がいい。','きみのために、なんか作ろっか。','…もう少しだけ、そばにいて。'],
    ['…ひざ、貸して。','今日はもう、なんもせん。','…甘えていい？','栄養バランスより、今はきみ。','ずっと、ここにいていいよ。']
  ];
  const response=['pout','peek','soft','soft','wave'][level];
  sequence([[0,'look',level>=3?'ん〜？':'ん？',880],
    [1020,response,answers[level],3150],
    ...(level>=3?[[2850,level===4?'soft':'shy']]:[]),
    [4450,()=>rest(3200)]]);
}
function syncClock(){
  if(document.hidden||prefs.open){lastFrame=0;return}
  const t=performance.now();
  if(lastFrame)clock+=t-lastFrame;
  lastFrame=t;
}
// A tap can occur halfway through a long idle timer. Start the new
// drawing's exposure at the tap, not at the last idle update.
document.addEventListener('click',syncClock,true);
document.addEventListener('keydown',syncClock,true);
function tick(){
  syncClock();
  if(document.hidden||prefs.open)return;
  if(clock>=nextCompany){nextCompany=clock+150000;if(bond<36)connect("together")}
  if(braking)settleFeet();
  while(events.length&&events[0].when<=clock){events.shift().fn()}
  if(motion)move();
  if(bubblesUntil&&clock>=bubblesUntil&&!(window.voice&&voice.isSpeaking()))silence();
  // Display-rate timing for movement, quiet timers for long holds.
  const remaining=(events[0]?.when??clock+110)-clock;
  if(motion||braking||remaining<145)frameId=requestAnimationFrame(tick);
  else timerId=setTimeout(tick,Math.min(94,remaining-114));
}
let frameId,timerId;
function updateClock(){
  cancelAnimationFrame(frameId);clearTimeout(timerId);lastFrame=0;
  if(!document.hidden&&!prefs.open)frameId=requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',updateClock);

const setAudio=on=>{
  setToggle('audio',on,['声と音楽を出す','声と音楽を消す']);
  const hint=$('audioHint');
  if(hint&&(on||userMuted))hint.classList.add('hide');
};
function ensureAudioOn(){
  if(userMuted||radio.isOn())return;
  unlockedOnce=true;
  radio.enable().then(on=>setAudio(on)).catch(()=>{});
}
document.addEventListener('audiointerrupted',()=>setAudio(false));
$('audio').addEventListener('click',async()=>{
  try{
    const nextOn=await radio.toggle();
    userMuted=!nextOn;
    setAudio(nextOn);
    if(nextOn&&!unlockedOnce){
      unlockedOnce=true;
      if(atRest()){
        const lv=closeness();
        const [line,vid]=lv>=4
          ?['きみのそばで、声だせるのうれしいな。','new_audio_2']
          :lv>=2?['ん、やっとお話しできるね。','new_audio_1']
          :['あ、声、きこえる？','new_audio_0'];
        begin('talk');
        sequence([[0,'look'],[220,'soft',line,2800,null,vid],[3100,()=>rest(3400)]]);
      }
    }
  }catch{
    setAudio(false);notice('この端末では音を再生できません');
  }
});

$('floor').addEventListener('click',e=>{
  if(!room.clientWidth||!room.clientHeight)return;
  ensureAudioOn();
  const edge=margin(),target=clamp(e.clientX/room.clientWidth,edge,1-edge);
  const ring=document.createElement('div');ring.className='ring';ring.style.left=target*100+'%';ring.style.top='var(--seat)';
  room.append(ring);setTimeout(()=>ring.remove(),770);
  radio.fx('tap');walk(target,true);
});
// The top of her head and the ponytail are touch targets when she is sitting.
// Keep the usual talk action for all other taps and keyboard activation.
function atRest(){return (scene==='idle'||scene==='talk')&&['idle','sit','blink','surprise','peek','look','soft','wave','pout'].includes(pose)}
function touchPet(e){
  ensureAudioOn();
  if(e.detail&&atRest()){
    const b=sprite.getBoundingClientRect();
    const u=(e.clientX-b.left)/b.width, v=(e.clientY-b.top)/b.height;
    if(v<.35||(u>.73&&v<.69)){retie(true,u>.73&&v<.69);return}
    if(u>.09&&u<.72&&v>=.37&&v<.55){glasses(true);return}
  }
  chat();
}
$('pet').addEventListener('click',touchPet);
for(const key of actionKeys)$(key).addEventListener('click',()=>care(key));
$('time').addEventListener('click',()=>{
  ensureAudioOn();
  setNight(!night);settings.night=night;radio.fx(night?'moon':'sun');
  if(scene==='idle'){
    const line=night
      ?['もう夜かぁ。','ランプ、あったかいね。']
      :closeness()>=2?['まぶし…','おはよ…、まだ眠い。','おはよ。今日もいい日にしよ。']:['まぶし…','おはよ…、まだ眠い。'];
    say(line,2700);
  }
});
function watch(on){
  cancelHold();
  quiet=on;room.classList.toggle('watching',on);$('restore').hidden=!on;
  for(const el of [$('care'),$('tools'),$('pet'),logo])el.inert=on;
  if(on){
    notice('画面をタップするとボタンが戻ります',2800);
    if(document.fullscreenEnabled&&room.requestFullscreen){
      try{room.requestFullscreen({navigationUI:'hide'}).then(()=>{
        if(!quiet&&document.fullscreenElement===room)return document.exitFullscreen();
      }).catch(()=>{})}catch{}
    }
  }else{
    $('notice').classList.remove('show');
    if(document.fullscreenElement===room)document.exitFullscreen().catch(()=>{});
  }
  if(balloon.classList.contains('saying'))fitBalloon();
}
$('watch').addEventListener('click',()=>watch(true));
$('restore').addEventListener('click',()=>watch(false));
document.addEventListener('fullscreenchange',()=>{if(quiet&&!document.fullscreenElement)watch(false)});
document.addEventListener('keydown',e=>{
  if(prefs.open)return;
  if(e.key==='Escape'&&quiet){watch(false);return}
  if(quiet||e.repeat||e.ctrlKey||e.altKey||e.metaKey||!atRest())return;
  switch(e.key.toLowerCase()){
    case 'h':ensureAudioOn();retie(true);break;
    case 'g':ensureAudioOn();glasses(true);break;
    case 't':ensureAudioOn();teaTime();break;
  }
});
window.addEventListener('resize',()=>{
  if(!room.clientWidth||!room.clientHeight)return;
  const before=x;
  position(x);
  if(motion){
    const edge=margin();
    const target=clamp(motion.to,edge,1-edge);
    if(before!==x||target!==motion.to||motion.portrait!==portrait())planWalk(target,motion.dir,motion.called);
  }
  if(balloon.classList.contains('saying'))fitBalloon();
});
function arrive(){
  preload();
  function fallback(){
    const seated=()=>{if(pose==='idle')show('sit')};
    if(ready('sit'))seated();
    else images.sit.addEventListener('load',seated,{once:true});
  }
  sprite.addEventListener('error',fallback);
  if(sprite.complete&&sprite.naturalWidth===0)fallback();
  if(reduced.matches&&!ready('sit'))fallback();
  position(.5);show('idle');
  const welcome=closeness()>=2&&Math.random()<.68;
  const pause=Math.round(random(3700,5350));
  if(welcome)sequence([[250,'look'],[690,'wave',greeting,2540],[3290,'idle',''],[pause,advance]]);
  else{
    say(greeting(),pause-680);
    sequence([[pause-580,'blink',''],[pause-350,'sit'],[pause,advance]]);
  }
  frameId=requestAnimationFrame(tick);
}

// Settings modal (accessible via right-top button OR classic 5s logo long-press)
const logo=$('logo'),prefs=$('prefs');
function openSettings(){
  if(quiet||document.hidden||prefs.open)return;
  renderBond();
  syncSoundUI();
  confirmMode(false);
  prefs.showModal();
  updateClock();
}
let hold=null;
function cancelHold(){
  if(!hold)return;
  clearTimeout(hold.timer);
  hold=null;
  logo.classList.remove('holding');
}
function startHold(id,x,y){
  if(hold||quiet||document.hidden||prefs.open)return;
  logo.classList.add('holding');
  hold={id,x,y,timer:setTimeout(()=>{
    cancelHold();
    openSettings();
  },5000)};
}
$('openPrefs').addEventListener('click',openSettings);
logo.addEventListener('contextmenu',e=>e.preventDefault());
logo.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  logo.setPointerCapture(e.pointerId);
  startHold(e.pointerId,e.clientX,e.clientY);
});
logo.addEventListener('pointermove',e=>{
  if(hold?.id===e.pointerId&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>22)cancelHold();
});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  logo.addEventListener(type,e=>{if(hold?.id===e.pointerId)cancelHold()});
}
document.addEventListener('pointerdown',cancelHold,true);
logo.addEventListener('keydown',e=>{
  if(e.key===' '||e.key==='Enter'){
    e.preventDefault();
    if(!e.repeat)startHold(e.key);
  }
});
logo.addEventListener('keyup',e=>{if(hold?.id===e.key)cancelHold()});
logo.addEventListener('blur',cancelHold);
window.addEventListener('blur',cancelHold);
window.addEventListener('pagehide',cancelHold);
document.addEventListener('visibilitychange',cancelHold);

function syncSoundUI(){
  const vols=radio.getVolumes();
  const vPct=Math.round(vols.voice*100), bPct=Math.round(vols.bgm*100);
  $('voiceVol').value=String(vPct);$('voiceVolVal').textContent=vPct+'%';
  $('bgmVol').value=String(bPct);$('bgmVolVal').textContent=bPct+'%';
}
$('voiceVol').addEventListener('input',e=>{
  const pct=Number(e.target.value);
  $('voiceVolVal').textContent=pct+'%';
  radio.setVoiceVolume(pct/100);
});
$('bgmVol').addEventListener('input',e=>{
  const pct=Number(e.target.value);
  $('bgmVolVal').textContent=pct+'%';
  radio.setBgmVolume(pct/100);
});
$('sampleGrid').addEventListener('click',async e=>{
  const btn=e.target.closest('button[data-sample]');
  if(!btn||!window.voice)return;
  userMuted=false;unlockedOnce=true;
  const ok=await voice.preview(btn.dataset.sample);
  if(ok)setAudio(true);
});

function renderBond(){
  $('points').textContent=String(bond);
  $('bondFill').style.width=bond/36*100+'%';
  const lv=closeness();
  $('relationship').textContent=['そっけない','少し打ち解ける','親しくなる','甘え始める','好感度MAX'][lv];
  document.querySelectorAll('.levelPick button').forEach((btn,i)=>{
    btn.classList.toggle('active',i===lv);
  });
}
document.querySelector('.levelPick').addEventListener('click',e=>{
  const btn=e.target.closest('button[data-bond]');
  if(!btn)return;
  bond=Number(btn.dataset.bond);
  pendingRankUp=0;
  try{localStorage.setItem(bondKey,String(bond))}catch{}
  renderBond();
});
function confirmMode(confirming){
  $('prefsHome').hidden=confirming;
  $('confirmReset').hidden=!confirming;
  $('resetError').hidden=true;
  $('prefsTitle').textContent=confirming?'好感度をリセットしますか？':'お部屋・音声の設定';
  prefs.scrollTop=0;
  if(prefs.open)$(confirming?'cancelReset':'askReset').focus();
}
function clearBondState(){
  bond=0;
  pendingRankUp=0;
  credited.clear();
  nextCompany=clock+65000;nextInvite=clock+42000;
  lastLove=-Infinity;loveCount=0;
  // Drop any queued affectionate lines and points from the old interaction.
  rest(4200);
}
$('closePrefs').addEventListener('click',()=>prefs.close());
$('askReset').addEventListener('click',()=>confirmMode(true));
$('cancelReset').addEventListener('click',()=>confirmMode(false));
prefs.addEventListener('cancel',e=>{
  if(!$('confirmReset').hidden){e.preventDefault();confirmMode(false)}
});
prefs.addEventListener('close',updateClock);
$('refreshRoom').addEventListener('click',()=>location.reload());
$('resetBond').addEventListener('click',()=>{
  if(!prefs.open||$('confirmReset').hidden)return;
  try{localStorage.removeItem(bondKey)}
  catch{$('resetError').hidden=false;return}
  clearBondState();
  renderBond();
  prefs.close();
  notice('好感度を0に戻しました');
});
arrive();
