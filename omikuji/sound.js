/**
 * まいにちおみくじ — Web Audio API 和楽器＆効果音プロシージャル音響エンジン
 * 外部音声ファイル不要・iPad Safari / モバイル / PC 完全対応
 */

class OmikujiSound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverb = null;
    this.noiseBuf = null;
    this.enabled = true;
  }

  ensureContext() {
    if (!this.enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;

      // 柔らかいコンプレッサーでクリッピング防止
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.005;
      comp.release.value = 0.15;

      this.master.connect(comp);
      comp.connect(this.ctx.destination);

      this.noiseBuf = this._createNoiseBuffer(2.0);
      this.reverb = this._createReverb(1.5, 2.8);
      const revGain = this.ctx.createGain();
      revGain.gain.value = 0.28;
      this.reverb.connect(revGain);
      revGain.connect(this.master);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(val) {
    this.enabled = !!val;
    if (!this.enabled && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  _createNoiseBuffer(seconds) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  _createReverb(duration, decay) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * duration);
    const impulse = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    const conv = this.ctx.createConvolver();
    conv.buffer = impulse;
    return conv;
  }

  _connectOut(node, reverbSend = 0.25) {
    node.connect(this.master);
    if (this.reverb && reverbSend > 0) {
      const g = this.ctx.createGain();
      g.gain.value = reverbSend;
      node.connect(g);
      g.connect(this.reverb);
    }
  }

  /**
   * 上品なUIタップ音（小さな木片／拍子木風）
   */
  playTap(pitch = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(980 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(520 * pitch, now + 0.045);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);

    osc.connect(g);
    this._connectOut(g, 0.15);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /**
   * おみくじ筒を振る音（シャカシャカ・カラカラ：木筒＋竹棒マルチ衝突）
   */
  playShake(intensity = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.min(1.2, Math.max(0.4, intensity));

    // 1. 木筒の共鳴ボディ（シャッという摩擦音）
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1400 + Math.random() * 450, now);
    bp.Q.value = 2.6;

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.22 * vol, now + 0.02);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    src.connect(bp);
    bp.connect(ng);
    this._connectOut(ng, 0.2);
    src.start(now, Math.random() * 0.8, 0.16);

    // 2. 竹棒どうしがぶつかるカラカラ音（複数粒）
    const clicks = 4 + Math.floor(Math.random() * 4);
    for (let i = 0; i < clicks; i++) {
      const t = now + Math.random() * 0.11;
      const baseFreq = 1600 + Math.random() * 1500;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const cg = ctx.createGain();

      o1.type = "triangle";
      o2.type = "sine";
      o1.frequency.setValueAtTime(baseFreq, t);
      o1.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, t + 0.022);
      o2.frequency.setValueAtTime(baseFreq * 1.47, t);

      const amp = (0.045 + Math.random() * 0.055) * vol;
      cg.gain.setValueAtTime(0.0005, t);
      cg.gain.linearRampToValueAtTime(amp, t + 0.002);
      cg.gain.exponentialRampToValueAtTime(0.0005, t + 0.028);

      o1.connect(cg);
      o2.connect(cg);
      this._connectOut(cg, 0.12);
      o1.start(t);
      o2.start(t);
      o1.stop(t + 0.032);
      o2.stop(t + 0.032);
    }

    // 3. 筒の底にコツンと当たる低域の木質音
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = "sine";
    body.frequency.setValueAtTime(220 + Math.random() * 60, now + 0.015);
    body.frequency.exponentialRampToValueAtTime(115, now + 0.07);
    bg.gain.setValueAtTime(0.001, now + 0.015);
    bg.gain.linearRampToValueAtTime(0.14 * vol, now + 0.022);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    body.connect(bg);
    this._connectOut(bg, 0.15);
    body.start(now + 0.015);
    body.stop(now + 0.09);
  }

  /**
   * 竹棒がスッと飛び出す音（スッ・カラン！）
   */
  playStickEject() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 摩擦スライド音
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.exponentialRampToValueAtTime(3200, now + 0.18);
    bp.Q.value = 3.2;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    src.connect(bp);
    bp.connect(g);
    this._connectOut(g, 0.25);
    src.start(now, 0.1, 0.25);

    // 竹棒が跳ねて止まるカラン音
    [0.14, 0.21].forEach((offset, idx) => {
      const t = now + offset;
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(idx === 0 ? 1850 : 2420, t);
      o.frequency.exponentialRampToValueAtTime(idx === 0 ? 1280 : 1960, t + 0.06);
      og.gain.setValueAtTime(0.001, t);
      og.gain.linearRampToValueAtTime(idx === 0 ? 0.18 : 0.11, t + 0.003);
      og.gain.exponentialRampToValueAtTime(0.0008, t + 0.09);
      o.connect(og);
      this._connectOut(og, 0.3);
      o.start(t);
      o.stop(t + 0.1);
    });
  }

  /**
   * 柏手（パンッ！）
   */
  playClap(delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;

    [0, 0.012, 0.024].forEach((micro, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1350 + idx * 320;
      bp.Q.value = 1.4;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t + micro);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.34 : 0.18, t + micro + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, t + micro + 0.14);

      src.connect(bp);
      bp.connect(g);
      this._connectOut(g, 0.55);
      src.start(t + micro, Math.random() * 0.5, 0.16);
    });
  }

  /**
   * 神社の鈴（本坪鈴：シャランシャン！）
   */
  playShrineBell(delay = 0, duration = 0.85, gainScale = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;

    // 金属的非調和倍音クラスタ
    const ratios = [1.0, 1.41, 1.73, 2.27, 2.83, 3.56, 4.19];
    const base = 1780;

    for (let burst = 0; burst < 3; burst++) {
      const bt = t0 + burst * 0.085;
      const bAmp = (burst === 1 ? 1.0 : 0.65) * gainScale;

      ratios.forEach((r, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx % 2 === 0 ? "sine" : "triangle";
        const freq = base * r * (0.98 + Math.random() * 0.04);
        osc.frequency.setValueAtTime(freq, bt);

        const amp = (0.048 / (1 + idx * 0.45)) * bAmp;
        const d = duration * (1 - idx * 0.08);
        g.gain.setValueAtTime(0.0005, bt);
        g.gain.linearRampToValueAtTime(amp, bt + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0004, bt + d);

        osc.connect(g);
        this._connectOut(g, 0.45);
        osc.start(bt);
        osc.stop(bt + d + 0.02);
      });
    }

    // 細かい鈴の粒（高域シマーノイズ）
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 5500;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, t0);
    ng.gain.linearRampToValueAtTime(0.08 * gainScale, t0 + 0.05);
    ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35);
    src.connect(hp);
    hp.connect(ng);
    this._connectOut(ng, 0.35);
    src.start(t0, 0.2, 0.38);
  }

  /**
   * 和太鼓（ドン！）
   */
  playTaiko(delay = 0, pitch = 1.0, power = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;

    // 胴と皮の低域ピッチダウン
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(165 * pitch, t);
    osc.frequency.exponentialRampToValueAtTime(64 * pitch, t + 0.14);
    osc.frequency.exponentialRampToValueAtTime(48 * pitch, t + 0.55);

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.55 * power, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.62);

    osc.connect(g);
    this._connectOut(g, 0.45);
    osc.start(t);
    osc.stop(t + 0.65);

    // バチの皮アタック音
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1200, t);
    lp.frequency.exponentialRampToValueAtTime(220, t + 0.08);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(0.32 * power, t + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

    src.connect(lp);
    lp.connect(ng);
    this._connectOut(ng, 0.25);
    src.start(t, 0.05, 0.12);
  }

  /**
   * 拍子木（カンッ！）
   */
  playHyoshigi(delay = 0, power = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;

    [2150, 3580, 4820].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime((0.18 / (i + 1)) * power, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0006, t + 0.14);
      o.connect(g);
      this._connectOut(g, 0.5);
      o.start(t);
      o.stop(t + 0.16);
    });
  }

  /**
   * お琴（箏）の撥弦音
   */
  playKotoNote(freq, delay = 0, power = 0.22, decay = 1.25) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc1.type = "sawtooth";
    osc2.type = "triangle";
    osc1.frequency.setValueAtTime(freq * 1.008, t);
    osc1.frequency.exponentialRampToValueAtTime(freq, t + 0.035);
    osc2.frequency.setValueAtTime(freq * 2, t);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(freq * 7.5, t);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.5, t + decay * 0.65);
    filter.Q.value = 1.8;

    g.gain.setValueAtTime(0.0005, t);
    g.gain.linearRampToValueAtTime(power, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0005, t + decay);

    osc1.connect(filter);
    const g2 = ctx.createGain();
    g2.gain.value = 0.35;
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(g);

    this._connectOut(g, 0.42);
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + decay + 0.05);
    osc2.stop(t + decay + 0.05);
  }

  /**
   * 風鈴（チリン♪）
   */
  playFurin(delay = 0, pitch = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const freqs = [2637, 3951, 5274].map((f) => f * pitch);
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0005, t);
      g.gain.linearRampToValueAtTime(0.075 / (i + 1), t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0003, t + 1.1 - i * 0.2);
      o.connect(g);
      this._connectOut(g, 0.6);
      o.start(t);
      o.stop(t + 1.2);
    });
  }

  /**
   * 和紙がスルスル・バサッと開く音
   */
  playPaperOpen(delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1100, t);
    bp.frequency.exponentialRampToValueAtTime(3400, t + 0.14);
    bp.frequency.exponentialRampToValueAtTime(1600, t + 0.32);
    bp.Q.value = 1.2;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

    src.connect(bp);
    bp.connect(g);
    this._connectOut(g, 0.18);
    src.start(t, 0.3, 0.38);
  }

  /**
   * 朱印スタンプが「ポンッ！」と押される音
   */
  playStamp(delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(280, t);
    osc.frequency.exponentialRampToValueAtTime(92, t + 0.075);

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.32, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

    osc.connect(g);
    this._connectOut(g, 0.2);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  /**
   * 運勢ランク別の豪華リビール演出サウンド！
   */
  playReveal(rankId) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    // 日本音階（Dヨナ抜き長音階: D E F# A B）
    const scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];

    if (rankId === "chodaikichi") {
      // 超大吉：和太鼓ロール → 大太鼓ドン！ → 鈴連打 → 琴の昇りグリッサンド＆祝祭和音！
      this.playTaiko(0.0, 1.05, 0.55);
      this.playTaiko(0.11, 1.1, 0.65);
      this.playTaiko(0.21, 1.15, 0.75);
      this.playTaiko(0.30, 1.2, 0.85);
      this.playTaiko(0.42, 0.88, 1.15);
      this.playHyoshigi(0.42, 0.9);
      this.playShrineBell(0.45, 1.2, 1.15);
      this.playPaperOpen(0.44);

      // 豪華な琴グリッサンド（駆け上がり）
      scale.forEach((f, idx) => {
        this.playKotoNote(f, 0.46 + idx * 0.055, 0.22, 1.7);
      });
      // フィナーレ和音＋きらめき風鈴
      [587.33, 739.99, 880.0, 1174.66].forEach((f) => {
        this.playKotoNote(f, 1.15, 0.2, 2.2);
      });
      this.playShrineBell(1.12, 1.2, 0.9);
      this.playFurin(1.3, 1.0);
      this.playFurin(1.48, 1.25);
      return;
    }

    if (rankId === "daikichi") {
      // 大吉：和太鼓ドン！＋鈴シャラン＋明るい琴アルペジオ
      this.playTaiko(0.0, 0.95, 1.0);
      this.playShrineBell(0.04, 1.0, 1.0);
      this.playPaperOpen(0.05);
      [293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66].forEach((f, i) => {
        this.playKotoNote(f, 0.1 + i * 0.075, 0.21, 1.5);
      });
      this.playFurin(0.72, 1.0);
      return;
    }

    if (rankId === "chukichi") {
      // 中吉：拍子木カンッ＋太鼓＋軽やかな琴メロディ
      this.playHyoshigi(0.0, 0.85);
      this.playTaiko(0.08, 1.08, 0.72);
      this.playPaperOpen(0.06);
      [329.63, 440.0, 493.88, 659.25, 880.0].forEach((f, i) => {
        this.playKotoNote(f, 0.14 + i * 0.085, 0.19, 1.35);
      });
      this.playShrineBell(0.42, 0.75, 0.65);
      return;
    }

    if (rankId === "kichi") {
      // 吉：爽やかな鈴＋穏やかな琴の4音
      this.playPaperOpen(0.0);
      this.playShrineBell(0.04, 0.7, 0.65);
      [293.66, 440.0, 587.33, 659.25].forEach((f, i) => {
        this.playKotoNote(f, 0.12 + i * 0.1, 0.18, 1.3);
      });
      return;
    }

    if (rankId === "shokichi") {
      // 小吉：可憐な風鈴＋軽快な琴の3音
      this.playPaperOpen(0.0);
      this.playHyoshigi(0.02, 0.65);
      [440.0, 587.33, 739.99].forEach((f, i) => {
        this.playKotoNote(f, 0.12 + i * 0.11, 0.17, 1.2);
      });
      this.playFurin(0.4, 1.12);
      return;
    }

    if (rankId === "suekichi") {
      // 末吉：控えめから徐々に明るくなる上昇音（希望感）
      this.playPaperOpen(0.0);
      [329.63, 369.99, 440.0, 587.33].forEach((f, i) => {
        this.playKotoNote(f, 0.08 + i * 0.13, 0.17, 1.3);
      });
      this.playFurin(0.62, 0.94);
      return;
    }

    // 凶：コミカルな「ガーン／ボヨォン」 → 1秒後にほっこり前向き回復メロディ！
    this.playPaperOpen(0.0);
    const now = ctx.currentTime;
    const gong = ctx.createOscillator();
    const gong2 = ctx.createOscillator();
    const gg = ctx.createGain();
    gong.type = "triangle";
    gong2.type = "sine";
    gong.frequency.setValueAtTime(195, now + 0.02);
    gong.frequency.exponentialRampToValueAtTime(118, now + 0.52);
    gong2.frequency.setValueAtTime(282, now + 0.02);
    gong2.frequency.exponentialRampToValueAtTime(175, now + 0.52);
    gg.gain.setValueAtTime(0.001, now + 0.02);
    gg.gain.linearRampToValueAtTime(0.28, now + 0.04);
    gg.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    gong.connect(gg);
    gong2.connect(gg);
    this._connectOut(gg, 0.4);
    gong.start(now + 0.02);
    gong2.start(now + 0.02);
    gong.stop(now + 0.75);
    gong2.stop(now + 0.75);

    // ほっこり転換メロディ（ポロン♪ ポロン♪ ピロン♪）
    [440.0, 493.88, 587.33, 739.99].forEach((f, i) => {
      this.playKotoNote(f, 0.85 + i * 0.11, 0.19, 1.25);
    });
    this.playFurin(1.28, 1.08);
  }

  /**
   * 読み上げ機能（Web Speech API）
   */
  speak(text) {
    if (!window.speechSynthesis) return false;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "ja-JP";
    utter.rate = 0.96;
    utter.pitch = 1.06;
    window.speechSynthesis.speak(utter);
    return true;
  }

  stopSpeak() {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }
}

window.omikujiSound = new OmikujiSound();
