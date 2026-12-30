import {ids,games} from './board.js';
import {packs} from './collection.js';
import {cover,colors} from './art.js';
import {scenery} from './skyline.js';
import * as device from './personal.js';

const $=id=>document.getElementById(id);
const icon=name=>`<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const clock='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const normalized=text=>text.trim().toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9]/g,'');
const aliases={
  run:'коридор лабиринт стенки стены quoridor',xo:'крестики нолики икс ноль иксики xo',hockey:'хоккей air hockey шайба',durak:'подкидной карты durak',
  fleet:'морской бой кораблики флот корабли',four:'4 в ряд',five:'5 в ряд',twenty:'21 очко блэкджек',chess:'chess',pairs:'мемори память',sos:'сос',rps:'кнб',
  draughts:'русские шашки дамки шашечки',kalah:'манкала',flip:'отелло',pig:'кубик кости 50',dice:'кубики 5 костей покер',
  pipes:'трубы водопровод',treasure:'пираты клад',mines:'мины бомбы',penalty:'футбол гол вратарь',hoops:'мяч кольцо баскет',golf:'гольф',
  bowling:'кегли шар',darts:'мишень дротик',trail:'змейка свет',echo:'повтори звуки',vaults:'замки',code:'шифр',garden:'фрукты ягоды',
  ataxx:'заражение',fox:'лиса гуси лисы',minigo:'го',isola:'пингвины лёд',tricks:'карты',flood:'краски цвета',boxes:'квадраты точки',sum:'15 сумма'
};
const wrongLayout='йцукенгшщзфывапролдячсмить';
const correctLayout=value=>value.replace(/[a-z]/g,c=>wrongLayout['qwertyuiopasdfghjklzxcvbnm'.indexOf(c)]);
function resembles(a,b){
  if(Math.abs(a.length-b.length)>1)return false;
  let i=0;
  while(i<a.length&&a[i]===b[i])i++;
  if(i===a.length)return true;
  if(a.length!==b.length)return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
  return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
const lookup=new Map();
function fields(id){
  if(!lookup.has(id)){
    const terms=games[id][0]+' '+(aliases[id]||'');
    lookup.set(id,{title:normalized(games[id][0]),line:normalized(terms),words:terms.split(/[\s,\-]+/).map(normalized)});
  }
  return lookup.get(id);
}
const additions=new Set(packs.flatMap(pack=>Object.keys(pack.rules)));
const main=['run','durak','hockey','hoops','golf','chess','fleet','garden','tricks','four','xo','bowling','pipes'];
const slides=[
  ['run','Поставьте стены и обгоните соперника.'],
  ['hockey','Отбивайте шайбу в реальном времени.'],
  ['durak','Подкидывайте карты и берегите козыри.'],
  ['draughts','Бейте назад и проходите в дамки.'],
  ['chess','Поставьте мат королю соперника.'],
  ['fleet','Найдите все корабли соперника.']
];
let slide=0,filter='Все',section='',query='';
const category=['Все','Новые','Быстрые','Карты','Аркады','Тактика','На память'];
const shapes=[
 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
 'M12 2q1 9 10 10-9 1-10 10Q11 13 2 12 11 11 12 2Z',
 'M14 2 4 14h6l-1 8 11-13h-7z',
 'M10 3 21 5 18 21 7 19zM5 5l-3 1 2 12M14 9l2 3-3 2-1-3z',
 'M8 6h8c6 0 8 14 4 14l-5-4H9l-5 4C0 20 2 6 8 6ZM6 11h4m-2-2v4m7-1v.1m3-2v.1',
 'M5 4h3v3h3V4h3v3h3V4h2v6l-2 2 1 6 2 2H4l2-2 1-6-2-2zM7 12h10M6 17h12',
 'M12 19c-4 5-11-1-8-5-4-3-1-9 2-8 0-5 6-4 6-1 0-3 6-4 6 1 3-1 6 5 2 8 3 4-4 10-8 5V5M7 9q3 0 2 3m8-3q-3 0-2 3'
];
function results(){
  const source=section==='loved'?device.favorites().reverse():section==='recent'?device.recent():[...main,...ids.filter(i=>!main.includes(i))];
  const items=source.filter(g=>filter==='Все'||(filter==='Новые'?additions.has(g):games[g][1]===filter));
  if(!query)return items;
  const rank=g=>fields(g).title===query?0:fields(g).title.startsWith(query)?1:fields(g).title.includes(query)?2:3;
  const literal=items.filter(g=>fields(g).line.includes(query)).sort((a,b)=>rank(a)-rank(b));
  if(literal.length||query.length<3)return literal;
  const fixed=correctLayout(query);
  if(fixed!==query){
    const hits=items.filter(g=>fields(g).line.includes(fixed));
    if(hits.length)return hits;
  }
  if(query.length<4||query.length>28)return [];
  return items.filter(g=>{
    const f=fields(g);
    return resembles(query,f.title)||f.words.some(w=>w.length>=4&&resembles(query,w));
  });
}
function hero(){
  const [id,tag]=slides[slide], [name,genre,time]=games[id];
  return `<button data-game="${id}" class="run-hero hero-${id}" aria-label="Играть в ${name}">
    ${scenery(id)}<span class="banner-copy">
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
// Карточки не теряют фокус и не загружают заново рисунки при каждом свайпе.
const cards=new Map();
function renderShelf(order,loved){
  const shelf=$('shelf'),shown=new Set(order);
  for(const [id,card] of cards)if(card.isConnected&&!shown.has(id))card.remove();
  for(const [index,id] of order.entries()){
    let node=cards.get(id);
    if(!node){
      node=document.createElement('article');
      node.className='tile-card';
      node.style.setProperty('--tile',colors[id]);
      node.innerHTML=`<button class="game-cover" data-game="${id}">
        <span class="cover-img">${cover(id)}</span><strong>${games[id][0]}</strong>
        <span class="minutes">${clock}${games[id][2]}</span>
      </button>
      <button class="pin-game" data-pin="${id}">${icon('heart')}</button>`;
      cards.set(id,node);
    }
    const active=loved.includes(id),pin=node.lastElementChild;
    if(pin.getAttribute('aria-pressed')!==String(active)){
      pin.setAttribute('aria-pressed',String(active));
      pin.setAttribute('aria-label',(active?'Убрать из избранного':'В избранное')+' · '+games[id][0]);
    }
    if(shelf.children[index]!==node){
      node.style.setProperty('--order',index);
      shelf.insertBefore(node,shelf.children[index]||null);
    }
  }
}
export function catalog(){
  const items=results(),featured=filter==='Все'&&!section&&$('search-games').hidden;
  const featuredId=slides[slide][0];
  const loved=device.favorites();
  const saved=device.savedGames();
  if(featured&&$('feature').firstElementChild?.dataset.game!==featuredId)$('feature').innerHTML=hero();
  if(!featured)$('feature').replaceChildren();
  $('feature').hidden=!featured;
  $('resume-strip').hidden=!saved.length||!featured;
  const shelfKey=saved.map(s=>s.id).join('-');
  if($('resume-strip').dataset.key!==shelfKey){
    $('resume-strip').dataset.key=shelfKey;
    $('resume-strip').innerHTML=saved.map(s=>bookmark(s.id)).join('');
  }
  $('catalog-title').textContent=section==='loved'?'Избранное':section==='recent'?'Недавние':'Все игры';
  for(const id of ['loved','recent'])$(id).setAttribute('aria-pressed',String(section===id));
  if(!$('filters').children.length)$('filters').innerHTML=category.map((v,i)=>`<button data-type="${v}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${shapes[i]}"/></svg>${v}</button>`).join('');
  for(const button of $('filters').children)button.setAttribute('aria-pressed',String(button.dataset.type===filter));
  $('amount').textContent=items.length;
  $('random').disabled=items.length===0;
  $('no-results').hidden=!!items.length;
  $('no-results').querySelector('p').textContent=query||filter!=='Все'?'Ничего не нашли. Попробуйте другое название или категорию.':
    section==='loved'?'Нажмите на сердечко у любимой игры. Она появится здесь.':'Здесь появятся игры, в которые вы сыграете.';
  renderShelf(items.filter(g=>!featured||g!==featuredId),loved);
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
  const head=document.querySelector('.catalog-head');
  const reduced=()=>document.documentElement.classList.contains('still')||matchMedia('(prefers-reduced-motion:reduce)').matches;
  const setPinned=()=>{
    const pinned=!$('library').hidden&&scrollY>0&&head.getBoundingClientRect().top<=parseFloat(getComputedStyle(head).top)+1;
    head.classList.toggle('pinned',pinned);
    $('up-catalog').hidden=!pinned;
  };
  let scheduled=false;
  function checkHead(){
    if(!scheduled){
      scheduled=true;
      requestAnimationFrame(()=>{scheduled=false;setPinned()});
    }
  }
  window.addEventListener('scroll',checkHead,{passive:true});
  window.addEventListener('resize',checkHead,{passive:true});
  $('up-catalog').onclick=()=>window.scrollTo({top:0,behavior:reduced()?'instant':'smooth'});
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
  let x=null,y=0,ignore=0;
  const deck=$('feature');
  function changeSlide(index,dir=1){
    if(slide===index)return;
    deck.style.setProperty('--sgn',dir);
    slide=index;
    deck.innerHTML=hero();
    renderShelf(results().filter(g=>g!==slides[slide][0]),device.favorites());
  }
  function endDrag(){
    x=null;deck.classList.remove('is-scrubbing');
    deck.querySelector('.banner-stage')?.style.removeProperty('translate');
  }
  deck.addEventListener('touchstart',e=>{
    if(e.touches.length!==1){endDrag();return}
    x=e.touches[0].clientX;y=e.touches[0].clientY;
  },{passive:true});
  deck.addEventListener('touchmove',e=>{
    if(x===null||e.touches.length!==1)return;
    const dx=e.touches[0].clientX-x,dy=e.touches[0].clientY-y;
    if(Math.abs(dy)>12&&Math.abs(dx)<Math.abs(dy)){endDrag();return}
    if(Math.abs(dx)>10&&!reduced()){
      deck.classList.add('is-scrubbing');
      deck.querySelector('.banner-stage').style.translate=(24*Math.tanh(dx/100))+'px';
    }
  },{passive:true});
  deck.addEventListener('touchcancel',endDrag,{passive:true});
  deck.addEventListener('touchend',e=>{
    if(x===null||e.touches.length)return;
    const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
    endDrag();
    if(Math.abs(dx)>36&&Math.abs(dx)>1.5*Math.abs(dy)){
      ignore=performance.now()+350;
      const direction=dx<0?1:-1;
      changeSlide((slide+slides.length+direction)%slides.length,direction);
    }
  },{passive:true});
  deck.addEventListener('keydown',e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();
    const dir=e.key==='ArrowRight'?1:-1;
    changeSlide((slide+slides.length+dir)%slides.length,dir);
    deck.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  });
  $('library').onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn||btn.disabled||deck.contains(btn)&&performance.now()<ignore&&e.detail>0)return;
    const data=btn.dataset;
    if(data.game)lobby(data.game);
    else if(data.slide!==undefined){
      changeSlide(Number(data.slide),Number(data.slide)>slide?1:-1);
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

