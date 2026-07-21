# 安全说明

本文件说明 VantageCTF 的安全边界与部署注意事项。**请在部署前完整阅读。**

## 适用范围

VantageCTF 是**内网训练/教学/校内赛**平台，**不是**面向公网的生产级 SaaS。

## 依赖栈老旧

本项目深度改造自 CTFd 2.x，运行在 2019 年前后的固定依赖栈上：

- Python 3.7（已 EOL）
- Flask 1.0.2 / Werkzeug 0.15.3
- Jinja2 2.11.3 / SQLAlchemy 1.3.3
- gevent 1.4.0 / greenlet 0.4.15

这些版本存在已知 CVE。固定版本是为了"能稳定复现地跑起来"，但代价是**安全债**。因此：

- ✅ 内网/隔离训练环境可用
- ❌ 不要直接暴露到公网
- 如必须公网访问：前置 WAF / 反向代理鉴权，或迁移到 CTFd 3.x（依赖升级）

## 特权与 docker.sock

为让 owl/glowworm 插件动态拉起题目容器与 AWD 容器，`main` 容器挂载了宿主机的 `/var/run/docker.sock`，glowworm 还以 `--privileged` 运行题目容器。这意味着：

- **main 容器 = 宿主机 root**：平台一旦被攻破（如题目容器被选手拿到 root，或存在 SSTI/RCE），宿主机即沦陷。
- 部署主机应当**专用**，不要与其他不可信服务、生产业务混部。
- 不建议在多租户/共享环境中使用本平台。

## 默认凭据（占位值，必须改）

| 位置 | 默认值 | 如何改 |
|------|--------|--------|
| admin 账号 | `Admin@CHANGE_ME` | 运行 seed 时设环境变量 `ADMIN_PASSWORD` |
| player 账号 | `Player@CHANGE_ME` | 运行 seed 时设环境变量 `PLAYER_PASSWORD` |
| 数据库 root | `ctfd` | 修改 `deploy/*.yml` 里 `MYSQL_ROOT_PASSWORD` 与 `DATABASE_URL` |
| `SECRET_KEY` | `single.deploy.yml` 已强制环境变量注入 | `export SECRET_KEY="$(openssl rand -hex 32)"` |

> `single.yml`（单机模式）未显式设置 `SECRET_KEY`，gunicorn 单/多 worker 启动逻辑见 `docker-entrypoint.sh`。如要多 worker 或对外，务必显式注入 `SECRET_KEY`。

## 上报安全问题

发现安全问题请通过 [GitHub Issue](https://github.com/lizhen-xxaq/VantageCTF/issues) 或私下联系维护者，不要在公开 Issue 里贴可利用的 PoC。