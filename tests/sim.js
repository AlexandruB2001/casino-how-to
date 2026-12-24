const L=require('../web/logic.js');
// fast rng for sims
L.rnd=n=>Math.random()*n|0;
const out=(k,v)=>console.log(k.padEnd(34),v);
// Pair plus, ante/play exact-ish
{let e=0,n=0;for(let a=0;a<52;a++)for(let b=a+1;b<52;b++)for(let c=b+1;c<52;c++){const k=L.cat(L.eval3([a,b,c]));e+=k?L.PP[k]:-1;n++}out('pair plus edge %',(-e/n*100).toFixed(3));}
{let e=0,N=2e6;for(let i=0;i<N;i++){const s=new Set;while(s.size<6)s.add(L.rnd(52));const h=[...s],p=L.eval3(h.slice(0,3)),d=L.eval3(h.slice(3));let r=0;if(p<L.Q64)r=-1;else{r+=L.ANTEB[L.cat(p)]||0;if(d<L.Q_HIGH)r+=1;else r+=p>d?2:p<d?-2:0}e+=r}out('3CP ante edge % (3.37)',(-e/N*100).toFixed(2));}
for(const dz of[0,1]){const w=dz?L.WHEEL2:L.WHEEL1;out('wheel ok '+w.length,new Set(w).size===w.length&&Math.max(...w)===(dz?37:36));}
{const N=2e6;let r={player:0,banker:0,tie:0},shoe=L.shoe(8);for(let i=0;i<N;i++){if(shoe.length<20)shoe=L.shoe(8);const g=L.baccarat(()=>shoe.pop());r.player+=g.win=='player'?1:g.win=='tie'?0:-1;r.banker+=g.win=='banker'?.95:g.win=='tie'?0:-1;r.tie+=g.win=='tie'?8:-1}for(const k in r)out('bac '+k+' (1.24/1.06/14.36)',(-r[k]/N*100).toFixed(2));}
{const N=1e6;const t={pass:[1.41],dp:[1.36],come:[1.41],field:[2.78],any7:[16.67],anyc:[11.11],place6:[1.52],place5:[4],place4:[6.67],hard6:[9.09],hard4:[11.11]};
for(const k in t){let net=0,bet=0;let pt=0,b={};for(let i=0;i<N;i++){const can=k==='come'||/place|hard/.test(k)?pt:k==='pass'||k==='dp'?!pt:true;if(can&&!b[k]&&(k!=='come'||!Object.keys(b).length)){b[k]=1;bet++;net--}const r=L.craps(b,pt,L.rnd(6)+1,L.rnd(6)+1);net+=r.back;
 // place wins: take down for per-bet edge
 if(/place|hard/.test(k)&&r.ev.some(e=>e.up)){net+=b[k];delete b[k]}
 pt=r.point}net+=Object.values(b).reduce((a,c)=>a+c,0);out('craps '+k+' ('+t[k]+')',(-net/bet*100).toFixed(2));}}
{// odds zero edge
let net=0,bet=0,pt=0,b={};for(let i=0;i<2e6;i++){if(!pt){b.pass=1}else if(!b.odds){b.odds=1;bet++}const o=b.odds;const r=L.craps(b,pt,L.rnd(6)+1,L.rnd(6)+1);const e=r.ev.find(x=>x.k=='odds');if(e)net+=e.w;pt=r.point}out('odds (0)',(net/bet*100).toFixed(2));}
// UTH with app strategy
{const N=3e5;let e=0;for(let i=0;i<N;i++){const s=new Set;while(s.size<9)s.add(L.rnd(52));const c=[...s],h=c.slice(0,2),d=c.slice(2,4),bd=c.slice(4);let x=0;if(L.uthPre(h))x=4;else if(L.uthFlop(h,bd.slice(0,3)))x=2;else if((L.uthRiverQ??L.uthRiver)(h,bd).ev>-2)x=1;if(!x){e-=2;continue}const m=L.eval([...h,...bd]),q=L.eval([...d,...bd]),ql=L.cat(q)>=1;if(m>q)e+=x+(ql?1:0)+L.blindPay(m);else if(m<q)e-=x+1+(ql?1:0);if(i==1e5)console.log('..')}out('UTH edge/ante % (2.2-2.5)',(-e/N*100).toFixed(2));}
// Blackjack
for(const h17 of[true,false]){let N=6e6,e=0,shoe=[];const wager=(cards,up,shoe,d,depth)=>0;
 for(let i=0;i<N;i++){if(shoe.length<78)shoe=L.shoe(6);const D=()=>shoe.pop();const p=[D()],up=D();p.push(D());const hole=D();const dl=[up,hole];
 if(L.isBJ(dl)){e+=L.isBJ(p)?0:-1;continue}if(L.isBJ(p)){e+=1.5;continue}
 const hands=[{c:p,b:1}];let live=[];for(let j=0;j<hands.length;j++){const h=hands[j];if(h.c.length<2)h.c.push(D());if(h.ace){live.push(h);continue}for(;;){const a=L.basic(h.c,up,{h17,dbl:h.c.length==2,split:hands.length<4&&h.c.length==2,surr:h.c.length==2&&hands.length==1});if(a=='S'){live.push(h);break}if(a=='R'){e-=.5;break}if(a=='D'){h.b=2;h.c.push(D());if(L.bjTotal(h.c).t>21)e-=2;else live.push(h);break}if(a=='P'){const x=h.c.pop(),ace=h.c[0]%13==12;hands.push({c:[x],b:1,ace});h.c.push(D());if(ace){live.push(h);break}continue}h.c.push(D());if(L.bjTotal(h.c).t>21){e-=1;break}}}
 if(live.length){for(;;){const{t,soft}=L.bjTotal(dl);if(t<17||(t==17&&soft&&h17))dl.push(D());else break}const dt=L.bjTotal(dl).t;for(const h of live){const t=L.bjTotal(h.c).t;e+=dt>21||t>dt?h.b:t<dt?-h.b:0}}}
 out('BJ edge h17='+h17,(-e/N*100).toFixed(3)+' +-0.05');
 out('bust 2..A',[2,3,4,5,6,7,8,9,10,11].map(v=>(L.dealerBust(v,h17)*100).toFixed(1)).join(' '));}
{const h=[8,9,10,11,3+13];let t=Date.now(),b=[0,-1];for(let m=0;m<32;m++){const v=L.vpEV(h,m);if(v>b[1])b=[m,v]}out('vp best 4-royal, ms',b+' '+(Date.now()-t));
let e=0;const N=2e4;}
console.log(L.handName(L.eval([12,0,1,2,3+13])),L.handName(L.eval([8,9,10,11,12])),L.eval3([12,0,1+13])>L.eval3([10,11,12-1]));
