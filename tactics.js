// Вход в игру и реванш восстанавливаются исключительно по журналу ходов.
// Выбор фигуры и примерка хода остаются на устройстве до последнего касания.
export const info={
  amazons:['Амазонки','Тактика','5–9 мин','Заприте обеих амазонок соперника.',
    'На поле 6×6 у каждого по две амазонки. На своём телефоне вы начинаете снизу, на общем экране снизу играет Коралл. Перетащите фигуру или коснитесь её и выберите клетку. Ходите по прямой или диагонали на любое расстояние. Перепрыгивать через фигуры и преграды нельзя.',
    'Ромбы отмечают возможные шаги. После шага обязательно выпустите стрелу в один из прицелов. Стрела летит по тем же правилам. Можно выстрелить в освободившуюся клетку или через неё. В месте попадания навсегда остаётся камень.',
    'До выстрела нажмите «Назад», чтобы изменить шаг. Счётчик показывает число доступных перемещений обеих фигур. Если в начале хода вам некуда идти, побеждает соперник.'],
  fox:['Лиса и гуси','Тактика','5–10 мин','Поймайте девять гусей или окружите лису.',
    'В этой версии на поле 13 гусей и лиса. Коралл играет за лису и начинает из центра. Мята управляет гусями. Все ходят по линии на соседнюю свободную точку в любом направлении. Гуси не прыгают.',
    'Лиса обязана перепрыгнуть через гуся на свободную точку по прямой, если может. Коснитесь стрелки или перетащите лису на неё. Продолжайте прыгать, пока есть такая возможность. Счётчик с пером показывает, сколько гусей поймано.',
    'Лиса выигрывает, когда остаются четыре гуся. Гуси побеждают, если лиса не может ни шагнуть, ни прыгнуть. При третьем появлении одной и той же позиции с той же очередью хода объявляется ничья.'],
  misere:['Крестики наоборот','Быстрые','1–2 мин','Избегайте трёх своих знаков в ряд.',
    'Коралл ставит крестики и ходит первым. Мята ставит нолики. По очереди выбирайте пустые клетки на поле 4×4. До отпускания пальца можно сдвинуть знак на другую пустую клетку.',
    'Кто поставит хотя бы три своих знака подряд по горизонтали, вертикали или диагонали, тот проиграет. Если поле заполнено и троек нет, объявляется ничья.'],
  stairs:['Ступени','Тактика','6–12 мин','Первым поднимитесь на третий этаж.',
    'На поле 5×5 у каждого по два строителя. На своём телефоне вы начинаете снизу, на общем экране снизу играет Коралл. Перетащите строителя или выберите его и коснитесь соседней свободной клетки. За шаг можно подняться на один этаж, остаться на той же высоте или спуститься на любое число этажей.',
    'Теперь добавьте этаж рядом с тем же строителем. Можно строить и там, откуда ушли. Шагать и строить разрешено по диагонали. Над третьим этажом ставится синий купол, который навсегда закрывает клетку. До постройки повторное касание строителя отменяет шаг.',
    'Стрелка отмечает подъём, звезда — победный шаг на третий этаж. Если у соперника нет доступного шага, вы тоже выигрываете. Число рядом с именем показывает высоту того из ваших строителей, кто стоит выше.']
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
const reflection=path('M-16-7Q-12-17-2-18','none','#fff9',2.2)+dot(3,-18,1.2,milk,'none');
const eyes=dot(-7,1,2.4,ink,'none')+dot(7,1,2.4,ink,'none');
const shine=path('M-14-10Q-12-15-6-16','none','#fffc',3);
const foxHead=path('M-21 1L-24-25-10-15Q0-19 10-15L24-25 21 1 27 9Q13 23 0 24Q-13 23-27 9Z','#ff8146')+
  path('M-20 1L-22-21-10-13Q0-16 10-13L21-21 17-11Q0-15-20 1','#ffb96a','none')+
  path('M-23 9Q-11 0 0 14Q11 0 23 9Q0 34-23 9',milk,'none')+
  path('M-19-15L-12-10-18-6ZM19-15L12-10 18-6Z','#a5382c','none')+put(0,0,eyes,1.35)+path('M-4 12Q0 10 4 12L0 16Z',ink)+
  path('M-6-10L-2-5 0-10 2-5 6-10','none','#ffb77a',2.5)+
  path('M-17 10L-12 9M12 9L17 10','none','#ffb294',3)+path('M-5 18Q0 21 5 18','none',ink,1.6)+
  path('M-16-3L-10-5M10-5L16-3','none','#913522',1.8)+
  [-1,1].map(s=>dot(s*10,13,1,'#9b4d2a','none')+dot(s*7,15,.9,'#9b4d2a','none')).join('');
const goose=dot(0,1,25,teams[1])+put(0,-1,reflection,1.07)+path('M-2 22Q-21 24-19 5L-9 10V-6Q-8-22 6-20Q19-18 17-5L12 2V11Q11 21-2 22',milk)+
  path('M-14 15Q-2 24 10 8V13Q4 27-14 15','#c1dcf0','none')+
  path('M11-7L24-2 12 1Q7-2 11-7',gold,ink,2)+dot(5,-9,2,ink,'none')+path('M-11 10Q-7 16 0 12','none','#7495ba',2)+
  path('M-9-1Q1 2 13-1V5Q1 8-9 5Z',teams[1],ink,1.8)+path('M-14-16L-18-11','none','#fff9',3)+dot(1,-5,2,'#ffb3a1','none');
const arrow=path('M-20 21L15-14','none',ink,5)+path('M-20 21L15-14','none',gold,2)+path('M7-5V-16L20-28V-18L29-17 16-5Z',teams[0],ink,2.5)+path('M-26 26L-19 7-14 15-6 19Z',milk);
const gooseAt=slot=>slot%7>3?'<g transform="scale(-1 1)">'+goose+'</g>':goose;
const emblem=c=>c===teams[0]?path('M0-5L5 0 0 5-5 0Z',milk,ink,1.8):dot(0,0,4,milk,ink,1.8);
const queen=c=>path('M-16-9Q-24-28 1-27Q23-27 27-9Q12-16 7-5Z',c)+
  path('M1-24Q13-24 20-16L13-17Q9-22 1-24','#fff8','none')+
  path('M-18 12Q-26-16-1-17Q19-16 19 3L15 15 22 21Q8 30-22 23Z',c)+
  path('M-24-6L-14-2-11-12 0-4 10-12 14-1 23-6 18 5H-19Z',gold,ink,2.5)+
  path('M-14 6H14Q13 21 0 21Q-13 20-14 6',ink)+put(0,10,dot(-6,1,2,milk,'none')+dot(6,1,2,milk,'none'))+
  path('M-13-19Q-8-24 0-23','none','#fffc',3)+
  path('M-17 16Q-2 24 16 15L19 20Q5 24-19 21Z','#11255a3b','none')+
  path('M-20-2L-15 2M17-2L14 2','none','#fff9',2)+
  path('M-19 19Q-1 27 18 18','none',gold,2.4)+emblem(c);
const builder=c=>path('M-17 24Q-17 6 0 6Q17 6 17 24Q0 29-17 24Z',c)+dot(0,1,17,milk)+put(0,4,eyes)+
  path('M-19-5Q-16-25 0-23Q17-24 19-5Q29-1 18 1H-18Q-28-1-19-5',c)+
  path('M-5-10L-6-23Q0-28 6-23L5-10',c)+path('M-11-15L-13-11','none',milk,3)+put(0,-7,emblem(c))+
  path('M-3 10Q0 13 3 10','none',ink,1.9)+path('M-12 8L-10 8M10 8H12','none','#f8ad84',2.6)+
  path('M-9 18V24M9 18V24','none',ink,1.9)+dot(0,22,2,gold,ink,1.3);
const marks=[
  path('M-14-12L14 16M-14 16L14-12','none',ink,18)+path('M-14-14L14 14M-14 14L14-14','none',ink,17)+
    path('M-14-14L14 14M-14 14L14-14','none',teams[0],11.5)+
    path('M-15-16L-9-10M10-14L13-17','none','#fffc',3)+path('M-16 16L-12 12M12 15L16 17','none','#d84c32',2)+
    path('M-6-4L1 3M5-4L8-7','none','#ffb18a',2.4)+dot(-18,-14,1.3,milk,'none'),
  dot(0,2,17,'none',ink,16)+dot(0,0,17,'none',ink,16)+dot(0,0,17,'none',teams[1],10.5)+
    shine+dot(-1,-18,1.5,milk,'none')+path('M6 17Q13 15 16 8','none','#10ad98',2.5)+
    path('M-17 5L-15 9M6-17L10-15','none','#adfff2',2.2)
];
const cupola=path('M-17 6Q-15-12 0-12Q16-12 17 6Q0 14-17 6Z','#526bec',ink,2.4)+
  path('M0-10Q-6-4-6 7H-14Q-14-6 0-10','#82cfff','none')+
  path('M0-10Q10-6 14 4L6 7Q6-2 0-10','#2e419f','none')+
  path('M-10-1Q-8-5-4-6','none',milk,2.5)+path('M-15 6Q0 11 15 6','none',gold,2.5)+dot(0,-13,3.8,gold,ink,1.8);
const pennant=path('M-14-13V-29','none',ink,2.6)+path('M-13-29Q-6-32 1-27L-4-24 0-20Q-6-23-13-20Z',gold,ink,1.7);
const tower=h=>path('M-26 23Q0 18 26 23L23 28H-23Z','#164f6336','none')+
  cells(Math.min(h,3)).map(k=>'<g>'+put(0,14-k*11,
  path('M-24-10H24V8L17 12H-17L-24 8Z',['#b9d1ff','#92e9dd','#ffd552'][k],ink,2.2)+
  path('M-24-10L-17-15H17L24-10 18-4H-18Z',k===2?'#fff5b4':milk,ink,2)+
  path('M-18-3V10L-23 7V-7M18-3V10L23 7V-7','#1a428542','none')+
  path('M-17-2H17','none','#fffd',1.8)+
  path('M-17-10H16M-10-13L-13-7M10-13L13-7','none',k===2?'#eead45':'#b0c5dd',1.35)+
  path('M-5 11V5Q0-3 5 5V11Z',k===0?ink:'#54749d',ink,1.5)+
  path('M-12 2V5M12 2V5','none',ink,2.6)+
  path('M-16 8H-8M8 8H16','none','#fff9',1.5),1-k*.09)+(h===3&&k===2?pennant:'')+'</g>').join('')+
  (h===4?'<g>'+put(0,-14,cupola)+'</g>':'');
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
  const grass=path('M-10 2L-15-6M-3 0L-4-10M4 3L12-5','none','#578753',3);
  const berries=path('M0 0Q0-15 12-14Q11-4 0 0','#478963','#2d6542',1.5)+
    [-1,1].map(s=>dot(s*5,1,5.7,'#ff9170','#78454c',1.6)+dot(s*5-1.6,-.7,1.3,milk,'none')).join('');
  const clearing='M130 32Q130 8 155 8H293Q318 8 318 32V130H416Q440 130 440 155V293Q440 318 416 318H318V416Q318 440 293 440H155Q130 440 130 416V318H32Q8 318 8 293V155Q8 130 32 130H130Z';
  return '<svg class="tk-field" viewBox="0 0 448 448" aria-hidden="true">'+
    [[53,66,-16,1.2],[86,100,14,.68],[66,398,16,1.32],[393,377,-18,1.12],[350,411,15,.55]].map(([x,y,a,s])=>put(x,y,sprig,s,a)).join('')+
    [[94,39],[37,353],[101,373],[406,417],[348,350],[32,99]].map(([x,y],i)=>put(x,y,i%2?grass:berries,.87,i*75)).join('')+
    put(0,4,path(clearing,'#618959','#496a48',3))+path(clearing,'#ffe9b5','#537951',3)+
    put(9,8,path(clearing,'#fff0c8','#f6d591',2),.96)+
    path(links,'none','#b28958',3)+
    nodes.map(i=>put(...xy(i),dot(0,1.8,7,'#967f52','#71593e',2)+dot(0,0,7,i===24?'#ffd874':milk,'#71593e',2.7))).join('')+'</svg>';
}
const field=meadow();
const svg=(body,cl='tk-icon')=>'<svg aria-hidden="true" class="'+cl+'" viewBox="-32 -32 64 64">'+body+'</svg>';
const feather=path('M-6 14Q-20-4 0-18Q16-30 20-20L13-6H6L11-3Q9 11-6 14Z',milk,ink,2.4)+
  path('M-15 23L8-10','none',ink,2.7);
function foxScore(m){
  const caught=13-m.geese;
  const rungs=cells(9).map(i=>put(0,0,path('M-6.7-23Q0-25 6.7-23','none',i<caught?gold:'#8ca478',i<caught?4.8:3.3),1,40*i+20)).join('');
  return '<div class="tk-tally" role="img" aria-label="Поймано '+caught+' из 9">'+
    svg(dot(0,1,27,'#496348',ink,1.6)+dot(0,0,27,'#3f633e',ink,1.6)+rungs+
      dot(0,0,20,'#fff7d4','#315d42',1.5)+put(0,-9,feather,.42),'tk-counter')+'<b>'+caught+' / 9</b></div>';
}
const barrier=path('M-25 10L-21-6-10-17 7-20 19-11 25 10 13 20H-14Z','#8587b7')+
  path('M-20-5L-9-15 6-18 2-7-10-2Z','#d4e4ff','none')+
  path('M8-17L17-10 22 8 12 18-6 18-2 8 8 0Z','#565784','none')+
  path('M-20 11L-8 13-2 2 8 0M-8 13L-11 18M-14-3L0-7 6-15','none','#30366b',2)+
  path('M-12-9L-8-13-4-14','none',milk,2.6);
// Наконечник остаётся в точке попадания. У старых преград виден только
// камень, чтобы после нескольких ходов легко найти последнюю стрелу.
function struck(from,to){
  const heading=angle(from,to,6),rad=heading*Math.PI/180;
  return barrier+put(-10*Math.cos(rad),-10*Math.sin(rad),arrow,.68,heading-135);
}
const tracks=path('M-6 2Q0-8 6 2Q13 11 0 8Q-12 11-6 2','#9d5a31','none')+
  [[-10,-3],[-4,-9],[4,-9],[10,-3]].map(([x,y])=>dot(x,y,3,'#9d5a31','none')).join('');
const stepPrint=path('M0 9L-13-5-4-2 0-13 4-2 13-5Z','#268565','none');
const tokens={fox:[foxHead,goose],misere:marks,amazons:[...teams.map(queen),barrier],stairs:teams.map(builder)};
const names={fox:['лиса','гусь'],misere:['крестик','нолик'],amazons:['коралловая амазонка','мятная амазонка','преграда'],stairs:['коралловый строитель','мятный строитель']};
const icons={
  step:dot(0,1.5,9.5,ink)+dot(0,-1,9.5,gold)+dot(-3,-4,2,milk,'none'),
  gem:path('M0-12L12 0 0 13-12 0Z',gold,ink,3.2)+path('M0-9L-8 0 0 2Z',milk,'none')+
    path('M0 2L8 0 0 10Z','#e6952b','none'),
  jump:dot(0,1,18,teams[0])+path('M-8 2L0-7 8 2M0-5V10','none',ink,4),
  aim:dot(0,0,11,milk,ink,2.6)+dot(0,0,6.6,'#ed523e','none')+path('M0-16V-10M0 10V16M-16 0H-10M10 0H16'),
  build:dot(0,0,13,gold)+path('M0-7V7M-7 0H7','none',ink,4),
  cap:cupola,
  climb:dot(0,0,13,'#7aeeb2')+path('M-6 3L0-4 6 3','none',ink,3.8),
  win:dot(0,0,15,ink,milk,2)+path('M0-12L3-4 12-4 5 2 7 11 0 6-7 11-5 2-12-4-3-4Z',gold,gold,1.5)
};
// Читаемый след остаётся и при выключенной анимации. В крестиках рисуем
// каждую завершённую прямую отдельно, включая пересечение последним знаком.
function lossLines(m){
  return axes.map(([x,y])=>m.line.filter(i=>(i%4-m.last%4)*y===(row(i,4)-row(m.last,4))*x))
    .filter(line=>line.length>=3);
}
function segment(n,i,j,cl,lane=0,reveal=null){
  const xy=k=>[(k%n+.5)*64,(row(k,n)+.5)*64];
  const [x,y]=xy(i),[u,v]=xy(j);
  const d=lane?lane/Math.hypot(u-x,v-y):0;
  const dx=(v-y)*d,dy=(x-u)*d;
  const style=reveal===null?'':' style="--tk-begin:'+((i-reveal)/(j-i))+'"';
  return '<path class="'+cl+'" pathLength="1"'+style+' d="M'+[x+dx,y+dy]+'L'+[u+dx,v+dy]+'"/>';
}
function diagram(m,n,a,to,view,targets){
  let s='';
  if(m.line){
    const lines=lossLines(m);
    for(const cl of ['tk-line-shadow','tk-line'])for(const line of lines)
      s+=segment(n,Math.min(...line),Math.max(...line),cl,0,m.last);
  }else if(m.id==='amazons'){
    s+='<g class="tk-rose">'+put(192,192,rose)+'</g>';
    const start=to??a;
    for(const i of targets){
      // За каждый луч отвечает одна линия до крайней доступной клетки.
      const dx=Math.sign(i%n-start%n),dy=Math.sign(row(i,n)-row(start,n));
      if(!targets.has(next(i,n,dx,dy)))s+=segment(n,view(start),view(i),'tk-ray');
    }
    if(to!==null)s+=segment(n,view(a),view(to),'tk-route');
    else if(a===null&&m.from>=0){
      const from=view(m.from),at=view(m.last),hit=view(m.changed[0]);
      // Выстрел назад проходит по той же прямой, что и только что сделанный шаг.
      const lane=angle(at,from,n)===angle(at,hit,n)?5:0;
      s+=segment(n,from,at,'tk-route',lane)+segment(n,at,hit,'tk-shot',lane);
    }
  }else if(m.id==='fox'){
    for(const i of targets)s+=segment(n,view(a),view(i),jumped(a,i)?'tk-chase':'tk-trail');
  }
  return s?'<svg class="tk-diagram" viewBox="0 0 '+n*64+' '+n*64+'" aria-hidden="true">'+s+'</svg>':'';
}
const meadowPatch=path('M-21 21L-24 16M-17 19V14M-13 21L-10 17','none','#458857',2.1)+dot(20,-19,1.6,'#72ad68','none');
const bloom=path('M0 5Q-11 5-10-2Q-4-3 0 5Q5-3 10-2Q10 5 0 5','#4ea66a','#277440',1)+
  cells(5).map(k=>put(0,-3,dot(0,-4,3.8,milk,'none'),1,k*72)).join('')+dot(0,-3,3.6,'#ffaa30','none');
const clover=path('M4 13Q1 8 0 2M0 1Q-15 5-12-5Q-9-10 0 1M0 0Q-7-11 0-13Q8-13 0 0M0 1Q9-11 13-4Q16 3 0 1','#6abb6a','#3e914b',1.8)+
  dot(0,0,2.4,'#e1f696','none');
const capital=path('M-26-6V-26H-6M-21-9V-21H-9V-14H-15','none','#6353a3',2.6)+
  path('M-6-21L-2-26 2-21-2-16Z','#cd9627','none')+path('M-21-6L-26-2-21 2-16-2Z','#cd9627','none');
// Цельный рисунок на стыке центральных клеток остаётся под фигурами.
const rose=dot(0,0,29,'none','#62449c',2)+cells(4).map(i=>put(0,0,
  path('M0-44L8-9 0-3-8-9Z','#7851af','#614399',1.6)+path('M0-41V-7L5-10Z','#ffda7c','none')+
  path('M4-4L23-23 13-5Z','#8d65bc','none')+put(26,-26,star,.52),1,i*90)).join('')+
  dot(0,0,8,'#ffcb71','#674094',2.4);
function ground(id,i){
  if(id==='stairs'&&[0,4,20,24].includes(i))return svg(put(i%5?16:-16,i<5?-14:15,clover,.88,i*42),'tk-bloom');
  if(id==='stairs'&&[2,10,14,22].includes(i))return svg(put(17,-16,bloom,.9,18),'tk-bloom');
  if(id==='stairs'&&i%3!==0)return svg(put(0,0,meadowPatch,1,[0,90,180,270][i%4]),'tk-turf');
  if(id==='amazons'){
    if([0,5,30,35].includes(i))return svg(put(0,0,capital,1,i===0?0:i===5?90:i===30?270:180),'tk-inlay');
  }
  return '';
}
function tip(m,origin,to,jump,summit){
  if(m.finished){
    if(m.id==='misere'){
      if(!m.line)return 'Поле заполнено без троек';
      const count=lossLines(m).length;
      return ['','Линия','Две линии','Три линии','Четыре линии'][count]+' из '+(m.board[m.last]?'ноликов':'крестиков');
    }
    if(m.id==='fox')return m.winner===null?'Третий повтор позиции':m.geese===4?'Лиса поймала девять гусей':m.board[m.last]?'Лиса окружена':'У гусей нет хода';
    if(m.id==='stairs')return m.heights[m.last]===3?'На третьем этаже!':'Строители заперты';
    return 'Обе амазонки заперты';
  }
  if(m.id==='misere')return (m.turn?'Нолики':'Крестики')+' · Не ставьте три в ряд';
  if(m.id==='fox')return m.turn?origin===null?'Выберите гуся':'Шагните по линии':m.repeat?'Прыгайте ещё раз':jump?'Перепрыгните гуся':'Сделайте шаг лисой';
  if(origin===null)return m.id==='stairs'?'Выберите строителя':'Выберите амазонку';
  if(summit)return 'Звезда — шаг к победе';
  if(to===null)return m.id==='stairs'?'Выберите соседнюю клетку':'Выберите клетку для хода';
  return m.id==='stairs'?'Где строить?':'Куда выпустить стрелу?';
}
function guide(hint,text,icon,back){
  hint.textContent=text;
  if(!hint.querySelector)return;
  hint.innerHTML='<span class="tk-help">'+(icon?svg(icon,'tk-sample'):'')+'<span>'+text+'</span>'+
    (back?'<button type="button" class="tk-back" data-play="tk-back" aria-label="Отменить выбор">'+
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 6l-6 6 6 6M5 12h15"/></svg>Назад</button>':'')+'</span>';
  if(back)hint.querySelector('.tk-back').onclick=back;
}
const delta=(x,y,n,prefix)=>'--'+prefix+'x:'+((x%n-y%n)*100)+'%;--'+prefix+'y:'+((row(x,n)-row(y,n))*100)+'%;';
const angle=(i,j,n)=>Math.atan2(row(j,n)-row(i,n),j%n-i%n)*180/Math.PI;
const jumpMark=(i,j)=>put(0,0,icons.jump,1,angle(i,j,7)+90);
const traceArrow=dot(0,0,14,milk,ink,2.4)+path('M-8 0H7M1-7L8 0 1 7','none',ink,3.8);
const traceStar=dot(0,0,11,ink,milk,1.3)+put(0,0,star,.8);
const hammer=dot(0,0,12,ink,milk,1.2)+put(0,0,path('M0-3V8','none',milk,3.8)+path('M-7-7H4L8-2H-7Z',gold,gold,1),1,39);
const heightBadge=h=>h&&h<4?'<b class="tk-height tk-level-'+h+'">'+h+'</b>':'';
const targetLabels={step:'шаг',jump:'прыжок',aim:'выстрел',build:'построить этаж',cap:'поставить купол',climb:'подъём',win:'победный шаг'};
// На башнях оставляем открытыми фасад, флаг и номер этажа.
function targetMark(m,from,i,aim,jump,view){
  const h=m.heights?.[i]||0;
  const action=aim?m.id==='stairs'?(h===3?'cap':'build'):'aim':jump?'jump':h===3?'win':h&&h>m.heights[from]?'climb':'step';
  const icon=jump?jumpMark(view(from),view(i)):action==='step'&&m.id==='amazons'?icons.gem:icons[action];
  const art=!h?icon:action==='cap'?put(0,-14,icon):put(16,-16,icon,action==='step'?1.12:.9);
  return {action,art};
}

// Вторая часть хода не сдвигает фигуру повторно. Показываем результат
// постройки либо линию прицеливания до отпускания пальца.
function dragPreview(table,m,start,i,cell,aim,view){
  if(m.id==='misere')return (m.turn?'Нолик':'Крестик')+' · ряд '+(row(i,4)+1)+', клетка '+(i%4+1);
  if(m.id==='fox')return jumped(start,i)?'Поймать гуся':'Шаг по линии';
  if(m.id==='amazons'){
    table.querySelector('.tk-diagram').insertAdjacentHTML('beforeend',segment(6,view(start),view(i),aim?'tk-sight tk-fire':'tk-sight'));
    return aim?'Закрыть клетку':'Переместить амазонку';
  }
  const h=m.heights[i];
  if(!aim)return h===3?'Шаг к победе':h?'Шаг на этаж '+h:'Шаг на землю';
  cell.insertAdjacentHTML('beforeend','<span aria-hidden="true" class="tk-projection">'+svg(tower(h+1),'tk-future')+heightBadge(h+1)+'</span>');
  return h===3?'Поставить купол':'Построить этаж '+(h+1);
}
function dragging(table,ctx,m,hint,sources,valid,aim,view,selected){
  let drag;
  const n=Math.sqrt(m.board.length),stamp=m.id==='misere';
  const moving=!aim&&!stamp;
  const guideText=hint.querySelector?.('.tk-help>span');
  const before=guideText?.textContent;
  const resetTarget=()=>{
    table.querySelector('.tk-over')?.classList.remove('tk-over');
    table.querySelector('.tk-sight,.tk-projection')?.remove();
  };
  const index=(e,r)=>{
    const x=Math.floor(n*(e.clientX-r.left)/r.width),y=Math.floor(n*(e.clientY-r.top)/r.height);
    if(x<0||y<0||x>=n||y>=n)return -1;
    const i=view(x+y*n);
    // У плиток с зазорами доли ширины поля не совпадают с их границами.
    // В просвете отпускание отменяет действие, как и обычное касание.
    if(stamp||m.id==='stairs'){
      const bounds=table.querySelector('[data-play="'+i+'"]').getBoundingClientRect();
      if(e.clientX<bounds.left||e.clientX>=bounds.right||e.clientY<bounds.top||e.clientY>=bounds.bottom)return -1;
    }
    return i;
  };
  table.onpointerdown=e=>{
    if(!sources.size||!valid()||!e.isPrimary||e.button!==0)return;
    ctx.tkEatClick=false;
    const rect=table.querySelector('.tk-grid').getBoundingClientRect();
    const start=index(e,rect);
    if(!sources.has(start))return;
    const cell=table.querySelector('[data-play="'+start+'"]');
    // Быстрый первый сдвиг может уйти за край доски. До пересечения порога
    // оставляем захват на самой кнопке, чтобы короткое нажатие дало click.
    if(e.isTrusted)e.target.setPointerCapture?.(e.pointerId);
    drag={rect,start,cell,pointer:e.pointerId,x:e.clientX,y:e.clientY,targets:sources.get(start)};
  };
  table.onpointermove=e=>{
    if(!drag||drag.pointer!==e.pointerId)return;
    const {cell,x,y,rect,targets,start}=drag;
    const dx=e.clientX-x,dy=e.clientY-y;
    if(!drag.started){
      if(!(e.buttons&1)||dx*dx+dy*dy<49)return;
      drag.started=true;
      table.setPointerCapture?.(e.pointerId);
      table.classList.add('tk-sliding');
      if(moving){
        cell.classList.add('tk-dragging');
        // Если после выбора потянули другую фигуру, на время жеста
        // заменяем весь набор подсказок. Отмена вернёт исходный выбор.
        if(selected!==start)table.classList.add('tk-retarget');
        for(const i of targets.keys()){
          const target=table.querySelector('[data-play="'+i+'"]');
          target.classList.add('tk-drop');
          if(selected!==start){
            const {art}=targetMark(m,start,i,false,false,view);
            target.insertAdjacentHTML('beforeend',svg(art,'tk-drag-mark'));
          }
        }
      }
    }
    if(moving){
      cell.style.setProperty('--grab-x',dx+'px');
      cell.style.setProperty('--grab-y',dy+'px');
    }
    const i=index(e,rect);
    if(i===drag.over)return;
    drag.over=i;
    resetTarget();
    if(targets.has(i)){
      const target=table.querySelector('[data-play="'+i+'"]');
      target.classList.add('tk-over');
      const message=dragPreview(table,m,start,i,target,aim,view);
      if(guideText)guideText.textContent=message;
    }else if(guideText)guideText.textContent=i===start||i===-1?'Отпустите для отмены':'Сюда нельзя';
  };
  table.onpointerup=table.onpointercancel=e=>{
    if(!drag||drag.pointer!==e.pointerId)return;
    const {started,targets,rect,cell,start}=drag;
    drag=null;
    if(!started){
      if(e.type==='pointerup'&&index(e,rect)!==start)ctx.tkEatClick=true;
      return;
    }
    resetTarget();
    table.classList.remove('tk-sliding','tk-retarget');
    if(guideText)guideText.textContent=before;
    if(moving){
      cell.classList.remove('tk-dragging');
      cell.style.removeProperty('--grab-x');cell.style.removeProperty('--grab-y');
      for(const node of table.querySelectorAll('.tk-drop'))node.classList.remove('tk-drop');
      for(const node of table.querySelectorAll('.tk-drag-mark'))node.remove();
    }
    if(e.type==='pointercancel'||!valid())return;
    ctx.tkEatClick=true;
    const i=index(e,rect);
    if(targets.has(i)){
      ctx.tkPlaced=i;
      targets.get(i)();
    }
  };
}
export function render({ctx,m,table,aid,hint,wait,lock,play,redraw,fresh}){
  const {id,turn:p,board:b}=m;
  const n=Math.sqrt(b.length),key=[id,m.round,m.seq].join('/');
  if(fresh){
    // В повторе каждый кадр рисуется в новом контексте. Шаг анимируем
    // только при последовательном движении вперёд, без скачков после отмены.
    const replay=ctx.stale&&table.hasAttribute?.('inert');
    const prior=replay?table.querySelector('.tk-grid')?.dataset.tkFrame:ctx.tkKey;
    fresh=prior===undefined?!replay&&!ctx.local&&!ctx.training&&m.seq===1:prior===[id,m.round,m.seq-1].join('/');
  }
  // Перевод из экранной клетки в игровую и обратно одинаков. В журнал,
  // выбор фигуры и код хода попадают только игровые индексы.
  const bottom=id==='fox'?1:0;
  const flipped=!ctx.local&&ctx.side!=null&&id!=='misere'&&(ctx.side^m.x)!==bottom;
  const view=i=>flipped?b.length-1-i:i;
  const previewed=ctx.tkPlaced===m.last||ctx.tkKey!==key&&ctx.tkChoice?.[1]===m.last;
  if(ctx.tkKey!==key){ctx.tkKey=key;ctx.tkChoice=[null,null]}
  const current=ctx.tkChoice;
  const own=find(b,p),foxTurn=id==='fox'&&!p,blocked=lock||m.finished||wait||ctx.stale;
  const valid=()=>!blocked&&!ctx.closed&&!ctx.stale&&key===[m.id,m.round,m.seq].join('/')&&current===ctx.tkChoice;
  const [a,to]=blocked?[null,null]:foxTurn?[own[0],null]:ctx.tkChoice;
  const moves=blocked?[]:m.legal().map(code=>[...decode(m,code,own),code]);
  const options=moves.filter(v=>v[0]===a&&(to===null||v[1]===to));
  const jump=foxTurn&&options.length&&jumped(a,options[0][1]);
  const summit=id==='stairs'&&to===null&&options.some(v=>m.heights[v[1]]===3);
  const choices=new Map(),drags=new Map();
  const choose=(from,dest=null)=>{
    if(!valid())return;
    ctx.tkChoice=[from,dest];redraw();
  };
  const actionFor=move=>{
    const j=move[1],t=move.length===4?move[2]:null;
    return t===null||t===j||to!==null?()=>play(move.at(-1)):()=>choose(move[0],j);
  };
  if(!foxTurn&&id!=='misere'&&to===null){
    for(const from of own)if(moves.some(move=>move[0]===from))choices.set(from,()=>choose(a===from?null:from));
  }
  if(id!=='misere')for(const move of to===null?moves:options){
    const from=to??move[0],end=to===null?move[1]:move[2];
    if(!drags.has(from))drags.set(from,new Map());
    const dests=drags.get(from);
    if(!dests.has(end))dests.set(end,actionFor(move));
  }
  if(to!==null)choices.set(to,()=>choose(a));
  const targets=new Set();
  for(const move of options){
    const target=to===null?move[1]:move[2];
    if(targets.has(target))continue;
    targets.add(target);
    choices.set(target,actionFor(move));
  }
  if(id==='misere')for(const i of choices.keys())drags.set(i,choices);
  const previewMove=to!==null&&ctx.tkPlaced!==to&&ctx.tkShown!==to;
  ctx.tkShown=to;ctx.tkPlaced=undefined;
  table.className='table tk tk-'+id+(fresh?' tk-fresh':'')+(previewed?' tk-previewed':'')+(to!==null?' tk-draft':'')+(previewMove?' tk-preview-step':'');
  const buttons=b.map((_,slot)=>{
    const i=view(slot),value=b[i];
    if(value===-2)return '<span aria-hidden="true"></span>';
    const who=to===null?value:i===a?-1:i===to?p:value;
    const selected=i===(to??a),target=targets.has(i),can=choices.has(i);
    const h=m.heights?.[i]||0;
    const last=to===null&&i===m.last;
    const change=to===null&&m.changed.includes(i);
    let body='',label='Ряд '+(row(slot,n)+1)+', клетка '+(slot%n+1);
    const cl=['tk-cell'];
    if((slot%n+row(slot,n))%2)cl.push('tk-alt');
    if(who===-1&&!h&&!target&&i!==m.from)body+=ground(id,slot);
    if(id==='misere'&&target){
      body+=svg(marks[p],'tk-preview');
      label+=', поставить '+names[id][p];
    }
    if(h){
      body+=svg(tower(h),'tk-block');
      if(h===4)cl.push('tk-sealed');
      label+=h===4?', купол':', этаж '+h;
    }
    if(who>=0){
      let icon=id==='amazons'&&who===2&&change?struck(view(m.last),slot):tokens[id][who];
      if(id==='amazons'&&who===2)cl.push('tk-stone');
      if(id==='fox'&&who===1)icon=gooseAt(slot);
      if(h)icon=put(-5,-9,icon,.79);
      body+=svg(icon);
      label+=', '+names[id][who];
    }
    if(id==='fox'&&m.from===i&&who===-1){
      const print=put(0,0,b[m.last]===0?tracks:stepPrint,1,angle(slot,view(m.last),7)+90);
      const badge=target?put(-19,-19,dot(0,0,14,milk,ink,2)+print,.76):print;
      body+=svg(badge,'tk-print');
      label+=', отсюда ходил'+(b[m.last]===0?'а лиса':' гусь');
    }
    if(id==='fox'&&change){
      body+=svg(target?put(19,-19,dot(0,0,12,'#ffc794',ink,2)+put(0,0,feather,.44),.92):put(0,0,feather,.62,-12),'tk-caught');
      if(fresh&&!previewed)body+=svg(gooseAt(slot),'tk-fugitive');
      label+=', здесь пойман гусь';
    }
    if(id==='misere'&&last)body+=svg(dot(0,0,25,'none',teams[who],2.2),'tk-imprint');
    if(h)body+=heightBadge(h);
    if(selected){
      cl.push('tk-picked');
      if(!foxTurn)label+=', отменить выбор';
      else cl.push('tk-hunter');
    }else if(target&&id!=='misere'){
      const {action,art}=targetMark(m,a,i,to!==null,jump,view);
      body+=svg(art,'tk-marker');
      label+=', '+targetLabels[action];
      cl.push('tk-target','tk-'+action);
    }else if(can&&who>=0)cl.push('tk-source');
    if(jump&&who===1&&targets.has(2*i-a))cl.push('tk-prey');
    if(last||change)cl.push('tk-last');
    if(last)label+=', последний ход';
    // Направление шага остаётся видно и после анимации. Если на том же
    // месте построили этаж или выпустили стрелу, оставляем метку в углу.
    if((id==='amazons'||id==='stairs')&&to===null&&i===m.from){
      label+=', начало последнего хода';
      if(a===null){
        const corner=change||h;
        body+=svg(put(corner?-19:0,corner?-19:0,traceArrow,corner?.78:1,angle(slot,view(m.last),n)),'tk-trace');
      }
    }
    if(last&&id==='misere')body+=svg(put(21,-21,traceStar,.77),'tk-trace');
    if(change&&(id==='stairs'||id==='amazons')){
      label+=id==='stairs'?', здесь только что построили':', сюда попала стрела';
      if(id==='stairs'&&a===null)body+=svg(put(19,-19,hammer,.95),'tk-trace');
      const burst=put(-21,-13,star,.7)+put(22,-6,star,.62)+put(15,18,star,.46);
      body+=svg(burst,'tk-sparks');
    }
    if(last)cl.push('tk-moved');
    if(change)cl.push('tk-changed');
    if(i===(to===null?m.from:a))cl.push('tk-origin');
    if(m.line?.includes(i))cl.push('tk-loss');
    if(m.finished&&id==='stairs'&&last&&h===3)cl.push('tk-picked','tk-summit');
    let style='';
    if(last&&m.from>=0)style=delta(view(m.from),slot,n,'d');
    if(i===to)style=delta(view(a),slot,n,'d');
    if(fresh&&change&&id==='amazons'){
      const shot=put(0,0,arrow,.81,angle(view(m.last),slot,n)-135);
      body+=svg(shot,'tk-missile');
      style+=delta(view(m.last),slot,n,'s');
    }
    if(fresh&&change&&id==='fox')body+=svg(feather,'tk-feather');
    if(last&&id==='fox'&&m.changed.length)cl.push('tk-leap');
    const shift=style?' style="'+style+'"':'';
    return '<button type="button" class="'+cl.join(' ')+'" data-play="'+i+'" aria-label="'+label+'"'+shift+(can?'':' disabled')+'>'+body+'</button>';
  }).join('');
  table.innerHTML='<div class="tk-grid" data-tk-frame="'+key+'" style="--tk-n:'+n+'">'+(id==='fox'?field+foxScore(m):'')+buttons+diagram(m,n,a,to,view,targets)+'</div>';
  aid.innerHTML='';
  const text=!m.finished&&ctx.stale?'Восстанавливаем связь…':!m.finished&&wait?(ctx.training?'Компьютер думает…':'Ход соперника'):tip(m,a,to,jump,summit);
  const sample=blocked?null:to!==null?(id==='stairs'?icons.build:icons.aim):
    jump?(targets.size===1?jumpMark(view(a),view(options[0][1])):feather):
    summit?icons.win:!foxTurn&&a!==null?id==='amazons'?icons.gem:icons.step:tokens[id][p];
  const back=!blocked&&!foxTurn&&a!==null?()=>choose(to===null?null:a):null;
  guide(hint,text,sample,back);
  dragging(table,ctx,m,hint,drags,valid,to!==null,view,a);
  table.onclick=e=>{
    const btn=e.target.closest('button[data-play]');
    if(!btn||btn.disabled||!valid()||ctx.tkEatClick&&e.detail)return;
    choices.get(Number(btn.dataset.play))?.();
    if(e.detail===0&&!ctx.closed){
      const next=table.querySelector?.('.tk-target:enabled')||table.querySelector?.('.tk-cell:enabled');
      next?.focus({preventScroll:true});
    }
  };
}
