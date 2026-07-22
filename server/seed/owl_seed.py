
# -*- coding: utf-8 -*-
import sys, os
sys.path.insert(0, "/opt/VantageCTF/server")
os.chdir("/opt/VantageCTF/server")

from CTFd import create_app
app = create_app()

with app.app_context():
    from CTFd.models import db, Users, Challenges, Flags, Tags
    # import owl models from loaded plugin registry
    import importlib
    # CTFd loads plugins from folder name with hyphen awkwardly
    import importlib.util
    models_path = "/opt/VantageCTF/server/CTFd/plugins/ctfd-owl/models.py"
    db_path = "/opt/VantageCTF/server/CTFd/plugins/ctfd-owl/db_utils.py"

    # Use SQLAlchemy tables already registered by plugin load
    from CTFd.models import db as _db
    # Find DynamicCheckChallenge class
    DynamicCheckChallenge = None
    OwlConfigs = None
    for m in list(sys.modules.values()):
        if m and hasattr(m, "DynamicCheckChallenge"):
            DynamicCheckChallenge = getattr(m, "DynamicCheckChallenge")
            OwlConfigs = getattr(m, "OwlConfigs")
            break
    if DynamicCheckChallenge is None:
        # manual load
        import types
        # load models with CTFd.models context
        spec = importlib.util.spec_from_file_location("ctfd_owl_models", models_path)
        mod = importlib.util.module_from_spec(spec)
        # inject package path for relative imports
        sys.modules["ctfd_owl_models"] = mod
        # patch: models imports from .extensions
        sys.path.insert(0, "/opt/VantageCTF/server/CTFd/plugins/ctfd-owl")
        # create fake package
        pkg = types.ModuleType("ctfd_owl_pkg")
        pkg.__path__ = ["/opt/VantageCTF/server/CTFd/plugins/ctfd-owl"]
        sys.modules["ctfd_owl_pkg"] = pkg
        # load extensions
        ext_spec = importlib.util.spec_from_file_location("ctfd_owl_pkg.extensions", "/opt/VantageCTF/server/CTFd/plugins/ctfd-owl/extensions.py")
        ext = importlib.util.module_from_spec(ext_spec)
        sys.modules["ctfd_owl_pkg.extensions"] = ext
        ext_spec.loader.exec_module(ext)
        # rewrite models imports - load by reading and exec with adjusted imports
        code = open(models_path, encoding="utf-8").read()
        code = code.replace("from .extensions import get_mode", "from ctfd_owl_pkg.extensions import get_mode")
        ns = {}
        exec(compile(code, models_path, "exec"), ns)
        DynamicCheckChallenge = ns["DynamicCheckChallenge"]
        OwlConfigs = ns["OwlConfigs"]
        print("loaded models manually")
    else:
        print("found models in sys.modules")

    # configs
    confs = {
        "docker_flag_prefix": "flag",
        "docker_api_url": "unix://var/run/docker.sock",
        "docker_max_container_count": "auto",
        "docker_max_renew_count": "5",
        "docker_timeout": "3600",
        "frp_http_domain_suffix": "",
        "frp_direct_ip_address": "127.0.0.1",
        "frp_direct_port_minimum": "28001",
        "frp_direct_port_maximum": "28050",
        "frp_http_port": "80",
        "frpc_config_template": """[common]
token = random_this
server_addr = frps
server_port = 80
admin_addr = 0.0.0.0
admin_port = 7400
""",
    }
    for k, v in confs.items():
        rec = OwlConfigs.query.filter_by(key=k).first()
        if rec:
            rec.value = v
        else:
            db.session.add(OwlConfigs(key=k, value=v))
    db.session.commit()
    print("owl configs saved")

    # remove old owl demo challenge if any
    olds = DynamicCheckChallenge.query.filter(
        DynamicCheckChallenge.name.like("%Owl%")
    ).all()
    for o in olds:
        Flags.query.filter_by(challenge_id=o.id).delete()
        Tags.query.filter_by(challenge_id=o.id).delete()
        db.session.delete(o)
    db.session.commit()

    chal = DynamicCheckChallenge(
        name="【Owl实战】ViewSource 看源码",
        description="""### Owl 动态 Web 实例

1. 点击 **启动实例**
2. 打开「实例信息」中的 `http://<platform-host>:<端口>/`（端口 28001–28080）
3. 查看网页源码注释中的 flag（每人不同）
4. 回到本题提交 flag

> 技术：CTFd-Owl + docker-compose + FRP DIRECT
""",
        value=200,
        category="Web-Owl",
        type="dynamic_check_docker",
        state="visible",
        deployment="single-docker-compose",
        dirname="test/viewsource",
        initial=200,
        decay=20,
        minimum=50,
        redirect_type="direct",
        redirect_port=80,
        max_attempts=0,
    )
    # DynamicCheckChallenge.__init__ sets initial from value
    db.session.add(chal)
    db.session.commit()
    # flag type for docker challenges - still need a placeholder flag row sometimes
    # Owl uses OwlContainers.flag, not Flags table for check
    db.session.add(Tags(challenge_id=chal.id, value="Owl"))
    db.session.add(Tags(challenge_id=chal.id, value="Web"))
    db.session.commit()
    print("challenge id", chal.id)

    # player user
    player = Users.query.filter_by(name="player").first()
    if not player:
        player = Users(name="player", email="player@example.com", password="Player@CHANGE_ME", type="user", verified=True)
        db.session.add(player)
    else:
        player.password = "Player@CHANGE_ME"
        player.verified = True
        player.banned = False
    db.session.commit()
    print("player id", player.id, "password Player@CHANGE_ME")
    print("admin still Admin@CHANGE_ME")
    print("DONE", chal.id, player.id)
