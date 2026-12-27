"""Pause and continue in the two timed counting drills: nothing moves while paused, no card is skipped, paused time is not counted."""
import http.server,threading,os,sys
from playwright.sync_api import sync_playwright
WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','web')
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=WEB,**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8128),Q);threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[];n=0
def ok(c,m):
    global n;n+=1
    if not c: bad.append(m)
SUIT={'clubs':0,'diamonds':1,'hearts':2,'spades':3}
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome')
    for size in (1,2):
        pg=b.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:bad.append(str(e)[:300]))
        pg.clock.install();pg.goto('http://127.0.0.1:8128/index.html#blackjack-count-deck');pg.clock.pause_at(pg.evaluate('Date.now()')/1000+5)  # frozen: only run_for moves time
        at=lambda:pg.locator('#flashn').inner_text()
        now=lambda:pg.evaluate("[...document.querySelectorAll('#flash .card')].map(e=>e.getAttribute('aria-label'))")
        hide=lambda h:pg.evaluate("h=>{Object.defineProperty(document,'hidden',{value:h,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}",h)
        if size==2: pg.click('[data-act=dksize][data-v="2"]')
        pg.click('[data-act=dkgo]');step=1000*(1.3 if size==2 else 1);seen=[now()];left=(51-1)//size if size==1 else 25
        for i in range(left):
            if i in (0,5,left-1):
                a=at();c=now()
                if i==5: hide(True);hide(False)      # leaving the app pauses it
                else: pg.click('[data-act=dkpause]')
                ok('Paused' in pg.locator('main,body').first.inner_text(),f'no paused note {size}/{i}')
                pg.clock.run_for(60000);ok(at()==a and now()==c,f'moved while paused {size}/{i}')
                if size==1 and i==0: pg.screenshot(path='s-pause-deck.png',full_page=True)
                pg.click('[data-act=dkpause]');ok(now()==c,f'card changed on continue {size}/{i}')
                pg.clock.run_for(step-50);ok(now()==c,f'next card came early {size}/{i}');pg.clock.run_for(60)
            else: pg.clock.run_for(step)
            seen.append(now())
        flat=[x for s in seen for x in s];ok(len(flat)==51 and len(set(flat))==51,f'{size}: {len(flat)} cards, {len(set(flat))} different')
        # double pause and continue must not start two clocks: covered by the count above. Now the end of the deck
        pg.clock.run_for(step+50);ok(pg.locator('[data-act=dkans]').count()==1,f'{size}: did not ask for the count')
        pg.click('[data-act=dkans]');t=pg.locator('.msg').first.inner_text();secs=int(t.split(' in ')[1].split()[0])
        ok(abs(secs-(left+1)*step/1000)<=3,f'{size}: says {secs} seconds, expected about {(left+1)*step/1000}')
        # Stop while paused, start again, and leave while paused
        pg.click('[data-act=dkgo]');pg.click('[data-act=dkpause]');pg.click('[data-act=dkstop]');ok(pg.locator('[data-act=dkgo]').count()==1,'stop while paused')
        pg.click('[data-act=dkgo]');ok(pg.locator('[data-act=dkpause]').inner_text()=='Pause','new deck started paused')
        pg.click('[data-act=dkpause]');pg.evaluate("location.hash='blackjack-learn'");pg.clock.run_for(5000);pg.evaluate("location.hash='blackjack-count-deck'");pg.clock.run_for(200);ok(pg.locator('[data-act=dkgo]').count()==1,'left while paused')
        # Card values: the card is hidden, answers are locked, paused time is not counted
        pg.evaluate("location.hash='blackjack-count-values'");pg.clock.run_for(200)
        pg.click('[data-act=val][data-v="1"]');pg.click('[data-act=valpause]');ok(pg.locator('[data-act=val]').count()==0 and pg.locator('.big .card.x').count()==1,'values: card shown while paused')
        if size==1: pg.screenshot(path='s-pause-values.png',full_page=True)
        pg.clock.run_for(9000);pg.click('[data-act=valpause]');ok(pg.locator('.big .card.x').count()==0,'values: still hidden');pg.clock.run_for(500);pg.click('[data-act=val][data-v="0"]')
        s=pg.locator('.score').first.inner_text();ok('of 2 right' in s and float(s.split('right, ')[1].split()[0])<1,f'values score {s!r}')
        ok(pg.evaluate('document.documentElement.scrollWidth')<=390,'too wide');pg.close()
    # Play and count: the dealer's cards can be paused, stepped through and continued
    for how in ('continue','step','leave','hide'):
        pg=b.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:bad.append(str(e)[:300]))
        pg.clock.install();pg.goto('http://127.0.0.1:8128/index.html#blackjack-count-table');pg.clock.pause_at(pg.evaluate('Date.now()')/1000+5)  # frozen: only run_for moves time
        pg.locator('[data-act=sit]').first.click();C='__app.T.count';E=lambda x:pg.evaluate(x)
        for _ in range(60):
            if pg.locator('[data-act=check]').count():
                pg.click('[data-act=check]')
                while pg.locator('[data-act=answer]').count(): pg.click('[data-act=answer]')
                pg.click('[data-act=endcheck]')
            pg.click('[data-act=bjdeal]')
            if pg.locator('[data-act=ins]').count(): pg.click('[data-act=ins][data-v="0"]')
            if E(C+'.phase')=='play': break
            pg.clock.run_for(20000)
        # You have 20, the dealer has 5 and only twos to draw: 5, 7, 9, 11, 13, 15, 17
        E(f"{C}.hands[0].cards=[8,21];{C}.dealer=[0,14];{C}.shoe={C}.shoe.map(()=>13)")
        ln=lambda:E(C+'.dealer.length');pg.click('[data-act=bj][data-v="S"]');pg.clock.run_for(1150);ok(ln()==2,'dealer drew too soon');pg.clock.run_for(100);ok(ln()==3,'dealer did not draw')
        if how=='hide': E("()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}")
        else: pg.click('[data-act=bjpause]')
        seen=E(C+'.seen.length');pg.clock.run_for(60000);ok(ln()==3 and E(C+'.seen.length')==seen,f'{how}: dealer moved while paused')
        if how=='continue': pg.screenshot(path='s-pause-table.png',full_page=True)
        if how=='step':
            for want in (4,5,6,7,8): pg.click('[data-act=bjstep]');ok(ln()==want,f'step to {want}: {ln()}');pg.clock.run_for(5000);ok(ln()==want,'moved after a step')
            ok(E(C+'.phase')=='dealer','finished early');pg.click('[data-act=bjstep]')
        else:
            if how=='leave': E("location.hash='blackjack-learn'");pg.clock.run_for(9000);E("location.hash='blackjack-count-table'");pg.clock.run_for(200);ok(ln()==3,'moved while away')
            for _ in range(3): pg.click('[data-act=bjpause]') if pg.locator('[data-act=bjpause]').count() else None   # quick taps must not start two clocks
            pg.clock.run_for(1250);ok(ln()==4,f'{how}: {ln()} cards after continuing, want 4');pg.clock.run_for(9000)
        ok(E(C+'.phase')=='done' and ln()==8,f"{how}: ended {E(C+'.phase')} with {ln()}");ok(E(C+'.out')==0,f'{how}: chips left out')
        ok(E('document.documentElement.scrollWidth')<=390,'table too wide');pg.close()
print('checks',n,'bad',len(bad));[print(x) for x in bad];sys.exit(1 if bad else 0)
