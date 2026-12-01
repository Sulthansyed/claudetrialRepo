# Runs $LIB/core/tts/tts_zh.py with this machine's HTTPS proxy and its CA bundle (cloud sandbox only).
import os, ssl, sys, runpy
import edge_tts, edge_tts.network as net, edge_tts.communicate as com
ca = os.environ.get('SSL_CERT_FILE')
if ca:
    ctx = ssl.create_default_context(cafile=ca)
    net.SSL_CTX = ctx; com.SSL_CTX = ctx
proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
if proxy:
    _init = com.Communicate.__init__
    def init(self, *a, **k):
        k.setdefault('proxy', proxy); _init(self, *a, **k)
    com.Communicate.__init__ = init
    edge_tts.Communicate = com.Communicate
script = os.path.join(os.environ['LIB'], 'core/tts/tts_zh.py')
sys.argv = [script] + sys.argv[1:]
runpy.run_path(script, run_name='__main__')
