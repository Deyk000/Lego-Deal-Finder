"""Loopback HTTP entry point for the local development API."""
import json
import os
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit


from . import push, recognition, wishlist
from .catalogue import active_sets
from .database import initialize_database


class Handler(BaseHTTPRequestHandler):
    def send_json(self, status, body):
        payload = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(payload)

    def do_POST(self):
        if self.path != '/wishlist/device' or self.headers.get('Content-Type') != 'application/json':
            return self.send_json(HTTPStatus.NOT_FOUND, {'error':'not_found'})
        self.send_json(HTTPStatus.CREATED, {'token':wishlist.register()})

    def do_PUT(self):
        if self.path not in ('/wishlist','/push/device','/push/test') or self.headers.get('Content-Type') != 'application/json':
            return self.send_json(HTTPStatus.NOT_FOUND, {'error':'not_found'})
        try:
            size = int(self.headers.get('Content-Length','0'))
            if not 0 < size <= 20000:
                raise ValueError('Invalid request size')
            token = self.headers.get('Authorization','').removeprefix('Bearer ')
            body=json.loads(self.rfile.read(size))
            if self.path=='/push/test':
                if os.getenv('BRICKWATCH_PUSH_TEST_ENABLED')!='1':
                    return self.send_json(HTTPStatus.NOT_FOUND, {'error':'not_found'})
                if not isinstance(body,dict):
                    raise ValueError('Invalid test request')
                queued=push.queue_test(token,body.get('number'))
                return self.send_json(HTTPStatus.ACCEPTED if queued else HTTPStatus.TOO_MANY_REQUESTS,
                                      {'queued':queued})
            if self.path=='/push/device':
                push.register(token,body)
                return self.send_json(HTTPStatus.OK, {'registered':body['expo_token'] is not None} if 'expo_token' in body else {'registered':False})
            revision = wishlist.replace(token,body)
        except PermissionError:
            return self.send_json(HTTPStatus.UNAUTHORIZED, {'error':'invalid_device'})
        except (ValueError, UnicodeError):
            return self.send_json(HTTPStatus.BAD_REQUEST, {'error':'invalid_wishlist'})
        self.send_json(HTTPStatus.OK, {'revision':revision})

    def do_GET(self):
        if urlsplit(self.path).path == "/health":
            status, body = HTTPStatus.OK, {"status": "ok"}
        elif urlsplit(self.path).path == "/recognize":
            try:
                query = parse_qs(urlsplit(self.path).query,max_num_fields=24)
                items = recognition.find(query.get('number',[]),query.get('barcode',[]))
                status,body = HTTPStatus.OK, {'items':items}
            except ValueError:
                status,body = HTTPStatus.BAD_REQUEST, {'error':'invalid_identifiers'}
        elif urlsplit(self.path).path == "/catalogue":
            query = parse_qs(urlsplit(self.path).query)
            try:
                limit = int(query.get("limit", ["40"])[0])
                offset = int(query.get("offset", ["0"])[0])
                items = active_sets(query.get("q", [""])[0], limit, offset)
                status, body = HTTPStatus.OK, {"items": items, "currency": "EUR"}
            except ValueError:
                status, body = HTTPStatus.BAD_REQUEST, {"error": "invalid_page"}
        else:
            status, body = HTTPStatus.NOT_FOUND, {"error": "not_found"}
        self.send_json(status, body)


if __name__ == "__main__":
    initialize_database()
    port = int(os.environ.get("BRICKWATCH_API_PORT", "3001"))
    with ThreadingHTTPServer(("127.0.0.1", port), Handler) as server:
        server.serve_forever()
