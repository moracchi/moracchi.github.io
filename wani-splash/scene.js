/* The models share a very small lighting shader, so the scene fits older tablets too. */
(function(T) {
'use strict';
const pi=Math.PI, sin=Math.sin,cos=Math.cos;
const vertexShader=`
attribute vec3 tint;
varying vec3 N;
varying vec3 C;
void main(){
 N=normalMatrix*normal;
 C=tint;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader=`
varying vec3 N;
varying vec3 C;
void main(){
 vec3 n=normalize(N);
 float key=max(0.,dot(n,vec3(-.48,.75,.455)));
 float rim=pow(1.-max(n.z,0.),2.);
 float shine=pow(max(0.,dot(n,vec3(-.32,.465,.825))),42.);
 float halo=pow(max(0.,dot(n,vec3(.69,.66,.30))),5.);
 vec3 rgb=C*(vec3(.67,.73,.80)+key*vec3(.47,.39,.28))+
 vec3(.17,.32,.32)*rim+vec3(.51,.51,.42)*shine+vec3(.49,.47,.29)*halo;
 gl_FragColor=vec4(rgb,1.);
}`;
const material = new T.ShaderMaterial({vertexShader,fragmentShader});
const sphere=new T.SphereGeometry(1,20,14);
const ball=new T.SphereGeometry(1,12,8);
const tube=new T.CylinderGeometry(1,1,1,16);
const tip=new T.ConeGeometry(1,1,16);
const bevel=new T.SphereGeometry(1,28,18);
const bv=bevel.attributes.position;
for (let i=0;i<bv.count;i++)for(let a=0;a<3;a++){
 const f=bv.array[i*3+a];bv.array[i*3+a]=Math.sign(f)*Math.pow(Math.abs(f),.76);
}
bevel.computeVertexNormals();
function bake(build){
 const v=[],n=[],c=[],idx=[];
 let matrix=new T.Matrix4(), normal=new T.Matrix3(), t=new T.Vector3();
 function shape(g,col,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  matrix.makeRotationFromEuler(new T.Euler(rx,ry,rz)); matrix.scale(t.set(w,h,d));matrix.setPosition(x,y,z);normal.getNormalMatrix(matrix);
  const start=v.length/3,p=g.attributes.position,nn=g.attributes.normal;
  for(let i=0;i<p.count;i++){
   t.fromBufferAttribute(p,i).applyMatrix4(matrix);v.push(t.x,t.y,t.z);
   t.fromBufferAttribute(nn,i).applyMatrix3(normal).normalize();n.push(t.x,t.y,t.z);
   let color=typeof col==='function'?col(p.getX(i),p.getY(i),p.getZ(i),i):col;
   c.push((color>>16)/255,((color>>8)&255)/255,(color&255)/255);
  }
  if(g.index)for(let i of g.index.array)idx.push(i+start);
  else for(let i=0;i<p.count;i++)idx.push(i+start);
 }
 build(shape);
 const b=new T.BufferGeometry();
 b.setAttribute('position',new T.Float32BufferAttribute(v,3));
 b.setAttribute('normal',new T.Float32BufferAttribute(n,3));
 b.setAttribute('tint',new T.Float32BufferAttribute(c,3));
 b.setIndex(idx);return b;
}
const mesh=g=>new T.Mesh(g,material);
const white=0xfffdf3, pink=0xff777b, dark=0x09234a;
const palettes=[
 [0x78d912,0x91e811,0x3caa1a,0xffe061,0x226922],
 [0xffbf0a,0xffda27,0xff8911,0xfff09a,0x9b4211],
 [0x40c4f2,0x5cdff8,0x1884d7,0xffe581,0x075588]
];
function character(k){
 const [skin,snout,spot,belly,nostril]=palettes[k];
 const head=bake(s=>{
  s(sphere,skin,0,.44,-.14,.61,.59,.5);
  s(sphere,belly,0,.37,.16,.469,.47,.31);
  s(sphere,skin,0,.94,-.04,.79,.55,.56);
  for(let side of [-1,1]){
   s(sphere,skin,side*.302,1.215,.036,.379,.426,.366);
   s(sphere,white,side*.283,1.245,.24,.285,.34,.251);
   s(sphere,dark,side*.255,1.235,.438,.144,.215,.097,0,side*.05,side*.09);
   s(ball,0x165691,side*.25,1.144,.516,.087,.069,.021);
   s(ball,0xffffff,side*.255-.043,1.31,.53,.047,.061,.026);
   s(ball,white,side*.255+.043,1.158,.532,.021,.019,.015);
  }
  // The lower jaw and soft palate lie behind the green muzzle.
  s(sphere,belly,0,.681,.35,.708,.431,.47);
  s(sphere,0x6f0c28,0,.699,.637,.598,.353,.272);
  s(sphere,0xbc2441,0,.59,.721,.476,.22,.195);
  s(sphere,0xff5874,0,.473,.837,.317,.127,.105);
  s(ball,0xff94a9,-.1,.519,.934,.093,.031,.01);
  for(let side of [-1,1]){
   s(ball,white,side*.401,.465,.794,.070,.098,.084,0,0,-side*.15);
   s(sphere,skin,side*.605,.922,.41,.204,.175,.234);
   s(ball,spot,side*.682,.974,.612,.060,.052,.029);
   s(ball,spot,side*.749,.904,.577,.033,.032,.032);
   s(ball,white,side*.302,.765,.958,.089,.133,.093,.04,0,side*.15);
   s(ball,white,side*.536,.846,.818,.054,.087,.053);
  }
  s(bevel,snout,0,.948,.769,.657,.216,.411,-.11);
  for(let side of [-1,1]){
   s(sphere,snout,side*.305,1.04,1.029,.156,.148,.153);
   s(sphere,nostril,side*.31,1.079,1.155,.072,.062,.045,-.25,0,-side*.22);
   s(ball,k===1?0xffff88:0xeaffb1,side*.31-.019,1.151,1.127,.046,.013,.016);
   s(ball,0xffa020,side*.66,1.244,-.19,.105,.116,.128);
   s(ball,skin,side*.646,.421,.078,.247,.164,.174,0,0,side*.27);
   s(sphere,skin,side*.831,.47,.22,.167,.161,.165);
   for(let j=-1;j<=1;j++)s(ball,belly,side*(.867+j*.075),.505-j*j*.035+.025*j,.364-j*j*.011,.047,.065,.041,0,0,-j*.2);
  }
 });
 const crown=bake(s=>{
  s(new T.CylinderGeometry(.34,.278,.17,32),0xffa409,0,1.704,0,1,1,1);
  s(new T.TorusGeometry(.302,.044,8,30),0xffde28,0,1.644,0,1,1,1,pi/2);
  for(let i=0;i<6;i++){
   let a=pi*i/3;
   s(tip,0xffce08,.275*sin(a),1.835,.275*cos(a),.172,.34,.14,.22*cos(a),a,-.22*sin(a));
   s(ball,0xffe742,.321*sin(a),1.993,.321*cos(a),.061,.061,.061);
  }
  s(ball,0xff2c55,0,1.773,.342,.078,.105,.05);
 });
 const helm=bake(s=>{
  s(new T.SphereGeometry(1,28,12,0,pi*2,0,pi/2),0xff4034,0,1.457,.037,.707,.464,.6);
  s(bevel,0xff5234,0,1.48,.108,.805,.078,.674);
  s(bevel,0xffce0a,0,1.749,.046,.106,.206,.572);
  s(ball,white,0,1.728,.59,.135,.13,.046);
  s(ball,0xff2642,0,1.724,.623,.081,.08,.025);
 });
 const face=mesh(head), body=new T.Group();body.add(face);
 let hat=k===1?mesh(crown):k===2?mesh(helm):null;
 if(hat)body.add(hat);
 return {body,hat};
}
function ringShape(){
 const arc=pi/4;
 return bake(s=>{
  for(let j=0;j<8;j++){
   const start=arc*j+pi/8;
   let g=new T.TorusGeometry(.938,.162,14,11,arc);
   g.rotateZ(start);
   s(g,j%2?0xff5534:0xfffaf1,0,0,0,1,1,1,-pi/2);
  }
 });
}
const ringGeo=ringShape();
const models=palettes.map((_,i)=>character(i));
function makeSlot(){
 const root=new T.Group(),ring=mesh(ringGeo);
 root.add(ring);
 const chars=models.map(obj=>{const g=obj.body.clone();root.add(g);g.visible=false;return g});
 return {root,ring,chars,last:null};
}
function pose(o,d,time){
 const {root,ring,chars}=o;
 root.rotation.x=.48;
 ring.rotation.y=sin(time*.64+d.seed)*.19+d.seed;
 ring.rotation.z=.025*sin(time*2.4+d.seed);
 if(o.last)o.last.visible=false;
 if(d.up<.016)return;
 const f=chars[d.kind];
 o.last=f;f.visible=true;
 let s=d.up;
 let twitch=d.hit;
 const scale=.48+.51*s;
 f.rotation.order='XYZ';
 f.rotation.x=-.51+.14*(1-s)+.057*sin(d.seed+time*5.1)+.24*twitch;
 f.rotation.y=.24*sin(d.seed+.8+time*2.45)+.23*d.face;
 f.rotation.z=.069*sin(d.seed+time*3.2)+twitch*.3*d.face;
 f.position.set(0,.025+s*.045+.02*sin(time*6+d.seed),0);
 f.scale.set(scale*(1+.13*twitch),s*(1-.32*twitch),scale);
 if(d.kind===2)f.children[1].visible=!d.broken;
}
function createGameScene(canvas){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'})||canvas.getContext('webgl',{antialias:true,alpha:true});
 if(!gl)return null;
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
 renderer.setClearColor(0,0);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,10000);
 camera.position.z=4800;
 const pool=Array.from({length:10},()=>{const ob=makeSlot();scene.add(ob.root);return ob});
 return {
  resize(w,h,r){
   renderer.setPixelRatio(r);renderer.setSize(w,h,false);
   camera.left=0;camera.right=w;camera.top=h;camera.bottom=0;camera.updateProjectionMatrix();
  },
  paint(slots,time){
   for(let i=0;i<pool.length;i++){
    let d=slots[i],obj=pool[i];obj.root.visible=!!d;
    if(!d)continue;
    obj.root.position.set(d.x,camera.top-d.y,d.row*600);
    obj.root.scale.setScalar(d.r);
    pose(obj,d,time);
   }
   renderer.render(scene,camera);
  }
 };
}
if(typeof window!=='undefined')window.makeScene=createGameScene;
if(typeof module!=='undefined')module.exports={makeSlot,pose};
})(typeof THREE!=='undefined'?THREE:require('./three.js'));
