import {course,wallEdges,steps,flips} from './board.js';

// Равные варианты различаются по партии и номеру хода, повтор партии воспроизводим.
function choose(m,moves,value){
  let state=(Math.imul(m.seed,0x94d049bb)^Math.imul(m.seq+1,0x9e3779b9)^Math.imul(m.round+1,0x85ebca6b))>>>0;
  let best=-Infinity,move=moves[0];
  for(const i of moves){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    const v=value(i)+state/4294967296;
    if(v>best){best=v;move=i}
  }
  return move;
}

// В обычном Ниме последний кристалл приносит победу.
function nim(m,legal,hard){
  const b=m.board;
  if(b.filter(Boolean).length===1)return legal.find(i=>(i&7)===0);
  if(hard){
    const sum=b.reduce((s,n)=>s^n,0);
    if(sum)return choose(m,legal.filter(i=>(sum^b[i>>3]^(i&7))===0),()=>0);
    // В равной позиции оставляем как можно больше возможностей для ошибки.
    return choose(m,legal,i=>(i&7)-b[i>>3]);
  }
  return choose(m,legal,i=>Math.min(3,b[i>>3]-(i&7)));
}

// Стоимость угла — сколько поворотов нужно, чтобы открыть обе стороны квадрата.
const angleCost=[[0,2,1,0],[0,0,2,1],[1,0,0,2],[2,1,0,0]];
const squares=Array.from({length:25},(_,j)=>{
  const i=j+Math.floor(j/5);
  return [i,i+1,i+7,i+6];
});
function pipes(m,legal,hard,brain={}){
  const b=m.board.slice(),open=squares.filter((_,j)=>m.drops[j]===-1);
  if(brain.pipeRound!==m.round){brain.pipeRound=m.round;brain.taps=new Uint8Array(36)}
  const cost=s=>angleCost[0][b[s[0]]]+angleCost[1][b[s[1]]]+angleCost[2][b[s[2]]]+angleCost[3][b[s[3]]];
  const before=open.map(cost);
  const move=choose(m,legal,i=>{
    const old=b[i];b[i]=(old+1)%4;
    let won=0,threats=0,progress=0;
    for(let j=0;j<open.length;j++){
      const left=cost(open[j]);
      if(!left)won++;
      else if(left===1)threats++;
      if(left<before[j])progress+=8-left;
    }
    b[i]=old;
    // Не подставляем готовую каплю под следующий поворот соперника.
    const risk=hard&&m.seq<23&&threats?100+3*threats:0;
    return 500*won-risk+progress-5*brain.taps[i]-(m.last===i?4:0);
  });
  brain.taps[move]++;
  return move;
}

// Реверси. Заранее строим восемь лучей каждой клетки, без переходов через край.
const rays=Array.from({length:64},(_,i)=>{
  const lines=[];
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if(!dx&&!dy)continue;
    const ray=[];
    for(let x=i%8+dx,y=(i>>3)+dy;x>=0&&x<8&&y>=0&&y<8;x+=dx,y+=dy)ray.push(8*y+x);
    if(ray.length>1)lines.push(ray);
  }
  return lines;
});
function possible(b,i,p){
  if(b[i]!==-1)return false;
  for(const line of rays[i]){
    if(b[line[0]]!==1-p)continue;
    for(let k=1;k<line.length;k++){
      const v=b[line[k]];
      if(v===p)return true;
      if(v===-1)break;
    }
  }
  return false;
}
const weights=[
  120,-25,15,7,7,15,-25,120,
  -25,-50,-4,-3,-3,-4,-50,-25,
  15,-4,8,2,2,8,-4,15,
  7,-3,2,1,1,2,-3,7
];
const order=Array.from({length:64},(_,i)=>i);
const weight=i=>weights[Math.min(i,63-i)];
order.sort((a,b)=>weight(b)-weight(a));
function place(b,i,p){
  const next=b.slice();next[i]=p;
  for(const j of flips({board:b},i,p))next[j]=p;
  return next;
}
function evaluate(b,p){
  let sum=0;
  for(let i=0;i<64;i++){
    if(b[i]<0)continue;
    const corner=(i%8<4?0:7)+(i<32?0:56);
    const w=weight(i);
    sum+=(b[i]===p?1:-1)*(w<=-25&&b[corner]>=0?5:w);
  }
  return sum;
}
function diskScore(b,p){
  let diff=0;
  for(const v of b)if(v!==-1)diff+=v===p?1:-1;
  return Math.sign(diff)*10000+diff;
}
function search(b,p,empty,depth,alpha,beta,passed=false){
  if(!depth){
    let mine=0,theirs=0;
    for(const i of empty){
      if(possible(b,i,p))mine++;
      if(possible(b,i,1-p))theirs++;
    }
    if(!mine&&!theirs)return diskScore(b,p);
    return evaluate(b,p)+6*(mine-theirs)+(mine?0:-35)+(theirs?0:35);
  }
  let best=-Infinity;
  for(const i of empty)if(possible(b,i,p)){
    const v=-search(place(b,i,p),1-p,empty,depth-1,-beta,-alpha);
    best=Math.max(best,v);alpha=Math.max(alpha,v);
    if(alpha>=beta)break;
  }
  if(best!==-Infinity)return best;
  return passed?diskScore(b,p):-search(b,1-p,empty,depth,-beta,-alpha,true);
}
function flip(m,legal,hard){
  if(!hard)return choose(m,legal,i=>flips(m,i).length+(weight(i)===120?15:0));
  const empty=order.filter(i=>m.board[i]<0);
  // В конце считаем точный результат с учётом пропусков. В середине — лучший ответ.
  const depth=empty.length<=6?empty.length-1:1;
  return choose(m,legal,i=>-search(place(m.board,i,m.turn),1-m.turn,empty,depth,-Infinity,Infinity));
}

// Коридор. Номер ребра задаётся парой соседних клеток.
const {size,gaps,joints,wallCode}=course,area=size*size;
const near=Array.from({length:area},(_,i)=>[i-size,i+size,i-1,i+1].filter(j=>
  j>=0&&j<area&&(Math.abs(j-i)===size||Math.floor(i/size)===Math.floor(j/size))));
const barriers=Array.from({length:area*area},()=>null);
const segments=Array.from({length:2*joints},(_,w)=>{
  const edges=[];
  for(const [a,b] of wallEdges(w))for(const e of [a*area+b,b*area+a]){
    edges.push(e);(barriers[e]??=[]).push(w);
  }
  return edges;
});
function distances(side,blocked){
  const d=new Uint8Array(area).fill(255),queue=new Uint8Array(area);
  let tail=0;
  for(let x=0;x<size;x++){
    const i=side*gaps*size+x;queue[tail++]=i;d[i]=0;
  }
  for(let h=0;h<tail;h++){
    const i=queue[h];
    for(const j of near[i])if(d[j]===255&&!blocked[i*area+j]){
      d[j]=d[i]+1;queue[tail++]=j;
    }
  }
  return d;
}
function run(m,legal,hard,brain={}){
  const p=m.turn,q=1-p,me=m.pawns[p],rival=m.pawns[q];
  const moves=legal.filter(i=>i<wallCode);
  const win=moves.find(i=>Math.floor(i/size)===p*gaps);
  if(win!==undefined)return win;
  if(!moves.length)return legal[0];
  const blocked=new Uint8Array(area*area);
  for(const w of m.walls)for(const e of segments[w])blocked[e]=1;
  const mine=distances(p,blocked),theirs=distances(q,blocked);
  const route=m.round+'/'+m.walls.length+'/'+p;
  if(brain.route!==route){brain.route=route;brain.visits=new Uint8Array(area)}
  const visits=brain.visits;
  visits[me]++;
  // Первый шаг соперника может быть прыжком через нашу новую позицию.
  function remaining(pawns,walls,d){
    let left=255;
    for(const i of steps({turn:q,pawns,walls}))left=Math.min(left,1+d[i]);
    return left;
  }
  const after=new Map();
  for(const i of moves){
    const pawns=m.pawns.slice();pawns[p]=i;
    after.set(i,remaining(pawns,m.walls,theirs));
  }
  const step=choose(m,moves,i=>{
    const reply=after.get(i);
    return -20*mine[i]-9*visits[i]+(reply===1?-500:hard?15*reply:0)-Math.abs(i%size-gaps/2);
  });
  if(!m.stock[p]||moves.length===legal.length)return step;
  const danger=after.get(step)===1;
  if(!danger&&mine[step]+1<theirs[rival])return step;
  // На лёгком уровне играем в основном на продвижение, без серий заграждений.
  if(!hard&&(brain.wallAt===m.seq-2||(!danger&&mine[me]<=theirs[rival]+1)))return step;
  // Достаточно проверить стены на первых рёбрах кратчайшего пути и рядом с прыжком.
  const candidates=new Set();
  function consider(a,b){
    for(const w of barriers[a*area+b])if(legal.includes(wallCode+w))candidates.add(w);
  }
  let cell=rival;
  for(let k=0;k<(hard?4:1);k++){
    const next=near[cell].find(j=>!blocked[cell*area+j]&&theirs[j]===theirs[cell]-1);
    if(next===undefined)break;
    consider(cell,next);cell=next;
  }
  if(near[rival].includes(me)){
    consider(rival,me);
    for(const j of near[me])consider(me,j);
  }
  let best=step,score=danger?-Infinity:after.get(step)-mine[step];
  for(const w of candidates){
    for(const e of segments[w])blocked[e]=1;
    const foe=remaining(m.pawns,[...m.walls,w],distances(q,blocked));
    const own=distances(p,blocked)[me];
    for(const e of segments[w])blocked[e]=0;
    if(foe<=1||(!danger&&foe<=theirs[rival]))continue;
    const value=foe-own+(mine[me]>theirs[rival]?0.1:-0.1);
    if(value>score){best=wallCode+w;score=value}
  }
  if(best>=wallCode)brain.wallAt=m.seq;
  return best;
}

export const bots={run,pipes,flip,nim};
