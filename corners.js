// Уголки. У каждого игрока девять фишек и финишный квадрат 3×3.
export const info={corners:['Уголки','Тактика','5–10 мин','Переведите все девять фишек в противоположный угол.',
 'На общем экране коралл стартует слева внизу, мята справа вверху. На своём устройстве и в игре с ботом вы всегда начинаете слева внизу. Стрелки указывают на финишный угол вашего цвета.',
 'Перетащите фишку или нажмите на неё и на цель. Точка означает шаг на соседнюю клетку, кольцо — прыжок через одну фишку любого цвета. Ходите по горизонтали или вертикали. Фишки остаются на доске.',
 'За ход можно сделать один шаг или серию прыжков с поворотами. Выберите конечную клетку. Игра проведёт фишку кратчайшим путём. Число в кольце показывает длину серии.',
 'На финише стрелка превращается в звезду. Дальше фишка движется только внутри этого квадрата. Если достижимое место на финише занято соперником, нажмите на знак обмена ⇄. Чужая фишка перейдёт на ваше прежнее место, и ход закончится.',
 'Победите, собрав все девять фишек на финише или лишив соперника хода. После 80 ходов каждого побеждает тот, у кого на финише больше фишек. При равенстве, одновременном финише или третьем повторении позиции — ничья.'
]};
export const statNames={corners:'На месте'};
export const colors={corners:'#afdcff'};

const cells=Array.from({length:64},(_,i)=>i);
const goal=cells.map(i=>i<24&&i%8>=5?0:i>=40&&i%8<3?1:-1);
const neighbors=cells.map(i=>{
 const x=i%8,y=i>>3;
 return [[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dy])=>{
   const at=n=>x+dx*n<0||x+dx*n>=8||y+dy*n<0||y+dy*n>=8?-1:i+(dx+dy*8)*n;
   return [at(1),at(2)];
 }).filter(([near])=>near>=0);
});

// Один код на каждое достижимое поле. Поиск в ширину восстанавливает
// кратчайшую цепочку в одинаковом порядке на обоих устройствах.
function paths(board,from){
 const owner=board[from],found=new Map([[from,[from]]]),queue=[from];
 function visit(i,to,another){
   if(to<0||found.has(to)||goal[i]===owner&&goal[to]!==owner)return;
   const swap=goal[to]===owner&&board[to]===1-owner;
   if(board[to]>=0&&!swap)return;
   found.set(to,[...found.get(i),to]);
   if(another&&!swap)queue.push(to);
 }
 for(const i of queue){
   for(const [near,far] of neighbors[i]){
     if(i===from)visit(i,near,false);
     if(board[near]>=0&&near!==from)visit(i,far,true);
   }
 }
 found.delete(from);
 return found;
}
function moves(board,p){
 const codes=[];
 for(const i of cells)if(board[i]===p){
   for(const to of paths(board,i).keys())codes.push(i*64+to);
 }
 return codes;
}
const LIMIT=160;
export const rules={corners:{
 init(m){
   m.board=goal.map(g=>g<0?-1:1-g);
   m.route=[];m.swap=false;m.score=[0,0];
 },
 legal(m){return moves(m.board,m.turn)},
 act(m,code){
   const from=code>>6,to=code%64,b=m.board;
   m.route=paths(b,from).get(to);m.from=from;m.last=to;m.swap=b[to]>=0;
   [b[from],b[to]]=[b[to],b[from]];
   m.score=[0,1].map(p=>cells.filter(i=>goal[i]===p&&b[i]===p).length);
   if(m.score.includes(9)||m.seq>=LIMIT)m.tally();
   else if(!moves(b,1-m.turn).length)m.end(m.turn);
 },
 key(m){return m.board.join('')+'/'+m.turn}
}};

const navy='#162653',coral='#ff7359',mint='#49ddbc',yellow='#ffda5b';
const place=(x,y,k,body)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+body+'</g>';
const dot=(x,y,r,fill,stroke='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
const path=(d,fill='none',stroke=navy,w=3)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
function peg(side,arrived=false,flipped=false){
 const paint=side?mint:coral;
 return '<g stroke-linecap="round" stroke-linejoin="round">'+
   path('M-16 -5V2a16 16 0 0 0 32 0v-7Z',side?'#108575':'#ce4939',navy,2.4)+
   dot(0,-3,16,paint,navy,2.4)+
   dot(0,-3,12.7,'none',side?'#0c8e838c':'#b644358c',1.25)+
   path('M-12 -7Q-9 -14 -3 -15','none','#fffe',2.45)+
   path('M2 10Q11 9 13 0','none','#fff6',1.45)+
   path('M-7 11v2.5m7-1v2.5m7-4v2.5','none','#fff5',1.8)+
   '<g transform="translate(0 -3) rotate('+(!arrived&&side!==Number(flipped)?180:0)+')">'+
   (arrived?path('M0-11 3-4 11-3 5 2 7 10 0 6-7 10-5 2-11-3-3-4Z',yellow,navy,1.65):
    path('M-8 5L1-4H-4V-8H8V4H4V-1L-5 8Z','#fffef7',navy,1.35))+'</g></g>';
}
const pegs=[peg(0),peg(1)],arrivals=[peg(0,true),peg(1,true)];
const reversedPegs=[peg(0,false,true),peg(1,false,true)];
const swapArrows='<svg class="crn-switch" viewBox="0 0 24 24" fill="none" stroke="'+navy+'" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h17l-4-4M21 16H4l4 4"/></svg>';
function cover(){
 const sockets=Array.from({length:20},(_,i)=>dot(56+i%5*32,42+(i/5|0)*23,5,'#c7a471','#947446',1.2)).join('');
 const star=path('M0-12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12',yellow,navy,2.4);
 return '<ellipse cx="122" cy="134" rx="76" ry="7" fill="#16265330"/>'+
   '<g transform="rotate(-8 120 77)">'+
   '<rect x="36" y="31" width="168" height="101" rx="15" fill="#bc7f40" stroke="'+navy+'" stroke-width="3"/>'+
   '<rect x="36" y="23" width="168" height="101" rx="15" fill="#fff0c9" stroke="'+navy+'" stroke-width="3"/>'+
   path('M40 77H100V120H52Q40 120 40 108Z','#a0efda','none')+
   path('M200 70H140V27H188Q200 27 200 39Z','#ffb8a4','none')+sockets+
   '<path d="M56 88Q88 4 120 67T184 65" fill="none" stroke="'+navy+'" stroke-width="3.5" stroke-dasharray="3 7"/>'+
   place(183,54,1.15,pegs[1])+place(153,76,1.06,pegs[1])+place(60,92,1.24,pegs[0])+
   '<ellipse cx="111" cy="94" rx="16" ry="5" fill="#16265336"/>'+
   place(107,46,1.52,pegs[0])+path('M91 73l-6 10m18-8-4 9','none',navy,2.7)+
   '</g>'+place(27,52,.97,star)+place(213,101,.76,star);
}
export const covers={corners:cover()};

// Подсветка одинакова при наведении мышью, фокусе с клавиатуры и жесте.
// После быстрого ухода за край доски промежуточный pointermove не гарантирован.
export function stoneAim(table,selector,show){
 let active=null;
 function visit(el){
   if(active===el)return;
   active?.classList.remove('st-aim');active=el;
   active?.classList.add('st-aim');
   show(active?Number(active.dataset.play):-1);
 }
 table.onpointermove=e=>{
   const el=e.target.closest(selector);
   if(el&&e.pointerType)el.onpointerleave=()=>{
     if(active===el&&table.contains(el))visit(null);
   };
   visit(el);
 };
}

// Стрелки следуют за видимыми клетками, в том числе при игре за мяту
// на втором устройстве. Tab позволяет выйти из поля одним нажатием.
function stoneKeys(table,ctx,m,current,redraw,source,destination){
 const n=Math.sqrt(m.board.length),flipped=table.classList.contains('st-mint-view');
 const pos=b=>flipped?n*n-1-Number(b.dataset.play):Number(b.dataset.play);
 const buttons=[...table.querySelectorAll('button[data-play]:enabled')].sort((a,b)=>pos(a)-pos(b));
 if(!buttons.length)return;
 const preview=table.onpointermove;
 const mark=b=>{for(const button of buttons)button.tabIndex=button===b?0:-1};
 const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
 function key(e){
   if(!current()||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||table.querySelector('.st-carry'))return;
   if(e.key==='Escape'&&ctx.sel!=null){
     e.preventDefault();
     const from=ctx.sel;
     ctx.sel=null;ctx.ray=null;redraw();
     table.querySelector('[data-play="'+from+'"]:enabled')?.focus({preventScroll:true});
     return;
   }
   const dir=directions[e.key];
   let next=e.key==='Home'?buttons[0]:e.key==='End'?buttons.at(-1):null;
   if(!dir&&!next)return;
   e.preventDefault();
   if(dir){
     const i=pos(this);let best=Infinity;
     for(const b of buttons){
       const j=pos(b),dx=j%n-i%n,dy=Math.floor(j/n)-Math.floor(i/n);
       const forward=dx*dir[0]+dy*dir[1],across=Math.abs(dx*dir[1]-dy*dir[0]);
       if(forward<=0)continue;
       const cost=forward+across*1.6;
       if(cost<best){best=cost;next=b}
     }
   }
   next?.focus({preventScroll:true});
 }
 for(const b of buttons){
   b.onkeydown=key;
   b.onfocus=()=>{
     mark(b);
     if(preview&&b.matches(':focus-visible'))preview({target:b});
   };
   if(preview)b.onblur=()=>{if(current())preview({target:table})};
 }
 const active=table.ownerDocument.activeElement;
 const entry=buttons.includes(active)?active:buttons.find(b=>b.matches(destination))||buttons.find(b=>b.matches(source));
 if(entry)mark(entry);
 if(preview&&buttons.includes(active)&&active.matches(':focus-visible'))preview({target:active});
}

// Доска сохраняет захват, пока выбранная клетка и её соседи перерисовываются.
// Тап и отпускание над допустимой целью используют один обработчик хода.
export function stoneDrag(table,ctx,m,redraw,source,destination,piece){
 const key=m.round+'/'+m.seq;
 const current=()=>!ctx.closed&&!ctx.stale&&ctx.match===m&&ctx.key===key;
 // В общей отрисовке шашек и пешек кнопки попадают в DOM после выхода из ветки игры.
 if(table.querySelectorAll)queueMicrotask(()=>{
   if(current()&&table.isConnected)stoneKeys(table,ctx,m,current,redraw,source,destination);
 });
 if(!table.setPointerCapture)return;
 const remember=(button,event)=>{
   ctx.stonePress={time:event.timeStamp,cell:button.dataset.play,seq:m.seq,turn:m.turn,round:m.round};
 };
 table.onpointerdown=e=>{
   const button=e.target.closest('button[data-play]');
   if(!e.isPrimary||e.button!==0||!current()||!button||button.disabled)return;
   // При передаче хода на одном экране то же место может сразу стать
   // целью взятия или новой башней. Второй тап не ходит за соперника.
   if(ctx.local){
     const last=ctx.stonePress;
     if(last&&last.round===m.round&&last.seq+1===m.seq&&last.turn!==m.turn&&
        last.cell===button.dataset.play&&e.timeStamp-last.time<230){
       button.addEventListener('click',click=>{
         if(click.isTrusted&&click.detail&&click.timeStamp-e.timeStamp<250)click.stopPropagation();
       },{capture:true,once:true});
     }else remember(button,e);
   }
   if(!button.matches(source))return;
   const previous=ctx.sel,ray=ctx.ray,from=Number(button.dataset.play),pointer=e.pointerId;
   const restore=()=>{ctx.sel=previous;ctx.ray=ray;redraw()};
   if(e.isTrusted)button.setPointerCapture?.(pointer);
   const clear=()=>{table.onpointerup=table.onpointercancel=null;table.onpointermove=hover};
   let hover=table.onpointermove;
   table.onpointercancel=table.onpointerup=ev=>{if(ev.pointerId===pointer)clear()};
   table.onpointermove=ev=>{
     if(ev.pointerId!==pointer||Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<6)return;
     if((ev.pointerType!=='touch'&&!(ev.buttons&1))||!current()){clear();return}
     table.setPointerCapture(pointer);
     ctx.sel=from;redraw();
     const cell=table.querySelector('[data-play="'+from+'"]');
     const figure=cell.querySelector(piece),box=cell.getBoundingClientRect();
     cell.classList.add('st-carry');
     hover=table.onpointermove;
     let over=null;
     const follow=event=>{
       if(event.pointerId!==pointer)return;
       const lift=event.pointerType==='touch'?box.height*.38:0;
       const x=event.clientX-box.left-box.width/2,y=event.clientY-box.top-box.height/2-lift;
       figure.style.transform='translate('+x+'px,'+y+'px) scale('+(lift?1.13:1.05)+')';
       const hit=table.ownerDocument.elementFromPoint(event.clientX,event.clientY)?.closest('button[data-play]');
       const next=hit&&table.contains(hit)&&!hit.disabled&&hit.matches(destination)?hit:null;
       if(next===over)return;
       over?.classList.remove('st-over');over=next;over?.classList.add('st-over');
       hover?.({target:over||table});
     };
     table.onpointermove=follow;follow(ev);
     table.onpointerup=table.onpointercancel=event=>{
       if(event.pointerId!==pointer)return;
       clear();
       if(!current())return;
       follow(event);
       if(event.type==='pointerup'&&over){
         // После жеста второй палец попадает на финишную клетку.
         if(ctx.local)remember(over,event);
         ctx.stoneDrop=true;
         try{over.click()}finally{ctx.stoneDrop=false}
       }else restore();
     };
     table.addEventListener('lostpointercapture',event=>{
       if(event.target===table&&event.pointerId===pointer&&current()&&table.contains(cell)){
         clear();restore();
       }
     },{once:true});
   };
 };
}

const jumpCount=route=>[1,8].includes(Math.abs(route[1]-route[0]))?0:route.length-1;
const coord=i=>100*(i%8)+50+','+(100*(i>>3)+50);
const sideName=['Коралл','Мята'];
function trace(route){
 if(!route.length)return '';
 return '<polyline points="'+route.map(coord).join(' ')+'" fill="none" stroke="#304fae" stroke-width="8" stroke-linecap="round" stroke-dasharray="3 15"/>'+
   route.slice(1,-1).map(i=>dot(100*(i%8)+50,100*(i>>3)+50,12,yellow,navy,5)).join('');
}
function animateRoute(table,m,dropped){
 if(document.documentElement.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const cell=i=>table.querySelector('[data-play="'+i+'"]');
 const dst=cell(m.last),piece=dst.querySelector('.crn-peg');
 if(!piece?.animate)return;
 const count=jumpCount(m.route),duration=count?Math.min(1040,130+count*160):190;
 const offsets=m.route.map(i=>{
   const el=cell(i);
   return [el.offsetLeft-dst.offsetLeft,el.offsetTop-dst.offsetTop];
 });
 const frame=(x,y,k=1)=>({transform:'translate('+x+'px,'+y+'px) scale('+k+')'});
 const frames=[];
 for(const [n,[x,y]] of offsets.entries()){
   if(count&&n){
     const [a,b]=offsets[n-1];
     frames.push(frame((x+a)/2,(y+b)/2-dst.offsetHeight*.24,1.16));
   }
   frames.push(frame(x,y));
 }
 if(!dropped)piece.animate(frames,{duration,easing:'ease-in-out'});
 if(m.swap){
   const [x,y]=offsets[0],back=cell(m.from).querySelector('.crn-peg');
   back?.animate?.([frame(-x,-y),frame(-x/2,-y/2+dst.offsetHeight*.32,.8),frame(0,0)],{duration,easing:'ease-in-out'});
 }
}
function prompt(m,selected,options,flipped=false){
 if(m.finished){
   if(m.score.includes(9))return m.winner===null?'Оба угла заполнены':m.swap&&m.score[m.turn]===9?'Обмен завершил чужой угол':'Все 9 фишек на месте!';
   if(m.seq>=LIMIT)return 'На финише · '+m.score.join(' : ');
   return m.winner===null?'Троекратное повторение':'У соперника нет ходов';
 }
 if(selected===null){
   if(m.seq>=LIMIT-10)return 'До конца партии · '+(LIMIT-m.seq);
   if(m.score[m.turn]===8)return 'Осталась одна фишка!';
   const down=m.turn!==Number(flipped);
   if(m.swap)return 'Обмен · '+(down?'Цель внизу слева':'Цель вверху справа');
   return down?'В левый нижний угол':'В правый верхний угол';
 }
 if([...options.keys()].some(i=>m.board[i]>=0))return '⇄ Обмен на финише';
 if([...options.values()].some(route=>route.length>2))return 'В кольце — число прыжков';
 if([...options.values()].every(route=>jumpCount(route)))return 'Прыгайте на клетку с кольцом';
 if([...options.values()].every(route=>!jumpCount(route)))return 'Ходите на клетку с точкой';
 return '● Шаг · ○ Прыжок';
}
export function render({ctx,m,table,aid,hint,wait,lock,play,redraw,fresh}){
 const key=m.round+'/'+m.seq,b=m.board;
 const flipped=!ctx.local&&(ctx.side^m.x)===1;
 const view=i=>flipped?63-i:i;
 const arrows=flipped?reversedPegs:pegs;
 const roadFor=route=>trace(route.map(view));
 const selected=lock?null:ctx.sel??null;
 const sources=new Set(lock?[]:m.legal().map(code=>code>>6));
 const options=selected===null?new Map():paths(b,selected);
 table.className='table corners'+(flipped?' st-mint-view':'')+(fresh?' played':'');
 const cellsHtml=cells.map(i=>{
   const owner=b[i],home=goal[i],source=sources.has(i),route=options.get(i);
   const jumps=route?jumpCount(route):0,swap=route&&owner>=0;
   const j=view(i),row=1+(j>>3),col=1+j%8;
   const label=['Ряд '+row, 'клетка '+col];
   const place=flipped?'style="grid-area:'+row+' / '+col+'" ':'';
   const classes=['crn-cell'];
   if(home>=0){classes.push('crn-goal'+home);label.push('финиш игрока '+sideName[home])}
   if(owner>=0&&home===owner){classes.push('crn-home');label.push('на месте')}
   if(source)classes.push('crn-source');
   if(i===selected){classes.push('crn-selected');label.push('выбрана')}
   if(i===m.from)classes.push('crn-origin');
   if(i===m.last)classes.push('crn-latest');
   let body='';
   if(owner>=0){
     body='<svg class="crn-peg" aria-hidden="true" viewBox="-21 -21 42 42">'+(home===owner?arrivals:arrows)[owner]+'</svg>';
     label.push('фишка '+sideName[owner]);
   }
   if(route){
     classes.push('crn-dest');
     if(swap)classes.push('crn-swap');
     if(jumps)classes.push('crn-jump');
     label.push(jumps?'прыжков '+jumps:'шаг');
     if(swap)label.push('обмен фишками');
     body+='<span aria-hidden="true" class="crn-mark">'+(swap?swapArrows:jumps>1?jumps:'')+'</span>';
   }
   return '<button type="button" class="'+classes.join(' ')+'" aria-label="'+label.join(', ')+
     '" data-play="'+i+'" '+place+(source||route?'':'disabled')+'>'+body+'</button>';
 }).join('');
 const road=selected===null?roadFor(m.route):'';
 table.innerHTML=cellsHtml+'<svg class="crn-road" viewBox="0 0 800 800" aria-hidden="true">'+road+'</svg>';
 aid.innerHTML='';
 hint.textContent=m.finished?prompt(m):ctx.stale?'Восстанавливаем связь…':wait?ctx.training?'Ход бота':'Ход соперника':prompt(m,selected,options,flipped);
 if(fresh&&m.route.length)animateRoute(table,m,ctx.stoneDrop);
 table.onpointermove=null;
 if(selected!==null){
   const message=hint.textContent,line=table.querySelector('.crn-road');
   stoneAim(table,'button.crn-dest',i=>{
     const route=options.get(i);
     line.innerHTML=roadFor(route||[]);
     if(!route){hint.textContent=message;return}
     const jumps=jumpCount(route),end=goal[i]===m.turn;
     const step=jumps>1?jumps+(jumps<5?' прыжка':' прыжков'):jumps?'Прыжок':'Шаг';
     hint.textContent=step+(b[i]>=0?' · обмен':end&&goal[selected]!==m.turn?' · на финиш':'');
   });
 }
 if(!lock)stoneDrag(table,ctx,m,redraw,'.crn-source','.crn-dest','.crn-peg');
 table.onclick=e=>{
   const el=e.target.closest('button[data-play]');
   if(!el||el.disabled||lock||ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
   const i=Number(el.dataset.play),keyboard=el.matches(':focus-visible');
   if(options.has(i))play(selected*64+i);
   else if(sources.has(i)){ctx.sel=i===selected?null:i;redraw()}
   if(keyboard&&!ctx.closed){
     const next=table.querySelector('.crn-dest')||table.querySelector('[data-play="'+i+'"]:enabled')||table.querySelector('.crn-source');
     next?.focus({preventScroll:true});
   }
 };
}
