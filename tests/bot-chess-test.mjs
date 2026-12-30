import assert from 'node:assert/strict';
import '../library.js';
import {Match} from '../board.js';
import {bots} from '../bot-chess.js';

const lane=v=>v.from+v.to+(v.promotion||'');
function step(m,i){
  const cell=typeof i==='string'?m.moves.findIndex(v=>lane(v)===i):i;
  assert.ok(m.apply({type:'move',round:m.round,seq:m.seq,cell},m.next),m.id+' '+m.seq+' '+i);
}
function match(id,line){
  const m=new Match(id,56);
  for(const i of typeof line==='string'?line.split(' '):line)step(m,i);
  return m;
}
function freeze(o){
  if(o&&typeof o==='object'&&!Object.isFrozen(o)){
    Object.freeze(o);
    for(const child of Object.values(o))freeze(child);
  }
}
const timings={chess:[[],[]],minigo:[[],[]]};
function decide(m,hard,brain={},protect=true){
  const before=protect?structuredClone(m):null;
  const legal=Object.freeze(m.legal());
  const t=performance.now();
  const i=bots[m.id](m,legal,hard,brain);
  timings[m.id][+hard].push(performance.now()-t);
  assert.ok(Number.isInteger(i)&&legal.includes(i),m.id+' '+i+' '+m.seq);
  if(protect)assert.deepEqual(structuredClone(m),before);
  return i;
}

for(const hard of [false,true]){
  let m=match('chess','f2f3 e7e5 g2g4');
  step(m,decide(m,hard));
  assert.equal(m.winner,1,'Мат в один ход');
  m=match('chess','e2e4 e7e5 d1h5 b8c6 f1c4');
  step(m,decide(m,hard));
  assert.ok(!m.chess.moves().some(v=>v.endsWith('#')),'Защита от детского мата');
  m=match('chess','e2e4 d7d5 e4d5 d8d5 b1c3');
  step(m,decide(m,hard));
  assert.ok(!m.moves.some(v=>v.captured==='q'),'Защита ферзя');
  m=match('chess','e2e4 e7e5 d1h5 g8f6 h5f7');
  const take=decide(m,hard);
  assert.equal(m.moves[take].captured,'q','Взятие незащищённого ферзя');
  m=match('chess','a2a4 b7b5 a4b5 a7a6 b5a6 h7h6 a6a7 h6h5');
  assert.equal(lane(m.moves[decide(m,hard)]),'a7b8q','Взятие с превращением');
  m=match('chess','e2e4 e7e5 g1f3 b8c6 f1c4 g8f6');
  assert.equal(lane(m.moves[decide(m,hard)]),'e1g1','Рокировка');
  // Белые остались без ферзя. Возврат коня даёт ничью сразу, даже если
  // бот подключился только сейчас и не накопил собственной истории.
  m=match('chess','e2e4 e7e5 d1h5 g8f6 h5f7 e8f7 a2a3 b8c6 b1c3 c6b8 c3b1 b8c6 b1c3 c6b8');
  const draw=decide(m,hard);
  assert.equal(lane(m.moves[draw]),'c3b1','Спасение троекратным повторением');
  step(m,draw);assert.ok(m.finished);assert.equal(m.winner,null);
  // В этой позиции обычный вызов fen() в chess.js временно меняет историю.
  m=match('chess','e2e4 a7a6 e4e5 d7d5');
  assert.ok(m.moves.some(v=>v.enPassant));
  freeze(m);
  const brain={};
  assert.equal(decide(m,hard,brain),decide(m,hard,brain));
  for(const [path,correct] of [
    [[0,2,1,7,48],8],                 // снятие группы
    [[1,2,7,14,48,8,47],0],           // одновременное снятие двух групп
    [[0,1,7,2,48,8],14],              // спасение своей группы
    [[1,41,7,47,24,49],49]            // второй пас при выигранной площади
  ]){
    m=match('minigo',path);
    freeze(m);
    assert.equal(decide(m,hard),correct);
  }
  m=match('minigo',[9,10,15,18,23,24,48,16,17]);
  assert.notEqual(decide(m,hard),16,'Нельзя сразу отыграть ко');
  m=match('minigo',[49]);
  assert.notEqual(decide(m,hard),49,'Не соглашаться на ничью на пустом поле');
}

for(const id of ['chess','minigo']){
  let count=0,longest=0;
  for(const levels of [[true,false],[true,true],[false,false]]){
    const m=new Match(id,56),brains=[{},{}];
    for(let round=0;round<2;round++){
      assert.equal(m.round,round);assert.equal(m.next,round);
      while(!m.finished){
        assert.ok(m.seq<400,id+' слишком долгая партия');
        const side=m.next;
        const i=decide(m,levels[side],brains[side],m.seq%12===0);
        step(m,i);
      }
      count++;longest=Math.max(longest,m.seq);
      if(round===0){
        for(const p of [0,1])assert.ok(m.apply({type:'again',round},p));
        assert.equal(m.seq,0);assert.equal(m.history,'');
      }
    }
  }
  console.log(id,'полных партий',count,'самая длинная',longest);
  for(const [level,times] of timings[id].entries()){
    const avg=times.reduce((a,b)=>a+b)/times.length;
    times.sort((a,b)=>a-b);
    console.log(level?'Сильный':'Лёгкий','решений',times.length,'среднее',avg.toFixed(2),'мс, 95-й процентиль',times[Math.floor(.95*times.length)].toFixed(2),'мс');
  }
}
