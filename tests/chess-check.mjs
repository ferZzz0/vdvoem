import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Match,register} from '../board.js';
import {info,rules,chessIndex,side,sides} from '../extra.js';
import {render} from '../more-ui.js';

for(const id of ['chess','mill','sim'])register(id,info[id],rules[id]);
const find=(m,move)=>m.moves.findIndex(v=>v.from+v.to+(v.promotion||'')===move);
const send=(m,cell)=>m.apply({type:'move',seq:m.seq,round:m.round,cell},m.next);
function moves(m,row){
  for(const move of row.split(' ').filter(Boolean))assert.ok(send(m,find(m,move)),move);
  return m;
}
const game=(row='')=>moves(new Match('chess',37),row);
// Ставим заданную позицию перед одним ходом. Сам ход проходит через Match.
function ending(fen,move){
  const m=game();
  m.chess.load(fen);
  m.turn=Number(m.chess.turn()==='b');
  m.moves=m.chess.moves({verbose:true});
  return moves(m,move);
}
function screen(m,local=true,side=0){
  const ctx={sel:null,local,side},table={style:{setProperty(){}},classList:{add(){}}},aid={},hint={};
  const redraw=()=>{
    const wait=!local&&m.next!==side;
    render({ctx,m,table,aid,hint,wait,lock:wait||m.finished,redraw,play:k=>{
      assert.ok(send(m,k));ctx.sel=null;redraw();
    }});
  };
  redraw();
  const click=key=>{
    const play=key.length===2?String(chessIndex(key)):key;
    const item=(table.innerHTML+aid.innerHTML).match(/<button[^>]+>/g).find(x=>x.includes('data-play="'+play+'"'));
    assert.ok(item&&!item.includes('disabled'),key);
    table.onclick({target:{closest:()=>({dataset:{play}})}});
  };
  return {table,aid,hint,click};
}

test('Начало, индексы, защита от чужого хода, дубликата и некорректного кода',()=>{
  const m=game(),msg={type:'move',seq:0,round:0,cell:find(m,'e2e4')};
  assert.equal(m.moves.length,20);
  assert.equal(m.board[chessIndex('e1')],'K');
  assert.equal(m.board[chessIndex('e8')],'k');
  assert.equal(m.apply(msg,1),false);
  for(const i of [-1,0.5,20,4096])assert.equal(send(m,i),false);
  assert.equal(m.apply(msg,0),true);
  assert.equal(m.apply(msg,1),false);
  assert.equal(m.seq,1);
});
test('Мат, запрет последующих ходов, обмен цветами после реванша',()=>{
  const row='f2f3 e7e5 g2g4 d8h4',m=game(row);
  assert.equal(screen(m).hint.textContent,'Мат');
  assert.equal(m.winner,1);
  assert.equal(send(m,0),false);
  const again={type:'again',round:0};
  assert.ok(m.apply(again,0));
  assert.ok(!m.apply(again,0));
  assert.ok(m.apply(again,1));
  assert.equal(m.next,1);
  assert.equal(m.chessLast,null);
  assert.equal(m.chess.fen(),game().chess.fen());
  assert.deepEqual(m.wins,[0,1]);
  moves(m,row);
  assert.equal(m.winner,0);
  assert.deepEqual(m.wins,[1,1]);
});
test('Короткая и длинная рокировки переносят обе фигуры',()=>{
  const m=game('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6'),ui=screen(m);
  ui.click('e1');
  assert.match(ui.hint.textContent,/Рокировка.*g1/);
  ui.click('g1');
  assert.deepEqual(m.board.slice(60),['','R','K','']);
  assert.deepEqual(m.changed,[63,61]);
  const long=game('d2d4 d7d5 c1f4 c8f5 b1c3 b8c6 d1d2 d8d7 e1c1 e8c8');
  assert.deepEqual(long.board.slice(0,5),['','','k','r','']);
  assert.deepEqual(long.board.slice(56,61),['','','K','R','']);
  const attacked=ending('4k3/8/8/8/8/8/8/4K2R b K - 0 1','e8d8');
  assert.ok(find(attacked,'e1g1')>=0);
  const no=ending('4kr2/8/8/8/8/8/8/4K2R b K - 0 1','e8d8');
  assert.equal(find(no,'e1g1'),-1);
});
test('Взятие на проходе доступно ровно один ответный ход',()=>{
  const row='e2e4 a7a6 e4e5 d7d5',m=game(row),ui=screen(m);
  ui.click('e5');
  assert.match(ui.hint.textContent,/на проходе.*d6/);
  ui.click('d6');
  assert.equal(m.board[19],'P');assert.equal(m.board[27],'');
  assert.deepEqual(m.changed,[27]);
  assert.equal(find(game(row+' a2a3 a6a5'),'e5d6'),-1);
});
test('Превращение с взятием, отмена выбора и все четыре варианта',()=>{
  for(const type of 'qrbn'){
    const m=game('a2a4 b7b5 a4b5 a7a6 b5a6 h7h6 a6a7 h6h5'),ui=screen(m);
    ui.click('a7');ui.click('b8');
    assert.equal(ui.aid.innerHTML.match(/data-play="promotion/g).length,4);
    assert.match(ui.aid.innerHTML,/Ферзь.*Ладья.*Слон.*Конь/);
    ui.click('b8');
    assert.equal(ui.aid.innerHTML,'');
    assert.equal(m.seq,8);
    ui.click('b8');ui.click('promotion'+find(m,'a7b8'+type));
    assert.equal(m.board[1],type.toUpperCase());
  }
});
test('Чёрные видят развёрнутую доску, при ожидании все ходы заблокированы',()=>{
  const ui=screen(game(),false,1);
  assert.match(ui.table.innerHTML,/^<button[^>]*data-play="63"[^>]*disabled/);
  assert.equal(ui.table.innerHTML.match(/ disabled/g).length,64);
});
test('За чёрных поля рокировки, взятия на проходе и превращения сохраняют свои координаты',()=>{
  const castling=game('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 e1g1 f8c5 d2d3');
  const castle=screen(castling,false,1);
  castle.click('e8');assert.match(castle.hint.textContent,/Рокировка.*g8/);
  castle.click('g8');
  assert.equal(castling.board[5],'r');assert.equal(castling.board[6],'k');
  const table={style:{setProperty(){}},classList:{add(){}}};
  render({m:castling,ctx:{local:false,side:1,sel:null},table,aid:{},hint:{},wait:true,lock:true,fresh:true});
  assert.match(table.innerHTML,/data-play="6"[^>]+--ch-x:200%/);
  assert.match(table.innerHTML,/data-play="5"[^>]+--ch-x:-200%/);
  const ep=game('a2a3 e7e5 a3a4 e5e4 d2d4'),capture=screen(ep,false,1);
  capture.click('e4');assert.match(capture.hint.textContent,/на проходе.*d3/);
  capture.click('d3');
  assert.equal(ep.board[chessIndex('d3')],'p');assert.equal(ep.board[chessIndex('d4')],'');
  const promotion=game('h2h3 a7a5 b2b4 a5b4 a2a3 b4a3 h3h4 a3a2 h4h5'),ui=screen(promotion,false,1);
  ui.click('a2');ui.click('b1');assert.match(ui.hint.textContent,/b1/);
  ui.click('promotion'+find(promotion,'a2b1n'));
  assert.equal(promotion.board[chessIndex('b1')],'n');
});
test('Отпускание фигуры на разрешённой цели, за пределами доски и отмена жеста',()=>{
  const m=game(),ui=screen(m),t=ui.table;
  const classList={add(){},remove(){}};
  const origin={
    dataset:{play:String(chessIndex('e2'))},classList,
    getBoundingClientRect:()=>({left:140,top:210,width:35,height:35}),
    querySelector:()=>({style:{}})
  };
  const target={classList,dataset:{play:String(chessIndex('e4'))},click:()=>ui.click('e4')};
  t.querySelector=()=>origin;t.contains=node=>node===target;
  t.setPointerCapture=id=>assert.equal(id,4);
  t.ownerDocument={elementFromPoint:x=>x<0?null:{closest:()=>target}};
  function drag(type,x){
    const pointer={pointerId:4,isPrimary:true,button:0,buttons:1,clientX:157,clientY:227};
    t.onpointerdown({...pointer,target:{closest:()=>origin}});
    t.onpointermove({...pointer,clientY:213});
    assert.match(ui.hint.textContent,/e2 – e4/);
    t['on'+type]({...pointer,type,buttons:0,clientX:x,clientY:157});
  }
  drag('pointercancel',157);assert.equal(m.seq,0);
  drag('pointerup',-1);assert.equal(m.seq,0);
  drag('pointerup',157);assert.equal(m.seq,1);
  assert.equal(m.board[chessIndex('e4')],'P');
  assert.equal(m.board[chessIndex('e2')],'');
});
test('Вскрытый и двойной шах показывают атакующих даже с разворотом доски',()=>{
  const fen='4k3/8/8/8/8/8/4B3/4R1K1 w - - 0 1';
  const discovered=ending(fen,'e2f3'),double=ending(fen,'e2b5');
  for(const local of [true,false]){
    const single=screen(discovered,local,1);
    assert.match(single.hint.textContent,/Шах с e1/);
    assert.equal(single.table.innerHTML.match(/ch-threat/g).length,1);
    assert.equal(single.table.innerHTML.match(/ch-ray/g).length,6);
    const two=screen(double,local,1);
    assert.match(two.hint.textContent,/Двойной шах/);
    assert.equal(two.table.innerHTML.match(/ch-threat/g).length,2);
    assert.equal(two.table.innerHTML.match(/ch-ray/g).length,8);
  }
});
test('Пат, повторение, нехватка материала и шах при ничьей по правилу 50 ходов',()=>{
  const scenarios=[
    [ending('7k/8/5KQ1/8/8/8/8/8 w - - 0 1','g6f7'),'Пат'],
    [game('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8'),'Троекратное повторение'],
    [ending('7k/8/6K1/8/8/8/1r6/2B5 w - - 0 1','c1b2'),'Недостаточно фигур для мата'],
    [ending('7k/8/8/5K2/8/8/8/R7 w - - 99 53','a1a8'),'Правило 50 ходов']
  ];
  assert.equal(scenarios.at(-1)[0].check,true);
  for(const [m,status] of scenarios){
    assert.ok(m.finished);assert.equal(m.winner,null);assert.equal(screen(m).hint.textContent,status);
    assert.deepEqual(m.wins,[0,0]);
  }
});
test('Для повтора важно, можно ли взять на проходе без шаха своему королю',()=>{
  // Две полные партии из начальной расстановки, отличие лишь в том,
  // стоит ли ферзь на линии между пешкой e5 и белым королём.
  const start='e2e4 e7e6 e4e5 b8c6 f2f4 c6b8 f4f5 e6f5 g1f3 ';
  const cycle='f3g1 b8c6 g1f3 c6b8';
  const pinned=game(start+'d8e7 d2d3 d7d5');
  assert.equal(find(pinned,'e5d6'),-1);
  moves(pinned,cycle+' '+cycle);
  assert.equal(pinned.finished,true);assert.equal(pinned.winner,null);
  assert.equal(screen(pinned).hint.textContent,'Троекратное повторение');
  const free=game(start+'d8f6 d2d3 d7d5');
  assert.notEqual(find(free,'e5d6'),-1);
  moves(free,cycle+' '+cycle);
  assert.equal(free.finished,false);
  moves(free,'f3g1');
  assert.equal(free.finished,true);assert.equal(free.winner,null);
});
test('Мат имеет приоритет над счётчиком 50 ходов',()=>{
  const m=ending('7k/8/5KQ1/8/8/8/8/8 w - - 99 53','g6g7');
  assert.equal(m.winner,0);assert.equal(screen(m).hint.textContent,'Мат');
});

function mill(a,b,reserve=0,quiet=0){
  const m=new Match('mill');
  for(const i of a)m.board[i]=0;
  for(const i of b)m.board[i]=1;
  m.score=[a.length,b.length];m.reserve=[reserve,reserve];m.quiet=quiet;
  m.seen=new Map([[rules.mill.key(m),1]]);
  return m;
}
const hop=(m,i,j)=>assert.ok(send(m,24+24*i+j));
test('Мельница. Две тройки за одну постановку дают одно снятие, защищённые фишки недоступны',()=>{
  const m=mill([0,2,9,17],[8,10,11,12],5);
  assert.ok(send(m,1));assert.equal(m.turn,0);
  assert.deepEqual(m.legal(),[608]);assert.equal(send(m,610),false);
  assert.match(screen(m).hint.textContent,/Две тройки/);
  assert.ok(send(m,608));assert.equal(m.turn,1);assert.equal(m.capture,false);
  assert.equal(m.finished,false);
  const after=screen(m).table.innerHTML;
  assert.equal(after.match(/mill-lit/g).length,2);
  assert.match(after,/mill-arrived[^>]+data-play="1"/);
  assert.match(after,/mill-removed[^>]+data-play="8"/);
});
test('Мельница. Сначала завершаем ход и проверяем победу, затем ничью',()=>{
  const m=mill([0,1,4],[8,9,10],0,59);
  hop(m,4,2);assert.equal(m.finished,false);assert.equal(m.capture,true);
  assert.deepEqual(m.legal(),[608,609,610]);assert.ok(send(m,609));assert.equal(m.winner,0);
  const blocked=mill([1,3,5,15],[0,2,4,6],0,59);
  hop(blocked,15,7);assert.equal(blocked.winner,0);
  const quiet=mill([0,3,5],[8,11,13],0,59);
  hop(quiet,0,2);assert.equal(quiet.finished,true);assert.equal(quiet.winner,null);
  assert.equal(screen(quiet).hint.textContent,'60 ходов без снятий');
});
test('Мельница. Повтор позиции при прыжках с тремя фишками',()=>{
  const m=mill([0,3,5],[8,11,13]);
  for(let i=0;i<2;i++){
    hop(m,0,2);hop(m,8,10);hop(m,2,0);hop(m,10,8);
    assert.equal(m.finished,i===1);
  }
  assert.equal(m.winner,null);assert.equal(screen(m).hint.textContent,'Троекратное повторение');
});
test('Треугольники. Одна линия замыкает два треугольника, оба видны',()=>{
  const m=new Match('sim');
  for(const [a,b] of [[0,2],[0,4],[1,2],[1,4],[0,3],[0,5],[1,3],[1,5]]){
    assert.ok(send(m,side(a,b)));assert.equal(m.finished,false);
    assert.equal(send(m,side(b,a)),false);
  }
  assert.ok(send(m,side(0,1)));assert.equal(m.winner,1);
  const ui=screen(m);
  assert.equal(ui.table.innerHTML.match(/class="sim-area/g).length,2);
  assert.equal(ui.table.innerHTML.match(/class="sim-link t0 golden/g).length,5);
});
test('Треугольники. Повторный тап не начинает линию, но выбранный ход до той же точки проходит',()=>{
  const m=new Match('sim'),ui=screen(m);
  const tap=i=>{
    const play=String(i);
    ui.table.onpointerdown({button:0,isPrimary:true,target:{closest:()=>({dataset:{play}})}});
    ui.click(play);
  };
  tap(0);tap(2);tap(2);
  assert.equal(m.seq,1);assert.doesNotMatch(ui.table.innerHTML,/ picked/);
  tap(1);tap(2);
  assert.equal(m.seq,2);assert.equal(m.board[side(1,2)],1);
  tap(1);tap(2);assert.equal(m.seq,2);assert.match(ui.hint.textContent,/Линия 2–3 занята/);
});
test('Треугольники. Ни одна из всех раскрасок полного поля не даёт ничьей',()=>{
  const masks=[];
  for(let i=0;i<6;i++)for(let j=0;j<i;j++)for(let k=0;k<j;k++)
    masks.push((1<<side(i,j))|(1<<side(i,k))|(1<<side(k,j)));
  assert.equal(masks.length,20);
  for(let b=0;b<1<<sides.length;b++)assert.ok(masks.some(mask=>(mask&b)===0||(mask&b)===mask));
});
