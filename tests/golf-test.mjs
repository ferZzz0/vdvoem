import assert from 'node:assert/strict';
import {Match,register} from '../board.js';
import {info,rules,covers,render} from '../golf.js';
register('golf',info.golf,rules.golf);
assert.match(covers.golf,/<ellipse/);
const make=seed=>new Match('golf',seed);
function strike(m,cell){
  const msg={type:'move',round:m.round,seq:m.seq,cell};
  assert.equal(m.apply(msg,m.next),true);
  assert.equal(m.apply(msg,m.next),false);
  for(const [x,y] of m.shot.path)assert.ok(x>=25&&x<=335&&y>=25&&y<=375);
  for(const [x,y] of m.board)assert.ok(Number.isInteger(x*1024)&&Number.isInteger(y*1024));
}
const mirror=i=>(i&3840)|((128-(i&255))&255);
const solutions=[[906,2516],[357,2761],[1464,1237],[338,2758],[1431,2268]];
for(const [course,[a,b]] of solutions.entries()){
  const m=make(course+10);
  assert.equal(m.course,course);
  assert.deepEqual(m.legal(),Array.from({length:4096},(_,i)=>i));
  for(const bad of [NaN,-1,4096,2.4,'1'])assert.equal(m.apply({type:'move',round:0,seq:0,cell:bad},0),false);
  assert.equal(m.apply({type:'move',round:0,seq:0,cell:1},1),false);
  for(const cell of [a,mirror(a),b])strike(m,cell);
  assert.deepEqual(m.board[0],[180,76]);
  assert.equal(m.finished,false);
  strike(m,mirror(b));assert.equal(m.finished,true);assert.equal(m.winner,null);
  assert.deepEqual(m.board[1],[180,76]);assert.deepEqual(m.legal(),[]);
  m.reset();for(const cell of [a,0,b,0])strike(m,cell);
  assert.equal(m.winner,0);assert.deepEqual(m.score,[2,2]);
  assert.equal(m.apply({type:'again',round:0},1),true);
  assert.equal(m.apply({type:'again',round:0},0),true);
  assert.equal(m.course,(course+1)%solutions.length);assert.equal(m.next,1);
  assert.equal(m.shot,null);assert.deepEqual(m.score,[0,0]);
  const [first,second]=solutions[m.course];
  for(const cell of [0,mirror(first),0,mirror(second)])strike(m,cell);
  assert.equal(m.winner,0);assert.equal(m.finished,true);
}
const direct=make(10);
strike(direct,3742);assert.equal(direct.shot.sunk,true);assert.ok(direct.shot.path.length>2);
strike(direct,0);assert.equal(direct.winner,0);
const limit=make(12);
for(let i=0;i<16;i++){assert.equal(limit.finished,false);strike(limit,i%2?128:0)}
assert.equal(limit.finished,true);assert.equal(limit.winner,null);assert.deepEqual(limit.score,[8,8]);
console.log('Гольф · все пять полей пройдены, проверены отскок, ответный удар, ничья, лимит и реванш');
let ticks=0;
for(let seed=10;seed<=99;seed++){
  const a=make(seed),b=make(seed);
  for(let turn=0;turn<16&&!a.finished;turn++){
    const code=(seed*907+turn*613)&4095;
    strike(a,code);strike(b,code);ticks++;
    assert.deepEqual(a.shot,b.shot);assert.deepEqual(a.board,b.board);
    assert.deepEqual(a.history,b.history);
  }
  assert.ok(a.finished&&b.finished);assert.equal(a.winner,b.winner);
}
console.log('Гольф · 90 пар синхронных матчей, ударов',ticks);
class Element{
  constructor(){this.nodes=new Map();this.dataset={};this.innerHTML='';this.style={setProperty(){}}}
  querySelector(sel){if(!this.nodes.has(sel))this.nodes.set(sel,new Element());return this.nodes.get(sel)}
  getBoundingClientRect(){return {left:20,top:25,width:180,height:200}}
  closest(){return this}
}
const m=make(10),ctx={},table=new Element(),aid=new Element(),hint=new Element(),calls=[];
const ui={m,ctx,table,aid,hint,play:cell=>{calls.push(cell);strike(m,cell)}};
render(ui);
assert.ok(table.innerHTML.includes('gf-field')&&!table.innerHTML.includes('NaN'));
const tap={button:0,pointerId:22,clientX:160,clientY:195};
table.onpointerdown(tap);table.onpointerup(tap);
assert.equal(ctx.golfAim.angle,0);
const slider=aid.querySelector('input');slider.value='16';slider.oninput();
const click=target=>aid.onclick({target});
click({closest:()=>({dataset:{play:'left'}})});
assert.equal(ctx.golfAim.angle,255);
const hit=aid.querySelector('.gf-hit');
click(hit);click(hit);assert.deepEqual(calls,[4095]);
render({...ui,wait:true,lock:true});assert.equal(aid.innerHTML,'');
assert.equal(aid.onclick,null);assert.match(hint.textContent,/Соперник/);
const short=make(10);
short.board[0]=[180,138];
render({...ui,m:short,ctx:{}});
assert.match(table.querySelector('.gf-aim').innerHTML,/gf-stop/);
strike(short,Number(hit.dataset.play));
assert.ok(short.shot.sunk,'Автоприцел не должен остановить мяч перед самой лункой');
render({...ui,m:limit,ctx:{}});
assert.match(hint.textContent,/равное расстояние/);
assert.match(table.innerHTML,/stroke-dasharray="6 4"/);
console.log('Гольф · касание, направление, сила, защита от повторного нажатия и ожидание');
