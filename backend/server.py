"""Loopback HTTP entry point for the local development API."""
import json
import os
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit


from .database import initialize_database


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path == "/health":
            status, body = HTTPStatus.OK, {"status": "ok"}
        else:
            status, body = HTTPStatus.NOT_FOUND, {"error": "not_found"}
        payload = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(payload)


if __name__ == "__main__":
    initialize_database()
    port = int(os.environ.get("BRICKWATCH_API_PORT", "3001"))
    with ThreadingHTTPServer(("127.0.0.1", port), Handler) as server:
        server.serve_forever()
