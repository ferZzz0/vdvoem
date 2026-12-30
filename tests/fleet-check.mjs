import assert from 'node:assert/strict';
import { Match, register } from '../board.js';
import { info, rules } from '../extra.js';
import { render } from '../more-ui.js';
register('fleet',info.fleet,rules.fleet);
function screen(m,side=null,inspect=false) {
 const table={classList:{add(){}},style:{setProperty(){}}},aid={},hint={};
 const ctx={local:side===null,side},wait=!ctx.local&&m.next!==side;
 if(inspect)ctx.fwDeck=m.round+'/'+(ctx.local?m.turn:side^m.x);
 render({m,ctx,table,aid,hint,wait,lock:m.finished||wait,fresh:true});
 const buttons=table.innerHTML.match(/<button[^>]+>/g);
 assert.equal(buttons.length,100);
 assert.equal(buttons.filter(b=>!b.includes('disabled')).length,wait||inspect&&!ctx.local?0:m.legal().length);
 return {html:table.innerHTML,menu:aid.innerHTML,hint:hint.textContent};
}
function step(m,cell){
 const message={type:'move',round:m.round,seq:m.seq,cell},who=m.next;
 assert.equal(m.apply(message,1-who),false);
 assert.equal(m.apply(message,who),true);
 assert.equal(m.apply(message,who),false);
}
const opening=screen(new Match('fleet',10));
function protectedView(m,owner){
 return new Proxy(m,{get(o,key){
  if(key==='ships'||key==='seed')assert.fail('Попытка получить закрытые данные через '+key);
  if(key!=='fleets')return o[key];
  assert.notEqual(owner,null,'Общее поле не должно читать размещения');
  return new Proxy(o.fleets,{get(rows,k){
   assert.equal(k,String(owner),'На личном поле доступен только собственный флот');
   return rows[k];
  }});
 }});
}
let rounds=0;
for(let seed=10;seed<100;seed++){
 const m=new Match('fleet',seed);
 for(let round=0;round<2;round++){
  assert.deepEqual(screen(protectedView(m,null),null,true),opening);
  for(const side of [0,1]){
   const home=screen(protectedView(m,side^m.x),side,true);
   assert.equal(home.html.match(/class="fw-vessel/g).length,10);
   assert.equal(home.html.match(/fleet-hull/g).length,20);
   assert.doesNotMatch(screen(protectedView(m,null),side).html,/fw-vessel/);
  }
  for(const [p,fleet] of m.fleets.entries()){
   assert.deepEqual(fleet.map(s=>s.length),[4,3,3,2,2,2,1,1,1,1]);
   assert.equal(m.ships[p].filter(v=>v===1).length,20);
   for(const ship of fleet){
    const stride=ship[1]-ship[0];
    if(ship.length>1)assert.ok(stride===10||stride===1&&Math.floor(ship[0]/10)===Math.floor(ship.at(-1)/10));
    for(const [k,i] of ship.entries()){
     if(k)assert.equal(i,ship[0]+k*stride);
     assert.equal(m.ships[p][i],1);
     for(const other of fleet)if(ship!==other)for(const j of other){
      assert.ok(Math.max(Math.abs(i%10-j%10),Math.abs(Math.floor(i/10)-Math.floor(j/10)))>1);
     }
    }
   }
  }
  const ship=m.fleets[1][0];
  step(m,ship[0]);
  assert.match(screen(m).hint,/Ещё выстрел/);
  assert.equal(screen(m).menu,opening.menu.replace('fleet-rack signal','fleet-rack hit signal'));
  assert.doesNotMatch(screen(m).html,/fleet-hull/);
  assert.doesNotMatch(screen(m,1^m.x).html,/blast/);
  assert.ok(m.autoWater.length>0);
  for(const i of m.autoWater){
   assert.equal(m.ships[1][i],-1);
   assert.ok(!m.legal().includes(i));
   assert.equal(m.apply({type:'move',round,seq:m.seq,cell:i},m.next),false);
  }
  step(m,m.legal().find(i=>m.ships[1][i]===-1));
  assert.match(screen(m).hint,/Передайте телефон/);
  assert.match(screen(m,m.x).html,/splash latest fired/);
  step(m,m.ships[0].indexOf(-1));
  step(m,ship[1]);step(m,ship[2]);step(m,ship[3]);
  assert.equal(screen(protectedView(m,null)).html.match(/fleet-hull/g).length,4);
  assert.match(screen(m).menu,/На плаву 9 из 10/);
  for(const i of ship)for(const j of m.legal())assert.ok(Math.max(Math.abs(i%10-j%10),Math.abs(Math.floor(i/10)-Math.floor(j/10)))>1);
  for(const s of m.fleets[1].slice(1))for(const i of s)step(m,i);
  assert.equal(m.winner,m.x);
  assert.equal(screen(m).html.match(/blast sunk/g).length,20);
  for(const [i,water] of m.safe[0].entries())if(water){
   assert.equal(m.shots[0][i],-1);
   assert.equal(m.ships[1][i],-1);
  }
  assert.equal(screen(m).menu,'');
  assert.doesNotMatch(screen(m,1^m.x).html,/blast/);
  for(const side of [0,1])assert.ok(m.apply({type:'again',round},side));
  rounds++;
 }
}
console.log('Морской бой. Успешных партий с проверкой интерфейса и реваншами —',rounds);

// Два устройства получают только код выстрела. Проверяем восстановление без передачи расстановок.
let shotCount=0;
for(let seed=10;seed<42;seed++){
 const a=new Match('fleet',seed),b=new Match('fleet',seed);
 for(let round=0;round<2;round++){
  assert.deepEqual(a.fleets,b.fleets);
  while(!a.finished){
   const legal=a.legal();
   assert.deepEqual(legal,b.legal());
   const i=a.seq?legal[(a.seq*17+seed)%legal.length]:99,p=a.turn;
   step(a,i);step(b,i);shotCount++;
   if(a.seq===1)assert.match(a.report,/^К10 /);
   assert.equal(a.turn,b.turn);
   assert.deepEqual(a.safe,b.safe);
   assert.deepEqual(a.fleetLog,b.fleetLog);
   assert.equal(a.report,b.report);
   for(const j of a.autoWater)assert.equal(a.ships[1-p][j],-1);
   assert.ok(a.seq<=199);
  }
  assert.equal(a.winner,b.winner);
  assert.equal(Math.max(...a.score),20);
  for(const m of [a,b])for(const side of [0,1])assert.ok(m.apply({type:'again',round},side));
 }
}
console.log('Совпали 64 партии на двух устройствах, выстрелов —',shotCount);
