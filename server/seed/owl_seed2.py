
# -*- coding: utf-8 -*-
import sys, os, pkgutil
sys.path.insert(0, "/opt/VantageCTF/server")
os.chdir("/opt/VantageCTF/server")
from CTFd import create_app
app = create_app()
with app.app_context():
    from CTFd.models import db, Users, Challenges, Flags, Tags
    from CTFd.plugins.challenges import get_chal_class, CHALLENGE_CLASSES
    print("CHALLENGE_CLASSES", list(CHALLENGE_CLASSES.keys()))

    # get model class from challenge type
    cls = CHALLENGE_CLASSES.get("dynamic_check_docker")
    print("cls", cls)
    # DynamicCheckChallenge is the model
    # Find it on the challenge class create
    import importlib
    # walk sys.modules for OwlConfigs
    DynamicCheckChallenge = None
    OwlConfigs = None
    OwlContainers = None
    for name, mod in list(sys.modules.items()):
        if mod is None: continue
        if hasattr(mod, "DynamicCheckChallenge") and hasattr(mod, "OwlConfigs"):
            DynamicCheckChallenge = mod.DynamicCheckChallenge
            OwlConfigs = mod.OwlConfigs
            OwlContainers = getattr(mod, "OwlContainers", None)
            print("found in module", name)
            break
    if DynamicCheckChallenge is None:
        # load package by path
        import importlib.util, types
        plugin_dir = "/opt/VantageCTF/server/CTFd/plugins/ctfd-owl"
        # Register as CTFd.plugins.ctfd_owl fake
        # Use sqlalchemy table reflection
        from sqlalchemy import text
        print("using raw SQL fallback")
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
            "frpc_config_template": "[common]\ntoken = random_this\nserver_addr = frps\nserver_port = 80\nadmin_addr = 0.0.0.0\nadmin_port = 7400\n",
        }
        for k,v in confs.items():
            db.session.execute(text(
                "INSERT INTO owl_configs (`key`, value) VALUES (:k,:v) ON DUPLICATE KEY UPDATE value=:v"
            ), {"k":k,"v":v})
        # MySQL/MariaDB syntax
        db.session.commit()
        # check tables
        rows = db.session.execute(text("SHOW TABLES")).fetchall()
        print("tables", [r[0] for r in rows if "owl" in r[0].lower() or "dynamic" in r[0].lower() or "challenge" in r[0].lower()])
        # delete existing owl chals by type
        db.session.execute(text("DELETE FROM flags WHERE challenge_id IN (SELECT id FROM challenges WHERE type='dynamic_check_docker')"))
        db.session.execute(text("DELETE FROM tags WHERE challenge_id IN (SELECT id FROM challenges WHERE type='dynamic_check_docker')"))
        db.session.execute(text("DELETE FROM dynamic_check_challenge WHERE id IN (SELECT id FROM challenges WHERE type='dynamic_check_docker')"))
        db.session.execute(text("DELETE FROM challenges WHERE type='dynamic_check_docker'"))
        db.session.commit()
        # insert challenge base
        db.session.execute(text("""
            INSERT INTO challenges (name, description, max_attempts, value, category, type, state)
            VALUES (:n, :d, 0, 200, 'Web-Owl', 'dynamic_check_docker', 'visible')
        """), {
            "n": "【Owl实战】ViewSource 看源码",
            "d": """### Owl 动态 Web 实例

1. 点击题目页的 **启动实例** 按钮
2. 启动成功后打开「实例信息」地址，形如 `http://<platform-host>:28001/`（端口 28001–28080）
3. 打开地址，查看网页**源码注释**中的 flag（每人不同）
4. 回到本题提交 flag

技术：CTFd-Owl + docker-compose + FRP DIRECT
""",
        })
        db.session.commit()
        cid = db.session.execute(text("SELECT id FROM challenges WHERE type='dynamic_check_docker' ORDER BY id DESC LIMIT 1")).scalar()
        print("cid", cid)
        # dynamic_check_challenge extension table
        # show columns
        cols = db.session.execute(text("SHOW COLUMNS FROM dynamic_check_challenge")).fetchall()
        print("dcc cols", cols)
        db.session.execute(text("""
            INSERT INTO dynamic_check_challenge (id, deployment, dirname, initial, minimum, decay, redirect_type, redirect_port)
            VALUES (:id, 'single-docker-compose', 'test/viewsource', 200, 50, 20, 'direct', 80)
        """), {"id": cid})
        db.session.execute(text("INSERT INTO tags (challenge_id, value) VALUES (:id, 'Owl'), (:id, 'Web')"), {"id": cid})
        db.session.commit()
        # player
        from CTFd.models import Users
        player = Users.query.filter_by(name="player").first()
        if not player:
            player = Users(name="player", email="player@example.com", password="Player@CHANGE_ME", type="user", verified=True)
            db.session.add(player)
        else:
            player.password = "Player@CHANGE_ME"
            player.verified = True
            player.banned = False
        admin = Users.query.filter_by(name="admin").first()
        if admin:
            admin.password = "Admin@CHANGE_ME"
        db.session.commit()
        print("DONE", "cid", cid, "player", player.id)
    else:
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
            "frpc_config_template": "[common]\ntoken = random_this\nserver_addr = frps\nserver_port = 80\nadmin_addr = 0.0.0.0\nadmin_port = 7400\n",
        }
        for k, v in confs.items():
            rec = OwlConfigs.query.filter_by(key=k).first()
            if rec:
                rec.value = v
            else:
                db.session.add(OwlConfigs(key=k, value=v))
        db.session.commit()
        for o in DynamicCheckChallenge.query.all():
            Flags.query.filter_by(challenge_id=o.id).delete()
            Tags.query.filter_by(challenge_id=o.id).delete()
            db.session.delete(o)
        db.session.commit()
        chal = DynamicCheckChallenge(
            name="【Owl实战】ViewSource 看源码",
            description="""### Owl 动态 Web 实例

1. 点击 **启动实例**
2. 访问「实例信息」中的 `http://<platform-host>:<端口>/`（端口 28001–28080）
3. 查看源码注释中的 flag（每人不同）
4. 回到本题提交
""",
            value=200,
            category="Web-Owl",
            type="dynamic_check_docker",
            state="visible",
            deployment="single-docker-compose",
            dirname="test/viewsource",
            decay=20,
            minimum=50,
            redirect_type="direct",
            redirect_port=80,
            max_attempts=0,
        )
        db.session.add(chal)
        db.session.commit()
        db.session.add(Tags(challenge_id=chal.id, value="Owl"))
        db.session.add(Tags(challenge_id=chal.id, value="Web"))
        player = Users.query.filter_by(name="player").first()
        if not player:
            player = Users(name="player", email="player@example.com", password="Player@CHANGE_ME", type="user", verified=True)
            db.session.add(player)
        else:
            player.password = "Player@CHANGE_ME"
            player.verified = True
        admin = Users.query.filter_by(name="admin").first()
        if admin:
            admin.password = "Admin@CHANGE_ME"
        db.session.commit()
        print("DONE", "cid", chal.id, "player", player.id)
