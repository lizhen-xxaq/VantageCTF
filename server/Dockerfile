# VantageCTF 主镜像（从源码构建，不依赖第三方 d0g3 基础镜像）
# 基于 python:3.7-alpine，老 CTFd 2.x 栈固定依赖于此版本。
FROM python:3.7-alpine

# 国内镜像源，加速构建
RUN sed -i 's/dl-cdn.alpinelinux.org/mirrors.aliyun.com/g' /etc/apk/repositories

RUN apk update \
 && apk add --no-cache \
      python3-dev linux-headers libffi-dev gcc make musl-dev \
      mysql-client git openssl-dev bash curl \
 && rm -rf /var/cache/apk/* /root/.cache

ARG WORKDIR
ENV WORKDIR_IN ${WORKDIR}
WORKDIR $WORKDIR
RUN mkdir -p $WORKDIR /var/log/CTFd /var/uploads

COPY requirements.txt $WORKDIR/requirements.txt

# 先装与 gevent/greenlet 兼容性相关的固定版本，再装其余依赖，最后强制回装避免被覆盖
RUN pip install --no-cache-dir -i https://pypi.tuna.tsinghua.edu.cn/simple \
      "greenlet==0.4.15" \
      "gevent==1.4.0" \
      "Jinja2==2.11.3" "MarkupSafe==1.1.1" "click==7.1.2" \
      "itsdangerous==1.1.0" "Werkzeug==0.15.3" \
 && pip install --no-cache-dir -i https://pypi.tuna.tsinghua.edu.cn/simple \
      -r $WORKDIR/requirements.txt \
 && pip install --no-cache-dir -i https://pypi.tuna.tsinghua.edu.cn/simple \
      --force-reinstall "greenlet==0.4.15" "gevent==1.4.0" \
      "Jinja2==2.11.3" "MarkupSafe==1.1.1" "click==7.1.2"

COPY . $WORKDIR

RUN for d in CTFd/plugins/*; do \
      if [ -f "$d/requirements.txt" ]; then \
        pip install --no-cache-dir -i https://pypi.tuna.tsinghua.edu.cn/simple -r "$d/requirements.txt" || true; \
      fi; \
    done \
 && chmod +x $WORKDIR/docker-entrypoint.sh \
 && sed -i 's/\r$//' $WORKDIR/docker-entrypoint.sh $WORKDIR/manage.py || true \
 && sed -i '1s|.*|#!/bin/bash|' $WORKDIR/docker-entrypoint.sh || true

EXPOSE 4000
ENTRYPOINT ${WORKDIR_IN}/docker-entrypoint.sh