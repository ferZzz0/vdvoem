// Номер сеанса и действие сопровождаются контрольными цифрами от опечаток.
// Последовательность предыдущих ходов учитывается и в QR, и при ручном вводе.
import {renderCode,scanCamera} from './scan.js';
import {Match} from './board.js';
// Отдельный идентификатор не даст принять код партии по старым правилам.
export const revised=new Set(['fleet','chess','draughts']);
const $=id=>document.getElementById(id);
export function initPaper(ctx,dialog,draw) {
  let game=ctx.host ? String(ctx.match.seed) : '';
  const sent=[];
  let m=ctx.match,received=null;
  const modal=$('modal');
  // В дуэлях не показываем номер выбранного жеста в коде передачи.
  const hiddenPick=['penalty','rps'].includes(m.id);
  const pickCode=(id,cell)=>100+((Number(id)*53+cell*211+m.seq*47+m.round*71)%900);
  let stop=null,showAfterPeek=false;
  function cancel(){
    stop?.();
    stop=null;
  }
  const onClose=()=>{if(!modal.open)cancel()};
  modal.addEventListener('close',onClose);
  function ticket(id,cell) {
    const move=hiddenPick?pickCode(id,cell):cell+1;
    const rules=revised.has(m.id)?m.id+'rev':m.id==='run'?'runclassic':m.id;
    const header=`VDM2.${rules}.${id}.${m.round}.${m.seq}.${move}.`;
    let check=0;
    for(const c of header+m.history) check=(check*31+c.charCodeAt(0))%97;
    const tail=String(check).padStart(2,'0');
    return {payload:header+tail,short:id+String(move)+tail};
  }
  function show(index=sent.length-1) {
    const last=sent[index];
    if(!last) return;
    cancel();
    const more=index<sent.length-1;
    dialog(`Покажите ход ${last.num}`,`<div class="movecode">
      <p>${last.num===1 && m.round===0?'Друг выбирает эту же игру, «По QR» и «Присоединиться».':'На втором телефоне нажмите «Принять ход».'}</p>
      <canvas id="code" role="img" aria-label="QR-код хода"></canvas>
      <output id="digits">${last.short}</output>
      ${sent.length>1?`<div class="history"><button class="link" id="older" ${index?'':'disabled'}>Назад</button><b>Ход ${last.num}</b><button class="link" id="newer" ${index<sent.length-1?'':'disabled'}>Далее</button></div>`:''}
      <p>Отсканируйте QR-код или введите цифры на втором телефоне.${m.repeat&&!m.finished?' Передайте этот ход перед следующим.':''}</p>
      <button id="shared" class="btn primary">${more?'Следующий код':m.finished?'Код передан · К результату':'К полю'}</button>
    </div>`);
    renderCode($('code'),last.payload);
    if(sent.length>1){
      $('older').onclick=()=>show(index-1);
      $('newer').onclick=()=>show(index+1);
    }
    $('shared').onclick=()=>{last.confirmed=true;if(more)show(index+1);else modal.close()};
  }
  function read() {
    if (m.finished || m.next===ctx.side) return;
    cancel();
    dialog(`Принять ход ${m.seq+1}`,`<div class="movecode">
      <p>Раунд ${m.round+1}. Отсканируйте QR-код друга или введите цифры под ним.</p>
      <div class="scanner" id="scanbox"><video id="reader" muted playsinline autoplay></video></div>
      <form id="digitsform"><input id="entry" inputmode="numeric" placeholder="Код от 5 до 8 цифр" aria-label="Код хода" autocomplete="off" maxlength="20" required>
      <button class="btn primary">Принять ход</button></form>
      <div role="status" id="issue" class="errorline"></div>
    </div>`);
    const el=$('issue');
    const active=()=>el.isConnected && modal.open;
    function receive(value,manual){
      if(!active()) return true;
      const parsed=manual ? /^([1-9]\d)([1-9]\d{0,3})\d{2}$/.exec(value) :
        /^VDM2\.[a-z]+\.([1-9]\d)\.\d+\.\d+\.([1-9]\d{0,3})\.\d{2}$/.exec(value);
      if(parsed && (!game || parsed[1]===game)) {
        const cell=hiddenPick?[0,1,2].find(i=>pickCode(parsed[1],i)===+parsed[2]):+parsed[2]-1;
        const expected=ticket(parsed[1],cell);
        const valid=value===(manual?expected.short:expected.payload);
        const next=valid&&!game?new Match(m.id,+parsed[1]):m;
        if(valid&&next.apply({type:'move',cell,seq:m.seq,round:m.round},1-ctx.side)) {
          m=ctx.match=next;
          received=expected;
          game=parsed[1];
          sent.length=0;
          cancel();
          modal.close();
          draw(ctx);
          return true;
        }
      }
      el.textContent=value===(manual?received?.short:received?.payload)?
        `Этот ход уже принят. Нужен ход ${m.seq+1}.`:
        `Код не подходит. Нужен ход ${m.seq+1}, раунд ${m.round+1}.`;
      if(manual){$('entry').focus();$('entry').select()}
      return false;
    }
    $('digitsform').onsubmit=e=>{e.preventDefault();receive($('entry').value.replace(/[\s–—-]/g,''),true);};
    stop=scanCamera($('reader'),code=>receive(code,false),msg=>{
      if(!active() || !msg) return;
      $('scanbox').hidden=true;
      if(!el.textContent)el.textContent='Камера недоступна. Введите цифры вручную.';
    });
  }
  $('read-move').onclick=read;
  $('show-move').onclick=()=>show();
  return {
    read,
    get waiting(){return !game},
    readyForRematch(){
      if(!sent.length||sent.at(-1).confirmed)return true;
      show();
      return false;
    },
    move(msg) {
      const offer=ticket(game,msg.cell);
      if(!m.apply(msg,ctx.side)) return;
      sent.push({...offer,num:m.seq});
      draw(ctx);
      // Дайте игроку запомнить обе карты до открытия QR-кода.
      if(ctx.peek)showAfterPeek=true;
      else show();
    },
    reset() { sent.length=0;showAfterPeek=false; },
    paint(){
      const last=sent.length>0;
      const wait=!m.finished && m.next!==ctx.side;
      $('read-move').hidden=!wait||!!ctx.peek;
      $('show-move').hidden=!last||!!ctx.peek;
      $('exchange-tip').textContent=ctx.peek?'Запомните рисунки на картах.':m.finished ?
        'Передайте последний ход и нажмите «Сыграть ещё» на обоих телефонах.' :
        wait ? (m.seq?'Примите следующий ход друга.':'Примите первый ход друга.') :
        'Сделайте ход и покажите код другу.';
      if(showAfterPeek&&!ctx.peek){
        showAfterPeek=false;
        if(!modal.open&&last)show();
      }
    },
    close(){
      cancel();
      modal.removeEventListener('close',onClose);
      $('read-move').onclick=$('show-move').onclick=null;
    }
  };
}

