'use strict';
const AudioBox=(()=>{
 let ctx,master,voice;
 function prime(){
   if(!state.sound)return;
   try{
     if(!ctx){
       ctx=new (window.AudioContext||window.webkitAudioContext)();
       master=ctx.createGain();master.gain.value=.38;master.connect(ctx.destination)
     }
     if(ctx.state==='suspended')ctx.resume().catch(()=>{});
     const opts=window.speechSynthesis?.getVoices().filter(x=>/^ja/i.test(x.lang))||[];
     voice=opts.find(x=>/Kyoko|O-ren|Nanami|Google 日本語/i.test(x.name))||opts[0]
   }catch{}
 }
 function note(hz,dur=.1,delay=0,type='triangle',vol=.3,to){
   if(!state.sound||!ctx)return;
   const osc=ctx.createOscillator(),env=ctx.createGain(),t=ctx.currentTime+delay;
   osc.type=type;osc.frequency.setValueAtTime(hz,t);if(to)osc.frequency.exponentialRampToValueAtTime(to,t+dur);
   env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(vol,t+.006);env.gain.exponentialRampToValueAtTime(.0001,t+dur);
   osc.connect(env);env.connect(master);osc.start(t);osc.stop(t+dur+.02)
 }
 function say(words,rate=1.24,pitch=1.32){
   if(!('speechSynthesis' in window))return;
   try{
     speechSynthesis.cancel();
     if(!words||state.sound!==2)return;
     const u=new SpeechSynthesisUtterance(words);u.lang='ja-JP';if(voice)u.voice=voice;u.rate=rate;u.pitch=pitch;u.volume=.88;
     speechSynthesis.speak(u)
   }catch{}
 }
 function tune(notes,step=.08){
   notes.forEach((v,i)=>{note(v,.18,i*step,'square',.12);note(v/2,.25,i*step,'triangle',.32)})
 }
 function coin(j=0){note(1380+j*20,.08,0,'sine',.28);note(1890+j*18,.2,.04,'sine',.32);note(380,.075,0,'triangle',.2,140)}
 const click=()=>note(610,.11,0,'square',.12,940);
 const pick=arr=>arr[Math.floor(Math.random()*arr.length)];
 return {prime,say,tune,coin,note,click,pick}
})();
