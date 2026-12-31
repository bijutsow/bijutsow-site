# small test server that answers byte ranges, so films can be moved to a moment
import http.server,os,re,sys
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(s):
        p=s.translate_path(s.path); m=re.match(r'bytes=(\d+)-(\d*)',s.headers.get('Range',''))
        if not m or not os.path.isfile(p): return super().do_GET()
        n=os.path.getsize(p); a=int(m[1]); b=min(int(m[2] or n-1),n-1)
        s.send_response(206); s.send_header('Content-Type',s.guess_type(p)); s.send_header('Accept-Ranges','bytes'); s.send_header('Content-Range',f'bytes {a}-{b}/{n}'); s.send_header('Content-Length',str(b-a+1)); s.end_headers()
        with open(p,'rb') as f: f.seek(a); s.wfile.write(f.read(b-a+1))
os.chdir(sys.argv[2]); http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),H).serve_forever()
