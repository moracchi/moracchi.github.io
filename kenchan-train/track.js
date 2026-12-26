"use strict";
const D=[[0,-1],[1,0],[0,1],[-1,0]],LEVEL=.46,railY=.066;
const key=(x,z)=>x+','+z, opposite=d=>(d+2)%4;
const canBuild=(x,z)=>abs(x)<=7&&abs(z)<=5;
const isBend=t=>t.k==='curve'||t.k==='bendup';
const high=t=>t.k==='high'||t.k==='bendup'||(t.k==='bridge'&&t.h);
const ends=t=>isBend(t)?[t.r,(t.r+1)%4]:[t.r,opposite(t.r)];
const heightAt=(t,d)=>high(t)||t.k==='slope'&&d===t.r?1:0;
const step=(t,d)=>key(t.x+D[d][0],t.z+D[d][1]);
const len=t=>isBend(t)?PI/4:1;
let tiles={},startKey,fromDir,route=[],loop=false,routeLen=0,stops=[];
function piece(x,z,k,r,h=0){return {x,z,k,r,h}}
function sample(t,from,u){
 let [a,b]=ends(t),to=a===from?b:a;
 let [ix,iz]=D[from],[ox,oz]=D[to],x,z,dx,dz;
 if(isBend(t)){
 let v=PI/2*u;
 x=ix*(1-sin(v))*.5+ox*(1-cos(v))*.5;z=iz*(1-sin(v))*.5+oz*(1-cos(v))*.5;
 dx=-ix*cos(v)+ox*sin(v);dz=-iz*cos(v)+oz*sin(v)
 }else{x=(.5-u)*ix;z=(.5-u)*iz;dx=ox;dz=oz}
 let h=heightAt(t,from),delta=heightAt(t,to)-h;
 let y=LEVEL*(h+delta*(u-sin(TAU*u)*.13)),dy=LEVEL*delta*(1-cos(TAU*u)*TAU*.13);
 return {x:x+t.x,z:z+t.z,y:y+railY,dx,dz,dy,t}
}
function neighbor(t,d,map=tiles){
 let n=map[step(t,d)],od=opposite(d);
 return n&&ends(n).includes(od)&&heightAt(n,od)===heightAt(t,d)?n:null
}
function trace(map,start,from){
 let queue=[],used=new Set(),t=start,dir=from,closed=false;
 while(t&&!used.has(t)){
 queue.push({t,from:dir});used.add(t);
 let to=ends(t).find(d=>d!==dir);t=neighbor(t,to,map);dir=opposite(to)
 }
 if(t===start)closed=true;
 if(!closed){
 t=start;dir=from;
 while(t=neighbor(t,dir,map)){
 if(used.has(t))break;
 used.add(t);dir=ends(t).find(d=>d!==opposite(dir));queue.unshift({t,from:dir})
 }
 }
 return [queue,closed]
}
function planRoute(){
 let t=tiles[startKey];
 if(!t){let best=0,visited=new Set();
 for(let k in tiles){let p=tiles[k];if(visited.has(p))continue;
 let [a]=trace(tiles,p,ends(p)[0]);a.forEach(v=>visited.add(v.t));
 if(a.length>best){best=a.length;t=p;startKey=k;fromDir=ends(p)[0]}}
 }
 if(!t){route=[];loop=false;routeLen=0;stops=[];return}
 if(!ends(t).includes(fromDir))fromDir=ends(t)[0];
 [route,loop]=trace(tiles,t,fromDir);
 routeLen=0;stops=[];
 for(let v of route){v.s=routeLen;routeLen+=len(v.t);v.e=routeLen;if(v.t.k==='station')stops.push((v.s+v.e)/2)}
}
const within=s=>loop?mod(s,routeLen):clamp(s,0,routeLen);
function where(s){
 s=within(s);let v=route.find(v=>s<v.e)||route.at(-1);
 return sample(v.t,v.from,(s-v.s)/(v.e-v.s))
}
const startDist=()=>{let v=route.find(v=>v.t===tiles[startKey]);return v?(v.s+v.e)/2:0};
function makeMap(i){
 let m={},put=(x,z,k,r,h)=>m[key(x,z)]=piece(x,z,k,r,h);
 if(i===2){put(0,0,'rail',1);return [m,'0,0',1]}
 if(i===1){
 for(let z=-3;z<=3;z+=6)for(let x=-4;x<=4;x++)put(x,z,x===1?'station':x===-2?'tunnel':'rail',1);
 for(let x of [-5,5])for(let z=-2;z<=2;z++)put(x,z,z===0?'bridge':'rail',0);
 put(-5,-3,'curve',1);put(5,-3,'curve',2);put(5,3,'curve',3);put(-5,3,'curve',0);return [m,'-1,3',1]
 }
 for(let x=-3;x<=3;x++){
 put(x,2,x===2?'station':x===-3?'crossing':'rail',1);
 put(x,-2,x===-3?'rail':x===-2?'slope':x===1||x===2?'bridge':'high',1,1)
 }
 for(let z=-1;z<=1;z++){
 put(-4,z,z===0?'tunnel':'rail',0);
 put(4,z,z===-1?'high':z===0?'slope':'rail',0)
 }
 put(-4,-2,'curve',1);put(4,-2,'bendup',2);put(4,2,'curve',3);put(-4,2,'curve',0);
 return [m,'-1,2',1]
}
// Extruded ballast, sleepers, shiny rails and concrete viaducts.
function track(t){
 let curved=isBend(t),ramp=t.k==='slope',lift=high(t),bridge=t.k==='bridge',n=curved?16:ramp?12:1;
 let at=u=>{let v=sample(t,t.r,u);return {...v,x:v.x-t.x,z:v.z-t.z}};
 let pt=(p,o,y)=>[p.x+p.dz*o,p.y+y,p.z-p.dx*o];
 function strip(a,b,w,h,c){
 let p=at(0);
 for(let i=1;i<=n;i++){let q=at(i/n);
 let ot=a+w/2,it=a-w/2;
 face(c,[pt(p,it,b),pt(p,ot,b),pt(q,ot,b),pt(q,it,b)],ey);
 for(let v of [it,ot]){
 let k=v===it?-1:1;face(c,[pt(p,v,b-h),pt(q,v,b-h),pt(q,v,b),pt(p,v,b)],[p.dz*k,0,-p.dx*k],[.8,.8,1,1])
 }
 if(lift||ramp||bridge)face(c,[pt(p,it,b-h),pt(p,ot,b-h),pt(q,ot,b-h),pt(q,it,b-h)],[0,-1,0]);
 p=q
 }
 }
 if(lift||ramp||bridge){
 strip(0,-.044,.462,.099,bridge?'d34939':'c6c9c3');
 strip(0,-.102,.40,.06,bridge?'a3302b':'9daeb6');
 if(!ramp&&(lift||!bridge)){
 for(let u of [.08,.92]){
 let p=at(u);local(p.x,0,p.z,atan2(p.dx,p.dz),()=>{
 box(0,(p.y-.32)/2,0,.242,p.y+.18,.086,'c0c6c0');box(0,p.y-.168,0,.39,.077,.115,'e4dfce');box(0,-.015,0,.29,.16,.14,'99a5a0')
 })
 }
 }else if(ramp){for(let u of [.25,.5,.75]){let p=at(u);box(p.x,(p.y-.31)/2,p.z,abs(p.dx)>.5?.075:.31,p.y+.08,abs(p.dx)>.5?.31:.075,'b5bfbc')}}
 if(!bridge)for(let k of [-1,1]){
 strip(.221*k,.014,.026,.084,'f1ede1');
 strip(.218*k,.095,.013,.018,'a9bcc2');
 for(let i=0;i<5;i++){let p=at(i/5);box(...pt(p,.22*k,.05),.015,.102,.015,'b6cace')}
 }
 }
 strip(0,-.035,.368,.054,'8d8a86');
 for(let i=0;i<(curved?8:10);i++){
 let p=at((i+.5)/(curved?8:10));
 local(p.x,p.y-.026,p.z,atan2(p.dx,p.dz),()=>box(0,0,0,.326,.026,.047,i%3?'724e39':'886045'),1,-Math.atan(p.dy))
 }
 for(let k of [-1,1]){
 strip(k*.099,0,.029,.029,'49515b');strip(k*.099,.004,.023,.009,'eeeada')
 }
 if(!curved)local(0,railY+(lift?LEVEL:0),0,t.r%2?PI/2:0,()=>{
 if(t.k==='crossing')crossing();if(bridge)truss();if(t.k==='station')station();if(t.k==='tunnel')tunnel()
 });
}
function truss(){
 for(let s of [-1,1]){
 let x=s*.229;
 box(x,.012,0,.054,.065,1,'bf2d2b');
 box(x,.49,0,.048,.046,.787,'ff4631');
 for(let k of [-1,1]){
 beam([x,.02,k*.488],[x,.49,k*.38],.053,.051,'fa4129');
 beam([x,.025,k*.38],[x,.49,k*.38],.034,.034,'db2926');
 beam([x,.026,0],[x,.486,k*.38],.032,.04,'ff5533');
 beam([x,.027,k*.38],[x,.49,0],.032,.036,'ff4b31')
 }
 box(x,.248,0,.04,.49,.043,'fb3625');
 for(let i=0;i<6;i++)box(x,.065,(i-2.5)*.16,.016,.095,.017,'e42e25');
 box(x,.117,0,.022,.018,1,'ff7950');
 }
 for(let z of [-.38,0,.38])box(0,.502,z,.497,.037,.055,'ff603b');
 for(let k of [-1,1])beam([-.214,.508,.37*k],[.214,.508,0],.024,.019,'ed3929')
}
function tunnel(){
 let path=[[.242,-.075],[.242,.224]];
 for(let i=1;i<=14;i++)path.push([cos(PI*i/14)*.242,.224+sin(PI*i/14)*.242]);
 path.push([-.242,-.075]);
 for(let i=0;i<path.length-1;i++){
 let [x,y]=path[i],[a,b]=path[i+1];
 face('484450',[[x,y,-.49],[a,b,-.49],[a,b,.49],[x,y,.49]],[0,-1,0],[.84,.84,.88,.88]);
 let prev=null;
 for(let z of [-.438,-.31,-.105,.12,.315,.438]){
 let k=1.74-.47*(z/.44)**2+.06*sin(z*19);
 let stretch=(x,y)=>[x*k*1.14,y<0?-.086:y*k*1.22,z];
 let cur=[stretch(x,y),stretch(a,b)];
 if(prev){let cc=pick(['78b542','79bc44','87c542','67ae48','91cb4a']);
 face(cc,[prev[0],prev[1],cur[0]], [x,y-.1,z*.7]);face(cc,[cur[0],prev[1],cur[1]],[a,b-.1,z*.8])}
 prev=cur
 }
 for(let s of [-1,1]){
 let col=i%2?'efdbb3':'ddcba9';
 let q=[x*1.31,y*1.255],r=[a*1.31,b*1.255];
 face(col,[[x,y,s*.499],[a,b,s*.499],[...r,s*.499],[...q,s*.499]],[0,.2,s]);
 face('b39c82',[[...q,s*.499],[...r,s*.499],[...r,s*.422],[...q,s*.422]],[x,y-.16,.2*s]);
 face('619f3b',[[x,y,s*.422],[a,b,s*.422],[a*1.75,b*1.68,s*.422],[x*1.75,y*1.68,s*.422]],[0,0,s]);
 if(s>0)for(let z of [.312,.03,-.27])beam([x,y,z],[a,b,z],.018,.019,'655952')
 }
 }
 for(let s of [-1,1]){
 box(.31*s,.035,0,.132,.227,.915,'575260');
 for(let z of [-.32,0,.32])box(.211*s,.314,z,.027,.041,.12,'ffe98d');
 for(let z of [-.28,.13,.32])globe(s*(.445+rand()*.02),.175,z,.167,'5aa73d',1.25,7);
 box(0,.55,.489*s,.109,.082,.034,'ffe5b8')
 }
 pine(-.14,.823,.015,.66);pine(.17,.69,-.21,.63);pine(.295,.49,.11,.5)
}
function station(){
 box(.351,.013,0,.328,.162,.997,'ccc6b9');box(.354,.097,0,.337,.03,.999,'f8f0db');
 box(.22,.115,0,.038,.009,.98,'ffc02d');
 for(let i=0;i<12;i++)box(.278,.117,(i-5.5)*.084,.052,.007,.042,'ffffff');
 for(let z of [-.32,.32]){
 box(.424,.31,z,.042,.46,.045,'e9ece8');box(.355,.514,z,.325,.034,.039,'d1e7ee');
 box(.443,.258,z,.065,.3,.079,'02879c');
 }
 box(.349,.545,0,.397,.053,.864,'1385ac');
 for(let i=0;i<11;i++)box(.349,.576,(i-5)*.079,.398,.015,.018,'4dbcdf');
 box(.146,.535,0,.026,.073,.872,'fdf7e2');box(.129,.535,0,.01,.033,.85,'15869a');
 box(.129,.444,0,.02,.108,.252,'fff9e7');box(.117,.414,0,.01,.026,.252,'2eb585');
 box(.115,.456,0,.008,.019,.136,'324e5c');
 box(.404,.181,0,.1,.039,.354,'f09c33');box(.454,.25,0,.034,.147,.354,'ef7e31');
 for(let z of [-.121,.11])person(.335,.115,z,z>0?'fc664c':'4d8cea');
 signal(-.226,-.366)
}
function signal(x,z){
 cyl(x,0,z,.019,.382,'556877',6);rounded(x,.39,z,.101,.183,.09,.029,'213346');
 for(let y of [.338,.39,.442])for(let s of [-1,1])box(x,y,z+s*.048,.046,.038,.011,y>.4?'51ff99':'71372d')
}
function crossing(){
 box(0,-.047,0,1.015,.041,.461,'777e82');
 box(0,-.015,0,.151,.028,.51,'7d7f78');
 for(let s of [-1,1]){
 box(s*.32,-.027,0,.367,.048,.496,'777e82');
 for(let a of [-1,1])box(s*.327,-.001,a*.212,.35,.012,.021,'fffde5');
 local(.32*s,0,.31*s,0,()=>{
 cyl(0,-.066,0,.048,.092,'616570',8);
 for(let i=0;i<7;i++)cyl(0,.007+i*.062,0,.024,.062,i%2?'31383b':'ffcb15',8);
 for(let a of [-1,1]){
 let A=[-.121,.443-.113*a,0],B=[.121,.443+.113*a,0];
 beam(A,B,.045,.052,'232c34');beam([-.085,.443-.078*a,.002],[.085,.443+.078*a,.002],.048,.054,'ffc900');
 box(a*.061,.31,0,.113,.105,.06,'222b33');
 for(let b of [-1,1])globe(a*.061,.31,.028*b,.036,a===s?'ff3820':'812b27',1,7)
 }
 });
 for(let j=0;j<8;j++)box(.312*s,.118,(.269-.075*j)*s,.024,.033,.076,j%2?'ffc70d':'2d363a')
 }
}
