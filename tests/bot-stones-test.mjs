import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import '../library.js';
import {Match} from '../board.js';
import {bots} from '../bot-stones.js';

const ids=['draughts','corners','race','ataxx','stacks'];
const state=m=>JSON.stringify(m,(_,v)=>v instanceof Map?[...v]:v);
function decide(m,hard,brain={},time=[]){
 const legal=m.legal(),before=state(m),unchanged=legal.slice();
 const start=performance.now(),move=bots[m.id](m,legal,hard,brain);
 time.push(performance.now()-start);
 assert.ok(Number.isInteger(move)&&legal.includes(move),m.id+' выбрал недопустимый ход '+move);
 assert.equal(state(m),before,m.id+' изменил партию при обдумывании');
 assert.deepEqual(legal,unchanged);
 return move;
}
function fixture(id,pieces,turn=0){
 const m=new Match(id,43);
 m.board.fill(-1);Object.assign(m.board,pieces);m.turn=turn;
 m.score=[0,1].map(p=>m.board.filter(v=>v>=0&&v%2===p).length);
 return m;
}
function move(m,cell){
 assert.ok(m.apply({type:'move',round:m.round,seq:m.seq,cell},m.next));
}
// Разрешены диагонали без взятия. Снять последнюю пешку можно до финиша.
{
 const m=fixture('race',{20:0,14:1,15:1});
 const allowed=m.legal().filter(code=>(code>>6)===20).map(code=>code%64);
 assert.deepEqual(allowed,[13,15]);
 const last=fixture('race',{20:0,15:1});
 move(last,20*64+15);assert.equal(last.winner,0);assert.deepEqual(last.score,[1,0]);
}
// Башню любого цвета можно передвинуть на соседнюю. Пять выше четырёх
// только при равном количестве башен, а при полном равенстве — ничья.
for(const h of [4,5]){
 const m=fixture('stacks',{0:1,6:0,24:0});
 m.heights.fill(0);m.heights[0]=3;m.heights[6]=2;m.heights[24]=h;
 assert(m.legal().includes(6*64));assert(!m.legal().includes(1));
 move(m,6);assert.deepEqual(m.score,[1,1]);assert.equal(m.board[6],1);
 assert.equal(m.heights[6],5);assert(m.finished);assert.equal(m.winner,h===5?null:1);
}
// Прыжок на два по одной оси и один по другой, затем предел ходов.
{
 const m=fixture('ataxx',{0:0,48:1});
 m.seq=119;move(m,9);assert.equal(m.board[0],-1);assert.equal(m.board[9],0);
 assert(m.finished);assert.equal(m.winner,null);
}
// Противнику негде поставить фишку даже прыжком. Ход остаётся у игрока.
{
 const m=fixture('ataxx',{0:1,1:0,2:0,7:0,8:0,9:0,14:0,15:0,16:0,48:0});
 move(m,48*64+40);assert(m.repeat);assert.equal(m.turn,0);assert(!m.finished);
 assert.equal(m.board[48],0);assert.equal(m.board[40],0);
}
for(const hard of [false,true]){
 let m=fixture('draughts',{42:0,35:1,21:1,40:0});
 move(m,decide(m,hard));assert.equal(m.lock,28);
 move(m,decide(m,hard));assert.equal(m.winner,0);
 m=fixture('draughts',{17:0,10:1,12:1});move(m,decide(m,hard));
 assert.equal(m.board[3],2);assert.equal(m.turn,0);assert.equal(m.lock,3);move(m,decide(m,hard));assert.equal(m.winner,0);
 m=fixture('race',{6:0,24:0,25:1});move(m,decide(m,hard));assert.equal(m.winner,0);
 m=fixture('race',{7:0,24:1,30:0,32:0});move(m,decide(m,hard));assert.equal(m.winner,0);
 m=fixture('race',{12:0,28:1,33:0});move(m,decide(m,hard));assert.equal(m.last,28);
 m=fixture('corners',{4:0,5:1,6:0,7:0,13:0,14:0,15:0,21:0,22:0,23:0});
 m.score=[8,0];move(m,decide(m,hard));assert.equal(m.winner,0);assert.ok(m.swap);
 m=fixture('ataxx',{0:0,24:0,33:1});move(m,decide(m,hard));assert.equal(m.winner,0);
 m=fixture('stacks',{6:0,7:1,23:1});m.heights.fill(0);m.heights[6]=2;m.heights[7]=3;m.heights[23]=4;
 move(m,decide(m,hard));assert.equal(m.winner,0);
}
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
const games=Number(process.argv[2]||4);
for(const id of ids){
 const time=[[],[]],results=[0,0,0];
 let longest=0;
 for(let game=0;game<games;game++){
   const m=new Match(id,11+game*3);
   const levels=game===0?[false,false]:game===1?[true,true]:[true,false];
   for(let round=0;round<2;round++){
     assert.equal(m.round,round);assert.equal(m.next,round);
     const memory=[{},{}];
     while(!m.finished){
       const side=m.next,hard=levels[side];
       if(m.seq===0)assert.equal(decide(m,hard),decide(m,hard));
       const code=decide(m,hard,memory[side],time[+hard]);
       move(m,code);
       assert.ok(m.seq<=500,id+' не завершилась');
     }
     if(game>=2)results[m.winner??2]++;
     longest=Math.max(longest,m.seq);
     for(const player of [0,1])assert.ok(m.apply({type:'again',round},player));
     assert.ok(!m.finished&&m.seq===0);
   }
 }
 console.log(id,'партий',games*2,'макс. ходов',longest,'сильный/лёгкий/ничья',results,
  'среднее, мс',time.map(a=>mean(a).toFixed(3)),'макс., мс',time.map(a=>Math.max(...a).toFixed(2)));
 for(const a of time)if(a.length)assert.ok(mean(a)<20,id+' среднее время выше 20 мс');
}
