// Решения зависят только от своих карт, объявленного счёта и открытых ходов.
// Номер раздачи, колода и карты другого игрока не используются.
const suit=c=>Math.floor(c/9);
const rank=c=>c%9;
const beats=(c,a,t)=>suit(c)===suit(a)?rank(c)>rank(a):suit(c)===t;
const price=(c,t)=>rank(c)+(suit(c)===t?12:0);
function cheapest(items,cost){
  let best=items[0],value=Infinity;
  for(const item of items){
    const n=cost(item);
    if(n<value){value=n;best=item}
  }
  return best;
}

// Дурак. Если игрок забрал стол, эти карты известны до следующей их выкладки.
function seeDurak(m,brain,me){
  if(!m.seq||!brain.known)brain.known=new Set();
  const taken=!m.board.length&&m.previousTaker===1-me;
  for(const pair of m.board.length?m.board:m.previous){
    for(const c of pair)if(c>=0){
      if(taken)brain.known.add(c);
      else brain.known.delete(c);
    }
  }
}
const TAKE=36,DONE=37,PASS=38;
const coverCard=code=>(code-100)%36;
const target=code=>Math.floor((code-100)/36);
function defence(m,legal,hard){
  const covers=legal.filter(code=>code>=100);
  if(!covers.length)return TAKE;
  const cost=code=>price(coverCard(code),m.trump);
  if(!hard)return cheapest(covers,cost);

  // Сначала проверяем, можно ли отбить весь стол. Для козырных и старших
  // целей оставляем подходящие карты, не расходуя их на младшие раньше времени.
  const pending=[];
  m.board.forEach(([a,b],i)=>{if(b<0)pending.push(i)});
  pending.sort((i,j)=>price(m.board[j][0],m.trump)-price(m.board[i][0],m.trump));
  const used=new Set();
  let first;
  for(const i of pending){
    const choices=covers.filter(code=>target(code)===i&&!used.has(coverCard(code)));
    if(!choices.length)return TAKE;
    const pick=cheapest(choices,cost);
    used.add(coverCard(pick));
    first??=pick;
  }
  return first;
}
function durak(m,legal,hard,brain={}){
  if(legal.length===1)return legal[0];
  const me=m.turn,t=m.trump,hand=m.hands[me];
  if(m.lead!==me)return defence(m,legal,hard);
  const cards=legal.filter(c=>c<36);
  const stop=legal.includes(PASS)?PASS:DONE;
  if(!cards.length)return stop;
  if(!hard){
    const pick=cheapest(cards,c=>price(c,t));
    return m.taking&&suit(pick)===t&&hand.length>1?stop:pick;
  }
  const table=m.board.flat().filter(c=>c>=0);
  const left=36-m.discard.length-table.length-m.score[0]-m.score[1];
  const visible=new Set([...hand,...m.discard,...table]);
  const counts=Array(9).fill(0);
  for(const c of hand)counts[rank(c)]++;
  // Оцениваем возможные ответы по выбывшим картам. При пустой колоде
  // особенно важно не дать сопернику выйти последней картой в защите.
  const danger=m.score[1-me]<=2&&left===0;
  function expense(c){
    let answers=0,certain=0;
    for(let other=0;other<36;other++){
      if(visible.has(other)||!beats(other,c,t))continue;
      answers++;
      if(brain.known?.has(other))certain++;
    }
    let v=price(c,t)-(counts[rank(c)]-1);
    if(!m.taking){
      v+=Math.min(certain,2)*1.5;
      if(!answers)v-=danger?32:left===0?6:1;
    }
    return v;
  }
  const pick=cheapest(cards,expense);
  if(!m.board.length)return pick;
  const canExit=!left&&hand.length===cards.length&&m.board.length+cards.length<=m.limit;
  if(canExit)return pick;
  if(m.taking&&price(pick,t)>5)return stop;
  if(suit(pick)===t&&left>0)return stop;
  return pick;
}

// Взятки. Вероятность, что среди n случайных карт нет ни одной из k.
function none(total,k,n){
  if(total-k<n)return 0;
  let p=1;
  for(let i=0;i<n;i++)p*=(total-k-i)/(total-i);
  return p;
}
function tricks(m,legal,hard){
  if(legal.length===1)return legal[0];
  const t=m.trump;
  if(m.board.length){
    const winning=legal.filter(c=>beats(c,m.board[0],t));
    if(!winning.length)return cheapest(legal,c=>price(c,t));
    // Сильный соперник выигрывает минимально достаточной картой.
    return cheapest(winning,c=>hard?price(c,t):-price(c,t));
  }
  if(!hard)return cheapest(legal,c=>price(c,t));

  const seen=new Set(legal),missing=new Set();
  for(const {leader,first,second} of m.tricks){
    seen.add(first);seen.add(second);
    if(leader===m.turn&&suit(first)!==suit(second)){
      missing.add(suit(first));
      if(suit(second)!==t)missing.add(t);
    }
  }
  // Отсутствие масти устанавливается только из публичного ответа на ход.
  const unseen=[];
  for(let c=0;c<36;c++)if(!seen.has(c)&&!missing.has(suit(c)))unseen.push(c);
  const n=legal.length,total=unseen.length;
  const trumps=unseen.filter(c=>suit(c)===t).length;
  function expense(c){
    const same=unseen.filter(u=>suit(u)===suit(c));
    const higher=same.filter(u=>u>c).length;
    let win=none(total,higher,n);
    // Без масти соперник обязан перебить козырем, если он у него есть.
    if(suit(c)!==t)win-=none(total,same.length,n)-none(total,same.length+trumps,n);
    // В начале бережём старшие карты для ответов. К концу партии
    // надёжная взятка важнее запаса на следующие ходы.
    const reserve=n>2 ? .095 : .025;
    return price(c,t)*reserve-win;
  }
  return cheapest(legal,expense);
}

// Двадцать одно. Туз на 11 очков распознаётся по изменению открытого счёта.
function seeTwenty(m,brain){
  if(!m.seq||!brain.points)brain.soft=m.score.map(s=>s===11);
  else if(m.last===0&&brain.seq!==m.seq){
    const p=m.repeat?m.turn:1-m.turn;
    const delta=m.score[p]-brain.points[p];
    if(delta===11)brain.soft[p]=true;
    else if(delta<=0)brain.soft[p]=false;
  }
  brain.points=[...m.score];brain.seq=m.seq;
}
// Модель ожидаемого результата от −1 до +1. Берём стандартные частоты
// достоинств, не порядок оставшихся карт. После остановки играет только второй.
const estimates=new Map();
function expected(a,softA,b,softB,frozen){
  const key=(((a*22+b)*2+Number(softA))*2+Number(softB))*2+Number(frozen);
  if(estimates.has(key))return estimates.get(key);
  const stay=frozen?Math.sign(a-b):-expected(b,softB,a,softA,true).value;
  let draw=0;
  if(a<21)for(let rank=1;rank<=10;rank++){
    let next=a+rank,soft=softA;
    if(rank===1&&next<=11){next+=10;soft=true}
    if(next>21&&soft){next-=10;soft=false}
    const result=next>21?-1:frozen?expected(next,soft,b,softB,true).value:
      -expected(b,softB,next,soft,next===21).value;
    draw+=result*(rank===10?4:1);
  }
  draw/=13;
  const hit=a<21&&draw>stay;
  const answer={hit,value:hit?draw:stay};
  estimates.set(key,answer);
  return answer;
}
function twenty(m,legal,hard,brain={}){
  if(legal.length===1)return legal[0];
  const p=m.turn,q=1-p,a=m.score[p],b=m.score[q];
  if(a>=21||b>21||(m.done[q]&&a>b))return 1;
  if(m.done[q]&&a<b)return 0;
  if(!hard)return a<16?0:1;
  const low=m.hands[p].reduce((sum,c)=>sum+Math.min(10,c%13+1),0);
  const softB=brain.soft?.[q]??(b===11&&m.seq<2);
  return expected(a,a-low===10,b,softB,m.done[q]).hit?0:1;
}

export const bots={durak,tricks,twenty};
export const observers={durak:seeDurak,twenty:seeTwenty};
