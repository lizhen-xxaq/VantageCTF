import datetime
import uuid

from .models import OwlConfigs, OwlContainers

from CTFd.models import db


class DBUtils:
    @staticmethod
    def get_all_configs():
        configs = OwlConfigs.query.all()
        result = {}
        for c in configs:
            result[str(c.key)] = str(c.value)
        return result

    @staticmethod
    def save_all_configs(configs):
        for c in configs:
            q = db.session.query(OwlConfigs)
            q = q.filter(OwlConfigs.key == c[0])
            record = q.one_or_none()
            if record:
                record.value = c[1]
            else:
                db.session.add(OwlConfigs(key=c[0], value=c[1]))
            db.session.commit()
        # DO NOT close session - breaks request context / ORM objects

    @staticmethod
    def new_container(user_id, challenge_id, flag, docker_id, port=0, ip=""):
        container = OwlContainers(
            user_id=user_id,
            challenge_id=challenge_id,
            flag=flag,
            docker_id=docker_id,
            port=port,
            ip=ip,
        )
        db.session.add(container)
        db.session.commit()
        return str(docker_id)

    @staticmethod
    def get_current_containers(user_id):
        q = db.session.query(OwlContainers)
        q = q.filter(OwlContainers.user_id == user_id)
        records = q.all()
        if len(records) == 0:
            return None
        return records[0]

    @staticmethod
    def get_container_by_port(port):
        q = db.session.query(OwlContainers)
        q = q.filter(OwlContainers.port == port)
        records = q.all()
        if len(records) == 0:
            return None
        return records[0]

    @staticmethod
    def remove_current_container(user_id):
        q = db.session.query(OwlContainers)
        q = q.filter(OwlContainers.user_id == user_id)
        q.delete(synchronize_session=False)
        db.session.commit()

    @staticmethod
    def renew_current_container(user_id, challenge_id):
        q = db.session.query(OwlContainers)
        q = q.filter(OwlContainers.user_id == user_id)
        q = q.filter(OwlContainers.challenge_id == challenge_id)
        records = q.all()
        if len(records) == 0:
            return
        r = records[0]
        r.start_time = r.start_time + datetime.timedelta(seconds=3600)
        if r.start_time > datetime.datetime.utcnow():
            r.start_time = datetime.datetime.utcnow()
        r.renew_count += 1
        db.session.commit()

    @staticmethod
    def get_all_expired_container():
        q = db.session.query(OwlContainers)
        q = q.filter(
            OwlContainers.start_time
            < datetime.datetime.utcnow() - datetime.timedelta(seconds=3600)
        )
        return q.all()

    @staticmethod
    def get_all_alive_container():
        q = db.session.query(OwlContainers)
        q = q.filter(
            OwlContainers.start_time
            >= datetime.datetime.utcnow() - datetime.timedelta(seconds=3600)
        )
        return q.all()

    @staticmethod
    def get_all_container():
        return db.session.query(OwlContainers).all()

    @staticmethod
    def get_all_alive_container_page(page_start, page_end):
        q = db.session.query(OwlContainers)
        q = q.filter(
            OwlContainers.start_time
            >= datetime.datetime.utcnow() - datetime.timedelta(seconds=3600)
        )
        q = q.slice(page_start, page_end)
        return q.all()

    @staticmethod
    def get_all_alive_container_count():
        q = db.session.query(OwlContainers)
        q = q.filter(
            OwlContainers.start_time
            >= datetime.datetime.utcnow() - datetime.timedelta(seconds=3600)
        )
        return q.count()
