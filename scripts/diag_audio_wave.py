#!/usr/bin/env python3
"""真实 Chrome（有界面 + 真实声卡）验证音频是否真的出声

核心手段：把 Audio 元素接到 AudioContext 的 AnalyserNode，
实时读取 RMS 电平。如果有真实波形（RMS > 阈值），说明音频通道真的在工作；
如果 RMS 恒为 0，说明被静音/被拦/解码失败。

这是唯一能区分「play() 成功」和「真的出声」的方法。
"""
import sys, time, json
sys.path.insert(0, "/tmp")
os_path = "/Users/alice/.workbuddy/skills/cdp-live-web-verify/scripts"
sys.path.insert(0, os_path)

from cdp_real import Chrome

URL = "https://english-world.pages.dev/index.html"

PROBE_JS = """
(() => {
  window.__ac = new (window.AudioContext || window.webkitAudioContext)();
  window.__analyser = window.__ac.createAnalyser();
  window.__analyser.fftSize = 2048;
  window.__levels = [];
  window.__attach = (mediaEl) => {
    try {
      if (!window.__src) {
        window.__src = window.__ac.createMediaElementSource(mediaEl);
        window.__src.connect(window.__analyser);
        window.__analyser.connect(window.__ac.destination);
      }
      return true;
    } catch (e) { return 'attach-fail: ' + e.message; }
  };
  window.__measure = (ms) => new Promise((resolve) => {
    const buf = new Uint8Array(window.__analyser.fftSize);
    let peak = 0, n = 0;
    const t0 = performance.now();
    const tick = () => {
      window.__analyser.getByteTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = (buf[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / buf.length);
      if (rms > peak) peak = rms;
      n++;
      if (performance.now() - t0 < ms) requestAnimationFrame(tick);
      else resolve({peak: +peak.toFixed(5), samples: n, ctxState: window.__ac.state});
    };
    tick();
  });
  return {ctxState: window.__ac.state, voices: (speechSynthesis.getVoices()||[]).length};
})()
"""

def main():
    results = []
    def check(name, cond, extra=""):
        results.append((name, cond))
        print(("  ✅ " if cond else "  ❌ ") + name + (f"   {extra}" if extra else ""))

    with Chrome(block_external=False, window_size="1280,900") as c:
        c.install_console_capture()
        c.navigate(URL, settle=3.5)

        print("== 1. AudioContext 初始化 ==")
        info = c.evaluate(PROBE_JS)
        print("   ", info)
        check("AudioContext 存在", isinstance(info, dict) and "ctxState" in info, str(info))

        print("\n== 2. 口音 mp3：真实声波电平 ==")
        # 直接用页面上下文测：建一个未接入的 Audio，绕过 createMediaElementSource 限制
        lvl = c.evaluate("""
          (async () => {
            const ac = new (window.AudioContext || window.webkitAudioContext)();
            await ac.resume();
            const el = new Audio('audio/accent/qty1_ng.mp3');
            el.crossOrigin = 'anonymous';
            el.volume = 1;
            const src = ac.createMediaElementSource(el);
            const an = ac.createAnalyser();
            an.fftSize = 2048;
            src.connect(an);
            an.connect(ac.destination);
            try { await el.play(); } catch (e) { return {err: 'play-fail: ' + e.name}; }
            const buf = new Uint8Array(an.fftSize);
            let peak = 0;
            const t0 = performance.now();
            while (performance.now() - t0 < 2500) {
              an.getByteTimeDomainData(buf);
              let sum = 0;
              for (let i = 0; i < buf.length; i++) {
                const v = (buf[i] - 128) / 128; sum += v * v;
              }
              const rms = Math.sqrt(sum / buf.length);
              if (rms > peak) peak = rms;
              await new Promise(r => setTimeout(r, 50));
            }
            const st = {peak: +peak.toFixed(5), dur: +el.duration.toFixed(2),
                        t: +el.currentTime.toFixed(2), paused: el.paused,
                        ctx: ac.state, muted: el.muted, vol: el.volume};
            el.pause();
            return st;
          })()
        """, await_promise=True)
        print("   ", lvl)
        ok_wave = isinstance(lvl, dict) and (lvl.get("peak") or 0) > 0.001
        check("mp3 真实输出波形（RMS > 0.001）", ok_wave, str(lvl))
        check("AudioContext 未被挂起", isinstance(lvl, dict) and lvl.get("ctx") == "running",
              str(lvl.get("ctx") if isinstance(lvl, dict) else lvl))

        print("\n== 3. speechSynthesis 真实发声 ==")
        tts = c.evaluate("""
          (async () => {
            const log = [];
            speechSynthesis.cancel();
            await new Promise(r => setTimeout(r, 300));
            const vs = speechSynthesis.getVoices() || [];
            const en = vs.find(v => /^en-US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang));
            const u = new SpeechSynthesisUtterance('Testing one two three.');
            u.lang = 'en-US';
            u.voice = en || null;
            u.volume = 1;
            u.rate = 0.9;
            await new Promise((resolve) => {
              u.onstart = () => log.push('start');
              u.onboundary = () => { if (log.length < 6) log.push('boundary'); };
              u.onend = () => { log.push('end'); resolve(); };
              u.onerror = (e) => { log.push('error:' + e.error); resolve(); };
              speechSynthesis.speak(u);
              setTimeout(resolve, 6000);
            });
            return {log, voice: en ? en.name : null, totalVoices: vs.length,
                    speaking: speechSynthesis.speaking};
          })()
        """, await_promise=True)
        print("   ", tts)
        ok_tts = isinstance(tts, dict) and "start" in (tts.get("log") or [])
        check("TTS 真的开始发声（有 start 事件）", ok_tts, str(tts.get("log") if isinstance(tts, dict) else tts))

        errs = c.console_errors()
        print(f"\nconsole 错误 {len(errs)}")
        for e in errs[:6]:
            print("  !", e)

    passed = sum(1 for _, ok in results if ok)
    print(f"\n{'='*50}\n真实 Chrome 验证: {passed}/{len(results)} 通过")
    for n, ok in results:
        if not ok:
            print("  失败:", n)
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())