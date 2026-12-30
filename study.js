import {games,Match} from './board.js';
import {studies} from './lessons.js';
import {mark} from './school-art.js';
import {statNames} from './library.js';
import {paintTable,badge} from './table.js';
import {colors} from './art.js';
import {option} from './personal.js';
import {rinkSchool} from './hockey.js';

const $=id=>document.getElementById(id);
const art=name=>`<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const play='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 4v16l13-8Z"/></svg>';
const hold='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5v14m8-14v14" stroke-width="4"/></svg>';
const actionIcon=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 9l-1-4 18-3 1 4-18 3m4-4 3 3m4-4 3 3M10 12l5 3-5 3Z"/></svg>`;
const counter={pairs:'Пары',draughts:'Шашки',boxes:'Квадраты',kalah:'Камни',flip:'Фишки',run:'Стен',...statNames};
const labels=id=>id==='xo'?['Крестики','Нолики']:id==='chess'?['Белые','Чёрные']:
  ['durak','penalty','rps','twenty','tricks','domino','fleet','sum','pig','dice','sos'].includes(id)?['Вы','Друг']:['Коралл','Мята'];
export function lessonButton(id){
  const iceGame=id==='hockey';
  if(!iceGame&&!studies[id])return '';
  return `<button type="button" class="school-link" id="learn">${actionIcon}
    <span><b>${iceGame?'Потренировать удары':'Разбор по ходам'}</b><small>${iceGame?'Броски в пустые ворота':studies[id].title}</small></span>${art('next')}
  </button>`;
}

// Каждый кадр строится заново на настоящем движке. В журнал партий и
// локальные сохранения учебные позиции не попадают.
export function position(id,index){
  const lesson=studies[id],m=new Match(id,lesson.seed);
  let actor;
  const advance=cell=>{
    actor=m.turn;
    if(!m.apply({type:'move',seq:m.seq,round:0,cell},m.next))throw Error('Разбор '+id+', ход '+(m.seq+1));
  };
  lesson.setup.forEach(advance);
  for(let i=0;i<index;i++)advance(lesson.steps[i][0]);
  return {m,actor:index?actor:-1};
}
export function school(ctx,done){
  const id=ctx.match.id,lesson=studies[id],rink=id==='hockey';
  const game=$('game'),table=$('board'),panel=$('study-panel'),info=$('move-info');
  const advance=$('study-next'),prev=$('study-prev'),auto=$('study-play'),copy=$('study-note');
  let index=0,shadow,timer,playing=false,stopRink;
  const reduced=option('still')==='yes'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('playing').textContent=games[id][0];
  $('leave').innerHTML=art('back')+'Назад';
  $('turn').classList.remove('done','thinking');
  $('turn').textContent=rink?'Броски в пустые ворота':lesson.title;
  $('px').parentNode.setAttribute('aria-label','Разбор по ходам');
  $('round').textContent='Разбор';
  game.classList.remove('finished','awaiting-code');
  game.classList.add('studying');
  game.dataset.active='-1';game.dataset.title=id;
  game.style.setProperty('--tile',colors[id]);
  table.setAttribute('aria-label',games[id][0]+', учебное поле');
  table.replaceChildren();$('actions').replaceChildren();info.textContent='';
  table.onclick=table.onpointerdown=table.onpointermove=table.onpointercancel=table.onpointerup=null;
  for(const name of ['undo','paper-wait','ending','rematch-text','exchange','playback'])$(name).hidden=true;
  const n=lesson?.steps.length||0;
  if(rink){
    table.removeAttribute('style');
    stopRink=rinkSchool(table,info);
    $('practice-done').hidden=false;
    $('practice-done').onclick=done;
  }else{
    panel.hidden=false;
    table.setAttribute('inert','');
    for(const i of [0,1]){
      $(i?'mintname':'redname').textContent=labels(id)[i];
      $(i?'mint':'red').firstElementChild.outerHTML=badge(id,i);
    }
    $('study-bars').innerHTML=Array.from({length:n},()=>'<i></i>').join('');
    auto.onclick=()=>{
      if(playing){pause();return}
      if(index===n)draw(0);
      playing=true;toggle();
      queue();
    };
    prev.onclick=()=>{pause();draw(Math.max(0,index-1))};
    advance.onclick=()=>{pause();if(index===n)done();else draw(index+1)};
    document.addEventListener('keydown',keyDown);
    document.addEventListener('visibilitychange',onHidden);
    pause();draw(0);
  }
  function toggle(){
    auto.innerHTML=playing?hold:index===n?art('again'):play;
    const label=playing?'Приостановить':index===n?'Повторить разбор':'Смотреть автоматически';
    auto.title=label;auto.setAttribute('aria-label',label);
  }
  function pause(){clearTimeout(timer);playing=false;toggle()}
  function onHidden(){if(document.hidden)pause()}
  function queue(){
    clearTimeout(timer);
    timer=setTimeout(()=>{
      if(ctx.closed||!playing||document.hidden||$('modal').open){pause();return}
      draw(index+1);if(playing)queue();
    },Math.max(3400,copy.textContent.length*62));
  }
  function keyDown(e){
    if(ctx.closed||$('modal').open||e.altKey||e.ctrlKey||e.metaKey)return;
    const direction=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
    if(!direction)return;
    e.preventDefault();pause();draw(Math.max(0,Math.min(n,index+direction)));
  }
  function release(){
    if(!shadow)return;
    shadow.closed=true;clearTimeout(shadow.flipTimer);
    shadow.echo?.stopPreview?.();
    clearTimeout(shadow.echo?.timer);
  }
  function draw(next){
    const forward=next===index+1;
    index=next;release();
    const {m,actor}=position(id,index);
    shadow={match:m,study:true,forward,stale:true,host:true,side:0,local:false,training:false};
    game.dataset.active=String(actor);
    game.classList.toggle('finished',m.finished);
    for(const i of [0,1]){
      $(i?'mint':'red').classList.toggle('on',actor===i);
      const stat=$('stat'+i),unit=id==='minigo'&&!m.finished?'Камней':counter[id];
      stat.textContent=unit?unit+' '+(id==='run'?m.stock[i]:m.score[i]):'';
      stat.hidden=!stat.textContent;
    }
    $('px').textContent=index;
    $('po').textContent=n;
    $('px').parentNode.setAttribute('aria-label','Шаг '+index+' из '+n);
    paintTable(shadow,()=>{},()=>{});
    mark(table,m,actor,index);
    clearTimeout(shadow.flipTimer);
    info.textContent='';
    prev.disabled=!index;
    advance.innerHTML=(index===n?'К игре':index?'Дальше':'Первый ход')+art('next');
    copy.textContent=index?lesson.steps[index-1][1]:lesson.intro;
    if(!reduced)copy.animate?.([{opacity:0.4,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:225,easing:'ease-out'});
    Array.from($('study-bars').children).forEach((el,i)=>el.classList.toggle('on',i<index));
    if(index===n)pause();else toggle();
  }
  return {
    pause:()=>{if(!rink)pause()},
    close(){
      clearTimeout(timer);release();stopRink?.();
      document.removeEventListener('keydown',keyDown);
      document.removeEventListener('visibilitychange',onHidden);
      panel.hidden=$('practice-done').hidden=true;
      auto.onclick=prev.onclick=advance.onclick=$('practice-done').onclick=null;
      game.classList.remove('studying','finished');table.removeAttribute('inert');
      $('leave').innerHTML=art('back')+'Выйти';
    }
  };
}

