"""Run the MY WAY evaluation app at http://localhost:8000/."""
import socket
from functools import partial
from html import escape
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
PAGE = ROOT / "index.html"
# .env 값 → 페이지의 <meta name="..."> 자리
KEY_METAS = {
    "GOOGLE_MAPS_BROWSER_KEY": re.compile(rb'(<meta name="google-maps-browser-key" content=")[^"]*(">)'),
    "OPENAI_API_KEY": re.compile(rb'(<meta name="openai-api-key" content=")[^"]*(">)'),
}


def local_keys():
    try:
        lines = (ROOT / ".env").read_text(encoding="utf-8-sig").splitlines()
    except FileNotFoundError:
        return {}
    keys = {}
    for line in lines:
        name, sep, value = line.partition("=")
        if sep and name.strip() in KEY_METAS:
            value = value.strip()
            if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
                value = value[1:-1]
            keys[name.strip()] = value.strip()
    return keys


class AppHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        path = Path(self.translate_path(self.path)).resolve()
        if path == ROOT or path == PAGE:
            page = PAGE.read_bytes()
            for name, key in local_keys().items():
                if key:
                    encoded = escape(key, quote=True).encode()
                    page = KEY_METAS[name].sub(lambda m: m[1] + encoded + m[2], page, count=1)
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(page)))
            self.end_headers()
            return BytesIO(page)
        self.send_error(404)
        return None


class LocalServer(ThreadingHTTPServer):
    address_family = socket.AF_INET6


if __name__ == "__main__":
    handler = partial(AppHandler, directory=str(ROOT))
    with LocalServer(("::1", 8000), handler) as server:
        print("MY WAY: http://localhost:8000/", flush=True)
        server.serve_forever()
