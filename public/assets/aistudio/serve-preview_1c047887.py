"""Serve the actual compiled, isolated Phaser proof over localhost. No backend needed for preview."""
import functools,http.server,pathlib,sys
root=pathlib.Path(__file__).resolve().parent/'preview-build'
port=int(sys.argv[1]) if len(sys.argv)>1 else 4173
server=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
print(f'Open http://127.0.0.1:{port}/?preview=live-gbuffer (experimental, browser execution unverified)',flush=True)
try:server.serve_forever()
except KeyboardInterrupt:pass
finally:server.server_close()
