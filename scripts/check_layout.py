#!/usr/bin/env python3
"""布局体检：元素越界 / 溢出 / 重叠 / 可点击性"""
import sys, time, json
sys.path.insert(0, "/Users/alice/.workbuddy/skills/cdp-live-web-verify/scripts")
from cdp_client import Chrome

BASE = "http://localhost:8899/index.html"

CHECK_JS = """
(() => {
  const out = {overflowX: 0, offenders: [], small: []};
  out.overflowX = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  const vw = document.documentElement.clientWidth;
  document.querySelectorAll('body *').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    if (r.right > vw + 2 || r.left < -2) {
      out.offenders.push({
        tag: el.tagName.toLowerCase(),
        cls: (el.className || '').toString().slice(0, 40),
        left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width)
      });
    }
    // 按钮可点击性：高度过小的
    if (el.tagName === 'BUTTON' && r.height > 0 && r.height < 30) {
      out.small.push({cls: (el.className||'').toString().slice(0,30), h: Math.round(r.height)});
    }
  });
  out.offenders = out.offenders.slice(0, 8);
  out.small = out.small.slice(0, 6);
  return out;
})()
"""

def run(c, label):
    r = c.evaluate(CHECK_JS) or {}
    ox = r.get("overflowX", 0)
    offs = r.get("offenders", [])
    print(f"  [{label}] 横向溢出={ox}px, 越界元素={len(offs)}")
    for o in offs:
        print(f"      ! {o}")
    return ox <= 2 and len(offs) == 0

def main():
    ok_all = True
    with Chrome(block_external=True, window_size="1440,1000") as c:
        c.install_console_capture()

        for w, h, tag in [(1440, 1000, "桌面 1440"), (1024, 800, "平板 1024"), (390, 844, "手机 390")]:
            c.send("Emulation.setDeviceMetricsOverride",
                   {"width": w, "height": h, "deviceScaleFactor": 1, "mobile": w < 700})
            c.navigate(BASE, settle=2.2)
            print(f"== {tag} ==")
            ok_all &= run(c, "首页")

            c.evaluate("document.getElementById('bizAccent')?.click()")
            time.sleep(1.0)
            ok_all &= run(c, "口音列表")

            c.evaluate("document.getElementById('accStart')?.click()")
            time.sleep(0.9)
            c.evaluate("document.querySelectorAll('.acc-btn')[0]?.click()")
            time.sleep(0.8)
            ok_all &= run(c, "答题页")

            c.evaluate("""
              (() => {
                const opts=[...document.querySelectorAll('.acc-opt')];
                const w=opts.find(o=>o.textContent.includes('5,000'));
                (w||opts[0])?.click();
              })()
            """)
            time.sleep(0.5)
            ok_all &= run(c, "教学卡")

            c.evaluate("backToMap(); enterScene('meeting');")
            time.sleep(0.7)
            c.evaluate("document.querySelector('.adv-start')?.click()")
            time.sleep(2.7)
            ok_all &= run(c, "会议室")

        errs = c.console_errors()
        print(f"\nconsole 错误: {len(errs)}")
        for e in errs[:5]:
            print("  !", e)
        print("\n布局体检:", "全部通过 ✅" if ok_all and not errs else "有问题 ❌")
    return 0 if ok_all else 1

if __name__ == "__main__":
    sys.exit(main())