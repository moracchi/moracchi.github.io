'use strict';
const sound = (() => {
 let ctx,master,music,effects,noise,track,foley,source,ref,goal=-1,stamp=0,lastCheck=0;
 let settings={bgm:74,se:82,mute:false};
 try{Object.assign(settings,JSON.parse(localStorage.getItem('wani.audio1')||'{}'))}catch(e){}
 // Fetch once before the first gesture. Decoding waits for an unlocked AudioContext.
 const load=url=>fetch(url).then(r=>r.arrayBuffer()).catch(()=>null);
 const song=load("splash.mp3"), fx=load("foley.mp3");
 function init(){
  if(!ctx)try{
   ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
   master=ctx.createDynamicsCompressor();
   master.threshold.value=-12;master.ratio.value=4;master.knee.value=9;master.attack.value=.004;master.release.value=.16;
   master.connect(ctx.destination);
   music=ctx.createGain();effects=ctx.createGain();music.connect(master);effects.connect(master);
   volume();
   noise=ctx.createBuffer(1,ctx.sampleRate*.17,ctx.sampleRate);
   let n=noise.getChannelData(0);for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1;
   song.then(b=>{if(b)ctx.decodeAudioData(b,v=>{track=v;if(goal>=0)play(goal+(performance.now()-stamp)/1000)},()=>{})});
   fx.then(b=>{if(b)ctx.decodeAudioData(b,v=>foley=v,()=>{})});
   const silence=ctx.createBufferSource();silence.buffer=ctx.createBuffer(1,1,ctx.sampleRate);silence.connect(ctx.destination);silence.start(0);
  }catch(e){return}
  if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});
 }
 function volume(){
  if(ctx&&effects&&music){
   let t=ctx.currentTime;
   music.gain.setTargetAtTime(settings.mute?0:settings.bgm*.008,t,.015);
   effects.gain.setTargetAtTime(settings.mute?0:settings.se*.0088,t,.01);
  }
  try{localStorage.setItem('wani.audio1',JSON.stringify(settings))}catch(e){}
 }
 function stop(){
  goal=-1;
  if(source){
   let s=source,t=ctx.currentTime;source=null;
   s.vol.gain.cancelScheduledValues(t);s.vol.gain.setTargetAtTime(0,t,.009);try{s.stop(t+.06)}catch(e){}
  }
 }
 function play(offset=0){
  stop();if(!ctx)return;
  goal=offset;stamp=performance.now();
  if(!track||offset>=track.duration)return;
  source=ctx.createBufferSource();source.buffer=track;
  source.vol=ctx.createGain();source.vol.gain.setValueAtTime(0,ctx.currentTime);
  source.vol.gain.linearRampToValueAtTime(1,ctx.currentTime+.038);
  source.connect(source.vol);source.vol.connect(music);
  ref=ctx.currentTime-offset;lastCheck=offset;source.start(0,offset);
 }
 function sync(elapsed){
  if(!ctx||!track||elapsed-lastCheck<1)return;
  lastCheck=elapsed;
  if(source&&Math.abs(ctx.currentTime-ref-elapsed)>.24)play(elapsed);
 }
 function route(s,amp,x,t,d,decay){
  const g=ctx.createGain();s.connect(g);g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(amp,t+.004);
  if(decay)g.gain.exponentialRampToValueAtTime(.0001,t+d);
  else {g.gain.setValueAtTime(amp,t+Math.max(.01,d-.032));g.gain.linearRampToValueAtTime(0,t+d)}
  if(x&&ctx.createStereoPanner){let p=ctx.createStereoPanner();p.pan.value=Math.min(1,Math.max(-1,x));g.connect(p);p.connect(effects)}
  else g.connect(effects);
 }
 function chirp(type,a,b,d,amp,x=0,delay=0){
  if(!ctx||settings.mute||!effects)return;
  const t=ctx.currentTime+delay,s=ctx.createOscillator();
  s.type=type;s.frequency.setValueAtTime(a,t);s.frequency.exponentialRampToValueAtTime(b,t+d*.72);
  route(s,amp,x,t,d,true);s.start(t);s.stop(t+d+.01);
 }
 function knock(x,rate,amp){
  if(!ctx||!noise||settings.mute)return;
  const t=ctx.currentTime,s=ctx.createBufferSource(),f=ctx.createBiquadFilter();
  s.buffer=noise;f.type='bandpass';f.frequency.value=1150*rate;f.Q.value=1.1;s.connect(f);
  route(f,amp,x,t,.082,true);s.start(t);
 }
 function sample(index,rate=1,amp=1,x=0){
  if(!foley||settings.mute)return;
  let s=ctx.createBufferSource(),t=ctx.currentTime;
  const start=[0,2.487,4.98][index],len=[.34,.36,1.27][index];
  s.buffer=foley;s.playbackRate.value=rate;route(s,amp,x,t,len/rate,false);s.start(t,start,len);
 }
 function cue(id,x=0,combo=0){
  if(!ctx||!effects||settings.mute)return;
  switch(id){
   case 'show':
    if(foley)sample(0,.78+Math.random()*.39,.28,x);
    else chirp('sine',320,610,.15,.11,x);break;
   case 'tap':
    chirp('sine',600,1030,.11,.31);sample(0,1.7,.21);break;
   case 'miss':sample(1,.65,.61,x);chirp('sine',177,73,.16,.21,x);break;
   case 'bonk':case 'gold':case 'crack':{
    const rate=1+.043*Math.min(10,combo%11);
    sample(1,rate,.9,x);knock(x,rate,.58);
    chirp('sine',245*rate,66,.165,.66,x);chirp('triangle',509*rate,156,.101,.29,x);
    chirp('sine',852*rate,1300*rate,.133,.155,x,.032);
    if(id==='crack'){chirp('triangle',1230,650,.21,.31,x,.015);chirp('sine',1980,1690,.18,.13,x,.03)}
    if(id==='gold'||(combo&&combo%5===0)){
     sample(2,1.5,.66,x);
     for(let i=0;i<6;i++) chirp('sine',985+180*i,1200+210*i,.2,.12,x,.015+.035*i);
    }break;
   }
   case 'dive':sample(2,1.43,.24,x);break;
   case 'count':chirp('triangle',521,475,.25,.46);knock(0,.7,.33);break;
   case 'go':sample(2,1.04,.94);chirp('sine',820,1580,.34,.34);break;
   case 'sprint':sample(2,.88,1);chirp('sine',340,2180,.65,.22);chirp('triangle',415,2800,.6,.14,0,.12);break;
   case 'tick':chirp('sine',1120,997,.11,.195);knock(0,1.8,.33);break;
   case 'finish':sample(2,.88,1.08);chirp('triangle',710,122,.38,.26);break;
  }
 }
 return {init,settings,volume,play,stop,sync,cue};
})();
