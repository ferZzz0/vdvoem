import assert from 'node:assert/strict';
import {Match,register} from '../board.js';
import {info,rules,covers,statNames,colors,render} from '../puzzles.js';

const games=['mines','code','garden','vaults'];
for(const id of games){
  register(id,info[id],rules[id]);
  assert.match(covers[id],/^</);
  assert(!covers[id].includes('<svg'));
  assert.match(colors[id],/^#[0-9a-f]{6}$/i);
  assert(statNames[id]);
}
function step(m,cell){
  const msg={type:'move',seq:m.seq,round:m.round,cell};
  assert(!m.apply(msg,1-m.next));
  assert(m.apply(msg,m.next));
  assert(!m.apply(msg,m.next));
}
function again(m){
  assert(m.finished);
  assert(!m.legal().length);
  const msg={type:'again',round:m.round};
  assert(m.apply(msg,0));
  assert(m.apply(msg,1));
  assert.equal(m.seq,0);
  assert.equal(m.turn,0);
  assert.deepEqual(m.score,[0,0]);
}
const value=a=>a.reduce((total,t,k)=>total+t*3**k,0);
const code=a=>a[0]*25+a[1]*5+a[2];
// Все 60 возможных кодов против всех 60 первых попыток. Отдельно
// сверяем пересечение множеств и количество совпавших позиций.
{
  const combinations=new Match('code',10).legal();
  const digits=n=>[Math.floor(n/25),Math.floor(n/5)%5,n%5];
  for(const secret of combinations)for(const guess of combinations){
    const m=new Match('code',10);
    m.secret=digits(secret);
    step(m,guess);
    const row=m.log[0],all=6-new Set([...m.secret,...digits(guess)]).size;
    assert.equal(row.right+row.off,all);
    assert.equal(row.right,digits(guess).filter((v,k)=>m.secret[k]===v).length);
    assert.equal(m.finished,secret===guess);
  }
}
// Убираем две центральные колонки. Одинаковые крайние фрукты
// должны образовать новую группу. Её сбор даёт ничью на пустой доске.
{
  const m=new Match('garden',39);
  m.board.fill(-1);m.groups.fill(null);
  m.board.splice(30,4,0,1,1,0);
  m.groups[30]=[30];m.groups[31]=m.groups[32]=[31,32];m.groups[33]=[33];
  step(m,32);
  assert.deepEqual(m.legal(),[30,31]);
  assert.equal(m.origin[31],33);
  step(m,30);
  assert(m.finished&&m.winner===null&&m.board.every(k=>k===-1));
  assert.deepEqual(m.score,[4,4]);
}
let n=0,steps=0;
for(const id of games)for(let seed=0;seed<128;seed++){
  const m=new Match(id,seed),other=new Match(id,seed);
  for(let round=0;round<3;round++){
    assert.deepEqual(m,other);
    assert.equal(m.next,round%2);
    for(const cell of [-1,0.5,4095,4096])assert(!m.apply({type:'move',round,seq:0,cell},m.next));
    while(!m.finished){
      const legal=m.legal();
      assert(legal.length&&m.seq<50);
      assert(legal.every(k=>Number.isInteger(k)&&k>=0&&k<=4095));
      const cell=legal[(37*seed+9*round+53*m.seq)%legal.length];
      step(m,cell);
      step(other,cell);
      assert.deepEqual(m,other);
      if(id==='garden'){
        for(let x=0;x<6;x++){
          for(let k=x;k<30;k+=6)if(m.board[k]>=0)assert(m.board[k+6]>=0);
          if(x<5&&m.board[x+30]<0)assert(m.board[x+31]<0);
        }
      }
      steps++;
    }
    if(id==='mines')assert.equal(Math.max(...m.score),6);
    if(id==='code')assert(m.winner!==null||m.seq===6);
    if(id==='garden')assert(!m.groups.some(g=>g?.length>1));
    if(id==='vaults')assert(m.seq===6&&m.score.every(s=>s>=15&&s<=45));
    again(m);again(other);
    n++;
  }
}
{
  const m=new Match('mines',240);
  assert.equal(m.field.filter(k=>k===-1).length,11);
  assert.equal(m.board.filter(k=>k>0).length,4);
  m.field.forEach((v,i)=>{
    if(v>=0)assert.equal(v,m.field.filter((u,j)=>u===-1&&Math.abs(i%7-j%7)<=1&&Math.abs(Math.floor(i/7)-Math.floor(j/7))<=1).length);
  });
  const start=m.field.indexOf(0);
  step(m,start);
  assert(m.changed.length>1&&m.changed.every(i=>m.board[i]===m.field[i]));
  assert(!m.legal().includes(start));
  while(!m.finished)step(m,m.legal().find(i=>m.field[i]===-1));
  assert.deepEqual(m.score,[5,6]);
}
{
  const m=new Match('code',4),[a,b,c]=m.secret;
  assert.equal(m.legal().length,60);
  assert(!m.legal().includes(code([a,a,a])));
  const wrong=code([b,a,c]);
  step(m,wrong);
  assert.equal(m.log[0].right,1);
  assert.equal(m.log[0].off,2);
  assert(!m.legal().includes(wrong));
  step(m,code(m.secret));
  assert.equal(m.winner,1);
  again(m);
  while(!m.finished)step(m,m.legal().find(i=>i!==code(m.secret)));
  assert.equal(m.winner,null);
}
{
  const m=new Match('garden',735);
  const index=m.legal()[0],group=m.groups[index],before=m.board.slice();
  step(m,index);
  assert.deepEqual(m.harvest,{fruit:before[index],cells:group});
  assert.equal(m.gain,group.length**2);
  assert.equal(m.board.filter(t=>t<0).length,group.length);
  m.origin.forEach((v,i)=>{if(v>=0)assert.equal(m.board[i],before[v])});
}
{
  const m=new Match('vaults',90);
  for(let i=0;i<6;i++){
    assert.equal(m.rows.length,4+Math.floor(i/2));
    assert(!m.apply({type:'move',round:0,seq:m.seq,cell:3**m.rows.length},m.next));
    const picks=m.rows.map(r=>r.indexOf(i%2?1:3));
    step(m,value(picks));
    assert.deepEqual(m.opened.cols,picks);
  }
  assert.deepEqual(m.score,[45,15]);
  assert.equal(m.winner,0);
}
// Модель кнопок для проверки составных ходов и запрета ввода у наблюдателя.
function surface(id,wait=false){
  const table={},hint={},ctx={local:!wait},m=new Match(id,38);
  const redraw=()=>render({ctx,m,table,hint,aid:{},wait,lock:wait||m.finished,play(v){step(m,v);redraw()},redraw});
  const click=v=>{
    const data=String(v).startsWith('clue')?'clue':'play';
    const node=table.innerHTML.split('<button').find(part=>part.includes('data-'+data+'="'+v+'"'));
    assert(node,'Отсутствует кнопка '+v);
    table.onclick({target:{closest:()=>({dataset:{[data]:String(v)},disabled:node.split('>')[0].includes('disabled')})}});
  };
  redraw();
  return {table,hint,m,ctx,click,redraw};
}
// Проверяем оба однозначных вывода по реально открытым числам.
for(const findBombs of [true,false]){
  const {m,click,table}=surface('mines');
  const adjacent=(i,j)=>Math.max(Math.abs(i%7-j%7),Math.abs(Math.floor(i/7)-Math.floor(j/7)))===1;
  const clue=m.board.findIndex(n=>n>0&&n<=4);
  for(const i of m.legal())if(adjacent(clue,i)&&m.board[i]<0&&(m.field[i]!==-1)===findBombs)click(i);
  click('clue'+clue);
  const expected=m.legal().filter(i=>adjacent(clue,i));
  assert(expected.length>0&&expected.every(i=>(m.field[i]<0)===findBombs));
  const tag=findBombs?'pz-sure':'pz-safe-zone';
  assert.equal(table.innerHTML.split(tag).length-1,expected.length);
}
for(const id of games){
  const {table,click,m}=surface(id,true);
  for(const [,v] of table.innerHTML.matchAll(/data-play="(.*?)"/g))click(v);
  assert.equal(m.seq,0);
}
{
  const {m,click}=surface('code');
  click(0);click('check');assert.equal(m.seq,0);
  click('r0');m.secret.forEach(click);click('check');
  assert.equal(m.winner,0);
}
{
  const {m,ctx,table,click}=surface('code');
  click(0);click(1);click(2);click(1);click(3);
  assert.deepEqual(ctx.puzzle.draft,[0,3,2]);
  if(m.secret.join('')==='032'){click('r0');click(4)}
  const guess=ctx.puzzle.draft.slice();
  click('check');click('copy0');
  assert.deepEqual(ctx.puzzle.draft,guess);
  assert.notEqual(ctx.puzzle.draft,m.log[0].signs);
  assert.match(table.innerHTML,/pz-used/);
  for(let k=0;k<3;k++)click('r'+k);
  assert.deepEqual(m.log[0].signs,guess);
  guess.forEach(click);
  assert.match(table.innerHTML,/pz-used/);
  click('check');assert.equal(m.seq,1);
}
{
  const {m,ctx,click}=surface('code');
  click('r2');click(1);click(4);
  assert.deepEqual(ctx.puzzle.draft,[4,null,1]);
  click('r2');click(2);click(3);
  assert.deepEqual(ctx.puzzle.draft,[4,3,2]);
  click('r0');click('r1');click('r2');click(0);
  assert.deepEqual(ctx.puzzle.draft,[0,null,null]);
  assert.equal(m.seq,0);
}
{
  const {m,click,ctx}=surface('garden');
  const g=m.groups[m.legal()[0]];
  click(g[0]);assert.equal(m.seq,0);
  click(m.groups.findIndex(h=>h?.length===1));
  assert.equal(ctx.puzzle.fruit,-1);assert.equal(m.seq,0);
  click(g[0]);
  click(g[1]);assert.equal(m.score[0],g.length**2);
  click(m.legal()[0]);click(m.board.indexOf(-1));
  assert.equal(ctx.puzzle.fruit,-1);assert.equal(m.seq,1);
}
{
  const {m,click,table}=surface('mines');
  const i=m.board.findIndex(n=>n>0);
  click('clue'+i);assert.match(table.innerHTML,/pz-target/);
  click('clue'+i);assert.doesNotMatch(table.innerHTML,/pz-target/);
  assert.equal(m.seq,0);
  click(m.field.indexOf(-1));assert.deepEqual(m.score,[1,0]);
}
{
  const saved=[Date.now,globalThis.setTimeout,globalThis.clearTimeout];
  let now=0,timer;
  Date.now=()=>now;
  globalThis.setTimeout=fn=>{timer=fn;return 1};
  globalThis.clearTimeout=()=>{timer=null};
  try{
    const {m,ctx,click,table,redraw}=surface('vaults');
    assert(!table.innerHTML.includes('монет '));
    click('show');now+=1000;ctx.stale=true;redraw();assert.equal(ctx.puzzle.phase,'ready');
    assert(!table.innerHTML.includes('монет '));assert.equal(timer,null);
    ctx.stale=false;redraw();
    click('show');
    assert(table.innerHTML.includes('монет '));
    assert.match(table.innerHTML,/Запомните · 2 с/);
    for(let i=0;i<2;i++){now+=1000;timer()}
    assert.equal(ctx.puzzle.phase,'choose');
    assert(!table.innerHTML.includes('монет '));
    click('open');assert.equal(m.seq,0);
    click(0);click(1);assert.match(table.innerHTML,/1 из 4/);
    m.rows.forEach((r,y)=>click(y*3+r.indexOf(3)));
    click('open');assert.equal(m.score[0],12);
    assert.equal(ctx.puzzle.phase,'ready');
    click('show');assert.equal(ctx.puzzle.phase,'ready');
    now+=500;timer();
    click('show');ctx.closed=true;now+=3000;timer();
    assert.equal(ctx.puzzle.phase,'show');
  }finally{[Date.now,globalThis.setTimeout,globalThis.clearTimeout]=saved}
}
console.log('Проверено партий:',n,'Ходов:',steps,'Игры:',games.join(', '));
