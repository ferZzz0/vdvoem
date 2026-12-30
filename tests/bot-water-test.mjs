import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import '../library.js';
import {Match} from '../board.js';
import {bots} from '../bot-water.js';

const ids=['fleet','treasure','hex','flood'];
assert.deepEqual(Object.keys(bots).sort(),ids.slice().sort());
function publicFleet(m){
 // Запрещены даже seed и чужой журнал выстрелов.
 const allowed=['turn','shots','sunk','fleetLog'];
 return new Proxy(m,{get(o,key){
  assert.ok(allowed.includes(key),'Запрещённое поле '+String(key));
  if(key==='turn')return o.turn;
  return new Proxy(o[key],{get(rows,k){
   assert.equal(k,String(o.turn));
   return rows[k];
  }});
 }});
}
function tactics(){
 for(const hard of [false,true]){
  for(const p of [0,1])for(const side of [0,1]){
   const m=new Match('hex',10);
   m.turn=p;
   for(let i=0;i<7;i++)if(i!==3)m.board[side?21+i:3+i*7]=side;
   assert.equal(bots.hex(m,m.legal(),hard,{}),24);
  }
  const m=new Match('flood',10);
  m.board.fill(0,0,24);m.board.fill(1,25);m.board[24]=-1;m.paint[24]=3;
  m.score=[24,24];
  assert.equal(bots.flood(m,m.legal(),hard,{}),3);
 }
 for(const stride of [1,10]){
  const m=new Match('fleet',10);
  m.shots[0][0]=m.shots[0][stride]=1;
  m.fleetLog[0]=[{size:3,wreck:[]}];
  assert.equal(bots.fleet(publicFleet(m),m.legal(),true,{}),2*stride);
 }
 const m=new Match('treasure',10);
 m.board.fill(0);m.board[10]=-2;m.board[21]=3;
 m.score=[3,3];
 assert.equal(bots.treasure(m,m.legal(),true,{}),21);
}
function run(id){
 const scores=[0,0,0],timing=[[],[]];
 for(let seed=10;seed<22;seed++){
  const m=new Match(id,seed);
  for(let round=0;round<4;round++){
   const memory=[{},{}];
   while(!m.finished){
    const turn=m.turn,owner=m.next,hard=round<2?owner===0:round===2;
    const legal=Object.freeze(m.legal()),before=JSON.stringify(m);
    const state=id==='fleet'?publicFleet(m):m;
    const start=performance.now();
    const cell=bots[id](state,legal,hard,memory[owner]);
    timing[Number(hard)].push(performance.now()-start);
    assert.ok(Number.isInteger(cell)&&legal.includes(cell),id+' ход '+cell);
    assert.equal(JSON.stringify(m),before);
    assert.equal(m.turn,turn);
    const message={type:'move',cell,round,seq:m.seq};
    assert.ok(m.apply(message,owner));
    assert.equal(m.apply(message,owner),false);
    assert.ok(m.seq<=({fleet:199,treasure:23,hex:49,flood:60})[id]);
   }
   if(round<2)scores[m.winner??2]++;
   for(const player of [0,1])assert.ok(m.apply({type:'again',round},player));
   assert.equal(m.seq,0);assert.equal(m.round,round+1);
  }
 }
 const times=timing.map(a=>{
  a.sort((x,y)=>x-y);
  const avg=a.reduce((s,n)=>s+n,0)/a.length;
  const p95=a[Math.floor(a.length*.95)];
  return 'ходов '+a.length+', среднее '+avg.toFixed(3)+' мс, 95-й процентиль '+p95.toFixed(3)+' мс';
 });
 console.log(id+' · 48 партий · сильный / лёгкий / ничья '+scores.join('/')+' · '+times.join(' · '));
}
const original=Math.random;
try{
 let state=82186;
 Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 tactics();
 for(const id of ids)run(id);
}finally{Math.random=original}
