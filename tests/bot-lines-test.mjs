import assert from 'node:assert/strict';
import '../library.js';
import {Match} from '../board.js';
import {bots,observers} from '../bot-lines.js';

let seed=34197;
const random=Math.random;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const stamp=m=>JSON.stringify(m);
const step=(m,cell)=>assert.ok(m.apply({type:'move',round:m.round,seq:m.seq,cell},m.next));
const stats={};
function choose(m,hard,brain){
 const legal=m.legal(),initial=stamp(m);
 const mark=performance.now(),move=bots[m.id](m,Object.freeze(legal),hard,brain),dt=performance.now()-mark;
 assert.ok(Number.isInteger(move)&&legal.includes(move),[m.id,m.round,m.seq,move]);
 assert.equal(stamp(m),initial);
 (stats[m.id+'-'+Number(hard)]??=[]).push(dt);
 return move;
}
// Если соперник или наблюдатель заглянет под закрытую карту, тест сразу упадёт.
function view(m,observe){
 const allowed=observe?m.reveal:[];
 const deck=new Proxy(m.deck,{get(a,k){
  if(typeof k==='string'&&/^\d+$/.test(k))assert.ok(allowed.includes(+k),'Скрытая карта '+k);
  return a[k];
 }});
 return new Proxy(m,{get(a,k){return k==='deck'?deck:a[k]}});
}
function watch(m,brains){
 if(m.id!=='pairs')return;
 const before=stamp(m);
 for(const p of [0,1])observers.pairs(view(m,true),brains[p],p);
 assert.equal(stamp(m),before);
}
for(const hard of [false,true]){
 const m=new Match('pairs',59),brains=[{},{}];
 watch(m,brains);
 const a=0,b=m.deck.lastIndexOf(m.deck[a]);
 const i=m.deck.findIndex(x=>x!==m.deck[a]);
 const j=m.deck.findIndex(x=>x!==m.deck[a]&&x!==m.deck[i]);
 step(m,a*16+i);watch(m,brains);
 step(m,j*16+b);watch(m,brains);
 const match=bots.pairs(view(m,false),m.legal(),hard,brains[0]);
 assert.ok([a*16+b,b*16+a].includes(match));step(m,match);watch(m,brains);
 assert.equal(m.repeat,true);
}
function tactical(id,sequence,want){
 const m=new Match(id);
 for(const cell of sequence)step(m,cell);
 assert.equal(m.finished,false);
 for(const hard of [false,true])assert.equal(choose(m,hard,{}),want,id+' '+sequence);
}
tactical('xo',[0,3,1,4],2);
tactical('xo',[0,4,1],2);
tactical('four',[0,0,1,1,2],3);
tactical('four',[0,3,0,3,0,3],0);
tactical('four',[3,1,3,2,3],3);
tactical('five',[0,9,1,10,3,11,4,12],2);
tactical('five',[0,1,10,2,20,3,30],40);
tactical('five',[8,0,16,1,32,2,40],24);

// Сильные крестики-нолики не проигрывают ни при одном ответе второго игрока.
let paths=0;
function walk(history,side){
 const m=new Match('xo');
 for(const i of history)step(m,i);
 if(m.finished){assert.notEqual(m.winner,side^1);paths++;return}
 const legal=m.legal(),choices=m.turn===side?[bots.xo(m,legal,true,{})]:legal;
 for(const i of choices)walk([...history,i],side);
}
walk([],0);walk([],1);
for(let n=3;n<=6;n++){
 const m=new Match('echo');
 while(m.series.length<n)step(m,m.legal()[0]);
 let prev=0;
 for(const hard of [false,true]){
  let hits=0;
  for(let trial=0;trial<800;trial++){
   const k=choose(m,hard,{});
   if(m.series.every((v,i)=>((k>>>(2*i))&3)===v))hits++;
  }
  assert.ok(hits>prev&&hits<800);prev=hits;
 }
}
let rounds=0,turns=0;
for(const id of Object.keys(bots)){
 const max=id==='five'?5:id==='four'?12:40;
 for(let game=0;game<max;game++){
  const m=new Match(id,10+game),brains=[{},{}];
  for(let round=0;round<2;round++){
   assert.equal(m.round,round);assert.equal(m.next,round);
   watch(m,brains);
   while(!m.finished){
    const hard=game%3===0?m.next===1:game%3===1;
    const brain=brains[m.turn];
    let move;
    if(id==='pairs'){
     const before=stamp(m),legal=m.legal(),start=performance.now();
     move=bots.pairs(view(m,false),legal,hard,brain);
     (stats[id+'-'+Number(hard)]??=[]).push(performance.now()-start);
     assert.ok(legal.includes(move));assert.equal(stamp(m),before);
    }else move=choose(m,hard,brain);
    step(m,move);turns++;watch(m,brains);
    assert.ok(m.seq<=100,id+' затянулась');
   }
   rounds++;
   if(!round)for(const p of [1,0])assert.ok(m.apply({type:'again',round},p));
  }
 }
}
Math.random=random;
for(const [id,times] of Object.entries(stats)){
 times.sort((a,b)=>a-b);
 console.log(id,times.length,'среднее', (times.reduce((x,y)=>x+y,0)/times.length).toFixed(3),'мс, p95',times[Math.floor(.95*times.length)].toFixed(3),'мс, максимум',times.at(-1).toFixed(3),'мс');
}
console.log('Проверено',rounds,'партий,',turns,'ходов,',paths,'ветвей в крестиках-ноликах.');
