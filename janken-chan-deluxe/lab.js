'use strict';
const Lab=(()=>{
 const {fmt,pct,hands:H,rivals:R,badges:B,numbers:N}=Game;
 const names=['勝ち','あいこ','負け'],col=['#ff756d','#ffdc50','#50caff'],outcol=['#4ef1be','#ffda67','#ff8baa'];
 const panel=$('panel'),box=$('content'),tabs=$('tabs');
 const sections={ten:'10回勝負',guess:'手を予想',mission:'数字ミッション',result:'10回チャレンジ',rank:'ランキング',log:'対戦履歴',stats:'統計',exp:'確率実験',badges:'実績・称号',numbers:'数字図鑑',rival:'あいてをえらぶ',help:'あそびかた'};
 let page='log',op=-1,span=0,filter=2,howMany=25,chosen=0,runToken=0;
 const button=(text,key,value,on=false,extra='')=>'<button data-act="'+key+'" data-v="'+value+'" aria-pressed="'+on+'" '+extra+'>'+text+'</button>';
 function group(data,key,value){
   return '<div class="group">'+data.map(([v,label])=>button(label,key,v,value===v)).join('')+'</div>'
 }
 function open(p){
   op=state.op;span=0;filter=2;howMany=25;chosen=state.experiment?.me??0;
   render(p);panel.showModal();$('close').focus({preventScroll:true})
 }
 function render(p=page,keep=false){
   const oldTop=box.scrollTop;
   runToken++;page=p;
   const main=['log','stats','exp'],collection=['badges','numbers','rank'],tasks=['ten','guess','mission'];
   const set=main.includes(p)?main:collection.includes(p)?collection:tasks.includes(p)?tasks:[];
   panel.querySelector('h2').textContent=set===tasks?'チャレンジ':set===main?'じゃんけん研究所':set===collection?'コレクション':sections[p];
   tabs.innerHTML=set.map(k=>button(sections[k],'page',k,k===p)).join('');
   tabs.hidden=!set.length;
   let list=op===-1?rows:rows.filter(x=>x.op===op);
   if(span)list=list.slice(-span);
   let body='';
   if(p==='log'||p==='stats'){
     body='<div class="filters">'+group([[-1,'全員'],...R.map((v,i)=>[i,v])],'op',op)+group([[10,'直近10回'],[100,'直近100回'],[0,'全期間']],'span',span)+'</div>';
     body+=p==='log'?log(list):stats(list)
   }
   if(p==='rank')body=rankBoard();
   if(p==='ten')body=ten();
   if(p==='result')body=result();
   if(p==='guess')body=guess();
   if(p==='mission')body=missions();
   if(p==='exp')body=experiments();
   if(p==='badges')body=achievements();
   if(p==='numbers')body=numbers();
   if(p==='rival')body=rival();
   if(p==='help')body=help();
   box.innerHTML=body;box.scrollTop=keep?oldTop:0;
 }
 function metric(labels,values,colors=outcol){
   return '<div class="metrics">'+labels.map((name,i)=>'<div><span>'+name+'</span><b style="color:'+colors[i]+'">'+values[i]+'</b></div>').join('')+'</div>'
 }
 function hand(i){return '<span class="mini" style="--hand:'+col[i]+'">'+glove(i)+H[i]+'</span>'}
 function bars(labels,values,total,colors=col,added=null){
   return '<div class="bars">'+labels.map((label,i)=>{
     const denom=Array.isArray(total)?total[i]:total;
     return '<div style="--bar:'+colors[i%colors.length]+'"><span>'+label+'</span><div class="track"><i style="width:'+(denom?values[i]*100/denom:0)+'%"></i></div><span>'+fmt(values[i])+(added?'/'+fmt(denom):'回')+'</span><b>'+pct(values[i],denom)+'</b></div>'
   }).join('')+'</div>'
 }
 const none='<div class="empty">'+glove(1)+'<h3>ここに対戦の記録がのこるよ</h3><p>好きな手をタップして勝負してみよう！</p>'+button('ゲームにもどる','close',0)+'</div>';
 function log(list){
   if(!list.length)return none;
   let picked=list.filter(x=>filter===2||x.result===filter).reverse();
   const a=Game.summary(list);
   let head='<div class="subtitle"><h3>'+fmt(list.length)+'回の内訳</h3>'+group([[2,'すべて'],[1,'勝ち '+a.wl[0]],[0,'あいこ '+a.wl[1]],[-1,'負け '+a.wl[2]]],'filter',filter)+'</div>';
   if(!picked.length)return head+'<p class="hint">この条件にあう記録はまだないよ。</p>';
   return head+'<p class="tip">行をタップすると、メダルの計算が見られるよ。</p><div class="logs"><div class="line columns"><span>回</span><span>自分</span><span>あいて</span><span>結果</span><span>獲得</span><span>残り</span></div>'+
   picked.slice(0,howMany).map(x=>{
     const date=new Date(x.time).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
     return '<details><summary class="line"><span>'+fmt(x.serial)+'</span>'+hand(x.me)+hand(x.cpu)+'<b style="color:'+outcol[1-x.result]+'">'+names[1-x.result]+'</b><span>'+fmt(x.won)+'枚</span><span>'+fmt(x.bank)+'</span></summary><div class="explain">'+date+'　対戦相手　'+R[x.op]+'　'+(x.cost?'投入 '+x.cost+'枚':'追加投入なし')+'<br>'+
     (x.result===1?'（数字 '+x.base+' ＋ あいこ '+x.draws+'）× '+x.bet+'枚 × '+x.mult+'倍 ＝ '+fmt(x.regular)+'枚'+(x.slot?'<br>スロット '+x.slot+'　＋'+x.slotWin+'枚':'')+(x.fever?'<br>フィーバー　'+fmt(x.regular+x.slotWin)+' × ２':'')+'<br>合計　<strong>'+fmt(x.won)+'枚</strong>'+(x.restart?'　再始動！':'')+(x.bonus?'　連勝ボーナス！':''):
     x.result===0?'あいこ '+x.draws+'回。次に勝てばルーレットに ＋'+x.draws+'！':'今回は獲得なし。')+
     (x.revive?'<br>復活！ 次の勝負は無料。':x.free?'<br>復活で無料の勝負。':'')+
     (x.feverStart?'<br>ここから５勝負は２倍！':'')+
     (x.guess!=null?'<br>相手の予想　'+H[x.guess]+(x.guess===x.cpu?'　的中！':'　はずれ'):'')+
     (x.round?'<br>10回チャレンジ　投入 '+x.cost+'枚、獲得 '+fmt(x.won)+'枚':'')+
     (x.bank===0&&x.result!==0&&!x.revive?'　このあと30枚を補充。':'')+'</div></details>'
   }).join('')+'</div>'+(picked.length>howMany?button('もっと見る　残り'+fmt(picked.length-howMany)+'件','more',0,false,'class="more"'):'')+
   '<p class="tip">獲得はもらった枚数、残りはその手を出した直後のメダルだよ。</p>'
 }
 function trend(list){
   if(list.length===1)return '<p>いまの記録は '+list[0].bank+' 枚。もう１回遊ぶと線がつながるよ。</p>';
   const max=Math.max(1,list.reduce((a,x)=>Math.max(a,x.bank),0));
   const step=Math.ceil(list.length/450);
   const pts=[];
   list.forEach((x,i)=>{if(i%step===0||i===list.length-1)pts.push((56+526*i/(list.length-1)).toFixed(1)+','+(132-110*x.bank/max).toFixed(1))});
   return '<svg class="chart" viewBox="0 0 600 170" role="img" aria-label="メダルの推移"><path d="M56 22H582M56 77H582M56 132H582"/><polygon points="56,132 '+pts.join(' ')+' 582,132" fill="#ffcd4218"/><polyline points="'+pts.join(' ')+'" stroke="#ffcb44"/><text x="48" y="26" text-anchor="end">'+fmt(max)+'</text><text x="48" y="136" text-anchor="end">0</text><text x="56" y="158">'+fmt(list[0].serial)+'回目</text><text x="582" y="158" text-anchor="end">'+fmt(list[list.length-1].serial)+'回目</text></svg>'
 }
 function stats(list){
   if(!list.length)return none;
   const a=Game.summary(list),n=list.length,[win,tie,loss]=a.wl;
   const most=Math.max(...a.cpu),idx=a.cpu.indexOf(most);
   const clue=a.cpu.filter(v=>v===most).length>1?'いちばん多い手が同点だよ。もっと調べてみよう。':
   'この'+n+'回で、相手がいちばん多く出したのは <strong>'+H[idx]+'</strong>。'+(op===0?'「ふつう」では、次の手もそれぞれ３分の１で出るよ。':op===-1?'相手をしぼって比べてみよう。':'これに勝てる手は <strong>'+H[(idx+2)%3]+'</strong>。次も同じ傾向かな？');
   const codes=[1,2,3,5,7,10,20,50,100];
   return '<section><h3>勝負の結果　'+fmt(n)+'回</h3>'+bars(names,a.wl,n,outcol)+
   '<p class="hint">あいこをのぞく勝率は <strong>'+pct(win,win+loss)+'</strong>　'+win+'勝 ÷ 決着した'+(win+loss)+'回</p></section>'+
   '<section><h3>相手が出した手</h3>'+bars(H,a.cpu,n)+'<p class="hint">'+clue+'</p></section>'+
   '<section><h3>自分が出した手</h3>'+bars(H,a.self,n)+'<h3>どの手でよく勝てた？</h3>'+bars(H,a.wins,a.self,col,true)+'<p class="tip">勝った回数 ÷ その手を出した回数。ここではあいこも数えるよ。</p></section>'+
   '<section><h3>いちばん長く続いた回数</h3>'+metric(['連勝','連続あいこ','連敗'],a.runs.map(k=>k+'回'))+
   '<p class="tip">連勝・連敗はあいこを飛ばして数えるよ。「全員」は相手を区別せず、選んだ期間の順に数えるよ。</p></section>'+
   '<section><h3>メダルの残り　'+fmt(list[list.length-1].bank)+'枚</h3>'+trend(list)+'<p class="tip">選んだ相手と勝負した直後の持ち枚数。ほかの相手との勝負や補充でも増減するよ。</p></section>'+
   '<section><h3>ルーレットの数字</h3>'+bars(codes.map(String),codes.map(v=>a.freq[v]||0),win,['#ffcb44'])+
   '<p class="tip">勝った'+win+'回のうち、各数字で止まった割合だよ。ボーナスを足す前の数字を数えているよ。</p></section>'
 }
 function experiments(){
   return '<p class="lead">同じ手を出し続けたら、どれくらい勝てる？</p><p>相手の手は毎回それぞれ３分の１。実験でメダルや対戦履歴は変わらないよ。</p>'+
   '<section class="expbox"><div class="subtitle"><h3>出す手</h3>'+group(H.map((k,i)=>[i,hand(i)]),'choose',chosen)+'</div><h3>実験する回数をタップ</h3><div class="expbuttons">'+[100,1000,10000].map(n=>button(fmt(n)+'回','test',n)).join('')+'</div></section><div id="result" aria-live="polite">'+(state.experiment?expView(state.experiment):'<p class="hint">まずは100回。そのあと１万回で、グラフの形を見くらべよう。</p>')+'</div>'
 }
 function curve(e){
   const ticks=e.curve.filter(x=>[1,10,100,1000,10000].includes(x[0]));
   const x=v=>51+529*Math.log10(v)/Math.log10(e.n),y=v=>181-157*v;
   const lines=col.map((color,j)=>'<polyline stroke="'+color+'" points="'+e.curve.map(t=>x(t[0]).toFixed(2)+','+y(t[j+1]/t[0]).toFixed(2)).join(' ')+'"/>').join('');
   return '<svg class="chart curve" viewBox="0 0 620 222" role="img" aria-label="相手の手の割合。点線は３分の１">'+[0,.5,1].map(d=>'<path d="M51 '+y(d)+'H580"/><text x="45" y="'+(y(d)+5)+'" text-anchor="end">'+d*100+'%</text>').join('')+ticks.map(t=>'<path d="M'+x(t[0])+' 24V181"/><text x="'+x(t[0])+'" y="208" text-anchor="middle">'+fmt(t[0])+'回</text>').join('')+lines+'<path style="stroke:#fff" stroke-dasharray="6 6" d="M51 '+y(1/3)+'H580"/><text x="45" y="'+(y(1/3)+4)+'" text-anchor="end">⅓</text></svg>'
 }
 function expView(e){
   return '<section><h3>'+H[e.me]+'で '+fmt(e.n)+'回 勝負した結果</h3>'+metric(names,e.outcomes.map(v=>fmt(v)+'回'))+'<h3>相手が出した手</h3>'+bars(H,e.counts,e.n)+'<h3>相手の手の割合はどう変わった？</h3><div class="legend">'+H.map((h,i)=>'<span style="color:'+col[i]+'">● '+h+'</span>').join('')+'</div>'+curve(e)+
   '<p class="tip">白い点線が３分の１。横は右に１目盛り進むと回数が10倍になるよ。</p><div class="checkpoints"><div><b>回数</b>'+H.map(h=>'<b>'+h+'</b>').join('')+'</div>'+e.curve.filter(t=>[10,100,1000,10000].includes(t[0])).map(t=>'<div><span>'+fmt(t[0])+'</span>'+t.slice(1).map(v=>'<span>'+pct(v,t[0])+'</span>').join('')+'</div>').join('')+'</div><p class="hint">たくさん試すと３分の１に近づきやすいよ。途中で離れることもあるね。</p>'+(state.research?'<p class="tip">★ 称号「実験博士」を獲得済み</p>':'')+'</section>'
 }
 function run(n){
   const e=Game.experiment(n,chosen);
   state.experiment=e;
   if(n===10000)state.research=true;
   Game.unlock(state,rows);save();redraw();audio.tune([523,784,1046],.09);
   const token=++runToken;
   const start=performance.now();
   function draw(now){
     if(token!==runToken||!panel.open)return;
     const t=reduce?1:Math.min(1,(now-start)/880);
     if(t<1){
       $('result').innerHTML='<section><h3>実験中　'+fmt(Math.floor(n*t))+' / '+fmt(n)+' 回</h3><div class="track"><i style="background:#4ef1be;width:'+t*100+'%"></i></div></section>';
       requestAnimationFrame(draw)
     }else{
       $('result').innerHTML=expView(e);audio.coin();
       if(box.scrollHeight>box.clientHeight)box.scrollTo({top:$('result').offsetTop-8,behavior:reduce?'auto':'smooth'})
     }
   }
   requestAnimationFrame(draw)
 }
 function achievements(){
   return '<div class="subtitle"><h3>実績　'+state.badges.length+' / '+B.length+'</h3><span>称号　<strong>'+(state.title===null?'まだなし':B[state.title][2])+'</strong></span></div><p class="tip">達成した実績をタップすると、その称号を筐体につけられるよ。</p><div class="badges">'+B.map(([name,info,title],i)=>{
     const has=state.badges.includes(i);
     return button(icon('cup')+'<span><b>'+name+'</b><small>'+info+'</small><em>'+(state.title===i?'使用中　':'称号　')+title+'</em></span>','title',i,state.title===i,has?'':'disabled')
   }).join('')+'</div>'
 }
 function numbers(){
   return '<h3>集めた数字　'+state.numbers.length+' / '+N.length+'</h3><p>対戦の通し番号、１回で獲得した枚数、勝負直後の残り枚数が下の数字とぴったり合うと、光るよ。あいこも１回だよ。</p><div class="numbers">'+N.map(v=>'<span class="'+(state.numbers.includes(v)?'got':'')+'">'+v+'</span>').join('')+'</div>'+button('数字ミッションを見る','page','mission',false,'class="quiet"')+'<p class="hint">同じ数字がならぶ「ゾロ目」を探そう。777は見つかるかな？</p>'
 }
 function rival(){
   return '<p class="lead">手の出し方のくせを見つけよう！</p><p>タイプ A・B・C は、それぞれどれか１つの手を出しやすいよ。「履歴・統計」で相手を選んで予想しよう。</p><div class="rivals">'+R.map((r,i)=>{
     const list=rows.filter(x=>x.op===i),a=Game.summary(list);
     return button('<b>'+r+'</b><span>'+(i?'攻略モード':'どの手も３分の１')+'</span><small>'+fmt(list.length)+'回対戦　'+a.wl[0]+'勝</small>'+(state.op===i?'<em>対戦中</em>':''),'switch',i,i===state.op)
   }).join('')+'</div><p class="tip">連勝数は相手ごとに記録されるよ。あいこは連勝が続くよ。</p>'
 }
 function rankBoard(){
   return '<p class="tip">このブラウザの歴代ベスト５。連勝は相手ごとに、ひと続きの勝負で伸ばした最高記録を数えるよ。</p>'+
   [['ten','10回チャレンジの増減','枚'],['won','１回の獲得枚数','枚'],['streak','連勝記録','連勝'],['bank','所持メダル','枚']].map(([key,label,unit])=>{
     const best=Game.ranks(rows,key);
     return '<section><h3>'+label+'</h3>'+(best.length?best.map((r,i)=>'<div class="rankrow"><b>'+['１位','２位','３位','４位','５位'][i]+'</b><strong>'+(key==='ten'?signed(r.score):fmt(r.score))+unit+'</strong><span>'+fmt(r.serial)+'回目</span><time>'+new Date(r.time).toLocaleDateString('ja-JP')+'</time></div>').join(''):'<p class="tip">記録はまだないよ。</p>')+(key==='ten'?button('10回チャレンジ','page','ten',false,'class="quiet"'):'')+'</section>'
   }).join('')
 }
 function missions(){
   return '<p>それぞれちがう数字を３つ集めると称号がもらえるよ。対戦中はいつでも自動で記録するよ。</p>'+Game.missionInfo.map(([name,text,title],i)=>{
     const a=state.missions[i];
     return '<section><h3>'+name+'　'+a.length+' / 3</h3><p>'+text+'</p><div class="markrow">'+[0,1,2].map(j=>'<span class="'+(a[j]?'found':'')+'">'+(a[j]||'？')+'</span>').join('')+'</div><p class="tip">'+(a.length===3?'★ 達成！　':'集めるともらえる称号　')+title+'</p></section>'
   }).join('')+button('称号をつける','page','badges',false,'class="more"')
 }
 function guess(){
   const mine=rows.filter(x=>x.op===state.op),past=mine.slice(-20),tried=mine.filter(x=>x.guess!=null),wins=tried.filter(x=>x.guess===x.cpu).length;
   return '<section><h3>'+R[state.op]+'の手　直近'+past.length+'回</h3>'+(past.length?bars(H,Game.summary(past).cpu,past.length):'<p>まずは直感で予想してみよう！</p>')+
    '<p class="hint">'+(state.op?'いちばん多く出ている手はどれかな？':'どの手も毎回３分の１。これまで少なかった手も、次の確率は同じだよ。')+'</p></section>'+
    '<section class="challenge-box"><h3>次に相手が出す手は？</h3><p>予想を１つ選んでから、自分の手を出そう。正解してもメダルの枚数は変わらないよ。</p><div class="guessbox">'+H.map((h,i)=>button(hand(i),'guess',i,state.guess===i)).join('')+'</div>'+
    (state.guess!==null?button('予想を取り消す','guess',-1,false,'class="quiet"'):'')+'</section><section><h3>この相手への予想成績</h3>'+metric(['予想','的中','的中率'],[tried.length+'回',wins+'回',pct(wins,tried.length)])+'</section>'
 }
 function ten(){
   const a=state.ten,done=state.tenLast,blocked=state.draws>0||state.retry;
   return '<section class="challenge-box"><h3>10勝負で何枚ふやせるかな？</h3><p>１〜５枚を毎回好きに選べるよ。あいこは回数に入らないよ。得点は、もらったメダルから使ったメダルを引いた数。自動補充の30枚は得点に入らないよ。</p>'+
    (a?'<div class="progress">'+Array.from({length:10},(_,i)=>'<i class="'+(i<a.count?'passed':'')+'"></i>').join('')+'</div>'+metric(['決着','勝ち','増減'],[a.count+'/10',a.wins+'回',signed(a.net)+'枚'])+button('つづける','close',0,false,'class="more"'):(blocked?'<p class="hint">今のあいこ・復活の勝負が終わるとスタートできるよ。</p>':button('10回チャレンジを始める','begin',0,false,'class="more"')))+'</section>'+
    (done?'<section><h3>前回の結果</h3>'+metric(['勝ち','負け','増減'],[done.wins+'回',10-done.wins+'回',signed(done.net)+'枚'])+'</section>':'')+
    button('ランキングを見る','page','rank',false,'class="quiet"')
 }
 function result(){
   const t=state.tenLast,rec=Game.ranks(rows,'ten')[0];
   return '<section class="challenge-box done"><h3>10勝負 おつかれさま！</h3><div class="resultNum">'+signed(t.net)+'枚</div><p>'+t.wins+'勝　'+(10-t.wins)+'敗</p><p>'+((rec&&rec.serial===t.serial)?'★ 自己ベスト！':'自己ベスト　'+signed(rec.score)+'枚')+'</p>'+
   button('ランキングを見る','page','rank',false,'class="more"')+button('もう一度チャレンジ','page','ten',false,'class="quiet"')+button('ゲームにもどる','close',0,false,'class="quiet"')+'</section>'
 }
 function help(){
   return '<section><h3>１．枚数を選んで、手をタップ</h3><p>最初はメダル30枚。１〜５枚を選んでグー・チョキ・パーで勝負！ なくなると30枚補充されるよ。メダルはゲームの中だけで使えるよ。</p><h3>２．あいこはもう１回</h3><p>追加のメダルはいらないよ。勝負がつくまで枚数と相手はそのまま。あいこ１回につき、勝ったときの数字が１ふえるよ。</p><h3>３．勝てば数字ルーレット！</h3><p>（止まった数字 ＋ あいこの数）× 入れた枚数 × ボーナス倍率 でもらえる枚数が決まるよ。</p><p class="hint">例　７で止まって、あいこ１回、投入２枚、倍率３倍なら<br>（７＋１）×２×３＝ <strong>48枚！</strong></p><p>倍率は１、２、３、５、10倍。３・５・７・10連勝と、その後の５連勝ごとに２倍以上が出るよ。再始動することもあるよ！</p></section>'+
     '<section><h3>特別なチャンス</h3><p>★ フィーバーが始まると、次の５勝負は獲得メダルが２倍。あいこでは残り回数は減らないよ。</p><p>★ ときどき回る数字スロット。777なら777枚、ほかのゾロ目は数字を３つ足した枚数が加わるよ。フィーバー中は合計が２倍！</p><p>★ 負けても「復活」が出たら、同じ枚数で次の１勝負は無料。負けた記録はそのまま残るよ。</p><p>★ 金の手はチャンス！ 虹色や暗転は大当たりの合図だよ。</p></section><section><h3>くせを調べよう</h3><p>「あいて」でタイプを変更。「履歴・統計」で出した手の割合を比べよう。確率実験では１万回まで試せるよ。</p>'+
     button('確率実験をひらく','page','exp',false,'class="more"')+'<h3>声と効果音</h3><p>左上のスピーカーで「声と効果音」「効果音のみ」「音なし」の順に切り替え。声は端末の日本語読み上げを使うよ。</p><h3>記録について</h3><p>履歴や実績はこのブラウザに保存されるよ。プライベートブラウズやサイトデータの削除に気をつけてね。</p></section>'+
     '<details class="odds"><summary>ルーレットの確率を見る</summary>'+bars(Game.prizes.map(String),Game.probabilities,1000,['#ffcf52'])+'<p class="tip">1,000回のうち何回くらい出るかの目安だよ。必ずこの回数になるわけではないよ。</p></details>'
 }
 panel.addEventListener('click',e=>{
   const btn=e.target.closest('button');
   if(e.target===panel){
     const b=panel.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close()
   }
   if(!btn)return;
   const {act,v}=btn.dataset,n=Number(v);
   audio.click();
   if(btn.id==='close'||act==='close'){panel.close();return}
   if(act==='page'){render(v);return}
   if(act==='begin'&&!state.ten&&!state.retry&&!state.draws){
     state.ten={start:state.serial+1,net:0,count:0,wins:0};
     save();redraw();rest();panel.close();toast('10回チャレンジ スタート！');audio.tune([523,659,784,1046]);return
   }
   if(act==='guess'){
     state.guess=n<0?null:n;save();redraw();rest();panel.close();toast(n<0?'予想を取り消したよ':'予想は'+H[n]+'！ 次は自分の手を出そう');return
   }
   if(act==='switch'){
     if(!state.draws&&!state.retry){if(state.op!==n)state.guess=null;state.op=n;save();redraw();rest();toast(R[n]+' と勝負！',1250)}
     panel.close();return
   }
   if(act==='test'){run(n);return}
   if(act==='op'){op=n;howMany=25}
   if(act==='filter'){filter=n;howMany=25}
   if(act==='span'){span=n;howMany=25}
   if(act==='choose')chosen=n;
   if(act==='more')howMany+=25;
   if(act==='title'&&state.badges.includes(n)){state.title=n;save();redraw()}
   render(page,act==='title'||act==='more')
 });
 panel.onclose=()=>{runToken++};
 return {open}
})();
