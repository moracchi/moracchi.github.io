"use strict";
const $=s=>document.getElementById(s);
const icons={
 play:'<path d="M6 4.5Q6 2 8.5 3.4L21 11q1.5 1 0 2L8.5 20.6Q6 22 6 19.5Z" fill="currentColor" stroke="none"/>',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
 map:'<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zm6-2v15m8-12v15"/>',
 down:'<path d="m5 9 7 7 7-7"/>',
 undo:'<path d="M9 4 3 10l6 6M4 10h10q7 0 7 6 0 3-3 5"/>',
 plus:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>',
 help:'<path d="M7 8c0-6 10-6 10-.5 0 3-5 3.5-5 7M12 19v.3" stroke-width="3.2"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8q3 4 0 8m3-11q6 7 0 14"/>',
 off:'<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="m17 9 5 6m0-6-5 6"/>',
 rotate:'<path d="M8 6c-9 2-8 12 4 12 11 0 14-10 2-12m3-3-4 3 3 4"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>',
 focus:'<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="3"/>',
 x:'<path d="M6 6l12 12M6 18 18 6"/>',
 build:'<path d="m4 17 10-10 4 4L8 21H4zM6 11l-3-3 5-5 3 3M13 18l3 3 5-5-3-3m-4-6 3-3 4 4-3 3"/>',
 cam:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
 horn:'<path d="M2 9h6l9-5v16l-9-5H2zm3 6 2 5h3l-2-5m13-7q3 4 0 8"/>',
 switch:'<path d="M3 8h17l-4-4M21 16H4l4 4"/>',
 reset:'<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
 check:'<path d="m4 12 5 5L20 6"/>'
};
function icon(i){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[i==='redo'?'undo':i]+'</svg>'}
document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i));
const modes=[['rail','直線'],['curve','カーブ'],['slope','坂道'],['high','高架'],['tunnel','トンネル'],['bridge','鉄橋'],['station','駅'],['crossing','踏切'],['train','電車'],['erase','消しゴム']];
const names=['かもめ島','ぐるっと島','自由な島'];
let mode='rail',mapId=0,palette=0,modeDir=1,dirty=true,driving=false;
let centerX=0,centerZ=0,yaw=-.34,pitch=.723,zoom=1,scale=1,offsetY=0,view,base,world=[],cars,trainPos=0,dir=1;
let historyList=[],redoList=[],timer=0,toastTimer=0,paused=false,viewIndex=0;
let speed=0,total=0,laps=0,pedal=0,hold=0,tunnelAmount=0;
const SAVE='ken-train-v1';
let saved={};
try{saved=JSON.parse(localStorage.getItem(SAVE))||{}}catch{}
let muted=!!saved.muted;
const pack=()=>JSON.stringify([tiles,startKey,fromDir,palette]);
function save(){
 saved.active=mapId;saved[mapId]=pack();saved.muted=muted;
 try{localStorage.setItem(SAVE,JSON.stringify(saved))}catch{toast('このブラウザでは保存できません')}
}
function unpack(data){[tiles,startKey,fromDir,palette=0]=JSON.parse(data)}
function checkpoint(){
 historyList.push(pack());if(historyList.length>80)historyList.shift();redoList=[]
}
function recall(back){
 let a=back?historyList:redoList,b=back?redoList:historyList;
 if(!a.length)return;b.push(pack());unpack(a.pop());rebuild();fx.click()
}
function switchMap(i,reset=false){
 if(!reset&&i!==mapId){historyList=[];redoList=[]}
 mapId=i;
 if(!reset&&saved[i])unpack(saved[i]);else [tiles,startKey,fromDir]=makeMap(i);
 $('name').textContent=names[i];
 drop(base);base=mesh(()=>scenery(i));select('rail');home();rebuild()
}
function rebuild(){
 planRoute();
 if(routeLen)trainPos=startDist();
 dir=1;
 $('undo').disabled=!historyList.length;$('redo').disabled=!redoList.length;
 document.querySelector('[data-mode=train] img').src=images[palette];
 for(let m of world.slice(1))drop(m);
 world=[base,mesh(()=>decor(mapId,tiles)),mesh(()=>{
 seed=42;
 for(let t of Object.values(tiles)){
 local(t.x,0,t.z,0,()=>{
 if(abs(t.x)>=5||abs(t.z)>=3||mapId===0&&t.z< -1&&t.x>=0&&t.x<=3){
 if(!high(t)&&!['slope','bridge'].includes(t.k))rounded(0,-.152,0,1.01,.302,1.01,.08,'9cd25c')
 }
 track(t)
 })
 }
 })];
 dirty=true;save()
}
function size(){
 W=innerWidth;H=innerHeight;dpr=min(devicePixelRatio||1,2,Math.sqrt(3200000/(W*H)));canvas.width=round(W*dpr);canvas.height=round(H*dpr);
 measure();dirty=true
}
function measure(){
 let dock=$('palette').offsetHeight||103,head=H>530?85:56;
 let avail=H-dock-head-37;
 let spanX=abs(cos(yaw))*9.3+abs(sin(yaw))*5.3,spanY=sin(pitch)*(abs(sin(yaw))*8.7+abs(cos(yaw))*4.65)+.46;
 scale=zoom*min(W*.849/spanX,avail/spanY);
 offsetY=(head-dock-17)*.5;
 view=camera([centerX,0,centerZ],yaw,pitch,scale,-2*offsetY/H)
}
function home(){yaw=-.34;pitch=.723;zoom=1;centerX=0;centerZ=0;measure();dirty=true}
function changeZoom(n){zoom=clamp(n,.55,3.14);measure();dirty=true}
function worldAt(x,y){
 let a=(x-W/2)/scale,b=(y-H/2-offsetY)/scale/sin(pitch);
 return [centerX+cos(yaw)*a+sin(yaw)*b,centerZ+cos(yaw)*b-sin(yaw)*a]
}
function screenAt(x,z){
 x-=centerX;z-=centerZ;
 return [W/2+(cos(yaw)*x-sin(yaw)*z)*scale,H/2+offsetY+(sin(yaw)*x+cos(yaw)*z)*scale*sin(pitch)]
}
function marker(x,z){
 let el=$('cursor');if(!canBuild(x,z)||driving){el.style.display='none';return}
 let [a,b]=screenAt(x-.5,z-.5);
 el.style.cssText='display:block;width:'+scale+'px;height:'+scale+'px;left:'+a+'px;top:'+b+'px;transform:matrix('+[cos(yaw),sin(yaw)*sin(pitch),-sin(yaw),cos(yaw)*sin(pitch),0,0].join(',')+')'
}
function toast(msg,ms=1600){
 $('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,ms)
}
function hint(msg,ms=2800){
 clearTimeout(timer);$('tip').textContent=msg;$('tip').hidden=!msg;
 if(ms)timer=setTimeout(()=>$('tip').hidden=true,ms)
}
function select(k){
 mode=k;modeDir=1;
 for(let e of $('palette').children){e.classList.toggle('selected',e.dataset.mode===mode);e.setAttribute('aria-pressed',e.dataset.mode===mode)}
 $('cursor').style.display='none';hint('')
}
function thumbnail(k,col=0){
 
 let m=mesh(()=>{
 seed=456;
 if(k==='train')local(0,0,0,-.91,()=>carriage(0,col));
 else if(k==='erase')local(0,0,0,1,()=>{rounded(0,.14,0,.43,.29,.87,.05,'fe775c');rounded(0,.14,-.118,.45,.306,.595,.04,'fffaf4');rounded(0,.14,-.124,.462,.316,.4,.03,'319adb')});
 else local(0,0,0,k==='curve'?-.86:k==='tunnel'?.51:1,()=>track(piece(0,0,k,k==='curve'?2:k==='slope'?0:2)))
 });
 // Fit each miniature to the tray using its projected bounds.
 let p=.536,big=-20,small=20,left=20,right=-20;
 for(let j=0;j<m.arr.length;j+=6){
 let x=m.arr[j],y=m.arr[j+1]*cos(p)-m.arr[j+2]*sin(p);big=max(big,y);small=min(small,y);left=min(left,x);right=max(right,x)
 }
 if(canvas.width!==224||canvas.height!==148){canvas.width=224;canvas.height=148}
 let q=min(201/(right-left),133/(big-small));
 let old=[W,H];W=224;H=148;
 render([m],[],camera([(left+right)/2,(small+big)/2/cos(p),0],0,p,q));
 let out=document.createElement('canvas');out.width=W;out.height=H;
 let ctx=out.getContext('2d',{willReadFrequently:true});ctx.drawImage(canvas,0,0);
 let im=ctx.getImageData(0,0,W,H),buf=im.data;
 for(let i=0;i<buf.length;i+=4){if(buf[i]===buf[0]&&buf[i+1]===buf[1]&&buf[i+2]===buf[2])buf[i+3]=0}
 ctx.putImageData(im,0,0);drop(m);[W,H]=old;return out.toDataURL()
}
let images=[];
function tray(){
 images=trains.map((c,i)=>thumbnail('train',i));
 for(let [k,label] of modes){
 let item=document.createElement('button');item.className='slot';item.dataset.mode=k;
 item.innerHTML='<img alt="" draggable="false" src="'+(k==='train'?images[palette]:thumbnail(k))+'"><span>'+label+'</span>';
 item.onclick=()=>{select(k);fx.click();
 if(k==='train')return chooseTrain();
 if(k==='high')hint('坂道の高いほうにつなごう ・ カーブも置けるよ');
 else hint(({rail:'マスをタップで設置 ・ 同じ場所をタップで回転',slope:'坂道で地上と高架をつなごう',erase:'消したい線路をタップ',bridge:'地上にも高架にもつながるよ'})[k]||'置きたいマスをタップ ・ もう一度で回転')
 };
 $('palette').appendChild(item)
 }
}
function draw(){
 if(!dirty&&!driving)return;
 if(driving){drawDrive();return}
 measure();
 drop(cars);cars=routeLen?mesh(()=>train(trainPos,dir,palette,min(3,floor((routeLen+.5)/.69)))):null;
 render(world,[cars],view,mapId===2?.35:.14);dirty=false
}
function modal(title,html){
 $('modalTitle').textContent=title;$('content').innerHTML=html;$('cover').hidden=false
}
function closeModal(){$('cover').hidden=true}
$('cover').onclick=e=>{if(e.target===$('cover'))closeModal()};$('close').onclick=closeModal;
function boot(){
 initRenderer();W=224;H=148;tray();size();switchMap(saved.active||0);draw();$('loading').hidden=true;
 window.addEventListener('resize',size);window.addEventListener('pageshow',()=>{dirty=true});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('描画を再開しています',6000)});
 canvas.addEventListener('webglcontextrestored',()=>location.reload())
}
function showMaps(){
 let detail=['トンネルと赤い鉄橋を走るコース','駅が2つある大きな周回コース','直線1本から自由につくるコース'];
 modal('島をえらぶ',names.map((n,i)=>'<button class="choose '+(mapId===i?'on':'')+'" data-id="'+i+'">'+icon(i===mapId?'check':'map')+'<span>'+n+'<small>'+detail[i]+'</small></span></button>').join('')+
 '<p>つくった線路は島ごとに、このブラウザに自動で保存されるよ。</p><button class="plain" id="reset">'+icon('reset')+'今の島を最初に戻す</button>');
 document.querySelectorAll('.choose').forEach(b=>b.onclick=()=>{
 let i=+b.dataset.id;if(i!==mapId){switchMap(i);if(i===2&&Object.keys(tiles).length===1&&tiles["0,0"])hint('まん中の線路のとなりをタップしよう',4200)}
 closeModal();fx.click()
 });
 $('reset').onclick=()=>{
 modal('最初の形に戻す？','<p>「'+names[mapId]+'」の線路を最初の形に戻すよ。ほかの島の線路はそのままだよ。</p><button id="yes" class="plain">最初の形に戻す</button>');
 $('yes').onclick=()=>{checkpoint();switchMap(mapId,true);closeModal();fx.snap()}
 }
}
function showHelp(){
 modal('あそびかた','<p><b>すぐに出発</b><br>「運転する」を押して、緑の「加速」で出発！ 押し続けるとスピードが上がるよ。離すと少しずつ減速。「定速」で今の速さをキープ。「ブレーキ」を長押しして駅の中心をねらおう。</p>'+
 '<p><b>線路をつくる</b><br>左上の島の名前から「自由な島」を選ぼう。下の部品を選んで、島をタップ。同じ部品をもう一度置くと向きが変わるよ。何もないところから始めるなら消しゴムで最初の直線を消してね。</p>'+
 '<p><b>高いところを走る</b><br>坂道でのぼり、高架を置いて、坂道でおりよう。高い線路のとなりにカーブや鉄橋を置くと、高さがそろうよ。</p>'+
 '<p><b>電車とカメラ</b><br>「電車」で色を選び、走らせたい線路をタップ。同じ場所をタップすると反対向きに。島は指で動かせるよ。2本指で広げると拡大。運転中はカメラで視点を切り替えよう。</p>')
}
function chooseTrain(){
 modal('電車をえらぶ','<div class="colors">'+images.map((src,i)=>'<button class="choose '+(i===palette?'on':'')+'" data-col="'+i+'"><img src="'+src+'" alt="">'+['あお','あか','みどり','むらさき'][i]+'</button>').join('')+'</div><p>色を決めたら、出発したい線路をタップしよう。同じ場所をもう一度タップすると電車の向きが変わるよ。</p>');
 document.querySelectorAll('[data-col]').forEach(el=>el.onclick=()=>{
 if(palette!==+el.dataset.col){checkpoint();palette=+el.dataset.col;rebuild()}
 closeModal();fx.click();hint('出発したい線路をタップしよう')
 })
}
function autoPiece(x,z,kind,prev){
 let candidates=[],kinds=kind==='curve'?['curve','bendup']:[kind];
 for(let k of kinds)for(let h of k==='bridge'?[0,1]:[0])for(let r=0;r<(k==='curve'||k==='bendup'||k==='slope'?4:2);r++){
 let p=piece(x,z,k,r,h);
 let score=(r===modeDir?.3:0)+(prev&&prev.r===r?.5:0);
 for(let d of ends(p)){
 let q=tiles[step(p,d)];
 if(!q)continue;
 if(neighbor(p,d))score+=10;
 else if(ends(q).includes(opposite(d)))score-=1;
 }
 candidates.push({p,score})
 }
 candidates.sort((a,b)=>b.score-a.score);
 let t=candidates[0].p;
 if(prev&&(prev.k===kind||kind==='curve'&&isBend(prev))){
 t={...prev,r:(prev.r+1)%(isBend(prev)||prev.k==='slope'?4:2)};
 if(isBend(t)||kind==='bridge'){
 let other={...t,k:isBend(t)?(high(t)?'curve':'bendup'):t.k,h:t.h?0:1};
 if(ends(other).filter(d=>neighbor(other,d)).length>ends(t).filter(d=>neighbor(t,d)).length)t=other
 }
 }
 return t
}
function put(x,z){
 if(!canBuild(x,z)){hint('島の近くのマスに置いてね');return}
 let k=key(x,z),prev=tiles[k],wasLoop=loop;
 if(mode==='train'){
 if(!prev){hint('電車を置きたい線路をタップしてね');return}
 checkpoint();let sides=ends(prev);
 fromDir=startKey===k?sides.find(d=>d!==fromDir):(neighbor(prev,sides[1])?sides[0]:sides[1]);
 startKey=k;rebuild();fx.snap();hint('ここから出発！ もう一度タップで反対向き');return
 }
 if(mode==='erase'&&!prev)return;
 checkpoint();
 if(mode==='erase'){delete tiles[k];if(startKey===k)startKey=null}
 else{
 let t=autoPiece(x,z,mode,prev);tiles[k]=t;modeDir=t.r;
 if(!startKey||!tiles[startKey]){startKey=k;fromDir=ends(t)[0]}
 }
 if(!wasLoop&&route.length<=1&&mode!=='erase'&&k!==startKey&&tiles[startKey]&&!ends(tiles[startKey]).some(d=>neighbor(tiles[startKey],d)))startKey=k;
 rebuild();fx.snap(mode==='erase');
 if(loop&&!wasLoop)hint('ぐるっと一周つながったよ！');
 else if(!loop&&prev&&wasLoop)hint('ここで線路が切れたよ。向きと高さを合わせよう');
 else if(!loop&&route.length&&mode!=='erase'&&!route.some(v=>v.t===tiles[k]))hint('この線路を走るには「電車」で出発点を選ぼう',2000);
 else hint('')
}
const fingers=new Map();let dragged=false,pinch,markTimer;
function gap(){let [a,b]=[...fingers.values()];return hypot(a.x-b.x,a.y-b.y)}
function pickWorld(x,y){
 let [a,b]=worldAt(x,y),gx=round(a),gz=round(b);
 // Raised pieces appear higher than their grid square.
 let [tx,tz]=worldAt(x,y+LEVEL*scale*cos(pitch)),q=tiles[key(round(tx),round(tz))];
 if(q&&high(q)){
 let err=Infinity;
 for(let n=0;n<=10;n++){
 let p=sample(q,q.r,n/10);
 err=min(err,hypot(tx-p.x,tz-p.z))
 }
 if(err<.266)return [q.x,q.z];
 }
 return [gx,gz]
}
canvas.addEventListener('pointerdown',e=>{
 if(driving||!$('cover').hidden)return;
 let x=e.clientX,y=e.clientY;
 canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x,y,sx:x,sy:y});dragged=fingers.size>1;
 if(dragged){pinch={gap:gap(),zoom};$('cursor').style.display='none'}
 else marker(...pickWorld(x,y))
});
canvas.addEventListener('pointermove',e=>{
 if(driving)return;
 let x=e.clientX,y=e.clientY,a=fingers.get(e.pointerId);
 if(!a)return;
 let old=worldAt(a.x,a.y);a.x=x;a.y=y;
 if(fingers.size===2){changeZoom(pinch.zoom*gap()/max(1,pinch.gap));return}
 if(hypot(x-a.sx,y-a.sy)>9)dragged=true;
 if(dragged){
 $('cursor').style.display='none';let p=worldAt(x,y);
 centerX=clamp(centerX+old[0]-p[0],-7,7);centerZ=clamp(centerZ+old[1]-p[1],-5,5);dirty=true
 }
});
function endTouch(e){
 if(!fingers.has(e.pointerId))return;fingers.delete(e.pointerId);
 if(!dragged&&e.type==='pointerup'&&!driving){
 let [x,z]=pickWorld(e.clientX,e.clientY);put(x,z);
 clearTimeout(markTimer);markTimer=setTimeout(()=>{$('cursor').style.display='none'},490)
 }else $('cursor').style.display='none'
}
canvas.addEventListener('pointerup',endTouch);canvas.addEventListener('pointercancel',endTouch);
canvas.addEventListener('wheel',e=>{if(!driving){e.preventDefault();changeZoom(zoom*Math.exp(-.001*e.deltaY))}},{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('pointerdown',()=>fx.start(),{capture:true});
$('undo').onclick=()=>recall(true);$('redo').onclick=()=>recall(false);
$('plus').onclick=()=>changeZoom(zoom*1.24);$('minus').onclick=()=>changeZoom(zoom/1.24);
$('rotate').onclick=()=>{yaw+=PI/2;measure();dirty=true};
$('fit').onclick=home;$('maps').onclick=showMaps;$('help').onclick=showHelp;
function syncSound(){
 for(let b of document.querySelectorAll('.music')){
 b.innerHTML=icon(muted?'off':'sound');b.setAttribute('aria-label',muted?'音を出す':'音を消す');
 b.onclick=()=>{muted=!muted;fx.mute();fx.click();syncSound();save();toast(muted?'サウンド オフ':'サウンド オン',900)}
 }
}
// Simulate travel by arc length. Camera uses a smoothed look-ahead, including
// the rising and falling tangent on graded sections.
const rideLabels=['運転席','追いかけ','全体'];
let atEnd=false,lastFrame=0,cruise=false;
function drawDrive(){
 let p=where(trainPos);
 if(viewIndex===2){
 
 let cam=camera([0,0,0],-.34,.76,min(W*.078,H*.124),.106);
 drop(cars);cars=mesh(()=>train(trainPos,dir,palette,3));render(world,[cars],cam);return
 }
 let follow=viewIndex===1;
 let a=where(trainPos-.095*dir),b=where(trainPos+.352*dir),angle=atan2(a.x-b.x,a.z-b.z);
 let dy=atan2(b.y-a.y,hypot(b.x-a.x,b.z-a.z));
 let bob=.0018*sin(total*1.2)*speed/85;
 let eye=[p.x,p.y+.22+bob,p.z],tilt=.139-.83*dy;
 let focal=min(H*.72,W*.74);
 let moving=[];
 if(follow){
 let back=where(trainPos-dir*1.02);
 let dx=p.x-back.x,dz=p.z-back.z;
 angle=atan2(-dx,-dz)+.31;
 if(hypot(dx,dz)<.16)angle=atan2(-p.dx*dir,-p.dz*dir)+.31;
 eye=[p.x+sin(angle)*2.9,p.y+1.98,p.z+cos(angle)*2.9];
 tilt=.624;focal=min(W*.65,H*.74);
 drop(cars);cars=mesh(()=>train(trainPos,dir,palette,3));moving.push(cars)
 }
 let cam=camera(eye,angle,tilt,-focal,.074);
 render(world,moving,cam,0,follow?0:tunnelAmount)
}
function nextGoal(){
 let left=loop?routeLen:dir>0?routeLen-trainPos:trainPos,station=false,dist=Infinity;
 for(let s of stops){
 let gap=(s-trainPos)*dir;
 if(loop&&gap<-.21)gap+=routeLen;
 dist=min(dist,abs(gap));
 if(gap>=-.21&&gap<=left){station=true;left=gap}
 }
 return {left:max(0,left*18),station,dist:dist*18}
}
function syncCamera(){
 $('camera').querySelector('span').textContent=rideLabels[viewIndex];
 document.querySelector('.frame').hidden=!!viewIndex;
 if(!paused)dirty=true;else drawDrive()
}
function begin(){
 if(!routeLen){hint('まずは線路を置こう！');return}
 if(route.length===1&&Object.keys(tiles).length>1){
 hint('電車の線路がつながっていないよ。「電車」で出発点を選ぼう',4700);return
 }
 if(route.length<2){hint('もう1本、線路をつないでみよう！');return}
 fx.start();fx.click();hint('');
 $('toast').hidden=true;
 driving=true;cruise=false;speed=0;pedal=0;hold=0;total=0;dir=1;laps=0;viewIndex=0;paused=false;atEnd=false;tunnelAmount=0;trainPos=startDist();

 $('build').hidden=true;$('riding').hidden=false;$('pausePanel').hidden=true;$('pause').innerHTML=icon('pause');syncCamera();
 if(!loop&&routeLen-trainPos<.52)dir=-1;
 $('pause').setAttribute('aria-label','一時停止');
 lastFrame=performance.now();hud();toast('「加速」を長押しで出発！',2650);dirty=true
}
function leave(){
 fx.stop();fx.click();driving=false;paused=false;speed=0;pedal=0;dir=1;trainPos=startDist();
 $('coast').classList.remove('locked');$('build').hidden=false;$('riding').hidden=true;$('toast').hidden=true;
 for(let e of document.querySelectorAll('.held'))e.classList.remove('held');
 dirty=true;measure()
}
function pause(){
 if(!driving)return;
 paused=!paused;$('pausePanel').hidden=!paused;
 $('pause').innerHTML=icon(paused?'play':'pause');$('pause').setAttribute('aria-label',paused?'再開':'一時停止');
 releasePedals();fx.stop();lastFrame=performance.now();dirty=true
}
function reverse(){
 if(paused)return;
 if(speed>.2){toast('電車が止まってから切り替えてね');return}
 dir=-dir;atEnd=false;fx.click();toast('進む向きを変えたよ');dirty=true
}
function hud(){
 let {left,station}=nextGoal(),label=station?'次の駅':loop?'一周':'終点';
 if(!station&&loop)left=routeLen*18-total%(routeLen*18);
 let metres=round(left);
 $('info').textContent=atEnd?'終点 ・ 折り返し':station&&left<3.8?'駅のホーム':label+'まで '+metres+' m';
 $('progress').firstElementChild.style.width=clamp(1-left/(routeLen*18))*100+'%';
 $('speedVal').textContent=round(speed);$('needle').style.transform='rotate('+(-128+speed/90*256)+'deg)';
 $('odometer').textContent=(loop?laps+' 周　':'')+floor(total)+' m';
 let k=where(trainPos).t.k;
 let label2=speed<.1?'停車中':pedal<0?'ブレーキ':pedal>0?'加速中':cruise?'定速運転':'惰行中';
 let suffix=({high:'高架',bendup:'高架',bridge:'鉄橋',tunnel:'トンネル',station:'駅',crossing:'踏切',curve:'カーブ',slope:'坂道'})[k];
 if(station&&speed>12&&left<speed*speed/(7.2*30)+speed/4)label2='減速しよう';
 else if(suffix&&W>510)label2+=' ・ '+suffix;
 $('notch').textContent=label2
}
function run(dt){
 if(!speed&&!pedal&&!dirty&&abs(tunnelAmount-(where(trainPos).t.k==='tunnel'?1:0))<.01)return;
 let old=speed,trackInfo=where(trainPos);
 let target=pedal>0?16.8:pedal<0?-32:-.77;
 let grade=trackInfo.dy*dir;
 if(!pedal&&(speed<.15||cruise))target=0;else target-=grade*4.9;
 speed=clamp(speed+dt*target,0,90);
 if(speed<.14&&pedal<=0)speed=0;
 let travel=(old+speed)*.5*dt/3.6;
 let s=trainPos+travel/18*dir;
 if(!loop&&(s>=routeLen-.13||s<=.13)&&travel>0){
 travel=abs(trainPos-clamp(s,.136,routeLen-.136))*18;
 trainPos=clamp(s,.136,routeLen-.136);speed=0;dir=-dir;atEnd=true;cruise=false;$('coast').classList.remove('locked');releasePedals();fx.vent();
 toast('終点だよ！「加速」で折り返そう',2800)
 }else trainPos=within(s);
 total+=travel;
 if(loop&&floor(total/(routeLen*18))>laps){laps++;toast(laps+' 周達成！',1600)}
 let p=where(trainPos),k=p.t.k;
 tunnelAmount=mix(tunnelAmount,k==='tunnel'?1:0,min(1,dt*8));
 if(old>0&&speed===0&&!atEnd){
 fx.vent();
 let err=min(...stops.map(x=>abs(x-trainPos)*18));
 if(err<6)toast((err<1.5?'ぴったり停車！':'駅に到着！')+'　中心から '+err.toFixed(1)+' m',2900)
 }
 let crossing=0;
 for(let r of route)if(r.t.k==='crossing'){
 let d=abs(trainPos-(r.s+r.e)*.5);
 crossing=max(crossing,clamp(1-(loop?min(d,routeLen-d):d)/2.5))
 }
 if(speed===0&&atEnd)crossing=0;
 fx.update(speed,k,pedal,total,tunnelAmount,crossing);
 if(old||speed||dirty||abs(tunnelAmount-(k==='tunnel'?1:0))>.01){hud();drawDrive();dirty=false}
}
function frame(time){
 let dt=clamp((time-lastFrame)*.001,0,.32);lastFrame=time;
 if(driving){if(!paused)run(dt);else if(dirty){drawDrive();dirty=false}}
 else if(dirty)draw();
 requestAnimationFrame(frame)
}
function releasePedals(){
 pedal=0;hold=0;
 for(let id of ['brake','power','coast'])$(id).classList.remove('held');
 dirty=true
}
function press(n){
 if(!driving||paused)return;
 fx.start();fx.click();
 if(!n&&!speed){toast('加速してから「定速」を押してね');return}
 cruise=n===0&&!cruise;
 $('coast').classList.toggle('locked',cruise);
 hold=performance.now();pedal=n;
 if(n===1){
 if(speed===0)fx.vent();atEnd=false;$('toast').hidden=true
 }
 for(let [id,v] of [['brake',-1],['coast',0],['power',1]])$(id).classList.toggle('held',n===v);
 dirty=true
}
function unpress(n){
 if(n!==pedal||!hold)return;
 let short=performance.now()-hold<180;
 if(short&&n!==0){
 let token=hold;
 setTimeout(()=>{if(hold===token)releasePedals()},n>0?445:360)
 }else releasePedals()
}
for(let [id,n] of [['brake',-1],['coast',0],['power',1]]){
 let el=$(id);el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);press(n)};
 el.onpointerup=()=>unpress(n);el.onpointercancel=releasePedals;el.onclick=e=>{if(e.detail===0){press(n);unpress(n)}}
}
for(let i=0;i<=18;i++){
 let tick=document.createElement('b');tick.style.transform='rotate('+(-128+256*i/18)+'deg)';
 if(i%2===0)tick.style.background=i>14?'#ff8944':'#eafafa';else tick.style.opacity='.51';
 $('ticks').appendChild(tick)
}
$('drive').onclick=begin;$('back').onclick=leave;$('pause').onclick=pause;$('resume').onclick=pause;
$('reverse').onclick=reverse;
$('camera').onclick=()=>{viewIndex=(viewIndex+1)%3;syncCamera();fx.click()};
$('horn').onclick=()=>{if(!paused){fx.start();fx.horn()}};
window.addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.key==='Escape'){if(!$('cover').hidden)closeModal();else if(driving)leave();return}
 if(!driving||!$('cover').hidden)return;
 if(e.code==='Space'){e.preventDefault();fx.start();fx.horn()}
 if(e.code==='ArrowUp')press(1);if(e.code==='ArrowDown')press(-1);
 if(e.key==='p')pause()
});
window.addEventListener('keyup',e=>{if(e.code==='ArrowUp')unpress(1);if(e.code==='ArrowDown')unpress(-1)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&driving&&!paused)pause()});
window.addEventListener('blur',releasePedals);
boot();syncSound();requestAnimationFrame(frame)
