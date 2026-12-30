import assert from 'node:assert/strict';
import '../library.js';
import {Match,ids} from '../board.js';
import {decide,observe} from '../trainer.js';
import {timeline,reportCard} from '../recap.js';

let seed=60491;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
let total=0,replays=0;
function play(m,cell){
  assert.ok(m.apply({type:'move',round:m.round,seq:m.seq,cell},m.next),m.id);
}
function again(m){
  for(const p of [1,0])assert.ok(m.apply({type:'again',round:m.round},p));
}
const state=m=>JSON.stringify([m.history,m.turn,m.score,m.board,m.winner,m.finished]);
for(const id of ids){
  const m=new Match(id,71);
  for(const round of [0,1]){
    assert.equal(timeline(m),null);
    const brains=[{},{}],states=[],actors=[];
    while(!m.finished){
      assert.ok(m.seq<1100,id);
      states.push(state(m));
      for(const p of [0,1])observe(m,brains[p],p);
      const cell=id==='hockey'?[1,0,1,1,1,0,1][m.seq]:decide(m,m.next===1,brains[m.turn]);
      actors.push(id==='hockey'?cell:m.turn);
      play(m,cell);
    }
    const before=state(m),wins=m.wins.slice();
    states.push(before);
    const tape=timeline(m);
    assert.deepEqual(tape.actors,actors,id);
    assert.ok(tape.rows?.length>=2,id);
    const html=reportCard(m,tape,['Коралл','Мята'],'Итог');
    assert.doesNotMatch(html,/undefined|NaN|Infinity|\bnull\b/,id);
    assert.equal(html.includes('id="review"'),tape.playable);
    if(tape.playable)replays++;
    for(const n of [m.seq,0,Math.floor(m.seq/2),1,m.seq]){
      assert.equal(state(tape.seek(n)),states[n],id+'#'+n);
      assert.equal(state(m),before);
      assert.deepEqual(m.wins,wins);
    }
    total++;
    again(m);
  }
}
assert.equal(total,100);assert.equal(replays,98);
const run=new Match('run');
for(const i of [67,3,58,12,49,21,40,30,31,39,22,48,13,57,4])play(run,i);
assert.deepEqual(timeline(run).rows[0].values,[8,7]);
const xo=new Match('xo');
[0,4,1,3,2].forEach(i=>play(xo,i));
assert.deepEqual(timeline(xo).rows[1].values,[3,2]);
const hockey=new Match('hockey');
[1,0,1,1,1,0,1].forEach(i=>play(hockey,i));
assert.deepEqual(timeline(hockey).rows[1].values,[1,3]);
console.log('Итоги — '+total+' партий, проверено '+replays+' повторов и смена сторон');
