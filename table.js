import {range,steps,canWall,course,flips,squareEdges,sowPreview,draughtVictim} from './board.js';
import {pawn,tones,artSvg,motif} from './art.js';
import {renderers} from './library.js';
import {chessPiece} from './chess-art.js';
import {stoneDrag} from './corners.js';
const $=id=>document.getElementById(id);
const token=(p,king=false)=>`<span class="stone c${p}">${king?artSvg('<path d="M3 6l5 4 4-6 4 6 5-4-3 13H6Z" fill="#ffda5b" stroke="#142451" stroke-width="2"/>','0 0 24 24','crown'):''}</span>`;
const figure=p=>artSvg(pawn(tones[p]),'-22 -27 44 55','figure');
const xo=p=>`<svg aria-hidden="true"><use href="#i-${p?'o':'x'}mark"/></svg>`;
function btn(title,action,inner,cl='',pos='',disabled=false){
  return `<button type="button" aria-label="${title}" data-play="${action}" class="${cl}" style="${pos}" ${disabled?'disabled':''}>${inner}</button>`;
}
const point=(x,y)=>`left:${x}%;top:${y}%`;
const tag=(i,n)=>`Ряд ${Math.floor(i/n)+1}, клетка ${i%n+1}`;
const color=p=>p?'Мята':'Коралл';
// Статический знак остаётся тем же, что и на табло. Штрихи нужны только
// во время прорисовки нового хода, в том числе при двух линиях за раз.
function drawnMark(p){
 const strokes=p?['M40 16a24 24 0 1 1 0 48a24 24 0 1 1 0-48']:['M18 18L62 62','M18 62L62 18'];
 const ink=strokes.map((d,i)=>[24,16].map(width=>
  `<path pathLength="1" d="${d}" stroke-width="${width}" stroke="${width===24?'#152451':p?'#58dfc5':'#ff775b'}" style="--ink-delay:${i*115}ms"/>`
 ).join('')).join('');
 return `<svg viewBox="0 0 80 80" aria-hidden="true"><use href="#i-${p?'o':'x'}mark"/><g class="line-ink">${ink}</g></svg>`;
}
// После перерисовки сохраняем клавиатурный фокус на доступной кнопке.
// В «Четырёх в ряд» тот же столбец часто остаётся доступным.
function focusLine(table,i){
 const available=[...table.querySelectorAll('button[data-play]:enabled')];
 (available.find(el=>Number(el.dataset.play)>=i)||available[0])?.focus({preventScroll:true});
}
function linePick(table,ctx,play){
 return i=>{
  const keyboard=document.activeElement?.matches('#board button:focus-visible');
  play(i);
  if(!keyboard||ctx.closed||document.querySelector('dialog[open]'))return;
  // После промаха передаём клавиатуру с начала поля: не помечаем закрытую карту.
  if(ctx.peek)ctx.pairFocus=0;
  else focusLine(table,i);
 };
}
const fivePoint=i=>'ABCDEFGHI'[i%9]+(1+Math.floor(i/9));
// Цвет последней фишки надёжнее очереди: в «Реверси» соперник может
// пропустить ход, а в следующем раунде номера устройств и цвета меняются.
function linePlayer(ctx,p){
 const m=ctx.match;
 if(ctx.local)return m.id==='xo'?(p?'Нолики':'Крестики'):color(p);
 return (p^m.x)===ctx.side?'Вы':ctx.training?'Бот':'Друг';
}
function lineSummary(ctx,table){
 const m=ctx.match,i=m.last;
 if(i<0)return '';
 const p=m.board[i],who=linePlayer(ctx,p);
 if(!ctx.local&&(p^m.x)!==ctx.side)table.classList.add('line-away');
 if(m.id==='xo'){
  const places=['слева вверху','сверху по центру','справа вверху','слева по центру','в центре',
   'справа по центру','слева внизу','снизу по центру','справа внизу'];
  return who+' · '+places[i];
 }
 if(m.id==='four')return who+' · столбец '+(i%7+1)+', ряд '+(Math.floor(i/7)+1);
 if(m.id==='five')return who+' · '+fivePoint(i);
 if(m.repeat){
  const miss=linePlayer(ctx,1-p);
  return miss==='Вы'?'Вы пропускаете ход':miss+' пропускает ход';
 }
 return who+' · ряд '+(Math.floor(i/8)+1)+', клетка '+(i%8+1)+' · +'+m.changed.length;
}
function lineSnapshot(ctx,table){
 const m=ctx.match;
 if(ctx.key!==undefined||!m.seq||!['four','five','xo','flip','pairs'].includes(m.id))return false;
 if(ctx.stale&&table.hasAttribute?.('inert')){
  // Каждый кадр повтора получает новый контекст. Не проигрываем падение
  // или переворот задним числом при перемотке и скачке по шкале.
  const count=table.querySelectorAll('.line-piece,.slot .stone').length;
  return count!==(m.id==='flip'?4:0)+m.seq-1;
 }
 return ctx.local||ctx.training;
}
// На узком экране можно уточнить место пальцем до отпускания. Обычный
// тап и клавиатура по-прежнему используют стандартный click кнопки.
function aimAtCell(table,ctx,m,hint){
 const key=ctx.key;
 const current=()=>!ctx.closed&&!ctx.stale&&ctx.match===m&&key===ctx.key;
 table.onpointerdown=e=>{
  const first=e.target.closest('button[data-play]');
  if(!e.isPrimary||e.button!==0||!current()||!first||first.disabled)return;
  // Иначе при резком уходе за край первая же pointermove не попадает
  // на доску. Захват на кнопке сохраняет обычный click до начала переноса.
  if(e.isTrusted)first.setPointerCapture?.(e.pointerId);
  const initial=hint.textContent;
  let over=null,drag=false;
  const aim=button=>{
   if(over===button)return;
   over?.classList.remove('line-aim');over=button;
   if(m.id==='five')table.querySelectorAll('.five-axis.aimed').forEach(el=>el.classList.remove('aimed'));
   if(!over){hint.textContent=initial;return}
   over.classList.add('line-aim');
   const i=Number(over.dataset.play);
   if(m.id==='four')hint.textContent='Столбец '+(i+1)+' · ряд '+over.querySelectorAll('.slot:empty').length;
   else if(m.id==='five'){
    hint.textContent='Поставить камень · '+fivePoint(i);
    table.querySelectorAll('.five-x'+i%9+',.five-y'+Math.floor(i/9)).forEach(el=>el.classList.add('aimed'));
   }
   else{
    const n=over.querySelectorAll('.flip-target').length;
    hint.textContent='Перевернёте '+n+' '+flipNoun(n);
   }
  };
  const hit=ev=>{
   const el=table.ownerDocument.elementFromPoint(ev.clientX,ev.clientY)?.closest('button[data-play]');
   return el&&table.contains(el)&&!el.disabled?el:null;
  };
  aim(first);
  table.onpointermove=ev=>{
   if(ev.pointerId!==e.pointerId||!current()||!table.setPointerCapture)return;
   if(!drag){
    if(Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<7||!(ev.buttons&1))return;
    table.setPointerCapture(e.pointerId);drag=true;
    table.classList.add('line-drag');
   }
   aim(hit(ev));
  };
  table.onpointerup=table.onpointercancel=ev=>{
   if(ev.pointerId!==e.pointerId)return;
   table.onpointermove=table.onpointerup=table.onpointercancel=null;
   table.classList.remove('line-drag');aim(null);
   if(drag&&ev.type==='pointerup'&&current())hit(ev)?.click();
  };
 };
}
const flipNoun=k=>k===1?'фишку':k>=2&&k<=4?'фишки':'фишек';
// Один ход может завершить сразу две линии. Строим лучи от последнего знака.
function streaks(m){
 const n={xo:3,four:7,five:9}[m.id],rows=m.board.length/n;
 const x=i=>i%n,y=i=>Math.floor(i/n),paths=[];
 const pos=i=>`${(x(i)+.5)*100/n} ${(y(i)+.5)*100/rows}`;
 for(const [a,b] of [[0,1],[1,0],[1,1],[1,-1]]){
   const line=m.line.filter(i=>(x(i)-x(m.last))*a===(y(i)-y(m.last))*b);
   if(line.length>1){
     const ends=[pos(Math.min(...line)),pos(Math.max(...line))];
     paths.push(`<path pathLength="1" d="M${ends[0]}L${ends[1]}"/>`+
       ends.map(end=>`<circle transform="translate(${end})" r="${m.id==='xo'?1.9:1.28}"/>`).join(''));
   }
 }
 return `<svg class="streaks" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${paths.join('')}</svg>`;
}
export function badge(id,p){
  if(id==='chess')return chessPiece(p?'k':'K');
  if(id==='run')return figure(p);
  if(id==='xo')return xo(p);
  return token(p,id==='draughts');
}
export function paintTable(ctx,move,paint) {
 const m=ctx.match,p=m.turn,table=$('board'),aid=$('actions'),hint=$('move-info');
 const key=m.round+'/'+m.seq,fresh=key!==ctx.key&&m.seq>0&&!lineSnapshot(ctx,table);
 if(key!==ctx.key){
   // При продолжении сохранённой партии не показываем прошлый промах повторно.
   const restoredPairs=m.id==='pairs'&&!fresh;
   ctx.key=key;ctx.sel=null;ctx.mode=0;ctx.preview=null;
   clearTimeout(ctx.flipTimer);
   if(m.id==='pairs')ctx.pairFocus=null;
   ctx.peek=m.id==='pairs'&&!restoredPairs&&m.reveal.length&&m.board[m.reveal[0]]===-1;
   if(ctx.peek){
     const duration=1650;
     ctx.peekUntil=performance.now()+duration;
     ctx.flipTimer=setTimeout(()=>{
      if(ctx.closed||ctx.key!==key)return;
      ctx.peek=false;paint(ctx);
      if(ctx.pairFocus!=null&&document.activeElement===document.body)focusLine(table,ctx.pairFocus);
      ctx.pairFocus=null;
     },duration);
   }
 }
 const wait=!ctx.local&&ctx.side!==m.next,lock=m.finished||ctx.stale||wait||ctx.peek;
 const b=m.board;
 let html='',menu='',tip='',onPick=a=>move(ctx,a);
 table.className='table '+m.id;
 table.removeAttribute('style');
 table.onclick=aid.onclick=null;
 table.onpointerdown=table.onpointermove=table.onpointerup=table.onpointercancel=null;
 if(renderers[m.id]){
   aid.replaceChildren();hint.textContent='';
   const play=i=>{if(!ctx.closed&&key===m.round+'/'+m.seq&&!lock)move(ctx,i)};
   const goal=i=>{if(ctx.host&&!ctx.closed&&key===m.round+'/'+m.seq&&!m.finished&&!ctx.stale)move(ctx,i)};
   renderers[m.id]({ctx,m,table,aid,hint,wait,lock,play,goal,send:ctx.sendLive,redraw:()=>{if(!ctx.closed)paint(ctx)},fresh});
   return;
 }
 const legal=m.id==='run'?steps(m):m.legal();
 const item=(t,a,body,c='',pos='',off=false)=>btn(t,a,body,c,pos,lock||off);
 const recent=i=>i===m.last?' recent':'';
 function re(){paint(ctx)}
 function grid(n,draw){for(const i of range(n*n))html+=draw(i)}
 let lastLine='';
 if(['xo','five','flip'].includes(m.id)){
   lastLine=lineSummary(ctx,table);
   const cross=m.id==='xo',reversi=m.id==='flip',n=cross?3:reversi?8:9;
   const xy=i=>[i%n,Math.floor(i/n)];
   const offset=(i,j)=>xy(i).map((v,a)=>v-xy(j)[a]);
   if(cross&&!lock)table.classList.add(p?'line-o':'line-x');
   grid(n,i=>{
     const mark=b[i],ok=legal.includes(i),last=i===m.last,hot=m.line?.includes(i);
     const changes=reversi&&ok?flips(m,i):[],gain=changes.length;
     const turned=reversi&&m.changed.includes(i);
     const what=gain?'перевернуть '+gain+' '+flipNoun(gain):mark<0?'пусто':cross?(mark?'нолик':'крестик'):color(mark);
     const dot=m.id==='five'&&mark<0&&[20,24,40,56,60].includes(i);
     const cls='cell'+(hot?' hot':'')+recent(i)+(dot?' guide':'')+(turned?' turned':'')+(mark>=0?' line-piece c'+mark:'');
     const label=tag(i,n)+(m.id==='five'?', '+fivePoint(i):'')+', '+what+(last?', последний ход · '+linePlayer(ctx,mark):turned?', перевёрнута':'')+(hot?', выигрышная линия':'');
     let contents='',style='';
     if(cross&&mark>=0)contents=last&&fresh?drawnMark(mark):xo(mark);
     else if(mark>=0)contents=token(mark);
     else if(gain&&!lock){
      // Подсветка зависит только от удерживаемой кнопки и не меняет позицию.
      contents=`<span class="gain">+${gain}</span>`+changes.map(j=>{
       const [dx,dy]=offset(j,i);
       return `<i class="flip-target" aria-hidden="true" style="transform:translate(${dx*100}%,${dy*100}%)"></i>`;
      }).join('');
     }
     if(m.id==='five'){
      const [x,y]=xy(i),pt=fivePoint(i);
      if(!y)contents+=`<span aria-hidden="true" class="five-axis five-col five-x${x}">${pt[0]}</span>`;
      if(!x)contents+=`<span aria-hidden="true" class="five-axis five-row five-y${y}">${pt[1]}</span>`;
     }
     if(turned){
      const step=Math.max(...offset(i,m.last).map(Math.abs));
      style='--flip-lag:'+(65+step*45)+'ms';
     }
     return item(label,i,contents,cls,style,!ok);
   });
   if(!cross&&!lock)aimAtCell(table,ctx,m,hint);
   onPick=linePick(table,ctx,onPick);
   tip=reversi?'Удерживайте «+», чтобы увидеть захват':cross?'Соберите три знака в ряд':'Ставьте камни на пересечения';
 } else if(m.id==='four'){
   lastLine=lineSummary(ctx,table);
   const drop=[215,260,300,335,365,395];
   if(fresh)table.style.setProperty('--drop-time',drop[Math.floor(m.last/7)]+'ms');
   for(const x of range(7)){
    const free=range(6).filter(y=>b[y*7+x]===-1).length;
    const col=range(6).map(y=>{
      const i=x+y*7;
      const land=y===free-1;
      return `<span class="slot${recent(i)}${land?' land c'+p:''}${m.line?.includes(i)?' hot':''}" style="--fall:calc(${-(y+1)*106}% - ${(y+1)*7}px)">${b[i]<0?'':token(b[i])}</span>`
    }).join('');
    const status=m.finished?'фишек '+(6-free):free?'фишка упадёт в ряд '+free:'заполнен';
    html+=item('Столбец '+(x+1)+', '+status+(m.last>=0&&m.last%7===x?', последний ход · '+lastLine:''),x,col,'column','',!legal.includes(x));
   }
   if(!lock)aimAtCell(table,ctx,m,hint);
   onPick=linePick(table,ctx,onPick);
   tip='Стрелка показывает, куда упадёт фишка';
 } else if(m.id==='run'){
   const {size,gaps,joints,wallCode}=course;
   // Матч и оба телефона используют одни коды. Поворачиваем сетку 9×9 и
   // стыки 8×8 независимо. Обратное преобразование для жеста такое же.
   const flipped=!ctx.local&&(ctx.side^m.x)===1;
   const joint=i=>flipped?joints-1-i:i;
   if(flipped)table.classList.add('run-flipped');
   const k=ctx.mode,offset=k===2?joints:0,valid=new Set();
   const jump=i=>![1,size].includes(Math.abs(i-m.pawns[p]));
   let press=null;
   table.style.setProperty('--n',size);
   grid(size,slot=>{
     const i=flipped?size*size-1-slot:slot;
     const allowed=k===0&&legal.includes(i),who=m.pawns.indexOf(i);
     const shown=allowed&&!lock;
     const goal=i<size?' to-red':i>=size*gaps?' to-green':'';
     const finish=shown&&Math.floor(i/size)===p*gaps;
     const marker=who<0?(i===m.from?' departed':''):m.finished?'':who===p?' runner c'+p:' rival';
     return item(tag(slot,size)+(who>=0?', '+color(who):shown?jump(i)?', прыжок':', шаг':'')+(finish?', победа':''),i,who>=0?figure(who):'',
       'square'+goal+marker+(shown?' can c'+p+(jump(i)?' jump':'')+(finish?' goal-step':''):'')+(m.finished&&who===(m.winner^m.x)&&m.winner!==null?' hot':''),'',!allowed);
   });
   const pos=w=>{
     const i=joint(w%joints);
     return point((i%gaps+1)*100/size,(Math.floor(i/gaps)+1)*100/size);
   };
   const wallTitle=(w,who)=>(w<joints?'Горизонтальная':'Вертикальная')+' стена, '+tag(joint(w%joints),gaps)+', '+color(who);
   const wall=(w,who,preview=false)=>{
     const title=wallTitle(w,who);
     const state=preview?' preview'+(valid.has(w)?'':' blocked'):m.last===wallCode+w?' latest':'';
     return `<span class="wall c${who} ${w<joints?'horiz':'vert'}${state}" style="${pos(w)}" role="img" aria-label="${title}"></span>`;
   };
   m.walls.forEach((v,j)=>html+=wall(v,m.owners[j]));
   if(k&&!lock){
    html+='<div class="wall-dim"></div>';
    for(let i=0;i<joints;i++){
      const w=joint(i)+offset,ok=canWall(m,w);
      if(ok)valid.add(w);
      html+=item((w<joints?'Горизонтальная':'Вертикальная')+' стена, '+tag(i,gaps),wallCode+w,'','anchor'+(ok?' valid':'')+(w===ctx.preview?' selected':''),pos(w),!ok);
    }
    if(ctx.preview!==null)html+=wall(ctx.preview,p,true);
    // Стыки отсчитываются от внутреннего края рамки, как и проценты в CSS.
    const moved=e=>Math.hypot(e.clientX-press.x,e.clientY-press.y)>=6;
    const locate=e=>{
      const {left,top,width,height}=press.rect;
      const near=t=>Math.max(0,Math.min(gaps-1,Math.round(t*size)-1));
      const x=(e.clientX-left-table.clientLeft)/(width-2*table.clientLeft);
      const y=(e.clientY-top-table.clientTop)/(height-2*table.clientTop);
      return joint(near(x)+near(y)*gaps)+offset;
    };
    table.onpointerdown=e=>{
      if(e.isPrimary&&e.button===0)press={id:e.pointerId,x:e.clientX,y:e.clientY,rect:table.getBoundingClientRect()};
    };
    table.onpointermove=e=>{
      if(press?.id!==e.pointerId||ctx.closed||ctx.stale)return;
      if(e.pointerType==='mouse'&&!(e.buttons&1)){
        const restore=press.moved;press=null;if(restore)re();return;
      }
      if(!press.moved){
        if(!moved(e))return;
        press.moved=true;
        table.setPointerCapture?.(e.pointerId);
        const confirm=aid.querySelector('.wall-ok');
        if(confirm)confirm.disabled=true;
        table.querySelector('.anchor.selected')?.classList.remove('selected');
      }
      const w=locate(e);
      if(w===press.w)return;
      press.w=w;
      // Не перестраиваем поле до отпускания, иначе Safari теряет захват.
      if(!table.querySelector('.wall.preview'))table.insertAdjacentHTML('beforeend',wall(w,p,true));
      const preview=table.lastElementChild;
      preview.style.cssText=pos(w);
      preview.setAttribute?.('aria-label',wallTitle(w,p));
      preview.classList.toggle('pivot',false);
      preview.classList.add('dragging');
      preview.classList.toggle('blocked',!valid.has(w));
    };
    table.onpointerup=table.onpointercancel=e=>{
      if(press?.id!==e.pointerId)return;
      const w=locate(e),drag=press.moved||moved(e),rect=press.rect;press=null;
      if(ctx.closed||key!==m.round+'/'+m.seq)return;
      if(!drag&&!e.target.classList.contains('wall-dim'))return;
      if(e.type==='pointerup'&&!ctx.stale){
        const {left,right,top,bottom}=rect;
        if(e.clientX>=left&&e.clientX<=right&&e.clientY>=top&&e.clientY<=bottom){
          if(!drag&&valid.has(w))return;
          ctx.preview=w;
        }
      }
      re();
    };
   }
   if(!m.finished){
    const selected=k&&!lock&&ctx.preview!==null;
    const labels=['Шаг','Стена <i class="h-fence"></i>','Стена <i class="v-fence"></i>'];
    const names=['Шаг','Горизонтальная стена','Вертикальная стена'];
    if(selected){
      labels[3-k]='Повернуть';
      names[3-k]=k===1?'Повернуть вертикально':'Повернуть горизонтально';
    }
    menu='<div class="pick">'+labels.map((v,i)=>item(names[i],'tool'+i,v,k===i?'active':'','',i>0&&m.stock[p]===0)).join('')+'</div>';
    if(selected&&valid.has(ctx.preview))menu+=item('Поставить стену','confirm','Поставить стену','btn primary wall-ok');
    if(!k)tip=legal.some(i=>Math.floor(i/size)===p*gaps)?'Золотая клетка — финиш':legal.some(jump)?'Кольцо — прыжок через соперника':p===Number(flipped)?'Идите к верхнему краю ↑':'Идите к нижнему краю ↓';
    else if(!selected)tip='Коснитесь точки или ведите по полю';
    else if(!valid.has(ctx.preview)){
      const w=ctx.preview;
      const occupied=m.walls.some(f=>f%joints===w%joints||
        (w<joints&&f<joints&&Math.floor(w/gaps)===Math.floor(f/gaps)&&Math.abs(w-f)===1)||
        (w>=joints&&f>=joints&&Math.abs(w-f)===gaps));
      tip=occupied?'Здесь уже есть стена':'Оставьте проход к финишу';
    }
   }
   onPick=a=>{
    if(press?.moved)return;
    const keyboard=document.activeElement?.matches('button:focus-visible');
    if(typeof a==='string'&&a.startsWith('tool')){
      ctx.mode=Number(a.slice(4));
      ctx.preview=ctx.mode&&ctx.preview!==null?ctx.preview%joints+(ctx.mode===1?0:joints):null;re();
      if(ctx.preview!==null&&ctx.mode!==k)table.querySelector('.wall.preview')?.classList.add('pivot');
    }
    else if(a==='confirm'){if(valid.has(ctx.preview))move(ctx,wallCode+ctx.preview)}
    else if(a>=wallCode){ctx.preview=ctx.preview===a-wallCode?null:a-wallCode;re()}
    else move(ctx,a);
    if(keyboard&&!ctx.closed&&!document.querySelector('dialog[open]')){
      // После поворота оставляем фокус на подтверждении. При снятии выбора
      // возвращаемся к тому же стыку, без повторного обхода поля.
      const next=aid.querySelector('.wall-ok:enabled')||table.querySelector('.anchor[data-play="'+a+'"]:enabled')||
        table.querySelector('.anchor.valid,.square.can')||aid.querySelector('.active:enabled');
      next?.focus({preventScroll:true});
    }
   };
 } else if(m.id==='draughts'){
   // Позиция и коды ходов едины для обоих телефонов. Меняется только
   // размещение в сетке, поэтому жесты и анимация используют реальные
   // координаты клеток, а дамки и подписи всегда остаются вертикальными.
   const flipped=!ctx.local&&(ctx.side^m.x)===1;
   const view=i=>flipped?63-i:i;
   if(flipped)table.classList.add('st-mint-view');
   // Дальний ход дамки может быть тихим. При обязательном бое у каждой
   // допустимой клетки приземления есть ровно одна пересекаемая фигура.
   const jump=legal.length>0&&draughtVictim(b,legal[0]>>6,legal[0]%64)>=0;
   const src=new Set(legal.map(a=>a>>6));
   const forced=jump&&src.size===1;
   if(lock)ctx.sel=null;
   else if(forced)ctx.sel=m.lock>=0?m.lock:legal[0]>>6;
   const dst=legal.filter(a=>(a>>6)===ctx.sel).map(a=>a%64);
   const via=new Map(),landings=new Map();
   if(jump)for(const to of dst){
     const hit=draughtVictim(b,ctx.sel,to);
     via.set(to,hit);
     if(!landings.has(hit))landings.set(hit,[]);
     landings.get(hit).push(to);
   }
   if(fresh||ctx.ray?.from!==ctx.sel)ctx.ray=null;
   const chosen=ctx.ray?.hit;
   const crowns=i=>b[ctx.sel]<2&&Math.floor(i/8)===p*7;
   const pending=new Set(m.captured),victim=fresh?m.victim:-1;
   const trail=new Set();
   if(m.from>=0&&m.last>=0){
     const span=Math.abs((m.last>>3)-(m.from>>3));
     for(let step=1;step<span;step++)trail.add(m.from+step*(m.last-m.from)/span);
   }
   const previous=fresh&&ctx.dBoard?.key===m.round+'/'+(m.seq-1)?ctx.dBoard:null;
   if(ctx.dBoard?.key!==key)ctx.dBoard={key,pending,pieces:b.slice()};
   // Совмещаем начало снятия с пересечением фигуры на диагонали.
   if(victim>=0){
     const part=Math.abs((victim-m.from)/(m.last-m.from));
     table.style?.setProperty('--st-hit',ctx.stoneDrop?'0ms':Math.round(30+part*185)+'ms');
   }
   const promotion=artSvg('<path d="M2 5l6 4 4-6 4 6 6-4-3 14H5Z" fill="#ffdf66" stroke="#162653" stroke-width="2"/><path d="M6 16h12" stroke="#b8690b" stroke-width="1.5"/>','0 0 24 24','st-crown');
   if(fresh&&ctx.stoneDrop)table.classList.add('st-drop');
   grid(8,i=>{
    const v=b[i],here=!lock&&src.has(i),there=dst.includes(i),dark=(i%8+Math.floor(i/8))%2;
    const selected=i===ctx.sel,target=landings.has(i),king=there&&crowns(i),blocked=pending.has(i);
    const gone=victim>=0&&previous?.pending.has(i),old=gone?previous.pieces[i]:i===victim?m.taken:-1;
    const piece=v>=0?token(v%2,v>=2):old>=0?
      '<span class="draughts-taken'+(gone?' st-crossed':'')+'" aria-hidden="true">'+token(old%2,old>=2)+'</span>':king?promotion:'';
    const action=there?(jump?'взять фигуру, '+tag(view(via.get(i)),8):'ход сюда')+(king?', в дамки':''):
      v<0?'пусто':color(v%2)+(v>=2?', дамка':', шашка')+
      (blocked?', уже побита, путь закрыт':selected?', выбрана':here?jump?', нужно бить':', можно выбрать':
       target?landings.get(i).length>1?', показать клетки за фигурой':', можно взять':'');
    const pathMark=trail.has(i)&&!there&&v<0?'<i aria-hidden="true" class="st-step"></i>':'';
    const pos=flipped?'grid-area:'+((view(i)>>3)+1)+' / '+(view(i)%8+1):'';
    return item(tag(view(i),8)+', '+action,i,piece+pathMark,
     'square '+(dark?'dark':'')+(here?' pickable':'')+(there?' option':'')+(selected?' selected':'')+
     (target?' target':'')+(chosen!=null&&(i===chosen||via.get(i)===chosen)?' st-ray':'')+
     (blocked?' st-crossed'+(i===victim?' st-hit':''):'')+
     (king?' st-promote':'')+(i===m.from?' origin':'')+recent(i)+(i===m.last&&m.crowned?' crowned':''),pos,blocked||!(here||there||target));
   });
   if(!lock)stoneDrag(table,ctx,m,re,'.pickable','.option, .target','.stone');
   if(ctx.sel===null){
     tip=jump?'Нужно бить. Выберите фигуру':!m.seq?'Нажмите или перетащите шашку':
       b.includes(p+2)?'Выберите фигуру в белом кольце':p^Number(flipped)?'Выберите шашку. Ход вниз ↓':'Выберите шашку. Ход вверх ↑';
   }else if(jump&&[...landings.values()].some(list=>list.length>1))tip='Выберите точку за фигурой';
   else if(dst.some(crowns))tip=jump?'Взятие с выходом в дамки':'На корону — в дамки';
   else if(jump&&b[ctx.sel]<2&&dst.some(i=>(i-ctx.sel)*(p?1:-1)<0))tip='Можно бить назад · нажмите цель';
   else tip=jump?'Нажмите на цель или точку':'Ходите на жёлтую точку';
   if(ctx.sel===null&&!jump&&!lock){
     const count=m.score[0]+m.score[1],stable=count<=3?10:count<=5?60:120;
     const quiet=count<=3?Infinity:count<=5?30:50;
     const remaining=Math.min(stable-m.stable,quiet-m.quiet);
     if(m.road>0)tip='Большая дорога · '+m.road+' из 5';
     else if(m.bearing>=10)tip='Одинокая дамка · '+m.bearing+' из 15';
     else if(count<=7&&remaining<=4)tip='До ничьей без перемен · '+remaining;
   }
   if(m.finished)menu='<p class="st-result">'+(m.winner===null?(m.drawReason||'Позиция повторилась трижды'):
     m.score.includes(0)?'Взята последняя шашка':'Больше нет доступных ходов')+'</p>';
   onPick=a=>{
     const keyboard=document.activeElement?.matches('#board button:focus-visible');
     const choices=landings.get(a);
     if(choices?.length>1){
       ctx.ray={from:ctx.sel,hit:a};re();
       if(keyboard)table.querySelector('.option.st-ray')?.focus({preventScroll:true});
       return;
     }
     if(choices)a=choices[0];
     if(dst.includes(a))move(ctx,ctx.sel*64+a);
     else if(!forced){ctx.sel=ctx.sel===a?null:a;re()}
     if(keyboard&&!ctx.closed){
       const next=table.querySelector('.option')||table.querySelector('[data-play="'+a+'"]:enabled')||table.querySelector('.pickable');
       next?.focus({preventScroll:true});
     }
   };
 } else if(m.id==='boxes'){
   const gains=Array(40).fill(0);
   for(let i=0;i<16;i++){
    const v=m.squares[i];
    if(v>=0)html+=`<span class="owned c${v}${m.changed.includes(i)?' captured':''}" role="img" aria-label="Квадрат, ${tag(i,4)}, ${color(v)}" style="${point(i%4*25,Math.floor(i/4)*25)}">${xo(v)}</span>`;
    else {
      const empty=squareEdges(i).filter(j=>b[j]<0);
      if(empty.length===1){
       gains[empty[0]]++;
       if(!lock)html+='<span class="box-ready" aria-hidden="true" style="'+point(i%4*25,Math.floor(i/4)*25)+'"></span>';
      }
    }
   }
   for(let i=0;i<40;i++){
    const v=b[i],h=i<20,j=h?i:i-20,x=h?i%4+.5:j%5,y=h?Math.floor(i/4):Math.floor(j/5)+.5;
    const gain=gains[i],badge=gain&&!lock?`<span class="gain">+${gain}</span>`:'';
    html+=item((h?'Горизонталь ':'Вертикаль ')+tag(j,h?4:5)+(gain?', очков '+gain:v>=0?', '+color(v):''),i,badge,'edge '+(h?'horiz':'vert')+(v>=0?' taken c'+v:' c'+p)+(gain?' scoring':'')+recent(i),point(x*25,y*25),v>=0);
   }
   for(let j=0;j<25;j++)html+=`<i class="pin" style="${point(j%5*25,Math.floor(j/5)*25)}"></i>`;
   tip=gains.includes(2)?'Линия с +2 закроет два квадрата':gains.some(Boolean)?'Замкните квадрат, чтобы ходить ещё':'Проведите линию или нажмите на неё';
   onPick=i=>{
     const keyboard=document.activeElement?.matches('.edge:focus-visible');
     move(ctx,i);
     if(keyboard&&!ctx.closed&&!document.querySelector('dialog[open]')){
       const free=[...table.querySelectorAll('.edge:enabled')];
       (free.find(el=>Number(el.dataset.play)>i)||free[0])?.focus({preventScroll:true});
     }
   };
   // Сохраняем нажатие на грань и разрешаем провести её от точки до точки.
   if(!lock){
     let start=null;
     const locate=e=>[(e.clientX-start.rect.left)*4/start.rect.width,(e.clientY-start.rect.top)*4/start.rect.height];
     const pins=()=>table.querySelectorAll('.pin');
     const releasePins=()=>{
       if(!start)return;
       start.first.classList.remove('starting');
       start.end?.classList.remove('ending');start.edge?.classList.remove('tracing');
       for(const el of start.neighbours)el.classList.remove('reachable');
       start=null;
     };
     table.onpointerdown=e=>{
       if(!e.isPrimary||e.button!==0)return;
       releasePins();
       start={rect:table.getBoundingClientRect(),id:e.pointerId};
       const [x,y]=locate(e),a=Math.round(x),b=Math.round(y);
       if(a<0||a>4||b<0||b>4||Math.hypot(a-x,b-y)>.28){start=null;return}
       start.x=a;start.y=b;start.first=pins()[5*b+a];
       start.first.classList.add('starting');
       const points=pins();
       start.neighbours=[];
       for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
         const x=a+dx,y=b+dy;
         if(x<0||x>4||y<0||y>4)continue;
         const i=dy?20+Math.min(y,b)*5+a:4*b+Math.min(a,x);
         if(!legal.includes(i))continue;
         const el=points[5*y+x];
         start.neighbours.push(el);el.classList.add('reachable');
       }
       if(e.target===start.first)start.first.setPointerCapture?.(e.pointerId);
     };
     const trace=e=>{
       const [x,y]=locate(e),a=Math.round(x),b=Math.round(y);
       start.edge?.classList.remove('tracing');start.end?.classList.remove('ending');
       start.edge=null;
       if(a<0||a>4||b<0||b>4||Math.abs(a-start.x)+Math.abs(b-start.y)!==1||Math.hypot(a-x,b-y)>.49)return;
       const i=a===start.x?20+Math.min(b,start.y)*5+a:4*b+Math.min(a,start.x);
       if(!legal.includes(i))return;
       start.end=pins()[5*b+a];start.end.classList.add('ending');
       start.edge=table.querySelector('[data-play="'+i+'"]');start.edge.classList.add('tracing');
     };
     table.onpointermove=e=>{
       if(start?.id!==e.pointerId)return;
       if(e.pointerType==='mouse'&&!(e.buttons&1)){releasePins();return}
       const [x,y]=locate(e);
       if(!start.drag){
         if(Math.hypot(start.x-x,start.y-y)<.32)return;
         start.drag=true;table.setPointerCapture?.(e.pointerId);
       }
       trace(e);
     };
     table.onpointerup=table.onpointercancel=e=>{
       if(start?.id!==e.pointerId)return;
       trace(e);
       const {edge}=start;releasePins();
       if(e.type==='pointerup'&&edge&&!ctx.closed&&!ctx.stale&&key===m.round+'/'+m.seq)move(ctx,Number(edge.dataset.play));
     };
   }
 } else if(m.id==='pairs'){
   const names=['звезда','сердце','алмаз','молния','смайлик','треугольник','цветок','кот'];
   const twins=['вторую звезду','второе сердце','второй алмаз','вторую молнию','второй смайлик','второй треугольник','второй цветок','второго кота'];
   // При выборе второй карты первая уже открыта. На другом устройстве открываются обе.
   const first=ctx.openPairCard,choice=lock?null:ctx.sel;
   ctx.openPairCard=choice;
   // Отмечаем только открытую выигранную пару. После промаха ни подпись,
   // ни выделение, ни фокус не должны указывать на закрытые карты.
   const owner=m.reveal.length?b[m.reveal[0]]:-1;
   if(owner>=0&&choice===null&&!ctx.local&&(owner^m.x)!==ctx.side){
    table.classList.add('line-away');
    lastLine=linePlayer(ctx,owner)+' нашёл пару и ходит ещё';
   }
   if(ctx.peek)table.style.setProperty('--pair-left',Math.max(0,ctx.peekUntil-performance.now())+'ms');
   // Одна и та же рубашка у всех карт. Рисунок попадает в DOM только при открытии.
   const back='<i class="pair-back" aria-hidden="true">'+artSvg(
    '<path d="M32 8A25 25 0 1 0 56 40A21 21 0 0 1 32 8Z" fill="#ffdd61" stroke="#162454" stroke-width="3"/>'+
    '<path d="M11 39Q27 59 53 43A23 23 0 0 1 11 39Z" fill="#fc9f36"/>'+
    '<path d="M12 30Q13 18 26 13" fill="none" stroke="#fff9cd" stroke-width="3.5"/>'+
    '<path d="M42 11Q43 21 54 23Q44 24 42 35Q40 25 30 23Q40 21 42 11Z" fill="#ffeb8c" stroke="#172354" stroke-width="2"/>'+
    '<path d="M55 3L57 8L62 10L57 12L55 17L53 12L48 10L53 8Z" fill="white"/>'+
    '<circle cx="9" cy="10" r="2.2" fill="#b8efff"/><circle cx="57" cy="31" r="2.3" fill="white"/>',
    '0 0 64 64','pair-crest')+'</i>';
   grid(4,i=>{
    const owned=b[i]>=0,selected=choice===i,last=m.reveal.includes(i);
    const peek=ctx.peek&&last,face=owned||selected||peek;
    const flip=face&&first!==i&&(selected||fresh&&last);
    const front=face?'<i class="pair-front" aria-hidden="true">'+artSvg(motif(m.deck[i]),'-25 -25 50 50','motif')+'</i>':'';
    const latest=owned&&last&&choice===null;
    const state=owned?' owned-card c'+b[i]+(latest?' pair-latest':'')+(fresh&&last?' pair-won':''):peek?' pair-peek':selected?' pair-choice':'';
    const label='Карта '+(i+1)+', '+(face?names[m.deck[i]]:'закрыта')+(owned?(latest?', последняя пара · ':', пара · ')+linePlayer(ctx,b[i]):selected?', первая карта':'');
    return item(label,i,(face&&!flip&&!peek?'':back)+front,'memory'+(face?' face':'')+state+(flip?' uncover':''),'',owned||selected);
   });
   tip=ctx.peek?linePlayer(ctx,1-m.turn)+' · карты не совпали':choice===null?'Откройте первую карту':'Найдите '+twins[m.deck[choice]];
   onPick=linePick(table,ctx,a=>{
    if(ctx.sel!==null)return move(ctx,ctx.sel*16+a);
    ctx.sel=a;re();
   });
 } else if(m.id==='nim'){
   const count=ctx.sel===null?0:b[ctx.sel>>3]-ctx.sel%8,total=b.reduce((s,n)=>s+n,0);
   // У каждого ряда своя огранка, чтобы различать ряды и без цвета.
   const cuts=[
    [[0,-21],[17,-10],[17,10],[0,21],[-17,10],[-17,-10]],
    [[-11,-15],[11,-15],[20,-5],[0,19],[-20,-5]],
    [[-9,-18],[9,-18],[16,-11],[16,11],[9,18],[-9,18],[-16,11],[-16,-11]],
    [[0,-20],[19,0],[0,20],[-19,0]]
   ];
   const gems=cuts.map((ring,j)=>{
     const inner=ring.map(([x,y])=>[x*.55,y*.54-2]);
     const outline='M'+ring.join(' ')+'Z';
     const facets=ring.map((a,i)=>{
       const k=(i+1)%ring.length,b=ring[k],shade=a[1]+b[1]<-6?'#fff9':a[0]+b[0]<0?'#fff4':'#15245140';
       return '<path fill="'+shade+'" d="M'+[a,b,inner[k],inner[i]].join(' ')+'Z"/>';
     }).join('');
     return '<path fill="var(--ore)" d="'+outline+'"/>'+facets+
       '<path fill="none" stroke="#162653" stroke-width="2.8" stroke-linejoin="round" d="'+outline+'"/>'+
       '<path class="nim-glint" fill="#fff" d="M-5-13l1.7 5L2-6l-5.3 1.8L-5 2l-1.6-6.2L-12-6l5.4-2Z"/>';
   });
   for(const [j,n] of b.entries()){
    const chosen=ctx.sel!==null&&(ctx.sel>>3)===j;
    html+='<div class="pile'+(chosen?' chosen':'')+(n===0?' depleted':'')+'" style="--ore:'+tones[[3,0,1,2][j]]+'">'+
      '<b class="nim-count" aria-hidden="true">'+(chosen?n-count:n)+'</b>';
    for(let i=0;i<2*j+1;i++){
      const a=j*8+i,active=chosen&&a>=ctx.sel;
      const leaving=fresh&&m.changed.includes(a);
      html+=item('Ряд '+(j+1)+(i<n?', взять '+(n-i)+(active?', выбран':''):', пусто'),a,i<n||leaving?artSvg(gems[j],'-23 -24 46 48',leaving?'motif leaving':'motif'):'',
        'jewel'+(i>=n?' gone':active?' marked':''),'--delay:'+Math.max(0,a-(leaving?m.last:ctx.sel))*28+'ms',i>=n);
    }
    html+='</div>';
   }
   if(!m.finished){
     const take=item('Забрать выбранные','take',count?'Забрать · '+count:'Выберите кристаллы','btn primary','',!count);
     menu=count?'<div class="take-count">'+item('На один меньше','less','−','btn','',count===1)+take+
       item('На один больше','more','+','btn','',ctx.sel%8===0)+'</div>':take;
   }
   tip=count?(count===total?'Последний кристалл принесёт победу':'На поле останется · '+(total-count)):'Берите кристалл и все справа от него';
   onPick=a=>{
      const keyboard=document.activeElement?.matches('button:focus-visible');
      if(a==='take'){
        if(legal.includes(ctx.sel))move(ctx,ctx.sel);
        if(keyboard&&!ctx.closed&&!document.querySelector('dialog[open]'))table.querySelector('.jewel:enabled')?.focus({preventScroll:true});
        return;
      }
      if(a==='less'||a==='more')ctx.sel+=a==='less'?1:-1;
      else ctx.sel=ctx.sel===a?null:a;
      re();
      if(keyboard){
        const next=aid.querySelector('[data-play="'+a+'"]:enabled')||aid.querySelector('[data-play="take"]:enabled')||table.querySelector('[data-play="'+a+'"]');
        next?.focus({preventScroll:true});
      }
   };
 } else if(m.id==='kalah'){
   const bottom=ctx.local?0:ctx.side^m.x;
   const previews=new Map(legal.map(i=>[i,sowPreview(m,i,true)]));
   const extra=legal.filter(i=>previews.get(i).extra);
   const capture=i=>previews.get(i)?.gain||0;
   const pit=i=>{
    const v=b[i],side=i<7?0:1,bank=i%7===6;
    const n=Math.min(12,v),cols=Math.min(n,bank?6:n>9?4:n>4?3:2);
    const across=bank?15:n>9?22:n>4?26:31,down=bank?36:across;
    let seeds='';
    for(let j=0;j<n;j++){
     const row=Math.floor(j/cols),width=Math.min(n-row*cols,cols);
     const x=50+(j%cols-(width-1)/2)*across,y=50+(row-(Math.ceil(n/cols)-1)/2)*down;
     seeds+=`<i style="${point(x,y)};background-color:${tones[(j+i)%6]}"></i>`;
    }
    const bonus=extra.includes(i),gain=capture(i);
    const badge=lock?'':bonus?'<span class="extra-turn">★</span>':gain?'<span class="extra-turn harvest">+'+gain+'</span>':'';
    const landed=m.changed.lastIndexOf(i);
    const what=(bank?'Копилка ':'Лунка '+(i%7+1)+', ')+color(side)+', камней '+v+(bonus?', ещё ход':gain?', захват '+gain:'');
    return item(what,i,`<span class="seeds">${seeds}</span><b>${v}</b>${badge}`,
      'pit c'+side+(bank?' bank':'')+recent(i)+(landed>=0?' sown':'')+(v===0?' empty':''),
      '--seed-size:'+(bank?14:n>9?22:n>4?25:30)+'%;--seed-delay:'+Math.min(440,Math.max(0,landed*45))+'ms',!legal.includes(i));
   };
   for(const who of [bottom^1,bottom]){
    const top=who!==bottom;
    const arr=range(6).map(i=>who*7+(top?5-i:i));
    html+=`<div class="rack c${who}"><strong>${top?'← ':''}${color(who)}${top?'':' →'}</strong>${pit(6+who*7)}</div>`;
    html+='<div class="holes">'+arr.map(pit).join('')+'</div>';
   }
   tip=(p===bottom?'Ход снизу':'Ход сверху')+(extra.length?' · ★ ещё ход':'')+(legal.some(capture)?' · + захват':'');
   if(!lock){
     onPick=i=>{
       const keyboard=document.activeElement?.matches('.pit:focus-visible');
       move(ctx,i);
       if(keyboard&&!ctx.closed&&!document.querySelector('dialog[open]')){
         table.querySelector('.pit:enabled')?.focus({preventScroll:true});
       }
     };
     let held=null,message='';
     const clear=()=>{
       if(!held)return;
       held.removeEventListener('pointerleave',clear);held=null;
       if(ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
       hint.textContent=message;
       table.querySelectorAll('.via,.destination,.opposite').forEach(el=>el.classList.remove('via','destination','opposite'));
     };
     table.onpointerdown=e=>{
       const el=e.target.closest('.pit:enabled');
       if(!el||e.button!==0||!e.isPrimary)return;
       clear();held=el;held.addEventListener('pointerleave',clear,{once:true});
       const i=Number(el.dataset.play),{last,path,gain,extra,finished,score}=previews.get(i);
       message=hint.textContent;
       hint.textContent=finished?'Итог при этом ходе · '+score.join(' : '):
         (gain?'Захват +'+gain:extra?'★ Ещё один ход':'Камней в руке · '+path.length)+' · В копилке будет '+score[p];
       const cell=j=>table.querySelector('[data-play="'+j+'"]');
       for(const j of path)cell(j).classList.add(j===last?'destination':'via');
       if(gain)cell(12-last).classList.add('opposite');
     };
     table.onpointercancel=table.onpointerup=clear;
   }
 }
 if(m.line?.length)html+=streaks(m);
 table.innerHTML=html;aid.innerHTML=menu;
 if(fresh)table.classList.add('played');
 if(m.id==='run')aid.querySelectorAll('.pick button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===ctx.mode)));
 if(fresh&&!globalThis.document?.documentElement?.classList.contains('still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const cell=i=>table.querySelector('[data-play="'+i+'"]');
   if(m.id==='run'&&m.last>=course.wallCode)table.querySelector('.wall:last-child')?.classList.add('placed');
   if(m.from>=0){
     const src=cell(m.from),dst=cell(m.last),piece=dst?.firstElementChild;
     if(piece?.animate&&src){
       const x=src.offsetLeft-dst.offsetLeft,y=src.offsetTop-dst.offsetTop;
       dst.style.zIndex='2';
       const a=piece.animate([
         {transform:`translate(${x}px,${y}px)`},
         {transform:`translate(${x/2}px,${y/2-9}px) scale(1.13)`,offset:.45},
         {transform:'translate(0,0) scale(.96)',offset:.9},
         {transform:'none'}
       ],{duration:270,easing:'ease-in-out'});
       a.onfinish=()=>dst.style.removeProperty('z-index');
     }
   }
   if(m.id==='kalah'){
     const interval=Math.min(65,540/m.changed.length);
     m.changed.forEach((v,i)=>cell(v)?.animate?.([
       {transform:'scale(1)'},{transform:'scale(1.05)',backgroundColor:'#ffdf70'},{transform:'scale(1)'}
     ],{duration:210,delay:i*interval,easing:'ease-out'}));
   }
 }
 const again=m.id==='pairs'?(m.score[0]+m.score[1]===7?'Откройте последнюю пару':'Пара найдена! Ещё один ход'):m.id==='boxes'?'+'+m.changed.length+' · Ещё один ход':'Ещё один ход';
 hint.textContent=m.finished?'':ctx.stale?'Восстанавливаем соединение':ctx.peek?tip:lastLine?lastLine:wait?'Сейчас ход соперника':
   m.note||(m.repeat&&ctx.sel===null?again:tip);
 const respond=e=>{
   const el=e.target.closest('button[data-play]');
   if(!el||el.disabled||lock||key!==m.round+'/'+m.seq||ctx.closed)return;
   const keyCode=el.dataset.play;onPick(/^\d+$/.test(keyCode)?Number(keyCode):keyCode);
 };
 table.onclick=aid.onclick=respond;
}

