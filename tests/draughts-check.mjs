import assert from 'node:assert/strict';
import {Match} from '../board.js';
import {paintTable} from '../table.js';

const table={removeAttribute(){},classList:{add(){}}},hint={},aid={};
globalThis.document={documentElement:{classList:{contains:()=>true}},getElementById:id=>({board:table,actions:aid,'move-info':hint})[id]};
globalThis.matchMedia=()=>({matches:true});
const board=(pieces,p=0)=>{
 const m=new Match('draughts');
 m.board.fill(-1);Object.assign(m.board,pieces);m.turn=p;
 m.score=[0,1].map(side=>m.board.filter(v=>v>=0&&v%2===side).length);
 m.seen=new Map([[m.board.join('')+'/'+p+'/-1/',1]]);
 return m;
};
const move=(m,i,j)=>assert.ok(m.apply({type:'move',round:m.round,seq:m.seq,cell:i*64+j},m.next));
function draw(ctx){
 paintTable(ctx,({match:m},code)=>{move(m,code>>6,code%64);draw(ctx)},draw);
 assert.equal(table.innerHTML.match(/data-play=/g).length,64);
}
function tap(i){
 const tag=table.innerHTML.match(new RegExp('data-play="'+i+'"[^>]*>'))?.[0];
 assert.ok(tag&&!tag.includes('disabled'),tag);
 table.onclick({target:{closest:()=>({dataset:{play:String(i)}})}});
}
let m=new Match('draughts');
const ctx={match:m,local:true};draw(ctx);
assert.equal(m.legal().length,7);tap(42);assert.equal(ctx.sel,42);tap(42);assert.equal(ctx.sel,null);
tap(42);tap(33);assert.equal(m.turn,1);assert.equal(m.board[33],0);
m=board({42:0,35:3,21:1,40:0});ctx.match=m;draw(ctx);
assert.equal(ctx.sel,42);assert.deepEqual(m.legal(),[42*64+28]);tap(42);tap(28);
assert.equal(m.lock,28);assert.equal(m.taken,3);assert.equal(ctx.sel,28);
assert.match(table.innerHTML,/st-crossed/);assert.match(hint.textContent,/той же/);
draw({...ctx,local:false,side:1});assert.doesNotMatch(table.innerHTML,/pickable|selected|option|target/);
draw(ctx);tap(14);assert.equal(m.winner,0);assert.deepEqual(m.score,[2,0]);
m=board({17:0,10:1,12:1});move(m,17,3);assert.equal(m.crowned,true);assert.equal(m.lock,3);assert.equal(m.turn,0);move(m,3,39);assert.equal(m.winner,0);
m=board({42:0,51:1});assert.deepEqual(m.legal(),[42*64+60]);
m=board({42:2,51:1});assert.deepEqual(m.legal(),[42*64+60]);move(m,42,60);assert.equal(m.crowned,false);
m=board({56:2,23:3});for(let j=0;j<2;j++){move(m,56,49);move(m,23,30);move(m,49,56);move(m,30,23)}
assert.ok(m.finished&&m.winner===null);
m=board({56:2,23:3,58:0,12:1});m.quiet=29;move(m,56,49);assert.ok(m.finished&&m.winner===null);
let seed=9032,total=0;
for(let k=0;k<120;k++){
 m=new Match('draughts');const peer=new Match('draughts');
 while(!m.finished){
  const legal=m.legal(),code=legal[(seed=Math.imul(seed,1664525)+1013904223>>>0)%legal.length];
  move(m,code>>6,code%64);move(peer,code>>6,code%64);
  assert.deepEqual(m.board,peer.board);
  assert.equal(m.board.filter(v=>v>=0).length-m.captured.length,m.score[0]+m.score[1]);
  assert.ok(m.seq<2048);total++;
 }
 assert.equal(m.winner,peer.winner);
}
console.log('Шашки — пройдены проверки ходов и интерфейса, 120 партий, ходов',total);
