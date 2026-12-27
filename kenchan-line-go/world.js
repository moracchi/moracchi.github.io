"use strict";
// Local geometry tools. One world unit represents 10 metres.
const PI=Math.PI, TAU=2*PI, {cos,sin,sqrt,hypot,abs,min,max,floor,round,atan2}=Math;
const clamp=(x,l=0,h=1)=>max(l,min(x,h)), mix=(a,b,t)=>a+(b-a)*t,mod=(x,n)=>(x%n+n)%n;
const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,f)=>a.map(x=>x*f),unit=a=>mul(a,1/(hypot(...a)||1)),cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
let seed=19;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pick=ar=>ar[floor(rand()*ar.length)];
const colorCache=new Map();
function rgb(c){
 if(typeof c!='string')return c;
 if(!colorCache.has(c)){let a=parseInt(c.replace('#',''),16);colorCache.set(c,[(a>>16)/255,(a>>8&255)/255,(a&255)/255])}
 return colorCache.get(c)
}
const shade=(c,k)=>mul(rgb(c),k);
const zero=[0,0,0],ex=[1,0,0],ey=[0,1,0],ez=[0,0,1];
let model=new Float32Array(65536),cursor=0,meshOrigin=zero,ax=ex,ay=ey,az=ez;
function vector(x,y,z){return [ax[0]*x+ay[0]*y+az[0]*z,ax[1]*x+ay[1]*y+az[1]*z,ax[2]*x+ay[2]*y+az[2]*z]}
const point=(x,y,z)=>add(meshOrigin,vector(x,y,z));
function local(x,y,z,angle,fn,size=1,tilt=0){
 let old=[meshOrigin,ax,ay,az], a=cos(angle)*size,b=sin(angle)*size,d=sin(tilt),e=cos(tilt);
 [meshOrigin,ax,ay,az]=[point(x,y,z),vector(a,0,-b),vector(b*d,size*e,a*d),vector(b*e,-d*size,a*e)];
 try{fn()}finally{[meshOrigin,ax,ay,az]=old}
}
// Reuse a single typed staging buffer instead of growing large JS arrays on each chunk.
function vert(p,c,f=1){
 if(cursor+6>model.length){
 let larger=new Float32Array(model.length*2);larger.set(model);model=larger
 }
 model[cursor++]=p[0];model[cursor++]=p[1];model[cursor++]=p[2];
 model[cursor++]=c[0]*f;model[cursor++]=c[1]*f;model[cursor++]=c[2]*f
}
function light(n){
 let sun=max(0,-.46*n[0]+.83*n[1]+.31*n[2]);
 return .775+.086*n[1]+sun*.186+.037*n[0]
}
function face(c,pts,n,gr){
 let p=pts.map(v=>point(...v)),normal=n?unit(vector(...n)):unit(cross(sub(p[1],p[0]),sub(p[2],p[0])));
 let col=rgb(c),f=light(normal);
 for(let i=2;i<p.length;i++)for(let j of [0,i-1,i])vert(p[j],col,f*(gr?gr[j]:1))
}
function box(x,y,z,w,h,d,c){
 let a=x-w/2,b=x+w/2,e=y-h/2,f=y+h/2,i=z-d/2,j=z+d/2;
 let p=[[a,e,i],[b,e,i],[b,e,j],[a,e,j],[a,f,i],[b,f,i],[b,f,j],[a,f,j]].map(v=>point(...v));
 for(let [a,b,e,f,n] of [[0,1,2,3,[0,-1,0]],[4,7,6,5,ey],[0,4,5,1,[0,0,-1]],[2,6,7,3,ez],[0,3,7,4,[-1,0,0]],[1,5,6,2,ex]]){
 let col=shade(c,light(unit(vector(...n))));
 for(let k of [a,b,e,a,e,f])vert(p[k],col,k<4?.954:1)
 }
}
function beam(a,b,w,h,c){
 let d=sub(b,a),s=hypot(...d);if(s<.00001)return;
 local(...mul(add(a,b),.5),atan2(d[0],d[2]),()=>box(0,0,0,w,h,s+.001,c),1,-Math.asin(clamp(d[1]/s,-1,1)))
}
function profile(x,y,z,rings,c,n=10,rx=1,rz=1,offset=0){
 let prev;
 for(let [h,r,k=1,col=c] of rings){
 let cur=[];for(let i=0;i<n;i++){let a=TAU*i/n+offset;cur.push([x+sin(a)*r*rx,y+h,z+cos(a)*r*rz])}
 if(prev)for(let i=0;i<n;i++){
 let j=(i+1)%n;
 if(!r)face(col,[prev.p[i],prev.p[j],cur[i]],null,[prev.k,prev.k,k]);
 else if(!prev.r)face(col,[prev.p[i],cur[j],cur[i]],null,[prev.k,k,k]);
 else face(col,[prev.p[i],prev.p[j],cur[j],cur[i]],null,[prev.k,prev.k,k,k])
 }
 prev={p:cur,r,k}
 }
}
function cyl(x,y,z,rad,h,c,n=10,top=rad){profile(x,y,z,[[0,rad,.9],[h,top],[h,0]],c,n)}
function globe(x,y,z,r,c,sy=1,n=8,sx=1,sz=1){
 profile(x,y,z,[[-r*sy,0,.76],[-.45*r*sy,.87*r,.86],[.24*r*sy,r],[.78*r*sy,.64*r,1.04],[r*sy,0,1.04]],c,n,sx,sz,.21)
}
function rounded(x,y,z,w,h,d,r,c){
 let loop=[];
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
 let a=(i+j/3)*PI/2;
 loop.push([(i<2?1:-1)*(w/2-r)+sin(a)*r,(i===0||i===3?1:-1)*(d/2-r)+cos(a)*r])
 }
 let p=loop.map(([a,b])=>[x+a,y-h/2,z+b]),q=loop.map(([a,b])=>[x+a,y+h/2,z+b]);
 face(c,q,ey);face(c,p,[0,-1,0]);
 for(let i=0;i<16;i++){let j=(i+1)%16;face(c,[p[i],p[j],q[j],q[i]],null,[.94,.94,1,1])}
}
function mesh(fn){cursor=0;fn();return {arr:model.slice(0,cursor)}}
function camera(at,yaw,pitch,zoom,shift=0){
 let right=[cos(yaw),0,-sin(yaw)],up=[-sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch)],fwd=[-sin(yaw)*cos(pitch),-sin(pitch),-cos(yaw)*cos(pitch)];
 return {at,right,up,fwd,zoom,shift}
}
let canvas=document.getElementById('stage'),render,drop=()=>{},W,H,dpr;
const tablet=typeof navigator!=='undefined'&&(/iPad/.test(navigator.userAgent)||
 (navigator.maxTouchPoints>1&&(/Mac/.test(navigator.platform)||/Macintosh/.test(navigator.userAgent)||Math.min(innerHeight,innerWidth)>=600)));
const forceLite=typeof location!=='undefined'&&/[?&]lite=1(?:&|$)/.test(location.search);
let gpu=null,software=false;
function useSoftware(){
 // Canvas context types are exclusive. A WebGL canvas cannot switch to 2D in place.
 if(gpu){
 const old=canvas,device=gpu;
 gpu=null;canvas=old.cloneNode(false);
 canvas.width=canvas.height=1;
 old.parentNode.replaceChild(canvas,old);
 old.width=old.height=1;
 try{const ext=device.getExtension('WEBGL_lose_context');if(ext)ext.loseContext()}catch{}
 }
 software=true;drop=()=>{};render=null;initSoft()
}
function initRenderer(){
 if(!forceLite&&!software){
 try{
 gpu=canvas.getContext('webgl',{alpha:true,antialias:!tablet,preserveDrawingBuffer:false});
 if(gpu){initGL(gpu);return}
 }catch(e){console.warn('WebGL を開始できませんでした',e)}
 }
 useSoftware()
}
function initGL(gl){
 const vs=`precision highp float;
 attribute vec3 pos,col;
 varying vec3 tint,wp;
 varying float dist;
 uniform vec3 eye,rt,up,fw;
 uniform vec4 proj;
 uniform float depthPass,shadowZ;
 void main(){
 wp=pos;tint=col;
 vec3 v=pos-eye;
 float z=dot(fw,v);
 dist=z;
 float w=mix(1.,z,proj.z);
 gl_Position=vec4(dot(rt,v)*proj.x,dot(up,v)*proj.y+proj.w*w,mix(z*.0125,z*1.001-.038,proj.z),w);
 if(depthPass>0.5)gl_Position=vec4((pos.x+.55*pos.y)/10.,(pos.z-shadowZ-.38*pos.y)/10.,-pos.y*.2,1.);
 }`;
 const fs=`precision highp float;
 varying vec3 tint,wp;varying float dist;
 #ifndef LIGHT
 uniform sampler2D sm;
 #endif
 uniform float depthPass,drive,grid,fog,shadowZ,evening;
 void main(){
 #ifdef LIGHT
 vec3 c=tint;
 #else
 if(depthPass>0.5){
 float z=gl_FragCoord.z*255.;
 gl_FragColor=vec4(floor(z)/255.,fract(z),0.,1.);
 return;
 }
 vec2 uv=vec2(wp.x+.55*wp.y,wp.z-shadowZ-.38*wp.y)*.05+.5;
 float z=.5-wp.y*.1-.0017;
 float sh=0.;
 if(min(uv.x,uv.y)>.0 && max(uv.x,uv.y)<1. && wp.y<3.){
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 vec2 val=texture2D(sm,uv+vec2(float(i),float(j))*.00055).rg;
 sh+=step(val.x+val.y/255.,z);
 }}
 vec3 c=tint*(1.-sh*vec3(.235,.176,.112)/9.);
 #endif
 if(drive>.0){
 float t=smoothstep(5.,34.,dist);
 c*=mix(vec3(1.),vec3(1.05,.91,.95),evening);c=mix(c,mix(vec3(.77,.90,1.),vec3(1.,.72,.62),evening),t*.91);
 c*=1.-fog*vec3(.31,.275,.22)*(1.-smoothstep(0.,1.3,dist));
 }
 gl_FragColor=vec4(c,1.);
 }`;
 function shader(k,s){let a=gl.createShader(k);gl.shaderSource(a,s);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));return a}
 let prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,tablet?'#define LIGHT\n'+fs:fs));gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);
 let U={};for(let s of ['eye','rt','up','fw','proj','drive','depthPass','grid','fog','shadowZ','evening'])U[s]=gl.getUniformLocation(prog,s);
 let p=gl.getAttribLocation(prog,'pos'),c=gl.getAttribLocation(prog,'col');gl.enableVertexAttribArray(p);gl.enableVertexAttribArray(c);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 // On tablets skip the offscreen shadow pass and the associated depth and color textures.
 let buffer,sz,tex;
 if(!tablet){
 buffer=gl.createFramebuffer();sz=min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
 tex=gl.createTexture();const rb=gl.createRenderbuffer();
 if(!buffer||!tex||!rb)throw Error('Shadow buffer unavailable');
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,sz,sz,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(let k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
 gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
 gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,sz,sz);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete framebuffer');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 }
 function paint(m){
 if(!m)return;
 if(!m.buf){m.buf=gl.createBuffer();if(!m.buf)throw Error("Geometry buffer unavailable");gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);gl.bufferData(gl.ARRAY_BUFFER,m.arr,gl.STATIC_DRAW)}
 else gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);
 gl.vertexAttribPointer(p,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(c,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,m.arr.length/6)
 }
 drop=m=>{if(m&&m.buf){gl.deleteBuffer(m.buf);delete m.buf}};
 let shadowContent=null,uploaded=null;
 render=(fixed,dynamic,view,grid=0,fog=0)=>{
 let {at,right,up,fwd,zoom,shift}=view,persp=zoom<0;
 if(buffer&&fixed!==shadowContent&&W>224){
 gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);gl.viewport(0,0,sz,sz);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform1f(U.shadowZ,fixed.mid);gl.uniform1f(U.depthPass,1);fixed.forEach(paint);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,tex);shadowContent=fixed;
 }
 gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(U.depthPass,0);
 gl.uniform3fv(U.eye,at);gl.uniform3fv(U.rt,right);gl.uniform3fv(U.up,up);gl.uniform3fv(U.fw,fwd);
 gl.uniform4f(U.proj,2*abs(zoom)/W,2*abs(zoom)/H,+persp,shift);gl.uniform1f(U.drive,+persp);gl.uniform1f(U.evening,grid);gl.uniform1f(U.fog,fog);
 fixed.forEach(paint);dynamic.forEach(paint);
 // Validate new uploads, not every animation frame.
 if(uploaded!==fixed){
 if(gl.isContextLost()||!gl.drawingBufferWidth||!gl.drawingBufferHeight||gl.getError()!==gl.NO_ERROR)throw Error('WebGL draw failed');
 uploaded=fixed
 }
 }
}
