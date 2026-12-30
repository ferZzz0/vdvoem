// Вход в игру и реванш восстанавливаются исключительно по журналу ходов.
// Выбор фигуры и примерка хода остаются на устройстве до последнего касания.
export const info={
  amazons:['Амазонки','Тактика','5–9 мин','Заприте обеих амазонок соперника.',
    'У каждого две амазонки. Выберите свою и пройдите на любое расстояние по прямой или диагонали. Из новой точки выпустите стрелу по тем же правилам. Можно попасть и в клетку, которую вы только что покинули.',
    'Стрела навсегда закрывает клетку. Ни фигуры, ни стрелы не проходят сквозь препятствия. Коснитесь выбранной фигуры ещё раз, чтобы изменить решение. Счётчик показывает число возможных перемещений. Кто остался без ходов, проиграл.'],
  fox:['Лиса и гуси','Тактика','5–10 мин','Поймайте девять гусей или окружите лису.',
    'Коралл играет за лису и начинает. Мята управляет стаей из 13 гусей. Все ходят по линии на соседнюю свободную точку в любом направлении. Гуся перед ходом нужно выбрать.',
    'Лиса обязана перепрыгнуть через гуся на свободную точку по прямой, если может. Гусь покидает поле. Продолжайте прыгать, пока есть такая возможность.',
    'Лиса выигрывает, когда остаются четыре гуся. Гуси побеждают, если лиса не может ни шагнуть, ни прыгнуть. При третьем появлении одной и той же позиции с той же очередью хода объявляется ничья.'],
  misere:['Крестики наоборот','Быстрые','1–2 мин','Избегайте трёх своих знаков в ряд.',
    'Коралл ставит крестики и ходит первым. Мята ставит нолики. По очереди выбирайте пустые клетки на поле 4×4.',
    'Кто поставит хотя бы три своих знака подряд по горизонтали, вертикали или диагонали, тот проиграет. Если поле заполнено и троек нет, объявляется ничья.'],
  stairs:['Ступени','Тактика','6–12 мин','Первым поднимитесь на третий этаж.',
    'Выберите одного из своих двух строителей. Шагните на соседнюю свободную клетку, можно по диагонали. За шаг можно подняться на один этаж, остаться на той же высоте или спуститься на любую глубину.',
    'Затем добавьте этаж в любой свободной клетке рядом с этим строителем. Можно строить и там, откуда ушли. Четвёртая постройка ставит синий купол и навсегда закрывает клетку. До постройки повторное касание строителя отменяет шаг.',
    'Шаг на третий этаж сразу приносит победу. Если у соперника нет доступного шага, вы тоже выигрываете. Счётчик показывает, на каком этаже стоит тот из ваших строителей, кто поднялся выше.']
};
export const statNames={amazons:'Ходов',stairs:'Этаж'};
const cells=n=>Array.from({length:n},(_,i)=>i);
const empty=n=>Array(n*n).fill(-1);
const axes=[[1,0],[0,1],[1,1],[1,-1]];
const dirs=axes.flatMap(([dx,dy])=>[[dx,dy],[-dx,-dy]]);
const row=(i,n)=>Math.floor(i/n);
function next(i,n,dx,dy){
  const x=i%n+dx,y=row(i,n)+dy;
  return x>=0&&x<n&&y>=0&&y<n?x+y*n:-1;
}
const near=cells(25).map(i=>dirs.map(d=>next(i,5,...d)).filter(j=>j>=0));
const find=(b,p)=>b.flatMap((v,i)=>v===p?[i]:[]);

// В обеих играх один сетевой ход включает два действия. Индекс фигуры
// в порядке чтения поля, цель, клетка выстрела/постройки дают максимум 2591.
function decode(m,code,own){
  if(m.id==='fox')return [code>>6,code%64];
  if(m.id==='misere')return [null,code];
  const size=m.board.length;
  return [own[Math.floor(code/(size*size))],Math.floor(code/size)%size,code%size];
}
function rays(board,from,vacated=-1){
  const open=[];
  for(const [x,y] of dirs){
    let j=next(from,6,x,y);
    while(j!==-1&&(j===vacated||board[j]===-1)){
      open.push(j);
      j=next(j,6,x,y);
    }
  }
  return open;
}
function mobility(m){
  m.score=[0,1].map(p=>find(m.board,p).reduce((s,i)=>s+rays(m.board,i).length,0));
}
const amazons={
  init(m){
    m.board=empty(6);
    m.board[1]=m.board[4]=1;
    m.board[31]=m.board[34]=0;
    mobility(m);
  },
  legal(m){
    const b=m.board;
    return find(b,m.turn).flatMap((a,k)=>rays(b,a).flatMap(j=>
      rays(b,j,a).map(t=>(k*36+j)*36+t)));
  },
  act(m,code){
    const b=m.board,p=m.turn;
    const [a,j,t]=decode(m,code,find(b,p));
    b[a]=-1;b[j]=p;b[t]=2;
    m.from=a;m.last=j;m.changed=[t];
    mobility(m);
    if(!m.score[1-p])m.end(p);
  }
};

const stairs={
  init(m){
    m.board=empty(5);m.heights=Array(25).fill(0);
    m.board[6]=m.board[8]=1;
    m.board[16]=m.board[18]=0;
  },
  legal(m,p=m.turn){
    const b=m.board,h=m.heights,moves=[];
    find(b,p).forEach((a,k)=>{
      for(const j of near[a]){
        if(b[j]!==-1||h[j]===4||h[j]>h[a]+1)continue;
        const base=(k*25+j)*25;
        // Совпадение цели и постройки обозначает шаг к победе без строительства.
        if(h[j]===3)moves.push(base+j);
        else for(const t of near[j])if((b[t]===-1||t===a)&&h[t]<4)moves.push(base+t);
      }
    });
    return moves;
  },
  act(m,code){
    const b=m.board,h=m.heights,p=m.turn;
    const [a,j,t]=decode(m,code,find(b,p));
    b[a]=-1;b[j]=p;
    m.from=a;m.last=j;
    m.score[p]=Math.max(...find(b,p).map(i=>h[i]));
    if(j===t){m.end(p);return}
    h[t]++;m.changed=[t];
    if(!this.legal(m,1-p).length)m.end(p);
  }
};

// Диагонали идут только между чётными узлами. Этой же сетью рисуем поле.
const nodes=cells(49).filter(i=>Math.abs(i%7-3)<=1||Math.abs(row(i,7)-3)<=1);
const trails=Array.from({length:49},()=>[]);
for(const i of nodes)for(const [x,y] of dirs){
  if(x*y&&i%2)continue;
  const j=next(i,7,x,y);
  if(!nodes.includes(j))continue;
  const k=next(j,7,x,y);
  trails[i].push([j,nodes.includes(k)?k:-1]);
}
function foxMoves(b,p,jumpOnly=false){
  const plain=[],jumps=[];
  for(const i of find(b,p))for(const [j,k] of trails[i]){
    if(b[j]===-1)plain.push(i*64+j);
    else if(!p&&b[j]===1&&b[k]===-1)jumps.push(i*64+k);
  }
  return jumps.length||jumpOnly?jumps:plain;
}
const fox={
  init(m){
    m.board=Array(49).fill(-2);
    for(const i of nodes)m.board[i]=i>27?1:-1;
    m.board[24]=0;
    m.geese=13;
  },
  key:m=>m.turn+'/'+nodes.map(i=>m.board[i]+1).join(''),
  legal:m=>foxMoves(m.board,m.turn),
  act(m,code){
    const b=m.board,p=m.turn,[a,j]=decode(m,code);
    b[a]=-1;b[j]=p;
    m.from=a;m.last=j;
    if(!p&&jumped(a,j)){
      const caught=(a+j)/2;
      b[caught]=-1;m.changed=[caught];m.geese--;
      if(m.geese===4){m.end(0);return}
      if(foxMoves(b,0,true).length){m.repeat=true;return}
    }
    if(!foxMoves(b,1-p).length)m.end(p);
  }
};

const misere={
  init(m){m.board=empty(4)},
  legal:m=>find(m.board,-1),
  act(m,i){
    const b=m.board,p=m.turn,bad=new Set();
    b[i]=p;
    for(const [x,y] of axes){
      const line=[i];
      for(const s of [-1,1]){
        let j=i;
        while((j=next(j,4,s*x,s*y))>=0&&b[j]===p)line.push(j);
      }
      if(line.length>=3)for(const j of line)bad.add(j);
    }
    if(bad.size){m.line=[...bad];m.end(1-p)}
    else if(!b.includes(-1))m.end(null);
  }
};
export const rules={amazons,fox,misere,stairs};
const jumped=(a,j)=>Math.max(Math.abs(a%7-j%7),Math.abs(row(a,7)-row(j,7)))===2;

const ink='#162653',milk='#fffef5',gold='#ffda5b',teams=['#ff7359','#49ddbc'];
const path=(d,c='none',s=ink,w=3)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>';
const dot=(x,y,r,c,s=ink,w=3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>';
const put=(x,y,obj,size=1,angle=0)=>'<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+size+')">'+obj+'</g>';
const star=path('M0-12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12',gold,ink,2);
const eyes=dot(-7,1,2.4,ink,'none')+dot(7,1,2.4,ink,'none');
const shine=path('M-14-10Q-12-15-6-16','none','#fffc',3);
const foxHead=path('M-21 1L-24-25-10-15Q0-19 10-15L24-25 21 1 27 9Q13 23 0 24Q-13 23-27 9Z',teams[0])+
  path('M-23 9Q-11 0 0 14Q11 0 23 9Q0 34-23 9',milk,'none')+
  path('M-19-15L-12-10-18-6ZM19-15L12-10 18-6Z','#a5382c','none')+put(0,0,eyes,1.35)+path('M-4 12Q0 10 4 12L0 16Z',ink);
const goose=dot(0,1,25,teams[1])+path('M-2 22Q-21 24-19 5L-9 10V-6Q-8-22 6-20Q19-18 17-5L12 2V11Q11 21-2 22',milk)+
  path('M11-7L24-2 12 1Q7-2 11-7',gold,ink,2)+dot(5,-9,2,ink,'none')+path('M-11 10Q-7 16 0 12','none','#7495ba',2);
const arrow=path('M-20 21L15-14','none',ink,5)+path('M-20 21L15-14','none',gold,2)+path('M7-5V-16L20-28V-18L29-17 16-5Z',teams[0],ink,2.5)+path('M-26 26L-19 7-14 15-6 19Z',milk);
const emblem=c=>c===teams[0]?path('M0-5L5 0 0 5-5 0Z',milk,ink,1.8):dot(0,0,4,milk,ink,1.8);
const queen=c=>path('M-16-9Q-24-28 1-27Q23-27 27-9Q12-16 7-5Z',c)+
  path('M-18 12Q-26-16-1-17Q19-16 19 3L15 15 22 21Q8 30-22 23Z',c)+
  path('M-24-6L-14-2-11-12 0-4 10-12 14-1 23-6 18 5H-19Z',gold,ink,2.5)+
  path('M-14 6H14Q13 21 0 21Q-13 20-14 6',ink)+put(0,10,dot(-6,1,2,milk,'none')+dot(6,1,2,milk,'none'))+
  path('M-13-19Q-8-24 0-23','none','#fffc',3)+emblem(c);
const builder=c=>path('M-17 24Q-17 6 0 6Q17 6 17 24Q0 29-17 24Z',c)+dot(0,1,17,milk)+put(0,4,eyes)+
  path('M-19-5Q-16-25 0-23Q17-24 19-5Q29-1 18 1H-18Q-28-1-19-5',c)+
  path('M-5-10L-6-23Q0-28 6-23L5-10',c)+path('M-11-15L-13-11','none',milk,3)+put(0,-7,emblem(c));
const marks=[
  path('M-14-14L14 14M-14 14L14-14','none',ink,18)+path('M-14-14L14 14M-14 14L14-14','none',teams[0],11)+path('M-15-16L-9-10','none','#fffa',3),
  dot(0,0,17,'none',ink,17)+dot(0,0,17,'none',teams[1],10)+shine
];
const tower=h=>cells(Math.min(h,3)).map(k=>put(0,14-k*11,
  path('M-24-10H24V8L17 12H-17L-24 8Z',['#b3d5ff','#b3f4ed','#ffda5b'][k],ink,2)+
  path('M-24-10L-17-15H17L24-10 18-4H-18Z',milk,ink,2)+path('M-17-3V8M17-3V8','none','#1a42855e',2),1-k*.09)).join('')+
  (h===4?path('M-18-11Q-16-31 0-30Q17-31 18-11Q0-3-18-11Z','#5674ee')+shine:'');
export const colors={amazons:'#d0baff',fox:'#bcf0b1',misere:'#ffbfa2',stairs:'#a5e5ff'};
export const covers={
  amazons:put(87,78,queen(teams[0]),2.1,-11)+put(170,74,path('M-12-42L-31 0-12 42')+path('M-12-42Q34 0-12 42','none',ink,10)+path('M-12-42Q34 0-12 42','none',gold,4)+put(1,0,arrow,1,-135),1.25,-15)+put(46,27,star,.8)+put(139,121,star),
  fox:put(85,77,foxHead,2.06,-14)+put(167,89,goose,1.61,12)+put(152,29,star)+put(42,121,star,.72)+put(204,49,star,.7),
  misere:put(120,76,put(-64,0,marks[0],1.15)+put(0,0,marks[0],1.15)+put(64,0,marks[0],1.15),1,-12)+put(120,76,dot(0,0,42,'none',ink,14)+path('M-30 30L30-30','none',ink,14)+dot(0,0,42,'none',gold,8)+path('M-30 30L30-30','none',gold,8))+put(54,41,star)+put(185,112,star),
  stairs:put(61,101,tower(1),1.32)+put(121,101,tower(2),1.32)+put(181,101,tower(3),1.32)+put(61,68,builder(teams[1]),1.25,-8)+put(180,41,builder(teams[0]),1.15,10)+put(118,30,star)+put(29,31,star,.7)
};

// Дорожки поля для гусей проходят точно через центры кнопок.
function meadow(){
  const xy=i=>[i%7*64+32,row(i,7)*64+32];
  const links=nodes.flatMap(i=>trails[i].filter(([j])=>i<j).map(([j])=>'M'+xy(i)+'L'+xy(j))).join('');
  const sprig=path('M0 10Q-34 7-30-13Q-7-15 0 10Q4-17 27-22Q34 5 0 10','#65ba78','#397058',2)+
    cells(5).map(k=>put(0,-8,dot(0,-9,7,milk,'none'),1,k*72)).join('')+dot(0,-8,6,gold,'none');
  return '<svg class="tk-field" viewBox="0 0 448 448" aria-hidden="true">'+
    [[62,71,-20],[382,65,21],[59,394,13],[389,391,-18]].map(([x,y,a])=>put(x,y,sprig,1.3,a)).join('')+
    path('M130 32Q130 8 155 8H293Q318 8 318 32V130H416Q440 130 440 155V293Q440 318 416 318H318V416Q318 440 293 440H155Q130 440 130 416V318H32Q8 318 8 293V155Q8 130 32 130H130Z','#fcf1c7','#537951',3)+
    path(links,'none','#a38b67',3)+nodes.map(i=>dot(...xy(i),7,milk,'#695f55',3)).join('')+'</svg>';
}
const field=meadow();
const svg=(body,cl='tk-icon')=>'<svg aria-hidden="true" class="'+cl+'" viewBox="-32 -32 64 64">'+body+'</svg>';
const barrier=path('M-25 17L-23 3-10-10 6-14 19-4 26 15 13 23H-14Z','#7e8abc')+
  path('M-17 1L-7-6 7-9 5-2Z','#c7d7fa','none')+put(4,-5,arrow,.76);
const tokens={fox:[foxHead,goose],misere:marks,amazons:[...teams.map(queen),barrier],stairs:teams.map(builder)};
const names={fox:['лиса','гусь'],misere:['крестик','нолик'],amazons:['коралловая амазонка','мятная амазонка','преграда'],stairs:['коралловый строитель','мятный строитель']};
const icons={
  step:dot(0,0,9,gold,ink,3),
  jump:dot(0,0,17,teams[0])+path('M-7 3L0-5 7 3','none',ink,4),
  aim:dot(0,0,15,milk)+dot(0,0,9,teams[0],'none')+path('M0-20V-11M0 11V20M-20 0H-11M11 0H20'),
  build:dot(0,0,13,gold)+path('M0-7V7M-7 0H7','none',ink,4),
  win:put(0,0,star,1.45)
};
function tip(m,origin,to,jump){
  if(m.finished){
    if(m.id==='misere')return m.line?'Линия из '+(m.board[m.last]?'ноликов':'крестиков'):'Поле заполнено без троек';
    if(m.id==='fox')return m.winner===null?'Третий повтор позиции':m.geese===4?'Лиса поймала девять гусей':m.board[m.last]?'Лиса окружена':'У гусей нет хода';
    if(m.id==='stairs')return m.heights[m.last]===3?'На третьем этаже!':'Строители заперты';
    return 'Обе амазонки заперты';
  }
  if(m.id==='misere')return (m.turn?'Ставьте ○':'Ставьте ×')+' · Избегайте троек';
  if(m.id==='fox')return 'Гусей '+m.geese+' · '+(m.turn?origin===null?'Выберите гуся':'Шагните по линии':m.repeat?'Прыгайте ещё':jump?'Перепрыгните гуся':'Сделайте шаг лисой');
  if(origin===null)return m.id==='stairs'?'Выберите строителя':'Выберите амазонку';
  if(to===null)return m.id==='stairs'?'Шагните на соседнюю клетку':'Выберите клетку для хода';
  return m.id==='stairs'?'Выберите место постройки':'Выберите цель для стрелы';
}
export function render({ctx,m,table,aid,hint,wait,lock,play,redraw,fresh}){
  const {id,turn:p,board:b}=m;
  const n=Math.sqrt(b.length),key=[id,m.round,m.seq].join('/');
  if(ctx.tkKey!==key){ctx.tkKey=key;ctx.tkChoice=[null,null]}
  const own=find(b,p),foxTurn=id==='fox'&&!p,blocked=lock||m.finished||wait||ctx.stale;
  const [a,to]=blocked?[null,null]:foxTurn?[own[0],null]:ctx.tkChoice;
  const moves=blocked?[]:m.legal().map(code=>[...decode(m,code,own),code]);
  const options=moves.filter(v=>v[0]===a&&(to===null||v[1]===to));
  const jump=foxTurn&&options.length&&jumped(a,options[0][1]);
  const choices=new Map();
  const choose=(from,dest=null)=>{ctx.tkChoice=[from,dest];redraw()};
  if(!foxTurn&&id!=='misere'&&to===null){
    for(const [from] of moves)choices.set(from,()=>choose(a===from?null:from));
  }
  if(to!==null)choices.set(to,()=>choose(a));
  const targets=new Set();
  for(const move of options){
    const j=move[1],t=move.length===4?move[2]:null,code=move.at(-1);
    const target=to===null?j:t;
    targets.add(target);
    if(t===null||t===j||to!==null)choices.set(target,()=>play(code));
    else choices.set(j,()=>choose(a,j));
  }
  table.className='table tk tk-'+id+(fresh?' tk-fresh':'');
  const buttons=b.map((value,i)=>{
    if(value===-2)return '<span aria-hidden="true"></span>';
    const who=to===null?value:i===a?-1:i===to?p:value;
    const selected=i===(to??a),target=targets.has(i),can=choices.has(i);
    const h=m.heights?.[i]||0;
    const action=to!==null?id==='stairs'?'build':'aim':jump?'jump':h===3?'win':'step';
    const last=to===null&&i===m.last;
    const change=to===null&&m.changed.includes(i);
    let body='',label='Ряд '+(row(i,n)+1)+', клетка '+(i%n+1);
    const cl=['tk-cell'];
    if((i%n+row(i,n))%2)cl.push('tk-alt');
    if(h){
      body+=svg(tower(h),'tk-block');
      label+=h===4?', купол':', этаж '+h;
    }
    if(who>=0){
      let icon=tokens[id][who];
      if(h)icon=put(-5,-9,icon,.79);
      body+=svg(icon);
      label+=', '+names[id][who];
    }
    if(h&&h<4)body+='<b class="tk-height">'+h+'</b>';
    if(selected){
      cl.push('tk-picked');
      if(!foxTurn)label+=', отменить выбор';
    }else if(target&&id!=='misere'){
      const marker=icons[action];
      body+=svg(h?put(-6,-4,marker,.9):marker,'tk-marker');
      label+=', '+({step:'шаг',jump:'прыжок',aim:'выстрел',build:h===3?'поставить купол':'построить этаж',win:'победный шаг'})[action];
      cl.push('tk-target');
    }else if(can&&who>=0)cl.push('tk-source');
    if(last||change)cl.push('tk-last');
    if(last)cl.push('tk-moved');
    if(change)cl.push('tk-changed');
    if(i===(to===null?m.from:a))cl.push('tk-origin');
    if(m.line?.includes(i))cl.push('tk-loss');
    if(m.finished&&id==='stairs'&&last&&h===3)cl.push('tk-picked');
    const shift=last&&m.from>=0?' style="--dx:'+((m.from%n-i%n)*100)+'%;--dy:'+((row(m.from,n)-row(i,n))*100)+'%"':'';
    return '<button type="button" class="'+cl.join(' ')+'" data-play="'+i+'" aria-label="'+label+'"'+shift+(can?'':' disabled')+'>'+body+'</button>';
  }).join('');
  table.innerHTML='<div class="tk-grid" style="--tk-n:'+n+'">'+(id==='fox'?field:'')+buttons+'</div>';
  aid.innerHTML='';
  hint.textContent=!m.finished&&ctx.stale?'Восстанавливаем связь…':!m.finished&&wait?'Ход соперника':tip(m,a,to,jump);
  table.onclick=e=>{
    const btn=e.target.closest('button[data-play]');
    if(!btn||btn.disabled||blocked||ctx.closed||ctx.stale||key!==[m.id,m.round,m.seq].join('/'))return;
    choices.get(Number(btn.dataset.play))?.();
  };
}
