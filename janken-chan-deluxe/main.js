'use strict';
let state=Game.setup(),rows=[],busy=true,db=null,toastTimer,resetTimer,volatile=false;
const hands=[...document.querySelectorAll('[data-hand]')],bets=[...document.querySelectorAll('[data-bet]')];
const audio=AudioBox;
function fit(){
 const {width:w,height:h}=$('stage').getBoundingClientRect();
 const tall=w/h<1.075,baseW=tall?800:1000,baseH=tall?Math.round(Math.max(967,Math.min(1190,800*h/w))):750;
 const box=$('machine');
 box.classList.toggle('tall',tall);
 box.style.height=baseH+'px';
 box.style.setProperty('--zoom',Math.min(1.3,(baseH-640)/366));
 box.style.transform='scale('+Math.min(w/baseW,h/baseH)+')';
 $('fx').width=baseW;$('fx').height=baseH
}
function toast(t,ms=2400){clearTimeout(toastTimer);$('toast').textContent=t;$('toast').classList.add('show');toastTimer=setTimeout(()=>{$('toast').classList.remove('show');$('toast').textContent=''},ms)}
function failSave(){
 if(!volatile){volatile=true;toast('このブラウザでは保存できません。閉じるまで遊べます。',4500)}
}
function save(row){
 if(!db)return;
 try{
   const tx=db.transaction(['records','prefs'],'readwrite');
   if(row)tx.objectStore('records').put(row);
   tx.objectStore('prefs').put(state,'machine');tx.onabort=failSave
 }catch{failSave()}
}
function load(){
 return new Promise(resolve=>{
   let req;
   try{req=indexedDB.open('moracchi-janken-chan-deluxe-v1',1)}catch{failSave();resolve();return}
   req.onupgradeneeded=()=>{req.result.createObjectStore('prefs');req.result.createObjectStore('records',{keyPath:'serial'})};
   req.onerror=req.onblocked=()=>{failSave();resolve()};
   req.onsuccess=()=>{
     if(volatile){resolve();return}
     db=req.result;
     const tx=db.transaction(['records','prefs']),p=tx.objectStore('prefs').get('machine'),r=tx.objectStore('records').getAll();
     tx.oncomplete=()=>{
       if(p.result){state={...state,...p.result};rows=r.result}
       else save();
       resolve()
     };
     tx.onabort=()=>{db=null;failSave();resolve()}
   }
 })
}
function message(text){$('message').textContent=text;$('message').style.fontSize=text.length>11?'23px':text.length>9?'26px':''}
function redraw(){
 digits('bank',state.bank);digits('streak',state.streaks[state.op]);
 $('versus').textContent=Game.rivals[state.op];
 $('notice').textContent=state.title!=null?'★ '+Game.badges[state.title][2]:'';
 $('sound').innerHTML=icon(['mute','fx','sound'][state.sound]);
 $('sound').setAttribute('aria-label','音を切りかえる。現在は'+['音なし','効果音のみ','声と効果音'][state.sound]);
 $('cost').textContent=state.draws?'あいこ ＋'+state.draws:state.retry?'復活！ 追加０枚':'いれる枚数';
 $('machine').classList.toggle('maxed',state.bet===5);
 $('screen').classList.toggle('fever',!!state.fever);
 $('challenge').textContent=state.ten?'残り '+(10-state.ten.count)+' 勝負':'チャレンジ';
 $('challenge').classList.toggle('active',!!state.ten||state.guess!==null);
 $('festival').textContent=state.fever?'２倍フィーバー 残り'+state.fever:state.guess!==null?'予想　'+Game.hands[state.guess]:state.ten?'スコア　'+signed(state.ten.net):'';
 if(state.guess!==null&&state.fever)$('notice').textContent='予想　'+Game.hands[state.guess];
 bets.forEach((b,i)=>{b.setAttribute('aria-label',(i+1)+'枚');b.setAttribute('aria-pressed',state.bet===i+1);b.disabled=busy||state.retry||!!state.draws||state.bank<i+1});
 $('rival').disabled=busy||state.retry||!!state.draws;
 hands.forEach(b=>b.disabled=busy)
}
function clearTurn(){
 clearTimeout(resetTimer);$('hand').style.visibility='';$('payout').innerHTML='';
 $('screen').classList.remove('jackpot','playing','spinning','golden','spectrum','revive');$('blackout').classList.remove('on');
 document.querySelectorAll('.slot.lit').forEach(e=>e.classList.remove('lit','hit'));
 hands.forEach(e=>e.classList.remove('pressed'))
}
function rest(){
 clearTurn();drawHand(state.draws?rows[rows.length-1].cpu:1);
 message(state.draws?'あいこで…！':state.retry?'復活！ もう１回！':state.guess!==null?'予想は'+Game.hands[state.guess]+'！ 手をえらぼう':state.fever?'獲得メダル２倍！':state.bet===5?'５枚で勝負！':'手をえらんでね！')
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function signed(n){return (n>0?'+':'')+Game.fmt(n)}
function flashHand(i,style=0){
 drawHand(i,style);
 const e=$('hand');e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')
}
function amount(n,cap='',bottom=''){
 $('hand').style.visibility='hidden';
 $('payout').innerHTML='<small>'+cap+'</small><strong style="font-size:'+(n.length>=5?66:n.length>=4?83:107)+'px">'+n+'</strong><small>'+bottom+'</small>'
}
function shine(i){
 const cells=$('arc').children,prev=$('arc').querySelector('.lit');
 if(prev)prev.classList.remove('lit','hit');
 cells[i].classList.add('lit');return cells[i]
}
async function slotShow(x){
 message('数字スロット！');audio.say('スロット、スタート！');
 $('payout').innerHTML='<small>７７７ で ＋７７７枚</small><div class="reels"><b>0</b><b>0</b><b>0</b></div><small id="slotStatus">ゾロ目チャンス！</small>';
 const reels=[...document.querySelectorAll('.reels b')];
 for(let i=0;i<=18;i++){
   reels.forEach((b,j)=>{
     const stop=8+j*5;
     if(i===stop){
       b.textContent=x.slot[j];b.classList.add('locked');audio.coin(4*j)
     }else if(i<stop&&!reduce)b.textContent=(i*3+j*2)%10
   });
   if(!reduce)await sleep(65)
 }
 $('slotStatus').textContent=x.slotWin?'ゾロ目！ ＋'+x.slotWin+'枚':'次に期待！';
 if(x.slotWin){burst(65,true);audio.tune([740,988,1480,1976]);audio.say(x.slot==='777'?'スリー、セブン！':'そろったよ！')}
 else audio.note(480,.28,0,'triangle',.32,310);
 await sleep(690)
}
async function premiumShow(x){
 if(x.premium===3){
   $('blackout').classList.add('on');audio.note(420,.48,0,'triangle',.6,70);
   if(!reduce)await sleep(485)
 }
 $('screen').classList.add(x.premium>=2?'spectrum':'golden');
 flashHand(x.cpu,x.premium);
 message(x.premium>=2?'虹の手、出現！':'金の手、出現！');
 audio.say(x.premium>=2?'にじいろ、きたー！':'ゴールドチャンス！');
 audio.tune([392,523,659,784,1046,1318],.065);burst(45,x.premium>=2);
 await sleep(770)
}
async function roll(x){
 const seq=[0,1,2,3,4,5,6,7,8,7,6,5,4,3,2,1];
 const target=Game.prizes.indexOf(x.base);
 const interim=x.restart?0:target;
 const steps=reduce?0:16+interim;$('screen').classList.add('spinning');
 message(x.bonus?x.streak+'連勝！ 倍率アップ！':'数字ルーレット！');
 for(let i=0;i<steps;i++){
   const k=seq[i%16],left=steps-i;
   shine(k);audio.note(480+k*82,.075,0,'square',.095);
   amount(String(Game.prizes[k]));
   await sleep((x.premium?39:25)+(left<6?(6-left)**2*(x.premium?6:2):0))
 }
 $('screen').classList.remove('spinning');shine(interim).classList.add('hit');amount(String(Game.prizes[interim]));audio.coin();
 if(x.restart){
   await sleep(385);message('まだまだ〜！');audio.say('まだまだ！');
   audio.tune([523,659,784,1046],.05);
   for(let i=1;i<=target;i++){shine(i);amount(String(Game.prizes[i]));await sleep(100)}
   shine(target).classList.add('hit');audio.coin(3)
 }
 if(x.mult>1||x.draws||x.bet>1){
   await sleep(180);
   if(x.mult>1){
     message(x.bonus?'連勝ボーナス！':'倍率チャンス！');
     amount('×'+x.mult,'ボーナス');audio.say(x.mult+'ばい！');audio.tune([660,880,990,1320],.075);burst(26);
     await sleep(680)
   }
 }
 if(x.slot)await slotShow(x);
 if(x.fever){
   const sub=x.regular+x.slotWin;
    message('フィーバー２倍！');amount('×2','フィーバー！',sub+'枚 が ２倍！');audio.tune([659,988,1318]);await sleep(510)
 }
 const jackpot=x.base===100||x.won>=100,big=x.won>=20||jackpot;
 const expr=(x.draws?'('+x.base+' ＋ '+x.draws+')':x.base)+(x.bet>1?' × '+x.bet:'')+(x.mult>1?' × '+x.mult:'');
 const formula=x.fever?(x.regular+x.slotWin)+' × 2':x.slotWin?x.regular+' ＋ '+x.slotWin:x.won!==x.base?expr:'';
 amount('+'+x.won,formula,'まい ゲット！');
 message(jackpot?'ジャックポット！':x.won>=11&&/^([1-9])\1+$/.test(String(x.won))?'ゾロ目だ！':big?'大あたり！':'やったね！');
 if(jackpot)$('screen').classList.add('jackpot');
 audio.say(jackpot?'ジャックポット！':big?'すごい！'+x.won+'まい！':x.won+'まい、ゲット！',1.35);
 audio.tune(jackpot?[523,659,784,1046,784,1046,1318,1568,2093]:[659,784,1046,1318],.09);
 burst(big?138:48,big);
 const beats=Math.min(x.won,big?14:7);
 for(let i=1;i<=beats;i++){
   digits('bank',x.bank-x.won+Math.round(x.won*i/beats));
   if(i%2||beats<5)audio.coin(i);
   if(i===7&&jackpot)burst(100,true);
   await sleep(43)
 }
 await sleep(big?710:180)
}
async function play(me){
 if(busy||$('panel').open)return;
 if(state.bank===0&&!state.draws&&!state.retry){refill();return}
 busy=true;clearTurn();$('screen').classList.add('playing');redraw();audio.prime();
 const again=state.draws>0;
 audio.say(again?'あいこで、しょっ！':'じゃん、けん、ぽん！',1.45,1.4);
 const {s,row:x,found,discoveries}=Game.play(state,me);
 state=s;rows.push(x);const earned=Game.unlock(state,rows);save(x);
 hands[me].classList.add('pressed');
 try{
   digits('bank',x.bank-x.won);
   message(again?'あいこで…':x.free?'復活じゃんけん！':x.bet===5?'５枚で じゃんけん！':'じゃんけん…');
   audio.note(320,.13,0,'triangle',.55,76);audio.note(415,.13,.28,'triangle',.55,92);
   if(!reduce){
     for(let i=0;i<6;i++){drawHand((i+me)%3);await sleep(78)}
   }else await sleep(460);
   flashHand(x.cpu);message(again?'しょっ！':'ぽん！');audio.note(970,.18,0,'square',.17,350);
   await sleep(330);
   digits('streak',x.streak);
   if(x.guess!==null){
     const good=x.guess===x.cpu;
     message(good?'予想的中！':'予想は はずれ！');
     if(good){audio.tune([659,880,1318]);burst(24)}else audio.note(440,.16,0,'triangle',.25,300);
     await sleep(560)
   }
   if(x.result===1){
     message('かち！');audio.say(x.bonus?x.streak+'れんしょう！':audio.pick(['かったね！','やるねえ！','おみごと！','大チャンス！']));
     audio.tune([523,659,784,1046]);burst(18);await sleep(x.premium?545:410);if(x.premium)await premiumShow(x);await roll(x)
   }else if(x.result===0){
     message('あいこ！ 次は ＋'+x.draws);audio.say(audio.pick(['もういっかい！','あいこだ！','気が合うね！']));audio.tune([659,784,659],.1);await sleep(385)
   }else{
     message('まけ…！');audio.note(390,.45,0,'sawtooth',.12,78);audio.say(audio.pick(['あちゃちゃ！','おっとっと！','ざんねーん！','ありゃりゃ！']),1.27,.98);
     await sleep(420);
     if(x.revive){
       $('screen').classList.add('revive');
       audio.tune([294,392,494,587,784,988,1175]);audio.say('ふっかつ！もう一回！');
       message('復活！ 追加０枚！');flashHand(x.cpu,2);burst(50,true);await sleep(670)
     }
   }
   if(x.feverStart){
     if(x.result===1)await sleep(510);
     clearTurn();$('screen').classList.add('fever');
     amount('×2','次の５勝負','獲得メダルが２倍！');message('フィーバー突入！');
     audio.say('フィーバー！５回、にばいだよ！');audio.tune([523,659,784,1046,1318,1568,2093]);burst(93,true);await sleep(990)
   }
 }finally{
   busy=false;redraw();
   const fancy=found.filter(n=>n>=11&&/^([1-9])\1+$/.test(String(n)));
   if(fancy.length){burst(70,true);toast('ゾロ目！ '+fancy.join('・')+' を発見！')}
   else if(earned.length)toast('★ 実績達成　'+earned.map(i=>Game.badges[i][0]).join('・'));
   else if(discoveries.length)toast(discoveries.map(([i,n])=>Game.missionInfo[i][0]+'　'+n+' 発見！').join(' ・ '),1450);
   if(!state.draws&&!state.retry&&!state.bank)refill();
   else resetTimer=setTimeout(rest,x.result===1?2150:1400);
   if(x.finish){Lab.open('result');audio.tune([523,659,784,1046],.105)}
 }
}
function refill(){
 if(state.bank||state.draws||state.retry)return;
 state.bank=30;state.bet=1;state.refills=(state.refills||0)+1;save();redraw();
 message('メダルを30枚 補充！');toast('メダルがなくなったので、30枚プレゼント！');
 resetTimer=setTimeout(rest,2400)
}
function configure(){
 bets.forEach((b,i)=>b.onclick=()=>{if(!busy&&!state.draws&&!state.retry&&state.bank>i){
   audio.prime();audio.coin(i);state.bet=i+1;save();redraw();rest();
   if(i===4){audio.tune([523,659,784,1046,1318],.05);audio.say('５枚で、いくよ！');flashHand(2,1);burst(18)}
 }});
 hands.forEach((b,i)=>b.onclick=()=>play(i));
 $('sound').onclick=()=>{
   state.sound=(state.sound+2)%3;audio.prime();audio.say(state.sound===2?'いくよ！':'');audio.click();
   toast(['音なし','効果音のみ','声と効果音'][state.sound],1200);save();redraw()
 };
 for(const [id,section] of [['challenge','ten'],['history','log'],['awards','badges'],['rival','rival'],['help','help']]){
   $(id).onclick=()=>{if(busy){toast('勝負が終わるまで待ってね',1150);return}audio.prime();audio.click();Lab.open(section)}
 }
}
async function start(){
 setupArt();fit();addEventListener('resize',fit);
 if(window.ResizeObserver)new ResizeObserver(fit).observe($('stage'));
 redraw();await load();busy=false;configure();redraw();rest();refill()
}
start()
