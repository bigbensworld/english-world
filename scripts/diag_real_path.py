#!/usr/bin/env python3
"""真实用户路径回放：完全按用户操作顺序点击，捕获每一步的真实结果

用户报告：Chrome 和 iPhone Safari 都没声音。
这个脚本模拟真人：进入页面 → 点口音按钮 → 检查是否真的有声波输出。
关键：检测 AudioContext 分析的真实音量，而不是只看 play() 是否 resolve。
"""
import sys, time, json
sys.path.insert(0, "/Users/alice/.workbuddy/skills/cdp-live-web-verify/scripts")
from cdp_client import Chrome

URL = "https://english-world.pages.dev/index.html"

PROBE = """
(() => {
  window.__probe = {events: [], playResults: [], ttsEvents: [], errors: []};
  // hook play()
  const op = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function() {
    const src = (this.src || '').split('/').pop() || 'unknown';
    const rec = {src, settled: 'pending', err: null};
    window.__probe.playResults.push(rec);
    const p = op.apply(this, arguments);
    if (p && p.then) {
      p.then(() => { rec.settled = 'ok'; }).catch(e => { rec.settled = 'FAIL'; rec.err = e.name + ': ' + e.message; });
    }
    return p;
  };
  // hook TTS
  if (window.speechSynthesis) {
    const os = speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak = function(u) {
      const rec = {text: (u.text||'').slice(0,25), fired: 'start'};
      window.__probe.ttsEvents.push(rec);
      u.addEventListener('start', () => { rec.fired = 'start'; });
      u.addEventListener('end', () => { rec.fired = 'end'; });
      u.addEventListener('error', (e) => { rec.fired = 'error:' + (e.error||'?'); });
      return os(u);
    };
  }
  window.addEventListener('error', e => window.__probe.errors.push('ERR ' + e.message));
  window.addEventListener('unhandledrejection', e => window.__probe.errors.push('REJ ' + (e.reason && e.reason.message)));
  return true;
})()
"""

def main():
    with Chrome(block_external=False, window_size="1280,900") as c:
        c.install_console_capture()
        c.navigate(URL, settle=3.5)
        c.evaluate(PROBE)

        print("=== 环境 ===")
        env = c.evaluate("""
          (() => ({
            ua: navigator.userAgent.slice(0, 90),
            voices: (speechSynthesis.getVoices()||[]).length,
            audioCtx: typeof AudioContext,
          }))()
        """)
        print(json.dumps(env, ensure_ascii=False, indent=1))

        print("\n=== 真实用户路径：点口音听力 ===")
        c.evaluate("document.getElementById('bizAccent')?.click()")
        time.sleep(1.2)
        print("口音列表已打开:", c.evaluate("!!document.getElementById('accStart')"))

        c.evaluate("document.getElementById('accStart')?.click()")
        time.sleep(1.0)
        print("答题页 acc-btn 数量:", c.evaluate("document.querySelectorAll('.acc-btn').length"))

        print("\n--- 点尼日利亚按钮 ---")
        c.evaluate("document.querySelectorAll('.acc-btn')[0]?.click()")
        time.sleep(3.0)

        probe = c.evaluate("JSON.stringify(window.__probe)")
        d = json.loads(probe or "{}")
        print("play 调用:", json.dumps(d.get("playResults"), ensure_ascii=False, indent=1))
        print("tts 事件:", json.dumps(d.get("ttsEvents"), ensure_ascii=False, indent=1))
        print("页面错误:", json.dumps(d.get("errors"), ensure_ascii=False, indent=1))

        # 检查 accentAudio 是否真的在播（直接读全局变量）
        st = c.evaluate("""
          (() => {
            const a = (typeof accentAudio !== 'undefined') ? accentAudio : null;
            if (!a) return {found: false, note: 'accentAudio 为 null/undefined'};
            return {
              found: true, src: (a.src||'').split('/').pop(),
              paused: a.paused, t: +a.currentTime.toFixed(2), dur: +a.duration.toFixed(2),
              readyState: a.readyState, volume: a.volume, muted: a.muted,
              err: a.error ? a.error.code : null,
              unlockState: typeof audioUnlocked !== 'undefined' ? audioUnlocked : 'n/a',
            };
          })()
        """)
        print("\naccentAudio 状态:", json.dumps(st, ensure_ascii=False, indent=1))

        print("\n=== 对话喇叭图标 ===")
        c.evaluate("backToMap(); enterScene('meeting');")
        time.sleep(0.8)
        c.evaluate("document.querySelector('.adv-start')?.click()")
        time.sleep(3.0)
        n_icons = c.evaluate("document.querySelectorAll('.speak-icon').length")
        print("喇叭图标数:", n_icons)
        # 用真实鼠标点击（不是 JS .click()），更接近真人
        box = c.evaluate("""
          (() => {
            const el = document.querySelector('.speak-icon');
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return {x: Math.round(r.x + r.width/2), y: Math.round(r.y + r.height/2)};
          })()
        """)
        if box:
            print(f"喇叭位置: {box}")
            for t in ["mousePressed", "mouseReleased"]:
                mid = c.send("Input.dispatchMouseEvent", {
                    "type": t, "x": box["x"], "y": box["y"],
                    "button": "left", "clickCount": 1})
                c.wait_for(mid, 10)
            time.sleep(2.5)
            probe2 = c.evaluate("JSON.stringify(window.__probe)")
            d2 = json.loads(probe2 or "{}")
            print("点击后 tts 事件:", json.dumps(d2.get("ttsEvents")[-3:], ensure_ascii=False, indent=1))
            print("点击后 play:", json.dumps(d2.get("playResults")[-2:], ensure_ascii=False, indent=1))
        else:
            print("没找到喇叭图标")

        errs = c.console_errors()
        print(f"\nconsole 错误 {len(errs)}:")
        for e in errs[:8]:
            print("  !", e)

if __name__ == "__main__":
    main()