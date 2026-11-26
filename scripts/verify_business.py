#!/usr/bin/env python3
"""商务英语模块 CDP 验收：商务 Tab / 口音听力全链路 / 会议室场景"""
import sys, time, json
sys.path.insert(0, "/Users/alice/.workbuddy/skills/cdp-live-web-verify/scripts")
from cdp_client import Chrome

BASE = "http://localhost:8899/index.html"

def main():
    results = []
    def check(name, cond, extra=""):
        results.append((name, cond))
        print(("  ✅ " if cond else "  ❌ ") + name + (f"  {extra}" if extra and not cond else ""))

    with Chrome(block_external=True) as c:
        c.install_console_capture()
        c.navigate(BASE, settle=2.5)

        print("== 1. 商务 Tab 为默认首页 ==")
        txt = c.text()
        check("首页存在「💼 商务英语」Tab", "商务英语" in txt)
        check("默认落在商务面板", "跟非洲、俄罗斯、东南亚客户开会" in txt)
        check("渲染口音听力入口卡", "口音听力" in txt)
        check("入口卡显示 8 题进度", "0/8 题已通过" in txt or "0/8" in txt)
        check("渲染会议室场景卡", "视频会议" in txt)

        print("== 2. 数据注入主引擎 ==")
        info = c.evaluate("""
          (() => ({
            scenes: typeof SCENES !== 'undefined' ? SCENES.length : -1,
            hasMeeting: typeof SCENES !== 'undefined' && !!SCENES.find(s=>s.id==='meeting'),
            groups: typeof SCENE_GROUPS !== 'undefined' ? SCENE_GROUPS.length : -1,
            bizFirst: typeof SCENE_GROUPS !== 'undefined' && SCENE_GROUPS[0].id === 'business',
            accents: typeof ACCENTS !== 'undefined' ? ACCENTS.length : -1,
            items: typeof ACCENT_ITEMS !== 'undefined' ? ACCENT_ITEMS.length : -1,
          }))()
        """)
        check("SCENES 已注入会议场景", info.get("hasMeeting") is True, str(info))
        check("商务分组置顶", info.get("bizFirst") is True)
        check("五种口音", info.get("accents") == 5, str(info.get("accents")))
        check("八道口音题", info.get("items") == 8, str(info.get("items")))

        print("== 3. 进入口音听力 ==")
        c.evaluate("document.getElementById('bizAccent').click()")
        time.sleep(1.0)
        txt = c.text()
        check("口音世界标题", "口音听力" in txt and "Accent Lab" in txt)
        check("列出全部 8 题", txt.count("🎧") >= 8, str(txt.count("🎧")))
        check("五国图例齐全", all(n in txt for n in ["尼日利亚", "肯尼亚", "俄罗斯", "新加坡", "印度"]))

        print("== 4. 答题页：必须先听再答 ==")
        c.evaluate("document.getElementById('accStart').click()")
        time.sleep(0.8)
        txt = c.text()
        check("进入第 1 题", "1/8" in txt)
        check("五国音色按钮渲染", txt.count("听") >= 5)
        check("未听时选项上锁", "先听一个口音" in txt)

        print("== 5. 音频真实可播放 ==")
        # 异步加载元数据：先起任务，再轮询结果（CDP evaluate 不 await Promise）
        c.evaluate("""
          (() => {
            window.__accAudio = {state: 'loading', dur: 0};
            const a = new Audio('audio/accent/qty1_ng.mp3');
            a.preload = 'metadata';
            a.onloadedmetadata = () => { window.__accAudio = {state: 'ok', dur: a.duration}; };
            a.onerror = () => { window.__accAudio = {state: 'error', dur: 0}; };
            return true;
          })()
        """)
        audio = {}
        for _ in range(20):
            time.sleep(0.3)
            audio = c.evaluate("window.__accAudio") or {}
            if audio.get("state") != "loading":
                break
        ok_audio = audio.get("state") == "ok" and float(audio.get("dur") or 0) > 0.5
        check("尼日利亚音频可加载且有音轨", ok_audio, str(audio))

        print("== 6. 点口音后解锁选项 ==")
        c.evaluate("document.querySelectorAll('.acc-btn')[0].click()")
        time.sleep(0.7)
        has_opts = c.evaluate("document.querySelectorAll('.acc-opt').length")
        check("选项已解锁（3 个）", has_opts == 3, str(has_opts))

        print("== 7. 答对/答错的教学反馈 ==")
        # 选错误项
        c.evaluate("""
          (() => {
            const opts = [...document.querySelectorAll('.acc-opt')];
            const wrong = opts.find(o => o.textContent.includes('5,000'));
            (wrong || opts[0]).click();
            return true;
          })()
        """)
        time.sleep(0.5)
        txt = c.text()
        check("答错显示教学卡", "再听一次" in txt)
        check("答错解释听错原因", "听错点" in txt or "fifteen" in txt)
        check("显示原句", "fifteen thousand" in txt)

        print("== 8. 下一题 & 结果页 ==")
        c.evaluate("document.getElementById('accNext').click()")
        time.sleep(0.6)
        txt = c.text()
        check("进入第 2 题", "2/8" in txt)

        nav = c.evaluate("""
          (() => {
            // 连跳到结果页
            let guard = 0;
            while (document.getElementById('accSkip') && guard++ < 20) {
              document.getElementById('accSkip').click();
            }
            return document.body.innerText.includes('训练结果');
          })()
        """)
        time.sleep(0.4)
        txt = c.text()
        check("结果页出现", "训练结果" in txt or bool(nav))
        check("结果页有百分比", "%" in txt)

        print("== 9. 会议室场景可进入 ==")
        c.evaluate("backToMap()")
        time.sleep(0.6)
        c.evaluate("enterScene('meeting')")
        time.sleep(2.6)  # 打字动画 900ms + 台词 + 选项 600ms
        txt = c.text()
        check("进入会议室剧情", "视频会议" in txt)
        check("渲染第 1 轮标题", "第 1 次会议" in txt)
        check("三个轮次标签", "听不清怎么办" in txt and "报价与还价" in txt)

        print("== 10. 会议室可正常答题 ==")
        # 场景页先要「开始剧情」，再等台词与选项渲染
        c.evaluate("""
          (() => {
            const b = document.querySelector('.adv-start');
            if (b) { b.click(); return true; }
            return false;
          })()
        """)
        time.sleep(2.6)
        txt = c.text()
        opts = c.evaluate("document.querySelectorAll('.adv-opt').length")
        check("开始剧情后渲染 NPC 台词", "Emeka" in txt)
        check("渲染出可选项（3 个）", opts == 3, str(opts))
        check("显示任务提示", "🎯" in txt)

        print("== 11. console 无报错 ==")
        errs = c.console_errors() if hasattr(c, "console_errors") else []
        check("console 0 错误", len(errs) == 0, str(errs[:3]))

    passed = sum(1 for _, ok in results if ok)
    total = len(results)
    print(f"\n结果: {passed}/{total} 通过")
    if passed < total:
        print("失败项：")
        for n, ok in results:
            if not ok:
                print("  -", n)
    return 0 if passed == total else 1

if __name__ == "__main__":
    sys.exit(main())