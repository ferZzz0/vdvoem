import {sides,side,lines,signs,directions,bones,chessIndex} from './extra.js';
import {chessPiece} from './chess-art.js';
const range=n=>Array.from({length:n},(_,i)=>i);
const team=p=>p?'Мята':'Коралл';
const gem=p=>'<i class="coin t'+p+'"></i>';
const point=(x,y)=>'left:'+x+'%;top:'+y+'%';
const spot=(i,n)=>'Ряд '+(1+Math.floor(i/n))+', клетка '+(1+i%n);
const compass=i=>Math.PI*i/3-Math.PI/2;
const points=range(6).map(i=>[50+40*Math.cos(compass(i)),50+40*Math.sin(compass(i))]);
const millpoints=range(24).map(i=>{const a=i%8,r=[43,29,15][i>>3];return [50+r*[-1,0,1,1,1,0,-1,-1][a],50+r*[-1,-1,-1,0,1,1,1,0][a]]});
function line(c,a,b,cl=''){const [x,y]=c[a],[u,v]=c[b];return '<line class="'+cl+'" x1="'+x+'" x2="'+u+'" y1="'+y+'" y2="'+v+'"/>'}
const svg=s=>'<svg class="net-lines" viewBox="0 0 100 100">'+s+'</svg>';
const suits='♥♦♣♠';
function card(i){const c=suits[Math.floor(i/13)];return '<b class="facecard '+(i<26?'scarlet':'')+'">'+['A',2,3,4,5,6,7,8,9,10,'J','Q','K'][i%13]+'<span>'+c+'</span></b>'}
const pips=n=>'<span class="pips">'+range(9).map(i=>'<i class="'+( [[ ],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n].includes(i)?'dot-on':'')+'"></i>').join('')+'</span>';
function bone(v){return '<b class="bone">'+v.map(pips).join('')+'</b>'}
const pieceName={K:'король',Q:'ферзь',B:'слон',R:'ладья',N:'конь',P:'пешка'};

const swatches=['#ff715e','#39dfba','#ffe367','#879ffc','#ea88db','#71d7ff'];
const sigils=['●','◆','▲','■','✦','×'];
const chessSquare=i=>'abcdefgh'[i%8]+(8-Math.floor(i/8));
function tags(a){return '<div class="b-row">'+a.join('')+'</div>'}
function tell(s){return '<div class="arena-note">'+s+'</div>'}
function result(m){
 const score=m.score.join(' : ');
 switch(m.id){
 case 'chess':return m.winner!==null?'Мат':m.chess.isStalemate()?'Пат':m.chess.isThreefoldRepetition()?'Троекратное повторение':m.chess.isInsufficientMaterial()?'Недостаточно фигур для мата':'Правило 50 ходов';
 case 'domino':return m.hands.some(h=>!h.length)?'Выложена последняя костяшка':m.winner===null?'Рыба · точек поровну':'Рыба · побеждает игрок с меньшей суммой точек';
 case 'fleet':return m.report+' · '+score;
 case 'sum':return m.line?m.line.map(i=>i+1).join(' + ')+' = 15':'Тройки с суммой 15 нет';
 case 'sim':return 'Треугольник замкнут';
 case 'hex':return 'Края поля соединены';
 case 'race':return m.last<6||m.last>=30?'Пешка дошла до края':'Нет доступных ходов';
 case 'isola':case 'trail':return 'Нет свободного пути';
 case 'mill':return m.winner===null?(m.quiet>=60?'60 ходов без снятий':'Троекратное повторение'):Math.min(...m.score)<3?'Осталось две фишки':'Нет доступных ходов';
 case 'stacks':if(m.score[0]===m.score[1])return 'Башни высотой 5 · '+[0,1].map(p=>m.board.filter((x,i)=>x===p&&m.heights[i]===5).length).join(' : ');break;
 case 'twenty':if(m.score.every(n=>n>21))return 'Перебор у обоих игроков';
 }
 return 'Итог · '+score
}
export function render({m,ctx,table,aid,hint,wait,lock,play,redraw,fresh}){
 const {id,turn:p,board:b}=m,legal=m.legal(),key=m.round+'/'+m.seq;
 table.classList.add('more');
 const viewer=ctx.local?p:ctx.side^m.x;
 const rival=ctx.training?'Бот':'Друг',whose=ctx.training?'бота':'друга';
 const waitingTurn=ctx.training?'Ход бота':'Ход соперника';
 if(ctx.uxKey!==key){
   // Добор оставляет открытую руку у того же игрока. При загрузке сохранения она закрыта.
   ctx.handOpen=id==='domino'&&m.last===56&&m.repeat&&ctx.handOpen&&ctx.uxKey===m.round+'/'+(m.seq-1);
   ctx.uxKey=key;ctx.choice=null
 }
 const selected=ctx.sel;
 const btn=(i,body,ok=true,cl='',label='',style='')=>'<button type="button" class="'+cl+'" data-play="'+i+'" '+(ok&&!lock?'':'disabled')+(label?' aria-label="'+label+'"':'')+' style="'+style+'">'+body+'</button>';
 const can=i=>legal.includes(i);
 const recent=i=>i===m.last?' new-piece':'';
 const marked=i=>m.line?.includes(i)?' golden':'';
 const grid=(n,fn)=>{table.style.setProperty('--count',n);table.classList.add('squares');return range(n*n).map(fn).join('')};
 const choose=i=>{ctx.sel=selected===i?null:i;ctx.choice=null;redraw()};
 let content='',menu='',tip='',waiting=waitingTurn,pick=play;
 if(id==='chess'){
   const sources=new Set(),targets=new Map();
   for(const k of legal){
     const v=m.moves[k],from=chessIndex(v.from),to=chessIndex(v.to);
     sources.add(from);
     if(selected!==from)continue;
     if(!targets.has(to))targets.set(to,[]);
     targets.get(to).push(k);
   }
   const dst=i=>targets.get(i)||[];
   const choices=Array.from(targets.values(),a=>m.moves[a[0]]);
   const ep=choices.find(v=>v.enPassant),castles=choices.filter(v=>v.castle);
   const castleName=v=>v.to[0]==='g'?'0–0':'0–0–0';
   const piece=t=>pieceName[t.toUpperCase()];
   const name=t=>piece(t)[0].toUpperCase()+piece(t).slice(1);
   const rev=!ctx.local&&viewer===1;
   content=grid(8,k=>{
     const i=rev?63-k:k,t=b[i],d=m.moves[dst(i)[0]],active=sources.has(i),black=t&&t===t.toLowerCase();
     const check=m.check&&t===(p?'k':'K');
     const coord=chessSquare(i),axis=(k>=56?'<span class="file">'+coord[0]+'</span>':'')+(k%8===0?'<span class="rank">'+coord[1]+'</span>':'');
     const action=d?.promotion?'Превращение':d?.castle?'Рокировка':d?.enPassant?'Взятие на проходе':d?.captured?'Взятие':d?'Ход':selected===i?'Снять выбор':'';
     const state=selected===i?' picked':d?' target'+(d.captured?' victim':d.castle?' castle':''):i===m.last||i===m.from||m.changed.includes(i)?' moved':'';
     const label=coord+(t?', '+piece(t)+', '+(black?'чёрные':'белые'):'')+(action?', '+action:'')+(check?(m.winner===null?', шах':', мат'):'');
     const badge=d?.castle?'<span class="rook-hop">'+castleName(d)+'</span>':d?.enPassant?'<span class="pawn-take">×</span>':'';
     return btn(i,axis+chessPiece(t)+badge,!!(d||active),'tile '+((i%8+(i>>3))%2?'ebony':'ivory')+state+(check?' danger':'')+recent(i)+(ctx.choice===i?' pending':''),label);
   });
   if(ctx.choice!==null){
     const order='qrbn';
     const options=dst(ctx.choice).slice().sort((a,b)=>order.indexOf(m.moves[a].promotion)-order.indexOf(m.moves[b].promotion));
     menu=tags(options.map(k=>{
       const t=m.moves[k].promotion;
       return btn('promotion'+k,chessPiece(p?t:t.toUpperCase())+'<span>'+name(t)+'</span>',true,'action promote',name(t));
     }));
   }
   const v=m.chessLast;
   const last=!v?'':(v.castle?'Рокировка '+castleName(v):v.from+(v.captured?'×':'–')+v.to+(v.promotion?' = '+piece(v.promotion):''))+' · ';
   waiting=last+(m.check?(ctx.training?'Шах боту':'Шах сопернику'):waitingTurn);
   if(ctx.choice!==null)tip=chessSquare(ctx.choice)+' · Кем станет пешка?';
   else if(selected===null)tip=last+(m.check?'Шах! Защитите короля':v?'Выберите фигуру':'Нажмите или перетащите фигуру');
   else if(ep)tip='Взятие на проходе · '+ep.to;
   else if(castles.length)tip='Рокировка · '+castles.map(v=>v.to).join(' или ');
   else if(choices.some(v=>v.promotion))tip='Выберите поле для превращения';
   else tip=(m.check?'Шах! ':name(b[selected])+' ')+chessSquare(selected)+' · '+(choices.some(v=>v.captured)?'Рамка — взятие':'Выберите поле');
   pick=i=>{
     if(typeof i==='string'){
       const k=Number(i.slice(9));
       if(ctx.choice!==null&&dst(ctx.choice).includes(k))play(k);
       return;
     }
     const options=dst(i);
     if(!options.length)choose(i);
     else if(options.length===1)play(options[0]);
     else{ctx.choice=ctx.choice===i?null:i;redraw()}
   };
   // До порога движения оставляем обычный клик. Захват на доске переживает
   // перерисовку клеток, а отпускание использует ту же проверку, что и касание.
   if(!lock)table.onpointerdown=e=>{
     const cell=e.target.closest('button[data-play]');
     if(!cell||cell.disabled||!e.isPrimary||e.button!==0)return;
     const from=Number(cell.dataset.play);
     if(!sources.has(from))return;
     const stop=()=>{table.onpointermove=table.onpointerup=table.onpointercancel=null};
     table.onpointercancel=table.onpointerup=stop;
     table.onpointermove=ev=>{
       if(ev.pointerId!==e.pointerId||Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<7)return;
       if(ctx.closed||ctx.stale||key!==m.round+'/'+m.seq||!(ev.buttons&1)){stop();return}
       table.setPointerCapture(ev.pointerId);
       ctx.sel=from;ctx.choice=null;redraw();
       const origin=table.querySelector('[data-play="'+from+'"]');
       const rect=origin.getBoundingClientRect(),figure=origin.querySelector('.royal');
       origin.classList.add('carrying');
       let over;
       const follow=event=>{
         if(event.pointerId!==e.pointerId)return;
         figure.style.transform='translate('+(event.clientX-rect.left-rect.width/2)+'px,'+(event.clientY-rect.top-rect.height/2)+'px) scale(1.12)';
         over?.classList.remove('landing');
         over=table.ownerDocument.elementFromPoint(event.clientX,event.clientY)?.closest('button.target');
         if(!table.contains(over))over=null;
         over?.classList.add('landing');
       };
       table.onpointermove=follow;follow(ev);
       table.onpointerup=table.onpointercancel=event=>{
         if(event.pointerId!==e.pointerId)return;
         stop();follow(event);
         if(event.type==='pointerup'&&over&&!over.disabled)over.click();else redraw();
       };
     };
   };
 }else if(id==='fleet'){
   const shots=m.shots[viewer],log=m.fleetLog[viewer],last=m.lastShot[viewer];
   const fired=m.repeat?p:1-p,own=fired===viewer;
   const wrecks=log.filter(s=>s.wreck.length);
   const marks={
    sea:'<path d="M4 13q3 3 6 0t6 0t6 0t6 0M8 19q2 2 5 0t6 0t5 0"/>',
    splash:'<ellipse cx="16" cy="21" rx="11" ry="4"/><path d="M16 19c-6 0-5-5 0-12 5 7 6 12 0 12Z" fill="currentColor" stroke="none"/><path d="m6 11 2 2m18-2-2 2"/>',
    blast:'<path d="M8 25c-5-6-2-12 2-15 0 3 1 4 3 5 3-5-1-8 2-13 6 4 10 10 8 15 2-1 3-3 3-4 5 10-5 18-13 15Z" fill="#ffdb56" stroke="#ad3725" stroke-width="1.5"/><path d="M13 26c-2-3 3-6 4-10 7 10 1 14-4 10Z" fill="#fffada" stroke="none"/>',
    sunk:'<path d="M10 10l12 12M22 10 10 22" stroke-width="3.6"/>'
   };
   content=grid(6,i=>{
    const col=String.fromCharCode(1040+i%6),row=1+Math.floor(i/6);
    const axes=(i<6?'<span class="file'+(i===last%6?' aimed':'')+'">'+col+'</span>':'')+
      (i%6===0?'<span class="rank'+(row===1+Math.floor(last/6)?' aimed':'')+'">'+row+'</span>':'');
    const wreck=wrecks.find(s=>s.wreck.includes(i))?.wreck;
    const mark=wreck?'sunk':shots[i]===1?'blast':shots[i]===0?'splash':'sea';
    const kind=wreck?'blast sunk':mark;
    const firing=own&&i===last,justSunk=own&&wreck?.includes(last);
    const hull=wreck?'<span class="fleet-hull'+(wreck[1]-wreck[0]===6?' upright':'')+
     (i===wreck[0]?' bow':'')+(i===wreck.at(-1)?' stern':'')+'"></span>':'';
    const symbol='<svg aria-hidden="true" viewBox="0 0 32 32">'+marks[mark]+'</svg>';
    const label=wreck?'потоплен, палуб '+wreck.length:shots[i]===1?'попадание':shots[i]===0?'мимо':lock?'нет выстрела':'выстрелить';
    return btn(i,axes+hull+symbol,shots[i]<0,'tile water '+kind+(i===last?' latest':'')+(firing?' fired':'')+
     (justSunk?' torpedoed':''),col+row+', '+label+(i===last?', последний выстрел':''));
   });
   const ships=log.map(({size,wreck})=>{
    const lost=!!wreck.length;
    return '<span class="fleet-ship'+(lost?' lost':'')+(fresh&&own&&wreck.includes(last)?' struck':'')+
     '" role="img" aria-label="Палуб '+size+(lost?', потоплен':', на плаву')+'">'+range(size).map(()=>'<i></i>').join('')+'</span>';
   }).join('');
   const state=!m.seq?'':!m.repeat?' miss':m.sunk[fired].includes(m.last)?' sunk':' hit';
   menu='<div class="fleet-rack'+state+(fresh?' signal':'')+'"><b>На плаву '+(log.length-wrecks.length)+' из '+log.length+'</b>'+
     '<div role="group" aria-label="Корабли '+(ctx.training?'бота':'соперника')+'">'+ships+'</div></div>';
   tip=!m.seq?'Нажмите на волну, чтобы выстрелить':m.repeat?m.report+' Ещё выстрел!':
     ctx.local?m.report+' · Передайте телефон':rival+' · '+m.report+' · Ваш ход';
   if(m.seq)waiting=(own?'Вы':rival)+' · '+m.report;
 }else if(id==='domino'){
   const h=m.hands[viewer],l=m.chain[0]?.[0],r=m.chain.at(-1)?.[1];
   const n=m.chain.length,draw=m.last===56,pass=m.last===57;
   const joined=!(ctx.paper&&!ctx.host&&!m.seq&&!m.round);
   const name=i=>ctx.local?team(i):i===viewer?'Вы':rival;
   table.classList.add('panel');
   content='<div class="dm-stock"><span>Запас <b>'+m.deck.length+'</b></span><span>На столе <b>'+n+'</b></span></div>';
   if(n){
     const last=!draw&&!pass?(m.last<28?0:n-1):-1;
     const placed=i=>'<span class="dm-piece'+(i===last?' dm-latest':'')+'">'+bone(m.chain[i])+'</span>';
     const chain=n<=4?range(n).map(placed).join(''):placed(0)+placed(1)+'<span class="dm-gap">+'+(n-4)+'</span>'+placed(n-2)+placed(n-1);
     content+='<div class="dm-track"><div class="dm-ends"><span>← Слева <b>'+l+'</b></span><span><b>'+r+'</b> Справа →</span></div>'+
       '<div class="chain" role="img" aria-label="Цепочка слева направо, '+m.chain.map(v=>v.join(' и ')).join(', ')+'">'+chain+'</div></div>';
   }else content+='<div class="dm-start"><span aria-hidden="true"></span>'+(wait?'Первый ход '+whose:'Начните с любой костяшки')+'</div>';
   if(m.finished){
     const points=m.hands.map(hand=>hand.reduce((sum,i)=>sum+bones[i][0]+bones[i][1],0));
     content+='<div class="dm-result">Осталось точек<div>'+points.map((total,i)=>'<span class="t'+i+'">'+name(i)+' <b>'+total+'</b></span>').join('')+'</div></div>';
   }else if(!joined||ctx.local&&!ctx.handOpen){
     const backs='<div class="backs" aria-hidden="true">'+range(Math.min(h.length,7)).map(()=>'<i></i>').join('')+'</div>';
     content+='<div class="dm-private">'+backs+(joined?btn('show','Открыть костяшки',true,'action strong','Открыть костяшки игрока «'+team(p)+'»'):'Примите первый ход по QR')+'</div>';
     tip=m.seq?(pass?'Пропуск · ':'')+'Передайте телефон игроку «'+team(p)+'»':'Покажите костяшки только себе';
     waiting='Раздача появится после первого кода';
   }else{
     const playable=v=>!wait&&(can(v)||can(v+28)),drawn=draw&&!wait?h.at(-1):null;
     const count=h.filter(playable).length,rows=Math.ceil(h.length/8),cols=Math.max(5,Math.ceil(h.length/rows));
     if(rows>1)table.classList.add(rows===2?'dm-two':'dm-three');
     const caption=wait?'Ход '+whose:selected!==null?'Выбрано · '+bones[selected].join('–'):draw?'Из запаса · '+bones[drawn].join('–'):count?'Подходят · '+count:'Ходов нет';
     const hand=h.map(v=>{
       const side=!playable(v)?'':!n?', начать цепочку':can(v)&&can(v+28)?', любой конец':can(v)?', влево':', вправо';
       return btn('b'+v,bone(bones[v]),playable(v),'bone-pick'+(selected===v?' picked':'')+(v===drawn?' drawn':''),
         (v===drawn?'Из запаса, ':'')+'костяшка '+bones[v].join(' и ')+side+(selected===v?', выбрана':''));
     });
     content+='<div class="dm-hand"><div class="dm-caption"><span>На руке · '+h.length+'</span><span>'+caption+'</span></div>'+
       '<div class="rack-bones'+(rows===3?' crowded':'')+'" style="--rows:'+rows+';--cols:'+cols+'">'+
       range(rows).map(i=>'<div class="b-row" style="gap:inherit">'+hand.slice(i*cols,(i+1)*cols).join('')+'</div>').join('')+'</div></div>';
     waiting=draw?rival+' берёт из запаса':pass?'Вы пропустили ход':'Дождитесь хода '+whose;
     if(!wait){
       if(can(56)||can(57)){
         tip=can(57)?'Запас пуст, подходящих костяшек нет':draw?'Не подошла · возьмите ещё одну':'Нет подходящих костяшек';
         menu=btn(legal[0],can(56)?'Взять из запаса · '+m.deck.length:'Пропустить ход',true,'action strong');
       }else if(selected!==null){
         tip=l===r?'Концы одинаковы · выберите любой':'Выберите конец для '+bones[selected].join('–');
         menu=tags([btn(selected,'← Влево · '+l,can(selected),'action dm-side'),btn(selected+28,'Вправо · '+r+' →',can(selected+28),'action dm-side')]);
       }else tip=!n?'Нажмите на костяшку, чтобы начать':draw?'Новая костяшка подходит · сыграйте её':(pass?(ctx.training?'Бот':'Соперник')+' пропустил · ':'')+'Выберите костяшку с '+l+(r!==l?' или '+r:'');
     }
   }
   pick=v=>{if(v==='show'){ctx.handOpen=true;redraw();return}
    if(typeof v==='number')return play(v);
    const i=Number(v.slice(1));if(can(i)&&can(i+28))choose(i);else play(can(i)?i:i+28)}
 }else if(id==='twenty'){
   table.classList.add('panel');
   for(const v of [1,0])content+=tell(team(v)+' · '+m.score[v]+(m.score[v]>21?' · Перебор':m.score[v]===21?' · Ровно 21':m.done[v]?' · Стоп':''))+'<div class="hand t'+v+(!m.done[v]&&p===v?' active':'')+(m.last===0&&(m.repeat?p:1-p)===v?' dealt':'')+'">'+m.hands[v].map(card).join('')+'</div>';
   menu=tags([btn(0,'Ещё карту',true,'action strong'),btn(1,'Стоп',true,'action')]);tip='До 21 осталось '+(21-m.score[p]);
 }else if(id==='pig'){
   table.classList.add('panel');
   content=tell(m.finished?'Всего очков':'Очки хода')+'<strong class="pot">'+(m.finished?Math.max(...m.score):m.bank)+'</strong><div class="dice '+(fresh&&m.last===0?'roll':'')+'">'+(m.die?pips(m.die):m.finished?'✓':'?')+'</div>';
   menu=tags([btn(0,'Бросить',true,'action strong'),btn(1,m.bank?'Забрать +'+m.bank:'Забрать',can(1),'action')]);tip=m.bank?(m.score[p]+m.bank>=50?'Заберите очки для победы':'После сбора · '+(m.score[p]+m.bank)+' из 50'):m.report||'Единица сжигает очки хода';
 }else if(id==='penalty'||id==='rps'){
   const kick=id==='penalty',names=kick?directions:signs,r=m.result;
   if(r)table.classList.add('resolved');
   table.classList.add('panel');
   const label=kick?(m.pending<0?'Удар по воротам':'Прыжок вратаря'):'Выберите жест';
   const glyphs=kick?['↖','↑','↗']:['✊','✌','✋'];
   const outcome=r?(kick?(r.a===r.i?'Сейв!':'Гол!'):r.w===-1?'Ничья':'Победа · '+team(r.w)):'';
   content= kick?'<div class="pitch"><div class="goal-net"></div><span class="keeper" style="left:'+(r?20+r.i*30:50)+'%">🧤</span><span class="ball" style="left:'+(r?20+r.a*30:50)+'%;top:'+(r?24:78)+'%">⚽</span></div>':
    '<div class="gestures">'+(r?glyphs[r.a]:'?')+' <small>×</small> '+(r?glyphs[r.i]:'?')+'</div>';
   content+=tell(outcome||label);
   if(r)content+=tell(team(r.p)+' · '+names[r.a]+'　'+team(1-r.p)+' · '+names[r.i]);
   menu=tags(names.map((s,i)=>btn(i,'<span>'+glyphs[i]+'</span>'+s,true,'action gesture')));
   tip=(ctx.local&&m.pending>=0?'Передайте телефон · ':'')+label;
 }else if(id==='sos'){
   content=grid(5,i=>btn(i,b[i]<0?'':['S','O'][b[i]],b[i]<0,'tile letter l'+b[i]+marked(i)+recent(i),spot(i,5)+(b[i]<0?'':b[i]?' O':' S')));
   menu=tags(['S','O'].map((t,v)=>btn('l'+v,t,true,'action '+(ctx.mode===v?'strong':''))));
   pick=v=>{if(typeof v==='string'){ctx.mode=+v[1];redraw()}else play(v+25*ctx.mode)};
   tip=(m.line?.length?'+'+m.line.length/3+' · Ходите ещё · ':'')+'Поставьте '+(ctx.mode?'O':'S')+' на поле';
 }else if(id==='sum'){
   content=grid(3,i=>btn(i,i+1,b[i]<0,'tile num t'+b[i]+marked(i)+recent(i),String(i+1)+(b[i]>=0?', '+team(b[i]):'')));
   tip='Три ваших числа должны дать 15';
 }else if(id==='hex'){
   table.classList.add('hexboard');
   content=range(49).map(i=>btn(i,'',can(i),'hexagon t'+b[i]+marked(i)+recent(i),spot(i,7),point(1.5+(i%7)*9.7+Math.floor(i/7)*4.85,3+Math.floor(i/7)*13))).join('');
   tip=p?'Соедините левый и правый края':'Соедините верхний и нижний края';
 }else if(id==='flood'){
   content=grid(7,i=>'<div class="paint t'+b[i]+(m.changed.includes(i)?' captured':'')+'" style="background:'+swatches[m.paint[i]]+'">'+(b[i]<0?sigils[m.paint[i]]:b[i]?'○':'✕')+'</div>');
   menu=tags(swatches.map((s,i)=>btn(i,sigils[i],can(i),'action splash-button','Цвет '+(i+1),'background:'+s)));
   tip=(p?'○':'✕')+' · Выберите цвет · До цели '+(25-m.score[p]);

 }else if(id==='mill'||id==='sim'){
   const six=id==='sim',pts=six?points:millpoints;
   table.classList.add('network');
   const placing=!six&&m.reserve[p]>0&&!m.capture;
   const dest=i=>six?side(selected,i):24+selected*24+i;
   const open=i=>six?sides.some(([s,t],j)=>can(j)&&(i===s||i===t)):placing?can(i):m.capture?can(600+i):legal.some(j=>Math.floor((j-24)/24)===i);
   content=svg(six?sides.map(([a,c],i)=>b[i]<0?'':line(pts,a,c,'t'+b[i]+marked(i)+recent(i))).join(''):lines.map(([s,_,t])=>line(pts,s,t)).join(''));
   content+=pts.map(([x,y],i)=>{
     const target=selected!==null&&i!==selected&&can(dest(i));
     return btn(i,six||b[i]<0?'':gem(b[i]),open(i)||target,'joint '+(six?'big':recent(i))+(selected===i?' picked':target||m.capture&&open(i)?' target':''),'Точка '+(i+1),point(x,y))
   }).join('');
   pick=i=>{if(placing)return play(i);if(m.capture)return play(600+i);if(selected!==null&&i!==selected&&can(dest(i)))play(dest(i));else choose(i)};
   tip=six?'Соедините две точки без треугольника':placing?'Поставьте фишку · Осталось '+m.reserve[p]:m.capture?'Мельница! Снимите чужую фишку':'Выберите фишку и свободную точку';
 }else if(id==='isola'||id==='trail'){
   const ice=id==='isola';
   content=grid(7,i=>btn(i,b[i]===0||b[i]===1?(ice?'<span class="bird t'+b[i]+'">🐧</span>':gem(b[i])):'',can(i),'tile '+(ice?'ice':'road')+' t'+b[i]+(can(i)&&!lock?(m.remove?' melt':' target'):'')+recent(i),spot(i,7)));
   tip=m.remove?'Уберите свободную льдину':'Выберите соседнюю клетку';
 }else{
   const n=id==='race'?6:id==='ataxx'?7:5;
   const src=i=>legal.some(v=>(v>>6)===i),dest=i=>selected!==null&&can(64*selected+i);
   content=grid(n,i=>{
     let item='';
     if(b[i]>=0){
       if(id==='race')item=chessPiece(b[i]?'p':'P');
       else if(id==='stacks')item='<i class="tower t'+b[i]+'" style="--level:'+m.heights[i]+'">'+m.heights[i]+'</i>';
       else item='<i class="virus t'+b[i]+'">••</i>';
     }
     const jump=id==='ataxx'&&dest(i)&&(Math.abs(i%n-selected%n)>1||Math.abs(Math.floor(i/n)-Math.floor(selected/n))>1);
     return btn(i,item,src(i)||dest(i),'tile '+((i%n+Math.floor(i/n))%2?'ebony':'ivory')+(selected===i?' picked':dest(i)?jump?' target jump':' target':src(i)&&!lock?' selectable':'')+recent(i)+(m.changed.includes(i)?' captured':'')+(i===m.from?' origin':''),spot(i,n)+(jump?', прыжок':''));
   });
   pick=v=>dest(v)?play(selected*64+v):choose(v);
   tip=selected!==null?(id==='ataxx'?'● Копия · ○ Прыжок':id==='stacks'?'Сложите башни до высоты 5':'Выберите клетку для хода'):id==='race'?(p?'Мята идёт вниз ↓':'Коралл идёт вверх ↑'):id==='stacks'?'Выберите башню любого цвета':'Выберите вирус для хода';
 }
 table.innerHTML=content;aid.innerHTML=m.finished?'':menu;
 if(fresh)table.classList.add('played');
 hint.textContent=m.finished?result(m):ctx.stale?'Восстанавливаем связь…':wait?waiting:tip;
 const respond=e=>{
   const node=e.target.closest('button[data-play]');
   if(!node||node.disabled||lock||ctx.closed||key!==m.round+'/'+m.seq)return;
   const v=node.dataset.play;pick(/^\d+$/.test(v)?Number(v):v);
 };
 table.onclick=aid.onclick=respond;
}

