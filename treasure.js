// Остров сокровищ. Код хода — номер островка, считая слева направо по строкам.
export const info={treasure:['Остров сокровищ','Тактика','3–5 мин','Соберите больше монет, чем соперник.',
 'Коснитесь островка с белой рамкой или перетащите на него пирата. Удерживайте палец, чтобы увидеть маршрут и будущий счёт. Можно пройти на одну или две клетки по горизонтали или вертикали и перепрыгивать даже через воду и соперника.',
 'Приз достаётся только на месте остановки. Монета даёт 1, самоцвет — 2, сундук — 3. Череп отмечает ловушку, в которой теряется до двух монет.',
 'Покинутый островок уходит под воду. Знак «!» предупреждает о тупике. Если идти некуда, ход переходит к сопернику. Когда оба пирата остановятся, побеждает тот, у кого больше монет. При равном счёте — ничья.']};
export const statNames={treasure:'Монет'};
export const colors={treasure:'#96e7f2'};

const row=i=>Math.floor(i/5),col=i=>i%5;
const cells=Array.from({length:25},(_,i)=>i);
const paths=cells.map(i=>cells.filter(j=>{
 const x=Math.abs(col(i)-col(j)),y=Math.abs(row(i)-row(j));
 return (!x||!y)&&x+y>0&&x+y<=2;
}));
function makeChart(seed,round){
 let state=Math.imul(seed+1,2891336453)^Math.imul(round+1,747796405);
 function draw(values){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return values.splice(Math.floor(state*values.length/4294967296),1)[0];
 }
 // Поворот на 180° сохраняет карту. В начале у каждого одинаковый выбор.
 const opening=[1,1,2,-2],inner=[1,1,1,2,2,3,-2];
 const board=Array(25).fill(0);
 for(let i=0;i<12;i++){
  if(i===4)continue;
  board[i]=board[24-i]=draw(paths[4].includes(i)||paths[4].includes(24-i)?opening:inner);
 }
 board[12]=3;
 return board;
}
const destinations=(m,p)=>paths[m.pirates[p]].filter(i=>m.board[i]!==0);
export const rules={treasure:{
 init(m){
  m.board=makeChart(m.seed,m.round);
  m.pirates=[20,4];m.trails=[[20],[4]];
  m.loot=0;m.gain=0;
 },
 legal(m){return destinations(m,m.turn)},
 act(m,i){
  const p=m.turn;
  m.from=m.pirates[p];m.pirates[p]=i;m.trails[p].push(i);
  m.loot=m.board[i];m.board[i]=0;
  const before=m.score[p];
  m.score[p]=Math.max(0,before+m.loot);
  m.gain=m.score[p]-before;
  if(!destinations(m,1-p).length){
   if(destinations(m,p).length)m.repeat=true;
   else m.tally();
  }
 }
}};

// Все рисунки автономны, без внешних шрифтов, ссылок и общих SVG-идентификаторов.
const ink='#162653',gold='#ffd143',cream='#fff0a5',sea=['#ff7156','#48dfb9'];
const path=(d,fill='none',stroke=ink,w=2.4)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const circle=(x,y,r,fill,stroke=ink,w=2.4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const put=(shape,x,y,scale=1,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${shape}</g>`;
const icon=body=>`<svg viewBox="-24 -24 48 48" aria-hidden="true">${body}</svg>`;
const glint=path('M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10Z','#fff',ink,1.8);
const coin=circle(0,2,17,'#e58b1f')+circle(0,-1,17,gold)+circle(0,-1,12.3,'#ffb624','#dc8213',1.7)+
 path('M0-11 3-5 10-4 5 1 6 8 0 5-6 8-5 1-10-4-3-5Z',cream,'#b87121',1.6)+
 path('M-13-7Q-11-12-5-14','none','#fff9de',2.4);
const gem=path('M-21-5-11-16H11L21-5 0 18Z','#39ccfa')+
 path('M-20-5H20L0 17Z','#2c88ed','none')+path('M-7-5H7L0 16Z','#73e6ff','none')+
 path('M-7-5 0-16 7-5ZM-19-6-11-15-7-6Z','#e6ffff','none')+
 path('M-21-5H21M-11-16-7-5 0 18 7-5 11-16M-7-5 0-16 7-5','none',ink,1.5);
const chest=path('M-20-3V-8Q-20-17-11-17H11Q20-17 20-8V-3Z','#ff9156')+
 path('M-16-10Q-15-14-10-14H8','none','#ffd9a1',2)+
 path('M-19-3H19V12Q19 17 14 17H-14Q-19 17-19 12Z','#dd553c')+
 path('M-17 10H17V13H-17Z','#ac3739','none')+
 path('M-15-16H-10V17H-15ZM10-16H15V17H10Z',gold,ink,1.6)+
 path('M-21-5H21V1H-21Z',gold)+path('M-5-4H5V7L0 10-5 7Z',cream,ink,2)+
 circle(0,1.5,2.1,ink,'none')+path('M0 2V5');
const skull=path('M-9 10C-25 6-20-18 0-18S25 6 9 10V14Q9 18 5 18H-5Q-9 18-9 14Z','#fff9e6')+
 path('M-14-7Q-11-14-4-14','none','#fff',3)+
 path('M-13-4Q-4-1-3 1Q-4 8-11 5Q-15 4-13-4ZM13-4Q4-1 3 1Q4 8 11 5Q15 4 13-4ZM0 5-2 9H2Z',ink,ink,1.2)+
 path('M-3 14V17M3 14V17','none',ink,2);
const pirate=sea.map((c,p)=>`<g transform="scale(${p?-1:1} 1)">`+
 path('M-13-7Q-20-11-23-4L-20-2-22 4Q-14 3-13-7',c)+
 circle(0,1,17,'#ffe0ad')+path('M-16 1 14-7','none',ink,2.5)+
 circle(-6,1,5.4,ink,'none')+circle(7,1,2.5,ink,'none')+
 path('M-2 8Q1 12 5 7','none',ink,2.3)+
 path('M-17-1Q-20-19-2-20Q14-22 18-6V-2Q4-9-17-1Z',c)+
 path('M-13-9Q-10-15-5-15','none','#fff9',2.8)+circle(7,-12,2,'#fff','none')+'</g>');
const loot={1:coin,2:gem,3:chest,'-2':skull};
const labels={1:'Монета',2:'Самоцвет',3:'Сундук','-2':'Ловушка'};
const prizes={1:'Одна монета',2:'Самоцвет, две монеты',3:'Сундук, три монеты','-2':'Ловушка, потеря до двух монет'};
const palm=path('M-6 37Q8 10-3-2L3-6Q20 11 7 37Z','#e29554',ink,2.8)+path('M4 13 10 11M4 26 10 26')+
 path('M0 0Q-14-3-22 15Q-27 4-16-4L-31 0Q-27-15-8-11Q-14-18-22-20Q-5-27 2-11Q11-26 24-19L15-11Q28-13 30 3L19-2 17 2 7-4Q16 3 11 14Q6 4 0 0Z','#3fd795',ink,2.6)+
 path('M-12-8-2-6 5-9 16-9','none','#bcff95',2)+circle(-3,-1,4,'#c56d3a')+circle(4,-2,3.8,'#d98744');
export const covers={treasure:
 '<ellipse cx="121" cy="123" rx="97" ry="17" fill="#309cc8" stroke="none"/>'+
 path('M29 115C29 85 76 90 91 78Q126 62 174 85C244 114 199 126 148 129Q34 138 29 115Z','#ffdf91',ink,3)+
 put(palm,70,56,1.37,-12)+
 '<path d="M60 114Q72 125 82 114T100 91" fill="none" stroke="#985041" stroke-width="3" stroke-dasharray="4 6"/>'+
 path('M42 113 55 101M42 101 55 113','none','#ec4f34',5)+
 put(chest,145,78,2.12,-8)+put(coin,188,107,.98,13)+put(gem,112,118,.95,11)+
 put(glint,120,23,.93,8)+put(glint,198,32,.93,-10)+put(glint,35,82,.7,13)};

function tracks(m){
 const route=m.trails.map((trail,p)=>{
  const points=trail.map(i=>(10+col(i)*20)+','+(10+row(i)*20));
  const buoys=points.slice(0,-1).map(pair=>`<circle transform="translate(${pair})" r="1.3" fill="${sea[p]}" stroke="#142753" stroke-width=".45"/>`).join('');
  return `<polyline points="${points.join(' ')}" fill="none" stroke="${sea[p]}" stroke-width="1.22" stroke-dasharray=".8 2.35" stroke-linecap="round"/>`+buoys;
 }).join('');
 const recent=m.from>=0?'<circle cx="'+(10+20*col(m.from))+'" cy="'+(10+20*row(m.from))+'" r="2.55" stroke="#fffbd3" stroke-width=".58" fill="none"/>':'';
 return '<svg class="tr-map" viewBox="0 0 100 100" aria-hidden="true">'+route+recent+'</svg>';
}
// На длинном ходе показываем дугу над пропущенной клеткой. У края поля
// и маршрут, и прыжок пирата изгибаются внутрь карты.
function sailing(a,b){
 const u=col(b)-col(a),v=row(b)-row(a),dx=Math.sign(u),dy=Math.sign(v);
 const jump=Math.abs(u+v)===2;
 const ax=jump&&dy?(col(a)===0?1:-1):0,ay=jump&&dx?(row(a)===0?1:-1):0;
 const x=10+20*col(a),y=10+20*row(a),x2=10+20*col(b),y2=10+20*row(b);
 const cx=(x+x2)/2+ax*16,cy=(y+y2)/2+ay*16;
 const ex=x2-7*dx+ax*2,ey=y2-7*dy+ay*2;
 const arc='M'+(x+6*dx+ax*2)+' '+(y+6*dy+ay*2)+'Q'+cx+' '+cy+' '+ex+' '+ey;
 const angle=Math.atan2(ey-cy,ex-cx)*180/Math.PI;
 return {jump,ax,ay,arc,arrow:'translate('+ex+' '+ey+')rotate('+angle+')'};
}
const signed=n=>n>0?'+'+n:n<0?'−'+(-n):'0';
const names=['Коралл','Мята'];
export function render({ctx,m,table,aid,hint,wait,lock,play,fresh}){
 const legal=m.legal(),key=m.round+'/'+m.seq,viewer=ctx.local?m.turn:ctx.side^m.x;
 const stops=lock?[]:legal.filter(i=>!paths[i].some(j=>m.board[j]));
 table.className='table treasure'+(fresh?' tr-played':'')+(ctx.trDrop===key?' tr-dropped':'');
 table.onpointerdown=table.onpointermove=table.onpointerup=table.onpointercancel=null;
 table.innerHTML=tracks(m)+cells.map(i=>{
  const p=m.pirates.indexOf(i),v=m.board[i],open=!lock&&legal.includes(i);
  const last=i===m.last;
  let kind='',body='',label='';
  if(p>=0){
   kind='tr-pirate tr-p'+p+(p===m.turn&&!m.finished?' tr-active':'')+(m.winner===(p^m.x)?' tr-won':'');
   label=(!ctx.local&&viewer===p?'Ваш пират ':'Пират ')+names[p]+(p===m.turn&&!m.finished?', сейчас ходит':'');
   if(!ctx.local&&p===viewer&&!m.finished)kind+=' tr-me';
   body=icon(pirate[p]);
   if(last){
    kind+=' tr-land'+(m.loot<0?' tr-trap':'');
    const dx=col(m.from)-col(i),dy=row(m.from)-row(i);
    const {ax,ay}=sailing(m.from,i);
    body=`<span class="tr-jump" style="--dx:${dx};--dy:${dy};--ax:${ax};--ay:${ay}">${body}</span>`+
     (fresh?'<span class="tr-float">'+icon(loot[m.loot])+'</span>':'')+
     `<b class="tr-gain${m.loot<0?' tr-loss':''}">${signed(m.gain)}</b>`;
   }
  }else if(v){
   // На доступной ловушке показываем фактический убыток при текущем запасе.
   const value=open?Math.max(-m.score[m.turn],v):v;
   const stop=stops.includes(i);
   kind='tr-prize'+(v<0?' tr-risk':v===3?' tr-chest':v===2?' tr-gem':'')+(open?' tr-open':'');
   label=(open&&v<0?['Ловушка без потерь','Потеря одной монеты','Потеря двух монет'][-value]:prizes[v])+
     (stop?', тупик':'')+(open?', перейти':'');
   body=icon(loot[v])+'<b>'+signed(value)+'</b>'+(stop?'<span class="tr-stop">!</span>':'');
  }else{
   kind='tr-water'+(i===m.from?' tr-wake':'');
   label='Вода';
   const shore=i===20||i===4?'<g transform="translate(30 12) rotate(12) scale(.31)">'+palm+'</g>':
     i%3===0?'<path d="M9 34q5-7 12 0-7 7-12 0l-5 4v-8Z" fill="#9ef7ffa8"/><circle cx="17" cy="33" r=".95" fill="#164b78"/>':'';
   body='<svg aria-hidden="true" viewBox="0 0 48 48"><path d="M5 10q5 3 10 0t10 0M26 37q4 3 8 0t8 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'+shore+'</svg>';
  }
  return `<button type="button" class="tr-tile ${kind}" data-play="${i}" aria-label="Ряд ${row(i)+1}, клетка ${col(i)+1}. ${label}" ${open?'':'disabled'}>${body}</button>`;
 }).join('')+'<svg class="tr-map tr-course" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
    '<path class="tr-guideline" stroke="#10274c" stroke-width="2.25"/><path class="tr-guide" stroke="#fff493" stroke-width="1.22" stroke-dasharray="1.5 2"/>'+
    '<path class="tr-arrow" d="M-3.8-2.6 1.4 0-3.8 2.6-3 0Z" fill="#ffef80" stroke="#14264f" stroke-width=".7"/></svg>';
 aid.innerHTML='';
 const previous=m.repeat?m.turn:1-m.turn;
 const rival=ctx.training?'Бот':'Друг';
 const who=ctx.local?names[previous]:viewer===previous?'Вы':rival;
 const report=who+' · '+(m.gain?labels[m.loot]+' '+signed(m.gain):'Ловушка без потерь');
 hint.textContent=m.finished?'Монеты · '+m.score.join(' : '):ctx.stale?'Восстанавливаем связь…':
  !m.seq?(wait?rival+' выбирает островок':'Нажмите на островок или перетащите пирата'):
  m.repeat?(wait?'У вас нет хода · Ход '+(ctx.training?'бота':'друга'):(ctx.training?'Бот':'Соперник')+' застрял · Ходите ещё'):
  stops.length?report+' · ! — тупик':report;
 table.onclick=e=>{
  const button=e.target.closest('button[data-play]');
  if(!button||button.disabled||lock||ctx.closed||key!==m.round+'/'+m.seq)return;
  const i=Number(button.dataset.play);
  if(legal.includes(i))play(i);
 };
 // Можно взять пирата или уточнить место высадки, не отрывая палец от островка.
 if(!lock)table.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  const pirate=table.querySelector('.tr-active'),r=pirate.getBoundingClientRect();
  const start=e.target.closest('.tr-open');
  if(!start&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))return;
  (start||table).setPointerCapture(e.pointerId);
  const course=table.querySelector('.tr-course'),rest=hint.textContent;
  const top=table.getBoundingClientRect().top;
  let dock=null,drag=false;
  const preview=next=>{
   if(next===dock)return;
   dock?.classList.remove('tr-dock');
   dock=next;
   course.classList.toggle('tr-show',!!dock);
   if(!dock){hint.textContent=rest;return}
   dock.classList.add('tr-dock');
   const i=Number(dock.dataset.play),loot=m.board[i],gain=Math.max(-m.score[m.turn],loot);
   const {arc,arrow,jump}=sailing(m.pirates[m.turn],i);
   course.querySelector('.tr-guideline').setAttribute('d',arc);
   course.querySelector('.tr-guide').setAttribute('d',arc);
   course.querySelector('.tr-arrow').setAttribute('transform',arrow);
   hint.textContent=(jump?'Прыжок':'Шаг')+' · '+labels[loot]+' '+signed(gain)+(stops.includes(i)?' · Тупик':' · Станет '+(m.score[m.turn]+gain));
  };
  const follow=ev=>{
   const next=table.ownerDocument.elementFromPoint(ev.clientX,ev.clientY)?.closest('.tr-open');
   preview(next&&table.contains(next)?next:null);
  };
  preview(start);
  table.onpointermove=ev=>{
   if(ev.pointerId!==e.pointerId||ctx.closed||ctx.stale||key!==m.round+'/'+m.seq)return;
   if(!drag&&Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<6)return;
   if(!drag){drag=true;table.setPointerCapture(e.pointerId)}
   if(!start){
    pirate.classList.add('tr-moving');
    pirate.style.setProperty('--tr-x',ev.clientX-r.left-r.width/2+'px');
    pirate.style.setProperty('--tr-y',Math.max(top+r.height*.54,ev.clientY-r.height*.55)-r.top-r.height/2+'px');
   }
   follow(ev);
  };
  table.onpointerup=table.onpointercancel=ev=>{
   if(ev.pointerId!==e.pointerId)return;
   table.onpointerup=table.onpointermove=table.onpointercancel=null;
   if(drag&&ev.type==='pointerup')follow(ev);
   pirate.classList.remove('tr-moving');
   pirate.style.removeProperty('--tr-x');pirate.style.removeProperty('--tr-y');
   const target=dock;
   preview(null);
   if(target&&drag&&ev.type==='pointerup'&&!ctx.stale&&!ctx.closed&&key===m.round+'/'+m.seq){
    if(!start)ctx.trDrop=m.round+'/'+(m.seq+1);
    target.click();
   }
  };
 };
}
