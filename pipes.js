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
  'Замыкайте квадраты из труб и соберите больше капель за 12 ходов.',
  'Коснитесь любой трубы, чтобы повернуть её на четверть оборота по часовой стрелке. Ход переходит сопернику. Одну и ту же трубу можно поворачивать несколько раз за партию.',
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

const tee=`<path d="M0 50H100M50 50V100" fill="none" stroke="${ink}" stroke-width="30"/>
  <path d="M0 50H100M50 50V100" fill="none" stroke="#66c5ff" stroke-width="21"/>
  <path d="M0 44H100M44 50V100" fill="none" stroke="#c3f6ff" stroke-width="4"/>
  <path d="M0 57H43V100M57 100V57H100" fill="none" stroke="#3274be" stroke-width="5"/>
  <g stroke="${ink}" stroke-width="3" fill="#e6f4ff">
    <rect x="6" y="34" width="9" height="32" rx="3"/><rect x="85" y="34" width="9" height="32" rx="3"/>
    <rect x="34" y="85" width="32" height="9" rx="3"/>
    <circle cx="50" cy="50" r="19" fill="var(--valve)"/>
  </g>
  <path d="M41 54a10 10 0 1 1 12 6" fill="none" stroke="${ink}" stroke-linecap="round" stroke-width="4"/>
  <path d="M47 60l10-6v12Z" fill="${ink}"/>`;
function marker(m,j,fresh){
  const who=m.drops[j],x=(1+j%(n-1))*100/n,y=(1+Math.floor(j/(n-1)))*100/n;
  const recent=m.changed.includes(j);
  const name=who<0?'Свободная капля':who?'Капля мяты':'Капля коралла';
  return `<span class="pipes-drop${who>=0?' pipes-taken':''}${recent?' pipes-new':''}${recent&&fresh?' pipes-pop':''}"
    style="left:${x}%;top:${y}%" role="img" aria-label="${name}, ряд ${1+Math.floor(j/(n-1))}, место ${1+j%(n-1)}">
    <svg viewBox="-22 -22 44 44" aria-hidden="true">${drop(who<0?'#62c6ff':who?mint:coral,who>=0)}</svg></span>`;
}
export function render({m,ctx,table,aid,hint,wait,lock,play,fresh}){
  table.className='table pipes';
  const html=cells.map(i=>{
    const last=i===m.last;
    return `<button type="button" class="pipes-tile${last?' pipes-last':''}${last&&fresh?' pipes-turn':''}"
      data-play="${i}" aria-label="Ряд ${1+Math.floor(i/n)}, труба ${1+i%n}, закрыта ${sides[m.board[i]]}. Повернуть по часовой стрелке" ${lock?'disabled':''}>
      <svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(${90*m.board[i]} 50 50)">${tee}</g></svg></button>`;
  });
  table.innerHTML=html.join('')+corners.map((_,j)=>marker(m,j,fresh)).join('');
  aid.replaceChildren();
  const result=m.changed.length?(m.drops[m.changed[0]]?'Мята +1':'Коралл +1'):'';
  const turn='Ход '+(m.seq+1)+' из '+turns;
  hint.textContent=m.finished?'Капли · '+m.score.join(' : '):ctx.stale?'Восстанавливаем связь…':
    [result,wait?'Ход соперника':result?'':m.seq<2?'Коснитесь трубы ↻':'Замкните квадрат',turn].filter(Boolean).join(' · ');
  table.onclick=e=>{
    const cell=e.target.closest('button[data-play]');
    if(cell&&!cell.disabled&&!lock)play(Number(cell.dataset.play));
  };
}
