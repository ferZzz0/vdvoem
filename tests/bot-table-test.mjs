import assert from 'node:assert/strict';
import '../library.js';
import {Match} from '../board.js';
import {bots} from '../bot-table.js';

const ids=['domino','dice','pig','kalah','boxes','sum'];
assert.deepEqual(Object.keys(bots).sort(),[...ids].sort());

// Любая попытка посмотреть раздачу, чужую руку или следующий бросок ломает тест.
function visible(m){
  return new Proxy(m,{
    get(target,key){
      if(['seed','deck','diceSeed'].includes(key)||m.id==='pig'&&key==='dice')
        assert.fail('Недоступное свойство '+key);
      if(m.id==='domino'&&key==='hands')return new Proxy(m.hands,{
        get(hands,i){
          assert.equal(i,String(m.turn),'Можно читать только собственные костяшки');
          return hands[i];
        }
      });
      return target[key];
    },
    set(){assert.fail('Бот меняет состояние партии')}
  });
}
function ask(m,hard=true,brain={}){
  const legal=m.legal(),before=JSON.stringify(m);
  assert.ok(legal.length);
  const move=bots[m.id](visible(m),Object.freeze(legal),hard,brain);
  assert.equal(JSON.stringify(m),before,m.id+' изменил позицию');
  assert.ok(Number.isInteger(move)&&move>=0&&move<=4095&&legal.includes(move),
    m.id+' выбрал '+move+' из '+legal);
  return move;
}
function step(m,cell){
  const msg={type:'move',round:m.round,seq:m.seq,cell};
  assert.ok(m.apply(msg,m.next),m.id+' не принял '+cell);
}
function rematch(m){
  const round=m.round;
  for(const p of [1,0])assert.ok(m.apply({type:'again',round},p));
  assert.equal(m.seq,0);assert.equal(m.round,round+1);assert.equal(m.next,(round+1)%2);
}

for(const hard of [false,true]){
  const s=new Match('sum');
  s.board=[0,-1,-1,1,0,-1,1,-1,-1];
  assert.equal(ask(s,hard),8); // 1 + 5 + 9
  s.board=[1,-1,-1,-1,1,-1,0,0,-1];
  assert.equal(ask(s,hard),8);
  const pig=new Match('pig');
  pig.score=[46,47];pig.bank=4;
  assert.equal(ask(pig,hard),1);
  pig.bank=2;
  assert.equal(ask(pig,hard),0);
  const d=new Match('dice');
  d.rolls=1;d.dice=[6,6,6,6,6];
  assert.equal(ask(d,hard),36);
  d.rolls=2;d.sheet[0]=[20,15,20,25,null];d.dice=[5,5,5,1,2];
  assert.equal(ask(d,hard),7);
  const dom=new Match('domino');
  dom.chain=[[6,6]];dom.hands=[[4],[21]];
  assert.equal(ask(dom,hard),56);
  dom.deck=[];
  assert.equal(ask(dom,hard),57);
  const b=new Match('boxes');
  for(const e of [0,4,20,1,5,22])b.board[e]=1;
  assert.equal(ask(b,hard),21);
  const k=new Match('kalah');
  k.board=[0,1,0,0,1,0,17,0,0,0,11,0,0,18];
  assert.equal(ask(k,hard),1);
}
const pig=new Match('pig');
pig.score=[8,42];pig.bank=21;
assert.equal(ask(pig),0);
const d=new Match('dice');
d.rolls=1;d.dice=[1,4,3,2,5];d.sheet[0]=[null,15,20,null,null];
assert.equal(ask(d),35);
d.rolls=2;d.sheet[0]=[null,15,20,25,30];d.dice=[5,6,1,2,4];
assert.equal(ask(d),19);
// Последний игрок уже выходит вперёд. Улучшать сумму рискованным перебросом незачем.
d.turn=1;d.sheet=[[25,15,20,0,0],[null,15,0,25,0]];d.score=[60,40];d.dice=[6,6,6,2,1];
assert.equal(ask(d),32);
// Две соседние клетки и одна отдельно. При равном итоге сначала забираем две.
const close=new Match('boxes');
close.board.fill(0);close.board[21]=-1;close.board[39]=-1;
close.squares.fill(0);for(const i of [0,1,15])close.squares[i]=-1;
close.score=[13,0];
assert.equal(ask(close),21);
step(close,21);assert.deepEqual(close.score,[15,0]);assert.equal(close.turn,0);
assert.equal(ask(close),39);step(close,39);assert.deepEqual(close.score,[16,0]);assert.ok(close.finished);
const double=new Match('domino');
double.chain=[[2,2]];double.hands=[[4],[0]];double.deck=[];double.seq=1;double.last=57;
const memory={};
assert.ok([4,32].includes(ask(double,true,memory)));
assert.equal(memory.domino.missing[0],1<<2);
double.round=1;double.reset();
ask(double,true,memory);
assert.deepEqual(memory.domino.missing,[0,0]);

// Перебираем все ответы человека на выбранную стратегию «Суммы 15».
function cannotLose(m,side){
  if(m.finished){assert.ok(m.winner===null||m.winner===side);return}
  const choices=m.next===side?[ask(m)]:m.legal();
  for(const i of choices){
    const child=new Match('sum');
    for(const v of m.history.split('.').filter(Boolean))step(child,parseInt(v,36));
    step(child,i);cannotLose(child,side);
  }
}

let state=430286;
const random=Math.random;
try{
  Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  for(const side of [0,1])cannotLose(new Match('sum'),side);
  for(const id of ids){
    let turns=0,games=0,wins=0,losses=0;
    for(let seed=10;seed<30;seed++){
      const m=new Match(id,seed),twin=new Match(id,seed);
      for(let round=0;round<4;round++){
        const minds=[{},{}];
        while(!m.finished){
          assert.ok(m.seq<500,id+' не заканчивается');
          const hard=round===3||round<2&&m.next===0;
          const move=ask(m,hard,minds[m.next]);
          step(m,move);step(twin,move);
          assert.equal(JSON.stringify(m),JSON.stringify(twin));
          turns++;
        }
        if(round<2&&m.winner!==null)m.winner===0?wins++:losses++;
        if(round===3&&id==='sum')assert.equal(m.winner,null);
        games++;
        rematch(m);rematch(twin);
      }
    }
    console.log(id,'партий',games,'ходов',turns,'сильный против лёгкого, побед и поражений',wins,losses);
  }
}finally{
  Math.random=random;
}
