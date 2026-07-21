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

> 本项目是在开源 CTFd 框架基础上深度改造而来，感谢上游项目。

![解题态势大屏 · 3D 地球](./docs/img/dashboard.png)

## 特性

- **解题赛**：Web / Pwn 等题型独立题目容器、动态 Flag 防作弊
- **攻防对抗（AWD）**：一键部署、可视化战况界面
- **理论题**：内置答题模块，纯前端作答
- **解题态势 LIVE**：3D 地球实时呈现各选手 → 平台的解题轨迹与正确率
- **矩阵记分板 / 多插件**：owl、glowworm、theory、matrix-scoreboard、perf
- **运维加固**：gzip + 静态长缓存、gunicorn 多 worker + max-requests 自愈、高 ulimit，根治整站 500
- **中文界面**：全站中文，对国内网安教学/竞赛友好

## 截图（真机）

**平台首页**

![首页](./docs/img/home.png)

**解题题目列表**

![题目列表](./docs/img/challenges.png)

**解题态势大屏（3D 地球）**

![态势大屏](./docs/img/dashboard.png)

## 快速开始

```bash
git clone https://github.com/lizhen-xxaq/VantageCTF.git
cd VantageCTF
```

### 单机模式（推荐）

```bash
docker-compose -f deploy/single.yml up
```

### Nginx 模式

```bash
docker-compose -f deploy/single-nginx.yml up
```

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
├── CTFd/              # 应用主体（在 CTFd 框架上改造）
├── deploy/            # docker-compose 编排与部署镜像
│   ├── single.yml     # 单机模式
│   ├── single-nginx.yml
│   ├── single.deploy.yml
│   └── Dockerfile.deploy
├── frp/               # frp 内网穿透拓扑
├── seed/              # 演示数据填充脚本
├── scripts/           # 辅助脚本
├── docs/              # 文档与截图
└── nginx/             # nginx 配置
```

## 数据填充（seed）

演示数据填充脚本已归集到 [`seed/`](./seed)，用于初始化演示题目、用户与理论题数据：

```
seed/
├── seed66.py         # 演示题目 + admin/player 账号
├── seed_chals.py
├── owl_seed.py
├── owl_seed2.py
├── populate.py
└── clean_seed.py      # 清空演示数据
```

> 注：seed 脚本里的账号密码（`Admin@CHANGE_ME` / `Player@CHANGE_ME` 等）是**占位默认值**，正式部署请务必改成自己的强密码。

## 项目愿景

为网安人才培养提供一个低成本、高成效的教学/训练平台：线上解题 + 线下 AWD 自动化部署，降低办赛门槛；把攻防对抗体验引进大学、中学课堂，引导网安科班生建立兴趣、降低攻防技术学习成本。

## 许可

本项目遵循 [Apache License 2.0](./LICENSE) 开源许可。各大高校、安全团队、技术爱好者可随意用作训练平台或举办内部训练赛；但未经许可，不得用于商业培训、商业比赛或产品销售。

## Bugs & 建议

使用中如发现 Bug 或有改进建议，欢迎提交 [Issue](https://github.com/lizhen-xxaq/VantageCTF/issues)。
