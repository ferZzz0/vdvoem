import assert from 'node:assert/strict';


const root='../';
const {Match,register}=await import(root+'board.js');
const {info,rules,statNames,colors,covers,render}=await import(root+'tricks.js');
const rule=rules.tricks;
register('tricks',info.tricks,rule);
assert.deepEqual(info.tricks.slice(0,2),['Взятки','Карты']);
assert.equal(statNames.tricks,'Взяток');
assert.match(colors.tricks,/^#[0-9a-f]{6}$/i);
assert.match(covers.tricks,/<path/);
assert.doesNotMatch(covers.tricks,/<svg/);

function game(seed=31,round=0){
  const m=new Match('tricks',seed);
  if(round){m.round=round;m.reset()}
  return m;
}
const message=(m,cell)=>({type:'move',round:m.round,seq:m.seq,cell});
function act(m,cell){
  const msg=message(m,cell);
  const player=m.next;
  assert.equal(m.apply(msg,1-player),false);
  assert.equal(m.apply(msg,player),true);
  assert.equal(m.apply(msg,player),false);
}
function example(a,b,trump=3){
  const m=game();
  m.hands=[a,b];m.trump=trump;
  return m;
}

// Когда масть есть, нельзя сбросить козырь или постороннюю карту.
let m=example([5,12,22],[2,8,11,30]);
act(m,5);assert.deepEqual(m.legal(),[2,8]);
assert.equal(m.apply(message(m,30),1),false);
assert.equal(m.apply(message(m,11),1),false);
assert.deepEqual(m.hands[1],[2,8,11,30]);
act(m,2);assert.equal(m.turn,0);assert.deepEqual(m.score,[1,0]);
m=example([1,18],[2,5]);act(m,1);act(m,2);
assert.equal(m.turn,1);assert.deepEqual(m.score,[0,1]);
assert.deepEqual(m.tricks,[{leader:0,first:1,second:2,winner:1}]);
// Нет масти — козырь обязателен. Младший козырь бьёт простого туза.
m=example([8,1],[17,27,29]);act(m,8);assert.deepEqual(m.legal(),[27,29]);
act(m,27);assert.equal(m.turn,1);
// Козырный ход и ответ младшим козырем. Без масти и козыря годится любая карта.
m=example([35,1],[28,10,26]);act(m,35);assert.deepEqual(m.legal(),[28]);
act(m,28);assert.equal(m.turn,0);act(m,1);assert.deepEqual(m.legal(),[10,26]);
act(m,26);assert.equal(m.turn,0);assert.deepEqual(m.score,[2,0]);

function view(m,side,local=false){
  const table={},hint={},aid={},ctx={side,local};
  function redraw(){
    const wait=!local&&m.next!==side;
    render({m,ctx,table,hint,aid,lock:wait||m.finished||ctx.stale,wait,
      play:c=>{act(m,c);redraw()},redraw,fresh:true});
  }
  const click=(dataset,detail=1)=>table.onclick({detail,target:{closest:()=>({dataset})}});
  const codes=()=>[...table.innerHTML.matchAll(/data-play="(\d+)"([^>]*)>/g)]
    .map(([,s,attrs])=>({cell:Number(s),disabled:attrs.includes('disabled')}));
  redraw();return {table,hint,aid,ctx,redraw,click,codes};
}

// Разметка ожидающего не зависит от того, может ли соперник ответить в масть.
m=example([2,4,19],[1,8,22]);act(m,2);
const waiting=view(m,0),reply=view(m,1);
assert.deepEqual(reply.codes().filter(o=>!o.disabled).map(o=>o.cell),[1,8]);
assert.match(reply.hint.textContent,/в масть/);
assert.ok(waiting.codes().every(o=>o.disabled));
waiting.click({play:'8'});assert.equal(m.seq,1);
const masked=example(m.hands[0],[10,23,30]);masked.board=[2];masked.turn=1;masked.seq=1;
assert.equal(view(masked,0).table.innerHTML,waiting.table.innerHTML);
assert.match(view(masked,1).hint.textContent,/козырем/);
Object.defineProperty(masked.hands,1,{get(){throw Error('Чтение чужой руки')}});
assert.equal(view(masked,0).table.innerHTML,waiting.table.innerHTML);
reply.ctx.stale=true;reply.redraw();
assert.ok(reply.codes().every(o=>o.disabled));
reply.click({play:'8'});assert.equal(m.seq,1);
reply.ctx.stale=false;reply.redraw();reply.click({play:'8'});
assert.equal(m.seq,2);assert.match(reply.table.innerHTML,/Ваша взятка/);

// При передаче телефона нет ни кнопок карт, ни подсказок о составе руки.
m=example([3,5,8],[4,6,7]);
const deal=m.hands;
m.hands=new Proxy(deal,{get(){throw Error('Чтение карт при передаче телефона')}});
const local=view(m,0,true);
m.hands=deal;
assert.deepEqual(local.codes(),[]);assert.match(local.aid.innerHTML,/data-show/);
local.click({play:'3'});assert.equal(m.seq,0);
local.click({show:''});assert.equal(local.codes().length,3);
const old=local.table.onclick;
local.click({play:'3'});assert.deepEqual(local.codes(),[]);
local.click({show:''},2);assert.deepEqual(local.codes(),[]);
local.click({show:''});assert.equal(local.codes().length,3);
local.click({play:'4'});assert.equal(m.turn,1);assert.equal(local.codes().length,2);
old({target:{closest:()=>({dataset:{play:'5'}})}});assert.equal(m.seq,2);
local.click({play:'6'});assert.deepEqual(local.codes(),[]);
assert.match(local.table.innerHTML,/Коралл, ваш ход/);

const sorted=a=>[...a].sort((a,b)=>a-b);
let parties=0,moves=0;
const trumpSet=new Set();
for(let seed=10;seed<=99;seed++)for(let round=0;round<4;round++){
  m=game(seed,round);const peer=game(seed,round);
  assert.equal(m.next,round%2);
  assert.deepEqual(m.hands,peer.hands);assert.equal(m.trump,peer.trump);
  assert.notDeepEqual(m.hands,game(seed,round+1).hands);
  assert.equal(m.hands[0].length,9);assert.equal(m.hands[1].length,9);
  const initial=sorted(m.hands.flat());
  assert.equal(new Set(initial).size,18);assert.ok(initial.every(c=>c>=0&&c<=35));
  assert.ok(m.trump>=0&&m.trump<4);trumpSet.add(m.trump);
  const replay=[];
  while(!m.finished){
    const actor=m.turn,legal=m.legal();
    assert.ok(legal.length&&m.seq<18);
    assert.deepEqual(legal,peer.legal());
    if(seed<=25)for(const p of [0,1]){
      const buttons=view(m,p^m.x).codes();
      assert.deepEqual(sorted(buttons.map(b=>b.cell)),sorted(m.hands[p]));
      assert.deepEqual(sorted(buttons.filter(b=>!b.disabled).map(b=>b.cell)),p===actor?sorted(legal):[]);
    }
    const cell=legal[(m.seq*17+seed*3+round)%legal.length];
    const first=m.board[0];
    act(m,cell);act(peer,cell);replay.push(cell);
    if(first!==undefined){
      // Независимое сравнение: козырь старше ведущей масти, у сброса нет силы.
      const power=c=>Math.floor(c/9)===m.trump?20+c%9:
        Math.floor(c/9)===Math.floor(first/9)?10+c%9:0;
      const winner=power(first)>power(cell)?1-actor:actor;
      assert.equal(m.tricks.at(-1).winner,winner);
      if(!m.finished)assert.equal(m.turn,winner);
    }
    assert.deepEqual(m.score,peer.score);
    assert.equal(m.score[0]+m.score[1],Math.floor(m.seq/2));
    assert.deepEqual(sorted([...m.board,...m.hands.flat(),...m.tricks.flatMap(t=>[t.first,t.second])]),initial);
    moves++;
  }
  assert.equal(m.seq,18);assert.equal(m.tricks.length,9);assert.deepEqual(m.legal(),[]);
  assert.deepEqual(m.hands,[[],[]]);assert.deepEqual(m.board,[]);
  assert.equal(m.winner,(m.score[0]>m.score[1]?0:1)^m.x);
  assert.equal(m.wins[m.winner],1);assert.deepEqual(view(m,0).codes(),[]);
  const restored=game(seed,round);
  for(const c of replay)act(restored,c);
  assert.deepEqual(restored.tricks,m.tricks);assert.equal(restored.winner,m.winner);
  assert.equal(m.apply({type:'again',round},0),true);
  assert.equal(m.apply({type:'again',round},1),true);
  assert.equal(m.next,(round+1)%2);assert.deepEqual(m.score,[0,0]);assert.deepEqual(m.tricks,[]);
  assert.deepEqual(m.hands,game(seed,round+1).hands);parties++;
}
assert.equal(trumpSet.size,4);
console.log('Взятки',{parties,moves,tricks:moves/2});
