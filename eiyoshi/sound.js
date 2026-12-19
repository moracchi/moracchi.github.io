// A slow, original music-box loop. No network requests, no sound before a tap.
const radio = (() => {
  let ctx, master, timer, on = false, nighttime = false, beat = 0, version = 0;
  const air = [
    [64,67,71,74, null,71, null,67], [69,null,64,62, null,59,62,null],
    [60,64,67,null,69,null,71,67], [64,null,null,null,62,null,null,null],
    [67,null,69,71,74,null,76,null], [72,null,71,67,69,null,64,null],
    [62,64,67,69,null,62,null,59], [60,null,64,null,null,null,null,null]
  ];
  const bass = [[48,55],[45,52],[41,48],[43,50],[40,47],[45,52],[43,50],[48,55]];
  function note(midi, length = 1.7, level = .07, wait = 0, bright = false) {
    if (!on || !master || document.hidden) return;
    const at = ctx.currentTime + wait;
    const f = 440*Math.pow(2,(midi-69)/12);
    for(const [ratio, volume, decay] of [[1,level,length],[2.003,level*(bright?.28:.135),length*.54],[3,level*.055,length*.29]]){
      const osc=ctx.createOscillator(), gain=ctx.createGain();
      osc.frequency.value = f*ratio;
      gain.gain.setValueAtTime(0,at);
      gain.gain.linearRampToValueAtTime(volume,at+(bright?.009:.04));
      gain.gain.exponentialRampToValueAtTime(.0001,at+decay);
      osc.connect(gain);gain.connect(master);osc.start(at);osc.stop(at+decay+.06);
    }
  }
  function play(){
    clearTimeout(timer);
    if(!on || document.hidden)return;
    let bar=Math.floor(beat/8)%air.length, slot=beat%8, n=air[bar][slot];
    if(slot===0||slot===4)note(bass[bar][slot/4],3.3,.046);
    if(n)note(n,2.35,nighttime?.036:.047);
    beat=(beat+1)%64;
    timer=setTimeout(play,nighttime?740:583);
  }
  function fx(which){
    if(!on)return;
    const tunes={spark:[79,83,86],heart:[74,78,81,86],toast:[84,91],rice:[65,72],snack:[62,67],talk:[76],sun:[67,71,74],moon:[76,71,67],tap:[72]};
    (tunes[which]||[]).forEach((n,i)=>note(n,.85,.068,.125*i,true));
  }
  async function sync(){
    const request=++version;
    clearTimeout(timer);
    if(!on||document.hidden){
      // Suspended oscillators would otherwise all wake on the next tap.
      master?.disconnect();
      master=null;
      await ctx.suspend().catch(()=>{});
    }else{
      try{
        await ctx.resume();
        if(request===version&&on&&!document.hidden){
          if(!master){
            master=ctx.createGain();master.gain.value=.72;master.connect(ctx.destination);
          }
          play();
        }
      }catch(error){
        if(request===version){on=false;throw error}
      }
    }
    return on;
  }
  async function toggle(){
    if(!ctx){
      const Engine=window.AudioContext||window.webkitAudioContext;
      if(!Engine)throw Error('Audio unavailable');
      ctx=new Engine();
    }
    on=!on;
    return sync();
  }
  document.addEventListener('visibilitychange',()=>{
    if(!on)return;
    sync().catch(()=>document.dispatchEvent(new Event('audiointerrupted')));
  });
  return {toggle,fx,night:v=>{nighttime=v;}};
})();
