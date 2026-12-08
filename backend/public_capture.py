"""Rate-limited public captures, limited to approved storefront origins."""
import re
import time
from collections import Counter
from datetime import timezone
from email.utils import parsedate_to_datetime
from urllib.error import HTTPError
from urllib.parse import quote, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from urllib.robotparser import RobotFileParser

AGENT = 'Brickwatch/1.0 (personal LEGO price tracker)'
HOSTS = {'comsed.net', 'www.lego.com', 'brickset.com', 'www.ozone.bg', 'bricks.bg'}
MAX_BYTES = 24 * 1024 * 1024


def allowed_origin(url):
    uri = urlsplit(url)
    return uri.scheme == 'https' and uri.netloc in HOSTS


class PublicCapture:
    def __init__(self, blocked_until, block_host):
        self.blocked_until = blocked_until
        self.block_host = block_host
        self.robots = {}
        self.last = {}
        self.requests = Counter()

        class Redirect(HTTPRedirectHandler):
            def redirect_request(inner, req, fp, code, msg, headers, newurl):
                if not allowed_origin(newurl) or urlsplit(req.full_url).netloc != urlsplit(newurl).netloc:
                    raise ValueError('Redirect left the approved source')
                self.check(newurl)
                self.pace(urlsplit(newurl).netloc)
                return super().redirect_request(req, fp, code, msg, headers, newurl)

        self.opener = build_opener(Redirect())

    def pace(self, host, delay=3):
        time.sleep(max(0, self.last.get(host, 0) + delay - time.monotonic()))
        self.last[host] = time.monotonic()
        self.requests[host] += 1

    def check(self, url):
        if not allowed_origin(url):
            raise ValueError('Unapproved capture origin')
        host = urlsplit(url).netloc
        if self.blocked_until(host) > time.time():
            raise ValueError('Source is paused after rejecting requests')
        if urlsplit(url).path == '/robots.txt':
            return
        if host not in self.robots or self.robots[host][0] <= time.time():
            try:
                raw, _, _ = self.download('https://' + host + '/robots.txt', 128 * 1024)
            except OSError as error:
                raise ValueError(f'Could not verify robots policy for {host}') from error
            policy = RobotFileParser()
            policy.parse(raw.decode('utf-8-sig').splitlines())
            self.robots[host] = (time.time() + 3600, policy)
        if not self.robots[host][1].can_fetch(AGENT, url):
            raise ValueError('Source robots policy disallows this URL')

    def download(self, url, limit):
        host = urlsplit(url).netloc
        policy = self.robots.get(host)
        self.pace(host, max(3, (policy[1].crawl_delay(AGENT) or 0) if policy else 0))
        url = quote(url, safe=':/%?=&;,+-_.~')
        try:
            with self.opener.open(Request(url, headers={'User-Agent': AGENT, 'Cache-Control': 'no-cache'}), timeout=15) as response:
                raw = response.read(limit + 1)
                if len(raw) > limit:
                    raise ValueError('Source response exceeded the size limit')
                received = int(time.time())
                age = max(0, int(response.headers.get('Age', '0')))
                checked = received - age
                if header := response.headers.get('Date'):
                    server_time = parsedate_to_datetime(header)
                    checked = min(checked, int(server_time.astimezone(timezone.utc).timestamp()))
                return raw, response.geturl(), checked
        except HTTPError as error:
            if error.code in (401, 403, 429, 503):
                delay = 3600 if error.code in (401, 403) else 900
                retry_after = error.headers.get('Retry-After', '')
                if re.fullmatch(r'\d+', retry_after):
                    delay = max(delay, int(retry_after))
                elif retry_after:
                    try:
                        delay = max(delay, int(parsedate_to_datetime(retry_after).timestamp() - time.time()))
                    except (ValueError, TypeError, OverflowError):
                        pass
                self.block_host(host, int(time.time()) + delay, error.code)
            raise

    def get(self, url, limit=2 * 1024 * 1024):
        self.check(url)
        return self.download(url, limit)
