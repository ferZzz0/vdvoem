import assert from 'node:assert/strict';
import { Match, register } from '../board.js';
import { info, rules } from '../extra.js';
import { render } from '../more-ui.js';
register('fleet',info.fleet,rules.fleet);
function screen(m,side=null) {
 const table={classList:{add(){}},style:{setProperty(){}}},aid={},hint={};
 const ctx={local:side===null,side},wait=!ctx.local&&m.next!==side;
 render({m,ctx,table,aid,hint,wait,lock:m.finished||wait,fresh:true});
 const buttons=table.innerHTML.match(/<button[^>]+>/g);
 assert.equal(buttons.length,36);
 assert.equal(buttons.filter(b=>!b.includes('disabled')).length,wait?0:m.legal().length);
 return {html:table.innerHTML,menu:aid.innerHTML,hint:hint.textContent};
}
function step(m,cell){
 const message={type:'move',round:m.round,seq:m.seq,cell},who=m.next;
 assert.equal(m.apply(message,1-who),false);
 assert.equal(m.apply(message,who),true);
 assert.equal(m.apply(message,who),false);
}
const opening=screen(new Match('fleet',10));
let rounds=0;
for(let seed=10;seed<100;seed++){
 const m=new Match('fleet',seed);
 for(let round=0;round<2;round++){
  assert.deepEqual(screen(m),opening);
  const ship=m.fleets[1][0];
  step(m,ship[0]);
  assert.match(screen(m).hint,/Ещё выстрел/);
  assert.equal(screen(m).menu,opening.menu.replace('fleet-rack signal','fleet-rack hit signal'));
  assert.doesNotMatch(screen(m).html,/fleet-hull/);
  assert.doesNotMatch(screen(m,1^m.x).html,/blast/);
  step(m,m.ships[1].indexOf(-1));
  assert.match(screen(m).hint,/Передайте телефон/);
  assert.match(screen(m,m.x).html,/splash latest fired/);
  step(m,m.ships[0].indexOf(-1));
  step(m,ship[1]);step(m,ship[2]);
  assert.equal(screen(m).html.match(/fleet-hull/g).length,3);
  assert.match(screen(m).menu,/На плаву 4 из 5/);
  for(const s of m.fleets[1].slice(1))for(const i of s)step(m,i);
  assert.equal(m.winner,m.x);
  assert.equal(screen(m).html.match(/blast sunk/g).length,9);
  assert.equal(screen(m).menu,'');
  assert.doesNotMatch(screen(m,1^m.x).html,/blast/);
  for(const side of [0,1])assert.ok(m.apply({type:'again',round},side));
  rounds++;
 }
}
console.log('Морской бой. Успешных партий с проверкой интерфейса и реваншами —',rounds);
