// При повторном запросе того же хода прицел не прыгает. Решение не зависит
// от часов, состояния анимации, последнего хода или содержимого истории.
import {rules} from './arcades.js';

function random(m){
 let n=Math.imul(m.seed+1,2891336453)^Math.imul(m.round+1,747796405)^Math.imul(m.seq+1,1597334677);
 return ()=>{
  n=(n+0x6d2b79f5)|0;
  let t=Math.imul(n^(n>>>15),1|n);
  t^=t+Math.imul(t^(t>>>7),61|t);
  return ((t^(t>>>14))>>>0)/4294967296;
 };
}
const step=v=>Math.max(0,Math.min(63,Math.round(v)));
const pack=(a,b)=>step(a)+64*step(b);
const choose=(legal,v)=>legal[v]===v||legal.includes(v)?v:legal[0];
// Мелкие отклонения встречаются чаще крупных.
const drift=(r,width)=>(r()-r())*width;

function darts(m,legal,hard,brain){
 const r=random(m),need=m.score[1-m.turn]-m.score[m.turn];
 let target=r();
 // Последним броском можно не рисковать на узком тройном кольце.
 if(hard&&m.seq===11)target=need>=50?0:need>=20?.98:target;
 const [x,y]=target<.47?[31.5,14.75]:target<.65?[26.3,47.4]:target<.73?[41.3,18]:[31.5,31.5];
 const width=hard?6.6:15;
 return choose(legal,pack(x+drift(r,width),y+drift(r,width)));
}

function hoops(m,legal,hard,brain){
 // Позицию мяча берём из тех же правил, что и при реальном броске.
 const trial={seq:m.seq+1,turn:m.turn,seed:m.seed,round:m.round,score:[0,0],tally(){}};
 rules.hoops.act(trial,0);
 const power=(242-trial.shot.x-68)/3;
 return choose(legal,step(power+drift(random(m),hard?8.7:17)));
}

function bowling(m,legal,hard,brain){
 const r=random(m);
 let a=step(32+drift(r,24)),b=31.5+(a-32)*.22+(r()<.5?-1.5:1.5);
 if(m.second&&m.board.length<10){
  // Для добивания целимся в оставшиеся кегли с разных участков дорожки.
  let best=-1;
  for(const pin of m.board){
   const row=pin<1?0:pin<3?1:pin<6?2:3;
   const x=150+40*(pin-row*(row+1)/2)-20*row;
   const from=step(32+drift(r,26)),start=55+3*from;
   const to=step((start+(x-start)*120/(120+29*row)-24)/4);
   const trial={turn:m.turn,second:true,frame:0,board:m.board.slice(),score:[0,0]};
   rules.bowling.act(trial,pack(from,to));
   const hits=trial.shot.falls.length;
   if(hits>best){a=from;b=to;best=hits}
   if(!hard||hits===m.board.length)break;
  }
 }
 return choose(legal,pack(a,b+drift(r,hard?9.5:17.5)));
}

const dist=s=>(s.x-150)**2+(s.y-115)**2;
function curling(m,legal,hard,brain){
 const r=random(m),p=m.turn;
 let rival=null,own=null;
 for(const s of m.board){
  if(s.p!==p){if(!rival||dist(s)<dist(rival))rival=s}
  else if(!own||dist(s)<dist(own))own=s;
 }
 const candidates=[[32,36]];
 if(rival&&rival.y<220&&dist(rival)<87**2){
  // Предложим прямое выбивание и два скользящих удара.
  const aim=32+(rival.x-150)*148/(3*(263-rival.y));
  candidates.push([aim,63],[aim-3,56],[aim+3,56]);
 }
 if(own&&dist(own)<38**2)candidates.push([own.x>150?22:42,36]);
 let [a,b]=candidates[0];
 if(hard&&m.board.length){
  candidates.push([22,36],[42,36],[32,47],[27,38],[37,38]);
  let best=-Infinity;
  for(const [x,y] of candidates){
   // Один пробный бросок внутри энда. На шестом ходу игра очистила бы лёд.
   const trial={seq:1,turn:p,board:m.board.map(s=>({...s})),bank:[0,0]};
   rules.curling.act(trial,pack(x,y));
   let value=(trial.score[p]-trial.score[1-p])*100;
   for(const s of trial.board)value+=(s.p===p?1:-1)*30/(1+dist(s)/600);
   if(value>best){best=value;a=x;b=y}
  }
 }else if(candidates.length>1&&r()<.58){
  [a,b]=candidates[1];
 }
 const width=hard?6.3:15;
 return choose(legal,pack(a+drift(r,width),b+drift(r,width)));
}

// Видим только уже раскрытый результат. При выборе вторым поле result
// пустое, поэтому пользуемся памятью прошлых дуэлей и случайным выбором.
function anticipate(m,brain,r,hard){
 if(brain.round!==m.round){
  brain.round=m.round;brain.observed=0;brain.count=[0,0,0];
 }
 const result=m.result;
 if(result&&brain.observed<m.kicks){
  brain.observed=m.kicks;
  brain.count[result.p===m.turn?result.i:result.a]++;
 }
 const top=Math.max(...brain.count);
 if(!top||r()>(hard?(top>=2?.65:.42):.09))return -1;
 const likely=[0,1,2].filter(v=>brain.count[v]===top);
 return likely[Math.floor(r()*likely.length)];
}
function penalty(m,legal,hard,brain){
 const r=random(m),expected=anticipate(m,brain,r,hard);
 if(expected<0)return legal[Math.floor(r()*legal.length)];
 // Нечётным ходом вратарь ловит, чётным нападающий обходит вратаря.
 return choose(legal,m.seq%2?expected:(expected+1+Math.floor(2*r()))%3);
}
function rps(m,legal,hard,brain){
 const r=random(m),expected=anticipate(m,brain,r,hard);
 return expected<0?legal[Math.floor(r()*legal.length)]:choose(legal,(expected+2)%3);
}
export const bots={darts,hoops,bowling,curling,penalty,rps};
