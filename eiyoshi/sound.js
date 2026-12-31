// Music-box loop + FX + voice audio bus with automatic BGM ducking and night tone shaping.
const radio = (() => {
  let ctx, master, bgmBus, fxBus, voiceBus, voiceFilter;
  let timer, on = false, nighttime = false, beat = 0, version = 0, ducked = false;

  const loadNum = (k, def) => {
    try {
      const raw = localStorage.getItem(k);
      if (raw === null || raw === '') return def;
      const v = Number(raw);
      if (Number.isFinite(v) && v >= 0 && v <= 1) return v;
    } catch {}
    return def;
  };
  const saveNum = (k, v) => {
    try { localStorage.setItem(k, String(v)); } catch {}
  };

  let bgmVol = loadNum('eiyo.bgmVol', 0.62);
  let voiceVol = loadNum('eiyo.voiceVol', 1.0);

  const air = [
    [64,67,71,74, null,71, null,67], [69,null,64,62, null,59,62,null],
    [60,64,67,null,69,null,71,67], [64,null,null,null,62,null,null,null],
    [67,null,69,71,74,null,76,null], [72,null,71,67,69,null,64,null],
    [62,64,67,69,null,62,null,59], [60,null,64,null,null,null,null,null]
  ];
  const bass = [[48,55],[45,52],[41,48],[43,50],[40,47],[45,52],[43,50],[48,55]];

  function ensureGraph() {
    if (!ctx) {
      const Engine = window.AudioContext || window.webkitAudioContext;
      if (!Engine) throw Error('Audio unavailable');
      ctx = new Engine();
    }
    if (!master) {
      master = ctx.createGain();
      master.gain.value = 0.92;
      master.connect(ctx.destination);

      bgmBus = ctx.createGain();
      bgmBus.gain.value = bgmTarget();
      bgmBus.connect(master);

      fxBus = ctx.createGain();
      fxBus.gain.value = 0.72;
      fxBus.connect(master);

      voiceFilter = ctx.createBiquadFilter();
      voiceFilter.type = 'lowpass';
      voiceFilter.frequency.value = nighttime ? 7800 : 19500;
      voiceFilter.Q.value = 0.5;

      voiceBus = ctx.createGain();
      voiceBus.gain.value = voiceTarget();
      voiceBus.connect(voiceFilter);
      voiceFilter.connect(master);
    }
  }

  function bgmTarget() {
    const base = 0.72 * bgmVol;
    return ducked ? base * 0.30 : base;
  }

  function voiceTarget() {
    return voiceVol * (nighttime ? 0.88 : 1.0);
  }

  function applyBusTargets(rampSec = 0.12) {
    if (!ctx || !bgmBus || !voiceBus || !voiceFilter) return;
    const now = ctx.currentTime;
    bgmBus.gain.cancelScheduledValues(now);
    bgmBus.gain.setValueAtTime(bgmBus.gain.value, now);
    bgmBus.gain.linearRampToValueAtTime(bgmTarget(), now + rampSec);

    voiceBus.gain.cancelScheduledValues(now);
    voiceBus.gain.setValueAtTime(voiceBus.gain.value, now);
    voiceBus.gain.linearRampToValueAtTime(voiceTarget(), now + 0.15);

    voiceFilter.frequency.cancelScheduledValues(now);
    voiceFilter.frequency.setValueAtTime(voiceFilter.frequency.value, now);
    voiceFilter.frequency.linearRampToValueAtTime(nighttime ? 7800 : 19500, now + 0.4);
  }

  function note(midi, length = 1.7, level = .07, wait = 0, bright = false, bus = bgmBus) {
    if (!on || !bus || !ctx || document.hidden) return;
    const at = ctx.currentTime + wait;
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    for (const [ratio, volume, decay] of [[1, level, length], [2.003, level * (bright ? .28 : .135), length * .54], [3, level * .055, length * .29]]) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = f * ratio;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(volume, at + (bright ? .009 : .04));
      gain.gain.exponentialRampToValueAtTime(.0001, at + decay);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(at);
      osc.stop(at + decay + .06);
    }
  }

  function play() {
    clearTimeout(timer);
    if (!on || document.hidden) return;
    let bar = Math.floor(beat / 8) % air.length, slot = beat % 8, n = air[bar][slot];
    if (bgmVol > 0.005) {
      if (slot === 0 || slot === 4) note(bass[bar][slot / 4], 3.3, .046, 0, false, bgmBus);
      if (n) note(n, 2.35, nighttime ? .036 : .047, 0, false, bgmBus);
    }
    beat = (beat + 1) % 64;
    timer = setTimeout(play, nighttime ? 740 : 583);
  }

  function fx(which) {
    if (!on || !fxBus) return;
    const tunes = {
      spark: [79, 83, 86],
      heart: [74, 78, 81, 86],
      toast: [84, 91],
      rice: [65, 72],
      snack: [62, 67],
      talk: [76],
      sun: [67, 71, 74],
      moon: [76, 71, 67],
      tap: [72],
      rankup: [72, 76, 79, 84, 88],
    };
    const softTalk = which === 'talk' && voiceVol > 0.05;
    const lvl = softTalk ? 0.028 : which === 'rankup' ? 0.062 : 0.058;
    const step = which === 'rankup' ? 0.11 : 0.125;
    (tunes[which] || []).forEach((n, i) => note(n, which === 'rankup' ? 1.2 : .85, lvl, step * i, true, fxBus));
  }

  async function sync() {
    const request = ++version;
    clearTimeout(timer);
    if (!on || document.hidden) {
      if (window.voice) window.voice.stop(0.05);
      if (master) {
        master.disconnect();
        master = bgmBus = fxBus = voiceBus = voiceFilter = null;
      }
      if (ctx) await ctx.suspend().catch(() => {});
    } else {
      try {
        ensureGraph();
        await ctx.resume();
        if (request === version && on && !document.hidden) {
          ensureGraph();
          applyBusTargets(0.08);
          play();
        }
      } catch (error) {
        if (request === version) { on = false; throw error; }
      }
    }
    return on;
  }

  async function setEnabled(next) {
    if (on === next && ctx && ctx.state === 'running') return on;
    on = next;
    return sync();
  }

  async function toggle() {
    return setEnabled(!on);
  }

  function duck(active) {
    if (ducked === active) return;
    ducked = active;
    applyBusTargets(active ? 0.09 : 0.55);
  }

  function setBgmVolume(v) {
    bgmVol = Math.min(1, Math.max(0, Number(v) || 0));
    saveNum('eiyo.bgmVol', bgmVol);
    applyBusTargets(0.08);
  }

  function setVoiceVolume(v) {
    voiceVol = Math.min(1, Math.max(0, Number(v) || 0));
    saveNum('eiyo.voiceVol', voiceVol);
    applyBusTargets(0.08);
  }

  document.addEventListener('visibilitychange', () => {
    if (!on) return;
    sync().catch(() => document.dispatchEvent(new Event('audiointerrupted')));
  });

  return {
    toggle,
    enable: () => setEnabled(true),
    fx,
    duck,
    isOn: () => on,
    isRunning: () => on && ctx?.state === 'running',
    night: v => { nighttime = v; applyBusTargets(0.35); },
    context: () => { if (on) ensureGraph(); return ctx; },
    voiceBus: () => { if (on) ensureGraph(); return voiceBus; },
    setBgmVolume,
    setVoiceVolume,
    getVolumes: () => ({ bgm: bgmVol, voice: voiceVol }),
  };
})();
