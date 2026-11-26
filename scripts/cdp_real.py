#!/usr/bin/env python3
"""
cdp_client.py —— 零依赖的 Chrome DevTools Protocol 客户端 + 线上页面行为验证工具。

为什么存在：WorkBuddy 沙箱里通常没有 playwright / puppeteer；本模块只用标准库，
直接对 Chrome 的 /json/version 与 /json/new 端点做 HTTP 调用，再手写 WebSocket
握手与帧编解码，因此无需 npm/pip 安装任何东西即可驱动 headless Chrome。

典型用途：验证「线上站点的真实运行时行为」——注入 localStorage 存档、导航、读 DOM、
读控制台错误、断言渲染结果。适合验证「本地跑不起来（缺 key/依赖）但线上能跑」的页面。

用法（作为库）：
    from cdp_client import Chrome, HUD_RE
    with Chrome() as c:
        c.navigate("https://example.com/game")
        c.seed_local_storage("my-key", {"state": {...}, "version": 4})
        c.navigate("https://example.com/game?levelMin=21&levelMax=40")
        hud = c.extract(r"(\\d+)\\s*/\\s*(\\d+)")
        assert hud == "25/40", hud

关键坑（都踩过）：
  - 新版 Chrome(>=153) 的 /json/new 必须用 PUT，GET 返回 405。
  - 验证线上站**不能**用 --host-resolver-rules 把域名指向 127.0.0.1（会把线上域名也
    劫持成 chrome-error）。要拦截外域才用 host-resolver-rules；直连线上用
    --proxy-server=direct:// --proxy-bypass-list=*。
  - 本地 vite preview 的页面若依赖 Clerk 等需要环境变量的库，会因缺 key 而空白；
    这类页面必须走线上验证。
"""

import base64
import json
import os
import shutil
import socket
import struct
import subprocess
import sys
import tempfile
import time
import urllib.request
from urllib.parse import urlparse

CHROME_CANDIDATES = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
]


def find_chrome():
    for p in CHROME_CANDIDATES:
        if os.path.exists(p):
            return p
    raise RuntimeError(
        "未找到 Chrome/Chromium 可执行文件；请设置 CHROME 环境变量指向二进制路径。"
    )


def _free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


class Chrome:
    """headless Chrome 会话，暴露 navigate / evaluate / seed_local_storage 等方法。"""

    def __init__(self, chrome_path=None, window_size="1280,900",
                 block_external=False, extra_args=None, verbose=False):
        """
        block_external: True 时把所有外域请求都拦截到 127.0.0.1（仅用于「本地起的站」，
                        不要用于验证线上站，否则线上域名本身会被劫持成 chrome-error）。
        """
        self.chrome = chrome_path or os.environ.get("CHROME") or find_chrome()
        self.window_size = window_size
        self.block_external = block_external
        self.extra_args = extra_args or []
        self.verbose = verbose
        self.port = None
        self.profile = None
        self.proc = None
        self.sock = None
        self._id = 0

    # ---------- 生命周期 ----------

    def __enter__(self):
        self.start()
        return self

    def __exit__(self, *exc):
        self.stop()
        return False

    def start(self):
        self.port = _free_port()
        self.profile = tempfile.mkdtemp(prefix="cdp-")
        args = [
            self.chrome,
            "--autoplay-policy=document-user-activation-required",
            f"--remote-debugging-port={self.port}",
            f"--user-data-dir={self.profile}",
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-gpu",
            "--disable-dev-shm-usage",
            "--no-sandbox",
            f"--window-size={self.window_size}",
            "about:blank",
        ]
        if self.block_external:
            # 仅用于拦截外域、只访问本地起的站时使用。
            args.insert(-1, "--host-resolver-rules=MAP * 127.0.0.1")
        else:
            # 直连模式：绕过任何系统代理，确保能访问线上站。
            args.insert(-1, "--proxy-server=direct://")
            args.insert(-1, "--proxy-bypass-list=*")
        args[-1:-1] = self.extra_args

        self.proc = subprocess.Popen(
            args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
        )

        # 等待 CDP 就绪
        deadline = time.time() + 30
        while time.time() < deadline:
            try:
                urllib.request.urlopen(
                    f"http://127.0.0.1:{self.port}/json/version", timeout=5
                ).read()
                break
            except Exception:
                time.sleep(0.25)
        else:
            raise RuntimeError("CDP 未在 30s 内就绪")

        self._open_tab()
        self.send("Page.enable")
        self.send("Runtime.enable")
        return self

    def stop(self):
        try:
            if self.sock:
                self.sock.close()
        except Exception:
            pass
        if self.proc:
            self.proc.terminate()
            try:
                self.proc.wait(timeout=5)
            except Exception:
                self.proc.kill()
        if self.profile:
            shutil.rmtree(self.profile, ignore_errors=True)

    def _open_tab(self):
        # ⚠️ Chrome >=153：/json/new 必须用 PUT，GET 会 405。
        req = urllib.request.Request(
            f"http://127.0.0.1:{self.port}/json/new?about:blank", method="PUT"
        )
        tab = json.loads(urllib.request.urlopen(req, timeout=10).read().decode())
        u = urlparse(tab["webSocketDebuggerUrl"])
        host, wport = u.hostname, u.port
        path = u.path + ("?" + u.query if u.query else "")

        self.sock = socket.create_connection((host, wport), timeout=10)
        key = base64.b64encode(os.urandom(16)).decode()
        handshake = (
            f"GET {path} HTTP/1.1\r\n"
            f"Host: {host}:{wport}\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            "Sec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(handshake.encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            buf += self.sock.recv(4096)

    # ---------- 原始 CDP 收发 ----------

    def send(self, method, params=None):
        self._id += 1
        payload = json.dumps(
            {"id": self._id, "method": method, "params": params or {}}
        ).encode()
        header = bytearray([0x81])  # FIN + text frame
        n = len(payload)
        mask = os.urandom(4)
        if n < 126:
            header.append(0x80 | n)
        elif n < 65536:
            header.append(0x80 | 126)
            header += struct.pack(">H", n)
        else:
            header.append(0x80 | 127)
            header += struct.pack(">Q", n)
        header += mask
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
        self.sock.sendall(bytes(header) + masked)
        return self._id

    def _recv_frame(self, timeout=25):
        self.sock.settimeout(timeout)
        while True:
            head = self.sock.recv(2)
            if not head:
                return None
            opcode = head[0] & 0x0F
            length = head[1] & 0x7F
            if length == 126:
                length = struct.unpack(">H", self.sock.recv(2))[0]
            elif length == 127:
                length = struct.unpack(">Q", self.sock.recv(8))[0]
            payload = b""
            while len(payload) < length:
                chunk = self.sock.recv(length - len(payload))
                if not chunk:
                    break
                payload += chunk
            if opcode == 0x1:
                return json.loads(payload.decode())

    def wait_for(self, msg_id, timeout=30):
        deadline = time.time() + timeout
        while time.time() < deadline:
            msg = self._recv_frame(timeout)
            if msg and msg.get("id") == msg_id:
                return msg
        return None

    # ---------- 高层操作 ----------

    def evaluate(self, expression, timeout=30, await_promise=False):
        """在页面里执行 JS 表达式，返回其值（returnByValue）。

        await_promise=True 时表达式应为返回 Promise 的表达式（如 `(async()=>{...})()`），
        否则 Runtime.evaluate 不会等待，结果是 `{}`（Promise 对象无法按值返回）。
        """
        mid = self.send(
            "Runtime.evaluate",
            {"expression": expression, "returnByValue": True, "userGesture": True,
             "awaitPromise": bool(await_promise)},
        )
        msg = self.wait_for(mid, timeout)
        return ((msg or {}).get("result", {}).get("result", {}) or {}).get("value")

    def navigate(self, url, timeout=45, settle=3.0):
        """导航并等待 readyState=complete，再额外等待 settle 秒让 SPA 渲染/水合。"""
        self.send("Page.navigate", {"url": url})
        deadline = time.time() + timeout
        href = None
        while time.time() < deadline:
            rs = self.evaluate("document.readyState")
            href = self.evaluate("location.href")
            if rs == "complete" and href and "http" in href:
                time.sleep(settle)
                return href
            time.sleep(0.5)
        return href

    def seed_local_storage(self, key, value, expect_path=None, expect_value=None):
        """
        写入 localStorage（value 可为 dict，会被 json 序列化），并重试到成功。

        ⚠️ 关键：必须在**目标站点已加载**之后再写入（页面加载时可能先跑清理逻辑）。
        稳妥流程：先 navigate 到站点 → seed → 再 navigate 到带参数的目标页。

        expect_path / expect_value 用于写入后回读校验（如 "state.currentLevel" == 25）。
        返回 True 表示写入（且校验）成功。
        """
        # ⚠️ 必须序列化**两次**：localStorage.setItem 只接受字符串，若把 dict 直接当 JS 对象
        #    字面量塞进去，浏览器会用 String(obj) 转成 "[object Object]"（静默写坏存档）。
        #    第一层 json.dumps → JSON 文本；第二层 json.dumps → 把该文本包成合法 JS 字符串字面量。
        js_key = json.dumps(key)
        payload = json.dumps(value, ensure_ascii=False)      # JSON 文本（待存入的字符串）
        js_string_literal = json.dumps(payload)              # JS 字符串字面量
        for _ in range(8):
            self.evaluate(
                f"try{{localStorage.setItem({js_key}, {js_string_literal});}}catch(e){{}}"
            )
            if expect_path is None:
                return True
            if self._read_path(key, expect_path) == expect_value:
                return True
            time.sleep(1)
        return False

    def _read_path(self, key, path):
        # key 是原始 key 字符串（内部自行 dumps）；path 形如 "state.currentLevel"
        expr = (
            "(() => { try { const o = JSON.parse(localStorage.getItem("
            + json.dumps(key)
            + ")); return o ? o."
            + path
            + " : null; } catch(e) { return null; } })()"
        )
        return self.evaluate(expr)

    def text(self):
        """返回 document.body.innerText（纯文本，便于正则提取，避开脆弱的选择器）。"""
        return self.evaluate("(document.body && document.body.innerText) || ''")

    def extract(self, pattern, js_flags=""):
        """
        从 body 纯文本里正则提取第一个匹配。

        pattern 是 **Python 正则字符串**（用 r"" 原始串写，例如 r"(\\d+)" —— 只需**一个**
        反斜杠）。内部会 json.dumps 后嵌入 `new RegExp("...")`：json 序列化把 `\\d` 变成
        `\\\\d` 的 JSON 文本，JS 字符串再还原成 `\\d`，正好是正则的数字类。经实测验证：
        写单反斜杠 r"(\\d+)" 可用；写双反斜杠 r"(\\\\d+)" 会**静默失配返回 None**。

        ⚠️ 强烈建议给 pattern 加**语义锚点**，否则会误匹配页面上其他「数字/数字」文本
        （实测：无锚点时首页的 `24/7` 会先于 HUD 的 `25 / 108` 被命中）。
        推荐：r"关卡\\s*(\\d+)\\s*/\\s*(\\d+)"。

        返回匹配的完整串（已去掉空白），或 None。
        """
        expr = (
            "(() => { const t = (document.body && document.body.innerText) || ''; "
            f"const m = t.match(new RegExp({json.dumps(pattern)}, {json.dumps(js_flags)})); "
            "return m ? m[0].replace(/\\s+/g, '') : null; })()"
        )
        return self.evaluate(expr)

    def console_errors(self, limit=20):
        """读取页面里捕获的控制台错误（需在导航前调用 install_console_capture）。"""
        return self.evaluate(f"window.__cdpErrors ? window.__cdpErrors.slice(-{limit}) : []")

    def install_console_capture(self):
        self.evaluate(
            "(() => { if (window.__cdpCaptured) return; window.__cdpCaptured = true;"
            " window.__cdpErrors = [];"
            " const orig = console.error;"
            " console.error = function(...a){ try{ window.__cdpErrors.push(a.map(String).join(' ')); }catch(e){}"
            " return orig.apply(console, a); }; })()"
        )


# ⚠️ pattern 用 **Python 原始字符串 + 单反斜杠**（经实测验证）：
#   写 r"(\\d+)\\s*/\\s*(\\d+)" —— 即源码里只有一层反斜杠。
#   原因：pattern 会经 json.dumps 嵌入 `new RegExp("...")`；json 把 `\d` 序列化成 `\\d`
#   的 JSON 文本，JS 字符串再还原成 `\d`，正好是正则的数字类。
#   若写成双反斜杠 r"(\\\\d+)"，JS 会收到 `\\d`（字面反斜杠 + d）而**静默失配**。
# ⚠️ 另加语义锚点「关卡」，避免误匹配页面其他 "数字/数字" 文本（如首页 "24/7"）。
HUD_RE = r"关卡\s*(\d+)\s*/\s*(\d+)"


def _cli():
    """命令行冒烟测试：python3 cdp_client.py <url> [pattern]"""
    url = sys.argv[1] if len(sys.argv) > 1 else "https://example.com"
    pattern = sys.argv[2] if len(sys.argv) > 2 else HUD_RE
    with Chrome() as c:
        href = c.navigate(url)
        print("navigated:", href)
        print("title:", c.evaluate("document.title"))
        print("text[0:200]:", (c.text() or "")[:200].replace("\n", " "))
        print("match:", c.extract(pattern))


if __name__ == "__main__":
    _cli()