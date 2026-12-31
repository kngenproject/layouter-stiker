#!/usr/bin/env python3
"""Sticker Server - serve HTML + terima PDF → simpan ke folder Download.

Usage:
    python server.py                    # auto-detect port & folder
    python server.py --port 9000        # port custom
    python server.py --dir ~/Downloads  # folder custom
"""
from http.server import HTTPServer, SimpleHTTPRequestHandler
import os, json, base64, re, argparse
from datetime import datetime

DEFAULT_PORT = 8080

def find_download_dir():
    candidates = [
        "/sdcard/Download",
        os.path.expanduser("~/Storage/Downloads"),
        os.path.expanduser("~/Downloads"),
    ]
    for c in candidates:
        if os.path.isdir(c):
            return c
    return os.getcwd()

DOWNLOAD_DIR = None

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/ping":
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            self.wfile.write(json.dumps({
                'ok': True, 'mode': 'server',
                'download_dir': DOWNLOAD_DIR
            }).encode())
        else:
            super().do_GET()

    def do_POST(self):
        if self.path == "/save":
            try:
                length = int(self.headers.get('Content-Length', 0))
                data = self.rfile.read(length)
                payload = json.loads(data)
                filename = payload.get('filename',
                    f"stickers-{datetime.now().strftime('%Y%m%d-%H%M%S')}.pdf")
                filename = re.sub(r'[^A-Za-z0-9._-]', '_', os.path.basename(filename))
                if not filename.lower().endswith('.pdf'):
                    filename += '.pdf'
                os.makedirs(DOWNLOAD_DIR, exist_ok=True)
                outpath = os.path.join(DOWNLOAD_DIR, filename)
                with open(outpath, 'wb') as f:
                    f.write(base64.b64decode(payload['pdf']))
                size_kb = os.path.getsize(outpath) / 1024
                print(f"✅ Tersimpan: {outpath} ({size_kb:.1f} KB)")
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps(
                    {'ok': True, 'path': outpath, 'size': size_kb}).encode())
            except Exception as e:
                print(f"❌ Error: {e}")
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps(
                    {'ok': False, 'error': str(e)}).encode())
        else:
            self.send_response(404); self.end_headers()

    def log_message(self, fmt, *args):
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {fmt % args}")

def main():
    global DOWNLOAD_DIR
    parser = argparse.ArgumentParser(description='Sticker Layout Server')
    parser.add_argument('--port', type=int, default=DEFAULT_PORT)
    parser.add_argument('--dir', default=None, help='Download directory override')
    args = parser.parse_args()
    DOWNLOAD_DIR = args.dir or find_download_dir()
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    print(f"🚀 Sticker Layout Server")
    print(f"🌐 http://localhost:{args.port}/")
    print(f"💾 PDF → {DOWNLOAD_DIR}")
    print(f"⚠️  Ctrl+C untuk stop\n")
    HTTPServer(('0.0.0.0', args.port), Handler).serve_forever()

if __name__ == '__main__':
    main()
