// Из work: node qa27-lines.mjs. Проверяем позиции независимо от отрисовки.
import assert from 'node:assert/strict';
import {Match,flips} from '../board.js';
function turn(m,cell,ok=true){
 const event={type:'move',round:m.round,seq:m.seq,cell};
 assert.equal(m.apply(event,m.next),ok);
 return m;
}
function play(id,moves){
 const m=new Match(id);
 for(const cell of moves)turn(m,cell);
 return m;
}
function again(m){
 for(const who of [0,1])assert.ok(m.apply({type:'again',round:m.round},who));
 assert.equal(m.seq,0);assert.equal(m.next,1);
}
const seen=new Set(),ends=[0,0,0];
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function explore(m){
 const key=m.board.join();
 if(seen.has(key))return;
 seen.add(key);
 const tests=lines.filter(([a,b,c])=>m.board[a]>=0&&m.board[a]===m.board[b]&&m.board[b]===m.board[c]);
 const free=m.board.flatMap((c,i)=>c<0?[i]:[]);
 assert.equal(m.finished,!!tests.length||!free.length);
 assert.deepEqual(m.legal(),m.finished?[]:free);
 assert.deepEqual(new Set(m.line),new Set(tests.flat()));
 assert.equal(m.winner,tests.length?m.board[tests[0][0]]:null);
 if(m.finished)ends[m.winner??2]++;
 for(const cell of m.legal()){
  const child=Object.assign(new Match('xo'),m,{board:m.board.slice(),wins:m.wins.slice()});
  explore(turn(child,cell));
 }
}
explore(new Match('xo'));
assert.equal(seen.size,5478);assert.deepEqual(ends,[626,316,16]);
console.log('Крестики-нолики',seen.size,'позиций, исходы',ends);

for(const seq of [[0,1,1,2,3,2,2,3,4,3,3],[0,1,0,1,0,1,0],[0,6,1,6,2,6,3]]){
 for(const reverse of [false,true]){
  const m=play('four',seq.map(x=>reverse?6-x:x));
  assert.equal(m.winner,0);assert.equal(m.line.length,4);again(m);
  for(const x of seq)turn(m,x);
  assert.equal(m.winner,1);
 }
}
const full=play('four',[0,0,0,0,0,0]);turn(full,0,false);turn(full,7,false);
// Две легальные партии до самой последней ячейки. У победы приоритет над ничьей.
const draw42=play('four',[0,5,6,4,6,3,1,1,5,4,5,4,3,0,2,3,4,3,0,5,0,6,0,4,5,5,4,6,1,2,2,6,2,3,6,0,3,1,2,1,1,2]);
const win42=play('four',[1,5,3,1,6,2,3,1,3,6,1,2,6,2,2,3,5,1,0,5,5,4,4,0,6,5,4,6,0,1,3,0,2,4,6,5,4,2,0,3,0,4]);
for(const m of [draw42,win42]){assert.ok(m.finished);assert.equal(m.seq,42)}
assert.equal(draw42.winner,null);assert.equal(win42.winner,1);
console.log('Четыре в ряд. Обе диагонали, вертикали, горизонтали, полный столбец, последняя ячейка и реванш');
for(const step of [1,9,10,8]){
 const m=new Match('five'),start=step===8?8:0;
 const chain=Array.from({length:6},(_,i)=>start+i*step);
 for(const i of [0,1,3,4,5])m.board[chain[i]]=0;
 turn(m,chain[2]);assert.equal(m.winner,0);assert.deepEqual(new Set(m.line),new Set(chain));
}
const wrap=play('five',[7,40,8,43,9,47,10,57,11]);assert.ok(!wrap.finished);turn(wrap,7,false);
console.log('Пять в ряд. 6 камней по четырём осям и разрыв через границу');

const f=new Match('flip');assert.deepEqual(f.legal(),[19,26,37,44]);
f.board.fill(-1);
const dirs=[-9,-8,-7,-1,1,7,8,9];
for(const d of dirs){f.board[27+d]=1;f.board[27+2*d]=0}
assert.deepEqual(new Set(flips(f,27)),new Set(dirs.map(d=>27+d)));
turn(f,27);assert.ok(f.finished);assert.deepEqual(f.score,[17,0]);
const g=new Match('flip');g.board.fill(-1);g.board.splice(1,4,1,0,1,0);
assert.deepEqual(flips(g,0),[1]);
const tie=new Match('flip');tie.board.fill(-1);tie.board.splice(1,2,1,0);tie.board.splice(61,3,1,1,1);
turn(tie,0);assert.ok(tie.finished);assert.deepEqual(tie.score,[3,3]);assert.equal(tie.winner,null);
const match=new Match('flip');let pass=0;
while(!match.finished){
 const who=match.next;turn(match,match.legal()[0]);
 if(match.repeat){assert.equal(match.next,who);pass++}
}
assert.ok(pass>0);
console.log('Реверси. Захват по 8 направлениям, досрочный финал, ничья, пропусков',pass);

for(let seed=10;seed<=99;seed++){
 const m=new Match('pairs',seed),deck=m.deck.slice();
 assert.equal(m.legal().length,240);turn(m,0,false);turn(m,255,false);
 const pairs=Array.from({length:8},(_,v)=>deck.flatMap((x,i)=>x===v?[i]:[]));
 for(const [k,pair] of pairs.entries()){
  assert.equal(pair.length,2);
  if(k===4){turn(m,pair[0]*16+pairs[5][0]);assert.equal(m.turn,1);assert.deepEqual(m.score,[4,0]);}
  const code=pair[0]*16+pair[1];turn(m,code);turn(m,code,false);
  assert.equal(m.score[0]+m.score[1],k+1);
 }
 assert.ok(m.finished);assert.deepEqual(m.score,[4,4]);assert.equal(m.winner,null);
 again(m);assert.notDeepEqual(m.deck,deck);assert.equal(m.legal().length,240);
}
console.log('Пары. 90 колод, повторный выбор, смена игрока, ничья, реванш');
