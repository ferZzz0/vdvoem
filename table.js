import {range,steps,canWall,course} from './board.js';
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
   if(ctx.peek)ctx.flipTimer=setTimeout(()=>{if(ctx.closed)return;ctx.peek=false;paint(ctx)},1650);
 }
 const wait=!ctx.local&&ctx.side!==m.next,lock=m.finished||ctx.stale||wait||ctx.peek;
 const b=m.board;
 let html='',menu='',tip='',onPick=a=>move(ctx,a);
 table.className='table '+m.id;
 table.removeAttribute('style');
 table.onclick=aid.onclick=null;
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
     const what=mark<0?'пусто':m.id==='xo'?(mark?'нолик':'крестик'):color(mark);
     return item(tag(i,n)+', '+what,i,fg,'cell'+(m.line?.includes(i)?' hot':'')+recent(i)+(m.id==='flip'&&ok&&!wait?' option':'')+(m.changed.includes(i)?' turned':''),'',!ok);
   });
   tip=m.id==='flip'?'Выберите точку, чтобы перевернуть фишки':m.id==='five'?'Соберите пять камней в линию':'Поставьте три знака в ряд';
 } else if(m.id==='four'){
   for(const x of range(7)){
    const col=range(6).map(y=>{
      const i=x+y*7;
      return `<span class="slot${recent(i)}${m.line?.includes(i)?' hot':''}" style="--fall:${-(y+1)*118}%">${b[i]<0?'':token(b[i])}</span>`
    }).join('');
    html+=item('Столбец '+(x+1)+', свободно '+range(6).filter(y=>b[y*7+x]===-1).length,x,col,'column','',!legal.includes(x));
   }
   tip='Нажмите на столбец, чтобы опустить фишку';
 } else if(m.id==='run'){
   const {size,gaps,joints,wallCode}=course;
   const k=ctx.mode;
   table.style.setProperty('--n',size);
   grid(size,i=>{
     const valid=k===0&&legal.includes(i),who=m.pawns.indexOf(i);
     const shown=valid&&!wait&&!ctx.stale&&!m.finished;
     const goal=i<size?' to-red':i>=size*gaps?' to-green':'';
     return item(tag(i,size)+(who>=0?', '+color(who):shown?', шаг':''),i,who>=0?figure(who):'',
       'square'+goal+(shown?' can c'+p:'')+(m.finished&&who===(m.winner^m.x)&&m.winner!==null?' hot':''),'',!valid);
   });
   const pos=w=>point((w%gaps+1)*100/size,(Math.floor(w%joints/gaps)+1)*100/size);
   const wall=(w,who,preview=false)=>`<span class="wall c${who} ${w<joints?'horiz':'vert'}${preview?' preview':''}" style="${pos(w)}"></span>`;
   m.walls.forEach((v,j)=>html+=wall(v,m.owners[j]));
   if(k&&!lock){
    html+='<div class="wall-dim"></div>';
    for(let i=0;i<joints;i++){
      const w=i+(k===1?0:joints),ok=canWall(m,w);
      html+=item((w<joints?'Горизонтальная':'Вертикальная')+' стена, '+tag(i,gaps),wallCode+w,'','anchor'+(ok?' valid':'')+(w===ctx.preview?' selected':''),pos(w),!ok);
    }
    if(ctx.preview!==null)html+=wall(ctx.preview,p,true);
   }
   if(!m.finished){
    const labels=['Шаг','Стена <i class="h-fence"></i>','Стена <i class="v-fence"></i>'];
    const names=['Шаг','Горизонтальная стена','Вертикальная стена'];
    menu='<div class="pick">'+labels.map((v,i)=>item(names[i],'tool'+i,v,k===i?'active':'','',i>0&&m.stock[p]===0)).join('')+'</div>';
    if(k&&ctx.preview!==null&&!lock)menu+=item('Поставить стену','confirm','Поставить стену','btn primary wall-ok');
    tip=k===0?(p?'Идите к нижнему краю ↓':'Идите к верхнему краю ↑'):ctx.preview===null?'Выберите стык для стены':'';
   }
   onPick=a=>{
    if(typeof a==='string'&&a.startsWith('tool')){ctx.mode=Number(a.slice(4));ctx.preview=null;re()}
    else if(a==='confirm'&&ctx.preview!==null)move(ctx,wallCode+ctx.preview);
    else if(a>=wallCode){ctx.preview=ctx.preview===a-wallCode?null:a-wallCode;re()}
    else move(ctx,a);
   };
 } else if(m.id==='draughts'){
   const jump=legal.some(a=>Math.abs((a>>6)-a%64)>9);
   if(m.lock>=0)ctx.sel=m.lock;
   const src=legal.map(a=>a>>6);
   const dst=legal.filter(a=>(a>>6)===ctx.sel).map(a=>a%64);
   grid(8,i=>{
    const v=b[i],here=src.includes(i),there=dst.includes(i),dark=(i%8+Math.floor(i/8))%2;
    return item(tag(i,8)+(v<0?there?', сюда':', пусто':', '+color(v%2)+(v>=2?', дамка':'')),i,v>=0?token(v%2,v>=2):'',
     'square '+(dark?'dark':'')+(here&&!lock?' pickable':'')+(there?' option':'')+(i===ctx.sel?' selected':'')+recent(i),'',!(here||there));
   });
   tip=ctx.sel!==null?'Выберите клетку для хода':jump?'Взятие обязательно':p?'Выберите шашку. Ходите вниз ↓':'Выберите шашку. Ходите вверх ↑';
   onPick=a=>{if(dst.includes(a))move(ctx,ctx.sel*64+a);else {ctx.sel=ctx.sel===a&&m.lock!==a?null:a;re()}};
 } else if(m.id==='boxes'){
   for(let i=0;i<16;i++){
    const v=m.squares[i];
    if(v>=0)html+=`<span class="owned c${v}${m.changed.includes(i)?' captured':''}" style="${point(i%4*25,Math.floor(i/4)*25)}">${xo(v)}</span>`;
   }
   for(let i=0;i<40;i++){
    const v=b[i],h=i<20,j=h?i:i-20,x=h?i%4+.5:j%5,y=h?Math.floor(i/4):Math.floor(j/5)+.5;
    html+=item((h?'Горизонталь ':'Вертикаль ')+tag(j,h?4:5),i,'','edge '+(h?'horiz':'vert')+(v>=0?' taken c'+v:'')+recent(i),point(x*25,y*25),v>=0);
   }
   for(let j=0;j<25;j++)html+=`<i class="pin" style="${point(j%5*25,Math.floor(j/5)*25)}"></i>`;
   tip='Соедините две точки, нажав между ними';
 } else if(m.id==='pairs'){
   grid(4,i=>{
    const owned=b[i]>=0,face=owned||ctx.sel===i||ctx.peek&&m.reveal.includes(i);
    const front=face?artSvg(motif(m.deck[i]),'-25 -25 50 50','motif'):'<span>?</span>';
    return item('Карта '+(i+1)+(face?', '+['звезда','сердце','алмаз','молния','смайлик','треугольник','цветок','кот'][m.deck[i]]:', закрыта'),i,front,'memory'+(face?' face':'')+(owned?' owned-card c'+b[i]:''),'',owned||ctx.sel===i);
   });
   tip=ctx.peek?'Запомните рисунки':ctx.sel===null?'Откройте первую карту':'Найдите пару';
   onPick=a=>{if(ctx.sel===null){ctx.sel=a;re()}else move(ctx,ctx.sel*16+a)};
 } else if(m.id==='nim'){
   for(const [j,n] of b.entries()){
    html+='<div class="pile">';
    for(let i=0;i<2*j+1;i++){
      const a=j*8+i,active=ctx.sel!==null&&(ctx.sel>>3)===j&&a>=ctx.sel;
      const leaving=fresh&&m.changed.includes(a);
      html+=item('Ряд '+(j+1)+', взять '+Math.max(0,n-i),a,i<n||leaving?artSvg(motif(2).replace(tones[1],tones[[3,0,1,2][j]]),'-23 -24 46 48',leaving?'motif leaving':'motif'):'',
        'jewel'+(i>=n?' gone':active?' marked':''),'',i>=n);
    }
    html+='</div>';
   }
   if(!m.finished)menu=item('Забрать выбранные','take',ctx.sel===null?'Выберите кристаллы':'Забрать · '+(b[ctx.sel>>3]-ctx.sel%8),'btn primary','',ctx.sel===null);
   tip='Забирайте кристаллы из одного ряда';
   onPick=a=>{if(a==='take')move(ctx,ctx.sel);else{ctx.sel=ctx.sel===a?null:a;re()}};
 } else if(m.id==='kalah'){
   const pit=i=>{
    const v=b[i],side=i<7?0:1,bank=i%7===6;
    let seeds='';
    for(let j=0;j<Math.min(12,v);j++){
     const rad=Math.sqrt(j)*10,a=j*2.4;
     seeds+=`<i style="${point(50+Math.cos(a)*rad,50+Math.sin(a)*rad)};background:${tones[j%6]}"></i>`;
    }
    return item((bank?'Копилка ':'Лунка '+(i%7+1)+', ')+color(side)+', камней '+v,i,`<span class="seeds">${seeds}</span><b>${v}</b>`,
      'pit c'+side+(bank?' bank':'')+recent(i),'',!legal.includes(i));
   };
   for(const [who,arr] of [[1,[12,11,10,9,8,7]],[0,[0,1,2,3,4,5]]]){
    html+=`<div class="rack c${who}"><strong>${who?'← ':''}${color(who)}${who?'':' →'}</strong>${pit(6+who*7)}</div>`;
    html+='<div class="holes">'+arr.map(pit).join('')+'</div>';
   }
   tip=p?'Выберите лунку сверху':'Выберите лунку снизу';
 }
 table.innerHTML=html;aid.innerHTML=menu;
 if(fresh)table.classList.add('played');
 if(m.id==='run')aid.querySelectorAll('.pick button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===ctx.mode)));
 if(m.id==='pairs'&&ctx.sel!==null)table.querySelector('[data-play="'+ctx.sel+'"]')?.classList.add('uncover');
 if(fresh&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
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
   if(m.id==='pairs')for(const v of m.reveal)cell(v)?.classList.add('uncover');
 }
 hint.textContent=m.finished?'':ctx.stale?'Восстанавливаем соединение':ctx.peek?tip:wait?'Сейчас ход соперника':m.note||m.repeat&&'Ещё один ход'||tip;
 const respond=e=>{
   const el=e.target.closest('button[data-play]');
   if(!el||el.disabled||lock||key!==m.round+'/'+m.seq||ctx.closed)return;
   const keyCode=el.dataset.play;onPick(/^\d+$/.test(keyCode)?Number(keyCode):keyCode);
 };
 table.onclick=aid.onclick=respond;
}

