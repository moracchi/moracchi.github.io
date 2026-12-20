'use strict';
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const paths=[
 ['M25 85 Q13 76 13 57 L13 39 C13 25 21 20 32 21 Q40 9 54 16 C62 9 74 13 78 20 Q99 16 102 38 L103 61 C103 77 94 85 89 89 L89 97 Q89 104 81 104 L39 104 Q30 104 30 96 L30 90 Z',
 'M32 21 L31 42 Q31 54 41 54 Q53 54 53 43 L54 16 M53 42 Q54 54 65 54 Q78 54 78 42 L78 20 M78 41 Q78 55 90 55 Q101 55 102 43 M14 51 Q16 41 30 43 M21 73 Q24 60 37 60 L64 60 C74 60 75 73 66 77 Q59 80 50 80 L45 86 M32 90 Q55 93 89 89'],
 ['M32 94 C22 85 18 80 20 66 Q21 56 35 54 L19 19 C13 4 31 0 37 12 L57 49 L74 11 C80 -2 99 5 93 20 L79 52 C88 50 93 55 93 62 C110 65 104 83 92 94 L87 99 L87 104 Q87 111 78 111 L42 111 Q32 111 32 103 Z',
 'M35 54 L62 57 C72 58 71 73 61 75 L46 74 M79 52 Q72 51 69 63 L67 73 C65 83 78 85 82 79 L89 63 L93 62 M82 79 Q87 91 97 80 M42 90 Q44 82 55 75 M34 97 Q59 100 87 97'],
 ['M35 94 Q28 91 21 80 L7 59 C0 47 12 40 21 48 L31 58 L22 22 C19 9 34 6 38 18 L48 47 L46 12 C46 0 61 0 62 12 L65 45 L72 17 C75 4 90 9 87 21 L81 52 L94 33 C101 23 114 31 108 42 L99 65 Q98 85 85 96 L85 104 Q85 111 76 111 L44 111 Q35 111 35 105 Z',
 'M31 58 Q51 58 58 79 M36 96 Q58 99 84 96']
];
function glove(i){
 const [shape,detail]=paths[i];
 return '<svg viewBox="0 0 116 116" class="glove" aria-hidden="true"><g stroke="#15182d" stroke-width="5.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+shape+'" fill="white"/><path d="'+detail+'" fill="none" stroke-width="4.6"/></g></svg>'
}
function icon(name){
 const glyphs={
 sound:'<path d="M4 12H9L17 5V27L9 20H4Z" fill="currentColor"/><path d="M22 11Q27 16 22 21 M26 6Q35 16 26 26"/>',
 mute:'<path d="M4 12H9L17 5V27L9 20H4Z" fill="currentColor"/><path d="M22 12L30 20 M30 12L22 20"/>',
 fx:'<path d="M8 22V7L26 4V20M8 13L26 10"/><g fill="currentColor"><ellipse cx="5" cy="24" rx="4" ry="3"/><ellipse cx="22" cy="22" rx="4" ry="3"/></g>',
 change:'<path d="M4 14Q5 5 15 5Q23 5 27 12L27 5M27 12H20 M28 18Q27 27 17 27Q9 27 5 20V27M5 20H12"/>',
 cup:'<path d="M8 5H3Q2 16 12 16M24 5H29Q30 16 20 16" stroke="#ffcd4d"/><path d="M8 3H24Q24 18 17 20V24L23 26V28H9V26L15 24V20Q8 18 8 3" fill="#ffe370" stroke="#ffb211" stroke-width="1.5"/><path d="M16 6L17.5 9.5L21 10L18 12L19 16L16 14L13 16L14 12L11 10L14.5 9.5Z" stroke="none" fill="#b05a19"/>',
 bars:'<g stroke-width="0"><rect x="3" y="16" width="7" height="12" rx="1.5" fill="#6effec"/><rect x="13" y="10" width="7" height="18" rx="1.5" fill="#fff"/><rect x="23" y="4" width="7" height="24" rx="1.5" fill="#ffd54a"/></g>',
 coin:'<circle cx="16" cy="16" r="14" fill="#ffb600" stroke="#fff398" stroke-width="2"/><circle cx="16" cy="16" r="10" stroke="#d56709" stroke-width="2"/><path d="M16 7L18 13L25 14L20 18L21 24L16 21L11 24L12 18L7 14L14 13Z" fill="#fff491" stroke="none"/>',
 fire:'<path d="M16 1 Q28 10 25 14 L29 12 C34 31 12 36 5 24 Q0 16 10 8 L10 15 Q17 12 16 1" fill="#ff512b" stroke="none"/><path d="M19 12 Q20 17 13 21L12 17 Q6 27 16 29Q27 28 19 12" fill="#ffdc3b" stroke="none"/>'
 };
 return '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[name]+'</svg>'
}
function digits(id,n){
 const val=String(n),str=val.padStart(id==='bank'?4:2,' ');
 const segments=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
 const coords=['M4 2H26L22 6H8Z','M27 4V24L24 27L22 24V9Z','M27 50V30L24 27L22 30V45Z','M4 52H26L22 48H8Z','M3 50V30L6 27L8 30V45Z','M3 4V24L6 27L8 24V9Z','M7 27L10 25H20L23 27L20 29H10Z'];
 $(id).innerHTML='<svg viewBox="0 0 '+(32*str.length+4)+' 54" aria-hidden="true">'+Array.from(str,(ch,i)=>'<g transform="translate('+(32*i+4)+' 0) skewX(-4)">'+coords.map((d,j)=>'<path d="'+d+'" class="'+(segments[ch]?.includes('abcdefg'[j])?'on':'off')+'"/>').join('')+'</g>').join('')+'</svg>';
 $(id).setAttribute('aria-label',val+(id==='bank'?'枚':'連勝'))
}
function drawHand(i,style=0){
 const c=$('hand'),ctx=c.getContext('2d'),ink=new Path2D(paths[i][0]),line=new Path2D(paths[i][1]);
 ctx.clearRect(0,0,600,600);ctx.lineJoin='round';ctx.lineCap='round';
 const grid=4.1,pts=[];
 for(let y=2;y<116;y+=grid)for(let x=2;x<116;x+=grid){
   ctx.lineWidth=7.6;const border=ctx.isPointInStroke(ink,x,y);
   ctx.lineWidth=5.1;const detail=ctx.isPointInStroke(line,x,y);
   if(border||detail)pts.push([x*5+10,y*5+10]);
 }
 for(const [radius,color,blur] of [[11,'#ff6a00',24],[8.5,'#ffb800',9],[6.4,'#fff77e',0],[3.3,'#ffffdb',0]]){
   ctx.beginPath();ctx.shadowBlur=blur;ctx.shadowColor='#ff6000';ctx.fillStyle=color;
   for(const [x,y] of pts){ctx.moveTo(x+radius,y);ctx.arc(x,y,radius,0,2*Math.PI)}
   ctx.fill()
 }
 if(style>=2){
   const rainbow=ctx.createLinearGradient(30,70,570,520);
   ['#ff3882','#ffad00','#feff49','#58ff67','#47edff','#a289ff','#ff6afb'].forEach((v,k)=>rainbow.addColorStop(k/6,v));
   ctx.globalCompositeOperation='source-in';ctx.fillStyle=rainbow;ctx.fillRect(0,0,600,600);
   ctx.globalCompositeOperation='source-over';ctx.fillStyle='#fff';
   for(const [x,y] of pts){ctx.beginPath();ctx.arc(x,y,3.7,0,Math.PI*2);ctx.fill()}
 }
 c.setAttribute('aria-label','相手の手は'+Game.hands[i])
}
function setupArt(){
 document.querySelectorAll('.cap').forEach((e,i)=>e.innerHTML=glove(i));
 for(const k of ['coin','fire','change','bars','cup'])$(k).innerHTML=icon(k);
 $('bulbs').innerHTML=Array.from({length:12},(_,i)=>'<i style="--x:'+(i%6)+';--side:'+(i>=6?1:-1)+'"></i>').join('');
 const places=[[42,264,-9],[47,188,4],[80,117,9],[156,65,3],[260,52,0],[364,65,-3],[440,117,-9],[473,188,-4],[478,264,9]];
 const colors=['#47edff','#5bff95','#ffdb36','#ff666d','#ffc12e','#ff73bd','#c189ff','#5cb3ff','#42f6cd'];
 $('arc').innerHTML=places.map(([x,y,r],i)=>'<div class="slot s'+i+'" style="left:'+x+'px;top:'+y+'px;--tint:'+colors[i]+';--r:'+r+'deg" data-num="'+Game.prizes[i]+'">'+(i===4?'<svg viewBox="0 0 54 25"><path d="M9 23L3 6L18 13L27 2L36 13L51 6L45 23Z" fill="#ffc221" stroke="#fff281" stroke-width="2"/><circle cx="4" cy="5" r="3"/><circle cx="50" cy="5" r="3"/><circle cx="27" cy="3" r="3"/></svg>':'')+'<b>'+Game.prizes[i]+'</b></div>').join('');
 const decor=[[133,186,22],[180,129,12],[385,244,18],[342,116,21],[149,265,14],[373,169,11],[112,216,10],[403,200,24],[168,235,8],[349,206,9],[100,38,13],[407,38,14]];
 document.querySelector('.stars').innerHTML=decor.map(([x,y,s],i)=>'<i style="left:'+x+'px;top:'+y+'px;width:'+s+'px;height:'+s+'px;--t:'+(i%5)+';background:'+colors[[0,4,5,4,4,0,5,0,5,4,4,4][i]]+'"></i>').join('');
 drawHand(1)
}
let pieces=[],animating=false;
function burst(amount,huge=false){
 if(reduce)return;
 const el=$('fx'),w=el.width,h=el.height;
 const colors=['#fff099','#ff4287','#ffed33','#67ffff','#ff6542','#98ff7a','#ca9aff'];
 const add=(x,y,vx,vy,t,k)=>pieces.push({x,y,vx,vy,t,k,c:colors[Math.floor(Math.random()*colors.length)],a:Math.random()*6,s:4+Math.random()*8});
 for(let j=0;j<amount;j++){
   const a=Math.random()*Math.PI*2,s=3+Math.random()*15;
   add(w*(j%2?.32:.68),h*.46,Math.cos(a)*s,Math.sin(a)*s-6,60+Math.random()*48,j%3===0?1:0)
 }
 if(huge)for(let j=0;j<3;j++){
   const x=w*(.18+.32*j),y=h*(.16+Math.random()*.2);
   for(let i=0;i<42;i++)add(x,y,Math.cos(i*6.28/42)*8,Math.sin(i*6.28/42)*8-3,26,2)
 }
 if(animating)return;
 animating=true;let last=performance.now();
 const g=el.getContext('2d');
 function frame(now){
   const dt=Math.min(3,(now-last)/16.67);last=now;
   g.clearRect(0,0,w,h);
   for(const p of pieces){
     p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.k===2?.12:.34)*dt;p.t-=dt;p.a+=.13*dt;
     g.save();g.translate(p.x,p.y);g.globalAlpha=Math.min(1,Math.max(0,p.t/15));g.fillStyle=p.c;g.rotate(p.a*.55);
     if(p.k===1){
       g.scale(Math.cos(p.a),1);g.beginPath();g.arc(0,0,16,0,7);g.fillStyle='#ffb500';g.fill();g.strokeStyle='#fff28e';g.lineWidth=3;g.stroke();
       g.font='bold 20px sans-serif';g.fillStyle='#fff78b';g.fillText('★',-10,7)
     }else if(p.k===2){g.rotate(Math.atan2(p.vy,p.vx)-p.a*.55);g.fillRect(-20,0,25,4)}
     else g.fillRect(-5,-4,Math.cos(p.a)*p.s,p.s*1.4);
     g.restore()
   }
   pieces=pieces.filter(p=>p.t>0&&p.y<h+25);
   if(pieces.length)requestAnimationFrame(frame);else{animating=false;g.clearRect(0,0,w,h)}
 }
 requestAnimationFrame(frame)
}
