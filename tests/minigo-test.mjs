import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Match,register} from '../board.js';
import {info,rules,colors,covers,statNames,render} from '../minigo.js';

register('minigo',info.minigo,rules.minigo);
const pass=49;
const msg=(m,cell)=>({type:'move',round:m.round,seq:m.seq,cell});
function step(m,i){
  const player=m.next,action=msg(m,i);
  assert.ok(m.legal().includes(i),'Код '+i+', номер хода '+m.seq);
  assert.ok(!m.apply(action,1-player));
  assert.ok(!m.apply({...action,round:m.round+1},player));
  assert.ok(m.apply(action,player));
  assert.ok(!m.apply(action,player));
}
function match(...turns){
  const m=new Match('minigo',41);
  for(const i of turns)step(m,i);
  return m;
}
function blocked(m,i){
  const before=JSON.stringify(m);
  assert.ok(!m.legal().includes(i));
  assert.ok(!m.apply(msg(m,i),m.next));
  assert.equal(JSON.stringify(m),before);
}
function screen(m,ctx={local:true}){
  const table={},hint={},aid={};
  const redraw=()=>{
    const wait=!ctx.local&&ctx.side!==m.next;
    render({ctx,m,table,hint,aid,lock:wait||ctx.stale||m.finished,wait,redraw,fresh:m.seq>0,play:i=>{step(m,i);redraw()}});
  };
  const tap=code=>table.onclick({target:{closest:()=>({dataset:{play:String(code)}})}});
  redraw();
  return {table,hint,aid,tap,redraw};
}

test('Начало, каталог, 49 пересечений, доступность и блокировка чужого хода',()=>{
  assert.equal(info.minigo[1],'Тактика');
  assert.match(colors.minigo,/^#[0-9a-f]{6}$/i);
  assert.match(covers.minigo,/<circle/);
  assert.equal(covers.minigo.includes('<svg'),false);
  assert.equal(statNames.minigo,'Очки');
  const m=match(),ui=screen(m);
  assert.equal(m.turn,0);
  assert.equal(m.legal().length,50);
  assert.equal(ui.table.innerHTML.match(/<button /g).length,49);
  assert.equal(ui.table.innerHTML.match(/aria-label=/g).length,49);
  for(const i of [-1,0.2,50,4096])blocked(m,i);
  ui.tap(24);blocked(m,24);
  assert.match(ui.table.innerHTML,/minigo-recent/);
  const waiting=screen(m,{local:false,side:0});
  assert.equal(waiting.table.innerHTML.match(/ disabled/g).length,49);
  waiting.tap(pass);waiting.tap(12);
  assert.equal(m.seq,1);
});
test('Угловой захват и запрет самоубийства',()=>{
  const m=match(0,1,48,7);
  assert.equal(m.board[0],-1);
  assert.deepEqual(m.changed,[0]);
  assert.deepEqual(m.score,[1,2]);
  blocked(m,0);
  assert.match(screen(m).table.innerHTML,/A7, свободно, ход запрещён/);
});
test('Разбор группы и запрещённых точек не отправляет ход и не меняет позицию',()=>{
  const inspect=(ui,i)=>ui.table.onpointerdown({
    isPrimary:true,button:0,clientX:(i%7)*40+20,clientY:Math.floor(i/7)*40+20,
    target:{closest:s=>s==='.minigo-map'?{getBoundingClientRect:()=>({left:0,top:0,width:280,height:280})}:null}
  });
  const m=match(23,41,24,42,30,48),before=structuredClone(m),ui=screen(m);
  inspect(ui,23);
  assert.equal(ui.table.innerHTML.match(/minigo-chain/g).length,3);
  // У 24 и 30 общая свобода 31, которая должна учитываться только один раз.
  assert.equal(ui.table.innerHTML.match(/minigo-liberty/g).length,7);
  assert.match(ui.hint.textContent,/3 камня · 7 свободных точек/);
  inspect(ui,23);assert.doesNotMatch(ui.table.innerHTML,/minigo-chain/);
  assert.deepEqual(structuredClone(m),before);
  const ko=screen(match(9,10,15,18,23,24,48,16,17));
  inspect(ko,16);assert.match(ko.hint.textContent,/C5 · Ко, повтор позиции/);
  assert.match(ko.table.innerHTML,/minigo-ko/);
  const suicide=screen(match(0,1,48,7));
  inspect(suicide,0);assert.match(suicide.hint.textContent,/A7 · Нет свободных соседей/);
  assert.doesNotMatch(suicide.table.innerHTML,/minigo-ko/);
});
test('Снятие целой группы и двух раздельных групп одним камнем',()=>{
  const m=match(0,2,1,7,48,8);
  assert.deepEqual(m.changed.slice().sort(),[0,1]);
  assert.equal(m.board[0],-1);assert.equal(m.board[1],-1);
  const double=match(1,2,7,14,48,8,47,0);
  assert.deepEqual(double.changed.slice().sort(),[1,7]);
  assert.equal(double.board[0],1);
  assert.match(screen(double).hint.textContent,/Снято камней 2/);
});
test('Ко запрещает немедленный ответ, после обмена в другом месте ответ возможен',()=>{
  const m=match(9,10,15,18,23,24,48,16,17);
  assert.deepEqual(m.changed,[16]);
  blocked(m,16);
  step(m,0);step(m,42);step(m,16);
  assert.deepEqual(m.changed,[17]);
  blocked(m,17);
});
test('После паса можно забрать группу, подсказку видно и в режиме оценки площади',()=>{
  const m=match(0,1,48,pass,47);
  step(m,pass);step(m,pass);
  assert.equal(m.finished,true);
  const g=match(0,1,pass),ui=screen(g);
  assert.equal(g.passes,1);assert.match(ui.table.innerHTML,/class="minigo-capture">1/);
  ui.tap(7);assert.equal(g.passes,0);assert.deepEqual(g.changed,[0]);
});
test('Без коми камень и все 48 точек, доступных только его цвету, дают 49',()=>{
  const m=match(24,pass,pass);
  assert.deepEqual(m.score,[49,0]);assert.equal(m.winner,0);
  assert.deepEqual(match(24,25,pass,pass).score,[1,1]);
});
test('Один пас сбрасывается ходом, два паса завершают подсчёт',()=>{
  const m=match(1,41,7,47),ui=screen(m);
  const before=JSON.stringify(m);
  ui.tap('area');
  assert.equal(JSON.stringify(m),before);
  assert.match(ui.hint.textContent,/3 : 3/);
  assert.equal(ui.table.innerHTML.match(/class="minigo-mark /g).length,2);
  ui.tap(pass);
  assert.equal(m.passes,1);
  assert.match(ui.aid.innerHTML,/Пас и итог/);
  ui.tap(24);
  assert.equal(m.passes,0);
  assert.equal(m.finished,false);
  ui.tap(pass);ui.tap(pass);
  assert.deepEqual(m.score,[3,4]);
  assert.equal(m.winner,1);
  assert.equal(ui.aid.innerHTML,'');
  assert.equal(ui.hint.textContent,'Площадь · 3 : 4');
  blocked(m,pass);
});
test('Пустое поле нейтрально, окружённые точки учитываются, при реванше цвет меняется',()=>{
  const draw=match(pass,pass);
  assert.equal(draw.finished,true);assert.equal(draw.winner,null);
  assert.deepEqual(draw.score,[0,0]);
  const equal=match(1,41,7,47,pass,pass);
  assert.deepEqual(equal.score,[3,3]);assert.equal(equal.winner,null);
  const m=match(1,41,7,47,24,pass,pass);
  assert.deepEqual(m.score,[4,3]);
  assert.deepEqual(m.wins,[1,0]);
  for(const side of [0,1])assert.ok(m.apply({type:'again',round:0},side));
  assert.equal(m.next,1);assert.equal(m.turn,0);assert.equal(m.passes,0);
  assert.equal(m.lastStone,-1);assert.equal(m.seen.size,1);
  assert.deepEqual(m.wins,[1,0]);
  for(const i of [1,41,7,47,24,pass,pass])step(m,i);
  assert.deepEqual(m.wins,[1,1]);
});
test('Детерминированные партии, журнал воспроизводит все позиции и очки',()=>{
  let state=157;
  for(let n=0;n<24;n++){
    const m=match(),replay=match(),positions=new Set([m.board.join(',')]);
    while(!m.finished){
      const legal=m.legal();
      assert.deepEqual(legal,replay.legal());
      assert.equal(new Set(legal).size,legal.length);
      assert.ok(legal.includes(pass));
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      const i=m.seq>=110?pass:legal[state%legal.length];
      step(m,i);step(replay,i);
      assert.deepEqual(m.board,replay.board);
      assert.deepEqual(m.changed,replay.changed);
      assert.deepEqual(m.score,replay.score);
      assert.equal(m.history,replay.history);
      if(i!==pass){
        const key=m.board.join(',');
        assert.ok(!positions.has(key));positions.add(key);
      }
    }
    assert.equal(m.winner,replay.winner);
    assert.ok(m.score[0]+m.score[1]<=49);
  }
});
