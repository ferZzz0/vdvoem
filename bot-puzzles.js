import {rules} from './puzzles.js';

const pick=options=>options[Math.floor(Math.random()*options.length)];
const cells=Array.from({length:49},(_,i)=>i);
const around=cells.map(i=>cells.filter(j=>
  Math.max(Math.abs(i%7-j%7),Math.abs(Math.floor(i/7)-Math.floor(j/7)))===1));

// Каждое открытое число задаёт ограничение на соседние закрытые клетки.
// Уже найденные мины отмечены на общей доске значениями 9 и 10.
function mines(m,legal,hard){
  const b=m.board,hints=[];
  let left=11;
  for(const i of cells){
    if(b[i]>=9){left--;continue}
    if(b[i]<0)continue;
    let need=b[i];
    const hidden=[];
    for(const j of around[i]){
      if(b[j]===-1)hidden.push(j);
      if(b[j]>=9)need--;
    }
    if(hidden.length)hints.push({hidden,need});
  }
  const safe=new Set();
  for(const {hidden,need} of hints)if(need===0)for(const i of hidden)safe.add(i);
  let unknown=legal.filter(i=>!safe.has(i));
  if(!unknown.length)return pick(legal);
  if(!hard){
    // Новичок часто замечает прямую подсказку, но не сравнивает соседние числа.
    const direct=hints.filter(h=>h.need>0&&h.need===h.hidden.length);
    if(direct.length&&Math.random()<.64)return pick(pick(direct).hidden);
    const possible=hints.filter(h=>h.need>0);
    if(!possible.length||Math.random()<.2)return pick(unknown);
    return pick(pick(possible).hidden.filter(i=>!safe.has(i)));
  }
  // Если клетки одной подсказки входят в другую, вычитаем известную часть.
  // Ограничиваем число проходов независимо от расположения подсказок.
  let constraints=[];
  for(let pass=0;pass<6;pass++){
    const size=safe.size;
    unknown=unknown.filter(i=>!safe.has(i));
    if(unknown.length<=left)return pick(unknown);
    constraints=hints.filter(h=>h.need>0).map(h=>({
      need:h.need,hidden:h.hidden.filter(i=>!safe.has(i))
    }));
    constraints.push({hidden:unknown,need:left});
    for(const a of constraints){
      if(a.need===a.hidden.length)return pick(a.hidden);
      for(const b of constraints){
        if(b.hidden.length>=a.hidden.length||!b.hidden.every(i=>a.hidden.includes(i)))continue;
        const n=a.need-b.need;
        if(n===0){
          for(const i of a.hidden)if(!b.hidden.includes(i))safe.add(i);
        }else if(n===a.hidden.length-b.hidden.length){
          return pick(a.hidden.filter(i=>!b.hidden.includes(i)));
        }
      }
    }
    if(size===safe.size)break;
  }
  // Согласуем примерные вероятности с числами вокруг каждой клетки.
  const p=new Float64Array(49).fill(left/unknown.length);
  for(let pass=0;pass<5;pass++)for(const {hidden,need} of constraints){
    let delta=need;
    for(const i of hidden)delta-=p[i];
    for(const i of hidden)p[i]=Math.max(.01,Math.min(.99,p[i]+delta/hidden.length));
  }
  const available=unknown.filter(i=>!safe.has(i));
  const best=Math.max(...available.map(i=>p[i]));
  return pick(available.filter(i=>p[i]>=best-.015));
}

const signs=Array.from({length:125},(_,n)=>[Math.floor(n/25),Math.floor(n/5)%5,n%5]);
function clue(a,b){
  const x=signs[a],y=signs[b];
  let mark=0;
  for(let i=0;i<3;i++)mark+=x[i]===y[i]?4:y.includes(x[i])?1:0;
  return mark;
}

// Цена позиции — число побед минус число поражений среди возможных кодов.
// Подсказку после нашего хода первым применит соперник.
function codeValue(options,moves){
  if(options.length===1||moves===1)return 1;
  if(options.length===2)return 0;
  let best=-Infinity;
  for(const id of options)best=Math.max(best,guessValue(options,id,moves));
  return best;
}
function guessValue(options,id,moves){
  const replies=[];
  for(const other of options)if(other!==id){
    const mark=clue(id,other);
    (replies[mark]??=[]).push(other);
  }
  let value=1;
  for(const group of replies)if(group)value-=codeValue(group,moves-1);
  return value;
}
function code(m,legal,hard){
  if(!m.log.length)return pick(legal);
  const log=!hard&&Math.random()<.65?m.log.slice(-1):m.log;
  const options=legal.filter(id=>log.every(row=>clue(id,row.id)===4*row.right+row.off));
  if(!hard||options.length<=2||m.log.length===5)return pick(options);
  // После первой попытки остаётся не больше 18 вариантов.
  const values=options.map(id=>guessValue(options,id,6-m.log.length));
  const best=Math.max(...values);
  return pick(options.filter((_,k)=>values[k]===best));
}

// Моделируем падение тем же правилом, что и у игроков. Правило меняет
// только копию доски и строит для неё совершенно новые группы.
function harvest(m,i){
  const sim={board:m.board.slice(),groups:m.groups,score:[0,0],turn:0,changed:[],tally(){}};
  rules.garden.act(sim,i);
  return sim;
}
const groups=m=>m.groups.filter((g,i)=>g?.length>1&&g[0]===i);
function response(m){
  let value=-Infinity;
  for(const g of groups(m)){
    const follow=groups(harvest(m,g[0]));
    let next=0;
    for(const h of follow)next=Math.max(next,h.length**2);
    value=Math.max(value,g.length**2-.8*next);
  }
  return value===-Infinity?0:value;
}
function garden(m,legal,hard){
  if(!hard&&Math.random()<.48)return pick(legal);
  const options=groups(m);
  if(options.length===1)return options[0][0];
  const values=options.map(g=>g.length**2-(hard?response(harvest(m,g[0])):0));
  const best=Math.max(...values);
  return pick(options.filter((_,k)=>values[k]===best))[0];
}

// В начале своего хода компьютер, как и человек, видит показ призов.
// Запоминает только позиции троек. Последние ряды запомнить сложнее.
function remember(m,brain,botColor){
  if(m.finished||m.turn!==botColor)return;
  const key=m.round+'/'+m.seq;
  if(brain.preview?.key===key)return;
  const cols=m.rows.map((row,y)=>{
    const confidence=Math.random()-.055*y;
    return confidence<.07?null:{col:row.indexOf(3),confidence};
  });
  brain.preview={key,cols};
}
function vaults(m,legal,hard,brain={}){
  const preview=brain.preview;
  if(preview?.key!==m.round+'/'+m.seq)return pick(legal);
  let move=0,place=1;
  for(const slot of preview.cols){
    const col=slot&&(hard||slot.confidence>.49)?slot.col:Math.floor(Math.random()*3);
    move+=place*col;
    place*=3;
  }
  return move;
}

export const bots={mines,code,garden,vaults};
export const observers={vaults:remember};
