// Участники получают одинаковую раздачу по номеру партии и раунда.
export const info=['Дурак','Карты','5–10 мин','Первым избавьтесь от всех карт после того, как закончится колода.',
 'Колода из 36 карт от шестёрки до туза. У каждого по шесть. В нашей версии первым атакует Коралл. В реванше игроки меняются цветами. Открытая нижняя карта задаёт козырь и уходит из колоды последней. Козыри на руке отмечены короной, доступные карты выделены золотым краем.',
 'Начните атаку любой картой. Сразу или после ответа можно подкинуть карты тех же достоинств, что уже есть на столе, включая карты защиты. Всего за атаку можно выложить до шести карт, но не больше, чем было у соперника в начале атаки. Нажмите «Передать ход», чтобы дать ему отбиться.',
 'В защите золотая рамка отмечает выбранную цель. Коснитесь карты в пунктирной рамке, чтобы сменить цель. Побейте её старшей картой той же масти или козырем. Козырь бьётся только старшим козырем. Если берёте карты, соперник ещё может подкинуть.',
 'Коснитесь своей карты или перетащите её на стол. Чтобы отменить перенос, отпустите карту за пределами стола. Листайте длинную руку вбок или стрелками.',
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
  m.previousTaker=m.taking?defender:-1;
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
    m.hands=[[],[]];m.discard=[];m.previous=[];m.previousTaker=-1;m.lead=0;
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
const crown='<svg class="dk-crown" aria-hidden="true" viewBox="0 0 24 20"><path d="M2 4l5 4 5-6 5 6 5-4-3 13H5Z"/><path d="M6 14H18" stroke="#fff3a7" stroke-width="1.8"/><circle cx="12" cy="9" r="2" fill="#ed7144" stroke="none"/></svg>';
const suitShapes=[
 'M16 1C13 6 1 11 1 19C1 26 10 29 14 23L10 31H22L18 23C22 29 31 26 31 19C31 11 19 6 16 1Z',
 'M16 30C13 25 1 18 1 11A8 8 0 0 1 16 7A8 8 0 0 1 31 11C31 18 19 25 16 30Z',
 'M12 14A7.5 7.5 0 1 1 20 14A7 7 0 1 1 18 23L22 31H10L14 23A7 7 0 1 1 12 14Z',
 'M16 0L29 16L16 32L3 16Z'
];
const marks=suitShapes.map(d=>`<svg viewBox="0 0 32 32" class="dk-mark" aria-hidden="true"><path d="${d}"/></svg>`);
export const cardBack=`<svg aria-hidden="true" class="fc-ornament" viewBox="0 0 84 120" stroke-width="2.3" stroke-linejoin="round" fill="none" stroke="#ffe190">
  <rect x="4" y="4" width="76" height="112" rx="6"/>
  <path d="M42 8 76 60 42 112 8 60Z" stroke="#cddaff"/>
  <path d="M10 24V10H29M74 24V10H55M10 96V110H29M74 96V110H55" stroke-linecap="round"/>
  <g transform="translate(42 60)">
    ${Array.from({length:8},(_,i)=>`<path transform="rotate(${i*45})" d="M-6-21 0-31 6-21 0-15Z" fill="${i%2?'#b9cbff':'#ffdd82'}" stroke="none"/>`).join('')}
    <circle r="20" fill="#2c3178"/><path d="${suitShapes[0]}" transform="translate(-13 -13) scale(.81)" fill="#ffdf8a" stroke="none"/>
  </g></svg>`;
// Слегка разворачиваем всю руку веером. Кнопки сохраняют прямоугольную область касания.
export const fan=(i,n)=>{
  const d=i-(n-1)/2;
  return `--fc-tilt:${d*1.35}deg;--fc-lift:${Math.round(d*d-2)}px`;
};
const artwork=new Map();
// Один рисунок для всех трёх колод. Ранг от 2 до 14, масти ♠ ♥ ♣ ♦.
export function cardArt(n,s){
  const key=n*4+s;
  if(artwork.has(key))return artwork.get(key);
  const pip=(x,y,k,flip=false)=>`<path fill="currentColor" stroke="none" transform="translate(${x} ${y}) scale(${k} ${flip?-k:k}) translate(-16 -16)" d="${suitShapes[s]}"/>`;
  let face='';
  if(n<=10){
    const rows=n<4?[13,67]:n<6?[11,69]:n<9?[11,40,69]:[9,30,50,71];
    for(const y of rows)for(const x of n<4?[32]:[12,52])face+=pip(x,y,n<6?.69:n<9?.61:.55,y>40);
    for(const y of n===7?[25]:n===8||n===10?[24,56]:n%2?[40]:[])face+=pip(32,y,.59,y>40);
  }else if(n===14){
    face=`<g stroke="#c58222" stroke-width="1.9" fill="#ffdc8d" stroke-linejoin="round">
      <path d="M32 1 43 14 31 27 21 14ZM32 79 43 66 32 53 21 66Z"/>
      <circle cx="32" cy="40" r="29" fill="#ffe5a0"/><circle cx="32" cy="40" r="24" fill="#fffcf3"/>
      <path d="M32 7 37 15 32 23 27 15ZM32 57 37 65 32 73 27 65Z" fill="#ffca55"/>
      </g>${pip(32,40,1.2)}`;
  }else{
    const queen=n===12,king=n===13;
    const jewel=['#6ae3d2','#ee445e','#66ceff','#f47842'][s];
    const hair=queen?'#ffb749':king?'#874535':'#4c374d';
    const hat=n===11?'<path d="M10 27Q1 14 18 10Q44-3 54 17L46 25Z" fill="currentColor"/><path d="M35 21Q37 3 61 3Q55 21 35 21Z" fill="#ffd464"/>':
      `<path d="M12 24 7 5 22 14 32 2 42 14 57 5 52 24Z" fill="#ffd464"/><path d="M32 9 37 16 32 22 27 16Z" fill="${jewel}" stroke-width="1.6"/>`;
    face=`<g stroke="#162653" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">
      <path d="M10 51Q2 43 11 30Q17 10 32 12Q53 12 55 33Q63 43 54 52Z" fill="${hair}"/>
      <path d="M3 76Q3 51 32 49Q61 51 61 76Z" fill="currentColor"/>
      <path d="M11 56 24 76H40L53 56 45 52 32 66 19 52Z" fill="#fff3d4"/>
      <path d="M15 26Q14 53 32 55Q50 53 49 26L27 17Z" fill="#ffd6a2"/>
      <path d="M23 33v3m17-3v3" stroke-width="4"/>
      ${king?`<path d="M15 39Q24 47 32 40Q40 47 49 39Q44 59 32 62Q20 59 15 39Z" fill="${hair}"/><path d="M28 48H36"/>`:'<path d="M28 44q4 4 8 0" fill="none"/>'}
      ${queen?'<circle cx="12" cy="44" r="4" fill="#fff4b1"/><circle cx="52" cy="44" r="4" fill="#fff4b1"/>':''}
      ${hat}<path d="M13 23H51" stroke="#ffda62" stroke-width="4"/>
      <circle cx="32" cy="68" r="6" fill="${jewel}" stroke="#f8c451" stroke-width="3"/>
      <path d="M12 70L15 73M52 70L49 73" stroke="#ffda62" stroke-width="3"/></g>`;
  }
  const art=`<svg class="fc-print" viewBox="0 0 64 80" aria-hidden="true">${face}</svg>`;
  artwork.set(key,art);return art;
}
const card=(c,trump)=>`<span class="dk-card${red(c)?' dk-red':''}" aria-hidden="true" data-rank="${ranks[rank(c)]}"><span class="fc-index"><b>${ranks[rank(c)]}</b><i>${marks[suit(c)]}</i></span>${cardArt(rank(c)+6,suit(c))}${suit(c)===trump?crown:''}</span>`;
const seat=p=>p?'Мята':'Коралл';
const countCards=board=>board.reduce((sum,[,d])=>sum+(d<0?1:2),0);
// Один и тот же козырь может подходить к нескольким целям.
// Подбираем каждой цели отдельную карту только по разрешённым ходам.
function canCoverAll(open,legal){
  const owner=new Map();
  function assign(i,seen){
    for(const code of legal){
      const c=code-cover(i,0);
      if(c<0||c>=36||seen.has(c))continue;
      seen.add(c);
      if(!owner.has(c)||assign(owner.get(c),seen)){
        owner.set(c,i);return true;
      }
    }
    return false;
  }
  return open.every(i=>assign(i,new Set()));
}
const howMany=n=>n+' '+(n===1?'карту':n>=2&&n<=4?'карты':'карт');
const btn=(action,text)=>`<button type="button" class="btn primary" data-play="${action}">${text}</button>`;
const opening=`<div class="dk-empty"><span aria-hidden="true">${marks.map(s=>'<i>'+s+'</i>').join('')}</span>Начало атаки</div>`;
const backs=`<div class="dk-pack" aria-hidden="true">${[0,1,2].map(()=>`<span class="dk-back">${cardBack}</span>`).join('')}</div>`;

const cardID=code=>code<100?code:(code-100)%36;
// Общий телефон. В повторе видны только размеры рук, даже при перемотке.
// Цвета здесь обозначают места за столом, уже с учётом раунда.
export function replayCounts(m,actor){
  const seats=[0,1].map(p=>{
    const n=m.hands[p].length;
    const backs=Array.from({length:Math.min(n,3)},()=>'<i>'+cardBack+'</i>').join('');
    return `<div class="cr-seat t${p}${actor===p?' cr-last':''}">
      <span class="cr-fan" aria-hidden="true">${backs}</span>
      <span class="cr-amount"><span>${seat(p)}</span><b>${n}</b></span>
    </div>`;
  });
  return '<div class="cr-counts">'+seats.join('')+'</div>';
}
function replayHand(m,ctx,viewer,attacking,label){
  const p=m.turn;
  const next=m.finished?m.winner===null?'Ничья':'Без карт · '+label(m.winner^m.x):
    (!attacking?'Защита':m.board.length?'Подкидка':'Атака')+' · '+label(p);
  if(ctx.local){
    return '<div class="dk-row"><span>Карты на руках</span><span>'+next+'</span></div>'+replayCounts(m,ctx.actor);
  }
  // Без страниц и кнопок. Большая рука целиком укладывается в несколько рядов.
  const order=c=>c+(suit(c)===m.trump?40:0);
  const cards=[...m.hands[viewer]].sort((a,b)=>order(a)-order(b));
  const n=cards.length,rows=n<=6?1:Math.max(2,Math.ceil(n/9));
  const faces=cards.map(c=>`<span role="img" aria-label="${name(c)}${suit(c)===m.trump?', козырь':''}">${card(c,m.trump)}</span>`).join('');
  return `<div class="dk-row"><span class="dk-owner t${viewer}">Ваши карты · ${n}</span><span>${next}</span></div>
    <div class="cr-hand${rows>1?' cr-compact':''}" style="--cr-cols:${Math.max(1,Math.ceil(n/rows))};--cr-rows:${rows}">${faces||'Нет карт'}</div>`;
}
const inside=(r,x,y)=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
const middle=(r,axis)=>axis==='x'?r.left+r.width/2:r.top+r.height/2;
function slide(el,from,to,ms){
  const dx=middle(from,'x')-middle(to,'x'),dy=middle(from,'y')-middle(to,'y');
  if(Math.abs(dx)+Math.abs(dy)<2||!to.width||!to.height)return;
  const lift=el.parentElement.style.getPropertyValue('--fc-lift')||'0px';
  el.animate([
    {translate:`${dx}px ${dy}px`,scale:`${from.width/to.width} ${from.height/to.height}`},
    {translate:'0px '+lift,scale:'1 1'}
  ],{duration:ms,easing:'cubic-bezier(.15,.7,.25,1)'});
}
// В памяти остаются только координаты карт, видимых самому игроку.
// Двигаем иллюстрацию, а область кнопки сразу доступна на новом месте.
function moveCards(ctx,m,table,hand,viewer,motion){
  const old=ctx.handRects,played=ctx.playedCard;
  ctx.handRects=ctx.playedCard=null;
  if(!motion)return;
  if(played&&played.round===m.round&&played.seq+1===m.seq&&played.code===m.last){
    const arrival=table.querySelector('.dk-placed .dk-card:last-child,.tr-last .tr-card');
    if(arrival){
      arrival.classList.add('fc-landing');
      slide(arrival,played.rect,arrival.getBoundingClientRect(),240);
    }
  }
  if(!hand)return;
  const same=old?.viewer===viewer&&old.round===m.round&&old.seq+1===m.seq;
  const rects=new Map();
  for(const button of hand.querySelectorAll('button')){
    const id=cardID(Number(button.dataset.play)),rect=button.getBoundingClientRect();
    rects.set(id,rect);
    if(same&&old.rects.has(id))slide(button.firstElementChild,old.rects.get(id),rect,190);
    else if(same)button.firstElementChild.classList.add('fc-drawn');
  }
  ctx.handRects={viewer,round:m.round,seq:m.seq,rects};
}

// Одинаковые жесты для «Дурака» и «Взяток». Касание по-прежнему работает
// без перетаскивания. Вне стола отпускание всегда отменяет перенос.
export function cardControls({ctx,m,table,viewer,legal,play,pageBy,defend=false}){
  if(!table.ownerDocument)return (_,code)=>play(code);
  const hand=table.querySelector('.dk-hand,.tr-hand');
  const desk=table.querySelector('.dk-desk,.tr-duel');
  const doc=table.ownerDocument;
  const motion=!doc.documentElement.classList.contains('still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!!table.animate;
  moveCards(ctx,m,table,hand,viewer,motion);
  const seq=m.seq,round=m.round;
  const valid=()=>!ctx.closed&&round===m.round&&seq===m.seq&&hand?.isConnected;
  const submit=(el,code,rect)=>{
    if(!valid()||ctx.stale||!legal.includes(code))return;
    if(motion&&el.closest('.dk-hand,.tr-hand'))ctx.playedCard={seq,round,code,rect:rect||el.getBoundingClientRect()};
    play(code);
  };
  if(!hand||!desk)return submit;
  if(ctx.cardPage&&motion)hand.animate([{translate:ctx.cardPage*20+'% 0',opacity:.25},{translate:'0 0',opacity:1}],{duration:180,easing:'ease-out'});
  ctx.cardPage=0;
  let grab=null;
  table.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    ctx.cardDragged=false;
    if(!valid()||!hand.contains(e.target))return;
    const button=e.target.closest('button:enabled');
    if(!button&&!pageBy)return;
    grab={pointer:e.pointerId,x:e.clientX,y:e.clientY,button,art:button?.firstElementChild};
  };
  const move=e=>{
    if(!grab||e.pointerId!==grab.pointer||!valid())return;
    const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
    if(!grab.mode){
      if(Math.hypot(dx,dy)<10)return;
      grab.mode=pageBy&&Math.abs(dx)>Math.abs(dy)*1.45?'page':grab.button&&dy<0?'card':'cancel';
      if(e.type==='pointermove'&&e.buttons&&table.hasPointerCapture&&!table.hasPointerCapture(e.pointerId))table.setPointerCapture(e.pointerId);
      if(grab.mode==='card'){
        grab.art.getAnimations?.().forEach(animation=>animation.cancel());
        grab.start=grab.button.getBoundingClientRect();
        grab.area=desk.getBoundingClientRect();
        grab.zones=defend?[...desk.querySelectorAll('[data-target]')].map(el=>({el,box:el.getBoundingClientRect()})):[];
        grab.button.classList.add('fc-lift');
      }
    }
    if(grab.mode==='page'){
      if(motion)hand.style.translate=Math.max(-36,Math.min(36,dx*.32))+'px 0';
      return;
    }
    if(grab.mode!=='card')return;
    const {button,art,area,zones,start}=grab;
    const zone=zones.find(z=>inside(z.box,e.clientX,e.clientY)),target=zone?.el;
    const code=Number(button.dataset.play);
    const option=target?cover(+target.dataset.target,cardID(code)):code;
    const over=dy<-20&&inside(area,e.clientX,e.clientY);
    grab.drop=over&&legal.includes(option)?option:null;
    button.classList.toggle('fc-cover',!!zone&&over);
    // Когда отпускают над целью, оставляем видимым её угол с рангом и мастью.
    let x=dx,y=dy-12;
    if(zone&&over){
      x=middle(zone.box,'x')+.11*zone.box.width-middle(start,'x');
      y=middle(zone.box,'y')+.13*zone.box.height-middle(start,'y');
    }
    x=Math.min(area.right-start.right,Math.max(area.left-start.left,x));
    if(over)y=Math.min(area.bottom-start.bottom,Math.max(area.top-start.top,y));
    art.style.translate=x+'px '+y+'px';
    desk.classList.toggle('fc-ready',grab.drop!==null);
    for(const z of zones){
      z.el.classList.toggle('fc-target',grab.drop!==null&&+z.el.dataset.target===Math.floor((option-100)/36));
      z.el.classList.toggle('fc-blocked',!!over&&target===z.el&&grab.drop===null);
    }
  };
  table.onpointermove=move;
  table.onpointerup=table.onpointercancel=e=>{
    if(!grab||e.pointerId!==grab.pointer)return;
    if(e.type==='pointerup')move(e);
    const g=grab;grab=null;
    if(!g.mode)return;
    if(e.cancelable)e.preventDefault();
    ctx.cardDragged=true;
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    const release=e.type==='pointerup'&&valid();
    if(g.mode==='page'){
      hand.style.translate='';
      if(release&&Math.abs(dx)>=38&&Math.abs(dx)>Math.abs(dy)*1.45)pageBy(dx<0?1:-1);
    }else if(g.mode==='card'){
      const rect=g.art.getBoundingClientRect();
      g.art.style.translate='';
      g.button.classList.remove('fc-lift','fc-cover');
      desk.classList.remove('fc-ready');
      g.zones.forEach(z=>z.el.classList.remove('fc-target','fc-blocked'));
      if(release&&g.drop!=null)submit(g.button,g.drop,rect);
      else if(motion)slide(g.art,rect,g.button.getBoundingClientRect(),175);
    }
  };
  return submit;
}

export function render({m,ctx,table,aid,hint,lock,wait,play,redraw}){
  const viewer=ctx.local?m.turn:ctx.side^m.x;
  const rival=ctx.training?'Бот':'Друг';
  lock=ctx.replay||lock||ctx.stale||wait||viewer!==m.turn;
  const key=m.round+'/'+m.seq;
  let ui=ctx.replay?{key,target:-1}:ctx.durak;
  const fresh=!ui||ui.key!==key;
  if(fresh){
    const handoff=ctx.local&&(!ui||ui.viewer!==viewer||ui.round!==m.round);
    ui=ctx.durak={key,round:m.round,viewer,handoff,page:0,target:-1};
  }
  const hidden=ui.handoff&&!m.finished;
  // Не вычисляем цели защиты по чужой руке — их индексы попадут в data-play.
  const legal=hidden||lock?[]:rule.legal(m);
  const attacking=m.turn===m.lead;
  const open=m.board.map(([,d],i)=>d<0?i:-1).filter(i=>i>=0);
  const isDefence=!attacking&&!lock&&!m.finished&&!hidden;
  const validTarget=i=>legal.some(a=>a>=100&&Math.floor((a-100)/36)===i);
  const targets=isDefence?open.filter(validTarget):[];
  if(isDefence&&!targets.includes(ui.target))ui.target=targets[0]??-1;
  const suitMark=m.deck.length?short(m.deck[0]):suits[m.trump];
  const status=`<div class="dk-status"><span class="dk-meter" style="--pct:${m.deck.length/24*100}%"><i class="dk-stock${m.deck.length?'':' dk-out'}" aria-hidden="true">${m.deck.length?cardBack:''}</i>Колода <b>${m.deck.length}</b></span><span class="dk-trump">Козырь <b class="${m.trump%2?'dk-red':''}">${suitMark}</b></span><span class="dk-meter" style="--pct:${m.discard.length/36*100}%">Бито <b>${m.discard.length}</b></span></div>`;
  const previous=!m.board.length&&m.previous.length>0;
  const label=p=>ctx.local?seat(p):p===viewer?'Вы':rival;
  let caption='',marked=-1;
  if(previous){
    const n=countCards(m.previous),p=m.previousTaker;
    const who=ctx.local?seat(p)+' берёт':p===viewer?'Вы взяли':rival+' взял';
    marked=p<0?m.lead:p;
    caption=p===-1?label(marked)+' · Бито · '+howMany(n):who+' '+howMany(n);
  }else if(m.board.length){
    // Учитываем передачу хода после подкидки и выбор «Взять».
    // Для подписи достаточно открытых карт, историю рук не читаем.
    const defence=m.last>=100;
    marked=m.last===TAKE||defence?1-m.lead:m.lead;
    if(m.last===TAKE)caption=label(marked)+(ctx.local||marked!==viewer?' берёт карты':' берёте карты');
    else if(ctx.replay&&m.last===PASS)caption=label(marked)+' · передача хода';
    else if(defence){
      const attack=m.board[Math.floor((m.last-100)/36)][0];
      caption=label(marked)+' · защита '+short(attack)+' → '+short((m.last-100)%36);
    }else{
      const c=m.board[m.board.length-1][0];
      caption=label(marked)+(m.board.length>1?' · подкидка ':' · атака ')+short(c);
    }
  }
  const tableCards=(previous?m.previous:m.board).map(([a,d],i)=>{
    const defending=isDefence&&d<0&&!previous;
    const selected=defending&&i===ui.target;
    const choose=defending&&targets.length>1&&targets.includes(i);
    const label=name(a)+(d>=0?', бита '+name(d):previous?', взята':', для защиты');
    const placed=m.last===(d>=0?cover(i,d):a)||m.last===PASS&&i===m.board.length-1;
    if(ctx.replay)return `<span role="img" class="dk-duo${d>=0?' dk-done':''}${placed&&m.last!==PASS?' dk-placed':''}" aria-label="${label}">${card(a)}${d>=0?card(d):''}</span>`;
    return `<button type="button" class="dk-duo${d>=0?' dk-done':''}${selected?' dk-focus':''}${placed?' dk-placed':''}" data-target="${i}" aria-label="${label}" ${choose?'aria-pressed="'+selected+'"':'disabled'}>${card(a)}${d>=0?card(d):''}</button>`;
  }).join('');
  const desk=`<div class="dk-desk${previous?' dk-previous':''}">${caption?`<span class="dk-caption t${marked}" role="status">${caption}</span>`:''}${tableCards||opening}</div>`;
  if(ctx.replay){
    table.innerHTML=status+desk+replayHand(m,ctx,viewer,attacking,label);
    if(ctx.forward&&m.last!==PASS)table.classList.add('dk-deal');
    aid.innerHTML=hint.textContent='';
    return;
  }
  const codeFor=c=>attacking?c:cover(Math.max(0,ui.target),c);
  const playable=c=>legal.includes(codeFor(c));
  const order=c=>(suit(c)===m.trump?40:0)+c;
  const cards=hidden||m.finished?[]:[...m.hands[viewer]];
  const cardsWeight=c=>order(c)+(cards.length>6&&!playable(c)?100:0);
  cards.sort((a,b)=>cardsWeight(a)-cardsWeight(b));
  const pages=Math.ceil(cards.length/6);
  const firstPageHasMove=ui.page>0&&cards.some(playable)&&!cards.slice(ui.page*6,ui.page*6+6).some(playable);
  const pager=pages>1?`<div class="dk-pages"><button type="button" data-page="-1" aria-label="Предыдущие карты">‹</button><span aria-live="polite">${ui.page+1} / ${pages}</span><button type="button" data-page="1" aria-label="Следующие карты">›</button></div>`:'';
  const face=cards.slice(ui.page*6,ui.page*6+6).map((c,i,row)=>`<button type="button" class="dk-play" data-play="${codeFor(c)}" aria-label="${name(c)}" style="${fan(i,row.length)}" ${suit(c)===m.trump?'aria-description="Козырь"':''} ${playable(c)?'': 'disabled'}>${card(c,m.trump)}</button>`).join('');
  const back=`<div class="dk-handoff">${backs}${seat(viewer)}, ваш ход</div>`;
  const role=attacking?(m.board.length?'Подкидка '+m.board.length+'/'+m.limit:'Атака · до '+m.limit):open.length>1?'Защита · '+open.length:'Защита';
  const owner=ctx.local?seat(viewer):pager?'Карты':'Ваши карты';
  const hand=`<div class="dk-row"><span class="dk-owner t${viewer}">${owner} · ${cards.length}</span>${pager}<span>${wait?(ctx.training?'Ход бота':'Ход друга'):role}</span></div><div class="dk-hand${ui.reveal||fresh&&!m.seq?' dk-reveal':''}">${face}</div>`;
  const end=m.winner===null?'У обоих закончились карты':ctx.local?'Без карт · '+seat(m.winner^m.x):m.winner===ctx.side?'Вы вышли без карт':rival+' вышел без карт';
  table.innerHTML=status+desk+(m.finished?`<div class="dk-handoff dk-end">${crown}${end}</div>`:hidden?back:hand);
  ui.reveal=false;
  if(fresh&&m.last!==PASS)table.classList.add('dk-deal');
  aid.innerHTML='';
  if(m.finished)hint.textContent='';
  else if(hidden){
    aid.innerHTML='<button data-show type="button" class="btn primary">Показать карты</button>';
    hint.textContent=m.seq?'Передайте телефон следующему игроку':'Покажите карты только себе';
  }else if(lock)hint.textContent=ctx.stale?'Восстанавливаем соединение':rival+(m.taking?' может подкинуть карты':!attacking?' отбивается':m.board.length?' решает, подкинуть ли ещё':' начинает атаку');
  else if(attacking){
    if(m.board.length){
      aid.innerHTML=legal.includes(PASS)?btn(PASS,'Передать ход'):btn(DONE,m.taking?'Завершить подкидку':'Бито');
      const options=[...new Set(legal.filter(c=>c<36).map(rank))].sort((a,b)=>a-b).map(i=>ranks[i]);
      hint.textContent=(m.taking?label(1-m.lead)+' берёт. ':'')+'Можно подкинуть '+options.join(', ');
    }else hint.textContent='Коснитесь карты или тяните её на стол';
  }else{
    aid.innerHTML=btn(TAKE,'Взять '+howMany(countCards(m.board)));
    const chosen=ui.target<0?'':short(m.board[ui.target][0]);
    hint.textContent=!targets.length?'Нечем отбиться. Заберите карты':
      open.length>1&&!canCoverAll(open,legal)?'Все карты не отбить · выбрана '+chosen:
      targets.length>1?'Побейте '+chosen+' или смените цель':'Побейте '+chosen+' или возьмите карты';
  }
  if(firstPageHasMove)hint.textContent='Подходящие карты на первой странице';
  function pageBy(delta){
    ctx.durakTap=null;
    ctx.cardPage=delta;
    ui.page=(ui.page+delta+pages)%pages;
    redraw();
  }
  const submit=cardControls({ctx,m,table,viewer,legal,play,pageBy:pages>1?pageBy:null,defend:isDefence});
  function click(e){
    const el=e.target.closest('button');
    if(!el||el.disabled||ctx.closed||key!==m.round+'/'+m.seq||m.finished)return;
    const data=el.dataset;
    if(data.page&&pages>1){pageBy(Number(data.page));return}
    if(lock||ctx.stale)return;
    if(e.isTrusted&&e.detail&&(data.play!==undefined||data.show!==undefined)){
      const last=ctx.durakTap;
      if(last&&e.timeStamp-last.at<280&&Math.hypot(e.clientX-last.x,e.clientY-last.y)<16)return;
      ctx.durakTap={x:e.clientX,y:e.clientY,at:e.timeStamp};
    }
    if(data.show!==undefined&&hidden&&!(e.detail>1)){ui.handoff=false;ui.reveal=true;redraw();return}
    if(hidden)return;
    if(e.detail&&ctx.cardDragged&&table.contains(el))return;
    if(data.target!==undefined&&targets.includes(Number(data.target))){ctx.durakTap=null;ui.target=Number(data.target);ui.page=0;redraw();return}
    if(data.play!==undefined&&legal.includes(Number(data.play)))submit(el,Number(data.play));
  }
  table.onclick=aid.onclick=click;
}
