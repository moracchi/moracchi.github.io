"use strict";
const pineColors=['198769','299859','43a451','59ae47','3f9a48','178579'],leaves=['72b533','98c936','56b439','32a75d','77c332','b2d537'];
function pine(x,y,z,s){
 let c=pick(pineColors);cyl(x,y,z,s*.062,s*.33,'865735',6);
 cyl(x,y+s*.16,z,s*.28,s*.59,c,8,0);
 cyl(x,y+s*.39,z,s*.225,s*.56,shade(c,1.11),8,0)
}
function tree(x,y,z,s){
 cyl(x,y,z,s*.067,s*.52,'956337',7,s*.05);
 let c=pick(leaves);globe(x,y+s*.66,z,s*.348,c,1.19,8);
 if(s>.47)globe(x+s*.17,y+s*.59,z+s*.10,s*.207,shade(c,.95),.96,7)
}
function person(x,y,z,c){
 box(x,y+.041,z,.049,.082,.051,'334664');
 box(x,y+.114,z,.076,.085,.065,c);
 globe(x,y+.186,z,.043,'ffce92',1.07);
 cyl(x,y+.193,z,.051,.041,'58392d',7,.034)
}
function house(a,b,c,w,h,d,roof,wall,level=1){
 local(a,b,c,0,()=>{
 box(0,.025,0,w+.058,.05,d+.061,'a79882');
 box(0,h/2,0,w,h,d,wall);
 let e=w*.59,f=d*.57,g=h+.021,l=g+w*.314;
 for(let s of [-1,1]){
 face(roof,[[0,l,-f],[0,l,f],[e*s,g,f],[e*s,g,-f]],[s*.56,1,0]);
 face(shade(roof,.72),[[s*e,g,-f],[s*e,g,f],[s*e,g-.044,f],[s*e,g-.044,-f]],[s,0,0]);
 face(wall,[[-w/2,h-.001,s*d/2],[w/2,h-.001,s*d/2],[0,l,s*d/2]],[0,0,s]);
 beam([-e,g,s*f],[0,l,s*f],.043,.044,roof);beam([e,g,s*f],[0,l,s*f],.043,.044,roof);
 for(let i=0;i<level;i++){
 for(let z of [-.23,.23]){
 box(s*w*.501,h*(i+.54)/level,z*d,.017,.13,.122,'fff5d9');
 box(s*(w*.5+.012),h*(i+.54)/level,z*d,.007,.105,.102,'477a8a');
 }
 for(let x of [-.23,.23]){
 if(i===0&&x<0){
 box(x*w,.121,s*d*.51,.118,.24,.018,'976145');box(x*w,.17,s*(d*.51+.013),.068,.082,.01,'6dabbe');
 }else{
 box(x*w,h*(i+.54)/level,s*d*.51,.156,.144,.026,'fff9ed');box(x*w,h*(i+.54)/level,s*(d*.51+.018),.13,.112,.008,'5090ac');
 box(x*w,h*(i+.54)/level,s*(d*.51+.025),.012,.119,.01,'fff8ed')
 }
 }
 }
 }
 box(0,l,0,.038,.04,d*1.19,shade(roof,1.04));box(-w*.25,l-.032,-d*.236,.088,.232,.102,'c27951');
 })
}
function windmill(x,z,phase){
 cyl(x,0,z,.093,1.42,'fff7e7',12,.051);
 globe(x,1.41,z,.103,'fff4eb');
 for(let i=0;i<3;i++){
 let a=phase+i*TAU/3,u=sin(a),v=cos(a),p=r=>[x+r*u,1.41+r*v,z+.096];
 face('ffffff',[p(0),add(p(.22),[.082*v,-.082*u,0]),p(.763),add(p(.159),[-.023*v,.023*u,0])],ez);
 beam(p(.68),p(.766),.035,.03,'f25c48')
 }
}
function lighthouse(){
 cyl(0,0,0,.312,.102,'d4c7a6',10);
 profile(0,.09,0,[[0,.23],[.26,.205,1,'fff7df'],[.48,.185,1,'fa4937'],[.71,.166,1,'fff9e9'],[.94,.15,1,'f64c34'],[1.13,.135,1,'fff6df']],'ffffff',12);
 cyl(0,1.19,0,.212,.057,'3b5063',12);cyl(0,1.24,0,.115,.19,'ffe796');
 for(let i=0;i<8;i++)cyl(.113*sin(i*PI/4),1.23,.113*cos(i*PI/4),.011,.21,'364356',5);
 cyl(0,1.412,0,.176,.15,'e94b37',12,.016);box(0,.211,.216,.132,.28,.034,'497289')
}
function sail(x,z,s,a){
 local(x,-.132,z,a,()=>{
 rounded(0,.03,0,.344,.154,.78,.156,'fff7df');rounded(0,.075,0,.352,.043,.767,.171,'e55134');
 cyl(0,.074,0,.015,.817,'947759',6);
 face('fffbea',[[0,.21,-.37],[0,.193,-.029],[0,.847,-.029]],[0,1,0]);
 face('fff0c8',[[0,.19,.026],[0,.193,.329],[0,.713,.026]],[0,1,0]);
 face('f94f2b',[[0,.89,0],[0,.78,0],[0,.835,-.172]],ey)
 },s)
}
function scenery(i){
 seed=8615;
 let green='a7d95e';
 box(0,-.24,0,80,.2,80,'37c7df');
 for(let l=0;l<3;l++){
 let a=8.25-l*.51,b=6.35-l*.4;
 let c=['55dbe1','83e6db','ffdf8c'][l];
 let prev;
 for(let j=0;j<=100;j++){
 let t=TAU*j/100,r=1+.028*sin(9*t)+.028*cos(7*t);
 let here=[r*a*Math.sign(sin(t))*abs(sin(t))**.61,-.127+.024*l,r*b*Math.sign(cos(t))*abs(cos(t))**.62];
 if(prev)face(c,[[0,here[1],0],here,prev],ey);prev=here
 }
 }
 for(let j=0;j<390;j++){
 let x=(rand()-.5)*29,z=(rand()-.5)*25;
 if(abs(x)<7&&abs(z)<5)continue;
 box(x,-.134,z,.07+rand()*.32,.019,.02+rand()*.014,pick(['9af2e3','66dfdf','e7fff8']))
 }
 function lawn(x,z,w,d,c=green,r=.3){rounded(x,-.095,z,w,.19,d,r,c)}
 lawn(-.52,.13,11.83,8.55,green,1.529);lawn(-1.68,.26,9.75,9.11,green,1.74);lawn(4.86,1.2,3.12,5.91,green,1.23);
 lawn(-5.31,-1.1,2.92,5.64,green,1.147);lawn(4.217,-2.457,3.641,3.42,green,1.25);
 // Inlet beneath the steel bridge
 if(i===0){
 rounded(1.49,-.024,-3.618,2.35,.056,5.15,.99,'eed786');
 rounded(1.49,-.022,-3.826,2.16,.06,5.32,.97,'72dedd');
 rounded(1.49,-.02,-3.889,1.89,.064,5.35,.888,'32bfdc');
 for(let j=0;j<26;j++)box(.75+rand()*1.46,.014,-1.55-rand()*3.7,.1+rand()*.22,.009,.025,'a5f5ec')
 }
 sail(7.438,.617,1.12,-.575);sail(-3.77,4.99,.88,.78);sail(.24,5.86,1.1,1);sail(-7.214,1.93,1.11,1.32);
 // Hills beyond the sea, visible through the windshield.
 for(let j=0;j<39;j++){
 let a=j*TAU/39,r=12+rand()*5;
 let x=sin(a)*r,z=cos(a)*r;
 globe(x,-.62,z,1.78+rand()*1.86,pick(['68bc90','78c6a3','51b4a0','79c79c']),.58+rand()*.54,9);
 if(j%2===0)rand()
 }
 for(let j=0;j<50;j++){
 let a=rand()*TAU,x=sin(a)*7.12,z=cos(a)*5.16;
 if(abs(x)>6||abs(z)>4.74)globe(x,-.139,z,.085+rand()*.16,pick(['a9aaa3','9ea7a1','d7c9a6']),.8,6)
 }
}
function decor(i,m){
 seed=587;
 function clear(x,z,margin=.48){
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
 let t=m[key(round(x)+dx,round(z)+dz)];if(!t)continue;
 if(abs(x-t.x)<margin&&(abs(z-t.z)<.52+margin*.2)||abs(x-t.x)<.52+margin*.2&&abs(z-t.z)<margin)return false
 }
 return true
 }
 if(i===0&&clear(1.53,-3.46,.92))sail(1.53,-3.46,.79,.78);
 function inTown(x,z){return (x/6.37)**4+(z/4.32)**4<.87&&!(i===0&&x>.26&&x<2.74&&z< -1)}
 if(i!==2){
 // A little high street with a zebra crossing, hedges and cars
 function road(x,z,len,vert){
 local(x,0,z,vert?PI/2:0,()=>{
 box(0,.004,0,len,.012,.519,'e5d6ad');box(0,.013,0,len,.013,.382,'889698');
 for(let j=0;j<len-.14;j+=.26)box(-len/2+.12+j,.021,0,.134,.006,.016,'fffaec')
 })
 }
 if(m['-3,2']?.k==='crossing')road(-3,1.23,1.52,true);
 road(.11,.34,6.28,false);road(-.642,.08,2.47,true);
 for(let j=0;j<5;j++)box(-.275,.026,.197+.073*j,.15,.012,.038,'fffff7');
 for(let [x,z,c] of [[1.82,.445,'f94a29'],[-1.62,.245,'ffca21'],[.098,.43,'387ebb']]){
 if(!clear(x,z))continue;
 rounded(x,.079,z,.293,.093,.155,.027,c);box(x,.149,z,.173,.075,.139,'244e63');rounded(x,.19,z,.163,.02,.152,.021,c);
 for(let s of [-1,1])for(let q of [-1,1])box(x+s*.091,.054,z+q*.073,.062,.067,.026,'364559')
 }
 for(let [x,z,w,h,d,c,a,l] of [
 [-2.63,-.38,.67,.51,.67,'ed552e',-.13,1],[-1.64,-.49,.63,.67,.78,'36799c',0,2],
 [.144,-.41,.582,.39,.65,'ff7537',.08,1],[1.064,-.335,.611,.51,.68,'e84935',0,1],
 [2.682,-.54,.608,.66,.74,'339596',-.16,2],
 [-2.38,1.113,.694,.377,.531,'387f9d',.12,1],[-1.458,1.02,.581,.398,.532,'f97a37',0,1],
 [-5.27,1.55,.628,.522,.704,'f85b38',-.32,1],[5.136,-.61,.665,.56,.742,'ef6544',0,1],
 [-3,-3.18,.62,.57,.68,'3484a6',0,1],[-1.98,-3.397,.65,.52,.63,'ed5536',0,1],
 [4.759,-2.83,.61,.512,.729,'ff8b35',-.27,1],[3.282,3.453,.605,.47,.705,'e44b33',-.2,1],
 [-.876,3.58,.65,.45,.612,'268bae',-.035,1],[-1.856,3.698,.568,.494,.625,'f85c31',-.19,1]
 ]){
 if(!clear(x,z,.95))continue;
 local(x,.006,z,a,()=>{rounded(0,.002,0,w+.22,.015,d+.17,.078,'e3ce9c');house(0,.009,0,w,h,d,c,pick(['fff5db','fff6de','ffe2a0','fffcf2']),l)})
 }
 if(clear(4.208,3.26,.79))local(4.208,0,3.26,0,lighthouse);
 for(let [x,z] of [[-5.39,-2.72],[-4.51,-3.346],[3.62,-3.5]])if(clear(x,z,.741))windmill(x,z,rand()*2);
 for(let [x,z,s] of [[-5.393,-.308,1.103],[-5.58,-1.67,.743],[-4.32,-3.71,.703],[-.42,-3.43,.831],[5.304,1.011,.531],[-3.89,3.252,.602]]){
 if(!clear(x,z,s+.27))continue;
 globe(x,-.158,z,s,'86c344',.93,10);
 for(let j=0;j<6;j++){let a=j*1.75,r=s*.71;
 pine(x+cos(a)*r,s*.48-.081,z+sin(a)*r,.42+.39*rand())}
 }
 }
 for(let j=0;j<210;j++){
 let x=rand()*12.76-6.38,z=rand()*8.8-4.4,s=.28+rand()*.54;
 if(!inTown(x,z)||!clear(x,z,.49+s*.23))continue;
 if(i!==2&&abs(x)<3.43&&z> -1.2&&z<1.52)continue;
 if(i===0&&z>2&&z<3.05&&abs(x)<1.1)continue;
 if(i===2&&abs(x)<4.4&&abs(z)<3.3)continue;
 if(abs(x-4.208)<.482&&abs(z-3.26)<.47)continue;
 (rand()>.51?tree:pine)(x,.003,z,s)
 }
 if(i!==2)for(let [x,z] of [[-3.31,-.72],[-1.14,-.81],[2.014,-.581],[2.123,-.026],[3.24,.994],[.315,1.089],[-3.078,1.046],[1.089,1.164]]){
 if(clear(x,z,.604)&&!(x< -3&&z>0&&m['-3,2']?.k==='crossing'))tree(x,0,z,.535)
 }
 for(let i=0;i<275;i++){
 let x=(rand()-.5)*12.3,z=(rand()-.5)*8.712;
 if(!inTown(x,z)||abs(x)<3.4&&abs(z-.334)<.36)continue;
 let c=pick(['95ce4e','9ccf51','bee16b','b9df66']);
 for(let j=0;j<3;j++)box(x+rand()*.158,.003,z+rand()*.091,.058,.007,.034,c)
 }
 for(let j=0;j<64;j++){
 let x=(rand()-.5)*12,z=(rand()-.5)*8;
 if(!inTown(x,z)||abs(z-.346)<.318||!clear(x,z,.452))continue;
 let c=pick(['fffdd5','ffc119','fffaff','ff9249']);for(let k=0;k<4;k++)box(x+rand()*.18,.043,z+rand()*.145,.035,.041,.04,c)
 }
}
const trains=[['0675df','28c6fb','ffce38'],['e62c35','ff7252','ffdd38'],['019273','21d09a','ffce2c'],['6744b4','a573e9','ffc642']];
function carriage(index,palette){
 let [main,bright,band]=trains[palette],glass='153652',ivory='fffcf1',end=index!==1;
 let w=.293,d=.656;
 box(0,.047,0,.249,.082,.54,'394a59');
 for(let x of [-.101,.101])for(let z of [-.21,.21])box(x,.034,z,.044,.068,.126,'263548');
 rounded(0,.165,0,w,.231,d,.052,ivory);
 rounded(0,.106,0,w+.005,.083,d+.006,.051,main);
 rounded(0,.147,0,w+.006,.023,d+.007,.052,bright);
 rounded(0,.163,0,w+.007,.012,d+.008,.052,band);
 rounded(0,.292,0,.279,.054,d-.014,.055,main);
 rounded(0,.32,0,.244,.026,d-.081,.057,'e5f0f4');
 for(let s of [-1,1]){
 rounded(0,.346,s*.128,.153,.038,.162,.015,'a6b8c1');
 for(let l=0;l<4;l++)box(0,.366,s*.128+l*.029-.042,.127,.007,.012,'7d929d');
 for(let j=0;j<5;j++){
 let z=(j-2)*.111;
 if(j===1||j===3){box(s*.147,.178,z,.008,.193,.092,'b2d3e0');box(s*.153,.199,z,.008,.149,.078,ivory);box(s*.158,.227,z,.006,.073,.058,glass)}
 else{box(s*.149,.224,z,.01,.084,.092,glass);box(s*.155,.251,z,.006,.013,.086,'40799d')}
 }
 }
 if(end){
 rounded(0,.234,.291,.268,.133,.091,.045,glass);
 box(0,.246,.337,.012,.099,.006,'4c6279');box(0,.283,.342,.105,.023,.007,'ffc444');
 for(let s of [-1,1]){
 box(s*.091,.127,.334,.059,.033,.016,index===0?'fffda8':'ff5644');box(s*.091,.113,.339,.061,.011,.011,'d7eafa');
 }
 box(0,.073,.317,.157,.02,.06,'384a58');box(0,.055,.356,.058,.037,.038,'637480')
 }else{
 for(let s of [-1,1]){beam([0,.349,-.087*s],[0,.419,0],.012,.011,'40505e');beam([0,.419,0],[0,.451,.068*s],.013,.009,'40505e')}
 box(0,.454,0,.213,.012,.07,'374759')
 }
}
function train(s,dir,palette,amount){
 if(!loop){
 amount=min(amount,max(1,floor(routeLen/.685)));
 let span=.681*(amount-1);
 s=dir>0?clamp(s,.32+span,routeLen-.32):clamp(s,.32,routeLen-.32-span);
 }
 for(let i=0;i<amount;i++){
 let pos=s-dir*.681*i;
 let a=where(pos-.216*dir),b=where(pos+.216*dir),p=where(pos);
 let mid=mul([a.x+b.x,a.y+b.y,a.z+b.z],.5),ang=atan2(b.x-a.x,b.z-a.z),tilt=-atan2(b.y-a.y,hypot(b.x-a.x,b.z-a.z));
 local(mix(p.x,mid[0],.68),max(p.y,mid[1]),mix(p.z,mid[2],.68),ang,()=>{
 if(i===amount-1&&i>0)local(0,0,0,PI,()=>carriage(2,palette));else carriage(i===0?0:1,palette)
 if(i>0)box(0,.11,.34,.09,.044,.098,'253648')
 },1,tilt)
 }
}
