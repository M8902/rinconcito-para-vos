"""Servidor local de desarrollo, sin dependencias externas."""
import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

parser = argparse.ArgumentParser()
parser.add_argument('--host', default='127.0.0.1')
parser.add_argument('--port', type=int, default=3000)
parser.add_argument('--strictPort', action='store_true')
args = parser.parse_args()
server = ThreadingHTTPServer((args.host, args.port), SimpleHTTPRequestHandler)
print(f'Preview en http://{args.host}:{args.port}', flush=True)
server.serve_forever()
