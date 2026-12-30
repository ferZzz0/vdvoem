import assert from 'node:assert/strict';
import '../library.js';
import {Match} from '../board.js';
import {bots} from '../bot-tactics.js';

const ids=['amazons','fox','misere','stairs','mill'];
const decisions=Object.fromEntries(ids.map(id=>[id,[[],[]]]));
function choose(m,hard,brain={}){
  const legal=Object.freeze(m.legal());
  assert.ok(legal.length);
  const before=structuredClone({...m});
  const start=performance.now();
  const code=bots[m.id](m,legal,hard,brain);
  decisions[m.id][+hard].push(performance.now()-start);
  assert.ok(Number.isInteger(code)&&legal.includes(code),m.id+' '+code);
  assert.deepEqual({...m},before,'Изменение состояния '+m.id);
  return code;
}
function play(m,cell){
  assert.ok(m.apply({type:'move',round:m.round,seq:m.seq,cell},m.next));
}
for(const hard of [false,true]){
  // Выбор между собственной тройкой и безопасными позициями.
  const x=new Match('misere');
  for(const v of [0,5,1,7])play(x,v);
  assert.notEqual(choose(x,hard),2);
  const a=new Match('amazons');
  a.board.fill(2);a.board[0]=a.board[1]=1;
  a.board[15]=a.board[34]=0;
  for(const i of [8,14,20,21,27,28])a.board[i]=-1;
  play(a,choose(a,hard));
  assert.equal(a.winner,0,'Амазонка должна закрыть последний выход');

  const s=new Match('stairs');
  s.heights[16]=2;s.heights[11]=3;
  play(s,choose(s,hard));
  assert.equal(s.winner,0,'Шаг на третий этаж');
  s.reset();
  s.heights[6]=2;s.heights[11]=3;
  play(s,choose(s,hard));
  assert.equal(s.heights[11],4,'Купол преграждает путь сопернику');

  const f=new Match('fox');
  f.board=f.board.map(v=>v===-2?-2:-1);
  f.board[28]=0;
  for(const i of [29,31,2,3,4,9])f.board[i]=1;
  f.geese=6;
  const memory={};
  play(f,choose(f,hard,memory));
  assert.equal(f.turn,0);
  play(f,choose(f,hard,memory));
  assert.equal(f.winner,0,'Последовательные прыжки');
  f.reset();f.turn=1;f.board=f.board.map(v=>v===-2?-2:-1);f.board[2]=0;
  for(const i of [3,4,9,16,17,18])f.board[i]=1;
  f.geese=6;
  play(f,choose(f,hard));
  assert.equal(f.winner,1,'Закрыть выход лисе');

  const mill=new Match('mill');
  for(const i of [0,8,1,11])play(mill,i);
  play(mill,choose(mill,hard));
  assert.equal(mill.capture,true,'Собрать тройку');
  play(mill,choose(mill,hard));
  assert.equal(mill.score[1],1);
  mill.reset();
  for(const i of [0,8,1])play(mill,i);
  assert.equal(choose(mill,hard),2,'Защититься от тройки');
}

for(const id of ids){
  const wins=[0,0,0];
  let longest=0;
  for(let seed=1;seed<=8;seed++){
    const m=new Match(id,seed);
    for(let round=0;round<2;round++){
      assert.equal(m.next,round);
      const brains=[{},{}];
      const strong=seed===1?[false,false]:seed===2?[true,true]:[false,true];
      while(!m.finished){
        assert.ok(m.seq<650,id+' длинная партия, seed '+seed+', раунд '+round);
        const code=choose(m,strong[m.next],brains[m.next]);
        play(m,code);
      }
      longest=Math.max(longest,m.seq);
      if(seed>2)wins[m.winner??2]++;
      if(!round)for(const p of [0,1])assert.ok(m.apply({type:'again',round},p));
    }
  }
  const report=decisions[id].map(ts=>({
    count:ts.length,mean:+(ts.reduce((a,b)=>a+b)/ts.length).toFixed(3),
    p95:+ts.sort((a,b)=>a-b)[Math.floor(.95*ts.length)].toFixed(3),
    max:+Math.max(...ts).toFixed(3)
  }));
  console.log(id,'длина до',longest,'лёгкий/сильный/ничьи',wins,'мс',report);
}
