// Table units are the same as the original model. Y increases towards the player.
'use strict';
const TABLE={
 R:17.5, L:145, pivot:165, py:817, rest:.455, raised:-.53, dt:1/240,
 targets:[[-108,250,59,100],[108,250,59,200],[0,393,59,300],[-169,481,49,400],[169,481,49,500]]
};
class Pinball {
 constructor(event=()=>{}) {
  this.event=event;this.walls=[];
  for(const s of [-1,1]){
   const seg=(x,y,X,Y,r,tag)=>this.walls.push([s*x,y,s*X,Y,r,tag]);
   seg(227,570,227,196,9,'rail');seg(207,220,207,374,6,'pencil');
   let x=227,y=196;
   for(let j=1;j<=9;j++){
    let a=Math.PI*j/28,X=136+91*Math.cos(a),Y=196-91*Math.sin(a);
    seg(x,y,X,Y,8,'rail');x=X;y=Y;
   }
   seg(x,y,x,y,12,'rail');seg(227,570,227,570,13,'rail');
   seg(188,585,206,653,15,'sling');seg(206,653,118,711,15,'below');seg(118,711,188,585,15,'sling');
   seg(289,685,267,718,10);seg(267,718,166,815,11);seg(166,815,100,915,11);
  }
  this.reset();
 }
 reset(){
  this.t=0;this.score=0;this.balls=3;this.charge=0;this.fever=0;this.combo=0;this.longest=0;this.last=-10;
  this.stars=[false,false,false];this.starWait=0;this.stage='ready';this.cd={};this.hits=0;this.saves=0;
  this.flips=[-1,1].map(side=>({side,angle:TABLE.rest,down:false,omega:0}));
  this.serve()
 }
 serve(){
  this.b={x:258,y:658,z:0,vx:0,vy:0,vz:0,spin:0};
  this.guard=0;this.corn=true;this.stall=0;this.lastCheck=this.t;this.ref=[0,700];this.combo=0;this.last=-10;
 }
 start(){this.reset();this.stage='live';this.launch()}
 launch(){
  this.b.x=258;this.b.y=658;this.b.vx=-5-Math.random()*40;this.b.vy=-1340;this.b.vz=132;
  this.guard=10;this.event('launch',this.b.x,this.b.y)
 }
 get hot(){return this.fever>0}
 award(tag,id,x,y,points,charge=true){
  this.combo=this.t-this.last<2.35?this.combo+1:1;this.last=this.t;this.longest=Math.max(this.longest,this.combo);
  const amount=(points+Math.min(10,this.combo-1)*20)*(this.hot?2:1);
  this.score+=amount;this.hits++;
  this.event(tag,x,y,amount,id);
  if(charge&&!this.hot&&++this.charge>=5){
   this.fever=10;this.event('fever',0,590)
  }
 }
 startCool(k,interval){
  if((this.cd[k]||0)>this.t)return false;
  this.cd[k]=this.t+interval;return true
 }
 impact(nx,ny,over,e,boost=0,ux=0,uy=0){
  const b=this.b;
  b.x+=nx*(over+.015);b.y+=ny*(over+.015);
  const v=(b.vx-ux)*nx+(b.vy-uy)*ny;
  if(v>=0)return false;
  const d=Math.max(-v*(1+e),boost-v);
  b.vx+=d*nx;b.vy+=d*ny;return true
 }
 segment(x,y,X,Y,r,tag,f){
  let b=this.b,dx=X-x,dy=Y-y;
  if(b.y<Math.min(y,Y)-42||b.y>Math.max(y,Y)+42||b.x<Math.min(x,X)-42||b.x>Math.max(x,X)+42)return;
  const u=Math.max(0,Math.min(1,((b.x-x)*dx+(b.y-y)*dy)/(dx*dx+dy*dy||1)));
  const ax=b.x-(x+dx*u),ay=b.y-(y+dy*u),d2=ax*ax+ay*ay;
  const rr=TABLE.R+(f?21-u*7:r);
  if(d2>=rr*rr)return;
  const d=Math.sqrt(d2)||.001,nx=ax/d,ny=ay/d;
  if(f){
   let v=f.omega*TABLE.L*u,theta=f.angle;
   let active=f.omega<0&&ny<-.03&&u>.025;
   if(this.impact(nx,ny,rr-d,active?.55:.38,0,f.side*v*Math.sin(theta),v*Math.cos(theta))&&active&&this.startCool('flip'+f.side,.075)){
    // A broad sweet spot redirects the ball from the tip as well as the root.
    let speed=1060+u*215;
    b.vx=-f.side*speed*(.4-u*.4)+nx*speed*.36+b.vx*.09;
    b.vy=-Math.max(970,speed-Math.abs(b.vx)*.26);
    b.vz=156+u*54;this.event('flipHit',b.x,b.y);
   }
   return
  }
  const speed=Math.abs(nx*b.vx+ny*b.vy);
  const kick=tag==='sling'&&speed>80&&this.startCool('kick'+Math.sign(x),.12);
  if(this.impact(nx,ny,rr-d,tag==='below'?.26:.79,kick?670:0)){
   if(tag==='below'){b.vx=-Math.sign(x)*Math.max(225,Math.abs(b.vx)*.65);b.vy=Math.max(40,b.vy*.6)}
   if(kick)this.award('kick',Math.sign(x),b.x,b.y,70,false);
   else if(tag==='pencil'&&this.startCool('color'+Math.sign(x),.43))this.award('pencil',Math.sign(x),b.x,b.y,150);
   else if(speed>330&&this.startCool('tick',.1))this.event('tick',b.x,b.y);
  }
 }
 step(dt=TABLE.dt){
  if(this.stage==='ready'||this.stage==='end')return;
  this.t+=dt;
  for(const f of this.flips){
   let a=f.angle;
   f.angle=f.down||f.minUp>0?Math.max(TABLE.raised,a-14*dt):Math.min(TABLE.rest,a+9*dt);
   f.omega=(f.angle-a)/dt
  }
  if(this.stage==='next'){
   if(this.t>=this.next){this.serve();this.stage='live';this.launch()}return
  }
  if(this.hot){this.fever=Math.max(0,this.fever-dt);if(!this.hot)this.charge=0}
  if(this.t-this.last>2.35)this.combo=0;
  this.guard=Math.max(0,this.guard-dt);
  const b=this.b,R=TABLE.R;
  b.vy+=910*dt;b.vx*=1-.095*dt;b.vy*=1-.075*dt;
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  b.vz-=1950*dt;b.z+=b.vz*dt;
  if(b.z<0){b.z=0;b.vz=b.vz< -145?-b.vz*.27:0}
  b.spin+=(b.vx*.7+b.vy*.3)*dt/R;
  // Round the top of the expressway and bound the outer return lanes.
  if(b.y<196&&Math.abs(b.x)>136){
   const dx=b.x-136*Math.sign(b.x),dy=b.y-196,d=Math.hypot(dx,dy);
   if(d>149-R)this.impact(-dx/d,-dy/d,d-(149-R),.82)
  }else if(b.y<47+R)this.impact(0,1,47+R-b.y,.83);
  if(Math.abs(b.x)>285-R)this.impact(-Math.sign(b.x),0,Math.abs(b.x)-285+R,.78);
  for(let i=0;i<5;i++){
   let [x,y,r,p]=TABLE.targets[i],dx=b.x-x,dy=b.y-y,d2=dx*dx+dy*dy;
   if(d2>=(r+R)**2)continue;
   let d=Math.sqrt(d2)||.01,nx=dx/d,ny=dy/d;
   let fresh=(this.cd['num'+i]||0)<this.t;
   if(this.impact(nx,ny,r+R-d,.9,fresh?710:350)&&fresh){
    this.cd['num'+i]=this.t+.155;b.vz=162;
    let wobble=(Math.random()-.5)*214;b.vx-=ny*wobble;b.vy+=nx*wobble;
    this.award('pop',i,x,y,p);
    if(i===3&&this.corn){this.guard=Math.max(this.guard,5);this.corn=false;this.event('soup',x,y)}
   }
  }
  for(const wall of this.walls)this.segment(...wall);
  if(b.y>664)for(const f of this.flips){
   const s=f.side;
   this.segment(s*TABLE.pivot,TABLE.py,s*(TABLE.pivot-Math.cos(f.angle)*TABLE.L),TABLE.py+Math.sin(f.angle)*TABLE.L,0,'flipper',f)
  }
  if(b.y<146&&this.t>this.starWait){
   for(let i=0;i<3;i++){
    if(this.stars[i]||Math.hypot(b.x-(i-1)*118,b.y-104)>40)continue;
    this.stars[i]=true;this.award('star',i,(i-1)*118,104,350);
    if(this.stars.every(Boolean)){
     this.starWait=this.t+2.3;this.stars.fill(false);this.award('train',0,0,103,1500,false)
    }
   }
  }
  if(Math.abs(b.x)>240&&b.y<543&&b.y>182&&b.vy<0&&this.startCool('road',1.05)){
   b.vy=-Math.max(1140,Math.abs(b.vy));this.award('road',0,b.x,b.y,250)
  }
  const speed=Math.hypot(b.vx,b.vy);
  if(speed>1410){b.vx*=1410/speed;b.vy*=1410/speed}
  if(b.y>892&&this.guard>0&&b.vy>0){
   b.y=890;b.vy=-1260;b.vx=(Math.random()<.5?-1:1)*(200+Math.random()*180);
   b.vz=215;this.saves++;this.event('save',b.x,b.y)
  }
  if(b.y>935){
   this.balls--;this.combo=0;this.fever=0;this.charge=0;this.guard=0;
   if(this.balls===0){this.stage='end';this.event('end')}
   else{this.stage='next';this.next=this.t+1.22;this.event('next')}
   return
  }
  if(this.t-this.lastCheck>.5){
   let [x,y]=this.ref;
   this.stall=Math.hypot(x-b.x,y-b.y)<26?this.stall+.5:0;
   this.ref=[b.x,b.y];this.lastCheck=this.t;
   if(this.stall>=1.5&&b.y<892){
    this.stall=0;b.vx=-Math.sign(b.x||1)*(185+Math.random()*130);b.vy=-1020;b.vz=180;
    this.event('rescue',b.x,b.y)
   }
  }
 }
}
if(typeof module!=='undefined')module.exports={Pinball,TABLE};
