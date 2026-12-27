# Roulette: the spot you tap decides which numbers a chip covers. Checks taps, chips on the layout, payouts and width.
import os,sys,http.server,threading
from playwright.sync_api import sync_playwright
WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','web')
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=WEB,**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8127),Q);threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=[];n=0
def ok(name,got,want):
    global n;n+=1
    if got!=want: bad.append(f'{name}: got {got}, want {want}')
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome')
    for width in (320,390,834):
        pg=b.new_page(viewport={'width':width,'height':1500});errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
        pg.goto('http://127.0.0.1:8127/index.html#roulette-play');pg.wait_for_timeout(300)
        pg.locator('[data-act=sit]').first.click()
        T="__app.T.roulette"
        def tap(num,x,y):
            pg.evaluate(f"()=>{{while({T}.undo.length)document.querySelector('[data-act=rundo]').click()}}")
            el=pg.locator(f'[data-act=rnum][data-v="{num}"]');q=el.bounding_box()
            el.click(position={'x':q['width']*x,'y':q['height']*y})
            return ' '.join(k for k in pg.evaluate(f"Object.keys({T}.bets)"))
        def mode(m): pg.click(f'[data-act=rmode][data-v="{m}"]')
        def fit(w):
            s=pg.evaluate('document.documentElement.scrollWidth')
            if s>width: bad.append(f'{w} is {s} wide at {width}')
        # The four numbers the owner asked for, from each of their boxes
        mode(4)
        for num,x,y in ((1,.85,.8),(2,.15,.8),(4,.85,.2),(5,.15,.2)): ok(f'corner from {num}',tap(num,x,y),'n:1-2-4-5')
        ok('corner chips',pg.locator('.rl .rc').count(),1); ok('corner lit',pg.locator('.rl .sel').count(),4)
        c=pg.locator('.rl .rc').bounding_box();q=pg.locator('[data-act=rnum][data-v="5"]').bounding_box()
        off=max(abs(c['x']+c['width']/2-q['x']),abs(c['y']+c['height']/2-q['y']))
        if off>5: bad.append(f'corner chip is {off:.1f}px off the point at {width}')
        fit('corner')
        if width==390: pg.screenshot(path='s-roulette-corner.png',full_page=True)
        ok('corner 36',tap(36,.9,.9),'n:32-33-35-36'); ok('corner 3',tap(3,.9,.1),'n:2-3-5-6')
        mode(2)
        for num,x,y,want in ((1,.9,.5,'1-2'),(1,.5,.9,'1-4'),(5,.5,.1,'2-5'),(5,.5,.9,'5-8'),(5,.1,.5,'4-5'),(5,.9,.5,'5-6'),(1,.1,.5,'1-2'),(2,.5,.1,'2-5'),(36,.5,.9,'33-36'),(36,.9,.5,'35-36')):
            ok(f'split {num} {x} {y}',tap(num,x,y),'n:'+want)
        mode(3); ok('street',tap(8,.5,.5),'n:7-8-9')
        mode(6); ok('six down',tap(5,.5,.9),'n:4-5-6-7-8-9'); ok('six up',tap(5,.5,.1),'n:1-2-3-4-5-6'); ok('six last',tap(36,.5,.9),'n:31-32-33-34-35-36')
        mode(1); ok('single',tap(17,.1,.1),'n:17'); ok('zero',tap(0,.5,.5),'n:0')
        for m in (2,3,4,6): mode(m); ok(f'zero in mode {m}',tap(0,.9,.9),'n:0')
        # Without a position (keyboard, VoiceOver)
        mode(4); tap(0,.5,.5); pg.evaluate("document.querySelector('[data-act=rundo]').click();document.querySelector('[data-act=rnum][data-v=\"1\"]').click()")
        ok('no position',pg.evaluate(f"Object.keys({T}.bets).join()"),'n:1-2-4-5')
        # Every bet a tap can make is a real one, and costs the same
        r=pg.evaluate("""()=>{const L=__app.L,out=[],count={};for(const m of [1,2,3,4,6]){const s=new Set();for(let k=1;k<37;k++)for(let x=.05;x<1;x+=.1)for(let y=.05;y<1;y+=.1){const g=L.rGroup(m,k,x,y);if(g.length!==m||new Set(g).size!==m||g.some(v=>v<1||v>36||v%1)||!g.includes(k))out.push([m,k,x,y,g]);
          const e=(g.length*(L.rPays('n:'+g.join('-'))+1))/37-1;if(Math.abs(e+1/37)>1e-9)out.push(['edge',m,e]);s.add(g.join())}count[m]=s.size}return{out:out.slice(0,5),count}}""")
        ok('real bets',r['out'],[]); ok('all bets reachable',r['count'],{'1':36,'2':57,'3':12,'4':22,'6':11})
        # A win pays 8 to 1 and returns the chip
        mode(4); tap(1,.85,.8)
        won=pg.evaluate(f"""async()=>{{const A=__app,L=A.L,old=L.rnd;L.rnd=()=>L.WHEEL1.indexOf(5);const bet={T}.out,s=A.S.stacks.roulette.s;document.querySelector('[data-act=spin]').click();await new Promise(r=>setTimeout(r,3400));L.rnd=old;return (A.S.stacks.roulette.s-s)/bet}}""")
        ok('corner returns 9 chips',won,9); fit('after spin')
        if errs: bad.append(f'errors {errs}')
        pg.close()
print('checks',n,'bad',len(bad));[print(x) for x in bad];sys.exit(1 if bad else 0)
