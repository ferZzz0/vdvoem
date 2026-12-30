import assert from 'node:assert/strict';
import '../library.js';
import {Match} from '../board.js';
import {bots} from '../bot-motion.js';

assert.deepEqual(Object.keys(bots).sort(),['golf','isola','trail']);
const stats={};
function select(m,hard,brain={}){
  const legal=m.legal(),copy=legal.slice();
  const state=structuredClone(m);
  const start=performance.now();
  const move=bots[m.id](m,legal,hard,brain);
  const elapsed=performance.now()-start;
  assert.ok(Number.isInteger(move)&&copy.includes(move),m.id+' · недопустимое действие '+move);
  assert.deepEqual(legal,copy);
  assert.deepEqual(structuredClone(m),state);
  const bucket=stats[m.id+' '+(hard?'сильный':'лёгкий')]??={time:0,count:0};
  bucket.time+=elapsed;bucket.count++;
  return move;
}
function play(m,hard,brain){
  const cell=select(m,hard,brain);
  assert.equal(m.apply({type:'move',round:m.round,seq:m.seq,cell},m.next),true);
  return cell;
}
function puzzle(id,players,free){
  const m=new Match(id,52);
  m.board.fill(2);m.players=players;
  players.forEach((v,p)=>m.board[v]=p);
  free.forEach(v=>m.board[v]=-1);
  return m;
}

for(const hard of [true,false]){
  const trap=puzzle('trail',[23,25],[16,17,22,24,29]);
  assert.equal(play(trap,hard),24);assert.equal(trap.winner,0);
  const route=puzzle('trail',[15,40],[8,16,17,18,19,33,39]);
  assert.equal(select(route,hard),16);
  const ice=puzzle('isola',[2,0],[1,3,8,9,10,11,12]),brain={};
  const step=play(ice,hard,brain);
  assert.ok([1,8].includes(step));
  assert.ok(ice.remove);assert.equal(ice.turn,0);
  assert.equal(select(ice,hard,{}),9-step);
  assert.equal(play(ice,hard,brain),9-step);
  assert.equal(ice.winner,0);
  for(const p of [0,1]){
    const putt=new Match('golf',10);
    putt.turn=p;putt.board[p]=[180,108];
    play(putt,hard);assert.ok(putt.shot.sunk);
  }
}
const bank=new Match('golf',10);
play(bank,true);assert.ok(bank.shot.sunk&&bank.shot.path.length>2);

for(const id of Object.keys(bots)){
  const wins=[0,0,0],byRound=[0,0];
  for(let seed=10;seed<30;seed++){
    const m=new Match(id,seed);
    const memory=[{},{}];
    for(let round=0;round<2;round++){
      assert.equal(m.round,round);assert.equal(m.next,round);
      while(!m.finished){
        assert.ok(m.seq<(id==='golf'?16:id==='trail'?47:94));
        play(m,m.next===1,memory[m.next]);
      }
      wins[m.winner??2]++;
      if(m.winner===1)byRound[round]++;
      if(!round)for(const side of [1,0])assert.equal(m.apply({type:'again',round},side),true);
    }
  }
  assert.ok(wins[1]>wins[0]&&byRound.every(n=>n>0));
  for(const hard of [false,true]){
    const m=new Match(id,87),memory=[{},{}];
    while(!m.finished)play(m,hard,memory[m.next]);
  }
  console.log(id,'· победы лёгкого, сильного и ничьи',wins,'· сильный вторым и первым',byRound);
}
for(const [name,{time,count}] of Object.entries(stats)){
  console.log(name,'· решений',count,'· среднее', (time/count).toFixed(2),'мс');
}
