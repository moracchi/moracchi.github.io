// VOICEVOX（もち子さん）の音声再生。
// セリフの文字列から音声ファイルを引き、Web Audio で鳴らす。
// 使えない環境では <audio> で鳴らす。
window.voice = (() => {
  const MAX_CACHE = 96;
  const MANIFEST_URL = './voices/manifest.json';
  // 最初のひとことが遅れないよう、起動直後に読んでおく声
  const WARM_IDS = [
    'new_audio_0', 'new_audio_1', 'new_audio_2',
    'hello_0_1', 'hello_1_1', 'hello_2_1', 'hello_3_2', 'hello_4_1',
    'chat_n1', 'chat_n2', 'food_itadaki', 'food_suki', 'food_paku',
    'drink_kanpai', 'drink_otsu1', 'heart_0_a', 'heart_1_a', 'heart_2_a',
    'heart_3_a', 'heart_4_a', 'walk_yoisho1', 'time_night', 'time_day'
  ];

  let manifest = null, manifestLoading = null;
  const rawCache = new Map(), decodedCache = new Map(), inflight = new Map();
  const listeners = [];

  let active = null;    // 今鳴っている音 { source, gain, ctx } または { htmlAudio }
  let token = 0;        // 再生の依頼番号。古い依頼は番号が合わず、鳴らずに終わる
  let endAt = 0;        // 声が終わる予定時刻（読み込み待ちの間も入る）。0 = 声なし
  let speaking = false;

  // ---- 音声データの取得 ----
  function remember(map, key, value) {
    map.set(key, value);
    while (map.size > MAX_CACHE) map.delete(map.keys().next().value);
  }

  function loadManifest() {
    manifestLoading ??= fetch(MANIFEST_URL)
      .then(r => {
        if (!r.ok) throw new Error('manifest load failed');
        return r.json();
      })
      .then(data => {
        manifest = data;
        setTimeout(() => WARM_IDS.forEach(fetchRaw), 250);
      })
      // 失敗を覚え込まず、次に話すときにもう一度読む
      .catch(() => { manifestLoading = null; });
    return manifestLoading;
  }

  // hint は音声ID、または同じ文字列を読み分けるための場面名
  function find(text, hint) {
    if (!manifest) return null;
    const { files, byContext, byText } = manifest;
    const id = files[hint] ? hint : byContext[hint + '::' + text] || byText[text];
    return files[id] ? { id, ...files[id] } : null;
  }

  async function fetchRaw(id) {
    const file = manifest?.files[id]?.file;
    if (!file) return null;
    if (rawCache.has(id)) return rawCache.get(id);
    if (!inflight.has(id)) {
      inflight.set(id, fetch('./' + file)
        .then(r => {
          if (!r.ok) throw new Error('voice fetch failed: ' + id);
          return r.arrayBuffer();
        })
        .then(buf => { remember(rawCache, id, buf); return buf; })
        .catch(() => null)
        .finally(() => inflight.delete(id)));
    }
    return inflight.get(id);
  }

  async function decode(id, ctx) {
    const cached = decodedCache.get(id);
    if (cached?.ctx === ctx) return cached.buffer;
    const raw = await fetchRaw(id);
    if (!raw) return null;
    // decodeAudioData は渡したデータを空にするので、写しを渡す
    const buffer = await ctx.decodeAudioData(raw.slice(0));
    remember(decodedCache, id, { ctx, buffer });
    return buffer;
  }

  // ---- 再生の状態 ----
  function setSpeaking(value) {
    if (speaking === value) return;
    speaking = value;
    radio.duck(value);
    for (const fn of listeners) {
      try { fn(value); } catch {}
    }
  }

  // 鳴っている音だけを消す（話している状態は変えない）
  function release(fadeSec) {
    const old = active;
    active = null;
    if (!old) return;
    try {
      if (old.htmlAudio) {
        old.htmlAudio.onended = old.htmlAudio.onerror = null;
        old.htmlAudio.pause();
        return;
      }
      const now = old.ctx.currentTime, level = old.gain.gain;
      level.cancelScheduledValues(now);
      level.setValueAtTime(level.value, now);
      level.linearRampToValueAtTime(0.0001, now + fadeSec);
      old.source.onended = null;
      old.source.stop(now + fadeSec + 0.02);
    } catch {}
  }

  // 声が終わった・鳴らせなかったときは必ずここを通り、BGMと吹き出しを元に戻す
  function finish() {
    active = null;
    endAt = 0;
    setSpeaking(false);
  }

  function stop(fadeSec = 0.065) {
    token++;
    release(fadeSec);
    finish();
  }

  function started(handle, ms) {
    active = handle;
    endAt = performance.now() + ms;
    setSpeaking(true);
  }

  const audible = () => radio.isOn() && !document.hidden && radio.getVolumes().voice > 0.005;

  async function play(meta, request) {
    const current = () => request === token && audible();
    const giveUp = () => {
      if (request === token) finish();
      return false;
    };
    release(0.06);

    const ctx = radio.context(), bus = radio.voiceBus();
    if (ctx && bus) {
      try {
        if (ctx.state !== 'running') await ctx.resume();
        const buffer = await decode(meta.id, ctx);
        if (!buffer || !current()) return giveUp();

        const source = ctx.createBufferSource(), gain = ctx.createGain();
        const now = ctx.currentTime, handle = { source, gain, ctx };
        source.buffer = buffer;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(1, now + 0.012);
        source.connect(gain);
        gain.connect(bus);
        source.onended = () => { if (active === handle) finish(); };
        source.start(now);
        started(handle, buffer.duration * 1000);
        return true;
      } catch {
        // 下の <audio> で鳴らす
      }
    }

    if (!current()) return giveUp();
    const audio = new Audio('./' + meta.file), handle = { htmlAudio: audio };
    audio.volume = radio.getVolumes().voice;
    audio.onended = audio.onerror = () => { if (active === handle) finish(); };
    started(handle, meta.dur * 1000);
    try {
      await audio.play();
      return true;
    } catch {
      return giveUp();
    }
  }

  // ---- 外から使う機能 ----
  async function speak(text, hint) {
    if (!audible()) return false;
    const request = ++token;
    if (!manifest) {
      await loadManifest();
      if (request !== token) return false;
    }
    const meta = find(text, hint);
    if (!meta) {
      stop();
      return false;
    }
    // 読み込みを待つ間も「話し中」と数え、次のセリフが割り込まないようにする
    endAt = performance.now() + meta.dur * 1000 + 80;
    return play(meta, request);
  }

  async function preview(id) {
    if (radio.getVolumes().voice <= 0.005) return false;
    if (!radio.isOn()) {
      try { await radio.enable(); } catch { return false; }
    }
    return speak('', id);
  }

  loadManifest();
  return {
    speak,
    preview,
    stop,
    prefetch: (text, hint) => { const meta = find(text, hint); if (meta) fetchRaw(meta.id); },
    durationMs: (text, hint) => Math.round((find(text, hint)?.dur || 0) * 1000),
    remainingMs: () => Math.max(0, endAt - performance.now()),
    isSpeaking: () => speaking,
    onState: fn => { listeners.push(fn); },
  };
})();
