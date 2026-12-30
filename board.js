// Идентификаторы игр и числовые коды ходов едины для всех способов подключения.
// Цвет 0 начинает раунд. Номер телефона и цвет меняются местами при реванше.
export const games = {
  run: ['Коридор','Тактика','10–20 мин','Первым дойдите до противоположного края поля 9×9.',
    'На своём устройстве вы стартуете снизу и идёте к верхнему краю. На общем экране коралл идёт вверх, мята вниз. За ход передвиньте фишку на одну клетку вверх, вниз, вправо или влево либо поставьте стену.',
    'Прыгать можно только через соперника на соседней клетке, если между вами нет стены. Прыгайте прямо за него. Если там стена или край поля, можно выйти сбоку от него по открытой стороне.',
    'Для хода коснитесь подсвеченной клетки или перетащите туда фишку. Кольцо отмечает прыжок, золотая клетка — финиш.',
    'У каждого по 10 стен. Выберите направление и коснитесь точки на стыке клеток. Стену можно перетащить за ручку или повернуть. Красным отмечено запрещённое место. Нажмите «Поставить стену» или «Отмена».',
    'Стена закрывает два соседних прохода. Стены нельзя пересекать или накладывать друг на друга. Обоим игрокам должен оставаться путь к финишу.'],
  four:['Четыре в ряд','Быстрые','3–5 мин','Соберите линию из четырёх фишек.',
    'На поле 7×6 выберите незаполненный столбец. Стрелка отмечает нижнюю свободную ячейку. Передвиньте палец и отпустите, чтобы бросить фишку. Для отмены уведите палец за край поля.',
    'У Коралла на фишках ромб, у Мяты — круг. Номера на рамке отмечают столбец и ряд последнего хода.',
    'Соберите четыре фишки своего цвета подряд по вертикали, горизонтали или диагонали. Полное поле без победителя означает ничью.'],
  xo:['Крестики-нолики','Быстрые','1–2 мин','Поставьте три знака в ряд.',
    'Крестики начинают. По очереди ставьте по одному знаку в пустую клетку поля 3×3. До отпускания пальца можно выбрать другую клетку или увести палец за край поля для отмены.',
    'Побеждает тот, кто первым соберёт три своих знака по горизонтали, вертикали или диагонали. Полное поле без победителя означает ничью.'],
  draughts:['Шашки','Тактика','10–15 мин','Возьмите все шашки соперника или лишите его хода.',
    'Русские шашки. Коралл начинает. На своём телефоне вы играете снизу вверх. На общем экране Коралл идёт вверх, Мята вниз. Простая шашка ходит на одну клетку вперёд по диагонали, а бьёт и вперёд, и назад.',
    'Взятие обязательно. Перепрыгните через соседнюю фигуру соперника на свободную клетку за ней. При нескольких вариантах можно выбрать любой.',
    'Дамка ходит на любое расстояние по свободной диагонали в обе стороны. При взятии перепрыгните одну чужую фигуру и выберите любую свободную клетку за ней до следующей фигуры.',
    'Если можно взять ещё, продолжайте той же фигурой. На последнем ряду шашка сразу становится дамкой и продолжает бой уже как дамка.',
    'Побитые фигуры снимаются только в конце хода. Перепрыгнуть их повторно нельзя. Одну и ту же свободную клетку можно посетить снова.',
    'Коснитесь фигуры в белом кольце и жёлтой точки или перетащите фигуру. Если бить может только одна фигура, она уже выбрана.',
    'Ничья при третьем повторении позиции с той же очередью хода. Если у обоих есть дамки и нет взятий и превращений, при 2–3 фигурах лимит составляет 5 ходов каждого, при 4–5 — 30, при 6–7 — 60.',
    'Если ходят только дамки и нет взятий, при 4–5 фигурах лимит сокращается до 15 ходов каждого, при 6–7 — до 25. Три дамки и более против одной должны выиграть за 15 своих ходов.',
    'Если одинокая дамка удерживает большую диагональ от нижнего левого до верхнего правого угла, а три фигуры соперника вне этой диагонали, сопернику даётся 5 ходов. Обязательное взятие доигрывается.'],
  pairs:['Пары','На память','2–4 мин','Соберите больше пар, чем соперник.',
    'На поле 4×4 каждый рисунок встречается дважды. Откройте одну закрытую карту, затем другую. Если рисунки совпали, карты останутся открытыми и окрасятся в ваш цвет. Вы получите очко и ещё один ход.',
    'Если рисунки разные, запомните их места. Цифры 1 и 2 показывают порядок открытия. Когда карты закроются, ход перейдёт к сопернику.',
    'Партия заканчивается, когда найдены все 8 пар. Если каждый собрал по 4 пары, это ничья.'],
  flip:['Реверси','Тактика','8–12 мин','Завершите партию с большинством фишек.',
    'На поле 8×8 ставьте фишку только туда, где она замкнёт непрерывный ряд чужих фишек между двумя своими. Переворачиваются все такие ряды по горизонтали, вертикали и диагоналям.',
    'У Коралла на фишках ромб, у Мяты — круг. Число со знаком «+» показывает, сколько фишек вы перевернёте. Удерживайте его, чтобы увидеть захват. Для отмены уведите палец за край поля.',
    'Без доступных ходов игрок автоматически пропускает очередь. Если ходов нет у обоих, даже при пустых клетках партия окончена. Побеждает тот, у кого больше фишек. При равенстве — ничья.'],
  boxes:['Точки','Тактика','5–8 мин','Замкните больше квадратов.',
    'Соедините две соседние точки по горизонтали или вертикали. Кто провёл четвёртую сторону квадрата, получает за него очко независимо от цвета остальных сторон.',
    'Если линия закрыла один или два квадрата, ходите ещё раз. Когда все 16 квадратов заняты, побеждает игрок с большим счётом. При равном счёте объявляется ничья.'],
  five:['Пять в ряд','Тактика','4–8 мин','Постройте цепочку из пяти камней.',
    'По очереди ставьте по камню на свободное пересечение поля 9×9. Камни Коралла отмечены ромбом, камни Мяты — кругом.',
    'Передвиньте палец, чтобы навести прицел, и отпустите. Для отмены уведите палец за край поля. Буква и цифра на рамке указывают место последнего хода.',
    'Побеждает непрерывный ряд из пяти или более своих камней по горизонтали, вертикали или диагонали. Полное поле без победителя означает ничью.'],
  nim:['Ним','Быстрые','1–3 мин','Заберите последний кристалл.',
    'В четырёх рядах лежат 1, 3, 5 и 7 кристаллов. За ход заберите любое количество из одного ряда, хотя бы один. Победит тот, кто заберёт последний кристалл.',
    'Нажмите на кристалл, чтобы выбрать его и все справа. При движении пальца вдоль ряда выбор меняется. Счётчик слева показывает остаток. Уточните количество кнопками − и + и нажмите «Забрать».'],
  kalah:['Калах','Тактика','6–10 мин','Соберите больше камней в своей копилке.',
    'У каждого по 6 лунок с 4 камнями. На своём устройстве ваш ряд внизу, на общем экране внизу коралл. Из непустой лунки своего ряда разложите камни по одному против часовой стрелки. Внизу двигайтесь вправо, вверху влево. Чужую копилку пропускайте.',
    'Удержите лунку, чтобы увидеть путь камней. Звезда отмечает дополнительный ход, число с плюсом — размер захвата. Чтобы отменить ход, отведите палец за край лунки до отпускания.',
    'Если последний камень попал в вашу копилку, ходите ещё раз. Если он попал в свою пустую лунку, а напротив есть камни соперника, заберите в копилку и их, и последний камень.',
    'Как только опустел один ряд, партия заканчивается. Владелец второго ряда забирает оставшиеся камни в свою копилку. При 24 камнях у каждого объявляется ничья.']
};
export const ids=Object.keys(games);
export const range=n=>Array.from({length:n},(_,i)=>i);
const fill=(n,k=-1)=>Array(n).fill(k);
const count=(a,p)=>a.filter(v=>v===p).length;
const other=p=>1-p;
function neighbor(i,dx,dy,n) {
  const x=i%n+dx,y=Math.floor(i/n)+dy;
  return x<0 || y<0 || x>=n || y>=n ? -1 : y*n+x;
}
const axes=[[1,0],[0,1],[1,1],[1,-1]];
const dirs=axes.flatMap(([x,y])=>[[x,y],[-x,-y]]);
const cardinal=dirs.slice(0,4);
function winLine(m,i,n,k) {
  // Одним ходом можно одновременно закончить несколько линий.
  // Их единственная общая клетка — та, в которую только что сходили.
  const cells=[i];
  for(const [x,y] of axes){
    const hits=[i];
    for(const dir of [1,-1]){
      let j=i;
      while((j=neighbor(j,x*dir,y*dir,n))>=0 && m.board[j]===m.turn) hits.push(j);
    }
    if(hits.length>=k) cells.push(...hits.slice(1));
  }
  return cells.length>1 ? cells : null;
}
function lineGame(n,k,rows=n){
  return {
    init(m){m.board=fill(n*rows)},
    legal(m){return range(rows===n?n*n:n).filter(i=>m.board[i]<0)},
    act(m,i){
      if(rows!==n) while(m.board[i+n]===-1) i+=n;
      m.board[i]=m.turn;m.last=i;
      m.line=winLine(m,i,n,k);
      if(m.line) m.end(m.turn);
      else if(!m.board.includes(-1)) m.end(null);
    }
  };
}
// Номера клеток 0–80. Стены начинаются со 100, по 64 стыка на направление.
const N=9, GAP=N-1, CELLS=N*N, JOINTS=GAP*GAP;
export const course={size:N,gaps:GAP,joints:JOINTS,wallCode:100};
export function wallEdges(w){
  const k=w%JOINTS,a=N*Math.floor(k/GAP)+k%GAP;
  return w<JOINTS ? [[a,a+N],[a+1,a+N+1]] : [[a,a+1],[a+N,a+N+1]];
}
function openRoad(m,p,blocks){
  const q=[m.pawns[p]],seen=new Set(q);
  for(const i of q){
    if(Math.floor(i/N)===p*GAP) return true;
    for(const [x,y] of cardinal){
      const j=neighbor(i,x,y,N);
      if(j>=0&&!seen.has(j)&&!blocks.has(i*CELLS+j)){seen.add(j);q.push(j)}
    }
  }
  return false;
}
function edgeSet(walls) {
  const s=new Set();
  for(const w of walls) for(const [a,b] of wallEdges(w)){s.add(a*CELLS+b);s.add(b*CELLS+a)}
  return s;
}
export function canWall(m,w) {
  if(m.finished||!Number.isInteger(w)||w<0||w>=2*JOINTS||!m.stock[m.turn]||m.walls.some(f=>f%JOINTS===w%JOINTS))return false;
  const blocks=edgeSet(m.walls);
  for(const [a,b] of wallEdges(w)){
    if(blocks.has(a*CELLS+b))return false;
    blocks.add(a*CELLS+b);blocks.add(b*CELLS+a);
  }
  return openRoad(m,0,blocks)&&openRoad(m,1,blocks);
}
export function steps(m) {
  if(m.finished)return [];
  const p=m.turn,i=m.pawns[p],rival=m.pawns[1-p],blocks=edgeSet(m.walls),out=[];
  const step=(a,x,y)=>{const b=neighbor(a,x,y,N);return b<0||blocks.has(a*CELLS+b)?-1:b};
  for(const [x,y] of cardinal){
    const j=step(i,x,y);
    if(j<0)continue;
    if(j!==rival){out.push(j);continue}
    const k=step(j,x,y);
    if(k>=0)out.push(k);
    else for(const sign of [-1,1]){
      const l=step(j,y*sign,x*sign);
      if(l>=0)out.push(l);
    }
  }
  return out;
}
const run={
  init(m){
    m.pawns=[CELLS-1-GAP/2,GAP/2];m.stock=[10,10];m.walls=[];m.owners=[];
  },
  legal(m){return steps(m).concat(range(2*JOINTS).filter(w=>canWall(m,w)).map(w=>course.wallCode+w))},
  valid(m,i){return i>=course.wallCode?canWall(m,i-course.wallCode):steps(m).includes(i)},
  act(m,i){
    if(i>=course.wallCode){m.walls.push(i-course.wallCode);m.owners.push(m.turn);m.stock[m.turn]--}
    else{
      m.from=m.pawns[m.turn];m.pawns[m.turn]=i;
      if(Math.floor(i/N)===GAP*m.turn)m.end(m.turn);
    }
  }
};
export function flips(m,i,p=m.turn){
  if(m.board[i]!==-1)return [];
  const all=[];
  for(const [x,y] of dirs){
    let j=neighbor(i,x,y,8),row=[];
    while(j>=0&&m.board[j]===1-p){row.push(j);j=neighbor(j,x,y,8)}
    if(j>=0&&m.board[j]===p)all.push(...row);
  }
  return all;
}
const flip={
  init(m){
    m.board=fill(64);m.board[27]=m.board[36]=1;m.board[28]=m.board[35]=0;m.score=[2,2];
  },
  legal(m,p=m.turn){return range(64).filter(i=>flips(m,i,p).length)},
  act(m,i){
    m.changed=flips(m,i,m.turn);
    for(const j of [i,...m.changed])m.board[j]=m.turn;
    m.score=[count(m.board,0),count(m.board,1)];
    if(!this.legal(m,1-m.turn).length){
      if(!this.legal(m).length)m.tally();
      else {m.repeat=true;m.note='Соперник пропускает ход'}
    }
  }
};
export function squareEdges(k){
  const y=k>>2,x=k%4;
  return [k,k+4,20+y*5+x,21+y*5+x];
}
const boxes={
  init(m){m.board=fill(40);m.squares=fill(16)},
  legal(m){return range(40).filter(i=>m.board[i]<0)},
  act(m,i){
    m.board[i]=m.turn;m.changed=[];
    for(const k of range(16)){
      if(m.squares[k]<0 && squareEdges(k).every(e=>m.board[e]>=0)){
        m.squares[k]=m.turn;m.score[m.turn]++;m.changed.push(k);m.repeat=true;
      }
    }
    if(!m.squares.includes(-1))m.tally();
  }
};
const nim={
  init(m){m.board=[1,3,5,7]},
  legal(m){return m.board.flatMap((n,r)=>range(n).map(k=>r*8+k))},
  act(m,i){
    m.changed=range(m.board[i>>3]-i%8).map(x=>i+x);
    m.board[i>>3]=i%8;if(!m.board.some(Boolean))m.end(m.turn)
  }
};
const kalah={
  init(m){m.board=fill(14,4);m.board[6]=m.board[13]=0},
  legal(m,p=m.turn){return range(6).map(i=>i+p*7).filter(i=>m.board[i]>0)},
  act(m,i){
    const b=m.board,p=m.turn,store=p*7+6;
    let n=b[i],gain=0;b[i]=0;
    while(n){i=(i+1)%14;if(i===13-7*p)continue;b[i]++;m.changed.push(i);n--}
    m.last=i;
    if(i===store)m.repeat=true;
    else if(i>=p*7&&i<store&&b[i]===1&&b[12-i]){
      gain=b[12-i]+1;b[store]+=gain;b[i]=b[12-i]=0;m.note='Захват +'+gain;
    }
    const done=!this.legal(m,0).length||!this.legal(m,1).length;
    if(done)for(const who of [0,1]) for(const j of this.legal(m,who)){b[who*7+6]+=b[j];b[j]=0}
    m.score=[b[6],b[13]];if(done)m.tally();
    return gain;
  }
};
// Просмотр хода на копии лунок использует те же правила, что и сама партия.
export function sowPreview(m,i,details=false){
  const preview={board:m.board.slice(),turn:m.turn,changed:[],tally(){this.finished=true}};
  const gain=kalah.act(preview,i);
  const result={last:preview.last,extra:!!preview.repeat&&!preview.finished};
  return details?{...result,gain,path:preview.changed,finished:!!preview.finished,score:preview.score}:result;
}
const pairs={
  init(m){
    m.board=fill(16);m.deck=range(16).map(i=>i%8);m.reveal=[];
    let seed=((m.seed+1)*73129+(m.round+1)*104729)>>>0;
    for(let i=15;i>0;i--){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const j=Math.floor(seed/4294967296*(i+1));
      [m.deck[i],m.deck[j]]=[m.deck[j],m.deck[i]];
    }
  },
  legal(m){
    const cards=range(16).filter(i=>m.board[i]<0);
    return cards.flatMap(i=>cards.filter(j=>i!==j).map(j=>i*16+j));
  },
  act(m,v){
    const a=v>>4,b=v%16;
    m.reveal=[a,b];
    if(m.deck[a]===m.deck[b]){
      m.board[a]=m.board[b]=m.turn;m.score[m.turn]++;m.repeat=true;
      if(!m.board.includes(-1))m.tally();
    }
  }
};
// Русские шашки. Луч заканчивается у второй фигуры, своей или уже побитой.
const diagonals=dirs.slice(4);
export function draughtMoves(m,side,locked=-1){
  const simple=[],jumps=[],b=m.board;
  for(let i=locked<0?0:locked;i<(locked<0?64:locked+1);i++){
    if(b[i]<0||b[i]%2!==side)continue;
    const king=b[i]>=2;
    for(const [x,y] of diagonals){
      let j=neighbor(i,x,y,8);
      while(j>=0&&b[j]===-1){
        if(locked<0&&!jumps.length&&(king||y===(side?1:-1)))simple.push(i*64+j);
        if(!king)break;
        j=neighbor(j,x,y,8);
      }
      if(j<0||b[j]<0||b[j]%2===side||m.captured?.includes(j))continue;
      for(let k=neighbor(j,x,y,8);k>=0&&b[k]===-1;k=neighbor(k,x,y,8)){
        jumps.push(i*64+k);
        if(!king)break;
      }
    }
  }
  return jumps.length||locked>=0?jumps:simple;
}
export function draughtVictim(board,from,to){
  const dx=to%8-from%8,dy=(to>>3)-(from>>3);
  if(!dx||Math.abs(dx)!==Math.abs(dy))return -1;
  const step=Math.sign(dy)*8+Math.sign(dx);
  for(let i=from+step;i!==to;i+=step)if(board[i]>=0)return i;
  return -1;
}
// Один участок хода. Бот использует тот же переход, что и игроки.
export function draughtStep(m,v){
  const a=v>>6,b=v%64,raw=m.board[a],side=m.turn;
  m.victim=draughtVictim(m.board,a,b);
  m.taken=m.victim<0?-1:m.board[m.victim];
  m.crowned=raw<2&&(b>>3)===side*7;
  m.from=a;m.last=b;m.board[a]=-1;m.board[b]=m.crowned?raw+2:raw;
  m.quiet=m.victim>=0||raw<2?0:m.quiet+1;
  m.lock=-1;
  if(m.victim>=0){
    m.captured.push(m.victim);
    const next=draughtMoves(m,side,b);
    if(next.length){m.lock=b;return next}
    for(const i of m.captured)m.board[i]=-1;
    m.captured=[];
  }
  return [];
}
// Считаем только законченные ходы. Каждый прыжок серии передаётся отдельно.
export function draughtDraw(m,side){
  const b=m.board,n=m.score[0]+m.score[1];
  // Пункты 6.1.8.6 и 6.1.8.8. Ход простой шашки обнуляет тихую
  // серию дамок, но не меняет соотношения сил до превращения.
  if(n<=7){
    const quiet=n<=3?Infinity:n<=5?15:25;
    if(m.quiet>=quiet*2)return 'По '+quiet+' ходов дамками без взятия';
    const both=b.includes(2)&&b.includes(3);
    m.stable=both&&m.taken<0&&!m.crowned?m.stable+1:0;
    const limit=n<=3?5:n<=5?30:60;
    if(m.stable>=limit*2)return 'По '+limit+' ходов без изменения сил';
  }
  if(!m.score.includes(1))return '';
  // Большая дорога проходит от a1 до h8. Ходы отсчитываем с того
  // момента, когда одинокая дамка заняла её против трёх фигур.
  const strong=m.score[0]>m.score[1]?0:1,weak=1-strong;
  const lone=b.indexOf(weak+2);
  const road=n===4&&lone>=0&&lone%7===0&&!b.some((v,i)=>i%7===0&&v>=0&&v%2===strong);
  if(!road||m.taken>=0||m.crowned&&side===weak||side===strong&&m.from%7===0)m.road=0;
  else if(side===strong&&++m.road>=5){
    // У одинокой дамки может быть выигрышное взятие всех трёх фигур.
    // После обязательного боя состав сил изменится и отсчёт прервётся.
    const v=draughtMoves(m,weak)[0];
    if(v!==undefined&&draughtVictim(b,v>>6,v%64)<0)return 'Дамка удержала большую дорогу';
  }
  const dominant=m.score[weak]===1&&lone>=0&&b.filter(v=>v===strong+2).length>=3;
  if(!dominant)m.bearing=null;
  else if(m.bearing===null||m.taken>=0)m.bearing=0;
  else if(side===strong&&++m.bearing>=15)return 'Дамку не взяли за 15 ходов';
  return '';
}
const draughts={
  init(m){
    m.board=range(64).map(i=>((i%8+Math.floor(i/8))%2?(i<24?1:i>=40?0:-1):-1));
    m.lock=-1;m.score=[12,12];m.quiet=0;m.taken=m.victim=-1;m.crowned=false;m.captured=[];
    m.road=m.stable=0;m.bearing=null;m.drawReason='';
  },
  legal(m){return draughtMoves(m,m.turn,m.lock)},
  act(m,v){
    const side=m.turn,more=draughtStep(m,v);
    if(m.taken>=0)m.score[1-side]--;
    if(more.length){
      m.repeat=true;
      m.note=m.crowned?'Бейте дальше дамкой':m.board[m.last]>=2?'Бейте той же дамкой':'Бейте той же шашкой';
      return;
    }
    if(!draughtMoves(m,1-side).length)m.end(side);
    else if((m.drawReason=draughtDraw(m,side)))m.end(null);
  },
  key(m){return m.board.join('')+'/'+m.turn+'/'+m.lock+'/'+m.captured.join(',')}
};
const rules={run,four:lineGame(7,4,6),xo:lineGame(3,3),five:lineGame(9,5),flip,boxes,nim,pairs,draughts,kalah};
export function register(id,info,rule){
  if(ids.includes(id))throw Error('Повтор идентификатора игры');
  games[id]=info;rules[id]=rule;ids.push(id);
}
export class Match{
  constructor(id='xo',seed=1) {
    if(!ids.includes(id))throw Error('Неизвестная игра');
    this.id=id;this.seed=seed;this.round=0;this.wins=[0,0];this.reset();
  }
  get x(){return this.round%2}
  get next(){return this.turn^this.x}
  reset(){
    this.turn=0;this.seq=0;this.score=[0,0];this.votes=[false,false];this.note='';
    this.from=-1;this.last=-1;this.finished=false;this.line=null;this.winner=null;this.board=[];
    this.changed=[];this.repeat=false;this.seen=new Map();this.history='';
    const r=rules[this.id];r.init(this);if(r.key)this.seen.set(r.key(this),1);
  }
  end(p){this.finished=true;this.winner=p===null?null:p^this.x;if(p!==null)this.wins[this.winner]++}
  tally(){const [a,b]=this.score;this.end(a===b?null:a>b?0:1)}
  legal(){return this.finished?[]:rules[this.id].legal(this)}
  apply(msg,player){
    if(!msg||msg.round!==this.round||(player!==0&&player!==1))return false;
    if(msg.type==='again'&&this.finished&&!this.votes[player]){
      this.votes[player]=true;
      if(this.votes.every(Boolean)){this.round++;this.reset()}
      return true;
    }
    const i=msg.cell,r=rules[this.id];
    if(msg.type!=='move'||this.finished||msg.seq!==this.seq||player!==this.next||
      !Number.isInteger(i)||i<0||i>4095||!(r.valid?r.valid(this,i):this.legal().includes(i)))return false;
    this.from=-1;this.last=i;this.repeat=false;this.note='';this.changed=[];
    this.seq++;this.history+=i.toString(36)+'.';
    r.act(this,i);
    if(!this.repeat)this.turn^=1;
    if(!this.finished&&r.key){
      const key=r.key(this),n=(this.seen.get(key)||0)+1;this.seen.set(key,n);
      if(n===3)this.end(null);
    }
    return true;
  }
}

