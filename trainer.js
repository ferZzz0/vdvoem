import * as paths from './bot-paths.js';
import * as chess from './bot-chess.js';
import * as cards from './bot-cards.js';
import * as lines from './bot-lines.js';
import * as sport from './bot-sport.js';
import * as motion from './bot-motion.js';
import * as tactics from './bot-tactics.js';
import * as puzzles from './bot-puzzles.js';
import * as water from './bot-water.js';
import * as table from './bot-table.js';
import * as stones from './bot-stones.js';
import {sides,side} from './extra.js';
import {Match,range} from './board.js';

const packs=[paths,chess,cards,lines,sport,motion,tactics,puzzles,water,table,stones];
const random=a=>a[Math.floor(Math.random()*a.length)];
// Для каждого ребра храним четыре пары других сторон треугольника.
const danger=sides.map(([a,b])=>range(6).filter(i=>i!==a&&i!==b).map(i=>(1<<side(i,a))|(1<<side(i,b))));
const safe=(hand,i)=>!danger[i].some(pair=>(hand&pair)===pair);
function sim(m,legal,hard){
  const hands=[0,0];
  m.board.forEach((v,i)=>{if(v>=0)hands[v]|=1<<i});
  const mine=hands[m.turn],theirs=hands[1-m.turn],next=legal.filter(i=>safe(mine,i));
  if(!next.length)return random(legal);
  if(!hard)return random(next);
  // Считаем сколько безопасных продолжений останется, в эндшпиле ищем до конца.
  function score(a,b,d,lo,hi){
    let options=0,other=0;
    for(const i of legal)if(!((a|b)&(1<<i))){
      if(safe(a,i))options|=1<<i;
      if(safe(b,i))other++;
    }
    if(!options)return -100-d;
    if(!d){
      let n=0;
      while(options){options&=options-1;n++}
      return n-other;
    }
    let top=-Infinity;
    while(options){
      const bit=options&-options;
      options^=bit;
      top=Math.max(top,-score(b,a|bit,d-1,-hi,-lo));
      lo=Math.max(lo,top);
      if(lo>=hi)break;
    }
    return top;
  }
  const depth=legal.length<=9?legal.length-1:legal.length>12?2:3;
  const ratings=next.map(i=>-score(theirs,mine|(1<<i),depth,-Infinity,Infinity));
  const top=Math.max(...ratings);
  return random(next.filter((_,k)=>ratings[k]===top));
}

const triples=range(25).map(()=>[]);
for(const i of range(25))for(const d of [1,4,5,6]){
  const j=i+d,k=i+2*d;
  if(k<25&&Math.abs(k%5-i%5)<=2)for(const pos of [i,j,k])triples[pos].push([i,j,k]);
}
function sos(m,legal,hard){
  const board=m.board.slice();
  function gain(code){
    const i=code%25;
    board[i]=code<25?0:1;
    let n=0;
    for(const [a,b,c] of triples[i])if(board[a]===0&&board[b]===1&&board[c]===0)n++;
    board[i]=-1;
    return n;
  }
  // При сборке слова остаёмся на ходу, учитываем ещё одно слово в серии.
  function rate(code){
    const points=gain(code);
    if(!hard)return points;
    const i=code%25;
    board[i]=code<25?0:1;
    let best=0,danger=0;
    for(const v of legal)if(board[v%25]===-1){
      const n=gain(v);best=Math.max(best,n);danger+=n;
    }
    board[i]=-1;
    return points?100*points+10*best+danger:-10*best-danger;
  }
  const ratings=legal.map(rate),top=Math.max(...ratings);
  return random(legal.filter((_,k)=>ratings[k]===top));
}

export const bots=Object.assign({sim,sos},...packs.map(p=>p.bots));
const observers=Object.assign({},...packs.map(p=>p.observers));
export function observe(m,brain,color){observers[m.id]?.(m,brain,color)}
export function decide(m,hard,brain){
  const legal=m.legal();
  if(!legal.length||!bots[m.id])return null;
  const move=bots[m.id](m,legal,hard,brain);
  if(!legal.includes(move))throw Error('Недопустимый ход в '+m.id);
  return move;
}

// Отмену предлагаем только при открытой информации без случайных бросков и раздач.
export const rewindable=new Set(('run four xo draughts flip boxes five nim kalah chess sos sum sim mill ataxx stacks hex flood '+
  'corners minigo isola trail amazons fox misere stairs pipes race').split(' '));
export function rewind(m,count){
  if(m.finished||!rewindable.has(m.id)||!Number.isInteger(count)||count<0||count>=m.seq)return null;
  const restored=new Match(m.id,m.seed);
  restored.round=m.round;
  if(m.round)restored.reset();
  restored.wins=m.wins.slice();
  const moves=m.history.split('.');
  for(let seq=0;seq<count;seq++){
    const cell=parseInt(moves[seq],36);
    if(!restored.apply({type:'move',round:m.round,seq,cell},restored.next))return null;
  }
  return restored;
}

