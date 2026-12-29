/**
 * まいにちおみくじ — メインアプリケーション
 * 名前ごとに1日1回・過去履歴永続化・100種類図鑑・多段階シャカシャカ演出＆リプレイ
 */

(function () {
  "use strict";

  const STORAGE_KEY = "mainichi_omikuji_v1";
  const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

  const RANKS = window.OMIKUJI_RANKS;
  const FORTUNES = window.OMIKUJI_FORTUNES;
  const sound = window.omikujiSound;

  // 状態
  const state = {
    history: [], // [{ id, date, timestamp, name, normalizedName, fortuneId, rank }]
    names: [],   // 最近使った名前リスト（表示用）
    settings: {
      furigana: true,
      sound: true
    },
    currentRecord: null,
    isNewDiscovery: false,
    activeHistoryFilter: "all",
    activeZukanFilter: "all",
    drawing: false,
    shakeProgress: 0,
    shakeBoosts: 0
  };

  // DOM要素
  const el = {
    bgCanvas: document.getElementById("bg-canvas"),
    fxCanvas: document.getElementById("fx-canvas"),
    legendaryCurtain: document.getElementById("legendary-curtain"),
    brandHomeBtn: document.getElementById("brand-home-btn"),
    toggleFurigana: document.getElementById("toggle-furigana"),
    toggleSound: document.getElementById("toggle-sound"),
    soundIcon: document.getElementById("sound-icon"),
    soundLabel: document.getElementById("sound-label"),
    openHistoryBtn: document.getElementById("open-history-btn"),
    collectionBadge: document.getElementById("collection-badge"),

    screenHome: document.getElementById("screen-home"),
    screenDraw: document.getElementById("screen-draw"),
    screenResult: document.getElementById("screen-result"),

    todayDateLabel: document.getElementById("today-date-label"),
    homeBoxVisual: document.getElementById("home-box-visual"),
    nameInput: document.getElementById("name-input"),
    nameClearBtn: document.getElementById("name-clear-btn"),
    quickNamesWrap: document.getElementById("quick-names-wrap"),
    quickChips: document.getElementById("quick-chips"),
    drawBtn: document.getElementById("draw-btn"),
    todayStatusNote: document.getElementById("today-status-note"),

    drawStage: document.getElementById("draw-stage"),
    drawNameBanner: document.getElementById("draw-name-banner"),
    shakerAura: document.getElementById("shaker-aura"),
    shakerBoxWrap: document.getElementById("shaker-box-wrap"),
    stickPop: document.getElementById("stick-pop"),
    stickNum: document.getElementById("stick-num"),
    shakeMeterFill: document.getElementById("shake-meter-fill"),
    drawHint: document.getElementById("draw-hint"),
    drawSubhint: document.getElementById("draw-subhint"),

    omikujiPaper: document.getElementById("omikuji-paper"),
    resNumber: document.getElementById("res-number"),
    resDate: document.getElementById("res-date"),
    resOwner: document.getElementById("res-owner"),
    resRank: document.getElementById("res-rank"),
    resSubtitle: document.getElementById("res-subtitle"),
    hankoStamp: document.getElementById("hanko-stamp"),
    resHeadline: document.getElementById("res-headline"),
    resMessage: document.getElementById("res-message"),
    resHitokotoIcon: document.getElementById("res-hitokoto-icon"),
    resHitokotoTag: document.getElementById("res-hitokoto-tag"),
    resHitokotoText: document.getElementById("res-hitokoto-text"),
    resSubWish: document.getElementById("res-sub-wish"),
    resSubPlay: document.getElementById("res-sub-play"),
    resSubHealth: document.getElementById("res-sub-health"),

    btnSpeak: document.getElementById("btn-speak"),
    btnReplay: document.getElementById("btn-replay"),
    btnCopy: document.getElementById("btn-copy"),
    btnSwitchName: document.getElementById("btn-switch-name"),
    btnResultHistory: document.getElementById("btn-result-history"),

    historyModal: document.getElementById("history-modal"),
    modalCloseBtn: document.getElementById("modal-close-btn"),
    tabHistory: document.getElementById("tab-history"),
    tabZukan: document.getElementById("tab-zukan"),
    panelHistory: document.getElementById("panel-history"),
    panelZukan: document.getElementById("panel-zukan"),
    statTotal: document.getElementById("stat-total"),
    statDaikichi: document.getElementById("stat-daikichi"),
    statStreak: document.getElementById("stat-streak"),
    historyNameFilters: document.getElementById("history-name-filters"),
    historyList: document.getElementById("history-list"),
    zukanCountText: document.getElementById("zukan-count-text"),
    zukanBarFill: document.getElementById("zukan-bar-fill"),
    zukanRankFilters: document.getElementById("zukan-rank-filters"),
    zukanGrid: document.getElementById("zukan-grid"),
    clearHistoryBtn: document.getElementById("clear-history-btn"),
    toast: document.getElementById("toast")
  };

  let fx = null;
  let toastTimer = null;

  // =========================================================================
  // ユーティリティ
  // =========================================================================

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /**
   * {漢字|かんじ} 記法をHTMLの <ruby> タグに変換
   */
  function renderRuby(text) {
    const safe = escapeHtml(text);
    return safe.replace(/\{([^|{}]+)\|([^|{}]+)\}/g, "<ruby>$1<rt>$2</rt></ruby>");
  }

  /**
   * {漢字|かんじ} 記法をプレーンテキストへ変換（読み上げ・コピー用）
   */
  function stripRuby(text) {
    return String(text).replace(/\{([^|{}]+)\|([^|{}]+)\}/g, "$1");
  }

  /**
   * ローカル日付キー (YYYY-MM-DD)
   */
  function getTodayKey(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function formatDateDisplay(dateKey) {
    const parts = dateKey.split("-").map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    const w = WEEKDAYS[d.getDay()];
    return `${parts[0]}年${parts[1]}月${parts[2]}日（${w}）`;
  }

  function normalizeName(raw) {
    return String(raw || "")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
  }

  function toKanjiNumber(n) {
    if (n === 100) return "百";
    const digits = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    let s = "";
    if (tens === 1) s += "十";
    else if (tens > 1) s += digits[tens] + "十";
    if (ones > 0) s += digits[ones];
    return s || "零";
  }

  function getFortuneById(id) {
    return FORTUNES.find((f) => f.id === id) || FORTUNES[0];
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove("is-show");
    }, 2300);
  }

  // =========================================================================
  // ストレージ永続化
  // =========================================================================

  function loadStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.history)) state.history = parsed.history;
      if (Array.isArray(parsed.names)) state.names = parsed.names;
      if (parsed.settings) {
        if (typeof parsed.settings.furigana === "boolean") {
          state.settings.furigana = parsed.settings.furigana;
        }
        if (typeof parsed.settings.sound === "boolean") {
          state.settings.sound = parsed.settings.sound;
        }
      }
    } catch (e) {
      // localStorage無効時はメモリ動作
    }
  }

  function saveStorage() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          history: state.history,
          names: state.names,
          settings: state.settings
        })
      );
    } catch (e) {
      // ignore
    }
  }

  function getCollectedIds() {
    return new Set(state.history.map((h) => h.fortuneId));
  }

  function findTodayRecord(rawName) {
    const norm = normalizeName(rawName);
    if (!norm) return null;
    const today = getTodayKey();
    return state.history.find((h) => h.date === today && h.normalizedName === norm) || null;
  }

  // =========================================================================
  // スマート抽選（ランク確率＋直近重複回避）
  // =========================================================================

  function pickFortune(normalizedName) {
    const rankList = Object.values(RANKS);
    const totalWeight = rankList.reduce((acc, r) => acc + r.weight, 0);
    let roll = Math.random() * totalWeight;
    let chosenRank = "kichi";
    for (const r of rankList) {
      roll -= r.weight;
      if (roll <= 0) {
        chosenRank = r.id;
        break;
      }
    }

    const candidates = FORTUNES.filter((f) => f.rank === chosenRank);
    // その名前が直近12回で引いたIDをなるべく避ける
    const recentIds = new Set(
      state.history
        .filter((h) => h.normalizedName === normalizedName)
        .slice(0, 12)
        .map((h) => h.fortuneId)
    );
    const fresh = candidates.filter((f) => !recentIds.has(f.id));
    const pool = fresh.length > 0 ? fresh : candidates;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // =========================================================================
  // 設定・UI更新
  // =========================================================================

  function applySettings() {
    document.body.classList.toggle("furigana-off", !state.settings.furigana);
    el.toggleFurigana.setAttribute("aria-pressed", String(state.settings.furigana));
    el.toggleFurigana.classList.toggle("is-off", !state.settings.furigana);

    sound.setEnabled(state.settings.sound);
    el.toggleSound.setAttribute("aria-pressed", String(state.settings.sound));
    el.toggleSound.classList.toggle("is-off", !state.settings.sound);
    el.soundIcon.textContent = state.settings.sound ? "🔊" : "🔇";
    el.soundLabel.textContent = state.settings.sound ? "おとON" : "おとOFF";
  }

  function updateCollectionBadge() {
    const count = getCollectedIds().size;
    el.collectionBadge.textContent = `${count}/${FORTUNES.length}`;
  }

  function renderQuickNames() {
    // 履歴と保存済み名前リストから重複排除（最新優先・最大8人）
    const seen = new Set();
    const list = [];
    for (const n of state.names) {
      const norm = normalizeName(n);
      if (norm && !seen.has(norm)) {
        seen.add(norm);
        list.push(n);
      }
    }
    for (const h of state.history) {
      if (h.normalizedName && !seen.has(h.normalizedName)) {
        seen.add(h.normalizedName);
        list.push(h.name);
      }
    }

    const topNames = list.slice(0, 8);
    if (topNames.length === 0) {
      el.quickNamesWrap.hidden = true;
      return;
    }

    el.quickNamesWrap.hidden = false;
    const currentNorm = normalizeName(el.nameInput.value);
    el.quickChips.innerHTML = "";

    topNames.forEach((name) => {
      const norm = normalizeName(name);
      const todayRec = findTodayRecord(name);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "name-chip" + (norm === currentNorm ? " active" : "");

      const labelSpan = document.createElement("span");
      labelSpan.textContent = name;
      btn.appendChild(labelSpan);

      if (todayRec) {
        const rk = RANKS[todayRec.rank];
        const badge = document.createElement("span");
        badge.className = "chip-rank";
        badge.style.background = rk.badgeBg;
        badge.textContent = rk.plain;
        btn.appendChild(badge);
      }

      btn.addEventListener("click", () => {
        sound.playTap(1.1);
        el.nameInput.value = name;
        updateHomeCTA();
        renderQuickNames();
      });

      el.quickChips.appendChild(btn);
    });
  }

  function updateHomeCTA() {
    const raw = el.nameInput.value.trim();
    el.nameClearBtn.hidden = raw.length === 0;

    if (!raw) {
      el.drawBtn.disabled = true;
      el.drawBtn.classList.remove("mode-review");
      el.drawBtn.textContent = "おみくじを ひく！";
      el.todayStatusNote.className = "today-status-note";
      el.todayStatusNote.innerHTML = "なまえを いれると おみくじが ひけるよ";
      return;
    }

    el.drawBtn.disabled = false;
    const todayRec = findTodayRecord(raw);
    if (todayRec) {
      const rk = RANKS[todayRec.rank];
      el.drawBtn.classList.add("mode-review");
      el.drawBtn.textContent = "きょうの けっかを みる";
      el.todayStatusNote.className = "today-status-note is-done";
      el.todayStatusNote.innerHTML = `✨ <strong>${escapeHtml(raw)}</strong>さんは きょう すでに ひいたよ（${rk.plain}）！あした また ひけるよ`;
    } else {
      el.drawBtn.classList.remove("mode-review");
      el.drawBtn.textContent = "おみくじを ひく！";
      el.todayStatusNote.className = "today-status-note";
      el.todayStatusNote.innerHTML = `🎋 <strong>${escapeHtml(raw)}</strong>さんの きょうの 1<ruby>回<rt>かい</rt></ruby>を ひこう！`;
    }
  }

  function showScreen(name) {
    sound.stopSpeak();
    el.screenHome.hidden = name !== "home";
    el.screenDraw.hidden = name !== "draw";
    el.screenResult.hidden = name !== "result";

    if (name === "home") {
      el.todayDateLabel.textContent = formatDateDisplay(getTodayKey());
      updateHomeCTA();
      renderQuickNames();
    }
  }

  // =========================================================================
  // シャカシャカ抽選＆リビール演出シーケンス
  // =========================================================================

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function getBoxCenter() {
    const rect = el.shakerBoxWrap.getBoundingClientRect();
    if (rect.width === 0) {
      return { x: window.innerWidth / 2, y: window.innerHeight * 0.42 };
    }
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  async function runDrawSequence(record, isReplay = false) {
    if (state.drawing) return;
    state.drawing = true;
    state.currentRecord = record;

    const fortune = getFortuneById(record.fortuneId);
    const rankInfo = RANKS[fortune.rank];

    showScreen("draw");
    el.drawNameBanner.textContent = `${record.name}さんの おみくじ`;
    el.stickPop.classList.remove("is-out");
    el.shakerBoxWrap.className = "shaker-box-wrap";
    el.shakeMeterFill.style.width = "0%";
    el.shakerAura.style.transform = "scale(0.72)";
    el.drawHint.textContent = "シャカシャカ… おみくじを ふっています！";
    el.drawSubhint.textContent = "画面をタップすると もっと いきおいよく ふれるよ！";

    // 参拝の柏手＆鈴（開始の合図）
    sound.playClap(0.0);
    sound.playShrineBell(0.12, 0.72, 0.75);

    await wait(240);

    // シェイクフェーズ（自動でも気持ちよく完了＋タップ連打で加速＆盛り上がり！）
    state.shakeProgress = 0;
    state.shakeBoosts = 0;
    el.shakerBoxWrap.classList.add("is-shaking");

    const boostHandler = () => {
      if (!state.drawing || state.shakeProgress >= 100) return;
      state.shakeBoosts += 1;
      state.shakeProgress = Math.min(100, state.shakeProgress + 16);
      el.shakerBoxWrap.classList.remove("is-shaking");
      el.shakerBoxWrap.classList.add("is-shaking-hard");
      const c = getBoxCenter();
      sound.playShake(1.15);
      fx.emitShakePulse(c.x, c.y, 1.15);
    };

    el.drawStage.addEventListener("pointerdown", boostHandler);

    // デバイスシェイクにも対応（許可不要な環境で動作）
    const motionHandler = (ev) => {
      const acc = ev.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
      if (mag > 26) boostHandler();
    };
    window.addEventListener("devicemotion", motionHandler);

    let tick = 0;
    while (state.shakeProgress < 100) {
      await wait(140);
      tick++;
      state.shakeProgress = Math.min(100, state.shakeProgress + 10.5);
      el.shakeMeterFill.style.width = state.shakeProgress + "%";
      const scale = 0.75 + (state.shakeProgress / 100) * 0.55;
      el.shakerAura.style.transform = `scale(${scale.toFixed(2)})`;

      if (tick % 2 === 1) {
        const c = getBoxCenter();
        sound.playShake(0.75 + (state.shakeProgress / 100) * 0.45);
        fx.emitShakePulse(c.x, c.y, 0.7 + (state.shakeProgress / 100) * 0.5);
      }
      if (state.shakeProgress >= 65) {
        el.shakerBoxWrap.classList.remove("is-shaking");
        el.shakerBoxWrap.classList.add("is-shaking-hard");
        el.drawHint.textContent = "おおっ！ もうすぐ 出るよ…！";
      }
    }

    el.drawStage.removeEventListener("pointerdown", boostHandler);
    window.removeEventListener("devicemotion", motionHandler);
    el.shakeMeterFill.style.width = "100%";

    // 筒が傾き、竹棒が飛び出す！
    el.shakerBoxWrap.classList.remove("is-shaking", "is-shaking-hard");
    el.shakerBoxWrap.classList.add("is-tilting");
    el.stickNum.textContent = `第 ${toKanjiNumber(fortune.id)}番`;
    el.drawHint.textContent = `第 ${fortune.id}番 が 出たよ！`;
    el.drawSubhint.textContent = "おみくじを ひらきます…";

    await wait(240);
    sound.playStickEject();
    el.stickPop.classList.add("is-out");
    const boxPos = getBoxCenter();
    fx.emitStickBurst(boxPos.x, boxPos.y - 75);

    await wait(780);

    // 超大吉だけは確定暗転サプライズ演出！！
    if (rankInfo.id === "chodaikichi") {
      el.legendaryCurtain.classList.add("is-visible");
      sound.playTaiko(0, 0.9, 0.95);
      sound.playShrineBell(0.08, 1.1, 1.0);
      await wait(1150);
      el.legendaryCurtain.classList.remove("is-visible");
      await wait(160);
    }

    // 結果画面を表示＆豪華リビール！
    updateCollectionBadge();
    renderResultCard(record, { animate: true, isNew: !isReplay && state.isNewDiscovery });
    showScreen("result");

    // 音響＆パーティクルバースト
    sound.playReveal(rankInfo.id);
    fx.emitReveal(rankInfo.id, window.innerWidth / 2, window.innerHeight * 0.36);

    // 朱印スタンプを少し遅れて「ポンッ！」
    setTimeout(() => {
      el.hankoStamp.classList.add("is-stamped");
      sound.playStamp(0);
    }, rankInfo.id === "chodaikichi" ? 780 : 480);

    // 凶のほっこり転換アニメーション
    if (rankInfo.id === "kyo") {
      el.omikujiPaper.classList.add("is-kyo-gloom");
      el.omikujiPaper.classList.remove("is-kyo-warm");
      setTimeout(() => {
        el.omikujiPaper.classList.remove("is-kyo-gloom");
        el.omikujiPaper.classList.add("is-kyo-warm");
      }, 860);
    }

    state.drawing = false;
  }

  function renderResultCard(record, opts = {}) {
    const fortune = getFortuneById(record.fortuneId);
    const rankInfo = RANKS[fortune.rank];

    state.currentRecord = record;

    // テーマクラスをリセットして付与
    el.omikujiPaper.className = `omikuji-paper ${rankInfo.themeClass}`;
    if (opts.animate) {
      // リフローでアニメーション再開
      void el.omikujiPaper.offsetWidth;
      el.omikujiPaper.classList.add("is-unfurling");
    } else if (rankInfo.id === "kyo") {
      el.omikujiPaper.classList.add("is-kyo-warm");
    }

    el.resNumber.innerHTML =
      `第 ${fortune.id}番` + (opts.isNew ? `<span class="new-badge">NEW</span>` : "");
    el.resDate.textContent = formatDateDisplay(record.date);

    const isToday = record.date === getTodayKey();
    el.resOwner.innerHTML = `<strong>${escapeHtml(record.name)}</strong>さんの ${
      isToday ? "<ruby>今日<rt>きょう</rt></ruby>" : "この<ruby>日<rt>ひ</rt></ruby>"
    }の <ruby>運勢<rt>うんせい</rt></ruby>`;

    el.resRank.innerHTML = renderRuby(rankInfo.label);
    el.resSubtitle.innerHTML = renderRuby(rankInfo.subtitle);

    el.hankoStamp.textContent = rankInfo.stamp;
    el.hankoStamp.classList.remove("is-stamped");
    if (!opts.animate) {
      el.hankoStamp.classList.add("is-stamped");
    }

    el.resHeadline.innerHTML = renderRuby(fortune.headline);
    el.resMessage.innerHTML = renderRuby(fortune.message);

    el.resHitokotoIcon.textContent = fortune.hitokotoIcon;
    el.resHitokotoTag.textContent = fortune.hitokotoTag;
    el.resHitokotoText.innerHTML = renderRuby(fortune.hitokoto);

    el.resSubWish.innerHTML = renderRuby(fortune.sub.wish);
    el.resSubPlay.innerHTML = renderRuby(fortune.sub.play);
    el.resSubHealth.innerHTML = renderRuby(fortune.sub.health);
  }

  // =========================================================================
  // おみくじ実行ハンドラ
  // =========================================================================

  function handleDrawAction() {
    const rawName = el.nameInput.value.trim();
    if (!rawName) {
      showToast("なまえを いれてね！");
      el.nameInput.focus();
      return;
    }

    sound.ensureContext();
    const norm = normalizeName(rawName);

    // 名前リストを更新（先頭へ）
    state.names = [rawName, ...state.names.filter((n) => normalizeName(n) !== norm)].slice(0, 12);

    const existing = findTodayRecord(rawName);
    if (existing) {
      state.isNewDiscovery = false;
      saveStorage();
      sound.playPaperOpen(0);
      renderResultCard(existing, { animate: true, isNew: false });
      showScreen("result");
      return;
    }

    // 新規抽選！
    const collectedBefore = getCollectedIds();
    const fortune = pickFortune(norm);
    state.isNewDiscovery = !collectedBefore.has(fortune.id);

    const record = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      date: getTodayKey(),
      timestamp: Date.now(),
      name: rawName,
      normalizedName: norm,
      fortuneId: fortune.id,
      rank: fortune.rank
    };

    state.history.unshift(record);
    saveStorage();

    runDrawSequence(record, false);
  }

  // =========================================================================
  // 履歴＆100種類図鑑モーダル
  // =========================================================================

  function calcStreak(records) {
    if (records.length === 0) return 0;
    const uniqueDates = Array.from(new Set(records.map((r) => r.date))).sort().reverse();
    const today = getTodayKey();
    const yest = new Date();
    yest.setDate(yest.getDate() - 1);
    const yesterday = getTodayKey(yest);

    if (uniqueDates[0] !== today && uniqueDates[0] !== yesterday) return 0;

    let streak = 1;
    let prev = new Date(uniqueDates[0] + "T00:00:00");
    for (let i = 1; i < uniqueDates.length; i++) {
      const cur = new Date(uniqueDates[i] + "T00:00:00");
      const diffDays = Math.round((prev - cur) / 86400000);
      if (diffDays === 1) {
        streak++;
        prev = cur;
      } else {
        break;
      }
    }
    return streak;
  }

  function renderHistoryTab() {
    // 名前フィルタ構築
    const nameMap = new Map();
    state.history.forEach((h) => {
      if (!nameMap.has(h.normalizedName)) nameMap.set(h.normalizedName, h.name);
    });

    if (state.activeHistoryFilter !== "all" && !nameMap.has(state.activeHistoryFilter)) {
      state.activeHistoryFilter = "all";
    }

    el.historyNameFilters.innerHTML = "";
    const addFilterBtn = (key, label) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "filter-chip" + (state.activeHistoryFilter === key ? " is-active" : "");
      b.textContent = label;
      b.addEventListener("click", () => {
        sound.playTap(1.1);
        state.activeHistoryFilter = key;
        renderHistoryTab();
      });
      el.historyNameFilters.appendChild(b);
    };

    addFilterBtn("all", `ぜんいん（${state.history.length}）`);
    nameMap.forEach((dispName, norm) => {
      const cnt = state.history.filter((h) => h.normalizedName === norm).length;
      addFilterBtn(norm, `${dispName}（${cnt}）`);
    });

    const filtered =
      state.activeHistoryFilter === "all"
        ? state.history
        : state.history.filter((h) => h.normalizedName === state.activeHistoryFilter);

    // 統計
    const daikichiCount = filtered.filter(
      (h) => h.rank === "daikichi" || h.rank === "chodaikichi"
    ).length;
    el.statTotal.textContent = String(filtered.length);
    el.statDaikichi.textContent = String(daikichiCount);
    el.statStreak.textContent = `${calcStreak(filtered)}日`;

    // リスト
    el.historyList.innerHTML = "";
    if (filtered.length === 0) {
      el.historyList.innerHTML = `<div class="empty-state">まだ おみくじの 履歴が ありません。<br>なまえを いれて 今日のおみくじを ひいてみよう！</div>`;
      return;
    }

    filtered.forEach((rec) => {
      const f = getFortuneById(rec.fortuneId);
      const rk = RANKS[rec.rank];
      const item = document.createElement("button");
      item.type = "button";
      item.className = "history-item";
      item.innerHTML = `
        <span class="history-rank-pill" style="background:${rk.badgeBg}">${rk.plain}</span>
        <span class="history-info">
          <span class="history-top">
            <span class="history-name">${escapeHtml(rec.name)}</span>
            <span>${formatDateDisplay(rec.date)}</span>
            <span>第${f.id}番</span>
          </span>
          <span class="history-hitokoto">${f.hitokotoIcon} ${escapeHtml(stripRuby(f.hitokoto))}</span>
        </span>
      `;
      item.addEventListener("click", () => {
        sound.playPaperOpen(0);
        closeHistoryModal();
        renderResultCard(rec, { animate: true, isNew: false });
        showScreen("result");
      });
      el.historyList.appendChild(item);
    });
  }

  function renderZukanTab() {
    const collected = getCollectedIds();
    const count = collected.size;
    el.zukanCountText.textContent = `${count} / ${FORTUNES.length}（${Math.round((count / FORTUNES.length) * 100)}%）`;
    el.zukanBarFill.style.width = `${(count / FORTUNES.length) * 100}%`;

    // ランクフィルタ
    el.zukanRankFilters.innerHTML = "";
    const rankButtons = [
      { id: "all", label: "ぜんぶ" },
      ...Object.values(RANKS).map((r) => ({ id: r.id, label: r.plain }))
    ];
    rankButtons.forEach((rb) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "filter-chip" + (state.activeZukanFilter === rb.id ? " is-active" : "");
      b.textContent = rb.label;
      b.addEventListener("click", () => {
        sound.playTap(1.1);
        state.activeZukanFilter = rb.id;
        renderZukanTab();
      });
      el.zukanRankFilters.appendChild(b);
    });

    const list =
      state.activeZukanFilter === "all"
        ? FORTUNES
        : FORTUNES.filter((f) => f.rank === state.activeZukanFilter);

    el.zukanGrid.innerHTML = "";
    list.forEach((f) => {
      const unlocked = collected.has(f.id);
      const rk = RANKS[f.rank];
      const card = document.createElement(unlocked ? "button" : "div");
      if (unlocked) card.type = "button";
      card.className = "zukan-card " + (unlocked ? "is-unlocked" : "is-locked");

      if (unlocked) {
        card.innerHTML = `
          <span class="zukan-num">No.${String(f.id).padStart(3, "0")}</span>
          <span class="zukan-rank" style="background:${rk.badgeBg}">${rk.plain}</span>
          <span class="zukan-icon">${f.hitokotoIcon}</span>
          <span class="zukan-preview">${escapeHtml(stripRuby(f.hitokoto))}</span>
        `;
        card.addEventListener("click", () => {
          const rec = state.history.find((h) => h.fortuneId === f.id);
          if (!rec) return;
          sound.playPaperOpen(0);
          closeHistoryModal();
          renderResultCard(rec, { animate: true, isNew: false });
          showScreen("result");
        });
      } else {
        card.innerHTML = `
          <span class="zukan-num">No.${String(f.id).padStart(3, "0")}</span>
          <span class="zukan-icon">🎴</span>
          <span class="zukan-preview">まだ ひいてないよ</span>
        `;
      }
      el.zukanGrid.appendChild(card);
    });
  }

  function openHistoryModal(defaultTab = "history") {
    sound.playTap(1.0);
    el.historyModal.hidden = false;
    switchModalTab(defaultTab);
  }

  function closeHistoryModal() {
    el.historyModal.hidden = true;
  }

  function switchModalTab(tab) {
    const isHist = tab === "history";
    el.tabHistory.classList.toggle("is-active", isHist);
    el.tabZukan.classList.toggle("is-active", !isHist);
    el.tabHistory.setAttribute("aria-selected", String(isHist));
    el.tabZukan.setAttribute("aria-selected", String(!isHist));
    el.panelHistory.hidden = !isHist;
    el.panelZukan.hidden = isHist;
    if (isHist) renderHistoryTab();
    else renderZukanTab();
  }

  // =========================================================================
  // イベント設定 & 初期化
  // =========================================================================

  function bindEvents() {
    el.brandHomeBtn.addEventListener("click", () => {
      if (state.drawing) return;
      sound.playTap(0.95);
      showScreen("home");
    });

    el.homeBoxVisual.addEventListener("click", () => {
      sound.playShake(0.65);
      const rect = el.homeBoxVisual.getBoundingClientRect();
      fx.emitShakePulse(rect.left + rect.width / 2, rect.top + rect.height / 2, 0.7);
      if (el.nameInput.value.trim()) {
        handleDrawAction();
      } else {
        el.nameInput.focus();
        showToast("まず なまえを いれてね！");
      }
    });

    el.toggleFurigana.addEventListener("click", () => {
      state.settings.furigana = !state.settings.furigana;
      applySettings();
      saveStorage();
      sound.playTap(1.15);
      showToast(state.settings.furigana ? "ふりがなを オンにしました" : "ふりがなを オフにしました");
    });

    el.toggleSound.addEventListener("click", () => {
      state.settings.sound = !state.settings.sound;
      applySettings();
      saveStorage();
      if (state.settings.sound) sound.playShrineBell(0, 0.55, 0.55);
      showToast(state.settings.sound ? "おとを オンにしました" : "おとを オフにしました");
    });

    el.openHistoryBtn.addEventListener("click", () => openHistoryModal("history"));
    el.btnResultHistory.addEventListener("click", () => openHistoryModal("history"));
    el.modalCloseBtn.addEventListener("click", () => {
      sound.playTap(0.9);
      closeHistoryModal();
    });
    el.historyModal.addEventListener("click", (e) => {
      if (e.target === el.historyModal) closeHistoryModal();
    });
    el.tabHistory.addEventListener("click", () => {
      sound.playTap(1.05);
      switchModalTab("history");
    });
    el.tabZukan.addEventListener("click", () => {
      sound.playTap(1.05);
      switchModalTab("zukan");
    });

    el.clearHistoryBtn.addEventListener("click", () => {
      if (state.history.length === 0) {
        showToast("けす 履歴が ありません");
        return;
      }
      const ok = window.confirm(
        "これまでの おみくじ履歴と 100種類図鑑の 記録を すべて 消しますか？\n（もとには 戻せません）"
      );
      if (!ok) return;
      state.history = [];
      state.names = [];
      saveStorage();
      updateCollectionBadge();
      renderHistoryTab();
      renderZukanTab();
      renderQuickNames();
      updateHomeCTA();
      showToast("りれきを すべて 消しました");
    });

    el.nameInput.addEventListener("input", () => {
      updateHomeCTA();
      renderQuickNames();
    });

    el.nameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        handleDrawAction();
      }
    });

    el.nameClearBtn.addEventListener("click", () => {
      sound.playTap(0.9);
      el.nameInput.value = "";
      updateHomeCTA();
      renderQuickNames();
      el.nameInput.focus();
    });

    el.drawBtn.addEventListener("click", handleDrawAction);

    // 結果画面ボタン
    el.btnSpeak.addEventListener("click", () => {
      if (!state.currentRecord) return;
      const f = getFortuneById(state.currentRecord.fortuneId);
      const rk = RANKS[f.rank];
      const speechText = `${state.currentRecord.name}さんの おみくじは、第${f.id}番、${rk.reading}！ ${stripRuby(f.headline)}。${stripRuby(f.message)} ${stripRuby(f.hitokoto)}`;
      const ok = sound.speak(speechText);
      if (ok) showToast("よみあげ中…");
      else showToast("このブラウザでは読み上げに対応していません");
    });

    el.btnReplay.addEventListener("click", () => {
      if (!state.currentRecord) return;
      sound.ensureContext();
      runDrawSequence(state.currentRecord, true);
    });

    el.btnCopy.addEventListener("click", async () => {
      if (!state.currentRecord) return;
      const f = getFortuneById(state.currentRecord.fortuneId);
      const rk = RANKS[f.rank];
      const text = [
        `⛩️ まいにちおみくじ（${formatDateDisplay(state.currentRecord.date)}）`,
        `${state.currentRecord.name}さんの運勢：【${rk.plain}】（第${f.id}番）`,
        `「${stripRuby(f.headline)}」`,
        `${f.hitokotoIcon} ${stripRuby(f.hitokoto)}`
      ].join("\n");
      try {
        await navigator.clipboard.writeText(text);
        sound.playTap(1.2);
        showToast("けっかを コピーしました！");
      } catch (e) {
        showToast("コピーできませんでした");
      }
    });

    el.btnSwitchName.addEventListener("click", () => {
      sound.playTap(1.0);
      el.nameInput.value = "";
      showScreen("home");
      setTimeout(() => el.nameInput.focus(), 80);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !el.historyModal.hidden) {
        closeHistoryModal();
      }
    });
  }

  function init() {
    loadStorage();
    fx = new window.OmikujiFX(el.bgCanvas, el.fxCanvas);
    applySettings();
    updateCollectionBadge();

    // 前回使った名前を初期セット（すぐ見返したり引いたりしやすい）
    if (state.names.length > 0) {
      el.nameInput.value = state.names[0];
    }

    bindEvents();
    showScreen("home");
  }

  init();
})();
