#!/usr/bin/env python3
"""Sticker Server: serve HTML + simpan PDF ke folder Download.

python server.py [--port 9000] [--dir FOLDER] [--host 0.0.0.0]
"""
import os, json, base64, re, argparse
from functools import partial
from datetime import datetime
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

MAX_BODY = 100 * 1024 * 1024
DOWNLOAD_DIR = None

def find_download_dir():
    for c in ("/sdcard/Download", "~/storage/downloads", "~/Downloads"):
        p = os.path.expanduser(c)
        if os.path.isdir(p) and os.access(p, os.W_OK):
            return p
    return os.getcwd()

class Handler(SimpleHTTPRequestHandler):
    def send_json(self, code, data):
        body = json.dumps(data).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split("?")[0] == "/ping":
            self.send_json(200, {"ok": True, "download_dir": DOWNLOAD_DIR})
        else:
            super().do_GET()

    def do_POST(self):
        if self.path != "/save":
            return self.send_json(404, {"ok": False, "error": "not found"})
        if not self.headers.get("Content-Type", "").startswith("application/json"):
            return self.send_json(415, {"ok": False, "error": "content type"})
        try:
            length = int(self.headers.get("Content-Length", 0))
            if not 0 < length <= MAX_BODY:
                return self.send_json(413, {"ok": False, "error": "ukuran tidak valid"})
            payload = json.loads(self.rfile.read(length))
            pdf = base64.b64decode(payload["pdf"], validate=True)
            if not pdf.startswith(b"%PDF"):
                raise ValueError("bukan file PDF")
            name = os.path.basename(str(payload.get("filename") or "stickers.pdf"))
            name = re.sub(r"[^\w.\- ]", "_", name).lstrip(".") or "stickers.pdf"
            if not name.lower().endswith(".pdf"):
                name += ".pdf"
            os.makedirs(DOWNLOAD_DIR, exist_ok=True)
            stem = name[:-4][:100]
            path = os.path.join(DOWNLOAD_DIR, stem + ".pdf")
            n = 1
            while os.path.exists(path):
                path = os.path.join(DOWNLOAD_DIR, f"{stem}-{n}.pdf")
                n += 1
            with open(path, "wb") as f:
                f.write(pdf)
            print(f"Tersimpan: {path}")
            self.send_json(200, {"ok": True, "path": path, "size": len(pdf) / 1024})
        except Exception as e:
            print(f"Error: {e}")
            self.send_json(500, {"ok": False, "error": str(e)})

    def log_message(self, fmt, *args):
        print(f"[{datetime.now():%H:%M:%S}] {fmt % args}")

def main():
    global DOWNLOAD_DIR
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8080)
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--dir")
    a = ap.parse_args()
    DOWNLOAD_DIR = os.path.abspath(os.path.expanduser(a.dir)) if a.dir else find_download_dir()
    handler = partial(Handler, directory=os.path.dirname(os.path.abspath(__file__)))
    print(f"http://localhost:{a.port}/  |  PDF -> {DOWNLOAD_DIR}  |  Ctrl+C untuk stop")
    try:
        ThreadingHTTPServer((a.host, a.port), handler).serve_forever()
    except KeyboardInterrupt:
        pass

if __name__ == "__main__":
    main()
