"""Checks the Reset chips option at every table: low, broke, cancelled and with a bet down."""
import http.server,threading
import os
from playwright.sync_api import sync_playwright
WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=WEB,**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8126),Q);threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[]
def ok(c,m):
    if not c: bad.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome');pg=b.new_page(viewport={'width':390,'height':844})
    pg.on('pageerror',lambda e:bad.append(str(e)[:300]))
    pg.goto('http://127.0.0.1:8126/index.html')
    def redraw(k): pg.evaluate("dispatchEvent(new Event('hashchange'))")
    for k in ['blackjack','craps','roulette','baccarat','threecard','uth','poker','count']:
        pg.evaluate(f"location.hash='{'blackjack-count-table' if k=='count' else k+'-play'}'");pg.wait_for_timeout(80)
        pg.locator('[data-act=sit]').first.click()
        chips=lambda: pg.evaluate(f"__app.S.stacks['{k}'].s")
        pg.evaluate(f"__app.S.stacks['{k}'].s=12.5");redraw(k)
        ok(pg.locator('[data-act=askreset]').count()==1,f'{k}: no button at 12.50')
        if k=='blackjack': pg.screenshot(path='s-reset-low.png')
        pg.click('[data-act=askreset]')
        if k=='blackjack': pg.screenshot(path='s-reset-ask.png')
        pg.click('[data-act=keep]');ok(chips()==12.5,f'{k}: keep changed chips')
        pg.click('[data-act=askreset]');pg.click('[data-act=buy][data-v="500"]');ok(chips()==12.5,f'{k}: choosing an amount changed chips')
        pg.click('[data-act=rebuy]');ok(chips()==500,f'{k}: reset gave {chips()}')
        ok(pg.evaluate("document.documentElement.scrollWidth")<=390,f'{k}: too wide')
        # a bet on the table blocks a reset
        pg.evaluate(f"__app.T['{k}'].out=25");redraw(k);ok(pg.locator('[data-act=askreset]').is_disabled(),f'{k}: reset allowed mid-bet')
        # broke right after a hand, with the result still showing
        pg.evaluate(f"(()=>{{const t=__app.T['{k}'];t.out=0;t.hist&&t.hist.push?.(...[]);__app.S.stacks['{k}'].s=0}})()");redraw(k)
        ok(pg.locator('[data-act=rebuy],[data-act=sit]').count()>=1,f'{k}: stuck at zero')
        pg.locator('[data-act=rebuy],[data-act=sit]').first.click();ok(chips()==500,f'{k}: broke reset gave {chips()}')
        ok(pg.evaluate(f"JSON.parse(localStorage.getItem('casino-how-to-v1')).stacks['{k}'].s")==500,f'{k}: not saved')
        pg.evaluate("document.querySelector('[data-act=buy][data-v=\"1000\"]')?.click()")
    # A real loss: bet everything until broke, then use the panel that appears over the finished hand
    pg.evaluate("location.hash='blackjack-play'");pg.wait_for_timeout(80);broke=False
    for i in range(60):
        pg.evaluate("__app.S.stacks.blackjack.s=5;__app.T.blackjack.bet=5");redraw('blackjack');pg.click('[data-act=bjdeal]')
        for _ in range(80):
            if not pg.evaluate("__app.T.blackjack.out"): break
            if pg.locator('[data-act=ins]').count(): pg.locator('[data-act=ins]').last.click()
            elif pg.locator('[data-act=bj][data-v=S]').count(): pg.click('[data-act=bj][data-v=S]')
            else: pg.wait_for_timeout(100)
        pg.wait_for_timeout(100)
        if pg.evaluate("__app.S.stacks.blackjack.s")==0: broke=True;break
    ok(broke,'never went broke');ok(pg.locator('[data-act=rebuy]').count()==1,'no panel after losing it all')
    pg.screenshot(path='s-reset-broke.png');pg.click('[data-act=rebuy]');ok(pg.evaluate("__app.S.stacks.blackjack.s")>=200,'panel did not reset')
print('bad',len(bad),'err',bad)
