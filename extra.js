import {Chess} from './assets/chess.js';
const range=n=>Array.from({length:n},(_,i)=>i);
const fill=(n,x=-1)=>Array(n).fill(x);
const rand=(m,tag=0)=>{
 let seed=Math.imul(m.seed+1,2891336453)^Math.imul(m.round+1,747796405)^tag;
 return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)};
};
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const count=(b,p)=>b.filter(v=>v===p).length;
const around=(i,n,diag=true)=>range(n*n).filter(j=>{
 const x=Math.abs(i%n-j%n),y=Math.abs(Math.floor(i/n)-Math.floor(j/n));
 return j!==i&&(diag?Math.max(x,y)===1:x+y===1)
});
function stats(m){m.score=[count(m.board,0),count(m.board,1)]}
function empty(m){return range(m.board.length).filter(i=>m.board[i]<0)}
function pairMoves(m,p,n,filter){return range(n*n).flatMap(i=>m.board[i]===p?range(n*n).filter(j=>filter(i,j)).map(j=>i*64+j):[])}
const info={},rules={};
function game(key,name,group,time,goal,desc,rule){info[key]=[name,group,time+' мин',goal,desc];rules[key]=rule}
export {info,rules};
export const chessIndex=s=>(8-Number(s[1]))*8+s.charCodeAt(0)-97;
function chessRead(m){
 m.board=m.chess.board().flat().map(x=>x?(x.color==='w'?x.type.toUpperCase():x.type):'');
 m.moves=m.chess.moves({verbose:true}).map(({from,to,promotion,captured,flags})=>({from,to,promotion,captured,castle:/[kq]/.test(flags),enPassant:flags.includes('e')}));
 m.check=m.chess.inCheck();
}
game('chess','Шахматы','Тактика','10–30','Поставьте мат королю соперника.','Белые начинают. Перетащите фигуру или нажмите на неё и на поле назначения. Точка означает ход, красная рамка — взятие. Под шахом можно только защитить короля. Если это невозможно, объявляется мат.',{
 init(m){m.chess=new Chess();m.chessLast=null;chessRead(m)},
 legal:m=>range(m.moves.length),
 // FEN исключает взятие на проходе, если оно открыло бы шах своему
 // королю. Внутренний счётчик chess.js такие позиции различает.
 key:m=>m.chess.fen().split(' ',4).join(' '),
 act(m,i){
   const v=m.moves[i];
   m.chess.move(v);
   m.chessLast=v;m.from=chessIndex(v.from);m.last=chessIndex(v.to);
   if(v.castle)m.changed=m.last>m.from?[m.from+3,m.from+1]:[m.from-4,m.from-1];
   if(v.enPassant)m.changed=[m.last+(m.turn?-8:8)];
   chessRead(m);
   if(m.chess.isCheckmate())m.end(m.turn);
   else if(m.chess.isStalemate()||m.chess.isInsufficientMaterial()||m.chess.isDrawByFiftyMoves())m.end(null)
 }
});
info.chess.push(
 'На двух устройствах и в тренировке ваши фигуры внизу, в том числе после смены цвета. На общем экране внизу всегда белые. Стрелка показывает направление последнего хода. При шахе красные уголки отмечают атакующие фигуры.',
 'Для рокировки сдвиньте короля на два поля к ладье. Оба ещё не должны были ходить. Между ними должно быть пусто. Король не может быть под шахом, пересекать битое поле или попадать на него.',
 'Пешка берёт на проходе только сразу после двойного хода соседней пешки. На последней горизонтали выберите ферзя, ладью, слона или коня.',
 'Пат — нет хода, но нет и шаха. Это ничья, как и нехватка фигур для мата. Здесь ничья наступает автоматически при третьем появлении одной позиции с той же очередью и правами хода либо после 50 ходов каждого без взятия и хода пешкой.'
);
const fleetPlan=[4,3,3,2,2,2,1,1,1,1];
const fleetArea=range(100),fleetNear=fleetArea.map(i=>around(i,10));
const fleetLines=range(5).map(n=>n?fleetArea.flatMap(i=>(n===1?[1]:[1,10]).flatMap(d=>
 (d===1?i%10:Math.floor(i/10))+n>10?[]:[range(n).map(k=>i+k*d)])):[]);
function ships(r,fleet){
 // Счётчик позволяет откатить неудачную расстановку, сохранив пересечения зон воды.
 const blocked=fill(100,0);
 function place(depth){
  if(depth===fleetPlan.length)return true;
  const choices=fleetLines[fleetPlan[depth]].filter(line=>line.every(i=>!blocked[i]));
  const first=r(choices.length);
  for(let k=0;k<choices.length;k++){
   const line=choices[(first+k)%choices.length];
   for(const i of line){blocked[i]++;for(const j of fleetNear[i])blocked[j]++}
   fleet.push(line.slice());
   if(place(depth+1))return true;
   fleet.pop();
   for(const i of line){blocked[i]--;for(const j of fleetNear[i])blocked[j]--}
  }
  return false;
 }
 place(0);
 const cells=fill(100);
 for(const line of fleet)for(const i of line)cells[i]=1;
 return cells;
}
game('fleet','Морской бой','Тактика','8–15','Потопите все 10 кораблей соперника.','На поле 10×10 автоматически расставлены один линкор на четыре клетки, два крейсера на три, три эсминца на две и четыре катера на одну. Корабли стоят по горизонтали или вертикали и не касаются даже углами. Коснитесь волны или сдвиньте прицел и отпустите. Для отмены уведите палец за край. Огонь означает попадание, кресты — потопление. Стреляйте снова! Точки отмечают пустую воду по диагонали от попадания и вокруг потопленного корабля. Всплеск означает промах. На общем экране поле сменится, передайте телефон. На отдельных экранах кнопка «Мой флот» показывает ваши корабли и входящие выстрелы.',{
 init(m){
  const r=rand(m);m.fleets=[[],[]];m.ships=m.fleets.map(f=>ships(r,f));
  m.shots=[fill(100),fill(100)];m.safe=[fill(100,false),fill(100,false)];m.autoWater=[];
  m.lastShot=[-1,-1];m.sunk=[[],[]];m.report='';
  // В журнал попадают координаты только полностью потопленных кораблей.
  m.fleetLog=[0,1].map(()=>fleetPlan.map(size=>({size,wreck:[]})));
 },
 legal:m=>fleetArea.filter(i=>m.shots[m.turn][i]===-1&&!m.safe[m.turn][i]),
 act(m,i){const p=m.turn,hit=m.ships[1-p][i]===1;m.lastShot[p]=i;m.shots[p][i]=+hit;
 const ship=hit&&m.fleets[1-p].find(s=>s.includes(i));
 const sunk=ship&&ship.every(j=>m.shots[p][j]===1);
 if(sunk){
  m.sunk[p].push(...ship);
  m.fleetLog[p].find(s=>s.size===ship.length&&!s.wreck.length).wreck=ship.slice();
 }
 // Выводим воду только из уже открытых попаданий, не используя скрытые палубы.
 m.autoWater=[];
 if(hit)for(const k of sunk?ship:[i])for(const j of fleetNear[k]){
  if(!sunk&&[1,10].includes(Math.abs(j-k)))continue;
  if(m.shots[p][j]<0&&!m.safe[p][j]){m.safe[p][j]=true;m.autoWater.push(j)}
 }
 m.report='АБВГДЕЖЗИК'[i%10]+(1+Math.floor(i/10))+(sunk?' · Потоплен!':hit?' · Попадание!':' · Мимо');
 if(hit){m.repeat=true;if(++m.score[m.turn]===20)m.end(m.turn)}}
});
export const cardVal=i=>i%13===0?11:Math.min(10,i%13+1);
function handValue(hand){
 let s=hand.reduce((v,i)=>v+cardVal(i),0),a=hand.filter(i=>i%13===0).length;
 while(s>21&&a-->0)s-=10;return s
}
game('twenty','Двадцать одно','Карты','1–3','Наберите больше соперника, не переходя за 21.','У каждого по одной открытой карте из колоды в 52 карты. Валет, дама и король стоят 10. Туз даёт 11, при переборе его цена падает до 1. По очереди берите карту или говорите «Стоп». При 21 или переборе добор прекращается автоматически. Второй игрок может продолжать. Равный счёт или два перебора дают ничью.',{
 init(m){m.deck=shuffle(range(52),rand(m));m.hands=[[m.deck.pop()],[m.deck.pop()]];m.done=[false,false];m.score=m.hands.map(handValue)},
 legal:()=>[0,1],
 act(m,i){const p=m.turn;if(!i)m.hands[p].push(m.deck.pop());m.score=m.hands.map(handValue);m.done[p]=i===1||m.score[p]>=21;
 if(m.done.every(Boolean)){const [a,b]=m.score.map(x=>x>21?-1:x);m.end(a===b?null:a>b?0:1)}
 else if(m.done[1-p])m.repeat=true;}
});
export const bones=range(7).flatMap(i=>range(i+1).map(j=>[j,i]));
function dominoPlays(m,p){
 if(!m.chain.length)return [...m.hands[p]];
 const l=m.chain[0][0],r=m.chain.at(-1)[1];
 return m.hands[p].flatMap(i=>[...(bones[i].includes(l)?[i]:[]),...(bones[i].includes(r)?[i+28]:[])])
}
game('domino','Домино','Карты','5–10','Первым выложите все костяшки.','У каждого по семь костяшек, ещё 14 в запасе. Начните с любой. Соединяйте одинаковые числа, пустая половина означает 0. Дубль не даёт дополнительного хода. Нажмите на светлую костяшку или перетащите её к подходящему концу. Если подходят оба, на кнопках внизу можно увидеть будущие концы цепочки. Нет хода? Берите по одной до первой подходящей, вплоть до последней в запасе. Если ходить нечем и запас пуст, пропустите ход. Если заблокированы оба, это «рыба». Тогда выигрывает тот, у кого на руке меньше точек. При равенстве — ничья.',{
 init(m){m.deck=shuffle(range(28),rand(m));m.hands=[m.deck.splice(0,7),m.deck.splice(0,7)];m.score=[7,7];m.chain=[]},
 legal(m){const l=dominoPlays(m,m.turn);return l.length?l:[m.deck.length?56:57]},
 act(m,i){
 const p=m.turn,h=m.hands[p];
 if(i===56){h.push(m.deck.pop());m.repeat=true}
 else if(i!==57){const id=i%28,v=bones[id].slice();h.splice(h.indexOf(id),1);
 if(i<28){if(m.chain.length&&v[1]!==m.chain[0][0])v.reverse();m.chain.unshift(v)}
 else{if(v[0]!==m.chain.at(-1)[1])v.reverse();m.chain.push(v)}}
 m.score=m.hands.map(h=>h.length);
 if(!h.length)m.end(p);
 else if(!m.deck.length&&!dominoPlays(m,0).length&&!dominoPlays(m,1).length){
 const [a,b]=m.hands.map(h=>h.reduce((s,j)=>s+bones[j][0]+bones[j][1],0));m.end(a===b?null:a<b?0:1)}
 }
});
game('pig','Кости до 50','Быстрые','2–5','Первым наберите 50 очков или больше.','Бросайте кубик столько раз подряд, сколько хотите. Очки хода складываются. Нажмите «Забрать», чтобы записать их на счёт и передать ход. Если выпадет единица, вы потеряете только очки этого хода и очередь перейдёт к сопернику. Победа засчитывается, когда вы забрали очки и на счёте стало 50 или больше.',{
 init(m){m.dice=rand(m,137);m.bank=0;m.die=0;m.burned=0;m.banked=0;m.report=''},
 legal:m=>m.bank?[0,1]:[0],
 act(m,i){
   m.banked=i?m.bank:0;m.burned=0;
   if(i){m.report='На счёт +'+m.bank;m.score[m.turn]+=m.bank;m.bank=0;m.die=0;if(m.score[m.turn]>=50)m.end(m.turn)}
   else{m.die=m.dice(6)+1;m.repeat=m.die!==1;if(!m.repeat)m.burned=m.bank;
     m.bank=m.repeat?m.bank+m.die:0;m.report=m.repeat?'В копилке хода +'+m.bank:'Единица! Очки хода сгорели'}
 }
});
export const directions=['Влево','По центру','Вправо'],signs=['Камень','Ножницы','Бумага'];
function clash(penalty){return {
 init(m){m.pending=-1;m.result=m.previousDuel=null;m.kicks=0},
 legal:()=>[0,1,2],
 act(m,i){
 if(m.pending<0){m.previousDuel=m.result;m.pending=i;m.result=null;return}
 const a=m.pending,p=1-m.turn;m.pending=-1;m.kicks++;
 const w=penalty?(a===i?m.turn:p):a===i?-1:(a+1)%3===i?p:m.turn;
 m.result={a,i,p,w};m.repeat=true;
 if(w>=0&&++m.score[w]===3)m.end(w);
 }}}
game('penalty','Пенальти','Аркады','1–3','Получите три очка за голы или сейвы.','Дуэль до трёх очков. Нападающий тайно выбирает направление удара. Вратарь выбирает, куда прыгнуть. Оба видят ворота со стороны бьющего. Нажмите на нужную треть ворот или кнопку. Для удара также можно провести от мяча к воротам. Если направления совпали, очко за сейв получает вратарь. Иначе очко за гол получает нападающий. После каждого удара роли меняются.',clash(true));
game('rps','Камень, ножницы, бумага','Быстрые','1–2','Первым выиграйте три дуэли.','Выберите жест тайно. Оба жеста откроются после ответа соперника. Камень побеждает ножницы, ножницы режут бумагу, а бумага накрывает камень. Одинаковые жесты не дают очков. Следующую дуэль начинает тот, кто отвечал.',clash(false));

game('hex','Гекс','Тактика','5–10','Соедините два края своего цвета.','По очереди ставьте камни на свободные клетки поля 7×7. Удерживайте клетку, чтобы увидеть будущие связи. Отпустите палец для хода или уведите его за край для отмены. Поставленный камень двигать нельзя. Коралл соединяет верхний и нижний края, мята — левый и правый. Клетки в цепочке должны иметь общую сторону. Угловая клетка касается обоих краёв. Первый непрерывный путь приносит победу.',{
 init(m){m.board=fill(49)},legal:empty,
 act(m,i){
 const p=m.turn,b=m.board;b[i]=p;const q=range(7).map(k=>p?k*7:k).filter(j=>b[j]===p),prev=new Map(q.map(v=>[v,-1]));
 for(const j of q){
 if(p?j%7===6:j>=42){m.line=[];for(let k=j;k>=0;k=prev.get(k))m.line.push(k);m.end(p);return}
 for(const k of [...around(j,7,false),j%7<6?j-6:-1,j%7?j+6:-1])if(b[k]===p&&!prev.has(k)){prev.set(k,j);q.push(k)}
 }}
});
function spread(m,p,c){
 const q=range(49).filter(i=>m.board[i]===p);
 for(const i of q){m.paint[i]=c;for(const j of around(i,7,false))if(m.board[j]<0&&m.paint[j]===c){m.board[j]=p;q.push(j);if(m.seq)m.changed.push(j)}}
 m.ink[p]=c;stats(m);
}
game('flood','Захват цветов','Тактика','3–6','Займите 25 из 49 клеток.','Коралл начинает внизу слева, мята вверху справа. Нажмите на цвет или клетку с пунктиром. Удерживайте палец, чтобы увидеть будущий захват, и отпустите для хода. Территория перекрасится и присоединит все цепочки выбранного цвета, которые касаются её стороной. По диагонали захвата нет. Цвета обоих игроков заняты. Числа под цветами показывают прирост, можно выбрать и ноль. Если за 60 ходов никто не набрал 25 клеток, побеждает большая территория. При равенстве — ничья.',{
 init(m){const r=rand(m);m.board=fill(49);m.paint=range(49).map(()=>r(6));m.ink=[0,1];m.board[42]=0;m.board[6]=1;spread(m,0,0);spread(m,1,1)},
 legal:m=>range(6).filter(i=>!m.ink.includes(i)),
 act(m,i){spread(m,m.turn,i);if(Math.max(...m.score)>=25||m.seq>=60)m.tally()}
});
const dist=(i,j,n)=>Math.max(Math.abs(i%n-j%n),Math.abs(Math.floor(i/n)-Math.floor(j/n)));
const virus=(m,p)=>pairMoves(m,p,7,(i,j)=>m.board[j]<0&&dist(i,j,7)<=2);
game('ataxx','Вирусы','Тактика','5–10','Захватите больше клеток.','Выберите вирус и свободную клетку. На соседней клетке, в том числе по диагонали, появится копия. На внешнее кольцо квадрата 5×5 вирус прыгает, освобождая прежнее место. Все соседние с целью чужие вирусы перейдут к вам. Число со знаком плюс показывает, сколько их. Если хода нет, очередь пропускается. Сравните число вирусов после 120 ходов или раньше, если поле заполнено, ходов нет у обоих или один цвет исчез. При равенстве — ничья.',{
 init(m){m.board=fill(49);m.board[0]=m.board[48]=0;m.board[6]=m.board[42]=1;stats(m)},
 legal:m=>virus(m,m.turn),
 act(m,v){const i=v>>6,j=v%64,b=m.board,p=m.turn;m.from=i;m.last=j;if(dist(i,j,7)===2)b[i]=-1;b[j]=p;
 for(const k of around(j,7))if(b[k]===1-p){b[k]=p;m.changed.push(k)}stats(m);
 if(!m.score[1-p]||m.seq>=120||!empty(m).length)m.tally();
 else if(!virus(m,1-p).length){if(!virus(m,p).length)m.tally();else m.repeat=true}}
});
const runMoves=(m,p)=>pairMoves(m,p,6,(i,j)=>Math.floor(j/6)-Math.floor(i/6)===(p?1:-1)&&Math.abs(i%6-j%6)<=1&&m.board[j]!==p&&(i%6!==j%6||m.board[j]<0));
game('race','Прорыв','Тактика','4–8','Приведите пешку на противоположный край.','На общем экране коралл идёт вверх, мята вниз. На своём устройстве и в игре с ботом ваши пешки всегда идут вверх. Стрелка на пешке показывает направление. На поле 6×6 ходите на одну клетку вперёд прямо или по диагонали. По диагонали можно ходить на пустую клетку и брать чужую пешку. Бить необязательно. Достигните финишной полосы своего цвета, заберите последнюю пешку соперника или лишите его хода.',{
 init(m){m.board=range(36).map(i=>i<12?1:i>=24?0:-1);stats(m)},
 legal:m=>runMoves(m,m.turn),
 act(m,v){m.from=v>>6;m.last=v%64;m.board[m.from]=-1;m.board[m.last]=m.turn;stats(m);if(Math.floor(m.last/6)===5*m.turn||!runMoves(m,1-m.turn).length)m.end(m.turn)}
});
function ice(melt){
 const opts=(m,p)=>around(m.players[p],7,melt).filter(j=>m.board[j]===-1);
 return {init(m){m.board=fill(49);m.players=[45,3];m.board[45]=0;m.board[3]=1;m.remove=false},
 legal:m=>m.remove?empty(m):opts(m,m.turn),
 act(m,v){let p=m.turn;
 if(m.remove){m.board[v]=2;m.remove=false}
 else{m.from=m.players[p];m.board[m.from]=melt?-1:2+p;m.players[p]=v;m.board[v]=p;if(melt){m.repeat=true;m.remove=true}}
 if(!m.remove&&!opts(m,1-p).length)m.end(p)}
 }}
game('isola','Льдины','Тактика','4–8','Оставьте соперника без хода.','Каждый ход состоит из двух действий. Сначала переместите пингвина на соседнюю свободную льдину, можно по диагонали. Затем уберите любую свободную льдину, даже ту, с которой только что ушли. Перепрыгивать через воду нельзя. Если после таяния сопернику некуда шагнуть, вы победили.',ice(true));
game('trail','Световые трассы','Аркады','1–3','Не дайте сопернику продолжить маршрут.','Ходите по очереди на одну свободную клетку вверх, вниз, влево или вправо. За гонщиком остаётся световой след. До конца раунда нельзя наступать ни на свой, ни на чужой след. Кто первым останется без хода, проиграет.',ice(false));
game('sos','SOS','Быстрые','3–5','Составьте больше троек S–O–S.','Выберите S или O и поставьте в пустую клетку. Можно использовать буквы обоих игроков. Каждое новое SOS по вертикали, горизонтали или диагонали приносит очко. Можно собрать несколько слов сразу. За результативный ход вы ходите ещё раз. Когда поле 5×5 заполнится, сравните очки. При равенстве — ничья.',{
 init(m){m.board=fill(25);m.groups=[]},
 legal:m=>empty(m).flatMap(i=>[i,i+25]),
 act(m,v){const j=v%25,b=m.board;b[j]=Math.floor(v/25);m.last=j;m.line=[];
 for(const a of range(25))for(const d of [1,4,5,6]){
 const k=a+d*2;if(k>=25||Math.abs(k%5-a%5)>2||![a,a+d,k].includes(j))continue;
 if(b[a]===0&&b[a+d]===1&&b[k]===0){m.line.push(a,a+d,k);m.groups.push([m.turn,a,k]);m.score[m.turn]++;m.repeat=true}
 }
 if(!empty(m).length)m.tally()}
});
game('sum','Сумма 15','Быстрые','1–3','Заберите три числа с суммой 15.','По очереди выбирайте по одному свободному числу от 1 до 9. Каждое достаётся только одному игроку. Чтобы победить, соберите ровно 15 из любых трёх своих чисел. Их положение на поле значения не имеет. Если числа закончились без такой комбинации, это ничья.',{
 init(m){m.board=fill(9)},legal:empty,
 act(m,i){m.board[i]=m.turn;
 const own=range(9).filter(k=>m.board[k]===m.turn&&k!==i);
 for(const a of own)for(const b of own)if(a!==b&&a+b+i===12){m.line=[a,b,i];m.end(m.turn);return}
 if(!empty(m).length)m.end(null)}
});
function towers(m){
 return range(25).flatMap(i=>m.heights[i]?around(i,5).filter(j=>m.heights[j]&&m.heights[i]+m.heights[j]<=5).map(j=>i*64+j):[])
}
game('stacks','Башни','Тактика','3–6','Завершите партию с большим числом своих башен.','На поле 5×5 одна фишка тоже считается башней. Перенесите башню любого цвета целиком на соседнюю башню, даже по диагонали. На пустую клетку ходить нельзя. Число в кружке показывает итоговую высоту, цвет кружка — нового владельца. Предел высоты — пять. Когда ходов нет, сравниваем число башен по цвету верхней фишки. При равенстве побеждает игрок с большим числом башен высотой пять. Если и их поровну, это ничья.',{
 init(m){m.board=range(25).map(i=>i===12?-1:i%2);m.heights=m.board.map(x=>+(x>=0));stats(m)},
 legal:towers,
 act(m,v){const i=v>>6,j=v%64;m.from=i;m.board[j]=m.board[i];m.board[i]=-1;m.heights[j]+=m.heights[i];m.heights[i]=0;m.last=j;stats(m);
 if(!towers(m).length){
 if(m.score[0]!==m.score[1])m.tally();else{let b=m.board.filter((_,k)=>m.heights[k]===5),d=count(b,0)-count(b,1);m.end(!d?null:d>0?0:1)}}}
});
export const sides=range(6).flatMap(i=>range(i).map(j=>[j,i]));
export const side=(a,b)=>sides.findIndex(([i,j])=>i===Math.min(a,b)&&j===Math.max(a,b));
game('sim','Треугольники','Быстрые','2–4','Избегайте треугольников своего цвета.','По очереди соединяйте две из шести точек. Нажмите на них или проведите линию пальцем. Нельзя занимать уже проведённую линию любого цвета.',{
 init(m){m.board=fill(15)},legal:empty,
 act(m,v){const [a,b]=sides[v];m.board[v]=m.turn;
 for(const i of range(6))if(m.board[side(i,a)]===m.turn&&m.board[side(i,b)]===m.turn){m.line=[v,side(i,a),side(i,b)];m.end(1-m.turn);return}
 if(!empty(m).length)m.end(null)}
});
info.sim.push('Кто первым замкнёт треугольник из трёх своих линий, проигрывает. Вершинами могут быть только пронумерованные точки. Пересечения линий не считаются. В этой игре ничьей не бывает.');
export const lines=range(3).flatMap(r=>[0,2,4,6].map(k=>[k,k+1,(k+2)%8].map(i=>i+8*r))).concat([1,3,5,7].map(i=>[i,i+8,i+16]));
const adjacent=range(24).map(i=>lines.flatMap(l=>l.includes(i)?l.filter(k=>Math.abs(l.indexOf(k)-l.indexOf(i))===1):[]));
const row=(m,i)=>lines.some(l=>l.includes(i)&&l.every(k=>m.board[k]===m.board[i]));
function mills(m,p){
 if(m.capture){let all=range(24).filter(i=>m.board[i]===1-p);let open=all.filter(i=>!row(m,i));return (open.length?open:all).map(i=>600+i)}
 if(m.reserve[p])return empty(m);
 return range(24).flatMap(i=>m.board[i]===p?(m.score[p]===3?empty(m):adjacent[i].filter(j=>m.board[j]===-1)).map(j=>24+i*24+j):[]);
}
game('mill','Мельница','Тактика','8–15','Лишите соперника ходов или оставьте ему две фишки.','У каждого по девять фишек. По очереди ставьте по одной на свободную точку. Когда запасы кончатся, двигайте фишку по линии на соседнюю свободную точку. Если у вас осталось ровно три фишки, можно прыгать на любое свободное место.',{
 init(m){m.board=fill(24);m.reserve=[9,9];m.capture=false;m.quiet=0},
 legal:m=>mills(m,m.turn),
 key:m=>[m.board.join(','),m.turn,m.reserve,m.capture].join('/'),
 act(m,v){const p=m.turn;if(v>=600){m.board[v-600]=-1;m.capture=false;m.quiet=0;m.last=v-600}
 else{const i=v<24?v:(v-24)%24;if(v<24)m.reserve[p]--;else{m.board[Math.floor((v-24)/24)]=-1;m.quiet++}
 m.board[i]=p;m.last=i;
 if(row(m,i)&&m.score[1-p]){m.capture=true;m.repeat=true}}
 stats(m);
 if(!m.repeat){if(m.reserve[1-p]+m.score[1-p]<3||!mills(m,1-p).length)m.end(p);else if(m.quiet>=60)m.end(null)}}
});
info.mill.push(
 'Три ваши фишки на одной прямой образуют мельницу. Собрав её при расстановке или перемещении, снимите одну чужую фишку вне мельницы. Если все защищены, снимите любую. Даже за две тройки одним ходом снимают одну фишку.',
 'Можно размыкать и снова собирать ту же тройку. Победа наступает, если у соперника осталось меньше трёх фишек с учётом запаса или ему некуда ходить. Ничья объявляется при третьем появлении той же позиции с той же очередью или после 60 перемещений подряд без снятий за обоих игроков.'
);

