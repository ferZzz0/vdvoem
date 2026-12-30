import assert from 'node:assert/strict';
import '../library.js';
import { Match } from '../board.js';
import { bones } from '../extra.js';
import { render } from '../more-ui.js';

const range=n=>Array.from({length:n},(_,i)=>i);
function move(m,cell){
  const msg={type:'move',round:m.round,seq:m.seq,cell};
  assert.equal(m.apply(msg,m.next),true);
}
// Все тройки чисел, независимо от расположения на сетке.
let triples=0;
for(const a of range(9))for(const b of range(a))for(const c of range(b)){
  const m=new Match('sum'),[u,v]=range(9).filter(i=>![a,b,c].includes(i));
  for(const x of [a,u,b,v,c])move(m,x);
  assert.equal(m.finished,a+b+c+3===15);
  if(m.finished){triples++;assert.equal(m.winner,0)}
}
assert.equal(triples,8);

// Перебираем все размещения двух S и одной O, включая перенос через край строки.
let words=0;
for(const a of range(25))for(const c of range(a)){
  const o=(a+c)/2;
  if(!Number.isInteger(o))continue;
  const straight=Math.max(Math.abs(a%5-c%5),Math.abs(Math.floor(a/5)-Math.floor(c/5)))===2;
  for(const order of [[a,c,25+o],[a,25+o,c],[25+o,c,a]]){
    const m=new Match('sos');
    for(const i of order)move(m,i);
    assert.equal(m.score[0],Number(straight));
    assert.equal(m.repeat,straight);
  }
  if(straight)words++;
}
assert.equal(words,48);
const eight=new Match('sos');
for(const d of [1,-1,4,-4,5,-5,6,-6]){move(eight,12+d+25);move(eight,12+2*d)}
const before=eight.score[0];move(eight,12);
assert.equal(eight.score[0]-before,8);
assert.equal(eight.line.length,24);
assert.equal(eight.next,0);

// Победа в «Костях до 50» только после записи, включая превышение цели.
for(const die of [2,3,4,5,6]){
  for(const take of [true,false]){
    const m=new Match('pig'),rolls=[die,1];
    m.score[0]=48;m.dice=()=>rolls.shift()-1;
    move(m,0);assert.equal(m.finished,false);
    move(m,Number(take));assert.equal(m.finished,take);
    assert.equal(m.score[0],take?48+die:48);assert.equal(m.bank,0);
    assert.equal(m.banked,take?die:0);assert.equal(m.burned,take?0:die);
    assert.equal(m.turn,1);
  }
}
for(const die of [1,2,3,4,5,6]){
  const m=new Match('pig'),table={classList:{add(){}}};
  m.dice=()=>die-1;move(m,0);
  render({m,ctx:{local:true,sel:null},table,aid:{},hint:{},fresh:true});
  assert.equal((table.innerHTML.match(/class="pg-wall/g)||[]).length,6);
  assert.equal((table.innerHTML.match(/class="dot-on"/g)||[]).length,die);
  assert.equal((table.innerHTML.match(/class="pg-pit"/g)||[]).length,21-die);
  assert.doesNotMatch(table.innerHTML,/NaN|undefined|Infinity/);
}

// Последняя кость из запаса, «рыба» с равенством или преимуществом по очкам.
const tile=(a,b)=>bones.findIndex(([l,r])=>a===l&&b===r);
for(const [right,winner] of [[tile(1,1),null],[tile(0,1),1],[tile(0,3),0]]){
  const m=new Match('domino');
  m.hands=[[tile(0,0)],[right]];m.chain=[[6,6]];m.deck=[tile(0,2)];
  assert.deepEqual(m.legal(),[56]);move(m,56);
  assert.ok(m.finished);assert.equal(m.winner,winner);
}
const dom=new Match('domino',23),ctx={local:true,sel:null},archive={isConnected:true},hint={};
while(dom.chain.length<5)move(dom,dom.legal()[0]);
render({m:dom,ctx,table:{classList:{add(){}},ownerDocument:{},querySelector:()=>archive},aid:{},hint});
await Promise.resolve();
const handoff=hint.textContent;
archive.open=true;archive.ontoggle();
assert.equal(hint.textContent,'На столе 5 · слева '+dom.chain[0][0]+' · справа '+dom.chain[4][1]);
archive.open=false;archive.ontoggle();
assert.equal(hint.textContent,handoff);

// Все 6⁵ бросков в каждой из пяти строк, эталон через отсортированные грани.
const dice=new Match('dice');
for(let n=0;n<6**5;n++){
  const combination=range(5).map(j=>1+Math.floor(n/6**j)%6);
  const sorted=[...combination].sort().join('');
  const unique=[...new Set(sorted)].join('');
  const values=[combination.reduce((a,b)=>a+b),/(.)\1.*(?!\1)(.)\2/.test(sorted)?15:0,
    /(.)\1\1/.test(sorted)?20:0,/1234|2345|3456/.test(unique)?25:0,
    unique.length===1?40:/(.)\1\1\1/.test(sorted)?30:0];
  for(const i of range(5)){
    dice.reset();move(dice,0);dice.dice=combination.slice();move(dice,32+i);
    assert.equal(dice.score[0],values[i],sorted+' строка '+i);
  }
}
console.log('Проверено 84 тройки, 48 линий SOS и 8 слов сразу, 10 исходов на финише, 3 варианта рыбы, 38 880 комбинаций и строк.');
