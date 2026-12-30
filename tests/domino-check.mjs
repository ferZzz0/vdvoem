import assert from 'node:assert/strict';
import {Match,register} from '../board.js';
import {info,rules} from '../extra.js';
import {render} from '../more-ui.js';

register('domino',info.domino,rules.domino);
function view(m,ctx={local:true,sel:null}){
  const table={classList:{add(){}}},aid={},hint={};
  function redraw(){
    const wait=!ctx.local&&ctx.side!==m.next;
    render({m,ctx,table,aid,hint,wait,lock:wait||m.finished,redraw,play:cell=>{
      assert.ok(m.apply({type:'move',round:m.round,seq:m.seq,cell},m.next));ctx.sel=null;redraw();
    }});
  }
  const button=a=>(table.innerHTML+aid.innerHTML).match(/<button[^>]+>/g)?.find(b=>b.includes('data-play="'+a+'"'));
  const click=a=>{
    const b=button(a);
    assert.ok(b&&!b.includes('disabled'),a+' · '+hint.textContent);
    table.onclick({target:{closest:()=>({dataset:{play:String(a)}})}});
  };
  redraw();
  return {button,click,table,aid,hint};
}
const draw=new Match('domino',28);
draw.chain=[[1,2]];draw.hands=[[0],[3,1]];draw.deck=[4,27];
const ui=view(draw);
assert.ok(ui.button('show')&&!ui.button('b0'));
ui.click('show');ui.click(56);
assert.ok(!ui.button('show')&&ui.button('b27'));
assert.match(ui.hint.textContent,/ещё одну/);
const resumed=view(draw);
assert.ok(resumed.button('show')&&!resumed.button('b27'));
const friend=view(draw,{local:false,side:1,sel:null});
assert.ok(!friend.button('b27')&&friend.button('b3').includes('disabled'));
assert.equal(friend.aid.innerHTML,'');
ui.click(56);ui.click('b4');assert.ok(ui.button(4)&&ui.button(32));
ui.click('b4');assert.equal(ui.aid.innerHTML,'');
ui.click('b4');ui.click(32);assert.ok(ui.button('show')&&!ui.button('b3'));
const pass=new Match('domino',33);
pass.chain=[[6,6]];pass.hands=[[0],[21]];pass.deck=[];
const paused=view(pass);
paused.click('show');paused.click(57);
assert.ok(paused.button('show')&&!paused.button('b21'));
paused.click('show');paused.click('b21');paused.click(21);
assert.ok(pass.finished&&!paused.button('b0')&&!paused.button('show'));
const joining=view(new Match('domino',41),{paper:true,local:false,host:false,side:1,sel:null});
assert.doesNotMatch(joining.table.innerHTML,/data-play=/);
let moves=0;
for(let seed=10;seed<=99;seed++){
  const m=new Match('domino',seed),local=view(m);
  while(!m.finished){
    if(m.last!==56){
      assert.ok(local.button('show'));assert.doesNotMatch(local.table.innerHTML,/data-play="b\d/);
      local.click('show');
    }
    const watcher=view(m,{local:false,side:m.next^1,sel:null});
    assert.ok(!watcher.aid.innerHTML);
    for(const value of m.hands[m.turn])assert.ok(!watcher.button('b'+value));
    for(const value of m.hands[1-m.turn])assert.ok(watcher.button('b'+value).includes('disabled'));
    const legal=m.legal(),cell=legal[(seed+m.seq)%legal.length];
    if(cell>=56)local.click(cell);
    else{
      const i=cell%28;
      local.click('b'+i);
      if(legal.includes(i)&&legal.includes(i+28))local.click(cell);
    }
    moves++;
  }
  assert.doesNotMatch(local.table.innerHTML,/data-play="b\d/);
}
console.log('Домино. Проверка скрытых рук, добора, пропуска и выбора стороны. Партий 90, ходов',moves);
