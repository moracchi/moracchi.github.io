'use strict';
const $=id=>document.getElementById(id), sky=$('space').getContext('2d'), ctx=$('stage').getContext('2d');
const colors=['#42ebff','#af80ff','#ff64bb','#ffd366'], letters=['D','F','J','K'];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),rand=Math.random,TAU=Math.PI*2;
const less=matchMedia('(prefers-reduced-motion:reduce)').matches;
const stars=Array.from({length:320},()=>[rand(),rand(),rand(),rand(),rand()]);
let W,H,ratio,bottom,topY,hitY,laneWidth,radius,fieldHeight;
function size(){
  W=$('app').clientWidth;H=$('app').clientHeight;
  ratio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(2700000/(W*H)));
  for(const c of [sky,ctx]){
    c.canvas.width=Math.round(W*ratio);c.canvas.height=Math.round(H*ratio);
    c.setTransform(ratio,0,0,ratio,0,0);
  }
  const root=getComputedStyle($('app'));
  bottom=parseFloat(root.getPropertyValue('--bottom'))||0;
  topY=(parseFloat(root.getPropertyValue('--top'))||0)+clamp(H*.106,69,113);
  laneWidth=Math.min(W*.238,H*.255,164);
  radius=Math.min(laneWidth*.342,H*.074,53);
  hitY=H-bottom-Math.max(radius+15,H*.14);
  fieldHeight=hitY-topY;
}
function circle(c,x,y,r,color,width=0){
  c.beginPath();c.arc(x,y,r,0,TAU);
  if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
}
function sparkle(c,x,y,r,color,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=color;c.beginPath();
  c.moveTo(0,-r);c.quadraticCurveTo(r*.09,-r*.1,r*.84,0);
  c.quadraticCurveTo(r*.09,r*.1,0,r);c.quadraticCurveTo(-r*.09,r*.1,-r*.84,0);
  c.quadraticCurveTo(-r*.09,-r*.1,0,-r);c.fill();c.restore()
}
function sprite(n,paint){
  const a=document.createElement('canvas');a.width=a.height=n;
  const c=a.getContext('2d');c.translate(n/2,n/2);c.scale(n/2,n/2);paint(c);return a
}
const glows=[...colors,'#6274ff','#f6f5ff'].map(col=>sprite(152,c=>{
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,col);g.addColorStop(.12,col+'b0');g.addColorStop(.38,col+'42');g.addColorStop(.72,col+'0f');g.addColorStop(1,col+'00');
 circle(c,0,0,1,g)
}));
function halo(c,x,y,w,h,i,alpha){
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=alpha;c.drawImage(glows[i],x-w,y-h,2*w,2*h);c.restore()
}
const gems=colors.map(col=>sprite(192,c=>{
 const g=c.createRadialGradient(-.15,-.25,.02,0,0,.83);
 g.addColorStop(0,'#ffffff');g.addColorStop(.24,'#ffffff');g.addColorStop(.61,col);g.addColorStop(.87,col+'ba');g.addColorStop(1,col);
 circle(c,0,0,.82,g);circle(c,0,0,.82,'#ffffff',.055);circle(c,0,0,.69,col,.06);
 sparkle(c,0,0,.76,'white');circle(c,-.31,-.45,.09,'#ffffffdd')
}));
function skyFrame(t,playing){
 const c=sky;c.clearRect(0,0,W,H);
 const p=playing?beatPulse(t):0,tm=less?0:t;
 const count=clamp(Math.floor(W*H/3300),104,320);
 for(let j=0;j<count;j++){
   const [a,b,size,seed,speed]=stars[j],x=a*W,y=((b+tm*(playing?.013:.004)*(speed+.18))%1+1)%1*H;
   const r=.36+size*1.28,light=.54+Math.sin(seed*TAU+tm*(speed+1.3))*.25;
   const i=(j%5===0?5:j%4);
   c.globalAlpha=light*(playing?.72:1);
   if(seed>.91){halo(c,x,y,r*8,r*8,i,.59);sparkle(c,x,y,r*3.5,colors[i]||'#ffffff')}
   else circle(c,x,y,r*.8,j%3===0?'#d7d8ff':colors[i]||'#fff');
 }
 c.globalAlpha=1;
 if(!less){
   for(let i=0;i<7;i++){
     let u=(tm*.134+i*.173+1)%1, x=(((i*37)%97)/97-.08)*W+u*W*.17,y=u*H*.99;
     if(playing&&Math.abs(x-W/2)<laneWidth*1.93)continue;
     let len=H*(.065+.046*(i%3)),dx=len*.32;
     c.globalAlpha=Math.sin(u*Math.PI)**4*.49;
     const g=c.createLinearGradient(x-dx,y-len,x,y);g.addColorStop(0,colors[i%4]+'00');g.addColorStop(1,colors[i%4]);
     c.strokeStyle=g;c.lineWidth=1.1;c.beginPath();c.moveTo(x-dx,y-len);c.lineTo(x,y);c.stroke();
     halo(c,x,y,6,9,i%4,.8);circle(c,x,y,1.4,'white');
   }
   c.globalAlpha=1;
 }
 if(!playing)return;
 // The bands along the edges follow each beat and change hue at the chorus.
 const phase=song.bright.some(([from,to])=>t>from&&t<to);
 for(let side of [-1,1]){
   const hue=side===1?2:phase?1:0;
   halo(c,W/2+side*laneWidth*1.86,hitY,laneWidth*4,H*.66,hue,.27+p*.15);
   halo(c,W/2+side*laneWidth*1.55,topY+fieldHeight*.36,laneWidth*2.35,H*.55,side===1?2:0,.13+p*.065);
   halo(c,W/2+side*laneWidth*.85,topY,H*.77,H*.27,side===1?1:0,.13);
   c.save();c.translate(W/2,hitY);c.scale(side,1);
   const span=W/2;
   for(let j=0;j<14;j++){
     c.beginPath();c.moveTo(laneWidth,.02*H);
     c.bezierCurveTo(span*.72,-H*.53+H*.10*Math.sin(tm*.67+j*.12),span*.74,H*(.15-j*.023),span+8,H*(-.3+.15*Math.sin(tm*.48+j*.085)));
     c.strokeStyle=colors[j%4===2?1:hue];c.lineWidth=j===5?2.2:.9;c.globalAlpha=(.32+Math.sin(j*.29)*.30)*(.73+p*.27);c.stroke();
   }
   if(!less)for(let j=0;j<34;j++){
     const u=((j*.618+tm*.084)%1+1)%1;
     const x=laneWidth*1.42+(span-laneWidth*1.42)*u;
     const y=(-.15+.085*Math.sin(8*u+tm*.45)+Math.sin(j*247.8)*.077)*fieldHeight;
     c.globalAlpha=(.4+.3*Math.sin(tm*3+j))*(.6+.4*p);
     if(j%5===0)sparkle(c,x,y,5,colors[hue]);else circle(c,x,y,1.3,colors[j%4]);
   }
   c.restore()
 }
}
function beatPulse(t){return less?0:Math.exp(-5.2*(((t-song.zero)/song.beat%1+1)%1))}
const posX=(lane,f)=>W/2+(lane-1.5)*laneWidth*(.68+.32*f);
const keyTimes=[-50,-50,-50,-50],down=[0,0,0,0],particles=[];
let flash=null,streak=0;
function cleanEffects(){
 flash=null;particles.length=0;keyTimes.fill(-50);down.fill(0);streak=0
}
function burst(i,t,grade){
 keyTimes[i]=t;
 const n=less?3:[21,15,10][grade];
 for(let j=0;j<n;j++){
   const a=rand()*TAU;
   particles.push({i,start:t,dx:Math.cos(a)*(.35+rand())*radius*3,dy:-(rand()+.04)*radius*6,age:.37+.34*rand(),r:(j%4?1+rand()*1.9:3+rand()*5),star:j%4===0});
 }
}
function celebration(t,finale){
 if(less)return;
 const n=finale?57:26;
 for(let j=0;j<n;j++){
  const a=j*TAU/n,dist=(.4+rand()*.6)*Math.min(W*.35,H*.25);
  particles.push({i:j%4,start:t+rand()*.08,dx:Math.cos(a)*dist,dy:Math.sin(a)*dist,age:.7+rand()*.7,r:rand()*4.7+1.6,star:j%3===0,
    x:finale?.5:(j%2?.88:.12),y:finale?.42:.31});
 }
}
function strip(k,f1,f2,y1,y2,fill){
 const c=ctx;c.beginPath();c.moveTo(posX(k-.5,f1),y1);c.lineTo(posX(k+.5,f1),y1);c.lineTo(posX(k+.5,f2),y2);c.lineTo(posX(k-.5,f2),y2);c.closePath();c.fillStyle=fill;c.fill();
}
function runway(t){
 const c=ctx,p=beatPulse(t),base=1+(H-hitY)/fieldHeight;
 for(let k=0;k<4;k++){
   const color=colors[k],x=posX(k,1),a=clamp(1-(t-keyTimes[k])/.32,0,1);
   let gr=c.createLinearGradient(0,topY,0,H);
   gr.addColorStop(0,'#02031022');gr.addColorStop(.23,'#07051ab5');gr.addColorStop(.68,'#030414ce');gr.addColorStop(1,'#09051dee');
   strip(k,0,base,topY,H,gr);
   gr=c.createLinearGradient(0,topY,0,hitY);gr.addColorStop(0,color+'00');gr.addColorStop(.43,color+'04');gr.addColorStop(1,color+'35');strip(k,0,1,topY,hitY,gr);
   if(a>0||down[k]){
     c.globalAlpha=Math.max(a,.32*!!down[k]);gr=c.createLinearGradient(0,topY,0,hitY);
     gr.addColorStop(0,color+'00');gr.addColorStop(1,color+'aa');strip(k,0,1,topY,hitY,gr);c.globalAlpha=1
   }
   if(k===0||k===3)halo(c,x,hitY,laneWidth*2,radius*2,k,.18+p*.075);
 }
 for(let k=0;k<5;k++){
   let edge=k===0||k===4,col=edge?colors[k?3:0]:'#a9aafa';
   const g=c.createLinearGradient(0,topY,0,H);
   g.addColorStop(0,col+'00');g.addColorStop(.21,col+(edge?'5e':'26'));g.addColorStop(.86,col+(edge?'ba':'62'));g.addColorStop(1,col+'00');
   c.strokeStyle=g;c.lineWidth=edge?1.6:1;c.beginPath();c.moveTo(posX(k-.5,0),topY);c.lineTo(posX(k-.5,base),H);c.stroke()
 }
 const line=c.createLinearGradient(posX(-.5,1),0,posX(3.5,1),0);
 colors.forEach((v,i)=>line.addColorStop((i+.5)/4,v));
 c.fillStyle=line;c.fillRect(posX(-.5,1),hitY-1,4*laneWidth,2);
 for(let k=0;k<4;k++){
   let x=posX(k,1),col=colors[k],a=clamp(1-(t-keyTimes[k])/.32,0,1);
   const r=radius*(down[k]?.92:1);
   halo(c,x,hitY,laneWidth,11,k,.8);halo(c,x,hitY,r*2.45,r*2.45,k,.54+p*.15+a);
   circle(c,x,hitY,r*1.10,col+'4d',1.2);circle(c,x,hitY,r,'#090927');circle(c,x,hitY,r,col,3);
   circle(c,x,hitY,r*.85,col+(down[k]?'a8':'26'));circle(c,x,hitY,r*.84,col+'9a',1.4);
   if(a>0){
     c.globalAlpha=a;circle(c,x,hitY,r*1.03,col);circle(c,x,hitY,r*(1.02+(1-a)*.91),col,3*a);c.globalAlpha=1;
   }
   if(matchMedia('(pointer:fine)').matches){
     c.font='bold '+Math.round(r*.74)+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(letters[k],x,hitY+1)
   }else sparkle(c,x,hitY,r*.55,col);
 }
}
function note(n,t,travel){
 const c=ctx,k=n.lane,f=1-(n.time-t)/travel;
 if(f<0||f>1.4)return;
 const x=posX(k,f),y=topY+fieldHeight*f,r=radius*(.44+.35*f),col=colors[k];
 let tail=Math.min(y-topY,Math.min(fieldHeight*.28,r*6)),y0=y-tail,x0=posX(k,f-tail/fieldHeight);
 c.save();c.globalAlpha=clamp(f*6,0,1)*clamp(1-(f-1)*5.4,.15,1);
 c.globalCompositeOperation='lighter';
 const g=c.createLinearGradient(x0,y0,x,y);g.addColorStop(0,col+'00');g.addColorStop(.72,col+'4d');g.addColorStop(1,col+'cb');
 c.fillStyle=g;
 halo(c,x*.78+x0*.22,y-tail*.22,r*1.75,tail*.82,k,.39);
 for(let j=0;j<5;j++){
   let w=r*(.8-.155*j);
   c.globalAlpha*=.94;
   c.beginPath();c.moveTo(x0-w*.05,y0);c.lineTo(x-w,y);c.lineTo(x+w,y);c.lineTo(x0+w*.05,y0);c.fill()
 }
 c.globalAlpha/=Math.pow(.94,5);
 for(let j=0;j<12;j++){
  const z=(j*.371+t*.93+5)%1;
  let xx=x+(x0-x)*z+Math.sin(j*97)*r*(.44+z*.72),yy=y-tail*z;
  c.fillStyle=col;c.fillRect(xx,yy,1.7,(1-z)*6);
  if(j%4===1)sparkle(c,xx,yy,(1-z)*5,'white')
 }
 halo(c,x,y,r*2.4,r*2.4,k,.82);
 c.globalCompositeOperation='source-over';c.drawImage(gems[k],x-r,y-r,2*r,2*r);c.restore()
}
function showFX(t,combo,watch){
 const c=ctx;
 for(let j=particles.length-1;j>=0;j--){
   let a=particles[j],u=(t-a.start)/a.age;
   if(u>=1){particles.splice(j,1);continue}
   if(u<0)continue;
   const x=a.x?W*a.x+u*a.dx:posX(a.i,1)+u*a.dx,y=a.y?H*a.y+u*a.dy+u*u*H*.12:hitY+u*a.dy+u*u*radius*3.2;
   c.globalAlpha=1-u;halo(c,x,y,a.r*4,a.r*4,a.i,.72);
   if(a.star)sparkle(c,x,y,a.r,colors[a.i],u*2);else circle(c,x,y,a.r,colors[a.i]);
 }
 c.globalAlpha=1;
 c.textAlign='center';c.textBaseline='middle';
 if(combo>1){
   const s=clamp(fieldHeight*.106,26,77)*(1+.09*clamp(1-(t-streak)/.16,0,1)),y=topY+fieldHeight*.244;
   c.save();c.globalAlpha=.78;c.shadowColor='#6843ff';c.shadowBlur=16;c.fillStyle='white';
   c.font='italic 900 '+s+'px Arial';c.fillText(combo,W/2,y);c.font='bold '+clamp(s*.295,12,19)+'px Arial';
   c.fillStyle='#d7d3ff';c.fillText(watch?'A U T O':'C O M B O',W/2,y+s*.72);c.restore();
 }
 if(flash){
   const dt=t-flash.time;
   if(dt>=0&&dt<.45){
     const k=flash.grade,s=clamp(.05*fieldHeight,18,36)*(1+.18*clamp(1-dt/.13,0,1));
     c.save();c.globalAlpha=clamp((.45-dt)/.14,0,1);
     c.fillStyle=['#ffef97','#85ffff','#ecbbff','#ffa1b3'][k];
     c.shadowColor=['#fa8b28','#02abdf','#8432c3','#aa1c55'][k];c.shadowBlur=12;
     c.font='italic 1000 '+s+'px Arial';c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#070620';
     const word=['PERFECT','GREAT','GOOD','MISS'][k],y=hitY-radius*2.14-13*dt;
     c.strokeText(word,W/2,y);c.fillText(word,W/2,y);
     if(flash.timing){
       c.font='bold '+clamp(s*.59,12,20)+'px "Hiragino Sans","Meiryo",sans-serif';
       c.shadowBlur=4;c.lineWidth=3;
       const lineY=y-s*.9;
       c.fillStyle='#ffffff';
       c.strokeText(flash.timing,W/2,lineY);c.fillText(flash.timing,W/2,lineY)
     }
     c.restore()
   }
 }
}
function renderStage(t,chart,index,travel,combo,watch){
 ctx.clearRect(0,0,W,H);runway(t);
 let end=index;
 while(end<chart.length&&chart[end].time<=t+travel)end++;
 for(let j=end-1;j>=index;j--)if(!chart[j].done)note(chart[j],t,travel);
 showFX(t,combo,watch)
}
size();window.addEventListener('resize',size);

