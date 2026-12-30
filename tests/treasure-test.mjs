import assert from 'node:assert/strict';
import { Match, register } from '../board.js';
import { info, rules, render, covers, colors, statNames } from '../treasure.js';
register('treasure',info.treasure,rules.treasure);
assert.match(colors.treasure,/^#[a-fA-F0-9]{6}$/);
assert.match(covers.treasure,/<path/);
assert.doesNotMatch(covers.treasure,/<svg|undefined|NaN|https?:|href=/);
assert.equal(statNames.treasure,'Монет');
function display(m,side=null,stale=false){
 const ctx={local:side===null,side,stale},table={},aid={},hint={},played=[];
 const wait=!ctx.local&&side!==m.next,lock=m.finished||stale||wait;
 render({m,ctx,table,aid,hint,wait,lock,fresh:m.seq>0,play:i=>played.push(i)});
 const buttons=table.innerHTML.match(/<button[^>]+>/g);
 assert.equal(buttons.length,25);
 assert.equal(aid.innerHTML,'');
 assert.ok(hint.textContent.length);
 assert.doesNotMatch(hint.textContent+table.innerHTML,/undefined|NaN|null/);
 const clickable=buttons.flatMap((b,i)=>{
  assert.ok(b.includes('data-play="'+i+'"'));
  return b.includes('disabled')?[]:[i];
 });
 assert.deepEqual(clickable,lock?[]:m.legal());
 const click=i=>table.onclick({target:{closest:()=>({dataset:{play:String(i)}})}});
 click(4095);
 assert.deepEqual(played,[]);
 if(m.legal().length)click(m.legal()[0]);
 assert.deepEqual(played,clickable.slice(0,1));
 return {click,played};
}
const sample=new Match('treasure',17);
assert.deepEqual(sample.legal(),[10,15,21,22]);
display(sample,0,true);
for(const bad of [0,4,9,16,19,20,23,24,25,4096,-1,1.5,'10']){
 assert.equal(sample.apply({type:'move',cell:bad,seq:0,round:0},0),false);
}
// Одна клетка между игроками, перепрыгивание соперника и разрывов маршрута.
sample.pirates=[12,13];sample.board.fill(0);sample.board[14]=1;sample.board[2]=3;
assert.deepEqual(sample.legal(),[2,14]);
const rng=(()=>{let s=810;return n=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return Math.floor(s*n/4294967296)}})();
let games=0,stuck=0,moves=0,unpaid=0,partial=0,paid=0,draws=0;
const unique=new Set();
for(let seed=10;seed<100;seed++){
 const m=new Match('treasure',seed),peer=new Match('treasure',seed);
 for(let round=0;round<8;round++){
  assert.equal(m.turn,0);assert.equal(m.next,round%2);
  assert.deepEqual(m.board,m.board.slice().reverse());
  unique.add(m.board.join(','));
  assert.deepEqual(m.legal().map(i=>m.board[i]).sort(),[-2,1,1,2]);
  assert.deepEqual(m.board,peer.board);
  assert.equal(m.board.filter(v=>v===-2).length,4);
  assert.equal(m.board.filter(v=>v===3).length,3);
  while(!m.finished){
   assert.ok(m.seq<23);
   const p=m.turn,owner=m.next,options=m.legal();
   assert.ok(options.length);
   const cell=options[rng(options.length)],v=m.board[cell],score=m.score[p],from=m.pirates[p];
   const dx=Math.abs(cell%5-from%5),dy=Math.abs(Math.floor(cell/5)-Math.floor(from/5));
   assert.ok((!dx||!dy)&&dx+dy>=1&&dx+dy<=2);
   const msg={type:'move',round,seq:m.seq,cell};
   let view;
   if(seed<13){
    view=display(m);display(m,0);display(m,1);
   }
   assert.equal(m.apply(msg,1-owner),false);
   assert.ok(m.apply(msg,owner));
   assert.equal(m.apply(msg,owner),false);
   if(view){
    view.click(cell);
    assert.equal(view.played.length,1);
   }
   assert.ok(peer.apply(JSON.parse(JSON.stringify(msg)),owner));
   assert.deepEqual(m.board,peer.board);assert.deepEqual(m.score,peer.score);
   assert.deepEqual(m.pirates,peer.pirates);
   assert.equal(m.turn,peer.turn);
   assert.equal(m.score[p],Math.max(0,score+v));
   assert.equal(m.gain,m.score[p]-score);
   assert.equal(m.board.filter(v=>v!==0).length,23-m.seq);
   assert.equal(m.board[cell],0);
   assert.equal(new Set(m.trails.flat()).size,m.seq+2);
   if(v<0){
    if(score===0)unpaid++;else if(score===1)partial++;else paid++;
   }
   if(m.repeat){
    assert.equal(m.turn,p);
    stuck++;
   }
   moves++;
  }
  assert.equal(m.winner,m.score[0]===m.score[1]?null:(m.score[1]>m.score[0]?1:0)^m.x);
  if(m.winner===null)draws++;
  assert.equal(m.legal().length,0);
  if(seed<13)display(m);
  for(const a of [m,peer])for(const side of [0,1])assert.ok(a.apply({type:'again',round},side));
  games++;
 }
}
assert.ok(stuck&&unpaid&&partial&&paid&&draws);
assert.ok(unique.size>600);
console.log({games,moves,stuck,unpaid,partial,paid,draws,maps:unique.size});
