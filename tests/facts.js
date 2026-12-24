const L=require('../web/logic.js'),{GAMES,c}=require('../web/content.js');
console.log('uth fold case',L.uthRiver(c('9c 4h'),c('Kd Qs 7h 7c 3d')),'A4',L.uthPre(c('Ac 4d')),'J5',L.uthPre(c('Js 5h')),'flop',L.uthFlop(c('Js 5h'),c('Jd 8c 2s')));
const best=h=>{let b=[0,-1];const e=[];for(let m=0;m<32;m++){e[m]=L.vpEV(h,m);if(e[m]>b[1])b=[m,e[m]]}return [b,e]};
for(const [h,ms] of [['4h 4c 9s Kd 7h',[3,8]],['Js Jd 8d 5d 2d',[3,30]],['10h Jh Qh Kh 3h',[15,31]],['2c 5d 7s 9h 10c',[0,16]]]){const [b,e]=best(c(h));console.log(h,'best',b,ms.map(m=>e[m].toFixed(3)))}
for(const s of ['Qh 7c 3s','Qd 6s 3h'])console.log(s,L.eval3(c(s))>=L.Q64);
console.log('16v6',L.basic(c('10c 6h'),c('6s')[0]),'16vK',L.basic(c('10c 6h'),c('Ks')[0]),'11v5',L.basic(c('7h 4c'),c('5d')[0]),'88v9',L.basic(c('8h 8s'),c('9c')[0]),'19vA',L.basic(c('10h 9s'),c('Ad')[0]));
