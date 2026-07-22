
# -*- coding: utf-8 -*-
"""Seed Chinese demo challenges + ensure admin theme/config."""
import os
import sys
sys.path.insert(0, "/opt/VantageCTF/server")

from CTFd import create_app
from CTFd.models import db, Challenges, Flags, Tags, Users, Configs
from CTFd.utils import set_config, get_config
from datetime import datetime

# 默认占位密码——仅演示用。正式部署请用环境变量覆盖：
#   ADMIN_PASSWORD
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "Admin@CHANGE_ME")

app = create_app()

CHALS = [
  {
    "name": "Cookie Monster Secret Recipe",
    "category": "Web",
    "value": 50,
    "flag": "flag{cookie_monster_demo}",
    "description": """### 方向：Web · 初级

**来源：** picoCTF 2025  
**考点：** Cookie Base64 解码

#### 题目说明（训练版）
这是从《CTF精品题目大全》选出的 **Web 入门题** 示意条目。  
真实原题在 picoCTF，训练平台使用本地演示 flag。

#### 解题思路提示
1. 打开站点后查看浏览器 Cookie  
2. 对可疑字段做 Base64 解码  
3. 得到 flag

#### Writeup
- https://github.com/snwau/picoCTF-2025-Writeup/tree/main/Web%20Exploitation/Cookie%20Monster%20Secret%20Recipe

> 本平台演示 flag：`flag{cookie_monster_demo}`
"""
  },
  {
    "name": "n0s4n1ty 1",
    "category": "Web",
    "value": 100,
    "flag": "flag{php_upload_webshell_demo}",
    "description": """### 方向：Web · 初级

**来源：** picoCTF 2025  
**考点：** PHP 文件上传 → Webshell → RCE

#### 题目说明（训练版）
上传类漏洞经典路径：可上传 PHP 文件并访问执行。

#### 解题思路提示
1. 寻找上传点  
2. 上传 webshell（注意后缀/Content-Type 绕过）  
3. 访问 webshell 读 flag

#### Writeup
- https://0xr1pp3r.gitbook.io/blogs/ctf-2025/pico-ctf-2025

> 演示 flag：`flag{php_upload_webshell_demo}`
"""
  },
  {
    "name": "SSTI1 / SSTI2",
    "category": "Web",
    "value": 200,
    "flag": "flag{jinja2_ssti_rce_demo}",
    "description": """### 方向：Web · 中级

**来源：** picoCTF 2025  
**考点：** Jinja2 模板注入 → RCE

#### 题目说明（训练版）
服务端模板注入（SSTI）。输入若被直接拼进模板，可执行表达式甚至命令。

#### 解题思路提示
1. 用 `{{7*7}}` 探测是否 SSTI  
2. 枚举 Jinja2 对象链  
3. 绕过过滤后 RCE 取 flag

#### Writeup
- https://github.com/snwau/picoCTF-2025-Writeup/tree/main/Web%20Exploitation/SSTI1

> 演示 flag：`flag{jinja2_ssti_rce_demo}`
"""
  },
  {
    "name": "Ph4nt0m 1ntrud3r",
    "category": "Misc",
    "value": 50,
    "flag": "flag{wireshark_tcp_base64_demo}",
    "description": """### 方向：Misc · 初级

**来源：** picoCTF 2025  
**考点：** Wireshark + TCP 流 + Base64

#### 题目说明（训练版）
流量取证入门：在 pcap 中跟随 TCP 流，提取编码数据。

#### 解题思路提示
1. Wireshark 打开流量包  
2. Follow TCP Stream  
3. Base64 解码得到 flag

#### Writeup
- https://omar-4.gitbook.io/omar-khalid/pages/ctf-writeups/ph4nt0m-1ntrud3r-picoctf

> 演示 flag：`flag{wireshark_tcp_base64_demo}`
"""
  },
  {
    "name": "RED",
    "category": "Misc",
    "value": 100,
    "flag": "flag{zsteg_stego_demo}",
    "description": """### 方向：Misc · 初级

**来源：** picoCTF 2025  
**考点：** 图片隐写（zsteg）+ Base64

#### 题目说明（训练版）
PNG 隐写常见题：用 `zsteg` / steghide 等工具提取隐藏数据。

#### 解题思路提示
1. `file` / `pngcheck` 看文件  
2. `zsteg image.png`  
3. Base64 解码

#### Writeup
- https://0xr1pp3r.gitbook.io/blogs/ctf-2025/pico-ctf-2025

> 演示 flag：`flag{zsteg_stego_demo}`
"""
  },
  {
    "name": "start",
    "category": "Pwn",
    "value": 100,
    "flag": "flag{ret2shellcode_start_demo}",
    "description": """### 方向：Pwn · 初级

**来源：** pwnable.tw - start  
**考点：** 栈溢出 + ret2shellcode（NX/ASLR 关闭）

#### 题目说明（训练版）
经典入门栈溢出。理解栈布局、返回地址覆盖与 shellcode 执行。

#### 解题思路提示
1. 找溢出长度  
2. 控制返回地址到 shellcode  
3. 获取 shell 读 flag

#### Writeup
- 中文：https://blog.csdn.net/weixin_43483799/article/details/113844032  
- 英文：https://www.e-com-net.com/article/1729091741723734016.htm  
- 原题：https://pwnable.tw/challenge/#start

> 演示 flag：`flag{ret2shellcode_start_demo}`
"""
  },
  {
    "name": "Flag Hunters",
    "category": "Reverse",
    "value": 75,
    "flag": "flag{python_return0_bypass_demo}",
    "description": """### 方向：Reverse · 初级

**来源：** picoCTF 2025  
**考点：** Python 脚本逻辑分析，利用 RETURN 0 绕过

#### 题目说明（训练版）
逆向入门：读 Python 逻辑，找到验证绕过点。

#### 解题思路提示
1. 阅读脚本控制流  
2. 关注 `RETURN 0` / 校验分支  
3. 构造输入触发 flag 输出

#### Writeup
- https://github.com/snwau/picoCTF-2025-Writeup/tree/main/Reverse%20Engineering/Flag%20Hunters

> 演示 flag：`flag{python_return0_bypass_demo}`
"""
  },
  {
    "name": "hashcrack",
    "category": "Crypto",
    "value": 100,
    "flag": "flag{hash_identify_crack_demo}",
    "description": """### 方向：Crypto · 初级

**来源：** picoCTF 2025  
**考点：** Hash 识别 + 在线/离线破解

#### 题目说明（训练版）
密码学入门：识别哈希类型并用字典/工具爆破。

#### 解题思路提示
1. hash-identifier / hashid  
2. hashcat / john / 在线库  
3. 得到明文即 flag

#### Writeup
- https://github.com/snwau/picoCTF-2025-Writeup/tree/main/Cryptography/hashcrack

> 演示 flag：`flag{hash_identify_crack_demo}`
"""
  },
]

with app.app_context():
    # ensure Chinese-friendly CTF name
    try:
        set_config("ctf_name", "VantageCTF 网络安全训练平台")
        set_config("ctf_description", "基于精品题库精选的训练赛（演示）")
        set_config("theme", "vantage-theme")
        # open challenges visibility if locked
        set_config("challenge_visibility", "public")
        set_config("score_visibility", "public")
        set_config("account_visibility", "public")
        set_config("registration_visibility", "public")
    except Exception as e:
        print("config warn:", e)

    # ensure admin exists / password known
    admin = Users.query.filter_by(id=1).first()
    if admin is None:
        admin = Users.query.filter_by(type="admin").first()
    if admin is None:
        admin = Users(
            name="admin",
            email="admin@example.com",
            password=ADMIN_PASSWORD,  # auto-hashed by model validator
            type="admin",
            verified=True,
        )
        db.session.add(admin)
        print("created admin")
    else:
        admin.password = ADMIN_PASSWORD  # auto-hashed by model validator
        admin.type = "admin"
        admin.verified = True
        print("reset admin password for user:", admin.name)
    db.session.commit()

    # clear previous demo chals with same names
    names = [c["name"] for c in CHALS]
    old = Challenges.query.filter(Challenges.name.in_(names)).all()
    for ch in old:
        Flags.query.filter_by(challenge_id=ch.id).delete()
        Tags.query.filter_by(challenge_id=ch.id).delete()
        db.session.delete(ch)
    db.session.commit()

    for i, c in enumerate(CHALS, 1):
        chal = Challenges(
            name=c["name"],
            description=c["description"],
            value=c["value"],
            category=c["category"],
            type="standard",
            state="visible",
        )
        db.session.add(chal)
        db.session.flush()
        fl = Flags(challenge_id=chal.id, type="static", content=c["flag"], data=None)
        db.session.add(fl)
        # tags
        for t in [c["category"], "精品题库", "训练演示"]:
            db.session.add(Tags(challenge_id=chal.id, value=t))
        print("added", i, c["category"], c["name"], "->", c["flag"])
    db.session.commit()
    print("TOTAL_CHALS", Challenges.query.count())
    print("DONE")
