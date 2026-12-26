"""Smoke test the bundled Voltige entry point with Chrome's mobile viewport emulation."""
import base64
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import pathlib
import shutil
import subprocess
import threading
import time
import urllib.error
import urllib.request

out = pathlib.Path('voltige-render')
out.mkdir(exist_ok=True)
handler = functools.partial(SimpleHTTPRequestHandler, directory='build/assets/game')
site = ThreadingHTTPServer(('127.0.0.1',0),handler)
threading.Thread(target=site.serve_forever,daemon=True).start()
driver = subprocess.Popen([shutil.which('chromedriver') or 'chromedriver','--port=9515'])
session = ''

def api(path, body=None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request('http://127.0.0.1:9515'+session+path,data,
                                 headers={'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(req,timeout=35) as res:
            return json.loads(res.read())['value']
    except urllib.error.HTTPError as error:
        print(error.read().decode()[:650])
        raise

def run(code):
    return api('/execute/sync',{'script':code,'args':[]})

def viewport(width,height):
    api('/goog/cdp/execute',{'cmd':'Emulation.setDeviceMetricsOverride','params':
        {'width':width,'height':height,'deviceScaleFactor':1,'mobile':True}})
    time.sleep(.65)

def capture(name):
    (out/(name+'.png')).write_bytes(base64.b64decode(api('/screenshot')))

try:
    time.sleep(.65)
    session='/session/'+api('/session',{'capabilities':{'alwaysMatch':{'browserName':'chrome',
        'goog:chromeOptions':{'args':['--headless=new','--enable-unsafe-swiftshader',
           '--use-angle=swiftshader','--disable-dev-shm-usage','--window-size=980,650']}}}})['sessionId']
    viewport(844,390)
    api('/url',{'url':'http://127.0.0.1:'+str(site.server_port)+'/voltige.html'})
    for _ in range(60):
        if run("return !document.querySelector('#intro').hidden"):break
        time.sleep(.22)
    capture('choix')
    assert run("return !document.querySelector('#intro').hidden && document.querySelectorAll('[data-start]').length === 3")
    viewport(390,844)
    capture('portrait')
    run("document.getElementById('freeMode').click(); document.getElementById('rotor').click()")
    time.sleep(.9)
    capture('libre')
    assert run("return !document.querySelector('#storm').hidden && !document.querySelector('#dive').hidden")
    viewport(844,390)
    run("document.getElementById('storm').click()")
    time.sleep(.6)
    capture('tempete')
    run("document.getElementById('pause').click();document.getElementById('again').click();document.getElementById('missionMode').click();document.getElementById('rotor').click()")
    time.sleep(.85)
    capture('mission')
    assert run("return document.getElementById('dive').hidden && document.getElementById('shot').textContent==='Lames'")
finally:
    if session:
        try:
            log=api('/se/log',{'type':'browser'})
            (out/'console.txt').write_text('\n'.join(e['message'][:400] for e in log))
        except Exception as e:
            print(e)
        try:
            urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:9515'+session,method='DELETE'),timeout=3).close()
        except Exception:
            pass
    driver.terminate()
    site.shutdown()
