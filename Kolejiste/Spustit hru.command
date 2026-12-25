#!/bin/bash
# Spustí hru Kolejiště za odměnu na tomto Macu a otevře ji v prohlížeči.
cd "$(dirname "$0")" || exit 1
exec /usr/bin/python3 - <<'PY'
import http.server, os, urllib.request, subprocess, sys
PORT = int(os.environ.get('KZO_PORT', 8124)); URL = f'http://localhost:{PORT}/'
def otevri():
    if not os.environ.get('KZO_TEST'): subprocess.run(['open', URL])
class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True
class Obsluha(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache'); super().end_headers()
    def log_message(self, *a): pass
def bezi():
    try: return 'Kolejiště za odměnu' in urllib.request.urlopen(URL, timeout=3).read().decode('utf-8', 'ignore')
    except Exception: return False
if bezi():
    print('Hra už běží, otevírám ji v prohlížeči:', URL); otevri(); sys.exit()
try: s = Server(('127.0.0.1', PORT), Obsluha)
except OSError: print(f'Port {PORT} používá jiný program. Zavři ho a zkus to znovu.'); sys.exit(1)
print('Hra běží na adrese', URL); print('Toto okno nech při hraní otevřené. Hru ukončíš jeho zavřením.', flush=True); otevri()
try: s.serve_forever()
except KeyboardInterrupt: print('\nHra je ukončená.')
PY
