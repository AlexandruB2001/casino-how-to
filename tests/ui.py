import sys,http.server,threading,functools,random
import os
from playwright.sync_api import sync_playwright
WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=WEB)
H.log_message=lambda *a:None
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=WEB,**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),Q);threading.Thread(target=srv.serve_forever,daemon=True).start()
U='http://127.0.0.1:8123/index.html'
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome')
    pg=b.new_page(viewport={'width':390,'height':844});errs=[]
    pg.route('**/*googleapis*/**',lambda r:r.abort())
    pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    pg.goto(U);pg.wait_for_timeout(300);pg.screenshot(path='s-floor.png',full_page=True)
    pg.locator('g[data-g=blackjack]').click();pg.wait_for_timeout(200);pg.screenshot(path='s-sheet.png')
    pg.click('dialog [data-v=learn]')
    def wide(n):
        w=pg.evaluate('document.documentElement.scrollWidth');
        if w>390: errs.append(f'{n} width {w}')
    for g in ['blackjack','craps','roulette','baccarat','threecard','uth','poker']:
        for t in ['learn','strategy','play']:
            pg.evaluate(f"location.hash='{g}-{t}'");pg.wait_for_timeout(60);wide(g+t)
            if t=='learn':
                for i in range(8):
                    if pg.locator('[data-act=tut]').count()==0:break
                    pg.locator('[data-act=tut]').first.click();pg.click('[data-act=tutnext]')
            if t=='strategy': pg.screenshot(path=f's-{g}-strat.png',full_page=True)
        if pg.locator('[data-act=sit]').count(): pg.locator('[data-act=sit]').first.click()
        # random monkey
        skip="[data-act=home],[data-act=tab],[data-act=coach]"
        for i in range(220):
            r=pg.evaluate("""()=>{const a=[...document.querySelectorAll('#view [data-act]:not([disabled])')].filter(e=>!['home','tab','reset'].includes(e.dataset.act));const el=a[Math.floor(Math.random()*a.length)];el&&el.click();
              const A=window.__app,k=location.hash.slice(1).split('-')[0],t=A.T[k],s=A.S.stacks[k];if(!s||!t)return null;
              const live=t.bets?Object.values(t.bets).reduce((x,y)=>x+y,0):null;
              return {s:s.s,out:t.out,live,ph:t.phase}}""")
            if r:
                if r['s']<-0.01 or (r['live'] is not None and abs(r['live']-r['out'])>.02) or (r['ph'] in('bet','done') and r['out']>.01): errs.append(f'{g} ledger {r}');break
            if i%25==0: pg.wait_for_timeout(750 if g=='blackjack' else 20); wide(g+'play')
        pg.wait_for_timeout(3300 if g=='roulette' else 100)
        pg.screenshot(path=f's-{g}-play.png',full_page=True)
    # counting flow
    for s in ['','-values','-deck','-true','-index']:
        pg.evaluate(f"location.hash='blackjack-count{s}'");pg.wait_for_timeout(60);wide('count'+s);pg.screenshot(path=f's-count{s}.png',full_page=True)
    pg.evaluate("location.hash='blackjack-count-table'");pg.wait_for_timeout(80);pg.locator('[data-act=sit]').first.click()
    n=0
    for i in range(60):
        if pg.locator('[data-act=check]').count():
            rc=pg.evaluate("__app.L.running(__app.T.count.seen)");unseen=pg.evaluate("__app.T.count.seen.length+__app.T.count.shoe.length")
            if unseen!=312: errs.append(f'cards {unseen}')
            pg.click('[data-act=check]');
            for _ in range(abs(rc)): pg.click(f'[data-act=step][data-v="{1 if rc>0 else -1}"]')
            if n==1: pg.click('[data-act=step][data-v="1"]')
            pg.click('[data-act=answer]');pg.screenshot(path=f's-check{n}.png',full_page=True)
            pg.click('[data-act=answer]');pg.screenshot(path=f's-check{n}b.png',full_page=True);pg.click('[data-act=endcheck]');n+=1
            if n==3:break
        elif pg.locator('[data-act=bjdeal]').count(): pg.click('[data-act=bjdeal]')
        elif pg.locator('[data-act=ins]').count(): pg.locator('[data-act=ins]').first.click()
        elif pg.locator('[data-act=bj]').count(): pg.click('[data-act=bj][data-v=S]')
        else: pg.wait_for_timeout(400)
    print('checks',n,pg.evaluate('JSON.stringify(__app.S.cnt)'))
    pg.evaluate("location.hash='desk'");pg.wait_for_timeout(60);wide('desk')
    pg.set_viewport_size({'width':1200,'height':850});pg.evaluate("location.hash=''");pg.wait_for_timeout(100);pg.screenshot(path='s-wide.png')
    print('ERR',errs)
