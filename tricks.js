import {cardArt,cardBack,fan,cardControls,replayCounts} from './durak.js';
// Девять взяток. Код хода — сама сыгранная карта (0–35).
export const info={tricks:[
  'Взятки','Карты','3–5 мин','Заберите больше взяток из девяти. В каждой взятке по две карты.',
  'Из колоды в 36 карт каждому раздают по девять. Следующая карта определяет козырную масть. Остальные карты откладывают до конца раунда. Сила карт растёт от шестёрки до туза.',
  'Начните с любой карты. Коснитесь её или перетащите на стол. В ответ обязательно сыграйте карту той же масти. Перебивать старшей не обязательно. Если нужной масти нет, положите козырь. Если нет и козыря, сбросьте любую карту. Доступные карты выделены золотым краем.',
  'Старший козырь забирает взятку. Если козырей нет, выигрывает старшая карта той масти, с которой начали взятку. Победитель ходит первым в следующей взятке. Цветные точки отмечают победителей по порядку. Нажмите на счётчик сыгранных взяток, чтобы посмотреть карты каждой пары.'
]};
export const statNames={tricks:'Взяток'};
export const colors={tricks:'#d6c5ff'};

const ranks=['6','7','8','9','10','В','Д','К','Т'];
const suits=['пики','червы','трефы','бубны'];
const suit=c=>Math.floor(c/9);
const rank=c=>c%9;
const name=c=>ranks[rank(c)]+' '+suits[suit(c)];
const trumped=(c,trump)=>suit(c)===trump;
const beats=(c,a,trump)=>suit(c)===suit(a)?rank(c)>rank(a):trumped(c,trump);
function options(m){
  if(m.finished)return [];
  const hand=m.hands[m.turn];
  if(!m.board.length)return [...hand];
  const following=hand.filter(c=>suit(c)===suit(m.board[0]));
  if(following.length)return following;
  const trumps=hand.filter(c=>trumped(c,m.trump));
  return trumps.length?trumps:[...hand];
}
export const rules={tricks:{
  init(m){
    let s=(Math.imul(m.seed+1,2891336453)^Math.imul(m.round+1,747796405)^0x3c7b2f)>>>0;
    const deck=Array.from({length:36},(_,c)=>c);
    for(let i=35;i>0;i--){
      s=(Math.imul(s,1664525)+1013904223)>>>0;
      const j=Math.floor(s/4294967296*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    m.hands=[deck.slice(0,9),deck.slice(9,18)];
    m.trump=suit(deck[18]);
    m.board=[];m.tricks=[];m.score=[0,0];m.turn=0;
  },
  legal:options,
  act(m,c){
    const p=m.turn,hand=m.hands[p];
    hand.splice(hand.indexOf(c),1);
    if(!m.board.length){m.board.push(c);return}
    const first=m.board.pop();
    const winner=beats(c,first,m.trump)?p:1-p;
    m.tricks.push({leader:1-p,first,second:c,winner});
    m.score[winner]++;
    if(m.tricks.length===9)m.end(m.score[0]>m.score[1]?0:1);
    else m.repeat=p===winner;
  }
}};

// Контуры мастей одинаковы на обложке и на столе, в том числе в Safari.
const paths=[
  'M16 1C13 6 1 11 1 19C1 26 10 29 14 23L10 31H22L18 23C22 29 31 26 31 19C31 11 19 6 16 1Z',
  'M16 30C13 25 1 18 1 11A8 8 0 0 1 16 7A8 8 0 0 1 31 11C31 18 19 25 16 30Z',
  'M12 14A7.5 7.5 0 1 1 20 14A7 7 0 1 1 18 23L22 31H10L14 23A7 7 0 1 1 12 14Z',
  'M16 0L29 16L16 32L3 16Z'
];
const crown='M2 7L9 13L16 3L23 13L30 7L26 26H6Z';
const emblem=(d,cls)=>`<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true"><path d="${d}"/></svg>`;
const symbol=s=>emblem(paths[s],'tr-suit');
const crownIcon=emblem(crown,'tr-crown');
function illustration(){
  const paper=(x,y,a,s)=>`<g transform="translate(${x} ${y}) rotate(${a})">
    <rect x="-32" y="-39" width="64" height="88" rx="8" fill="#162653"/>
    <rect x="-32" y="-44" width="64" height="88" rx="8" fill="#fffdf3"/>
    <g fill="${s%2?'#f24c58':'#162653'}" stroke="none">
      <path d="${paths[s]}" transform="translate(-18 -18) scale(1.125)"/>
      <path d="${paths[s]}" transform="translate(-26 -37) scale(.38)"/>
      <path d="${paths[s]}" transform="translate(26 37) rotate(180) scale(.38)"/>
    </g></g>`;
  return `<g stroke="#162653" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="121" cy="136" rx="78" ry="7" stroke="none" fill="#162653" opacity=".17"/>
    ${paper(90,83,-19,0)}${paper(145,84,13,3)}
    <g transform="translate(151 25) rotate(10) translate(-21 -21) scale(1.35)">
      <path d="${crown}" fill="#ffda5b" stroke-width="2.2"/>
      <path d="M8 22H24" stroke="#fff4af" stroke-width="2.5"/>
      <circle cx="16" cy="15" r="2.7" fill="#ff7359" stroke-width="1.6"/>
    </g>
    <path d="M38 31Q39 42 48 43Q39 45 38 55Q36 45 27 43Q36 42 38 31Z" fill="#ffda5b" stroke-width="2"/>
    <path d="M207 74L210 84L217 87L210 90L207 100L204 90L197 87L204 84Z" fill="#fff" stroke-width="2"/>
    <path d="M105 26L107 14M116 29L122 19M95 31L89 24" fill="none"/>
  </g>`;
}
export const covers={tricks:illustration()};

const seat=p=>p?'Мята':'Коралл';
const color=s=>s%2?' tr-red':'';
function face(c,trump){
  return `<span class="tr-card${color(suit(c))}" aria-hidden="true" data-rank="${ranks[rank(c)]}"><span class="fc-index"><b>${ranks[rank(c)]}</b>${symbol(suit(c))}</span>${cardArt(rank(c)+6,suit(c))}${trumped(c,trump)?crownIcon:''}</span>`;
}
function cardsOnTable(m,viewer,{local,training,replay},legal){
  const previous=!m.board.length&&m.tricks.length?m.tricks[m.tricks.length-1]:null;
  const leader=previous?previous.leader:m.board.length?1-m.turn:m.turn;
  const label=p=>local?seat(p):p===viewer?'Вы':training?'Бот':'Друг';
  // Масть в пустой ячейке — подсказка только самому отвечающему.
  // При свободном сбросе, передаче телефона и ожидании оставляем её нейтральной.
  const required=m.board.length&&legal.length?suit(legal[0]):-1;
  const symbolForReply=required>=0&&(required===suit(m.board[0])||required===m.trump)?symbol(required):'';
  const slot=p=>{
    const c=p===leader?(previous?previous.first:m.board[0]):previous?.second;
    const won=previous?.winner===p;
    const last=!!previous?p!==leader:!!m.board.length&&p===leader;
    const figure=c===undefined?`<span class="tr-slot" aria-hidden="true">${symbolForReply||'<i>?</i>'}</span>`:face(c,m.trump);
    const title=label(p)+(c===undefined?'':', '+name(c))+(won?', взятка':'')+(last?', последний ход':'');
    return `<div class="tr-place tr-seat${p}${won?' tr-won':''}${last?' tr-last':''}${p===m.turn&&!m.finished?' tr-current':''}" role="img" aria-label="${title}">${figure}<span class="tr-player">${label(p)}</span></div>`;
  };
  let caption=!m.board.length?'Первый ход':local?'Ответ':m.turn===viewer?'Ваш ответ':training?'Ответ бота':'Ответ друга';
  if(previous){
    if(local)caption=previous.winner?'Мята взяла':'Коралл взял';
    else caption=previous.winner===viewer?'Ваша взятка':training?'Взятка бота':'Взятка друга';
  }
  if(replay)caption='<span>'+caption.replace(' ','<br>')+'</span>';
  const badge=previous?crownIcon:`<svg class="tr-arrow" viewBox="0 0 46 22" aria-hidden="true"><path d="${leader?'M44 11H4M14 2L4 11L14 20':'M2 11H42M32 2L42 11L32 20'}"/></svg>`;
  // Места на столе всегда соответствуют шапке и истории. Меняется направление хода.
  return `<div class="tr-duel">${slot(0)}<div class="tr-result">${badge}${caption}</div>${slot(1)}</div>`;
}
function progress(m,viewer,ctx){
  const points=Array.from({length:9},(_,i)=>`<i class="${m.tricks[i]?'tr-seat'+m.tricks[i].winner:i===m.tricks.length?'tr-now':''}"></i>`).join('');
  const labels=m.tricks.map(t=>ctx.local?seat(t.winner):t.winner===viewer?'Вы':ctx.training?'Бот':'Друг').join(', ');
  return `<div class="tr-points" role="img" aria-label="${labels?'Взятки по порядку. '+labels:'Взяток пока нет'}">${points}</div>`;
}
function history(m,viewer,ctx){
  const label=p=>ctx.local?seat(p):p===viewer?'Вы':ctx.training?'Бот':'Друг';
  const rows=m.tricks.map(({leader,first,second,winner},index)=>{
    const side=p=>{
      const c=p===leader?first:second;
      const win=p===winner;
      return `<span class="tr-hist-seat tr-seat${p}${win?' tr-hist-win':''}" aria-label="${label(p)}, ${name(c)}${win?', взятка':''}">
        <b class="${color(suit(c))}">${ranks[rank(c)]}${symbol(suit(c))}</b>${win?crownIcon:''}</span>`;
    };
    return `<div class="tr-line"><span>${index+1}</span>${side(0)}<span aria-label="Начал игрок ${label(leader)}">${leader?'←':'→'}</span>${side(1)}</div>`;
  }).join('');
  return `<div class="tr-history"><div class="tr-line tr-key"><span>№</span><span>${label(0)}</span><span></span><span>${label(1)}</span></div>${rows}</div>`;
}
function hintFor(m,legal){
  if(!m.board.length)return 'Коснитесь карты или тяните её на стол';
  const s=suit(m.board[0]);
  if(suit(legal[0])===s)return 'Ответьте в масть · '+suits[s];
  if(trumped(legal[0],m.trump))return 'Нет нужной масти. Играйте козырем';
  return 'Можно сбросить любую карту';
}
export function render({ctx,m,table,aid,hint,wait,lock,play,redraw,fresh}){
  const viewer=ctx.local?m.turn:ctx.side^m.x;
  const key=m.round+'/'+m.seq;
  if(ctx.replay){
    // У повтора нет игровых жестов, кнопки показа руки или отдельной истории.
    const status=ctx.local&&m.finished?'Итог · '+m.score.join(' ∶ '):'Сыграно '+m.tricks.length+' из 9';
    const head=`<div class="tr-head"><span>${status}</span><span class="tr-trump">Козырь <b class="${color(m.trump)}">${symbol(m.trump)}${suits[m.trump]}</b></span></div>`;
    const points=progress(m,viewer,ctx);
    let lower;
    if(ctx.local){
      lower='<div class="tr-bar"><span>Карты на руках</span>'+points+'</div>'+replayCounts(m,ctx.actor);
    }else if(m.finished){
      lower=`<div class="tr-final">${points}<strong>${m.score.join(' ∶ ')}</strong>Все взятки разыграны</div>`;
    }else{
      const weight=c=>c+(trumped(c,m.trump)?36:0);
      const cards=[...m.hands[viewer]].sort((a,b)=>weight(a)-weight(b));
      const faces=cards.map((c,i)=>`<span class="tr-play" role="img" aria-label="${name(c)}${trumped(c,m.trump)?', козырь':''}" style="${cards.length<=5?fan(i,cards.length):''}">${face(c,m.trump)}</span>`).join('');
      lower=`<div class="tr-bar"><span class="tr-player tr-seat${viewer}">Ваши карты · ${cards.length}</span>${points}</div><div class="tr-hand${cards.length>5?' tr-two':''}">${faces||'Нет карт'}</div>`;
    }
    table.className='table tricks'+(ctx.forward?' tr-new':'');
    table.innerHTML=head+cardsOnTable(m,viewer,ctx,[])+lower;
    aid.innerHTML=hint.textContent='';
    return;
  }
  const old=ctx.tricks;
  if(!old||old.key!==key){
    const hidden=ctx.local&&(!old||old.viewer!==viewer||old.round!==m.round);
    ctx.tricks={key,round:m.round,viewer,hidden};
  }
  const ui=ctx.tricks;
  const hidden=ui.hidden&&!m.finished;
  const legal=hidden||lock||ctx.stale||wait||viewer!==m.turn?[]:options(m);
  const review=!!ui.review;
  const counter='Сыграно '+m.tricks.length+' из 9';
  const toggle=m.tricks.length&&!hidden?
    `<button type="button" class="tr-toggle" data-history aria-expanded="${review}" aria-label="${review?'Закрыть историю взяток':counter+'. Показать историю взяток'}">${review?'‹ К игре':counter+' ›'}</button>`:
    `<span>${counter}</span>`;
  const head=`<div class="tr-head">${toggle}<span class="tr-trump">Козырь <b class="${color(m.trump)}">${symbol(m.trump)}${suits[m.trump]}</b></span></div>`;
  let lower;
  aid.innerHTML='';
  if(review){
    lower=history(m,viewer,ctx);
    hint.textContent='Стрелка показывает ход, корона — победу';
  }else if(m.finished){
    lower=`<div class="tr-final">${progress(m,viewer,ctx)}<strong>${m.score[0]} ∶ ${m.score[1]}</strong>Все взятки разыграны</div>`;
    hint.textContent='';
  }else if(hidden){
    lower=`<div class="tr-show"><span class="tr-back" aria-hidden="true">${cardBack}</span>${seat(viewer)}, ваш ход</div>`;
    aid.innerHTML='<button data-show type="button" class="btn primary">Показать карты</button>';
    hint.textContent=m.seq?'Передайте телефон следующему игроку':'Покажите карты только себе';
  }else{
    const weight=c=>c+(trumped(c,m.trump)?36:0);
    const cards=[...m.hands[viewer]].sort((a,b)=>weight(a)-weight(b));
    const buttons=cards.map((c,i)=>`<button type="button" class="tr-play" data-play="${c}" aria-label="${name(c)}${trumped(c,m.trump)?', козырь':''}" style="${cards.length<=5?fan(i,cards.length):''}" ${legal.includes(c)?'':'disabled'}>${face(c,m.trump)}</button>`).join('');
    lower=`<div class="tr-bar"><span class="tr-player tr-seat${viewer}">${ctx.local?seat(viewer):'Ваши карты'} · ${cards.length}</span>${progress(m,viewer,ctx)}</div><div class="tr-hand${cards.length>5?' tr-two':''}${ui.reveal||!old?' tr-deal':''}">${buttons}</div>`;
    ui.reveal=false;
    hint.textContent=ctx.stale?'Восстанавливаем соединение':!legal.length?(ctx.training?'Бот':'Друг')+(m.board.length?' выбирает ответ':' начинает взятку'):hintFor(m,legal);
  }
  table.className='table tricks'+(fresh?' tr-new':'')+(review?' tr-review':'');
  table.innerHTML=head+(review?'':cardsOnTable(m,viewer,ctx,legal))+lower;
  const submit=cardControls({ctx,m,table,viewer,legal,play});
  table.onclick=aid.onclick=e=>{
    const button=e.target.closest('button');
    if(!button||button.disabled||ctx.closed||key!==m.round+'/'+m.seq)return;
    if(button.dataset.history!==undefined&&!hidden&&m.tricks.length){
      ctx.tricksTap=null;ui.review=!review;redraw();return;
    }
    if(review||ctx.stale||lock||wait||m.finished)return;
    // Победитель отвечает и сразу начинает следующую взятку. Быстрый
    // повтор в том же месте не должен отправить новую карту со сдвинувшейся руки.
    if(e.isTrusted&&e.detail){
      const last=ctx.tricksTap;
      if(last&&e.timeStamp-last.at<420&&Math.hypot(e.clientX-last.x,e.clientY-last.y)<14)return;
      ctx.tricksTap={x:e.clientX,y:e.clientY,at:e.timeStamp};
    }
    if(hidden){
      if(button.dataset.show!==undefined&&!(e.detail>1)){ui.hidden=false;ui.reveal=true;redraw()}
      return;
    }
    const c=Number(button.dataset.play);
    if(legal.includes(c)&&(!e.detail||!ctx.cardDragged))submit(button,c);
  };
}
