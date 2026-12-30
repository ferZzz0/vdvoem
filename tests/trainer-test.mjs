import assert from 'node:assert/strict';
import '../library.js';
import {Match,ids} from '../board.js';
import {bots,observe,decide,rewindable,rewind} from '../trainer.js';
let state=81234;
Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
const names=ids.filter(id=>id!=='hockey');
assert.deepEqual(Object.keys(bots).sort(),[...names].sort());
assert.equal(names.length,49);assert.equal(rewindable.size,28);
let played=0,steps=0,rewound=0;
function snapshot(m){
  return JSON.stringify(m,(key,v)=>v instanceof Map?[...v]:typeof v==='bigint'?String(v):v);
}
for(const id of names){
  const m=new Match(id,56),peer=new Match(id,56);
  for(let round=0;round<2;round++){
    const brains=[{},{}];
    while(!m.finished){
      const before=snapshot(m);
      assert.equal(before,snapshot(peer),id);
      assert.ok(m.seq<1100,id+' too long');
      for(const player of [0,1])observe(m,brains[player],player^m.x);
      const side=m.next;
      const cell=decide(m,side===1,brains[side]);
      assert.equal(snapshot(m),before,id+' mutated');
      const msg={type:'move',round,seq:m.seq,cell};
      assert.ok(m.legal().includes(cell),id+' '+cell);
      assert.ok(m.apply(msg,side)&&peer.apply(msg,side),id+' move');
      if(!m.finished&&m.seq<=4){
        const undo=rewind(m,m.seq-1);
        if(rewindable.has(id)){
          assert.equal(snapshot(undo),before,id+' undo');
          rewound++;
        }else assert.equal(undo,null);
      }
      steps++;
    }
    for(const player of [0,1])observe(m,brains[player],player^m.x);
    assert.equal(snapshot(m),snapshot(peer),id+' result');
    assert.equal(rewind(m,m.seq-1),null);
    played++;
    for(const p of [0,1]){
      const msg={type:'again',round};
      assert.ok(m.apply(msg,p)&&peer.apply(msg,p));
    }
    assert.equal(m.seq,0);assert.equal(m.round,round+1);
  }
}
const sos=new Match('sos');
sos.board[1]=sos.board[3]=0;
assert.equal(decide(sos,true,{}),27);
const sim=new Match('sim');
sim.board[0]=sim.board[1]=0;
assert.notEqual(decide(sim,true,{}),2);
console.log('Тренировка — '+names.length+' игр, '+played+' партий, '+steps+' ходов и '+rewound+' отмен');

