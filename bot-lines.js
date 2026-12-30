const pick=xs=>xs[Math.floor(Math.random()*xs.length)];

// Оба участника видят две карты лишь после завершённого хода.
// Только наблюдатель читает рисунки, причём строго в пределах m.reveal.
function remember(m,brain,botColor){
 if(brain.pairRound!==m.round||!m.seq||!brain.cards){
  brain.pairRound=m.round;
  brain.cards=new Map();
 }
 for(const i of m.reveal){
  brain.cards.delete(i);
  if(m.board[i]===-1)brain.cards.set(i,m.deck[i]);
 }
}
function pairs(m,legal,hard,brain){
 const seen=brain.cards||new Map();
 const memory=hard?seen:new Map([...seen].slice(-6));
 const known=[],bothNew=[],oneNew=[],forgotten=[];
 for(const move of legal){
  const i=move>>4,j=move&15;
  if(memory.has(i)&&memory.get(i)===memory.get(j))known.push(move);
  else if(!seen.has(i)&&!seen.has(j))bothNew.push(move);
  else if(!seen.has(i))oneNew.push(move);
  else if(!memory.has(i)||!memory.has(j))forgotten.push(move);
 }
 // Код объединяет оба касания. Вторую скрытую карту заранее не подсматриваем.
 return pick([known,bothNew,oneNew,forgotten,legal].find(xs=>xs.length));
}
function echo(m,legal,hard){
 const n=m.series.length,errors=[],correct=[];
 for(const code of legal){
  const miss=m.series.findIndex((v,i)=>v!==((code>>>(2*i))&3));
  if(miss<0)correct.push(code);
  else{
   errors.push(code);
   if(miss>=n-2)errors.push(code,code);
  }
 }
 // С длинной серией справиться труднее. Ошибки чаще происходят к концу.
 const accuracy=(hard?[.94,.88,.81,.73]:[.76,.66,.55,.46])[n-3];
 if(errors.length&&Math.random()>=accuracy)return pick(errors);
 return pick(correct.length?correct:legal);
}

// В крестиках-ноликах позиция задаётся двумя девятибитными масками.
const won=Uint8Array.from({length:512},(_,bits)=>+[7,56,448,73,146,292,273,84].some(mask=>(bits&mask)===mask));
const endings=new Map();
function solve(a,b,left){
 if(!left)return 0;
 const key=(a<<9)|b;
 if(endings.has(key))return endings.get(key);
 let best=-10;
 for(let moves=511^(a|b);moves;moves&=moves-1){
  const next=a|(moves&-moves);
  if(won[next]){best=left;break}
  best=Math.max(best,-solve(b,next,left-1));
 }
 endings.set(key,best);
 return best;
}
function xo(m,legal,hard){
 let mine=0,theirs=0;
 for(let i=0;i<9;i++){
  if(m.board[i]===m.turn)mine|=1<<i;
  else if(m.board[i]>=0)theirs|=1<<i;
 }
 for(const mask of [mine,theirs])for(const i of legal)if(won[mask|(1<<i)])return i;
 if(!hard){
  if(legal.includes(4)&&Math.random()<.75)return 4;
  const corners=legal.filter(i=>i%2===0&&i!==4);
  return pick(corners.length&&Math.random()<.65?corners:legal);
 }
 if(legal.length===9)return pick([0,2,4,6,8]);
 let best=-10,choices=[];
 for(const i of legal){
  const value=-solve(theirs,mine|(1<<i),legal.length-1);
  if(value>best){best=value;choices=[i]}
  else if(value===best)choices.push(i);
 }
 return pick(choices);
}

// Для каждой клетки один раз перечисляем все проходящие через неё отрезки
// выигрышной длины. В поиске пересчитываются только затронутые счётчики.
function lines(width,height,goal,gravity){
 const at=Array.from({length:width*height},()=>[]);
 let count=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){
   const end=x+dx*(goal-1);
   if(end<0||end>=width||y+dy*(goal-1)>=height)continue;
   for(let i=0;i<goal;i++)at[(y+i*dy)*width+x+i*dx].push(count);
   count++;
  }
 }
 const value=gravity?[0,3,36,380]:[0,2,16,160,2600];
 const win=1000000,center=(width-1)/2;
 const bonus=at.map((_,i)=>gravity?3-Math.abs(center-i%width):
  8-Math.abs(center-i%width)-Math.abs(center-Math.floor(i/width)));
 return function choose(m,legal,hard){
  if(legal.length===1)return legal[0];
  if(!m.seq&&m.board.every(v=>v===-1))return hard?(gravity?center:40):pick(gravity?[2,3,4]:[30,31,32,39,40,41,48,49,50]);
  const board=m.board.slice(),stones=[new Uint8Array(count),new Uint8Array(count)];
  const landing=new Int16Array(width);
  let left=0;
  for(let i=0;i<board.length;i++){
   const side=board[i];
   if(side>=0)for(const j of at[i])stones[side][j]++;
   else{
    left++;
    if(gravity)landing[i%width]=i;
   }
  }
  // В коротком эндшпиле помещаются все варианты. Дополнительный уровень
  // нужен для точной ничьей: после последней фишки больше нет ходов.
  const exact=hard&&left<=(gravity?9:7);
  const depth=exact?left+1:gravity?(hard?5:2):(hard?4:1);
  // Соседние ветви используют один буфер на глубину. На поле 9×9 это
  // избавляет телефон от создания и сортировки тысяч временных объектов.
  const rows=Array.from({length:depth+1},(_,d)=>Array.from(
   {length:d===depth&&!gravity?12:7},()=>({move:0,cell:0,delta:0,rank:0})));
  let answer=legal[0];
  function search(side,d,score,alpha,beta){
   const ours=stones[side],theirs=stones[side^1],options=rows[d];
   const root=d===depth;
   let forced=0,limit=0;
   for(let k=0;k<legal.length;k++){
    const move=legal[k],cell=gravity?landing[move]:move;
    if(cell<0||board[cell]>=0)continue;
    let delta=bonus[cell],rank=delta,block=false;
    for(const j of at[cell]){
     const a=ours[j],b=theirs[j];
     if(!b){
      if(a===goal-1){
       if(root)answer=move;
       return win+d;
      }
      const gain=value[a+1]-value[a];
      delta+=gain;rank+=gain;
     }else if(!a){
      if(b===goal-1){block=true;delta+=value[b];continue}
      delta+=value[b];rank+=value[b+1]-value[b];
     }
    }
    if(block){forced++;limit=0}
    else if(forced)continue;
    if(limit===options.length&&rank<=options[limit-1].rank)continue;
    let pos=Math.min(limit,options.length-1);
    const slot=options[pos];
    while(pos>0&&options[pos-1].rank<rank){options[pos]=options[pos-1];pos--}
    slot.move=move;slot.cell=cell;slot.delta=delta;slot.rank=rank;
    options[pos]=slot;
    if(limit<options.length)limit++;
   }
   if(forced){
    if(root){answer=options[0].move;return 0}
    if(forced>1)return -win-d+1;
   }
   if(!limit)return 0;
   // У четырёх в ряд семь столбцов, у пяти в ряд до 81 клетки.
   // Немедленные победы и блокировки проверены до ограничения ширины.
   let best=-Infinity;
   for(let k=0;k<limit;k++){
    const {move,cell,delta,rank}=options[k];
    let result=score+delta;
    if(d>1){
     board[cell]=side;
     if(gravity)landing[move]-=width;
     for(const j of at[cell])ours[j]++;
     result=-search(side^1,d-1,-result,-beta,-alpha);
     for(const j of at[cell])ours[j]--;
     if(gravity)landing[move]+=width;
     board[cell]=-1;
    }
    if(root&&!hard){
     // Даже в лёгком режиме не подставляем фишку под готовую четвёрку.
     if(!gravity)result=rank;
     result+=Math.random()*(gravity?26:Math.max(14,.22*rank));
    }
    if(result>best){best=result;if(root)answer=move}
    alpha=Math.max(alpha,best);
    if(alpha>=beta)break;
   }
   return best;
  }
  search(m.turn,depth,0,-Infinity,Infinity);
  return answer;
 };
}
const four=lines(7,6,4,true);
const five=lines(9,9,5,false);
export const bots={pairs,echo,xo,four,five};
export const observers={pairs:remember};
