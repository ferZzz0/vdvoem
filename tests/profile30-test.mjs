import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import '../library.js';
import {ids,Match} from '../board.js';

// В готовой сборке используем обычный импорт. При проверке исходника
// профиль лежит рядом с тестом, а движок находится в каталоге club.
async function moduleUnderTest(){
  const file=new URL('../profile.js',import.meta.url);
  if(existsSync(file))return import(file);
  const source=readFileSync(new URL('./profile30.js',import.meta.url),'utf8');
  const engine=new URL('../board.js',import.meta.url).href;
  const script=source.replace("'./board.js'",JSON.stringify(engine));
  return import('data:text/javascript;base64,'+Buffer.from(script).toString('base64'));
}
const {loadProfile,recordRound,eraseProfile}=await moduleUnderTest();
const storage=new Map(),key='vd.profile1';
const originalStorage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
const originalNow=Date.now;
let tick=1800000000000;
const memory={
  getItem:k=>storage.get(k)??null,
  setItem:(k,v)=>storage.set(k,String(v)),
  removeItem:k=>storage.delete(k)
};
const blank={games:{},awards:{},streak:0,best:0,total:0,online:0,rematches:0};
const blocked=()=>{throw Error('Хранилище недоступно')};
const round=(kind,winner=0,id='xo',side=0,number=0)=>Object.freeze({
  kind,side,local:kind==='single',training:kind==='hard'||kind==='easy',hard:kind==='hard',
  match:Object.freeze({id,round:number,winner,finished:true,history:'не сохранять',seed:44}),
  invite:'не сохранять',name:'не сохранять'
});
const record=(...args)=>{tick++;return recordRound(round(...args))};
const awards=()=>Object.keys(loadProfile().awards).sort();
const value=()=>JSON.parse(storage.get(key));
try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value:memory});
  Date.now=()=>tick;
  assert.equal(ids.length,50);
  assert.deepEqual(loadProfile(),blank);
  for(const ctx of [null,{},round('near',0,'__proto__'),round('net',-1),round('near',0,'xo',4),{match:new Match('xo',44)}])
    assert.deepEqual(recordRound(ctx),[]);
  assert.equal(storage.size,0);

  // Первая победа, реальный реванш с тем же первым цветом и ничья.
  const m=new Match('xo',44);
  const finish=moves=>{
    if(m.finished)for(const p of [0,1])assert.ok(m.apply({type:'again',round:m.round},p));
    for(const cell of moves)assert.ok(m.apply({type:'move',cell,round:m.round,seq:m.seq},m.next));
    assert.ok(m.finished);
    tick++;
    return recordRound({kind:'near',match:m,side:0,local:false});
  };
  const line=[0,3,1,4,2];
  assert.deepEqual(finish(line),['first','duo']);
  const first=tick;
  assert.equal(loadProfile().streak,1);
  assert.deepEqual(finish(line),['rematch']);
  assert.equal(m.winner,1);
  assert.equal(loadProfile().streak,0);
  assert.deepEqual(finish([0,1,2,4,3,5,7,6,8]),[]);
  assert.deepEqual(loadProfile(),{
    games:{xo:{total:3,local:0,duo:[1,1,1],easy:[0,0,0],hard:[0,0,0],last:tick}},
    awards:{first,duo:first,rematch:first+1},streak:0,best:1,total:3,online:0,rematches:2
  });
  assert.ok(eraseProfile());

  // Тренировки и общий экран не прерывают серию побед над другом.
  assert.deepEqual(record('paper'),['first','duo']);
  assert.deepEqual(record('single',1),[]);
  assert.deepEqual(record('easy',null),[]);
  assert.deepEqual(record('hard',1),[]);
  assert.deepEqual(record('hard',0),['hard']);
  assert.deepEqual(record('near',1,'fox',1),[]);
  assert.deepEqual(record('net'),['streak','online']);
  const won=tick;
  const p=loadProfile();
  assert.deepEqual(p.games.xo,{total:6,local:1,duo:[2,0,0],easy:[0,1,0],hard:[1,0,1],last:tick});
  assert.equal(p.streak,3);assert.equal(p.best,3);assert.equal(p.online,1);
  assert.deepEqual(record('net',null),[]);
  assert.equal(loadProfile().streak,0);
  assert.deepEqual(record('net',1),[]);
  assert.deepEqual(record('near'),['ten']);
  assert.equal(loadProfile().online,3);assert.equal(loadProfile().streak,1);
  assert.deepEqual(record('paper',1),[]);
  assert.equal(loadProfile().streak,0);
  for(let i=0;i<4;i++)assert.deepEqual(record('near'),[]);
  assert.equal(loadProfile().best,4);
  assert.equal(loadProfile().awards.streak,won);
  assert.deepEqual(Object.keys(value()).sort(),Object.keys(blank).sort());
  assert.deepEqual(Object.keys(value().games.xo).sort(),['duo','easy','hard','last','local','total']);
  assert.ok(!storage.get(key).includes('не сохранять'));
  assert.deepEqual([...storage.keys()],[key]);
  p.games.xo.duo[0]=123;p.awards.first=-1;
  assert.notEqual(loadProfile().games.xo.duo[0],123);assert.ok(loadProfile().awards.first>0);

  // Все игры, отдельные пороги по общему числу партий и по разнообразию.
  storage.clear();
  for(let i=0;i<ids.length;i++){
    const expected={1:['first'],5:['variety'],10:['ten'],50:['all','fifty']}[i+1]||[];
    assert.deepEqual(record('single',null,ids[i]),expected);
  }
  assert.deepEqual(Object.keys(loadProfile().games),ids);
  assert.equal(loadProfile().total,50);assert.equal(loadProfile().best,0);
  assert.deepEqual(record('single',0,'stairs',0,7),['rematch']);
  assert.deepEqual(record('single',1,'stairs',0,8),[]);
  assert.equal(loadProfile().rematches,2);
  storage.clear();
  for(let i=0;i<50;i++)record('easy',0);
  assert.deepEqual(awards(),['fifty','first','ten']);
  assert.deepEqual(loadProfile().games.xo.easy,[50,0,0]);
  assert.deepEqual(record('net',1),['online']);

  // Старые награды переносятся один раз, без выдуманных игр, дат партий и серий.
  storage.clear();
  storage.set('vd.scores','43,2,8,14,19');
  storage.set('vd.training.easy','2,1,1');
  storage.set('vd.training.hard','1,1,1');
  const old={first:tick,duo:tick,hard:tick,ten:tick,fifty:tick};
  assert.deepEqual(loadProfile(),{...blank,awards:old});
  tick++;
  assert.deepEqual(loadProfile(),{...blank,awards:old});
  assert.deepEqual(record('net'),['online']);
  assert.equal(loadProfile().streak,1);assert.equal(loadProfile().total,1);
  assert.equal(storage.get('vd.scores'),'43,2,8,14,19');
  assert.ok(eraseProfile());assert.ok(!storage.has(key));assert.equal(storage.size,3);
  storage.clear();
  storage.set('vd.scores','8,8,0,0,0');storage.set('vd.training.easy','0,0,1');
  assert.deepEqual(record('hard'),['hard','ten']);
  storage.set('vd.training.hard','1,0,0');
  assert.deepEqual(awards(),['first','hard','ten']);assert.equal(loadProfile().total,1);
  storage.clear();
  storage.set('vd.scores','49,1,48,0,0');
  assert.deepEqual(record('near',1),['fifty']);
  assert.equal(loadProfile().best,0);

  // Восстанавливаем корректные записи, отбрасываем посторонние поля и неверные числа.
  storage.clear();
  for(const broken of ['{','null','true','[]','"строка"','{"games":null}','{"games":[],"awards":5}']){
    storage.set(key,broken);assert.deepEqual(loadProfile(),blank);
  }
  storage.set('vd.scores','100,0,99,0,0');
  storage.set('vd.training.hard','-1,2,0');storage.set('vd.training.easy','Infinity,0,0');
  assert.deepEqual(loadProfile(),blank);
  storage.set(key,JSON.stringify({
    total:9000,online:400,rematches:-1,streak:7,best:5,
    games:{['__proto__']:{local:1},invented:{local:1},fox:{total:88,local:0},stairs:{local:Number.MAX_SAFE_INTEGER},
      xo:{local:1,duo:[0,1,2],easy:[-1,'1',1.5],hard:[1,0],last:-5,chat:'удалить'}},
    awards:{first:tick,hard:-1,ten:tick+100000,all:tick,streak:tick,online:'вчера',extra:tick},room:'удалить'
  }));
  assert.deepEqual(loadProfile(),{...blank,total:4,awards:{first:tick},
    games:{xo:{total:4,local:1,duo:[0,1,2],easy:[0,0,0],hard:[0,0,0],last:0}}});
  assert.deepEqual(record('single'),[]);
  assert.ok(!storage.get(key).includes('удалить'));

  // При отказе хранилища не выдаём повторные уведомления и не затираем запись.
  const saved=storage.get(key);
  globalThis.localStorage={...memory,getItem:k=>k===key?memory.getItem(k):blocked()};
  assert.equal(loadProfile().total,5);
  globalThis.localStorage={...memory,setItem:blocked,removeItem:blocked};
  assert.deepEqual(record('net'),[]);assert.equal(eraseProfile(),false);
  assert.equal(storage.get(key),saved);
  globalThis.localStorage={...memory,getItem:blocked};
  assert.deepEqual(loadProfile(),blank);assert.deepEqual(record('near'),[]);
  assert.equal(storage.get(key),saved);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get:blocked});
  assert.deepEqual(loadProfile(),blank);assert.deepEqual(record('net'),[]);assert.equal(eraseProfile(),false);
  console.log('Профиль, 50 игр, 10 медалей, реванш, перенос счётчиков и ошибки хранилища — успешно');
}finally{
  Date.now=originalNow;
  if(originalStorage)Object.defineProperty(globalThis,'localStorage',originalStorage);
  else delete globalThis.localStorage;
}
