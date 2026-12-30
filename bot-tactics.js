// Поиск работает на локальных копиях. В движок возвращается ровно один
// исходный код из legal, в том числе при серии прыжков и снятии фишки.
import {lines} from './extra.js';
import {rules as tactics} from './tactics.js';

const range=n=>Array.from({length:n},(_,i)=>i);
const dirs=[[1,0],[0,1],[1,1],[1,-1],[-1,0],[0,-1],[-1,-1],[-1,1]];
const WIN=100000;
function step(i,n,dx,dy){
  const x=i%n+dx,y=Math.floor(i/n)+dy;
  return x<0||x>=n||y<0||y>=n?-1:x+y*n;
}
function noise(m,code){
  let x=Math.imul(m.seed+1,2891336453)^Math.imul(m.seq+1,747796405)^Math.imul(m.round+1,27649)^Math.imul(code+1,2654435761);
  x=Math.imul(x^(x>>>16),2246822519);
  return ((x^(x>>>13))>>>0)/4294967296;
}
const locate=(b,p)=>b.flatMap((v,i)=>v===p?[i]:[]);

// Крестики наоборот. Маска запретов содержит все клетки, дополняющие пару
// до тройки. Заведомо проигрышные ходы не нужны ни на одном уровне поиска.
const triples=[];
for(let i=0;i<16;i++)for(let d=0;d<4;d++){
  const j=step(i,4,...dirs[d]),k=j<0?-1:step(j,4,...dirs[d]);
  if(k>=0)triples.push((1<<i)|(1<<j)|(1<<k));
}
const poison=new Uint16Array(65536),known=new Uint8Array(65536);
function forbidden(mask){
  if(!known[mask]){
    let bad=0;
    for(const three of triples){
      const missing=three&~mask;
      if(!(missing&(missing-1)))bad|=missing;
    }
    known[mask]=1;poison[mask]=bad;
  }
  return poison[mask];
}
function bits(x){
  x-=(x>>>1)&0x5555;
  x=(x&0x3333)+((x>>>2)&0x3333);
  x=(x+(x>>>4))&0x0f0f;
  return (x+(x>>>8))&31;
}
function reverseValue(a,b,depth,alpha,beta){
  const open=65535^(a|b);
  if(!open)return 0;
  let moves=open&~forbidden(a);
  if(!moves)return -100-bits(open);
  if(!depth)return 5*(bits(moves)-bits(open&~forbidden(b)))-bits(moves&0x0660);
  let best=-200;
  while(moves){
    const bit=moves&-moves;moves^=bit;
    best=Math.max(best,-reverseValue(b,a|bit,depth-1,-beta,-alpha));
    if(best>=beta)break;
    if(best>alpha)alpha=best;
  }
  return best;
}
function misere(m,legal,hard){
  let a=0,b=0;
  for(let i=0;i<16;i++)if(m.board[i]===m.turn)a|=1<<i;else if(m.board[i]>=0)b|=1<<i;
  const bad=forbidden(a);
  const depth=hard?(legal.length<=9?legal.length:legal.length<=12?4:2):0;
  let best=-500,pick=legal[0];
  for(const i of legal){
    if(bad&(1<<i))continue;
    const score=-reverseValue(b,a|(1<<i),depth,-200,200)+noise(m,i)*(hard?0.3:7);
    if(score>best){best=score;pick=i}
  }
  return pick;
}

// Амазонки. Лучи и окрестности неизменны. Для перспективных ходов
// учитываем ответ соперника, в том числе выстрел сквозь исходную клетку.
const rays=range(36).map(i=>dirs.map(([x,y])=>{
  const line=[];
  for(let j=step(i,6,x,y);j!==-1;j=step(j,6,x,y))line.push(j);
  return line;
}));
const kings=rays.map(rr=>rr.flatMap(ray=>ray.slice(0,1)));
function freedom(b,i){
  let n=0;
  for(const line of rays[i])for(const j of line){
    if(b[j]!==-1)break;
    n++;
  }
  return n;
}
function amazonValue(b,us,them){
  const u=freedom(b,them[0]),v=freedom(b,them[1]);
  if(!(u+v))return WIN;
  const x=freedom(b,us[0]),y=freedom(b,us[1]);
  if(!(x+y))return -WIN;
  return 3*(x+y-u-v)+2*(Math.min(x,y)-Math.min(u,v));
}
function distances(b,start,out,queue){
  out.fill(50);
  out[start[0]]=out[start[1]]=0;
  queue[0]=start[0];queue[1]=start[1];
  let len=2;
  for(let k=0;k<len;k++){
    const i=queue[k];
    for(const j of kings[i])if(out[j]===50&&b[j]===-1){
      out[j]=out[i]+1;queue[len++]=j;
    }
  }
}
function amazonReply(b,us,them){
  let worst=WIN;
  for(let k=0;k<2;k++){
    const a=them[k];b[a]=-1;
    for(const ray of rays[a])for(const j of ray){
      if(b[j]!==-1)break;
      them[k]=j;b[j]=1;
      for(const line of rays[j])for(const t of line){
        if(b[t]!==-1)break;
        b[t]=2;
        // После ответа очередь хода у нас.
        worst=Math.min(worst,-amazonValue(b,them,us));
        b[t]=-1;
      }
      b[j]=-1;
    }
    b[a]=1;them[k]=a;
  }
  return worst;
}
// К концу партии клетки часто разделены на островки. Высокая подвижность
// не гарантирует, что хватит ходов. Ищем доказанный выигрыш, пока свободно
// до восьми клеток. На сложной позиции сохраняем обычную оценку за два хода.
function amazonEnding(board,turn,order){
  const cells=range(36).filter(i=>board[i]!==2);
  if(cells.length>12)return null;
  const cache=new Map();
  let remaining=512;
  function solve(p,list){
    let key=p;
    const mine=[];
    for(const i of cells){
      key=4*key+board[i]+1;
      if(board[i]===p)mine.push(i);
    }
    if(cache.has(key))return cache.get(key);
    if(!remaining)return null;
    remaining--;
    for(const code of list??tactics.amazons.legal({board,turn:p})){
      const a=mine[code>=1296?1:0],j=Math.floor(code/36)%36,t=code%36;
      board[a]=-1;board[j]=p;board[t]=2;
      const reply=solve(1-p);
      board[t]=-1;board[j]=-1;board[a]=p;
      if(reply===null)return null;
      if(reply===-1){cache.set(key,code);return code}
    }
    cache.set(key,-1);
    return -1;
  }
  return solve(turn,order.map(v=>v.code));
}
function amazons(m,legal,hard){
  const b=m.board.slice(),us=locate(b,m.turn),them=locate(b,1-m.turn);
  const own=new Uint8Array(36),other=new Uint8Array(36),queue=new Uint8Array(36);
  const choices=[];
  let best=-Infinity,pick=legal[0];
  for(const code of legal){
    const k=code>=1296?1:0,a=us[k],j=Math.floor(code/36)%36,t=code%36;
    b[a]=-1;b[j]=0;us[k]=j;b[t]=2;
    let score=amazonValue(b,us,them);
    if(score===WIN)return code;
    if(hard){
      distances(b,us,own,queue);distances(b,them,other,queue);
      for(let i=0;i<36;i++)if(b[i]===-1){
        score+=Math.sign(other[i]-own[i])*(own[i]===50||other[i]===50?8:2);
      }
    }
    b[t]=-1;b[j]=-1;us[k]=a;b[a]=m.turn;
    score+=noise(m,code)*(hard?0.8:26);
    if(score>best){best=score;pick=code}
    if(hard)choices.push({code,score,k,a,j,t});
  }
  if(!hard)return pick;
  choices.sort((x,y)=>y.score-x.score);
  if(choices.length>1){
    const win=amazonEnding(b,m.turn,choices);
    if(win!==null&&win>=0)return win;
  }
  best=-Infinity;
  for(const {code,score,k,a,j,t} of choices.slice(0,legal.length<45?20:7)){
    b[a]=-1;b[j]=0;us[k]=j;b[t]=2;
    const value=score*.68+amazonReply(b,us,them);
    b[t]=-1;b[j]=-1;us[k]=a;b[a]=m.turn;
    if(value>best){best=value;pick=code}
  }
  return pick;
}

// Ступени. Высота важна только вместе с доступными ступенями и возможностью
// закрыть вершину куполом. Для обеих сторон проверяется выигрыш за один шаг.
const near=range(25).map(i=>dirs.map(d=>step(i,5,...d)).filter(j=>j>=0));
function reach(b,h,pawns,turn){
  let sum=0,steps=0,up=0,threats=0;
  for(const a of pawns){
    sum+=h[a]*28+near[a].length;
    for(const j of near[a]){
      if(b[j]!==-1||h[j]>h[a]+1||h[j]===4)continue;
      steps++;
      if(h[j]===3){
        if(turn)return WIN;
        threats|=1<<j;
      }else if(h[j]>h[a])up++;
    }
  }
  if(!steps)return turn?-WIN:-150;
  return sum+steps*2+Math.min(up,3)*10+(threats?(threats&(threats-1)?310:90):0);
}
function stairReply(b,h,us,them){
  let worst=WIN;
  for(let k=0;k<2;k++){
    const a=them[k];b[a]=-1;
    for(const j of near[a]){
      if(b[j]!==-1||h[j]===4||h[j]>h[a]+1)continue;
      b[j]=1;them[k]=j;
      for(const t of near[j]){
        if(b[t]!==-1||h[t]===4)continue;
        h[t]++;
        const ours=reach(b,h,us,true);
        worst=Math.min(worst,Math.abs(ours)===WIN?ours:ours-reach(b,h,them,false));
        h[t]--;
      }
      b[j]=-1;
    }
    b[a]=1;them[k]=a;
  }
  return worst;
}
function stairs(m,legal,hard){
  const b=m.board.slice(),h=m.heights.slice(),us=locate(b,m.turn),them=locate(b,1-m.turn);
  let pick=legal[0],best=-Infinity;
  for(const code of legal){
    const k=code>=625?1:0,a=us[k],j=Math.floor(code/25)%25,t=code%25;
    if(j===t)return code;
    b[a]=-1;b[j]=0;us[k]=j;h[t]++;
    const theirs=reach(b,h,them,true);
    if(theirs===-WIN)return code;
    let score=reach(b,h,us,false)-theirs;
    if(hard&&theirs!==WIN)score=.32*score+stairReply(b,h,us,them);
    score+=noise(m,code)*(hard?0.6:22);
    if(score>best){best=score;pick=code}
    h[t]--;b[j]=-1;us[k]=a;b[a]=m.turn;
  }
  return pick;
}

// Лиса и гуси. Оценка с точки зрения лисы. Стае важно двигаться строем,
// отрезать пути отхода и не оставлять свободную точку за крайним гусём.
const nodes=range(49).filter(i=>Math.abs(i%7-3)<=1||Math.abs(Math.floor(i/7)-3)<=1);
const roads=range(49).map(i=>{
  const steps=[];
  for(const [x,y] of dirs){
    if(x*y&&i%2)continue;
    const j=step(i,7,x,y);
    if(!nodes.includes(j))continue;
    const k=step(j,7,x,y);
    steps.push([j,nodes.includes(k)?k:-1]);
  }
  return steps;
});
const distance=range(49).map(a=>range(49).map(b=>Math.max(Math.abs(a%7-b%7),Math.abs(Math.floor(a/7)-Math.floor(b/7)))));
function foxValue(b,f){
  let score=-6*distance[f][24],free=0,jumps=0;
  for(const [j,k] of roads[f]){
    if(b[j]===-1)free++;
    else if(b[k]===-1)jumps++;
  }
  if(!(free+jumps))return -WIN;
  for(const i of nodes)if(b[i]===1){
    score+=2*distance[f][i];
    for(const [j] of roads[i])if(j<i&&b[j]===1)score-=1.4;
  }
  return score+free*7+jumps*25;
}
function gooseReply(b,f,n,depth,alpha){
  let worst=WIN;
  for(const i of nodes)if(b[i]===1)for(const [j] of roads[i]){
    if(b[j]!==-1)continue;
    b[i]=-1;b[j]=1;
    const score=hunt(b,f,n,depth,false,worst);
    b[j]=-1;b[i]=1;
    worst=Math.min(worst,score);
    if(worst<=alpha)return worst;
  }
  return worst;
}
function hunt(b,f,n,depth,chain,beta){
  let best=-Infinity;
  // Все обязательные взятия образуют один ход, глубина уменьшается только
  // после завершения серии. Гуси, уже покинувшие поле, больше не мешают.
  for(const [j,k] of roads[f])if(b[j]===1&&b[k]===-1){
    if(n===5)return WIN;
    b[f]=-1;b[j]=-1;b[k]=0;
    const tail=hunt(b,k,n-1,depth,true,beta-180);
    const score=Math.abs(tail)===WIN?tail:180+tail;
    b[f]=0;b[j]=1;b[k]=-1;
    best=Math.max(best,score);
    if(best>=beta)return best;
  }
  if(best!==-Infinity)return best;
  if(chain)return depth>0?gooseReply(b,f,n,depth-1,-WIN):foxValue(b,f);
  if(!depth)return foxValue(b,f);
  best=-WIN;
  for(const [j] of roads[f])if(b[j]===-1){
    b[f]=-1;b[j]=0;
    const score=depth>1?gooseReply(b,j,n,depth-2,best):foxValue(b,j);
    b[f]=0;b[j]=-1;
    best=Math.max(best,score);
    if(best>=beta)break;
  }
  return best;
}
function fox(m,legal,hard,brain={}){
  const b=m.board.slice(),f=b.indexOf(0),p=m.turn;
  let pick=legal[0],best=-Infinity;
  for(const code of legal){
    const a=code>>6,j=code%64,hit=!p&&distance[a][j]===2;
    b[a]=-1;b[j]=p;
    if(hit)b[(a+j)/2]=-1;
    if(p&&roads[f].every(([x,y])=>b[x]===1&&b[y]!==-1))return code;
    if(hit&&m.geese===5)return code;
    let score;
    if(p)score=-hunt(b,f,m.geese,hard?2:0,false,WIN);
    else if(hit)score=hunt(b,j,m.geese-1,hard?1:0,true,WIN);
    else score=gooseReply(b,j,m.geese,hard?1:0,-WIN);
    const again=hit&&roads[j].some(([x,y])=>b[x]===1&&b[y]===-1);
    const key=tactics.fox.key({board:b,turn:again?p:1-p});
    const visits=m.seen.get(key)||0;
    b[a]=p;b[j]=-1;
    if(hit)b[(a+j)/2]=1;
    if(visits===2)score=0;
    else if(visits)score-=15;
    if(brain['back'+p]===code)score-=6;
    score+=noise(m,code)*(hard?0.5:13);
    if(score>best){pick=code;best=score}
  }
  brain['back'+p]=(pick%64)*64+(pick>>6);
  return pick;
}

// Мельница. В дереве поиска постановка или сдвиг вместе с возможным
// снятием образуют единую ветвь. На экране это два отдельных действия.
const board24=range(24);
const through=board24.map(i=>lines.filter(l=>l.includes(i)));
const links=board24.map(i=>through[i].flatMap(l=>l.filter(k=>Math.abs(l.indexOf(k)-l.indexOf(i))===1)));
const closed=(b,i)=>through[i].some(([x,y,z])=>b[x]===b[y]&&b[y]===b[z]);
function choicesMill(s,p){
  const {b,reserve,count}=s;
  if(count[p]+reserve[p]<3)return [];
  if(reserve[p])return board24.filter(i=>b[i]===-1);
  const moves=[];
  for(let i=0;i<24;i++)if(b[i]===p){
    for(const j of count[p]===3?board24:links[i])if(b[j]===-1)moves.push(24+i*24+j);
  }
  return moves;
}
function simulateMill(s,p,v,evaluate){
  const {b,reserve,count}=s,q=1-p;
  if(v>=600){
    b[v-600]=-1;count[q]--;
    const result=evaluate(true);
    b[v-600]=q;count[q]++;
    return result;
  }
  const a=Math.floor((v-24)/24),j=v%24;
  if(v<24){reserve[p]--;count[p]++}
  else b[a]=-1;
  b[j]=p;
  let score;
  if(closed(b,j)&&count[q]){
    const all=board24.filter(i=>b[i]===q);
    const exposed=all.filter(i=>!closed(b,i));
    score=-Infinity;
    for(const t of exposed.length?exposed:all){
      b[t]=-1;count[q]--;
      score=Math.max(score,evaluate(true));
      count[q]++;b[t]=q;
    }
  }else score=evaluate(false);
  b[j]=-1;
  if(v<24){reserve[p]++;count[p]--}
  else b[a]=p;
  return score;
}
function millValue(s,p,turn){
  const {b,reserve,count}=s;
  if(count[p]+reserve[p]<3)return -WIN;
  let freedom=0,score=(count[p]+reserve[p])*140,threats=0;
  for(let i=0;i<24;i++)if(b[i]===p){
    const around=links[i];
    score+=around.length*2;
    for(const j of around)if(b[j]===-1)freedom++;
  }
  if(!reserve[p]&&count[p]>3&&!freedom)return turn?-WIN:score-80;
  for(const l of lines){
    let n=0,hole=-1;
    for(const i of l){
      if(b[i]===p)n++;
      else if(b[i]===-1)hole=i;
    }
    if(n===3)score+=9;
    if(n===2&&hole>=0){
      score+=7;
      if(reserve[p]||count[p]===3||links[hole].some(i=>b[i]===p&&!l.includes(i)))threats++;
    }
  }
  return score+freedom*2+threats*17+(threats&&turn?77:0);
}
function mill(m,legal,hard){
  const p=m.turn,q=1-p,s={b:m.board.slice(),reserve:m.reserve.slice(),count:m.score.slice()};
  let pick=legal[0],best=-Infinity;
  const afterReply=()=>{
    const us=millValue(s,p,true);
    if(us===-WIN)return WIN;
    return millValue(s,q,false)-us;
  };
  const afterMove=taken=>{
    const replies=choicesMill(s,q);
    if(!replies.length)return WIN;
    const key=[s.b.join(','),q,s.reserve,false].join('/');
    const visits=m.seen.get(key)||0;
    if(visits===2||(!taken&&!m.reserve[p]&&m.quiet>=59))return 0;
    let score=millValue(s,p,false)-millValue(s,q,true);
    if(hard){
      let worst=-Infinity;
      for(const v of replies){
        worst=Math.max(worst,simulateMill(s,q,v,afterReply));
        if(worst===WIN)return -WIN;
      }
      score=.25*score-worst;
    }
    return score-visits*33;
  };
  for(const code of legal){
    const score=simulateMill(s,p,code,afterMove)+noise(m,code)*(hard?0.5:32);
    if(score>best){best=score;pick=code}
  }
  return pick;
}
export const bots={amazons,fox,misere,stairs,mill};
