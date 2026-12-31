// Dedicated VOICEVOX voice playback engine for "Eiyoshi" (VOICEVOX: Mochiko-san).
const voice = (() => {
  let manifest = null;
  let loadPromise = null;
  const rawCache = new Map();
  const decodedCache = new Map();
  const inflight = new Map();
  let active = null; // { source, gain, htmlAudio, token, endAt }
  let playToken = 0;
  let listeners = [];
  let speaking = false;
  let currentEndClock = 0;

  const MAX_CACHE = 96;

  function trimCache(map) {
    while (map.size > MAX_CACHE) {
      const firstKey = map.keys().next().value;
      map.delete(firstKey);
    }
  }

  function emit(isSpeaking, meta = null) {
    speaking = isSpeaking;
    for (const fn of listeners) {
      try { fn(isSpeaking, meta); } catch {}
    }
  }

  function onState(fn) {
    listeners.push(fn);
  }

  function loadManifest() {
    if (loadPromise) return loadPromise;
    loadPromise = fetch('./voices/manifest.json')
      .then(r => {
        if (!r.ok) throw new Error('manifest load failed');
        return r.json();
      })
      .then(data => {
        manifest = data;
        // Pre-fetch common starter clips quietly so the very first tap has zero lag
        const warmIds = [
          'new_audio_0', 'new_audio_1', 'new_audio_2',
          'hello_0_1', 'hello_1_1', 'hello_2_1', 'hello_3_2', 'hello_4_1',
          'chat_n1', 'chat_n2', 'food_itadaki', 'food_suki', 'food_paku',
          'drink_kanpai', 'drink_otsu1', 'heart_0_a', 'heart_1_a', 'heart_2_a',
          'heart_3_a', 'heart_4_a', 'walk_yoisho1', 'time_night', 'time_day'
        ];
        setTimeout(() => warmIds.forEach(id => prefetchId(id)), 250);
        return data;
      })
      .catch(() => null);
    return loadPromise;
  }

  function resolveId(text, hint) {
    if (!manifest) return null;
    if (hint && manifest.files[hint]) return hint;
    if (hint && text) {
      const ctxId = manifest.byContext[hint + '::' + text];
      if (ctxId) return ctxId;
    }
    if (text && manifest.byText[text]) return manifest.byText[text];
    return null;
  }

  function info(text, hint) {
    const id = resolveId(text, hint);
    if (!id || !manifest) return null;
    return { id, ...manifest.files[id] };
  }

  function durationMs(text, hint) {
    const meta = info(text, hint);
    return meta ? Math.round(meta.dur * 1000) : 0;
  }

  async function fetchRaw(id) {
    if (!manifest || !manifest.files[id]) return null;
    if (rawCache.has(id)) return rawCache.get(id);
    if (inflight.has(id)) return inflight.get(id);
    const url = './' + manifest.files[id].file;
    const p = fetch(url)
      .then(r => {
        if (!r.ok) throw new Error('voice fetch failed: ' + id);
        return r.arrayBuffer();
      })
      .then(buf => {
        rawCache.set(id, buf);
        trimCache(rawCache);
        inflight.delete(id);
        return buf;
      })
      .catch(() => {
        inflight.delete(id);
        return null;
      });
    inflight.set(id, p);
    return p;
  }

  function prefetchId(id) {
    if (!manifest || !manifest.files[id]) return;
    fetchRaw(id);
  }

  function prefetch(text, hint) {
    const id = resolveId(text, hint);
    if (id) prefetchId(id);
  }

  async function decodeForCtx(id, ctx) {
    const cached = decodedCache.get(id);
    if (cached && cached.ctx === ctx) return cached.buffer;
    const raw = await fetchRaw(id);
    if (!raw) return null;
    // slice(0) because decodeAudioData detaches the ArrayBuffer
    const buffer = await ctx.decodeAudioData(raw.slice(0));
    decodedCache.set(id, { ctx, buffer });
    trimCache(decodedCache);
    return buffer;
  }

  function stop(fadeSec = 0.065) {
    playToken++;
    currentEndClock = 0;
    const cur = active;
    active = null;
    if (cur) {
      if (cur.source && cur.gain && cur.ctx) {
        try {
          const now = cur.ctx.currentTime;
          cur.gain.gain.cancelScheduledValues(now);
          cur.gain.gain.setValueAtTime(cur.gain.gain.value, now);
          cur.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
          cur.source.onended = null;
          cur.source.stop(now + fadeSec + 0.02);
        } catch {}
      }
      if (cur.htmlAudio) {
        try {
          cur.htmlAudio.onended = null;
          cur.htmlAudio.pause();
        } catch {}
      }
    }
    if (speaking) {
      radio.duck(false);
      emit(false, null);
    }
  }

  async function playById(id, meta) {
    if (!radio.isOn() || document.hidden) return false;
    const vols = radio.getVolumes();
    if (vols.voice <= 0.005) return false;

    const token = ++playToken;
    // Fade out any previous voice smoothly without resetting playToken
    if (active) {
      const prev = active;
      active = null;
      if (prev.source && prev.gain && prev.ctx) {
        try {
          const now = prev.ctx.currentTime;
          prev.gain.gain.cancelScheduledValues(now);
          prev.gain.gain.setValueAtTime(prev.gain.gain.value, now);
          prev.gain.gain.linearRampToValueAtTime(0.0001, now + 0.06);
          prev.source.onended = null;
          prev.source.stop(now + 0.08);
        } catch {}
      }
      if (prev.htmlAudio) {
        try { prev.htmlAudio.onended = null; prev.htmlAudio.pause(); } catch {}
      }
    }

    const ctx = radio.context();
    const bus = radio.voiceBus();
    if (ctx && bus) {
      try {
        if (ctx.state === 'suspended') await ctx.resume();
        const buffer = await decodeForCtx(id, ctx);
        if (!buffer || token !== playToken || !radio.isOn() || document.hidden) return false;

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(1.0, now + 0.012);
        source.connect(gain);
        gain.connect(bus);

        currentEndClock = performance.now() + buffer.duration * 1000;
        const handle = { source, gain, ctx, token };
        active = handle;
        radio.duck(true);
        emit(true, meta);

        source.onended = () => {
          if (active === handle) {
            active = null;
            currentEndClock = 0;
            radio.duck(false);
            emit(false, null);
          }
        };
        source.start(now);
        return true;
      } catch {
        // Fallback to HTMLAudioElement below
      }
    }

    if (token !== playToken || !radio.isOn() || document.hidden) return false;
    try {
      const audio = new Audio('./' + meta.file);
      audio.volume = Math.min(1, Math.max(0, vols.voice));
      const handle = { htmlAudio: audio, token };
      active = handle;
      currentEndClock = performance.now() + (meta.dur || 1.5) * 1000;
      radio.duck(true);
      emit(true, meta);
      audio.onended = audio.onerror = () => {
        if (active === handle) {
          active = null;
          currentEndClock = 0;
          radio.duck(false);
          emit(false, null);
        }
      };
      await audio.play();
      return true;
    } catch {
      if (active?.token === token) {
        active = null;
        currentEndClock = 0;
        radio.duck(false);
        emit(false, null);
      }
      return false;
    }
  }

  async function speak(text, hint) {
    if (!radio.isOn() || document.hidden) return false;
    const preMeta = info(text, hint);
    if (preMeta) {
      currentEndClock = performance.now() + (preMeta.dur || 1.2) * 1000 + 80;
    }
    if (!manifest) await loadManifest();
    const meta = preMeta || info(text, hint);
    if (!meta) {
      currentEndClock = 0;
      return false;
    }
    return playById(meta.id, meta);
  }

  async function preview(id) {
    if (!manifest) await loadManifest();
    if (!manifest || !manifest.files[id]) return false;
    if (!radio.isOn()) {
      try { await radio.enable(); } catch { return false; }
    }
    return playById(id, { id, ...manifest.files[id] });
  }

  function remainingMs() {
    if (!active || !currentEndClock) return 0;
    return Math.max(0, currentEndClock - performance.now());
  }

  loadManifest();
  window.voice = {
    load: loadManifest,
    resolveId,
    info,
    durationMs,
    prefetch,
    prefetchId,
    speak,
    preview,
    stop,
    onState,
    isSpeaking: () => speaking,
    remainingMs,
    credit: () => manifest?.credit || 'VOICEVOX:もち子(cv 明日葉よもぎ)',
  };
  return window.voice;
})();
