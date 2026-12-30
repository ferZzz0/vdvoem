// Участники получают одинаковую раздачу по номеру партии и раунда.
export const info=['Дурак','Карты','5–10 мин','Первым избавьтесь от всех карт после того, как закончится колода.',
 'В колоде 36 карт от шестёрки до туза. У каждого по шесть. Открытая нижняя карта задаёт козырь и уходит из колоды последней.',
 'Атакуйте любой картой. Можно подкидывать карты тех же достоинств, что уже есть на столе, в том числе среди отбитых. За одну атаку можно подкинуть до шести карт, но не больше, чем было у соперника в начале атаки.',
 'В защите выберите на столе карту и побейте её старшей картой той же масти или козырем. Козырь бьётся только старшим козырем. Если берёте карты, соперник ещё может подкинуть.',
 'После отбоя атакует бывший защитник. Если он забрал карты, снова атакует прежний игрок. Первым добирает до шести тот, кто атаковал. Если в конце оба остались без карт, это ничья.'];

const ranks=['6','7','8','9','10','В','Д','К','Т'];
const suits=['♠','♥','♣','♦'];
const suitName=['пики','червы','трефы','бубны'];
const suit=c=>Math.floor(c/9);
const rank=c=>c%9;
const beats=(c,a,trump)=>suit(c)===suit(a)?rank(c)>rank(a):suit(c)===trump;
// 0–35 — карта атаки. Для защиты код содержит ещё и номер пары на столе.
const TAKE=36, DONE=37, PASS=38, cover=(i,c)=>100+i*36+c;
const unblocked=m=>m.board.some(pair=>pair[1]<0);
function throws(m){
  if(m.board.length>=m.limit)return [];
  if(!m.board.length)return [...m.hands[m.lead]];
  const shown=new Set(m.board.flat().filter(c=>c>=0).map(rank));
  return m.hands[m.lead].filter(c=>shown.has(rank(c)));
}
function draw(m){
  for(const p of [m.lead,1-m.lead]){
    while(m.hands[p].length<6 && m.deck.length)m.hands[p].push(m.deck.pop());
  }
}
function nextAttack(m){
  m.limit=Math.min(6,m.hands[1-m.lead].length);
  m.taking=false;
  m.board=[];
}
function settle(m){
  const defender=1-m.lead;
  const cards=m.board.flat().filter(c=>c>=0);
  m.previous=m.board;
  if(m.taking)m.hands[defender].push(...cards);
  else m.discard.push(...cards);
  draw(m);
  m.note=m.taking?'Карты взяты':'Бито';
  if(!m.taking)m.lead=defender;
  nextAttack(m);
  const a=m.hands[0].length,b=m.hands[1].length;
  if(!a||!b)m.end(!a&&!b?null:!a?0:1);
  else m.repeat=m.turn===m.lead;
}
export const rule={
  init(m){
    let s=(Math.imul(m.seed+1,17431)+Math.imul(m.round+1,67679))>>>0;
    m.deck=Array.from({length:36},(_,i)=>i);
    for(let i=35;i>0;i--){
      s=(Math.imul(s,1664525)+1013904223)>>>0;
      const j=Math.floor(s/4294967296*(i+1));
      [m.deck[i],m.deck[j]]=[m.deck[j],m.deck[i]];
    }
    m.trump=suit(m.deck[0]);
    m.hands=[[],[]];m.discard=[];m.previous=[];m.lead=0;
    for(let i=0;i<6;i++)for(const p of [0,1])m.hands[p].push(m.deck.pop());
    m.score=[6,6];
    nextAttack(m);
  },
  legal(m){
    if(m.finished)return [];
    if(m.turn===m.lead){
      const ids=throws(m);
      if(m.board.length)ids.push(m.taking||!unblocked(m)?DONE:PASS);
      return ids;
    }
    const ids=[TAKE];
    m.board.forEach(([a,b],i)=>{
      if(b<0)for(const c of m.hands[m.turn])if(beats(c,a,m.trump))ids.push(cover(i,c));
    });
    return ids;
  },
  act(m,code){
    const hand=m.hands[m.turn];
    if(code===DONE)settle(m);
    else if(code===TAKE){
      m.taking=true;
      if(!throws(m).length)settle(m);
    }else if(code!==PASS){
      const c=code>=100?(code-100)%36:code;
      hand.splice(hand.indexOf(c),1);
      if(code<36){
        m.board.push([c,-1]);
        if(throws(m).length)m.repeat=true;
        else if(m.taking)settle(m);
      }else{
        m.board[Math.floor((code-100)/36)][1]=c;
        if(unblocked(m))m.repeat=true;
        else if(!throws(m).length)settle(m);
      }
    }
    m.score=m.hands.map(h=>h.length);
  }
};

const red=c=>suit(c)%2===1;
const name=c=>ranks[rank(c)]+' '+suitName[suit(c)];
const short=c=>ranks[rank(c)]+suits[suit(c)];
const card=c=>`<span class="dk-card${red(c)?' dk-red':''}" aria-hidden="true"><b>${ranks[rank(c)]}</b><i>${suits[suit(c)]}</i></span>`;
const seat=p=>p?'Мята':'Коралл';
const btn=(action,text,off=false)=>`<button type="button" class="btn primary" data-play="${action}" ${off?'disabled':''}>${text}</button>`;
export function render({m,ctx,table,aid,hint,lock,wait,play,redraw}){
  const viewer=ctx.local?m.turn:ctx.side^m.x;
  const key=m.round+'/'+m.seq;
  let ui=ctx.durak;
  const fresh=!ui||ui.key!==key;
  if(fresh){
    const handoff=ctx.local&&(!ui||ui.viewer!==viewer||ui.round!==m.round);
    ui=ctx.durak={key,round:m.round,viewer,handoff,page:0,target:-1};
  }
  const legal=rule.legal(m);
  const attacking=m.turn===m.lead;
  const open=m.board.map(([,d],i)=>d<0?i:-1).filter(i=>i>=0);
  const isDefence=!attacking&&!lock;
  const validTarget=i=>legal.some(a=>a>=100&&Math.floor((a-100)/36)===i);
  if(ui.target<0)ui.target=open.find(validTarget)??open[0]??-1;
  const hidden=ui.handoff&&!m.finished;
  const suitMark=m.deck.length?short(m.deck[0]):suits[m.trump];
  const status=`<div class="dk-status"><span>Колода <b>${m.deck.length}</b></span><span class="dk-trump">Козырь <b class="${m.trump%2?'dk-red':''}">${suitMark}</b></span><span>Бито <b>${m.discard.length}</b></span></div>`;
  const previous=!m.board.length&&m.previous.length>0;
  const tableCards=(previous?m.previous:m.board).map(([a,d],i)=>{
    const choose=isDefence&&d<0&&open.length>1&&!hidden;
    const label=name(a)+(d>=0?', бита '+name(d):', для защиты');
    return `<button type="button" class="dk-duo${d>=0?' dk-done':''}${isDefence&&!hidden&&i===ui.target?' dk-focus':''}" data-target="${i}" aria-label="${label}" ${choose?'':'disabled'}>${card(a)}${d>=0?card(d):''}</button>`;
  }).join('');
  const desk=`<div class="dk-desk${previous?' dk-previous':''}">${previous?`<span class="dk-caption">${m.note}</span>`:''}${tableCards||'<div class="dk-empty">Начало атаки</div>'}</div>`;
  const codeFor=c=>attacking?c:cover(ui.target,c);
  const playable=c=>!lock&&legal.includes(codeFor(c));
  const order=c=>(suit(c)===m.trump?40:0)+c;
  const cards=[...m.hands[viewer]].sort((a,b)=>(cardsWeight(a)-cardsWeight(b))||order(a)-order(b));
  function cardsWeight(c){return m.hands[viewer].length>6&&!playable(c)?1:0}
  const pages=Math.ceil(cards.length/6);
  const pager=pages>1?`<button data-page="-1" aria-label="Предыдущие карты">‹</button><span>${ui.page+1} / ${pages}</span><button data-page="1" aria-label="Следующие карты">›</button>`:'';
  const face=cards.slice(ui.page*6,ui.page*6+6).map(c=>`<button type="button" class="dk-play" data-play="${codeFor(c)}" aria-label="${name(c)}" ${playable(c)?'':'disabled'}>${card(c)}</button>`).join('');
  const back=`<div class="dk-handoff"><span class="dk-back" aria-hidden="true"></span>${seat(viewer)}, ваш ход</div>`;
  const role=m.taking?'Подкидка':attacking?'Атака':'Защита';
  const hand=`<div class="dk-row"><span>${ctx.local?seat(viewer):'Ваши карты'} · ${cards.length}</span>${pager}<span>${wait?'Ход друга':role}</span></div><div class="dk-hand">${face}</div>`;
  table.innerHTML=status+desk+(m.finished?`<div class="dk-handoff">${m.winner===null?'Ничья':'Без карт · '+seat(m.winner^m.x)}</div>`:hidden?back:hand);
  if(fresh)table.classList.add('dk-deal');
  aid.innerHTML='';
  if(m.finished)hint.textContent='';
  else if(hidden){
    aid.innerHTML='<button data-show type="button" class="btn primary">Показать карты</button>';
    hint.textContent='Передайте телефон следующему игроку';
  }else if(lock)hint.textContent=ctx.stale?'Восстанавливаем соединение':'Соперник выбирает карту';
  else if(attacking){
    if(m.board.length)aid.innerHTML=legal.includes(PASS)?btn(PASS,'Передать ход'):btn(DONE,m.taking?'Завершить подкидку':'Бито');
    hint.textContent=!m.board.length?'Начните атаку любой картой':m.taking?'Соперник берёт. Можно подкинуть':'Можно подкинуть карту того же достоинства';
  }else{
    aid.innerHTML=btn(TAKE,'Взять карты');
    hint.textContent=legal.length===1?'Нечем отбиться. Заберите карты':open.length>1?'Выберите карту на столе, затем свою':'Побейте '+short(m.board[ui.target][0])+' или возьмите карты';
  }
  function click(e){
    const el=e.target.closest('button');
    if(!el||el.disabled||ctx.closed||key!==m.round+'/'+m.seq||m.finished)return;
    const data=el.dataset;
    if(data.page){ui.page=(ui.page+Number(data.page)+pages)%pages;redraw();return}
    if(lock)return;
    if(data.show!==undefined){ui.handoff=false;redraw();return}
    if(hidden)return;
    if(data.target!==undefined){ui.target=Number(data.target);ui.page=0;redraw();return}
    if(data.play!==undefined&&legal.includes(Number(data.play)))play(Number(data.play));
  }
  table.onclick=aid.onclick=click;
}
