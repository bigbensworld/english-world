#!/usr/bin/env python3
"""用真实有界面 Chrome 验证声音检测面板 + speakSlow 覆盖修复"""
import sys, time, json
sys.path.insert(0, "/Users/alice/.workbuddy/skills/cdp-live-web-verify/scripts")
from cdp_real import Chrome

BASE = "http://localhost:8899/index.html"

def main():
    results = []
    def check(name, cond, extra=""):
        results.append((name, cond))
        print(("  ✅ " if cond else "  ❌ ") + name + (f"   {extra}" if extra else ""))

    with Chrome(block_external=True, window_size="1280,900") as c:
        c.install_console_capture()
        c.navigate(BASE, settle=3.0)

        print("== 1. speakSlow 覆盖是否已修 ==")
        info = c.evaluate("""
          (() => {
            const src = speakSlow.toString();
            return {
              hasSetTimeout: /setTimeout/.test(src),
              hasIsApple: /isApple/.test(src),
              // 判断当前生效的是哪个版本：修好的版本含 isApple 判断
            };
          })()
        """)
        print("   ", info)
        check("生效的 speakSlow 是修复版（含平台判断）",
              isinstance(info, dict) and info.get("hasIsApple") is True, str(info))

        print("\n== 2. 声音检测面板 ==")
        has_btn = c.evaluate("!!document.getElementById('btnAudioCheck')")
        check("顶部有「声音检测」按钮", has_btn is True)

        c.evaluate("document.getElementById('btnAudioCheck').click()")
        time.sleep(0.6)
        vis = c.evaluate("!document.getElementById('audioCheckOverlay').classList.contains('hidden')")
        check("面板能打开", vis is True)

        # 等检测跑完（mp3 测试约需 2s）
        time.sleep(4.0)
        out = c.evaluate("document.getElementById('audioCheckOut').innerText")
        print("   面板输出：")
        for line in (out or "").split("\n"):
            if line.strip():
                print("     ", line.strip())
        check("显示浏览器信息", "浏览器" in (out or ""))
        check("显示语音引擎状态", "语音引擎" in (out or ""))
        check("显示 mp3 声波结果", "声波" in (out or ""))
        check("声波电平 > 0（真的出声）", "电平 0.0" not in (out or "") and "❌" not in (out or ""), (out or "")[:100])

        print("\n== 3. 口音按钮真实出声（波形验证）==")
        c.evaluate("document.getElementById('audioCheckOverlay').classList.add('hidden')")
        c.evaluate("document.getElementById('bizAccent').click()")
        time.sleep(1.0)
        c.evaluate("document.getElementById('accStart').click()")
        time.sleep(0.9)
        c.evaluate("document.querySelectorAll('.acc-btn')[0].click()")
        time.sleep(2.5)
        st = c.evaluate("""
          (() => {
            const a = (typeof accentAudio !== 'undefined') ? accentAudio : null;
            if (!a) return {found: false};
            return {found: true, src: (a.src||'').split('/').pop(), t: +a.currentTime.toFixed(2),
                    paused: a.paused, vol: a.volume, muted: a.muted};
          })()
        """)
        print("   ", st)
        check("口音音频正在播放（时间轴推进）",
              isinstance(st, dict) and st.get("found") and not st.get("paused") and (st.get("t") or 0) > 0.3, str(st))

        print("\n== 4. 桌面回归 ==")
        c.evaluate("backToMap()")
        time.sleep(0.5)
        tabs = c.evaluate("document.querySelectorAll('.home-tab').length")
        check("首页 4 个 Tab 正常", tabs == 4, str(tabs))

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