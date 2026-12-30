import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import '../library.js';
import {Match,steps} from '../board.js';
import {bots} from '../bot-paths.js';

const apply=(m,i)=>assert(m.apply({type:'move',round:m.round,seq:m.seq,cell:i},m.next));
const freeze=m=>{
  for(const key of Object.keys(m))if(Array.isArray(m[key]))Object.freeze(m[key]);
  return Object.freeze(m);
};
const check=(m,hard=true)=>bots[m.id](freeze(m),Object.freeze(m.legal()),hard,{});
// Проверяем все позиции обычного Нима на этих четырёх рядах.
for(let a=0;a<=1;a++)for(let b=0;b<=3;b++)for(let c=0;c<=5;c++)for(let d=0;d<=7;d++){
  const sum=a^b^c^d;
  if(!sum)continue;
  const m=new Match('nim');m.board=[a,b,c,d];
  const i=check(m);assert.equal(sum^m.board[i>>3]^(i&7),0);
}
for(const hard of [false,true]){
  for(const p of [0,1]){
    const m=new Match('run');m.turn=p;
    m.pawns[p]=p?58:22;m.pawns[1-p]=p?67:13;
    assert.equal(check(m,hard),p?76:4);
    const risk=new Match('run');risk.turn=p;risk.pawns=p?[13,50]:[40,67];
    const stop=check(risk,hard);
    const sim=new Match('run');sim.turn=p;sim.pawns=risk.pawns.slice();apply(sim,stop);
    assert(!steps(sim).some(i=>Math.floor(i/9)===8*(1-p)));
  }
  const m=new Match('pipes',189);apply(m,bots.pipes(m,m.legal(),hard,{}));assert.deepEqual(m.score,[1,0]);
}
const corner=new Match('flip');corner.board[2]=0;corner.board[1]=1;
assert.equal(check(corner),0);

// На разных полях с израсходованными стенами соперникам остаётся найти выход.
for(let seed=1;seed<=24;seed++){
  const m=new Match('run',seed),memory=[{},{}];
  let state=seed;
  for(let k=0;k<200&&m.seq<20;k++){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    m.apply({type:'move',round:0,seq:m.seq,cell:100+(state>>>25)},m.next);
  }
  assert.deepEqual(m.stock,[0,0]);
  while(!m.finished){
    assert(m.seq<110,'Повтор на поле со стенами, seed='+seed);
    apply(m,bots.run(m,m.legal(),Boolean(seed&(1<<m.turn)),memory[m.turn]));
  }
}

for(const id of ['run','pipes','flip','nim']){
  const stats=[[],[]],victories=[0,0],games=+process.env.BOT_GAMES||8;
  let longest=0,draws=0,skips=0;
  for(let seed=1;seed<=games;seed++){
    const m=new Match(id,seed),wins=[0,0];
    const levels=[!!(seed&1),!!(seed&2)];
    for(let round=0;round<2;round++){
      assert.equal(m.next,round);
      const memories=[{},{}];
      while(!m.finished){
        assert(m.seq<110,id+' зациклился, seed='+seed+', раунд='+round+', ходы='+m.history);
        const legal=Object.freeze(m.legal()),before=JSON.stringify(m),hard=levels[m.next];
        const start=performance.now();
        const i=bots[id](m,legal,hard,memories[m.next]);
        stats[+hard].push(performance.now()-start);
        assert(Number.isInteger(i)&&legal.includes(i),id+' ход '+String(i));
        assert.equal(JSON.stringify(m),before,id+' меняет состояние партии');
        apply(m,i);
        if(m.repeat)skips++;
      }
      longest=Math.max(longest,m.seq);
      if(m.winner===null)draws++;
      else{
        wins[m.winner]++;
        if(levels[0]!==levels[1])victories[+levels[m.winner]]++;
      }
      assert.deepEqual(m.wins,wins);
      if(round===0)for(const player of [0,1])assert(m.apply({type:'again',round},player));
    }
  }
  const metrics=stats.map(times=>{
    const mean=times.reduce((a,b)=>a+b,0)/times.length;
    times.sort((a,b)=>a-b);
    assert(mean<20,id+' среднее время больше 20 мс');
    return {moves:times.length,meanMs:+mean.toFixed(3),p95Ms:+times[Math.floor(.95*times.length)].toFixed(3)};
  });
  console.log(id,JSON.stringify({games:games*2,metrics,longest,draws,skips,victories}));
}
