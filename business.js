// 商务英语引擎 · business.js
// 两大模块：① 会议室对话（复用 game.js 的 SCENES 引擎）② 口音听力（本文件自实现）
// 依赖加载顺序：data.js → business-data.js → accent-data.js → game.js → ... → business.js

// ============================================================
// 一、把商务场景注入主引擎
// ============================================================
// game.js 用全局 SCENES 渲染地图；这里把 BIZ_SCENES 合并进去（幂等）。
if (typeof SCENES !== "undefined" && typeof BIZ_SCENES !== "undefined") {
  BIZ_SCENES.forEach((sc) => {
    if (!SCENES.some((s) => s.id === sc.id)) SCENES.push(sc);
  });
}

// 商务场景单独成组，排在最前（目标用户最关心）
if (typeof SCENE_GROUPS !== "undefined") {
  SCENE_GROUPS.unshift({
    id: "business",
    title: "💼 商务实战",
    sub: "Business · 和非洲/俄罗斯/东南亚客户真开会",
    scenes: ["meeting"],
  });
}

// ============================================================
// 二、口音听力引擎
// ============================================================
const ACCENT_STORE = "englishWorldV2";
const accentState = {
  done: {},        // itemId -> true（该题至少答对过一次）
  best: {},        // itemId -> 正确率 0~1
  byAccent: {},    // accentId -> {right, total}
  current: null,   // 当前题目
  order: [],       // 本轮题目顺序
  idx: 0,
  answered: false,
};

function accentLoad() {
  try {
    const raw = localStorage.getItem(ACCENT_STORE);
    if (!raw) return;
    const d = JSON.parse(raw);
    if (d.accentDone) accentState.done = d.accentDone;
    if (d.accentBest) accentState.best = d.accentBest;
    if (d.accentByAccent) accentState.byAccent = d.accentByAccent;
  } catch (e) {}
}
function accentSave() {
  try {
    const raw = localStorage.getItem(ACCENT_STORE);
    const d = raw ? JSON.parse(raw) : {};
    d.accentDone = accentState.done;
    d.accentBest = accentState.best;
    d.accentByAccent = accentState.byAccent;
    localStorage.setItem(ACCENT_STORE, JSON.stringify(d));
  } catch (e) {}
}

// 音频可用性索引（缺失则退回浏览器 TTS，保证功能不空白）
let accentIndex = null;
let accentLoading = null;
function accentLoadIndex() {
  if (accentIndex) return Promise.resolve(accentIndex);
  if (accentLoading) return accentLoading;
  accentLoading = fetch("audio/accent/index.json")
    .then((r) => (r.ok ? r.json() : {}))
    .then((d) => { accentIndex = d || {}; accentLoading = null; return accentIndex; })
    .catch(() => { accentIndex = {}; accentLoading = null; return accentIndex; });
  return accentLoading;
}

let accentAudio = null;
function accentStopAudio() {
  if (accentAudio) {
    try { accentAudio.pause(); accentAudio.currentTime = 0; } catch (e) {}
    accentAudio = null;
  }
}
// 播放某个口音版本的句子
// iOS 关键点：Audio 元素的创建 + play() 必须在点击的同步调用栈里完成。
// 所以这里先同步做出决定（读已缓存的索引），再同步创建并播放；索引未就绪时才走异步。
function accentPlay(itemId, accentId, onEnd) {
  unlockAudio(); // 借这次点击解锁音频播放权限（幂等）
  const item = ACCENT_ITEMS.find((x) => x.id === itemId);
  const key = itemId + "_" + accentId;

  const doPlay = (hasAudio) => {
    accentStopAudio();
    if (!hasAudio) {
      if (item) speak(item.en, 0.85, null, onEnd);
      return false;
    }
    const el = new Audio("audio/accent/" + key + ".mp3");
    accentAudio = el;
    el.volume = 1;
    el.onended = () => { if (accentAudio === el) accentAudio = null; onEnd && onEnd(); };
    el.onerror = () => { if (item) speak(item.en, 0.85, null, onEnd); };
    const p = el.play();
    if (p && p.catch) p.catch(() => { if (item) speak(item.en, 0.85, null, onEnd); });
    return true;
  };

  // 索引已在内存 → 同步播放（保住手势）
  if (accentIndex) {
    doPlay(!!accentIndex[key]);
    return Promise.resolve(true);
  }
  // 索引还没加载完 → 异步补上（首次进入时触发，通常已被导航时预取）
  return accentLoadIndex().then((idx) => {
    const has = !!(idx && idx[key]);
    doPlay(has);
    return has;
  });
}

function accentAccuracy() {
  const n = ACCENT_ITEMS.length;
  if (!n) return 0;
  const done = ACCENT_ITEMS.filter((it) => accentState.done[it.id]).length;
  return done / n;
}

// ---------- 入口页 ----------
// 商务模块复用 #stage 渲染，必须显式切到场景视图（game.js 里是 enterScene 做的）
function bizShowStage() {
  const mv = $("mapView");
  const sv = $("sceneView");
  if (mv) mv.classList.add("hidden");
  if (sv) sv.classList.remove("hidden");
}

function openAccentWorld() {
  const stage = $("stage");
  bizShowStage();
  $("sceneTitle").textContent = "🎧 口音听力 · Accent Lab";
  stage.innerHTML = "";
  stage.className = "stage stage-wide theme-accent";
  if (stage.style.setProperty) {
    stage.style.setProperty("--scene-accent", "#2f6f9f");
    stage.style.setProperty("--scene-accent-soft", "#e2eef7");
  }
  setMascotState("idle");
  state.currentScene = null;
  state.currentVisit = null;

  const doneN = ACCENT_ITEMS.filter((it) => accentState.done[it.id]).length;
  const box = document.createElement("div");
  box.className = "adventure-box accent-box";
  box.innerHTML = `
    <div class="adv-head">
      <div class="adv-title">🎧 口音听力训练</div>
      <div class="acc-progress">${doneN}/${ACCENT_ITEMS.length} 题已通过</div>
    </div>
    <div class="acc-intro">
      同一句商务英语，<b>5 个国家的人各念一遍</b>。你要听懂的不是标准美音，是真实会议里那些带口音的英语。
    </div>
    <div class="acc-legend">
      ${ACCENTS.map((a) => `<span class="acc-chip">${a.flag} ${a.name}</span>`).join("")}
    </div>
    <div class="acc-list" id="accList"></div>
    <div class="acc-actions">
      <button type="button" class="btn btn-primary btn-big" id="accStart">开始训练 · ${ACCENT_ITEMS.length} 题</button>
    </div>
  `;
  stage.appendChild(box);

  const list = $("accList");
  ACCENT_ITEMS.forEach((it) => {
    const done = !!accentState.done[it.id];
    const row = document.createElement("button");
    row.type = "button";
    row.className = "acc-row" + (done ? " done" : "");
    row.innerHTML = `
      <div class="acc-row-q">${done ? "✅" : "🎧"} ${it.scene}</div>
      <div class="acc-row-en">${it.en}</div>
      <div class="acc-row-zh">${it.zh}</div>
    `;
    row.onclick = () => accentStartSingle(it.id);
    list.appendChild(row);
  });

  $("accStart").onclick = () => accentStartSession();
}

function accentStartSingle(itemId) {
  accentState.order = [itemId];
  accentState.idx = 0;
  accentRenderQuestion();
}
function accentStartSession() {
  accentState.order = ACCENT_ITEMS.map((it) => it.id);
  accentState.idx = 0;
  accentRenderQuestion();
}
function accentBackToWorld() {
  accentStopAudio();
  openAccentWorld();
}

// ---------- 答题页 ----------
function accentRenderQuestion() {
  const stage = $("stage");
  const itemId = accentState.order[accentState.idx];
  const it = ACCENT_ITEMS.find((x) => x.id === itemId);
  if (!it) { accentBackToWorld(); return; }

  accentState.current = it;
  accentState.answered = false;

  const total = accentState.order.length;
  const cur = accentState.idx + 1;

  stage.innerHTML = "";
  stage.className = "stage stage-wide theme-accent";

  const box = document.createElement("div");
  box.className = "adventure-box accent-box";
  box.innerHTML = `
    <div class="adv-head">
      <div class="adv-title">🎧 ${it.scene}</div>
      <div class="acc-progress">${cur}/${total}</div>
    </div>
    <div class="acc-q-text">${it.q}</div>
    <div class="acc-accent-grid" id="accGrid"></div>
    <div class="acc-hint" id="accHint">点任意一个国家，听他说这句话 👆 五个人说的内容一样，口音不一样。</div>
    <div class="acc-options" id="accOptions"></div>
    <div class="acc-actions" id="accActions"></div>
  `;
  stage.appendChild(box);

  // 五国口音按钮
  const grid = $("accGrid");
  ACCENTS.forEach((a) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "acc-btn";
    btn.innerHTML = `<div class="acc-flag">${a.flag}</div><div class="acc-name">${a.name}</div><div class="acc-play">▶ 听</div>`;
    btn.onclick = () => {
      unlockAudio(); // 第一次点击即解锁 iOS 音频权限
      grid.querySelectorAll(".acc-btn").forEach((b) => b.classList.remove("playing"));
      btn.classList.add("playing");
      accentPlay(it.id, a.id, () => btn.classList.remove("playing"));
      const hint = $("accHint");
      if (hint) hint.innerHTML = `<b>${a.name}</b> · ${a.note}`;
      // 听过任何一个口音后解锁选项
      accentState.listened = true;
      accentState.activeAccent = a.id;
      renderAccentOptions(it);
    };
    grid.appendChild(btn);
  });

  // 先要求至少听一个再答题
  accentState.listened = false;
  renderAccentOptions(it);
  renderAccentActions(it);
}

function renderAccentOptions(it) {
  const box = $("accOptions");
  if (!box) return;
  if (!accentState.listened) {
    box.innerHTML = `<div class="acc-locked">👆 先听一个口音，再答题</div>`;
    return;
  }
  if (accentState.answered) return;
  box.innerHTML = "";
  it.options.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "acc-opt";
    btn.innerHTML = `<span class="acc-opt-idx">${String.fromCharCode(65 + i)}</span><span>${opt.text}</span>`;
    btn.onclick = () => accentAnswer(it, opt, btn);
    box.appendChild(btn);
  });
}

function accentAnswer(it, opt, btn) {
  if (accentState.answered) return;
  accentState.answered = true;

  const box = $("accOptions");
  box.querySelectorAll(".acc-opt").forEach((b) => (b.disabled = true));

  // 统计：这题按「口音维度」记分（哪个口音听错最多）
  const accId = accentState.activeAccent || "ng";

  if (opt.ok) {
    btn.classList.add("correct");
    accentState.done[it.id] = true;
    const prev = accentState.best[it.id];
    accentState.best[it.id] = prev === undefined ? 1 : prev;
    if (!accentState.byAccent[accId]) accentState.byAccent[accId] = { right: 0, total: 0 };
    accentState.byAccent[accId].right++;
    accentState.byAccent[accId].total++;
  } else {
    btn.classList.add("wrong");
    box.querySelectorAll(".acc-opt").forEach((b, i) => {
      if (it.options[i] && it.options[i].ok) b.classList.add("correct");
    });
    if (!accentState.byAccent[accId]) accentState.byAccent[accId] = { right: 0, total: 0 };
    accentState.byAccent[accId].total++;
  }
  accentSave();

  // 教学卡
  const actions = $("accActions");
  const tip = opt.tip || "";
  actions.innerHTML = `
    <div class="acc-teach ${opt.ok ? "ok" : "no"}">
      <div class="acc-teach-head">${opt.ok ? "✅ 听对了" : "❌ 再听一次"}</div>
      <div class="acc-teach-body">${tip}</div>
      <div class="acc-teach-sent"><b>原句：</b>${it.en}</div>
      <div class="acc-teach-sent zh">${it.zh}</div>
    </div>
    <div class="acc-teach-actions">
      <button type="button" class="btn btn-ghost" id="accReplay">🔊 再听一遍</button>
      <button type="button" class="btn btn-primary" id="accNext">${accentState.idx + 1 >= accentState.order.length ? "查看结果" : "下一题 →"}</button>
    </div>
  `;
  $("accReplay").onclick = () => {
    const a = ACCENTS.find((x) => x.id === accId) || ACCENTS[0];
    accentPlay(it.id, a.id);
  };
  $("accNext").onclick = () => {
    accentState.idx++;
    if (accentState.idx >= accentState.order.length) accentRenderResult();
    else accentRenderQuestion();
  };
}

function renderAccentActions(it) {
  const actions = $("accActions");
  if (!actions) return;
  actions.innerHTML = `
    <button type="button" class="btn btn-ghost" id="accSkip">跳过这题</button>
    <button type="button" class="btn btn-ghost" id="accQuit">返回列表</button>
  `;
  $("accSkip").onclick = () => {
    accentState.idx++;
    if (accentState.idx >= accentState.order.length) accentRenderResult();
    else accentRenderQuestion();
  };
  $("accQuit").onclick = accentBackToWorld;
}

// ---------- 结果页 ----------
function accentRenderResult() {
  accentStopAudio();
  const stage = $("stage");
  const total = accentState.order.length;
  const right = accentState.order.filter((id) => accentState.done[id]).length;
  const rate = total ? Math.round((right / total) * 100) : 0;

  stage.innerHTML = "";
  stage.className = "stage stage-wide theme-accent";
  const box = document.createElement("div");
  box.className = "adventure-box accent-box";
  box.innerHTML = `
    <div class="adv-head"><div class="adv-title">🎧 训练结果</div></div>
    <div class="acc-result-big">${rate}%</div>
    <div class="acc-result-sub">${right}/${total} 题听对了</div>
    <div class="acc-result-msg">${
      rate >= 80 ? "耳朵很灵！可以去会议室实战了 💼"
      : rate >= 50 ? "有感觉了。口音听力和肌肉一样，练几次就顺。"
      : "很正常。第一次听非母语口音都会懵，把这几题再刷两遍。"
    }</div>
    <div class="acc-teach-actions">
      <button type="button" class="btn btn-ghost" id="accRetry">🔁 再刷一遍</button>
      <button type="button" class="btn btn-primary" id="accBackWorld">返回列表</button>
    </div>
  `;
  stage.appendChild(box);
  $("accRetry").onclick = () => accentStartSession();
  $("accBackWorld").onclick = accentBackToWorld;
}

// ============================================================
// 三、商务英语入口页（首页新 Tab）
// ============================================================
function renderBizEntry() {
  const box = $("bizEntry");
  if (!box) return;
  const accDone = ACCENT_ITEMS.filter((it) => accentState.done[it.id]).length;
  const meetingDone = BIZ_SCENES.filter((sc) => {
    const visits = sceneVisits(sc);
    return visits.every((v) => (state.progress[visitKey(sc, v)] || 0) >= v.steps.length);
  }).length;

  box.innerHTML = `
    <button type="button" class="biz-hero-card" id="bizAccent">
      <div class="biz-hero-emoji">🎧</div>
      <div class="biz-hero-body">
        <div class="biz-hero-title">口音听力 · 先听懂他们</div>
        <div class="biz-hero-desc">同一句英语，尼日利亚 / 肯尼亚 / 俄罗斯 / 新加坡 / 印度 五个人各念一遍</div>
        <div class="biz-hero-meta">${accDone}/${ACCENT_ITEMS.length} 题已通过</div>
      </div>
      <div class="biz-hero-go">▶</div>
    </button>

    <div class="biz-section-title">💼 会议室实战 · 再说清自己</div>
    <div class="biz-scene-grid" id="bizSceneGrid"></div>
  `;

  $("bizAccent").onclick = openAccentWorld;

  const grid = $("bizSceneGrid");
  BIZ_SCENES.forEach((sc) => {
    const visits = sceneVisits(sc);
    const finished = visits.filter((v) => (state.progress[visitKey(sc, v)] || 0) >= v.steps.length).length;
    const card = document.createElement("button");
    card.type = "button";
    card.className = "biz-scene-card";
    card.innerHTML = `
      <div class="biz-scene-emoji">${sc.emoji}</div>
      <div class="biz-scene-info">
        <div class="biz-scene-name">${sc.name}</div>
        <div class="biz-scene-en">${sc.nameEn}</div>
        <div class="biz-scene-meta">${visits.length} 轮 · 已完成 ${finished}/${visits.length}</div>
      </div>
    `;
    card.onclick = () => enterScene(sc.id);
    grid.appendChild(card);
  });
}

// ============================================================
// 五、音频自检面板（audio check）
// 用途：用户报「没声音」时，一点就能看出是资源、解码、还是浏览器策略的问题。
// ============================================================
function runAudioCheck() {
  const out = $("audioCheckOut");
  if (!out) return;
  out.innerHTML = `<div class="ac-line">检测中…</div>`;

  const lines = [];
  const add = (ok, label, detail) => {
    lines.push({ ok, label, detail });
    out.innerHTML = lines.map((l) =>
      `<div class="ac-line ${l.ok === true ? "ok" : l.ok === false ? "no" : "info"}">
        <span class="ac-mark">${l.ok === true ? "✅" : l.ok === false ? "❌" : "•"}</span>
        <span class="ac-label">${l.label}</span>
        <span class="ac-detail">${l.detail || ""}</span>
      </div>`).join("");
  };

  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua);
  const isSafari = isIOS || (/Macintosh/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua));

  add(null, "浏览器", (isIOS ? "iOS " : "") + (isSafari ? "Safari/WebKit" : "Chromium 系"));
  add(null, "音频解锁状态", typeof audioUnlocked !== "undefined" && audioUnlocked ? "已解锁" : "未解锁（点一下页面即可）");

  // 1) 检查语音合成
  const voices = (() => { try { return speechSynthesis.getVoices() || []; } catch (e) { return []; } })();
  const enVoice = voices.find((v) => /^en/i.test(v.lang));
  add(voices.length > 0, "语音引擎", voices.length ? `共 ${voices.length} 个语音` + (enVoice ? `，英语：${enVoice.name}` : "，⚠️ 无英语语音") : "⚠️ 未加载到任何语音（点了页面后再试）");

  // 2) 真实播放一个 mp3，测声波电平
  add(null, "正在测试 mp3 输出…", "");
  (async () => {
    let peak = 0, err = null, duration = 0;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ac = new AC();
      await ac.resume();
      const el = new Audio("audio/accent/qty1_ng.mp3");
      el.volume = 1;
      const src = ac.createMediaElementSource(el);
      const an = ac.createAnalyser();
      an.fftSize = 2048;
      src.connect(an);
      an.connect(ac.destination);
      await el.play();
      duration = el.duration || 0;
      const buf = new Uint8Array(an.fftSize);
      const t0 = performance.now();
      while (performance.now() - t0 < 1800) {
        an.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / buf.length);
        if (rms > peak) peak = rms;
        await new Promise((r) => setTimeout(r, 40));
      }
      el.pause();
      ac.close();
    } catch (e) {
      err = e.name + ": " + e.message;
    }
    // 替换掉「测试中」那条
    lines.pop();
    if (err) {
      add(false, "mp3 播放失败", err);
    } else {
      add(peak > 0.001, "mp3 声波输出", `电平 ${peak.toFixed(3)}，时长 ${duration.toFixed(1)}s` +
        (peak > 0.001 ? "" : "（电平为 0 = 没真正出声）"));
    }
    add(null, "提示", peak > 0.001
      ? "音频通道正常。若你仍听不到，请检查：① 系统/浏览器音量 ② 标签页是否被静音 ③ 输出设备选择"
      : "音频通道无输出。常见原因：系统静音、标签页被静音、输出设备不对、或浏览器音频服务异常");
  })();
}

function openAudioCheck() {
  const ov = $("audioCheckOverlay");
  if (!ov) return;
  unlockAudio(); // 借这次点击解锁
  ov.classList.remove("hidden");
  runAudioCheck();
}

// ============================================================
// 四、初始化（本文件最后加载）
// ============================================================

// 全局兜底解锁：任意一次点击/触摸都把音频权限打开（幂等，成本近零）。
// iOS Safari 只允许「用户手势的同步调用栈」内启动音频，越早解锁越安全。
if (typeof unlockAudio === "function") {
  const unlockOnce = () => {
    unlockAudio();
  };
  ["pointerdown", "touchend", "click"].forEach((ev) => {
    document.addEventListener(ev, unlockOnce, { once: true, passive: true });
  });
}

accentLoad();
accentLoadIndex();
if (typeof renderBizEntry === "function") {
  try { renderBizEntry(); } catch (e) {}
}

// 自检面板按钮
(function bindAudioCheck() {
  const btn = document.getElementById("btnAudioCheck");
  const close = document.getElementById("btnCloseAudioCheck");
  const ov = document.getElementById("audioCheckOverlay");
  if (btn) btn.onclick = openAudioCheck;
  if (close) close.onclick = () => ov && ov.classList.add("hidden");
  if (ov) ov.addEventListener("click", (e) => { if (e.target === ov) ov.classList.add("hidden"); });
})();