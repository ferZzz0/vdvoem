import assert from 'node:assert/strict';
import { Match, register } from '../board.js';
import { info, rules } from '../extra.js';
import { render } from '../more-ui.js';

const titles = Object.keys(rules);
assert.equal(titles.length, 18);
for (const id of titles) register(id, info[id], rules[id]);

// Проверяем не только разрешённые ходы, но и повторную доставку одного сообщения.
function step(m, cell) {
  const player = m.next;
  const event = { type: 'move', round: m.round, seq: m.seq, cell };
  assert.equal(m.apply(event, 1 - player), false);
  assert.equal(m.apply({ ...event, seq: event.seq + 1 }, player), false);
  assert.ok(m.apply(event, player), `${m.id}, ход ${m.seq}, действие ${cell}`);
  assert.equal(m.apply(event, player), false);
}
function play(id, moves = []) {
  const m = new Match(id, 32);
  for (const i of moves) step(m, i);
  return m;
}
function screen(m,ctx={}) {
  const table={classList:{add(){}},style:{setProperty(){}}},aid={},hint={};
  ctx={local:true,sel:null,mode:0,...ctx};
  const wait=!ctx.local&&ctx.side!==m.next;
  const redraw=()=>render({m,ctx,table,aid,hint,wait,lock:m.finished||wait,redraw,play:i=>{step(m,i);ctx.sel=null;redraw()}});
  redraw();
  const button=i=>(table.innerHTML+aid.innerHTML).match(/<button[^>]+>/g)?.find(b=>b.includes('data-play="'+i+'"'));
  const click=i=>{
    const el=button(i);
    assert.ok(el&&!el.includes('disabled'),m.id+' '+i+' '+hint.textContent);
    table.onclick({target:{closest:()=>({dataset:{play:String(i)}})}});
  };
  return {table,aid,hint,button,click};
}

function chess(moves) {
  const m = play('chess');
  assert.equal(m.moves.length, 20);
  for (const move of moves.split(' ')) {
    const i = m.moves.findIndex(v => v.from + v.to + (v.promotion ?? '') === move);
    assert.notEqual(i, -1, move);
    step(m, i);
  }
  return m;
}
assert.equal(chess('f2f3 e7e5 g2g4 d8h4').winner, 1);
assert.equal(screen(chess('f2f3 e7e5 g2g4 d8h4')).hint.textContent,'Мат');
const castle=screen(chess('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6'));
castle.click(60);
assert.match(castle.button(62),/castle/);
const take=screen(chess('e2e4 a7a6 e4e5 d7d5'));
take.click(28);
assert.match(take.button(19),/victim/);
const reverse=screen(play('chess'),{local:false,side:1});
assert.match(reverse.table.innerHTML,/^<button[^>]*data-play="63"[^>]*disabled/);
assert.deepEqual(chess('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 e1g1').board.slice(60), ['', 'R', 'K', '']);
const ep = chess('e2e4 a7a6 e4e5 d7d5 e5d6');
assert.equal(ep.board[19], 'P');
assert.equal(ep.board[27], '');
const promotion = chess('a2a4 b7b5 a4b5 a7a6 b5a6 h7h6 a6a7 h6h5');
assert.deepEqual(promotion.moves.filter(v => v.from === 'a7' && v.to === 'b8').map(v => v.promotion).sort(), ['b','n','q','r']);
const dialog=screen(promotion);
dialog.click(8);dialog.click(1);
assert.equal(dialog.aid.innerHTML.match(/data-play="promotion/g).length,4);
dialog.click('promotion'+promotion.moves.findIndex(v => v.promotion === 'n' && v.to === 'b8'));
assert.equal(promotion.board[1], 'N');
const repeat = chess('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8');
assert.ok(repeat.finished && repeat.winner === null);

const fleet = play('fleet');
for (let i=0;i<100;i++) if (fleet.ships[1][i] === 1) step(fleet, i);
assert.equal(fleet.winner, 0);
assert.deepEqual(fleet.score, [20, 0]);
assert.equal(fleet.sunk[0].length,20);
for(const side of [0,1])assert.ok(fleet.apply({type:'again',round:0},side));
assert.deepEqual(fleet.lastShot,[-1,-1]);
const target=fleet.fleets[1][0];
for(const i of target.slice(0,-1))step(fleet,i);
assert.match(fleet.report,/Попадание/);
step(fleet,target.at(-1));
assert.match(fleet.report,/Потоплен/);
for(const ship of fleet.fleets[1].slice(1))for(const i of ship)step(fleet,i);
assert.equal(fleet.winner,1);
assert.equal(screen(fleet).table.innerHTML.match(/blast sunk/g).length,20);
assert.equal(screen(fleet,{local:false,side:0}).table.innerHTML.match(/blast/g),null);

const twenty = play('twenty');
twenty.hands = [[0, 13], [12, 25]];
twenty.deck = [8];
step(twenty, 0);
assert.equal(twenty.score[0], 21);
step(twenty, 1);
assert.equal(twenty.winner, 0);
const bust = play('twenty');
bust.hands = [[11, 25], [10, 24]];
bust.deck = [5, 7];
step(bust, 0); step(bust, 0);
assert.ok(bust.finished && bust.winner === null);

const domino = play('domino');
domino.hands = [[4, 1], [13, 2]];
domino.chain = [[2,3]];
step(domino, 4); step(domino, 41);
assert.deepEqual(domino.chain, [[1,2], [2,3], [3,4]]);
const lock = play('domino');
lock.deck = [0]; lock.chain = [[6,6]]; lock.hands = [[2], [5]];
assert.deepEqual(lock.legal(), [56]);
step(lock, 56);
assert.equal(lock.winner, 0);
assert.match(screen(lock).hint.textContent,/Рыба/);
const draw=play('domino');
draw.deck=[8,4];draw.chain=[[1,2]];draw.hands=[[0],[3]];
const hand=screen(draw);
hand.click('show');hand.click(56);
assert.ok(!hand.button('show')&&hand.button('b4'));
hand.click('b4');
// Сверху указаны текущие концы, снизу — пара, которая останется после хода.
assert.match(hand.button('left'),/Поставить слева, новый конец 2/);
assert.match(hand.button('right'),/Поставить справа, новый конец 1/);
assert.match(hand.button(4),/Поставить слева, концы 2 и 2/);
assert.match(hand.button(32),/Поставить справа, концы 1 и 1/);
const left=play('domino');
left.hands=draw.hands.map(h=>h.slice());left.chain=[[1,2]];left.deck=draw.deck.slice();
step(left,4);
assert.deepEqual(left.chain,[[2,1],[1,2]]);
hand.click(32);
assert.deepEqual(draw.chain,[[1,2],[2,1]]);
assert.ok(hand.button('show')&&!hand.button('b3'));

const pig = play('pig');
pig.dice = () => 5;
step(pig, 0); step(pig, 0);
assert.equal(pig.bank, 12);
pig.dice = () => 0;
step(pig, 0);
assert.equal(pig.bank, 0);
assert.equal(pig.next, 1);
pig.score[1] = 48;
pig.dice = () => 1;
step(pig, 0);assert.ok(!pig.finished);
step(pig, 1);assert.equal(pig.winner, 1);
assert.equal(pig.die,0);

for (const a of [0,1,2]) for (const b of [0,1,2]) {
  const rps = play('rps', [a,b]);
  assert.equal(rps.result.w, [[-1,0,1],[1,-1,0],[0,1,-1]][a][b]);
  const penalty = play('penalty', [a,b]);
  assert.equal(penalty.result.w, a === b ? 1 : 0);
  assert.equal(penalty.next, 1);
}

assert.equal(play('hex', [6,0,12,1,18,2,24,3,30,4,36,5,42]).winner, 0);
assert.equal(play('hex', [0,7,1,8,2,9,3,10,4,11,5,12,6,13]).winner, 1);
const flood = play('flood');
flood.board.fill(-1); flood.board[42] = 0; flood.board[6] = 1;
flood.paint.fill(4); flood.paint[42] = 0; flood.paint[6] = 1;
for (const i of [43, 44, 37, 31]) flood.paint[i] = 2;
step(flood, 2);
assert.equal(flood.score[0], 4);
assert.deepEqual(flood.changed.slice().sort(),[37,43,44]);
assert.equal(flood.board[31], -1, 'По диагонали территория не растёт');
assert.deepEqual(flood.legal(), [0,3,4,5]);

const virus = play('ataxx', [8, 6*64+4]);
assert.deepEqual(virus.score, [3,2]);
assert.equal(virus.board[6], -1);
const race = play('race');
race.board[18] = 1; race.board[19] = 1;
assert.ok(!race.legal().includes(24*64+18));
step(race, 24*64+19);
assert.equal(race.board[19], 0);
const ice = play('isola', [37]);
assert.ok(ice.remove && ice.next === 0 && ice.legal().includes(45) && !ice.legal().includes(37));
step(ice, 45);
assert.equal(ice.next, 1);
const trail = play('trail', [38,10]);
assert.ok(!trail.legal().includes(45) && !trail.legal().includes(30));
const sos = play('sos', [6,7,8,11,13,16,17,18,37]);
assert.equal(sos.score[0], 4);
assert.equal(sos.next, 0);
assert.equal(play('sum', [1,0,4,2,7]).winner, 0);
const stacks = play('stacks', [1]);
assert.equal(stacks.heights[1], 2);
assert.equal(stacks.board[1], 0);
const mill = play('mill', [0,8,1,9,2]);
assert.deepEqual(mill.legal(), [608,609]);
step(mill, 608);
assert.deepEqual(mill.score, [3,1]);
assert.equal(mill.next, 1);
assert.equal(play('sim', [0,9,2,14,1]).winner, 1);

// Две независимые копии партии должны одинаково обработать весь обмен, включая реванш.
function verify(m, twin) {
  assert.deepEqual(m.board, twin.board);
  assert.deepEqual(m.score, twin.score);
  assert.equal(m.next, twin.next);
  assert.equal(m.finished, twin.finished);
  assert.equal(m.winner, twin.winner);
  if (m.id === 'chess') {
    assert.equal(m.chess.fen(), twin.chess.fen());
    assert.deepEqual(m.moves, twin.moves);
  }
  if (m.id === 'fleet') {
    assert.deepEqual(m.ships, twin.ships);
    assert.deepEqual(m.shots, twin.shots);
    for (const p of [0,1]) {
      assert.equal(m.ships[p].filter(v => v === 1).length, 20);
      assert.equal(m.shots[p].filter(v => v === 1).length, m.score[p]);
    }
  }
  if (m.id === 'twenty' || m.id === 'domino') {
    assert.deepEqual(m.hands, twin.hands);
    assert.deepEqual(m.deck, twin.deck);
    const cards = m.deck.concat(...m.hands);
    if (m.id === 'domino') {
      assert.deepEqual(m.chain, twin.chain);
      for (let i=0;i<m.chain.length;i++) {
        const [a,b] = m.chain[i];
        if(i) assert.equal(a,m.chain[i-1][1]);
        cards.push(Math.max(a,b)*(Math.max(a,b)+1)/2 + Math.min(a,b));
      }
    }
    assert.equal(cards.length, m.id === 'domino' ? 28 : 52);
    assert.equal(new Set(cards).size, cards.length);
  }
  if (m.id === 'pig') {
    assert.equal(m.die, twin.die);
    assert.equal(m.bank, twin.bank);
  }
  if (m.id === 'flood') {
    assert.deepEqual(m.paint, twin.paint);
    assert.ok(m.board.every((owner, i) => owner<0 || m.paint[i] === m.ink[owner]));
  }
  if (['flood','mill','ataxx','race','stacks'].includes(m.id)) {
    for(const p of [0,1]) assert.equal(m.score[p],m.board.filter(v=>v===p).length);
  }
  if (m.id === 'stacks') {
    assert.equal(m.heights.reduce((n,h)=>n+h,0),24);
    assert.ok(m.heights.every((h,i)=>h<=5 && (!!h === (m.board[i]>=0))));
  }
  if (m.id === 'sos') {
    const distinct = new Set(m.groups.map(([p,a,b])=>a+'-'+b));
    assert.equal(distinct.size, m.score[0]+m.score[1]);
  }
  if (m.id === 'hex' && m.finished) assert.ok(m.line.length >= 7 && m.winner!==null);
  if (m.id === 'sim' && m.finished) assert.ok(m.line.length === 3 && m.winner!==null);
}
let seed=87459;
const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)};
let games=0, moves=0;
for (const id of titles) {
  const samples = id === 'chess' ? 1 : 50;
  for (let k=0;k<samples;k++) {
    const code=10+(k*37)%90;
    const m=new Match(id,code), twin=new Match(id,code);
    for (let round=0;round<2;round++) {
      verify(m,twin);
      assert.equal(m.next,round);
      while (!m.finished) {
        const legal=m.legal();
        assert.ok(legal.length && m.seq<3000, `${id}, партия ${code}, ход ${m.seq}`);
        assert.equal(legal.length, new Set(legal).size, id);
        assert.ok(legal.every(v=>Number.isInteger(v)&&v>=0&&v<=4095));
        const action=legal[random(legal.length)];
        step(m,action);step(twin,action);
        verify(m,twin);
        moves++;
      }
      games++;
      assert.ok(screen(m).hint.textContent.length>0,id);
      for(const match of [m,twin]) {
        assert.deepEqual(match.legal(),[]);
        assert.equal(match.apply({type:'move',cell:0,round,seq:match.seq},match.next),false);
        assert.ok(match.apply({type:'again',round},1));
        assert.ok(!match.apply({type:'again',round},1));
        assert.ok(match.apply({type:'again',round},0));
        assert.equal(match.round,round+1);
        assert.equal(match.seq,0);
      }
      assert.deepEqual(m.wins,twin.wins);
    }
  }
  console.log(info[id][0], samples*2);
}
console.log('Проверено партий',games,'и ходов',moves);

