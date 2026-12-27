"use strict";
// Z-buffered fallback for browsers that have disabled GPU acceleration.
// Uses the same triangle meshes and camera as WebGL, without a shadow pass.
function initSoft(){
 const ctx=canvas.getContext('2d',{alpha:true});
 if(!ctx)throw Error('2D canvas unavailable');
 let w,h,buf,depth,bitmap,pixels;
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
 depth[id]=d;
 let r=red+l*lr+u*hr,g=green+l*lg+u*hg,b=blue+l*lb+u*hb;
 if(per){
 let dist=1/d,f=clamp((dist-5)/29);f=f*f*(3-2*f)*.93;
 let amt=shadeTunnel*(1-clamp(dist/1.3));
 r=(r+(197-r+58*viewGrid)*f)*(1-amt*.31);g=(g+(230-g-46*viewGrid)*f)*(1-amt*.275)*(1-.06*viewGrid);b=(b+(255-b-95*viewGrid)*f)*(1-amt*.22)*(1-.05*viewGrid)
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
 drop=()=>{};
 render=(fixed,moving,v,grid=0,fog=0)=>{
 per=v.zoom<0;viewGrid=grid;shadeTunnel=fog;
 w=canvas.width;h=canvas.height;
 let res=w/W;
 if(!bitmap||bitmap.width!==w||bitmap.height!==h){
 bitmap=ctx.createImageData(w,h);pixels=bitmap.data;buf=new Uint32Array(pixels.buffer);depth=new Float32Array(w*h)
 }
 buf.fill(0);depth.fill(-Infinity);
 eye=v.at;R=v.right;U=v.up;F=v.fwd;zoom=abs(v.zoom)*res;offset=h*(1-v.shift)/2;
 fixed.forEach(drawMesh);moving.forEach(drawMesh);
 ctx.putImageData(bitmap,0,0)
 }
}
