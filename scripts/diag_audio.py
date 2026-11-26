#!/usr/bin/env python3
"""诊断音频播放链路：点击后 Audio 元素是否真正在走时间轴"""
import sys, time, json
sys.path.insert(0, "/Users/alice/.workbuddy/skills/cdp-live-web-verify/scripts")
from cdp_client import Chrome

URL = "https://english-world.pages.dev/index.html"

def main():
    with Chrome(block_external=False, window_size="1440,1000") as c:
        c.install_console_capture()
        # 注入错误捕获
        c.navigate(URL, settle=3.0)
        c.evaluate("""
          (() => {
            window.__diag = {playCalls: [], errors: [], speaks: []};
            const origPlay = HTMLMediaElement.prototype.play;
            HTMLMediaElement.prototype.play = function() {
              const p = origPlay.apply(this, arguments);
              const rec = {src: this.src.split('/').pop(), state: 'pending'};
              window.__diag.playCalls.push(rec);
              p.then(() => { rec.state = 'resolved'; })
               .catch(e => { rec.state = 'rejected: ' + e.name + ' ' + e.message; });
              return p;
            };
            const origSpeak = window.speechSynthesis && speechSynthesis.speak.bind(speechSynthesis);
            if (origSpeak) {
              speechSynthesis.speak = function(u) {
                window.__diag.speaks.push({text: (u.text||'').slice(0,40), lang: u.lang, rate: u.rate});
                return origSpeak(u);
              };
            }
            return true;
          })()
        """)

        # 进入口音页
        c.evaluate("document.getElementById('bizAccent')?.click()")
        time.sleep(1.0)
        c.evaluate("document.getElementById('accStart')?.click()")
        time.sleep(0.9)

        print("=== 点击第 1 个口音按钮（尼日利亚）===")
        c.evaluate("document.querySelectorAll('.acc-btn')[0]?.click()")
        time.sleep(2.0)

        diag = c.evaluate("JSON.stringify(window.__diag)") or "{}"
        print("play 调用:", json.dumps(json.loads(diag).get("playCalls"), ensure_ascii=False, indent=1))
        print("speak 调用:", json.dumps(json.loads(diag).get("speaks"), ensure_ascii=False, indent=1))

        state = c.evaluate("""
          (() => {
            const a = window.accentAudio;
            if (!a) return {exists: false};
            return {
              exists: true, src: a.src.split('/').pop(),
              paused: a.paused, currentTime: a.currentTime, duration: a.duration,
              volume: a.volume, muted: a.muted, readyState: a.readyState,
              error: a.error ? a.error.code + ':' + a.error.message : null,
            };
          })()
        """)
        print("\n=== accentAudio 元素状态 ===")
        print(json.dumps(state, ensure_ascii=False, indent=1))

        # 检查 speechSynthesis 可用语音
        voices = c.evaluate("""
          (() => {
            const vs = speechSynthesis.getVoices();
            const en = vs.filter(v => v.lang && v.lang.startsWith('en'));
            return {total: vs.length, enCount: en.length, sample: en.slice(0,3).map(v=>v.name+'|'+v.lang)};
          })()
        """)
        print("\n=== speechSynthesis 语音 ===")
        print(json.dumps(voices, ensure_ascii=False, indent=1))

        errs = c.console_errors()
        print(f"\nconsole 错误 {len(errs)} 条")
        for e in errs[:6]:
            print("  !", e)

if __name__ == "__main__":
    main()