import {games,ids} from './board.js';
import {cover,colors} from './art.js';
import {roomFormat} from './links.js';
import {scanPhoto,scanCamera} from './scan.js';
const $=id=>document.getElementById(id);
const icon=name=>`<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const camera=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h3l2-3h8l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/></svg>`;
const photo=`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m3 17 4-4 4 4 5-6 5 6"/></svg>`;

// Распознаём только формат приглашения. Строки со снимка не открываем как ссылки.
export function readInvitation(raw){
  const text=String(raw||'').trim();
  const match=/#room=([A-Za-z0-9_-]{32})(?![A-Za-z0-9_-])(?:&game=([a-z]+))?/.exec(text);
  const code=match?match[1]:text.replace(/\s+/g,'');
  if(!roomFormat.test(code))return null;
  return {code,id:match&&ids.includes(match[2])?match[2]:''};
}
export function gameTicket(id,caption){
  if(!ids.includes(id))return '';
  return `<div class="game-ticket">
    <span class="ticket-art" style="--tile:${colors[id]}">${cover(id)}</span>
    <div><small>${caption}</small><strong>${games[id][0]}</strong></div>
    <span class="ticket-time">${games[id][2]}</span>
  </div>`;
}
export function guestEntry(invite,game,{step,join,track}){
  step('Войти в игру',invite?'Приглашение получено. Нажмите «Войти», когда оба будете готовы.':'Вставьте ссылку или код от друга. Если у вас есть QR-код, его можно отсканировать.',`
    <div id="room-preview" aria-live="polite"></div>
    <form id="room-form">
      <textarea id="room-input" rows="2" placeholder="Ссылка или код" aria-label="Приглашение" maxlength="1024" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" required></textarea>
      <p class="errorline" id="err" role="alert" hidden></p>
      <button class="btn primary">${icon('enter')}Войти</button>
    </form>
    <div id="read-invite">
      <button id="room-scan" class="link" aria-expanded="false" aria-controls="room-camera">${camera}<span>Сканировать</span></button>
      <button id="room-photo" class="link">${photo}Из фото</button>
      <input id="room-file" type="file" accept="image/*" hidden>
    </div>
    <div id="room-camera" hidden>
      <div class="scanner" id="room-viewfinder">
        <video id="room-video" muted autoplay playsinline></video><span id="room-opening" class="spinner"></span>
      </div>
      <div id="room-scan-note" class="hint" role="status">Запрашиваем камеру…</div>
    </div>
    <p class="hint room-privacy">Снимки обрабатываются на телефоне. Онлайн-игра идёт через тестовый сервер ConnectMQ. Ходы и сообщения шифруются.</p>`);
  const input=$('room-input'),error=$('err'),preview=$('room-preview'),scan=$('room-scan');
  input.value=invite;
  let stop=null,shown='',request=0,scanned=null;
  function showError(text){
    error.textContent=text;error.hidden=!text;
  }
  function update(){
    showError('');
    const data=readInvitation(input.value);
    const id=data?.id||(data&&data.code===scanned?.code?scanned.id:'')||(data&&data.code===invite?game:'');
    const key=id||(data?'valid':'');
    if(key===shown)return;
    shown=key;
    preview.innerHTML=id?gameTicket(id,'Приглашение на игру'):data?`<div class="valid-room">${icon('check')}Код готов</div>`:'';
  }
  function closeCamera(){
    stop?.();stop=null;
    if(!input.isConnected)return;
    $('room-camera').hidden=true;
    scan.setAttribute('aria-expanded','false');
    scan.querySelector('span').textContent='Сканировать';
  }
  // Перед выходом произойдёт и отмена незавершённого чтения файла.
  track(()=>{request++;closeCamera()});
  function accept(text){
    if(!input.isConnected)return true;
    const data=readInvitation(text);
    if(!data){
      showError(text?'Это не онлайн-приглашение. Попросите друга открыть «Онлайн» и создать игру.':'Не удалось прочитать QR-код. Подойдёт чёткий снимок целиком.');
      return false;
    }
    closeCamera();
    input.blur();
    scanned=data;
    input.value=data.code;
    update();
    $('room-form').scrollIntoView({block:'center'});
    return true;
  }
  scan.onclick=()=>{
    request++;
    if(stop){closeCamera();return}
    showError('');
    scan.setAttribute('aria-expanded','true');
    scan.querySelector('span').textContent='Остановить';
    $('room-camera').hidden=false;
    $('room-opening').hidden=false;
    $('room-scan-note').textContent='Запрашиваем камеру…';
    $('room-camera').scrollIntoView({block:'nearest'});
    const halt=scanCamera($('room-video'),accept,msg=>{
      if(!input.isConnected)return;
      if(msg){closeCamera();showError(msg);return}
      $('room-opening').hidden=true;
      $('room-scan-note').textContent='Наведите камеру на QR-код игры';
    });
    if(scan.getAttribute('aria-expanded')==='true')stop=halt;
  };
  $('room-photo').onclick=()=>{closeCamera();$('room-file').click()};
  $('room-file').onchange=async e=>{
    closeCamera();
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    const token=++request;
    try{
      const data=await scanPhoto(file);
      if(token===request)accept(data);
    }catch{if(token===request)showError('Не удалось открыть снимок. Попробуйте другой.')}
  };
  input.oninput=()=>{request++;scanned=null;closeCamera();update()};
  $('room-form').onsubmit=e=>{
    e.preventDefault();
    const result=readInvitation(input.value);
    if(!result){showError('Нужна полная ссылка или код из 32 символов. Скопируйте приглашение ещё раз.');return}
    const id=result.id||(result.code===scanned?.code?scanned.id:'')||(result.code===invite?game:'');
    closeCamera();join(result.code,id);
  };
  update();
}
export function countdown(node,expires){
  let timer;
  function tick(){
    if(!node.isConnected)return;
    const left=Math.max(0,Math.ceil((expires-Date.now())/1000));
    const time=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    node.textContent=time;
    node.classList.toggle('ending-soon',left<45);
    if(left)timer=setTimeout(tick,1000);
  }
  tick();
  return ()=>clearTimeout(timer);
}
