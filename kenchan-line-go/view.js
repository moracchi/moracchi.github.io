"use strict";
// The spline is sampled at 1 m intervals. The train, platforms, gates,
// stop indicators and chase camera all share the same distance coordinate.
let course,which=0,scene,carModel,oldChunk,cache=new Map(),viewMode=0,initialized=false,projView;
const U=10,chunkLength=40;
function pointOn(d){
 let z=-d/U,leg=course.sections.find(s=>s.end>d)||course.sections[course.sections.length-1];
 let f=clamp((d-leg.start)/leg.length),side=course.sections.indexOf(leg)%2?-1:1;
 let a=sin(PI*f)**2,b=sin(2*PI*f),x=side*(which===1?5:3.45)*a*b;
 let alt=which===1?1.05:which===2?.65:.36;
 return [x,.069+alt*a,z]
}
function pose(d){
 let p=pointOn(d),a=pointOn(d-.25),b=pointOn(d+.25),v=sub(b,a);
 let yaw=atan2(-v[0],-v[2]),tilt=Math.atan2(v[1],hypot(v[0],v[2]));
 return {p,yaw,tilt,dx:cos(yaw),dz:-sin(yaw)}
}
function attach(d,offset,dy,fn,scale=1,level=false){
 let {p,yaw,tilt,dx,dz}=pose(d);
 local(p[0]+offset*dx,p[1]+dy,p[2]+offset*dz,yaw,fn,scale,level?0:tilt)
}
function roadside(d,offset,y){
 let {p,dx,dz}=pose(d);
 return [p[0]+offset*dx,p[1]+y,p[2]+offset*dz]
}
function surface(l,r,b,h1,h2,c){
 let a=roadside(b,l,h1),p=roadside(b,r,h2),u=roadside(b+2,r,h2),v=roadside(b+2,l,h1);
 face(c,[a,p,u,v],ey)
}
function feature(d){
 const s=course.sections.find(o=>d>=o.start&&d<o.end);
 if(!s)return 'rail';
 let f=(d-s.start)/s.length,i=course.sections.indexOf(s);
 if(abs(d-s.horn)<5)return 'crossing';
 if(abs(d-s.gate)<12)return 'gate';
 if(d-s.start<35||s.end-d<60)return 'station';
 if(which===0){
 if(i===0&&f>.13&&f<.305||i===2&&f>.46&&f<.62||i===3&&f>.34&&f<.474)return 'bridge';
 if(i===1&&f>.34&&f<.50||i===2&&f>.145&&f<.33||i===3&&f>.64&&f<.79)return 'tunnel'
 }else if(which===1){
 if((i===0?f>.227&&f<.319:f>.131&&f<.266)||i%2&&f>.655&&f<.806)return 'tunnel';
 if(f>.432&&f<.552||f>.704&&f<.805&&i%2===0)return 'bridge'
 }else{
 if(f>.12&&f<.232||f>.352&&f<.485&&i%2||f>.7&&f<.837)return 'bridge';
 if(i%2===0&&f>.477&&f<.578)return 'tunnel'
 }
 return 'rail'
}
function structures(d,type){
 if(type==='tunnel'){
 for(let side of [-1,1]){
 surface(side*.312,side*.312,d,-.07,.36,'3e485b');
 surface(side*.312,side*.19,d,.36,.529,'2a3349');
 surface(side*.19,0,d,.529,.562,'303b4b');
 if(d%8===0)attach(d,side*.279,.34,()=>box(0,0,0,.04,.043,.245,'ffe5a6'))
 }
 if(feature(d-1)!=='tunnel'||feature(d+2)!=='tunnel'){
 let t=feature(d-1)!=='tunnel'?d:d+2;
 attach(t,0,0,()=>{
 box(0,.633,0,1.35,.158,.17,'b3b7b3');box(0,.74,0,1.44,.061,.2,'dddcd4');
 for(let s of [-1,1]){
 box(s*.52,.236,0,.415,.645,.138,'989da1');box(s*.34,.247,0,.06,.659,.17,'dbded7');
 globe(s*1.292,-.134,-.22,.946,which===1?'aa5b28':'588d3b',1.15,8);
 }
 globe(0,.75,-.28,.855,which===1?'d77521':'6d9f39',.47,8)
 })
 }
 }else if(type==='bridge'){
 let color=which===2?'ebf7fa':'ed472e';
 for(let side of [-1,1]){
 let x=.282*side;
 for(let y of [.08,.581])beam(roadside(d,x,y),roadside(d+2,x,y),.042,.049,color);
 if(d%4===0){
 beam(roadside(d,x,.082),roadside(d+4,x,.581),.046,.048,color);
 beam(roadside(d,x,.581),roadside(d+4,x,.082),.039,.041,color)
 }
 if(d%8===0)attach(d,x,0,()=>box(0,.273,0,.053,.62,.051,color))
 }
 if(d%8===0)attach(d,0,.589,()=>box(0,0,0,.61,.045,.064,color))
 }
}
function track(d){
 let t=feature(d);
 for(let k=0;k<2;k++){
 let a=d+k;
 for(let side of [-1,1]){
 let o=.088*side;
 beam(roadside(a,o,-.009),roadside(a+1,o,-.009),.019,.026,'495462');
 beam(roadside(a,o,.005),roadside(a+1,o,.005),.017,.007,'f4f8fe')
 }
 attach(a+.5,0,-.034,()=>box(0,0,0,.318,.022,.049,a%2?'826555':'785849'))
 }
 surface(-.195,.195,d,-.044,-.044,'8d8c8b');
 for(let side of [-1,1])surface(.195*side,.225*side,d,-.044,-.078,'676963');
 if(t==='bridge'||which===2){
 surface(-.31,.31,d,-.066,-.066,'a5adb6');
 for(let k of [-1,1]){
 surface(.301*k,.301*k,d,-.15,.008,'6b869d');
 if(t!=='bridge'&&t!=='station')beam(roadside(d,.29*k,.115),roadside(d+2,.29*k,.115),.024,.022,'e4eff3')
 }
 }else{
 for(let side of [-1,1])surface(.194*side,1.23*side,d,-.065,-.213,which===1?'94b445':'8ec64e')
 }
 structures(d,t);
 if(d%20===0&&t!=='tunnel'&&t!=='bridge'&&t!=='station'&&t!=='gate'&&t!=='crossing'){
 attach(d,0,0,()=>{
 for(let s of [-1,1]){
 box(s*.396,.212,0,.027,.889,.033,'647987');box(s*.396,.29,0,.035,.065,.039,'fff3bb')
 }
 box(0,.62,0,.84,.03,.04,'738099');box(0,.57,0,.016,.11,.02,'2a435a');box(.065,.528,0,.247,.02,.018,'475569')
 })
 }
 if(t!=='tunnel')beam(roadside(d,0,.512),roadside(d+2,0,.512),.005,.005,'42536b')
}
function tower(x,y,z,width,h){
 let c=pick(['93b3c8','a7bccf','5c808f','dbd7ca','c4d4e5','8ca3bc']);
 box(x,y+h/2,z,width,h,width*.92,c);
 box(x,y+h,z,width+.075,.055,width,'f2eee4');box(x+.13,y+h+.077,z,width*.34,.143,.392,'6a8195');
 for(let i=0;i<floor(h/.31);i++){
 let col=pick(['406891','32527a','38668f','ffe1a5','f3b875']);
 box(x,y+.194+i*.31,z,width*1.016,.125,width*.942,col)
 }
}
function sakura(x,y,z,size){
 cyl(x,y,z,size*.056,size*.596,'724537',6);
 let c=pick(which===1?['fb7b10','e94918','e4531b','ffc031','d23613','efaa12']:['ff9db3','ffd1df','ffacc3']);
 for(let j=0;j<3;j++)globe(x+size*.169*cos(j*2),y+size*(.7+sin(j*2)*.15),z+size*.153*sin(j*2),size*.315,c,.96,7)
}
function wheel(x,y,z,r){
 for(let i=0;i<24;i++){
 let a=i*PI/12,p=t=>[x+r*cos(t),y+r*sin(t),z];
 beam(p(a),p(a+PI/12),.04,.038,'faf5da');beam([x,y,z],p(a),.014,.019,'d8d9ec');
 box(...p(a),.159,.194,.114,pick(['ff5245','fdcd15','04cbcc','ffa64a']))
 }
 for(let s of [-1,1])beam([x,y,z],[x+.77*s,-.2,z],.091,.102,'d45043')
}
function background(d){
 let {p}=pose(d),x=p[0],z=p[2],y=p[1],k=feature(d),city=which===2,forest=which===1,sea=!city&&!forest;
 let bed=city?-.86:-.135;
 if(d%40===0){
 box(0,-1.6,z-2,88,.13,4.03,city?'448baa':forest?'4eb8b0':'14bada');
 for(let s of [-1,1]){
 let far=10+4*rand(),r=3.3+rand()*2.4;
 if(city){
 if(typeof sightClearing==='function'&&sightClearing(d,s)){
 for(let i=0;i<4;i++)tower(s*(10.7+rand()*2.8),-.95,z-i*1.02,.97+rand()*.46,1+rand()*1.67)
 }else for(let i=0;i<3;i++)tower(s*(7+rand()*3),-.95,z-i*1.8,1.37,rand()*4+1.5)
 }else{
 globe(s*far,-1.14,z-1,r,pick(forest?['62916b','428366','6f9661']:['5ca888','58aba1','659f80']),forest?1.38:.669,8)
 }
 }
 if(sea&&d>0&&d%880===0){
 cyl(9,-1.55,z,5.7,4.52,'608ab6',12,1.15);
 cyl(9,1.87,z,2.3,1.1,'ffffff',12,1.15)
 }
 for(let j=0;j<3;j++){
 let tx=(rand()-.5)*28,ty=rand()*1.84+4.17;
 globe(tx,ty,z,1.04,'fdfdf8',.41,7,2.64,1.8);globe(tx+.33,ty+.2,z,.728,'fffef7',.89,7,1.45,1)
 }
 }
 if(d%10!==0)return;
 if(k==='bridge'){
 if(d%30===0&&sea)local(x+2.73,-1.37,z,0,()=>sail(0,0,.96,.64));
 return
 }
 let atStation=course.stops.some(q=>abs(d-q)<47);
 let terrain=forest?'7da649':sea?'8abb42':'657682';
 let h=city?bed:y-.185;
 for(let sign of [-1,1]){
 let coast=sea&&sign===1;
 let clear=typeof sightClearing==='function'&&sightClearing(d,sign);
 if(coast){
 box(x+1.09,h-.467,z,.51,.66,1.06,'e9cd85');
 if(!clear&&d%160===0){cyl(x+1.36,-1.61,z,.39,1.46+h,'dcc594',10,.34);local(x+1.36,h-.15,z,0,lighthouse,1.09)}
 if(!clear&&d%50===0)local(x+3.3,-1.36,z,0,()=>sail(0,0,1.35,.95));
 for(let i=0;i<4;i++)box(x+2+rand()*6,-1.52,z+rand(),.37+rand()*.32,.034,.045,'a4fafe');
 continue
 }
 box(x+sign*3.1,h-.5,z,5.32,.995,1.05,terrain);
 if(city){
 if(clear&&d%20===0){
 for(let n=0;n<3;n++)tree(x+sign*(1.61+n*.414),bed,z,.422+n*.049)
 }
 if(!clear)for(let n=1;n<=2;n++)tower(x+sign*(n*1.83+rand()*.58),bed,z,.72+rand()*.35,1+rand()*2.7);
 if(!clear&&sign===1&&d%540===0&&d>0)wheel(x+3.45,3.34,z,1.455);
 box(x+sign*1.01,bed+.025,z,.922,.039,1.02,'404c60');box(x+sign*1.01,bed+.05,z,.025,.012,.41,'e3dfdb');
 for(let j=0;j<2;j++){
 let xx=x+sign*(.804+.38*j);box(xx,bed+.106,z+.39*j,.167,.11,.31,pick(['ffb41d','da4734','f2f1dc']));box(xx,bed+.171,z+.39*j,.138,.079,.19,'284361')
 }
 continue
 }
 if(clear){
 // Low hedges leave the view towards the buildings open.
 if(d%20===0){
 for(let j=0;j<4;j++){
 let a=x+sign*(1.14+j*.29);
 globe(a,h+.021,z-.16,.177,j%2?'7eba46':'49a650',.66,6);
 for(let k=0;k<3;k++)globe(a+.076*sign*k,h+.128,z-.134,.032,k?'ffea79':'fff5ef',1,5)
 }
 }
 continue
 }
 if(k==='tunnel'){globe(x+sign*1.29,y,z,.99,forest?'718d41':'519e43',1.29,7);continue}
 if(d%30===0||atStation){
 house(x+sign*1.63,h,z,.74,.51,.67,pick(['f05b36','ff983e','2678a4','498da1']),'fff3ce',1)
 }
 if(forest)globe(x+sign*3.6,h-.276,z,1.8,pick(['6a9d43','428049','5f8c59']),1.4,8);
 if(sea&&d%110===0)windmill(x-3.25,z,.591+rand());
 for(let j=0;j<3;j++){
 let t=rand(),offset=(atStation?1.95:.79)+rand()*.64;
 (forest?(t<.71?sakura:pine):(t<.22?sakura:t<.48?pine:tree))(x+sign*offset,h,z+rand()*.87,.51+.7*rand())
 }
 }
 if(city&&d%20===0)box(x,(y-1.66)*.5,z,.25,y+1.38,.14,'a0aab5')
}
function platform(q,i){
 let side=i%2?-1:1;
 for(let d=q-44;d<q+16;d+=2){
 for(let [a,b,h,c] of [[.204,.78,.062,'dad9ce'],[.234,.278,.065,'ffcf31'],[.199,.225,.067,'fbfded']])surface(a*side,b*side,d,h,h,c);
 surface(.204*side,.204*side,d,-.338,.063,'7d8387');
 if(d<q+5&&d>q-40){
 surface(.228*side,.792*side,d,.57,.635,which===2?'6179aa':which===0?'069eb4':'c04725');
 surface(.228*side,.228*side,d,.53,.57,'eeeeee');
 if((q-d)%10===0){
 attach(d,.63*side,.301,()=>{
 box(0,0,0,.049,.548,.054,'d5dde3');box(-.118*side,.23,0,.47,.03,.05,'8495a3');
 box(-.28*side,.218,0,.082,.029,.36,'fff9db')
 });
 attach(d+2,.437*side,.066,()=>{person(0,0,0,pick(['fe6261','0193bd','ffb311','268960']));person(.096*side,0,.171,'327fc4')})
 }
 }
 if(d<q&&(q-d)%4===0)attach(d,.76*side,.17,()=>box(0,0,0,.018,.264,.024,'637e8b'));
 }
 attach(q,0,.018,()=>{
 for(let s of [-1,1]){
 box(s*.182,.084,0,.038,.208,.031,'ff8511');
 box(s*.182,.177,0,.058,.066,.027,'fffddf');
 for(let j of [-1,1])beam([s*.182-.022,.177-.022*j,.018],[s*.182+.022,.177+.022*j,.018],.008,.01,'112649')
 }
 box(0,0,0,.39,.016,.058,'ff9914');box(0,.01,0,.381,.009,.018,'ffffbf');
 for(let j=0;j<4;j++)for(let s of [-1,1])beam([0,-.003,.111+j*.144],[s*.108,-.003,.174+j*.144],.029,.012,'ffce27')
 });
 attach(q+8,-.574*side,.022,()=>{
 cyl(0,-1.2,0,.022,1.575,'405366',7);
 rounded(0,.377,0,.119,.229,.127,.04,'152436');
 for(let j=0;j<3;j++)globe(0,.312+.064*j,.062,.024,j===0?'2bffb3':'522e36')
 })
}
function speedGate(d){
 attach(d,0,0,()=>{
 for(let s of [-1,1]){
 box(.368*s,.269,0,.054,.757,.056,'03435d');
 for(let j=0;j<4;j++)box(.369*s,.083+j*.136,0,.057,.065,.066,'45fff1')
 }
 box(0,.657,0,.807,.132,.082,'007d9b');box(0,.59,0,.807,.025,.085,'61ffdc');
 for(let j=-1;j<=1;j++)for(let s of [-1,1])beam([.128*j,.697,.044],[.128*j+.061*s,.625,.044],.017,.019,'ffffff');
 box(0,.027,0,.669,.012,.052,'47fdd7')
 })
}
function buildChunk(i){
 seed=(i+2189)*85617+which*221;
 let from=chunkLength*i,to=from+chunkLength;
 return mesh(()=>{
 for(let d=from;d<to;d+=2){track(d);background(d)}
 if(typeof buildSights==='function')buildSights(from,to);
 course.stops.forEach((q,i)=>{if(q>=from&&q<to)platform(q,i)});
 for(let s of course.sections){
 if(s.gate>=from&&s.gate<to)speedGate(s.gate);
 if(s.horn>=from&&s.horn<to)attach(s.horn,0,0,crossing)
 }
 })
}
// Smaller forward range on tablets. Keep two rear chunks for the chase camera.
function horizon(){return software?4:tablet?5:7}
function getChunk(index){
 if(!cache.has(index))cache.set(index,buildChunk(index));
 return cache.get(index)
}
function prepareScene(d){
 let index=floor(d/chunkLength);
 if(oldChunk===index)return;
 let next=[],end=index+horizon();
 next.mid=-(index*4+4);
 for(let j=index-2;j<=end;j++)next.push(getChunk(j));
 for(let [j,m] of cache)if(j<index-2||j>end+1){drop(m);cache.delete(j)}
 scene=next;oldChunk=index
}
function clearView(){
 cache.forEach(drop);cache.clear();drop(carModel);carModel=null;scene=null;oldChunk=null
}
function resetView(i,defer=false){
 clearView();
 if(!initialized){initRenderer();initialized=true}
 which=i;course=lines[i];viewMode=0;
 document.getElementById('play').classList.toggle('dusk',i===2);
 resizeView();if(!defer)prepareScene(0)
}
function resizeView(){
 W=max(1,innerWidth);H=max(1,innerHeight);
 const budget=software?(tablet||forceLite?288000:384000):tablet?1050000:2140000;
 dpr=min(devicePixelRatio||1,1.75,Math.sqrt(budget/(W*H)));
 const width=max(1,round(W*dpr)),height=max(1,round(H*dpr));
 if(canvas.width!==width)canvas.width=width;
 if(canvas.height!==height)canvas.height=height
}
function drawView(r){
 prepareScene(r.pos);
 let info=pose(r.pos),eye=info.p.slice(),dir=info.yaw,tilt=.105-info.tilt,lens=min(H*.755,W*.732),dynamic=[];
 let shake=sin(r.pos*1.02)*.00092*r.v/23;
 eye[1]+=.235+shake;
 // Move through tunnels from the cab so that the hillside never hides the train.
 let tunnelView=viewMode&&[0,4,9,14,19,24,29].some(x=>feature(r.pos-x)==='tunnel');
 if(viewMode&&!tunnelView){
 let camDist=viewMode===1?2.84:1.53;
 dir+=viewMode===1?.265:-.572;
 eye[0]+=sin(dir)*camDist;eye[2]+=cos(dir)*camDist;
 eye[1]+=viewMode===1?1.12:.463;tilt=viewMode===1?.523:.36;lens=min(H*.687,W*.654);
 drop(carModel);carModel=mesh(()=>{
 for(let i=0;i<3;i++)attach(r.pos-3.32-i*6.84,0,.015,()=>{
 local(0,0,0,i===2?0:PI,()=>carriage(i,which===2?3:which))
 })
 });
 dynamic.push(carModel)
 }
 let v=camera(eye,dir,tilt,-lens,viewMode?.105:-.017);projView=v;
 const paint=()=>render(scene,dynamic,v,which===2?1:0,feature(r.pos)==='tunnel'?1:0);
 try{paint()}catch(e){
 if(software)throw e;
 console.warn('軽量表示に切り替えます',e);
 useSoftware();resizeView();paint()
 }
 if(r.pos%chunkLength>17)getChunk(oldChunk+horizon()+1)
}
function projectTarget(d){
 let {at,right,up,fwd,zoom,shift}=projView;
 let v=sub(roadside(d,0,.04),at),dot=a=>v[0]*a[0]+v[1]*a[1]+v[2]*a[2],z=dot(fwd);
 if(z<.01)return null;
 return [W/2-dot(right)*zoom/z,H*(1-shift)/2+dot(up)*zoom/z]
}
