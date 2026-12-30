import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import '../library.js';
import {ids,Match} from '../board.js';
import {decide,observe} from '../trainer.js';

// При сборке пути к библиотеке и движку заменяются вместе с остальными тестами.
async function moduleUnderTest(suffix=''){
  const file=new URL('./archive32.js',import.meta.url);
  if(!existsSync(file))return import(new URL('../archive.js'+suffix,import.meta.url));
  const engine=new URL('../board.js',import.meta.url).href;
  const code=readFileSync(file,'utf8').replace("'./board.js'",JSON.stringify(engine));
  return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64')+suffix);
}
const {archiveLimit,savedTapes,saveTape,loadTape,removeTape}=await moduleUnderTest();
const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
const clock=Date.now,random=Math.random;
let at=1800000000000,rng=60491;
const store=new Map(),modes=['single','easy','hard','near','net','paper'];
const memory={
  getItem:k=>store.get(k)??null,
  setItem:(k,v)=>store.set(k,String(v)),
  removeItem:k=>store.delete(k)
};
const blocked=()=>{throw Error('Доступ закрыт')};
const use=value=>Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value});
const invalid={ok:false,reason:'invalid'},unavailable={ok:false,reason:'unavailable'};
const apply=(m,cell)=>assert.ok(m.apply({type:'move',round:m.round,seq:m.seq,cell},m.next),m.id);
const again=m=>{for(const p of [1,0])assert.ok(m.apply({type:'again',round:m.round},p))};
const line=[0,4,1,3,2],draw=[0,1,2,4,3,5,7,6,8];
function played(cells=line){
  const m=new Match('xo',40);
  for(const i of cells)apply(m,i);
  return m;
}
const session=(match=played(),kind='net',side=1)=>Object.freeze({
  match,kind,side,invite:'секретная ссылка',name:'не хранить',messages:[{body:'переписка'}],
  link:{room:'комната',key:'закрытый ключ'},queue:[{type:'text'}]
});
const state=m=>[m.id,m.seed,m.history,m.round,m.wins,m.seq,m.winner,m.finished,m.board,m.score,m.turn,m.next];
const slotFor=key=>[...store.keys()].find(k=>k.startsWith('vd.archive1.')&&JSON.parse(store.get(k)).key===key);
function save(ctx){
  const result=saveTape(ctx);
  assert.equal(result.ok,true,ctx.match.id);
  assert.match(result.key,/^[a-z0-9-]+$/);
  assert.deepEqual(saveTape(ctx),result);
  return result.key;
}
try{
  use(memory);Date.now=()=>at;
  Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  assert.equal(archiveLimit,20);assert.equal(ids.length,50);
  assert.deepEqual(savedTapes(),[]);assert.equal(store.size,0);
  const hockey=new Match('hockey',43);
  for(let i=0;i<5;i++)apply(hockey,0);
  for(const ctx of [undefined,null,{},session(hockey),session(played([0,4])),session(played(),'old'),session(played(),'paper',2)]){
    assert.deepEqual(saveTape(ctx),invalid);
  }
  for(const bad of [{id:'__proto__'},{winner:1},{round:-1},{wins:[0,0]},{seed:100},{seq:4},
    {history:'0.0.1.3.2.'},{history:'00.4.1.3.2.'},{history:'0.4.1.3.2'},{history:'0.4.1.3.2.6.',seq:6}]){
    assert.deepEqual(saveTape(session(Object.assign(played(),bad))),invalid);
  }
  assert.equal(store.size,0);

  // Выигрыш, реванш со сменой сторон, ничья и повторная загрузка после изменений.
  const m=played(),a=session(m),one=save(a),first=at;
  at++;assert.equal(save(a),one);
  const slot=slotFor(one),stored=JSON.parse(store.get(slot));
  assert.deepEqual(Object.keys(stored).sort(),['at','history','id','key','kind','round','seed','side','winner','wins']);
  assert.doesNotMatch(store.get(slot),/секрет|закрытый|комната|переписка|не хранить/);
  assert.deepEqual(savedTapes(),[{key:one,at:first,id:'xo',side:1,kind:'net',winner:0,round:0,size:5,wins:[1,0]}]);
  again(m);for(const i of line)apply(m,i);
  const two=save(a);
  assert.equal(loadTape(two).match.winner,1);
  assert.deepEqual(loadTape(two).match.wins,[1,1]);
  again(m);for(const i of draw)apply(m,i);
  const three=save(a);
  assert.deepEqual(savedTapes().map(t=>t.key),[three,two,one]);
  assert.equal(loadTape(three).match.winner,null);
  assert.deepEqual(loadTape(three).match.wins,[1,1]);
  savedTapes()[0].wins[0]=156;loadTape(one).match.wins[0]=100;
  assert.deepEqual(loadTape(one).match.wins,[1,0]);
  assert.deepEqual(loadTape(three).match.wins,[1,1]);
  assert.equal(removeTape(two),true);assert.equal(removeTape(two),false);
  assert.equal(loadTape(two),null);assert.deepEqual(savedTapes().map(t=>t.key),[three,one]);

  // Одинаковое время у всех сохранений. Заполненный архив ничего не вытесняет.
  store.clear();
  const sessions=Array.from({length:archiveLimit},()=>session());
  const keys=sessions.map(save),before=new Map(store);
  assert.equal(new Set(keys).size,archiveLimit);
  assert.deepEqual(savedTapes().map(t=>t.key),keys.slice().reverse());
  assert.deepEqual(saveTape(session()),{ok:false,reason:'full'});
  assert.equal(save(sessions[0]),keys[0]);assert.deepEqual(store,before);
  assert.equal(removeTape(keys[4]),true);
  const replacement=save(sessions[4]);
  assert.notEqual(keys[4],replacement);
  assert.equal(savedTapes()[0].key,replacement);
  assert.equal(removeTape(keys[4]),false);assert.equal(loadTape(keys[4]),null);
  assert.ok(loadTape(replacement));
  for(const [name,value] of store)if(name!==slotFor(replacement))assert.equal(before.get(name),value);

  // Повреждение одной записи не мешает открыть остальные или удалить выбранную.
  store.clear();store.set('vd.profile1','важно');
  const left=save(session()),right=save(session()),name=slotFor(left),text=store.get(name);
  for(const key of [null,1,'','vd.profile1','__proto__','0-0','5-100','../2']){
    assert.equal(loadTape(key),null);assert.equal(removeTape(key),false);
  }
  const flaws=[{id:'hockey'},{id:'__proto__'},{side:2},{kind:'bot'},{at:-1},{wins:[1,-1]},{wins:[1,0,1]},
    {winner:1,wins:[0,1]},{winner:null,wins:[0,0]},{round:-1},{seed:'40'},
    ...['','0.','0.4.1.3.','0.4.1.3.2.6.','0.4.4.3.2.','00.4.1.3.2.','0.4.1.3.2','35s.','0.'.repeat(10001)].map(history=>({history}))];
  for(const bad of ['{','null','[]','true',...flaws.map(v=>JSON.stringify({...JSON.parse(text),...v}))]){
    store.set(name,bad);
    assert.equal(loadTape(left),null,bad.slice(0,140));
    assert.ok(savedTapes().some(t=>t.key===right));assert.ok(loadTape(right));
    assert.equal(store.get(name),bad);
  }
  assert.ok(removeTape(left));assert.ok(loadTape(right));assert.equal(store.get('vd.profile1'),'важно');

  // После успешной записи проверка могла не получить доступ к данным.
  // При повторном нажатии используем прежний ключ даже при новом времени.
  const interrupted=session(),n=savedTapes().length;
  use({...memory,setItem(k,v){memory.setItem(k,v);use({...memory,getItem:blocked})}});
  assert.deepEqual(saveTape(interrupted),unavailable);
  use(memory);at++;
  const resumed=save(interrupted);
  assert.equal(savedTapes().length,n+1);
  assert.equal(loadTape(resumed).at,at-1);
  const damaged=slotFor(resumed),written=JSON.parse(store.get(damaged));
  store.set(damaged,JSON.stringify({...written,history:'0.0.1.3.2.'}));
  assert.deepEqual(saveTape(interrupted),invalid);
  assert.equal(loadTape(resumed),null);assert.equal(removeTape(resumed),true);

  // Одна недоступная ячейка не скрывает другие. Тихая ошибка записи
  // не должна отображаться как сохранённая партия.
  const safe=slotFor(right);
  use({...memory,getItem:k=>k===safe?memory.getItem(k):blocked()});
  assert.deepEqual(savedTapes().map(t=>t.key),[right]);assert.ok(loadTape(right));
  assert.deepEqual(saveTape(session()),unavailable);
  use({...memory,setItem(){},removeItem(){}});
  assert.deepEqual(saveTape(session()),unavailable);
  assert.equal(removeTape(right),false);assert.ok(loadTape(right));
  use(memory);

  // Браузер может запретить чтение, запись или удаление по отдельности.
  const snapshot=new Map(store);
  use({...memory,setItem:blocked,removeItem:blocked});
  assert.deepEqual(saveTape(session()),unavailable);assert.equal(removeTape(right),false);assert.ok(loadTape(right));
  use({...memory,getItem:blocked});
  assert.equal(loadTape(right),null);assert.deepEqual(savedTapes(),[]);assert.deepEqual(saveTape(session()),unavailable);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get:blocked});
  assert.deepEqual(savedTapes(),[]);assert.equal(loadTape(right),null);
  assert.deepEqual(saveTape(session()),unavailable);assert.equal(removeTape(right),false);
  assert.deepEqual(store,snapshot);
  use(memory);store.clear();

  // Две вкладки с одним хранилищем и одинаковым временем. Старая кнопка
  // удаления не должна затронуть уже заменившую партию в той же ячейке.
  const firstTab=await moduleUnderTest('#first'),secondTab=await moduleUnderTest('#second');
  const fromFirst=firstTab.saveTape(session()).key;
  assert.ok(secondTab.removeTape(fromFirst));
  const fromSecond=secondTab.saveTape(session(played(draw))).key;
  assert.notEqual(fromFirst,fromSecond);assert.equal(firstTab.removeTape(fromFirst),false);
  assert.equal(firstTab.loadTape(fromFirst),null);assert.equal(firstTab.loadTape(fromSecond).match.winner,null);
  assert.ok(secondTab.removeTape(fromSecond));

  // Две полные партии каждой игры. Включены закрытые руки и случайные броски.
  let total=0;
  for(const id of ids){
    if(id==='hockey')continue;
    const match=new Match(id,71),ctx=session(match,modes[(total/2)%modes.length],(total/2)%2);
    for(let round=0;round<2;round++){
      const brains=[{},{}];
      while(!match.finished){
        assert.ok(match.seq<1100,id);
        for(const p of [0,1])observe(match,brains[p],p);
        apply(match,decide(match,match.next===1,brains[match.turn]));
      }
      const old=JSON.stringify(state(match));
      at++;
      const key=save(ctx),record=loadTape(key);
      assert.ok(record?.match instanceof Match,id);
      assert.deepEqual([record.key,record.kind,record.side,record.at],[key,ctx.kind,ctx.side,at]);
      assert.deepEqual(state(record.match),state(match),id);
      assert.equal(JSON.stringify(state(match)),old,id);
      assert.equal(savedTapes()[0].size,match.seq,id);
      assert.ok(removeTape(key));
      total++;
      if(!round)again(match);
    }
  }
  assert.equal(total,98);assert.equal(store.size,0);
  console.log('Архив — 49 игр, 98 партий, 6 режимов, лимит, отказы хранилища и повреждение отдельных записей проверены');
}finally{
  Math.random=random;Date.now=clock;
  if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage;
}
