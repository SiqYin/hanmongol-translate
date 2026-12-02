#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""serve.py — 本地靜態預覽伺服器（顯式指定 UTF-8 與 SVG/WOFF2 MIME）"""
import http.server
import os
import socketserver
import sys

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, "app")


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".svg": "image/svg+xml",
        ".woff2": "font/woff2",
        ".woff": "font/woff",
        ".ttf": "font/ttf",
        ".ico": "image/x-icon",
        ".js": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".html": "text/html; charset=utf-8",
    }

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=APP, **kw)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def log_message(self, fmt, *args):
        if args and str(args[1])[:1] in ("4", "5"):
            sys.stderr.write("%s %s\n" % (args[0], args[1]))


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5200
    os.chdir(APP)
    with socketserver.ThreadingTCPServer(("127.0.0.1", port), Handler) as httpd:
        print("漢蒙辭典 本地預覽： http://localhost:%d/" % port)
        print("繁體漢文： http://localhost:%d/?q=學生" % port)
        print("西里爾蒙文： http://localhost:%d/?q=ус" % port)
        print("（Ctrl+C 停止）")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n停止。")


if __name__ == "__main__":
    main()
