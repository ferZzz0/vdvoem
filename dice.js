// «Пять костей». Выбор удержанных кубиков остаётся на устройстве до броска.
export const info={dice:['Пять костей','Быстрые','3–5 мин','Соберите больше очков за пять ходов.',
  'Короткая партия на пять ходов у каждого. За ход можно бросить пять кубиков до трёх раз. Коснитесь кубика, чтобы оставить его. Повторное нажатие снимает закрепление. Перебрасываются только свободные кубики.',
  'После любого броска нажмите на строку таблицы. Ваша колонка показывает, сколько очков вы получите сейчас. Каждую строку можно заполнить только один раз. Не собрали комбинацию? Можно записать ноль.',
  '«Сумма» даёт все выпавшие точки. Две пары разных значений дают 15 очков, три одинаковых или больше — 20. Тройка с парой подходит для любой из этих двух строк. Четыре числа подряд дают 25. Каре приносит 30 очков, а пять одинаковых в той же строке — 40.',
  'Когда обе колонки заполнены, побеждает игрок с большим счётом. При равенстве — ничья.']};
export const statNames={dice:'Очки'};
export const colors={dice:'#c8c0ff'};

const targets=[
  ['Сумма','Все точки'],['Две пары','2 + 2'],['Тройка','3 и более'],['Лесенка','4 подряд'],['Каре','4 или 5']
];
const indices=[0,1,2,3,4],masks=Array.from({length:31},(_,i)=>i);
function points(dice){
  const counts=Array(7).fill(0);
  for(const d of dice)counts[d]++;
  const most=Math.max(...counts);
  const run=[1,2,3].some(n=>counts.slice(n,n+4).every(Boolean));
  return [dice.reduce((a,b)=>a+b,0),counts.filter(n=>n>=2).length>=2?15:0,
    most>=3?20:0,run?25:0,most===5?40:most===4?30:0];
}
function roll(m){
  m.diceSeed=(Math.imul(m.diceSeed,1664525)+1013904223)>>>0;
  return 1+Math.floor(m.diceSeed*6/4294967296);
}
export const rules={dice:{
  init(m){
    m.diceSeed=Math.imul(m.seed+1,2891336453)^Math.imul(m.round+1,747796405)^167;
    m.dice=Array(5).fill(0);m.rolls=0;m.sheet=[Array(5).fill(null),Array(5).fill(null)];
    m.scored=null;
  },
  // 0..30 — маска закреплённых кубиков, 32..36 — запись результата по строке.
  legal(m){
    if(!m.rolls)return [0];
    const cells=indices.filter(i=>m.sheet[m.turn][i]===null).map(i=>32+i);
    return m.rolls<3?[...masks,...cells]:cells;
  },
  act(m,cell){
    if(cell<32){
      for(const i of indices)if(!(cell&(1<<i)))m.dice[i]=roll(m);
      m.rolls++;m.repeat=true;
      return;
    }
    const p=m.turn,row=cell-32,value=points(m.dice)[row];
    // Последняя открытая комбинация видна и после сброса кубиков для следующего игрока.
    m.sheet[p][row]=value;m.score[p]+=value;m.scored={p,row,value,faces:m.dice.slice()};
    m.rolls=0;
    if(m.sheet.every(column=>!column.includes(null)))m.tally();
    else m.dice.fill(0);
  }
}};

const ink='#162653';
const spots=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
const dots=n=>spots[n].map(i=>`<circle cx="${(i%3-1)*12}" cy="${(Math.floor(i/3)-1)*12}" r="4.25" fill="${ink}" stroke="none"/>`).join('');
function face(n,color='#fffef3',edge='#c7d4ee'){
  return `<g stroke="${ink}" stroke-width="2.8">
    <rect x="-24" y="-20" width="48" height="48" rx="10" fill="${edge}"/>
    <rect x="-24" y="-25" width="48" height="48" rx="10" fill="${color}"/>
    <path d="M-19-14Q-19-20-12-20H-5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    ${dots(n)}</g>`;
}
function cover(){
  const die=(x,y,r,n,c,b)=>`<g transform="translate(${x} ${y}) rotate(${r})">${face(n,c,b)}</g>`;
  const spark=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0-12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12" fill="#fffdf3" stroke="${ink}" stroke-width="2.6"/>`;
  return `<ellipse cx="120" cy="134" rx="85" ry="7" fill="#16265330"/>
    <g fill="#ffdb61" stroke="${ink}" stroke-width="2.8">
      <path d="M98 22L112 30L120 12L128 30L142 22L137 43H103Z"/>
      <path d="M105 37H135" stroke="#e99c28"/>
      <circle cx="98" cy="21" r="3.3"/><circle cx="142" cy="21" r="3.3"/><circle cx="120" cy="12" r="3.3"/>
    </g>`+
    die(71,52,-19,3,'#ff8368','#e24e44')+die(169,52,19,3,'#56e7bc','#09ae98')+
    die(60,102,12,5)+die(178,102,-12,5)+die(119,94,-5,5,'#ffdf78','#ffad4d')+
    spark(26,52,.9)+spark(210,38,.68);
}
export const covers={dice:cover()};

const dieSvg=(n,held)=>`<svg viewBox="-28 -29 56 60" aria-hidden="true">${n?
  face(n,held?'#ffdf78':'#fffef3',held?'#e69b39':'#b0c2e6'):
  '<rect x="-24" y="-24" width="48" height="48" rx="10" fill="#ffffff0d" stroke="#c6d3ff" stroke-width="2" stroke-dasharray="5 5"/><path d="M-6-5a6 6 0 1 1 9 5Q0 2 0 5M0 11v.1" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>'}</svg>`;
const pin='<svg class="fd-pin" viewBox="0 0 18 18" aria-hidden="true"><rect x="1" y="1" width="16" height="16" rx="7" fill="#162653" stroke="#ffdf78" stroke-width="1.5"/><path d="m5 9 3 3 5-6" fill="none" stroke="#ffdf78" stroke-width="2"/></svg>';
const reroll='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 5v6h-6M4 19v-6h6M20 11a8 8 0 0 0-14-4M4 13a8 8 0 0 0 14 4"/></svg>';
const badges=[
  '<path d="M18 7V5H6l6 7-6 7h12v-2"/>',
  '<rect x="3" y="5" width="7" height="14" rx="3"/><rect x="14" y="5" width="7" height="14" rx="3"/><path d="M6.5 9v.1m0 5.9v.1m11-6.1v.1m0 5.9v.1"/>',
  '<g fill="currentColor" stroke="none"><circle cx="12" cy="6.8" r="3.3"/><circle cx="6.5" cy="16.5" r="3.3"/><circle cx="17.5" cy="16.5" r="3.3"/></g>',
  '<path d="M4 18h5v-6h6V6h5"/>',
  '<g fill="currentColor" stroke="none"><circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><circle cx="17" cy="17" r="3"/></g>'
].map((s,i)=>'<svg aria-hidden="true" class="fd-symbol fd-symbol-'+i+'" viewBox="0 0 24 24">'+s+'</svg>');
const reward=['Все точки','15','20','25','30/40'];

export function render({m,ctx,table,aid,hint,wait,lock,play,redraw,fresh}){
  const key=m.round+'/'+m.seq,p=m.turn,viewer=ctx.local?p:ctx.side^m.x;
  const rival=ctx.training?'Бот':'Друг';
  const seat=i=>ctx.local?(i?'Мята':'Коралл'):viewer===i?'Вы':rival;
  const last=m.scored,done=m.finished;
  const rolling=m.rolls>0,again=rolling&&m.rolls<3;
  const preview=rolling?points(m.dice):[];
  if(ctx.fiveDice?.key!==key)ctx.fiveDice={key,mask:again?m.last:0,confirm:-1};
  const ui=ctx.fiveDice;
  const held=i=>!!(ui.mask&(1<<i));
  const loose=indices.filter(i=>!held(i)).length;
  const button=(act,html,cl,active,label='',extra='')=>
    `<button type="button" class="${cl}" data-play="${act}"${active&&!lock?'':' disabled'}${label?' aria-label="'+label+'"':''}${extra}>${html}</button>`;
  const progress=done?5:6-m.sheet[p].filter(v=>v===null).length;
  const report=last?targets[last.row][0]+' +'+last.value:'';
  const previous=!ctx.local&&!rolling&&!done&&last;
  table.className='table fd-board'+(fresh?' fd-changed':'');
  const steps=indices.map(i=>'<i class="'+(i<progress-1||done?'fd-done':i===progress-1?'fd-now':'')+'"></i>').join('');
  const header=`<div class="fd-head"><span>Ход ${progress} / 5</span><span class="fd-steps" aria-hidden="true">${steps}</span><strong>${done?'Итог':rolling?'Бросок '+m.rolls+' / 3':report||'До трёх бросков'}</strong></div>`;
  const row=(previous?last.faces:m.dice).map((n,i)=>{
    const keep=held(i),moving=fresh&&rolling&&!(m.last&(1<<i));
    const label=(previous?'Последний бросок, '+seat(last.p)+'. ':'')+'Кубик '+(i+1)+(n?', '+n:'')+(again&&!wait?(keep?', отпустить':', оставить'):'');
    const state=moving?' fd-roll':ui.flip===i?(keep?' fd-locked':' fd-unlocked'):'';
    return button('keep'+i,dieSvg(n,keep)+(keep?pin:''),'fd-die'+state,again,label,' aria-pressed="'+keep+'"');
  }).join('');
  ui.flip=-1;
  const heading='<div class="fd-line fd-names"><span>Комбинация</span>'+[0,1].map(i=>
    '<b class="'+(!done&&i===p?'fd-turn':'')+'">'+seat(i)+'</b>').join('')+'</div>';
  const sheet=targets.map(([title,desc],i)=>{
    const open=rolling&&m.sheet[p][i]===null;
    const score=m.sheet.map((col,t)=>{
      const offered=open&&p===t,recent=!rolling&&last?.p===t&&last.row===i;
      const tone=offered?(preview[i]?' fd-plus':' fd-zero'):recent?' fd-recent':col[i]===null?' fd-empty':' fd-saved';
      return `<b class="fd-val${tone}">${offered?'+'+preview[i]:col[i]??'–'}</b>`;
    }).join('');
    const earned=open&&preview[i]>0;
    const cl='fd-line fd-entry'+(earned?' fd-pay':'')+(ui.confirm===i?' fd-pending':'');
    const label=title+', '+desc+', '+m.sheet.map((c,t)=>seat(t)+' '+(c[i]??'пусто')).join(', ')+(open&&!wait?', записать '+preview[i]:'');
    const detail=i===0?'':`<em>${desc}</em>`;
    return button(32+i,`<span>${badges[i]}<span class="fd-title">${title}${detail}</span><small>${reward[i]}</small></span>${score}`,cl,open,label);
  }).join('');
  table.innerHTML=header+'<div class="fd-tray'+(previous?' fd-previous t'+last.p:rolling||done?'':' fd-rest')+'">'+row+'</div>'+heading+sheet;
  aid.innerHTML='';
  if(done)hint.textContent=ctx.local?'Итог · '+m.score.join(' : '):'Вы '+m.score[viewer]+' · '+rival+' '+m.score[1-viewer];
  else if(ctx.stale)hint.textContent='Восстанавливаем связь…';
  else if(wait)hint.textContent=rolling?rival+' · бросок '+m.rolls+' из 3 · сумма '+preview[0]:
    previous?'Вы записали '+last.value+' · ход '+(ctx.training?'бота':'друга'):rival+' готовится к броску';
  else if(ui.confirm>=0){
    aid.innerHTML='<div class="fd-confirm">'+button('cancel','Отмена','btn',true)+button('zero','Записать 0','btn primary',true)+'</div>';
    hint.textContent='Закрыть строку «'+targets[ui.confirm][0]+'» без очков?';
  }else{
    if(!rolling||again&&loose)aid.innerHTML=button(ui.mask,reroll+(rolling?'Перебросить · '+loose:'Бросить кубики'),'btn primary fd-throw',true);
    if(again&&!loose)aid.innerHTML=button('free','Отпустить все кубики','btn fd-throw',true);
    hint.textContent=!rolling?(previous?rival+' записал '+last.value+' · ваш бросок':last&&ctx.local?'Передайте ход игроку «'+seat(p)+'»':'Заполните все пять строк'):
      !again?'Выберите строку для записи очков':!loose?'Выберите строку или отпустите кубик':
      loose===5?'Кубик — оставить, строка — записать':'Оставили '+(5-loose)+' из 5 · можно записать очки';
  }
  table.onclick=aid.onclick=e=>{
    const b=e.target.closest('button[data-play]');
    if(!b||b.disabled||ctx.closed||lock||done||ctx.fiveDice!==ui||key!==m.round+'/'+m.seq)return;
    const a=b.dataset.play;
    if(again&&/^keep[0-4]$/.test(a)){
      ui.flip=Number(a[4]);ui.mask^=1<<ui.flip;ui.confirm=-1;redraw();return;
    }
    if((a==='free'&&again&&!loose)||a==='cancel'){
      // «Отмена» и «Отпустить все» сменяются перебросом в той же точке.
      if(e.detail>0)ctx.fdTap={round:m.round,next:m.seq,x:e.clientX,y:e.clientY,at:e.timeStamp};
      if(a==='free')ui.mask=0;
      ui.confirm=-1;redraw();return;
    }
    const cell=a==='zero'&&ui.confirm>=0?32+ui.confirm:Number(a);
    if(!m.legal().includes(cell))return;
    if(cell>=32&&preview[cell-32]===0&&a!=='zero'){
      ui.confirm=cell-32;redraw();return;
    }
    // После броска в том же месте сразу появляется кнопка переброса.
    // Это же место занимает подтверждение нуля перед первым броском соперника.
    if(e.detail>0){
      const prev=ctx.fdTap;
      if(cell<32&&prev&&prev.round===m.round&&prev.next===m.seq&&
        e.timeStamp-prev.at<210&&Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<24)return;
      // После отправки кода пользователь уже подтвердил ход отдельной кнопкой.
      ctx.fdTap=ctx.paper?null:{round:m.round,next:m.seq+1,x:e.clientX,y:e.clientY,at:e.timeStamp};
    }
    play(cell);
  };
}
