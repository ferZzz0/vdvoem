import {sides,side,lines,signs,directions,bones,chessIndex} from './extra.js';
import {chessPiece} from './chess-art.js';
import {stoneDrag,stoneAim} from './corners.js';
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
import {cardArt,cardBack} from './durak.js';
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
 case 'chess':return m.winner!==null?'Мат':m.chess.isStalemate()?'Пат':m.chess.isInsufficientMaterial()?'Недостаточно фигур для мата':m.chess.isDrawByFiftyMoves()?'Правило 50 ходов':'Троекратное повторение';
 case 'domino':return m.hands.some(h=>!h.length)?'Выложена последняя костяшка':m.winner===null?'Рыба · точек поровну':'Рыба · побеждает игрок с меньшей суммой точек';
 case 'fleet':return m.report+' · '+score;
 case 'sum':return m.line?m.line.map(i=>i+1).join(' + ')+' = 15':'Тройки с суммой 15 нет';
 case 'sim':return team(m.board[m.last])+' · Треугольник замкнут';
 case 'hex':return 'Края поля соединены';
 case 'race':return m.last<6||m.last>=30?'Пешка дошла до края':m.score.includes(0)?'Взята последняя пешка':'Нет доступных ходов';
 case 'ataxx':return (m.score.includes(0)?'Один цвет':!m.board.includes(-1)?'Поле заполнено':m.seq>=120?'120 ходов':'Ходов нет')+' · '+score;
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
   // При реванше цвет меняется вместе с номером раунда. Разворачиваем
   // только геометрию, а координаты полей и коды в журнале остаются общими.
   const rev=!ctx.local&&viewer===1,display=i=>rev?63-i:i;
   const v=m.chessLast,drop=ctx.chessDrop===key;
   const vector=(from,to)=>[display(to)%8-display(from)%8,(display(to)>>3)-(display(from)>>3)];
   const translate=(from,to)=>{
     const [dx,dy]=vector(from,to);
     return '--ch-x:'+(-dx*100)+'%;--ch-y:'+(-dy*100)+'%';
   };
   const [dx,dy]=v?vector(m.from,m.last):[0,0];
   const direction='--ch-dir:'+Math.atan2(dy,dx)+'rad';
   const yours=viewer?'Вы играете чёрными':'Вы играете белыми';
   // Шах может быть вскрытым или двойным. Последняя фигура не обязана быть
   // той, которая бьёт короля. Цвет берём с доски, в том числе на мате.
   const blackToMove=m.chess.turn()==='b';
   const king=m.check?b.indexOf(blackToMove?'k':'K'):-1;
   const checks=king<0?[]:m.chess.attackers(chessSquare(king),blackToMove?'w':'b').map(chessIndex);
   const rays=new Map();
   for(const start of checks){
     if(!/[qbr]/i.test(b[start]))continue;
     const [x,y]=vector(start,king),span=Math.max(Math.abs(x),Math.abs(y));
     const ray='<span aria-hidden="true" class="ch-ray" style="width:'+(x&&y?142:100)+'%;transform:rotate('+Math.atan2(y,x)+'rad)"></span>';
     for(let j=1;j<span;j++)rays.set(start+j*(king-start)/span,ray);
   }
   const passant=ep?chessIndex(ep.to)+(p?-8:8):-1;
   const rooks=castles.map(v=>chessIndex(v.from)+(v.to[0]==='g'?3:-4));
   const axisFocus=ctx.choice??selected??m.last;
   table.classList.add(rev?'ch-black':'ch-white');
   if(m.check)table.classList.add('ch-check');
   content=grid(8,k=>{
     const i=display(k),t=b[i],d=m.moves[dst(i)[0]],active=sources.has(i),black=t&&t===t.toLowerCase();
     const check=i===king,threat=checks.includes(i),rookReady=rooks.includes(i);
     const mark=on=>axisFocus>=0&&on?' ch-axis':'';
     const coord=chessSquare(i),axis=(k>=56?'<span class="file'+mark(i%8===axisFocus%8)+'">'+coord[0]+'</span>':'')+(k%8===0?'<span class="rank'+mark((i>>3)===(axisFocus>>3))+'">'+coord[1]+'</span>':'');
     const action=d?.promotion?'Превращение':d?.castle?'Рокировка':d?.enPassant?'Взятие на проходе':d?.captured?'Взятие':d?'Ход':selected===i?'Снять выбор':'';
     const state=selected===i?' picked':d?' target'+(d.captured?' victim':d.castle?' castle':''):i===m.last||i===m.from||m.changed.includes(i)?' moved':'';
     const trail=i===m.from?', отсюда ходили на '+chessSquare(m.last):i===m.last?', последний ход с '+chessSquare(m.from):'';
     const note=threat?', объявляет шах':i===passant?', можно взять на проходе':rookReady?', можно рокировать':'';
     const label=coord+(t?', '+piece(t)+', '+(black?'чёрные':'белые'):'')+trail+(action?', '+action:'')+(check?(m.winner===null?', шах':', мат'):'')+note;
     const badge=d?.castle?'<span class="rook-hop">'+castleName(d)+'</span>':d?.enPassant?'<span class="pawn-take">×</span>':'';
     const sight=threat||i===passant||rookReady?'<span aria-hidden="true" class="ch-sight '+(rookReady?'ch-rook':i===passant?'ch-passant':'ch-threat')+'"></span>':'';
     const arriving=fresh&&!drop&&i===m.last,rook=fresh&&v?.castle&&i===m.changed[1];
     const taken=fresh&&v?.captured&&i===(v.enPassant?m.changed[0]:m.last);
     const ghost=taken?'<span class="ch-taken">'+chessPiece(p?v.captured:v.captured.toUpperCase())+'</span>':'';
     const travel=arriving?translate(m.from,i):rook?translate(m.changed[0],i):'';
     const arrow=i===m.from?direction:'';
     const effect=(travel?' ch-slide':'')+(i===m.from?' ch-source':'')+(d?.enPassant?' ch-ep':'')+(v?.promotion&&i===m.last?' ch-crowned':'');
     return btn(i,axis+(rays.get(i)||'')+ghost+chessPiece(t)+badge+sight,!!(d||active),'tile '+((i%8+(i>>3))%2?'ebony':'ivory')+state+(check?' danger':'')+recent(i)+(ctx.choice===i?' pending':'')+effect,label,travel||arrow);
   });
   if(ctx.choice!==null){
     const order='qrbn';
     const options=dst(ctx.choice).slice().sort((a,b)=>order.indexOf(m.moves[a].promotion)-order.indexOf(m.moves[b].promotion));
     menu=tags(options.map(k=>{
       const t=m.moves[k].promotion;
       return btn('promotion'+k,chessPiece(p?t:t.toUpperCase())+'<span>'+name(t)+'</span>',true,'action promote',name(t));
     }));
   }
   const glyph='<svg class="ch-arrow" style="'+direction+'" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10H17M11 4l6 6-6 6"/></svg>';
   const last=!v?'':v.castle?'Рокировка '+castleName(v):v.from+(v.captured?' × ':glyph)+v.to+(v.promotion?' = '+piece(v.promotion):'')+(m.check?' +':'');
   if(!menu&&!choices.some(v=>v.promotion)){
     const values={P:1,N:3,B:3,R:5,Q:9,K:0};
     const lead=b.reduce((s,t)=>t?s+(t===t.toUpperCase()?1:-1)*values[t.toUpperCase()]:s,0);
     const quiet=Number(m.chess.fen().split(' ')[4]);
     const balance=quiet>=90?'До ничьей · '+(100-quiet):lead?(lead>0?'Белые':'Чёрные')+' +'+Math.abs(lead):'Материал поровну';
     const move=last?'<span class="ch-record" aria-label="'+v.from+' на '+v.to+(v.captured?', взятие':'')+(m.check?', шах':'')+'">'+chessPiece(b[m.last])+last+'</span>':'';
     const legend='<span class="ch-legend"><i></i>Ход <i></i>Взятие <i></i>Рокировка</span>';
     menu='<div class="ch-guide">'+(!v||selected!==null?legend:move+'<span>'+balance+'</span>')+'</div>';
   }
   waiting=m.check?(ctx.training?'Шах боту':'Шах сопернику'):!v?yours:waitingTurn;
   const warning=checks.length>1?'Двойной шах · Ходите королём':checks.length?'Шах с '+chessSquare(checks[0])+' · Защитите короля':'Шах! Защитите короля';
   if(ctx.choice!==null)tip=chessSquare(ctx.choice)+' · Кем станет пешка?';
   else if(selected===null)tip=m.check?warning:v?.enPassant?'Пешка взята на проходе':!ctx.local&&m.seq<=1?yours:v?'Выберите фигуру':'Нажмите или перетащите фигуру';
   else if(ep)tip='Взятие на проходе · '+ep.to;
   else if(castles.length)tip='Рокировка · '+castles.map(v=>v.to).join(' или ');
   else if(choices.some(v=>v.promotion))tip='Выберите поле для превращения';
   else tip=(m.check?'Шах! ':name(b[selected])+' ')+chessSquare(selected)+' · Выберите поле';
   pick=i=>{
     const keyboard=table.ownerDocument?.activeElement?.matches('#board button:focus-visible');
     if(typeof i==='string'){
       const k=Number(i.slice(9));
       if(ctx.choice!==null&&dst(ctx.choice).includes(k))play(k);
       return;
     }
     const options=dst(i);
     if(!options.length)choose(i);
     else if(options.length===1)return play(options[0]);
     else{ctx.choice=ctx.choice===i?null:i;redraw()}
     // Отрисовка заменяет кнопки. При работе клавиатурой сохраняем фокус
     // внутри выбранного действия, включая выбор фигуры при превращении.
     if(keyboard&&!ctx.closed){
       const next=aid.querySelector('.promote')||table.querySelector('.target')||table.querySelector('[data-play="'+i+'"]:enabled');
       next?.focus({preventScroll:true});
     }
   };
   // До порога движения оставляем обычный клик. Захват на доске переживает
   // перерисовку клеток, а отпускание использует ту же проверку, что и касание.
   if(!lock)table.onpointerdown=e=>{
     const cell=e.target.closest('button[data-play]');
     if(!cell||cell.disabled||!e.isPrimary||e.button!==0)return;
     const from=Number(cell.dataset.play);
     if(!sources.has(from))return;
     const stop=()=>{table.onpointermove=table.onpointerup=table.onpointercancel=null};
     table.onpointercancel=table.onpointerup=ev=>{if(ev.pointerId===e.pointerId)stop()};
     table.onpointermove=ev=>{
       if(ev.pointerId!==e.pointerId||Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<7)return;
       if(ctx.closed||ctx.stale||key!==m.round+'/'+m.seq||!(ev.buttons&1)){stop();return}
       table.setPointerCapture(ev.pointerId);
       const previousChoice=ctx.choice;
       ctx.sel=from;ctx.choice=null;redraw();
       const origin=table.querySelector('[data-play="'+from+'"]');
       const rect=origin.getBoundingClientRect(),figure=origin.querySelector('.royal');
       origin.classList.add('carrying');
       let over;
       const follow=event=>{
         if(event.pointerId!==e.pointerId||ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
         figure.style.transform='translate('+(event.clientX-rect.left-rect.width/2)+'px,'+(event.clientY-rect.top-rect.height/2)+'px) scale(1.12)';
         let next=table.ownerDocument.elementFromPoint(event.clientX,event.clientY)?.closest('button.target');
         if(!table.contains(next))next=null;
         if(next===over)return;
         over?.classList.remove('landing');over=next;
         over?.classList.add('landing');
         if(!over){hint.textContent='Отпустите для отмены';return}
         const to=chessSquare(Number(over.dataset.play)),src=chessSquare(from);
         const move=m.moves.find(move=>move.from===src&&move.to===to);
         const what=move.promotion?'Превращение':move.castle?'Рокировка':move.enPassant?'На проходе':move.captured?'Взятие':name(b[from]);
         hint.textContent=what+' · '+src+(move.captured?' × ':' – ')+to;
       };
       table.onpointermove=follow;follow(ev);
       table.onpointerup=table.onpointercancel=event=>{
         if(event.pointerId!==e.pointerId)return;
         stop();follow(event);
         if(ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
         if(event.type==='pointerup'&&over&&!over.disabled){
           ctx.chessDrop=m.round+'/'+(m.seq+1);over.click();ctx.chessDrop=null;
         }else{
           // Отмена жеста сохраняет ровно тот выбор, который был до переноса.
           ctx.sel=selected;ctx.choice=previousChoice;redraw();
         }
       };
     };
   };
 }else if(id==='fleet'){
   // Только у владельца отдельного экрана есть доступ к своему размещению.
   // На общем телефоне даже сохранённый переключатель не открывает корабли.
   const privateBoard=!ctx.replay&&ctx.local===false&&!m.finished&&!ctx.paper?.waiting;
   const deckKey=m.round+'/'+viewer;
   const defense=privateBoard&&ctx.fwDeck===deckKey;
   const shooter=ctx.replay?(ctx.actor??0):defense?1-viewer:viewer;
   const shots=m.shots[shooter],safe=m.safe[shooter],log=m.fleetLog[shooter],last=m.lastShot[shooter];
   const alphabet='АБВГДЕЖЗИК';
   const fired=m.repeat?p:1-p,own=fired===shooter;
   if(defense)table.classList.add('fw-defense');
   // При промахе на одном телефоне под пальцем сразу оказывается другое поле.
   // Подавляем только второе быстрое нажатие по той же клетке при передаче хода.
   if(!lock&&!defense){
    let pressed=false;
    table.onpointerdown=e=>{
     const origin=e.target.closest('.water:enabled');
     if(!origin||!e.isPrimary||e.button!==0)return;
     // Даже очень быстрый первый сдвиг может попасть сразу за границу карты.
     origin.setPointerCapture(e.pointerId);
     pressed=true;
     let dragging=false,over=null;
     const trace=cell=>{
      over?.classList.remove('fw-aim');
      for(const node of table.querySelectorAll('.fw-scan'))node.classList.remove('fw-scan');
      over=cell;
      if(!over)return;
      over.classList.add('fw-aim');
      const i=Number(over.dataset.play);
      for(let j=0;j<10;j++){
       table.children[10*j+i%10].classList.add('fw-scan');
       table.children[i-i%10+j].classList.add('fw-scan');
      }
     };
     table.classList.add('fw-tracing');
     trace(origin);
     const aim=ev=>{
      const el=table.ownerDocument.elementFromPoint(ev.clientX,ev.clientY)?.closest('.water:enabled');
      if(el===over)return;
      trace(el&&table.contains(el)?el:null);
     };
     table.onpointermove=ev=>{
      if(ev.pointerId!==e.pointerId||ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
      if(!dragging&&Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<6)return;
      if(!dragging){table.setPointerCapture(e.pointerId);dragging=true}
      aim(ev);
     };
     table.onpointerup=table.onpointercancel=ev=>{
      if(ev.pointerId!==e.pointerId)return;
      table.onpointermove=table.onpointerup=table.onpointercancel=null;
      if(dragging&&ev.type==='pointerup')aim(ev);
      table.classList.remove('fw-tracing');
      const target=over;
      trace(null);
      if(ev.type==='pointercancel')pressed=false;
      if(dragging&&ev.type==='pointerup'&&target&&!ctx.stale&&!ctx.closed&&key===m.round+'/'+m.seq)target.click();
     };
    };
    pick=i=>{
     if(!can(i))return;
     const lastTap=ctx.fwTap,now=performance.now();
     if(ctx.local&&pressed&&!m.repeat&&lastTap?.next===key&&i===lastTap.cell&&now-lastTap.time<350){
      pressed=false;
      return;
     }
     ctx.fwTap=pressed?{next:m.round+'/'+(m.seq+1),time:now,cell:i}:null;
     play(i);
    };
   }
   const wrecks=log.filter(s=>s.wreck.length);
   const marks={
    sea:'<path d="M4 13q3 3 6 0t6 0t6 0t6 0M8 19q2 2 5 0t6 0t5 0"/>',
    splash:'<ellipse cx="16" cy="21" rx="11" ry="4"/><path d="M16 19c-6 0-5-5 0-12 5 7 6 12 0 12Z" fill="currentColor" stroke="none"/><path d="m6 11 2 2m18-2-2 2"/>',
    blast:'<path d="M8 25c-5-6-2-12 2-15 0 3 1 4 3 5 3-5-1-8 2-13 6 4 10 10 8 15 2-1 3-3 3-4 5 10-5 18-13 15Z" fill="#ffdb56" stroke="#ad3725" stroke-width="1.5"/><path d="M13 26c-2-3 3-6 4-10 7 10 1 14-4 10Z" fill="#fffada" stroke="none"/>',
    sunk:'<path d="M10 10l12 12M22 10 10 22" stroke-width="3.6"/>'
   };
   content=grid(10,i=>{
    const col=alphabet[i%10],row=1+Math.floor(i/10);
    const axes=(i<10?'<span class="file'+(i===last%10?' aimed':'')+'">'+col+'</span>':'')+
      (i%10===0?'<span class="rank'+(row===1+Math.floor(last/10)?' aimed':'')+'">'+row+'</span>':'');
    const wreck=wrecks.find(s=>s.wreck.includes(i))?.wreck;
    const ship=wreck||(defense&&m.fleets[viewer].find(s=>s.includes(i)));
    const mark=wreck?'sunk':shots[i]===1?'blast':shots[i]===0?'splash':safe[i]?'safe':ship?'fw-deck':'sea';
    const kind=wreck?'blast sunk':mark;
    const firing=own&&i===last,justSunk=own&&wreck?.includes(last);
    const hull=ship?'<span class="fleet-hull" aria-hidden="true"></span>':'';
    const sight=mark==='sea'&&!defense?'<span class="fw-sight" aria-hidden="true">'+col+row+'</span>':'';
    const symbol=ship?'':safe[i]?'<span class="fw-dot'+(own&&m.autoWater.includes(i)?' fw-mark':'')+'"></span>':
      '<svg aria-hidden="true" viewBox="0 0 32 32">'+marks[mark]+'</svg>'+sight;
    const label=wreck?'потоплен, палуб '+wreck.length:shots[i]===1?'попадание':shots[i]===0?'мимо':safe[i]?'точно вода':
      ship?'свой корабль, палуб '+ship.length:defense?'вода':lock?'нет выстрела':'выстрелить';
    return btn(i,axes+hull+symbol,!defense&&mark==='sea','tile water '+kind+(i===last?' latest':'')+(firing?' fired':'')+
     (justSunk?' torpedoed':''),col+row+', '+label+(i===last?', последний выстрел':''));
   });
   content+='<svg class="fw-compass" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="#76ccf3"/><path d="M12 1L16 13 12 11 8 13Z" fill="#ffda65"/><path d="M12 23 8 13 12 15 16 13Z" fill="#fff"/></svg>';
   // Видимые силуэты собираем по целым кораблям. На карте стрельбы это только
   // открытые обломки. Отдельная раненая палуба не выдаёт длину и курс судна.
   const visibleFleet=defense?m.fleets[viewer]:wrecks.map(s=>s.wreck);
   const vesselNames=['','Катер','Эсминец','Крейсер','Линкор'];
   const pointAt=i=>(i%10*40+20)+' '+(Math.floor(i/10)*40+20);
   const wake='<path d="M3 11Q10 1 24 2M4 29Q11 38 24 38" stroke="#93f6ff" stroke-width="1.8" opacity=".8"/>';
   const gun='<circle cx="2" cy="1" r="9" fill="#164067"/><circle cx="2" r="7.5" fill="#4785aa"/>'+
    '<path d="M-4-3H-12M-4 3H-12" stroke="#122c52" stroke-width="4.3"/><path d="M-4-3.5H-11M-4 2.5H-11" stroke="#e9f5ff" stroke-width="1.6"/>'+
    '<path d="M-4-5 4-7 8-4V4L4 7-4 5Z" fill="#aecfde" stroke="#15395c" stroke-width="1.8"/><circle cx="2" r="2.5" fill="#4a7187"/>';
   const cabin='<path d="M-4-9H7V9H-4L-9 5V-5Z" fill="#fff4cc" stroke="#15315a" stroke-width="2.2"/>'+
    '<path d="M-1-5 -4-3V3L-1 5" stroke="#31688d" stroke-width="2.8"/><path d="M3-5V5" stroke="#df8250" stroke-width="2.2"/>';
   const funnel='<rect x="-10" y="-7" width="20" height="14" rx="4" fill="#1c5269" stroke="#0f3851" stroke-width="2"/>'+
    '<path d="M-4-4V4M4-4V4" stroke="#ffac59" stroke-width="5"/><path d="M-4-4V-2M4-4V-2" stroke="#fff5ce" stroke-width="5"/>';
   const wreckMark='<circle r="11.5" fill="#2b2139"/><path d="M-6.5-6.5L6.5 6.5M6.5-6.5L-6.5 6.5" stroke="#fff5e0" stroke-width="4"/>';
   const vessel=ship=>{
    const n=ship.length,w=n*40,first=ship[0],vertical=ship[1]-first===10;
    const sunk=m.sunk[shooter].includes(first),now=sunk&&own&&ship.includes(last)&&fresh;
    const origin='translate('+(first%10*40+(vertical?40:0))+' '+(Math.floor(first/10)*40)+')'+(vertical?' rotate(90)':'');
    const side=sunk?'#ff997f':'#e5fff7';
    const hull='M2 20Q9 7 23 6H'+(w-11)+'Q'+(w-4)+' 6 '+(w-4)+' 13V27Q'+(w-4)+' 34 '+(w-11)+' 34H23Q9 33 2 20Z';
    const parts=ship.map((i,k)=>{
     const fixture=sunk?wreckMark:shots[i]===1?'<circle r="10" fill="#75343e"/>':
      n===1||k===1?cabin:k===0?gun:k===n-1?'<g transform="rotate(180)">'+gun+'</g>':funnel;
     const plate=k?'<path d="M-20-12V12" stroke="'+(sunk?'#ed937c88':'#1a456f88')+'" stroke-width="1.8"/>':'';
     return '<g transform="translate('+(k*40+20)+' 20)">'+plate+
      '<g'+(now?' class="fw-capsize" style="--step:'+Math.abs(ship.indexOf(last)-k)+'"':'')+'>'+fixture+'</g></g>';
    }).join('');
    const aft='<path d="M'+(w-4)+' 12h1v16h-1" stroke="#19315a" stroke-width="3"/>';
    return '<g transform="'+origin+'">'+(!sunk?wake:'')+
     '<g class="fw-vessel'+(sunk?' fw-wreck':'')+(now?' fw-foundering':'')+'">'+
     '<path d="'+hull+'" fill="#0b2145" stroke="#0b2145" stroke-width="4" transform="translate(0 1.4)"/>'+
     '<path d="'+hull+'" fill="url(#fw-'+(sunk?'burnt':'steel')+')" stroke="'+side+'" stroke-width="2"/>'+
     '<path d="M12 14Q18 9 25 9H'+(w-10)+'" stroke="'+side+'" opacity=".65" stroke-width="1.5"/>'+
     aft+parts+'</g></g>';
   };
   const hulls=visibleFleet.map(vessel).join('');
   const fires=defense?visibleFleet.flat().filter(i=>shots[i]===1&&!m.sunk[shooter].includes(i)).map(i=>
    '<g transform="translate('+pointAt(i)+')"><g transform="translate(-16 -17)">'+marks.blast+'</g></g>').join(''):'';
   const lastMark=last<0?'':'<g transform="translate('+pointAt(last)+')"><path class="fw-last'+(own?'':' fw-prior')+
    '" d="M-17-8V-17H-8M8-17H17V-8M17 8V17H8M-8 17H-17V8"/></g>';
   const detonate=last>=0&&fresh&&own;
   const hit=last>=0&&shots[last]===1;
   const effects=!detonate?'':'<g transform="translate('+pointAt(last)+')" class="fw-salvo'+(hit?' fw-fired':'')+'">'+
    '<circle class="fw-ripple" r="17" stroke="'+(hit?'#ffec82':'#d7faff')+'" stroke-width="2.4"/>'+
    (hit?'<path class="fw-flare" d="M0-22 5-10 18-15 13-4 24 1 12 6 16 17 4 12 0 23-5 12-19 17-13 4-24 0-12-5-16-18-5-11Z" fill="#fff7ab" stroke="#ff9646" stroke-width="2.1"/>':'')+
    range(9).map(k=>'<g transform="rotate('+(k*40+12)+')"><g class="fw-spray" style="--step:'+(k%3)+'">'+
     (hit?'<path d="M0-10v-6" stroke="'+(k%2?'#fffad7':'#ffc45c')+'" stroke-width="3.2"/>':
      '<ellipse cy="-13" rx="2.1" ry="3.6" fill="#ddfbff"/>')+'</g></g>').join('')+'</g>';
   if(hulls||last>=0)content+='<svg aria-hidden="true" class="fw-chart" viewBox="0 0 400 400" preserveAspectRatio="none">'+
    '<defs><linearGradient id="fw-steel" x2="0" y2="1"><stop stop-color="#86ffe0"/><stop offset=".45" stop-color="#3dd8c2"/><stop offset="1" stop-color="#169ba4"/></linearGradient>'+
    '<linearGradient id="fw-burnt" x2="0" y2="1"><stop stop-color="#a34949"/><stop offset=".54" stop-color="#652d49"/><stop offset="1" stop-color="#421c3d"/></linearGradient></defs>'+
    hulls+fires+lastMark+effects+'</svg>';
   const ships=[0,1,3,6,7,2,4,5,8,9].map(k=>{
    const {size,wreck}=log[k];
    const lost=!!wreck.length;
    return '<span class="fleet-ship'+(lost?' lost':'')+(fresh&&own&&wreck.includes(last)?' struck':'')+
     '" role="img" aria-label="Палуб '+size+(lost?', потоплен':', на плаву')+'">'+range(size).map(()=>'<i></i>').join('')+'</span>';
   }).join('');
   const state=!m.seq?'':!m.repeat?' miss':m.sunk[fired].includes(m.last)?' sunk':' hit';
   // Мини-карта показывает только известные выстрелы на противоположном поле.
   const incoming=m.lastShot[1-viewer],coord=incoming<0?'':alphabet[incoming%10]+(1+Math.floor(incoming/10));
   const other=1-shooter,mark=m.lastShot[other],pin=mark<0?'':alphabet[mark%10]+(1+Math.floor(mark/10));
   const guides=mark<0?'':'<path d="M0 '+(Math.floor(mark/10)*10+5)+'h100M'+(mark%10*10+5)+' 0v100" stroke="#fff591" stroke-width="1.8" opacity=".54"/>';
   const radar=guides+m.shots[other].map((v,i)=>{
    const x=i%10*10+5,y=Math.floor(i/10)*10+5;
    const dot=v<0?'<circle cx="'+x+'" cy="'+y+'" r="1.45" fill="#95cbff88"/>':
      v===0?'<circle cx="'+x+'" cy="'+y+'" r="3.1" fill="#a9efff"/>':
      '<path d="M-2.6-2.6l5.2 5.2m0-5.2-5.2 5.2" stroke="#ff8569" stroke-width="2.9" stroke-linecap="round" transform="translate('+x+' '+y+')"/>';
    return dot+(i===mark?'<circle class="fw-ring" cx="'+x+'" cy="'+y+'" r="5" fill="none" stroke="#ffe874" stroke-width="1.8"/>':'');
   }).join('');
   const underFire=incoming<0?'':m.shots[1-viewer][incoming]===0?'мимо':m.sunk[1-viewer].includes(incoming)?'потоплен':'попадание';
   const impact=mark>=0&&fired===other;
   const radarTitle=defense?(pin?'Ваш последний выстрел, '+pin:'Вы ещё не стреляли'):
    (coord?'Последний выстрел по вам, '+coord+', '+underFire:'По вашему флоту ещё не стреляли');
   const view=defense?'К стрельбе':privateBoard?'Мой флот':'По вам';
   const tag=privateBoard?'button':'section';
   menu='<div class="fleet-rack'+state+(fresh?' signal':'')+'"><section><b>'+(defense?'Своих':'На плаву')+' '+(log.length-wrecks.length)+' из '+log.length+'</b>'+
     '<span class="fw-ships" role="group" aria-label="'+(defense?'Ваш флот':'Корабли '+(ctx.training?'бота':'соперника'))+'">'+ships+'</span></section>'+
     '<'+tag+(privateBoard?' type="button" aria-controls="board" aria-label="'+(defense?'Вернуться к стрельбе':'Посмотреть свой флот')+'. '+radarTitle+'"':'')+
     ' class="fw-incoming'+(privateBoard?' fw-toggle':'')+(defense?' fw-back':'')+(impact?' fw-inbound':'')+(impact&&fresh?' fw-impact':'')+
     (mark>=0&&m.shots[other][mark]===1?' fw-damage':'')+'"><span>'+view+'<b>'+(defense?'← '+(pin||'Назад'):coord||(privateBoard?'Открыть':'—'))+'</b></span>'+
     '<svg role="img" aria-label="'+radarTitle+'" viewBox="-2 -2 104 104">'+radar+'</svg></'+tag+'></div>';
   if(privateBoard)queueMicrotask(()=>{
    const toggle=aid.querySelector?.('.fw-toggle');
    if(!toggle||ctx.closed||key!==m.round+'/'+m.seq)return;
    toggle.onclick=e=>{
     if(ctx.closed||key!==m.round+'/'+m.seq||ctx.local)return;
     ctx.fwDeck=defense?null:deckKey;
     redraw();
     if(!e.detail)aid.querySelector('.fw-toggle')?.focus({preventScroll:true});
    };
   });
   const sunkNow=m.repeat&&m.fleetLog[fired].find(s=>s.wreck.includes(m.last));
   const report=sunkNow?m.report.replace('Потоплен!',vesselNames[sunkNow.size]+' потоплен'):m.report.replace('Попадание!','Попадание');
   tip=!m.seq?'Коснитесь волны или сдвиньте прицел':m.repeat?report+' · Ещё выстрел!':
     ctx.local?m.report+' · Передайте телефон':rival+' · '+m.report+' · Ваш ход';
   if(m.seq)waiting=(fired===viewer?'Вы':rival)+' · '+report;
   if(defense)tip=waiting='Ваш флот · '+(coord?coord+' · '+underFire:'По вам ещё не стреляли');
 }else if(id==='domino'){
   const h=m.hands[viewer],l=m.chain[0]?.[0],r=m.chain.at(-1)?.[1];
   const n=m.chain.length,draw=m.last===56,pass=m.last===57;
   const joined=!(ctx.paper&&!ctx.host&&!m.seq&&!m.round);
   const name=i=>ctx.local?team(i):i===viewer?'Вы':rival;
   table.classList.add('panel');
   const total='<span>На столе <b>'+n+'</b></span>';
   // Полная цепочка состоит только из открытых костяшек. Её можно изучить и в чужой ход.
   const columns=n<=6?3:n<=12?4:5;
   const newest=n&&!draw&&!pass?(m.last<28?0:n-1):-1;
   const exposes=(tile,side)=>{
     const [a,b]=bones[tile];
     return a===(side?r:l)?b:a;
   };
   const arranged=(tile,side)=>side?[r,exposes(tile,1)]:[exposes(tile,0),l];
   const log=ctx.replay||n<=4?total:'<details class="dm-log"><summary>'+total+'<em>Закрыть</em></summary>'+
     '<div class="dm-archive"><strong>Цепочка слева направо</strong><div style="--columns:'+columns+';--lines:'+Math.ceil(n/columns)+'">'+
     m.chain.map((v,i)=>'<span class="dm-mini'+(i===newest?' dm-fresh':'')+'" role="img" aria-label="'+(i+1)+'. '+v.join(' и ')+(i===newest?', последний ход':'')+'">'+bone(v)+'</span>').join('')+
     '</div></div></details>';
   if(n>4&&table.ownerDocument)queueMicrotask(()=>{
     const archive=table.querySelector('.dm-log'),initial=hint.textContent;
     if(!archive||ctx.closed||ctx.uxKey!==key)return;
     archive.ontoggle=()=>{
       if(!archive.isConnected||ctx.closed||ctx.uxKey!==key||ctx.stale)return;
       hint.textContent=archive.open?'На столе '+n+' · слева '+l+' · справа '+r:initial;
     };
   });
   content='<div class="dm-head"><div class="dm-stock"><span>Запас <b>'+m.deck.length+'</b></span></div>'+log+'</div>';
   if(n){
     const placed=i=>'<span class="dm-piece'+(i===newest?' dm-latest':'')+'">'+bone(m.chain[i])+'</span>';
     const chain=n<=4?range(n).map(placed).join(''):placed(0)+placed(1)+'<span class="dm-gap">+'+(n-4)+'</span>'+placed(n-2)+placed(n-1);
     const ends=['← Слева <b>'+l+'</b>','<b>'+r+'</b> Справа →'].map((body,i)=>{
       if(selected===null||lock)return '<span>'+body+'</span>';
       const next=exposes(selected,i);
       return btn(i?'right':'left',body,can(selected+28*i),'dm-place',
         (i?'Поставить справа':'Поставить слева')+', новый конец '+next);
     }).join('');
     content+='<div class="dm-track"><div class="dm-ends">'+ends+'</div>'+
       '<div class="chain" role="img" aria-label="Цепочка слева направо, '+m.chain.map(v=>v.join(' и ')).join(', ')+'">'+chain+'</div></div>';
   }else content+='<div class="dm-start"><span aria-hidden="true">✦</span>'+(wait?'Первый ход '+whose:'Начните с любой костяшки')+'</div>';
   if(m.finished){
     const points=m.hands.map(hand=>hand.reduce((sum,i)=>sum+bones[i][0]+bones[i][1],0));
     content+='<div class="dm-result">Осталось точек<div>'+points.map((total,i)=>'<span class="t'+i+'">'+name(i)+' <b>'+total+'</b></span>').join('')+'</div></div>';
   }else if(ctx.replay&&ctx.local){
     content+='<div class="dm-result">На руках<div>'+m.hands.map((hand,i)=>'<span class="t'+i+'">'+team(i)+' <b>'+hand.length+'</b></span>').join('')+'</div></div>';
   }else if(!joined||ctx.local&&!ctx.handOpen){
     const backs='<div class="backs" aria-hidden="true">'+range(Math.min(h.length,7)).map(i=>{
       const offset=i-(Math.min(h.length,7)-1)/2;
       return '<i style="--slant:'+offset*4+'deg;--drop:'+offset*offset*.8+'px"></i>';
     }).join('')+'</div>';
     const seal='<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 14v3"/></svg>';
     content+='<div class="dm-private">'+backs+(joined?btn('show',seal+'Открыть костяшки',true,'action strong','Открыть костяшки игрока «'+team(p)+'»'):'Примите первый ход по QR')+'</div>';
     tip=draw?'Добор · откройте руку игрока «'+team(p)+'»':m.seq?(pass?'Пропуск · ':'')+'Передайте телефон игроку «'+team(p)+'»':'Покажите костяшки только себе';
     waiting='Раздача появится после первого кода';
   }else{
     if(ctx.dmOpening===key){table.classList.add('dm-dealt');ctx.dmOpening=null}
     const playable=v=>!wait&&(can(v)||can(v+28)),drawn=draw&&!wait?h.at(-1):null;
     const count=h.filter(playable).length,rows=Math.ceil(h.length/8),cols=Math.max(5,Math.ceil(h.length/rows));
     if(rows>1)table.classList.add(rows===2?'dm-two':'dm-three');
     const caption=wait?'Ход '+whose:selected!==null?'Выбрано · '+bones[selected].join('–'):draw?'Из запаса · '+bones[drawn].join('–'):count?'Можно сыграть · '+count:'Ходов нет';
     const hand=h.map((v,index)=>{
       const side=!playable(v)?'':!n?', начать цепочку':can(v)&&can(v+28)?', любой конец':can(v)?', влево':', вправо';
       const arrows=playable(v)?(can(v)?'<path d="M7 2 3 6l4 4"/>':'')+(can(v+28)?'<path d="m13 2 4 4-4 4"/>':''):'';
       const mark=n&&playable(v)?'<i class="dm-match" aria-hidden="true"><svg viewBox="0 0 20 12"><path d="M3 6h14"/>'+arrows+'</svg></i>':'';
       const match=n&&playable(v)?bones[v].map((face,i)=>face===l||face===r?' dm-face'+i:'').join(''):'';
       return btn('b'+v,bone(bones[v])+mark,playable(v),'bone-pick'+match+(selected===v?' picked':'')+(v===drawn?' drawn':''),
         (v===drawn?'Из запаса, ':'')+'костяшка '+bones[v].join(' и ')+side+(selected===v?', выбрана':''),'--dm-deal:'+Math.min(7,index)*15+'ms');
     });
     const dots=h.reduce((s,i)=>s+bones[i][0]+bones[i][1],0);
     content+='<div class="dm-hand"><div class="dm-caption"><span>Точек · '+dots+'</span><span>'+caption+'</span></div>'+
       '<div class="rack-bones'+(rows===3?' crowded':'')+'" style="--rows:'+rows+';--cols:'+cols+'">'+
       range(rows).map(i=>'<div class="b-row" style="gap:inherit">'+hand.slice(i*cols,(i+1)*cols).join('')+'</div>').join('')+'</div></div>';
     const lastBone=newest>=0&&n?m.chain[newest].join('–'):'';
     const placed=lastBone+(n<2?'':newest===0?' слева':' справа');
     waiting=draw?rival+' берёт из запаса':pass?'Вы пропустили ход':n?'Вы поставили '+placed:'Дождитесь хода '+whose;
     if(!wait){
       if(can(56)||can(57)){
         tip=draw?(can(57)?'Не подошла · запас пуст':'Не подошла · возьмите ещё одну'):
           !ctx.local&&lastBone?rival+' · '+placed+' · ходов нет':can(57)?'Запас пуст, подходящих костяшек нет':'Нет подходящих костяшек';
         menu=btn(legal[0],can(56)?'Взять из запаса · '+m.deck.length:'Пропустить ход',true,'action strong');
       }else if(selected!==null){
         tip=l===r?'Концы одинаковы · выберите любой':'Новые концы после хода';
         menu=tags([0,1].map(side=>{
           const ends=side?[l,exposes(selected,1)]:[exposes(selected,0),r];
           const direction=side?'Справа':'Слева';
           const preview='<span aria-hidden="true"><b>'+ends[0]+'</b><i></i><b>'+ends[1]+'</b></span>';
           return btn(selected+side*28,direction+preview,can(selected+side*28),'action dm-side',
             'Поставить '+direction.toLowerCase()+', концы '+ends.join(' и '));
         }));
       }else tip=!n?'Нажмите на костяшку, чтобы начать':draw?'Новая костяшка подходит · сыграйте её':
         !ctx.local&&lastBone?rival+' поставил '+placed: (pass?(ctx.local?'Соперник':rival)+' пропустил · ':'')+'Выберите костяшку с '+l+(r!==l?' или '+r:'');
     }
   }
   // Кнопка открытия и середина руки частично совпадают после передачи телефона.
   // Второй тап в той же точке не должен открыть чужую руку или сыграть вслепую.
   // Перетаскивание дополняет обычное нажатие. Ход подтверждается только
   // при отпускании над подходящим концом цепочки, остальное поле отменяет жест.
   let handoffTap=false,drag=null;
   if(!lock)table.onpointerdown=e=>{
     if(!e.isPrimary||e.button!==0)return;
     handoffTap=false;
     const node=e.target.closest('button[data-play]');
     if(!node||node.disabled)return;
     const show=node.dataset.play==='show',prev=ctx.dmTap;
     handoffTap=ctx.local&&prev&&prev.round===m.round&&prev.show!==show&&e.timeStamp-prev.at<340&&
       Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<26;
     if(handoffTap)prev.at=e.timeStamp;
     else ctx.dmTap={show,round:m.round,at:e.timeStamp,x:e.clientX,y:e.clientY};
     if(handoffTap||!n||!node.classList.contains('bone-pick'))return;
     const tile=Number(node.dataset.play.slice(1));
     if(!can(tile)&&!can(tile+28))return;
     drag={tile,node,id:e.pointerId,x:e.clientX,y:e.clientY,tip:hint.textContent,side:-1};
     if(e.isTrusted)node.setPointerCapture?.(e.pointerId);
   };
   const previewDrop=e=>{
     if(!drag||drag.id!==e.pointerId||ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
     const d=drag;
     if(!d.overlay){
       if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<9)return;
       const track=table.querySelector('.dm-track');
       const overlay=table.ownerDocument.createElement('div');
       overlay.className='dm-drop';overlay.setAttribute('aria-hidden','true');
       overlay.innerHTML=[0,1].map(side=>{
         const label=side?'Справа':'Слева';
         return can(d.tile+28*side)?'<span>'+label+' будет '+exposes(d.tile,side)+'<i>'+bone(arranged(d.tile,side))+'</i></span>':'<span class="dm-refuse">'+label+'<b>×</b></span>';
       }).join('');
       track.append(overlay);d.overlay=overlay;d.rect=track.getBoundingClientRect();
       d.node.classList.add('dm-lift');d.side=-2;
     }
     const box=d.rect,x=(e.clientX-box.left)/box.width;
     let side=-1;
     if(e.clientY>=box.top&&e.clientY<=box.bottom&&x>=0&&x<=1)side=x<.48?0:x>.52?1:-1;
     if(side>=0&&!can(d.tile+side*28))side=-1;
     if(side===d.side)return;
     for(const i of [0,1])d.overlay.children[i].classList.toggle('dm-over',i===side);
     d.side=side;
     hint.textContent=side<0?'Перетащите на подходящий конец':
       'Отпустите · '+(side?'справа':'слева')+' будет '+exposes(d.tile,side);
   };
   const endDrop=e=>{
     if(!drag||drag.id!==e.pointerId)return;
     if(e.type==='pointerup')previewDrop(e);
     const d=drag;drag=null;
     if(!d.overlay)return;
     // Только click, порождённый этим перетаскиванием. Клавиатурная
     // активация и следующий самостоятельный тап остаются доступны.
     d.node.addEventListener('click',click=>{
       if(click.detail&&click.timeStamp-e.timeStamp<90)click.stopPropagation();
     },{once:true});
     d.overlay.remove();d.node.classList.remove('dm-lift');
     hint.textContent=d.tip;
     if(e.type==='pointerup'&&d.side>=0&&!ctx.closed&&!ctx.stale&&key===m.round+'/'+m.seq)play(d.tile+28*d.side);
   };
   if(!lock&&n){
     table.onpointermove=previewDrop;
     table.onpointerup=table.onpointercancel=endDrop;
   }
   pick=v=>{
     if(handoffTap){handoffTap=false;return}
     if(v==='show'){ctx.handOpen=true;ctx.dmOpening=key;redraw();return}
     if(v==='left'||v==='right'){
       if(selected===null)return;
       v=selected+(v==='right'?28:0);
     }
     if(typeof v==='number'){if(can(v))play(v);return}
     const i=Number(v.slice(1));
     if(can(i)&&can(i+28))choose(i);else if(can(i)||can(i+28))play(can(i)?i:i+28)
   };
 }else if(id==='twenty'){
   table.classList.add('panel');
   const label=v=>ctx.local?team(v):v===viewer?'Вы':rival;
   const bottom=ctx.local?0:viewer;
   const actor=m.repeat?p:1-p;
   const ranks=['Т',2,3,4,5,6,7,8,9,10,'В','Д','К'];
   const drawn=m.hands[actor].at(-1);
   const prior=m.last===0?m.hands[actor].slice(0,-1):[];
   const priorLow=prior.reduce((sum,c)=>sum+Math.min(10,c%13+1),0);
   const priorAce=priorLow<=11?prior.findIndex(c=>c%13===0):-1;
   const priorValue=priorLow+(priorAce<0?0:10);
   const aceReduced=priorAce>=0&&priorLow+Math.min(10,drawn%13+1)>11;
   const section=v=>{
     const hand=m.hands[v],score=m.score[v],active=!m.finished&&p===v;
     const dealt=m.last===0&&actor===v;
     const status=score>21?'Перебор':score===21?'Ровно 21':m.done[v]?'Стоп':'До 21 · '+(21-score);
     // Только один туз может давать 11 очков. Остальные стоят по одному.
     const low=hand.reduce((n,c)=>n+Math.min(10,c%13+1),0);
     const high=score===low+10?hand.findIndex(c=>c%13===0):-1;
     const faces=hand.map((c,i)=>{
       const value=c%13===0?(i===high?11:1):Math.min(10,c%13+1);
       const rank=ranks[c%13];
       const title=rank+' '+['червы','бубны','трефы','пики'][Math.floor(c/13)]+', '+value;
       return `<b class="facecard${c<26?' scarlet':''}" role="img" aria-label="${title}">
         <span class="fc-index"><i>${rank}</i><em>${suits[Math.floor(c/13)]}&#xfe0e;</em></span>${cardArt(c%13?c%13+1:14,[1,3,2,0][Math.floor(c/13)])}<small${dealt&&aceReduced&&i===priorAce?' class="fc-repriced"':''}>${value}</small></b>`;
     }).join('');
     return `<div class="fc-seat t${v}${active?' fc-active':''}${dealt?' fc-dealt':''}${score>21?' fc-over':score===21?' fc-exact':''}">
       <div class="fc-label"><b>${label(v)}</b><strong>${score}</strong><span>${status}</span></div>
       <div class="fc-track" aria-hidden="true"><i style="width:${Math.min(score,21)*100/21}%;--old:${dealt?priorValue/Math.min(score,21):1}"></i></div>
       <div class="hand t${v}${active?' active':''}${dealt?' dealt':''}${hand.length>6?' fc-packed':''}">${faces}</div></div>`;
   };
   const detail=m.last===1?'Стоп':ranks[drawn%13]+suits[Math.floor(drawn/13)]+'&#xfe0e;'+(aceReduced?' · туз 11 → 1':'');
   const update=m.seq?`<span class="fc-last t${actor}" role="status">${label(actor)} · ${detail}</span>`:'<b aria-hidden="true">21</b>';
   content=section(1-bottom)+'<div class="fc-divider">'+update+'</div>'+section(bottom);
   menu=tags([btn(0,'<i aria-hidden="true">'+cardBack+'</i>Ещё карту',true,'action strong fc-take'),btn(1,'Стоп',true,'action fc-stay')]);
   const other=m.score[1-p],points=m.score[p];
   tip=other>21?'У соперника перебор. Можно остановиться':
     m.done[1-p]&&points>other?'Вы впереди. «Стоп» принесёт победу':
     m.done[1-p]&&points===other?'«Стоп» принесёт ничью':
     m.done[1-p]?'Чтобы выиграть, нужно больше '+other:
     points<=11||m.hands[p].reduce((s,c)=>s+Math.min(10,c%13+1),0)<points?'Сейчас можно взять карту без риска':'До 21 осталось '+(21-points);
   if(other===21&&m.done[1-p])tip='Наберите 21 для ничьей';
   waiting=rival+' решает, взять ли ещё карту';
   // При передаче хода кнопки остаются ровно под пальцем. Фильтруем
   // повторный тап до всплытия к обработчику на общей панели действий.
   if(!lock)queueMicrotask(()=>aid.firstElementChild?.addEventListener('click',e=>{
     if(!e.isTrusted||!e.detail)return;
     const last=ctx.twentyTap,button=e.target.closest('[data-play]')?.dataset.play;
     if(button===undefined)return;
     if(last&&button===last.button&&e.timeStamp-last.at<280){e.stopPropagation();return}
     ctx.twentyTap={button,at:e.timeStamp};
   }));
 }else if(id==='pig'){
   table.classList.add('panel');
   const bust=m.die===1,saved=m.last===1,goal=m.score[p]+m.bank>=50,done=m.finished;
   const who=i=>ctx.local?team(i):viewer===i?'Вы':rival;
   const label=done?'Победный счёт · '+who(1-p):bust?'Единица · '+who(1-p):saved?'На счёт · '+who(1-p):!ctx.local&&m.die?'Очки хода · '+who(p):'Очки хода';
   const amount=done?Math.max(...m.score):bust?(m.burned?'−'+m.burned:'0'):saved?'+'+m.banked:m.bank?'+'+m.bank:0;
   const trophy='<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M22 18H9Q9 39 29 40M58 18H71Q71 39 51 40" fill="none" stroke="#f59d1b" stroke-width="7"/>'+
     '<path d="M20 10H60Q59 45 45 48V57L57 62V69H23V62L35 57V48Q21 43 20 10Z" fill="#ffd95e" stroke="#162653" stroke-width="3"/>'+
     '<path d="M25 14H52M26 20L28 30" stroke="white" stroke-width="4"/><path d="M40 17L43 24L51 25L45 31L47 39L40 35L33 39L35 31L29 25L37 24Z" fill="#c46610" stroke="none"/></svg>';
   // Противолежащие грани кубика всегда дают семь, результат броска смотрит на игрока.
   const faces=[[0,0],[0,90],[90,0],[-90,0],[0,-90],[0,180]];
   const [tilt,spin]=faces[(m.die||1)-1];
   const walls=m.die?faces.map(([x,y],j)=>{
     const active=j+1===m.die;
     const dots=active?pips(j+1):pips(j+1).replaceAll('dot-on','pg-pit');
     return '<span class="pg-wall'+(active?' pg-front':'')+'" style="--pg-side:rotateX('+x+'deg) rotateY('+y+'deg)">'+dots+'</span>';
   }).join(''):'';
   const cube=m.die?'<span class="pg-d6" aria-hidden="true" style="--pg-rx:'+(-tilt)+'deg;--pg-ry:'+(-spin)+'deg">'+walls+'</span>':
     '<span class="pg-face">'+(done?trophy:saved?'✓':'?')+'</span>';
   const style=bust?' pg-bust':saved?' pg-safe':goal?' pg-goal':'';
   const stage=btn('pg-roll',cube,!done,'pg-cube'+style,done?'Кубок':(m.die?'Выпало '+m.die+'. ':'')+(wait?'Кубик':'Бросить кубик'));
   const bar=m.score.map((v,i)=>{
     const bank=i===p?m.bank:0,now=Math.min(100,v*2),risk=Math.min(100-now,bank*2);
     const credit=saved&&i!==p,spent=bust&&i!==p?Math.min(100-now,m.burned*2):0;
     const earlier=credit?Math.max(0,v-m.banked)*2/now:1,held=risk?Math.min(1,Math.max(0,bank-m.die)*2/risk):0;
     return '<div class="pg-row t'+i+'"><span>'+who(i)+'</span><span class="pg-line" aria-hidden="true">'+
       '<b style="width:'+now+'%;--pg-before:'+earlier+'"></b>'+
       (risk?'<i style="width:'+risk+'%;--pg-before:'+held+'"></i>':'')+
       (spent&&fresh?'<del style="width:'+spent+'%"></del>':'')+'</span><span>'+v+(bank?'<em>+'+bank+'</em>':'')+'</span></div>';
   }).join('');
   const flag='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 22V3h16v12H5" fill="none" stroke="#fff9cd" stroke-width="2.2" stroke-linecap="round"/><path fill="#ffe17b" d="M6 4h5v5H6zm5 5h5v5h-5zm5-5h5v5h-5z"/></svg>';
   const target=done?'Финиш':goal?(wait?rival+' может выиграть':'Можно выиграть'):m.bank?'До 50 осталось '+(50-m.score[p]-m.bank):'До 50 очков';
   content='<div class="pg-top'+style+'"><span>'+label+'</span><strong class="pot">'+amount+'</strong></div>'+
     '<div class="pg-stage"><span aria-hidden="true">✦</span>'+stage+'<span aria-hidden="true">✦</span></div>'+
     '<div class="pg-race"><div class="pg-target">'+flag+target+'</div>'+bar+'</div>';
   menu=tags([btn(0,'Бросить',true,'action pg-roll-btn'+(goal?'':' strong')),
     btn(1,goal?'Забрать и выиграть':m.bank?'Забрать +'+m.bank:'Забрать',can(1),'action pg-save'+(goal?' strong':''))]);
   tip=goal?'Хватает для победы · заберите очки':m.bank?'Если забрать сейчас · '+(m.score[p]+m.bank)+' из 50':
     bust?(m.burned?'Единица сожгла очки хода':'Единица · ход перешёл дальше'):saved?'Очки записаны · бросайте кубик':'Единица сжигает очки хода';
   if(!ctx.local&&!wait&&m.seq&&!m.bank)tip=(saved?rival+' забрал +'+m.banked:m.burned?rival+' потерял '+m.burned:'У '+whose+' единица')+' · бросайте';
   waiting=goal?'У '+whose+' уже '+(m.score[p]+m.bank)+' с очками хода':m.bank?rival+' выбросил '+m.die+' · в игре '+m.bank:
     bust?(m.burned?'Вы потеряли '+m.burned:'Выпала единица')+' · ход '+whose:saved?'Вы забрали +'+m.banked+' · ход '+whose:waitingTurn;
   pick=v=>{
     const action=v==='pg-roll'?0:v;
     // В режиме QR два броска уже разделены явным закрытием окна передачи.
     if(action===0&&table.ownerDocument&&!ctx.paper){
       const now=performance.now(),prev=ctx.pgTap;
       // У кубика и кнопки одинаковый ход. Игнорируем дребезг по тому же элементу.
       if(prev&&prev.round===m.round&&prev.seq+1===m.seq&&prev.control===v&&now-prev.at<310)return;
       ctx.pgTap={round:m.round,seq:m.seq,at:now,control:v};
     }
     if(can(action))play(action);
   };
 }else if(id==='penalty'||id==='rps'){
   const kick=id==='penalty',names=kick?directions:signs,r=m.result;
   if(r)table.classList.add('resolved');
   table.classList.add('panel');
   const pending=m.pending>=0,first=r?r.p:pending?1-p:p;
   const label=v=>ctx.local?team(v):v===viewer?'Вы':rival;
   const score=v=>`<div class="fc-count t${v}"><b>${label(v)}</b><span aria-label="${m.score[v]} из 3">
     ${range(3).map(n=>'<i'+(m.score[v]>n?' class="fc-scored'+(r?.w===v&&n===m.score[v]-1?' fc-point':'')+'"':'')+'></i>').join('')}</span></div>`;
   const mark=kick?'Удар':'Дуэль';
   const head=`<div class="fc-match">${score(0)}<strong>${mark} ${m.kicks+(r?0:1)}</strong>${score(1)}</div>`;
   const sent=pending&&!ctx.local&&first===viewer;
   const title=r?(kick?(r.a===r.i?'Сейв!':'Гол!'):r.w<0?'Ничья':'Победа')+(r.w>=0?' · '+label(r.w):''):
     sent?(kick?'Ваш удар скрыт':'Ваш жест скрыт'):
     kick?(pending?'Удар скрыт':'Удар по воротам'):pending?'Первый жест скрыт':'До трёх побед';
   const banner=`<div class="fc-outcome${r&&r.w>=0?' t'+r.w:''}" role="status">${title}</div>`;
   // При двух быстрых ходах показываем уже открытый результат. Не зависим от того,
   // успел ли этот экран отрисоваться между ответом и следующим тайным выбором.
   const last=pending&&!ctx.local?m.previousDuel:null;
   const prior=v=>`<b class="t${v}${last.w===v?' fc-prior-win':''}">${label(v)} · ${names[last.p===v?last.a:last.i]}</b>`;
   const recap=last?`<span class="fc-recap" aria-label="Предыдущая дуэль">Было ${prior(last.p)} ${prior(1-last.p)}</span>`:'';
   const tail=text=>`<div class="fc-foot">${banner}${recap||`<span>${text}</span>`}</div>`;
   const accept=(button,{timeStamp:at,clientX:x,clientY:y})=>{
     const last=ctx.duelTap;
     if(last&&at-last.at<280&&(button===last.button||Math.hypot(last.x-x,last.y-y)<14))return false;
     ctx.duelTap={button,at,x,y};return true;
   };
   if(kick){
     // До ответа вратаря направление удара отсутствует даже в разметке.
     const save=r&&r.a===r.i;
     const x=save?[60,216,300][r.a]:r?80+100*r.a:180,y=save?(r.a===1?80:108):r?75:201;
     const keeperX=r?103+77*r.i:180,angle=r?(r.i-1)*38:0;
     const teamColors=['#ff765d','#38dcbc'];
     const goal=`<svg class="fc-pitch" viewBox="0 0 360 236" aria-hidden="true" stroke="#162653" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">
       <defs>
         <clipPath id="fc-cut"><rect x="1" y="1" width="358" height="234" rx="14"/></clipPath>
         <linearGradient id="fc-turf" x2="0" y2="1"><stop stop-color="#148860"/><stop offset="1" stop-color="#65d595"/></linearGradient>
         <linearGradient id="fc-beam" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".48"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
         <linearGradient id="fc-depth" x2="0" y2="1"><stop stop-color="#172a51"/><stop offset="1" stop-color="#23857d"/></linearGradient>
         <pattern id="fc-net" width="17" height="17" patternUnits="userSpaceOnUse"><path d="M0 0L17 17M0 17L17 0" fill="none" stroke="#e4ffff" stroke-width="1.5"/></pattern>
         <pattern id="fc-fans" width="47" height="24" patternUnits="userSpaceOnUse" stroke="none"><path d="M2 5h8m12 0h3m12 0h5" stroke="#ffe2a1" stroke-width="5"/><path d="M10 17h5m14 0h7" stroke="#ff9284" stroke-width="6"/><path d="M16 5h1M3 17h1m38 0h3" stroke="#8fead9" stroke-width="5"/></pattern>
       </defs>
       <g clip-path="url(#fc-cut)">
       <rect width="360" height="236" fill="url(#fc-turf)" stroke="none"/>
       <path d="M70 95L5 236H70L115 95M160 95L147 236H213L200 95M245 95L290 236H355L290 95" stroke="none" fill="#198759" opacity=".36"/>
       <path d="M0 0H360V92H0Z" fill="#314e8c" stroke="none"/>
       <path d="M0 9H360V74H0Z" fill="url(#fc-fans)" stroke="none"/>
       <path d="M0 76H360V96H0Z" stroke="none" fill="#4083c7"/>
       <g stroke="none"><path fill="url(#fc-beam)" d="M10 8H42L188 186H0ZM350 8H318L172 186H360Z"/>
        ${[0,1].map(side=>`<g transform="translate(${side?360:0} 0) scale(${side?-1:1} 1)">
         <rect x="6" y="1" width="57" height="14" rx="6" fill="#162653"/>
         <path d="M13 8H56" stroke="#fffacc" stroke-width="8" stroke-dasharray="2 12"/>
         <path fill="${teamColors[side]}" d="M9 19H34L28 25H9Z"/></g>`).join('')}</g>
       <path d="M0 89H360M32 135L6 166H354L328 135M0 135H360M106 236Q180 194 254 236" stroke-width="3" stroke="#efffff" fill="none"/>
       <path d="M32 135V33H328V135Z" fill="url(#fc-depth)"/>
       <path d="M32 135L45 119H315L328 135ZM32 33L45 45H315L328 33Z" fill="#133b63" stroke="none"/>
       <path class="fc-net" d="M32 135V33H328V135Z" fill="url(#fc-net)" stroke="none" opacity=".66"/>
       <path d="M32 135L45 119V45L32 33M328 135L315 119V45L328 33" stroke="#c1eff1" fill="none" opacity=".8" stroke-width="1.5"/>
       <path d="M32 135V33H328V135" fill="none" stroke-width="12"/><path d="M32 135V33H328V135" fill="none" stroke="white" stroke-width="7"/>
       ${!r?range(3).map(i=>`<g transform="translate(${80+i*100} ${i===1?51:73}) scale(${i===1?.7:1})" stroke-width="2.8"><circle r="17" fill="#1e497d" fill-opacity=".8" stroke="#fff"/><path d="M0 8V-8M-7-1L0-8L7-1" fill="none" stroke="#ffde74" transform="rotate(${(i-1)*50})"/></g>`).join(''):''}
       <path d="M131 33H132M228 33H229" stroke="#f6c349" stroke-width="7"/>
       <ellipse class="fc-ground" cx="${keeperX}" cy="141" rx="39" ry="6" fill="#114b54" opacity=".34" stroke="none" style="--dx:${180-keeperX}px;--dy:0px"/>
       <g transform="translate(${keeperX} 105)"><g class="fc-goalie" style="--dx:${180-keeperX}px;--angle:${angle}deg">
         <path d="M-7 12L-14 30H-21M7 12L14 30H21" fill="none" stroke-width="11"/>
         <path d="M-11-3L-30-14L-36-25M11-3L30-14L36-25" stroke-width="12" fill="none"/>
         <path d="M-11-3L-30-14L-36-25M11-3L30-14L36-25" stroke="${teamColors[1-first]}" stroke-width="7" fill="none"/>
         <path d="M-15 17V-4Q0-17 15-4V17Z" fill="${teamColors[1-first]}"/><path d="M-3 2L1-1V10" fill="none"/>
         ${[-1,1].map(hand=>`<g transform="scale(${hand} 1) translate(36 -25) rotate(25)">
           <path d="M-7 6L-11 0Q-13-5-8-4L-6-3V-8Q3-14 8-7V1L5 8H-4Z" fill="#fffdf3"/>
           <path d="M-5 5H5" stroke="#eda840" stroke-width="3"/></g>`).join('')}
         <circle cy="-23" r="16" fill="#ffcf96"/>
         <path d="M-15-23Q-18-41 0-40Q17-40 16-23L6-31Q0-24-15-23" fill="#162653"/>
         <path d="M-6-21v2m11-2v2m-7 5h4" fill="none"/>
       </g></g>
       <ellipse cx="180" cy="210" rx="6" ry="3" fill="#fffee6" stroke="none"/>
       ${r?`<path class="fc-flight" d="M180 202 Q${(180+x)/2} ${y-12} ${x} ${y}" fill="none" stroke="#fff9bb" stroke-width="4" stroke-dasharray="6 10"/>
         <g class="fc-burst" transform="translate(${x} ${y})" stroke="#fff798" stroke-width="4">
           ${range(5).map(j=>`<path d="M0-24V-30" transform="rotate(${j*36-72})"/>`).join('')}</g>`:''}
       <ellipse class="fc-ground" cx="${x}" cy="${r?133:216}" rx="${r?16:25}" ry="5" fill="#155350" opacity=".4" stroke="none" style="--dx:${180-x}px;--dy:${r?83:0}px"/>
       <g transform="translate(${x} ${y})"><g class="fc-ball" style="--dx:${180-x}px;--dy:${201-y}px">
         <circle r="19" fill="white"/><path d="M0-7L7-2L4 6H-4L-7-2Z" fill="#162653"/>
         ${range(5).map(i=>`<path transform="rotate(${72*i})" d="M0-6V-14L-5-17Q0-20 5-17L0-14" fill="#162653" stroke-width="1.75"/>`).join('')}
         <path d="M-10-10Q-6-15-1-15" stroke="#fff" stroke-width="3" fill="none"/>
       </g></g>
       </g><rect x="1" y="1" width="358" height="234" rx="14" fill="none" stroke="#d7f2ff" stroke-width="2" opacity=".5"/>
       ${!lock?range(3).map(i=>`<rect class="fc-zone" x="${30+100*i}" y="29" width="100" height="108" rx="6" fill="transparent" stroke="none"/>`).join('')+
          (pending?'':'<rect class="fc-spot" x="143" y="168" width="74" height="66" fill="transparent" stroke="none"/>'):''}
     </svg>`;
     const report=r?'Удар · '+names[r.a]+'　Прыжок · '+names[r.i]:'Бьёт · '+label(first)+'　Вратарь · '+label(1-first);
     content=head+goal+tail(report);
     const arrow=i=>`<svg viewBox="0 0 32 32" aria-hidden="true"><path transform="rotate(${(i-1)*47} 16 16)" d="M16 28V4M6 14L16 4L26 14" stroke-width="4" fill="none"/></svg>`;
     menu=tags(names.map((s,i)=>btn(i,arrow(i)+s,true,'action gesture fc-choice',s)));
     tip=pending?(ctx.local?'Передайте телефон вратарю':'Куда прыгнуть вратарю?'):r?'Ваш удар · нажмите на ворота':'Тяните мяч или нажмите на ворота';
     waiting=rival+(pending?' выбирает, куда прыгнуть':' выбирает направление удара');
     // Координаты трёх зон уже учитывают масштаб и пустые края SVG.
     // Вдвоём на одном экране не оставляем след или подсветку тайного выбора.
     if(!lock){
       let press;
       const locate=e=>press.zones.findIndex(({box})=>e.clientX>=box.left&&e.clientX<box.right&&e.clientY>=box.top&&e.clientY<=box.bottom);
       table.onpointerdown=e=>{
         if(!e.isPrimary||e.button!==0||!e.target.closest('.fc-zone,.fc-spot'))return;
         press={id:e.pointerId,zones:[...table.querySelectorAll('.fc-zone')].map(el=>({el,box:el.getBoundingClientRect()}))};
         table.setPointerCapture?.(e.pointerId);
       };
       table.onpointermove=e=>{
         if(!press||e.pointerId!==press.id||ctx.local&&!pending)return;
         const chosen=locate(e);
         press.zones.forEach(({el},i)=>el.classList.toggle('fc-aim',i===chosen));
       };
       table.onpointerup=table.onpointercancel=e=>{
         if(!press||e.pointerId!==press.id)return;
         const choice=locate(e);
         press.zones.forEach(({el})=>el.classList.remove('fc-aim'));press=null;
         if(e.type==='pointerup'&&choice>=0&&!ctx.stale&&!ctx.closed&&key===m.round+'/'+m.seq&&accept(String(choice),e))play(choice);
       };
     }
   }else{
     const poses=[
       '<path d="M25 79Q10 70 11 50L13 34Q14 24 26 26Q26 13 40 17Q45 6 57 16Q70 12 74 25Q87 24 87 36V53Q88 68 74 79Z"/><path d="M27 27V42M42 17V39M58 17V39M74 25V43Q74 53 62 49M17 49Q19 37 31 39L58 43Q66 48 59 57L37 58Q46 61 46 69" fill="none"/>',
       '<path d="M26 79Q13 67 14 54Q14 41 30 43L19 15C15 4 29-1 35 9L50 40L61 10C65-1 81 4 77 17L67 45Q76 40 82 48Q94 66 73 79Z"/><path d="M22 48Q28 40 40 47L53 55Q59 63 49 67L32 60M68 45L61 57Q59 66 69 65L78 54M55 49L51 54" fill="none"/>',
       '<path d="M25 79L6 49C0 37 12 31 20 40L29 50L18 17C15 6 29 2 33 14L42 39L38 10C37-1 52-1 53 10L56 38L59 13C61 2 75 4 74 17L70 43L78 27C83 16 96 23 92 33L82 64Q79 74 72 79Z"/><path d="M29 50Q47 55 43 67M57 47Q62 44 69 48" fill="none"/>'
     ];
     const image=i=>`<svg class="fc-pose" aria-hidden="true" viewBox="0 0 100 100" fill="#ffd675" stroke="#162653" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
       ${poses[i]}<path d="M24 74H74L71 80H27Z" fill="#eba84c" stroke="none"/><rect x="22" y="77" width="55" height="18" rx="6" fill="var(--tone,#a5b6ff)"/><path d="M31 83H54" stroke="white" stroke-width="3"/>
     </svg>`;
     const secret='<svg viewBox="0 0 40 44" class="fc-locked" aria-hidden="true" stroke="#162653" stroke-width="3"><path d="M8 21V14A12 12 0 0 1 32 14V21" stroke-width="5" fill="none"/><rect x="3" y="18" width="34" height="24" rx="6" fill="#ffdd71"/><path d="M20 27V34" stroke-width="5" stroke-linecap="round"/></svg>';
     const token=v=>{
       const pick=r&&(r.p===v?r.a:r.i),closed=pending&&first===v;
       return `<div class="fc-token t${v}${r?.w===v?' fc-won':''}"><div>${r?image(pick):closed?secret:'?'}</div>
         <span>${r?names[pick]:closed?'Готово':label(v)}</span></div>`;
     };
     const rule=['Камень бьёт ножницы','Ножницы режут бумагу','Бумага накрывает камень'];
     const note=r?(r.w<0?'Одинаковые жесты · без очков':rule[r.w===r.p?r.a:r.i]):sent?'Ждём ответ':pending?'Ответьте своим жестом':'Жесты откроются после ответа';
     content=head+'<div class="fc-ring">'+token(0)+'<svg class="fc-vs" viewBox="0 0 44 70" aria-hidden="true"><path d="M24 3L3 41H21L15 67L41 27H23L30 3Z" fill="#ffdb59" stroke="#162653" stroke-width="4" stroke-linejoin="round"/></svg>'+token(1)+'</div>'+tail(note);
     const counters=['бьёт ножницы','режут бумагу','кроет камень'];
     menu=tags(names.map((s,i)=>btn(i,image(i)+s+'<small>'+counters[i]+'</small>',true,'action gesture fc-choice fc-sign',s+' '+counters[i])));
     tip=pending&&ctx.local?'Передайте телефон второму игроку':r?'Выберите жест для новой дуэли':'Выберите жест';
     waiting=rival+' выбирает жест';
   }
   // Второе касание того же жеста или угла не должно сделать выбор
   // за другого игрока или начать следующую дуэль сразу после ответа.
   if(!lock)queueMicrotask(()=>aid.firstElementChild?.addEventListener('click',e=>{
     if(!e.isTrusted||!e.detail)return;
     const button=e.target.closest('[data-play]')?.dataset.play;
     if(button===undefined)return;
     if(!accept(button,e))e.stopPropagation();
   }));
 }else if(id==='sos'){
   const gained=(m.line?.length||0)/3,letter=ctx.mode?'O':'S';
   const by=m.repeat?p:1-p,last=m.last;
   const author=ctx.local?team(by):by===viewer?'Вы':rival;
   const address=last<0?'':String.fromCharCode(65+last%5)+(1+Math.floor(last/5));
   const report=author+' · '+(b[last]?'O':'S')+' на '+address;
   const pos=i=>[10+i%5*20,10+Math.floor(i/5)*20];
   const paths=m.groups.map(([player,a,c],index)=>{
     const [x,y]=pos(a),[u,v]=pos(c),newest=index>=m.groups.length-gained;
     return '<line class="t'+player+(newest?' ss-hit':'')+'" x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" pathLength="1"/>';
   }).join('');
   const glyphs=['M23 7C18 2 7 3 7 10C7 17 24 13 24 22C24 29 11 30 6 24','M16 4C2 4 2 28 16 28C30 28 30 4 16 4Z'];
   const cells=grid(5,i=>{
     const placed=b[i]<0?'':['S','O'][b[i]],label=placed||(!lock?'поставить '+letter:'свободно');
     const stroke='<path d="'+glyphs[placed?b[i]:(ctx.mode?1:0)]+'" pathLength="1"/>';
     const mark='<svg class="ss-ink'+(placed?'':' ss-ghost')+'" viewBox="0 0 32 32" aria-hidden="true">'+stroke+stroke+'</svg>';
     const pin=i===last?'<small class="ss-pin" aria-hidden="true">'+address+'</small>':'';
     return btn(i,'<span>'+mark+'</span>'+pin,b[i]<0,
       'tile letter l'+b[i]+marked(i)+recent(i)+(i===last?' ss-by'+by:''),spot(i,5)+', '+label+(i===last?', последний ход, '+author:''));
   });
   content='<div class="ss-cells ss-paint'+(ctx.mode?1:0)+'">'+cells+'<svg class="ss-lines" aria-hidden="true" viewBox="0 0 100 100">'+paths+'</svg></div>';
   menu=tags(['S','O'].map((t,v)=>btn('l'+v,'<span>'+t+'</span>',true,'action ss-pick ss-'+v+(ctx.mode===v&&!wait?' strong':''),
     t+(ctx.mode===v&&!wait?', выбрана':', выбрать'))));
   pick=v=>{
     const keyboard=table.ownerDocument?.activeElement?.matches('button:focus-visible');
     if(typeof v==='string'){
       ctx.mode=+v[1];redraw();
       if(keyboard)aid.querySelector('[data-play="'+v+'"]')?.focus({preventScroll:true});
     }else{
       play(v+25*ctx.mode);
       if(keyboard&&!ctx.closed){
         const next=table.querySelector('.new-piece ~ .letter:enabled')||table.querySelector('.letter:enabled');
         next?.focus({preventScroll:true});
       }
     }
   };
   tip=gained?'SOS +'+gained+' · ещё ход · выберите букву':m.seq?'Поставьте '+letter+' · соберите SOS':'Выберите S или O и коснитесь клетки';
   waiting=gained?rival+' собрал SOS · +'+gained+' · ещё ход':waitingTurn;
   if(m.seq&&!ctx.local){
     tip=gained?'SOS +'+gained+' · ещё ход · выбрана '+letter:report+' · выбрана '+letter;
     waiting=report+(gained?' · +'+gained+' · ещё ход':' · ход '+whose);
   }
 }else if(id==='sum'){
   const seat=i=>ctx.local?team(i):i===viewer?'Вы':rival;
   const rack=[0,1].map(t=>{
     const owned=range(9).filter(i=>b[i]===t);
     const list=range(Math.max(3,owned.length)).map(j=>{
       const i=owned[j];
       return i===undefined?'<i aria-hidden="true"></i>':'<b class="'+marked(i)+recent(i)+'">'+(i+1)+'</b>';
     }).join('');
     return '<div class="sm-row t'+t+(p===t&&!m.finished?' sm-active':'')+'"><span>'+seat(t)+'</span>'+list+'</div>';
   }).join('');
   const tally=i=>'<svg aria-hidden="true" class="sm-dots" viewBox="0 0 54 6">'+range(i+1).map(j=>'<circle cx="'+(27+(j-i/2)*6)+'" cy="3" r="2.05"/>').join('')+'</svg>';
   const numbers=grid(3,i=>btn(i,'<span>'+(i+1)+'</span>'+tally(i),b[i]<0,'tile num t'+b[i]+marked(i)+recent(i),
     String(i+1)+(b[i]>=0?', '+seat(b[i]):', выбрать')+(i===m.last?', последний ход':'')));
   content='<div class="sm-racks">'+rack+'</div>'+numbers;
   pick=i=>{
     const keyboard=table.ownerDocument?.activeElement?.matches('button:focus-visible');
     play(i);
     if(keyboard&&!ctx.closed){
       const next=table.querySelector('.new-piece ~ .num:enabled')||table.querySelector('.num:enabled');
       next?.focus({preventScroll:true});
     }
   };
   tip=m.seq?'Выберите число · цель 15 из трёх чисел':'Соберите три числа с суммой 15';
   if(m.seq&&!ctx.local)tip=rival+' взял '+(m.last+1)+' · соберите 15';
   waiting=m.seq?'Вы взяли '+(m.last+1)+' · ход '+whose:waitingTurn;
 }else if(id==='hex'){
   table.classList.add('hexboard');
   // Одни координаты для лунок, касаний, мостиков и победного пути.
   const row=i=>Math.floor(i/7),x=i=>7.25+(i%7)*9.5+row(i)*4.75,y=i=>11.6+row(i)*12.8;
   const at=i=>x(i).toFixed(2)+','+y(i).toFixed(2);
   const cells=range(49),replay=!!table.closest?.('.reviewing');
   const axis=m.finished?m.winner^m.x:replay&&m.last>=0?b[m.last]:viewer;
   const rails='<path class="hx-rail t0" d="M4.6 1.65H67M33 98.35H95.4"/>'+
    '<path class="hx-rail t1" d="M1.5 9.5v5L30 91.3M98.5 90.5v-5L70 8.7"/>';
   const border=(i,side)=>{
    const edge=side?i%7:row(i);
    if(edge!==0&&edge!==6)return '';
    if(!side)return x(i)+','+(edge?98.35:1.65);
    // У боковых полос короткие вертикальные участки в верхнем и нижнем углах.
    const a=28.5/76.8;
    return (edge?Math.min(98.5,70+(y(i)-8.7)*a):Math.max(1.5,1.5+(y(i)-14.5)*a))+','+y(i);
   };
   const route=m.line?.slice().reverse();
   const links=[],tokens=[];
   const wells=cells.map(i=>{
    const owner=b[i];
    if(owner!==-1){
     // Фишка на своём краю замыкает путь до самой цветной полосы.
     const end=border(i,owner);
     if(end){
      links.push('<g class="t'+owner+'"><path class="hx-link'+(i===m.last?' hx-grow':'')+'" d="M'+at(i)+'L'+end+'"/>'+
       '<ellipse transform="translate('+end+')" rx="1.25" ry="1.43" fill="#fff6bb" stroke="#142656" stroke-width=".44"/></g>');
     }
     for(const j of [i-7,i%7?i-1:-1,i%7<6?i-6:-1]){
      if(b[j]===owner)links.push('<path class="hx-link t'+owner+([i,j].includes(m.last)?' hx-grow':'')+'" d="M'+at(i)+'L'+at(j)+'"/>');
     }
     const position=route?.indexOf(i)??-1;
     const onRoute=position<0?'':'<ellipse class="hx-lantern" rx="4" ry="4.65" stroke="#ffe461" stroke-width=".92" style="--step:'+position/route.length+'"/>';
     tokens.push('<g transform="translate('+at(i)+')"><g class="hx-token t'+owner+(i===m.last?' hx-latest':'')+(route&&position<0?' hx-side':'')+'">'+
      '<ellipse cy=".45" rx="3.82" ry="4.58" fill="#101c47"/><ellipse rx="3.54" ry="4.12" fill="url(#hx-stone'+owner+')" stroke="#142655" stroke-width=".27"/>'+
      '<path d="M-2.5-.9Q-2-2.9-.5-2.9" stroke="#fffc" stroke-width=".68"/>'+
      onRoute+(i===m.last?'<ellipse rx="1.63" ry="1.9" fill="#152653" stroke="white" stroke-width=".52"/>':
       '<path d="'+(owner?'M-1.6 0H1.6':'M0-1.9V1.9')+'" stroke="#1526538f" stroke-width=".87"/>')+'</g></g>');
    }
    return '<path class="hx-well'+(route?.includes(i)?' hx-goal':'')+'" transform="translate('+at(i)+')" d="M0-8.06 4.46-4.02V4.02L0 8.06-4.46 4.02V-4.02Z"/>';
   }).join('');
   const chain=route?'<polyline class="hx-chain" pathLength="1" points="'+
    [border(route[0],axis),...route.map(at),border(route.at(-1),axis)].join(' ')+'"/>':'';
   content='<svg class="hx-board" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+
    '<defs><linearGradient id="hx-paper" x2=".28" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#c5dafa"/></linearGradient>'+
    [['#ffbf95','#ff7559','#cf3d39'],['#9bffe6','#46ddbf','#0b9a91']].map(([light,mid,dark],s)=>
     '<radialGradient id="hx-stone'+s+'" cx=".4" cy=".29" r=".72"><stop stop-color="'+light+'"/><stop offset=".7" stop-color="'+mid+'"/><stop offset="1" stop-color="'+dark+'"/></radialGradient>').join('')+'</defs>'+
    rails+wells+links.join('')+'<g class="hx-preview t'+p+'"></g>'+tokens.join('')+chain+'</svg>'+
    [0,1].map(side=>'<svg class="hx-key t'+side+(axis===side?' hx-turn':'')+'" viewBox="0 0 32 32" aria-hidden="true">'+
      '<path transform="rotate('+(side?90:0)+' 16 16)" d="M16 5V27M10 11 16 5 22 11M10 21 16 27 22 21"/></svg>').join('')+
    cells.map(i=>btn(i,'',can(i),'hexagon t'+b[i]+marked(i)+recent(i),spot(i,7)+(b[i]<0?', свободно':', '+team(b[i]))+
      (m.line?.includes(i)?', победная цепь':i===m.last?', последний ход':''),point(x(i)-4.75,y(i)-8.53))).join('');
   const goal=side=>side?'Соедините левый и правый края':'Соедините верхний и нижний края';
   tip=goal(p);waiting=viewer?'Ваш путь · слева направо':'Ваш путь · сверху вниз';
   if(!lock)table.onpointerdown=e=>{
    const source=e.target.closest('.hexagon:enabled');
    if(!source||e.button!==0||!e.isPrimary)return;
    source.setPointerCapture(e.pointerId);
    let over=null,drag=false;
    const preview=table.querySelector('.hx-preview');
    const trace=next=>{
     over?.classList.remove('hx-aim');
     over=next;
     if(!over){preview.replaceChildren();return}
     over.classList.add('hx-aim');
     const i=Number(over.dataset.play);
     const adjacent=[i-7,i+7,...(i%7?[i-1,i+6]:[]),...(i%7<6?[i+1,i-6]:[])];
     const ends=adjacent.filter(j=>b[j]===p).map(at);
     const end=border(i,p);
     if(end)ends.push(end);
     preview.innerHTML=ends.map(target=>'<path d="M'+at(i)+'L'+target+'"/>').join('');
    };
    table.classList.add('hx-tracing');
    trace(source);
    const follow=ev=>{
     const next=table.ownerDocument.elementFromPoint(ev.clientX,ev.clientY)?.closest('.hexagon:enabled');
     if(over===next)return;
     trace(next&&table.contains(next)?next:null);
    };
    table.onpointermove=ev=>{
     if(ev.pointerId!==e.pointerId||ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
     if(!drag&&Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<6)return;
     if(!drag){drag=true;table.setPointerCapture(e.pointerId)}
     follow(ev);
    };
    table.onpointerup=table.onpointercancel=ev=>{
     if(ev.pointerId!==e.pointerId)return;
     table.onpointermove=table.onpointerup=table.onpointercancel=null;
     if(drag&&ev.type==='pointerup')follow(ev);
     const target=over;
     trace(null);
     table.classList.remove('hx-tracing');
     if(drag&&ev.type==='pointerup'&&target&&!ctx.stale&&!ctx.closed&&key===m.round+'/'+m.seq)target.click();
    };
   };
 }else if(id==='flood'){
   const colors=['Коралловый','Мятный','Жёлтый','Фиолетовый','Розовый','Голубой'];
   const shapes=['M16 6A10 10 0 1 1 15.99 6Z','M16 3 29 16 16 29 3 16Z','M16 4 29 27H3Z',
    'M6 6H26V26H6Z','M16 2 20 11 30 12 22 19 25 29 16 24 7 29 10 19 2 12 12 11Z',
    'M16 28C-10 12 9-2 16 10 23-2 42 12 16 28Z'];
   const badge=c=>'<svg class="fw-symbol" viewBox="0 0 32 32" aria-hidden="true"><path d="'+shapes[c]+'"/></svg>';
   const owner=t=>'<svg class="fw-owner" viewBox="0 0 32 32" aria-hidden="true">'+(t?'<circle cx="16" cy="16" r="9"/>':'<path d="M8 8 24 24M8 24 24 8"/>')+'</svg>';
   const neighbours=i=>[i-7,i+7,i%7?i-1:-1,i%7<6?i+1:-1].filter(j=>j>=0&&j<49);
   // Первое кольцо касается территории. Дальше волна идёт только по своему цвету.
   const ring=(boundary,adjacent)=>{
    const depth=Array(49).fill(0),queue=range(49).filter(boundary);
    for(const i of queue)for(const j of neighbours(i)){
     if(depth[j]||!adjacent(j)||depth[i]&&m.paint[i]!==m.paint[j])continue;
     depth[j]=depth[i]+1;queue.push(j);
    }
    return depth;
   };
   // Пока ходит другой игрок, на палитре остаётся прогноз для нашего цвета.
   const reach=ring(i=>b[i]===viewer,i=>b[i]<0&&can(m.paint[i]));
   const changed=new Set(m.changed);
   const wave=ring(i=>b[i]===1-p&&!changed.has(i),i=>changed.has(i));
   const gain=swatches.map((_,c)=>reach.filter((d,i)=>d&&m.paint[i]===c).length);
   const crest=fresh&&!m.finished&&changed.size?wave.indexOf(Math.max(...wave)):-1;
   content=grid(7,i=>{
    const c=m.paint[i],t=b[i],free=t<0;
    const label=spot(i,7)+', '+colors[c]+(free?reach[i]?', можно захватить':'':', '+team(t));
    // Нажатие на доступную клетку активирует ту же кнопку, что и выбор в палитре.
    const active=reach[i]&&!lock,tag=active?'label':'div';
    const join=free?'':(i%7!==6&&b[i+1]===t?' fw-east':'')+(b[i+7]===t?' fw-south':'');
    const cl=(changed.has(i)?' captured':'')+(active?' fw-front fw-color'+c:'')+(i===42||i===6?' fw-base':'')+join;
    const color=t===p?'var(--fw-choice,'+swatches[c]+')':swatches[c];
    const tally=i===crest?'<em class="fw-gain" aria-hidden="true">+'+changed.size+'</em>':'';
    return '<'+tag+' class="paint t'+t+cl+'" '+(active?'for="fw-ink'+c+'" data-ink="'+c+'"':'role="img"')+' aria-label="'+label+
      '" style="--d:'+Math.min(wave[i],8)+';--paint:'+color+'">'+(free?badge(c):owner(t))+tally+'</'+tag+'>';
   });
   menu='<div class="b-row fw-palette">'+swatches.map((s,i)=>{
    const t=m.ink.indexOf(i),free=t<0;
    const value=free?(gain[i]?'+'+gain[i]:'0'):'';
    return btn(i,badge(i)+(free?'<b>'+value+'</b>':owner(t)),can(i),'action splash-button fw-pick'+i+(free?'':' fw-taken'),
     colors[i]+(free?', захват клеток '+gain[i]:', занят, '+team(t)),'--paint:'+s).replace('<button ','<button id="fw-ink'+i+'" ');
   }).join('')+'</div>';
   const score='До цели '+(25-m.score[p]),left=60-m.seq;
   tip=(p?'○':'✕')+' · '+(left<=8?'Осталось ходов '+left:gain.some(Boolean)?'Цвет или клетка':'Смените цвет')+' · '+score;
   waiting=(viewer?'Ваши ○':'Ваши ✕')+' · До цели '+(25-m.score[viewer])+(m.seq?' · +'+changed.size:'');
   // При удержании виден весь будущий захват, включая отдельные цепочки того же цвета.
   // Нажатие по-прежнему проходит через единственную штатную кнопку данного цвета.
   if(!lock)queueMicrotask(()=>{
    const palette=aid.querySelector?.('.fw-palette');
    if(!palette||ctx.closed||key!==m.round+'/'+m.seq)return;
    const selector='.fw-front,.splash-button:enabled';
    const buttons=Array.from(palette.querySelectorAll('.splash-button'));
    const fronts=Array.from(table.querySelectorAll('.fw-front'));
    const start=e=>{
     const root=e.currentTarget,source=e.target.closest(selector);
     if(!source||e.button!==0||!e.isPrimary||ctx.stale||ctx.closed)return;
     source.setPointerCapture(e.pointerId);
     let selected=-1,drag=false;
     const preview=node=>{
      const next=node?Number(node.dataset.ink??node.dataset.play):-1;
      if(next===selected)return;
      buttons[selected]?.classList.remove('fw-swatch');
      selected=next;
      for(const tile of fronts)tile.classList.toggle('fw-preview',Number(tile.dataset.ink)===next);
      if(next<0){
       table.style.removeProperty('--fw-choice');table.classList.remove('fw-choosing');
       hint.textContent=tip;
       return;
      }
      table.classList.add('fw-choosing');
      table.style.setProperty('--fw-choice',swatches[next]);
      buttons[next].classList.add('fw-swatch');
      const n=gain[next];
      hint.textContent=colors[next]+' · '+(n?'+'+n+' · Станет '+(m.score[p]+n):'Без захвата');
     };
     preview(source);
     const follow=ev=>{
      const el=table.ownerDocument.elementFromPoint(ev.clientX,ev.clientY)?.closest(selector);
      preview(el&&(table.contains(el)||palette.contains(el))?el:null);
     };
     root.onpointermove=ev=>{
      if(ev.pointerId!==e.pointerId||ctx.stale||ctx.closed||key!==m.round+'/'+m.seq)return;
      if(!drag&&Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<7)return;
      if(!drag){drag=true;root.setPointerCapture(e.pointerId)}
      follow(ev);
     };
     root.onpointerup=root.onpointercancel=ev=>{
      if(ev.pointerId!==e.pointerId)return;
      root.onpointermove=root.onpointerup=root.onpointercancel=null;
      if(ctx.stale||ctx.closed||key!==m.round+'/'+m.seq||!palette.isConnected)return;
      if(drag&&ev.type==='pointerup')follow(ev);
      const target=buttons[selected];preview(null);
      if(drag&&target&&ev.type==='pointerup')target.click();
     };
    };
    palette.onpointerdown=table.onpointerdown=start;
   });

 }else if(id==='mill'||id==='sim'){
   const six=id==='sim',pts=six?points:millpoints;
   table.classList.add('network');
   const placing=!six&&m.reserve[p]>0&&!m.capture;
   const dest=i=>six?side(selected,i):24+selected*24+i;
   const open=i=>six?sides.some(([s,t],j)=>can(j)&&(i===s||i===t)):placing?can(i):m.capture?can(600+i):legal.some(j=>Math.floor((j-24)/24)===i);
   const target=i=>!lock&&selected!==null&&i!==selected&&can(dest(i));
   const draggingAllowed=!lock&&!placing&&!m.capture;
   const trace='<line class="net-drag t'+p+'" visibility="hidden"/>';
   const vertices=new Set();
   let from=-1,arrival=-1,afterTake=false;
   if(six){
     const ends=sides[m.last]||[];
     // Одно ребро может замкнуть сразу несколько треугольников.
     const finish=new Set(m.line||[]);
     const area=m.line?range(6).map(i=>{
       const links=ends.map(a=>side(a,i));
       if(!links.every(j=>j>=0&&b[j]===b[m.last]))return '';
       links.forEach(j=>finish.add(j));
       const triangle=[...ends,i];
       triangle.forEach(j=>vertices.add(j));
       return '<polygon class="sim-area t'+b[m.last]+'" points="'+triangle.map(j=>pts[j].join(',')).join(' ')+'"/>';
     }).join(''):'';
     const orbit='<circle class="sim-orbit" cx="50" cy="50" r="40"/><circle class="sim-orbit inner" cx="50" cy="50" r="31"/>'+
       '<g class="sim-glints">'+range(6).map(i=>'<path transform="rotate('+i*60+' 50 50)" d="M70 12l.7 1.8 1.8.7-1.8.7L70 17l-.7-1.8-1.8-.7 1.8-.7ZM76 17h1v1h-1Z"/>').join('')+'</g>';
     const preview=selected===null?'':range(6).filter(target).map(i=>line(pts,selected,i,'sim-possible')).join('');
     // На пересечении видна последняя линия, под ней — все замкнутые ею треугольники.
     const level=i=>i===m.last?2:Number(finish.has(i));
     const connections=range(sides.length).filter(i=>b[i]>=0).sort((a,b)=>level(a)-level(b)).map(i=>{
       const [a,c]=sides[i];
       const won=finish.has(i)?' golden':'';
       const dim=selected!==null&&selected!==a&&selected!==c;
       const halo=i===m.last?line(pts,a,c,'sim-glow t'+b[i]):'';
       // В журнале хранится неориентированное ребро. У локального хода
       // пускаем блик от точки, с которой действительно начали жест.
       const reverse=ctx.simStroke?.key===key&&ctx.simStroke.edge===i&&ctx.simStroke.start===c;
       const spark=i===m.last&&fresh?'<path class="sim-spark" pathLength="100" d="M'+pts[reverse?c:a].join(' ')+'L'+pts[reverse?a:c].join(' ')+'"/>':'';
       return '<g'+(dim?' class="sim-muted"':'')+'>'+halo+line(pts,a,c,'sim-under'+won)+line(pts,a,c,'sim-link t'+b[i]+won+recent(i))+spark+'</g>';
     }).join('');
     content=svg(orbit+area+connections+preview+trace);
     const count=s=>b.filter(v=>v===s).length;
     const counter=s=>'<span'+(!ctx.local&&viewer===s?' class="net-mine"':'')+' aria-label="'+(!ctx.local&&viewer===s?'Ваших линий':s?'Линий мяты':'Линий коралла')+'">'+count(s)+'</span>';
     menu='<div class="sim-counter">'+counter(0)+'<b>Свободно '+legal.length+' из 15</b>'+counter(1)+'</div>';
     const last=ends.length?'Линия '+(ends[0]+1)+'–'+(ends[1]+1)+' · ':'';
     tip=selected===null?(last?last+'Выберите точку':'Не замкните свой треугольник'):'Из точки '+(selected+1)+' · Выберите вторую';
     if(ctx.simBusy?.key===key&&selected===ctx.simBusy.to)tip='Линия '+(ctx.simBusy.start+1)+'–'+(selected+1)+' занята · Старт '+(selected+1);
     waiting=last+waitingTurn;
   }else{
     // После снятия m.last хранит пустую лунку. Восстанавливаем и сам ход,
     // который закрыл мельницу, в том числе при загрузке и просмотре повтора.
     const steps=m.history?.split('.')||[],action=parseInt(steps.at(-2),36);
     afterTake=action>=600;
     const code=afterTake?parseInt(steps.at(-3),36):action;
     if(code>=24&&code<600)from=Math.floor((code-24)/24);
     if(code>=0&&code<600)arrival=code<24?code:(code-24)%24;
     const tracks=lines.map(([s,_,t])=>line(pts,s,t,'mill-track')).join('');
     const paths=selected!==null&&m.score[p]>3?range(24).filter(target).map(i=>line(pts,selected,i,'mill-path')).join(''):'';
     const rows=lines.filter(([a,c,d])=>b[a]>=0&&b[a]===b[c]&&b[c]===b[d]);
     const complete=rows.map(l=>{
       const justMade=(m.capture||afterTake)&&l.includes(arrival);
       return (justMade?line(pts,l[0],l[2],'mill-lit'):'')+
         line(pts,l[0],l[2],'mill-row t'+b[l[0]]+(m.capture&&justMade?' mill-made':''));
     }).join('');
     const blades=range(4).map(n=>'<path transform="rotate('+n*90+')" d="M0 0L-1 -8L-5 -6L-2 -2Z"/>').join('');
     const mill='<g transform="translate(50 50)"><circle class="mill-hub" r="10.8"/><circle class="mill-notches" r="9.5"/><g class="mill-wheel">'+blades+'<circle cx="0" cy="0" r="1.25"/></g></g>';
     content=svg(mill+tracks+complete+paths+trace);
     const reserve=s=>'<span class="mill-stock t'+s+(!ctx.local&&viewer===s?' net-mine':'')+'" aria-label="'+(!ctx.local&&viewer===s?'Ваш запас':team(s)+', в запасе')+' '+m.reserve[s]+'"><b>'+m.reserve[s]+'</b>'+range(9).map(i=>'<i'+(i<m.reserve[s]?' class="full"':'')+'></i>').join('')+'</span>';
     if(m.reserve.some(Boolean))menu='<div class="mill-stocks">'+reserve(0)+'<b>Запас</b>'+reserve(1)+'</div>';
     if(placing)tip=afterTake?'Снята фишка · Поставьте свою':'Поставьте фишку · В запасе '+m.reserve[p];
     else if(m.capture)tip=rows.filter(l=>l.includes(m.last)).length>1?'Две тройки! Снимите одну фишку':'Три в ряд! Снимите чужую фишку';
     else if(selected!==null)tip=m.score[p]===3?'Прыгните на любую свободную точку':'Перейдите на соседнюю точку';
     else if(m.quiet>=50)tip='Без снятия до ничьей · '+(60-m.quiet);
     else if(afterTake)tip=m.score[p]===3?'Снята фишка · Доступен прыжок':'Снята фишка · Выберите свою';
     else tip=m.score[p]===3?'Доступен прыжок · Выберите фишку':'Выберите фишку в светлом кольце';
     waiting=m.capture?(ctx.training?'Бот снимает фишку':'Соперник снимает фишку'):waitingTurn;
   }
   content+=pts.map(([x,y],i)=>{
     const enabled=open(i),to=target(i),take=!lock&&m.capture&&enabled;
     const state=selected===i?' picked':to?' target':take?' target mill-take':'';
     let label='Точка '+(i+1),style=point(x,y),body='',cl='';
     if(six){
       const connected=selected!==null&&i!==selected&&!to;
       cl='big'+(sides[m.last]?.includes(i)?' sim-end':'')+(vertices.has(i)?' sim-loss':'')+(connected?' sim-occupied':'');
       body='<span>'+(i+1)+'</span>';
       label+=to?', соединить с точкой '+(selected+1):selected===i?', снять выбор':!enabled?', все линии заняты':connected?', линия занята, выбрать начальной':'';
     }else{
       const movable=draggingAllowed&&enabled,removed=i===m.last&&b[i]===-1;
       cl='mill-hole'+recent(i)+(movable?' mill-free':'')+(removed?' mill-removed':'')+(i===from?' mill-origin':'')+(i===arrival?' mill-arrived':'');
       body=b[i]!==-1?gem(b[i]):removed&&fresh?'<i class="coin mill-fade t'+p+'"></i>':'';
       if(take)body+='<span class="mill-cross">×</span>';
       if(from>=0&&!afterTake&&i===arrival&&fresh){
         const [u,v]=pts[from];cl+=' mill-move';
         style+=';--mill-x:'+(u-x)/.107+'%;--mill-y:'+(v-y)/.107+'%';
       }
       label+=b[i]===-1?', свободно':', '+team(b[i]);
       if(removed)label+=', снята фишка';
       if(i===arrival)label+=', последний ход';
       if(i===from)label+=', отсюда передвинули фишку';
       label+=take?', снять':to?', переместить сюда':selected===i?', снять выбор':movable?', можно двигать':'';
     }
     return btn(i,body,enabled||to,'joint '+cl+state,label,style)
   }).join('');
   // При игре на одном экране снятая фишка тут же сменяется свободной
   // точкой. Второе касание там же не должно сделать ход за другого игрока.
   let pressed=null;
   pick=i=>{
     const previous=ctx.netLastPress;
     if(selected===null&&pressed===i&&previous?.key===key&&previous.i===i&&performance.now()-previous.at<300)return;
     if(!placing&&!m.capture&&!target(i)){
       const keyboard=table.ownerDocument?.activeElement?.matches('#board button:focus-visible');
       if(six)ctx.simBusy=selected!==null&&selected!==i?{key,start:selected,to:i}:null;
       choose(i);
       if(keyboard&&!ctx.closed){
         const next=table.querySelector('.joint.target')||table.querySelector('[data-play="'+i+'"]:enabled');
         next?.focus({preventScroll:true});
       }
       return;
     }
     if(pressed===i)ctx.netLastPress={key:m.round+'/'+(m.seq+1),i,at:performance.now()};
     if(six)ctx.simStroke={key:m.round+'/'+(m.seq+1),edge:dest(i),start:selected};
     play(placing?i:m.capture?600+i:dest(i));
   };
   if(!lock)table.onpointerdown=e=>{
     const node=e.target.closest('button.joint');
     if(!node||node.disabled||!e.isPrimary||e.button!==0)return;
     const start=Number(node.dataset.play);
     pressed=ctx.local?start:null;
     if(!draggingAllowed||!open(start))return;
     const stop=()=>{table.onpointermove=table.onpointerup=table.onpointercancel=null};
     table.onpointercancel=table.onpointerup=ev=>{if(ev.pointerId===e.pointerId)stop()};
     table.onpointermove=ev=>{
       if(ev.pointerId!==e.pointerId||Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<7)return;
       if(ctx.closed||ctx.stale||key!==m.round+'/'+m.seq||!(ev.buttons&1)){stop();return}
       table.setPointerCapture(ev.pointerId);
       if(six)ctx.simBusy=null;
       ctx.sel=start;redraw();
       const stroke=table.querySelector('.net-drag'),rect=table.querySelector('.net-lines').getBoundingClientRect();
       stroke.setAttribute('x1',pts[start][0]);stroke.setAttribute('y1',pts[start][1]);
       stroke.removeAttribute('visibility');
       let over;
       const follow=event=>{
         if(event.pointerId!==e.pointerId)return;
         over?.classList.remove('net-over');
         over=table.ownerDocument.elementFromPoint(event.clientX,event.clientY)?.closest('button.joint.target');
         if(!table.contains(over))over=null;
         over?.classList.add('net-over');
         if(!ctx.closed&&!ctx.stale&&key===m.round+'/'+m.seq){
           const text=over?(six?'Линия '+(start+1)+'–'+(Number(over.dataset.play)+1)+' · Отпустите':'Отпустите, чтобы сделать ход'):'Отпустите для отмены';
           if(hint.textContent!==text)hint.textContent=text;
         }
         const [x,y]=over?pts[Number(over.dataset.play)]:[(event.clientX-rect.left)*100/rect.width,(event.clientY-rect.top)*100/rect.height];
         stroke.setAttribute('x2',x);stroke.setAttribute('y2',y);
       };
       table.onpointermove=follow;follow(ev);
       table.onpointerup=table.onpointercancel=event=>{
         if(event.pointerId!==e.pointerId)return;
         stop();follow(event);
         if(ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
         if(event.type==='pointerup'&&over&&!over.disabled){
           if(ctx.local)ctx.netLastPress={key:m.round+'/'+(m.seq+1),i:Number(over.dataset.play),at:performance.now()};
           over.click();
         }else{ctx.sel=selected;redraw()}
       };
     };
   };
 }else if(id==='isola'||id==='trail'){
   const ice=id==='isola';
   // Поворот относится только к экрану. Ходы, сохранения и повтор используют
   // одни и те же номера клеток. На общем телефоне доска неподвижна.
   const reverse=!ctx.local&&viewer===1;
   const screen=i=>reverse?48-i:i;
   // В истории сохранены и шаги, и снятые льдины. Восстанавливаем след
   // заново, чтобы отмена хода и загрузка партии давали одну картину.
   const steps=m.history.split('.').filter(Boolean).map(s=>parseInt(s,36));
   const last=steps.at(-1),start=m.players[p],links=new Map(),ends=[45,3];
   const dx=(a,z)=>screen(z)%7-screen(a)%7,dy=(a,z)=>Math.floor(screen(z)/7)-Math.floor(screen(a)/7);
   const angle=(a,z)=>Math.atan2(dy(a,z),dx(a,z))*180/Math.PI+90;
   const art=(name,body)=>`<svg class="fm-${name}" viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
   const crystal=art('crystal','<path d="M24 7v29M11 14l26 15M11 29l26-15M19 11l5 4 5-4M19 32l5-4 5 4M12 20l6-2-1-6M31 31l-1-6 6-2M12 23l6 2-1 6M31 12l-1 6 6 2" fill="none" stroke="#367ea9" stroke-width="2.4"/>');
   const fish=art('fish','<g fill="#89f7ff" stroke="none"><path d="M6 25Q18 7 34 22l8-6v17l-8-6Q17 40 6 25Z"/><circle cx="7" cy="12" r="3"/><circle cx="14" cy="6" r="1.7"/></g><circle cx="15" cy="23" r="2" fill="#12588b" stroke="none"/>');
   const spray=art('spray','<path d="M8 18l-5-7m16 7-3-13m14 14 4-9m4 10 5-3" stroke="#fff" stroke-width="3.5"/>');
   const corner=dir=>art('corner',`<g transform="rotate(${dir} 24 24)" fill="none" stroke="#91beff">
     <path d="M8 23V12L12 8H23M8 36V30M30 8H36" stroke-width="3.3"/>
     <path d="M14 23V16L16 14H23M28 34h6v-6" stroke-width="1.7" opacity=".8"/>
   </g>`);
   if(!ice)steps.forEach((v,n)=>{
     const side=n%2,from=ends[side];
     const edge=links.get(from)||{};
     edge.to=v;links.set(from,edge);links.set(v,{from});ends[side]=v;
   });
   const penguin=art('penguin',`
     <ellipse cx="24" cy="43" rx="18" ry="3" fill="#1447724d" stroke="none"/>
     <path d="M17 25Q2 28 4 38Q9 40 14 33M30 25Q46 28 44 38Q39 40 34 33" fill="#203562"/>
     <path d="M12 17Q6 42 23 42Q42 42 36 17Z" fill="#182853"/>
     <ellipse cx="24" cy="33" rx="9" ry="8" fill="#fffdf3" stroke="none"/>
     <path d="M22 40q-7-4-10 2q-1 4 9 2zM26 40q7-4 10 2q1 4-9 2z" fill="#ffb534" stroke-width="1.6"/>
     <path d="M31 25l9 8-5 5-7-11M11 24q13 4 26 0l-1 6q-12 4-24 0Z" fill="var(--tone)"/>
     <path d="M11 13Q6 28 24 28Q42 28 37 13Z" fill="#fffdf5"/>
     <path d="M18 19v2m12-2v2" stroke-width="3"/><path d="M20 22l4 4 4-4-4-2Z" fill="#ffb534" stroke-width="1.3"/>
     <path d="M11 12C13 0 35 0 37 12M9 10Q24 6 39 10v6q-15-3-30 0Z" fill="var(--tone)"/>
     <path d="M14 12l8-1" stroke="#fff9" stroke-width="2.6"/><circle cx="24" cy="3" r="3.5" fill="#fff"/>
     <path d="M14 23h2m16 0h2" stroke="#ffafa3" stroke-width="2.1"/>
     <path d="M15 27l1 2m4-1 1 2m13 3 2-1" stroke="#fff9" stroke-width="1.6"/>
   `);
   const scooter=(dir,ghost=false)=>art(ghost?'ghost':'racer',`<g transform="rotate(${dir} 24 24)">
     <path d="M13 21l-5 8v11l8-4m19-15 5 8v11l-8-4" fill="var(--tone)" stroke="#0a102d" stroke-width="2.5"/>
     <path d="M24 3L44 39 24 32 4 39Z" fill="var(--tone)" stroke="#0a102d" stroke-width="3"/>
     <path d="M24 8L9 34 24 28Z" fill="#fff" opacity=".42" stroke="none"/>
     <path d="M24 15L31 29 24 27 17 29Z" fill="#0b1838" stroke-width="1.3"/>
     <path d="M24 20l-3 5 3-1Z" stroke="none" fill="#b9e8ff"/>
     <path d="M11 33l4-7m22 7-4-7" stroke="#fff" stroke-width="2.5"/>
     <path class="fm-jet" d="M18 37l6-2 6 2-6 9Z" fill="#ffbf3e" stroke="none"/>
     <path d="M20 36l4-2 4 2-4 6Z" fill="#fff5c9" stroke="none"/>
   </g>`);
   const target=dir=>art('arrow',`<g transform="rotate(${dir} 24 24)">
     <path d="M14 26l10-10 10 10M24 17v16" fill="none" stroke="currentColor" stroke-width="4.3"/>
   </g>`);
   function beam(i,edge){
     const point=v=>v==null?'24 24':(24+dx(i,v)*27)+' '+(24+dy(i,v)*27);
     const d='M'+point(edge.from)+' Q24 24 '+point(edge.to);
     const origin=edge.from==null?'<circle cx="24" cy="24" r="9" stroke="var(--tone)" stroke-width="3.5" fill="#11234a"/><circle cx="24" cy="24" r="4" stroke="none" fill="#fff"/>':'';
     const pulse=edge.to===last?'<path class="fm-pulse" d="'+d+'" stroke="#fff" stroke-width="5"/>':'';
     const straight=edge.from!=null&&edge.to!=null&&edge.from+edge.to===i*2;
     const chevron=straight?`<path transform="rotate(${angle(i,edge.to)} 24 24)" d="M17 28L24 21 31 28" stroke="#fff" stroke-width="2.8" opacity=".9"/>`:'';
     return art('beam',`<path d="${d}" stroke="var(--tone)" opacity=".24" stroke-width="20"/><path d="${d}" stroke="var(--tone)" stroke-width="10"/><path d="${d}" stroke="#fff" opacity=".88" stroke-width="3"/>${origin}${chevron}${pulse}`);
   }
   table.style.setProperty('--fm-side',p?'#4ef5cf':'#ff846b');
   if(reverse)table.classList.add('fm-reversed');
   if(m.remove)table.classList.add('fm-thaw');
   // В повторе заголовок показывает автора только что сделанного хода.
   const actor=table.closest?.('.reviewing')?(m.seq?(m.repeat?p:1-p):-1):p;
   content=grid(7,k=>{
     const i=screen(k);
     const side=b[i],player=side===0||side===1,enabled=can(i)&&!lock,edge=links.get(i);
     let name=spot(k,7),body='',style='',cl='tile '+(ice?'ice':'road')+' t'+side;
     if(!ice&&edge)body+=beam(i,edge);
     if(player){
       const current=side===actor&&!m.finished;
       cl+=current?' fm-current':'';
       if(m.finished&&side===(m.winner^m.x))cl+=' fm-won';
       name+=', '+(ice?'пингвин':'гонщик')+' «'+team(side)+'»'+(!ctx.local&&side===viewer?', ваш':'');
       body+=ice?penguin:scooter(edge?.from==null?(k<7?180:0):angle(edge.from,i));
       if(i===last&&m.from>=0){
         cl+=' fm-arrival';
         style='--fm-x:'+dx(i,m.from)*106+'%;--fm-y:'+dy(i,m.from)*106+'%';
       }
     }else if(side>=2){
       name+=ice?', вода':', след игрока «'+team(side-2)+'»';
       if(ice){
         body=art('water','<path d="M7 25q4-5 8 0t8 0t8 0t8 0M15 33q4-4 8 0t8 0" fill="none" stroke="#c1faff" stroke-width="2.5"/>');
         if(i===last){cl+=' fm-splash';body+=spray}
         else if((i+m.seed)%5===0)body=fish;
       }
     }else if(enabled){
       cl+=m.remove?' melt':' target';
       name+=m.remove?', убрать льдину':', перейти сюда';
       if(!m.remove)body=target(angle(start,i))+(ice?'':scooter(angle(start,i),true));
       else if(i===m.from)body=art('prints','<path d="M12 19q-4 12 4 10t0-13ZM30 25q-5 11 4 9t-1-12Z" fill="#4387a9" stroke="none"/>');
     }
     if(!body&&ice&&side<0&&(i%7+m.seed+m.round+[2,5,0,3,6,4,1][Math.floor(i/7)])%7===0)body=crystal;
     if(!body&&!ice&&side<0&&[0,6,48,42].includes(k))body=corner([0,6,48,42].indexOf(k)*90);
     return btn(i,body,enabled,cl,name,style);
   });
   tip=ice?(m.remove?'2 из 2 · Уберите любую свободную льдину':'1 из 2 · Тяните пингвина или жмите стрелку'):
      legal.length===1?'Остался один путь':'Тяните гонщика или нажмите стрелку';
   if(ice&&m.remove)waiting=ctx.training?'Бот выбирает льдину':'Соперник выбирает льдину';
   if(!lock){
     table.classList.add('fm-ready');
     const selector=m.remove?'button.melt:enabled':'button.target:enabled';
     // Только подсказка для нажатой клетки. Проверка допустимости и номера
     // ходов остаются в Match. Выходы считаем без прыжков через воду и след.
     function exits(i,removed){
       let count=0;
       for(let j=0;j<49;j++){
         if(j===removed||b[j]!==-1)continue;
         const x=Math.abs(dx(i,j)),y=Math.abs(dy(i,j));
         if(ice?Math.max(x,y)===1:x+y===1)count++;
       }
       return count;
     }
     let drag=null,hover=null;
     const chooseTile=e=>{
       if(e.pointerId!==drag)return;
       const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest(selector);
       const next=cell&&table.contains(cell)?cell:null;
       if(hover!==next){
         hover?.classList.remove('fm-aim');
         hover=next;hover?.classList.add('fm-aim');
         if(!next){hint.textContent='Отпустите вне цели для отмены';return}
         const to=Number(next.dataset.play);
         if(m.remove){
           const rivalExits=exits(m.players[1-p],to);
           hint.textContent=rivalExits?'Выходы соперника после хода · '+rivalExits:'У соперника не останется выходов';
         }else if(!ice){
           const ahead=exits(to,-1);
           hint.textContent=ahead?'Вариантов продолжения · '+ahead:'Впереди тупик';
         }else hint.textContent='Отпустите на выбранной льдине';
       }
     };
     table.onpointerdown=e=>{
       if(e.isPrimary===false||e.button!==0||ctx.closed||ctx.stale||drag!==null)return;
       if(!e.target.closest(selector)){
         if(m.remove)return;
         const r=table.querySelector('.fm-current').getBoundingClientRect();
         if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
       }
       drag=e.pointerId;table.setPointerCapture?.(drag);
       table.classList.add('fm-holding');
       chooseTile(e);
     };
     table.onpointermove=chooseTile;
     table.onpointercancel=e=>{
       if(drag!==e.pointerId)return;
       hover?.classList.remove('fm-aim');hover=null;drag=null;
       table.classList.remove('fm-holding');
       if(key===m.round+'/'+m.seq&&!ctx.stale)hint.textContent=tip;
     };
     table.onpointerup=e=>{
       if(drag!==e.pointerId)return;
       chooseTile(e);
       const to=hover?Number(hover.dataset.play):-1;
       table.onpointercancel(e);
       if(!ctx.closed&&!ctx.stale&&key===m.round+'/'+m.seq&&can(to))play(to);
     };
   }
 }else{
   const race=id==='race',virus=id==='ataxx',tower=id==='stacks',n=race?6:virus?7:5;
   // Направление задаёт цвет зрителя в этом раунде. Номера ходов и
   // порядок кнопок одинаковы на двух телефонах и в записи партии.
   const flipped=race&&!ctx.local&&viewer===1;
   const view=i=>flipped?35-i:i;
   if(flipped)table.classList.add('st-mint-view');
   const from=lock?null:selected,sources=new Set(lock?[]:legal.map(v=>v>>6));
   const dest=i=>from!==null&&can(64*from+i);
   const x=i=>i%n,y=i=>Math.floor(i/n);
   const distance=(i,j)=>Math.max(Math.abs(x(i)-x(j)),Math.abs(y(i)-y(j)));
   const wins=i=>race&&(y(i)===5*p||b[i]===1-p&&m.score[1-p]===1);
   const art=(cls,body)=>'<svg class="'+cls+'" viewBox="0 0 64 64" aria-hidden="true" stroke="#142451" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
   const colors=['#ff7659','#4de3c0'],shadow=['#c9442e','#168774'];
   const pawn=side=>art('royal st-pawn',
     '<path fill="'+colors[side]+'" d="M24 28Q24 41 13 48V55H51V48Q40 41 40 28Z"/>'+
     '<path fill="'+shadow[side]+'" stroke="none" d="M34 32Q36 42 30 48H49Q39 42 38 33Z"/>'+
     '<rect x="8" y="47" width="48" height="11" rx="4" fill="'+colors[side]+'"/>'+
     '<path d="M14 51H25M23 43L26 39" stroke="#fffd" stroke-width="2.8"/>'+
     '<path d="M12 54.5H52" stroke="'+shadow[side]+'" stroke-width="3"/>'+
     '<circle cx="32" cy="18" r="15" fill="'+colors[side]+'"/>'+
     '<path d="M21.5 15Q23 9 30 8" stroke="#fffc" fill="none" stroke-width="3"/>'+
     '<path d="M22 24Q41 29 44 13Q47 27 33 31Q25 30 22 24Z" stroke="none" fill="'+shadow[side]+'"/>'+
     '<path d="M25.5 21.5 32 15l6.5 6.5" transform="rotate('+(side!==Number(flipped)?180:0)+' 32 18)" fill="none" stroke-width="3.7"/>'+
     '<rect x="17" y="30" width="30" height="6" rx="3" fill="#ffda59" stroke-width="2.5"/>'+
     '<path d="M21 33h8" stroke="#fff9c1" stroke-width="2"/>');
   const flag=()=>art('st-flag','<circle cx="32" cy="32" r="28" fill="#ffdf61" stroke-width="5"/>'+
     '<path d="M22 47V17h24l-7 9 7 9H22" stroke-width="5" fill="#203562"/>');
   const microbe=side=>art('virus st-bug',
     range(side?7:9).map(i=>'<g transform="rotate('+i*360/(side?7:9)+' 32 32)">'+
       '<path d="M32 6V16"/><circle cx="32" cy="6" r="3.1" fill="'+colors[side]+'" stroke-width="2"/></g>').join('')+
     '<circle cx="32" cy="32" r="22.5" fill="'+colors[side]+'"/>'+
     '<path d="M14 37Q37 57 52 28Q54 45 39 52Q23 57 14 37" fill="'+shadow[side]+'" stroke="none"/>'+
     '<path d="M17 25Q20 18 27 16" stroke="#fffb" fill="none"/>'+
     '<path d="M18 36h4m20 0h4" stroke="'+shadow[side]+'" stroke-width="3.5"/>'+
     '<circle cx="34" cy="15" r="1.8" fill="#fffa" stroke="none"/>'+
     '<g class="st-eyes">'+(side?'<path d="M20 32Q24 24 28 32M36 32Q40 24 44 32" fill="none" stroke-width="3.7"/>':
       '<ellipse cx="24" cy="29" rx="3.7" ry="4.3" stroke="none"/><ellipse cx="40" cy="29" rx="3.7" ry="4.3" stroke="none"/>'+
       '<path d="M23 27h.1M39 27h.1" stroke="#fff" stroke-width="2.4"/>')+'</g>'+
     (side?'<path d="M27 37Q32 43 37 37" fill="none" stroke-width="2.8"/>':
       '<path d="M26 37h12Q32 46 26 37Z" stroke-width="2.4"/>'));
   // История хранит позиции до и после слияния. Восстанавливаем цвета
   // слоёв без дополнительных полей в матче, сохранении или QR-коде.
   const layers=tower?range(25).map(i=>i===12?[]:[i%2]):null;
   const pieces=tower?null:[0,1].map(race?pawn:microbe);
   let base,top;
   if(tower)for(const step of m.history.split('.')){
     if(!step)continue;
     const v=parseInt(step,36),a=v>>6,c=v%64;
     base=layers[c];top=layers[a];layers[c]=base.concat(top);layers[a]=[];
   }
   const pile=discs=>{
     const h=discs.length,cy=39-(h-1)*6;
     return art('tower st-pile',discs.map((side,k)=>{
       const y=39-k*6;
       return '<path d="M9 '+y+'v6a23 13 0 0 0 46 0v-6" fill="'+shadow[side]+'" stroke-width="2.4"/>'+
         '<ellipse cx="32" cy="'+y+'" rx="23" ry="15" fill="'+colors[side]+'" stroke-width="2.4"/>'+
         '<path d="M16 '+(y+11)+'v2.5m5-.5v2.5m22-2.5v2.5m5-5v2.5" stroke="#ffffff85" stroke-width="2"/>';
     }).join('')+'<ellipse cx="32" cy="'+cy+'" rx="19" ry="11" stroke="'+shadow[discs[h-1]]+'" fill="none" stroke-width="1.4"/>'+
     '<path d="M15 '+(cy-3)+'q2-5 9-7" stroke="#fffd" fill="none"/>'+
     '<text x="32" y="'+(cy+6)+'" fill="#12204a" text-anchor="middle" stroke="none">'+h+'</text>'+
     (h===5?'<path d="M51 2l3 6 7 1-5 5 1 7-6-3-7 3 1-7-5-5 7-1Z" stroke-width="2" fill="#ffdb4b"/>':''));
   };
   const opened=fresh&&ctx.stonePrev?.key===m.round+'/'+(m.seq-1)?ctx.stonePrev.board:null;
   if(ctx.stonePrev?.key!==key)ctx.stonePrev={key,board:b.slice()};
   const hints=new Map(),targets=new Map();
   const landed=!!ctx.stoneDrop;
   if(landed)table.classList.add('st-drop');
   const part=(type,body)=>'<span class="'+type+'" aria-hidden="true">'+body+'</span>';
   const offset=d=>'calc('+d+' * (100% + var(--gap)))';
   content=grid(n,i=>{
     const owner=b[i],source=sources.has(i),target=dest(i),latest=i===m.last;
     const classes=['tile',(x(i)+y(i))%2?'ebony':'ivory'];
     const pos=view(i),label=[spot(pos,n)];
     let item='',style=flipped?'grid-area:'+(y(pos)+1)+' / '+(x(pos)+1)+';':'';
     if(i===m.from){
       classes.push('origin');
       if(race&&owner<0&&!target){
         const dx=x(view(m.last))-x(pos),dy=y(view(m.last))-y(pos);
         const angle=dy<0?45*dx:180-45*dx;
         item=part('st-foot',art('st-dir','<path transform="rotate('+angle+' 32 32)" d="M19 32 32 19 45 32M32 20v24" fill="none" stroke-width="6"/>'));
       }
     }
     if(source)classes.push('st-source');
     if(from===i){classes.push('picked');label.push('выбрано')}
     else if(source&&!target)classes.push('selectable');
     if(race&&(y(pos)===0||y(pos)===5)){
       classes.push(y(pos)?'st-south':'st-north');
       label.push('финиш игрока '+team(y(i)?1:0));
     }
     if(owner>=0){
       const body=tower?pile(layers[i].length===m.heights[i]?layers[i]:Array(m.heights[i]).fill(owner)):pieces[owner];
       item=part('st-token t'+owner,body);
       label.push(team(owner),tower?'башня высотой '+m.heights[i]:race?'пешка':'вирус');
       if(tower&&!legal.some(v=>(v>>6)===i)){classes.push('st-fixed');label.push('больше не двигается')}
       if(virus&&m.changed.includes(i)){
         classes.push('captured');
         style+='--st-order:'+m.changed.indexOf(i)+';';
         if(fresh)item+=part('st-before',pieces[1-owner]);
       }
       if(latest&&fresh){
         const origin=view(m.from);
         style+='--sx:'+offset(x(origin)-x(pos))+';--sy:'+offset(y(origin)-y(pos));
         if(race&&opened&&opened[i]>=0)item+=part('st-before',pieces[opened[i]]);
         if(tower&&base?.length&&top?.length&&!landed){
           classes.push('st-merging');item+=part('st-base',pile(base))+part('st-air',pile(top));
         }
       }
     }
     if(target){
       classes.push('target');
       if(virus){
         const jump=distance(from,i)>1,affected=b.flatMap((v,k)=>v===1-p&&distance(k,i)===1?[k]:[]);
         if(jump)classes.push('jump');
         targets.set(i,affected);
         label.push(jump?'прыжок':'копия','перейдёт к вам '+affected.length);
         const next=m.score.slice();
         next[p]+=affected.length+Number(!jump);next[1-p]-=affected.length;
         hints.set(i,(jump?'Прыжок':'Копия')+' · счёт '+next.join(' : '));
         label.push('после хода '+next.join(' к '));
         item+=part('st-mark',affected.length?'+'+affected.length:'');
       }else if(tower){
         const total=m.heights[from]+m.heights[i];
         if(total===5)classes.push('st-top');
         hints.set(i,team(b[from])+' · '+m.heights[i]+' + '+m.heights[from]+' = '+total+(total===5?' ★':''));
         item+=part('st-sum t'+b[from],total);
         label.push('итоговая высота '+total,'цвет '+team(b[from]));
       }else{
         if(owner>=0)classes.push('st-take');
         if(wins(i)){classes.push('st-finish');item+=flag()}
         label.push(owner>=0?'взять':'ход сюда');
         if(wins(i))label.push('победа');
         hints.set(i,(owner>=0?'Взять пешку':x(i)===x(from)?'Шаг вперёд':'Шаг по диагонали')+(wins(i)?' · победа':''));
       }
     }
     if(race&&latest&&m.finished)classes.push('st-victory');
     return btn(i,item,source||target,classes.join(' ')+recent(i),label.join(', '),style);
   });
   if(from!==null){
     let active=[];
     const mark=(k,on)=>table.querySelector('[data-play="'+k+'"]')?.classList.toggle('st-flip',on);
     stoneAim(table,'button.target',i=>{
       hint.textContent=hints.get(i)||tip;
       if(virus){
         active.forEach(k=>mark(k,false));
         active=targets.get(i)||[];
         active.forEach(k=>mark(k,true));
       }
     });
   }
   if(!lock)stoneDrag(table,ctx,m,redraw,'.st-source','.target','.st-token');
   pick=v=>{
     const keyboard=document.activeElement?.matches('#board button:focus-visible');
     if(dest(v))play(from*64+v);else if(sources.has(v))choose(v);
     if(keyboard&&!ctx.closed){
       const next=table.querySelector('.target')||table.querySelector('[data-play="'+v+'"]:enabled')||table.querySelector('.st-source');
       next?.focus({preventScroll:true});
     }
   };
   if(race){
     tip=from===null?(ctx.local?p?'Мята идёт вниз ↓':'Коралл идёт вверх ↑':'Ваши пешки идут вверх ↑'):
       y(from)===(p?4:1)?'Ход на край принесёт победу':b.some((v,i)=>v>=0&&dest(i))?
         m.score[1-p]===1?'Возьмите последнюю пешку':'В рамке — цель для взятия':'Ходите на жёлтую точку';
   }else if(tower){
     tip=from===null?'Выберите башню любого цвета':b[from]!==p?'Башня останется у соперника':'В кружке — высота после хода';
   }else{
     tip=from!==null?([...targets.values()].some(list=>list.length)?'Число показывает размер захвата':'● Копия · ○ Прыжок'):m.repeat?'Соперник пропускает. Ходите ещё':
       m.seq>=110?'До конца ходов · '+(120-m.seq):m.changed.length?'Сменили цвет · '+m.changed.length:'Нажмите или перетащите вирус';
   }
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

