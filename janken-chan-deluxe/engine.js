'use strict';
const Game = (()=>{
  const hands=['グー','チョキ','パー'], rivals=['ふつう','タイプ A','タイプ B','タイプ C'];
  const prizes=[1,2,3,5,100,7,10,20,50];
  const probabilities=[795,132,42,13,1,8,6,2,1];
  const milestones=[3,5,7,10];
  const numbers=[1,2,3,5,7,10,11,20,22,33,44,50,55,66,77,88,99,100,111,222,333,444,555,666,777,888,999,1000];
  const fmt=n=>n.toLocaleString('ja-JP');
  const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—';
  function setup(){
    const order=[0,1,2];
    for(let i=2;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]]
    }
    return {bank:30,bet:1,fever:0,retry:false,guess:null,ten:null,tenLast:null,missions:[[],[],[]],op:0,order,draws:0,streaks:[0,0,0,0],sound:2,numbers:[],badges:[],title:null,experiment:null,serial:0};
  }
  function opponent(s,r=Math.random()){
    if(!s.op)return Math.floor(3*r);
    return (s.order[s.op-1]+(r<.6?0:r<.8?1:2))%3
  }
  function spin(r=Math.random()){
    let t=0;
    for(let i=0;i<prizes.length;i++){
      t+=probabilities[i];
      if(r*1000<t)return prizes[i]
    }
    return 50
  }
  // 1 = win, 0 = draw, -1 = loss
  function judge(me,cpu){return [0,1,-1][(cpu-me+3)%3]}
  const missionInfo=[
    ['素数ハンター','１と自分でしか割り切れない２以上の整数。２、３、５などを獲得しよう。','素数名人'],
    ['平方数マスター','同じ整数をかけた数。１×１、２×２、３×３などの枚数を獲得しよう。','かけ算名人'],
    ['ゾロ目あつめ','11、22、333など、同じ数字の並びを獲得枚数か残り枚数で見つけよう。','ゾロ目名人']
  ];
  function prime(n){
    if(!Number.isInteger(n)||n<2)return false;
    for(let k=2;k*k<=n;k++)if(n%k===0)return false;
    return true
  }
  function repeat(n){return /^([1-9])\1+$/.test(String(n))}
  function missionValues(won,bank){
    return [prime(won)?[won]:[],won>0&&Number.isInteger(Math.sqrt(won))?[won]:[],[won,bank].filter(repeat)]
  }
  function reels(rng){
    const odds=rng();
    if(odds<.01)return '777';
    const v=1+Math.floor(8*rng()),digit=v<7?v:v+1;
    if(odds<.18)return String(digit).repeat(3);
    const a=Math.floor(10*rng()),b=Math.floor(10*rng()),c=Math.floor(10*rng());
    return ''+a+b+((a===b&&b===c)?(c+1)%10:c)
  }
  function play(state,me,rng=Math.random){
    const s={...state,streaks:[...state.streaks],numbers:[...state.numbers],badges:[...state.badges],missions:state.missions.map(a=>a.slice()),ten:state.ten?{...state.ten}:null};
    const {bet,op,guess}=s;
    const free=s.retry;
    const cost=s.draws||free?0:bet;
    if(!Number.isInteger(bet)||bet<1||bet>5||s.bank<cost||!hands[me])throw new Error('invalid turn');
    const cpu=opponent(s,rng()),result=judge(me,cpu);
    s.guess=null;
    const draws=s.draws+(result===0?1:0);
    const streak=result===1?++s.streaks[op]:result===-1?(s.streaks[op]=0):s.streaks[op];
    let base=0,mult=1,restart=false,bonus=false,slot='';
    if(result===1){
      base=spin(rng());
      bonus=milestones.includes(streak)||streak>10&&streak%5===0;
      const n=rng();
      mult=n<.001?10:n<.004?5:n<.018?3:n<.054||bonus?2:1;
      restart=base>=3&&rng()<.32;
      if(rng()<.075)slot=reels(rng)
    }
    const slotWin=slot==='777'?777:repeat(slot)?Number(slot[0])*3:0;
    if(guess===cpu)s.guessHit=true;
    if(slot==='777')s.lucky7=true;
    const fever=s.fever>0;
    const regular=base?(base+draws)*bet*mult:0;
    const won=(regular+slotWin)*(fever?2:1);
    const revive=result===-1&&!free&&rng()<.045;
    s.retry=revive||(free&&result===0);
    const feverStart=result!==0&&!fever&&!revive&&rng()<.024;
    if(feverStart)s.fever=5;
    else if(fever&&result!==0)s.fever--;
    s.draws=result===0?draws:0;
    s.bank+=won-cost;
    const bank=s.bank,serial=++s.serial;
    if(result!==0&&!revive)s.bet=Math.max(1,Math.min(bank,bet));
    const found=numbers.filter(n=>!s.numbers.includes(n)&&[bank,won,serial].includes(n));
    s.numbers.push(...found);
    const discoveries=[];
    missionValues(won,bank).forEach((vs,i)=>vs.forEach(n=>{
      if(!s.missions[i].includes(n)&&s.missions[i].length<3){s.missions[i].push(n);discoveries.push([i,n])}
    }));
    const premium=slotWin===777||base===100||won>=100?3:won>=50||mult>=5?2:won>=20||bonus||mult>=3?1:0;
    const row={serial,me,cpu,result,bet,cost,op,draws,base,mult,won,bank,streak,bonus,restart,time:Date.now(),fever,feverStart,slot,slotWin,regular,revive,free,guess,premium};
    if(s.ten){
      s.ten.net+=won-cost;
      if(result!==0)s.ten.count++;
      if(result===1)s.ten.wins++;
      row.round=s.ten.start;
      if(s.ten.count===10){
        row.finish=s.tenLast={...s.ten,serial,time:row.time};
        s.ten=null
      }
    }
    return {s,row,found,discoveries}
  }
  function ranks(all,key){
    let entries=[];
    if(key==='ten')entries=all.filter(r=>r.finish).map(r=>({serial:r.serial,score:r.finish.net,time:r.time}));
    else if(key==='streak'){
      const peaks=[null,null,null,null];
      for(const r of all){
        if(r.result===1)peaks[r.op]=r;
        if(r.result===-1&&peaks[r.op]){entries.push(peaks[r.op]);peaks[r.op]=null}
      }
      entries.push(...peaks.filter(Boolean))
    }else entries=all.filter(r=>r[key]>0);
    return entries.map(r=>({serial:r.serial,score:key==='ten'?r.score:r[key],time:r.time})).sort((a,b)=>b.score-a.score||a.serial-b.serial).slice(0,5)
  }
  function summary(rows){
    const out={self:[0,0,0],cpu:[0,0,0],wins:[0,0,0],wl:[0,0,0],runs:[0,0,0],freq:{},total:0,best:0,types:new Set(),big:0,topBet:0};
    let last=5,len=0;
    for(const x of rows){
      const k=1-x.result;
      out.self[x.me]++;out.cpu[x.cpu]++;out.wl[k]++;
      if(k===0){
        out.wins[x.me]++;out.freq[x.base]=(out.freq[x.base]||0)+1;out.types.add(x.op);
        out.total+=x.won;out.best=Math.max(out.best,x.won);out.big=Math.max(x.base,out.big)
      }
      if(k!==1){
        len=k===last?len+1:1;
        out.runs[k]=Math.max(out.runs[k],len);last=k
      }
      out.topBet=Math.max(out.topBet,x.bet)
    }
    let d=0;for(const x of rows){d=x.result===0?d+1:0;out.runs[1]=Math.max(d,out.runs[1])}
    return out
  }
  const badges=[
    ['初勝利','はじめて勝つ','かけだし',a=>a.wl[0]>0],
    ['三つの手','どの手でも１回以上勝つ','三刀流',a=>a.wins.every(n=>n>0)],
    ['スリーラン','同じ相手に３連勝する','連勝スター',(a,s,b)=>b>=3],
    ['ラッキー７','同じ相手に７連勝する','七色の名人',(a,s,b)=>b>=7],
    ['あいこ祭り','あいこが３回続く','あいこ王',a=>a.runs[1]>=3],
    ['フルパワー','５枚入れて勝負する','挑戦者',a=>a.topBet===5],
    ['大当たり','１勝で50枚以上もらう','メダル王',a=>a.best>=50],
    ['王冠の100','ルーレットで100を出す','伝説の王者',a=>a.big===100],
    ['全員制覇','４人の相手すべてに勝つ','攻略名人',a=>a.types.size===4],
    ['100回記念','手を合計100回出す','百戦錬磨',(a,s)=>s.serial>=100],
    ['数字集め','数字を15種類集める','数字博士',(a,s)=>s.numbers.length>=15],
    ['１万回の発見','１万回の確率実験をする','実験博士',(a,s)=>s.research],
    ...missionInfo.map(([name,,title],i)=>[name,'数字ミッションで３種類集める',title,(a,s)=>s.missions[i].length===3]),
    ['よみが当たった','次の手の予想を当てる','予想名人',(a,s)=>s.guessHit],
    ['10回完走','10回チャレンジを終える','チャレンジャー',(a,s)=>s.tenLast!=null],
    ['スリーセブン','スロットで777をそろえる','星の王様',(a,s)=>s.lucky7]
  ];
  function unlock(s,rows){
    const a=summary(rows),fresh=[],best=rows.reduce((n,x)=>Math.max(n,x.streak),0);
    badges.forEach((b,i)=>{
      if(!s.badges.includes(i)&&b[3](a,s,best)){s.badges.push(i);fresh.push(i)}
    });
    if(s.title===null&&fresh.length)s.title=fresh[0];return fresh
  }
  function experiment(n,me){
    const counts=[0,0,0],outcomes=[0,0,0],curve=[];
    for(let i=1;i<=n;i++){
      const cpu=Math.floor(Math.random()*3);
      counts[cpu]++;outcomes[1-judge(me,cpu)]++;
      if(i<=10||i%Math.max(1,Math.floor(i/36))===0||i===n||[100,1000].includes(i))curve.push([i,...counts])
    }
    return {n,me,counts,outcomes,curve}
  }
  return {hands,rivals,prizes,probabilities,numbers,badges,fmt,pct,setup,opponent,spin,judge,play,summary,unlock,experiment,ranks,missionInfo,prime,repeat,missionValues}
})();
if(typeof module!=='undefined')module.exports=Game;
