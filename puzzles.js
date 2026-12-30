// Вся партия воспроизводится по номеру раунда, зерну и целочисленным ходам.
export const info={
  mines:['Сапёр-дуэль','Тактика','3–6 мин','Найдите 6 из 11 мин раньше соперника.',
    'По очереди открывайте по одной клетке. Мина приносит очко. Её цвет показывает, кто её нашёл. После каждого открытия ход переходит к сопернику.',
    'Число учитывает все мины рядом, включая диагональные и уже найденные. Коснитесь числа, чтобы подсветить закрытых соседей и узнать, сколько мин ещё нужно найти вокруг него. Это не тратит ход. Пустая клетка автоматически открывает безопасных соседей.'],
  code:['Звёздный код','Тактика','2–4 мин','Первым отгадайте три небесных знака в нужном порядке.',
    'У вас один секретный код на двоих и шесть попыток по очереди. Наберите три разных знака. Коснитесь выбранного знака, чтобы освободить его место. Следующий знак займёт первое свободное место слева. Нажмите «Проверить», чтобы передать ход.',
    'Столбец «На месте» показывает число точных совпадений. В столбце «Не там» указано, сколько знаков есть в коде, но стоят в другой позиции. Повторять проверенные комбинации нельзя. Если за шесть попыток никто не угадал код, объявляется ничья.'],
  garden:['Фруктовый сад','Быстрые','1–3 мин','Собирайте большие группы фруктов и наберите больше очков.',
    'Группа состоит хотя бы из двух одинаковых фруктов, соседних по горизонтали или вертикали. Коснитесь одного из них, чтобы выделить группу и узнать, сколько очков она принесёт. Коснитесь ещё раз для сбора или выберите другую группу.',
    'Число очков равно размеру группы в квадрате. Например, за три яблока вы получите 9 очков. Фрукты падают вниз, пустые столбцы исчезают, ход переходит к сопернику. Игра заканчивается, когда групп больше нет.'],
  vaults:['Сейфы','На память','2–4 мин','Запомните, где спрятано золото, и соберите больше монет.',
    'В каждом ряду три сейфа с одной, двумя и тремя монетами. Нажмите «Запомнить». Через три секунды сейфы закроются. Отметьте по одному сейфу в каждом ряду и нажмите «Открыть». До открытия выбор можно менять.',
    'У каждого три попытки со своей раскладкой. Сначала четыре ряда, затем пять и шесть. После открытия вы увидите все призы. Передайте ход сопернику. Побеждает игрок с большей суммой.']
};
export const statNames={mines:'Мин',code:'На месте',garden:'Очки',vaults:'Монеты'};
export const colors={mines:'#b5dbff',code:'#b4b1fb',garden:'#acf0bd',vaults:'#ffcf98'};
const list=n=>Array.from({length:n},(_,i)=>i);
function random(m,tag){
  let state=Math.imul(m.seed+1,2891336453)^Math.imul(m.round+1,747796405)^tag;
  return n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state*n/4294967296)};
}
function shuffle(a,r){
  for(let i=a.length-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return a;
}
function neighbors(n,diagonal){
  const cells=list(n*n);
  return cells.map(i=>cells.filter(j=>{
    const dx=Math.abs(i%n-j%n),dy=Math.abs(Math.floor(i/n)-Math.floor(j/n));
    return diagonal?Math.max(dx,dy)===1:dx+dy===1;
  }));
}
const near=neighbors(7,true);
const mines={
  init(m){
    m.board=Array(49).fill(-1);
    const r=random(m,1481),order=shuffle(list(49),r),bombs=new Set(order.slice(0,11));
    m.field=near.map((n,i)=>bombs.has(i)?-1:n.filter(j=>bombs.has(j)).length);
    // По возможности показываем по одной подсказке в каждом углу.
    for(const x of [8,12,36,40]){
      const dist=i=>Math.abs(i%7-x%7)+Math.abs(Math.floor(i/7)-Math.floor(x/7));
      const cell=order.filter(i=>m.field[i]>0&&m.board[i]<0).sort((a,b)=>dist(a)-dist(b))[0];
      m.board[cell]=m.field[cell];
    }
  },
  legal:m=>list(49).filter(i=>m.board[i]===-1),
  act(m,i){
    if(m.field[i]===-1){
      m.board[i]=9+m.turn;
      m.changed.push(i);
      if(++m.score[m.turn]===6)m.end(m.turn);
      return;
    }
    const queue=[i];
    for(const k of queue){
      if(m.board[k]!==-1)continue;
      m.changed.push(k);
      m.board[k]=m.field[k];
      if(!m.field[k])queue.push(...near[k]);
    }
  }
};

const encode=digits=>digits[0]*25+digits[1]*5+digits[2];
const decode=n=>[Math.floor(n/25),Math.floor(n/5)%5,n%5];
const combos=list(125).filter(i=>new Set(decode(i)).size===3);
const code={
  init(m){
    m.secret=shuffle(list(5),random(m,23091)).slice(0,3);
    m.log=[];
  },
  legal:m=>combos.filter(i=>!m.log.some(x=>x.id===i)),
  act(m,id){
    const signs=decode(id),right=signs.filter((v,k)=>m.secret[k]===v).length;
    const off=signs.filter(v=>m.secret.includes(v)).length-right;
    m.log.push({id,signs,right,off,side:m.turn});
    m.score[m.turn]=right;
    if(right===3)m.end(m.turn);
    else if(m.seq===6)m.end(null);
  }
};

const sides=neighbors(6,false);
// Для каждого фрукта сохраняем список членов его группы.
function classify(m){
  m.groups=Array(36).fill(null);
  for(const [i,t] of m.board.entries()){
    if(t<0||m.groups[i])continue;
    const group=m.groups[i]=[i];
    for(const k of group)for(const j of sides[k]){
      if(m.board[j]!==t||m.groups[j])continue;
      m.groups[j]=group;
      group.push(j);
    }
  }
}
const garden={
  init(m){
    const r=random(m,7729);
    m.board=shuffle(list(36).map(i=>i%4),r);
    m.origin=list(36);
    m.gain=0;
    classify(m);
    if(!this.legal(m).length){
      const j=m.board.indexOf(m.board[0],1);
      [m.board[1],m.board[j]]=[m.board[j],m.board[1]];
      classify(m);
    }
  },
  legal:m=>list(36).filter(i=>m.groups[i]?.length>1),
  act(m,i){
    const group=m.groups[i],b=m.board;
    m.gain=group.length**2;
    m.score[m.turn]+=m.gain;
    for(const j of group)b[j]=-1;
    const cells=Array(36).fill(-1);
    m.origin=Array(36).fill(-1);
    let dest=0;
    for(let x=0;x<6;x++){
      let row=5;
      for(let j=x+30;j>=0;j-=6)if(b[j]!==-1){
        const k=dest+row--*6;
        cells[k]=b[j];
        m.origin[k]=j;
        if(k!==j)m.changed.push(k);
      }
      if(row<5)dest++;
    }
    m.board=cells;
    classify(m);
    if(!this.legal(m).length)m.tally();
  }
};

function arrange(m){
  const r=random(m,Math.imul(2191+m.seq,2654435761));
  m.rows=list(4+Math.floor(m.seq/2)).map(()=>shuffle([1,2,3],r));
}
const vaults={
  init(m){m.opened=null;arrange(m)},
  // Троичная цифра для каждой строки задаёт выбранный столбец.
  legal:m=>list(3**m.rows.length),
  valid:(m,i)=>i>=0&&i<3**m.rows.length,
  act(m,i){
    const cols=m.rows.map((_,y)=>Math.floor(i/3**y)%3);
    const gain=m.rows.reduce((sum,row,y)=>sum+row[cols[y]],0);
    m.opened={rows:m.rows,cols,gain,side:m.turn};
    m.score[m.turn]+=gain;
    if(m.seq===6)m.tally();else arrange(m);
  }
};
export const rules={mines,code,garden,vaults};

const ink='#162653',white='#fffcf4',gold='#ffda5b',coral='#ff7359',mint='#49ddbc';
const line=(d,f='none',s=ink,w=2.6)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const dot=(x,y,r,f,s=ink,w=2.6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const box=(x,y,a,b,r,c)=>`<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${r}" fill="${c}" stroke="${ink}" stroke-width="2.7"/>`;
const at=(x,y,s,k=1,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${s}</g>`;
const glint=(x,y,k=1,c=gold)=>at(x,y,line('M0-12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12Z',c),k,8);
const svg=(body,view='-25 -25 50 50')=>`<svg viewBox="${view}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const shine=line('M-10-6Q-8-10-4-10','none','#ffffffe6',3);
const mine=c=>line('M0-21V21M-21 0H21M-15-15L15 15M-15 15L15-15','none',ink,5)+dot(0,0,16,c)+
  line('M-11 5Q2 17 14-4Q15 6 6 12Q-6 17-11 5','#17295945','none')+shine+dot(1,1,5,ink,'none')+dot(2,0,2,white,'none');
const signs=[
  line('M0-21L6-8L21-6L10 5L13 19L0 12L-14 19L-11 4L-21-6L-6-8Z',gold)+line('M-10-3L-4-4L-1-11','none',white),
  line('M8-19A20 20 0 1 0 20 10Q-9 12 8-19Z','#b69dff')+glint(13,-6,.62,white),
  dot(0,0,17,'#51d9ef')+shine+line('M-17 1Q-32 19 3 6Q30-4 17-11L16-6Q27-9-3 2Q-22 8-16 5Z',white,ink,2),
  line('M-22 0H22M0-22V22M-16-16L16 16M-16 16L16-16','none',ink,6)+line('M-22 0H22M0-22V22M-16-16L16 16M-16 16L16-16','none',coral,2.5)+dot(0,0,14,coral)+shine,
  at(0,0,line('M-6 1Q-19 6-16 17L0 11L16 17Q18 7 6 1',mint)+line('M0-23Q-15-9-8 12H8Q15-9 0-23Z',white)+dot(0,-2,5,mint)+line('M-4 14L0 22L4 14Z',gold),1,38)
];
const signNames=['Звезда','Месяц','Планета','Солнце','Ракета'];
const leaf=line('M-1-9Q-3-15-7-19','none',ink,3.4)+line('M0-12Q2-23 15-22Q14-11 0-12Z','#6ed879',ink,2.2);
const grape=(x,y)=>dot(x,y,7.5,'#aa84fa',ink,2)+dot(x-2,y-2,2,'#efe0ff','none');
const fruits=[
  line('M0-10C-26-21-22 20-8 20Q0 17 8 20C22 20 26-21 0-10Z','#ff644e')+leaf+line('M-12 0Q-12-5-8-5','none',white,3),
  line('M-4-14Q1-18 6-12C14-4 6-3 14 4C24 25-23 27-16 5Q-10-3-9-9Q-8-13-4-14Z','#b0e353')+leaf+line('M-11 9L-9 5','none',white,3)+dot(9,10,1.6,'#688830','none'),
  leaf+grape(0,15)+grape(-6,5)+grape(7,5)+grape(-12,-5)+grape(12,-5)+grape(0,-5),
  at(0,0,line('M-18 4Q-22-9-11-15Q3-23 15-11L21-7Q24-3 19 1L17 6Q11 20-9 16L-17 16Q-24 13-18 4Z','#ffd444')+line('M-11-4Q-8-10-1-11','none',white,3)+dot(8,6,1.6,'#bd791b','none')+dot(12,2,1.5,'#bd791b','none'),.98,-19)
];
const fruitNames=['Яблоко','Груша','Виноград','Лимон'];
const coin=dot(0,2,13,'#e48b22')+dot(0,0,13,gold)+dot(0,0,8,'#ffb835','#db7511',1.8)+line('M0-6L4 0L0 6L-4 0Z','#fff2ab','none')+line('M-9-5L-6-9','none',white,2);
const locker=box(-32,-20,64,43,6,'#5369ac')+box(-32,-23,64,42,6,'#8eacfa')+box(-26,-17,52,30,4,'#c7e2ff')+
  box(-29,-12,7,9,2,white)+box(-29,2,7,9,2,white)+dot(1,-2,11,'#677fbd')+dot(1,-2,7,gold)+line('M1-9V-5M20-6V2','none',ink,3.2);
const shadow='<ellipse cx="120" cy="130" rx="76" ry="9" stroke="none" fill="#16265330"/>';
export const covers={
  mines:shadow+at(111,75,box(-64,-38,130,86,9,'#667be1')+list(6).map(i=>at(i%3*41-40,Math.floor(i/3)*40-20,box(-18,-18,36,36,5,i===2||i===3?'#798de2':white))).join('')+
    line('M-43-28L-38-31V-9M-9-26Q-1-39 6-28Q9-22-8-11H8M-49 14V20M-35 14V20M-49 28H-35','none','#425bc9',5),1,-12)+
    at(162,82,mine(coral),1.82,13)+glint(187,27,.89)+glint(34,90,.63,white),
  code:shadow+at(119,78,box(-82,-29,164,72,17,ink)+box(-82,-35,164,72,17,'#5863ce')+
    [1,0,2].map((s,k)=>at(51*(k-1),0,box(-23,-26,46,52,8,white)+at(0,0,signs[s],.88))).join(''),1,-10)+
    at(182,98,signs[4],1.6)+glint(54,27)+glint(86,132,.72,white)+glint(211,43,.76,mint),
  garden:shadow+at(120,72,line('M-52 3C-52-70 52-70 52 3','none',ink,12)+line('M-52 3C-52-70 52-70 52 3','none','#ef9745',7)+
    at(-38,-6,fruits[0],1.53,-18)+at(39,-7,fruits[1],1.5,23)+at(0,-15,fruits[2],1.72,7)+
    line('M-62 7L-46 51H46L62 7Z','#f4ac52')+line('M-48 24H48M-43 38H43M-25 16L-20 47M0 16V50M25 16L20 47','none','#9e5e37',3)+
    box(-67,2,134,14,6,'#ffd678'),1.03,-6)+at(177,111,fruits[3],1.08)+glint(39,44)+glint(199,55,.8,white),
  vaults:shadow+at(112,76,locker,2.02,-7)+at(172,105,coin,1.89,18)+at(54,107,coin,1.14,-18)+glint(197,44,.91)+glint(49,30,.78,white)
};


const team=p=>p?'Мята':'Коралл';
const player=(ctx,m,p)=>ctx.local?team(p):(p^m.x)===ctx.side?'Вы':ctx.training?'Бот':'Друг';
const minesLeft=n=>n+(n===1?' мина':n>=2&&n<=4?' мины':' мин');
const spot=(i,n)=>'Ряд '+(1+Math.floor(i/n))+', клетка '+(1+i%n);
const score=m=>m.score.join(' : ');
const badge=p=>'<i class="pz-dot pz-side'+p+'" aria-label="'+team(p)+'"></i>';
function drawMines({m,btn,play,ui,redraw,wait,ctx}){
  let html='';
  const hit=m.last>=0&&m.board[m.last]>=9;
  const nearby=near[ui.clue]||[],targets=nearby.filter(i=>m.board[i]<0);
  const remaining=m.board[ui.clue]-nearby.filter(i=>m.board[i]>=9).length;
  for(const [i,t] of m.board.entries()){
    const show=m.finished&&t<0;
    const value=show?m.field[i]:t;
    const bomb=value>=9||show&&value<0;
    const color=t===9?coral:t===10?mint:'#b7c8f1';
    const name=bomb?(show?'Мина':team(t-9)+', мина'):value<0?'Закрыто':'Мин рядом '+value;
    const body=bomb?svg(mine(color)):value>0?String(value):'';
    const state=bomb?' pz-bomb pz-side'+(t-9):value<0?' pz-lid':' pz-number pz-n'+value;
    const scan=i===ui.clue?' pz-source':targets.includes(i)?' pz-target':nearby.includes(i)&&bomb?' pz-counted':'';
    const d=Math.max(Math.abs(m.last%7-i%7),Math.abs(Math.floor(m.last/7)-Math.floor(i/7)));
    const moved=m.changed.includes(i);
    const cl='pz-square'+state+scan+(m.last===i?' pz-last':'')+(moved?' pz-bounce':'');
    const readable=t>0&&t<9&&!show;
    const label=spot(i,7)+', '+name+(readable?', подсветить соседей':'');
    html+=btn(readable?'clue'+i:i,body,cl,label,readable||t<0&&!show,
      (readable?' aria-pressed="'+(i===ui.clue)+'"':'')+(moved?' style="--pz-lag:'+d*42+'ms"':''));
  }
  const left=11-m.score[0]-m.score[1];
  const clue=remaining?minesLeft(remaining)+' в '+targets.length+(targets.length===1?' клетке':' клетках'):'Все мины рядом найдены';
  const tip=m.finished?'Найдено мин · '+score(m):wait?(ctx.training?'Ход бота':'Ход друга')+' · Цель 6 мин':
    nearby.length?clue:hit?player(ctx,m,1-m.turn)+' +1 · Цель 6 мин':
    m.seq?'На поле ещё '+minesLeft(left):'Найдите 6 мин · Коснитесь числа';
  function pick(v){
    if(typeof v==='number')return play(v);
    const index=Number(v.slice(4));
    ui.clue=ui.clue===index?-1:index;
    redraw();
  }
  return {html,tip,pick};
}

function drawCode({ctx,m,ui,btn,redraw,play,wait}){
  const draft=m.finished?m.secret:ui.draft;
  const empty=draft.indexOf(null),full=empty<0;
  const used=full?m.log.findIndex(x=>x.id===encode(draft)):-1;
  let html='<div class="pz-log"><div class="pz-head"><span>Попытка</span><span>На месте</span><span>Не там</span></div>';
  for(const i of list(6)){
    const row=m.log[i];
    const state=!m.finished&&i===used?' pz-used':row&&i===m.seq-1?' pz-new':!m.finished&&i===m.seq?' pz-active':'';
    html+='<div class="pz-entry'+state+'">'+
      '<div><strong class="pz-index pz-side'+(row?.side??i%2)+'">'+(i+1)+'</strong>'+
      list(3).map(k=>row?'<span role="img" aria-label="'+signNames[row.signs[k]]+'">'+svg(signs[row.signs[k]])+'</span>':'<i></i>').join('')+'</div>'+
      (row?'<b>'+row.right+'</b><b>'+row.off+'</b>':'<span>·</span><span>·</span>')+'</div>';
  }
  html+='</div><div class="pz-answer">'+draft.map((v,k)=>{
    const state=v===null?(k===empty&&!wait?' pz-next':''):m.finished?' pz-solved':' pz-loaded'+(k===ui.added?' pz-added':'');
    return btn('r'+k,v===null?String(k+1):svg(signs[v]),'pz-slot'+state,
      'Позиция '+(k+1)+(v===null?', свободно':(m.finished?', ':', убрать ')+signNames[v]),v!==null);
  }).join('')+btn('check',m.finished?'Ответ':used>=0?'Уже было':'Проверить','pz-confirm',m.finished?'Ответ':'Проверить',full&&used<0)+'</div>';
  html+='<div class="pz-signs">'+signs.map((s,i)=>{
    const at=draft.indexOf(i);
    return btn(i,svg(s)+(at>=0?'<b>'+(at+1)+'</b>':''),'pz-sign'+(at>=0?' pz-spent':full?' pz-unavailable':''),
      (at>=0&&!m.finished?'Убрать ':'')+signNames[i],!full||at>=0,' aria-pressed="'+(at>=0)+'"');
  }).join('')+'</div>';
  const tip=m.finished?(m.winner===null?'Никто не угадал · Ответ внизу':'Код разгадан!'):wait?(ctx.training?'Бот':'Соперник')+' подбирает код':
    used>=0?'Было в попытке '+(used+1)+' · Замените знак':full?'Проверьте код или уберите знак':'Выберите три разных знака';
  function pick(v){
    if(v==='check')return play(encode(draft));
    const at=typeof v==='number'?draft.indexOf(v):Number(v[1]);
    if(at>=0){draft[at]=null;ui.added=-1}
    else if(empty>=0){draft[empty]=v;ui.added=empty}
    redraw();
  }
  return {html,tip,pick};
}

function drawGarden({ctx,m,ui,btn,play,redraw,wait,fresh}){
  const chosen=m.groups[ui.fruit],before=ui.before;
  const html=m.board.map((t,i)=>{
    const g=m.groups[i],active=g?.length>1,marked=active&&g===chosen;
    const origin=m.origin[i],sx=(origin%6-i%6)*100,sy=(Math.floor(origin/6)-Math.floor(i/6))*100;
    const motion=origin!==i&&t>=0?' pz-falling':'';
    let body=t<0?'':'<span class="pz-fruit'+motion+'" style="--pz-x:'+sx+'%;--pz-y:'+sy+'%">'+svg(fruits[t])+'</span>';
    if(fresh&&before?.[i]>=0&&!m.origin.includes(i))body+='<span class="pz-picked-up">'+svg(fruits[before[i]])+'</span>';
    if(fresh&&m.last===i)body+='<span class="pz-gain" aria-hidden="true">+'+m.gain+'</span>';
    if(marked&&i===ui.fruit)body+='<span class="pz-price" aria-hidden="true">+'+g.length**2+'</span>';
    const links=active?(i%6<5&&g.includes(i+1)?' pz-right':'')+(g.includes(i+6)?' pz-down':''):'';
    const label=t<0?'Пусто':fruitNames[t]+(active?', группа из '+g.length+', очки '+g.length**2:', одиночный');
    const state=t<0?' pz-gone':marked?' pz-picked':!active?' pz-lone':' pz-ripe'+t;
    return btn(i,body,'pz-crop'+state+links,spot(i,6)+', '+label,active,active?' aria-pressed="'+marked+'"':'');
  }).join('');
  const tip=m.finished?'Итог · '+score(m):chosen?chosen.length+' × '+chosen.length+' = '+chosen.length**2+' · Нажмите ещё раз':
    (m.gain?player(ctx,m,1-m.turn)+' +'+m.gain+' · ':'')+(wait?(ctx.training?'Ход бота':'Ход друга'):'Выберите группу фруктов');
  function pick(i){
    if(chosen===m.groups[i])return play(i);
    ui.fruit=i;redraw();
  }
  return {html,tip,pick};
}

function prize(n){
  const pile=list(n).map(i=>at((i-(n-1)/2)*10,i%2===0?2:-4,coin,.88)).join('');
  return svg(pile,'-25 -18 50 36')+'<b>'+n+'</b>';
}
// Пауза не возобновляет отсчёт с нуля. Повторный показ доступен
// только на остаток времени, в течение которого игрок ещё не видел призы.
function pauseVaults(ui){
  ui.seen=Math.max(0,Date.now()-ui.begin);
  ui.phase=ui.seen>=3000?'choose':'ready';
}
function drawVaults({ctx,m,ui,btn,redraw,play,wait}){
  const paused=ui.phase==='ready'&&ui.seen>0;
  const old=ui.phase==='ready'&&!paused&&m.opened;
  const rows=old?old.rows:m.rows,cols=old?old.cols:ui.cols;
  const memorizing=ui.phase==='show',choosing=ui.phase==='choose';
  const elapsed=Math.max(0,Date.now()-ui.begin);
  const picked=cols.filter(v=>v>=0).length;
  let html='<div class="pz-bank" style="--pz-rows:'+rows.length+'">';
  for(const [y,row] of rows.entries()){
    for(const [x,n] of row.entries()){
      const open=memorizing||!!old,selected=cols[y]===x;
      const body=open?prize(n):svg(locker,'-36 -27 72 54');
      const style='pz-safe'+(open?' pz-open pz-value'+n:'')+(selected?' pz-chosen':'')+(old&&selected?' pz-side'+old.side:'')+
        (choosing&&cols[y]>=0&&!selected?' pz-muted':'')+(choosing&&ui.cell===y*3+x?' pz-clicked':'')+(choosing&&ui.cell===undefined?' pz-closing':'');
      const label=spot(y*3+x,3)+(open?', монет '+n:', сейф')+(selected?', отмечен':'');
      html+=btn(y*3+x,body,style,label,choosing,choosing?' aria-pressed="'+selected+'"':'');
    }
  }
  const complete=picked===rows.length,attempt=1+Math.floor(m.seq/2);
  html+='</div><div class="pz-foot">';
  let tip='';
  if(m.finished){
    html+=badge(old.side)+' +'+old.gain;
    tip='Всего монет · '+score(m);
  }else if(memorizing){
    const left=Math.max(0,3000-elapsed);
    html+='<span class="pz-progress"><i style="animation-delay:-'+Math.min(elapsed,3000)+'ms"></i><b>Запомните · '+Math.ceil(left/1000)+' с</b></span>';
    tip='Ищите сейфы с тремя монетами';
    // Перерисовка не продлевает показ и не заводит второй таймер.
    ui.timer=setTimeout(()=>{
      ui.timer=null;
      if(ctx.closed||ctx.puzzle!==ui||ui.key!==m.round+'/'+m.seq)return;
      if(ctx.stale||globalThis.document?.hidden||globalThis.document?.querySelector('dialog[open]'))pauseVaults(ui);
      else if(Date.now()>=ui.begin+3000)ui.phase='choose';
      redraw();
    },Math.min(1000,left));
  }else if(choosing){
    html+='<span class="pz-counter">'+picked+' из '+rows.length+'</span>'+btn('open','Открыть','pz-confirm','Открыть сейфы',complete);
    tip=complete?'Можно изменить выбор':'Выберите по сейфу в каждом ряду';
  }else{
    // При передаче телефона «Открыть» и «Запомнить» занимают одно место.
    // Второе касание двойного нажатия не должно расходовать чужую попытку.
    const delay=ctx.local&&old?Math.max(0,(ctx.vaultHandoff||0)-Date.now()):0;
    if(delay)ui.timer=setTimeout(()=>{
      ui.timer=null;
      if(!ctx.closed&&ctx.puzzle===ui&&ui.key===m.round+'/'+m.seq)redraw();
    },delay);
    const title=wait?(ctx.training?'Ход бота':'Ход друга'):paused?'Продолжить показ':'Запомнить · '+attempt+'/3';
    html+=(old?badge(old.side)+' +'+old.gain:'')+btn('show',title,'pz-confirm',title,!delay);
    tip=paused?'Показ на паузе · Осталось '+Math.ceil((3000-ui.seen)/1000)+' с':
      wait?(ctx.training?'Ожидаем ход бота':'Ожидаем ход соперника'):ctx.local&&old?'Передайте телефон · '+team(m.turn):'На запоминание 3 секунды';
  }
  html+='</div>';
  function pick(v){
    if(v==='show'){
      ui.begin=Date.now()-(ui.seen||0);ui.phase='show';
    }else if(v==='open'){
      if(ctx.local)ctx.vaultHandoff=Date.now()+450;
      return play(cols.reduce((sum,x,y)=>sum+x*3**y,0));
    }else {cols[Math.floor(v/3)]=v%3;ui.cell=v}
    redraw();
  }
  return {html,tip,pick};
}

const screens={mines:drawMines,code:drawCode,garden:drawGarden,vaults:drawVaults};
export function render(env){
  const {ctx,m,table,aid,hint,wait,lock,fresh}=env;
  const key=m.round+'/'+m.seq;
  if(ctx.puzzle?.timer)clearTimeout(ctx.puzzle.timer);
  if(ctx.puzzle?.key!==key)ctx.puzzle={
    key,draft:[null,null,null],fruit:-1,clue:-1,phase:'ready',begin:0,cols:Array(m.rows?.length||0).fill(-1),
    before:ctx.puzzle?.garden, garden:m.id==='garden'?m.board.slice():null
  };
  if(ctx.stale&&ctx.puzzle.phase==='show')pauseVaults(ctx.puzzle);
  const btn=(v,body,cl,label,ok=true,attrs='')=>{
    const data=String(v).startsWith('clue')?'data-clue':'data-play';
    return `<button type="button" class="${cl}" ${data}="${v}" aria-label="${label}"${attrs} ${lock||!ok?'disabled':''}>${body}</button>`;
  };
  const {html,tip,pick}=screens[m.id]({...env,btn,ui:ctx.puzzle});
  table.className='table pz pz-'+m.id+(fresh?' pz-fresh':'');
  table.innerHTML=html;
  aid.innerHTML='';
  hint.textContent=ctx.stale?'Восстанавливаем связь…':tip;
  table.onclick=e=>{
    const node=e.target.closest('button[data-play],button[data-clue]');
    if(!node||node.disabled||lock||ctx.closed||key!==m.round+'/'+m.seq)return;
    const v=node.dataset.play??node.dataset.clue;
    pick(/^\d+$/.test(v)?Number(v):v);
    if(e.detail===0&&key===m.round+'/'+m.seq){
      const current=table.querySelector('[data-play="'+v+'"],[data-clue="'+v+'"]');
      (current&&!current.disabled?current:table.querySelector('button:enabled'))?.focus({preventScroll:true});
    }
  };
}

