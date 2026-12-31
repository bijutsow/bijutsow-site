import http.server,os,sys
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):
        q=super().translate_path(p); return q+'.html' if not os.path.exists(q) and os.path.exists(q+'.html') else q
    def end_headers(s): s.send_header('Cache-Control','public,max-age=0,must-revalidate'); super().end_headers()   # as Netlify does
    def log_message(*a): pass
H.extensions_map['.webmanifest']='application/manifest+json'
os.chdir('/home/claude/word/dominio'); http.server.ThreadingHTTPServer.allow_reuse_address=True; http.server.ThreadingHTTPServer(('127.0.0.1',4195),H).serve_forever()
