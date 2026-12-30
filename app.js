import * as device from './personal.js';
import {catalog,showDetails,setupCatalog} from './lounge.js';
import {bindSettings} from './settings.js';
import {Nearby, Online, readTicket, roomFormat, LOCAL_FAIL, CLOUD_FAIL} from './links.js';
import {renderCode, scanPhoto, scanCamera} from './scan.js';
import {Match,ids,games,course} from './board.js';
import {cover,colors} from './art.js';
import {badge,paintTable} from './table.js';
import {initPaper} from './paper.js';
import {statNames} from './library.js';
import {observe,decide,rewindable,rewind} from './trainer.js';
import {timeline,reportCard} from './recap.js';
import {guide,ruleButton} from './guide.js';
import {celebrate} from './victory.js';
import {revised} from './paper.js';

import {scenery} from './skyline.js';
import {guestEntry,gameTicket,countdown} from './room.js';
import {nextButton,gameChanges} from './circuit.js';
import {journal,flagJournal,rewardLink} from './journal.js';
import {school,lessonButton} from './study.js';
import {attachBookmark} from './cinema.js';
const $ = id=>document.getElementById(id);
const icon = name=>`<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const delayText = $('delay');
const modal=$('modal');
let mode='near', current=null, stopCamera=null, noteTimer, unread=0;
let chosen='run',catalogScroll=0;
function selectTitle(id){
  chosen=id;
  $('offline-options').hidden=$('train').hidden=$('single').hidden=$('paper').hidden=id==='hockey';
  $('poster').innerHTML=scenery(id)+cover(id);
  $('poster').style.setProperty('--tile',colors[id]);
  $('game-title').textContent=games[id][0];
  $('subtitle').textContent=games[id][3];
  $('rules').innerHTML=ruleButton(id);
  showDetails(id);
}
function lobby(id){
  catalogScroll=window.scrollY;
  selectTitle(id);
  if(id==='hockey')choose('net');
  screen('home');
}
function resume(id){
  const m=device.restore(id);
  if(!m){
    showDialog('Не удалось продолжить',`<p>Сохранение не подходит к текущей версии игры. Можно начать новую партию или удалить сохранение в настройках.</p>`);
    return;
  }
  if(!$('library').hidden)catalogScroll=window.scrollY;
  selectTitle(id);
  begin('single',true,'',m);
}
setupCatalog({lobby,resume,notify,chosen:()=>chosen});
$('fast').onclick=()=>{catalogScroll=window.scrollY;choose('net');begin('net',false)};
$('all').onclick=()=>{catalog();screen('library');window.scrollTo(0,catalogScroll)};
$('rules').onclick=()=>rules(chosen);
$('match-help').onclick=()=>rules(chosen);
function rules(id){
  current?.school?.pause();
  showDialog(games[id][0],guide(id,games[id],cover(id),colors[id],!!current?.playing));
  if(current?.school)$('rule-back').textContent=id==='hockey'?'К броскам':'К разбору';
  if(!current){
    $('dialogbody').querySelector('.objective').insertAdjacentHTML('afterend',lessonButton(id));
    $('learn').onclick=()=>{
      if(current)return;
      const ctx=current={kind:'study',playing:true,match:new Match(id,42),messages:[]};
      screen('game');
      ctx.school=school(ctx,()=>home());
    };
  }
  $('rule-back').onclick=()=>modal.close();
  if($('modes'))$('modes').onclick=help;
}
const tips = {
  near:'Подключитесь к одной сети Wi-Fi или к точке доступа одного из телефонов.',
  paper:'Без сети. Передавайте каждый ход QR-кодом или вводите цифры вручную.',
  net:'Пригласите друга по ссылке. Для игры через интернет используем тестовый сервер ConnectMQ.'
};
function choose(value) {
  mode=value;
  $('near').setAttribute('aria-pressed',mode==='near');
  $('paper').setAttribute('aria-pressed',mode==='paper');
  $('net').setAttribute('aria-pressed',mode==='net');
  $('join-icon').setAttribute('href',mode==='net'?'#i-enter':'#i-qr');
  $('intro').textContent=tips[mode];
}
$('near').onclick=()=>choose('near');
$('paper').onclick=()=>choose('paper');
$('net').onclick=()=>choose('net');
function robot(pro){
  return `<svg aria-hidden="true" viewBox="0 0 72 66" class="robot">
   <g stroke="#142451" stroke-width="3">
     <path d="M36 19V9"/><circle cx="36" cy="7" r="4.3" fill="#ffda5b"/>
     <rect x="2" y="28" width="68" height="17" rx="6" fill="${pro?'#ff785f':'#42dabc'}"/>
     <rect x="9" y="15" width="54" height="42" rx="16" fill="${pro?'#ff967c':'#80efda'}"/>
     <path d="M17 25q3-5 10-5h6" stroke="white" opacity=".8"/>
     <rect x="16" y="28" width="40" height="20" rx="10" fill="#182853"/>
     ${pro?'<path stroke="#ffda5b" d="m22 34 9 4-6 3m25-7-9 4 6 3"/>':'<path stroke="#87ffe4" d="M24 39q3-7 6 0m12 0q3-7 6 0"/>'}
   </g></svg>`;
}
$('train').onclick=()=>{
  if(chosen==='hockey')return;
  showDialog('Тренировка',`<div class="training">
    <p>Партия с ботом без интернета. Статистика тренировок ведётся отдельно.</p>
    <div class="train-starter" role="group" aria-label="Кто начинает">
      <b>Первый ход</b>
      <button id="human-first" aria-pressed="true">Вы</button>
      <button id="bot-first" aria-pressed="false">Бот</button>
    </div>
    <button class="level" id="easy">${robot(false)}<span><b>Лёгкий</b><small>Разобраться в правилах</small></span><i>›</i></button>
    <button class="level" id="hard">${robot(true)}<span><b>Сильный</b><small>Проверить свою тактику</small></span><i>›</i></button>
    ${rewindable.has(chosen)?'<p class="undo-tip">Стрелка рядом с правилами вернёт позицию до вашего последнего хода.</p>':''}
  </div>`);
  let first=true;
  for(const name of ['human-first','bot-first'])$(name).onclick=()=>{
    first=name==='human-first';
    $('human-first').setAttribute('aria-pressed',first);
    $('bot-first').setAttribute('aria-pressed',!first);
  };
  for(const level of ['easy','hard'])$(level).onclick=()=>begin(level,first);
};
$('single').onclick=()=>{
  if(!device.saved(chosen)){begin('single',true);return}
  showDialog('Начать заново?',`
    <p>Первый ход заменит сохранённую партию «${games[chosen][0]}» на этом устройстве.</p>
    <button class="btn primary" id="keep-playing">Продолжить партию</button>
    <button class="btn" id="fresh-start">Начать заново</button>`);
  $('keep-playing').onclick=()=>resume(chosen);
  $('fresh-start').onclick=()=>begin('single',true);
};
$('host').onclick=()=>begin(mode,true);
$('join').onclick=()=>begin(mode,false);
$('cancel').onclick=()=>{
  if(current?.fromCatalog){
    clear();catalog();screen('library');window.scrollTo(0,catalogScroll);
  }else home();
};
$('close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{
  if(e.target!==modal) return;
  const r=modal.getBoundingClientRect();
  if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) modal.close();
});
function showDialog(title, html) {
  if(current?.match.finished&&!current.paper)current.stopAward?.();
  $('modal-title').textContent=title;
  $('dialogbody').innerHTML=html;
  if (!modal.open) modal.showModal();
  $('modal-title').focus({preventScroll:true});
  modal.scrollTop=0;
}
function notify(text) {
  clearTimeout(noteTimer);
  $('notice').textContent=text;
  $('notice').hidden=false;
  noteTimer=setTimeout(()=>$('notice').hidden=true,3200);
}
function help(){
  const group=(id,sign,title,label,body)=>{
    const selected=!$('home').hidden&&mode===id;
    return `<details class="mode-note" data-note="${id}" ${selected?'open':''}>
      <summary><i>${icon(sign)}</i><span><b>${title}</b><small>${label}</small></span>${icon('next')}</summary>
      <div>${body}</div></details>`;
  };
  showDialog('Как играть',`<div class="mode-guide">
    ${group('net','earth','Онлайн','Два телефона с интернетом',`
      <ol><li>Первый игрок выбирает игру, нажимает «Онлайн» и «Создать игру».</li>
      <li>Второй открывает ссылку и нажимает «Войти». В приложении можно нажать «По коду», вставить приглашение или считать QR-код с камеры или снимка.</li></ol>
      <p>Ссылка содержит ключ партии. Передавайте её только другу. Ходы и сообщения шифруются на устройстве и идут через тестовый сервер ConnectMQ.</p>`)}
    ${group('near','wifi','Рядом','Одна сеть Wi-Fi на двоих',`
      <ol><li>На обоих телефонах выберите одну игру и режим «Рядом».</li>
      <li>На первом нажмите «Создать игру». На втором нажмите «Присоединиться» и считайте код первого.</li>
      <li>Первым телефоном считайте ответный QR-код. Дальше ходы передаются напрямую.</li></ol>
      <p>В режиме модема связь между телефонами может не установиться. Попробуйте «По QR».</p>`)}
    ${group('paper','qr','По QR','Два телефона без общей сети',`
      <ol><li>На обоих телефонах откройте одну игру и выберите «По QR».</li>
      <li>Первый игрок создаёт игру и делает ход. Второй нажимает «Присоединиться» и сканирует код хода или вводит цифры.</li>
      <li>По очереди передавайте каждый ход кнопкой «Принять ход». Для реванша нажмите «Сыграть ещё» на обоих телефонах.</li></ol>`)}
    ${group('single','phone','На одном экране','Передавайте телефон по очереди',`
      <p>Ходите по очереди на одном устройстве. Стрелка рядом с правилами позволяет отменить ход. Если включено сохранение партий, продолжить игру можно из каталога.</p>`)}
    ${group('training','cup','Тренировка','Один игрок против бота',`
      <p>Выберите, кто ходит первым, и уровень сложности. Если доступна стрелка отмены, она вернёт позицию до вашего последнего хода. Тренировка работает без сети и не затрагивает сохранённую игру с другом.</p>`)}
    <p class="hint">В «Аэрохоккее» оба игрока управляют битами одновременно. Нужны два устройства и режим «Онлайн» или «Рядом».</p>
    <button class="btn" id="howinstall">${icon('add')}Установка на iPhone</button>
    </div>`);
  $('howinstall').onclick=installation;
}
function installation() {
  showDialog('Игра без интернета',`
    <p>Откройте сайт в Safari. В меню «Поделиться» выберите «На экран „Домой“» и, если появится переключатель, включите «Открыть как веб-приложение».</p>
    <p>Запустите игру с иконки при доступном интернете. Дождитесь отметки «Готово к игре офлайн» внизу меню. Повторите на втором телефоне.</p>
    <p>Без интернета доступны тренировки с ботом, игра на одном экране, обмен ходами по QR и подключение по локальной сети. Если устройство очистит данные сайта, снова откройте игру с интернетом.</p>
    <button class="btn primary" id="done">Понятно</button>`);
  $('done').onclick=()=>modal.close();
}
$('install').onclick=installation;
$('help').onclick=()=>!$('home').hidden||!$('game').hidden?rules(chosen):help();
const RELEASE='3.1.0';
$('journal').onclick=()=>journal(showDialog,null,null,openFilm);
function openFilm(record){
  if(current)return;
  const {match,side,kind,key}=record;
  catalogScroll=window.scrollY;
  selectTitle(match.id);
  const ctx=current={
    match,side,kind,archive:key,local:kind==='single',training:kind==='easy'||kind==='hard',
    hard:kind==='hard',messages:[],checkpoints:[],host:side===0,brain:{}
  };
  play(ctx);
  const tape=ctx.tape=timeline(match);
  openReplay(ctx,tape,[$('redname').textContent,$('mintname').textContent]);
}
function closeFilm(ctx){
  if(current!==ctx||!ctx.archive)return;
  clear();catalog();screen('library');window.scrollTo(0,catalogScroll);
  if(!updatePending)journal(showDialog,null,null,openFilm,ctx.archive);
}
bindSettings({showDialog,resume,version:RELEASE,changed(){catalog();showDetails(chosen);flagJournal()}});
let updatePending='',reloading=false,retryInvite=null;
function restartIfReady(){
  if(!updatePending||reloading||document.hidden)return;
  // Пока гость ещё не нажал «Войти», можно обновиться без потери приглашения.
  const invite=current?.invite||retryInvite?.code;
  const game=current?.inviteGame||retryInvite?.id;
  const waiting=current?.kind==='net'&&!current.host&&!current.playing&&!current.joining&&
    roomFormat.test(invite)&&$('room-input')?.value===invite;
  if(current&&!waiting)return;
  try{
    const key='vd-restart-'+location.pathname;
    if(sessionStorage.getItem(key)===updatePending){
      notify('Не удалось запустить обновление. Попробуем позже.');
      return;
    }
    sessionStorage.setItem(key,updatePending);
  }catch{}
  if(roomFormat.test(invite)){
    const url=new URL(location.href);
    url.hash='room='+invite+(ids.includes(game)?'&game='+game:'');
    history.replaceState(null,'',url);
  }
  reloading=true;
  location.reload();
}
async function saveOffline() {
  const missing='Для офлайн-игры откройте сайт по HTTPS';
  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    $('cache-text').textContent=missing;
    return;
  }
  function status(ok) {
    $('cache-icon').toggleAttribute('hidden',!ok);
    $('cache-text').textContent=ok?'Готово к игре офлайн':'Не удалось сохранить игру офлайн';
  }
  const sw=navigator.serviceWorker;
  let timer,reg,busy=false;
  function checkVersion(){
    const worker=sw.controller;
    if(!worker)return;
    worker.postMessage('release?');
    const channel=new MessageChannel();
    channel.port1.onmessage=e=>{clearTimeout(timer);status(e.data===true);channel.port1.close()};
    worker.postMessage('ready?',[channel.port2]);
  }
  sw.addEventListener('controllerchange',checkVersion);
  sw.addEventListener('message',e=>{
      if(e.source!==sw.controller||e.data?.type!=='release')return;
      if(e.data.version===RELEASE){
        try{sessionStorage.removeItem('vd-restart-'+location.pathname)}catch{}
        return;
      }
      if(updatePending===e.data.version)return;
      updatePending=e.data.version;
      if(current&&!current.playing)notify('Новая версия готова. Обновим при выходе в меню.');
      if(current?.playing&&$('exit-update'))$('exit-update').hidden=false;
      restartIfReady();
    });
  async function refresh(){
    if(busy||document.hidden)return;
    restartIfReady();
    if(reloading)return;
    checkVersion();
    busy=true;
    if(!sw.controller){clearTimeout(timer);timer=setTimeout(()=>status(false),18000)}
    try{
      if(!reg||(!reg.active&&!reg.installing))reg=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'});
      else if(navigator.onLine&&!reg.installing)await reg.update();
      reg.installing?.addEventListener('statechange',e=>{
        if(e.target.state==='redundant'&&!sw.controller){reg=null;status(false)}
      });
      if(reg.active&&!sw.controller)sw.ready.then(checkVersion);
    }catch{if(!sw.controller){reg=null;status(false)}}finally{busy=false}
  }
  window.addEventListener('online',refresh);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
  setInterval(refresh,120000);
  await refresh();
}

const viewport=document.querySelector('meta[name=viewport]');
const normalViewport=viewport.content;
let lockEvents=null;
function lockField(playing) {
  if(playing===!!lockEvents)return;
  document.documentElement.classList.toggle('in-match',playing);
  if(!playing){
    lockEvents.abort();
    lockEvents=null;
    viewport.content=normalViewport;
    return;
  }
  viewport.content=normalViewport+', minimum-scale=1, maximum-scale=1, user-scalable=no';
  lockEvents=new AbortController();
  const options={passive:false,capture:true,signal:lockEvents.signal};
  const stop=e=>{if(e.cancelable)e.preventDefault()};
  // В окнах правил и сообщений один палец прокручивает только содержимое окна.
  const inside=e=>modal.open&&modal.contains(e.target);
  const slider=e=>e.target.matches?.('input[type="range"]');
  for(const name of ['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(name,stop,options);
  document.addEventListener('touchstart',e=>{if(e.touches.length>1)stop(e)},options);
  document.addEventListener('touchmove',e=>{if(e.touches.length>1||(!inside(e)&&!slider(e)))stop(e)},options);
  document.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||!inside(e))stop(e)},options);
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&['+','=','-','0'].includes(e.key))stop(e);
    if(!modal.open&&!slider(e)&&['Home','End','PageUp','PageDown','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))stop(e);
  },options);
}
function screen(view) {
  for (const section of document.querySelectorAll('.view')) section.hidden=section.id!==view;
  $('install').hidden=!['home','library'].includes(view);
  $('fast').hidden=view!=='library';
  $('journal').hidden=view!=='library';
  if(view==='library')flagJournal();
  document.body.dataset.view=view;
  lockField(view==='game');
  document.title=(view==='library'?'Игры для двоих':games[chosen][0])+' · Вдвоём';
  $('notice').hidden=true;
  if (modal.open) modal.close();
  window.scrollTo(0,0);
  restartIfReady();
}
if(!CSS.supports('width','1cqh')&&window.ResizeObserver){
  new ResizeObserver(([entry])=>{
    const h=entry.contentRect.height;
    $('arena').style.setProperty('--limit',Math.max(0,h-8)+'px');
    $('arena').style.setProperty('--box-limit',Math.max(0,h*.82)+'px');
  }).observe($('arena'));
}
function stopScan() {
  stopCamera?.();
  stopCamera=null;
}
function step(title, hint, html='') {
  stopScan();
  screen('setup');
  $('step').innerHTML='<h2></h2><p></p>'+html;
  $('step').querySelector('h2').textContent=title;
  $('step').querySelector('p').textContent=hint;
}
function loading(title, hint) { step(title,hint,'<div class="spinner" role="status" aria-label="Подключение"></div>'); }
function clear() {
  const ctx=current;
  current=null;
  retryInvite=null;
  stopScan();
  if(ctx) {
    ctx.school?.close();
    ctx.switcher?.reset();
    ctx.cancelCountdown?.();
    ctx.stopAward?.();
    stopReplay(ctx);
    ctx.closed=true;
    ctx.hockeyStop?.();
    clearTimeout(ctx.flipTimer);
    clearTimeout(ctx.botTimer);
    clearInterval(ctx.tick);
    clearTimeout(ctx.deadline);
    clearTimeout(ctx.deliveryTimer);
    ctx.link?.close();
    ctx.paper?.close();
    ctx.messages.length=0;
  }
  $('step').replaceChildren();
  $('dialogbody').replaceChildren();
  $('badge').hidden=true;
  unread=0;
}
function home(nextMode=mode) {
  clear();
  showDetails(chosen);
  choose(nextMode);
  screen('home');
}
function fail(ctx, why) {
  if (ctx!==current||ctx.detached) return;
  // После финала итог и повтор уже полностью доступны на этом устройстве.
  if(ctx.link&&ctx.playing&&ctx.match.finished){
    ctx.switcher?.reset();
    ctx.detached=true;
    ctx.ready=ctx.stale=false;
    clearInterval(ctx.tick);
    clearTimeout(ctx.deadline);
    clearTimeout(ctx.deliveryTimer);
    ctx.queue.length=0;
    ctx.hockeyStop?.();
    ctx.link.close();
    ctx.link=null;
    if(modal.open&&($('messages')||$('diagnosis')||$('quit')))modal.close();
    $('meter').hidden=$('talk').hidden=$('badge').hidden=true;
    $('single-label').hidden=false;
    $('single-label').textContent=why==='Друг вышел из игры.'?'Друг вышел':'Связь завершена';
    notify($('single-label').textContent+' · Итоги доступны');
    paint(ctx);
    return;
  }
  const wasConnected=ctx.playing;
  const near=ctx.kind==='near';
  clear();
  if(!wasConnected&&ctx.kind==='net'&&!ctx.host)retryInvite={code:ctx.invite,id:ctx.inviteGame};
  step(wasConnected?'Партия завершена':'Нет соединения',why,`
    <button id="retry" class="btn primary">${icon('again')}${ctx.host?'Создать заново':'Повторить вход'}</button>
    ${near?'<button id="try-paper" class="btn">По QR без сети</button><button id="switch-mode" class="btn">Играть онлайн</button>':''}
    <button id="instead" class="link">Играть на одном экране</button>`);
  $('instead').hidden=chosen==='hockey';
  if(near)$('try-paper').hidden=chosen==='hockey';
  $('retry').onclick=()=>begin(ctx.kind,ctx.host,ctx.invite,null,[],ctx.inviteGame);
  if (near) $('switch-mode').onclick=()=>home('net');
  if (near) $('try-paper').onclick=()=>home('paper');
  $('instead').onclick=()=>begin('single',true);
}
function deadline(ctx,ms,message) {
  clearTimeout(ctx.deadline);
  ctx.deadline=setTimeout(()=>fail(ctx,message),ms);
}
function begin(kind,host,invite='',restored=null,checkpoints=[],inviteGame='') {
  clear();
  const ctx=current={kind,host,invite,side:host?0:1,local:kind==='single',match:restored||new Match(chosen,10+crypto.getRandomValues(new Uint8Array(1))[0]%90),
    fromCatalog:kind==='net'&&!host&&!$('library').hidden,inviteGame,
    training:kind==='easy'||kind==='hard',hard:kind==='hard',checkpoints,brain:{},
    messages:[],playing:false,queue:[],outOrder:0,inOrder:0};
  if (ctx.local||ctx.training) { play(ctx); return; }
  if (kind==='paper') {
    ctx.paper=initPaper(ctx,showDialog,paint);
    play(ctx);
    if(!host) ctx.paper.read();
    return;
  }
  if (!isSecureContext || (kind==='near' && !window.RTCPeerConnection) || (kind==='net' && !crypto.subtle)) {
    fail(ctx,'Откройте игру по HTTPS в актуальной версии Safari или Chrome. Для режима «Рядом» нужна поддержка WebRTC.');
    return;
  }
  if(kind==='near') {
    if (host) createOffer(ctx);
    else scanner(ctx);
  } else if(host) startOnline(ctx);
  else enterRoom(ctx,invite);
}
function callbacks(ctx) {
  return {
    room: id=>{if(ctx===current) shareRoom(ctx,id);},
    open: ()=>{if(ctx===current) connected(ctx);},
    restoring: ()=>{
      if(ctx!==current || ctx.detached || !ctx.playing) return;
      ctx.stale=true;
      $('meter').classList.add('bad');
      delayText.textContent='Восстанавливаем…';
      paint(ctx);
    },
    restored: ()=>{
      if(ctx!==current) return;
      ctx.sent.clear();
      ping(ctx);
      if(ctx.queue.length) transmit(ctx,ctx.queue[0]);
    },
    data: data=>{if(ctx===current) receive(ctx,data);},
    fail: reason=>fail(ctx,reason)
  };
}
async function copy(text,node) {
  try {
    await navigator.clipboard.writeText(text);
    notify('Скопировано');
  } catch {
    if (node?.select) { if($('manual')) $('manual').open=true; node.focus(); node.select(); }
    else if(node) {
      const range=document.createRange(); range.selectNodeContents(node);
      const selection=getSelection(); selection.removeAllRanges();selection.addRange(range);
    }
    notify('Выделите и скопируйте код вручную');
  }
}

async function createOffer(ctx) {
  loading('Готовим QR-код','Проверяем доступные локальные адреса…');
  try {
    ctx.link=new Nearby(true,callbacks(ctx));
    ctx.offer=await ctx.link.offer();
    if (ctx===current) ticket(ctx,ctx.offer);
  } catch (e) { fail(ctx,e.name==='Error'?e.message:LOCAL_FAIL); }
}
function ticket(ctx,value) {
  const host=ctx.host;
  step(host?'Покажите код другу':'Покажите ответный код',
    host?'На втором телефоне выберите «Рядом» и нажмите «Присоединиться». Отсканируйте этот код.':
    'На первом телефоне нажмите «Сканировать ответ» и наведите камеру на этот код.',`
      <div class="box"><canvas id="code" aria-label="QR-код подключения" role="img"></canvas></div>
      ${host?'<button class="btn primary" id="answer">'+icon('qr')+'Сканировать ответ</button>':'<div class="waiting"><i class="dot"></i>Ждём первый телефон…</div>'}
      <details id="manual"><summary>Показать текст кода</summary>
        <textarea id="ticket" rows="2" readonly spellcheck="false" aria-label="Текст кода"></textarea>
        <button id="copy" class="link">${icon('copy')}Копировать код</button>
      </details>`);
  $('ticket').value=value;
  $('copy').onclick=()=>copy(value,$('ticket'));
  if (!renderCode($('code'),value)) {
    $('code').parentElement.textContent='Длинный код. Скопируйте текст и передайте его другу.';
    $('manual').open=true;
  }
  if(host) $('answer').onclick=()=>scanner(ctx);
  else deadline(ctx,85000,'Не получили ответ от первого телефона. Повторите обмен QR-кодами. '+LOCAL_FAIL);
}
function scanner(ctx) {
  const host=ctx.host;
  step(host?'Сканируйте ответ':'Сканируйте код друга',
    host?'Наведите камеру на ответный QR-код второго телефона.':'Попросите друга создать игру в режиме «Рядом». Поместите его QR-код в рамку.',`
    <div class="scanner" id="video-wrap">
      <video id="video" muted autoplay playsinline></video><span id="opening" class="spinner"></span>
    </div>
    <div id="scanstatus" class="hint" role="status">Запрашиваем камеру…</div>
    <div class="row"><button id="photo" class="link">Выбрать снимок</button>
    ${host?'<button id="prev" class="link">Мой QR-код</button>':''}</div>
    <input type="file" id="file" accept="image/*" hidden>
    <details id="paste"><summary>Вставить текст кода</summary>
      <textarea id="token" aria-label="Код подключения" rows="3" maxlength="22500" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea>
      <button id="apply" class="btn primary">Применить код</button>
    </details>`);
  const el=$('scanstatus');
  const valid=()=>ctx===current && el.isConnected;
  let busy=false;
  function showError(text) {
    if(valid()) { el.textContent=text; el.classList.add('errorline'); }
  }
  async function accept(value) {
    if (!valid() || busy) return true;
    busy=true;
    let item;
    try { item=await readTicket(value,host,ctx.link?.id); }
    catch (e) { busy=false; showError(e.message); return false; }
    if (!valid()) return true;
    loading('Соединяем телефоны','Держите игру открытой на обоих устройствах.');
    try {
      if(!host) ctx.link=new Nearby(false,callbacks(ctx));
      deadline(ctx,25000,LOCAL_FAIL);
      const answer=await ctx.link.accept(item);
      if(!host && ctx===current && !ctx.ready) ticket(ctx,answer);
    } catch (e) { fail(ctx,e.name==='Error'?e.message:LOCAL_FAIL); }
    return true;
  }
  if(host) $('prev').onclick=()=>ticket(ctx,ctx.offer);
  $('apply').onclick=()=>accept($('token').value);
  $('photo').onclick=()=>$('file').click();
  $('file').onchange=async e=>{
    const file=e.target.files[0]; e.target.value='';
    if(!file) return;
    try {
      const text=await scanPhoto(file);
      if (text) await accept(text);
      else showError('Не вижу QR-код. Попробуйте снять его крупнее.');
    } catch { showError('Не удалось открыть снимок. Попробуйте другой.'); }
  };
  stopCamera=scanCamera($('video'),accept,msg=>{
    if(!valid()) return;
    $('opening').hidden=true;
    $('video-wrap').hidden=!!msg;
    if(msg) showError(msg);
    else el.textContent='Снимки остаются на устройстве';
  });
}

function enterRoom(ctx,invite){
  guestEntry(invite,ctx.inviteGame,{
    step,
    track:fn=>{stopCamera=fn},
    join:(code,id)=>{
      if(ctx!==current)return;
      ctx.joining=true;
      ctx.invite=code;
      ctx.inviteGame=id;
      if(id)selectTitle(id);
      startOnline(ctx,code);
    }
  });
}
function shareRoom(ctx,id) {
  const invitation = new URL('./',location.href);
  invitation.hash='room='+id+'&game='+ctx.match.id;
  step('Пригласите друга','Отправьте ссылку одному человеку. Другу достаточно открыть её и нажать «Войти».',`
    ${gameTicket(ctx.match.id,'Онлайн')}
    <div class="box invite"><canvas id="code" aria-label="QR-код онлайн-приглашения" role="img"></canvas></div>
    <button class="btn primary" id="send-invite">${icon('share')}${navigator.share?'Поделиться ссылкой':'Скопировать ссылку'}</button>
    <button class="btn" id="copy-room">${icon('copy')}Скопировать код</button>
    <p class="waiting"><i class="dot"></i>Ждём друга <span id="invite-left" aria-label="До окончания приглашения"></span></p>
    <details id="manual"><summary>Показать приглашение</summary>
      <textarea id="room-code" rows="3" readonly spellcheck="false" aria-label="Ссылка на игру"></textarea>
    </details>
    <p class="hint">Оставьте этот экран открытым. Приглашение действует 10 минут или до входа друга.</p>`);
  ctx.cancelCountdown=countdown($('invite-left'),Date.now()+600000);
  $('room-code').value=invitation.href;
  if(!renderCode($('code'),invitation.href)) $('code').parentElement.hidden=true;
  $('send-invite').onclick=async()=>{
    try {
      if (!navigator.share) return copy(invitation.href,$('room-code'));
      await navigator.share({title:'Вдвоём',text:'Сыграем в «'+games[ctx.match.id][0]+'»?',url:invitation.href});
    } catch(e) { if(e.name!=='AbortError') notify('Не удалось отправить ссылку. Скопируйте код.'); }
  };
  $('copy-room').onclick=()=>copy(id,$('room-code'));
}
async function startOnline(ctx,code) {
  loading(ctx.host?'Создаём игру':'Ищем друга','Подключаемся через ConnectMQ…');
  try {
    ctx.link=new Online(ctx.host,callbacks(ctx));
    await ctx.link.start(code);
  } catch { fail(ctx,CLOUD_FAIL); }
}


// Проверяем двустороннюю связь короткими запросами. Открытого канала самого по себе недостаточно.
function transmit(ctx, obj) {
  if(ctx!==current || !ctx.link) return false;
  try {
    ctx.link.send(JSON.stringify({...obj,v:2,room:ctx.link.id}),obj.type==='live');
    return true;
  } catch {
    fail(ctx,'Не получилось отправить данные. Создайте игру заново.');
    return false;
  }
}
// Для онлайн-игры ждём подтверждения от самого игрока. Повторный пакет
// с тем же номером подтверждается ещё раз, но не меняет поле второй раз.
function deliver(ctx,attempt=1) {
  if(current!==ctx || !ctx.queue.length) return false;
  if(attempt>9) {
    fail(ctx,'Не получили подтверждение от друга. Проверьте соединение и создайте новую игру.');
    return false;
  }
  if((attempt===3 || attempt===7) && performance.now()-ctx.last>6500) ctx.link.recover();
  if(!transmit(ctx,ctx.queue[0])) return false;
  ctx.deliveryTimer=setTimeout(()=>deliver(ctx,attempt+1),3800);
  return true;
}
function send(ctx,obj) {
  if(ctx.leg)obj={...obj,leg:ctx.leg};
  if(ctx.kind!=='net' || !['move','text','again','next'].includes(obj.type)) return transmit(ctx,obj);
  if(obj.type==='text' && ctx.queue.length>=24) {
    notify('Подождите, пока друг получит предыдущие сообщения.');
    return false;
  }
  ctx.queue.push({...obj,order:++ctx.outOrder});
  return ctx.queue.length>1 || deliver(ctx);
}
function ping(ctx) {
  if(ctx!==current || !ctx.ready) return;
  const n=++ctx.num;
  ctx.sent.set(n,performance.now());
  if(ctx.sent.size>14) ctx.sent.delete(ctx.sent.keys().next().value);
  send(ctx,{type:'ping',n,side:ctx.side,game:ctx.match.id,seed:ctx.match.seed,courseSize:course.size,rules:26,change:1});
}
function connected(ctx) {
  if(ctx.ready||ctx.detached) return;
  ctx.cancelCountdown?.();
  ctx.ready=true;
  loading('Проверяем связь','Ждём ответ от второго устройства…');
  ctx.sent=new Map(); ctx.num=0; ctx.echoes=0; ctx.last=performance.now();
  watchLink(ctx);
  deadline(ctx,14500,ctx.kind==='near'?LOCAL_FAIL:CLOUD_FAIL);
  ping(ctx);
}
function watchLink(ctx){
  const interval=ctx.kind==='net'?8500:2500;
  ctx.tick=setInterval(()=>{
    if (ctx!==current) return;
    if(document.visibilityState==='hidden') return;
    const age=performance.now()-ctx.last;
    if (age>Math.max(40000,interval*5)) { fail(ctx,'Второй телефон не отвечает. Откройте игру на обоих устройствах и подключитесь заново.'); return; }
    if (age>Math.max(7000,interval*2) && ctx.playing && !ctx.stale) {
      ctx.stale=true;
      $('meter').classList.add('bad');
      delayText.textContent='Ждём связи…';
      paint(ctx);
      if(ctx.kind==='net') ctx.link.recover();
    }
    ping(ctx);
  },interval);
}
document.addEventListener('visibilitychange',()=>{
  const ctx=current;
  if (!document.hidden && ctx?.ready) {ctx.last=performance.now(); ping(ctx);}
});
function receive(ctx,data) {
  if(typeof data!=='string' || data.length>2048 || !ctx.ready) return;
  let m;
  try {m=JSON.parse(data);} catch {return;}
  if (!m || m.room!==ctx.link.id || m.v!==2) return;
  if (m.type==='bye') { fail(ctx,'Друг вышел из игры.'); return; }
  if(m.type==='ping' && Number.isSafeInteger(m.n) && m.side===1-ctx.side) {
    if(revised.has(ctx.host?ctx.match.id:m.game)&&m.rules!==26){
      fail(ctx,'На телефонах разные правила. Обновите приложение на обоих устройствах и подключитесь снова.');return;
    }
    if((ctx.host?ctx.match.id:m.game)==='run' && m.courseSize!==course.size){
      fail(ctx,'На втором устройстве старая версия «Коридора». Обновите игру на обоих устройствах и подключитесь снова.');return;
    }
    if(!ctx.host&&!ctx.heard){
      if(!ids.includes(m.game)||!Number.isInteger(m.seed)||m.seed<10||m.seed>99){
        fail(ctx,'На телефонах разные версии игры. Обновите приложение и попробуйте снова.');return;
      }
      selectTitle(m.game);
      ctx.match=new Match(m.game,m.seed);
    }
    ctx.canChange=m.change===1;
    ctx.heard=true;
    send(ctx,{type:'pong',n:m.n,side:ctx.side});
    if (ctx===current && ctx.echoes && !ctx.playing) play(ctx);
    return;
  }
  if(m.type==='pong' && ctx.sent.has(m.n) && m.side===1-ctx.side) {
    ctx.last=performance.now();
    ctx.rtt=Math.max(1,Math.round(ctx.last-ctx.sent.get(m.n)));
    ctx.sent.delete(m.n);
    ctx.echoes++;
    if(ctx.heard && !ctx.playing) play(ctx);
    if(ctx.stale) {ctx.stale=false; paint(ctx);}
    meter(ctx);
    return;
  }
  if (!ctx.playing) return;
  if(m.type==='live'){
    if(ctx.match.id==='hockey'&&!ctx.match.finished&&(m.leg??0)===(ctx.leg??0))ctx.hockeyReceive?.(m.payload);
    return;
  }
  if(ctx.kind==='net'){
    if(m.type==='ack') {
      if(ctx.queue.length && m.order===ctx.queue[0].order) {
        clearTimeout(ctx.deliveryTimer);
        const received=ctx.queue.shift();
        if(received.type==='text'){
          const item=ctx.messages.find(entry=>entry.order===received.order);
          if(item){item.delivered=true;markChat(item)}
        }
        if(ctx.queue.length) deliver(ctx);
      }
      return;
    }
    if(!['move','again','text','next'].includes(m.type) || !Number.isSafeInteger(m.order) ||
       m.order<1 || m.order>ctx.inOrder+1) return;
    if(!transmit(ctx,{type:'ack',order:m.order}) || m.order<=ctx.inOrder) return;
    ctx.inOrder=m.order;
  }
  if(m.type==='text' && typeof m.body==='string' && m.body.length<=160 && m.body.trim()) {
    pushChat(ctx,m.body,false); return;
  }
  // Сначала подтверждаем доставку, потом проверяем, к какой игре относится ход.
  if((m.leg??0)!==(ctx.leg??0))return;
  if(m.type==='next'){ctx.switcher?.receive(m);return}
  if (m.type==='move' || m.type==='again') {
    if (ctx.match.apply(m,1-ctx.side)) {
      if(m.type==='again')ctx.switcher?.reset();
      if(m.type==='again'&&ctx.review)notify('Друг предлагает реванш');
      paint(ctx);
    }
    else fail(ctx,'Позиции на телефонах не совпадают. Начните новую партию.');
  }
}
function meter(ctx) {
  $('meter').classList.toggle('bad',!!ctx.stale);
  delayText.textContent=(ctx.kind==='near'?'Рядом':'Онлайн')+' · '+ctx.rtt+' мс';
  if(modal.open && $('diagnosis')) {
    $('diagnosis').textContent=`Последний ответ за ${ctx.rtt} мс. Получено ответов за игру — ${ctx.echoes}.`;
  }
}
$('meter').onclick=()=>{
  const ctx=current;
  showDialog('Проверка связи',`
    <p><b>${ctx.kind==='near'?'Рядом · WebRTC':'Онлайн · ConnectMQ'}</b></p>
    <p>${ctx.kind==='near'?'Телефоны обменялись данными напрямую. В этой партии не используются внешние серверы связи.':'Ходы и сообщения шифруются в браузере и передаются через тестовый сервер ConnectMQ. Не отправляйте конфиденциальные данные.'}</p>
    <p id="diagnosis"></p>
    <button class="btn primary" id="ping">Проверить ещё раз</button>`);
    if(ctx.stale) $('diagnosis').textContent=ctx.link?.restoring?'Восстанавливаем соединение. Ходы в очереди отправятся автоматически.':'Ждём ответа второго телефона…';
  else meter(ctx);
  $('ping').onclick=()=>{ $('diagnosis').textContent='Отправляем запрос…'; ping(ctx); };
};

// Новая игровая сессия сохраняет транспорт и очередь с подтверждениями.
// Обработчики жестов, локальный таймер и повтор остаются у старой доски.
function changeGame(old,id,seed){
  if(old!==current||!old.match.finished||old.detached||old.paper)return;
  if(!old.link){
    selectTitle(id);
    begin(old.kind,old.host);
    return;
  }
  old.stopAward?.();
  old.hockeyStop?.();
  stopReplay(old);
  clearInterval(old.tick);
  clearTimeout(old.flipTimer);
  clearTimeout(old.deliveryTimer);
  old.closed=true;
  const ctx=current={
    match:new Match(id,seed),leg:(old.leg||0)+1,canChange:true,
    local:false,training:false,host:old.host,side:old.side,kind:old.kind,
    messages:old.messages,chatDraft:old.chatDraft,link:old.link,ready:true,heard:true,echoes:old.echoes,
    rtt:old.rtt,last:performance.now(),num:old.num,sent:new Map(),
    queue:old.queue,outOrder:old.outOrder,inOrder:old.inOrder
  };
  ctx.link.events=callbacks(ctx);
  selectTitle(id);
  watchLink(ctx);
  if(ctx.queue.length)ctx.deliveryTimer=setTimeout(()=>deliver(ctx,2),3800);
  play(ctx);
  ping(ctx);
}
function play(ctx) {
  clearTimeout(ctx.deadline);
  ctx.playing=true;
  if(!ctx.archive)device.visit(ctx.match.id);
  stopScan();
  $('step').replaceChildren();
  $('meter').hidden=$('talk').hidden=ctx.local || ctx.training || !!ctx.paper || !!ctx.archive;
  $('single-label').hidden=!!ctx.link;
  $('single-label').textContent=ctx.training?'Тренировка · '+(ctx.hard?'Сильный':'Лёгкий'):ctx.paper?'По QR':'Один экран';
  $('exchange').hidden=!ctx.paper;
  const id=ctx.match.id;
  if(ctx.archive)$('single-label').textContent='Сохранённая партия';
  else ctx.switcher=gameChanges(ctx,{dialog:showDialog,send,notify,current:()=>current,change:changeGame});
  ctx.sendLive=payload=>{if(ctx===current&&id==='hockey'&&!ctx.stale)transmit(ctx,{type:'live',payload,leg:ctx.leg||0})};
  $('playing').textContent=games[id][0];
  $('game').style.setProperty('--tile',colors[id]);
  $('board').setAttribute('aria-label',games[id][0]+', игровое поле');
  for(const [index,name] of ['red','mint'].entries()){
    const player=$(name);
    player.firstElementChild.outerHTML=badge(id,index);
  }
  screen('game');
  if(ctx.link) meter(ctx);
  paint(ctx);
}
function move(ctx,i) {
  if(ctx!==current || ctx.stale || ctx.review || ctx.archive) return;
  const m=ctx.match;
  const msg={type:'move',cell:i,round:m.round,seq:m.seq};
  if(ctx.paper) {ctx.paper.move(msg);return;}
  if(!m.apply(msg,ctx.local?m.next:ctx.side))return;
  if(ctx.training&&rewindable.has(m.id))ctx.checkpoints.push(msg.seq);
  if(ctx.local||ctx.training||send(ctx,msg)||ctx.detached)paint(ctx);
}
$('undo').onclick=()=>{
  const ctx=current;
  if(!ctx||(!ctx.local&&!ctx.training))return;
  const m=ctx.match;
  const target=ctx.local?m.seq-1:ctx.checkpoints[ctx.checkpoints.length-1];
  const restored=rewind(m,target);
  if(!restored)return;
  if(ctx.local)device.trackUndo(m,restored);
  begin(ctx.kind,ctx.host,'',restored,ctx.checkpoints.slice(0,-1));
  device.feedback('move',m.id);
};
function scheduleBot(ctx){
  const m=ctx.match;
  if(ctx.botTimer||ctx.peek||m.finished||m.next===ctx.side)return;
  const key=ctx.key;
  const think=()=>{
    if(ctx!==current||ctx.closed||ctx.key!==key||m.finished||m.next===ctx.side)return;
    if(modal.open||document.hidden){ctx.botTimer=setTimeout(think,300);return}
    ctx.botTimer=null;
    const cell=decide(m,ctx.hard,ctx.brain);
    if(m.apply({type:'move',cell,round:m.round,seq:m.seq},1-ctx.side))paint(ctx);
  };
  const wait={pairs:700,echo:1300,vaults:1800,golf:1200,curling:1350,hoops:1100,bowling:1100,darts:1000};
  ctx.botTimer=setTimeout(think,wait[m.id]||640);
}
function paint(ctx) {
  if(ctx!==current||ctx.closed)return;
  const m=ctx.match,id=m.id;
  if(ctx.review){
    if(m.finished&&ctx.review.round===m.round)return;
    stopReplay(ctx);
  }
  const changed=ctx.key!==m.round+'/'+m.seq;
  if(changed&&!ctx.archive){
    if(ctx.tape&&modal.open&&$('dialogbody').querySelector('.round-report,.journal-view,.medal-detail,.pick-next'))modal.close();
    ctx.tape=null;
    if(ctx.training)observe(m,ctx.brain,(1-ctx.side)^m.x);
    if(ctx.local)device.syncLocal(ctx);
    if(ctx.key!==undefined&&m.seq)device.feedback(m.finished?'result':id==='hockey'?'goal':'move',id);
    if(m.finished)device.complete(ctx);
    else {ctx.recorded=undefined;ctx.earned=[]}
  }
  const active=m.finished?(m.winner===null?-1:m.winner^m.x):id==='hockey'?-1:m.turn;
  $('game').dataset.active=String(active);
  $('game').classList.toggle('finished',m.finished);
  $('game').dataset.title=id;
  const labels=id==='xo'?['Крестики','Нолики']:id==='chess'?['Белые','Чёрные']:['Коралл','Мята'];
  for(const side of [0,1]){
    const me=ctx.side===(side^m.x);
    const el=$(side?'mint':'red');
    el.classList.toggle('on',side===active);
    $(side?'mintname':'redname').textContent=ctx.local?labels[side]:me?'Вы':ctx.training?'Бот':'Друг';
    const extra=$('stat'+side);
    extra.textContent=id==='minigo'&&!m.finished?'Камней '+m.score[side]:statNames[id]?statNames[id]+' '+m.score[side]:id==='run'?'Стен '+m.stock[side]:
      ['boxes','pairs','kalah','draughts','flip'].includes(id)?({boxes:'Квадраты',pairs:'Пары',draughts:'Шашки',kalah:'Камни',flip:'Фишки'})[id]+' '+m.score[side]:'';
    extra.hidden=!extra.textContent;
  }
  $('px').textContent=id==='hockey'?m.score[0]:m.wins[m.x];
  $('po').textContent=id==='hockey'?m.score[1]:m.wins[1-m.x];
  $('px').parentElement.setAttribute('aria-label',(id==='hockey'?'Голы':'Победы в серии')+' '+$('px').textContent+' — '+$('po').textContent);
  $('round').textContent='Раунд '+(m.round+1);
  let title;
  if(m.finished) {
    if(m.winner===null)title='Ничья!';
    else if(ctx.local) title=id==='xo'?labels[m.winner^m.x]+' победили!':'Победа · '+labels[m.winner^m.x];
    else title=m.winner===ctx.side?'Вы выиграли!':ctx.training?'Бот выиграл!':'Друг выиграл!';
  } else if (ctx.stale) title='Ждём связи…';
  else if(id==='hockey')title=m.round?'До 5 голов · Серия '+m.wins[m.x]+' : '+m.wins[1-m.x]:'До 5 голов';
  else if(ctx.local)title=id==='xo'?(m.turn?'Ход ноликов':'Ход крестиков'):'Ход · '+labels[m.turn];
  else title=m.next===ctx.side?'Ваш ход':ctx.training?'Бот думает…':'Ход друга';
  $('turn').classList.toggle('thinking',ctx.training&&!m.finished&&m.next!==ctx.side);
  $('undo').hidden=!(ctx.local||ctx.training)||!rewindable.has(id)||m.finished;
  $('undo').disabled=ctx.training?!ctx.checkpoints.length:!m.seq;
  $('turn').textContent=title;
  $('turn').classList.toggle('done',m.finished);
  if(!m.seq)ctx.stopAward?.();
  const waiting=!!ctx.paper?.waiting;
  $('game').classList.toggle('awaiting-code',waiting);
  $('paper-wait').hidden=!waiting;
  if(waiting){
    $('turn').textContent='Ждём первый ход';
    $('board').replaceChildren();
    $('actions').replaceChildren();
    $('move-info').textContent='';
    $('ending').hidden=$('again').hidden=$('rematch-text').hidden=true;
    $('paper-art').innerHTML=cover(id);
    ctx.paper.paint();
    return;
  }
  if(changed&&m.seq&&!ctx.archive){
    const calm=device.option('still')==='yes'||matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!calm)$('turn').animate?.([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:200});
    if(m.finished&&m.winner!==null&&(ctx.local||m.winner===ctx.side)){
      if(!calm)$(active?'po':'px').animate?.([{transform:'scale(1)'},{transform:'scale(1.38) rotate(-6deg)'},{transform:'scale(1)'}],{duration:425,easing:'ease-out'});
      celebrate(ctx,active,ctx.local?labels[active]:'Вы',calm);
    }
  }
  paintTable(ctx,move,paint);
  $('ending').hidden=!m.finished;
  $('again').hidden=!m.finished;
  $('again').disabled=!ctx.detached&&(!!ctx.stale || m.votes[ctx.side]);
  $('again').innerHTML=ctx.detached?icon('back')+'В меню':icon('again')+(m.votes[ctx.side]?'Ждём друга…':'Сыграть ещё');
  $('rematch-text').hidden= ctx.detached || !m.finished || !m.votes[1-ctx.side];
  $('rematch-text').textContent='Друг предлагает реванш';
  ctx.paper?.paint();
  if(ctx.archive){
    $('again').disabled=false;
    $('again').innerHTML=icon('back')+'К повторам';
  }else if(ctx.training)scheduleBot(ctx);
}
function showTotals(ctx){
  ctx.stopAward?.();
  const m=ctx.match;
  if(!m.finished||ctx!==current)return;
  const tape=ctx.tape??=timeline(m);
  const names=[$('redname').textContent,$('mintname').textContent];
  showDialog('Итоги партии',reportCard(m,tape,names,$('turn').textContent)+rewardLink(ctx.earned)+(ctx.switcher?nextButton(ctx):''));
  const hero=$('dialogbody').querySelector('.recap-hero');
  if(m.winner===null){
    hero.classList.add('tied');
    hero.querySelector('.trophy').outerHTML=`<svg class="trophy" aria-hidden="true" viewBox="0 0 110 86" stroke="#142451" stroke-linejoin="round" stroke-linecap="round" stroke-width="3">
      <path d="M47 6h16l-2 9H49Z" fill="#ffcd56"/>
      <path d="M55 14v56M20 24h70M20 24 6 51m14-27 14 27m56-27L76 51m14-27 14 27" fill="none"/>
      <path d="M4 50h32c-2 18-30 18-32 0Z" fill="#ff816c"/>
      <path d="M74 50h32c-2 18-30 18-32 0Z" fill="#57e5c4"/>
      <path d="M34 79q0-9 12-9h18q12 0 12 9Z" fill="#ffe17b"/>
      <circle cx="55" cy="24" r="13" fill="#ffe17b"/>
      <path d="M49 21h12m-12 6h12"/>
    </svg>`;
  }else if(ctx.local||ctx.side===m.winner){
    const calm=device.option('still')==='yes'||matchMedia('(prefers-reduced-motion: reduce)').matches;
    hero.classList.add('won');
    if(!calm){
      hero.insertAdjacentHTML('beforeend',`<button type="button" id="encore" title="Повторить победную сцену" aria-label="Повторить победную сцену"><span><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M4 2v12l10-6Z"/></svg>16 с</span></button>`);
      $('encore').onclick=()=>{
        if(ctx!==current||ctx.closed||ctx.review||!m.finished||ctx.match!==m)return;
        modal.close();
        const team=m.winner^m.x;
        celebrate(ctx,team,ctx.local?names[team]:'Вы',false);
      };
    }
  }
  if($('earned-now'))$('earned-now').onclick=()=>journal(showDialog,ctx.earned[0],()=>{if(ctx===current&&m.finished)showTotals(ctx)});
  if($('next-game'))$('next-game').onclick=ctx.switcher.choose;
  if(tape.playable){
    if(ctx.archive){
      $('dialogbody').insertAdjacentHTML('beforeend','<button id="go-films" class="btn">К сохранённым повторам</button>');
      $('go-films').onclick=()=>closeFilm(ctx);
    }else attachBookmark(ctx);
    $('review').onclick=()=>openReplay(ctx,tape,names);
  }
}
function openReplay(ctx,tape,names){
  if(ctx!==current||ctx.tape!==tape)return;
  if(modal.open)modal.close();
  ctx.review={round:ctx.match.round,tape,names,index:0,running:false,rate:1};
  ctx.stopAward?.();
  $('game').classList.add('reviewing');
  $('playback').hidden=false;
  $('board').setAttribute('inert','');
  $('seek').max=String(tape.size);
  $('rate').textContent='1×';
  $('leave').innerHTML=icon('back')+'Назад';
  seek(ctx,0);
  playback(ctx,device.option('still')!=='yes'&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
}
$('totals').onclick=()=>showTotals(current);
modal.addEventListener('close',()=>current?.switcher?.closed());
function stopReplay(ctx){
  if(!ctx.review)return;
  clearTimeout(ctx.review.timer);
  discardFrame(ctx.review.shadow);
  ctx.review=null;
  $('game').classList.remove('reviewing');
  $('playback').hidden=true;
  $('board').removeAttribute('inert');
  $('leave').innerHTML=icon('back')+'Выйти';
}
function discardFrame(shadow){
  if(!shadow)return;
  shadow.closed=true;
  clearTimeout(shadow.flipTimer);
  for(const part of [shadow.echo,shadow.puzzle]){
    clearTimeout(part?.timer);
    part?.stopPreview?.();
  }
}
function finishReplay(ctx){
  stopReplay(ctx);
  paint(ctx);
  showTotals(ctx);
}
// У повтора отдельный Match и контекст доски. Действия, чат и счёт партии не меняются.
function seek(ctx,index){
  const r=ctx.review;
  if(!r)return;
  discardFrame(r.shadow);
  const forward=index===r.index+1;
  r.index=Math.min(r.tape.size,Math.max(0,index));
  const m=r.tape.seek(r.index),p=r.tape.actors[r.index-1];
  r.shadow={match:m,side:ctx.side,host:ctx.host,local:ctx.local,training:ctx.training,stale:true,
    actor:p,replay:true,forward,seriesBefore:r.tape.sequences?.[r.index-1]??null};
  $('game').dataset.active=String(p??-1);
  $('game').classList.toggle('finished',m.finished);
  $('turn').textContent=r.index?'Ход '+r.index+' · '+r.names[p]:'Начало партии';
  $('turn').classList.toggle('done',m.finished);
  $('round').textContent=ctx.archive?'Запись':'Повтор';
  for(const i of [0,1]){
    $(i?'mint':'red').classList.toggle('on',i===p);
    const stat=$('stat'+i);
    if(m.id==='minigo')stat.textContent=(m.finished?'Очки ':'Камней ')+m.score[i];else if(!stat.hidden)stat.textContent=stat.textContent.replace(/[0-9]+$/,m.id==='run'?m.stock[i]:m.score[i]);
  }
  $('prev-step').disabled=!r.index;
  $('next-step').disabled=m.finished;
  $('seek').value=String(r.index);
  $('frame').textContent=r.index+' / '+r.tape.size;
  $('seek').style.setProperty('--pos',100*r.index/r.tape.size+'%');
  paintTable(r.shadow,()=>{},()=>{});
  $('move-info').textContent='';
  if(m.finished)playback(ctx,false);
}
function playback(ctx,running){
  const r=ctx.review;
  if(!r)return;
  clearTimeout(r.timer);r.running=running;
  $('autoplay').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(running?
    '<path d="M8 5v14m8-14v14" stroke-width="4"/>':'<path d="M6 4v16l13-8Z" fill="currentColor"/>')+'</svg>';
  $('autoplay').setAttribute('aria-label',running?'Приостановить':'Воспроизвести');
  if(!running)return;
  if(r.index===r.tape.size)seek(ctx,0);
  const tick=()=>{
    if(ctx!==current||ctx.review!==r||!r.running)return;
    if(modal.open||document.hidden){playback(ctx,false);return}
    seek(ctx,r.index+1);
    if(r.running)r.timer=setTimeout(tick,delay/r.rate);
  };
  const delay=['echo','pairs','dice','darts','curling','bowling','hoops','golf','vaults'].includes(ctx.match.id)?1780:920;
  r.timer=setTimeout(tick,Math.min(delay,1100)/r.rate);
}
$('rate').onclick=()=>{
  const ctx=current,r=ctx?.review;
  if(!r)return;
  r.rate=r.rate===1 ? 2 : r.rate===2 ? 0.5 : 1;
  $('rate').textContent=String(r.rate).replace('.',',')+'×';
  if(r.running)playback(ctx,true);
};
function stepTape(next){
  if(!current?.review)return;
  playback(current,false);
  seek(current,next);
}
$('autoplay').onclick=()=>{if(current?.review)playback(current,!current.review.running)};
$('prev-step').onclick=()=>{if(current?.review)stepTape(current.review.index-1)};
$('next-step').onclick=()=>{if(current?.review)stepTape(current.review.index+1)};
$('seek').onpointerdown=()=>{if(current?.review)playback(current,false)};
$('seek').oninput=e=>stepTape(Number(e.target.value));
$('end-tape').onclick=()=>{if(current?.review)finishReplay(current)};
$('again').onclick=()=>{
  const ctx=current, m=ctx.match;
  if(ctx.archive){closeFilm(ctx);return}
  if(ctx.switcher?.busy){ctx.switcher.choose();return}
  if(ctx.review||!m.finished)return;
  if(ctx.detached){home();return}
  if(ctx.paper&&!ctx.paper.readyForRematch())return;
  ctx.stopAward?.();
  const msg={type:'again',round:m.round};
  if(!m.apply(msg,ctx.side)) return;
  if(ctx.local || ctx.paper || ctx.training) {
    m.apply(msg,1-ctx.side);ctx.paper?.reset();ctx.brain={};ctx.checkpoints=[];
  }
  else if(!send(ctx,msg)) return;
  paint(ctx);
};
$('leave').onclick=()=>{
  const ctx=current;
  if(ctx.archive){closeFilm(ctx);return}
  if(ctx.school){home();return}
  if(ctx.review){finishReplay(ctx);return}
  if(ctx.detached){home();return}
  const note=ctx.match.finished?
    (ctx.recorded===false?'Не удалось записать результат на этом устройстве.':'Результат записан. Вы можете остаться и сыграть ещё раз.')+(ctx.saveIssue?' '+ctx.saveIssue:''):
    ctx.saveIssue?ctx.saveIssue:
    ctx.training?'Тренировка завершится. Сохранённая игра на двоих останется на месте.':
    ctx.local&&ctx.saved?'Партия сохранена на этом устройстве. Продолжить можно из каталога.':
    ctx.local?'Незавершённая партия не сохранится.':'Соединение с другом закроется. Продолжить эту партию не получится.';
  showDialog('Выйти из игры?',`
    <p>${note}</p>
    <p id="exit-update" class="hint" ${updatePending?'':'hidden'}>При выходе в меню приложение обновится автоматически.</p>
    <button class="btn primary" id="stay">Остаться</button>
    <button class="btn" id="quit">Выйти в меню</button>`);
  $('stay').onclick=()=>modal.close();
  $('quit').onclick=()=>{
    // Завершающий ход может ждать подтверждения сообщения в чате.
    // Порядковые номера защищают сторону получателя от повторного хода.
    if(ctx.link){
      for(const item of ctx.queue)if(!transmit(ctx,item))break;
      if(ctx.link)transmit(ctx,{type:'bye'});
    }
    home();
  };
};
const faces=['👍','👏','😅','🔥','🤝'];
const phrases=['Привет!','Удачи!','Отличный ход!','Секунду…','Сыграем ещё?','Спасибо за игру!'];
function markChat(item){
  if(!modal.open||!$('messages'))return;
  const li=$('messages').querySelector('[data-order="'+item.order+'"]');
  if(!li)return;
  li.dataset.sent=item.delivered?'yes':'no';
  li.title=item.delivered?'Доставлено':'Отправляем…';
  li.setAttribute('aria-label',item.body+'. '+li.title);
}
function pushChat(ctx,body,my) {
  const item={body,my};
  if(my&&ctx.kind==='net')item.order=ctx.outOrder;
  ctx.messages.push(item);
  if(ctx.messages.length>40) ctx.messages.shift();
  if(modal.open && $('messages')) drawChat(ctx,my);
  else if(!my) {
    device.feedback('chat');
    const badge=$('badge');
    badge.hidden=false;
    badge.textContent=String(++unread);
    if(device.option('still')!=='yes'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      badge.animate?.([{transform:'scale(.72)'},{transform:'scale(1.22)'},{transform:'scale(1)'}],{duration:380,easing:'ease-out'});
  }
}
function drawChat(ctx,follow=true) {
  const ul=$('messages');
  const top=ul.scrollTop,bottom=ul.scrollHeight-top-ul.clientHeight<30;
  ul.replaceChildren();
  if(!ctx.messages.length)ul.innerHTML=`<li class="empty">${icon('chat')}<b>Чат на двоих</b><span>После выхода из комнаты переписка исчезнет.</span></li>`;
  for (const item of ctx.messages) {
    const li=document.createElement('li');
    if(item.my)li.className='my';
    if(faces.includes(item.body))li.classList.add('face');
    li.textContent=item.body;
    ul.append(li);
    if(item.order){li.dataset.order=item.order;markChat(item)}
  }
  ul.scrollTop=follow||bottom?ul.scrollHeight:top;
}
$('talk').onclick=()=>{
  const ctx=current;
  if(!ctx?.link||ctx.detached)return;
  unread=0;
  $('badge').hidden=true;
  showDialog('Сообщения',`<div class="game-chat">
    <ul id="messages" role="log" aria-live="polite"></ul>
    <div class="reactions" aria-label="Быстрые сообщения">${faces.map(r=>`<button aria-label="Отправить ${r}">${r}</button>`).join('')}
      <button id="say" aria-controls="phrases" aria-label="Быстрые фразы" aria-expanded="false">${icon('chat')}</button>
    </div>
    <div id="phrases" hidden>${phrases.map(t=>`<button aria-label="Отправить фразу «${t}»">${t}</button>`).join('')}</div>
    <form id="chat-form">
      <input id="chat-input" aria-label="Сообщение" maxlength="160" placeholder="Написать другу" autocomplete="off" enterkeyhint="send" required>
      <button class="btn primary" aria-label="Отправить">${icon('send')}</button>
    </form>
    <p id="chat-status" role="status" hidden></p>
  </div>`);
  const input=$('chat-input');
  input.value=ctx.chatDraft||'';
  input.oninput=()=>{ctx.chatDraft=input.value};
  drawChat(ctx);
  function post(body){
    if(ctx!==current||!body)return false;
    if(!send(ctx,{type:'text',body})){
      if($('chat-status')){
        $('chat-status').hidden=false;
        $('chat-status').textContent='Подождите, пока доставятся предыдущие сообщения.';
      }
      return false;
    }
    $('chat-status').hidden=true;
    pushChat(ctx,body,true);
    return true;
  }
  function toggle(show){
    $('phrases').hidden=!show;
    $('say').setAttribute('aria-expanded',String(show));
  }
  $('say').onclick=()=>toggle($('phrases').hidden);
  for(const btn of $('dialogbody').querySelectorAll('.reactions button:not(#say),#phrases button'))btn.onclick=()=>{
    if(post(btn.textContent))toggle(false);
  };
  $('chat-form').onsubmit=e=>{
    e.preventDefault();
    if(post(input.value.trim())){ctx.chatDraft=input.value='';toggle(false)}
  };
};
function handleLink() {
  const params=new URLSearchParams(location.hash.slice(1));
  const code=params.get('room');
  if(code===null)return;
  history.replaceState(null,'',location.pathname+location.search);
  if(!roomFormat.test(code)){
    notify('Приглашение неполное. Попросите друга прислать полную ссылку.');
    return;
  }
  if(current?.kind==='net'&&!current.host&&!current.playing&&$('room-input')){
    current.invite=code;
    current.inviteGame=ids.includes(params.get('game'))?params.get('game'):'';
    if(current.inviteGame)selectTitle(current.inviteGame);
    enterRoom(current,code);
    return;
  }
  if(current) {notify('Выйдите из текущей игры перед входом по ссылке');return;}
  if(ids.includes(params.get('game')))selectTitle(params.get('game'));
  choose('net');
  begin('net',false,code,null,[],ids.includes(params.get('game'))?params.get('game'):'');
}
window.addEventListener('hashchange',handleLink);
window.addEventListener('pagehide',()=>{ if (current) clear(); });
function syncLibrary(){
  catalog();showDetails(chosen);flagJournal();
}
window.addEventListener('storage',e=>{
  if(!current&&(e.key===null||/^vd\.(save1\.|autosave|recent|favorites|profile1|seenMedals|scores|training\.)/.test(e.key)))syncLibrary();
});
window.addEventListener('pageshow',e=>{if(e.persisted&&!current){syncLibrary();screen('library')}});
catalog();selectTitle('run');screen('library');choose('near');
handleLink();
saveOffline();

