#!/usr/bin/env python3
"""Serve a slaydy deck folder on localhost, with Save writing back to deck.html.

Usage:  python3 serve.py [folder] [--port 8000] [--deck deck.html] [--open]

What it adds to a plain static server:
  · the deck page gets a flag, so the runtime's Save button (⌘S, D) POSTs the clean
    slide markup to /__slaydy/save, which rewrites deck.html in place. Pasted images
    go to images/ as files, never base64. Git sees a small readable diff.
  · the runtime polls /__slaydy/mtime and reloads when deck.html changes on disk —
    Claude editing the file, a git checkout — and keeps your slide and edit mode.
    It never reloads over unsaved edits; it says so instead.

It listens on 127.0.0.1 only. The two write endpoints take only fixed targets (the
deck file, and files under images/), and refuse requests that didn't come from the
deck page itself, so a stray web page can't write to your folder.

UPSTREAM-OWNED like standalone.py: a fork doesn't edit it (UPDATING.md §1).
"""
import argparse, http.server, os, re, sys, tempfile, threading, webbrowser
from pathlib import Path
from urllib.parse import urlparse, parse_qs

FLAG_RE = re.compile(rb'<script>window\.slaydyServer=[^<]*</script>\n?')
IMG_EXT = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".avif"}
MAX_BODY = 64 * 1024 * 1024


def make_handler(root: Path, deck: Path):
    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=str(root), **kw)

        def log_message(self, fmt, *args):            # quiet: only saves are interesting
            if self.path.startswith("/__slaydy/save") or self.path.startswith("/__slaydy/asset"):
                sys.stderr.write("  " + (fmt % args) + "\n")

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

        def _reply(self, code, body=b"", ctype="text/plain; charset=utf-8"):
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def _is_deck(self):
            p = urlparse(self.path).path
            return p in ("/", "/" + deck.name) or (root / p.lstrip("/")).resolve() == deck.resolve()

        def do_GET(self):
            p = urlparse(self.path).path
            if p == "/__slaydy/mtime":
                return self._reply(200, str(deck.stat().st_mtime_ns).encode())
            if self._is_deck():
                html = deck.read_bytes()
                flag = b'<script>window.slaydyServer=true;window.slaydyMtime="%d"</script>\n' % deck.stat().st_mtime_ns
                html = html.replace(b"<head>", b"<head>\n" + flag, 1) if b"<head>" in html else flag + html
                return self._reply(200, html, "text/html; charset=utf-8")
            return super().do_GET()

        def _same_origin(self):
            # a custom header makes a cross-site fetch preflight (which we don't answer);
            # Origin is the second lock for anything that slips through
            if self.headers.get("X-Slaydy") != "1":
                return False
            origin = self.headers.get("Origin")
            return origin is None or urlparse(origin).netloc == self.headers.get("Host")

        def do_POST(self):
            u = urlparse(self.path)
            if not u.path.startswith("/__slaydy/") or not self._same_origin():
                return self._reply(403, b"forbidden")
            n = int(self.headers.get("Content-Length") or 0)
            if n <= 0 or n > MAX_BODY:
                return self._reply(400, b"bad size")
            body = self.rfile.read(n)
            if u.path == "/__slaydy/save":
                if b'class="deck' not in body or not body.lstrip()[:9].lower() == b"<!doctype":
                    return self._reply(400, b"not a deck page")
                base = self.headers.get("X-Slaydy-Base")
                if base and base != str(deck.stat().st_mtime_ns):
                    return self._reply(409, b"deck.html changed on disk")
                body = FLAG_RE.sub(b"", body)           # the flag is ours, never the file's
                self._write(deck, body)
                sys.stderr.write(f"  saved {deck.name} ({len(body) // 1024} KB)\n")
                return self._reply(200, str(deck.stat().st_mtime_ns).encode())
            if u.path == "/__slaydy/asset":
                rel = (parse_qs(u.query).get("path") or [""])[0]
                target = (root / rel).resolve()
                images = (root / "images").resolve()
                ok = re.fullmatch(r"images/[A-Za-z0-9._-]+", rel) and target.parent == images \
                    and target.suffix.lower() in IMG_EXT
                if not ok:
                    return self._reply(400, b"bad asset path")
                images.mkdir(exist_ok=True)
                self._write(target, body)
                return self._reply(200, b"ok")
            return self._reply(404, b"no such endpoint")

        @staticmethod
        def _write(path: Path, data: bytes):
            fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=".slaydy-")
            try:
                with os.fdopen(fd, "wb") as f:
                    f.write(data)
                os.replace(tmp, path)
            finally:
                if os.path.exists(tmp):
                    os.unlink(tmp)

    return Handler


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("folder", nargs="?", default=".")
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--deck", default="deck.html")
    ap.add_argument("--open", action="store_true", help="open the deck in the default browser")
    a = ap.parse_args()
    root = Path(a.folder).resolve()
    deck = (root / a.deck).resolve()
    if not deck.is_file():
        sys.exit(f"no {a.deck} in {root}")
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", a.port), make_handler(root, deck))
    url = f"http://localhost:{a.port}/"
    print(f"serving {deck.name} from {root}\n  {url}   (Save writes back here; Ctrl+C stops)")
    if a.open:
        threading.Timer(0.4, webbrowser.open, [url]).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
