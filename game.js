// 英语世界 - 剧情对话引擎
// 核心玩法：进入场景 = 开启一段连续剧情，用户选对回复推进对话，一步步完成整个场景任务
// 辅助玩法：自由探索点物品学词（可折叠）、词汇册、TTS 发音

const $ = (id) => document.getElementById(id);

// ---------- 多轮光顾访问层（兼容单轮 steps 与多轮 visits） ----------
// sceneVisits(sc)：返回该场景的轮次数组 [{id, title, steps, ...}]
// 单轮场景包装成一个虚拟轮次，保持旧逻辑完全兼容。
function sceneVisits(sc) {
  if (sc.visits && sc.visits.length) return sc.visits;
  return [{
    id: "v1",
    title: "场景剧情 · " + sc.name,
    titleEn: sc.nameEn,
    emoji: sc.emoji,
    desc: sc.intro,
    steps: sc.steps,
    reward: sc.reward,
  }];
}
// visitKey(sc, visit)：进度等持久化用的轮次键
function visitKey(sc, visit) {
  return sc.visits && sc.visits.length > 1 ? sc.id + ":" + visit.id : sc.id;
}
// unlockedVisitIndex(sc)：当前已解锁到第几轮（0-based）
function unlockedVisitIndex(sc) {
  const visits = sceneVisits(sc);
  const idx = state.unlockedVisits[sc.id] || 0;
  return Math.max(0, Math.min(idx, visits.length - 1));
}
// finishedVisits(sc)：已完成轮次数
function finishedVisits(sc) {
  const visits = sceneVisits(sc);
  let n = 0;
  for (const v of visits) {
    if ((state.progress[visitKey(sc, v)] || 0) >= v.steps.length) n++;
  }
  return n;
}

const state = {
  collected: {},        // wordId -> true
  phrases: {},          // sceneId(或 visitKey):stepIdx -> phrase（语块收集）
  npcLastLines: {},     // sceneId(或 visitKey):stepIdx -> 上次使用的店员台词
  progress: {},         // sceneId(或 visitKey) -> 已完成的步骤数
  unlockedVisits: {},   // sceneId -> 已解锁轮次数（多轮场景用）
  currentScene: null,
  currentVisit: null,   // 当前进行中的轮次
  adventure: null,      // 当前冒险会话 { scene, step, lock, order }
  advHistory: [],       // 当前场景的聊天记录（用于重渲染）
};

// ---------- 持久化（换新 key，避免旧数据干扰）----------
function save() {
  localStorage.setItem("englishWorldV2", JSON.stringify({
    collected: state.collected,
    phrases: state.phrases,
    npcLastLines: state.npcLastLines,
    progress: state.progress,
    unlockedVisits: state.unlockedVisits,
  }));
}
function reviewSaveDone() {
  const d = JSON.parse(localStorage.getItem("englishWorldV2") || "{}");
  d.reviewDoneDate = new Date().toISOString().slice(0, 10);
  localStorage.setItem("englishWorldV2", JSON.stringify(d));
}
function reviewLoadDone() {
  try {
    const d = JSON.parse(localStorage.getItem("englishWorldV2") || "{}");
    return d.reviewDoneDate === new Date().toISOString().slice(0, 10);
  } catch (e) { return false; }
}
function finishDailyReview() {
  reviewSaveDone();
  const body = $("reviewBody");
  if (!body) return;
  body.innerHTML = '<div class="review-complete"><div class="finish-big">🎉</div><h3>今日复习完成</h3><p>你已经完成一轮主动回顾。明天继续 5 分钟，就能把记忆稳住。</p><button class="btn btn-primary btn-big" id="reviewCompleteClose">返回学习</button></div>';
  $("reviewCompleteClose").onclick = () => $("reviewOverlay").classList.add("hidden");
}
function getReviewRecommendation(snapshot) {
  if (snapshot.wrong > 0) return { type: "wrong", title: "先消灭最容易忘的错题", detail: `错题池里还有 ${snapshot.wrong} 题，先复习它们收益最高。`, label: "🔥 开始错题复习" };
  if (snapshot.soundPending > 0) return { type: "sound", title: "今天先练听辨", detail: `还有 ${snapshot.soundPending} 组发音没有完成，先练一组建立听觉记忆。`, label: "🎧 做一组发音" };
  return { type: "scene", title: "把学过的表达用起来", detail: "错题和发音都处理好了，去真实场景里完成一次应用。", label: "🗺️ 去场景冒险" };
}
function openDailyReview() {
  const overlay = $("reviewOverlay");
  const body = $("reviewBody");
  if (!overlay || !body) return;
  const grammarReview = typeof getReviewSnapshot === "function" ? getReviewSnapshot() : { wrong: 0, soundDone: 0, soundTotal: 0, soundPending: 0 };
  grammarReview.soundPending = Math.max(0, grammarReview.soundTotal - grammarReview.soundDone);
  const words = Object.keys(state.collected || {}).length;
  const done = reviewLoadDone();
  const recommendation = getReviewRecommendation(grammarReview);
  body.innerHTML = `
    <div class="review-hero"><div class="review-kicker">5 MINUTE RESET</div><h3>${done ? "今天已经完成复习" : "把今天学过的，再练一遍"}</h3><p>${done ? "明天再来，保持轻松连续。" : "不追求刷很多，只挑最值得回看的内容。"}</p></div>
    <div class="review-recommend"><div class="review-recommend-kicker">今日优先</div><h3>${recommendation.title}</h3><p>${recommendation.detail}</p><button class="btn btn-primary" id="reviewRecommended">${recommendation.label}</button></div>
    <div class="review-stats">
      <div><b>${grammarReview.wrong}</b><span>道错题待复习</span></div>
      <div><b>${grammarReview.soundTotal - grammarReview.soundDone}</b><span>组发音待巩固</span></div>
      <div><b>${words}</b><span>个已收集词汇</span></div>
    </div>
    <div class="review-steps">
      <div class="review-step"><b>01</b><span>先刷错题池，连对两次才出池</span></div>
      <div class="review-step"><b>02</b><span>再做一组听音辨词，练耳朵</span></div>
      <div class="review-step"><b>03</b><span>最后回到场景，把表达用起来</span></div>
    </div>
    <div class="review-actions">
      ${grammarReview.wrong ? '<button class="btn btn-primary btn-big" id="reviewWrong">🔥 开始错题复习</button>' : '<button class="btn btn-primary btn-big" id="reviewPractice">🎯 去练习中心</button>'}
      <button class="btn btn-ghost" id="reviewSound">🎧 做一组发音</button>
      <button class="btn btn-ghost" id="reviewScenes">🗺️ 去场景冒险</button>
      <button class="btn btn-ghost" id="reviewDone">✅ 标记今天完成</button>
    </div>`;
  overlay.classList.remove("hidden");
  $("btnCloseReview").onclick = () => overlay.classList.add("hidden");
  const openWrong = () => { overlay.classList.add("hidden"); openGrammarWorld(); setTimeout(() => { const e = $("drillEntry"); if (e) e.click(); }, 0); };
  const openSound = () => { overlay.classList.add("hidden"); openGrammarWorld(); setTimeout(() => { const section = $("soundSection"); section?.scrollIntoView?.({ behavior: "smooth", block: "start" }); }, 0); };
  const openScenes = () => { overlay.classList.add("hidden"); backToMap(); if (typeof switchHomeTab === "function") switchHomeTab("scenes"); };
  const recommendedBtn = $("reviewRecommended");
  if (recommendedBtn) recommendedBtn.onclick = recommendation.type === "wrong" ? openWrong : recommendation.type === "sound" ? openSound : openScenes;
  const wrongBtn = $("reviewWrong");
  if (wrongBtn) wrongBtn.onclick = openWrong;
  const practiceBtn = $("reviewPractice");
  if (practiceBtn) practiceBtn.onclick = () => { overlay.classList.add("hidden"); backToMap(); if (typeof switchHomeTab === "function") switchHomeTab("practice"); };
  const soundBtn = $("reviewSound");
  if (soundBtn) soundBtn.onclick = openSound;
  const doneBtn = $("reviewDone");
  if (doneBtn) doneBtn.onclick = finishDailyReview;
  $("reviewScenes").onclick = openScenes;
}

function load() {
  try {
    const d = JSON.parse(localStorage.getItem("englishWorldV2"));
    if (d) {
      state.collected = d.collected || {};
      state.phrases = d.phrases || {};
      state.npcLastLines = d.npcLastLines || {};
      state.progress = d.progress || {};
      state.unlockedVisits = d.unlockedVisits || {};
    }
  } catch (e) { /* fresh start */ }
}

// ---------- TTS / 场景预生成音频 ----------
let scenePgIndex = null;
let scenePgAudio = null;
let scenePgLoading = null;
function loadScenePgIndex() {
  if (scenePgIndex) return Promise.resolve(scenePgIndex);
  if (scenePgLoading) return scenePgLoading;
  scenePgLoading = fetch("audio/scene/index.json")
    .then((r) => r.ok ? r.json() : {})
    .then((d) => { scenePgIndex = d || {}; scenePgLoading = null; return scenePgIndex; })
    .catch(() => { scenePgIndex = {}; scenePgLoading = null; return scenePgIndex; });
  return scenePgLoading;
}
function stopSceneAudio() {
  if (scenePgAudio) { try { scenePgAudio.pause(); scenePgAudio.currentTime = 0; } catch (_) {} scenePgAudio = null; }
}
function playSceneAudio(key, text) {
  return loadScenePgIndex().then((idx) => {
    const entry = idx && idx[key];
    if (!entry) { speak(text); return false; }
    stopSceneAudio();
    const el = new Audio("audio/scene/" + key + ".mp3");
    scenePgAudio = el; el.preload = "auto"; el.volume = 1;
    const fallback = () => { if (scenePgAudio === el) scenePgAudio = null; speak(text); };
    // iOS 关键点：play() 必须同步调用，不能等 oncanplay 回调（会脱离用户手势）
    const tryPlay = () => {
      const p = el.play();
      if (p && p.catch) p.catch(fallback);
    };
    if (el.readyState >= 2) tryPlay();
    else {
      el.oncanplay = tryPlay;
      // 兜底：iOS 上 oncanplay 可能因手势丢失而失败，1.2s 后仍未播放则直接 TTS
      setTimeout(() => {
        if (scenePgAudio === el && el.paused) fallback();
      }, 1200);
    }
    el.onended = () => { if (scenePgAudio === el) scenePgAudio = null; };
    el.onerror = fallback;
    return true;
  });
}

// ---------- iOS 音频解锁（必须在用户手势内调用一次） ----------
// iOS Safari 要求：音频元素 / speechSynthesis 的首次触发必须在用户点击的同步调用栈内。
// 否则 play() 静默失败、speak() 被静默丢弃，且都不报错——这正是「点了没声音」的根因。
let audioUnlocked = false;
let silentAudio = null;
function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  try {
    // 1) 解锁 HTMLAudioElement：播放一段极短的静音 wav
    if (!silentAudio) {
      silentAudio = new Audio(
        "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA="
      );
      silentAudio.volume = 0.01;
    }
    const p = silentAudio.play();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
  try {
    // 2) 解锁 speechSynthesis：在同一个手势里 speak 一个空串
    if ("speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      speechSynthesis.speak(u);
    }
  } catch (e) {}
}

let ttsTimer = null;
let ttsWatchdog = null;
let lastSpokenText = "";

// 预加载语音列表：iOS 首次 getVoices() 常返回空数组，
// 必须在 voiceschanged 后重新取，否则 speak() 静默失败（不报错也不发声）。
function warmTtsVoices() {
  if (!("speechSynthesis" in window)) return;
  try {
    speechSynthesis.getVoices();
    speechSynthesis.addEventListener("voiceschanged", function onVc() {
      try { speechSynthesis.getVoices(); } catch (e) {}
      speechSynthesis.removeEventListener("voiceschanged", onVc);
    });
  } catch (e) {}
}

function speak(text, rate = 0.9, onWord, onEnd) {
  stopSceneAudio();
  if (!("speechSynthesis" in window)) { onEnd?.(); return; }
  if (ttsTimer) { clearTimeout(ttsTimer); ttsTimer = null; }
  if (ttsWatchdog) { clearTimeout(ttsWatchdog); ttsWatchdog = null; }

  lastSpokenText = text;
  let started = false;

  const doSpeak = (isRetry) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = rate;
    u.onstart = () => {
      started = true;
      if (ttsWatchdog) { clearTimeout(ttsWatchdog); ttsWatchdog = null; }
    };
    if (onWord) u.onboundary = (e) => onWord(e.charIndex || 0);
    if (onEnd) { u.onend = onEnd; u.onerror = onEnd; }
    try {
      // iOS 语音列表为空时手动挑一个英语音色，能显著提高成功率
      const voices = speechSynthesis.getVoices() || [];
      if (voices.length) {
        const en = voices.find((v) => /en[-_]/i.test(v.lang) && /^en-US/i.test(v.lang))
          || voices.find((v) => /^en/i.test(v.lang));
        if (en) u.voice = en;
      }
    } catch (e) {}
    speechSynthesis.speak(u);
    try { speechSynthesis.resume(); } catch (_) {}

    // 静默失败检测：iOS 上 speak() 可能完全不发声且不触发 onerror。
    // 若 700ms 内没有 onstart，重试一次（仅重试一次，避免死循环）。
    if (!isRetry) {
      ttsWatchdog = setTimeout(() => {
        ttsWatchdog = null;
        if (started) return;
        if (speechSynthesis.speaking || speechSynthesis.pending) return;
        try {
          const vs = speechSynthesis.getVoices() || [];
          if (vs.length) {
            speechSynthesis.cancel();
            doSpeak(true);
          }
        } catch (e) {}
      }, 700);
    }
  };

  // Chrome 的 cancel()+speak() 同步连发会吞音，需要错开一帧；
  // 但 iOS 上 setTimeout 会脱离用户手势导致静音，所以 iOS 走同步路径。
  const ua = navigator.userAgent;
  const isApple = /iPhone|iPad|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua));
  speechSynthesis.cancel();
  if (isApple) {
    // 同步调用，保住手势上下文
    doSpeak(false);
  } else {
    ttsTimer = setTimeout(() => doSpeak(false), 150);
  }
}
function speakSlow(text, rate = 0.7, onWord, onEnd) {
  speak(text, rate, onWord, onEnd);
}

// ---------- 跟读练习（Web Speech Recognition 渐进增强） ----------
let speakPractice = { text: "", recognition: null, startedAt: 0, timer: null, stopping: false };
function setSpeakListening(listening) {
  const start = $("btnStartSpeak");
  const stop = $("btnStopSpeak");
  if (start) { start.disabled = listening; start.textContent = listening ? "🎙️ 正在听…" : "🎙️ 开始跟读"; }
  stop?.classList.toggle("hidden", !listening);
}
function clearSpeakTimer() {
  if (speakPractice.timer) { clearTimeout(speakPractice.timer); speakPractice.timer = null; }
}
function normalizeSpeechText(text) {
  return String(text || "").toLowerCase().replace(/[^a-z0-9'\\s]/g, " ").replace(/\\s+/g, " ").trim();
}
function scoreSpeech(target, transcript) {
  const expected = normalizeSpeechText(target).split(" ").filter(Boolean);
  const actual = normalizeSpeechText(transcript).split(" ").filter(Boolean);
  if (!expected.length || !actual.length) return { score: 0, matched: 0, total: expected.length };
  const counts = new Map();
  actual.forEach((word) => counts.set(word, (counts.get(word) || 0) + 1));
  let matched = 0;
  expected.forEach((word) => {
    const count = counts.get(word) || 0;
    if (count > 0) { matched++; counts.set(word, count - 1); }
  });
  const coverage = matched / expected.length;
  const lengthFit = Math.min(actual.length, expected.length) / Math.max(actual.length, expected.length);
  return { score: Math.round((coverage * 0.8 + lengthFit * 0.2) * 100), matched, total: expected.length };
}
function stopSpeakPractice(message = "已停止，可以重新开始。") {
  clearSpeakTimer();
  const active = speakPractice.recognition;
  speakPractice.stopping = true;
  if (active) {
    try { active.abort(); } catch (_) {}
  }
  speakPractice.recognition = null;
  setSpeakListening(false);
  if ($("speakOverlay") && message) $("speakStatus").textContent = message;
}

function speechErrorMessage(error) {
  const messages = {
    "not-allowed": "麦克风权限未开启，请允许浏览器使用麦克风。",
    "service-not-allowed": "当前浏览器的语音识别服务不可用，请改用最新版 Chrome 或 Edge。",
    "audio-capture": "找不到可用麦克风，请检查系统输入设备。",
    network: "语音识别需要网络，请检查网络连接后重试。",
    "no-speech": "没有听到声音，请对着麦克风读出完整句子。",
    "language-not-supported": "当前浏览器不支持英语语音识别，请改用 Chrome 或 Edge。",
    "bad-grammar": "当前浏览器无法加载英语识别服务，请稍后再试。",
  };
  return messages[error] || "语音识别暂时不可用，请再试一次。";
}
function closeSpeakPractice() {
  stopSpeakPractice("");
  $("speakOverlay")?.classList.add("hidden");
}
function openSpeakPractice(text) {
  const overlay = $("speakOverlay");
  if (!overlay || !text) return;
  speakPractice.micBlocked = false;
  $("btnMicHelp")?.classList.add("hidden");
  speakPractice.text = text;
  $("speakPrompt").textContent = text;
  $("speakStatus").textContent = "点击开始，然后读出这句话。";
  $("speakResult").classList.add("hidden");
  $("speakMeterFill").style.width = "0%";
  clearSpeakTimer();
  speakPractice.stopping = false;
  setSpeakListening(false);
  overlay.classList.remove("hidden");
}
function startSpeakPractice() {
  stopSpeakPractice("");
  speakPractice.stopping = false;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    $("speakStatus").textContent = "当前浏览器不支持语音识别，请使用最新版 Chrome 或 Edge。";
    speak(speakPractice.text);
    return;
  }
  if (navigator.mediaDevices?.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
      stream.getTracks().forEach((track) => track.stop());
      speakPractice.micBlocked = false;
      speakPractice.mediaReady = true;
      if (speakPractice.recognition) try { speakPractice.recognition.start(); } catch (_) {}
    }).catch((error) => {
      const message = error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError"
        ? "麦克风权限未开启，请允许浏览器使用麦克风。"
        : error?.name === "NotFoundError"
          ? "找不到可用麦克风，请检查系统输入设备。"
          : "无法访问麦克风，请检查浏览器和系统权限后再试。";
      $("speakStatus").textContent = message;
      $("btnMicHelp")?.classList.remove("hidden");
      setSpeakListening(false);
      speakPractice.micBlocked = true;
    });
  }
  if (!window.isSecureContext) {
    $("speakStatus").textContent = "语音识别需要在 HTTPS 或 localhost 页面中使用。";
    return;
  }
  let recognition;
  try {
    recognition = new Recognition();
    speakPractice.recognition = recognition;
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      if (speakPractice.micBlocked || !speakPractice.mediaReady) return;
      speakPractice.startedAt = Date.now();
      speakPractice.stopping = false;
      setSpeakListening(true);
      $("speakStatus").textContent = "正在听，请自然地读完整句子……";
      $("speakMeterFill").style.width = "35%";
      clearSpeakTimer();
      speakPractice.timer = setTimeout(() => stopSpeakPractice("录音时间到，点击开始可重新跟读。"), 12000);
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim() || "";
      clearSpeakTimer();
      if (!transcript) {
        $("speakStatus").textContent = "没有识别到清晰语音，请再试一次。";
        return;
      }
      const result = scoreSpeech(speakPractice.text, transcript);
      const resultBox = $("speakResult");
      resultBox.innerHTML = "";
      const scoreEl = document.createElement("b");
      scoreEl.textContent = `${result.score} 分`;
      const transcriptEl = document.createElement("span");
      transcriptEl.textContent = `识别到：${transcript}`;
      const matchEl = document.createElement("small");
      matchEl.textContent = `匹配 ${result.matched}/${result.total} 个关键词`;
      resultBox.append(scoreEl, transcriptEl, matchEl);
      resultBox.classList.remove("hidden");
      $("speakMeterFill").style.width = result.score + "%";
      $("speakStatus").textContent = result.score >= 80 ? "很好，继续保持！" : result.score >= 55 ? "不错，再慢一点会更清楚。" : "先听一遍，再试一次。";
      try { recognition.stop(); } catch (_) {}
    };
    recognition.onerror = (event) => {
      clearSpeakTimer();
      const error = event?.error || "unknown";
      if (error === "aborted" && speakPractice.stopping) return;
      $("speakStatus").textContent = speechErrorMessage(error);
      if (["not-allowed", "audio-capture", "service-not-allowed"].includes(error)) $("btnMicHelp")?.classList.remove("hidden");
      setSpeakListening(false);
    };
    recognition.onend = () => {
      clearSpeakTimer();
      if (speakPractice.recognition === recognition) speakPractice.recognition = null;
      setSpeakListening(false);
    };
    speakPractice.mediaReady = false;
    setSpeakListening(false);
  } catch (error) {
    clearSpeakTimer();
    speakPractice.recognition = null;
    setSpeakListening(false);
    $("speakStatus").textContent = error?.name === "InvalidStateError" ? "语音识别正在结束，请稍后再点一次。" : "无法启动麦克风，请检查浏览器权限后再试。";
  }
}

// ---------- Toast ----------
let toastTimer = null;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 1800);
}

// ---------- HUD ----------
function renderHUD() {
  $("wordCount").textContent = Object.keys(state.collected).length;
  const p = $("phraseCount");
  if (p) p.textContent = Object.keys(state.phrases).length;
}

// ---------- 图标渲染：优先 Fluent Emoji 3D PNG，emoji 作降级 ----------
function iconHtml(it, cls) {
  const src = "assets/icons/" + it.id + ".png";
  return `<img class="${cls}" src="${src}" alt="${it.en}"
    onerror="this.outerHTML='<span class=\\'${cls} emoji-fallback\\'>${it.emoji}</span>'">`;
}

// ---------- 地图 ----------
// 场景分组：频率 × 场景域（内容充足度标准：10~12 场景后分组）
// 未在分组表里的场景归入「日常高频」，保证新增场景不丢卡
const SCENE_GROUPS = [
  { id: "daily", title: "🏠 日常高频", sub: "Daily Life · 天天都用得上的英语", scenes: ["cafe", "restaurant", "market", "transport", "barber", "gym", "shopping", "vet", "bookstore", "dryclean", "optician", "communitycenter"] },
  { id: "travel", title: "✈️ 旅行出行", sub: "Travel · 机场酒店租车一手搞定", scenes: ["airport", "hotel", "carrental"] },
  { id: "emergency", title: "🚑 应急保障", sub: "Essentials · 医院药店银行邮局关键时刻", scenes: ["hospital", "drugstore", "bank", "postoffice", "taxoffice", "phonestore", "petboarding", "photostudio"] },
  { id: "campus", title: "🎓 校园生活", sub: "Campus · 图书馆学校新生必备", scenes: ["library", "school"] },
];

function renderMap() {
  const grid = $("sceneGrid");
  grid.innerHTML = "";
  // 分组渲染：已知分组顺序优先，未分组场景按原顺序归入末尾
  const grouped = [];
  const seen = new Set();
  for (const g of SCENE_GROUPS) {
    const scenes = SCENES.filter((sc) => g.scenes.includes(sc.id));
    if (!scenes.length) continue;
    grouped.push({ ...g, scenes });
    scenes.forEach((sc) => seen.add(sc.id));
  }
  const rest = SCENES.filter((sc) => !seen.has(sc.id));
  if (rest.length) grouped.push({ id: "more", title: "🧭 更多场景", sub: "More Places", scenes: rest });
  let i = 0;
  grouped.forEach((g) => {
    const head = document.createElement("div");
    head.className = "scene-group-head";
    head.innerHTML = `<div class="scene-group-title">${g.title}<span class="scene-group-count">${g.scenes.length} 个场景</span></div><div class="scene-group-sub">${g.sub}</div>`;
    grid.appendChild(head);
    g.scenes.forEach((sc) => {
    const visits = sceneVisits(sc);
    const multi = visits.length > 1;
    const finished = finishedVisits(sc);
    const allDone = finished >= visits.length;
    const unlockedIdx = unlockedVisitIndex(sc);
    const curVisit = visits[unlockedIdx];
    const curDone = state.progress[visitKey(sc, curVisit)] || 0;
    const curFinished = curDone >= curVisit.steps.length;
    const learned = sc.items.filter((it) => state.collected[sc.id + ":" + it.id]).length;
    const card = document.createElement("button");
    card.type = "button";
    card.className = "scene-card";
    card.style.animationDelay = (i * 0.08) + "s";
    const statusLine = multi
      ? (allDone
          ? `🏆 ${visits.length} 次光顾全部完成 · 可重玩`
          : curFinished
            ? `✨ 已完成 ${finished}/${visits.length} 轮 · 下一轮已解锁`
            : curDone > 0
              ? `📖 ${visits[unlockedIdx].emoji} ${visits[unlockedIdx].title} ${curDone}/${curVisit.steps.length} 步`
              : `🎬 ${visits[unlockedIdx].emoji} ${visits[unlockedIdx].title}`)
      : (allDone
          ? "🏆 剧情已完成 · 可重玩"
          : curDone > 0
            ? `📖 剧情进行中 ${curDone}/${curVisit.steps.length} 步`
            : `🎮 剧情 ${curVisit.steps.length} 步 · 已学 ${learned}/${sc.items.length} 词`);
    card.innerHTML = `
      <div class="scene-cover">${iconHtml({ id: sc.iconId || sc.id, emoji: sc.emoji }, "cover-img")}</div>
      <div class="scene-info">
        <div class="scene-name">${sc.name} · ${sc.nameEn}</div>
        <div class="scene-words">${statusLine}</div>
      </div>
      ${allDone ? '<div class="done-badge">✓ 完成</div>' : ""}
    `;
    card.onclick = () => enterScene(sc.id);
    grid.appendChild(card);
    i++;
    });
  });
}

// ---------- 场景 ----------
function enterScene(id, visitIndex) {
  const sc = SCENES.find((s) => s.id === id);
  state.currentScene = sc;
  const visits = sceneVisits(sc);
  const maxIdx = unlockedVisitIndex(sc);
  const idx = typeof visitIndex === "number" ? Math.min(visitIndex, maxIdx) : maxIdx;
  state.currentVisit = visits[idx];
  state.adventure = null;
  state.advHistory = [];
  $("sceneTitle").textContent = `${sc.emoji} ${sc.name} · ${sc.nameEn}`;
  const stage = $("stage");
  stage.innerHTML = "";
  const theme = sc.theme || sc.id || "default";
  stage.className = "stage stage-wide theme-" + theme;
  if (stage.style.setProperty) {
    stage.style.setProperty("--scene-accent", sc.accent || "var(--brand-green)");
    stage.style.setProperty("--scene-accent-soft", sc.accentSoft || "var(--brand-green-soft)");
  }
  stage.dataset.deco = sc.deco || "";
  stage.dataset.deco2 = sc.deco2 || "";
  setMascotState("idle");

  // ---- 左列：剧情对话 ----
  const advBox = document.createElement("div");
  advBox.className = "adventure-box";

  // 轮次切换条（多轮场景显示）
  let visitTabsHtml = "";
  if (visits.length > 1) {
    visitTabsHtml = `
      <div class="visit-tabs" id="visitTabs">
        ${visits.map((v, i) => {
          const locked = i > maxIdx;
          const done = (state.progress[visitKey(sc, v)] || 0) >= v.steps.length;
          return `<button type="button" class="visit-tab${i === idx ? " active" : ""}${locked ? " locked" : ""}${done ? " done" : ""}"
            data-idx="${i}" ${locked ? "disabled" : ""} title="${locked ? "通关上一轮后解锁" : v.title}">
            ${done ? "✓ " : ""}${v.emoji} ${v.title.replace(/^第 \d+ 次光顾 · /, "")}${locked ? " 🔒" : ""}
          </button>`;
        }).join("")}
      </div>`;
  }

  const vk = visitKey(sc, state.currentVisit);
  const done = state.progress[vk] || 0;
  const finished = done >= state.currentVisit.steps.length;
  advBox.innerHTML = `
    <div class="adv-head">
      <div class="adv-title">${visits.length > 1 ? "🎬 " + state.currentVisit.title : "🎬 场景剧情 · " + sc.name}</div>
      <div class="adv-progress" id="advProgress"></div>
    </div>
    ${visitTabsHtml}
    <div class="adv-intro">${state.currentVisit.desc || sc.intro}</div>
    <div class="chat" id="chatBox"></div>
    <div class="order-tray" id="orderTray"></div>
    <div class="adv-actions" id="advActions"></div>
  `;
  stage.appendChild(advBox);

  // ---- 右列：自由探索（次要，可折叠） ----
  const exploreBox = document.createElement("div");
  exploreBox.className = "explore-box";
  exploreBox.innerHTML = `
    <button type="button" class="explore-toggle" id="exploreToggle">
      🔍 自由探索学词 <span class="explore-count" id="exploreCount"></span> <span class="explore-arrow" id="exploreArrow">▾</span>
    </button>
    <div class="explore-grid hidden" id="exploreGrid"></div>
  `;
  stage.appendChild(exploreBox);

  // 自由探索网格
  const grid = $("exploreGrid");
  sc.items.forEach((it, i) => {
    const wordKey = sc.id + ":" + it.id;
    const spot = document.createElement("button");
    spot.type = "button";
    spot.className = "spot" + (state.collected[wordKey] ? " collected" : "");
    spot.style.animationDelay = (i * 0.05) + "s";
    spot.innerHTML = `
      <div class="ico">${iconHtml(it, "spot-img")}</div>
      <div class="en">${it.en}</div>
      <div class="zh">${it.zh}</div>
    `;
    spot.onclick = () => {
      const isNew = !state.collected[wordKey];
      state.collected[wordKey] = true;
      save(); renderHUD(); updateExploreCount(sc);
      if (isNew) {
        setMascotState("happy", 900);
        spot.classList.add("collected");
        const spark = document.createElement("div");
        spark.className = "spark";
        spark.textContent = "✨";
        spot.appendChild(spark);
        setTimeout(() => spark.remove(), 700);
      }
      showWordCard(it, isNew);
    };
    grid.appendChild(spot);
  });
  $("exploreToggle").onclick = () => {
    grid.classList.toggle("hidden");
    $("exploreArrow").textContent = grid.classList.contains("hidden") ? "▾" : "▴";
  };
  updateExploreCount(sc);

  // ---- 启动/继续剧情 ----
  const startBtn = document.createElement("button");
  startBtn.type = "button";
  startBtn.className = "btn btn-big btn-primary adv-start";
  startBtn.innerHTML = finished
    ? "🔄 重新开始本轮"
    : done > 0 ? "▶ 继续剧情" : "▶ 开始剧情";
  startBtn.onclick = startAdventure;
  $("advActions").appendChild(startBtn);

  if (done > 0 && !finished) {
    const resumeNote = document.createElement("div");
    resumeNote.className = "resume-note";
    resumeNote.textContent = `上次进行到第 ${done} 步，可以接着来！`;
    $("advActions").appendChild(resumeNote);
  }

  // 轮次切换事件（多轮场景）
  const tabs = $("visitTabs");
  if (tabs) {
    tabs.querySelectorAll(".visit-tab").forEach((tab) => {
      tab.onclick = () => {
        const i = Number(tab.dataset.idx);
        if (i !== idx) enterScene(sc.id, i);
      };
    });
  }

  $("mapView").classList.add("hidden");
  $("sceneView").classList.remove("hidden");
  renderAdvProgress(sc);
  speak("Welcome to the " + sc.nameEn + "!");

  // 隐藏测试模式：连点场景标题 5 次解锁全部轮次（方便验收内容）
  const titleEl = $("sceneTitle");
  titleEl.style.cursor = "pointer";
  titleEl.onclick = () => {
    titleClicks = (titleClicks || 0) + 1;
    if (titleClicks >= 5) {
      titleClicks = 0;
      const visitsAll = sceneVisits(sc);
      state.unlockedVisits[sc.id] = visitsAll.length - 1;
      save();
      toast("🔓 测试模式：已解锁全部 " + visitsAll.length + " 轮");
      enterScene(sc.id, state.currentVisit ? visits.findIndex((v) => v.id === state.currentVisit.id) : undefined);
    }
  };
}

let titleClicks = 0;

function updateExploreCount(sc) {
  const learned = sc.items.filter((it) => state.collected[sc.id + ":" + it.id]).length;
  const el = $("exploreCount");
  if (el) el.textContent = `(${learned}/${sc.items.length})`;
}

// ---------- 剧情对话引擎 ----------
function startAdventure(options = {}) {
  const sc = state.currentScene;
  const visit = state.currentVisit || sceneVisits(sc)[0];
  if (!sc || !visit) return;
  state.currentVisit = visit;
  const vk = visitKey(sc, visit);
  setMascotState("thinking");
  const forceRestart = options.restart === true;
  const savedStep = forceRestart
    ? 0
    : Math.max(0, Math.min(state.progress[vk] || 0, visit.steps.length));
  const isResume = savedStep > 0 && savedStep < visit.steps.length;
  state.adventure = { scene: sc, visit, step: savedStep, lock: false, order: [] };
  if (isResume) {
    // 续玩时恢复已完成步骤对应的订单素材，避免托盘从空白开始。
    state.adventure.order = visit.steps
      .slice(0, savedStep)
      .flatMap((step) => step.adds || []);
  }
  state.advHistory = [];
  $("advActions").innerHTML = "";
  renderChat();
  renderOrder(sc, state.adventure.order);
  nextStep();
}

function renderChat() {
  const box = $("chatBox");
  if (!box) return;
  box.innerHTML = state.advHistory.map((m) => chatMsgHtml(m)).join("");
  box.scrollTop = box.scrollHeight;
}

function chatMsgHtml(m) {
  if (m.role === "npc-typing") {
    return `
      <div class="msg npc">
        <div class="avatar">${m.scene.emoji}</div>
        <div class="bubble npc-bubble"><div class="typing"><span></span><span></span><span></span></div></div>
      </div>`;
  }
  if (m.role === "npc") {
    return `
      <div class="msg npc">
        <div class="avatar">${m.scene.emoji}</div>
        <div class="bubble npc-bubble">
          <div class="msg-en">${m.text} <span class="speak-icon" title="再听一次" onclick="speak('${m.text.replace(/'/g, "\\'")}')">🔊</span></div>
          <div class="msg-zh">${m.zh}</div>
        </div>
      </div>`;
  }
  if (m.role === "phrase") {
    return `
      <div class="phrase-card">
        <div class="phrase-tag">💬 语块收集</div>
        <div class="phrase-en">${m.phrase.en} <span class="speak-icon" title="听这个表达" onclick="speak('${m.phrase.en.replace(/'/g, "\\'")}')">🔊</span></div>
        <div class="phrase-zh">${m.phrase.zh}</div>
        <div class="phrase-note">💡 ${m.phrase.note}</div>
      </div>`;
  }
  return `
    <div class="msg me ${m.wrong ? "wrong" : ""}">
      <div class="bubble me-bubble">${m.text}</div>
      <div class="avatar me-avatar">🙂</div>
    </div>
    ${m.tip ? `<div class="tip-row">${m.wrong ? "💡" : "✅"} ${m.tip}</div>` : ""}`;
}

function nextStep() {
  const adv = state.adventure;
  if (!adv) return;
  const sc = adv.scene;
  const visit = adv.visit;
  if (adv.step >= visit.steps.length) return finishAdventure();
  const step = visit.steps[adv.step];
  adv.lock = false; // 立即复位答题锁（与防抢答的 stepReady 解耦）
  adv.stepReady = false; // 台词未出完前禁止答题（防看提示抢答），选项渲染后置 true

  // 选项区渲染：抽成函数，在店员台词出现后再调用（避免任务提示剧透台词）
  const renderStepOptions = () => {
    if (state.adventure !== adv) return; // 已被重置
    const actions = $("advActions");
    actions.innerHTML = `
      <div class="task-hint">🎯 ${step.task}</div>
      <div class="adv-opts" id="advOpts"></div>
    `;
    const optsBox = $("advOpts");
    // 选项顺序打乱，避免正确答案总在第一个
    // 轻量随机化：每次进入/重玩都会重新打乱选项顺序。
    const shuffled = step.options.slice().sort(() => Math.random() - 0.5);
    shuffled.forEach((opt) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "adv-opt";
      el.innerHTML = `<span class="opt-text">${opt.text}</span><span class="opt-play" title="听这句">🔊</span>`;
      el.querySelector(".opt-play").onclick = (e) => { e.stopPropagation(); speak(opt.text); };
      el.onclick = () => { if (!adv.stepReady) return; chooseOption(opt, el, optsBox, step); };
      const practice = document.createElement("button");
      practice.type = "button";
      practice.className = "opt-speak-practice";
      practice.textContent = "🎙️ 跟读";
      practice.title = "跟读这句话并获得匹配分数";
      practice.onclick = (e) => { e.stopPropagation(); openSpeakPractice(opt.text); };
      el.appendChild(practice);
      optsBox.appendChild(el);
    });
    adv.stepReady = true; // 选项就绪，允许作答
  };

  // 更新进度点
  renderAdvProgress(sc);
  setMascotState("thinking");

  // 店员先显示打字中…，再出正式台词（随机变体）
  state.advHistory.push({ role: "npc-typing", scene: sc });
  renderChat();
  const lineKey = visitKey(sc, visit) + ":" + adv.step;
  const lines = step.npcLines && step.npcLines.length ? step.npcLines : [step.npc];
  const previousLine = state.npcLastLines[lineKey];
  const candidates = lines.length > 1
    ? lines.filter((line) => line !== previousLine)
    : lines;
  const npcText = candidates[Math.floor(Math.random() * candidates.length)];
  state.npcLastLines[lineKey] = npcText;
  save();
  setTimeout(() => {
    if (state.adventure !== adv) return; // 已被重置
    state.advHistory[state.advHistory.length - 1] = { role: "npc", text: npcText, zh: step.npcZh, scene: sc };
    renderChat();
    const lineIndex = Math.max(0, lines.indexOf(npcText));
    const audioKey = `scene_${sc.id}_${visit.id}_${adv.step}_${lineIndex}`;
    void playSceneAudio(audioKey, npcText);
    // 台词出现后停 600ms 再出任务提示 + 选项：先听对话，再做题
    setTimeout(renderStepOptions, 600);
  }, 900);
}

function chooseOption(opt, el, optsBox, step) {
  const adv = state.adventure;
  if (!adv || adv.lock) return;
  adv.lock = true;

  state.advHistory.push({ role: "me", text: opt.text, tip: opt.tip, wrong: !opt.ok });
  renderChat();
  el.classList.add(opt.ok ? "right" : "wrong");
  optsBox.querySelectorAll(".adv-opt").forEach((b) => (b.disabled = true));

  if (opt.ok) {
    setMascotState("happy", 700);
    speak(opt.text);
    adv.step++;
    const vk = visitKey(adv.scene, adv.visit);
    state.progress[vk] = adv.step;
    save(); renderAdvProgress(adv.scene);

    // 语块入册 + 聊天流
    if (step.phrase) {
      const pKey = vk + ":" + (adv.step - 1);
      state.phrases[pKey] = step.phrase;
      state.advHistory.push({ role: "phrase", phrase: step.phrase });
      renderChat();
      renderHUD();
    }
    // 订单素材入托盘
    if (step.adds && step.adds.length) {
      adv.order = adv.order.concat(step.adds);
      // 订单中出现的实体也算学会：完成真实点单，不应只收集 barista 奖励词
      step.adds.forEach((item) => {
        if (!item.wordId) return;
        const word = adv.scene.items.find((it) => it.id === item.wordId);
        if (word) state.collected[adv.scene.id + ":" + word.id] = true;
      });
      save(); renderHUD(); updateExploreCount(adv.scene);
      renderOrder(adv.scene, adv.order);
    }
    // 给玩家回复朗读 + 语块卡阅读留足时间，再进下一步
    setTimeout(nextStep, 2400);
  } else {
    setMascotState("sad", 700);
    // 答错教学反馈：标注错在哪 + 高亮正确答案，让用户再选一次
    setTimeout(() => {
      const right = [...optsBox.children].find((b) =>
        step.options.find((o) => o.ok && b.textContent.includes(o.text))
      );
      if (right) right.classList.add("reveal");
      const retry = document.createElement("div");
      retry.className = "retry-hint";
      // 拼出教学说明：错选原因 + 正确句子的讲法
      const why = opt.tip ? `💡 ${opt.tip}。` : "💡 这句不太自然。";
      const rightOpt = step.options.find((o) => o.ok);
      const better = rightOpt
        ? `更自然的说法是：<b>${rightOpt.text}</b>${rightOpt.tip ? " — " + rightOpt.tip : ""}`
        : "";
      retry.innerHTML = `🤔 再试一次！绿色的是正确说法<div class="retry-teach">${why}<br>${better}</div>`;
      optsBox.appendChild(retry);
      // 朗读正确答案，强化听感
      if (rightOpt) speak(rightOpt.text);
      adv.lock = false; // 解锁允许重选
      optsBox.querySelectorAll(".adv-opt").forEach((b) => (b.disabled = false));
      el.disabled = true; // 错的选项保持禁用
    }, 800);
  }
}

// ---------- 订单托盘 ----------
function renderOrder(sc, order) {
  const tray = $("orderTray");
  if (!tray) return;
  const items = order && order.length
    ? order.map((o) => `<span class="order-chip${o.badge ? " badge" : ""}" title="${o.label}">${o.emoji} ${o.label}</span>`).join("")
    : `<span class="order-empty">${sc.orderLabel || "🧾 订单"} · 空空如也，点单后慢慢变满 🌱</span>`;
  tray.innerHTML = `<div class="order-label">${sc.orderLabel || "🧾 订单"}</div><div class="order-chips">${items}</div>`;
}

function renderAdvProgress(sc) {
  const el = $("advProgress");
  if (!el) return;
  const visit = state.adventure
    ? state.adventure.visit
    : (state.currentVisit || sceneVisits(sc)[0]);
  const vk = visitKey(sc, visit);
  const done = state.adventure ? state.adventure.step : (state.progress[vk] || 0);
  el.innerHTML = visit.steps.map((_, i) =>
    `<span class="dot ${i < done ? "on" : ""}"></span>`
  ).join("");
}

function finishAdventure() {
  const sc = state.currentScene;
  const visit = state.currentVisit || (state.adventure && state.adventure.visit) || sceneVisits(sc)[0];
  const visits = sceneVisits(sc);
  setMascotState("happy", 2000);
  speak("Congratulations! You did it!");
  // 本轮奖励词汇
  if (visit.reward && visit.reward.en) {
    const it = sc.items.find((i) => i.en === visit.reward.en);
    if (it) {
      state.collected[sc.id + ":" + it.id] = true;
      save(); renderHUD(); updateExploreCount(sc);
    }
  }
  const vk = visitKey(sc, visit);
  const learned = sc.items.filter((it) => state.collected[sc.id + ":" + it.id]).length;
  const phraseCount = visit.steps.filter((st, i) => state.phrases[vk + ":" + i]).length;
  const orderHtml = state.adventure && state.adventure.order && state.adventure.order.length
    ? `<div class="finish-order">${state.adventure.order.map((o) => `<span class="order-chip big${o.badge ? " badge" : ""}">${o.emoji} ${o.label}</span>`).join("")}</div>`
    : "";
  state.advHistory.push({ role: "npc", text: "Congratulations! You completed the " + sc.nameEn + " challenge!", zh: visit.reward.zh, scene: sc });
  renderChat();
  renderAdvProgress(sc);

  // 多轮场景：通关本轮 → 解锁下一轮
  const curIdx = visits.findIndex((v) => v.id === visit.id);
  const hasNext = curIdx >= 0 && curIdx < visits.length - 1;
  if (hasNext && (state.unlockedVisits[sc.id] || 0) <= curIdx) {
    state.unlockedVisits[sc.id] = curIdx + 1;
    save();
  }
  const allDone = finishedVisits(sc) >= visits.length;

  $("advActions").innerHTML = `
    <div class="adv-finish">
      <div class="finish-big">🎉</div>
      <h3>${visits.length > 1 ? visit.title + " 完成！" : "场景完成！"}</h3>
      ${orderHtml}
      <p>${visit.reward.zh} 收集语块 ${phraseCount}/${visit.steps.length}，词汇 ${learned}/${sc.items.length}。</p>
      ${hasNext && !allDone ? `<div class="next-visit-note">✨ 已解锁下一轮：${visits[curIdx + 1].emoji} ${visits[curIdx + 1].title}</div>` : ""}
      <div class="finish-btns">
        ${hasNext && !allDone ? `<button class="btn btn-big btn-primary" id="advNextVisit">➡️ 开始下一轮</button>` : ""}
        <button class="btn btn-big ${hasNext ? "" : "btn-primary"}" id="advAgain">🔄 再玩本轮</button>
        <button class="btn btn-big" id="advDone">🗺️ 返回地图</button>
      </div>
    </div>
  `;
  const nextBtn = $("advNextVisit");
  if (nextBtn) nextBtn.onclick = () => enterScene(sc.id, curIdx + 1);
  $("advAgain").onclick = () => startAdventure({ restart: true });
  $("advDone").onclick = backToMap;
  toast("🎉 " + (visits.length > 1 ? visit.title : "剧情") + "完成！");
}

function backToMap() {
  setMascotState("idle");
  state.currentScene = null;
  state.currentVisit = null;
  state.adventure = null;
  state.advHistory = [];
  $("sceneView").classList.add("hidden");
  $("mapView").classList.remove("hidden");
  renderMap();
}

// ---------- 词卡 ----------
$("btnCloseSpeak")?.addEventListener("click", closeSpeakPractice);
$("btnListenSpeak")?.addEventListener("click", () => speak(speakPractice.text));
$("btnStartSpeak")?.addEventListener("click", startSpeakPractice);
$("btnStopSpeak")?.addEventListener("click", () => stopSpeakPractice());
$("btnMicHelp")?.addEventListener("click", () => {
  $("speakStatus").textContent = "请在浏览器地址栏左侧的网站设置中，将麦克风改为允许；Mac 还需在系统设置→隐私与安全性→麦克风中允许浏览器，然后刷新页面。";
});
$("speakOverlay")?.addEventListener("click", (e) => { if (e.target === $("speakOverlay")) closeSpeakPractice(); });

function showWordCard(it, isNew) {
  const card = $("wordCard");
  card.innerHTML = `
    <div class="word-emoji">${iconHtml(it, "word-img")}</div>
    <div class="word-en">${it.en}</div>
    <div class="word-phon">${it.phon}</div>
    <div class="word-zh">${it.zh}</div>
    <div class="word-sent">"${it.sent}"</div>
    ${isNew ? '<div style="color:var(--green);font-size:13px;margin-top:10px;font-weight:600">✨ 新词已收集！</div>' : ""}
    <div class="word-actions">
      <button class="btn btn-big btn-primary" id="wcSpeak">🔊 再听一次</button>
      <button class="btn btn-big" id="wcClose">关闭</button>
    </div>
  `;
  $("wordOverlay").classList.remove("hidden");
  speak(it.en);
  $("wcSpeak").onclick = () => speak(it.en);
  $("wcClose").onclick = () => $("wordOverlay").classList.add("hidden");
}

// ---------- 词汇册 ----------
function openBook() {
  const grid = $("bookGrid");
  grid.innerHTML = "";

  // 常用表达区（语块）
  const phraseKeys = Object.keys(state.phrases);
  if (phraseKeys.length > 0) {
    const phHead = document.createElement("div");
    phHead.className = "book-section-head";
    phHead.innerHTML = `💬 常用表达 · ${phraseKeys.length} 条`;
    grid.appendChild(phHead);
    phraseKeys.forEach((k) => {
      // 多轮场景键形如 cafe:v1:0（visitKey:step），单轮形如 market:0
      const parts = k.split(":");
      let sid, ph;
      const sc = SCENES.find((s) => s.id === parts[0]);
      if (!sc) return;
      if (sc.visits && sc.visits.length) {
        // 多轮：cafe:v1:0 -> 找 visit 再找 step
        const v = sc.visits.find((vv) => vv.id === parts[1]);
        ph = state.phrases[k];
        sid = sc;
        var srcLabel = v ? v.title : "";
      } else {
        ph = state.phrases[k];
        sid = sc;
        var srcLabel = sc.name;
      }
      if (!ph) return;
      const el = document.createElement("button");
      el.type = "button";
      el.className = "phrase-item";
      el.innerHTML = `
        <div class="p-en">${ph.en} 🔊</div>
        <div class="p-zh">${ph.zh}</div>
        <div class="p-note">${ph.note}</div>
        <div class="p-from">${sc.emoji} ${srcLabel}</div>`;
      el.onclick = () => speak(ph.en.replace(/___/g, "..."));
      grid.appendChild(el);
    });
  }

  // 词汇区
  const keys = Object.keys(state.collected);
  const wh = document.createElement("div");
  wh.className = "book-section-head";
  wh.textContent = `📖 词汇 · ${keys.length} 个`;
  grid.appendChild(wh);
  if (keys.length === 0) {
    grid.innerHTML += '<div class="book-empty">还没有收集到词汇，去场景里玩玩看！</div>';
  } else {
    // 先渲染场景词汇（items 完整数据），再渲染 vlog 词条
    keys.forEach((k) => {
      const [sid, iid] = k.split(":");
      const sc = SCENES.find((s) => s.id === sid);
      const it = sc && sc.items.find((i) => i.id === iid);
      if (!it) return;
      const el = document.createElement("button");
      el.type = "button";
      el.className = "book-item";
      el.innerHTML = `<div class="e">${iconHtml(it, "book-img")}</div><div class="en">${it.en}</div><div class="zh">${it.zh}</div>`;
      el.onclick = () => speak(it.en);
      grid.appendChild(el);
    });
    // vlog 词条（键形如 vlog:morning:alarm clock，值为 true 或 {en, zh, vlog}）
    const vlogKeys = keys.filter((k) => k.startsWith("vlog:"));
    if (vlogKeys.length) {
      const vh = document.createElement("div");
      vh.className = "book-section-head";
      vh.textContent = `📺 慢速生活 · ${vlogKeys.length} 个`;
      grid.appendChild(vh);
    }
    vlogKeys.forEach((k) => {
      const parts = k.split(":");
      const word = parts.slice(2).join(":");
      const stored = state.collected[k];
      const en = (stored && stored.en) || word;
      // 释义优先级：存档里的 zh > VLOG_DICT 全词 > 首词还原
      let zh = (stored && stored.zh) || "";
      if (!zh && typeof lookupWord === "function") {
        zh = lookupWord(en) || lookupWord(en.split(" ")[0]) || "📺 来自慢速生活频道";
      }
      const vlogId = parts[1];
      const vlog = (typeof VLOGS !== "undefined") && VLOGS.find((v) => v.id === vlogId);
      const el = document.createElement("button");
      el.type = "button";
      el.className = "book-item";
      el.innerHTML = `<div class="e"><span class="book-img emoji-fallback">${vlog ? vlog.emoji : "📺"}</span></div><div class="en">${en}</div><div class="zh">${zh}</div>`;
      el.onclick = () => (typeof speakSlow === "function" ? speakSlow(en, 0.55) : speak(en));
      grid.appendChild(el);
    });
  }
  $("bookOverlay").classList.remove("hidden");
}

// ---------- 吉祥物 ----------
const MASCOT_LINES = [
  "Tap anything you like!",
  "You can do it!",
  "New words = new powers!",
  "Hello, my friend!",
  "Take it step by step!",
];
let mascotTimer = null;
let mascotStateTimer = null;
let mascotState = "idle";

function setMascotState(nextState, duration = 0) {
  const m = $("mascot");
  if (!m) return;
  const allowed = ["idle", "happy", "thinking", "sad"];
  const next = allowed.includes(nextState) ? nextState : "idle";
  clearTimeout(mascotStateTimer);
  mascotState = next;
  m.classList.remove("state-idle", "state-happy", "state-thinking", "state-sad");
  m.classList.add("state-" + next);
  m.dataset.state = next;
  if (duration > 0 && next !== "idle") {
    mascotStateTimer = setTimeout(() => setMascotState("idle"), duration);
  }
}

function initMascot() {
  const m = document.createElement("div");
  m.className = "mascot state-idle";
  m.id = "mascot";
  if (m.setAttribute) {
    m.setAttribute("role", "status");
    m.setAttribute("aria-label", "英语学习助手，当前状态：休息");
  }
  m.innerHTML = `
    <div class="body">
      <div class="eye l"></div><div class="eye r"></div>
      <div class="cheek l"></div><div class="cheek r"></div>
      <div class="mouth"></div>
      <div class="leaf">🌱</div>
    </div>
  `;
  document.body.appendChild(m);
  m.onclick = () => {
    setMascotState("happy", 650);
    const line = MASCOT_LINES[Math.floor(Math.random() * MASCOT_LINES.length)];
    speak(line);
    const old = m.querySelector(".bubble");
    if (old) old.remove();
    const b = document.createElement("div");
    b.className = "bubble";
    b.textContent = line;
    m.appendChild(b);
    clearTimeout(mascotTimer);
    mascotTimer = setTimeout(() => b.remove(), 2600);
  };
}

// ---------- 绑定 ----------
load();
renderHUD();
renderMap();
initMascot();
warmTtsVoices();

$("btnMap").onclick = backToMap;
$("btnBack").onclick = backToMap;
$("btnBook").onclick = openBook;
$("btnReview").onclick = openDailyReview;
$("btnCloseBook").onclick = () => $("bookOverlay").classList.add("hidden");

[$("wordOverlay"), $("bookOverlay"), $("reviewOverlay")].forEach((ov) => {
  ov.addEventListener("click", (e) => { if (e.target === ov) ov.classList.add("hidden"); });
});
