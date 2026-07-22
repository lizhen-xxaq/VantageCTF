#!/usr/bin/env python3
# -*- coding: utf-8 -*-
from flask import Flask, request
import subprocess, re, html as H

app = Flask(__name__)

BAD = re.compile(
    r"(flag|cat |cat\t|/bin/sh|/bin/bash|python|perl|;|&&|\|\||`|\n|\r)",
    re.I,
)


@app.get("/")
def index():
    host = request.args.get("ip", "1.1.1.1")
    out = ""
    if "ip" in request.args:
        if BAD.search(host or ""):
            out = (
                "input rejected by policy\n"
                "---\n"
                "hint: 输入里命中了简单黑名单关键字。\n"
                "当前会拦大致包括：flag / cat+空格 / 部分 shell 元字符(; && || ` 换行) 等。\n"
                "提示：管道 | 未必在列表里；通配符 * 有时比完整文件名更安全；换一种读文件方式试试。\n"
            )
        else:
            try:
                p = subprocess.run(
                    "ping -c 1 " + host,
                    shell=True,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.STDOUT,
                    timeout=4,
                )
                out = p.stdout.decode("utf-8", "replace")
                if not out.strip():
                    out = "(no output, exit %s)" % p.returncode
            except Exception as e:
                out = "exec failed: %s" % e
    page = f"""<!doctype html><html><head><meta charset=utf-8><title>NetDiag</title>
<style>
body{{margin:0;background:#111;color:#d4d4d4;font-family:Consolas,ui-monospace,monospace}}
.wrap{{max-width:760px;margin:36px auto;padding:0 16px}}
h1{{font-size:16px;font-weight:500;color:#a3e635;margin:0 0 6px}}
.muted{{color:#737373;font-size:12px;line-height:1.55;margin:0 0 14px}}
input{{width:72%;padding:8px;background:#1c1c1c;border:1px solid #333;color:#e5e5e5}}
button{{padding:8px 12px;background:#262626;border:1px solid #404040;color:#e5e5e5;cursor:pointer}}
pre{{background:#1c1c1c;border:1px solid #333;padding:12px;min-height:140px;white-space:pre-wrap;font-size:12px}}
.tip{{border:1px dashed #3f3f46;background:#18181b;padding:12px 14px;margin:0 0 16px;font-size:12px;line-height:1.7;color:#a1a1aa}}
.tip b{{color:#e4e4e7}}
.tip code{{color:#86efac}}
.tip ol{{margin:8px 0 0 18px;padding:0}}
.tip li{{margin:4px 0}}
</style></head><body><div class=wrap>
<h1>netdiag · ping</h1>
<p class=muted>ops utility — <b style="color:#fbbf24">do not expose to internet</b> (oops · shell=True 拼接)</p>

<div class="tip">
  <b># 使用 / 排障说明</b>
  <ol>
    <li>参数名：<code>ip</code>。示例：<code>?ip=1.1.1.1</code> 会执行类似 <code>ping -c 1 &lt;你的输入&gt;</code>。</li>
    <li>后端用 shell 拼接命令（历史债）。输入会进入 shell 解析，因此除了 IP，还可能带上 shell 语法。</li>
    <li>有一层很薄的黑名单：直接出现 <code>flag</code>、<code>cat </code>（带空格）、<code>;</code>、<code>&amp;&amp;</code>、<code>||</code>、反引号、换行等会被 reject，并在输出区给简短原因。</li>
    <li>Flag 在容器内路径 <code>/flag</code>（每人实例不同）。想想：不写完整文件名、换命令、用管道 <code>|</code> 能否把内容打到页面上？</li>
    <li>若 ping 本身失败但命令替换/管道仍执行，留意 <code>pre</code> 输出区的全部文本。</li>
  </ol>
</div>

<form method=GET>
<input name=ip value="{H.escape(host, quote=True)}" placeholder="ip or host, e.g. 1.1.1.1">
<button type=submit>run</button>
</form>
<pre>{H.escape(out) if out else " "}</pre>
</div></body></html>"""
    return page


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
