
# -*- coding: utf-8 -*-
import sys, os
sys.path.insert(0, "/opt/VantageCTF/server")
os.chdir("/opt/VantageCTF/server")
from CTFd import create_app
from sqlalchemy import text
app = create_app()
with app.app_context():
    from CTFd.models import db, Challenges, Flags, Tags, Solves, Fails, Hints, Unlocks, Users
    # list current
    allc = Challenges.query.all()
    print("before", len(allc), [(c.id, c.type, c.name[:40]) for c in allc[:10]], "...")

    # keep only dynamic_check_docker (Owl) challenges
    keep_ids = [c.id for c in Challenges.query.filter_by(type="dynamic_check_docker").all()]
    print("keep owl ids", keep_ids)

    # delete non-owl challenges
    for c in Challenges.query.all():
        if c.id in keep_ids:
            continue
        cid = c.id
        for Model in (Solves, Fails, Flags, Tags, Hints, Unlocks):
            try:
                Model.query.filter_by(challenge_id=cid).delete(synchronize_session=False)
            except Exception as e:
                print("del", Model, e)
        # subtype tables
        for tbl in ("dynamic_challenge", "dynamic_check_challenge", "ada_challenge", "aliyun_challenge"):
            try:
                db.session.execute(text("DELETE FROM {} WHERE id=:id".format(tbl)), {"id": cid})
            except Exception:
                pass
        db.session.execute(text("DELETE FROM challenges WHERE id=:id"), {"id": cid})
    db.session.commit()

    # ensure owl challenge visible and well named
    owl = Challenges.query.filter_by(type="dynamic_check_docker").first()
    if owl:
        owl.state = "visible"
        owl.name = "【Owl实战】ViewSource 看源码"
        owl.category = "Web-Owl"
        owl.description = """### Owl 动态 Web 实例（可启动容器）

1. 点击 **启动实例**
2. 打开「实例信息」地址，形如 `http://<platform-host>:28001/`（端口 28001–28080）
3. 打开地址，**查看网页源码**注释中的 flag（每个选手不同）
4. 回到本题提交 flag

若启动失败：先点销毁/关闭旧实例再重试。  
理论题已移出平台，见文档《理论题-入门60道》。
"""
        db.session.commit()
        print("owl chal", owl.id)

    # clean orphan containers table optional keep
    # player account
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

    left = Challenges.query.all()
    print("after", len(left), [(c.id, c.type, c.name) for c in left])
    print("DONE")
