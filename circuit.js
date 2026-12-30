import {games,ids} from './board.js';
import {cover,colors} from './art.js';
import {gameTicket} from './room.js';
import {favorites,recent,saved} from './personal.js';

const $=id=>document.getElementById(id);
const icon=name=>`<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const listIcon=`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z"/></svg>`;
const normalized=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]/g,'');
const validSeed=seed=>Number.isSafeInteger(seed)&&seed>=10&&seed<=99;
const gameSeed=()=>10+crypto.getRandomValues(new Uint8Array(1))[0]%90;

export function nextButton(ctx){
  if(ctx.paper||ctx.detached||!(ctx.local||ctx.training||ctx.link&&ctx.canChange)||ctx.match.votes.some(Boolean))return '';
  return `<button type="button" class="link next-game" id="next-game">${listIcon}${ctx.link?'Предложить другую игру':'Выбрать другую игру'}</button>`;
}

// Оба телефона продолжают работать через тот же канал. Окончательное
// подтверждение делает автор предложения, чтобы учесть встречную отмену.
export function gameChanges(ctx,{dialog,send,notify,current,change}){
  let pending=null,serial=0;
  const active=()=>current()===ctx&&!ctx.closed&&ctx.match.finished&&!ctx.detached&&!ctx.paper&&!ctx.match.votes.some(Boolean);
  const oldRound=()=>ctx.match.round;
  const remote=()=>ctx.link&&ctx.canChange;
  const modal=$('modal');
  function emit(action,item){
    return send(ctx,{type:'next',round:oldRound(),action,id:item.id,nonce:item.nonce,seed:item.seed});
  }
  function finish(note){
    pending=null;
    if(modal.open&&$('next-panel'))modal.close();
    if(note)notify(note);
  }
  function cancel(){
    if(!pending||pending.phase==='accepting')return;
    const item=pending;
    finish();
    if(remote())emit(item.phase==='received'?'decline':'cancel',item);
  }
  function pendingCard(item){
    const inbound=item.phase==='received',waiting=item.phase==='accepting';
    dialog(inbound?'Сыграем ещё?':waiting?'Начинаем игру':'Предложение отправлено',`
      <div id="next-panel" class="pick-next">
        ${gameTicket(item.id,inbound?'Друг предлагает':'Следующая игра')}
        <p>${inbound?games[item.id][3]:waiting?'Ждём подтверждения…':'Подождите, пока друг примет приглашение.'}</p>
        <small>Новый счёт с нуля. Комната и сообщения сохранятся.</small>
        ${inbound?`<button class="btn primary" id="next-accept">${icon('play')}Сыграть</button>
          <button class="btn" id="next-decline">Отклонить</button>`:
          waiting?'<div class="spinner" role="status" aria-label="Подтверждение"></div>':'<button id="next-cancel" class="btn">Отменить предложение</button>'}
      </div>`);
    if(inbound){
      $('next-accept').onclick=()=>{
        if(pending!==item||!active())return;
        if(ctx.stale){notify('Ждём восстановления связи');return}
        item.phase='accepting';
        if(emit('accept',item)&&pending===item)pendingCard(item);
      };
      $('next-decline').onclick=cancel;
    }else if(!waiting)$('next-cancel').onclick=cancel;
  }
  function start(item){
    if(!active()||pending!==item)return;
    pending=null;change(ctx,item.id,item.seed);
  }
  function propose(id){
    if(!active()||!ids.includes(id)||id===ctx.match.id||pending)return;
    if(ctx.local||ctx.training){
      if(id==='hockey')return;
      if(ctx.local&&saved(id)){
        dialog('Есть сохранение',`<div id="next-panel" class="pick-next">
          ${gameTicket(id,'На одном экране')}
          <p>Первый ход в новой партии заменит сохранение. Его можно продолжить из каталога.</p>
          <button class="btn" id="next-back">Назад к списку</button>
          <button class="btn primary" id="next-reset">Начать заново</button>
        </div>`);
        $('next-back').onclick=choose;
        $('next-reset').onclick=()=>{if(active())change(ctx,id,gameSeed())};
      }else change(ctx,id,gameSeed());
      return;
    }
    if(!remote()||ctx.stale){notify('Дождитесь восстановления связи');return}
    const item=pending={id,phase:'sent',nonce:++serial*2+ctx.side,seed:gameSeed()};
    if(emit('offer',item)&&pending===item)pendingCard(item);
  }
  function choose(){
    if(!active()){notify('Партия уже изменилась');return}
    if(pending){pendingCard(pending);return}
    const pin=favorites().reverse();
    const order=Array.from(new Set([...pin,...recent(),...ids])).filter(id=>id!==ctx.match.id&&(id!=='hockey'||remote()));
    const hint=ctx.training?'Уровень бота и очерёдность сохранятся':ctx.local?'Продолжайте на одном экране':'Друг увидит предложение в этой комнате';
    dialog('Следующая игра',`<div class="pick-next" id="next-panel">
      <small>${hint}</small>
      <input type="search" id="next-find" aria-label="Поиск другой игры" placeholder="Найти игру" maxlength="64" autocomplete="off">
      <div class="next-list">${order.map(id=>`<button class="next-choice" data-next-id="${id}">
        <span class="ticket-art" style="--tile:${colors[id]}">${cover(id)}</span>
        <span><b>${games[id][0]}</b><small>${games[id][2]}</small></span>
        ${icon(pin.includes(id)?'heart':'next')}</button>`).join('')}</div>
      <p id="next-none" hidden>Попробуйте другое название</p></div>`);
    const list=$('next-panel').querySelector('.next-list');
    $('next-find').oninput=e=>{
      const q=normalized(e.target.value);
      let count=0;
      for(const row of list.children){
        row.hidden=!normalized(games[row.dataset.nextId][0]).includes(q);
        if(!row.hidden)count++;
      }
      $('next-none').hidden=count>0;
    };
    list.onclick=e=>{
      const btn=e.target.closest('[data-next-id]');
      if(btn&&!btn.hidden)propose(btn.dataset.nextId);
    };
  }
  function receive(m){
    if(!remote()||!Number.isSafeInteger(m.nonce)||m.nonce<=0||!ids.includes(m.id)||m.id===ctx.match.id||
      !validSeed(m.seed)||m.round!==oldRound())return;
    if(m.action==='offer'){
      if(m.nonce%2===ctx.side)return;
      if(!active()||ctx.stale||ctx.review||modal.open&&(!$('next-panel')&&!modal.querySelector('.round-report'))){
        emit('decline',m);return;
      }
      if(pending){
        // Встречные предложения: на обоих устройствах остаётся выбор хозяина.
        if(ctx.host||pending.phase!=='sent'){emit('decline',m);return}
        emit('cancel',pending);
      }
      if(!active())return;
      pending={phase:'received',nonce:m.nonce,id:m.id,seed:m.seed};
      pendingCard(pending);return;
    }
    const p=pending;
    if(!p||p.id!==m.id||p.seed!==m.seed||p.nonce!==m.nonce)return;
    if(m.action==='cancel'&&p.phase!=='sent'){finish('Друг отменил предложение');return}
    if(m.action==='decline'&&p.phase==='sent'){finish('Друг отклонил предложение');return}
    if(m.action==='accept'&&p.phase==='sent'&&active()){
      if(emit('commit',p))start(p);
    }else if(m.action==='commit'&&p.phase==='accepting')start(p);
  }
  return {
    choose,receive,
    get busy(){return !!pending},
    closed(){if(!modal.open&&active())cancel()},
    reset(){finish()}
  };
}
