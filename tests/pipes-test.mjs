import assert from 'node:assert/strict';
import {Match,register} from '../board.js';
import {info,rules,render,colors,covers} from '../pipes.js';
register('pipes',info.pipes,rules.pipes);
assert.match(colors.pipes,/^#[a-f0-9]{6}$/i);
assert(!covers.pipes.includes('<svg'));
const msg=(m,cell)=>({type:'move',round:m.round,seq:m.seq,cell});
const apply=(m,i)=>assert(m.apply(msg(m,i),m.next));
// Проверяем каждое ребро контура в обход по часовой стрелке.
function square(b,j){
  const a=j+Math.floor(j/5),cycle=[a,a+1,a+7,a+6,a];
  return [1,2,3,0].every((d,k)=>b[cycle[k]]!==d&&b[cycle[k+1]]!==(d+2)%4);
}
const gains=(b,drops,i)=>{
  const copy=b.slice();copy[i]=(copy[i]+1)%4;
  return drops.flatMap((owner,j)=>owner<0&&square(copy,j)?[j]:[]);
};
const dex=new Match('pipes',123);
for(const bad of [36,4096,1.5,-1,'1',NaN])assert(!dex.apply(msg(dex,bad),dex.next));
assert(!dex.apply(msg(dex,0),1));
const winMove=dex.legal().find(i=>gains(dex.board,dex.drops,i).length);
const original=dex.board.slice();
for(let i=0;i<8;i++)apply(dex,winMove);
assert.deepEqual(dex.board,original);
assert.deepEqual(dex.score,[1,0]);
let seed=18,points=0,draws=0;
const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)};
for(let k=0;k<200;k++){
  const a=new Match('pipes',k),b=new Match('pipes',k);
  for(let round=0;round<2;round++){
    assert.deepEqual(a.board,b.board);
    assert.equal(a.next,round);
    assert(!a.drops.some((_,j)=>square(a.board,j)));
    assert(a.legal().filter(i=>gains(a.board,a.drops,i).length).length>=2);
    for(let t=0;t<24;t++){
      const legal=a.legal();
      assert.equal(legal.length,36);
      const scoring=legal.filter(i=>gains(a.board,a.drops,i).length);
      const moves=scoring.length?scoring:legal,i=moves[random(moves.length)];
      const expected=gains(a.board,a.drops,i),owners=a.drops.slice(),p=a.turn;
      expected.forEach(j=>owners[j]=p);
      const event=msg(a,i),who=a.next;
      assert(a.apply(event,who)&&b.apply(event,who));
      assert(!a.apply(event,who));
      assert.deepEqual(a.drops,owners);
      assert.deepEqual(a.changed,expected);
      assert.deepEqual(a.score,[0,1].map(side=>owners.filter(v=>v===side).length));
      assert.deepEqual(a.board,b.board);
      assert.deepEqual(a.score,b.score);
      assert.equal(a.finished,t===23);
    }
    assert.deepEqual(a.legal(),[]);
    assert(!a.apply(msg(a,0),a.next));
    const [red,green]=a.score;
    assert.equal(a.winner,red===green?null:(red>green?round:1-round));
    points+=red+green;draws+=Number(a.winner===null);
    const old=a.board;
    for(const side of [0,1])for(const m of [a,b])assert(m.apply({type:'again',round},side));
    assert.notDeepEqual(a.board,old);
    assert.deepEqual(a.score,[0,0]);
  }
}
const table={},aid={replaceChildren(){}},hint={},m=new Match('pipes');
const draw=lock=>render({ctx:{},m,table,aid,hint,wait:lock,lock,play:i=>apply(m,i),fresh:true});
const tap=i=>table.onclick({target:{closest:()=>({dataset:{play:String(i)}})}});
draw(true);tap(0);assert.equal(m.seq,0);
assert.equal(table.innerHTML.match(/ disabled/g).length,36);
draw(false);assert.equal(table.innerHTML.match(/data-play=/g).length,36);
assert.equal(table.innerHTML.match(/class="pipes-drop/g).length,25);
tap(m.legal().find(i=>gains(m.board,m.drops,i).length));draw(false);
assert.match(table.innerHTML,/pipes-new/);assert.match(hint.textContent,/Коралл \+1/);
console.log('Трубопровод. 400 партий, 9600 ходов на двух копиях. В среднем капель за партию',points/400,'ничьих',draws);
