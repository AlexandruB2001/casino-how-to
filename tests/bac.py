import http.server,threading
import os
from playwright.sync_api import sync_playwright
WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=WEB,**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8124),Q);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome');pg=b.new_page(viewport={'width':390,'height':844});errs=[]
    pg.route('**/*googleapis*/**',lambda r:r.abort());pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    pg.add_init_script("const o=setTimeout;window.setTimeout=(f,m,...a)=>o(f,(m||0)/12,...a)")
    pg.goto('http://127.0.0.1:8124/index.html#baccarat-play');pg.locator('[data-act=sit]').first.click()
    bad=0;asks=0;shot=False
    for h in range(24):
        if h==14: pg.click('[data-act=bguess][data-v=true]')
        for s in ['player','banker']: pg.click(f'[data-k={s}]')
        before=pg.evaluate("__app.S.stacks.baccarat.s+__app.T.baccarat.out");pg.click('[data-act=bdeal]')
        for _ in range(200):
            ph=pg.evaluate("__app.T.baccarat.phase")
            if ph=='done':break
            if ph in 'PB' and pg.locator('[data-act=bcall]').count():
                asks+=1
                if ph=='B' and not shot and pg.evaluate("__app.T.baccarat.n.p")==3: pg.wait_for_timeout(350);pg.screenshot(path='bac-ask.png');shot=True
                pg.locator('[data-act=bcall]').first.click()
            pg.wait_for_timeout(15)
        r=pg.evaluate("(()=>{const t=__app.T.baccarat,r=t.res;return {w:r.win,s:__app.S.stacks.baccarat.s,o:t.out,full:t.n.p===r.p.length&&t.n.b===r.b.length}})()")
        exp={'player':0,'banker':-1.25,'tie':0}[r['w']]
        if abs(r['s']-before-exp)>.011 or r['o'] or not r['full']: bad+=1;print(r,before)
        if h==3: pg.wait_for_timeout(350);pg.screenshot(path='bac-done.png',full_page=True)
    print('bad',bad,'asks',asks,'err',errs)
