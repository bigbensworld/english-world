#!/usr/bin/env python3
"""深度诊断：① mp3 播放是否真的推进时间轴 ② Web Speech 是否触发 onstart ③ 音量与静音状态"""
import sys, time, json
sys.path.insert(0, "/Users/alice/.workbuddy/skills/cdp-live-web-verify/scripts")
from cdp_client import Chrome

URL = "https://english-world.pages.dev/index.html"

def main():
    with Chrome(block_external=False, window_size="1440,1000") as c:
        c.install_console_capture()
        c.navigate(URL, settle=3.0)

        print("=== 1. mp3 真实解码 + 播放推进 ===")
        c.evaluate("""
          (() => {
            window.__t = {log: []};
            const a = new Audio('audio/accent/qty1_ng.mp3');
            window.__a = a;
            a.volume = 1;
            a.addEventListener('playing', () => window.__t.log.push('playing@' + a.currentTime.toFixed(2)));
            a.addEventListener('timeupdate', () => {
              if (window.__t.log.length < 6) window.__t.log.push('timeupdate@' + a.currentTime.toFixed(2));
            });
            a.addEventListener('ended', () => window.__t.log.push('ended@' + a.currentTime.toFixed(2)));
            a.addEventListener('error', () => window.__t.log.push('ERROR ' + (a.error && a.error.code)));
            a.play().then(() => window.__t.log.push('play-resolved')).catch(e => window.__t.log.push('play-rej ' + e.name));
            return true;
          })()
        """)
        time.sleep(3.0)
        r = c.evaluate("""
          (() => {
            const a = window.__a;
            return {log: window.__t.log, paused: a.paused, t: a.currentTime, dur: a.duration,
                    ready: a.readyState, err: a.error ? a.error.code : null};
          })()
        """)
        print(json.dumps(r, ensure_ascii=False, indent=1))

        print("\n=== 2. Web Speech 是否真的发声（onstart/onend）===")
        c.evaluate("""
          (() => {
            window.__s = {log: []};
            speechSynthesis.cancel();
            setTimeout(() => {
              const u = new SpeechSynthesisUtterance('This is a test of the speech engine.');
              u.lang = 'en-US';
              u.rate = 0.9;
              u.onstart = () => window.__s.log.push('onstart');
              u.onboundary = () => { if (window.__s.log.length < 8) window.__s.log.push('boundary'); };
              u.onend = () => window.__s.log.push('onend');
              u.onerror = (e) => window.__s.log.push('onerror:' + e.error);
              window.__u = u;
              speechSynthesis.speak(u);
              try { speechSynthesis.resume(); } catch(_) {}
            }, 200);
            return true;
          })()
        """)
        time.sleep(4.0)
        s = c.evaluate("""
          (() => ({
            log: window.__s.log,
            speaking: speechSynthesis.speaking,
            pending: speechSynthesis.pending,
            paused: speechSynthesis.paused,
            voice: window.__u ? (window.__u.voice ? window.__u.voice.name : 'null') : 'no-u',
          }))()
        """)
        print(json.dumps(s, ensure_ascii=False, indent=1))

        print("\n=== 3. 实际进入答题页点喇叭，看 accentAudio 是否推进 ===")
        c.evaluate("document.getElementById('bizAccent')?.click()")
        time.sleep(1.0)
        c.evaluate("document.getElementById('accStart')?.click()")
        time.sleep(0.9)
        c.evaluate("document.querySelectorAll('.acc-btn')[1]?.click()")  # 肯尼亚
        time.sleep(1.5)
        # accentAudio 是 let 声明，挂在模块作用域；用间接方式看页面里所有 Audio 实例不现实，
        # 改看按钮状态与是否触发了 TTS 回退
        st = c.evaluate("""
          (() => {
            const btns = [...document.querySelectorAll('.acc-btn')];
            return {playing: btns.map(b => b.classList.contains('playing')),
                    hint: (document.getElementById('accHint')||{}).innerText};
          })()
        """)
        print(json.dumps(st, ensure_ascii=False, indent=1))

        errs = c.console_errors()
        print(f"\nconsole 错误 {len(errs)} 条:", errs[:4])

if __name__ == "__main__":
    main()