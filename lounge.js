import {ids,games} from './board.js';
import {packs} from './collection.js';
import {cover,colors} from './art.js';
import * as device from './personal.js';

const $=id=>document.getElementById(id);
const icon=name=>`<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const clock='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const normalized=text=>text.trim().toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9]/g,'');
const aliases={xo:'крестики нолики икс ноль',run:'коридор лабиринт',hockey:'хоккей air hockey шайба',durak:'подкидной карты',fleet:'морской бой кораблики',four:'4 в ряд',five:'5 в ряд',twenty:'21 очко',chess:'chess',pairs:'мемори память',sos:'сос',rps:'кнб'};
const additions=new Set(packs.flatMap(pack=>Object.keys(pack.rules)));
const main=['run','durak','hockey','hoops','golf','chess','fleet','garden','tricks','four','xo','bowling','pipes'];
const slides=[
  ['run','Поставьте стены и обгоните соперника.'],
  ['hockey','Отбивайте шайбу в реальном времени.'],
  ['durak','Подкидывайте карты и берегите козыри.'],
  ['chess','Поставьте мат королю соперника.'],
  ['fleet','Найдите все корабли соперника.']
];
let slide=0,filter='Все',section='',query='';
const category=['Все','Новые','Быстрые','Карты','Аркады','Тактика','На память'];
function results(){
  const source=section==='loved'?device.favorites().reverse():section==='recent'?device.recent():[...main,...ids.filter(i=>!main.includes(i))];
  return source.filter(g=>(filter==='Все'||(filter==='Новые'?additions.has(g):games[g][1]===filter))&&(!query||
    normalized(games[g][0]).includes(query)||normalized(aliases[g]||'').includes(query)));
}
function hero(){
  const [id,tag]=slides[slide], [name,genre,time]=games[id];
  return `<button data-game="${id}" class="run-hero hero-${id}" aria-label="Играть в ${name}">
    <span class="banner-copy">
      <span class="banner-tag">${genre} <i></i> ${time}</span>
      <strong>${name}</strong><span class="tagline">${tag}</span>
      <span class="play-hero">${icon('play')}Играть</span>
    </span>
    <span class="banner-stage">${cover(id)}</span></button>
    <div class="pager" role="group" aria-label="Выбор игры на обложке">${slides.map(([item],i)=>
      `<button aria-label="Показать ${games[item][0]}" aria-pressed="${slide===i}" data-slide="${i}"><i></i></button>`).join('')}</div>`;
}
function favorite(id){
  const on=device.favorites().includes(id);
  $('favorite').setAttribute('aria-pressed',String(on));
  $('favorite').setAttribute('aria-label',on?'Убрать из избранного':'Добавить в избранное');
  $('favorite').title=$('favorite').getAttribute('aria-label');
}
export function showDetails(id){
  favorite(id);
  $('game-time').innerHTML=clock+games[id][2];
  const slot=device.saved(id);
  $('resume').hidden=!slot;
  $('resume').innerHTML=slot?icon('play')+'Продолжить на одном экране':'';
  $('single').querySelector('span').textContent=slot?'Заново на одном экране':'На одном экране';
}
function bookmark(id){
  return `<button data-resume="${id}"><span class="saved-art" style="--tile:${colors[id]}">${cover(id)}</span>
    <span><small>Продолжить</small><strong>${games[id][0]}</strong></span>${icon('play')}</button>`
}
export function catalog(){
  const items=results(),featured=filter==='Все'&&!section&&$('search-games').hidden;
  const featuredId=slides[slide][0];
  const loved=device.favorites();
  const saved=device.savedGames();
  $('feature').innerHTML=featured?hero():'';
  $('feature').hidden=!featured;
  $('resume-strip').hidden=!saved.length||!featured;
  $('resume-strip').innerHTML=saved.map(s=>bookmark(s.id)).join('');
  $('catalog-title').textContent=section==='loved'?'Избранное':section==='recent'?'Недавние':'Все игры';
  for(const id of ['loved','recent'])$(id).setAttribute('aria-pressed',String(section===id));
  if(!$('filters').children.length)$('filters').innerHTML=category.map(v=>`<button data-type="${v}">${v}</button>`).join('');
  for(const button of $('filters').children)button.setAttribute('aria-pressed',String(button.dataset.type===filter));
  $('amount').textContent=items.length;
  $('random').disabled=items.length===0;
  $('no-results').hidden=!!items.length;
  $('no-results').querySelector('p').textContent=query||filter!=='Все'?'Ничего не нашли. Попробуйте другое название или категорию.':
    section==='loved'?'Нажмите на сердечко у любимой игры. Она появится здесь.':'Здесь появятся игры, в которые вы сыграете.';
  $('shelf').innerHTML=items.filter(g=>!featured||g!==featuredId).map((g,i)=>`<article class="tile-card" style="--tile:${colors[g]};--order:${i}">
    <button class="game-cover" data-game="${g}">
      <span class="cover-img">${cover(g)}</span><strong>${games[g][0]}</strong>
      <span class="minutes">${clock}${games[g][2]}</span>
    </button>
    <button class="pin-game" data-pin="${g}" aria-pressed="${loved.includes(g)}" aria-label="${loved.includes(g)?'Убрать из избранного':'В избранное'} · ${games[g][0]}">${icon('heart')}</button>
    </article>`).join('');
}
function openSearch(show){
  $('search-games').hidden=!show;
  $('search-toggle').setAttribute('aria-expanded',String(show));
  $('search-toggle').setAttribute('aria-label',show?'Закрыть поиск':'Найти игру');
  query=$('search-games').value='';
  if(show){section='';filter='Все'}
  catalog();
  if(show)$('search-games').focus({preventScroll:true});
  window.scrollTo(0,0);
}
export function setupCatalog({lobby,resume,notify,chosen}){
  const search=$('search-games');
  $('search-toggle').onclick=()=>openSearch(search.hidden);
  search.oninput=()=>{query=normalized(search.value);catalog()};
  search.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();openSearch(false);$('search-toggle').focus()}
    else if(e.key==='Enter'){search.blur();const items=results();if(items.length===1)lobby(items[0])}
  };
  const toggle=id=>{
    if(!device.toggleFavorite(id)){notify('Не удалось сохранить избранное на устройстве');return}
    const active=device.favorites().includes(id);
    favorite(id);
    if(section==='loved')catalog();
    const pin=$('shelf').querySelector('[data-pin="'+id+'"]');
    if(pin){
      pin.setAttribute('aria-pressed',String(active));
      pin.setAttribute('aria-label',(active?'Убрать из избранного':'В избранное')+' · '+games[id][0]);
    }
    notify(active?'Добавлено в избранное':'Удалено из избранного');
  };
  $('favorite').onclick=()=>toggle(chosen());
  $('resume').onclick=()=>resume(chosen());
  let x=0,y=0,ignore=0;
  const deck=$('feature');
  deck.addEventListener('touchstart',e=>{
    if(e.touches.length!==1){x=null;return}
    x=e.touches[0].clientX;y=e.touches[0].clientY;
  },{passive:true});
  deck.addEventListener('touchend',e=>{
    if(x===null||e.touches.length)return;
    const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
    if(Math.abs(dx)>50&&Math.abs(dx)>1.5*Math.abs(dy)){
      ignore=performance.now()+350;
      slide=(slide+slides.length+(dx<0?1:-1))%slides.length;
      catalog();
    }
  },{passive:true});
  $('library').onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn||btn.disabled||performance.now()<ignore)return;
    const data=btn.dataset;
    if(data.game)lobby(data.game);
    else if(data.slide!==undefined){
      slide=Number(data.slide);
      catalog();
      if(e.detail===0)deck.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    }
    else if(data.pin)toggle(data.pin);
    else if(data.resume)resume(data.resume);
    else if(data.type){filter=data.type;catalog();window.scrollTo(0,0)}
    else if(['loved','recent','reset-filter'].includes(btn.id)){
      section=section===btn.id||btn.id==='reset-filter'?'':btn.id;
      filter='Все';openSearch(false);
    }
    else if(btn.id==='random'){
      const items=results();
      if(items.length)lobby(items[Math.floor(Math.random()*items.length)]);
    }
  };
}

