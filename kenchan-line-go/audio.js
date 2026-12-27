"use strict";
// Five dry samples, distance-synchronised wheel joints, traction motor and a
// separate stereo tunnel impulse. The graph starts on the first user action.
const fx=(()=>{
 let ac,master,room,send,bus,roll,rollNode,texture,brake,osc=[],pulse,metal,lastBeat=-1,hornTime=-1,crossingGain;
 const buffers={},raw={};
 for(let n of ['train','air','horn','release','bell']){
 raw[n]=fetch('sounds/'+n+'.wav').then(r=>r.arrayBuffer()).catch(()=>null)
 }
 function gain(to,value=0){let g=ac.createGain();g.gain.value=value;g.connect(to);return g}
 function start(){
 if(ac){if(ac.state!=='running')ac.resume().catch(()=>{});return}
 const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
 ac=new Audio();ac.resume().catch(()=>{});
 let limit=ac.createDynamicsCompressor();limit.threshold.value=-13;limit.knee.value=12;limit.ratio.value=5;limit.attack.value=.007;limit.release.value=.2;limit.connect(ac.destination);
 master=gain(limit,muted?0:.68);bus=gain(master,1);send=gain(master,0);
 room=ac.createConvolver();
 let n=floor(ac.sampleRate*1.64),imp=ac.createBuffer(2,n,ac.sampleRate);
 for(let c=0;c<2;c++){
 let data=imp.getChannelData(c);for(let j=0;j<n;j++){
 let t=j/ac.sampleRate;data[j]=t<.022?0:(Math.random()-.5)*Math.exp(-4.2*t);
 }
 for(let s of [.039,.078,.126,.22])data[floor(ac.sampleRate*(s+c*.004))]=10*Math.exp(-6*s)
 }
 room.buffer=imp;bus.connect(room);room.connect(send);
 let noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),data=noise.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 function band(from,hz,q,amp){
 let f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=hz;f.Q.value=q;
 from.connect(f);let g=gain(bus,amp);f.connect(g);return {g,f}
 }
 let src=ac.createBufferSource();src.buffer=noise;src.loop=true;src.start();
 texture=band(src,180,.58,0);brake=band(src,2060,.92,0);metal=band(src,470,3,0);pulse=noise;
 for(let k of [1,2.01,3.97,7.04]){
 let o=ac.createOscillator();o.type=k<3?'triangle':'sine';let g=gain(bus);o.connect(g);o.start();osc.push({o,g,k})
 }
 roll=gain(bus);crossingGain=gain(bus);
 for(let n in raw)raw[n].then(ab=>{
 if(!ab)return;
 ac.decodeAudioData(ab,b=>{
 buffers[n]=b;
 if(n==='bell'){let bell=ac.createBufferSource();bell.buffer=b;bell.loop=true;bell.connect(crossingGain);bell.start()}
 if(n==='train'){rollNode=ac.createBufferSource();rollNode.buffer=b;rollNode.loop=true;rollNode.connect(roll);rollNode.start()}
 },()=>{})
 })
 }
 const ease=(param,val,t=.07)=>param.setTargetAtTime(val,ac.currentTime,t);
 function tone(hz,end,vol,len,at=0,type='sine',to=bus){
 if(!ac||muted)return;
 let o=ac.createOscillator(),t=ac.currentTime+at,g=gain(to);
 o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(g);o.start(t);o.stop(t+len+.01)
 }
 function one(n,vol=1,rate=1){
 if(!ac||muted||!buffers[n])return false;
 let a=ac.createBufferSource();a.buffer=buffers[n];a.playbackRate.value=rate;
 a.connect(gain(bus,vol));a.start();return true
 }
 function click(){if(!one('air',.26,1.04))tone(850,360,.093,.061)}
 function horn(){
 if(!ac||muted||ac.currentTime-hornTime<.38)return;
 hornTime=ac.currentTime;
 if(!one('horn',.79)){
 for(let hz of [311,391,477]){
 let t=ac.currentTime,o=ac.createOscillator(),g=gain(bus);
 o.type='triangle';o.frequency.value=hz;g.gain.setTargetAtTime(.099,t,.022);g.gain.setTargetAtTime(0,t+.74,.065);o.connect(g);o.start();o.stop(t+1.25)
 }
 }
 }
 function hit(t,f,pan,bridge){
 let a=ac.createBufferSource(),filter=ac.createBiquadFilter(),g=gain(bus),p=ac.createStereoPanner?ac.createStereoPanner():null;
 if(p){g.disconnect();g.connect(p);p.pan.value=pan;p.connect(bus)}
 a.buffer=pulse;filter.type='bandpass';filter.frequency.value=(bridge?780:430)+Math.random()*90;filter.Q.value=.88;a.connect(filter);filter.connect(g);
 let time=ac.currentTime+t;
 g.gain.setValueAtTime(.0001,time);g.gain.linearRampToValueAtTime(f*.59,time+.004);g.gain.exponentialRampToValueAtTime(.0001,time+.104);
 a.start(time,Math.random());a.stop(time+.11);tone(bridge?201:128,60,.151*f,.094,t,'triangle');
 if(bridge)tone(520,412,.039*f,.294,t+.01)
 }
 function update(v,k,notch,travel,echo,crossing=0){
 if(!ac||!bus)return;
 let q=v/90,f=sqrt(q),steel=k==='bridge',curve=k==='curve'||k==='bendup';
 ease(send.gain,echo*.85,.067);ease(bus.gain,.92+echo*.16);
 ease(roll.gain,.63*f,.084);
 if(rollNode)ease(rollNode.playbackRate,.44+q*.93,.12);
 ease(texture.g.gain,.128*f);ease(texture.f.frequency,95+v*2.57);
 ease(metal.g.gain,steel?.155*f:0,.088);
 ease(brake.g.gain,(notch<0?.133:curve?.04:0)*f,.11);
 ease(brake.f.frequency,curve&&notch>=0?1580:2650-q*1140);
 for(let {o,g,k} of osc){
 let freq=(49+v*2.31+1.1*sin(travel*1.2))*k;
 ease(o.frequency,freq,.056);
 let level=notch>0?.086:notch<0?.04:.016;
 ease(g.gain,level*min(v*.145,1)/sqrt(k),.099)
 }
 if(!muted&&v>1&&floor(travel/10.7)!==lastBeat){
 lastBeat=floor(travel/10.7);hit(0,.49+f*.45,-.32,steel);hit(min(.23,6.7/v),.34+f*.47,.28,steel)
 }
 ease(crossingGain.gain,crossing*.34,.13)
 }
 function stop(){if(!ac)return;lastBeat=-1;update(0,'',0,0,0)}
 function mute(){start();if(master)ease(master.gain,muted?0:.68,.027)}
 function vent(){one('release',.44,.93)}
 function cue(kind){
 if(!ac||muted)return;
 if(kind==='miss'){tone(260,95,.18,.42,0,'triangle');return}
 if(kind==='quick'){tone(760,1540,.14,.2,.44,'triangle');tone(2000,1480,.067,.27,.57);return}
 if(kind==='warn'){tone(950,750,.09,.17);tone(950,750,.09,.17,.18);return}
 if(kind==='go'){tone(610,920,.15,.31,0,'triangle');one('release',.28,1.15);return}
 if(kind==='win'||kind==='perfect'){
 tone(380,1300,.21,.54,0,'triangle');
 for(let i=0;i<10;i++)tone(1350+Math.random()*1150,1760+Math.random()*1450,.049,.29,.055*i+.08);
 if(kind==='win')for(let t of [.17,.45,.76])hit(t,.82,0,true);return
 }
 tone(830,1420,.14,.204);tone(1750,1540,.07,.26,.103)
 }
 // A missing or partly initialized Web Audio graph must never block the game.
 let disabled=false;
 function safe(fn){
 return (...args)=>{
 if(disabled)return;
 try{return fn(...args)}catch(e){
 disabled=true;
 try{if(ac)ac.close().catch(()=>{})}catch{}
 console.warn('音声を停止して運転を続けます',e)
 }
 }
 }
 const api={start,click,horn,update,stop,mute,vent,cue};
 for(const key of Object.keys(api))api[key]=safe(api[key]);
 return api
})();
