import * as device from './personal.js';
import {games} from './board.js';
const $=id=>document.getElementById(id);
const icon=name=>`<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const scheme=matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){
  const mode=device.option('theme');
  const night=mode==='night'||(mode!=='day'&&scheme.matches);
  document.documentElement.dataset.theme=night?'night':'day';
  document.querySelector('meta[name=theme-color]').content=night?'#101832':'#f6f7ff';
  document.documentElement.classList.toggle('still',device.option('still')==='yes');
}
applyTheme();
scheme.addEventListener?.('change',applyTheme);
window.addEventListener('pointerdown',device.listen,{passive:true,capture:true});
window.addEventListener('keydown',device.listen,{passive:true,capture:true});
export function bindSettings({showDialog,changed,version,resume}){
  const options=[['sounds','Звуки игры','Ходы, голы и сообщения'],['still','Меньше движения','Отключить декоративные анимации'],['autosave','Сохранять партии','На одном экране, по одной партии для каждой игры']];
  const themes=[['auto','Система'],['day','Светлая'],['night','Тёмная']];
  const settings=()=>{
    const [total,local,won,drawn,lost]=device.stats();
    const saves=device.savedGames();
    showDialog('Настройки',`<div class="settings">
      <h3>Оформление</h3>
      <div class="switch" role="group" aria-label="Оформление">${themes.map(([id,text])=>`<button data-theme-choice="${id}" aria-pressed="${id===device.option('theme')}">${text}</button>`).join('')}</div>
      ${options.map(([id,text,desc])=>`<button role="switch" class="setting" data-pref="${id}" aria-checked="${device.option(id)==='yes'}"><span>${text}<small>${desc}</small></span><i></i></button>`).join('')}
      <p class="errorline" id="store-error" hidden>Не удалось сохранить. Проверьте доступ к памяти устройства.</p>
      <h3>${icon('cup')}Ваши результаты</h3>
      <div class="summary"><span>Всего партий <b>${total}</b></span><span>На одном экране <b>${local}</b></span></div>
      <div class="record"><span><b>${won}</b>Победы</span><span><b>${drawn}</b>Ничьи</span><span><b>${lost}</b>Поражения</span></div>
      <small>Личный счёт учитывает только партии на двух устройствах.</small>
      ${saves.length?'<h3>Сохранённые партии</h3>'+saves.map(({id})=>`<div class="stored"><button class="link" data-load="${id}">${icon('play')}${games[id][0]}</button><button class="link" data-delete="${id}">Удалить</button></div>`).join(''):''}
      ${total||device.recent().length?'<button class="link" id="reset-history">Очистить историю и результаты</button>':''}
      <small class="version">Вдвоём · ${version} · Данные на этом устройстве</small>
    </div>`);
    const check=ok=>{
      $('store-error').hidden=ok;
      return ok;
    };
    $('dialogbody').querySelector('.settings').onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn)return;
      const {themeChoice,pref,load,delete:id}=btn.dataset;
      if(themeChoice&&check(device.setOption('theme',themeChoice))){
        applyTheme();
        for(const el of btn.parentElement.children)el.setAttribute('aria-pressed',String(btn===el));
      }
      if(pref){
        const enabled=device.option(pref)!=='yes';
        if(!check(device.setOption(pref,enabled?'yes':'no')))return;
        btn.setAttribute('aria-checked',String(enabled));applyTheme();
        if(pref==='sounds'&&enabled){device.listen();device.feedback('move')}
        if(pref==='autosave'){changed();settings()}
      }
      if(load){$('modal').close();resume(load)}
      if(id||btn.id==='reset-history'){
        showDialog(id?'Удалить партию?':'Очистить историю?',`<p>${id?'Удалится сохранение игры «'+games[id][0]+'» на этом устройстве.':'Недавние игры и результаты будут удалены с этого устройства. Избранное и сохранённые партии останутся.'}</p>
          <button class="btn primary" id="keep-data">Отмена</button><button id="confirm-delete" class="btn">Удалить</button>`);
        $('keep-data').onclick=settings;
        $('confirm-delete').onclick=()=>{
          const ok=id?device.discard(id):device.clearHistory();
          changed();settings();check(ok);
        };
      }
    };
  };
  $('preferences').onclick=settings;
}
