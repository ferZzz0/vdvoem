import {bones} from './extra.js';
import {squareEdges} from './board.js';

// Даже в равных позициях у соперника есть выбор. Источник бросков матча не используется.
function best(legal,value){
  let choice=legal[0],top=-Infinity,ties=0;
  for(const move of legal){
    const v=value(move);
    if(v>top){top=v;choice=move;ties=1}
    else if(v===top){
      ties++;
      if(Math.random()<1/ties)choice=move;
    }
  }
  return choice;
}

function domino(m,legal,hard,brain){
  brain??={};
  if(brain.domino?.round!==m.round||!m.seq)brain.domino={round:m.round,missing:[0,0]};
  const chain=m.chain,left=chain[0]?.[0],right=chain.at(-1)?.[1];
  // После пропуска запас уже пуст. У соперника до конца раунда не появятся эти значения.
  const missing=brain.domino.missing;
  if(m.last===57)missing[m.turn]|=(1<<left)|(1<<right);
  if(legal.length===1)return legal[0];
  if(!hard)return best(legal,move=>{
    const [a,b]=bones[move%28];
    return a+b+Math.random()*6;
  });
  const own=m.hands[m.turn],other=m.score[m.turn^1];
  // Неизвестные костяшки объединяют запас и руку соперника.
  const seen=new Set(own);
  for(const [a,b] of chain){
    const n=Math.max(a,b);
    seen.add(n*(n+1)/2+Math.min(a,b));
  }
  const unseen=bones.filter((_,i)=>!seen.has(i));
  const empty=unseen.length===other;
  return best(legal,move=>{
    const id=move%28,[a,b]=bones[id],side=move<28?left:right;
    const next=a===side?b:a;
    const l=left===undefined?a:move<28?next:left;
    const r=right===undefined?b:move<28?right:next;
    const fits=pair=>pair.includes(l)||pair.includes(r);
    let follow=0,doubles=0;
    for(const i of own)if(i!==id&&fits(bones[i])){
      follow++;
      if(bones[i][0]===bones[i][1])doubles++;
    }
    let outs=0;
    for(const pair of unseen){
      if(missing[m.turn]&((1<<pair[0])|(1<<pair[1])))continue;
      if(fits(pair))outs++;
    }
    if(!follow&&!outs&&empty&&own.length>1){
      // При «рыбе» сумма оставшихся у соперника точек известна из открытой игры.
      const mine=own.reduce((sum,i)=>sum+bones[i][0]+bones[i][1],0)-a-b;
      const theirs=unseen.reduce((sum,[x,y])=>sum+x+y,0);
      return 1000*Math.sign(theirs-mine);
    }
    const pressure=other<=2?3:1.15;
    return (a+b)*.75+(a===b?3:0)+Math.min(follow,3)*2+doubles
      -(follow?0:12)-pressure*outs+(follow&&!outs?24:0);
  });
}

// У пяти кубиков всего 252 неупорядоченных исхода. В коде набора на грань отведено три бита.
// Узлы от нуля до четырёх кубиков нужны для расчёта ожидания после переброса.
let diceGraph;
function makeDiceGraph(){
  const levels=Array.from({length:6},()=>[]),byCode=new Map();
  function add(code,dice,minimum){
    const n=dice.length,id=byCode.size;
    byCode.set(code,id);
    const node={id,code,add:[],drop:[]};
    levels[n].push(node);
    if(n===5){
      const counts=Array(6).fill(0);
      for(const d of dice)counts[d]++;
      const high=Math.max(...counts);
      let run=0,longest=0;
      for(const c of counts){run=c?run+1:0;longest=Math.max(longest,run)}
      node.score=[dice.reduce((s,d)=>s+d+1,0),counts.filter(c=>c>=2).length>=2?15:0,
        high>=3?20:0,longest>=4?25:0,high===5?40:high===4?30:0];
    }else{
      for(let d=minimum;d<6;d++)add(code+(1<<(3*d)),[...dice,d],d);
    }
  }
  add(0,[],0);
  levels.forEach((level,n)=>{
    for(const node of level)for(let d=0;d<6;d++){
      const bit=1<<(3*d);
      if(n<5)node.add.push(byCode.get(node.code+bit));
      if(node.code&(7*bit))node.drop.push(byCode.get(node.code-bit));
    }
  });
  return {levels,byCode,full:new Map(levels[5].map(node=>[node.code,node.score]))};
}
function dice(m,legal,hard,brain){
  if(legal.length===1)return legal[0];
  const {levels,byCode,full}=diceGraph??=makeDiceGraph();
  const bits=m.dice.map(d=>1<<(3*(d-1)));
  const code=mask=>{
    let value=0;
    for(let i=0;i<5;i++)if(mask&(1<<i))value+=bits[i];
    return value;
  };
  const current=full.get(code(31)),rows=legal.filter(k=>k>=32);
  if(!hard){
    const take=best(rows,k=>current[k-32]+(k===32?-6:0));
    if(m.rolls===3||current[take-32]>=(take===32?22:15))return take;
    // На лёгком уровне оставляем совпадения или крупные значения.
    const counts=Array(7).fill(0);
    for(const d of m.dice)counts[d]++;
    const high=Math.max(...counts);
    let keep=0;
    m.dice.forEach((d,i)=>{
      if(high>=2&&counts[d]===high||high<2&&d>=5)keep|=1<<i;
    });
    return keep===31?0:keep;
  }
  const p=m.turn,final=!m.sheet[1-p].includes(null);
  // Оценка цены незаполненной строки. «Сумму» легко набрать и на следующем ходу.
  const reserve=[20,9,12,13,7];
  function value(row,score){
    if(!final)return score-(rows.length>1?reserve[row]:0);
    const lead=m.score[p]+score-m.score[1-p];
    return (lead>0?100:lead===0?50:0)+score*.01;
  }
  const win=final&&rows.find(k=>m.score[p]+current[k-32]>m.score[1-p]);
  if(win)return win;
  if(m.rolls===3)return best(rows,k=>value(k-32,current[k-32]));
  brain??={};
  const ev=brain.expectation??=new Float64Array(byCode.size);
  for(const node of levels[5]){
    let v=-Infinity;
    for(const k of rows)v=Math.max(v,value(k-32,node.score[k-32]));
    ev[node.id]=v;
  }
  for(let turn=m.rolls;turn<3;turn++){
    // Шесть равновероятных значений следующего свободного кубика.
    for(let n=4;n>=0;n--)for(const node of levels[n]){
      let total=0;
      for(const id of node.add)total+=ev[id];
      ev[node.id]=total/6;
    }
    if(turn===2)break;
    // На промежуточном броске можно записать очки или оставить любое подмножество.
    for(let n=1;n<=5;n++)for(const node of levels[n]){
      for(const id of node.drop)ev[node.id]=Math.max(ev[node.id],ev[id]);
    }
  }
  return best(legal,k=>k>=32?value(k-32,current[k-32])+.00001:ev[byCode.get(code(k))]);
}

function pig(m,legal,hard,brain){
  if(legal.length===1)return legal[0];
  const own=m.score[m.turn],other=m.score[1-m.turn],bank=m.bank;
  if(own+bank>=50)return 1;
  if(!hard)return +(bank>=12);
  // Под конец партии не отдаём близкому к победе сопернику лишний ход.
  if(other>=35||own>=32)return 0;
  const target=other>=28?23:other-own>=10?21:own-other>=12?15:18;
  return +(bank>=target);
}

// Калах. Все ветви поиска работают с собственными копиями лунок.
function sow(board,p,move){
  const b=board.slice(),store=p*7+6,skip=19-store;
  let n=b[move],i=move;
  b[i]=0;
  while(n){
    i=(i+1)%14;
    if(i===skip)continue;
    b[i]++;n--;
  }
  if(i>=store-6&&i<store&&b[i]===1&&b[12-i]){
    b[store]+=1+b[12-i];b[i]=b[12-i]=0;
  }
  return {b,repeat:i===store};
}
function kalahValue(b,p,depth,alpha,beta){
  const start=p*7,other=7-start;
  let mine=0,theirs=0,extra=0;
  for(let i=0;i<6;i++){
    mine+=b[start+i];theirs+=b[other+i];
    if(b[start+i]%13===6-i)extra++;
  }
  const stores=b[start+6]-b[other+6];
  if(!mine||!theirs){
    const result=stores+mine-theirs;
    return Math.sign(result)*1000+result;
  }
  if(!depth)return 12*stores+2*(mine-theirs)+7*extra;
  let top=-Infinity;
  for(let i=start;i<start+6;i++){
    if(!b[i])continue;
    const next=sow(b,p,i);
    const score=next.repeat?kalahValue(next.b,p,depth-1,alpha,beta)
      :-kalahValue(next.b,1-p,depth-1,-beta,-alpha);
    top=Math.max(top,score);
    alpha=Math.max(alpha,top);
    if(alpha>=beta)break;
  }
  return top;
}
function kalah(m,legal,hard,brain){
  if(legal.length===1)return legal[0];
  const p=m.turn;
  return best(legal,i=>{
    const {b,repeat}=sow(m.board,p,i),who=repeat?p:1-p;
    const v=kalahValue(b,who,hard?4:0,-Infinity,Infinity);
    return (repeat?v:-v)+(!hard&&repeat?18:0);
  });
}

const edges=Array.from({length:16},(_,i)=>squareEdges(i));
const touching=Array.from({length:40},(_,i)=>edges.flatMap((list,k)=>list.includes(i)?[k]:[]));
function closingBoxes(legal){
  // В конце остаётся мало рёбер. Оцениваем также передачу двух клеток ради следующей цепочки.
  const flags=Array(40).fill(0);
  legal.forEach((e,i)=>{flags[e]=1<<i});
  const cells=edges.map(es=>es.reduce((s,e)=>s|flags[e],0));
  const near=legal.map(e=>touching[e].map(k=>cells[k]));
  const all=(1<<legal.length)-1,cache=new Int8Array(all+1).fill(-100);
  cache[0]=0;
  function after(open,bit){
    const left=open^bit,linked=near[31-Math.clz32(bit)];
    let gained=0;
    for(const mask of linked)if(!(mask&left))gained++;
    const rest=solve(left);
    return gained?gained+rest:-rest;
  }
  function solve(open){
    if(cache[open]!==-100)return cache[open];
    let high=-100;
    for(let bits=open;bits;bits&=bits-1)high=Math.max(high,after(open,bits&-bits));
    return cache[open]=high;
  }
  // При равном итоговом счёте сразу замыкаем больше клеток.
  return best(legal,e=>{
    const now=touching[e].filter(k=>cells[k]===flags[e]).length;
    return 3*after(all,flags[e])+now;
  });
}
function boxes(m,legal,hard,brain){
  if(legal.length===1)return legal[0];
  if(hard&&legal.length<=11)return closingBoxes(legal);
  const free=edges.map(es=>es.reduce((n,e)=>n+(m.board[e]===-1),0));
  const gain=e=>touching[e].reduce((n,k)=>n+(free[k]===1),0);
  if(!hard||free.includes(1))return best(legal,gain);
  const safe=legal.filter(e=>touching[e].every(k=>free[k]>2));
  if(safe.length)return best(safe,e=>touching[e].reduce((v,k)=>v+free[k]-3,0));
  // Если придётся подарить клетки, вскрываем кратчайшую из доступных цепочек.
  return best(legal,e=>{
    const remaining=free.slice(),used=new Set(),pending=[e];
    let lost=0;
    while(pending.length){
      const edge=pending.pop();
      if(used.has(edge))continue;
      used.add(edge);
      for(const k of touching[edge]){
        remaining[k]--;
        if(!remaining[k])lost++;
        if(remaining[k]===1)pending.push(edges[k].find(i=>m.board[i]<0&&!used.has(i)));
      }
    }
    return -lost;
  });
}

// «Сумма 15». Индексы от нуля, поэтому сумма индексов тройки должна равняться 12.
const won=new Uint8Array(512);
for(let i=0;i<9;i++)for(let j=i+1;j<9;j++){
  const k=12-i-j;
  if(k<=j||k>8)continue;
  const line=(1<<i)|(1<<j)|(1<<k);
  for(let mask=line;mask<512;mask++)if((mask&line)===line)won[mask]=1;
}
const sumCache=new Map();
function sumValue(mine,theirs,left){
  if(won[theirs])return -1-left;
  if(!left)return 0;
  const key=(mine<<9)|theirs;
  if(sumCache.has(key))return sumCache.get(key);
  let top=-10;
  for(let free=511^(mine|theirs);free;free&=free-1){
    const v=-sumValue(theirs,mine|(free&-free),left-1);
    top=Math.max(top,v);
    if(top===left)break;
  }
  sumCache.set(key,top);
  return top;
}
function sum(m,legal,hard,brain){
  if(legal.length===1)return legal[0];
  let mine=0,theirs=0;
  for(let i=0;i<9;i++){
    if(m.board[i]===m.turn)mine|=1<<i;
    else if(m.board[i]>=0)theirs|=1<<i;
  }
  if(!hard)return best(legal,i=>won[mine|(1<<i)]?2:won[theirs|(1<<i)]?1:0);
  if(legal.length===9)return 4;
  return best(legal,i=>-sumValue(theirs,mine|(1<<i),legal.length-1));
}

export const bots={domino,dice,pig,kalah,boxes,sum};
