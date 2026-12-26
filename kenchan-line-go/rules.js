"use strict";
// Each leg has one speed gate and one whistle zone. Timers only run in motion mode.
const lines=[
 {name:'青空海岸線',style:'海',level:'初級',color:'#007a95',art:'title',cap:90,acc:3.0,brake:3.6,assist:5,
 stations:['海浜中央','しおかぜ浜','灯台岬','かもめ大橋','青空港'],
 legs:[[400,65,80],[520,75,90],[620,60,75],[760,80,90]]},
 {name:'もみじ山岳線',style:'山',level:'中級',color:'#c14922',art:'forest',cap:105,acc:3.15,brake:3.45,assist:3,
 stations:['ふもと町','もみじ谷','滝の沢','あかね橋','高原牧場','星見峠'],
 legs:[[540,70,85],[680,85,100],[760,65,80],[840,90,105],[980,75,90]]},
 {name:'夕映え都市線',style:'街',level:'上級',color:'#6844b9',art:'metro',cap:120,acc:3.35,brake:3.3,assist:1.5,
 stations:['夕映え中央','新みなと','海上公園','虹の大橋','空港第２','ベイタワー','未来都市'],
 legs:[[620,95,110],[740,75,90],[830,100,115],[950,90,105],[1060,105,120],[1200,80,95]]}
];
function setupLine(c){
 let prev=0;
 c.sections=c.legs.map(([length,lo,hi],i)=>{
 let start=prev;prev+=length;
 const v=c.cap/3.6,ideal=length/v+v*.5*(1/c.acc+1/c.brake);
 const gate=start+Math.round(length*(i%2?.58:.40));
 const horn=start+Math.round(length*(i%2?.28:.645));
 return {start,end:prev,length,lo,hi,gate,horn,goal:Math.ceil(ideal*1.14+2.4),ideal,station:c.stations[i+1]}
 });
 c.distance=prev;c.stops=[0,...c.sections.map(s=>s.end)]
}
lines.forEach(setupLine);
function makeRun(line){
 return {line,index:0,pos:0,v:0,results:[],total:0,elapsed:0,combo:0,gate:null,horn:null,mode:'ready',control:0,holdSpeed:false,autoStart:false,brakeForce:line.brake,clock:0,peak:0}
}
function timePoints(s,sec){
 return Math.round(clamp((s.goal+12-sec)/(s.goal+12-s.ideal))*500);
}
function startLeg(r,auto){
 r.mode='run';r.elapsed=0;r.peak=0;r.gate=r.horn=null;r.holdSpeed=false;r.autoStart=auto;
 r.control=auto?1:0;r.brakeForce=r.line.brake
}
function setPower(r,n){
 r.autoStart=false;r.control=n;r.holdSpeed=false;
 if(n===-1){
 let c=r.line,b=c.brake,left=c.sections[r.index].end-r.pos;
 let predicted=r.v*r.v/(2*b),gap=left-predicted;
 if(left>3&&predicted>3&&abs(gap)<c.assist){
 let correction=(1-abs(gap)/c.assist)*.92;
 b=clamp(r.v*r.v/(2*(predicted+gap*correction)),b*.72,b*1.25)
 }
 r.brakeForce=b
 }
}
function calcScore(r){
 let s=r.line.sections[r.index],delta=Math.round((r.pos-s.end)*100)/100,d=abs(delta);
 let rating=d<=.5?0:d<=1.5?1:d<=3?2:d<=5?3:4;
 const precision=[1000,800,550,300,0][rating],streak=rating<2?r.combo+1:0;
 let time=precision?timePoints(s,r.elapsed):0;
 let speed=r.gate?.ok?300:0,horn=r.horn?150:0;
 let combo=min(4,max(0,streak-1))*75;
 return {station:s.station,delta,rating,precision,time,speed,horn,combo,streak,seconds:r.elapsed,goal:s.goal,passing:r.gate?.v??0,peak:r.peak,points:precision+time+speed+horn+combo}
}
function ringHorn(r,emit){
 if(r.mode!=='run')return;
 let s=r.line.sections[r.index],d=s.horn-r.pos;
 if(r.horn===null&&d>=0&&d<=75&&r.v>0){r.horn=true;emit('horn',true)}
}
function physics(r,dt,emit){
 if(r.mode!=='run')return;
 let s=r.line.sections[r.index],left=s.end-r.pos,old=r.v,accel=r.control>0?r.line.acc:r.control<0?-r.brakeForce:r.holdSpeed?0:-.12;
 if(r.control>0&&left<28&&old<3.2)accel=old>=2.2?0:1.55;
 let next=clamp(old+accel*dt,0,r.line.cap/3.6);
 if(r.autoStart&&next>=r.line.cap/3.6-.001){r.control=0;r.holdSpeed=true;r.autoStart=false}
 const movingTime=next===0&&old>0?min(dt,old/(-accel)):dt;
 r.pos+=(old+next)*.5*movingTime;r.v=next;r.elapsed+=dt;r.clock+=dt;r.peak=max(r.peak,next*3.6);
 if(!r.gate&&r.pos>=s.gate){
 let v=round(r.v*3.6);
 r.gate={v,ok:v>=s.lo&&v<=s.hi};emit('gate',r.gate.ok)
 }
 if(r.horn===null&&r.pos>s.horn){r.horn=false;emit('horn',false)}
 if(r.pos>=s.end+8||(old>0&&next===0&&r.pos>=s.end-5)){
 if(r.pos>=s.end+8)r.pos=s.end+8;
 r.mode='arrived';r.v=0;r.control=0;r.autoStart=r.holdSpeed=false;
 let result=calcScore(r);r.results.push(result);r.combo=result.streak;r.total+=result.points;
 emit('arrive',result)
 }else if(old>0&&next===0){emit('short',s.end-r.pos)}
}
function scoreRank(r){
 const ratio=r.total/(1950*r.results.length+75*r.results.reduce((a,_,i)=>a+min(4,i),0));
 return ratio>=.95?'S+':ratio>=.85?'S':ratio>=.7?'A':ratio>=.5?'B':'C'
}
function ranked(list,row){
 return [...list,row].sort((a,b)=>b.score-a.score||a.time-b.time||a.err-b.err||a.id-b.id)
}
