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
            if pg.locator('[data-act=ins]').count(): pg.click('[data-act=ins][data-v="0"]')  # with no chips left, insurance cannot be bought
            elif pg.locator('[data-act=bj][data-v=S]').count(): pg.click('[data-act=bj][data-v=S]')
            else: pg.wait_for_timeout(100)
        pg.wait_for_timeout(100)
        if pg.evaluate("__app.S.stacks.blackjack.s")==0: broke=True;break
    ok(broke,'never went broke');ok(pg.locator('[data-act=rebuy]').count()==1,'no panel after losing it all')
    pg.screenshot(path='s-reset-broke.png');pg.click('[data-act=rebuy]');ok(pg.evaluate("__app.S.stacks.blackjack.s")>=200,'panel did not reset')
    # --- scores ---
    b2=p.chromium.launch(channel='chrome');pg=b2.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:bad.append(str(e)[:300]))
    pg.goto('http://127.0.0.1:8126/index.html')
    btn=lambda v: pg.locator(f'[data-act=rescore][data-v={v}]')
    for h in ['blackjack-strategy','threecard-strategy','uth-strategy','blackjack-count-true','blackjack-count-index','blackjack-count-values']:
        pg.evaluate(f"location.hash='{h}'");pg.wait_for_timeout(80);val=h.endswith('values')
        ok(btn('drill').count()==0,f'{h}: reset shown with no score')
        for i in range(3):
            pg.locator('[data-act=val]' if val else '[data-act=dpick]').first.click()
            if not val and i<2: pg.click('[data-act=dnext]')
        ok('of 3 right' in pg.inner_text('.score'),f'{h}: score missing')
        ok(pg.evaluate("document.documentElement.scrollWidth")<=390,f'{h}: too wide')
        pg.screenshot(path=f's-score-{h}.png');btn('drill').click()
        ok(btn('drill').count()==0 and 'of 3 right' not in pg.inner_text('#view'),f'{h}: score not cleared')
        pg.locator('[data-act=val]' if val else '[data-act=dpick]').first.click();ok('of 1 right' in pg.inner_text('.score'),f'{h}: did not restart at 1')
    def saved(k): return pg.evaluate(f"JSON.parse(localStorage.getItem('casino-how-to-v1')).{k}.n")
    # Chart accuracy at the blackjack table
    pg.evaluate("location.hash='blackjack-play'");pg.wait_for_timeout(80);pg.locator('[data-act=sit]').first.click()
    pg.evaluate("__app.S.acc.ok=5;__app.S.acc.n=7;dispatchEvent(new Event('hashchange'))");chips=pg.evaluate("__app.S.stacks.blackjack.s")
    pg.screenshot(path='s-score-acc.png');btn('acc').click();ok(btn('acc').count()==0 and saved('acc')==0,'chart accuracy not cleared');ok(pg.evaluate("__app.S.stacks.blackjack.s")==chips,'score reset touched chips')
    # Running counts, in the middle of a count check
    pg.evaluate("location.hash='blackjack-count-table'");pg.wait_for_timeout(80);pg.locator('[data-act=sit]').first.click()
    pg.evaluate("__app.S.cnt.ok=5;__app.S.cnt.n=7;__app.T.count.shoe=__app.L.shoe(6);__app.T.count.check={at:1,v:0};dispatchEvent(new Event('hashchange'))")
    ok(btn('cnt').count()==1,'no running count reset');pg.screenshot(path='s-score-cnt.png')
    if btn('cnt').count(): btn('cnt').click();ok(saved('cnt')==0 and btn('cnt').count()==0,'running counts not cleared');ok(pg.evaluate("!!__app.T.count.check"),'count check lost')
    # Baccarat draw calls
    pg.evaluate("location.hash='baccarat-play'");pg.wait_for_timeout(80);pg.locator('[data-act=sit]').first.click()
    pg.evaluate("__app.T.baccarat.calls=7;__app.T.baccarat.callsOk=5;dispatchEvent(new Event('hashchange'))");ok(btn('calls').count()==1,'no draw call reset')
    if btn('calls').count(): btn('calls').click();ok(btn('calls').count()==0,'draw calls not cleared')
print('bad',len(bad),'err',bad)
