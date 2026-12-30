import {Chess} from './assets/chess.js';
import {rules as goRules} from './minigo.js';

// Одинаковая партия воспроизводится при восстановлении, разные партии
// по-разному разрешают близкие по оценке ходы.
function variation(m,i){
  let x=Math.imul(m.seed+1,2891336453)^Math.imul(m.round+1,747796405)^Math.imul(m.seq+1,2654435761)^Math.imul(i+1,1597334677);
  x=Math.imul(x^(x>>>16),2246822507);
  return ((x^(x>>>13))>>>0)/4294967296;
}

// На своей копии используем числовые ходы встроенной chess.js. У них тот
// же порядок, что у moves({verbose:true}), но нет затрат на SAN и FEN
// каждого ответа. Внутренние координаты этой версии chess.js в формате 0x88.
const cost={p:100,n:320,b:335,r:505,q:930,k:20000};
const mate=100000;
const file=i=>i&7;
const rank=i=>i>>4;
const distance=(a,b)=>Math.max(Math.abs(file(a)-file(b)),Math.abs(rank(a)-rank(b)));
const center=i=>7-Math.abs(3.5-file(i))-Math.abs(3.5-rank(i));
function square(type,color,i,late){
  const y=color==='w'?7-rank(i):rank(i),x=file(i),c=center(i);
  switch(type){
    case 'p':return [0,0,4,10,19,37,78,0][y]+(late?y*y:0)+(x===3||x===4?Math.min(y,3)*10:0);
    case 'n':return 8*c-(y===0?17:0)-(x===0||x===7?16:0);
    case 'b':return 4*c-(y===0?18:0);
    case 'r':return y===6?28:c*2;
    case 'q':return late?c*3:c-(y>1?12:0);
    case 'k':return late?c*9:(y===0&&[1,2,6].includes(x)?32:-5*c-7*y);
  }
}
const gain=v=>(v.captured?cost[v.captured]:0)+(v.promotion?cost[v.promotion]-cost.p:0);
function improvement(v,late){
  const castle=v.piece==='k'&&Math.abs(v.to-v.from)===2;
  return square(v.promotion||v.piece,v.color,v.to,late)-square(v.piece,v.color,v.from,late)+(castle?35:0);
}

// Размен на одном поле. Из нескольких нападающих выбираем самого дешёвого
// легального. Связанная фигура не может «защитить» поле ценой своего короля.
function exchange(game,target,depth){
  if(depth===0||!game.isAttacked(target,game.turn()))return 0;
  const captures=game._moves({legal:false}).filter(v=>v.to===target&&v.captured);
  captures.sort((a,b)=>cost[a.piece]-cost[b.piece]||gain(b)-gain(a));
  for(const v of captures){
    game._makeMove(v);
    const pinned=game._isKingAttacked(v.color);
    const net=pinned?0:gain(v)-exchange(game,target,depth-1);
    game._undoMove();
    if(!pinned)return Math.max(0,net);
  }
  return 0;
}
function mateNow(game){
  for(const v of game._moves()){
    game._makeMove(v);
    const win=game.inCheck()&&!game._moves().length;
    game._undoMove();
    if(win)return true;
  }
  return false;
}
function chess(m,legal,hard,brain={}){
  if(legal.length<2)return legal[0];
  // forceEnpassantSquare исключает пробное взятие на проходе внутри fen().
  // У исходного матча не вызываем move, history, undo и даже moves.
  const game=new Chess(m.chess.fen({forceEnpassantSquare:true}));
  const moves=game._moves(),side=game.turn(),other=side==='w'?'b':'w';
  let pieces=0,balance=0;
  for(const t of m.board)if(t){
    const v=cost[t.toLowerCase()];
    if(v!==cost.k){pieces+=v;balance+=t===(m.turn?t.toLowerCase():t.toUpperCase())?v:-v}
  }
  const late=pieces<2600;
  if(brain.round!==m.round||!(brain.visits instanceof Map)){brain.round=m.round;brain.visits=new Map()}
  if(brain.seq===m.seq&&brain.start===game.hash()&&brain.history===m.history&&brain.hard===hard&&legal.includes(brain.code))return brain.code;
  // Копия chess.js начинается с текущей позиции и не знает историю матча.
  // Повтор невозможен после взятия или продвижения пешки. Для остальных
  // ходов сверяем ту же позицию, что и Match, с учётом прав на рокировку.
  const mayRepeat=Array.from(m.seen.values()).some(n=>n>=2);
  const start=game.hash();
  let best=-Infinity,code=legal[0],position,extensions=8;
  for(const i of legal){
    const v=moves[i];
    game._makeMove(v);
    const hash=game.hash(),check=game.inCheck();
    const material=balance+gain(v);
    // При шахе и в выигранном окончании важно точное число ответов.
    // В прочих случаях проверяем их легальность по ходу перебора.
    const countFirst=check||(late&&material>=400);
    const replies=game._moves({legal:countFirst});
    // У всех превращений на одном поле одна поправка. Если соперник
    // немедленно заберёт новую фигуру, предпочитаем обычный выбор ферзя.
    let score=gain(v)+improvement(v,late)+variation(m,v.promotion?v.to:i)*(hard?11:53);
    if(v.promotion==='q')score+=16;
    if(!replies.length&&check){
      game._undoMove();
      return i;
    }
    const repeat=mayRepeat&&!v.captured&&v.piece!=='p'&&m.seen.get(game.fen().split(' ',4).join(' '))>=2;
    if(!replies.length||game.isInsufficientMaterial()||game.isDrawByFiftyMoves()||repeat){
      score=-balance;
    }else{
      score+=check?(late?9:16):0;
      score-=(brain.visits.get(hash)||0)*(material>=0?70:14);
      if(late&&material>=400){
        // В простых окончаниях подводим короля и оттесняем чужого к краю.
        score-=distance(game._kings[side],game._kings[other])*13+center(game._kings[other])*11;
        score-=Math.min(10,replies.length)*5;
      }
      let danger=0,available=false;
      let forced=hard&&check&&replies.length<=3&&extensions>=replies.length;
      for(const r of replies){
        game._makeMove(r);
        if(!countFirst&&game._isKingAttacked(r.color)){game._undoMove();continue}
        available=true;
        // Любой следующий ответ способен только понизить оценку варианта.
        if(!forced&&score-danger<=best){game._undoMove();break}
        const theirCheck=game.inCheck();
        if(theirCheck&&!game._moves().length){
          game._undoMove();danger=mate;forced=false;break;
        }
        let value=gain(r);
        if(value)value-=exchange(game,r.to,hard?4:1);
        if(hard)value+=improvement(r,late)*.45;
        if(theirCheck)value+=hard?19:8;
        if(forced){extensions--;forced=mateNow(game)}
        game._undoMove();
        danger=Math.max(danger,value);
      }
      score=!available?-balance:forced?mate/2:score-danger;
    }
    game._undoMove();
    if(score>best){best=score;code=i;position=hash}
  }
  brain.visits.set(position,(brain.visits.get(position)||0)+1);
  Object.assign(brain,{start,seq:m.seq,history:m.history,code,hard});
  return code;
}

// Мини-го. Точные захваты, суперко и итоговую площадь считает та же функция,
// что и в матче, только с отдельной картой повторений и копией доски.
const go=goRules.minigo,PASS=49;
const neighbors=Array.from({length:PASS},(_,i)=>
  [i-7,i+7,i%7?i-1:-1,i%7<6?i+1:-1].filter(j=>j>=0&&j<PASS));
function goAfter(m,i){
  const next={board:m.board.slice(),turn:m.turn,seen:new Map(m.seen),passes:m.passes,changed:[],tally(){}};
  go.act(next,i);
  next.turn=1-m.turn;
  return next;
}
function goGroups(b){
  const groups=[],at=Array(PASS);
  for(let i=0;i<PASS;i++){
    if(at[i])continue;
    const g={color:b[i],cells:[i],edges:new Set(),border:0};
    at[i]=g;
    for(const j of g.cells)for(const k of neighbors[j]){
      if(b[k]!==g.color){
        if(b[k]<0)g.edges.add(k);else g.border|=1<<b[k];
      }else if(!at[k]){at[k]=g;g.cells.push(k)}
    }
    groups.push(g);
  }
  return {groups,at};
}
function goScore(groups,p){
  let value=0;
  for(const g of groups){
    const n=g.cells.length,air=g.edges.size;
    if(g.color===-1){
      // Не принимаем весь открытый гобан после первого хода за территорию.
      if(n<=8&&(g.border===1||g.border===2))value+=(g.border===1<<p?1:-1)*n*(n<=3?122:78);
      continue;
    }
    const strength=n*(air===1?38:air===2?114:136)+Math.min(air,7)*5;
    value+=g.color===p?strength:-strength;
  }
  return value;
}
function goCandidate(m,i,before,p){
  const next=goAfter(m,i),after=goGroups(next.board),group=after.at[i];
  const previous=before.at[i],size=previous.cells.length;
  const eye=previous.border===1<<p&&size<=8;
  const air=group.edges.size,captures=next.changed.length;
  const edge=Math.min(i%7,6-i%7,Math.floor(i/7),6-Math.floor(i/7));
  const allies=neighbors[i].filter(j=>m.board[j]===p).length;
  let bonus=captures*56+(edge===0?-12:edge===2?12:6)-allies*4;
  for(const g of before.groups){
    if(g.color===p&&g.edges.size===1&&after.at[g.cells[0]].edges.size>1)bonus+=44*g.cells.length;
  }
  if(air===1)bonus-=captures?35:145;
  if(eye&&!captures)bonus-=size===1?230:95;
  return {i,next,after,bonus,score:goScore(after.groups,p)+bonus};
}
function minigo(m,legal,hard){
  if(legal.length<2)return legal[0];
  const p=m.turn,pass=legal.includes(PASS);
  if(pass&&m.passes){
    const final=goAfter(m,PASS).score;
    if(final[p]>final[1-p])return PASS;
  }
  const before=goGroups(m.board),base=goScore(before.groups,p);
  const options=legal.filter(i=>i!==PASS).map(i=>goCandidate(m,i,before,p));
  for(const c of options)c.score+=variation(m,c.i)*(hard?13:60);
  options.sort((a,b)=>b.score-a.score);
  if(pass&&options[0].score<=base)return PASS;
  let best=-Infinity,code=legal[0];
  for(const c of options.slice(0,hard?7:1)){
    let score=c.score;
    if(hard){
      // Просматриваем в первую очередь соседние ответы, захваты и спасения.
      const priority=Array(PASS).fill(0);
      for(const j of neighbors[c.i])priority[j]+=4;
      for(const g of c.after.groups)if(g.color>=0&&g.edges.size<=2){
        for(const j of g.edges)priority[j]+=(g.edges.size===1?30:6)*g.cells.length;
      }
      const replies=go.legal(c.next).filter(j=>j!==PASS);
      replies.sort((a,b)=>priority[b]-priority[a]);
      let risk=0;
      const standing=goScore(c.after.groups,p);
      for(const j of replies.slice(0,8)){
        const reply=goCandidate(c.next,j,c.after,1-p);
        risk=Math.max(risk,standing+reply.score);
      }
      // Сравниваем с обычным свободным ходом, доступным и после паса.
      score-=Math.max(0,risk-140)*.48;
    }
    if(score>best){best=score;code=c.i}
  }
  return code;
}

export const bots={chess,minigo};
