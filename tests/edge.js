const L=require('../web/logic.js');L.rnd=n=>Math.random()*n|0;
const dealer=process.argv[2]=='h',chart=process.argv[3]=='h';let N=3e7,e=0,shoe=[];
for(let i=0;i<N;i++){if(shoe.length<78)shoe=L.shoe(6);const D=()=>shoe.pop();const p=[D()],up=D();p.push(D());const dl=[up,D()];
if(L.isBJ(dl)){e+=L.isBJ(p)?0:-1;continue}if(L.isBJ(p)){e+=1.5;continue}
const hands=[{c:p,b:1}],live=[];for(let j=0;j<hands.length;j++){const h=hands[j];if(h.c.length<2)h.c.push(D());if(h.ace){live.push(h);continue}for(;;){const a=L.basic(h.c,up,{h17:chart,dbl:h.c.length==2,split:hands.length<4&&h.c.length==2,surr:h.c.length==2&&hands.length==1});if(a=='S'){live.push(h);break}if(a=='R'){e-=.5;break}if(a=='D'){h.b=2;h.c.push(D());if(L.bjTotal(h.c).t>21)e-=2;else live.push(h);break}if(a=='P'){const x=h.c.pop(),ace=h.c[0]%13==12;hands.push({c:[x],b:1,ace});h.c.push(D());if(ace){live.push(h);break}continue}h.c.push(D());if(L.bjTotal(h.c).t>21){e-=1;break}}}
if(live.length){for(;;){const{t,soft}=L.bjTotal(dl);if(t<17||(t==17&&soft&&dealer))dl.push(D());else break}const dt=L.bjTotal(dl).t;for(const h of live){const t=L.bjTotal(h.c).t;e+=dt>21||t>dt?h.b:t<dt?-h.b:0}}}
console.log('dealer',process.argv[2],'chart',process.argv[3],(-e/N*100).toFixed(3),'se .021');
