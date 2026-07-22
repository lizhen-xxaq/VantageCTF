#!/usr/bin/env python3
# -*- coding: utf-8 -*-
from flask import Flask, request, render_template_string
import sqlite3, os

app = Flask(__name__)
DB = "/tmp/shop.db"

def load_flag():
    for p in ("/flag", "/flag.txt", "flag.txt"):
        try:
            s = open(p).read().strip()
            if s:
                return s
        except Exception:
            pass
    return os.environ.get("FLAG", "flag{placeholder}")

def init():
    flag = load_flag()
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    c.executescript("""
    DROP TABLE IF EXISTS products;
    DROP TABLE IF EXISTS inventory_notes;
    CREATE TABLE products(id INTEGER PRIMARY KEY, sku TEXT, name TEXT, price REAL);
    CREATE TABLE inventory_notes(id INTEGER PRIMARY KEY, note TEXT);
    """)
    c.executemany("INSERT INTO products(sku,name,price) VALUES (?,?,?)", [
        ("A-100", "USB Cable", 9.9),
        ("A-204", "Wireless Mouse", 49.0),
        ("B-018", "Mechanical Keyboard", 299.0),
        ("Z-001", "Admin Console (internal)", 0.0),
    ])
    c.execute("INSERT INTO inventory_notes(note) VALUES (?)", (flag,))
    conn.commit()
    conn.close()

init()

PAGE = """<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Stock Lookup · 内部库存</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:Georgia,"Songti SC",serif;background:#f4f1ea;color:#1c1917}
.wrap{max-width:760px;margin:40px auto;padding:0 20px}
.card{background:#fff;border:1px solid #e7e5e4;border-radius:4px;padding:28px 32px;box-shadow:0 1px 0 rgba(0,0,0,.04)}
h1{font-size:22px;font-weight:600;margin:0 0 6px;letter-spacing:.02em}
.sub{color:#78716c;font-size:13px;margin:0 0 16px;line-height:1.55}
form{display:flex;gap:8px;margin-bottom:18px}
input{flex:1;padding:10px 12px;border:1px solid #d6d3d1;border-radius:3px;font:inherit;background:#fafaf9}
button{padding:10px 18px;border:0;border-radius:3px;background:#292524;color:#fafaf9;font:inherit;cursor:pointer}
table{width:100%;border-collapse:collapse;font-size:14px}
th,td{text-align:left;padding:8px 6px;border-bottom:1px solid #e7e5e4}
th{color:#78716c;font-weight:500;font-size:12px;text-transform:uppercase;letter-spacing:.04em}
.err{color:#b91c1c;font-size:13px;background:#fef2f2;padding:10px 12px;border-radius:3px}
.debug{margin-top:16px;font-family:ui-monospace,Consolas,monospace;font-size:11px;color:#a8a29e;word-break:break-all}
.tip{background:#fffbeb;border:1px solid #fde68a;border-radius:6px;padding:14px 16px;margin:0 0 20px;font-size:13px;line-height:1.65;color:#78350f}
.tip b{color:#92400e}
.tip code{background:#fef3c7;padding:1px 5px;border-radius:3px;font-size:12px}
.tip ol{margin:8px 0 0 18px;padding:0}
.tip li{margin:4px 0}
footer{margin-top:28px;font-size:12px;color:#a8a29e}
</style></head><body><div class="wrap"><div class="card">
<h1>库存查询</h1>
<p class="sub">Internal stock console · build 2024.03 · <b>read-only</b> · DEV 调试开关：ON</p>

<div class="tip">
  <b>使用提示（给排障/审计同学）</b>
  <ol>
    <li>参数名是 <code>q</code>，例如：<code>?q=Wireless</code> 可搜到鼠标。</li>
    <li>下方结果区若出现灰色 <code>&lt;!-- debug: SELECT ... --&gt;</code>，那是开发环境拼出来的 SQL，方便你对照查询写错没有。</li>
    <li>业务表 <code>products</code> 字段大致为：<code>id, sku, name, price</code>（4 列）。另有一张内部备注表 <code>inventory_notes(note)</code>，正常搜索框<strong>不会</strong>直接列出来。</li>
    <li>若查询报错，错误信息会直接显示在页面上——请勿在生产开启本模式。</li>
    <li>本题 Flag 写在备注表的 <code>note</code> 字段里（每人实例不同）。想想：除了 LIKE 搜索，还能不能让 SELECT 读到别的表？</li>
  </ol>
</div>

<form method="GET"><input name="q" placeholder="SKU 或商品名，例如 Wireless" value="{{q}}"><button type="submit">Search</button></form>
{{body|safe}}
<footer>问题反馈请提工单。本页面仅供内网演练，请勿对未授权目标使用。</footer>
</div></div></body></html>
"""

@app.get("/")
def index():
    q = request.args.get("q", "")
    body = ""
    if q != "":
        sql = "SELECT id, sku, name, price FROM products WHERE name LIKE '%%%s%%' OR sku LIKE '%%%s%%'" % (q, q)
        try:
            conn = sqlite3.connect(DB)
            rows = conn.execute(sql).fetchall()
            conn.close()
            if rows:
                tr = "".join("<tr><td>%s</td><td>%s</td><td>%s</td><td>%.2f</td></tr>" % r for r in rows)
                body = "<table><tr><th>#</th><th>SKU</th><th>Name</th><th>Price</th></tr>%s</table>" % tr
            else:
                body = "<p class=sub>没有匹配的商品。可试 Wireless / Keyboard，或检查 SQL 是否写崩了（见 debug）。</p>"
            body += "<div class=debug><!-- debug: %s --></div>" % sql.replace("--", "\\-\\-")
        except Exception as e:
            body = "<div class=err>SQL Error: %s</div><div class=debug><!-- debug: %s --></div>" % (e, sql.replace("--", "\\-\\-"))
    return render_template_string(PAGE, q=q, body=body)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
