import assert from 'node:assert/strict';
import {Match,steps,canWall} from '../board.js';
import {paintTable} from '../table.js';

const m=new Match('run');
const apply=cell=>m.apply({type:'move',round:m.round,seq:m.seq,cell},m.next);
assert.deepEqual(m.pawns,[76,4]);
assert.deepEqual(m.stock,[10,10]);
assert.equal(m.legal().length,131);
for(let a=0;a<81;a++)for(let b=0;b<81;b++)if(a!==b){
  m.pawns=[a,b];
  const xy=i=>[i%9,Math.floor(i/9)];
  const dist=(i,j)=>xy(i).reduce((s,c,k)=>s+Math.abs(c-xy(j)[k]),0);
  const wanted=[];
  for(let i=0;i<81;i++)if(i!==b&&dist(a,i)===1)wanted.push(i);
  if(dist(a,b)===1){
    const far=2*b-a;
    if(far>=0&&far<81&&dist(far,b)===1)wanted.push(far);
    else for(let i=0;i<81;i++)if(i!==a&&dist(i,b)===1)wanted.push(i);
  }
  assert.deepEqual(new Set(steps(m)),new Set(wanted));
}
m.reset();assert(!apply(58));
m.pawns=[40,31];m.walls=[20,91];assert.deepEqual(new Set(steps(m)),new Set([41,49,32]));
m.walls=[28];assert(!steps(m).includes(22));
m.reset();m.walls=[59,124];assert(!canWall(m,122));
m.walls=[3,68];assert(!canWall(m,66));
m.reset();for(let j=0;j<20;j++)assert(apply(164+16*Math.floor(j/8)+j%8));
assert.deepEqual(m.stock,[0,0]);assert(!apply(163));
m.reset();assert(apply(100));
assert(!apply(100)&&!apply(101)&&!apply(164));

// Проверяем обработчики из живого модуля без браузера.
const classes=new Set();
const preview={style:{},classList:{add:k=>classes.add(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k)}};
const stub={style:{setProperty(){}},classList:{add(){}},removeAttribute(){},querySelectorAll(){return []},
  getBoundingClientRect(){return {left:0,top:0,right:276,bottom:276,width:276,height:276}},
  clientLeft:3,clientTop:3,lastElementChild:preview,querySelector(){return null},insertAdjacentHTML(){},setPointerCapture(){}};
const els={board:{...stub},actions:{...stub},'move-info':{}};
globalThis.document={getElementById:id=>els[id]};
globalThis.matchMedia=()=>({matches:true});
const ctx={match:m,local:true},paint=()=>paintTable(ctx,(_,i)=>{assert(apply(i));paint()},paint);
const pick=play=>els.actions.onclick({target:{closest:()=>({dataset:{play:String(play)}})}});
const drag=(x,y,end='pointerup',fast=false)=>{
  const call=(type,left,top)=>els.board['on'+type]({type,isPrimary:true,button:0,pointerId:1,clientX:left,clientY:top});
  call('pointerdown',33,33);if(!fast)call('pointermove',123,123);call(end,x,y);
};
paint();pick('tool2');pick(165);pick('tool1');
assert.equal(ctx.preview,1);assert.match(els.board.innerHTML,/preview blocked/);
assert.doesNotMatch(els.actions.innerHTML,/confirm/);pick('confirm');assert.equal(m.seq,1);
pick('tool2');assert.equal(ctx.preview,65);
drag(63,63,'pointercancel');assert.equal(ctx.preview,65);
drag(-15,33);assert.equal(ctx.preview,65);
drag(33,33);assert.equal(ctx.preview,64);assert.doesNotMatch(els.actions.innerHTML,/confirm/);
drag(63,63,'pointerup',true);assert.equal(ctx.preview,73);
drag(243,243);assert.equal(ctx.preview,127);assert.equal(m.seq,1);
pick('confirm');assert.deepEqual(m.walls,[0,127]);assert.deepEqual(m.stock,[9,9]);
for(const i of [67,13,58,22,49,31,40,49,31,58,22,67,13,76])assert(apply(i));
assert.equal(m.winner,1);
console.log('Коридор. Проверено 6480 расстановок, перекрытия, запас стен, перенос, поворот, отмена, подтверждение и победа.');
