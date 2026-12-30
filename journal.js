import {games,ids} from './board.js';
import {cover,colors} from './art.js';
import {medal} from './medals.js';
import {loadProfile} from './profile.js';
import {mountCollection} from './cinema.js';
import {option,setOption,stats,trainingStats} from './personal.js';

const $=id=>document.getElementById(id);
const icon=name=>`<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const marks={
 first:['Первый шаг','Завершите первую партию в любом режиме.'],
 rematch:['Реванш','Сыграйте ещё один раунд той же партии до конца.'],
 duo:['Дуэль','Обыграйте друга на двух устройствах.'],
 variety:['Пятёрка','Завершите партии в пяти разных играх.'],
 online:['На связи','Завершите первую партию через интернет.'],
 ten:['Десятка','Сыграйте десять партий в любых режимах.'],
 hard:['Тактик','Обыграйте сильного бота.'],
 streak:['Три звезды','Выиграйте три партии подряд у друга на двух устройствах.'],
 fifty:['Коллекционер','Доведите до конца 50 партий.'],
 all:['Чемпион','Завершите хотя бы одну партию в каждой из 50 игр.']
};
const labels=Object.keys(marks);
const sum=list=>list.reduce((n,x)=>n+x,0);
const amount=(n,one,few,many)=>n+' '+(n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?few:many);
const rounds=n=>amount(n,'партия','партии','партий');
const totals=p=>Math.max(p.total,stats()[0]+sum(trainingStats(false))+sum(trainingStats(true)));
function seen(){
  return option('seenMedals').split(',').filter(k=>labels.includes(k));
}
export function flagJournal(){
  const button=$('journal');
  if(!button)return;
  const old=seen(),awards=loadProfile().awards;
  const fresh=labels.some(id=>awards[id]&&!old.includes(id));
  button.classList.toggle('has-news',fresh);
  button.setAttribute('aria-label',fresh?'Новые награды и статистика':'Награды и статистика');
}
export function rewardLink(ids){
  if(!ids?.length)return '';
  return `<button type="button" class="unlock-row" id="earned-now">
    ${medal(ids[0])}
    <span><small>${ids.length===1?'Новая награда':amount(ids.length,'новая награда','новые награды','новых наград')}</small>
      <b>${marks[ids[0]][0]}${ids.length>1?' +'+(ids.length-1):''}</b></span>${icon('next')}
   </button>`;
}
function progress(key,profile,total){
  const n=Object.keys(profile.games).length;
  const [a,b]=({first:[total,1],online:[profile.online,1],streak:[profile.streak,3],rematch:[profile.rematches,1],ten:[total,10],fifty:[total,50],variety:[n,5],all:[n,50]})[key]||[0,1];
  if(profile.awards[key])return [b,b];
  return [Math.min(a,b),b];
}
const bar=(a,b)=>`<span class="medal-track" aria-hidden="true"><i style="width:${(100*a/b).toFixed(2)}%"></i></span>`;
function awardsPanel(profile,total,unread){
  const count=Object.keys(profile.awards).length;
  return `<div class="cup-overview">
     <span><small>Открыто наград</small><strong>${count} <em>из ${labels.length}</em></strong></span>
     <span><small>Всего партий</small><strong>${total}</strong></span>
     ${bar(count,labels.length)}
    </div>
    <div class="medals">${labels.map(key=>{
      const open=!!profile.awards[key],[a,b]=progress(key,profile,total);
      const note=open?'Открыто':b>1?a+' из '+b:'Как получить';
      return `<button type="button" data-medal="${key}" class="medal-item ${open?'earned':'locked'}" aria-label="${marks[key][0]}. ${note}">
        ${unread.includes(key)?'<i class="unseen" aria-hidden="true"></i>':''}
        ${medal(key,!open)}<b>${marks[key][0]}</b><small>${note}</small>
      </button>`;
    }).join('')}</div>
    <p class="journal-hint">Нажмите на медаль, чтобы узнать условие. Награды хранятся на этом устройстве.</p>`;
}
const row=(name,values)=>`<tr><th scope="row">${name}</th>${values.map(v=>`<td>${v}</td>`).join('')}</tr>`;
function gameRecord(id,item){
  const {duo,easy,hard,local}=item;
  const multiple=sum(duo)+sum(easy)+sum(hard);
  return `<details class="record-game"><summary>
    <span class="ticket-art" style="--tile:${colors[id]}">${cover(id)}</span>
    <span><strong>${games[id][0]}</strong><small>${rounds(item.total)}</small></span>${icon('next')}
   </summary>
   <div>
     ${multiple?`<table aria-label="Результаты по режимам">
       <thead><tr><th scope="col">С кем</th><th scope="col">Победы</th><th scope="col">Ничьи</th><th scope="col">Поражения</th></tr></thead>
       <tbody>${sum(duo)?row('Друг',duo):''}${sum(easy)?row('Лёгкий бот',easy):''}${sum(hard)?row('Сильный бот',hard):''}</tbody>
     </table>`:''}
     ${local?`<p>На одном экране · ${rounds(local)}</p>`:''}
   </div></details>`;
}
function historyPanel(p,total){
  const list=Object.keys(p.games).sort((a,b)=>p.games[b].last-p.games[a].last);
  const old=total-p.total;
  return `<div class="cup-overview">
      <span><small>Игр опробовано</small><strong>${list.length} <em>из ${ids.length}</em></strong></span>
      <span><small>Побед подряд</small><strong>${p.best}</strong></span>
      ${bar(list.length,ids.length)}</div>
    ${list.length?`<p class="journal-hint">Лучший результат серии учитывает партии с другом на двух устройствах. Нажмите на игру для подробностей.</p>
       ${list.map(id=>gameRecord(id,p.games[id])).join('')}`:`<div class="empty-record">${medal('first')}<b>Здесь появятся результаты</b><p>Завершите партию, чтобы увидеть статистику по игре.</p></div>`}
    ${old>0?`<p class="journal-hint">В прежних версиях сыграно ${old}. Эти партии входят в общий счёт. Названия игр тогда не сохранялись.</p>`:''}`;
}
export function journal(dialog,key,back,open,focusKey){
  const profile=loadProfile(),total=totals(profile),awards=Object.keys(profile.awards),old=seen();
  const unread=awards.filter(k=>!old.includes(k));
  function mark(keys){
    setOption('seenMedals',Array.from(new Set([...seen(),...keys])).join(','));
    flagJournal();
  }
  function detail(id,goBack){
    const earned=!!profile.awards[id],[a,b]=progress(id,profile,total);
    if(earned)mark([id]);
    const [label,requirement]=marks[id];
    dialog('Награда',`<div class="medal-detail">
      <div class="trophy-sky">${medal(id,!earned)}</div>
      <h3>${label}</h3>
      <b class="status-medal">${earned?'Награда открыта':b>1?a+' из '+b:'Пока не открыта'}</b>
      <p>${requirement}</p>
      ${!earned&&b>1?bar(a,b):''}
      <button id="all-medals" class="btn primary">Все награды</button>
      ${goBack?'<button id="back-medals" class="link">К итогам партии</button>':''}
     </div>`);
    $('all-medals').onclick=()=>panel(false,id);
    if(goBack)$('back-medals').onclick=goBack;
  }
  function panel(history=false,focus='',library=false){
    if(!history&&!library)mark(awards);
    dialog('Мои игры',`<div class="journal-view">
      <div class="switch ${open?'film-tabs':''}" role="group" aria-label="Личные результаты">
        <button id="medal-tab" aria-pressed="${!history&&!library}">Награды</button>
        <button id="record-tab" aria-pressed="${history}">Статистика</button>
        ${open?`<button id="films-tab" aria-pressed="${library}">Повторы</button>`:''}
      </div>
      ${library?'<div id="saved-films"></div>':history?historyPanel(profile,total):awardsPanel(profile,total,unread)}
      ${back?'<button id="back-medals" class="btn">К итогам партии</button>':''}
    </div>`);
    if(back)$('back-medals').onclick=back;
    $('medal-tab').onclick=()=>{if(history||library)panel(false)};
    $('record-tab').onclick=()=>{if(!history)panel(true)};
    if(open)$('films-tab').onclick=()=>{if(!library)panel(false,'',true)};
    if(library){
      mountCollection({dialog,open,focus,back:id=>panel(false,id,true)});
      return;
    }
    for(const node of $('dialogbody').querySelectorAll('[data-medal]'))node.onclick=()=>detail(node.dataset.medal,back);
    if(focus){
      const button=$('dialogbody').querySelector('[data-medal="'+focus+'"]');
      button?.focus({preventScroll:true});button?.scrollIntoView({block:'nearest'});
    }
  }
  if(key&&Object.hasOwn(marks,key))detail(key,back);else panel(false,focusKey,!!focusKey);
}
