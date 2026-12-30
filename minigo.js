// Мини-го на 49 пересечениях. Ход 49 — пас, все остальные коды совпадают
// с индексами точек на доске. Просмотр площади локален и в журнал не попадает.
export const info={
  minigo:['Мини-го','Тактика','5–12 мин','Окружите больше территории на доске 7×7.',
    'Коралл начинает. Ставьте по камню на свободное пересечение. Соседние по горизонтали или вертикали камни одного цвета образуют группу. Займите последнюю свободную точку рядом с чужой группой, чтобы снять её с доски.',
    'Коснитесь камня, чтобы увидеть всю его группу и свободные точки рядом. Цифры на поле показывают, сколько чужих камней вы снимете. Чтобы увидеть их до хода, ведите палец от свободной точки к цифре. Для отмены отпустите за краем поля.',
    'После снятия чужих камней у своей группы должна остаться хотя бы одна свободная соседняя точка. Крестик отмечает нарушение этого правила. Круговая стрелка означает позиционное суперко. Ставить камень так, чтобы повторилась любая прежняя расстановка, нельзя. Пас разрешён всегда.',
    'Играем без коми, то есть без бонуса второму игроку. До финала вверху видно число камней. Нажмите «Площадь» для оценки результата. Каждому камню на доске и каждой пустой точке в области, граничащей только с вашим цветом, соответствует одно очко. Цветные квадраты отмечают такие точки. Спорные области и пленные очков не дают.',
    'Завершите захваты до подсчёта. После двух пасов подряд считаем поле как есть, даже окружённые камни остаются на доске. При равной площади объявляется ничья.']
};
export const statNames={minigo:'Очки'};
const N=7,PASS=N*N,points=Array.from({length:PASS},(_,i)=>i);
const empty=()=>Array(PASS).fill(-1);
const near=points.map(i=>[i-N,i+N,i%N?i-1:-1,i%N<N-1?i+1:-1].filter(j=>j>=0&&j<PASS));
const coord=i=>'ABCDEFG'[i%N]+(N-Math.floor(i/N));
const names=['Коралл','Мята'];
const amount=(n,one,few,many)=>n+' '+(n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?few:many);

// Одинаковый обход и для цепочки камней, и для пустой области.
function region(board,start){
  const cells=new Set([start]),border=new Set();
  for(const i of cells)for(const j of near[i]){
    if(board[j]===board[start])cells.add(j);
    else border.add(board[j]);
  }
  return {cells,border};
}
function stoneCount(board){
  const score=[0,0];
  for(const v of board)if(v!==-1)score[v]++;
  return score;
}
function area(board){
  const score=stoneCount(board),territory=empty(),seen=new Set();
  for(const i of points){
    if(board[i]!==-1||seen.has(i))continue;
    const {cells,border}=region(board,i);
    const owner=border.size===1?[...border][0]:-1;
    for(const j of cells){seen.add(j);territory[j]=owner}
    if(owner!==-1)score[owner]+=cells.size;
  }
  return {score,territory};
}
function placement(m,i,blocked){
  if(m.board[i]!==-1)return null;
  const b=m.board.slice(),p=m.turn,removed=[];
  b[i]=p;
  for(const j of near[i]){
    if(b[j]!==1-p)continue;
    const {cells,border}=region(b,j);
    if(!border.has(-1))for(const k of cells){b[k]=-1;removed.push(k)}
  }
  // Сначала снимаем группы соперника. Они могут освободить точку для нас.
  if(!region(b,i).border.has(-1)){blocked?.set(i,'suicide');return null}
  const key=b.join('');
  if(m.seen.has(key)){blocked?.set(i,'ko');return null}
  return {b,key,removed};
}
export const rules={minigo:{
  init(m){
    m.board=empty();m.passes=0;m.lastStone=-1;
    m.seen.set(m.board.join(''),1);
  },
  legal(m){return [...points.filter(i=>placement(m,i)),PASS]},
  valid(m,i){return i===PASS||!!placement(m,i)},
  act(m,i){
    if(i===PASS){
      m.passes++;
      if(m.passes===2){m.score=area(m.board).score;m.tally()}
      return;
    }
    const {b,key,removed}=placement(m,i);
    m.seen.set(key,1);m.passes=0;m.board=b;m.changed=removed;m.lastStone=i;
    m.score=stoneCount(b);
  }
}};

const ink='#162653';
const circle=(x,y,r,c,s=ink,w=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>';
const stroke=(d,c,w)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round"/>';
const place=(x,y,s,body)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+body+'</g>';
const gems=[0,1].map(p=>
  circle(0,1.9,17,p?'#12997e':'#c84339')+
  circle(0,-.8,16.9,p?'#4ae4bf':'#ff785f')+
  stroke('M-13 4Q-7 14 4 12Q11 10 13 4','#16265328',3.3)+
  stroke('M-12 -5Q-10 -11 -4 -12','#fff9',3.4)+
  circle(1,-12,1.6,'#fffa','none')+
  stroke('M-11 -7Q0 -19 12 -6','#ffffea50',1.5)+
  (p?'<rect x="-5" y="-5" width="10" height="10" rx="2" transform="rotate(45)" fill="#15736633" stroke="#0c645e99" stroke-width="1.4"/>':circle(0,-.5,4,'#932e2e66','none'))
);
const spark='<path d="M0 -12Q2 -2 10 0Q2 2 0 12Q-2 2 -10 0Q-2 -2 0 -12Z" fill="#ffda5b" stroke="'+ink+'" stroke-width="2"/>';
const coverGrid=Array.from({length:5},(_,k)=>{
  const i=k*23-46;
  return stroke('M'+i+' -46V46M-46 '+i+'H46','#885622',1.7);
}).join('');
export const colors={minigo:'#b5e3fc'};
export const covers={minigo:
  '<ellipse cx="121" cy="135" rx="76" ry="7" fill="#12295726"/>'+
  '<g transform="translate(119 75) rotate(-10) skewX(-5)" stroke-linejoin="round">'+
    '<rect x="-63" y="-55" width="126" height="122" rx="12" fill="#c98747" stroke="'+ink+'" stroke-width="3"/>'+
    '<rect x="-63" y="-62" width="126" height="122" rx="12" fill="#ffd997" stroke="'+ink+'" stroke-width="3"/>'+
    stroke('M-55 -51Q-55 -55 -50 -55H51','#fff1c9',3)+coverGrid+
    [[0,-23,0],[23,0,0],[-23,0,0],[0,0,1],[0,23,0],[-23,-23,1],[23,23,1]].map(([x,y,p])=>place(x,y,.59,gems[p])).join('')+
  '</g>'+place(61,105,1.72,gems[0])+place(175,46,1.52,gems[1])+
  place(39,44,1,spark)+place(198,107,.85,spark)+place(211,77,.49,spark)
};
const lines=Array.from({length:N},(_,k)=>{
  const n=20+40*k;
  return 'M20 '+n+'H260M'+n+' 20V260';
}).join('');
const grid='<svg class="minigo-grid" viewBox="0 0 280 280" aria-hidden="true">'+
  '<g transform="translate(.6 1)">'+stroke(lines,'#fff3c7',2)+'</g>'+stroke(lines,'#704326',1.35)+
  [8,12,24,36,40].map(i=>circle(20+40*(i%N),20+40*Math.floor(i/N),i===24?4.1:3.3,'#59422e','#fff2c780',1)).join('')+
  '<g class="minigo-axes">'+Array.from({length:7},(_,i)=>
    '<text x="'+(20+40*i)+'" y="289">'+coord(i)[0]+'</text><text x="-5" y="'+(23.5+40*i)+'">'+(7-i)+'</text>').join('')+'</g>'+
  '</svg>';
const gem=(p,cl)=>'<svg class="minigo-gem '+cl+'" viewBox="-21 -21 42 42" aria-hidden="true">'+gems[p]+'</svg>';
const mapIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M9 3V21M15 3V21M3 9H21M3 15H21"/></svg>';
const passIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12H17M11 6L17 12L11 18M21 5V19"/></svg>';
const koIcon='<svg class="minigo-ko" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 9A7.6 7.6 0 1 0 19 15M19 4V9H14"/></svg>';
export function render({ctx,m,table,aid,hint,wait,lock,play,redraw,fresh}){
  const key=m.round+'/'+m.seq;
  if(ctx.minigoKey!==key){ctx.minigoKey=key;ctx.minigoShow=m.passes>0;ctx.minigoFocus=null}
  const show=ctx.minigoShow||m.finished,estimate=show?area(m.board):null;
  const legal=new Set([PASS]),captures=new Map(),blocked=new Map();
  // Несколько разных групп могут иметь одну общую последнюю свободу.
  if(!lock)for(const i of points){
    const candidate=placement(m,i,blocked);
    if(!candidate)continue;
    legal.add(i);
    if(candidate.removed.length)captures.set(i,candidate.removed);
  }
  const focus=lock?null:ctx.minigoFocus;
  const group=focus!=null&&m.board[focus]>=0?region(m.board,focus).cells:new Set();
  const liberties=new Set();
  for(const i of group)for(const j of near[i])if(m.board[j]===-1)liberties.add(j);
  const reason=i=>blocked.get(i)==='ko'?'Ко, повтор позиции':'Нет свободных соседей';
  table.className='table minigo minigo-side'+m.turn+(fresh&&m.last!==PASS?' minigo-fresh':'');
  const cells=points.map(i=>{
    const p=m.board[i],last=i===m.lastStone,owner=estimate?.territory[i]??-1;
    const captured=m.changed.includes(i),allowed=legal.has(i);
    const forbidden=p===-1&&!allowed&&!lock;
    let body='',label=coord(i);
    if(p!==-1){
      body=gem(p,last?'minigo-last':'');
      label+=', '+names[p]+(last?', последний камень':'');
    }else{
      if(owner!==-1)body='<i class="minigo-mark minigo-mark'+owner+(captures.has(i)?' minigo-offset':'')+'"></i>';
      if(forbidden)body+=blocked.get(i)==='ko'?koIcon:'<i class="minigo-ban"></i>';
      if(captured&&fresh)body+=gem(m.turn,'minigo-gone');
      label+=owner!==-1?', территория, '+names[owner]:', свободно';
      if(forbidden)label+=', ход запрещён, '+reason(i);
      if(liberties.has(i))label+=', свободная точка группы';
      if(captures.has(i)){
        body+='<span class="minigo-capture">'+captures.get(i).length+'</span>';
        label+=', можно снять камней '+captures.get(i).length;
      }
    }
    const detail=group.has(i)?' minigo-chain':liberties.has(i)?' minigo-liberty':i===focus?' minigo-explain':'';
    return '<button type="button" class="minigo-point'+detail+(last?' minigo-recent':'')+(captured&&!show?' minigo-cleared':'')+'" data-play="'+i+'" aria-label="'+label+'"'+(allowed&&!lock?'':' disabled')+'>'+body+'</button>';
  }).join('');
  table.innerHTML='<div class="minigo-map">'+grid+cells+'</div>';
  const off=lock?' disabled':'';
  aid.innerHTML=m.finished?'':'<div class="minigo-actions">'+
    '<button type="button" data-play="area" aria-pressed="'+show+'"'+(ctx.stale?' disabled':'')+'>'+mapIcon+(show?'Скрыть':'Площадь')+'</button>'+
    '<button type="button" data-play="'+PASS+'"'+off+'>'+passIcon+(m.passes?'Пас и итог':'Пас')+'</button></div>';
  // Счёт всегда идёт слева направо, в том же порядке, что и игроки в шапке.
  const viewer=ctx.side^m.x,other=ctx.training?'Бот':'Друг';
  const score=values=>ctx.local?values.join(' : '):(viewer?other:'Вы')+' '+values.join(' : ')+' '+(viewer?'Вы':other);
  hint.textContent=m.finished?'Площадь · '+score(m.score):
    ctx.stale?'Восстанавливаем связь…':
    group.size?amount(group.size,'камень','камня','камней')+' · '+amount(liberties.size,'свободная точка','свободные точки','свободных точек'):
    blocked.has(focus)?coord(focus)+' · '+reason(focus):
    show?(m.passes?'Пас · ':'')+'Площадь '+score(estimate.score):
    m.passes?'Ещё один пас завершит партию':
    m.changed.length?coord(m.lastStone)+' · Снято камней '+m.changed.length:
    wait?(ctx.training?'Ход бота':'Ход соперника'):legal.size===1?'Ходов нет, нажмите «Пас»':
    captures.size?'Цифра показывает размер захвата':'Поставьте камень на пересечение';
  table.onclick=aid.onclick=e=>{
    const el=e.target.closest('button[data-play]');
    if(!el||el.disabled||m.finished||ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
    const code=el.dataset.play;
    if(code==='area'){
      const keyboard=el.matches?.(':focus-visible');
      ctx.minigoFocus=null;ctx.minigoShow=!show;redraw();
      if(keyboard&&!ctx.closed)aid.querySelector('[data-play=area]')?.focus({preventScroll:true});
      return;
    }
    const move=Number(code);
    if(lock||!legal.has(move))return;
    // У первого и второго паса одна кнопка. Не засчитываем двойное
    // касание за согласие второго человека завершить партию на общем экране.
    if(move===PASS&&ctx.local&&e.isTrusted&&e.detail){
      const last=ctx.minigoPass;
      if(m.passes&&last?.key===key&&performance.now()-last.at<300)return;
      ctx.minigoPass={key:m.round+'/'+(m.seq+1),at:performance.now()};
    }
    play(move);
  };
  // Обычное касание ставит камень сразу. Ведя пальцем, можно уточнить
  // пересечение перед отпусканием или отменить ход за краем доски.
  if(!lock)table.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
    const first=e.target.closest('button.minigo-point');
    // Занятые и запрещённые точки остаются disabled. У них можно получить
    // справку, но ни одно такое касание не отправляет ход или пас.
    if(!first||first.disabled){
      const map=e.target.closest('.minigo-map');
      if(!map)return;
      const r=map.getBoundingClientRect();
      const x=Math.floor((e.clientX-r.left)*N/r.width),y=Math.floor((e.clientY-r.top)*N/r.height);
      const i=x+y*N;
      if(x<0||y<0||x>=N||y>=N||legal.has(i))return;
      ctx.minigoFocus=ctx.minigoFocus===i?null:i;
      if(ctx.minigoFocus!=null)ctx.minigoShow=false;
      redraw();return;
    }
    let active=false,over,risk=[];
    const normalHint=hint.textContent;
    const resetRisk=()=>{for(const element of risk)element.classList.remove('minigo-risk');risk=[]};
    const follow=ev=>{
      if(ev.pointerId!==e.pointerId||ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
      if(!active){
        if(Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<8||!ev.buttons)return;
        table.setPointerCapture(ev.pointerId);active=true;
        table.classList.add('minigo-drag');
      }
      let next=table.ownerDocument.elementFromPoint(ev.clientX,ev.clientY)?.closest('button.minigo-point:enabled');
      if(!table.contains(next))next=null;
      if(next===over)return;
      resetRisk();
      over?.classList.remove('minigo-over');over=next;
      over?.classList.add('minigo-over');
      if(!over){hint.textContent='Отпустите для отмены';return}
      const i=Number(over.dataset.play);
      if(captures.has(i)){
        risk=captures.get(i).map(j=>table.querySelector('[data-play="'+j+'"]'));
        for(const element of risk)element.classList.add('minigo-risk');
      }
      hint.textContent=coord(i)+(risk.length?' · Снять '+amount(risk.length,'камень','камня','камней'):' · Отпустите для хода');
    };
    table.onpointermove=follow;
    table.onpointerup=table.onpointercancel=ev=>{
      if(ev.pointerId!==e.pointerId)return;
      table.onpointermove=table.onpointerup=table.onpointercancel=null;
      if(!active)return;
      follow(ev);
      resetRisk();
      if(!ctx.closed&&!ctx.stale&&key===m.round+'/'+m.seq)hint.textContent=normalHint;
      table.classList.remove('minigo-drag');over?.classList.remove('minigo-over');
      if(ev.type==='pointerup'&&over&&!ctx.closed&&!ctx.stale&&key===m.round+'/'+m.seq)over.click();
    };
  };
}
