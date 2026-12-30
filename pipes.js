// У каждой трубы три выхода. Число обозначает закрытую сторону по часовой
// стрелке, начиная с верхней. Капля лежит между четырьмя соседними трубами.
const n=6,turns=24;
const cells=Array.from({length:n*n},(_,i)=>i);
const corners=Array.from({length:(n-1)**2},(_,i)=>i+Math.floor(i/(n-1)));
const sides=['сверху','справа','снизу','слева'];
function closed(b,a){
  return (b[a]===0||b[a]===3) && b[a+1]<=1 &&
    b[a+n]>=2 && (b[a+n+1]===1||b[a+n+1]===2);
}
function startBoard(m){
  let seed=(m.seed^Math.imul(m.round+1,0x9e3779b9))>>>0;
  const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>30};
  // Ищем старт без готовых квадратов, но хотя бы с двумя способами набрать очко.
  for(let trial=0;trial<80;trial++){
    const b=cells.map(next);
    if(corners.some(a=>closed(b,a)))continue;
    let options=0;
    for(const i of cells){
      const old=b[i];b[i]=(old+1)%4;
      if(corners.some(a=>closed(b,a)))options++;
      b[i]=old;
      if(options>=2)return b;
    }
  }
  // Резервный расклад ограничивает время генерации для любого seed.
  return cells.map(i=>Math.floor(i/n)%2 ? (i%2 ? 0 : 3) : 0);
}
export const info={pipes:['Трубопровод','Тактика','3–5 мин',
  'Замыкайте квадраты из труб и соберите больше капель. У каждого 12 ходов.',
  'Коснитесь трубы, чтобы повернуть её на четверть оборота по часовой стрелке. Удерживайте трубу, чтобы увидеть результат до хода. Отпустите на ней для поворота или отведите палец в сторону для отмены. Затем ходит соперник.',
  'Каждая синяя капля окружена четырьмя трубами. Соедините их в квадрат, чтобы получить одно очко. Боковые ответвления не мешают. Капля станет вашего цвета и останется у вас, даже если соперник разомкнёт квадрат.',
  'У каждого по 12 ходов. Побеждает тот, у кого больше капель. При равном счёте объявляется ничья.'
]};
export const statNames={pipes:'Капли'};
export const rules={pipes:{
  init(m){m.board=startBoard(m);m.drops=corners.map(()=>-1)},
  legal:()=>cells.slice(),
  act(m,i){
    m.board[i]=(m.board[i]+1)%4;
    corners.forEach((a,j)=>{
      if(m.drops[j]!==-1||!closed(m.board,a))return;
      m.drops[j]=m.turn;m.score[m.turn]++;m.changed.push(j);
    });
    if(m.seq===turns)m.tally();
  }
}};

const ink='#162653',coral='#ff785f',mint='#48dfb9',gold='#ffda5b';
const drop=(color,face=false)=>`
  <path d="M0-20C-4-12-15-4-15 5a15 15 0 1 0 30 0C15-4 4-12 0-20Z" fill="${color}" stroke="${ink}" stroke-width="2.7"/>
  <path d="M-9 12Q5 21 12 4Q13 11 8 15Q-2 22-9 12" fill="#16265330"/>
  <path d="M-9 0Q-8-3-4-7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
  ${face?`<g fill="${ink}"><circle cx="-5" cy="5" r="2"/><circle cx="5" cy="5" r="2"/></g><path d="M-3 10q3 4 6 0" fill="none" stroke="${ink}" stroke-width="2"/>`:''}`;
export const colors={pipes:'#a7e7fa'};
export const covers={pipes:`
 <ellipse cx="113" cy="135" rx="72" ry="7" fill="#15347324"/>
 <g transform="translate(113 79) rotate(-8)" stroke="${ink}" stroke-width="3.6">
  <path d="M-75-26H31Q59-26 59 2V23" fill="none" stroke-width="35"/>
  <path d="M-75-26H31Q59-26 59 2V23" fill="none" stroke="${mint}" stroke-width="28"/>
  <path d="M-78-33H33Q57-33 64-11" fill="none" stroke="#fff9" stroke-width="5"/>
  <path d="M-75-16H30Q49-16 49 1V21" fill="none" stroke="#16265332" stroke-width="5"/>
  <rect x="-81" y="-47" width="17" height="42" rx="5" fill="${gold}"/>
  <rect x="37" y="12" width="44" height="16" rx="5" fill="${gold}"/>
  <path d="M-76-39v15M44 17h19" stroke="white" opacity=".8"/>
  <g transform="translate(-13 -26) rotate(25)">
   <circle r="30" fill="${coral}"/><circle r="20" fill="#8e4255"/>
   <path d="M-18 0H18M0-18V18" stroke-width="10"/><path d="M-18 0H18M0-18V18" stroke-width="5" stroke="${coral}"/>
   <circle r="9" fill="${gold}"/><path d="M-22-12Q-18-21-9-23" stroke="white" fill="none"/>
  </g>
 </g>
 <g transform="translate(179 123) scale(1.18)">${drop('#5db4ff',true)}</g>
 <path d="M57 92l5 13 13 5-13 5-5 13-5-13-13-5 13-5Z" fill="${gold}" stroke="${ink}" stroke-width="3"/>
 <path d="M191 14l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" fill="white" stroke="${ink}" stroke-width="2.8"/>`};

// Сквозной стык залит водой до края, свободный конец закрыт светлой муфтой.
const port=linked=>`<path d="M50 50H${linked?100:91}" stroke="${ink}" stroke-width="29"/>
  <path d="M50 50H${linked?100:91}" stroke="${linked?'#47d9f9':'#759dde'}" stroke-width="21"/>
  <path d="M50 44H${linked?100:91}" stroke="#d7faff" stroke-width="4"/>
  <path d="M50 57H${linked?100:91}" stroke="#296bab" stroke-width="5"/>
  ${linked?'<g class="pipes-bubble" fill="#f3ffff"><circle cx="80" cy="50" r="3.2"/><circle cx="88" cy="48" r="1.8"/></g>':
   '<rect x="80" y="33" width="11" height="34" rx="3" fill="#eaf7ff" stroke="#162653" stroke-width="3.6"/><path d="M85 46V61" stroke="#8da7c4" stroke-width="3"/>'}`;
const ports=[port(false),port(true)];
const valve=`<circle cx="50" cy="53" r="23" fill="${ink}"/>
  <circle cx="50" cy="49" r="21" stroke="${ink}" stroke-width="4" fill="var(--valve)"/>
  <path d="M32 54Q48 70 68 54Q62 69 50 68Q37 68 32 54Z" fill="#ab60154d"/>
  <path d="M35 42Q40 32 52 33" fill="none" stroke="#ffffffe0" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M58 56a10 10 0 1 1 1-12" fill="none" stroke="${ink}" stroke-linecap="round" stroke-width="4"/>
  <path d="M51 47l12 3-1-13Z" fill="${ink}"/>`;
function tee(b,i){
  const adjacent=[i-n,i%n===n-1?-1:i+1,i+n,i%n===0?-1:i-1];
  let arms='';
  for(let d=0;d<4;d++)if(d!==b[i]){
    const side=b[adjacent[d]],linked=side!==undefined&&side!==(d+2)%4;
    arms+=`<g transform="rotate(${(d-1)*90} 50 50)">${ports[Number(linked)]}</g>`;
  }
  return `<svg viewBox="0 0 100 100" aria-hidden="true" stroke-linecap="butt">${arms}${valve}</svg>`;
}
function marker(m,j,fresh){
  const who=m.drops[j],x=(1+j%(n-1))*100/n,y=(1+Math.floor(j/(n-1)))*100/n;
  const recent=m.changed.includes(j);
  const name=who<0?'Свободная капля':who?'Капля мяты':'Капля коралла';
  return `<span class="pipes-drop${who>=0?' pipes-taken':''}${recent?' pipes-new':''}${recent&&fresh?' pipes-pop':''}"
    style="left:${x}%;top:${y}%;--liquid:${who?mint:coral}" role="img" aria-label="${name}, ряд ${1+Math.floor(j/(n-1))}, место ${1+j%(n-1)}">
    ${recent&&fresh?'<svg class="pipes-circuit" viewBox="0 0 100 100" aria-hidden="true"><rect x="3" y="3" width="94" height="94" rx="15" stroke="white" stroke-width="4" pathLength="100"/></svg>':''}
    <svg viewBox="-22 -22 44 44" aria-hidden="true">${drop(who<0?'#62c6ff':who?mint:coral,who>=0)}</svg></span>`;
}
export function render({m,ctx,table,aid,hint,wait,lock,play,fresh}){
  table.className='table pipes';
  const html=cells.map(i=>{
    const last=i===m.last;
    return `<button type="button" class="pipes-tile${last?' pipes-last':''}${last&&fresh&&ctx.pipeShown!==i?' pipes-turn':''}"
      data-play="${i}" aria-label="Ряд ${1+Math.floor(i/n)}, труба ${1+i%n}, закрыта ${sides[m.board[i]]}. Повернуть по часовой стрелке" ${lock?'disabled':''}>
      ${tee(m.board,i)}</button>`;
  });
  table.innerHTML=html.join('')+corners.map((_,j)=>marker(m,j,fresh)).join('');
  aid.replaceChildren();
  const result=m.changed.length?(m.drops[m.changed[0]]?'Мята +1':'Коралл +1'):'';
  const turn='Ход '+(m.seq+1)+' из '+turns;
  const prompt=m.seq===turns-1?'Последний поворот':m.seq<2?'Коснитесь трубы ↻':m.seq<6?'Удержите для просмотра':'Замкните квадрат';
  hint.textContent=m.finished?'Капли · '+m.score.join(' : '):ctx.stale?'Восстанавливаем связь…':
    [result,wait?'Ход соперника':result?'':prompt,turn].filter(Boolean).join(' · ');
  let press=null,cancelled=false,shown=null;
  const release=()=>{
    if(!press)return;
    clearTimeout(press.timer);
    if(press.preview){
      press.cell.classList.remove('pipes-preview');
      table.classList.remove('pipes-looking');
      for(const [el,svg] of press.original)el.innerHTML=svg;
      table.querySelector('.pipes-ready')?.classList.remove('pipes-ready');
      hint.textContent=press.message;
    }
    press=null;
  };
  if(!lock){
    table.onpointerdown=e=>{
      const cell=e.target.closest('button[data-play]');
      if(!e.isPrimary||e.button!==0||!cell)return;
      release();cancelled=false;shown=null;
      const i=Number(cell.dataset.play);
      press={id:e.pointerId,cell,i,rect:cell.getBoundingClientRect(),message:hint.textContent};
      cell.setPointerCapture?.(e.pointerId);
      press.timer=setTimeout(()=>{
        if(!cell.isConnected||ctx.closed||ctx.stale)return;
        const after=m.board.slice();after[i]=(after[i]+1)%4;
        const j=corners.findIndex((a,k)=>m.drops[k]<0&&closed(after,a));
        // Перерисовка соседних стыков не должна снова крутить предыдущий вентиль.
        table.querySelector('.pipes-turn')?.classList.remove('pipes-turn');
        press.preview=true;cell.classList.add('pipes-preview');table.classList.add('pipes-looking');
        // У соседей также меняется стык. До подтверждения сохраняем прежний вид.
        press.original=[];
        for(const k of cells){
          if(Math.abs(k%n-i%n)+Math.abs(Math.floor(k/n)-Math.floor(i/n))>1)continue;
          const el=table.querySelector('[data-play="'+k+'"]');
          press.original.push([el,el.innerHTML]);el.innerHTML=tee(after,k);
        }
        if(j>=0)table.querySelectorAll('.pipes-drop')[j].classList.add('pipes-ready');
        hint.textContent=j>=0?'+1 капля · Отведите для отмены':'Отведите палец для отмены';
      },180);
    };
    table.onpointermove=table.onpointerup=table.onpointercancel=e=>{
      if(!press||e.pointerId!==press.id)return;
      const {top,right,bottom,left}=press.rect;
      cancelled=e.type==='pointercancel'||e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom;
      if(!cancelled&&e.type==='pointerup'&&press.preview)shown=press.i;
      if(cancelled||e.type==='pointerup')release();
    };
  }
  table.onclick=e=>{
    const cell=e.target.closest('button[data-play]');
    if(cancelled&&e.detail){cancelled=false;return}
    if(!cell||cell.disabled||lock)return;
    const i=Number(cell.dataset.play);
    // При игре вдвоём на экране под пальцем сразу оказывается кнопка соперника.
    // Не тратим его ход вторым касанием по той же трубе во время поворота.
    if(ctx.local&&e.detail){
      const prev=ctx.pipeTap;
      if(prev&&prev.round===m.round&&prev.seq+1===m.seq&&m.last===i&&e.timeStamp-prev.time<260)return;
      ctx.pipeTap={round:m.round,seq:m.seq,time:e.timeStamp};
    }
    const keyboard=cell.matches?.(':focus-visible')&&!e.detail;
    // Удержание уже показало результат поворота. При отпускании достаточно
    // закрепить его и подсветить каплю, без второго вращения той же детали.
    ctx.pipeShown=e.detail?shown:null;
    try{play(i)}finally{ctx.pipeShown=null}
    if(keyboard&&!ctx.closed&&!document.querySelector('dialog[open]')){
      table.querySelector('[data-play="'+i+'"]:enabled')?.focus({preventScroll:true});
    }
  };
}
