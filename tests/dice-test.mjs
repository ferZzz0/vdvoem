import assert from 'node:assert/strict';
import { Match,register } from '../board.js';
import { info,rules,covers,render } from '../dice.js';

register('dice',info.dice,rules.dice);
const make=(seed=31)=>new Match('dice',seed);
function event(m,cell){
  return {type:'move',round:m.round,seq:m.seq,cell};
}
function step(m,cell){
  const prev=m.next,msg=event(m,cell);
  assert.equal(m.apply(msg,prev^1),false);
  assert.equal(m.apply(msg,prev),true);
  assert.equal(m.apply(msg,prev),false);
}
function ui(m,ctx={local:true}){
  const table={},aid={},hint={};
  function redraw(){
    const wait=!ctx.local&&ctx.side!==m.next;
    render({m,ctx,table,aid,hint,wait,lock:wait||m.finished||ctx.stale,redraw,play:cell=>{step(m,cell);redraw()}});
  }
  redraw();
  const buttons=()=>[...(table.innerHTML+aid.innerHTML).matchAll(/<button[^>]+>/g)].map(([b])=>b);
  const click=a=>{
    const button=buttons().find(b=>b.includes('data-play="'+a+'"'));
    assert.ok(button&&!button.includes('disabled'),a+' · '+hint.textContent);
    table.onclick({target:{closest:()=>({dataset:{play:String(a)}})}});
  };
  return {table,aid,hint,buttons,click};
}
assert.ok(!covers.dice.includes('<svg')&&!covers.dice.includes('undefined'));
const blank=make();
for(const bad of [-1,1,7,31,32,36,37,4096,'0',Number.NaN,null]){
  assert.equal(blank.apply(event(blank,bad),blank.next),false);
}
assert.deepEqual(blank.legal(),[0]);
for(const mask of Array.from({length:31},(_,i)=>i)){
  const m=make();
  step(m,0);const first=[...m.dice];
  assert.equal(m.apply(event(m,31),m.next),false);
  step(m,mask);
  assert.equal(m.next,0);
  first.forEach((value,i)=>{if(mask&(1<<i))assert.equal(m.dice[i],value)});
  step(m,0);assert.deepEqual(m.legal(),[32,33,34,35,36]);
  assert.equal(m.apply(event(m,0),m.next),false);
  step(m,32);assert.equal(m.next,1);
}
for(const [dice,values] of [
  [[1,2,3,4,5],[15,0,0,25,0]],
  [[1,4,2,3,3],[13,0,0,25,0]],
  [[3,4,5,6,6],[24,0,0,25,0]],
  [[1,1,6,6,6],[20,15,20,0,0]],
  [[3,3,1,2,2],[11,15,0,0,0]],
  [[4,4,4,4,5],[21,0,20,0,30]],
  [[6,6,6,6,6],[30,0,20,0,40]],
  [[1,2,2,4,5],[14,0,0,0,0]]
]){
  const picture=make();step(picture,0);picture.dice=dice.slice();
  const tray=ui(picture).table.innerHTML;
  const samples=[...tray.matchAll(/<em class="fd-combo"[^>]*>(.*?)<\/em>/g)].map(m=>Array.from(m[1].matchAll(/<i>(\d)<\/i>/g),n=>Number(n[1])));
  assert.equal(samples.length,values.slice(1).filter(Boolean).length);
  const pips=Array.from(tray.matchAll(/class="fd-die[^"]*"[^>]*>(.*?)<\/button>/gs),a=>(a[1].match(/<circle /g)||[]).length);
  assert.deepEqual(pips,dice);
  for(const sample of samples){
    const remaining=dice.slice();
    for(const face of sample){
      assert.ok(remaining.includes(face),'Подсказка включает отсутствующий кубик');
      remaining.splice(remaining.indexOf(face),1);
    }
  }
  if(dice.join('')==='11666')assert.deepEqual(samples,[[1,1,6,6],[6,6,6]]);
  if(dice.join('')==='66666')assert.deepEqual(samples,[[6,6,6],[6,6,6,6,6]]);
  if(dice.join('')==='12345')assert.deepEqual(samples,[[1,2,3,4]]);
  values.forEach((v,i)=>{
    const m=make();
    step(m,0);m.dice=[...dice];step(m,32+i);
    assert.equal(m.sheet[0][i],v);
    assert.equal(m.score[0],v);
    step(m,0);step(m,32);step(m,0);
    assert.ok(!m.legal().includes(32+i));
  });
}
const game=make(),screen=ui(game);
screen.click(0);const one=[...game.dice];
for(const i of [1,3,4])screen.click('keep'+i);
assert.equal(game.seq,1);
screen.click(26);
assert.equal(game.rolls,2);
for(const i of [1,3,4])assert.equal(game.dice[i],one[i]);
for(const i of [0,2])screen.click('keep'+i);
assert.match(screen.aid.innerHTML,/Отпустить все кубики/);
screen.click('free');
assert.equal(game.seq,2);
for(const i of [0,1,2,3,4])screen.click('keep'+i);
screen.click('keep4');screen.click(15);
assert.ok(!screen.buttons().filter(b=>b.includes('data-play="keep')).some(b=>!b.includes('disabled')));
const zero=screen.buttons().find(b=>b.includes('fd-entry')&&!b.includes('fd-pay'));
const code=Number(zero.match(/data-play="(\d+)"/)[1]);
screen.click(code);assert.match(screen.aid.innerHTML,/Записать 0/);
screen.click('cancel');assert.equal(game.seq,3);
screen.click(code);screen.click('zero');assert.equal(game.sheet[0][code-32],0);
assert.equal(game.turn,1);
assert.ok(ui(game,{local:false,side:0}).buttons().every(b=>b.includes('disabled')));
assert.ok(ui(game,{local:true,stale:true}).buttons().every(b=>b.includes('disabled')));
const equal=make();
for(let i=0;i<10;i++){step(equal,0);equal.dice=[1,1,2,2,3];step(equal,32+(i>>1))}
assert.ok(equal.finished&&equal.winner===null);
// Обе стороны управляют одним матчем через кнопки, затем восстанавливаем журнал ходов.
for(let seed=10;seed<40;seed++){
  const m=make(seed);
  while(!m.finished){
    const turn=m.turn,client=ui(m,{local:false,side:m.next});
    assert.ok(ui(m,{local:false,side:m.next^1}).buttons().every(b=>b.includes('disabled')));
    const prevClick=client.table.onclick;
    client.click(0);
    prevClick({target:{closest:()=>({dataset:{play:'0'}})}});
    assert.equal(m.rolls,1);
    const row=(seed+turn)%m.sheet[turn].filter(v=>v===null).length;
    const target=m.sheet[turn].flatMap((v,i)=>v===null?[i]:[])[row];
    if((seed+target)%2===0){
      client.click('keep2');client.click(4);
    }
    client.click(32+target);
    if(m.turn===turn)client.click('zero');
    assert.notEqual(m.turn,turn);
  }
  const replay=make(seed);
  for(const entry of m.history.split('.').filter(Boolean))step(replay,parseInt(entry,36));
  assert.deepEqual(replay.sheet,m.sheet);
  assert.deepEqual(replay.score,m.score);
  assert.equal(replay.winner,m.winner);
}
let games=0,steps=0;
for(let seed=10;seed<=99;seed++){
  const a=make(seed),b=make(seed);
  for(let round=0;round<3;round++){
    assert.equal(a.next,round%2);
    while(!a.finished){
      assert.ok(a.seq<40);
      assert.deepEqual(a.legal(),b.legal());
      const legal=a.legal();
      const move=legal[(a.seq*17+seed*3+round*37)%legal.length];
      step(a,move);step(b,move);steps++;
      assert.deepEqual(a.dice,b.dice);
      assert.deepEqual(a.sheet,b.sheet);
      assert.deepEqual(a.score,b.score);
      if(a.rolls)assert.ok(a.dice.every(n=>n>=1&&n<=6));
    }
    assert.equal(a.winner,b.winner);
    assert.deepEqual(a.legal(),[]);
    assert.ok(a.sheet.flat().every(Number.isInteger));
    assert.deepEqual(a.score,a.sheet.map(c=>c.reduce((x,y)=>x+y)));
    const [x,y]=a.score;
    assert.equal(a.winner,x===y?null:(x<y?1:0)^a.x);
    assert.ok(ui(a).buttons().every(b=>b.includes('disabled')));
    games++;
    for(const m of [a,b])for(const side of [0,1])assert.ok(m.apply({type:'again',round},side));
  }
}
console.log('Пять костей. Проверено партий',games,'ходов',steps,'масок удержания 31, комбинаций 40. Ещё 30 партий через кнопки и повтор журнала');
