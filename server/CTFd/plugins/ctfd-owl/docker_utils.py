# -*- coding: utf-8 -*-
"""
Owl Docker 工具 — 多用户并发优化版
- 每个账号同时 1 个实例（销毁后可换题）
- 全站最多 N 个（默认 30，覆盖 20 人）
- 镜像预构建则秒开，禁止每次 build
- 动态分配端口，避免 user_id 过大撞端口
- 内存/CPU 限额，保证 20 人同开不拖死主机
"""
import os
import uuid
import shutil
import socket as _socket

from .db_utils import DBUtils
from .models import DynamicCheckChallenge, OwlContainers

try:
    from CTFd.utils.logging import log as _ctfd_log
except Exception:
    _ctfd_log = None


def _log(msg):
    try:
        if _ctfd_log:
            _ctfd_log("owl", "[{date}] {name} {msg}", msg=str(msg))
    except Exception:
        pass
    print("[owl]", msg)


def _docker_client(sock=None):
    import docker

    base = sock or "unix://var/run/docker.sock"
    return docker.DockerClient(base_url=base, version="1.41")


def _port_open_on_host(port):
    s = _socket.socket(_socket.AF_INET, _socket.SOCK_STREAM)
    try:
        s.setsockopt(_socket.SOL_SOCKET, _socket.SO_REUSEADDR, 1)
        s.bind(("0.0.0.0", int(port)))
        return False  # bind success => free
    except Exception:
        return True  # in use
    finally:
        try:
            s.close()
        except Exception:
            pass


class DockerUtils:
    @staticmethod
    def gen_flag():
        configs = DBUtils.get_all_configs()
        prefix = configs.get("docker_flag_prefix") or "flag"
        flag = prefix + "{" + str(uuid.uuid4()).replace("-", "") + "}"
        while OwlContainers.query.filter_by(flag=flag).first() is not None:
            flag = prefix + "{" + str(uuid.uuid4()).replace("-", "") + "}"
        return flag

    @staticmethod
    def get_socket():
        configs = DBUtils.get_all_configs()
        return configs.get("docker_api_url") or "unix://var/run/docker.sock"

    @staticmethod
    def _alloc_port(user_id, configs):
        """在配置区间内找空闲端口；优先 user 映射，冲突则扫描。"""
        pmin = int(configs.get("frp_direct_port_minimum") or 28001)
        pmax = int(configs.get("frp_direct_port_maximum") or 28080)
        if pmax <= pmin:
            pmax = pmin + 80

        used = set()
        for c in DBUtils.get_all_container():
            try:
                used.add(int(c.port))
            except Exception:
                pass

        # 优先：base + user_id（可预测，方便排障）
        prefer = pmin + int(user_id)
        if prefer > pmax:
            prefer = pmin + (int(user_id) % (pmax - pmin + 1))

        candidates = [prefer] + list(range(pmin, pmax + 1))
        seen = set()
        for p in candidates:
            if p in seen or p < pmin or p > pmax:
                continue
            seen.add(p)
            if p in used:
                continue
            if _port_open_on_host(p):
                continue
            return int(p)
        raise RuntimeError(
            "无可用端口（%s-%s）。请销毁闲置实例或扩大端口范围。" % (pmin, pmax)
        )

    @staticmethod
    def auto_max_container_count(configs):
        """按宿主资源动态算全站实例上限(替代写死的 docker_max_container_count)。

        取可用内存与 frp 端口池两者的下限:
          内存线 = (MemAvailable - 预留 2G) / 每实例内存
          端口线 = frp_direct_port_maximum - frp_direct_port_minimum + 1
        再设下限 10, 保证小机器也能开。异常回退 30。
        """
        import os as _os
        try:
            # 每实例内存(bytes)
            ml = (configs.get("docker_mem_limit") or "256m").strip().lower()
            unit = ml[-1]
            num = float(re.sub(r"[^0-9.]", "", ml) or "256")
            per = int(num * {"k": 1024, "m": 1024**2, "g": 1024**3}.get(unit, 1))

            # 宿主可用内存(容器未限内存时读到的就是宿主值)
            avail = 0
            try:
                with open("/proc/meminfo") as f:
                    for line in f:
                        if line.startswith("MemAvailable:"):
                            avail = int(line.split()[1]) * 1024  # kB -> bytes
                            break
            except Exception:
                avail = 8 * 1024**3  # 拿不到就按 8G 估
            reserve = 2 * 1024**3  # 给平台/os 留 2G
            mem_line = max(int((avail - reserve) / per), 0)

            # frp 直连端口池
            try:
                pmin = int(configs.get("frp_direct_port_minimum") or 0)
                pmax = int(configs.get("frp_direct_port_maximum") or 0)
                port_line = (pmax - pmin + 1) if pmax >= pmin else mem_line
            except Exception:
                port_line = mem_line

            return max(min(mem_line, port_line), 10)
        except Exception:
            return 30

    @staticmethod
    def _ensure_image(client, image, build_path):
        """有镜像直接用；没有才 build 一次。"""
        try:
            client.images.get(image)
            _log("reuse image " + image)
            return
        except Exception:
            pass
        _log("building image %s from %s" % (image, build_path))
        client.images.build(path=build_path, tag=image, rm=True)
        _log("built " + image)

    @staticmethod
    def _cleanup_expired(client=None):
        """启动前清过期记录对应容器，释放名额。"""
        try:
            expired = DBUtils.get_all_expired_container()
        except Exception:
            return
        for rec in expired:
            try:
                DockerUtils.down_docker_compose(rec.user_id, rec.challenge_id)
            except Exception as e:
                _log("cleanup down fail: %s" % e)
            try:
                DBUtils.remove_current_container(rec.user_id)
            except Exception:
                pass

    @staticmethod
    def up_docker_compose(user_id, challenge_id):
        try:
            configs = DBUtils.get_all_configs()
            basedir = os.path.dirname(__file__)
            challenge = DynamicCheckChallenge.query.filter_by(
                id=challenge_id
            ).first_or_404()
            flag = DockerUtils.gen_flag()
            sock = DockerUtils.get_socket()
            sname = os.path.join(basedir, "source", challenge.dirname)
            if not os.path.isdir(sname):
                return "题目源码目录不存在: " + challenge.dirname

            dirname = challenge.dirname.split("/")[1]
            name = "User{}_{}".format(user_id, dirname)
            dname = os.path.join(basedir, "source", "run", name)
            cname = "user{}_{}_service_1".format(user_id, dirname)
            image = "vantage-owl-{}".format(dirname)
            redirect_port = int(challenge.redirect_port or 80)
            access_ip = configs.get("frp_direct_ip_address") or "127.0.0.1"

            # 资源限额（20 人同开）
            mem_limit = configs.get("docker_mem_limit") or "256m"
            nano_cpus = int(float(configs.get("docker_cpu") or "0.5") * 1e9)
        except Exception as e:
            return e

        try:
            client = _docker_client(sock)
            DockerUtils._cleanup_expired(client)

            port = DockerUtils._alloc_port(user_id, configs)

            # 仅准备 flag 目录（不再整包 copy + 每次 build）
            if os.path.exists(dname):
                shutil.rmtree(dname, ignore_errors=True)
            os.makedirs(dname, exist_ok=True)
            flag_host = os.path.join(dname, "flag")
            with open(flag_host, "w") as f:
                f.write(flag + "\n")

            # 网络
            net_name = "vantage_frp_containers"
            try:
                client.networks.get(net_name)
            except Exception:
                client.networks.create(net_name, driver="bridge")

            # 同名旧容器
            try:
                old = client.containers.get(cname)
                old.remove(force=True)
            except Exception:
                pass

            # 镜像：预构建优先
            DockerUtils._ensure_image(client, image, sname)

            volumes = {flag_host: {"bind": "/flag", "mode": "ro"}}
            # 兼容 php/html 题
            if os.path.isdir(os.path.join(sname, "html")):
                volumes[flag_host] = {"bind": "/var/www/html/flag.txt", "mode": "ro"}

            run_kwargs = dict(
                image=image,
                name=cname,
                detach=True,
                tty=False,
                ports={"{}/tcp".format(redirect_port): int(port)},
                volumes=volumes,
                network=net_name,
                restart_policy={"Name": "unless-stopped"},
                mem_limit=mem_limit,
                nano_cpus=nano_cpus,
                # 降低日志 IO
                log_config={"Type": "json-file", "Config": {"max-size": "1m", "max-file": "1"}},
            )
            _log(
                "run %s port=%s mem=%s cpu=%s"
                % (cname, port, mem_limit, configs.get("docker_cpu") or "0.5")
            )
            container = client.containers.run(**run_kwargs)
            _log("started " + container.id[:12])

            docker_id = str(uuid.uuid3(uuid.NAMESPACE_DNS, name)).replace("-", "")
            # 返回 ip 用真实访问地址，前端显示 <access-ip>:port
            return docker_id, str(port), flag, access_ip
        except Exception as e:
            _log("up error: " + repr(e))
            return "启动失败: " + str(e)

    @staticmethod
    def down_docker_compose(user_id, challenge_id):
        try:
            basedir = os.path.dirname(__file__)
            sock = DockerUtils.get_socket()
            challenge = DynamicCheckChallenge.query.filter_by(
                id=challenge_id
            ).first_or_404()
            dirname = challenge.dirname.split("/")[1]
            name = "User{}_{}".format(user_id, dirname)
            dname = os.path.join(basedir, "source", "run", name)
            cname = "user{}_{}_service_1".format(user_id, dirname)
            client = _docker_client(sock)
            try:
                c = client.containers.get(cname)
                c.remove(force=True)
            except Exception:
                pass
            if os.path.exists(dname):
                shutil.rmtree(dname, ignore_errors=True)
            _log(name + " down.")
            return True
        except Exception as e:
            return str(e)

    @staticmethod
    def remove_current_docker_container(user_id, is_retry=False):
        container = DBUtils.get_current_containers(user_id=user_id)
        if container is None:
            return False
        try:
            DockerUtils.down_docker_compose(
                user_id, challenge_id=container.challenge_id
            )
            DBUtils.remove_current_container(user_id)
            return True
        except Exception as e:
            print(e)
            # 再试：按 user 前缀扫容器
            if not is_retry:
                try:
                    client = _docker_client(DockerUtils.get_socket())
                    for c in client.containers.list(all=True):
                        if c.name.startswith("user{}_".format(user_id)):
                            c.remove(force=True)
                    DBUtils.remove_current_container(user_id)
                    return True
                except Exception as e2:
                    print(e2)
            return False
