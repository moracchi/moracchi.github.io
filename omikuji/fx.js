/**
 * まいにちおみくじ — Canvas 2D リッチ和風ビジュアルエフェクトエンジン
 * 背面（桜・金粉・木漏れ日）＋前面（シェイク衝撃波・ランク別豪華パーティクル・凶ほっこり転換）
 */

class OmikujiFX {
  constructor(bgCanvas, fxCanvas) {
    this.bgCanvas = bgCanvas;
    this.fxCanvas = fxCanvas;
    this.bgCtx = bgCanvas.getContext("2d");
    this.fxCtx = fxCanvas.getContext("2d");

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.ambientPetals = [];
    this.ambientDust = [];
    this.particles = [];
    this.rings = [];
    this.sunburst = null; // { color1, color2, alpha, maxAlpha, rot, rainbow, life, maxLife }
    this.flash = null;    // { color, alpha, decay }
    this.time = 0;

    this._resize();
    this._initAmbient();
    window.addEventListener("resize", () => this._resize());

    this._lastTime = performance.now();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  _resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    [this.bgCanvas, this.fxCanvas].forEach((c) => {
      c.width = Math.floor(this.width * this.dpr);
      c.height = Math.floor(this.height * this.dpr);
      c.style.width = this.width + "px";
      c.style.height = this.height + "px";
    });
    this.bgCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.fxCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  _initAmbient() {
    this.ambientPetals = [];
    const petalCount = Math.min(24, Math.max(12, Math.floor(this.width / 65)));
    for (let i = 0; i < petalCount; i++) {
      this.ambientPetals.push(this._makeAmbientPetal(true));
    }
    this.ambientDust = [];
    for (let i = 0; i < 28; i++) {
      this.ambientDust.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 1.0 + Math.random() * 2.2,
        vy: -0.15 - Math.random() * 0.25,
        vx: (Math.random() - 0.5) * 0.2,
        phase: Math.random() * Math.PI * 2,
        speed: 0.015 + Math.random() * 0.025
      });
    }
  }

  _makeAmbientPetal(randomY = false) {
    const colors = ["#f9cbd3", "#f6b7c4", "#fde1e6", "#f4d6a0"];
    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : -20 - Math.random() * 40,
      size: 6 + Math.random() * 7,
      vx: -0.25 - Math.random() * 0.45,
      vy: 0.4 + Math.random() * 0.65,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.035,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.35 + Math.random() * 0.5,
      flip: Math.random() * Math.PI * 2,
      vFlip: 0.025 + Math.random() * 0.03,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 0.32 + Math.random() * 0.35
    };
  }

  /**
   * シェイク時の光の衝撃波＆金粉スパーク
   */
  emitShakePulse(cx, cy, power = 1.0) {
    this.rings.push({
      x: cx,
      y: cy,
      r: 30,
      maxR: 130 + power * 65,
      color: "#eab308",
      alpha: 0.45 * Math.min(1.2, power),
      lineWidth: 2.5
    });

    const count = Math.floor(8 + power * 10);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 4.5 * power;
      this.particles.push({
        type: "spark",
        x: cx + (Math.random() - 0.5) * 50,
        y: cy + (Math.random() - 0.5) * 50,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.8,
        size: 2.5 + Math.random() * 3.5,
        color: Math.random() < 0.5 ? "#f5c542" : "#ff8a65",
        alpha: 1,
        life: 0,
        maxLife: 34 + Math.random() * 20,
        gravity: 0.06,
        drag: 0.96
      });
    }
  }

  /**
   * 竹棒が飛び出す瞬間のスパークル
   */
  emitStickBurst(cx, cy) {
    this.rings.push({
      x: cx,
      y: cy,
      r: 18,
      maxR: 200,
      color: "#f59e0b",
      alpha: 0.7,
      lineWidth: 3.5
    });

    for (let i = 0; i < 28; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const spd = 3 + Math.random() * 7;
      this.particles.push({
        type: "star",
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
        color: i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#fcd34d" : "#f97316",
        alpha: 1,
        life: 0,
        maxLife: 45 + Math.random() * 25,
        gravity: 0.11,
        drag: 0.97
      });
    }
  }

  /**
   * 画面フラッシュ
   */
  triggerFlash(color = "#fff8dc", alpha = 0.75, decay = 0.032) {
    this.flash = { color, alpha, decay };
  }

  /**
   * 運勢ランク別の豪華リビール演出！
   */
  emitReveal(rankId, cx, cy) {
    const x = cx || this.width / 2;
    const y = cy || this.height * 0.42;

    if (rankId === "chodaikichi") {
      this.triggerFlash("#fff7cc", 0.92, 0.022);
      this.sunburst = {
        color1: "rgba(251, 191, 36, 0.34)",
        color2: "rgba(244, 114, 182, 0.22)",
        alpha: 1,
        rot: 0,
        rainbow: true,
        life: 0,
        maxLife: 320
      };
      this.rings.push(
        { x, y, r: 20, maxR: Math.max(this.width, this.height) * 0.75, color: "#fbbf24", alpha: 0.9, lineWidth: 6 },
        { x, y, r: 10, maxR: Math.max(this.width, this.height) * 0.55, color: "#f472b6", alpha: 0.8, lineWidth: 4 }
      );
      const colors = ["#fbbf24", "#fde047", "#f43f5e", "#ec4899", "#a855f7", "#38bdf8", "#34d399", "#ffffff"];
      // 大量の紙吹雪＆金箔＆桜＆星
      for (let i = 0; i < 150; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.5 + Math.random() * 11;
        const roll = Math.random();
        const type = roll < 0.35 ? "foil" : roll < 0.65 ? "petal" : roll < 0.85 ? "star" : "ribbon";
        this.particles.push({
          type,
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 3.5,
          size: type === "foil" ? 6 + Math.random() * 8 : 6 + Math.random() * 7,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          flip: Math.random() * Math.PI * 2,
          vFlip: 0.08 + Math.random() * 0.12,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1,
          life: 0,
          maxLife: 130 + Math.random() * 90,
          gravity: type === "petal" ? 0.055 : 0.095,
          drag: 0.975
        });
      }
      // 遅れて上からも金箔と桜の雨！
      setTimeout(() => this._emitRain(["#fbbf24", "#fde68a", "#fda4af", "#c084fc", "#ffffff"], 75), 350);
      return;
    }

    if (rankId === "daikichi") {
      this.triggerFlash("#fff5d6", 0.72, 0.03);
      this.sunburst = {
        color1: "rgba(245, 158, 11, 0.28)",
        color2: "rgba(225, 29, 72, 0.15)",
        alpha: 1,
        rot: 0,
        rainbow: false,
        life: 0,
        maxLife: 240
      };
      this.rings.push(
        { x, y, r: 20, maxR: Math.max(this.width, this.height) * 0.6, color: "#f59e0b", alpha: 0.8, lineWidth: 5 }
      );
      const colors = ["#f59e0b", "#fcd34d", "#fb7185", "#fda4af", "#ef4444", "#fffbeb"];
      for (let i = 0; i < 105; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.2 + Math.random() * 9.5;
        const type = i % 3 === 0 ? "petal" : i % 3 === 1 ? "foil" : "star";
        this.particles.push({
          type,
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 2.8,
          size: 5 + Math.random() * 7,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.18,
          flip: Math.random() * Math.PI * 2,
          vFlip: 0.08 + Math.random() * 0.1,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1,
          life: 0,
          maxLife: 110 + Math.random() * 80,
          gravity: type === "petal" ? 0.05 : 0.085,
          drag: 0.975
        });
      }
      setTimeout(() => this._emitRain(["#f59e0b", "#fda4af", "#fde047"], 45), 320);
      return;
    }

    if (rankId === "chukichi") {
      this.triggerFlash("#fff0eb", 0.45, 0.035);
      this.rings.push({ x, y, r: 20, maxR: 320, color: "#f97316", alpha: 0.65, lineWidth: 3.5 });
      const colors = ["#fb7185", "#f97316", "#fbbf24", "#fecdd3", "#fed7aa"];
      for (let i = 0; i < 65; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 7.5;
        this.particles.push({
          type: i % 2 === 0 ? "petal" : "foil",
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 2.2,
          size: 5 + Math.random() * 6,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.14,
          flip: Math.random() * Math.PI * 2,
          vFlip: 0.07,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1,
          life: 0,
          maxLife: 95 + Math.random() * 65,
          gravity: 0.06,
          drag: 0.975
        });
      }
      return;
    }

    if (rankId === "kichi") {
      this.rings.push({ x, y, r: 20, maxR: 280, color: "#34d399", alpha: 0.6, lineWidth: 3 });
      const colors = ["#34d399", "#6ee7b7", "#a7f3d0", "#fde68a", "#ffffff"];
      for (let i = 0; i < 50; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.6 + Math.random() * 6;
        this.particles.push({
          type: i % 2 === 0 ? "petal" : "spark",
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.8,
          size: 4 + Math.random() * 5,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.12,
          flip: Math.random() * Math.PI * 2,
          vFlip: 0.06,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1,
          life: 0,
          maxLife: 85 + Math.random() * 55,
          gravity: 0.05,
          drag: 0.975
        });
      }
      return;
    }

    if (rankId === "shokichi") {
      this.rings.push({ x, y, r: 20, maxR: 250, color: "#38bdf8", alpha: 0.55, lineWidth: 2.5 });
      const colors = ["#38bdf8", "#7dd3fc", "#fbcfe8", "#fef08a"];
      for (let i = 0; i < 42; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.4 + Math.random() * 5.2;
        this.particles.push({
          type: i % 2 === 0 ? "spark" : "petal",
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.6,
          size: 4 + Math.random() * 4.5,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.1,
          flip: 0,
          vFlip: 0.05,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1,
          life: 0,
          maxLife: 80 + Math.random() * 50,
          gravity: 0.045,
          drag: 0.975
        });
      }
      return;
    }

    if (rankId === "suekichi") {
      this.rings.push({ x, y, r: 20, maxR: 240, color: "#a78bfa", alpha: 0.55, lineWidth: 2.5 });
      const colors = ["#a78bfa", "#c4b5fd", "#f9a8d4", "#fde68a"];
      // 上昇していく希望の光の粒！
      for (let i = 0; i < 44; i++) {
        this.particles.push({
          type: i % 3 === 0 ? "star" : "spark",
          x: x + (Math.random() - 0.5) * 200,
          y: y + 40 + (Math.random() - 0.5) * 80,
          vx: (Math.random() - 0.5) * 2.2,
          vy: -1.8 - Math.random() * 3.8,
          size: 3.5 + Math.random() * 4.5,
          rot: Math.random() * Math.PI * 2,
          vRot: 0.08,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1,
          life: 0,
          maxLife: 85 + Math.random() * 55,
          gravity: -0.015,
          drag: 0.985
        });
      }
      return;
    }

    // 凶：最初はコミカルに紫モヤ＆枯葉 → 0.85秒後に温かい陽だまり・ハート＆花の転換演出！
    this.rings.push({ x, y, r: 24, maxR: 220, color: "#6366f1", alpha: 0.45, lineWidth: 3 });
    const leafColors = ["#818cf8", "#94a3b8", "#b45309", "#d97706"];
    for (let i = 0; i < 24; i++) {
      this.particles.push({
        type: "petal",
        x: x + (Math.random() - 0.5) * 180,
        y: y - 40 + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 3,
        vy: 0.6 + Math.random() * 2.2,
        size: 5 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.12,
        flip: Math.random() * Math.PI,
        vFlip: 0.07,
        color: leafColors[Math.floor(Math.random() * leafColors.length)],
        alpha: 0.85,
        life: 0,
        maxLife: 70 + Math.random() * 30,
        gravity: 0.04,
        drag: 0.98
      });
    }

    // ほっこり転換バースト！
    setTimeout(() => {
      this.triggerFlash("#fff3e0", 0.45, 0.03);
      this.rings.push({ x, y, r: 16, maxR: 290, color: "#fb923c", alpha: 0.65, lineWidth: 3 });
      const warmColors = ["#fb923c", "#f472b6", "#fbbf24", "#fda4af", "#fef08a"];
      for (let i = 0; i < 48; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.6 + Math.random() * 5.8;
        this.particles.push({
          type: i % 3 === 0 ? "star" : "petal",
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 2.2,
          size: 4.5 + Math.random() * 5.5,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.12,
          flip: Math.random() * Math.PI,
          vFlip: 0.07,
          color: warmColors[Math.floor(Math.random() * warmColors.length)],
          alpha: 1,
          life: 0,
          maxLife: 90 + Math.random() * 55,
          gravity: 0.04,
          drag: 0.975
        });
      }
    }, 850);
  }

  _emitRain(colors, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        type: i % 2 === 0 ? "foil" : "petal",
        x: Math.random() * this.width,
        y: -15 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 1.6,
        vy: 1.8 + Math.random() * 2.8,
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.12,
        flip: Math.random() * Math.PI * 2,
        vFlip: 0.08 + Math.random() * 0.08,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 0.95,
        life: 0,
        maxLife: 150 + Math.random() * 90,
        gravity: 0.02,
        drag: 0.992
      });
    }
  }

  _drawPetal(ctx, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size * 0.85, -size * 0.55, size * 0.75, size * 0.7, 0, size);
    ctx.bezierCurveTo(-size * 0.75, size * 0.7, -size * 0.85, -size * 0.55, 0, -size);
    ctx.fill();
  }

  _drawStar(ctx, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
      ctx.lineTo(Math.cos(a + Math.PI / 4) * size * 0.32, Math.sin(a + Math.PI / 4) * size * 0.32);
    }
    ctx.closePath();
    ctx.fill();
  }

  _loop(now) {
    const dt = Math.min(2.2, (now - this._lastTime) / 16.67);
    this._lastTime = now;
    this.time += 0.016 * dt;

    this._renderBg(dt);
    this._renderFx(dt);

    requestAnimationFrame(this._loop);
  }

  _renderBg(dt) {
    const ctx = this.bgCtx;
    ctx.clearRect(0, 0, this.width, this.height);

    // ゆるやかな朝日の木漏れ日レイ（上部から斜め）
    ctx.save();
    const rayGrad = ctx.createRadialGradient(
      this.width * 0.5,
      -this.height * 0.1,
      20,
      this.width * 0.5,
      this.height * 0.15,
      Math.max(this.width, this.height) * 0.75
    );
    rayGrad.addColorStop(0, "rgba(255, 244, 214, 0.45)");
    rayGrad.addColorStop(0.45, "rgba(255, 232, 185, 0.14)");
    rayGrad.addColorStop(1, "rgba(255, 244, 214, 0)");
    ctx.fillStyle = rayGrad;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();

    // 浮遊する金粉
    for (const d of this.ambientDust) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.phase += d.speed * dt;
      if (d.y < -10) {
        d.y = this.height + 10;
        d.x = Math.random() * this.width;
      }
      const a = 0.16 + Math.sin(d.phase) * 0.14;
      ctx.fillStyle = `rgba(214, 163, 62, ${Math.max(0.03, a)})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 舞い散る桜の花びら
    for (let i = 0; i < this.ambientPetals.length; i++) {
      const p = this.ambientPetals[i];
      p.swayPhase += 0.025 * dt;
      p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
      p.flip += p.vFlip * dt;

      if (p.y > this.height + 24 || p.x < -30) {
        this.ambientPetals[i] = this._makeAmbientPetal(false);
        this.ambientPetals[i].x = Math.random() * (this.width + 120);
        continue;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(p.flip))));
      ctx.globalAlpha = p.alpha;
      this._drawPetal(ctx, p.size, p.color);
      ctx.restore();
    }
  }

  _renderFx(dt) {
    const ctx = this.fxCtx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 回転サンバースト後光
    if (this.sunburst) {
      const sb = this.sunburst;
      sb.life += dt;
      sb.rot += 0.008 * dt;
      const progress = sb.life / sb.maxLife;
      const fade = progress < 0.12 ? progress / 0.12 : Math.max(0, 1 - (progress - 0.12) / 0.88);
      if (progress >= 1) {
        this.sunburst = null;
      } else {
        const cx = this.width / 2;
        const cy = this.height * 0.42;
        const radius = Math.max(this.width, this.height) * 0.9;
        const rays = sb.rainbow ? 20 : 16;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(sb.rot);
        ctx.globalAlpha = fade;
        for (let i = 0; i < rays; i++) {
          const a0 = (i / rays) * Math.PI * 2;
          const a1 = a0 + (Math.PI / rays) * 0.72;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, radius, a0, a1);
          ctx.closePath();
          if (sb.rainbow) {
            const hue = (i * (360 / rays) + sb.life * 2) % 360;
            ctx.fillStyle = `hsla(${hue}, 90%, 65%, 0.16)`;
          } else {
            ctx.fillStyle = i % 2 === 0 ? sb.color1 : sb.color2;
          }
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 衝撃波リング
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.r += (r.maxR - r.r) * 0.12 * dt + 2 * dt;
      r.alpha *= Math.pow(0.92, dt);
      if (r.alpha < 0.015 || r.r >= r.maxR) {
        this.rings.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = r.alpha;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 前面パーティクル
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vx *= Math.pow(p.drag || 0.98, dt);
      p.vy *= Math.pow(p.drag || 0.98, dt);
      p.vy += (p.gravity || 0.06) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.rot !== undefined) p.rot += (p.vRot || 0) * dt;
      if (p.flip !== undefined) p.flip += (p.vFlip || 0) * dt;

      const t = p.life / p.maxLife;
      const alpha = (p.alpha || 1) * (t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      if (p.rot) ctx.rotate(p.rot);

      if (p.type === "petal") {
        ctx.scale(1, Math.max(0.22, Math.abs(Math.cos(p.flip || 0))));
        this._drawPetal(ctx, p.size, p.color);
      } else if (p.type === "foil") {
        ctx.scale(Math.max(0.2, Math.abs(Math.cos(p.flip || 0))), 1);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.55, -p.size * 0.35, p.size * 1.1, p.size * 0.7);
      } else if (p.type === "ribbon") {
        ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(p.flip || 0))));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.25, -p.size * 1.1, p.size * 0.5, p.size * 2.2);
      } else if (p.type === "star") {
        this._drawStar(ctx, p.size, p.color);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 画面フラッシュ
    if (this.flash) {
      ctx.save();
      ctx.fillStyle = this.flash.color;
      ctx.globalAlpha = this.flash.alpha;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
      this.flash.alpha -= this.flash.decay * dt;
      if (this.flash.alpha <= 0) this.flash = null;
    }
  }
}

window.OmikujiFX = OmikujiFX;
