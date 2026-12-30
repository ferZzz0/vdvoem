import assert from 'node:assert/strict';
import '../library.js';
import {Match} from '../board.js';
import {bots,observers} from '../bot-cards.js';

// Подставляем живой Match. Любой запрос закрытой информации или запись
// в состояние игры во время размышления — ошибка теста.
function guarded(m,p){
  const immutable=()=>assert.fail('Запись в игровое состояние');
  const hands=new Proxy(m.hands,{
    get(target,key){
      assert.equal(key,String(p),'Чтение чужой руки');
      return target[key];
    },set:immutable
  });
  return new Proxy(m,{
    get(target,key){
      assert.ok(!['seed','deck','history','legal','apply'].includes(key),'Запрещено читать '+key);
      return key==='hands'?hands:target[key];
    },set:immutable
  });
}
function play(m,cell){
  const msg={type:'move',round:m.round,seq:m.seq,cell};
  assert.ok(m.apply(msg,m.next),m.id+' не принял '+cell);
}
function again(m){
  const round=m.round;
  for(const p of [0,1])assert.ok(m.apply({type:'again',round},p));
  assert.equal(m.round,round+1);assert.equal(m.seq,0);assert.equal(m.next,m.x);
}
function choose(m,hard=true,brain={}){
  const legal=Object.freeze(m.legal());
  const c=bots[m.id](guarded(m,m.turn),legal,hard,brain);
  assert.ok(Number.isInteger(c)&&legal.includes(c),m.id+' недопустимый ход '+c);
  return c;
}

// Дурак. Нельзя тратить единственный козырь на слабую карту,
// если он нужен для второй цели. Без полной защиты следует взять стол.
let m=new Match('durak',18);
Object.assign(m,{board:[[1,-1],[9,-1]],turn:1,lead:0,trump:3,
  hands:[[11,13],[27,2,18]],score:[2,3],limit:3});
assert.ok([102,163].includes(choose(m)));
m.hands[1]=[27,18,19];assert.equal(choose(m),36);
m.hands[1]=[27,11,2];assert.ok([102,147].includes(choose(m)));
const memory={};
Object.assign(m,{seq:1,board:[],previous:[[1,2],[9,-1]],previousTaker:0});
observers.durak(guarded(m,1),memory,1);
assert.deepEqual([...memory.known],[1,2,9]);
m.seq++;m.board=[[1,-1]];observers.durak(guarded(m,1),memory,1);
assert.deepEqual([...memory.known],[2,9]);
m.seq=0;m.board=[];m.previous=[];m.previousTaker=-1;
observers.durak(guarded(m,1),memory,1);assert.equal(memory.known.size,0);

// Взятки. Экономим старшую карту, проигрышную взятку сдаём младшей.
m=new Match('tricks',18);m.trump=3;m.board=[2];m.hands[0]=[0,3,7,28];
assert.equal(choose(m),3);assert.equal(choose(m,false),7);
m.board=[8];assert.equal(choose(m),0);
m.board=[9];assert.equal(choose(m),28);
m.board=[];m.hands[0]=[0,35];assert.equal(choose(m),35);

// Двадцать одно. Уже выигранную партию не рискуем проиграть,
// а когда соперник остановился на 21, нужен шанс сравнять счёт.
m=new Match('twenty',18);
for(const hard of [false,true]){
  m.score=[13,12];m.done=[false,true];assert.equal(choose(m,hard),1);
  m.score=[20,21];assert.equal(choose(m,hard),0);
  m.score=[5,24];assert.equal(choose(m,hard),1);
}
m.done=[false,false];m.hands[0]=[0,5];m.score=[17,18];
assert.equal(choose(m),0);
m.hands[0]=[9,22];m.score=[20,15];assert.equal(choose(m),1);
m.hands[0]=[1];m.score=[2,10];assert.equal(choose(m),0);

// По открытым очкам видно, когда туз меняет своё значение с 11 на 1.
const visible={seq:0,turn:0,score:[11,8]},tracker={};
observers.twenty(visible,tracker,0);
assert.deepEqual(tracker.soft,[true,false]);
Object.assign(visible,{seq:1,last:0,turn:1,score:[17,8]});
observers.twenty(visible,tracker,0);
Object.assign(visible,{seq:2,last:0,turn:0,score:[17,19]});
observers.twenty(visible,tracker,0);
assert.deepEqual(tracker.soft,[true,true]);
Object.assign(visible,{seq:3,last:0,turn:1,score:[15,19]});
observers.twenty(visible,tracker,0);
assert.deepEqual(tracker.soft,[false,true]);
Object.assign(visible,{seq:4,last:0,turn:1,repeat:true,score:[15,19]});
observers.twenty(visible,tracker,0);
assert.deepEqual(tracker.soft,[false,false]);

// Смена мест при реванше. Обе сложности на каждом телефоне в каждой роли.
for(const id of ['durak','tricks','twenty']){
  let games=0,moves=0,longest=0,strongWins=0,easyWins=0,draws=0;
  for(let seed=10;seed<=99;seed++)for(const levels of [[false,false],[true,true],[true,false]]){
    const m=new Match(id,seed),wins=[0,0];
    for(let round=0;round<2;round++){
      if(round)again(m);
      const brains=[{},{}];
      const observe=()=>{
        for(const p of [0,1])observers[id]?.(guarded(m,p),brains[p],p);
      };
      observe();
      while(!m.finished){
        assert.ok(m.seq<500,JSON.stringify({id,seed,round,levels,seq:m.seq}));
        const before=JSON.stringify(m);
        const c=choose(m,levels[m.next],brains[m.turn]);
        assert.equal(JSON.stringify(m),before);
        play(m,c);
        const after=JSON.stringify(m);
        observe();assert.equal(JSON.stringify(m),after);
        moves++;
      }
      if(levels[0]!==levels[1]){
        if(m.winner===null)draws++;
        else if(levels[m.winner])strongWins++;
        else easyWins++;
      }
      if(m.winner!==null)wins[m.winner]++;
      assert.deepEqual(m.wins,wins);
      if(id==='tricks')assert.equal(m.seq,18);
      longest=Math.max(longest,m.seq);games++;
    }
  }
  console.log(id,{games,moves,longest,strongWins,easyWins,draws});
}
