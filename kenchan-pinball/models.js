'use strict';
// Perspective and optical center match the modeled 30-degree cabinet.
function project(x,y,z=21.5){
 const dy=y-500,k=2450/(2450-dy*.5-z*.8660254);
 return [392+x*k,500+(dy*.8660254-z*.5)*k,k]
}
const TAU=Math.PI*2,co=Math.cos,si=Math.sin;
function unit(a){const l=Math.hypot(...a)||1;return a.map(v=>v/l)}
function norm(a,b,c){
 let u=b.map((v,i)=>v-a[i]),v=c.map((k,i)=>k-a[i]);
 return unit([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]])
}
class Shape{
 constructor(){this.a=[]}
 tri(a,b,c,color,n){
  let ns=n||[norm(a,b,c)];let rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255);
  [a,b,c].forEach((v,i)=>this.a.push(...v,...(ns[i]||ns[0]),...rgb))
 }
 sphere(r){
  const p=(i,j)=>[si(i*Math.PI/28)*co(j*TAU/40),si(i*Math.PI/28)*si(j*TAU/40),co(i*Math.PI/28)];
  for(let i=0;i<28;i++)for(let j=0;j<40;j++){
   const n=[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)];
   for(const ids of [[0,1,2],[2,3,0]])this.tri(...ids.map(k=>n[k].map(v=>v*r)),'#ffffff',ids.map(k=>n[k]));
  }return this
 }
 // Tapered flipper, chrome bands, rubber, and two-color inlay.
 paddle(c,d){
  const band=(l,r1,r2,z1,z2,color,x=0,bevel=0)=>{
   let ring=[];
   for(const s of [1,-1])for(let i=0;i<=24;i++){
    let a=Math.PI*(i/24-(s===1?.5:-.5)),nx=co(a),ny=si(a);
    let r=s===1?r2:r1;
    ring.push([[x+(s>0?l:0)+nx*r,ny*r,z1],[x+(s>0?l:0)+nx*(r-bevel),ny*(r-bevel),z2],unit([nx,ny,bevel/(z2-z1)])])
   }
   for(let i=0;i<ring.length;i++){
    const [a,A,n]=ring[i],[b,B,m]=ring[(i+1)%ring.length];
    this.tri(a,b,B,color,[n,m,m]);this.tri(B,A,a,color,[m,n,n]);this.tri([x+l/2,0,z2],A,B,color,[[0,0,1]])
   }
  };
  band(145,22,15,-1,6,'#192f64');band(145,22,15,6,10,'#d6eeff');
  band(145,22.5,15.5,10,23,d);band(145,22.5,15.5,23,27,c,0,3);
  band(145,19.5,12.5,27,29,'#ffffff',0,1.2);
  band(145,15.5,9.2,29,31,c,0,1);
  band(97,3,2,31.1,31.6,'#fff7e8',31);
  band(0,12,12,31.4,34,'#153782',0,1);
  band(0,10,10,34,37,'#dfedff',0,2);
  band(0,6,6,37,38,c);
  return this;
 }
 jewel(){
  let ring=(i,r,z)=>[r*co(i*TAU/8),r*si(i*TAU/8),z];
  for(let i=0;i<8;i++){
   let a=ring(i,24,1),b=ring(i+1,24,1),c=ring(i+.5,13,17),d=ring(i+1.5,13,17);
   this.tri(a,b,c,i%2?'#27ffed':'#00e7df');this.tri(b,d,c,'#a5ffff');this.tri(c,d,[0,0,17],'#83fffe');
   this.tri(b,a,[0,0,-22],i%2?'#00c6c2':'#008ee2')
  }return this
 }
 star(){
  let p=(i,r,z)=>[co(i*Math.PI/5-Math.PI/2)*r*(i%2?.54:1),si(i*Math.PI/5-Math.PI/2)*r*(i%2?.54:1),z];
  for(let i=0;i<10;i++){
   let a=p(i,21,0),b=p(i+1,21,0),c=p(i,18,4),d=p(i+1,18,4);
   this.tri(a,b,c,'#ff9d00');this.tri(c,b,d,'#ffb500');
   this.tri(c,d,[0,0,9],i%2?'#ffe42a':'#ffce00');
   this.tri(b,a,[0,0,-5],'#ffaf05')
  }return this
 }
}
const vertex=`
 attribute vec3 position,normal,color;
 uniform vec3 origin;
 uniform vec4 rot;
 varying vec3 n,c,pt;
 vec3 turn(vec3 v){
  vec3 r=vec3(v.x,rot.z*v.y-rot.w*v.z,rot.w*v.y+rot.z*v.z);
  return vec3(rot.x*r.x-rot.y*r.y,rot.y*r.x+rot.x*r.y,r.z);
 }
 void main(){
  vec3 p=turn(position)+origin;
  float dy=p.y-500., depth=dy*.5+p.z*.8660254;
  gl_Position=vec4(p.x/392.,-(dy*.8660254-p.z*.5)/500.,-depth/1150.,1.-depth/2450.);
  n=turn(normal);c=color;pt=p;
 }`;
const fragment=`
 precision highp float;
 varying vec3 n,c,pt;
 uniform float metal;
 uniform float flash;
 void main(){
  vec3 N=normalize(n),V=normalize(vec3(-pt.x,1725.-pt.y,2121.-pt.z));
  vec3 L=normalize(vec3(-.56,-.35,.88));
  float ndl=max(0.,dot(N,L)),edge=pow(1.-abs(dot(N,V)),3.);
  vec3 H=normalize(L+V);
  vec3 R=reflect(-V,N);
  vec3 outc=c*(.60+.44*ndl+.13*N.z)+.31*pow(max(0.,dot(H,N)),38.)+.19*edge;
  if(metal>.5){
   float h=dot(R,vec3(.04,-.46,.89));
   outc=mix(vec3(.88,.95,1.),vec3(.03,.15,.41),smoothstep(-1.,-.08,h));
   outc=mix(outc,vec3(.99,1.,1.),smoothstep(-.12,.38,h));
   outc=mix(outc,vec3(.35,.69,.92),smoothstep(.42,1.,h));
   outc+=.36*pow(max(0.,dot(N,H)),25.)+.26*edge;
   if((abs(R.x+.44)<.26||abs(R.x-.59)<.10)&&R.z>.28)outc=mix(outc,vec3(1.),.71);
   outc+=vec3(.0,.22,.32)*smoothstep(.6,1.,R.y);
  }
  outc+=flash*vec3(.43,.22,.05);
  gl_FragColor=vec4(outc,1.);
 }`;
class PlayRenderer{
 constructor(canvas){
  this.canvas=canvas;
  this.shapes={ball:new Shape().sphere(19),left:new Shape().paddle('#ff3041','#db0a30'),right:new Shape().paddle('#158bff','#0247df'),gem:new Shape().jewel(),star:new Shape().star()};
  try{this.init()}catch(err){this.gl=null;console.warn('Canvas mode',err.message)}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.gl=null});
  canvas.addEventListener('webglcontextrestored',()=>this.init());
 }
 init(){
  let gl=this.canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true});
  if(!gl)return;
  const prog=gl.createProgram();
  for(let [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   let shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
   gl.attachShader(prog,shader)
  }
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,0);this.u={};
  for(let k of ['origin','rot','metal','flash'])this.u[k]=gl.getUniformLocation(prog,k);
  let data=[];
  for(let m of Object.values(this.shapes)){
   m.start=data.length/9;m.count=m.a.length/9;for(let val of m.a)data.push(val);
  }
  let vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
  ['position','normal','color'].forEach((v,i)=>{let k=gl.getAttribLocation(prog,v);gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,3,gl.FLOAT,false,36,i*12)});
  this.gl=gl
 }
 begin(ctx){
  this.ctx=ctx;
  let gl=this.gl;
  if(gl){gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
 }
 draw(key,x,y,z,angle=0,tilt=0,flash=0){
  let m=this.shapes[key],gl=this.gl;
  if(gl){
   const u=this.u;
   gl.uniform3f(u.origin,x,y,z);gl.uniform4f(u.rot,co(angle),si(angle),co(tilt),si(tilt));
   gl.uniform1f(u.metal,key==='ball'?1:0);gl.uniform1f(u.flash,flash);
   gl.drawArrays(gl.TRIANGLES,m.start,m.count);
   return
  }
  // The same models, perspective and motion with a painter's algorithm on devices without WebGL.
  let g=this.ctx;
  if(key==='left'||key==='right'){
   // Project the circular end caps at each height to keep the inlay seamless.
   const blue=key==='right',fill=blue?'#1186ff':'#ff3043',light=blue?'#50cfff':'#ff7380',dark=blue?'#0042b0':'#b0092a';
   const cap=(h,l,r,t,c,off=0)=>{
    let [X,Y]=project(x+off*co(angle),y+off*si(angle),z+h);
    let [U,V]=project(x+(off+l)*co(angle),y+(off+l)*si(angle),z+h);
    let dir=Math.atan2(V-Y,U-X),len=Math.hypot(U-X,V-Y);
    g.save();g.translate(X,Y);g.rotate(dir);g.beginPath();
    g.arc(0,0,r,Math.PI/2,1.5*Math.PI);g.arc(len,0,t,-Math.PI/2,Math.PI/2);g.closePath();g.fillStyle=c;g.fill();g.restore()
   }
   for(const [h,r,t,c] of [[2,24,17,'#082457'],[8,24,17,'#85cfff'],[11,24,17,dark],[18,24,17,dark],[24,24,17,fill],[27,22,15,light],[29,20,14,'#fff'],[30,16.5,10,flash?light:fill]])cap(h,145,r,t,c)
   cap(31,97,3,2,'#fff8e7',31);
   for(const [h,r,c] of [[32,13,dark],[34,11,'#ffffff'],[37,8,'#a9ccea'],[39,6,fill]]){
    let [X,Y]=project(x,y,z+h);g.beginPath();g.arc(X,Y,r,0,TAU);g.fillStyle=c;g.fill()
   }
   return
  }
  if(key==='ball'){
   let [X,Y,k]=project(x,y,z);g.save();g.translate(X,Y);g.scale(k,k);
   let grad=g.createRadialGradient(-6,-8,1,0,0,20);
   ['#fff','#fff','#71bdff','#144689','#09225d','#8feaff','#205c96'].forEach((s,i)=>grad.addColorStop(i/6,s));
   g.beginPath();g.arc(0,0,19,0,TAU);g.fillStyle=grad;g.fill();g.strokeStyle='#f1ffff';g.lineWidth=1;g.stroke();
   g.restore();return
  }
  const a=m.a,faces=[],ca=co(angle),sa=si(angle),ct=co(tilt),st=si(tilt);
  for(let i=0;i<a.length;i+=27){
   const vs=[];let depth=0;
   for(let j=i;j<i+27;j+=9){
    let X=a[j],Y=a[j+1]*ct-a[j+2]*st,Z=a[j+1]*st+a[j+2]*ct;
    let yy=y+X*sa+Y*ca;depth+=yy*.5+(z+Z)*.866;vs.push(project(x+X*ca-Y*sa,yy,z+Z))
   }
   const f=.75+.33*Math.abs(a[i+5])-.12*a[i+3]+flash*.1;
   faces.push([depth,vs,'rgb('+[6,7,8].map(k=>Math.min(255,Math.floor(255*f*a[i+k]))).join(',')+')'])
  }
  faces.sort((a,b)=>a[0]-b[0]);g.lineWidth=1;
  for(let [,v,col] of faces){
   g.beginPath();for(let p of v)g.lineTo(p[0],p[1]);g.closePath();g.fillStyle=g.strokeStyle=col;g.fill();g.stroke()
  }
 }
}
