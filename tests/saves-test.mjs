import assert from 'node:assert/strict';
import {Match,ids,games} from '../board.js';
import '../library.js';
import {cover,colors} from '../art.js';
import {saveLocal,savedGames,restore,option,setOption,favorites,toggleFavorite,visit,recent,complete,stats,clearHistory} from '../personal.js';
const map=new Map();
globalThis.localStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
assert.equal(ids.length,50);
assert.equal(new Set(ids.map(id=>games[id][0])).size,50);
assert.equal(new Set(ids.map(cover)).size,50);
assert.equal(option('autosave'),'yes');
for(const [i,id] of ids.entries()){
 const m=new Match(id,10+i);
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
assert.ok(clearHistory());assert.equal(stats()[0],0);assert.equal(recent().length,0);
map.set('vd.save1.chess','{');assert.equal(restore('chess'),null);
map.set('vd.save1.run',JSON.stringify({id:'run',seed:25,round:0,moves:'xyz.',wins:[0,0],at:5}));assert.equal(restore('run'),null);
delete globalThis.localStorage;
assert.equal(saveLocal(x),false);assert.equal(restore('pairs'),null);
console.log('PASS',ids.length,'игр, 49 сохранений, восстановление, избранное и история');
