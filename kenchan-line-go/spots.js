"use strict";
// World-space dioramas. Distances use the same coordinates as the station stops.
// Each clear approach preserves the sight line, even as the rail bends.
const sights=[
 [
  [72,-3.0,'数字のブロック街',blocks,1.04],
  [99,4.6,'千葉ポートタワー',portTower,1.02],
  [483,3.3,'工作ツインタワー',paperPair,1.04],
  [807,-3.8,'数字のブロック街',blocks,1.13],
  [1009,-3.6,'ZOZOマリンスタジアム',stadium,1],
  [1302,4.25,'千葉ポートタワー',portTower,1],
  [1633,4.2,'幕張メッセ',messe,1.04],
  [1980,-3.3,'工作ツインタワー',paperPair,1.16],
  [2268,3.7,'数字のブロック街',blocks,1]
 ],[
  [80,-3.5,'工作ツインタワー',paperPair,1.02],
  [86,3.58,'数字のブロック街',blocks,1.08],
  [626,3.48,'大多喜城',castle,1],
  [966,-3.45,'数字のブロック街',blocks,1.23],
  [1304,-3.63,'養老渓谷・観音橋',kannon,1.1],
  [1690,3.4,'工作ツインタワー',paperPair,1.33],
  [2067,3.53,'養老渓谷・粟又の滝',falls,1.06],
  [2480,-3.61,'養老渓谷・観音橋',kannon,1.17],
  [2924,-4.03,'大多喜城',castle,1.15],
  [3390,3.8,'数字のブロック街',blocks,1.23]
 ],[
  [123,5.43,'東京スカイツリー',skytree,1.03],
  [86,-3.72,'東京駅 丸の内駅舎',redStation,1],
  [347,-4.85,'東京タワー',tokyoTower,1.21],
  [735,-5.12,'東京タワー',tokyoTower,1.1],
  [1100,3.8,'工作ツインタワー',paperPair,1.18],
  [1490,5.12,'東京スカイツリー',skytree,1.06],
  [1450,-3.8,'浅草寺 五重塔',pagoda,.98],
  [1786,-5.5,'東京スカイツリー',skytree,1.2],
  [2311,-5.3,'東京スカイツリー',skytree,1.02],
  [2623,3.75,'浅草寺 五重塔',pagoda,1.2],
  [3231,4.17,'数字のブロック街',blocks,1.28],
  [3760,-3.74,'工作ツインタワー',paperPair,1.23],
  [4295,-4.12,'ふなばしアンデルセン公園',dutchMill,1.02],
  [4650,3.33,'数字のブロック街',blocks,1.25],
  [5060,-4.2,'ふなばしアンデルセン公園',dutchMill,1.1]
 ]
];
function sightClearing(d,sign){
 return sights[which].some(([q,x])=>sign*x>0&&q>=d-35&&q<d+133)
}
function buildSights(from,to){
 for(let [d,offset,title,draw,scale] of sights[which]){
 if(d<from||d>=to)continue;
 const [x,y,z]=pointOn(d);
 let base=which===2?-.27:y-.16;
 if(which===0&&offset>0)base=-.22;
 let r=draw===blocks?1.86:draw===messe||draw===redStation||draw===stadium||draw===kannon?2.1:1.4;
 if(draw===skytree||draw===tokyoTower)r=1.18;
 local(x+offset,base,z,-Math.sign(offset)*.42,()=>{
 let ground=which===2?'63738c':'82b84e';
 rounded(0,-1.26,0,2*r,2.48,1.85,.15,which===0?'ccaf83':'887965');
 rounded(0,-.024,0,2*r+.07,.093,1.92,.15,ground);
 draw()
 },scale)
 }
}
function visibleSights(r){
 const all=sights[which].filter(([d])=>d>r.pos+12&&d<r.pos+130&&feature(r.pos)!=='tunnel');
 return all.filter(([d,x])=>{
 let [xx,,zz]=pointOn(d),[a,,c]=pointOn(r.pos);
 let ang=atan2(xx+x-a,c-zz)+pose(r.pos).yaw;
 return abs(ang)<1.06
 })
}
function showSpot(r){
 const el=$('spot');
 const list=r.mode==='run'?visibleSights(r):[];
 el.hidden=!list.length;
 if(list.length){
 let name=list.sort((a,b)=>a[1]-b[1]).map(([,x,t])=>x<0?'◀ '+t:t+' ▶').join('　');
 if(el.lastElementChild.textContent!==name)el.lastElementChild.textContent=name
 }
}
// Short radial strokes and inlaid discs for the faces and the raised numbers.
function disk(x,y,z,r,c,n=12){
 const p=[];
 for(let i=0;i<n;i++)p.push([x+r*cos(i*TAU/n),y+r*sin(i*TAU/n),z]);
 face(c,p,ez)
}
function stripe(pts,w,c){
 for(let i=1;i<pts.length;i++)beam(pts[i-1],pts[i],w,w,c)
}
function signNumber(x,y,num){
 let z=.012;
 cyl(x,y-.253,0,.013,.255,'e7edf2',6);
 disk(x,y,z,.139,'1d5367',20);disk(x,y,z+.004,.128,'fffced',20);
 let paths={1:[[-.032,.043],[0,.075],[0,-.073]],2:[[-.04,.04],[-.026,.072],[.017,.072],[.043,.045],[.04,.023],[-.041,-.066],[.05,-.066]],3:[[-.04,.066],[.025,.066],[.042,.036],[.014,.005],[-.016,.005],[.027,.005],[.043,-.03],[.027,-.066],[-.042,-.066]],4:[[.027,-.075],[.027,.073],[-.044,-.018],[.054,-.018]],5:[[.043,.067],[-.036,.067],[-.037,.006],[.03,.006],[.042,-.027],[.031,-.066],[-.042,-.066]],8:[[-.033,0],[-.033,.061],[.034,.061],[.034,-.061],[-.033,-.061],[-.033,0],[.035,0]]};
 [1,num%10].forEach((n,i)=>stripe(paths[n].map(([u,v])=>[x+(i-.5)*.101+u,y+v,z+.011]),.021,'13253e'))
}
function blocks(){
 const white='fffdf1';
 // Each entry describes the actual columns of the photographed structure.
 function unit(number,x,z,hues,cols){
 const w=.239,high=max(...cols);
 let bottom=number===14?.153:.035;
 local(x,bottom,z,0,()=>{
 if(number===14){
 rounded(0,-.046,0,.66,.075,.378,.13,'ff493a');
 for(let i of [-1,1])disk(.179*i,-.105,.14,.05,'932336')
 }
 for(let j=0;j<cols.length;j++){
 const cx=(j-(cols.length-1)/2)*w;
 for(let i=0;i<cols[j];i++){
 let cy=(i+.5+(number===13&&j===2?4:0))*w,c=hues(i,j)||white;
 box(cx,cy,0,w-.006,w-.006,w-.009,c);
 if(i>1||number===15&&j!==2||number===13&&j===2){
 disk(cx,cy,.116,.084,shade(c,.84),10);
 disk(cx,cy,.119,.07,shade(c,.96),10);
 disk(cx,cy+.003,.121,.033,shade(c,.64),3+(i+j)%4)
 }
 }
 }
 let rim=number===12?'8c222c':number===13?'922556':number===14?'27792a':number===15?'182e71':'c13641';
 let fy=number===15?.32:.34,fx=number===15?.13:number===13?-.107:0;
 for(let s of [-1,1]){
 let tx=fx+s*.104;
 if(number===12)box(tx,fy,.121,.185,.194,.019,'ff801a');
 disk(tx,fy,.132,.076,rim,12);disk(tx,fy,.137,.057,'fffefa',12);
 disk(tx+.012,fy+.003,.14,.022,'192338',8);
 if(number!==11)beam([tx-.057,fy+.11-.014*s,.138],[tx+.057,fy+.11+.014*s,.138],.027,.023,rim)
 }
 stripe([[fx-.067,.164,.13],[fx,.137,.13],[fx+.067,.164,.13]],.024,rim);
 let sx=number===15?.48:number===11?.115:0;
 if(number===14){
 profile(0,w*high,0,[[0,.336],[.069,.336],[.14,.24],[.16,0]],'13bf59',12,1,.65);
 for(let i of [-1,1])disk(i*.092,w*high+.064,.208,.021,'00623d',8)
 }
 signNumber(sx,w*high+(number===14?.325:.184),number)
 })
 }
 unit(18,-.61,-.545,(i,j)=>j===2?'ff398a':null,[6,6,6]);
 unit(11,-1.35,.19,i=>i===5?'ff3945':null,[5,6]);
 unit(12,-.716,.188,(i,j)=>j===1&&(i===1||i===2)?'ff8b25':null,[4,4,4]);
 unit(13,-.081,.18,(i,j)=>i>=5||j===2?'ffce02':null,[5,6,2]);
 unit(14,.566,.186,i=>i>=5?'47b811':null,[7,7]);
 unit(15,1.211,.137,(i,j)=>j===4?'06cae0':null,[1,2,3,4,5])
}
function paperPair(){
 // Curved paper walls and independent folded shutters, with a second colour inside.
 function paper(x,z,h,c,lining,phase){
 local(x,.015,z,phase,()=>{
 const n=16,r=.53,step=TAU/n;
 let at=(a,y,dr=0)=>[(r+dr)*sin(a*step),y,(r+dr)*cos(a*step)];
 cyl(0,0,0,r-.086,h-.023,lining,n);
 for(let j=0;j<n;j++)for(let k=0;k<6;k++){
 const y=h*k/6,y2=y+h/6;
 let quad=(a,b,low,high,col)=>face(col,[at(a,low),at(b,low),at(b,high),at(a,high)], [sin((j+.5)*step),0,cos((j+.5)*step)]);
 if((j*7+k*5+(phase>0?3:0))%11<4){
 let y0=y+.048,y1=y2-.077;
 quad(j,j+1,y,y0,c);quad(j,j+1,y1,y2,c);
 quad(j,j+.09,y0,y1,c);quad(j+.89,j+1,y0,y1,c);
 let a=at(j+.09,y0),b=at(j+.09,y1),e=at(j+.44,y0+.033,.15),f=at(j+.44,y1-.014,.15);
 face(shade(c,1.18),[a,b,f,e],ez);beam(b,f,.009,.008,'ffefc6')
 }else quad(j,j+1,y,y2,c);
 if(k===0)beam(at(j,0),at(j,h),.008,.009,shade(c,1.18));
 beam(at(j,y),at(j+1,y),.007,.007,shade(c,1.2));
 if(k===5)beam(at(j,h),at(j+1,h),.021,.024,lining)
 }
 })
 }
 paper(-.63,.03,1.79,'00b3d8','ffdc23',-.21);
 paper(.61,-.033,2.05,'ff489b','22bb66',.23);
 box(0,1.13,0,.71,.36,.32,'ffd22c');
 box(0,1.13,.172,.765,.368,.025,'02b4d5')
}
// Tapered steel lattice with separately modeled decks and antenna.
function lattice(levels,n,paint,angle,thickness){
 let ring=(h,r,i)=>[r*cos(angle+i*TAU/n),h,r*sin(angle+i*TAU/n)];
 for(let j=0;j<levels.length-1;j++){
 let [h,r]=levels[j],[y,t]=levels[j+1],color=paint(j);
 for(let i=0;i<n;i++){
 let a=ring(h,r,i),b=ring(h,r,i+1),c=ring(y,t,i),d=ring(y,t,i+1);
 beam(a,c,thickness*1.4,thickness*1.4,color);
 beam(a,b,thickness,thickness,color);
 beam(a,d,thickness*.6,thickness*.6,color);beam(b,c,thickness*.6,thickness*.6,color)
 }
 }
}
function skytree(){
 const pearl='fffcff',steel='cee6fc',aqua='71ffff',violet='b297ff';
 const frame=[[0,.53],[.48,.381],[.85,.279],[1.21,.227],[1.58,.19],[1.94,.17],[2.25,.153],[2.51,.14],[2.83,.133],[3.1,.118],[3.36,.092],[3.68,.086]];
 cyl(0,0,0,.205,3.82,'7294c7',12,.06);
 lattice(frame,8,j=>j<4?steel:pearl,.18,.019);
 for(let i=0;i<3;i++){
 let a=TAU*i/3+.28;
 beam([cos(a)*.57,0,sin(a)*.57],[cos(a)*.221,1.18,sin(a)*.221],.052,.048,pearl)
 }
 function deck(y,r,h){
 profile(0,y,0,[[0,r*.55],[h*.27,r*.83,1,steel],[h*.42,r*.86,1,violet],[h*.49,r,1,pearl],[h*.72,r,1,'284a89'],[h*.77,r,1,aqua],[h*.88,r,1,'485aa2'],[h,r,1,pearl],[h,0]],pearl,20)
 }
 deck(2.068,.34,.31);deck(2.872,.242,.209);
 for(let i=0;i<8;i++)cyl(0,3.51+i*.116,0,.086-i*.006,.116,i%2?aqua:pearl,8);
 cyl(0,4.43,0,.034,.19,pearl,8,.017);globe(0,4.625,0,.033,'ff534e',1,6);
 for(let j of [-1,1])box(j*.72,.176,0,.62,.34,.63,'e2ebff');
 box(0,.133,0,2.16,.104,.79,'5f88bd')
}
function tokyoTower(){
 const red='ff4925',white='fff9eb',gold='ffd362';
 lattice([[0,.96],[.32,.613],[.74,.382],[1.01,.282],[1.32,.203],[1.72,.17],[1.99,.14],[2.31,.117],[2.68,.102]],4,j=>[2,4,7].includes(j)?white:red,PI*.25,.037);
 box(0,.16,0,1.05,.27,.95,'fdf0e3');box(0,.295,0,1.09,.088,.99,red);
 for(let [y,r] of [[1.39,.625],[2.573,.35]]){
 box(0,y,0,r,.264,r,white);
 for(let s of [-1,1])box(0,y+s*.062,0,r+.02,.063,r+.019,'263655');
 box(0,y,0,r+.038,.031,r+.038,gold)
 }
 for(let j=0;j<8;j++)cyl(0,2.7+.13*j,0,.085-.007*j,.132,j%2?red:white,8);
 cyl(0,3.72,0,.027,.17,red,8,.01);globe(0,3.91,0,.041,'fff9ac',1,6)
}
function redStation(){
 const brick='bc4c37',cream='fff2d7',slate='36506b';
 box(0,.342,0,3.83,.684,.598,brick);
 box(0,.707,0,3.87,.065,.65,cream);
 box(0,.806,0,3.73,.144,.55,slate);
 for(let i=-10;i<=10;i++){
 let x=i*.175;
 for(let j=0;j<3;j++){
 box(x,.121+j*.22,.31,.093,.146,.023,cream);box(x,.121+j*.22,.33,.071,.121,.01,j===0?'37415e':'ffca60')
 }
 }
 for(let y of [.03,.235,.468,.67])box(0,y,.34,3.88,.027,.038,cream);
 for(let s of [-1,1]){
 let x=s*1.346;
 cyl(x,0,0,.392,.8,brick,8);
 profile(x,.782,0,[[0,.44],[.052,.44],[.091,.36,1,slate],[.2,.325,1,slate],[.356,.219,1,slate],[.387,.111,1,slate],[.455,.076],[.579,0,1,slate]],cream,12);
 for(let k=-1;k<=1;k++)box(x+.217*k,.36,.388,.03,.72,.038,cream);
 box(x,.477,.41,.34,.355,.05,brick);disk(x,.453,.45,.126,cream);disk(x,.453,.464,.083,'283957');
 }
 box(0,.441,.346,.756,.842,.205,brick);
 face(brick,[[-.43,.85,.459],[0,1.13,.459],[.43,.85,.459]],ez);
 for(let i of [-1,1])beam([.46*i,.847,.46],[0,1.13,.46],.056,.064,cream);
 for(let i of [-1,0,1]){
 box(i*.227,.278,.468,.181,.46,.045,cream);box(i*.227,.233,.495,.128,.409,.033,'282c3f')
 }
 disk(0,.824,.472,.099,'fff4d6')
}
function portTower(){
 let r=.476;
 for(let i=0;i<4;i++){
 const p=(j,h)=>[cos(PI*j/2)*r,h,sin(PI*j/2)*.317],a=p(i,0),b=p(i+1,0);
 for(let j=0;j<24;j++){
 let hi=j*.12,top=(j+1)*.12;
 const col=j>=18&&j<22?'193c5e':i===0?(j>14?'37bfe3':'1284ba'):(j>15?'85ebfa':'5fc8f1');
 face(col,[p(i,hi),p(i+1,hi),p(i+1,top),p(i,top)],ez,[.93,1,1.1,.94]);
 beam(p(i,hi),p(i+1,hi),.009,.009,j>=18?'a0ecff':'8ad6eb')
 }
 for(let k=0;k<5;k++){
 let q=add(mul(a,k/5),mul(b,1-k/5));beam(q,add(q,[0,2.88,0]),.01,.01,'aae3eb')
 }
 beam(p(i,2.88),p(i+1,2.88),.024,.024,'f8fffe')
 }
 box(0,.07,0,1.41,.16,.825,'80aabe');box(0,.17,0,1.45,.063,.87,'edf6fb')
}
function stadium(){
 const n=32,at=(i,r,y)=>[sin(TAU*i/n)*r,y,cos(TAU*i/n)*r*.69];
 for(let i=0;i<n;i++){
 let a=at(i,1.37,0),b=at(i+1,1.37,0),c=at(i+1,1.79,.72),d=at(i,1.79,.72);
 face('dddde7',[a,b,c,d],ez);beam(a,d,.043,.047,'fafafa');
 beam(d,c,.05,.067,'2090c8');beam(at(i,1.665,.5),at(i+1,1.665,.5),.087,.099,'456884');
 face('fffefa',[d,c,at(i+1,1.395,.785),at(i,1.395,.785)],ey);
 if(i%8===4){
 let p=at(i,1.66,.72),q=at(i,1.66,1.36);
 beam(p,q,.056,.059,'878ba4');
 local(...q,TAU*i/n,()=>{
 box(0,0,0,.495,.224,.056,'334467');
 for(let j=-2;j<=2;j++)for(let s of [-1,1])box(j*.089,s*.049,.033,.073,.072,.028,'fffeca')
 })
 }
 }
 cyl(0,0,0,1.12,.136,'3dbc80',24);
 box(0,.28,1.089,.84,.56,.271,'34648c');box(0,.423,1.252,.88,.19,.076,'edfaff');
 for(let x of [-.71,-.42,.42,.71]){box(x,1.011,0,.017,.591,.017,'fafbfd');box(x+.112,1.214,0,.21,.133,.019,x<0?'1dc3ef':'ee475c')}
}
function messe(){
 box(0,.271,0,3.78,.53,1.05,'c7e1e5');box(0,.28,.54,3.71,.384,.05,'397694');
 for(let i=-8;i<=8;i++)box(i*.213,.25,.572,.023,.457,.074,'f7fcff');
 for(let j=0;j<4;j++){
 let wave=(i,z)=>[-1.91+j*.952+i*.119,.482+sin(i*PI/8)*(.27+j*.041),z];
 for(let k=0;k<8;k++){
 face('e3f3ff',[wave(k,.66),wave(k+1,.66),wave(k+1,-.66),wave(k,-.66)],ey);
 face('76acc1',[wave(k,.63),wave(k+1,.63),[wave(k+1,0)[0],.47,.63],[wave(k,0)[0],.47,.63]],ez);
 beam(wave(k,.67),wave(k+1,.67),.041,.043,'fdffff')
 }
 }
 local(-1.79,0,-.28,.36,()=>{box(0,.673,0,.169,1.26,.242,'ed4534');box(.278,1.115,0,.641,.144,.122,'f23424')});
 for(let j of [-1,1])box(j*.933,.1,.699,.514,.211,.235,'ef6141')
}
function hip(h,w,rise,col){
 for(let i=0;i<4;i++)local(0,h,0,PI*.5*i,()=>{
 let p=(x,z,y)=>[x*w,rise*y,z*w];
 face(col,[p(-1,1,.05),p(1,1,.05),p(.54,.54,1),p(-.54,.54,1)],ey);
 beam(p(-1,1,.05),p(1,1,.05),.032,.048,'193953');
 beam(p(1,1,.05),p(.54,.54,1),.035,.035,'86a5a7');
 beam(p(1.099,1.099,.386),p(1,1,.05),.031,.033,col)
 })
}
function castle(){
 box(0,.16,0,1.624,.31,1.051,'626670');
 for(let s of [-1,1])tree(s*.935,.013,.02,.81);
 for(let i=0;i<3;i++){
 let y=.307+.411*i,w=.745-i*.146;
 box(0,y+.161,0,w*1.64,.386,w*1.59,'fffcf4');
 box(0,y+.034,0,w*1.67,.076,w*1.63,'263448');
 for(let j=-2;j<=2;j++)box(j*.267*w,y+.209,w*.803,.109*w,.103,.026,'254057');
 hip(y+.303,w,.175,'355061');
 for(let s of [-1,1])beam([0,y+.548,w*.851],[s*.488*w,y+.317,w*.851],.041,.045,'e7eff1');
 face('e9ecdf',[[0,y+.548,w*.837],[-.488*w,y+.317,w*.837],[.488*w,y+.317,w*.837]],ez)
 }
 box(0,1.642,0,.596,.065,.442,'2b3648');
 for(let s of [-1,1])globe(.248*s,1.713,0,.048,'ffd352',1.6,6)
}
function pagoda(){
 cyl(0,0,0,.77,.221,'afa092',8);
 for(let i=0;i<5;i++){
 let y=.188+i*.364,w=.805-.059*i;
 box(0,y+.13,0,w*.816,.274,w*.813,'ed4d27');box(0,y+.099,0,w*.831,.121,w*.826,'fff7d9');
 for(let k=-2;k<=2;k++)box(k*w*.187,y+.16,w*.417,.048,.277,.042,'d53617');
 hip(y+.234,w,.168,'323b51');
 box(0,y+.048,0,w*1.24,.055,w*1.239,'c52e14')
 }
 cyl(0,2.046,0,.048,.632,'ffbf48',8,.021);
 for(let k=0;k<8;k++)cyl(0,2.075+k*.051,0,.162-k*.012,.019,'f0b938',10)
}
function kannon(){
 box(0,.05,0,3.84,.102,1.89,'44cde1');
 for(let s of [-1,1]){
 globe(1.64*s,.087,0,.593,'708f48',.777,8);
 sakura(1.436*s,.437,-.27,.823);
 cyl(1.57*s,0,0,.143,.38,'a23023',7)
 }
 cyl(0,.091,0,.134,.32,'973725',6);
 for(let j of [-1,1]){
 let p=(k,z,h)=>[j*.797+k*.133,.373+h+.304*(1-(k/6)**2),z];
 for(let i=-6;i<6;i++){
 face('f75b2c',[p(i,-.184,0),p(i+1,-.184,0),p(i+1,.184,0),p(i,.184,0)],ey);
 for(let s of [-1,1]){
 let z=s*.174;
 for(let u of [0,.175])beam(p(i,z,u),p(i+1,z,u),.045,u?.033:.077,'ff3318');
 beam(p(i,z,0),p(i,z,.196),.026,.026,'ff4822')
 }
 }
 }
}
function falls(){
 box(0,.046,0,2.78,.094,1.83,'22ccdb');
 for(let n of [-1,1]){
 globe(n*.783,.193,-.28,.606,'707756',1.74);
 sakura(n*.826,.924,-.363,1.039)
 }
 for(let i=-6;i<=6;i++){
 let x=.101*i,y=.871+.16*cos(i),p=[x,y,-.496],q=[x,.278,.19],a=[x,.1,.562];
 let c=pick(['ffffff','5ad3ee','d6f8fa','89eef6']);
 beam(p,q,.127,.044,c);beam(q,a,.13,.044,c);globe(...a,.102,'e8ffff',.76,6)
 }
}
function dutchMill(){
 cyl(0,0,0,.589,.38,'d6734c',12,.48);
 cyl(0,.38,0,.475,1.223,'97705b',12,.263);
 for(let y of [.45,.72,1.08,1.31])cyl(0,y,0,.553-y*.151,.034,'faffef',12);
 cyl(0,1.568,0,.357,.311,'363643',12,.074);
 for(let i=0;i<4;i++){
 let p=(a,b)=>[a*cos(i*PI/2+.556)-b*sin(i*PI/2+.556),1.382+a*sin(i*PI/2+.556)+b*cos(i*PI/2+.556),.479];
 beam(p(0,0),p(1.218,0),.046,.044,'583c29');
 face('fffce3',[p(.293,0),p(1.19,0),p(1.19,.173),p(.293,.112)],ez);
 for(let j=.322;j<1.219;j+=.121)beam(p(j,0),p(j,.182),.015,.022,'ab624a')
 }
 globe(0,1.382,.484,.081,'ff5951');
 for(let j=0;j<57;j++)globe((rand()-.5)*2.553,.112,.57+rand()*.31,.043,pick(['ff426a','ffb928','ffd020','ff88bc']),1.53,5)
}
