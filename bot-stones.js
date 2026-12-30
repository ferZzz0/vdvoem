import {rules as cornerRules} from './corners.js';
import {draughtMoves,draughtStep,draughtVictim,draughtDraw} from './board.js';

// Ветви поиска работают с собственными досками. Число позиций ограничено,
// поэтому выбор не зависит от скорости устройства и пауз системного таймера.
const WIN=100000;
const grid=(n,fn)=>Array.from({length:n*n},(_,i)=>fn(i%n,Math.floor(i/n),i));
const pos=(n,x,y)=>x>=0&&x<n&&y>=0&&y<n?y*n+x:-1;
const ring=(n,r)=>grid(n,(x,y)=>grid(n,(a,b,i)=>Math.max(Math.abs(x-a),Math.abs(y-b))===r?i:-1).filter(i=>i>=0));
function noise(m,code){
 let x=Math.imul(code+1,0x9e3779b1)^Math.imul(m.seq+31*m.seed+71*m.round,0x85ebca6b);
 x=Math.imul(x^(x>>>16),0x7feb352d);
 return ((x^(x>>>15))>>>0)/4294967296;
}
const quietMove=(b,v)=>{
 const copy=b.slice(),a=v>>6,c=v&63;
 copy[c]=b[a];copy[a]=-1;
 return copy;
};

// Поиск с отсечениями. Сначала полностью проверяем короткий горизонт,
// затем углубляемся. Незаконченная итерация не меняет уже найденный ход.
function search(m,legal,hard,game){
 if(legal.length===1)return legal[0];
 const start=game.start(m),root=m.turn;
 let remaining=hard?game.budget:850,best=legal[0];
 const order=legal.map(code=>({
   code,salt:noise(m,code)*(hard?game.jitter:game.easy)+(game.bonus?game.bonus(m,code):0),score:0
 }));
 function evaluate(s,depth,alpha,beta,ply){
   if(--remaining<0)return 0;
   if(s.win)return -WIN+ply;
   // У башен и пешек наличие хода проверяется прямо при оценке.
   if(depth<=0&&!game.extend)return game.value(s,ply);
   const list=game.moves(s);
   if(!list.length)return game.end?game.end(s):-WIN+ply;
   if(game.draw?.(s))return 0;
   if(depth<=0&&!game.extend(s,list,depth))return game.value(s);
   let high=-Infinity;
   for(const v of list){
     const next=game.play(s,v);
     const score=next.p===s.p?evaluate(next,depth,alpha,beta,ply+1):
       -evaluate(next,depth-1,-beta,-alpha,ply+1);
     if(score>high)high=score;
     if(high>alpha)alpha=high;
     if(alpha>=beta||remaining<0)break;
   }
   return high;
 }
 const limit=hard?game.depth:game.shallow(legal.length);
 for(let d=1;d<=limit;d++){
   let alpha=-Infinity,pick=best;
   for(const candidate of order){
     const s=game.play(start,candidate.code);
     const seen=game.repeat?game.repeat(m,s):0;
     const bias=seen>=2?0:candidate.salt-17*seen;
     const score=seen>=2?0:s.p===root?evaluate(s,d,alpha-bias,Infinity,1):
       -evaluate(s,d-1,-Infinity,bias-alpha,1);
     if(remaining<0)return best;
     candidate.score=score+bias;
     if(candidate.score>alpha){alpha=candidate.score;pick=candidate.code}
   }
   best=pick;
   if(alpha>WIN-500)break;
   order.sort((a,b)=>b.score-a.score);
 }
 return best;
}

// Русские шашки. Один прыжок — один код, вся серия — один уровень поиска.
// Движок сам проверяет бой назад, дальние посадки, превращения и преграды
// из уже побитых шашек. В каждой ветви свои доска и список этих преград.
const checkers={
 depth:7,shallow:()=>1,jitter:2,easy:44,budget:3500,
 start:m=>m,
 moves:s=>s.more.length?s.more:draughtMoves(s,s.turn,s.lock),
 draw:s=>s.draw,
 extend(s,list,depth){
   // При обязательном взятии все ходы в списке — взятия. Длину прыжка
   // проверять нельзя, дамка может пройти всю диагональ и без боя.
   const v=list[0];
   return s.lock>=0||depth>-4&&draughtVictim(s.board,v>>6,v&63)>=0;
 },
 play({board,turn,lock,quiet,captured,score,stable,bearing,road},v){
   const s={board:board.slice(),turn,lock,quiet,captured:captured.slice(),score,stable,bearing,road};
   s.more=draughtStep(s,v);
   if(s.taken>=0){s.score=score.slice();s.score[1-turn]--}
   if(!s.more.length){
     s.draw=draughtDraw(s,turn);
     s.turn^=1;
   }
   s.p=s.turn;
   return s;
 },
 repeat(m,s){
   return m.seen.get(s.board.join('')+'/'+s.turn+'/'+s.lock+'/'+s.captured.join(','))||0;
 },
 bonus(m,v){
   // При затяжном маневрировании продвигаем оставшиеся простые шашки,
   // если это не ведёт к немедленной потере материала.
   return m.board[v>>6]<2?Math.min(24,m.quiet):0;
 },
 value({board:b,p}){
   let score=0,ours=0,theirs=0;
   for(let i=0;i<64;i++){
     const t=b[i];if(t<0)continue;
     const x=i%8,y=i>>3,side=t&1,row=side?y:7-y;
     const center=7-Math.abs(x-3.5)-Math.abs(y-3.5);
     // Дамки контролируют длинные диагонали. Простым особенно ценны
     // предпоследняя горизонталь и прикрытие полей превращения.
     const points=t>=2?295+center*4+(x+y===7?11:0):
       100+center+row*3+(row===0?7:row===6?29:0);
     if(side===p){score+=points;ours++}else{score-=points;theirs++}
   }
   // При перевесе сближаем дамки с последними шашками соперника.
   if(ours+theirs<=7&&Math.abs(score)>45){
     let distance=0;
     for(let i=0;i<64;i++)if(b[i]>=2&&(b[i]&1)===(score>0?p:1-p)){
       let near=8;
       for(let j=0;j<64;j++)if(b[j]>=0&&(b[j]&1)!==(b[i]&1))
         near=Math.min(near,Math.max(Math.abs(i%8-j%8),Math.abs((i>>3)-(j>>3))));
       distance+=near;
     }
     score-=Math.sign(score)*distance*2;
   }
   return score;
 }
};
function draughts(m,legal,hard){return search(m,legal,hard,checkers)}

// Прорыв. Пешку на предпоследней линии часто надо снимать немедленно.
const ahead=[-1,1].map(dy=>grid(6,(x,y)=>[-1,1,0].map(dx=>pos(6,x+dx,y+dy)).filter(i=>i>=0)));
const lane=[0,5,12,30,95,WIN];
const breakthrough={
 depth:6,shallow:()=>2,jitter:3,easy:42,budget:3000,
 start:m=>({b:m.board,p:m.turn}),
 moves({b,p}){
   const hits=[],steps=[];
   for(let i=p?35:0;i>=0&&i<36;i+=p?-1:1)if(b[i]===p){
     for(const j of ahead[p][i]){
       if(b[j]<0)steps.push(i*64+j);
       else if(b[j]!==p&&i%6!==j%6)hits.push(i*64+j);
     }
   }
   return hits.concat(steps);
 },
 play({b,p},v){return {b:quietMove(b,v),p:1-p,win:Math.floor((v&63)/6)===p*5}},
 value({b,p},ply){
   let score=0,mine=0;
   for(let i=0;i<36;i++){
     const owner=b[i];if(owner<0)continue;
     if(owner===p)mine++;
     const y=Math.floor(i/6),rank=owner?y:5-y;
     let support=0,threat=0;
     for(const j of ahead[1-owner][i])if(b[j]===owner&&j%6!==i%6)support++;
     for(const j of ahead[owner][i])if(b[j]===1-owner&&j%6!==i%6)threat++;
     const value=95+lane[rank]+support*7-(threat&&!support?21:0);
     score+=owner===p?value:-value;
   }
   // Самая продвинутая пешка всегда может пойти по одной из диагоналей.
   return mine?score:-WIN+ply;
 }
};
function race(m,legal,hard){return search(m,legal,hard,breakthrough)}

// Башни. После объединения больше нельзя разъединить фишки.
// Неподвижные башни уже гарантировали очко своему владельцу.
const nearby=ring(5,1);
const towers={
 depth:9,shallow:n=>n<=16?2:1,jitter:2,easy:39,budget:2700,
 start:m=>({b:m.board,h:m.heights,p:m.turn}),
 moves({b,h,p}){
   const attack=[],others=[];
   for(let i=0;i<25;i++)if(h[i]&&h[i]<5){
     for(const j of nearby[i])if(h[j]&&h[i]+h[j]<=5){
       (b[i]===p&&b[j]!==p?attack:others).push(i*64+j);
     }
   }
   return attack.concat(others);
 },
 play({b,h,p},v){
   const next=h.slice(),i=v>>6,j=v&63;
   next[j]+=next[i];next[i]=0;
   return {b:quietMove(b,v),h:next,p:1-p};
 },
 end({b,h,p}){
   let result=0;
   for(let i=0;i<25;i++)if(h[i])result+=(b[i]===p?1:-1)*(25+(h[i]===5?1:0));
   return Math.sign(result)*WIN;
 },
 value({b,h,p}){
   let result=0,canMove=false;
   for(let i=0;i<25;i++)if(h[i]){
     let mobility=0,enemies=0;
     for(const j of nearby[i])if(h[j]&&h[j]+h[i]<=5){
       mobility++;canMove=true;
       if(b[j]!==b[i])enemies++;
     }
     const points=mobility?47+(enemies?8:0)-Math.min(mobility,5)*2:110+(h[i]===5?14:0);
     result+=(b[i]===p?1:-1)*points;
   }
   return canMove?result:this.end({b,h,p});
 }
};
function stacks(m,legal,hard){return search(m,legal,hard,towers)}

// Уголки. Цель для оставшихся фишек — ближайшие незанятые гнёзда,
// а не геометрический угол. Иначе последняя фишка может ходить по кругу.
const goals=[[5,6,7,13,14,15,21,22,23],[40,41,42,48,49,50,56,57,58]];
const distance=grid(8,(x,y)=>grid(8,(a,b)=>Math.abs(x-a)+Math.abs(y-b)));
const vacant=(b,p)=>goals[p].filter(i=>b[i]!==p);
function cornerGain(p,empty,code){
 const i=code>>6,j=code&63,end=p?56:7;
 if(goals[p].includes(i))return .7*(distance[i][end]-distance[j][end]);
 let before=16,after=16;
 for(const cell of empty){
   before=Math.min(before,distance[i][cell]);after=Math.min(after,distance[j][cell]);
 }
 return before-after+(after===0?4:0);
}
function nextGain(b,p,empty){
 const list=cornerRules.corners.legal({board:b,turn:p});
 if(!list.length)return -WIN;
 let best=-20;
 for(const code of list){
   if(empty.length===1&&(code&63)===empty[0]&&!goals[p].includes(code>>6))return WIN;
   best=Math.max(best,cornerGain(p,empty,code));
 }
 return best;
}
function corners(m,legal,hard){
 const p=m.turn,q=1-p,b=m.board,empty=vacant(b,p),other=vacant(b,q);
 let best=legal[0],max=-Infinity;
 for(const code of legal){
   const from=code>>6,to=code&63,copy=b.slice(),swap=b[to]===q;
   copy[to]=p;copy[from]=b[to];
   const free=vacant(copy,p),their=swap?vacant(copy,q):other;
   if(!free.length&&their.length)return code;
   const seen=m.seen.get(copy.join('')+'/'+q)||0;
   let score=cornerGain(p,empty,code)+noise(m,code)*(hard?0.38:2.5)-3*seen;
   if(swap)score-=.52*(distance[to][q?56:7]-distance[from][q?56:7]);
   if(!their.length||m.seq>=159)score=WIN*Math.sign(their.length-free.length);
   else if(seen>=2)score=-3;
   else if(hard||their.length===1){
     const reply=nextGain(copy,q,their);
     if(reply===-WIN)return code;
     if(reply===WIN)score-=WIN/2;
     else if(hard){
       const follow=nextGain(copy,p,free);
       score+=.39*Math.min(11,follow)-.36*reply;
     }
   }
   if(score>max){best=code;max=score}
 }
 return best;
}

// Вирусы. Для создания копии достаточно одного источника рядом с целью.
// Для прыжков исходная клетка важна, поскольку на ней откроется брешь.
const adj=ring(7,1),leap=ring(7,2);
const clone=(from,to)=>Math.abs(from%7-to%7)<=1&&Math.abs((from/7|0)-(to/7|0))<=1;
function virusMoves(b,p){
 const result=[];
 for(let j=0;j<49;j++)if(b[j]<0){
   let from=-1,gain=0;
   for(const i of adj[j]){
     if(b[i]===p)from=i;
     else if(b[i]===1-p)gain++;
   }
   if(from>=0)result.push({v:from*64+j,delta:2*gain+1});
   else for(const i of leap[j])if(b[i]===p)result.push({v:i*64+j,delta:2*gain});
 }
 return result;
}
function infect(b,p,v){
 const copy=b.slice(),i=v>>6,j=v&63;
 if(!clone(i,j))copy[i]=-1;
 copy[j]=p;
 for(const k of adj[j])if(copy[k]===1-p)copy[k]=p;
 return copy;
}
function counter(b,p){
 let best=0;
 for(let j=0;j<49;j++)if(b[j]<0){
   let taken=0,near=0;
   for(const k of adj[j]){
     if(b[k]===p)near=1;
     else if(b[k]>=0)taken+=2;
   }
   if(taken+near<=best)continue;
   if(near)best=taken+1;
   else for(const k of leap[j])if(b[k]===p){best=taken;break}
 }
 return best;
}
function ataxx(m,legal,hard,brain={}){
 const p=m.turn,q=1-p,b=m.board,attacks=[],clones=new Set(),recent=brain.recent||[];
 const ours=m.score[p],theirs=m.score[q];
 for(const code of legal){
   const i=code>>6,j=code&63,extra=+clone(i,j);
   if(extra&&clones.has(j))continue;
   if(extra)clones.add(j);
   let taken=0;
   for(const k of adj[j])if(b[k]===q)taken++;
   const delta=2*taken+extra,copy=infect(b,p,code),key=copy.join('');
   const end=taken===theirs||ours+theirs+extra===49||m.seq>=119;
   if(end&&ours+delta>theirs)return code;
   const danger=end?0:counter(copy,q),wiped=danger>=2*(ours+taken+extra);
   const value=end?Math.sign(ours+delta-theirs)*WIN:wiped?-WIN/2:
     delta+(extra?0.35:0)-(hard?0.94:0.44)*danger-(recent.includes(key)?3.1:0)+noise(m,code)*(hard?0.18:1.75);
   attacks.push({code,value,key,copy,end,delta,danger});
 }
 attacks.sort((a,b)=>b.value-a.value);
 let best=attacks[0],top=-Infinity;
 if(hard)for(const option of attacks.slice(0,9)){
   let value=option.value;
   if(!option.end){
     const replies=virusMoves(option.copy,q).sort((a,b)=>b.delta-a.delta);
     if(!replies.length)value+=counter(option.copy,p);
     else{
       let worst=Infinity;
       for(const reply of replies.slice(0,7)){
         const after=infect(option.copy,q,reply.v);
         const balance=ours-theirs+option.delta-reply.delta;
         let response=-reply.delta;
         if(m.seq===118||!after.includes(-1)||!after.includes(p))response=Math.sign(balance)*WIN/2;
         else response+=.67*counter(after,p);
         worst=Math.min(worst,response);
       }
       value+=.89*option.danger+worst;
     }
   }
   if(value>top){top=value;best=option}
 }
 brain.recent=[...recent.slice(-11),best.key];
 return best.code;
}

export const bots={draughts,corners,race,ataxx,stacks};
