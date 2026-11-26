#!/usr/bin/env python3
"""商务英语模块截图（视觉验收）"""
import sys, time, base64, os
sys.path.insert(0, "/Users/alice/.workbuddy/skills/cdp-live-web-verify/scripts")
from cdp_client import Chrome

BASE = "http://localhost:8899/index.html"
OUT = "/Users/alice/WorkBuddy/3/english-world/docs/shots"
os.makedirs(OUT, exist_ok=True)

def shot(c, name):
    mid = c.send("Page.captureScreenshot", {"format": "png", "captureBeyondViewport": False})
    msg = c.wait_for(mid, 30) or {}
    data = (msg.get("result") or {}).get("data")
    if not data:
        print("no data", name); return
    open(f"{OUT}/{name}.png", "wb").write(base64.b64decode(data))
    print("saved", name)

def main():
    with Chrome(block_external=True, window_size="1440,1000") as c:
        c.install_console_capture()
        c.navigate(BASE, settle=2.5)
        c.send("Emulation.setDeviceMetricsOverride",
               {"width": 1440, "height": 1000, "deviceScaleFactor": 1, "mobile": False})
        time.sleep(0.6)
        shot(c, "biz-home-desktop")

        # 口音听力列表
        c.evaluate("document.getElementById('bizAccent').click()")
        time.sleep(1.2)
        shot(c, "biz-accent-list")

        # 答题页（听过一个口音后）
        c.evaluate("document.getElementById('accStart').click()")
        time.sleep(0.9)
        c.evaluate("document.querySelectorAll('.acc-btn')[0].click()")
        time.sleep(0.9)
        shot(c, "biz-accent-question")

        # 答错后的教学卡
        c.evaluate("""
          (() => {
            const opts = [...document.querySelectorAll('.acc-opt')];
            const wrong = opts.find(o => o.textContent.includes('5,000'));
            (wrong || opts[0]).click();
            return true;
          })()
        """)
        time.sleep(0.6)
        shot(c, "biz-accent-teach")

        # 会议室
        c.evaluate("backToMap(); enterScene('meeting');")
        time.sleep(0.8)
        shot(c, "biz-meeting-start")
        c.evaluate("document.querySelector('.adv-start')?.click()")
        time.sleep(2.8)
        shot(c, "biz-meeting-chat")

        # 移动端
        c.send("Emulation.setDeviceMetricsOverride",
               {"width": 390, "height": 844, "deviceScaleFactor": 2, "mobile": True})
        c.evaluate("backToMap()")
        time.sleep(0.8)
        shot(c, "biz-home-mobile")
        c.evaluate("document.getElementById('bizAccent').click()")
        time.sleep(1.0)
        c.evaluate("document.getElementById('accStart').click()")
        time.sleep(0.9)
        shot(c, "biz-accent-mobile")

    print("done")

if __name__ == "__main__":
    main()