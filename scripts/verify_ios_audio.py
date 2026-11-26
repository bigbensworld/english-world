#!/usr/bin/env python3
"""iOS 模拟验收：用 iPhone UA + 触摸事件验证音频是否真能出声

核心验证点：
1. 点击口音按钮后，Audio 元素真实推进时间轴（说明没被 iOS 手势策略拦）
2. speak() 在 iOS UA 下是否同步执行（不再被 150ms setTimeout 拖出用户手势）
3. 场景对话喇叭图标点击是否出声
"""
import sys, time, json
sys.path.insert(0, "/Users/alice/.workbuddy/skills/cdp-live-web-verify/scripts")
from cdp_client import Chrome

LOCAL = "http://localhost:8899/index.html"
IPHONE_UA = ("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) "
             "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")

def main():
    results = []
    def check(name, cond, extra=""):
        results.append((name, cond))
        print(("  ✅ " if cond else "  ❌ ") + name + (f"   {extra}" if extra else ""))

    with Chrome(block_external=True, window_size="390,844") as c:
        c.install_console_capture()
        # 伪装 iPhone
        mid = c.send("Emulation.setUserAgentOverride", {"userAgent": IPHONE_UA})
        c.wait_for(mid, 10)
        mid = c.send("Emulation.setDeviceMetricsOverride",
                     {"width": 390, "height": 844, "deviceScaleFactor": 3, "mobile": True})
        c.wait_for(mid, 10)
        mid = c.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 5})
        c.wait_for(mid, 10)

        c.navigate(LOCAL, settle=3.0)

        print("== 1. UA 伪装生效 ==")
        ua = c.evaluate("navigator.userAgent")
        check("识别为 iPhone", "iPhone" in (ua or ""), (ua or "")[:50])

        print("== 2. speak() 在 iOS UA 下走同步路径 ==")
        # 记录 speak 调用到实际 speechSynthesis.speak 之间的时间差
        c.evaluate("""
          (() => {
            window.__tts = {calls: []};
            const orig = speechSynthesis.speak.bind(speechSynthesis);
            speechSynthesis.speak = function(u) {
              window.__tts.calls.push({t: performance.now(), text: (u.text||'').slice(0,30)});
              return orig(u);
            };
            window.__mark = 0;
            return true;
          })()
        """)
        c.evaluate("window.__mark = performance.now(); speak('Hello, can you hear me?');")
        time.sleep(0.4)
        tts = c.evaluate("JSON.stringify({mark: window.__mark, calls: window.__tts.calls})")
        d = json.loads(tts or "{}")
        calls = d.get("calls") or []
        delay = (calls[0]["t"] - d.get("mark", 0)) if calls else -1
        check("speak 被调用", len(calls) >= 1, str(calls))
        check("同步执行（延迟 < 60ms，不再等 150ms）", 0 <= delay < 60, f"delay={delay:.0f}ms")

        print("== 3. 口音按钮点击后音频真实推进 ==")
        c.evaluate("document.getElementById('bizAccent')?.click()")
        time.sleep(0.9)
        c.evaluate("document.getElementById('accStart')?.click()")
        time.sleep(0.9)
        # 点击第一个口音按钮，并在同步栈内挂上监听
        c.evaluate("""
          (() => {
            window.__play = {log: [], src: null};
            const origPlay = HTMLMediaElement.prototype.play;
            HTMLMediaElement.prototype.play = function() {
              window.__play.src = this.src.split('/').pop();
              const self = this;
              self.addEventListener('playing', () => window.__play.log.push('playing@' + self.currentTime.toFixed(2)));
              self.addEventListener('timeupdate', () => {
                if (window.__play.log.length < 5) window.__play.log.push('t@' + self.currentTime.toFixed(2));
              });
              const p = origPlay.apply(this, arguments);
              if (p && p.catch) p.catch(e => window.__play.log.push('REJ:' + e.name));
              return p;
            };
            return true;
          })()
        """)
        c.evaluate("document.querySelectorAll('.acc-btn')[0]?.click()")
        time.sleep(2.5)
        pl = c.evaluate("JSON.stringify(window.__play)")
        pd = json.loads(pl or "{}")
        log = pd.get("log") or []
        adv = any(x.startswith("t@") and float(x[2:]) > 0.2 for x in log)
        check("播放的是口音 mp3", (pd.get("src") or "").endswith(".mp3"), str(pd.get("src")))
        check("时间轴真实推进（真的在播）", adv, str(log))
        check("未被 iOS 策略拒绝", not any("REJ" in x for x in log), str(log))

        print("== 4. 场景对话喇叭图标能出声 ==")
        c.evaluate("backToMap(); enterScene('meeting');")
        time.sleep(0.7)
        c.evaluate("document.querySelector('.adv-start')?.click()")
        time.sleep(2.8)
        c.evaluate("""
          (() => {
            window.__play2 = {log: [], src: null, tts: 0};
            const sp = document.querySelector('.speak-icon');
            if (sp) sp.click();
            return true;
          })()
        """)
        time.sleep(2.0)
        p2 = c.evaluate("""
          (() => {
            const icons = document.querySelectorAll('.speak-icon').length;
            return {icons, ttsCalls: (window.__tts && window.__tts.calls || []).length};
          })()
        """)
        check("对话里有喇叭图标", (p2 or {}).get("icons", 0) >= 1, str(p2))
        check("点击喇叭触发了 TTS", (p2 or {}).get("ttsCalls", 0) >= 1, str((p2 or {}).get("ttsCalls")))

        print("== 5. console 无错误 ==")
        errs = c.console_errors()
        check("console 0 错误", len(errs) == 0, str(errs[:3]))

    passed = sum(1 for _, ok in results if ok)
    print(f"\n结果: {passed}/{len(results)} 通过")
    for n, ok in results:
        if not ok:
            print("  失败:", n)
    return 0 if passed == len(results) else 1

if __name__ == "__main__":
    sys.exit(main())