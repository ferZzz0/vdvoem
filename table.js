import {range,steps,canWall,course,flips,squareEdges,sowPreview} from './board.js';
import {pawn,tones,artSvg,motif} from './art.js';
import {renderers} from './library.js';
import {chessPiece} from './chess-art.js';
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
// Один ход может завершить сразу две линии. Строим лучи от последнего знака.
function streaks(m){
 const n={xo:3,four:7,five:9}[m.id],rows=m.board.length/n;
 const x=i=>i%n,y=i=>Math.floor(i/n),paths=[];
 const pos=i=>`${(x(i)+.5)*100/n} ${(y(i)+.5)*100/rows}`;
 for(const [a,b] of [[0,1],[1,0],[1,1],[1,-1]]){
   const line=m.line.filter(i=>(x(i)-x(m.last))*a===(y(i)-y(m.last))*b);
   if(line.length>1)paths.push(`<path pathLength="1" d="M${pos(Math.min(...line))}L${pos(Math.max(...line))}"/>`);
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
 const key=m.round+'/'+m.seq,fresh=key!==ctx.key&&m.seq>0;
 if(key!==ctx.key){
   ctx.key=key;ctx.sel=null;ctx.mode=0;ctx.preview=null;
   clearTimeout(ctx.flipTimer);
   ctx.peek=m.id==='pairs'&&m.reveal.length&&m.board[m.reveal[0]]===-1;
   if(ctx.peek){
     const duration=1650;
     ctx.peekUntil=performance.now()+duration;
     ctx.flipTimer=setTimeout(()=>{if(ctx.closed||ctx.key!==key)return;ctx.peek=false;paint(ctx)},duration);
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
 if(['xo','five','flip'].includes(m.id)){
   const n=m.id==='xo'?3:m.id==='five'?9:8;
   grid(n,i=>{
     const mark=b[i],ok=legal.includes(i),fg=mark<0?'':m.id==='xo'?xo(mark):token(mark);
     const gain=m.id==='flip'&&ok?flips(m,i).length:0;
     const what=gain?'перевернуть фишек '+gain:mark<0?'пусто':m.id==='xo'?(mark?'нолик':'крестик'):color(mark);
     const dot=m.id==='five'&&mark<0&&[20,24,40,56,60].includes(i);
     const contents=gain&&!lock?`<span class="gain">+${gain}</span>`:fg;
     return item(tag(i,n)+', '+what,i,contents,'cell'+(m.line?.includes(i)?' hot':'')+recent(i)+(dot?' guide':'')+(m.changed.includes(i)?' turned':''),'',!ok);
   });
   tip=m.id==='flip'?'Число показывает, сколько фишек перевернётся':m.id==='five'?'Соберите пять камней в линию':'Поставьте три знака в ряд';
 } else if(m.id==='four'){
   for(const x of range(7)){
    const col=range(6).map(y=>{
      const i=x+y*7;
      const land=b[i]===-1&&b[i+7]!==-1;
      return `<span class="slot${recent(i)}${land?' land c'+p:''}${m.line?.includes(i)?' hot':''}" style="--fall:${-(y+1)*118}%">${b[i]<0?'':token(b[i])}</span>`
    }).join('');
    html+=item('Столбец '+(x+1)+', свободно '+range(6).filter(y=>b[y*7+x]===-1).length,x,col,'column','',!legal.includes(x));
   }
   tip='Нажмите на столбец, чтобы опустить фишку';
 } else if(m.id==='run'){
   const {size,gaps,joints,wallCode}=course;
   const k=ctx.mode,offset=k===2?joints:0,valid=new Set();
   const jump=i=>![1,size].includes(Math.abs(i-m.pawns[p]));
   let press=null;
   table.style.setProperty('--n',size);
   grid(size,i=>{
     const allowed=k===0&&legal.includes(i),who=m.pawns.indexOf(i);
     const shown=allowed&&!lock;
     const goal=i<size?' to-red':i>=size*gaps?' to-green':'';
     return item(tag(i,size)+(who>=0?', '+color(who):shown?jump(i)?', прыжок':', шаг':''),i,who>=0?figure(who):'',
       'square'+goal+(shown?' can c'+p+(jump(i)?' jump':''):'')+(m.finished&&who===(m.winner^m.x)&&m.winner!==null?' hot':''),'',!allowed);
   });
   const pos=w=>point((w%gaps+1)*100/size,(Math.floor(w%joints/gaps)+1)*100/size);
   const wall=(w,who,preview=false)=>`<span class="wall c${who} ${w<joints?'horiz':'vert'}${preview?' preview'+(valid.has(w)?'':' blocked'):''}" style="${pos(w)}"></span>`;
   m.walls.forEach((v,j)=>html+=wall(v,m.owners[j]));
   if(k&&!lock){
    html+='<div class="wall-dim"></div>';
    for(let i=0;i<joints;i++){
      const w=i+offset,ok=canWall(m,w);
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
      return near(x)+near(y)*gaps+offset;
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
    if(!k)tip=legal.some(jump)?'Кольцо — прыжок через соперника':p?'Идите к нижнему краю ↓':'Идите к верхнему краю ↑';
    else if(!selected)tip='Коснитесь точки или ведите по полю';
    else if(!valid.has(ctx.preview))tip='Здесь нельзя. Переместите стену';
   }
   onPick=a=>{
    if(press?.moved)return;
    if(typeof a==='string'&&a.startsWith('tool')){
      ctx.mode=Number(a.slice(4));
      ctx.preview=ctx.mode&&ctx.preview!==null?ctx.preview%joints+(ctx.mode===1?0:joints):null;re();
    }
    else if(a==='confirm'){if(valid.has(ctx.preview))move(ctx,wallCode+ctx.preview)}
    else if(a>=wallCode){ctx.preview=ctx.preview===a-wallCode?null:a-wallCode;re()}
    else move(ctx,a);
   };
 } else if(m.id==='draughts'){
   const jump=legal.some(a=>Math.abs((a>>6)-a%64)>9);
   const src=new Set(legal.map(a=>a>>6));
   const forced=jump&&src.size===1;
   if(lock)ctx.sel=null;
   else if(forced)ctx.sel=m.lock>=0?m.lock:legal[0]>>6;
   const dst=legal.filter(a=>(a>>6)===ctx.sel).map(a=>a%64);
   const targets=jump?dst.map(a=>(ctx.sel+a)/2):[];
   const crowns=i=>b[ctx.sel]<2&&Math.floor(i/8)===p*7;
   const removed=fresh&&m.taken>=0?(m.from+m.last)/2:-1;
   grid(8,i=>{
    const v=b[i],here=!lock&&src.has(i),there=dst.includes(i),dark=(i%8+Math.floor(i/8))%2;
    const selected=i===ctx.sel,target=targets.includes(i);
    const piece=v>=0?token(v%2,v>=2):i===removed?
      '<span class="draughts-taken" aria-hidden="true">'+token(m.taken%2,m.taken>=2)+'</span>':'';
    const action=there?(jump?'взять фигуру, '+tag((ctx.sel+i)/2,8):'ход сюда')+(crowns(i)?', в дамки':''):
      v<0?'пусто':color(v%2)+(v>=2?', дамка':', шашка')+
      (selected?', выбрана':here?jump?', нужно бить':', можно выбрать':target?', можно взять':'');
    return item(tag(i,8)+', '+action,i,piece,
     'square '+(dark?'dark':'')+(here?' pickable':'')+(there?' option':'')+(selected?' selected':'')+
     (target?' target':'')+(i===m.from?' origin':'')+recent(i)+(i===m.last&&m.crowned?' crowned':''),'',!(here||there));
   });
   if(ctx.sel===null){
     tip=jump?'Нужно бить. Выберите шашку':b.includes(p+2)?'Выберите фигуру в белом кольце':
       p?'Выберите шашку. Ход вниз ↓':'Выберите шашку. Ход вверх ↑';
   }else if(dst.some(crowns))tip=jump?'Взятие с выходом в дамки':'Ход на точку даст дамку';
   else tip=jump?'Для взятия нажмите на точку':'Нажмите на жёлтую точку';
   onPick=a=>{
     const keyboard=document.activeElement?.matches('#board button:focus-visible');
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
    if(v>=0)html+=`<span class="owned c${v}${m.changed.includes(i)?' captured':''}" style="${point(i%4*25,Math.floor(i/4)*25)}">${xo(v)}</span>`;
    else {
      const empty=squareEdges(i).filter(j=>b[j]<0);
      if(empty.length===1)gains[empty[0]]++;
    }
   }
   for(let i=0;i<40;i++){
    const v=b[i],h=i<20,j=h?i:i-20,x=h?i%4+.5:j%5,y=h?Math.floor(i/4):Math.floor(j/5)+.5;
    const gain=gains[i],badge=gain&&!lock?`<span class="gain">+${gain}</span>`:'';
    html+=item((h?'Горизонталь ':'Вертикаль ')+tag(j,h?4:5)+(gain?', очков '+gain:''),i,badge,'edge '+(h?'horiz':'vert')+(v>=0?' taken c'+v:'')+recent(i),point(x*25,y*25),v>=0);
   }
   for(let j=0;j<25;j++)html+=`<i class="pin" style="${point(j%5*25,Math.floor(j/5)*25)}"></i>`;
   tip=gains.some(Boolean)?'Замкните квадрат, чтобы ходить ещё':'Соедините две точки, нажав между ними';
 } else if(m.id==='pairs'){
   const names=['звезда','сердце','алмаз','молния','смайлик','треугольник','цветок','кот'];
   const twins=['вторую звезду','второе сердце','второй алмаз','вторую молнию','второй смайлик','второй треугольник','второй цветок','второго кота'];
   // При выборе второй карты первая уже открыта. На другом устройстве открываются обе.
   const first=ctx.openPairCard;
   ctx.openPairCard=ctx.sel;
   if(ctx.peek)table.style.setProperty('--pair-left',Math.max(0,ctx.peekUntil-performance.now())+'ms');
   grid(4,i=>{
    const owned=b[i]>=0,selected=ctx.sel===i,last=m.reveal.includes(i);
    const peek=ctx.peek&&last,face=owned||selected||peek;
    const flip=first!==i&&(selected||fresh&&last);
    const back='<i class="pair-back" aria-hidden="true">?</i>';
    const front=face?'<i class="pair-front" aria-hidden="true">'+artSvg(motif(m.deck[i]),'-25 -25 50 50','motif')+'</i>':'';
    const state=owned?' owned-card c'+b[i]+(fresh&&last?' pair-won':''):peek?' pair-peek':selected?' pair-choice':'';
    const label='Карта '+(i+1)+', '+(face?names[m.deck[i]]:'закрыта')+(owned?', пара игрока «'+color(b[i])+'»':selected?', первая карта':'');
    return item(label,i,back+front,'memory'+(face?' face':'')+state+(flip?' uncover':''),'',owned||selected);
   });
   tip=ctx.peek?'Пары нет. Запомните карты':ctx.sel===null?'Откройте первую карту':'Найдите '+twins[m.deck[ctx.sel]];
   onPick=a=>{if(ctx.sel===null){ctx.sel=a;re()}else move(ctx,ctx.sel*16+a)};
 } else if(m.id==='nim'){
   for(const [j,n] of b.entries()){
    html+='<div class="pile'+(ctx.sel!==null&&(ctx.sel>>3)===j?' chosen':'')+'">';
    for(let i=0;i<2*j+1;i++){
      const a=j*8+i,active=ctx.sel!==null&&(ctx.sel>>3)===j&&a>=ctx.sel;
      const leaving=fresh&&m.changed.includes(a);
      html+=item('Ряд '+(j+1)+', взять '+Math.max(0,n-i),a,i<n||leaving?artSvg(motif(2).replace(tones[1],tones[[3,0,1,2][j]]),'-23 -24 46 48',leaving?'motif leaving':'motif'):'',
        'jewel'+(i>=n?' gone':active?' marked':''),'',i>=n);
    }
    html+='</div>';
   }
   if(!m.finished){
     const count=ctx.sel===null?0:b[ctx.sel>>3]-ctx.sel%8;
     const take=item('Забрать выбранные','take',count?'Забрать · '+count:'Выберите кристаллы','btn primary','',!count);
     menu=count?'<div class="take-count">'+item('На один меньше','less','−','btn','',count===1)+take+
       item('На один больше','more','+','btn','',ctx.sel%8===0)+'</div>':take;
   }
   tip='Забирайте кристаллы из одного ряда';
   onPick=a=>{
      if(a==='take')return move(ctx,ctx.sel);
      if(a==='less'||a==='more')ctx.sel+=a==='less'?1:-1;
      else ctx.sel=ctx.sel===a?null:a;
      re();
   };
 } else if(m.id==='kalah'){
   const extra=legal.filter(i=>sowPreview(m,i).extra);
   const pit=i=>{
    const v=b[i],side=i<7?0:1,bank=i%7===6;
    let seeds='';
    for(let j=0;j<Math.min(12,v);j++){
     const rad=Math.sqrt(j)*10,a=j*2.4;
     seeds+=`<i style="${point(50+Math.cos(a)*rad,50+Math.sin(a)*rad)};background:${tones[j%6]}"></i>`;
    }
    const bonus=extra.includes(i);
    const star=bonus&&!lock?'<span class="extra-turn">★</span>':'';
    return item((bank?'Копилка ':'Лунка '+(i%7+1)+', ')+color(side)+', камней '+v+(bonus?', ещё ход':''),i,`<span class="seeds">${seeds}</span><b>${v}</b>${star}`,
      'pit c'+side+(bank?' bank':'')+recent(i),'',!legal.includes(i));
   };
   for(const [who,arr] of [[1,[12,11,10,9,8,7]],[0,[0,1,2,3,4,5]]]){
    html+=`<div class="rack c${who}"><strong>${who?'← ':''}${color(who)}${who?'':' →'}</strong>${pit(6+who*7)}</div>`;
    html+='<div class="holes">'+arr.map(pit).join('')+'</div>';
   }
   tip=(p?'Выберите лунку сверху':'Выберите лунку снизу')+(extra.length?' · ★ ещё ход':'');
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
     const visited=[...new Set(m.changed)];
     visited.forEach((v,i)=>cell(v)?.animate?.([{transform:'scale(1)'},{transform:'scale(1.08)',background:'#ffda5b'},{transform:'scale(1)'}],{duration:240,delay:Math.min(i*45,440)}));
   }
 }
 const again=m.id==='pairs'?'Пара найдена! Ещё один ход':m.id==='boxes'?'+'+m.changed.length+' · Ещё один ход':'Ещё один ход';
 hint.textContent=m.finished?'':ctx.stale?'Восстанавливаем соединение':ctx.peek?tip:wait?'Сейчас ход соперника':
   m.note||(m.repeat&&ctx.sel===null?again:tip);
 const respond=e=>{
   const el=e.target.closest('button[data-play]');
   if(!el||el.disabled||lock||key!==m.round+'/'+m.seq||ctx.closed)return;
   const keyCode=el.dataset.play;onPick(/^\d+$/.test(keyCode)?Number(keyCode):keyCode);
 };
 table.onclick=aid.onclick=respond;
}

