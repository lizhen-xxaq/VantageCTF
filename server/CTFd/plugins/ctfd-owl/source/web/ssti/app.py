#!/usr/bin/env python3
# -*- coding: utf-8 -*-
from flask import Flask, request, render_template_string
import os, html as H

app = Flask(__name__)

BLOCK = ("os.system", "subprocess", "pty.spawn")


def load_flag():
    for p in ("/flag", "/flag.txt"):
        try:
            s = open(p).read().strip()
            if s:
                return s
        except Exception:
            pass
    return os.environ.get("FLAG", "flag{placeholder}")


@app.route("/", methods=["GET", "POST"])
def index():
    tpl = request.form.get("content", "Hello {{ user }}, ticket {{ ticket_id }} is in progress.")
    preview, err = "", ""
    if request.method == "POST":
        low = tpl.lower()
        if any(b in low for b in BLOCK):
            err = "policy: suspicious token（命中简单关键字策略）"
        else:
            try:
                preview = render_template_string(tpl, user="guest", ticket_id="T-1042")
            except Exception as e:
                err = "render error: %s" % e
    page = f"""<!doctype html><html lang=zh-CN><head><meta charset=utf-8>
<title>Mail Preview</title>
<style>
body{{margin:0;background:#f8fafc;color:#0f172a;font-family:ui-sans-serif,system-ui,sans-serif}}
.wrap{{max-width:760px;margin:40px auto;padding:0 18px}}
.card{{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:28px;box-shadow:0 8px 24px rgba(15,23,42,.04)}}
h1{{font-size:20px;margin:0 0 6px}}
.muted{{color:#64748b;font-size:13px;margin:0 0 16px;line-height:1.55}}
textarea{{width:100%;min-height:130px;border:1px solid #cbd5e1;border-radius:8px;padding:12px;font:13px/1.55 ui-monospace,monospace}}
button{{margin-top:12px;background:#0f172a;color:#fff;border:0;border-radius:8px;padding:10px 16px;font-weight:600;cursor:pointer}}
pre{{background:#f1f5f9;border-radius:8px;padding:14px;white-space:pre-wrap;font-size:13px}}
.err{{color:#b91c1c}}
.tip{{background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:14px 16px;margin:0 0 18px;font-size:13px;line-height:1.7;color:#1e3a5f}}
.tip b{{color:#1d4ed8}}
.tip code{{background:#dbeafe;padding:1px 5px;border-radius:4px;font-size:12px}}
.tip ol{{margin:8px 0 0 18px;padding:0}}
.tip li{{margin:5px 0}}
.tip .warn{{color:#9a3412;margin-top:8px}}
</style></head><body><div class=wrap><div class=card>
<h1>通知模板预览</h1>
<p class=muted>客服后台 · Jinja2 渲染引擎 · 当前环境：<b>预发/演练</b></p>

<form method=POST><textarea name=content>{H.escape(tpl)}</textarea>
<button type=submit>预览</button></form>
<p class=muted style="margin-top:22px">输出</p>
{"<pre class=err>"+H.escape(err)+"</pre>" if err else "<pre>"+H.escape(str(preview) if preview else "—")+"</pre>"}
</div></div></body></html>"""
    return page


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
