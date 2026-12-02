# Alternative test runner when Node is not installed: python3 test/run_headless.py . test/run.html (needs Python Playwright + Chromium). Runs test/run.html in headless Chromium and exits 1 on any failure.
import sys, json, http.server, threading, functools, socketserver
from playwright.sync_api import sync_playwright
root = sys.argv[1]; page_path = sys.argv[2]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
H.log_message = lambda *a: None
srv = socketserver.TCPServer(('127.0.0.1', 0), H); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(f'http://127.0.0.1:{port}/{page_path}'); pg.wait_for_function('window.__results', timeout=30000)
    r = pg.evaluate('window.__results'); b.close()
bad = {k: v for k, v in r.items() if not v.get('ok')}
for k, v in r.items(): print(('PASS ' if v.get('ok') else 'FAIL ') + k + f" ({v.get('runs')})")
if bad: print(json.dumps(bad, indent=1)[:3000])
if errs: print('ERR', errs)
sys.exit(1 if bad or errs else 0)
