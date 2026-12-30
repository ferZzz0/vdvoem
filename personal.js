import {Match,ids} from './board.js';
import {recordRound,eraseProfile} from './profile.js';
import {playEffect,playOrbit,stopSounds} from './acoustic.js';

// Данные остаются на устройстве. Идентификаторы комнат, приглашения и чат не сохраняются.
const prefix='vd.';
// null означает отсутствие записи, undefined — хранилище не разрешило чтение.
function stored(key){
  try{return localStorage.getItem(prefix+key)}catch{return undefined}
}
function read(key,fallback){
  return stored(key)??fallback;
}
function write(key,value){
  try{
    if(value===null)localStorage.removeItem(prefix+key);
    else localStorage.setItem(prefix+key,value);
    return true;
  }catch{return false}
}
function list(key){
  return Array.from(new Set(read(key,'').split(',').filter(id=>ids.includes(id))));
}
export const favorites=()=>list('favorites');
export const recent=()=>list('recent');
export function toggleFavorite(id){
  const set=new Set(favorites());
  if(set.has(id))set.delete(id);else set.add(id);
  return write('favorites',[...set].join(','));
}
export function visit(id){write('recent',[id,...recent().filter(i=>i!==id)].join(','))}
export function option(key){return read(key,key==='theme'?'auto':key==='autosave'?'yes':'no')}
export function setOption(key,value){return write(key,value)}
function counters(key,length,raw=read(key,'')){
  const numbers=raw.split(',').map(Number);
  return Array.from({length},(_,i)=>Number.isSafeInteger(numbers[i])&&numbers[i]>=0?numbers[i]:0);
}
export const stats=()=>counters('scores',5);
const trainingKey=hard=>hard?'training.hard':'training.easy';
// Уровни хранятся отдельно. Порядок счётчиков — победы, ничьи, поражения.
export const trainingStats=hard=>counters(trainingKey(hard),3);
export function complete(ctx){
  const m=ctx.match;
  if(!m.finished)return;
  if(ctx.counted===m.round)return ctx.recorded;
  ctx.counted=m.round;
  ctx.earned=recordRound(ctx);
  const training=ctx.training===true;
  const key=training?trainingKey(ctx.hard):'scores',raw=stored(key);
  // Если прежний счёт прочитать не удалось, не затираем его единицей.
  if(raw===undefined)return ctx.recorded=false;
  const counts=counters(key,training?3:5,raw??'');
  const outcome=m.winner===null?1:m.winner===ctx.side?0:2;
  if(training)counts[outcome]++;
  else{
    counts[0]++;
    counts[ctx.local?1:2+outcome]++;
  }
  ctx.recorded=write(key,counts.join(','));
  return ctx.recorded;
}
export function clearHistory(){
  const ok=['scores','recent',trainingKey(false),trainingKey(true),'seenMedals'].map(key=>write(key,null)).every(Boolean);
  return eraseProfile()&&ok;
}

const saveKey=id=>'save1.'+id;
function parseSlot(id,raw){
  if(option('autosave')!=='yes'||id==='hockey'||!ids.includes(id))return null;
  try{
    const slot=JSON.parse(raw??'null');
    if(id==='fleet'&&slot?.size!==10)return null;
    if(!slot||slot.id!==id||typeof slot.moves!=='string'||slot.moves.length>50000||
       !Number.isInteger(slot.seed)||slot.seed<10||slot.seed>99||
       !Number.isSafeInteger(slot.round)||slot.round<0||!Number.isSafeInteger(slot.at)||
       !Array.isArray(slot.wins)||slot.wins.length!==2||
       !slot.wins.every(n=>Number.isSafeInteger(n)&&n>=0)||slot.wins[0]+slot.wins[1]>slot.round)return null;
    return slot;
  }catch{return null}
}
export const saved=id=>parseSlot(id,stored(saveKey(id)));
export const savedGames=()=>ids.map(saved).filter(Boolean).sort((a,b)=>b.at-a.at);
export function discard(id){
  const key=saveKey(id);
  // Некоторые хранилища запрещают удаление, но разрешают заменить запись.
  // JSON null в старых и новых версиях также означает пустую ячейку.
  return write(key,null)||write(key,'null');
}

// Сравниваем последнее прочитанное или записанное значение целиком, включая
// время. Отмена не должна удалить новую партию из соседней вкладки. Связь
// хранится вне Match, формат сохранений и коды ходов не меняются.
const versions=new WeakMap();
export function trackUndo(m,restored){
  const previous=versions.get(m);
  if(previous&&m.id===restored.id&&m.seed===restored.seed&&m.round===restored.round){
    versions.set(restored,previous);
  }
}
export function syncLocal(ctx){
  const m=ctx.match;
  ctx.saved=false;
  ctx.saveIssue='';
  if(!ctx.local||m.id==='hockey')return false;
  const enabled=stored('autosave');
  if(enabled!==undefined&&(enabled??'yes')!=='yes')return false;
  const key=saveKey(m.id),raw=stored(key);
  let previous=versions.get(m);
  if(enabled===undefined||raw===undefined){
    if(m.seq||previous?.history)ctx.saveIssue='Нет доступа к сохранениям. Проверьте настройки браузера.';
    return false;
  }
  if(!previous||previous.round!==m.round){
    // «Начать заново» оставляет прежнюю позицию до первого успешного хода.
    previous={round:m.round,raw,history:null};
    versions.set(m,previous);
  }
  if(previous.raw!==raw){
    ctx.saveIssue='Сохранение изменено в другой вкладке. Эта партия его не заменит.';
    return false;
  }
  if(!m.seq||m.finished){
    if(previous.history){
      if(!discard(m.id)){
        ctx.saveIssue='Не удалось удалить сохранение. В каталоге может остаться прежняя позиция.';
        return false;
      }
      versions.delete(m);
    }
    return m.finished;
  }
  // Продолжение и возврат к последней сохранённой позиции не требуют записи.
  if(previous.history===m.history){ctx.saved=true;return true}
  if(m.history.length>50000||m.seq>10000){
    ctx.saveIssue='Партия слишком длинная для сохранения. В каталоге может остаться прежняя позиция.';
    return false;
  }
  const size=m.id==='fleet'?10:undefined;
  const value=JSON.stringify({id:m.id,size,seed:m.seed,round:m.round,wins:m.wins,moves:m.history,at:Date.now()});
  if(!write(key,value)){
    ctx.saveIssue='Не удалось сохранить ход. Проверьте свободное место и доступ к памяти устройства.';
    return false;
  }
  versions.set(m,{round:m.round,raw:value,history:m.history});
  ctx.saved=true;
  return true;
}
export function saveLocal(m){
  return syncLocal({local:true,match:m});
}
// Повторно проверяем каждый ход через те же правила, что и при обычной игре.
export function restore(id){
  const raw=stored(saveKey(id)),slot=parseSlot(id,raw);
  if(!slot)return null;
  try{
    const m=new Match(id,slot.seed);
    m.round=slot.round;
    if(m.round)m.reset();
    const moves=slot.moves.split('.');
    if(moves.pop()!==''||!moves.length||moves.length>10000)return null;
    for(const move of moves){
      const cell=parseInt(move,36);
      if(move!==cell.toString(36)||!m.apply({type:'move',round:m.round,seq:m.seq,cell},m.next)||m.finished)return null;
    }
    m.wins=slot.wins;
    versions.set(m,{round:m.round,raw,history:m.history});
    return m;
  }catch{return null}
}

let ac;
export function listen(){
  if(option('sounds')!=='yes')return;
  try{
    ac??=new (window.AudioContext||window.webkitAudioContext)();
    if(ac.state!=='running')ac.resume().catch(()=>{});
  }catch{}
}
// В настройках звук изначально выключен. Без AudioContext все игры доступны.
export function feedback(event,id){
  if(!ac||ac.state!=='running'||option('sounds')!=='yes')return;
  try{return event==='orbit'?playOrbit(ac):playEffect(ac,event,id)}catch{}
}
export function quiet(){if(ac)try{stopSounds(ac)}catch{}}
