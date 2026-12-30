import assert from 'node:assert/strict';
import '../library.js';
import {ids,Match} from '../board.js';
import {studies} from '../lessons.js';
import {position} from '../study.js';
assert.deepEqual(Object.keys(studies).sort(),ids.filter(id=>id!=='hockey').sort());
let shown=0,applied=0;
const state=m=>Object.fromEntries(Object.entries(m).filter(([,v])=>typeof v!=='function'));
for(const [id,q] of Object.entries(studies)){
  assert.ok(Number.isInteger(q.seed)&&q.seed>=10&&q.seed<=99);
  assert.ok(q.setup.length<=16&&q.steps.length>=3&&q.steps.length<=6);
  assert.ok(q.title.length<=29&&q.intro.length<=82);
  const match=new Match(id,q.seed);
  const play=cell=>{
    const actor=match.next;
    assert.ok(match.apply({type:'move',cell,round:0,seq:match.seq},actor),id+' ход '+match.seq);
    applied++;return actor;
  };
  q.setup.forEach(play);
  for(let i=0;i<=q.steps.length;i++){
    const actor=i?play(q.steps[i-1][0]):-1;
    const frame=position(id,i);
    assert.equal(frame.actor,actor);
    assert.deepEqual(state(frame.m),state(match));
    if(i>0)assert.ok(q.steps[i-1][1].trim().length>0&&q.steps[i-1][1].length<=75);
    shown++;
  }
  for(let i=q.steps.length;i>=0;i--){
    const {m}=position(id,i);
    assert.equal(m.seq,i+q.setup.length);
    assert.ok(match.history.startsWith(m.history));
  }
}
console.log('Разборы',Object.keys(studies).length,'игр',shown,'позиций',applied,'ходов, прямая и обратная перемотка');

