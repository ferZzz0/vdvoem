// Офлайн-ход содержит состояние доски до хода. Короткий запасной код
// включает номер игры, клетку и контрольные цифры от опечаток.
import {renderCode,scanCamera} from './scan.js';
const $=id=>document.getElementById(id);
export function initPaper(ctx,dialog,draw) {
  let game=ctx.host ? String(10+crypto.getRandomValues(new Uint8Array(1))[0]%90) : '';
  let last=null;
  const m=ctx.match;
  const modal=$('modal');
  let stop=null;
  function cancel(){
    stop?.();
    stop=null;
  }
  modal.addEventListener('close',cancel);
  function ticket(id,cell) {
    const pos=m.board.map(c=>c||'-').join('');
    const payload=`VDM1.${id}.${m.round}.${pos}.${cell+1}`;
    let check=0;
    for(const c of payload) check=(check*31+c.charCodeAt(0))%97;
    return {payload,short:id+String(cell+1)+String(check).padStart(2,'0')};
  }
  function show() {
    if(!last) return;
    cancel();
    dialog('Покажите свой ход',`<div class="movecode">
      <p>${m.seq===1 && m.round===0?'Друг выбирает «По QR» и нажимает «Присоединиться».':'На втором телефоне нажмите «Принять ход».'}</p>
      <canvas id="code" role="img" aria-label="QR-код хода"></canvas>
      <output id="digits">${last.short}</output>
      <p>Отсканируйте QR-код или введите эти пять цифр на втором телефоне.</p>
      <button id="shared" class="btn primary">${m.finished?'К результату':'К полю'}</button>
    </div>`);
    renderCode($('code'),last.payload);
    $('shared').onclick=()=>modal.close();
  }
  function read() {
    if (m.finished || m.next===ctx.side) return;
    cancel();
    dialog('Принять ход',`<div class="movecode">
      <p>Наведите камеру на QR-код хода друга или введите пять цифр под ним.</p>
      <div class="scanner" id="scanbox"><video id="reader" muted playsinline autoplay></video></div>
      <form id="digitsform"><input id="entry" inputmode="numeric" placeholder="Код из 5 цифр" aria-label="Код хода" autocomplete="off" maxlength="5" required>
      <button class="btn primary">Принять ход</button></form>
      <div role="status" id="issue" class="errorline"></div>
    </div>`);
    const el=$('issue');
    const active=()=>el.isConnected && modal.open;
    function receive(value,manual){
      if(!active()) return true;
      const parsed=manual ? /^([1-9]\d)([1-9])\d{2}$/.exec(value) :
        /^VDM1\.([1-9]\d)\.\d{1,10}\.[xo-]{9}\.([1-9])$/.exec(value);
      if(parsed && (!game || parsed[1]===game)) {
        const cell=+parsed[2]-1;
        const expected=ticket(parsed[1],cell);
        if(value===(manual?expected.short:expected.payload) &&
           m.apply({type:'move',cell,seq:m.seq,round:m.round},1-ctx.side)) {
          game=parsed[1];
          last=null;
          cancel();
          modal.close();
          draw(ctx);
          return true;
        }
      }
      el.textContent='Код не подходит. Проверьте ход и номер раунда.';
      return false;
    }
    $('digitsform').onsubmit=e=>{e.preventDefault();receive($('entry').value.trim(),true);};
    stop=scanCamera($('reader'),code=>receive(code,false),msg=>{
      if(!active() || !msg) return;
      $('scanbox').hidden=true;
      el.textContent='Камера недоступна. Введите цифры вручную.';
    });
  }
  $('read-move').onclick=read;
  $('show-move').onclick=show;
  return {
    read,
    move(msg) {
      const offer=ticket(game,msg.cell);
      if(!m.apply(msg,ctx.side)) return;
      last=offer;
      draw(ctx);
      show();
    },
    reset() { last=null; },
    paint(){
      const wait=!m.finished && m.next!==ctx.side;
      $('read-move').hidden=!wait;
      $('show-move').hidden=!last;
      $('exchange-tip').textContent=m.finished ?
        'Передайте последний ход и нажмите «Сыграть ещё» на обоих телефонах.' :
        wait ? (last?'Примите ответный ход друга.':'Примите первый ход друга.') :
        'Выберите клетку, затем покажите код другу.';
    },
    close(){
      cancel();
      modal.removeEventListener('close',cancel);
      $('read-move').onclick=$('show-move').onclick=null;
    }
  };
}

