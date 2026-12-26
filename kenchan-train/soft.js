"use strict";
// Z-buffered fallback for browsers that have disabled GPU acceleration.
// Uses the same triangle meshes, projections and light-space depth as WebGL.
function initSoft(){
 let ctx=canvas.getContext('2d',{alpha:false}),scratch=document.createElement('canvas'),sc=scratch.getContext('2d',{alpha:false});
 let w,h,buf,depth,bitmap,pixels,prev,shadow=new Float32Array(1280*1280),shadowing=false;
 let eye,R,U,F,zoom,offset,per,viewGrid,shadeTunnel;
 let px=new Float32Array(7),py=new Float32Array(7),pz=new Float32Array(7),pr=new Float32Array(7),pg=new Float32Array(7),pb=new Float32Array(7);
 function raster(a,b,c){
 let x0=px[a],x1=px[b],x2=px[c],y0=py[a],y1=py[b],y2=py[c],z0=pz[a],z1=pz[b],z2=pz[c];
 let top=max(0,Math.ceil(min(y0,y1,y2))),bottom=min(h-1,floor(max(y0,y1,y2)));
 if(bottom<top||max(x0,x1,x2)<0||min(x0,x1,x2)>=w)return;
 let xa=x1-x0,xb=x2-x0,ya=y1-y0,yb=y2-y0,det=xa*yb-xb*ya;
 if(abs(det)<.001)return;
 let dx=yb/det,dy=-xb/det,ex=-ya/det,ey=xa/det;
 let dl=dx*(z1-z0)+ex*(z2-z0),dh=dy*(z1-z0)+ey*(z2-z0);
 let red=pr[a],green=pg[a],blue=pb[a],lr=pr[b]-red,hr=pr[c]-red,lg=pg[b]-green,hg=pg[c]-green,lb=pb[b]-blue,hb=pb[c]-blue;
 for(let y=top;y<=bottom;y++){
 let low=w,high=-1;
 if(y>=min(y0,y1)&&y<=max(y0,y1)&&y0!==y1){let x=x0+xa*(y-y0)/ya;low=min(low,x);high=max(high,x)}
 if(y>=min(y0,y2)&&y<=max(y0,y2)&&y0!==y2){let x=x0+xb*(y-y0)/yb;low=min(low,x);high=max(high,x)}
 if(y>=min(y1,y2)&&y<=max(y1,y2)&&y1!==y2){let x=x1+(x2-x1)*(y-y1)/(y2-y1);low=min(low,x);high=max(high,x)}
 low=max(0,Math.ceil(low-.0001));high=min(w-1,floor(high+.0001));
 let id=y*w+low,d=z0+dl*(low-x0)+dh*(y-y0),l=dx*(low-x0)+dy*(y-y0),u=ex*(low-x0)+ey*(y-y0);
 for(let x=low;x<=high;x++,id++,d+=dl,l+=dx,u+=ex){
 if(d<depth[id])continue;
 depth[id]=d;if(shadowing)continue;
 let r=red+l*lr+u*hr,g=green+l*lg+u*hg,b=blue+l*lb+u*hb;
 if(per){
 let dist=1/d,f=clamp((dist-2.5)/21.5);f=f*f*(3-2*f)*.93;
 let amt=shadeTunnel*(1-clamp(dist/1.3));
 r=(r+(214-r)*f)*(1-amt*.31);g=(g+(241-g)*f)*(1-amt*.275);b=(b+(255-b)*f)*(1-amt*.22)
 }
 buf[id]=0xff000000|((min(255,b)|0)<<16)|((min(255,g)|0)<<8)|(min(255,r)|0)
 }
 }
 }
 function drawMesh(m){
 if(!m)return;
 let ar=m.arr;
 for(let i=0;i<ar.length;i+=18){
 let front=0;
 for(let k=0,j=i;k<3;k++,j+=6){
 let x=ar[j]-eye[0],y=ar[j+1]-eye[1],z=ar[j+2]-eye[2];
 let dist=F[0]*x+F[1]*y+F[2]*z;
 px[k]=(R[0]*x+R[1]*y+R[2]*z)*zoom;
 py[k]=-(U[0]*x+U[1]*y+U[2]*z)*zoom;
 pz[k]=-dist;
 if(dist>=.019)front++;
 pr[k]=ar[j+3]*255;pg[k]=ar[j+4]*255;pb[k]=ar[j+5]*255
 }
 if(per){
 if(!front)continue;
 if(front<3){
 let n=3;
 for(let k=0;k<3;k++){
 let j=(k+1)%3;
 if(pz[k]<=-.019){px[n]=px[k];py[n]=py[k];pz[n]=pz[k];pr[n]=pr[k];pg[n]=pg[k];pb[n]=pb[k];n++}
 if((pz[k]<=-.019)!==(pz[j]<=-.019)){
 let f=(-.019-pz[k])/(pz[j]-pz[k]);
 px[n]=mix(px[k],px[j],f);py[n]=mix(py[k],py[j],f);pz[n]=-.019;pr[n]=pr[k];pg[n]=pg[k];pb[n]=pb[k];n++
 }
 }
 for(let k=3;k<n;k++){pz[k]=-1/pz[k];px[k]=px[k]*pz[k]+w/2;py[k]=py[k]*pz[k]+offset}
 raster(3,4,5);if(n===7)raster(3,5,6);continue
 }
 for(let k=0;k<3;k++){pz[k]=-1/pz[k];px[k]*=pz[k];py[k]*=pz[k]}
 }
 for(let k=0;k<3;k++){px[k]+=w/2;py[k]+=offset}
 raster(0,1,2)
 }
 }
 function post(){
 for(let y=0;y<h;y++){
 let b=(offset-y)/zoom;
 for(let x=0,id=y*w;x<w;x++,id++){
 let d=depth[id];if(d===-Infinity)continue;
 let a=(x-w/2)/zoom;
 if(per)d=1/d;
 let wx,wy,wz;
 if(per){
 wx=eye[0]+(a*R[0]+b*U[0]+F[0])*d;wy=eye[1]+(b*U[1]+F[1])*d;wz=eye[2]+(a*R[2]+b*U[2]+F[2])*d
 }else{
 wx=eye[0]+a*R[0]+b*U[0]-F[0]*d;wy=eye[1]+b*U[1]-F[1]*d;wz=eye[2]+a*R[2]+b*U[2]-F[2]*d
 }
 let u=round(640+(wx+.55*wy)*64),v=round(640+(wz-.38*wy)*64);
 let j=id*4;
 if(u>0&&u<1279&&v>0&&v<1279){
 let k=v*1280+u,far=wy+.021;
 let f=((shadow[k]>far)*3+(shadow[k-1]>far)+(shadow[k+1]>far)+(shadow[k-1280]>far)+(shadow[k+1280]>far))/7;
 if(f){pixels[j]*=1-.235*f;pixels[j+1]*=1-.176*f;pixels[j+2]*=1-.112*f}
 }
 if(viewGrid&&abs(wx)<7.5&&abs(wz)<5.5&&wy<.002&&wy>-.16&&(abs(wx-floor(wx)-.5)<.009||abs(wz-floor(wz)-.5)<.009)){
 pixels[j]+=(252-pixels[j])*viewGrid;pixels[j+1]+=(255-pixels[j+1])*viewGrid;pixels[j+2]+=(217-pixels[j+2])*viewGrid
 }
 }
 }
 }
 let mainDepth;
 drop=()=>{};
 render=(fixed,moving,v,grid=0,fog=0)=>{
 per=v.zoom<0;viewGrid=grid;shadeTunnel=fog;
 if(prev!==fixed&&W>224){
 let tmp=per;per=false;prev=fixed;
 shadowing=true;depth=shadow;depth.fill(-Infinity);w=h=1280;offset=640;eye=[0,0,0];R=[1,.55,0];U=[0,.38,-1];F=[0,-1,0];zoom=64;
 fixed.forEach(drawMesh);shadowing=false;per=tmp
 }
 let res=min(canvas.width/W,Math.sqrt((per?280000:2350000)/(W*H)));
 w=round(W*res);h=round(H*res);
 if(!bitmap||bitmap.width!==w||bitmap.height!==h){
 scratch.width=w;scratch.height=h;bitmap=sc.createImageData(w,h);pixels=bitmap.data;buf=new Uint32Array(pixels.buffer);mainDepth=new Float32Array(w*h)
 }
 buf.fill(0xfffdcd65);depth=mainDepth;depth.fill(-Infinity);
 eye=v.at;R=v.right;U=v.up;F=v.fwd;zoom=abs(v.zoom)*res;offset=h*(1-v.shift)/2;
 fixed.forEach(drawMesh);moving.forEach(drawMesh);if(W>224)post();
 sc.putImageData(bitmap,0,0);ctx.drawImage(scratch,0,0,canvas.width,canvas.height)
 }
}
