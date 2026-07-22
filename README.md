<div align="center">

<img alt="VantageCTF" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCIgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0Ij48Y2lyY2xlIGN4PSIzMiIgY3k9IjMyIiByPSIyOCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjNGI5ZGZmIiBzdHJva2Utd2lkdGg9IjMiLz48ZWxsaXBzZSBjeD0iMzIiIGN5PSIzMiIgcng9IjI4IiByeT0iMTIiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzRiOWRmZiIgc3Ryb2tlLXdpZHRoPSIyLjUiLz48Y2lyY2xlIGN4PSI2MCIgY3k9IjIwIiByPSI0IiBmaWxsPSIjZmY1NDcwIi8+PC9zdmc+" width="72" height="72">

# VantageCTF

**自托管 CTF 训练与竞赛平台 · 解题赛 + 攻防对抗（AWD） · 中文界面 · 实时 3D 地球态势大屏**

[![issues](https://img.shields.io/github/issues/lizhen-xxaq/VantageCTF)](https://github.com/lizhen-xxaq/VantageCTF/issues)
[![forks](https://img.shields.io/github/forks/lizhen-xxaq/VantageCTF)](https://github.com/lizhen-xxaq/VantageCTF)
[![stars](https://img.shields.io/github/stars/lizhen-xxaq/VantageCTF)](https://github.com/lizhen-xxaq/VantageCTF)
[![license](https://img.shields.io/github/license/lizhen-xxaq/VantageCTF)](./LICENSE)

</div>

## 这是什么

VantageCTF 是一套自托管 CTF 竞赛与训练平台，在 [CTFd](https://github.com/CTFd/CTFd) 之上做的大量改造与加固：解题赛 + 攻防对抗（AWD）双模式、纯中文界面、内置理论题答题、矩阵记分板，以及一块**把解题轨迹在 3D 地球上实时打点可视化的态势大屏**。

> 本项目在开源 CTFd 框架基础上深度改造而来，感谢上游项目。

![解题态势大屏 · 3D 地球](./docs/img/dashboard.png)

## 特性

- **解题赛**：Web / Pwn 等题型独立题目容器、动态 Flag 防作弊
- **攻防对抗（AWD）**：一键部署、可视化战况界面
- **理论题**：内置答题模块，纯前端作答
- **解题态势 LIVE**：3D 地球实时呈现各选手 → 平台的解题轨迹与正确率
- **矩阵记分板 / 多插件**：owl、glowworm、theory、matrix-scoreboard、perf
- **运维加固**：gzip + 静态长缓存、gunicorn 多 worker（默认自适应宿主 CPU 核数）+ max-requests 自愈、高 ulimit，根治整站 500
- **中文界面**：全站中文，对国内网安教学/竞赛友好

## 截图（真机）

**平台首页**

![首页](./docs/img/home.png)

**解题题目列表**

![题目列表](./docs/img/challenges.png)

**解题态势大屏（3D 地球）**

![态势大屏](./docs/img/dashboard.png)

## ⚠️ 安全与适用范围（务必读）

- 本平台依赖栈**较老**（CTFd 2.x、Flask 1.0、Werkzeug 0.15、Python 3.7），存在已知 CVE。**仅限内网训练/教学/校内赛使用，切勿公网裸跑。** 如需公网暴露，请前置 WAF、升级依赖或改用 CTFd 3.x。
- 题目容器与 frp 容器以**特权/挂载 docker.sock** 方式运行，这是 owl/glowworm 编排题目所必需，但意味着**部署主机上的 Docker 等价于 root 权限**，请勿与其他不可信服务混部。
- seed 脚本默认密码为占位值（`Admin@CHANGE_ME` / `Player@CHANGE_ME`），**正式部署务必通过环境变量 `ADMIN_PASSWORD` / `PLAYER_PASSWORD` 覆盖**，并改数据库 root 密码与 `SECRET_KEY`。
- 详细安全说明见 [SECURITY.md](./SECURITY.md)。

## 快速开始

需要：Docker + Docker Compose v2。

```bash
git clone https://github.com/lizhen-xxaq/VantageCTF.git
cd VantageCTF
```

所有可部署的东西都在 [`server/`](./server) 子目录里（自包含，即 build context），根目录只放文档与仓库级元信息。

### 单机模式（推荐）

```bash
cd server
docker compose -f deploy/single.yml up -d
```

平台访问 `http://<host>:8000`，frps 占用 80。

### 源码构建模式（不依赖第三方预构建基础镜像）

主镜像从 `python:3.7-alpine` 源码构建，`SECRET_KEY` 必须环境变量注入：

```bash
cd server
export SECRET_KEY="$(openssl rand -hex 32)"
docker compose -f deploy/single.deploy.yml up -d
```

> 两种模式都会本地构建 frp 镜像（`deploy/../frp/Dockerfile`，即 `server/frp/Dockerfile`），不再依赖任何第三方预构建镜像。
>
> 源码构建模式（`single.deploy.yml` + `Dockerfile.deploy`）内部固定应用路径为 `/opt/VantageCTF/server`，请确保仓库 `server/` 部署在宿主机 `/opt/VantageCTF/server` 下（与 owl/glowworm 通过 `docker.sock` 编排题目容器时的宿主机路径一致）。单机模式（`single.yml`）用 `$PWD` 自适应，无此约束。

## 内置插件

| 插件 | 用途 |
|------|------|
| `ctfd-owl` | 解题赛：题目容器编排、动态 Flag |
| `ctfd_glowworm` | AWD 攻防对抗：一键部署、战况可视化 |
| `ctfd_theory` | 理论题答题（前端） |
| `ctfd-matrix-scoreboard` | 矩阵记分板 |
| `ctfd-perf` | gzip 压缩 + 静态长缓存（性能加固） |
| `dynamic_challenges` / `flags` | 动态题目与 Flag |

## 目录结构

```
VantageCTF/
├── server/                     # 一切可部署的东西（自包含，即 build context）
│   ├── CTFd/                       # 应用主体（在 CTFd 框架上改造）
│   │   └── themes/vantage-theme/   # 中文主题 + 3D 地球态势大屏
│   ├── deploy/                     # docker compose 编排与部署镜像
│   │   ├── single.yml              # 单机模式（推荐，$PWD 自适应）
│   │   ├── single.deploy.yml       # 源码构建模式（固定 /opt/VantageCTF/server）
│   │   └── Dockerfile.deploy        # 源码构建用 Dockerfile
│   ├── frp/                        # frp 内网穿透（本地构建）
│   ├── migrations/                 # 数据库迁移
│   ├── seed/                        # 演示数据填充脚本
│   ├── scripts/                    # gen_live_data.py（态势大屏运行时数据生成）
│   ├── Dockerfile                  # 主镜像源码构建
│   ├── docker-entrypoint.sh
│   ├── requirements.txt
│   └── serve.py  manage.py  wsgi.py  export.py  import.py
├── docs/                       # 文档与截图
├── scripts/                    # install_docker.sh（部署主机环境准备）
├── Makefile                    # 顶层薄壳，转发到 server/Makefile
├── README.md  LICENSE  SECURITY.md
└── .gitignore  .gitattributes
```

## 数据填充（seed）

演示数据填充脚本已归集到 [`server/seed/`](./server/seed)，用于初始化演示题目、用户与理论题数据：

```
server/seed/
├── seed66.py         # 演示题目 + admin/player 账号
├── seed_chals.py
├── owl_seed.py
├── owl_seed2.py
├── populate.py
└── clean_seed.py      # 清空演示数据
```

seed 脚本默认密码是**占位值**，正式部署请用环境变量覆盖：

```bash
cd server
ADMIN_PASSWORD='你的强密码' PLAYER_PASSWORD='你的强密码' python seed/seed66.py
```

## 项目愿景

为网安人才培养提供一个低成本、高成效的教学/训练平台：线上解题 + 线下 AWD 自动化部署，降低办赛门槛；把攻防对抗体验引进大学、中学课堂，引导网安科班生建立兴趣、降低攻防技术学习成本。

## 许可

本项目遵循 [Apache License 2.0](./LICENSE) 开源许可。各大高校、安全团队、技术爱好者可随意用作训练平台或举办内部训练赛；但未经许可，不得用于商业培训、商业比赛或产品销售。

## Bugs & 建议

使用中如发现 Bug 或有改进建议，欢迎提交 [Issue](https://github.com/lizhen-xxaq/VantageCTF/issues)。