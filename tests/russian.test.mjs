import assert from 'node:assert/strict';
import {Match} from '../board.js';

// Координаты на доске задаём независимо от функций поиска ходов.
const index=s=>(8-Number(s[1]))*8+'abcdefgh'.indexOf(s[0]);
const code=(a,b)=>index(a)*64+index(b);
const byNumber=(a,b)=>a-b;
function position(pieces,turn=0){
  const m=new Match('draughts');
  m.board.fill(-1);m.score=[0,0];m.turn=turn;m.seen.clear();
  for(const [name,v] of Object.entries(pieces)){
    const i=index(name);
    assert.equal((i%8+Math.floor(i/8))%2,1,'Светлое поле '+name);
    m.board[i]=v;m.score[v%2]++;
  }
  return m;
}
function only(m,from,...to){
  assert.deepEqual(m.legal().sort(byNumber),to.map(b=>code(from,b)).sort(byNumber),
    'Из '+from+' допустимы только '+to.join(', '));
}
function move(m,a,b){
  const n=m.seq;
  assert(m.apply({type:'move',round:m.round,seq:n,cell:code(a,b)},m.next),a+' → '+b);
  assert.equal(m.seq,n+1);
  assert.equal(m.board[index(a)],-1);
  assert.equal(m.from,index(a));assert.equal(m.last,index(b));
}
function reject(m,a,b,player=m.next){
  const state=structuredClone({...m});
  assert.equal(m.apply({type:'move',round:m.round,seq:m.seq,cell:code(a,b)},player),false,
    'Нельзя '+a+' → '+b);
  assert.deepEqual({...m},state,'Запрещённый ход изменил партию');
}
function chain(m,active,...victims){
  assert.equal(m.repeat,true);assert.equal(m.lock,index(active));
  assert.deepEqual(m.captured,victims.map(index));
  for(const name of victims)assert.notEqual(m.board[index(name)],-1,'Рано убрали фигуру на '+name);
}
function cleared(m,...victims){
  assert.equal(m.lock,-1);assert.deepEqual(m.captured,[]);
  for(const name of victims)assert.equal(m.board[index(name)],-1,'Осталась фигура на '+name);
}

let m=new Match('draughts');
assert.equal(m.legal().length,7);assert.deepEqual(m.score,[12,12]);assert.deepEqual(m.captured,[]);
for(const side of [0,1]){
  const opp=1-side;
  m=position({d4:side,h6:opp},side);
  only(m,'d4',...(side?['c3','e3']:['c5','e5']));
  reject(m,'d4',side?'c5':'c3');
  m=position({d4:side,c3:opp,e3:opp,c5:opp+2,e5:opp},side);
  only(m,'d4','b2','f2','b6','f6');
  move(m,'d4',side?'b6':'b2');
  cleared(m,side?'c5':'c3');assert.equal(m.turn,opp);
  m=position({d4:side+2,h6:opp},side);
  only(m,'d4','a1','b2','c3','c5','b6','a7','e3','f2','g1','e5','f6','g7','h8');
  move(m,'d4','h8');assert.equal(m.board[index('h8')],side+2);
  assert.deepEqual(m.score,[1,1]);
  m=position({d4:side+2,b2:opp,b6:opp,f2:opp,f6:opp+2},side);
  only(m,'d4','a1','a7','g1','g7','h8');
  reject(m,'d4','e5');reject(m,'d4','f6');
}

// Нельзя пролететь через своего, две соседние чужие или взять две за один прыжок.
m=position({b2:2,d4:0,f6:1});reject(m,'b2','e5');reject(m,'b2','g7');
m=position({b2:2,d4:1,e5:1});reject(m,'b2','f6');move(m,'b2','c3');
m=position({b2:2,d4:1,f6:1});only(m,'b2','e5');reject(m,'b2','h8');
move(m,'b2','e5');chain(m,'e5','d4');only(m,'e5','g7','h8');
move(m,'e5','h8');cleared(m,'d4','f6');assert.equal(m.winner,0);

// Нет требования брать самое большое число фигур. Начатую серию нельзя
// прерывать даже при наличии взятия у другой шашки.
m=position({b2:0,a5:0,c3:1,e5:3,g7:1,b6:1});
assert.deepEqual(m.legal().sort(byNumber),[code('a5','c7'),code('b2','d4')].sort(byNumber));
reject(m,'b2','a3');move(m,'b2','d4');chain(m,'d4','c3');
only(m,'d4','f6');reject(m,'a5','c7');reject(m,'d4','f6',1);
move(m,'d4','f6');chain(m,'f6','c3','e5');assert.equal(m.board[index('e5')],3);
only(m,'f6','h8');move(m,'f6','h8');cleared(m,'c3','e5','g7');
assert.equal(m.turn,1);assert.deepEqual(m.score,[2,1]);

// Последняя горизонталь сразу даёт возможности дамки, в том числе дальний бой.
for(const [p,src,one,crown,two,dest] of [[0,'b6','c7','d8','g5','h4'],[1,'g3','f2','e1','b4','a5']]){
  m=position({[src]:p,[one]:1-p,[two]:1-p},p);
  move(m,src,crown);chain(m,crown,one);assert.equal(m.board[index(crown)],p+2);
  assert.equal(m.turn,p);only(m,crown,dest);move(m,crown,dest);
  cleared(m,one,two);assert.equal(m.board[index(dest)],p+2);assert.equal(m.winner,p);
}

// Турецкий удар. На c3 нельзя вернуться через побитую d4 к шашке f6.
m=position({e5:2,d4:1,f6:1,b4:1});
move(m,'e5','c3');chain(m,'c3','d4');only(m,'c3','a5');
reject(m,'c3','e5');reject(m,'c3','g7');reject(m,'c3','h8');
move(m,'c3','a5');cleared(m,'b4','d4');assert.equal(m.board[index('f6')],1);
assert.deepEqual(m.score,[1,1]);assert.equal(m.turn,1);

// Дойти до дамки и закончить бой на исходной клетке разрешено.
m=position({d4:0,c5:1,c7:1,e7:1,e5:1});
move(m,'d4','b6');move(m,'b6','d8');move(m,'d8','f6');
chain(m,'f6','c5','c7','e7');move(m,'f6','d4');
assert.equal(m.board[index('d4')],2);assert.equal(m.winner,0);

// Победа блокировкой важнее предельного счётчика тихих ходов.
m=position({c3:2,a3:1,a1:0,c1:0});m.quiet=29;move(m,'c3','b2');
assert.equal(m.winner,0);assert.equal(m.score[1],1);

// На большой дороге должен оставаться только одинокий защитник.
const lane={a3:0,c1:0,e1:0,h8:3};
m=position(lane);m.road=4;move(m,'a3','b4');
assert(m.finished);assert.match(m.drawReason,/дорогу/);
m=position({a3:0,c3:0,e1:0,h8:3});m.road=4;move(m,'a3','b4');
assert(!m.finished);assert.equal(m.road,0);
m=position({b4:0,g3:0,g1:0,d4:3});m.road=4;move(m,'b4','c5');
assert(!m.finished);move(m,'d4','b6');assert.equal(m.road,0);

// Пятнадцать ходов сильной стороны действуют и при более чем семи фигурах.
m=position({a1:2,e1:2,g1:2,a3:0,g3:0,c1:0,b4:0,h6:3});m.bearing=14;
move(m,'a1','b2');assert(m.finished);assert.match(m.drawReason,/15 ходов/);

const few={a1:2,h6:3,c1:0,e7:1},many={...few,f8:1,e1:0};
for(const [pieces,limit] of [[{a1:2,h6:3},5],[few,30],[many,60]]){
  m=position(pieces);m.stable=limit*2-2;
  move(m,'a1','b2');assert(!m.finished);
  move(m,'h6','g5');assert(m.finished);assert.match(m.drawReason,/изменения сил/);
}
for(const n of [6,7,8]){
  const pieces=n===6?many:n===7?{...many,g1:0}:{...many,g1:0,b8:1};
  m=position(pieces);m.quiet=29;move(m,'a1','b2');assert(!m.finished);
  m=position(pieces);m.quiet=49;move(m,'a1','b2');
  assert.equal(m.finished,n<8);
}
m=position(few);m.quiet=28;move(m,'a1','b2');assert(!m.finished);
move(m,'h6','g5');assert(m.finished);assert.equal(m.winner,null);
for(const side of [0,1])assert(m.apply({type:'again',round:0},side));
assert.equal(m.round,1);assert.equal(m.next,1);assert.deepEqual(m.score,[12,12]);
assert.deepEqual(m.captured,[]);assert.equal(m.quiet,0);
console.log('Русские шашки — ход и бой обеих сторон, дамки, цепочки, превращение, турецкий удар, ничья и реванш.');
