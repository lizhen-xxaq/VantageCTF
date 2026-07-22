#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
生成 CTF 大屏 live-data.json。
优化版：pymysql 直连 vantage-db-1（~6ms），替代旧的 10 次 `docker exec mysql`
（每次 ~100ms，合计 ~1s/分钟）。连接失败则回退老路径，保证不中断。
输出结构与旧版完全一致。
"""
import json, subprocess, datetime, warnings
warnings.filterwarnings("ignore")

OUT = "/opt/VantageCTF/server/CTFd/themes/vantage-theme/static/live-data.json"

# ---------- 两条数据通道：直连(首选) / docker exec(兜底) ----------
class PyMysql:
    """单连接多查询，pymysql 直连。"""
    def __init__(self, conn):
        self.conn = conn
        self.cur = conn.cursor()
    def q(self, sql):
        self.cur.execute(sql)
        return self.cur.fetchall()
    def scalar(self, sql, default=0):
        try:
            r = self.q(sql)
            return int(r[0][0]) if r and r[0][0] is not None else default
        except Exception:
            return default
    def close(self):
        try: self.cur.close()
        except Exception: pass
        try: self.conn.close()
        except Exception: pass

class ExecMysql:
    """兜底：docker exec mysql -e，行为同旧版。"""
    def __init__(self):
        self.db = subprocess.run("docker ps -qf name=db | head -1",
                                 shell=True, capture_output=True, text=True
                                 ).stdout.strip().splitlines()[0].strip()
    def _mysql(self, sql):
        sql = sql.replace('"', '\\"')
        p = subprocess.run(
            f'docker exec {self.db} mysql -uctfd -pctfd ctfd -N -e "{sql}" 2>/dev/null',
            shell=True, capture_output=True, text=True)
        return p.stdout or ""
    def q(self, sql):
        rows = []
        for line in self._mysql(sql).strip().splitlines():
            rows.append(tuple(line.split("\t")))
        return rows
    def scalar(self, sql, default=0):
        try:
            return int(self._mysql(sql).strip().split()[0])
        except Exception:
            return default
    def close(self):
        pass

def get_conn():
    try:
        import pymysql
        c = pymysql.connect(host="vantage-db-1", user="ctfd", password="ctfd",
                            database="ctfd", port=3306, connect_timeout=4,
                            charset="utf8mb4")
        return PyMysql(c)
    except Exception:
        return ExecMysql()

# ---------- 取数 ----------
def build():
    db = get_conn()
    try:
        users_n = db.scalar("SELECT COUNT(*) FROM users;")

        chals = []
        for r in db.q("SELECT id,name,category,value FROM challenges;"):
            if len(r) >= 4:
                try: val = int(r[3])
                except Exception: val = 0
                cat = (r[2] or "未分类") if r[2] is not None else "未分类"
                chals.append({"id": int(r[0]), "name": r[1], "category": cat, "value": val})

        cats = {}
        for c in chals:
            cats[c["category"]] = cats.get(c["category"], 0) + 1

        scoreboard = []
        for r in db.q(
            "SELECT u.name, COALESCE(SUM(c.value),0) "
            "FROM solves s JOIN users u ON u.id=s.user_id "
            "JOIN challenges c ON c.id=s.challenge_id "
            "GROUP BY u.id,u.name ORDER BY 2 DESC LIMIT 50;"
        ):
            if r and r[0] is not None and len(r) >= 2:
                try: scoreboard.append({"name": r[0], "score": int(float(r[1]))})
                except Exception: pass

        feed = []
        for r in db.q(
            "SELECT u.name, c.name, c.category, "
            "DATE_FORMAT(s.date,'%%Y-%%m-%%d %%H:%%i:%%s') "
            "FROM submissions s "
            "JOIN users u ON u.id=s.user_id "
            "JOIN challenges c ON c.id=s.challenge_id "
            "WHERE s.type='correct' "
            "ORDER BY s.date DESC LIMIT 50;"
        ):
            if r and len(r) >= 4 and r[0] is not None:
                feed.append({
                    "user": r[0],
                    "challenge": r[1],
                    "category": (r[2] or "") if r[2] is not None else "",
                    "time": (r[3] or "")[:19],
                })

        solves_total = db.scalar("SELECT COUNT(*) FROM solves;")
        correct = db.scalar("SELECT COUNT(*) FROM submissions WHERE type='correct';")
        incorrect = db.scalar("SELECT COUNT(*) FROM submissions WHERE type='incorrect';")
        total_sub = db.scalar("SELECT COUNT(*) FROM submissions;")

        # 24 小时趋势：按小时提交/正确
        now = datetime.datetime.now().replace(minute=0, second=0, microsecond=0)
        hours = [(now - datetime.timedelta(hours=23 - i)) for i in range(24)]
        sub_map, ok_map = {}, {}
        for r in db.q(
            "SELECT DATE_FORMAT(date,'%%Y-%%m-%%d %%H'), COUNT(*), "
            "SUM(CASE WHEN type='correct' THEN 1 ELSE 0 END) "
            "FROM submissions "
            "WHERE date >= DATE_SUB(NOW(), INTERVAL 24 HOUR) "
            "GROUP BY 1;"
        ):
            if r and len(r) >= 3 and r[0] is not None:
                try:
                    sub_map[r[0].strip()] = int(r[1])
                    ok_map[r[0].strip()] = int(float(r[2]))
                except Exception: pass
        trend_sub, trend_ok, trend_labels = [], [], []
        for h in hours:
            key = h.strftime("%Y-%m-%d %H")
            trend_labels.append(h.strftime("%H:00"))
            trend_sub.append(sub_map.get(key, 0))
            trend_ok.append(ok_map.get(key, 0))

        # 各题解题数
        chal_solves = {}
        for r in db.q("SELECT challenge_id, COUNT(*) FROM solves GROUP BY challenge_id;"):
            if r and len(r) >= 2 and r[0] is not None:
                try: chal_solves[int(r[0])] = int(r[1])
                except Exception: pass

        return {
            "ok": True,
            "ts": datetime.datetime.now().isoformat(timespec="seconds"),
            "users": users_n,
            "challenge_count": len(chals),
            "challenges": chals,
            "categories": cats,
            "scoreboard": scoreboard,
            "feed": feed,
            "solves_total": solves_total,
            "correct": correct,
            "incorrect": incorrect,
            "total_submissions": total_sub,
            "chal_solves": {str(k): v for k, v in chal_solves.items()},
            "trend": {"labels": trend_labels, "submissions": trend_sub, "solves": trend_ok},
        }
    finally:
        db.close()

def main():
    out = build()
    tmp = OUT + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    import os
    os.replace(tmp, OUT)  # 原子替换，避免大屏读到半截 JSON
    print("OK users=%s chals=%s solves=%s feed=%s sub24=%s" % (
        out["users"], out["challenge_count"], out["solves_total"],
        len(out["feed"]), sum(out["trend"]["submissions"])))

if __name__ == "__main__":
    main()