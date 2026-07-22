# -*- coding: utf-8 -*-
"""
ctfd-perf  —  VantageCTF 性能模块（可插拔：删本目录即回滚）

- gzip/brotli 压缩静态与文本响应（gunicorn 直出默认无压缩）
- 静态资源长缓存 + immutable（带 ?v= 指纹的）
- 跳过流式响应(SSE /events)与已编码响应
"""
import gzip
from flask import request


_COMPRESS_TYPES = ('text/', 'application/javascript', 'application/json',
                   'application/xml', 'image/svg+xml', 'application/font-woff',
                   'application/x-font-ttf')
_MIN_BYTES = 512
_MAX_BYTES = 3 * 1024 * 1024  # 超过 3MB 不在内存压缩(避免大文件)


def load(app):
    @app.after_request
    def perf_compress(resp):
        try:
            ce = resp.headers.get('Content-Encoding')
            if ce:
                return resp
            ae = request.headers.get('Accept-Encoding', '')
            if 'gzip' not in ae:
                return resp
            ctype = (resp.content_type or '').split(';')[0].strip().lower()
            if ctype == 'text/event-stream':  # SSE, 不能整体缓冲
                return resp
            if not any(ctype.startswith(t) for t in _COMPRESS_TYPES):
                return resp
            if resp.direct_passthrough:
                resp.direct_passthrough = False
            data = resp.get_data()
            if len(data) < _MIN_BYTES or len(data) > _MAX_BYTES:
                return resp
            gz = gzip.compress(data, 5)
            if len(gz) >= len(data):
                return resp
            resp.set_data(gz)
            resp.headers['Content-Encoding'] = 'gzip'
            resp.headers['Content-Length'] = str(len(gz))
            resp.headers['Vary'] = 'Accept-Encoding'
        except Exception:
            pass
        return resp

    @app.after_request
    def perf_cache(resp):
        try:
            if request.endpoint == 'views.themes' and resp.status_code == 200:
                if 'v=' in (request.full_path or ''):
                    resp.headers['Cache-Control'] = 'public, max-age=2592000, immutable'
                else:
                    resp.headers['Cache-Control'] = 'public, max-age=604800'
        except Exception:
            pass
        return resp

    print(' * [ctfd-perf] loaded: gzip + long-cache')
