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
export function render({m,ctx,table,aid,hint,wait,lock,play,redraw,fresh}){
 const {id,turn:p,board:b}=m,legal=m.legal(),key=m.round+'/'+m.seq;
 table.classList.add('more');
 const viewer=ctx.local?p:ctx.side^m.x;
 if(ctx.uxKey!==key){ctx.uxKey=key;ctx.choice=null;ctx.handOpen=id==='domino'&&m.last===56&&m.repeat}
 const selected=ctx.sel;
 const btn=(i,body,ok=true,cl='',label='',style='')=>'<button type="button" class="'+cl+'" data-play="'+i+'" '+(ok&&!lock?'':'disabled')+(label?' aria-label="'+label+'"':'')+' style="'+style+'">'+body+'</button>';
 const can=i=>legal.includes(i);
 const recent=i=>i===m.last?' new-piece':'';
 const marked=i=>m.line?.includes(i)?' golden':'';
 const grid=(n,fn)=>{table.style.setProperty('--count',n);table.classList.add('squares');return range(n*n).map(fn).join('')};
 const choose=i=>{ctx.sel=selected===i?null:i;ctx.choice=null;redraw()};
 let content='',menu='',tip='',pick=play;
 if(id==='chess'){
   const src=m.moves.map(x=>chessIndex(x.from));
   const dst=i=>legal.filter(k=>src[k]===selected&&chessIndex(m.moves[k].to)===i);
   const rev=!ctx.local&&viewer===1;
   content=grid(8,k=>{
     const i=rev?63-k:k,t=b[i],d=dst(i).length,active=src.includes(i),black=t&&t===t.toLowerCase();
     const check=m.check&&t===(p?'k':'K');
     return btn(i,chessPiece(t),!!(d||active),'tile '+((i%8+(i>>3))%2?'ebony':'ivory')+(selected===i?' picked':d?' target':i===m.last||i===m.from?' moved':'')+(check?' danger':''),chessSquare(i)+(t?' '+(black?'чёрные':'белые')+' '+pieceName[t.toUpperCase()]:''));
   });
   if(ctx.choice!==null)menu=tags(dst(ctx.choice).map(k=>btn('promotion'+k,chessPiece(p?m.moves[k].promotion:m.moves[k].promotion.toUpperCase()),true,'action promote',pieceName[m.moves[k].promotion.toUpperCase()])));
   tip=ctx.choice!==null?'Выберите фигуру для превращения':(m.check?'Шах! ':'')+(selected===null?'Выберите фигуру':'Выберите поле для хода');
   pick=i=>{if(typeof i==='string')return play(+i.slice(9));const options=dst(i);
     if(!options.length)choose(i);else if(options.length===1)play(options[0]);else{ctx.choice=i;redraw()}}
 }else if(id==='fleet'){
   const shooter=ctx.local?p:viewer;
   const shots=m.shots[shooter];
   content=grid(6,i=>btn(i,shots[i]===1?'✹':shots[i]===0?'•':'',shots[i]<0,'tile water '+(shots[i]===1?'blast':shots[i]===0?'splash':''),spot(i,6)));
   tip=m.report||'Стреляйте по полю соперника';
 }else if(id==='domino'){
   const h=m.hands[viewer],from=m.chain.slice(0,2),to=m.chain.slice(-2);
   const visible=!ctx.local||ctx.handOpen||m.finished;
   table.classList.add('panel');
   content=tell('Запас · '+m.deck.length+'　 В цепочке · '+m.chain.length)+
   (m.chain.length?'<div class="chain">'+(m.chain.length<5?m.chain.map(bone).join(''):from.map(bone).join('')+' … '+to.map(bone).join(''))+'</div>':tell('Ваш первый ход'));
   if(!visible){content+=btn('show','Открыть костяшки',true,'action strong');tip='Передайте телефон игроку «'+team(p)+'»'}
   else{
     content+='<div class="rack-bones">'+h.map(v=>btn('b'+v,bone(bones[v]),can(v)||can(v+28),'bone-pick'+(selected===v?' picked':''),'Кость '+bones[v].join(' и '))).join('')+'</div>';
     tip='Выберите подходящую костяшку';
     if(can(56)||can(57))menu=btn(legal[0],can(56)?'Взять из запаса':'Пропустить ход',true,'action strong');
     if(selected!==null)menu=tags([btn(selected,'Влево',can(selected),'action'),btn(selected+28,'Вправо',can(selected+28),'action')]);
   }
   pick=v=>{if(v==='show'){ctx.handOpen=true;redraw();return}
    if(typeof v==='number')return play(v);
    const i=Number(v.slice(1));if(can(i)&&can(i+28))choose(i);else play(can(i)?i:i+28)}
 }else if(id==='twenty'){
   table.classList.add('panel');
   for(const v of [1,0])content+=tell(team(v)+' · '+m.score[v]+(m.score[v]>21?' · Перебор':m.done[v]?' · Стоп':''))+'<div class="hand">'+m.hands[v].map(card).join('')+'</div>';
   menu=tags([btn(0,'Ещё карту',true,'action strong'),btn(1,'Стоп',true,'action')]);tip='Старайтесь не превысить 21';
 }else if(id==='pig'){
   table.classList.add('panel');
   content=tell('Очки хода')+'<strong class="pot">'+m.bank+'</strong><div class="dice '+(fresh?'roll':'')+'">'+(m.die?pips(m.die):'?')+'</div>';
   menu=tags([btn(0,'Бросить',true,'action strong'),btn(1,'Забрать',can(1),'action')]);tip=m.report||'Заберите очки до выпадения единицы';
 }else if(id==='penalty'||id==='rps'){
   const kick=id==='penalty',names=kick?directions:signs,r=m.result;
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
   content=grid(5,i=>btn(i,b[i]<0?'':['S','O'][b[i]],b[i]<0,'tile letter'+marked(i)+recent(i),spot(i,5)));
   menu=tags(['S','O'].map((t,v)=>btn('l'+v,t,true,'action '+(ctx.mode===v?'strong':''))));
   pick=v=>{if(typeof v==='string'){ctx.mode=+v[1];redraw()}else play(v+25*ctx.mode)};
   tip='Выберите букву и клетку';
 }else if(id==='sum'){
   content=grid(3,i=>btn(i,i+1,b[i]<0,'tile num t'+b[i]+marked(i),String(i+1)));
   tip='Три ваших числа должны дать 15';
 }else if(id==='hex'){
   table.classList.add('hexboard');
   content=range(49).map(i=>btn(i,'',can(i),'hexagon t'+b[i]+marked(i)+recent(i),spot(i,7),point(1.5+(i%7)*9.7+Math.floor(i/7)*4.85,3+Math.floor(i/7)*13))).join('');
   tip=p?'Соедините левый и правый края':'Соедините верхний и нижний края';
 }else if(id==='flood'){
   content=grid(7,i=>'<div class="paint t'+b[i]+'" style="background:'+swatches[m.paint[i]]+'">'+(b[i]<0?sigils[m.paint[i]]:b[i]?'○':'✕')+'</div>');
   menu=tags(swatches.map((s,i)=>btn(i,sigils[i],can(i),'action splash-button','Цвет '+(i+1),'background:'+s)));
   tip='Выберите цвет для захвата соседей';

 }else if(id==='mill'||id==='sim'){
   const six=id==='sim',pts=six?points:millpoints;
   table.classList.add('network');
   const placing=!six&&m.reserve[p]>0&&!m.capture;
   const dest=i=>six?side(selected,i):24+selected*24+i;
   const open=i=>six?sides.some(([s,t],j)=>can(j)&&(i===s||i===t)):placing?can(i):m.capture?can(600+i):legal.some(j=>Math.floor((j-24)/24)===i);
   content=svg(six?sides.map(([a,c],i)=>b[i]<0?'':line(pts,a,c,'t'+b[i]+marked(i))).join(''):lines.map(([s,_,t])=>line(pts,s,t)).join(''));
   content+=pts.map(([x,y],i)=>{
     const target=selected!==null&&i!==selected&&can(dest(i));
     return btn(i,six||b[i]<0?'':gem(b[i]),open(i)||target,'joint '+(six?'big':'')+(selected===i?' picked':target||m.capture&&open(i)?' target':''),'Точка '+(i+1),point(x,y))
   }).join('');
   pick=i=>{if(placing)return play(i);if(m.capture)return play(600+i);if(selected!==null&&i!==selected&&can(dest(i)))play(dest(i));else choose(i)};
   tip=six?'Соедините две точки без треугольника':placing?'Поставьте фишку · Осталось '+m.reserve[p]:m.capture?'Мельница! Снимите чужую фишку':'Выберите фишку и свободную точку';
 }else if(id==='isola'||id==='trail'){
   const ice=id==='isola';
   content=grid(7,i=>btn(i,b[i]===0||b[i]===1?(ice?'<span class="bird t'+b[i]+'">🐧</span>':gem(b[i])):'',can(i),'tile '+(ice?'ice':'road')+' t'+b[i]+(can(i)&&!wait&&!m.remove?' target':''),spot(i,7)));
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
     return btn(i,item,src(i)||dest(i),'tile '+((i%n+Math.floor(i/n))%2?'ebony':'ivory')+(selected===i?' picked':dest(i)?' target':src(i)&&!wait?' selectable':'')+recent(i),spot(i,n));
   });
   pick=v=>dest(v)?play(selected*64+v):choose(v);
   tip=selected!==null?'Выберите точку назначения':id==='race'?(p?'Мята идёт вниз ↓':'Коралл идёт вверх ↑'):id==='stacks'?'Выберите башню любого цвета':'Выберите вирус для хода';
 }
 table.innerHTML=content;aid.innerHTML=m.finished?'':menu;
 if(fresh)table.classList.add('played');
 hint.textContent=m.finished?'':ctx.stale?'Восстанавливаем связь…':wait?(id==='fleet'?m.report||'Ход соперника':'Ход соперника'):tip;
 const respond=e=>{
   const node=e.target.closest('button[data-play]');
   if(!node||node.disabled||lock||ctx.closed||key!==m.round+'/'+m.seq)return;
   const v=node.dataset.play;pick(/^\d+$/.test(v)?Number(v):v);
 };
 table.onclick=aid.onclick=respond;
}

