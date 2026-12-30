import assert from 'node:assert/strict';
import {Match,register} from '../board.js';
import {info,rules,render,colors,covers} from '../echo.js';
register('echo',info.echo,rules.echo);
assert.match(colors.echo,/^#[a-f0-9]{6}$/i);
assert.ok(covers.echo.includes('polygon'));
const code=digits=>digits.reduce((v,k,i)=>v+k*4**i,0);
const answer=(m,extra=0)=>code(m.series.length===6?m.series:m.series.concat(extra));
const message=(m,cell)=>({type:'move',round:m.round,seq:m.seq,cell});
// Искусственные серии из шести одинаковых вспышек проверяют обе
// границы 12-битного кода. Обычная раздача исключает три повтора в начале.
for(const k of [0,3]){
  const m=new Match('echo',60);
  m.series=Array(6).fill(k);m.score=[4,4];
  const value=k===0?0:4095;
  assert(m.legal().includes(value));
  assert(m.apply(message(m,value),m.next));
  assert(m.finished&&m.winner===0&&m.echoResult.added===null);
}
let games=0,steps=0;
for(let seed=10;seed<=99;seed++)for(const round of [0,1,2,7]){
 const a=new Match('echo',seed),b=new Match('echo',seed);
 a.round=b.round=round;a.reset();b.reset();
 assert.equal(a.turn,0);assert.equal(a.next,round%2);
 while(!a.finished){
  assert.ok(a.seq<9);assert.deepEqual(a.series,b.series);
  const seq=a.series.slice(),moves=a.legal(),n=seq.length;
  assert.ok(n>=3&&n<=6&&seq.every(v=>Number.isInteger(v)&&v>=0&&v<4));
  assert.ok(moves.every(k=>Number.isInteger(k)&&k>=0&&k<=4095));
  assert.equal(new Set(moves).size,3*n+(n===6?1:4));
  assert.equal(moves.length,new Set(moves).size);
  for(let i=0;i<n;i++)for(let v=0;v<4;v++)if(v!==seq[i])assert.ok(moves.includes(code(seq.slice(0,i).concat(v))));
  for(let v=0;v<4;v++)assert.ok(moves.includes(answer(a,v)));
  const bad=[-1,4096,3.2,'1',((seq[0]+1)%4)+4];
  for(const k of bad)assert.equal(a.apply(message(a,k),a.next),false);
  const fail=round===1||(round>1&&(a.seq+seed)%3===1);
  const i=(seed+a.seq)%n,extra=(seed+a.seq)%4;
  const val=fail?code(seq.slice(0,i).concat((seq[i]+1)%4)):answer(a,extra);
  const msg=message(a,val),player=a.next,point=a.turn^Number(fail),prev=a.score[point];
  assert.equal(a.apply(msg,1-player),false);
  assert.ok(a.apply(msg,player));assert.ok(b.apply(msg,player));
  assert.equal(b.apply(msg,player),false);
  assert.deepEqual(a,b);assert.equal(a.score[point],prev+1);assert.equal(a.next,1-player);
  if(fail){assert.equal(a.echoResult.step,i+1);assert.equal(a.echoResult.expected,seq[i]);assert.equal(a.echoResult.actual,(seq[i]+1)%4)}
  if(!a.finished){
   if(fail||n===6)assert.equal(a.series.length,3);
   else assert.deepEqual(a.series,seq.concat(extra));
  }
  steps++;
 }
 assert.equal(a.score[a.winner^a.x],5);
 assert.deepEqual(a.legal(),[]);
 for(const player of [0,1])assert.ok(a.apply({type:'again',round},player));
 assert.equal(a.round,round+1);assert.equal(a.turn,0);assert.equal(a.echoResult,null);
 assert.equal(a.series.length,3);assert.deepEqual(a.score,[0,0]);games++;
}

// Проверяем показ и ввод с управляемым временем и четырьмя кнопками.
const makeButton=play=>({dataset:{play:String(play)},classList:{add(){}},focus(){},setAttribute(k,v){this[k]=v},closest(){return this}});
const buttons=[0,1,2,3].map(makeButton),start=makeButton('show');
const progress={};
const table={querySelector:s=>s==='.echo-start'?start:s==='.echo-legend span'?progress:{},querySelectorAll:()=>buttons};
const timers=new Map(),realSet=globalThis.setTimeout,realClear=globalThis.clearTimeout;
globalThis.setTimeout=fn=>{timers.set(fn,fn);return fn};
globalThis.clearTimeout=id=>timers.delete(id);
globalThis.document={hidden:false,querySelector:()=>null};
function tick(){
 assert.equal(timers.size,1);
 const fn=timers.values().next().value;
 timers.delete(fn);fn();
}
const m=new Match('echo',63),ctx={local:true},hint={};
function draw(wait=false){
 render({m,ctx,table,hint,wait,lock:wait||ctx.stale||m.finished,play(k){
  assert.ok(m.apply(message(m,k),m.next));draw();
 }});
}
const click=el=>table.onclick({target:el});
function show(){
 assert.equal(start.hidden,false);click(start);assert.ok(buttons.every(b=>b.disabled));
 for(const [k,expected] of m.series.entries()){
  tick();assert.equal(buttons.findIndex(b=>b.className.includes('echo-lit')),expected);
  assert.equal(buttons[expected]['data-step'],String(k+1));
  assert.doesNotMatch(progress.innerHTML,/echo-note/);
  const caption=hint.textContent;
  click(buttons[expected]);assert.ok(buttons.every(b=>b.disabled));tick();
  if(ctx.echo.phase==='show')assert.equal(hint.textContent,caption);
 }
 assert.ok(buttons.every(b=>!b.disabled));assert.equal(timers.size,0);
}
draw(true);assert.ok(start.disabled);click(start);assert.equal(timers.size,0);
draw();click(start);tick();document.hidden=true;tick();assert.ok(!start.hidden);document.hidden=false;
click(start);tick();ctx.stale=true;draw();assert.equal(timers.size,0);ctx.stale=false;draw();
for(let n=3;n<=6;n++){
 assert.equal(m.series.length,n);show();
 for(const [k,v] of m.series.entries()){
  click(buttons[v]);
  if(k<5)assert.equal(progress.innerHTML.split('echo-note').length-1,k+1);
 }
 if(n!==6){assert.equal(ctx.echo.phase,'add');click(buttons[3])}
 assert.equal(m.seq,n-2);assert.equal(ctx.echo.phase,'ready');
}
show();click(buttons[(m.series[0]+1)%4]);
assert.equal(m.seq,5);assert.equal(m.echoResult.correct,false);
assert.ok(buttons.some(b=>b.className.includes('echo-good'))&&buttons.some(b=>b.className.includes('echo-bad')));
click(start);tick();tick();tick();document.hidden=true;tick();
assert.equal(ctx.echo.phase,'ready');assert.equal(ctx.echo.at,1);
document.hidden=false;click(start);tick();
assert.equal(buttons[m.series[1]]['data-step'],'2');
document.hidden=true;tick();document.hidden=false;
click(start);ctx.closed=true;tick();assert.equal(timers.size,0);
globalThis.setTimeout=realSet;globalThis.clearTimeout=realClear;delete globalThis.document;
console.log('Эхо. Успешно проверены партии ('+games+'), ходы ('+steps+'), ввод, таймеры, промах, ожидание, восстановление и выход.');
