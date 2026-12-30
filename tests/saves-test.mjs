import assert from 'node:assert/strict';
import {Match,ids,games} from '../board.js';
import '../library.js';
import {cover,colors} from '../art.js';
import {variants,guide} from '../guide.js';
import {saveLocal,savedGames,restore,option,setOption,favorites,toggleFavorite,visit,recent,complete,stats,trainingStats,clearHistory} from '../personal.js';
const map=new Map();
globalThis.localStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
assert.equal(ids.length,50);
assert.equal(new Set(ids.map(id=>games[id][0])).size,50);
assert.equal(new Set(ids.map(cover)).size,50);
assert.equal(option('autosave'),'yes');
assert.equal(option('still'),'no');
setOption('still','yes');assert.equal(option('still'),'yes');setOption('still','no');
assert.deepEqual(Object.keys(variants).sort(),[...ids].sort());
map.set('vd.save1.fleet',JSON.stringify({id:'fleet',seed:25,round:0,moves:'0.',wins:[0,0],at:5}));
assert.equal(restore('fleet'),null);
for(const [i,id] of ids.entries()){
 const m=new Match(id,10+i);
 const help=guide(id,games[id],cover(id),colors[id],true);
 assert.ok(help.includes(variants[id])&&help.includes(games[id][3])&&!help.includes('undefined'));
 assert.ok(['Быстрые','Тактика','Карты','На память','Аркады'].includes(games[id][1]),id);
 assert.ok(games[id].length>=5&&cover(id).length>45&&colors[id],id);
 visit(id);
 if(id==='hockey'){assert.equal(restore(id),null);continue}
 m.round=1;m.reset();m.wins=[0,1];
 for(let k=0;k<6;k++){
  const legal=m.legal(),cell=legal[Math.floor(legal.length*.33)];
  assert.ok(Number.isInteger(cell)&&cell>=0&&cell<=4095,id);
  const old=restore(id);
  assert.ok(m.apply({type:'move',round:m.round,seq:m.seq,cell},m.next),id);
  if(m.finished){assert.ok(old,id);break}
  assert.ok(saveLocal(m),id);
  const n=restore(id);
  assert.ok(n,id);
  for(const key of ['board','score','history','turn','next','wins','round','seq','seed'])assert.deepEqual(n[key],m[key],id+' '+key);
  assert.deepEqual(n.legal(),m.legal(),id);
 }
}
assert.equal(recent().length,50);assert.equal(savedGames().length,49);
assert.equal(setOption('autosave','no'),true);
assert.equal(restore('xo'),null);
setOption('autosave','yes');assert.ok(restore('xo'));
toggleFavorite('xo');toggleFavorite('chess');toggleFavorite('xo');
assert.deepEqual(favorites(),['chess']);
const x=new Match('xo',42),ctx={match:x,local:true,side:0};
for(const cell of [0,3,1,4,2]){x.apply({type:'move',round:0,seq:x.seq,cell},x.next);saveLocal(x);complete(ctx)}
complete(ctx);assert.deepEqual(stats(),[1,1,0,0,0]);assert.equal(restore('xo'),null);
// Результат принадлежит игроку даже после смены цвета при реванше.
const wonByFirst=[0,3,1,4,2],draw=[0,1,2,4,3,5,7,6,8];
function finish(session,cells){
 const m=session.match;
 if(m.finished){
  for(const p of [0,1])assert(m.apply({type:'again',round:m.round},p));
 }
 for(const cell of cells){
  assert(m.apply({type:'move',round:m.round,seq:m.seq,cell},m.next));
  complete(session);
 }
 assert(m.finished);
 complete(session);
}
const remote={match:new Match('xo',30),local:false,side:0};
for(const cells of [wonByFirst,wonByFirst,draw])finish(remote,cells);
assert.deepEqual(stats(),[4,1,1,1,1]);
assert.deepEqual(trainingStats(false),[0,0,0]);
const easy={match:new Match('xo',31),training:true,hard:false,side:1,local:true};
finish(easy,wonByFirst);assert.deepEqual(trainingStats(false),[0,0,1]);
finish(easy,wonByFirst);assert.deepEqual(trainingStats(false),[1,0,1]);
finish(easy,draw);assert.deepEqual(trainingStats(false),[1,1,1]);
assert.deepEqual(trainingStats(true),[0,0,0]);
const hard={match:new Match('xo',32),training:true,hard:true,side:0,local:false};
finish(hard,wonByFirst);assert.deepEqual(trainingStats(true),[1,0,0]);
assert.deepEqual(stats(),[4,1,1,1,1]);
assert.equal(map.get('vd.training.easy'),'1,1,1');
assert.equal(map.get('vd.training.hard'),'1,0,0');
const savedBefore=savedGames();

// Проверяем содержимое настроек и подтверждение очистки без запуска браузера.
const nodes={},settingsPanel={};
globalThis.document={
 documentElement:{dataset:{},classList:{toggle(){}}},
 getElementById:id=>nodes[id]??={},
 querySelector:()=>({})
};
globalThis.matchMedia=()=>({matches:false});
globalThis.window={addEventListener(){}};
nodes.dialogbody={querySelector:()=>settingsPanel};
let markup='';
const {bindSettings}=await import('../settings.js');
bindSettings({showDialog:(_,html)=>{markup=html},changed(){},version:'test'});
nodes.preferences.onclick();
assert.match(markup,/Тренировки с ботом/);
assert.match(markup,/Лёгкий<small>3 партии/);
assert.match(markup,/Сильный<small>1 партия/);
assert.ok(clearHistory());assert.equal(stats()[0],0);assert.equal(recent().length,0);
assert.deepEqual(trainingStats(false),[0,0,0]);
assert.deepEqual(trainingStats(true),[0,0,0]);
nodes.preferences.onclick();
assert.doesNotMatch(markup,/training-results|reset-history/);
finish(hard,draw);
nodes.preferences.onclick();
assert.doesNotMatch(markup,/Лёгкий/);
assert.match(markup,/Сильный<small>1 партия/);
assert.match(markup,/reset-history/);
settingsPanel.onclick({target:{closest:()=>({dataset:{},id:'reset-history'})}});
assert.match(markup,/тренировок с ботом/);
nodes['keep-data'].onclick();
assert.deepEqual(trainingStats(true),[0,1,0]);
settingsPanel.onclick({target:{closest:()=>({dataset:{},id:'reset-history'})}});
nodes['confirm-delete'].onclick();
assert.doesNotMatch(markup,/training-results|reset-history/);
assert.deepEqual(favorites(),['chess']);
assert.deepEqual(savedGames(),savedBefore);
assert.deepEqual(stats(),[0,0,0,0,0]);
for(const key of ['vd.training.easy','vd.training.hard','vd.scores','vd.recent'])assert(!map.has(key));
map.set('vd.training.easy','-2,NaN,3.8');
assert.deepEqual(trainingStats(false),[0,0,0]);
delete globalThis.window;delete globalThis.document;delete globalThis.matchMedia;
map.set('vd.save1.chess','{');assert.equal(restore('chess'),null);
map.set('vd.save1.run',JSON.stringify({id:'run',seed:25,round:0,moves:'xyz.',wins:[0,0],at:5}));assert.equal(restore('run'),null);
delete globalThis.localStorage;
assert.equal(saveLocal(x),false);assert.equal(restore('pairs'),null);
assert.deepEqual(trainingStats(true),[0,0,0]);
assert.equal(clearHistory(),false);
console.log('PASS',ids.length,'игр, 49 сохранений, восстановление, избранное, история и два уровня тренировок');
