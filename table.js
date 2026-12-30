import {range,steps,canWall,course,flips,squareEdges,sowPreview,draughtVictim,draughtStep} from './board.js';
import {pawn,tones,artSvg,motif} from './art.js';
import {renderers} from './library.js';
import {chessPiece} from './chess-art.js';
import {stoneDrag,stoneAim} from './corners.js';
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
function drawnMark(p,fresh){
 const strokes=p?['M40 16a24 24 0 1 1 0 48a24 24 0 1 1 0-48']:['M18 18L62 62','M18 62L62 18'];
 const ink=strokes.map((d,i)=>[24,16].map(width=>
  `<path pathLength="1" d="${d}" stroke-width="${width}" stroke="${width===24?'#152451':p?'#58dfc5':'#ff775b'}" style="--ink-delay:${i*115}ms"/>`
 ).join('')).join('');
 // Эмаль на статичном знаке. После короткой прорисовки остаётся исходный
 // векторный символ без анимированной пунктирной линии.
 const glint=p?'M15 31A27 27 0 0 1 36 13M44 13L46 13.4':'M15 17Q17 12 21 15L33 27M48 27L58 17M15 60L28 47';
 const shade=p?'M30 67A29 29 0 0 0 68 42':'M17 67Q20 68 24 64L40 48L57 65Q61 69 66 66';
 return artSvg(`<g class="line-print"><use href="#i-${p?'o':'x'}mark"/>
   <path d="${shade}" stroke="#16255042" stroke-width="4" fill="none"/>
   <path d="${glint}" stroke="#fff9" stroke-width="3.1" fill="none"/>
  </g>`+(fresh?`<g class="line-ink">${ink}</g>`:''),'0 0 80 80','line-mark');
}
// После перерисовки сохраняем клавиатурный фокус на доступной кнопке.
// В «Четырёх в ряд» тот же столбец часто остаётся доступным.
function focusLine(table,i){
 const available=[...table.querySelectorAll('button[data-play]:enabled')];
 const next=available.find(el=>Number(el.dataset.play)>=i)||available[0];
 next?.focus({preventScroll:true});
 return !!next;
}
function linePick(table,ctx,play){
 return i=>{
  const keyboard=document.activeElement?.matches('#board button:focus-visible');
  play(i);
  if(!keyboard||ctx.closed||document.querySelector('dialog[open]'))return;
  // После промаха передаём клавиатуру с начала поля: не помечаем закрытую карту.
  if(ctx.peek)ctx.pairFocus=0;
  else if(!focusLine(table,i)&&!ctx.match.finished)ctx.lineFocus={round:ctx.match.round,i};
 };
}
const lineWidths={xo:3,four:7,five:9,flip:8,pairs:4};
const linePoint=(i,n)=>'ABCDEFGHI'[i%n]+(1+Math.floor(i/n));
const xoPlaces=['слева вверху','сверху по центру','справа вверху','слева по центру','в центре',
 'справа по центру','слева внизу','снизу по центру','справа внизу'];
function lineAxis(m,row,i){
 const n=lineWidths[m.id],last=m.last;
 const active=last>=0&&i===(row?Math.floor(last/n):last%n);
 const value=row||m.id==='four'?i+1:'ABCDEFGHI'[i];
 return `<span aria-hidden="true" class="line-axis ${m.id}-axis line-${row?'row':'col'} line-${row?'y':'x'}${i}${active?' latest-axis':''}">${value}</span>`;
}
function guideLines(table,button,n,id){
 for(const axis of table.querySelectorAll('.line-axis.aimed'))axis.classList.remove('aimed');
 if(!button){
  table.style.removeProperty('--line-x');table.style.removeProperty('--line-y');
  return;
 }
 const i=+button.dataset.play,x=i%n,y=id==='four'?button.querySelectorAll('.slot:empty').length-1:Math.floor(i/n);
 for(const axis of table.querySelectorAll('.line-x'+x+',.line-y'+y))axis.classList.add('aimed');
 table.style.setProperty('--line-x',x);table.style.setProperty('--line-y',y);
 return y;
}
// Одно нажатие Tab для входа в поле. Стрелки работают и на редкой сетке
// «Реверси», где между соседними доступными кнопками могут быть пропуски.
function lineKeys(table,ctx){
 const {id,round}=ctx.match,n=lineWidths[id];
 const buttons=[...table.querySelectorAll('button[data-play]:enabled')];
 if(!buttons.length)return;
 const pos=b=>+b.dataset.play;
 const axes=!!table.querySelector('.line-axis');
 let active=null;
 const focus=b=>{
  if(active===b)return;
  if(active)active.tabIndex=-1;
  active=b;active.tabIndex=0;
 };
 const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
 function key(e){
  if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  if(e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();return}
  const dir=directions[e.key],i=pos(this);
  let next=e.key==='Home'?buttons[0]:e.key==='End'?buttons.at(-1):null;
  if(!dir&&!next)return;
  e.preventDefault();
  // Вправо и влево перебирают все доступные клетки по порядку, включая
  // изолированные. Вверх и вниз выбирают ближайшую к текущей вертикали.
  if(dir?.[0])next=buttons[buttons.indexOf(this)+dir[0]];
  else if(dir){
   let best=Infinity;
   for(const b of buttons){
    const dx=pos(b)%n-i%n,dy=Math.floor(pos(b)/n)-Math.floor(i/n);
    const along=dy*dir[1],across=Math.abs(dx);
    if(along<=0)continue;
    const score=across*n+along;
    if(score<best){best=score;next=b}
   }
  }
  next?.focus({preventScroll:true});
 }
 for(const b of buttons){
  b.tabIndex=-1;
  b.onkeydown=key;
  b.onfocus=()=>{
   focus(b);
   if(axes&&b.matches(':focus-visible')&&!table.classList.contains('line-hold'))guideLines(table,b,n,id);
  };
  if(axes)b.onblur=()=>{if(!table.classList.contains('line-hold'))guideLines(table,null,n,id)};
 }
 focus(buttons[0]);
 const pending=ctx.lineFocus;
 ctx.lineFocus=null;
 if(pending&&pending.round===round&&document.activeElement===document.body&&!document.querySelector('dialog[open]')){
  focusLine(table,pending.i);
 }
}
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
 if(m.id==='xo')return who+' · '+xoPlaces[i];
 if(m.id==='four')return who+' · столбец '+(i%7+1)+', ряд '+(Math.floor(i/7)+1);
 if(m.id==='five')return who+' · '+linePoint(i,9);
 if(m.repeat){
  const miss=linePlayer(ctx,1-p);
  return miss==='Вы'?'Вы пропускаете ход':miss+' пропускает ход';
 }
 return who+' · '+linePoint(i,8)+' · перевёрнуто '+m.changed.length;
}
function lineSnapshot(ctx,table){
 if(ctx.study||ctx.replay)return !ctx.forward;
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
// Захват на доске направляет системный click в саму доску. Кнопку под
// пальцем определяем в момент отпускания, даже если сдвиг всего 1 пиксель.
function aimAtCell(table,ctx,m,hint){
 const key=ctx.key;
 const current=()=>!ctx.closed&&!ctx.stale&&ctx.match===m&&key===ctx.key;
 let cancel=null;
 table.onpointerdown=e=>{
  if(cancel){cancel();return}
  const first=e.target.closest('button[data-play]');
  if(!e.isPrimary||e.button!==0||!current()||!first||first.disabled)return;
  const captured=e.isTrusted&&typeof table.setPointerCapture==='function';
  if(captured)table.setPointerCapture(e.pointerId);
  const initial=hint.textContent;
  let over=null;
  const axes=!!table.querySelector('.line-axis');
  const n=lineWidths[m.id];
  table.classList.add('line-hold');
  const aim=button=>{
   if(over===button)return;
   over?.classList.remove('line-aim');
   over=button;
   const y=axes?guideLines(table,button,n,m.id):0;
   if(!over){
    hint.textContent=initial;return;
   }
   over.classList.add('line-aim');
   const i=Number(over.dataset.play);
   const x=i%n;
   if(m.id==='xo')hint.textContent=(m.turn?'Нолик':'Крестик')+' · '+xoPlaces[i];
   else if(m.id==='four')hint.textContent='Столбец '+(x+1)+' · ряд '+(y+1);
   else if(m.id==='five')hint.textContent='Поставить камень · '+linePoint(i,9);
   else if(m.id==='flip'){
    const count=over.querySelectorAll('.flip-target').length;
    hint.textContent='Перевернёте '+count+' '+flipNoun(count)+' · '+linePoint(i,8);
   }
  };
  const hit=ev=>{
   const el=table.ownerDocument.elementFromPoint(ev.clientX,ev.clientY)?.closest('button[data-play]');
   return el&&table.contains(el)&&!el.disabled?el:null;
  };
  aim(first);
  table.onpointermove=ev=>{
   if(ev.pointerId!==e.pointerId||!current()||!(ev.buttons&1))return;
   const target=hit(ev);
   table.classList.toggle('line-drag',target!==first);
   aim(target);
  };
  const end=ev=>{
   if(ev.pointerId!==e.pointerId||ev.type==='lostpointercapture'&&ev.target!==table)return;
   cancel=null;
   table.removeEventListener('lostpointercapture',end);
   if(table.onpointerup!==end)return;
   table.onpointermove=table.onpointerup=table.onpointercancel=null;
   table.classList.remove('line-drag','line-hold');aim(null);
   if(captured&&ev.type==='pointerup'&&current())hit(ev)?.click();
  };
  cancel=()=>end({type:'pointercancel',pointerId:e.pointerId});
  table.onpointerup=table.onpointercancel=end;
  if(captured)table.addEventListener('lostpointercapture',end);
 };
}
const flipNoun=k=>k===1?'фишку':k>=2&&k<=4?'фишки':'фишек';
// У карт разный силуэт даже при отключённом цвете. Шаблоны создаются
// один раз и вставляются в поле только при открытии конкретной карты.
const pairWindow=1650;
const pairFaces=(()=>{
 const ink='#172858';
 const path=(d,fill,stroke='none',w=3.6)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
 const shine=d=>path(d,'none','#fff9de',3.3);
 const dot=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
 const lip=d=>path(d,'none',ink,3.2);
 return [
  path('M32 5L40 22L59 24L45 38L49 57L32 48L15 57L19 38L5 24L24 22Z','#ffde48',ink)+
   path('M32 13L32 35L10 26L26 24Z','#fff2ab')+path('M55 26L32 35L46 53L43 37ZM32 35L18 53L32 46Z','#f39a28')+
   dot(33,30,3,'#fffada'),
  path('M32 56C19 46 3 35 6 20Q11 2 28 12L32 17Q44 1 55 15C68 33 43 48 32 56Z','#ff5079',ink)+
   path('M12 33Q31 54 56 24Q55 35 32 53Q16 41 12 33Z','#c93266')+
   shine('M13 24Q13 16 21 16M44 15L46 15'),
  path('M5 24L17 11H47L59 24L32 55Z','#58e5df',ink)+
   path('M9 24L24 24L32 51ZM24 23L32 12L40 23Z','#e7fff8')+
   path('M32 51L40 24H55ZM32 13H46L40 23Z','#1cabd8')+
   path('M7 24H57M17 12L24 24L32 53L40 24L47 12M24 24L32 12L40 24','none',ink,2.1),
  path('M30 6H49L36 24H54L18 58L27 36H11Z','#ffd437',ink)+
   path('M49 26L24 50L31 34L19 33L33 29Z','#ff8527')+shine('M22 28L33 11H39'),
  dot(32,32,26,ink)+dot(32,32,22.4,'#67bdff')+path('M11 37Q37 58 54 29A22 22 0 0 1 11 37','#3180eb')+
   shine('M16 22Q20 15 28 14')+dot(24,30,3.1,ink)+dot(40,30,3.1,ink)+
   path('M22 38Q32 42 42 38Q33 54 22 38','#fff',ink,2.6),
  path('M28 10Q32 3 36 10L59 49Q61 54 55 54H9Q3 54 5 49Z','#b893ff',ink)+
   path('M32 12L56 52L32 38Z','#8866e8')+path('M8 52L32 38L56 52Z','#704ab8')+
   path('M32 23L43 42H21Z','#fdf8ff',ink,2.4)+shine('M13 44L25 23'),
  path('M32 6Q42 6 42 17Q55 12 57 23Q60 30 51 35Q60 44 51 51Q45 57 36 49Q29 62 20 55Q13 50 17 42Q3 42 6 29Q7 22 18 22Q14 9 26 9L29 10Z','#ff84ce',ink)+
   path('M32 12L31 24M52 24L42 28M48 46L41 40M25 51L28 42M13 32L22 32','none','#dc4288',3)+
   dot(32,33,13,ink)+dot(32,33,9.7,'#ffdb4f')+dot(29,30,3,'#fff7b2'),
  path('M10 28L11 7L23 16Q32 13 41 16L53 7L54 28Q63 53 32 56Q1 53 10 28Z','#9ae26d',ink)+
   path('M14 15L20 20L14 23ZM50 15L44 20L50 23Z','#ff8a93')+
   path('M27 17L30 24L33 17L36 24L39 17Q33 15 27 17','#56b264')+
   dot(23,32,3.1,ink)+dot(41,32,3.1,ink)+dot(32,41,9,'#eafdd3')+
   lip('M29 38H35L32 40ZM32 40Q29 45 26 42M32 40Q35 45 38 42M17 38L6 36M17 42L7 44M47 38L58 36M47 42L57 44')
 ].map(svg=>artSvg(svg,'0 0 64 64','motif'));
})();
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
   const restoredPairs=m.id==='pairs'&&!fresh&&!ctx.study&&!ctx.replay;
   ctx.key=key;ctx.sel=null;ctx.mode=0;ctx.preview=null;
   clearTimeout(ctx.flipTimer);
   if(m.id==='pairs')ctx.pairFocus=null;
   ctx.peek=m.id==='pairs'&&!restoredPairs&&m.reveal.length&&m.board[m.reveal[0]]===-1;
   if(ctx.peek&&!ctx.study&&!ctx.replay){
     const duration=pairWindow;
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
     const label=tag(i,n)+(cross?'':', '+linePoint(i,n))+', '+what+(last?', последний ход · '+linePlayer(ctx,mark):turned?', перевёрнута':'')+(hot?', выигрышная линия':'');
     let contents='',style='';
     if(cross&&mark>=0)contents=drawnMark(mark,last&&fresh);
     else if(mark>=0)contents=token(mark);
     else if(gain&&!lock){
      // Подсветка зависит только от удерживаемой кнопки и не меняет позицию.
      contents=`<span class="gain">+${gain}</span>`+changes.map(j=>{
       const [dx,dy]=offset(j,i);
       return `<i class="flip-target" aria-hidden="true" style="transform:translate(${dx*100}%,${dy*100}%)"></i>`;
      }).join('');
     }
     if(!cross){
      const [x,y]=xy(i);
      if(!y)contents+=lineAxis(m,false,x);
      if(!x)contents+=lineAxis(m,true,y);
     }
     if(turned){
      const step=Math.max(...offset(i,m.last).map(Math.abs));
      style='--flip-lag:'+(65+step*45)+'ms';
     }
     return item(label,i,contents,cls,style,!ok);
   });
   if(!lock)aimAtCell(table,ctx,m,hint);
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
    const axis=lineAxis(m,false,x)+(x===0?'<span class="four-rows" aria-hidden="true">'+range(6).map(y=>lineAxis(m,true,y)).join('')+'</span>':'');
    const stack=range(6).map(y=>b[(5-y)*7+x]).filter(v=>v>=0).map(color);
    const status=m.finished?'':free?', фишка упадёт в ряд '+free:', заполнен';
    const last=m.last>=0&&m.last%7===x?', последний ход · '+linePlayer(ctx,b[m.last])+', ряд '+(free+1):'';
    const pieces=stack.length?', снизу вверх · '+stack.join(', '):', пусто';
    html+=item('Столбец '+(x+1)+status+last+pieces,x,axis+col,'column','',!legal.includes(x));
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
   const viewCell=i=>flipped?size*size-1-i:i;
   let press=null;
   table.style.setProperty('--n',size);
   grid(size,slot=>{
     const i=viewCell(slot);
     const allowed=k===0&&legal.includes(i),who=m.pawns.indexOf(i);
     const shown=allowed&&!lock;
     const goal=i<size?' to-red':i>=size*gaps?' to-green':'';
     const finish=shown&&Math.floor(i/size)===p*gaps;
     const marker=who<0?(i===m.from?' departed':''):m.finished?'':who===p?' runner c'+p:' rival';
     return item(tag(slot,size)+(who>=0?', '+color(who):shown?jump(i)?', прыжок':', шаг':'')+(finish?', победа':''),i,who>=0?figure(who):'',
       'square'+goal+marker+(shown?' can c'+p+(jump(i)?' jump':'')+(finish?' goal-step':''):'')+(m.finished&&who===(m.winner^m.x)&&m.winner!==null?' hot':''),'',!allowed);
   });
   // Фишку можно тянуть только с её исходной клетки. Клик по подсвеченной
   // цели работает по-прежнему. И касание, и перенос используют steps().
   if(!k&&!lock){
     table.classList.add('run-free');
     const hit=(e,r)=>{
       const x=Math.floor(size*(e.clientX-r.left-table.clientLeft)/table.clientWidth);
       const y=Math.floor(size*(e.clientY-r.top-table.clientTop)/table.clientHeight);
       return x<0||y<0||x>=size||y>=size?-1:viewCell(y*size+x);
     };
     table.onpointerdown=e=>{
       if(!e.isPrimary||e.button!==0)return;
       const r=table.getBoundingClientRect();
       if(hit(e,r)!==m.pawns[p])return;
       const runner=table.querySelector('.runner');
       press={id:e.pointerId,x:e.clientX,y:e.clientY,r,runner,piece:runner.firstElementChild,tip:hint.textContent};
       table.setPointerCapture?.(e.pointerId);
     };
     table.onpointermove=e=>{
       if(press?.id!==e.pointerId||ctx.closed||ctx.stale)return;
       const dx=e.clientX-press.x,dy=e.clientY-press.y;
       if(!press.moved&&Math.hypot(dx,dy)<5)return;
       press.moved=true;
       const i=hit(e,press.r);
       const limit=table.clientWidth/size*2.35;
       const scale=Math.min(1,limit/Math.max(1,Math.hypot(dx,dy)));
       press.runner.classList.add('run-carry');
       press.piece.style.transform='translate('+dx*scale+'px,'+dy*scale+'px) scale(1.13)';
       if(i===press.over)return;
       press.over=i;press.target?.classList.remove('run-drop');
       const ok=legal.includes(i);
       press.target=ok?table.querySelector('[data-play="'+i+'"]'):null;
       press.target?.classList.add('run-drop');
       hint.textContent=ok?(jump(i)?'Отпустите для прыжка':'Отпустите для шага'):
         i===m.pawns[p]?press.tip:'Отпустите на подсвеченной клетке';
     };
     table.onpointerup=table.onpointercancel=e=>{
       if(press?.id!==e.pointerId)return;
       const held=press;press=null;
       held.runner.classList.remove('run-carry');
       held.piece.style.removeProperty('transform');
       held.target?.classList.remove('run-drop');
       if(ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
       hint.textContent=held.tip;
       const i=hit(e,held.r);
       if(e.type!=='pointerup'||!legal.includes(i))return;
       move(ctx,i);
       // При переносе фишка уже у цели. Не повторяем полёт с начала пути.
       const landed=table.querySelector('[data-play="'+i+'"] .figure');
       landed?.getAnimations?.().forEach(a=>a.finish());
     };
   }
   const pos=w=>{
     const i=joint(w%joints);
     return point((i%gaps+1)*100/size,(Math.floor(i/gaps)+1)*100/size);
   };
   const wallTitle=(w,who)=>(w<joints?'Горизонтальная':'Вертикальная')+' стена, '+tag(joint(w%joints),gaps)+', '+color(who);
   const wall=(w,who,preview=false)=>{
     const title=wallTitle(w,who);
     const state=preview?' preview'+(valid.has(w)?'':' blocked'):m.last===wallCode+w?' latest':'';
     const grip=preview?'<i class="run-grip" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M6 9l-3 3 3 3m3 3 3 3 3-3m3-9 3 3-3 3"/></svg></i>':'';
     return `<span class="wall c${who} ${w<joints?'horiz':'vert'}${state}" style="${pos(w)}" role="img" aria-label="${title}">${grip}</span>`;
   };
   m.walls.forEach((v,j)=>html+=wall(v,m.owners[j]));
   if(k&&!lock){
    table.classList.add(k===1?'run-horizontal':'run-vertical');
    html+='<div class="wall-dim"></div>';
    for(let i=0;i<joints;i++){
      const w=joint(i)+offset,ok=canWall(m,w);
      if(ok)valid.add(w);
      html+=item((w<joints?'Горизонтальная':'Вертикальная')+' стена, '+tag(i,gaps)+(w===ctx.preview?', выбрана':''),wallCode+w,'','anchor'+(ok?' valid':'')+(w===ctx.preview?' selected':''),pos(w),!ok);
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
      const w=locate(e),{left,right,top,bottom}=press.rect;
      const outside=e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom;
      if(w===press.w&&outside===press.outside)return;
      press.w=w;press.outside=outside;
      // Не перестраиваем поле до отпускания, иначе Safari теряет захват.
      if(!table.querySelector('.wall.preview'))table.insertAdjacentHTML('beforeend',wall(w,p,true));
      const preview=table.lastElementChild;
      preview.style.cssText=pos(w);
      preview.setAttribute?.('aria-label',wallTitle(w,p));
      preview.classList.toggle('pivot',false);
      preview.classList.add('dragging');
      preview.classList.toggle('blocked',!valid.has(w));
      preview.classList.toggle('outside',outside);
      const msg=outside?'Перенос отменится':valid.has(w)?'Отпустите и подтвердите':'Здесь нельзя ставить стену';
      const button=aid.querySelector('.wall-ok');
      if(button)button.textContent=msg;else hint.textContent=msg;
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
    const icon=d=>'<svg class="run-tool" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
    const labels=[k?icon('M6 6l12 12M18 6 6 18')+'Отмена':'Шаг','Стена <i class="h-fence"></i>','Стена <i class="v-fence"></i>'];
    const names=[k?'Отменить выбор стены и вернуться к шагу':'Шаг','Горизонтальная стена','Вертикальная стена'];
    if(selected){
      labels[3-k]=icon('M19 11a7 7 0 1 1-3-5.7L20 9M20 3v6h-6')+'Повернуть';
      names[3-k]=k===1?'Повернуть вертикально':'Повернуть горизонтально';
    }
    menu='<div class="pick'+(k?' run-setting':'')+'">'+labels.map((v,i)=>item(names[i],'tool'+i,v,k===i?'active':i===0?'run-cancel':selected?'run-pivot':'','',i>0&&m.stock[p]===0)).join('')+'</div>';
    if(selected&&valid.has(ctx.preview))menu+=item('Поставить стену','confirm',icon('M4 12l5 5L20 6')+'Поставить стену','btn primary wall-ok');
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
   const via=new Map(),landings=new Map(),continuations=new Set();
   if(jump)for(const to of dst){
     const hit=draughtVictim(b,ctx.sel,to);
     via.set(to,hit);
     if(!landings.has(hit))landings.set(hit,[]);
     landings.get(hit).push(to);
     // Только один прыжок вперёд и только на копии. В том числе учитываем
     // превращение на последней линии и преграды из уже побитых фигур.
     const preview={board:b.slice(),turn:p,quiet:m.quiet,captured:m.captured.slice()};
     if(draughtStep(preview,ctx.sel*64+to).length)continuations.add(to);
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
   const emblem='<path d="M2 6 8 10 12 4 16 10 22 6 19 20H5Z" fill="#ffdf56" stroke="#142451" stroke-width="1.9"/>'+
     '<path d="M5.5 16h13l-.5 3H6Z" fill="#ed921b" stroke="none"/>'+
     '<path d="M6 15.5h12" stroke="#fff9bd" stroke-width="1.3"/>'+
     '<path d="m12 9 2 3-2 2-2-2Z" fill="#85451a" stroke="none"/>';
   const crown=artSvg(emblem,'0 0 24 24','crown'),promotion=artSvg(emblem,'0 0 24 24','st-crown');
   const disc=v=>v<2?token(v):'<span class="stone c'+(v%2)+' st-king">'+crown+'</span>';
   const coord=i=>'abcdefgh'[i%8]+(8-(i>>3));
   if(fresh&&ctx.stoneDrop)table.classList.add('st-drop');
   grid(8,i=>{
    const v=b[i],here=!lock&&src.has(i),there=dst.includes(i),dark=(i%8+Math.floor(i/8))%2;
    const selected=i===ctx.sel,target=landings.has(i),king=there&&crowns(i),blocked=pending.has(i);
    const gone=victim>=0&&previous?.pending.has(i),old=gone?previous.pieces[i]:i===victim?m.taken:-1;
    const piece=v>=0?disc(v):old>=0?
      '<span class="draughts-taken'+(gone?' st-crossed':'')+'" aria-hidden="true">'+disc(old)+'</span>':king?promotion:'';
    const more=continuations.has(i);
    const action=there?(jump?'взять фигуру на '+coord(via.get(i)):'ход сюда')+(king?', в дамки':'')+(more?', затем продолжить бой':''):
      v<0?'пусто':color(v%2)+(v>=2?', дамка':', шашка')+
      (blocked?', уже побита, путь закрыт':selected?', выбрана':here?jump?', нужно бить':', можно выбрать':
       target?landings.get(i).length>1?', показать клетки за фигурой':', можно взять':'');
    const pathMark=trail.has(i)&&!there&&v<0?'<i aria-hidden="true" class="st-step"></i>':'';
    const j=view(i),square=coord(i);
    const marks=(j>=56?'<span class="file" aria-hidden="true">'+square[0]+'</span>':'')+
      (j%8===0?'<span class="rank" aria-hidden="true">'+square[1]+'</span>':'');
    const pos=flipped?'grid-area:'+((j>>3)+1)+' / '+(j%8+1):'';
    return item(tag(j,8)+', '+square+', '+action,i,piece+pathMark+marks,
     'square '+(dark?'dark':'')+(here?' pickable':'')+(there?' option':'')+(selected?' selected':'')+
     (target?' target':'')+(chosen!=null&&(i===chosen||via.get(i)===chosen)?' st-ray':'')+
     (blocked?' st-crossed'+(i===victim?' st-hit':''):'')+(more?' st-continue':'')+
     (king?' st-promote':'')+(i===m.from?' origin':'')+recent(i)+(i===m.last&&m.crowned?' crowned':''),pos,blocked||!(here||there||target));
   });
   if(!lock&&dst.length){
     const start=ctx.sel;
     const center=i=>[100*(view(i)%8)+50,100*(view(i)>>3)+50].join(',');
     const ray=(end,kind='')=>'<polyline class="'+kind+'" points="'+center(start)+' '+center(end)+'"/>';
     // Для дамки один отрезок указывает направление всех вариантов после
     // взятия. При наведении оставляем акцент на конкретной клетке.
     const beams=[...landings].map(([hit,list])=>{
       const end=list.reduce((a,b)=>Math.abs(a-start)>Math.abs(b-start)?a:b);
       return ray(end,hit===chosen?'st-beam-on':'');
     }).join('');
     html+=artSvg('<g class="st-beams">'+beams+'</g><g class="st-sight"></g>','0 0 800 800','st-guide');
     let message;
     stoneAim(table,'button.option,button.target',i=>{
       const preview=table.querySelector('.st-sight');
       if(!preview)return;
       message??=hint.textContent;
       preview.innerHTML='';
       if(i<0){hint.textContent=message;return}
       const choices=landings.get(i);
       if(choices?.length>1)hint.textContent='Выберите точку за '+coord(i);
       else{
         const end=choices?.[0]??i;
         preview.innerHTML=ray(end);
         hint.textContent=coord(start)+(jump?' × ':' → ')+coord(end)+
           (continuations.has(end)?' · бой продолжится':crowns(end)?' · в дамки':jump?' · взятие':'');
       }
     });
   }
   if(!lock)stoneDrag(table,ctx,m,re,'.pickable','.option, .target','.stone');
   // У дамки несколько клеток за одной фигурой. После выбора жертвы
   // поясняем именно её варианты, не отвлекая на соседнюю диагональ.
   const options=landings.get(chosen)||dst;
   const more=options.filter(i=>continuations.has(i));
   if(ctx.sel===null){
     tip=jump?'Нужно бить. Выберите фигуру':!m.seq?'Нажмите или перетащите шашку':
       b.includes(p+2)?'Выберите фигуру в белом кольце':p^Number(flipped)?'Выберите шашку. Ход вниз ↓':'Выберите шашку. Ход вверх ↑';
   }else if(more.length&&more.length<options.length){
     lastLine=more.length===1?'С '+coord(more[0])+' бой продолжится':'Двойное кольцо — ещё взятие';
   }else if(chosen!=null)lastLine='Выберите точку за '+coord(chosen);
   else if(jump&&[...landings.values()].some(list=>list.length>1))lastLine='Выберите точку за фигурой';
   else if(dst.some(crowns))tip=continuations.size?'В дамки и дальше в бой':jump?'Взятие с выходом в дамки':'На корону — в дамки';
   else if(jump&&b[ctx.sel]<2&&dst.some(i=>(i-ctx.sel)*(p?1:-1)<0))tip='Бой назад · нажмите на цель';
   else tip=jump?'Бейте через отмеченную фигуру':'Ходите на жёлтую точку';
   if(ctx.sel===null&&!jump&&!lock){
     const count=m.score[0]+m.score[1],stable=count<=3?10:count<=5?60:120;
     const quiet=count<=3?Infinity:count<=5?30:50;
     const remaining=Math.min(stable-m.stable,quiet-m.quiet);
     if(m.road>0)tip='Большая дорога · '+m.road+' из 5';
     else if(m.bearing>=10)tip='Одинокая дамка · '+m.bearing+' из 15';
     else if(count<=7&&remaining<=4)tip='До ничьей без перемен · '+remaining;
   }
   if(m.finished)menu='<p class="st-result">'+(m.winner===null?(m.drawReason||'Позиция повторилась трижды'):
     m.score.includes(0)?m.taken>=2?'Взята последняя дамка':'Взята последняя шашка':'Больше нет доступных ходов')+'</p>';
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
   if(!lock)html+='<i class="box-beam c'+p+'" aria-hidden="true" hidden></i>';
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
       start.beam.hidden=true;
       if(!ctx.closed&&!ctx.stale&&key===m.round+'/'+m.seq)hint.textContent=start.message;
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
       start.message=hint.textContent;
       start.beam=table.querySelector('.box-beam');
       start.beam.style.cssText=point(a*25,b*25);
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
       start.edge=null;start.beam.hidden=true;
       const dx=x-start.x,dy=y-start.y,dist=Math.hypot(dx,dy);
       // До захвата соседней точки рисуем свободный конец за пальцем.
       // Диагональ или промах не выбирают случайную сторону квадрата.
       hint.textContent=start.message;
       if(a<0||a>4||b<0||b>4||Math.abs(a-start.x)+Math.abs(b-start.y)!==1||Math.hypot(a-x,b-y)>.49){
         if(start.drag&&dist>.1&&dist<1.4){
           start.beam.hidden=false;
           start.beam.style.width=25*Math.min(dist,1)+'%';
           start.beam.style.transform='translateY(-50%) rotate('+Math.atan2(dy,dx)+'rad)';
           if(dist>.7)hint.textContent='Только по горизонтали или вертикали';
         }
         return;
       }
       const i=a===start.x?20+Math.min(b,start.y)*5+a:4*b+Math.min(a,start.x);
       if(!legal.includes(i)){hint.textContent='Эта линия уже есть';return}
       start.end=pins()[5*b+a];start.end.classList.add('ending');
       start.edge=table.querySelector('[data-play="'+i+'"]');start.edge.classList.add('tracing');
       hint.textContent=gains[i]?('+'+gains[i]+' · Ещё один ход'):'Отпустите, чтобы провести линию';
     };
     table.onpointermove=e=>{
       if(start?.id!==e.pointerId)return;
       if(e.pointerType==='mouse'&&!(e.buttons&1)){releasePins();return}
       const [x,y]=locate(e);
       if(!start.drag){
         if(Math.hypot(start.x-x,start.y-y)<.15)return;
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
   if(ctx.peek){
    // В состоянии матча очередь уже сменилась, но доска ещё закрыта
    // для ввода. Призыв к следующему ходу вернётся с обычной перерисовкой.
    if(!ctx.stale)$('turn').textContent='Запомните карты';
    table.style.setProperty('--pair-window',pairWindow+'ms');
    if(ctx.peekUntil)table.style.setProperty('--pair-left',Math.max(0,ctx.peekUntil-performance.now())+'ms');
   }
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
    const order=peek?'<b class="pair-order">'+(m.reveal[0]===i?1:2)+'</b>':'';
    const front=face?'<i class="pair-front" aria-hidden="true">'+pairFaces[m.deck[i]]+order+'</i>':'';
    const latest=owned&&last&&choice===null;
    const point=latest&&fresh&&m.reveal[1]===i?'<b class="pair-plus" aria-hidden="true">+1</b>':'';
    const state=owned?' owned-card c'+b[i]+(latest?' pair-latest':'')+(fresh&&last?' pair-won':''):peek?' pair-peek':selected?' pair-choice':'';
    const label='Карта '+(i+1)+', '+(face?names[m.deck[i]]:'закрыта')+(owned?(latest?', последняя пара · ':', пара · ')+linePlayer(ctx,b[i]):selected?', первая карта':'');
    return item(label,i,(face&&!flip&&!peek?'':back)+front+point,'memory'+(face?' face':'')+state+(flip?' uncover':''),'',owned||selected);
   });
   tip=ctx.peek?linePlayer(ctx,1-m.turn)+' · карты не совпали':choice===null?'Откройте первую карту':'Найдите '+twins[m.deck[choice]];
   if(!lock)aimAtCell(table,ctx,m,hint);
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
   const gems=cuts.map(ring=>{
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
   tip=count?(count===total?'Последний кристалл принесёт победу':'На поле останется · '+(total-count)):'Нажмите или проведите по ряду';
   let slide=null;
   if(!lock){
     // При движении не пересоздаём нажатую кнопку. Отпускание лишь выбирает
     // кристаллы, как при обычном касании, а ход по-прежнему подтверждается.
     table.onpointerdown=e=>{
       const jewel=e.target.closest('.jewel:enabled');
       if(!jewel||!e.isPrimary||e.button!==0)return;
       const pile=jewel.parentElement,items=[...pile.querySelectorAll('.jewel:enabled')];
       const rect=items[0].getBoundingClientRect();
       slide={id:e.pointerId,x:e.clientX,y:e.clientY,pile,items,rect,base:Number(items[0].dataset.play)};
     };
     const choose=e=>{
       const {rect,items,pile,base}=slide;
       const index=Math.floor((e.clientX-rect.left)/rect.width);
       const inside=e.clientY>=rect.top&&e.clientY<=rect.bottom&&index>=0&&index<items.length;
       const value=inside?base+index:null;
       if(value===slide.value)return;
       slide.value=value;
       pile.classList.toggle('chosen',inside);
       items.forEach((item,i)=>item.classList.toggle('marked',inside&&i>=index));
       pile.querySelector('.nim-count').textContent=String(inside?index:items.length);
       const n=items.length-index;
       hint.textContent=inside?'Выбрано · '+n+' из '+items.length:'Выбор останется прежним';
       const take=aid.querySelector('[data-play="take"]');
       take.textContent=inside?'Забрать · '+n:'Отмена';
       take.disabled=true;
     };
     table.onpointermove=e=>{
       if(slide?.id!==e.pointerId||ctx.closed||ctx.stale)return;
       if(!slide.drag){
         if(Math.hypot(e.clientX-slide.x,e.clientY-slide.y)<6)return;
         slide.drag=true;table.setPointerCapture?.(e.pointerId);
         table.classList.add('nim-sliding');
         table.querySelector('.pile.chosen')?.classList.remove('chosen');
         table.querySelectorAll('.jewel.marked').forEach(el=>el.classList.remove('marked'));
         table.querySelectorAll('.nim-count').forEach((el,i)=>el.textContent=String(b[i]));
       }
       choose(e);
     };
     table.onpointerup=table.onpointercancel=e=>{
       if(slide?.id!==e.pointerId)return;
       if(!slide.drag||ctx.closed||ctx.stale||key!==m.round+'/'+m.seq){slide=null;return}
       if(e.type==='pointerup'){
         choose(e);
         if(slide.value!==null)ctx.sel=slide.value;
       }
       slide=null;re();
     };
   }
   onPick=a=>{
      if(slide?.drag)return;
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
   const stones=['#59d9c5','#ffc952','#63baff','#fff1c8','#ff8165'];
   const beat=Math.min(92,680/Math.max(1,m.changed.length));
   const pit=i=>{
    const v=b[i],side=i<7?0:1,bank=i%7===6;
    // В небольшой лунке раскладываем камешки кольцом. При полном круге и в
    // копилке добавляем ряды, чтобы число видимых камней совпадало со счётом.
    const ring=!bank&&v<=8,cols=Math.max(1,Math.ceil(Math.sqrt(v*(bank?2.75:1))));
    const rows=Math.max(1,Math.ceil(v/cols));
    const scale=ring?[0,45,37,34,32,28,26,25,23][v]:bank?Math.min(16,87/cols,26/rows):87/cols;
    let seeds='';
    for(let j=0;j<v;j++){
     let x=50,y=50;
     if(ring){
       const count=v>=6?v-1:v,r=v===1||j===count?0:v<4?23:v===4?26:31;
       const angle=j*2*Math.PI/count+(v===4?Math.PI/4:0)+.17*(i%3-1);
       x+=Math.cos(angle)*r;y+=Math.sin(angle)*r;
     }else{
       const row=Math.floor(j/cols),width=Math.min(v-row*cols,cols);
       x+=(j%cols-(width-1)/2)*(bank?Math.min(18,90/cols):90/cols);
       y+=(row-(rows-1)/2)*90/rows;
     }
     seeds+='<i style="'+point(+x.toFixed(2),+y.toFixed(2))+';background-color:'+stones[(j*3+i)%stones.length]+'"></i>';
    }
    const bonus=extra.includes(i),gain=capture(i);
    const badge=lock?'':bonus?'<span class="extra-turn">★</span>':gain?'<span class="extra-turn harvest">+'+gain+'</span>':'';
    const landed=m.changed.lastIndexOf(i);
    const what=(bank?'Копилка ':'Лунка '+(i%7+1)+', ')+color(side)+', камней '+v+(bonus?', ещё ход':gain?', захват '+gain:'');
    return item(what,i,`<span class="seeds">${seeds}</span><b>${v}</b>${badge}`,
      'pit c'+side+(bank?' bank':'')+recent(i)+(landed>=0?' sown':'')+(v===0?' empty':''),
      '--seed-size:'+scale+'%;--seed-delay:'+Math.max(0,(landed+.75)*beat)+'ms',!legal.includes(i));
   };
   for(const who of [bottom^1,bottom]){
    const top=who!==bottom;
    const arr=range(6).map(i=>who*7+(top?5-i:i));
    html+=`<div class="rack c${who}${!m.finished&&p===who?' kalah-active':''}"><strong>${top?'← ':''}${color(who)}${top?'':' →'}</strong>${pit(6+who*7)}</div>`;
    html+='<div class="holes">'+arr.map(pit).join('')+'</div>';
   }
   html+='<svg class="kalah-maple" viewBox="0 0 360 320" preserveAspectRatio="none" aria-hidden="true">'+
    range(18).map(i=>'<path d="M-5 '+(i*18+5)+'q'+(52+i%4*11)+' '+(i%3*9-9)+' 136 0t135 0t120 -4"/>').join('')+
    '<path d="M-2 151q41 11 124 1t154 6t94-3M-4 169q80 6 137-3t155 6t83-4M108 157q48-10 87 1t-36 6q-86 2-51-7Z"/></svg>';
   tip=(p===bottom?'Ход снизу':'Ход сверху')+(extra.length?' · ★ ещё ход':'')+(legal.some(capture)?' · + захват':'');
   if(!lock){
     let held=null,cancelled=false;
     onPick=i=>{
       const keyboard=document.activeElement?.matches('.pit:focus-visible');
       if(cancelled&&!keyboard){cancelled=false;return}
       move(ctx,i);
       if(keyboard&&!ctx.closed&&!document.querySelector('dialog[open]')){
         table.querySelector('.pit:enabled')?.focus({preventScroll:true});
       }
     };
     const clear=()=>{
       if(!held)return;
       const {message}=held;held=null;
       if(ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
       hint.textContent=message;
       table.querySelectorAll('.via,.destination,.opposite,.kalah-source').forEach(el=>{
         el.classList.remove('via','destination','opposite','kalah-source');
         el.style.removeProperty('--trail-delay');
       });
     };
     table.onpointerdown=e=>{
       const el=e.target.closest('.pit:enabled');
       if(!el||e.button!==0||!e.isPrimary)return;
       clear();cancelled=false;
       held={id:e.pointerId,rect:el.getBoundingClientRect(),message:hint.textContent};
       el.setPointerCapture?.(e.pointerId);
       el.classList.add('kalah-source');
       const i=Number(el.dataset.play),{last,path,gain,extra,finished,score}=previews.get(i);
       hint.textContent=finished?'Итог при этом ходе · '+score.join(' : '):
         (gain?'Захват +'+gain:extra?'★ Ещё один ход':'Камней в руке · '+path.length)+' · В копилке будет '+score[p];
       const cell=j=>table.querySelector('[data-play="'+j+'"]');
       path.forEach((j,k)=>{
         const pit=cell(j);
         pit.classList.add(j===last?'destination':'via');
         pit.style.setProperty('--trail-delay',Math.min(230,k*34)+'ms');
       });
       if(gain)cell(12-last).classList.add('opposite');
     };
     table.onpointermove=table.onpointercancel=table.onpointerup=e=>{
       if(held?.id!==e.pointerId)return;
       const {left,right,top,bottom}=held.rect;
       cancelled=e.type==='pointercancel'||e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom;
       if(cancelled||e.type==='pointerup')clear();
     };
   }
 }
 if(m.line?.length)html+=streaks(m);
 table.innerHTML=html;aid.innerHTML=menu;
 if(fresh)table.classList.add('played');
 if(lineWidths[m.id]&&!lock)lineKeys(table,ctx);
 if(m.id==='run'){
   aid.querySelectorAll('.pick button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===ctx.mode)));
   if(ctx.mode&&!lock){
     // Обходим стыки в порядке показа. На втором телефоне этот порядок
     // обратный игровым кодам. Стрелки работают и после выбора стены.
     const anchors=[...table.querySelectorAll('.anchor')],width=course.gaps;
     const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
     const navigate=e=>{
       if(e.altKey||e.ctrlKey||e.metaKey||ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
       if(e.key==='Escape'){e.preventDefault();onPick('tool0');return}
       if(ctx.preview!==null&&['r','к'].includes(e.key.toLowerCase())){
         e.preventDefault();if(!e.repeat)onPick('tool'+(3-ctx.mode));return;
       }
       if(!Array.isArray(arrows[e.key]))return;
       const selected=ctx.preview!==null;
       const from=selected?anchors.findIndex(el=>el.classList.contains('selected')):anchors.indexOf(e.currentTarget);
       if(from<0)return;
       e.preventDefault();
       const [dx,dy]=arrows[e.key];
       for(let x=from%width+dx,y=Math.floor(from/width)+dy;x>=0&&y>=0&&x<width&&y<width;x+=dx,y+=dy){
         const next=anchors[y*width+x];
         if(next.disabled)continue;
         if(selected)onPick(Number(next.dataset.play));else next.focus({preventScroll:true});
         break;
       }
     };
     for(const el of [...anchors,...aid.querySelectorAll('button')])el.onkeydown=navigate;
   }
 }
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
   if(m.id==='kalah'&&m.changed.length&&table.animate){
     // Один камешек проходит по реальной последовательности лунок.
     // Координаты берём после раскладки, включая разворот для второго игрока.
     const rect=table.getBoundingClientRect();
     const centres=range(14).map(i=>{
       const r=cell(i).querySelector('.seeds').getBoundingClientRect();
       return [r.left+r.width/2-rect.left-table.clientLeft,r.top+r.height/2-rect.top-table.clientTop];
     });
     const bead=document.createElement('i');
     bead.className='kalah-flight';bead.setAttribute('aria-hidden','true');
     const frame=(x,y,s)=>({transform:'translate('+x+'px,'+y+'px) translate(-50%,-50%) scale('+s+')'});
     let [x,y]=centres[m.changed[0]-1];
     const frames=[frame(x,y,.8)];
     for(const i of m.changed){
       const [u,v]=centres[i];
       frames.push(frame((x+u)/2,(y+v)/2-10,1.15),frame(u,v,.85));
       x=u;y=v;
     }
     table.append(bead);
     const flight=bead.animate(frames,{duration:Math.min(680,92*m.changed.length)});
     flight.onfinish=flight.oncancel=()=>bead.remove();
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

