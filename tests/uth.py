import http.server,threading,random
import os
from playwright.sync_api import sync_playwright
WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=WEB,**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8125),Q);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome');pg=b.new_page(viewport={'width':390,'height':844});errs=[]
    pg.route('**/*googleapis*/**',lambda r:r.abort());pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    pg.goto('http://127.0.0.1:8125/index.html#uth-play');pg.click('[data-act=buy][data-v="5000"]');pg.locator('[data-act=sit]').first.click()
    paths=set();shot=0;bad=0
    for h in range(40):
        if pg.locator('[data-act=rebuy]').count(): break
        before=pg.evaluate("__app.S.stacks.uth.s");pg.click('[data-act=udeal]');path=[]
        for _ in range(12):
            ph,nb=pg.evaluate("[__app.T.uth.phase,__app.T.uth.nb]")
            face=pg.locator('.tablew > div:nth-of-type(3) .card:not(.x)').count()
            if face!=nb: errs.append(f'board {face} vs {nb} {ph}')
            path.append(ph[0]+str(nb))
            if ph=='done':break
            if ph in('run','turn'):
                if nb==4 and ph=='run' and not shot: pg.wait_for_timeout(350);pg.screenshot(path='uth.png');shot=1
                pg.click('[data-act=unext]')
            else:
                o=pg.locator('[data-act=uact]:not([disabled])');o.nth(random.randrange(o.count())).click()
        paths.add(' '.join(path))
        o,s,log=pg.evaluate("[__app.T.uth.out,__app.S.stacks.uth.s,__app.T.uth.log.reduce((a,x)=>a+x[1],0)]")
        if o or abs(s-before-log)>.01: bad+=1
    print('bad',bad,'err',errs);[print(x) for x in sorted(paths)]
