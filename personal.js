import {Match,ids} from './board.js';

// Данные остаются на устройстве. Идентификаторы комнат, приглашения и чат не сохраняются.
const prefix='vd.';
function read(key,fallback){
  try{return localStorage.getItem(prefix+key)??fallback}catch{return fallback}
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
function counters(key,length){
  const numbers=read(key,'').split(',').map(Number);
  return Array.from({length},(_,i)=>Number.isSafeInteger(numbers[i])&&numbers[i]>=0?numbers[i]:0);
}
export const stats=()=>counters('scores',5);
const trainingKey=hard=>hard?'training.hard':'training.easy';
// Уровни хранятся отдельно. Порядок счётчиков — победы, ничьи, поражения.
export const trainingStats=hard=>counters(trainingKey(hard),3);
export function complete(ctx){
  const m=ctx.match;
  if(!m.finished||ctx.counted===m.round)return;
  ctx.counted=m.round;
  const outcome=m.winner===null?1:m.winner===ctx.side?0:2;
  if(ctx.training===true){
    const counts=trainingStats(ctx.hard);
    counts[outcome]++;
    write(trainingKey(ctx.hard),counts.join(','));
    return;
  }
  const counts=stats();
  counts[0]++;
  if(ctx.local)counts[1]++;
  else counts[2+outcome]++;
  write('scores',counts.join(','));
}
export function clearHistory(){
  return ['scores','recent',trainingKey(false),trainingKey(true)].map(key=>write(key,null)).every(Boolean);
}

const saveKey=id=>'save1.'+id;
export function saved(id){
  if(option('autosave')!=='yes'||id==='hockey'||!ids.includes(id))return null;
  try{
    const slot=JSON.parse(read(saveKey(id),'null'));
    if(id==='fleet'&&slot?.size!==10)return null;
    if(!slot||slot.id!==id||typeof slot.moves!=='string'||slot.moves.length>50000||
       !Number.isInteger(slot.seed)||slot.seed<10||slot.seed>99||
       !Number.isSafeInteger(slot.round)||slot.round<0||!Number.isSafeInteger(slot.at)||
       !Array.isArray(slot.wins)||slot.wins.length!==2||
       !slot.wins.every(n=>Number.isSafeInteger(n)&&n>=0)||slot.wins[0]+slot.wins[1]>slot.round)return null;
    return slot;
  }catch{return null}
}
export const savedGames=()=>ids.map(saved).filter(Boolean).sort((a,b)=>b.at-a.at);
export const discard=id=>write(saveKey(id),null);
export function saveLocal(m){
  if(m.finished)return discard(m.id);
  if(!m.seq||option('autosave')!=='yes'||m.id==='hockey'||m.history.length>50000)return false;
  const size=m.id==='fleet'?10:undefined;
  return write(saveKey(m.id),JSON.stringify({id:m.id,size,seed:m.seed,round:m.round,wins:m.wins,moves:m.history,at:Date.now()}));
}
// Повторно проверяем каждый ход через те же правила, что и при обычной игре.
export function restore(id){
  const slot=saved(id);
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
// Короткие, синтезируемые на устройстве звуки касания, удара и сообщения.
export function feedback(event){
  if(!ac||ac.state!=='running'||option('sounds')!=='yes')return;
  try{
    const [pitch,end,length]=({move:[460,155,.055],result:[260,870,.2],goal:[380,110,.14],chat:[820,590,.09]})[event];
    const osc=ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime;
    osc.type='sine';
    osc.frequency.setValueAtTime(pitch,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+length);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.linearRampToValueAtTime(.065,t+.004);
    gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(gain);gain.connect(ac.destination);osc.start(t);osc.stop(t+length+.01);
    osc.onended=()=>{osc.disconnect();gain.disconnect()};
  }catch{}
}
