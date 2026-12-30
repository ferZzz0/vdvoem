import {Match} from './board.js';
import {bones,sides} from './extra.js';

const both=fn=>[fn(0),fn(1)];
const blank=()=>[0,0];
const count=(xs,x)=>xs.filter(v=>v===x).length;
const height=(m,p)=>Math.max(0,...m.heights.filter((_,i)=>m.board[i]===p));
const dots=m=>m.hands.map(h=>h.reduce((s,j)=>s+bones[j][0]+bones[j][1],0));
// Значения для карточки итогов получаем только из завершённой партии.
// У каждого игрока своя колонка. Смена цвета при реванше учитывается в интерфейсе.
function metrics(m,a){
  const n=a.actions,b=a.bonus,v=a.special,s=m.score,max=a.high;
  const row=(name,values)=>({name,values});
  const score=(name='Очки')=>row(name,s);
  const moves=row('Ходов',n);
  const best=row('Лучший ход',max);
  const repeat=row('Доп. ходов',b);
  const events=label=>row(label,v);
  const pieces=name=>row(name,both(p=>count(m.board,p)));
  switch(m.id){
    case 'run':return [row('Шагов',both(p=>n[p]-10+m.stock[p])),row('Стен поставлено',m.stock.map(x=>10-x)),events('Прыжков')];
    case 'four':case 'xo':case 'five':case 'misere':return [moves,events('Лучший ряд')];
    case 'draughts':return [score('Шашек на поле'),events('Взято шашек'),repeat];
    case 'flip':return [score('Фишек'),events('Перевёрнуто'),row('За один ход',max)];
    case 'pairs':return [score('Найдено пар'),row('Попыток',n),row('Пар подряд',a.streak)];
    case 'kalah':return [score('Камней'),events('Захватов'),repeat];
    case 'boxes':return [score('Квадратов'),events('Двойных захватов'),moves];
    case 'nim':return [events('Взято кристаллов'),moves,row('За один ход',max)];
    case 'chess':return [moves,events('Взято фигур'),row('Шахов',a.checks)];
    case 'sos':return [score('Слов SOS'),row('За один ход',max),repeat];
    case 'sim':return [moves,events('Занято вершин')];
    case 'sum':return [pieces('Выбрано чисел'),events('Сумма чисел')];
    case 'mill':return [score('Фишек на поле'),events('Снято фишек')];
    case 'race':return [score('Пешек на поле'),events('Взято пешек'),moves];
    case 'ataxx':return [score('Вирусов'),events('Заражено'),row('За один ход',max)];
    case 'stacks':return [score('Башен'),row('Высотой пять',both(p=>m.heights.filter((x,i)=>m.board[i]===p&&x===5).length)),row('Лучшая высота',both(p=>height(m,p)))];
    case 'hex':return [pieces('Камней'),events('Камней у краёв')];
    case 'flood':return [score('Территория'),row('За один ход',max),moves];
    case 'corners':return [score('В своём углу'),events('Обменов'),row('Шагов в цепочке',max)];
    case 'minigo':return [score('Площадь'),events('Снято камней'),moves];
    case 'isola':return [events('Переходов'),row('Растоплено',both(p=>n[p]-v[p]))];
    case 'trail':return [moves,events('Поворотов')];
    case 'amazons':return [row('Выпущено стрел',n),score('Осталось ходов')];
    case 'fox':return [moves,row('Осталось фигур',[count(m.board,0),m.geese])];
    case 'stairs':return [score('Этаж'),events('Куполов'),moves];
    case 'pipes':return [score('Капель'),row('За один ход',max),moves];
    case 'hockey':return [score('Голов'),row('Голов подряд',a.streak)];
    case 'fleet':return [score('Попаданий'),row('Выстрелов',n),row('Точность',both(p=>Math.round(s[p]*100/Math.max(1,n[p]))+'%'))];
    case 'durak':return [score('Осталось карт'),events('Карт отбито'),row('Взятий со стола',a.takes)];
    case 'tricks':return [score('Взяток'),row('Взяток подряд',a.streak)];
    case 'twenty':return [score(),row('Карт на руке',m.hands.map(h=>h.length))];
    case 'domino':return [score('Осталось костей'),row('Точек на руках',dots(m)),events('Из запаса')];
    case 'rps':return [score('Побед'),row('Побед подряд',a.streak)];
    case 'penalty':return [score(),events('Сейвов'),row('Голов',both(p=>s[p]-v[p]))];
    case 'darts':return [score(),row('Лучший бросок',max),events('В цель')];
    case 'hoops':return [score(),events('Попаданий'),row('Чистых бросков',a.cleans)];
    case 'bowling':return [score(),events('Сбито кеглей'),row('Бросков',n)];
    case 'curling':return [score(),row('Первый энд',m.bank),row('Второй энд',both(p=>s[p]-m.bank[p]))];
    case 'golf':return [score('Ударов'),events('Отскоков')];
    case 'treasure':return [score('Монет'),row('Лучший клад',max),events('Ловушек')];
    case 'dice':return [score(),row('Лучшая строка',max),events('Перебросов')];
    case 'pig':return [score(),row('Лучший банк',max),events('Единиц')];
    case 'mines':return [score('Мин найдено'),row('Открытий',n)];
    case 'code':return [score('На месте'),row('Попыток',n)];
    case 'garden':return [score(),best,moves];
    case 'vaults':return [score('Монет'),best];
    case 'echo':return [score(),events('Без ошибок'),row('Ошибок',both(p=>n[p]-v[p]))];
  }
}

function longest(m,p){
  const w={four:7,xo:3,five:9,misere:4}[m.id],i=m.last;
  let best=1;
  for(const [dx,dy] of [[1,0],[1,1],[0,1],[1,-1]]){
    let n=1;
    for(const dir of [-1,1]){
      let x=i%w,y=Math.floor(i/w);
      while(true){
        x+=dir*dx;y+=dir*dy;
        if(x<0||x>=w||m.board[y*w+x]!==p)break;
        n++;
      }
    }
    best=Math.max(best,n);
  }
  return best;
}
function record(a,m,p,code,old){
  const v=a.special;
  a.actions[p]++;
  if(m.repeat&&!m.finished)a.bonus[p]++;
  const gain=m.score[p]-old[p];
  let max=gain;
  switch(m.id){
    case 'run':if(m.from>=0&&Math.abs(m.from%9-m.last%9)+Math.abs(Math.floor(m.from/9)-Math.floor(m.last/9))===2)v[p]++;break;
    case 'four':case 'xo':case 'five':case 'misere':v[p]=Math.max(v[p],longest(m,p));break;
    case 'draughts':if(m.taken>=0)v[p]++;break;
    case 'flip':case 'ataxx':max=m.changed.length;v[p]+=max;break;
    case 'kalah':if(m.note.startsWith('Захват'))v[p]++;break;
    case 'boxes':if(gain===2)v[p]++;break;
    case 'nim':max=m.changed.length;v[p]+=max;break;
    case 'chess':if(m.chessLast.captured)v[p]++;if(m.check)a.checks[p]++;break;
    case 'sum':v[p]+=1+code;break;
    case 'sim':v[p]=new Set(sides.filter((_,i)=>m.board[i]===p).flat()).size;break;
    case 'mill':if(code>=600)v[p]++;break;
    case 'race':v[p]+=old[1-p]-m.score[1-p];break;
    case 'hex':if(p?code%7===0||code%7===6:code<7||code>=42)v[p]++;break;
    case 'corners':if(m.swap)v[p]++;max=m.route.length-1;break;
    case 'minigo':v[p]+=m.changed.length;break;
    case 'isola':if(m.from>=0)v[p]++;break;
    case 'trail':{
      const d=m.last-m.from;
      if(a.direction[p]&&a.direction[p]!==d)v[p]++;
      a.direction[p]=d;break;
    }
    case 'stairs':if(m.heights[m.changed[0]]===4)v[p]++;break;
    case 'durak':if(code>=100)v[p]++;else if(code===36)a.takes[p]++;break;
    case 'domino':if(code===56)v[p]++;break;
    case 'penalty':if(m.result?.w===p)v[p]++;break;
    case 'darts':case 'hoops':if(gain>0)v[p]++;if(gain===3)a.cleans[p]++;break;
    case 'bowling':v[p]+=m.shot.falls.length;break;
    case 'golf':v[p]+=Math.max(0,m.shot.path.length-2);break;
    case 'treasure':if(m.loot<0)v[p]++;break;
    case 'dice':if(code<32&&m.rolls>1)v[p]++;break;
    case 'pig':if(m.die===1)v[p]++;break;
    case 'echo':if(m.echoResult.correct)v[p]++;break;
  }
  a.high[p]=Math.max(a.high[p],max);
  const scored=m.score.findIndex((n,i)=>n>old[i]);
  if(scored!==-1){
    a.current[1-scored]=0;
    a.streak[scored]=Math.max(a.streak[scored],++a.current[scored]);
  }else if(m.id==='pairs'||m.id==='rps'&&m.result)a.current=blank();
}

export function timeline(source){
  if(!source.finished)return null;
  const {id,seed,round}=source;
  const codes=source.history.split('.').slice(0,-1).map(token=>parseInt(token,36));
  const stats={actions:blank(),bonus:blank(),high:blank(),special:blank(),direction:blank(),
    streak:blank(),current:blank(),cleans:blank(),takes:blank(),checks:blank()};
  const actors=[],sequences=[];
  let copy;
  function seek(index,collect=false){
    index=Math.max(0,Math.min(codes.length,index));
    if(!copy||index<copy.seq){
      copy=new Match(id,seed);
      if(round){copy.round=round;copy.reset()}
    }
    while(copy.seq<index){
      const cell=codes[copy.seq],p=copy.turn,old=copy.score.slice();
      if(collect&&id==='echo')sequences.push(copy.series.slice());
      if(!copy.apply({type:'move',round,seq:copy.seq,cell},copy.next))throw Error('Ошибка повтора '+id);
      if(collect){
        actors.push(id==='hockey'?cell:p);
        record(stats,copy,p,cell,old);
      }
    }
    return copy;
  }
  const end=seek(codes.length,true);
  if(!end.finished||end.winner!==source.winner||end.seq!==source.seq)throw Error('Итог не совпал');
  return {seek,actors,sequences,rows:metrics(end,stats),playable:id!=='hockey',size:codes.length};
}

const prize=`<svg class="trophy" aria-hidden="true" viewBox="0 0 110 86" stroke="#162653" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">
  <path d="M38 20H18q-1 24 24 24m29-24h21q1 24-24 24" fill="none" stroke-width="9"/>
  <path d="M38 20H18q-1 24 24 24m29-24h21q1 24-24 24" fill="none" stroke="#fcbb45" stroke-width="3"/>
  <path d="M50 47v12q0 7-14 8v7h38v-7q-14-1-14-8V47" fill="#ffb535"/>
  <path d="M30 11h50q-1 44-25 44T30 11Z" fill="#ffdd5f"/>
  <path d="M38 17q0 10 3 16" stroke="#fff4b1" stroke-width="5"/>
  <path d="m55 20 3.9 7.5 8.1 1-6 6 1.6 8.1-7.6-4-7.6 4L49 34l-6-5.5 8.1-1z" fill="#ff785c" stroke-width="2.1"/>
  <rect x="31" y="69" width="48" height="9" rx="4" fill="#5066e4"/>
  <path d="m13 4 2 4 4 2-4 2-2 4-2-4-4-2 4-2zM91 46l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#7af6d9" stroke-width="2"/>
  <path d="M19 54v9m-4.5-4.5h9M95 5l5 5m-5 0 5-5" stroke="#ff785c"/>
</svg>`;

export function reportCard(m,tape,names,title){
  const badge=p=>`<b class="team-tag team-${p}">${names[p]}</b>`;
  const row=({name,values})=>`<div class="result-row"><b>${values[0]}</b><span>${name}</span><b>${values[1]}</b></div>`;
  return `<div class="round-report">
    <div class="recap-hero">${prize}<strong>${title}</strong></div>
    <div class="result-row rivals">${badge(0)}<span>Раунд ${m.round+1}</span>${badge(1)}</div>
    ${tape.rows.map(row).join('')}
    ${row({name:'Побед в серии',values:[m.wins[m.x],m.wins[1-m.x]]})}
    ${tape.playable?'<button id="review" class="btn primary"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 4v16l13-8Z"/></svg>Повтор партии</button>':''}
  </div>`;
}

