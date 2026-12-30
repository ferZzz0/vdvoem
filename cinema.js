import {games} from './board.js';
import {cover,colors} from './art.js';
import {savedTapes,archiveLimit,saveTape,loadTape,removeTape} from './archive.js';

const $=id=>document.getElementById(id);
const modes={single:'Один экран',easy:'Лёгкий бот',hard:'Сильный бот',near:'Рядом',paper:'По QR',net:'Онлайн'};
const sym=body=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+body+'</svg>';
const bookmark=sym('<path d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5-7 5Z"/>');
const play=sym('<path d="M8 5v14l11-7z" fill="currentColor"/>');
const remove=sym('<path d="M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15m-9 4v7m4-7v7"/>');
const saved=sym('<path d="M4 13l5 5L20 6"/>');
const localDate=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function finalTitle(t){
  if(t.winner==null)return 'Ничья';
  if(t.kind!=='single')return t.winner===t.side?'Победа':'Поражение';
  const p=t.winner^(t.round%2);
  return t.id==='xo'?(p?'Нолики':'Крестики'):t.id==='chess'?(p?'Чёрные':'Белые'):p?'Мята':'Коралл';
}
const count=n=>n+' '+(n%100>=11&&n%100<=14?'ходов':n%10===1?'ход':n%10>=2&&n%10<=4?'хода':'ходов');

export function mountCollection({dialog,open,back,focus}){
  const entries=savedTapes();
  const box=$('saved-films');
  if(!entries.length){
    box.innerHTML=`<div class="film-empty">${bookmark}<b>Запомните лучшую партию</b>
      <p>После игры откройте «Итоги» и нажмите на закладку рядом с кнопкой повтора.</p>
    </div>`;
    return;
  }
  box.innerHTML=`<div class="film-caption"><b>Сохранено ${entries.length} из ${archiveLimit}</b><small>На устройстве</small></div>
    ${entries.map((item,k)=>`<div class="film-entry">
      <button class="film-card" data-play-film="${k}">
        <span class="ticket-art" style="--tile:${colors[item.id]}">${cover(item.id)}<i>${play}</i></span>
        <span><strong>${games[item.id][0]}</strong>
         <small>${modes[item.kind]} · ${finalTitle(item)}</small>
         <small>${localDate.format(item.at)} · ${count(item.size)}</small></span>
      </button>
      <button class="film-delete" aria-label="Удалить повтор игры «${games[item.id][0]}»" data-delete-film="${k}">${remove}</button>
    </div>`).join('')}
    <p class="journal-hint">Записи доступны без интернета. В них только партия и результат. Чат и приглашение остаются за кадром.</p>`;
  function confirm(item,invalid=false){
    dialog(invalid?'Запись недоступна':'Удалить повтор?',`<div class="film-prompt">
      <p>${invalid?'Не удалось воспроизвести партию. Возможно, изменились правила.':('«'+games[item.id][0]+'» · '+localDate.format(item.at)+'.')} Результат в статистике останется.</p>
      <button id="keep-film" class="btn primary">Вернуться</button>
      <button id="remove-film" class="btn">Удалить повтор</button>
      <p id="film-error" aria-live="polite" hidden></p>
    </div>`);
    $('keep-film').onclick=()=>back(item.key);
    $('remove-film').onclick=()=>{
      if(removeTape(item.key))back();
      else{$('film-error').hidden=false;$('film-error').textContent='Не удалось удалить запись. Проверьте доступ к памяти.'}
    };
  }
  for(const node of box.querySelectorAll('[data-play-film]')){
    const item=entries[Number(node.dataset.playFilm)];
    node.onclick=()=>{
      const record=loadTape(item.key);
      if(record)open(record);else confirm(item,true);
    };
    if(focus===item.key){
      node.focus({preventScroll:true});node.scrollIntoView({block:'nearest'});
    }
  }
  for(const node of box.querySelectorAll('[data-delete-film]')){
    node.onclick=()=>confirm(entries[Number(node.dataset.deleteFilm)]);
  }
}
export function attachBookmark(ctx){
  const row=$('review').parentElement;
  const btn=document.createElement('button');
  btn.id='keep-tape';btn.type='button';btn.className='btn';
  btn.title='Сохранить повтор на устройстве';btn.setAttribute('aria-label',btn.title);
  btn.innerHTML=bookmark;
  const pair=document.createElement('div');
  pair.className='film-pair';
  row.appendChild(pair);pair.append($('review'),btn);
  const note=document.createElement('p');
  note.className='film-result';note.hidden=true;note.setAttribute('role','status');
  row.appendChild(note);
  function confirm(){
    btn.disabled=true;btn.innerHTML=saved;
    btn.setAttribute('aria-label','Повтор сохранён');btn.title='Повтор сохранён';
    note.hidden=false;note.textContent='Сохранено на устройстве. Ищите запись в меню кубка на вкладке «Повторы».';
  }
  const last=ctx.lastFilm;
  if(last&&last.round===ctx.match.round&&savedTapes().some(t=>t.key===last.key))confirm();
  btn.onclick=()=>{
    if(ctx.closed||!ctx.match.finished)return;
    const result=saveTape(ctx);
    if(result.ok){
      ctx.lastFilm={round:ctx.match.round,key:result.key};
      confirm();
    }else{
      note.hidden=false;
      note.textContent=result.reason==='full'?'Сохранено '+archiveLimit+' повторов. Чтобы добавить новый, удалите один из них.':'Не удалось сохранить запись. Проверьте свободное место на устройстве.';
    }
  };
}

