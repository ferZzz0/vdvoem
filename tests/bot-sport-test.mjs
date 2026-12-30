import assert from 'node:assert/strict';
import '../library.js';
import {Match} from '../board.js';
import {bots} from '../bot-sport.js';

assert.deepEqual(Object.keys(bots).sort(),['bowling','curling','darts','hoops','penalty','rps']);
const secret=id=>id==='penalty'||id==='rps';
const visible=new Set(['seed','round','seq','turn','kicks','result']);
function hide(m){
 // Ни pending, ни last, ни history, ни любой другой источник закрытого хода.
 return new Proxy(m,{get(target,key){
  assert(visible.has(key),'Соперник прочитал поле '+String(key));
  return target[key];
 }});
}
let rounds=0,steps=0;
function move(m,cell){
 const seq=m.seq;
 assert(m.apply({type:'move',seq,round:m.round,cell},m.next));
 assert.equal(m.seq,seq+1);
 assert(m.seq<128,m.id+' — затянувшаяся игра');
 steps++;
}
function playPair(id,seed,policy){
 const m=new Match(id,seed);
 for(let round=0;round<2;round++){
  assert.equal(m.next,round);
  const brains=[{},{}];
  while(!m.finished){
   const side=m.next,hard=policy.level(side);
   if(hard===null){move(m,seed%3);continue}
   const legal=Object.freeze(m.legal()),brain=brains[side],bot=bots[id];
   const state=secret(id)?hide(m):m,check=seed<15;
   const before=check?structuredClone(m):null;
   const cell=bot(state,legal,hard,brain);
   assert(Number.isInteger(cell)&&legal.includes(cell),id+' — ошибочный ход '+cell);
   if(check){
    assert.equal(bot(state,legal,hard,brain),cell,'Повторный запрос того же хода');
    assert.deepEqual(structuredClone(m),before,id+' — изменение позиции во время выбора');
    if(secret(id)&&m.seq%2){
     const shadow=Object.assign(Object.create(Object.getPrototypeOf(m)),m);
     shadow.pending=shadow.last=(m.pending+1)%3;
     shadow.history=m.history.slice(0,-2)+shadow.pending+'.';
     assert.equal(bot(shadow,legal,hard,structuredClone(brain)),cell,'Зависимость от скрытого выбора');
    }
   }
   move(m,cell);
  }
  policy.finished(m);
  rounds++;
  if(!round){
   for(const p of [0,1])assert(m.apply({type:'again',round},p));
   assert.deepEqual(m.score,[0,0]);assert.equal(m.seq,0);assert(!m.finished);
  }
 }
}
for(const id of Object.keys(bots)){
 const wins=[0,0,0];
 for(let seed=10;seed<100;seed++)playPair(id,seed,{
  level:p=>!!p,
  finished:m=>{wins[m.winner??2]++}
 });
 assert(wins[0]>0&&wins[1]>0);
 if(!secret(id)){
  assert(wins[1]>wins[0],id+' — нет преимущества в точности');
  console.log(id+' · лёгкий '+wins[0]+', сильный '+wins[1]+', ничьи '+wins[2]);
 }else{
  // Привычки можно использовать только против предсказуемого игрока.
  const trained=[0,0];
  for(const hard of [false,true])for(let seed=10;seed<100;seed++)playPair(id,seed,{
   level:p=>p?hard:null,
   finished:m=>{if(m.winner===1)trained[+hard]++}
  });
  assert(trained[1]>trained[0]&&trained[1]<180);
  console.log(id+' · против постоянного выбора — лёгкий '+trained[0]+', сильный '+trained[1]+' из 180');
 }
}
console.log('Проверено '+rounds+' партий, включая '+rounds/2+' реваншей и '+steps+' ходов.');
