import assert from 'node:assert/strict';
import '../library.js';
import {Match} from '../board.js';
import {bots,observers} from '../bot-puzzles.js';

// Прокси запрещает любые обращения к секретам и запись, в том числе
// изменение содержимого доступных массивов. Вызов правил идёт без прокси.
const visible={mines:['board'],code:['log'],garden:['board','groups'],vaults:['round','seq']};
function view(m,fields){
  const denied=()=>assert.fail('Попытка изменить живую партию');
  const protect=(target,top=false)=>new Proxy(target,{
    set:denied,deleteProperty:denied,defineProperty:denied,
    get(target,key){
      if(top)assert(fields.includes(key),'Скрытое поле '+m.id+'.'+String(key));
      const value=target[key];
      return value&&typeof value==='object'?protect(value):value;
    }
  });
  return protect(m,true);
}
function observe(m,brains){
  const fn=observers[m.id];
  if(!fn)return;
  for(let p=0;p<2;p++){
    const color=p^m.x;
    const fields=['finished','turn','round','seq'];
    if(!m.finished&&color===m.turn)fields.push('rows');
    fn(view(m,fields),brains[p],color);
    // Повторная отрисовка не даёт второй попытки запоминания.
    const saved=JSON.stringify(brains[p]);
    fn(view(m,['finished','turn','round','seq']),brains[p],color);
    assert.equal(JSON.stringify(brains[p]),saved);
  }
}
function checkGuess(m,id){
  const x=[Math.floor(id/25),Math.floor(id/5)%5,id%5];
  for(const row of m.log){
    assert.equal(x.filter((v,k)=>v===row.signs[k]).length,row.right);
    assert.equal(x.filter(v=>row.signs.includes(v)).length,row.right+row.off);
  }
}
function series(id){
  const results=[0,0,0],points=[0,0];
  let count=0,time=0;
  for(let seed=10;seed<100;seed++){
    const m=new Match(id,seed);
    for(let round=0;round<4;round++){
      assert.equal(m.round,round);
      assert.equal(m.next,round%2);
      const brains=[{},{}];
      observe(m,brains);
      while(!m.finished){
        assert(m.seq<50);
        const legal=Object.freeze(m.legal()),hard=!!m.next;
        const player=m.next,brain=brains[player],bot=bots[id];
        const visibleMatch=view(m,visible[id]);
        const cell=bot(visibleMatch,legal,hard,brain);
        assert(Number.isInteger(cell)&&legal.includes(cell),id+' ход '+cell);
        if(id==='code'&&hard)checkGuess(m,cell);
        const before=JSON.stringify(m);
        const start=performance.now();
        const live=bot(m,legal,hard,brain);
        time+=performance.now()-start;
        assert.equal(JSON.stringify(m),before);
        assert(legal.includes(live));
        assert(m.apply({type:'move',round,seq:m.seq,cell},player));
        observe(m,brains);
        count++;
      }
      results[m.winner??2]++;
      for(let i=0;i<2;i++)points[i]+=m.score[i^m.x];
      const msg={type:'again',round};
      assert(m.apply(msg,0));
      assert(m.apply(msg,1));
    }
  }
  assert(results[0]>0&&results[1]>0);
  if(id==='vaults'){
    assert(points[0]<points[1]);
    assert(points[1]<45*360);
  }
  console.log(id, '360 партий, ходов',count,'побед на лёгком и сильном уровнях, ничьих',results,
    'среднее время хода, мс',(time/count).toFixed(3));
}

// Цифра 1 рядом с двумя клетками и 2 рядом с этими же двумя и третьей
// однозначно задают мину в третьей. Все прочие клетки далеки от подсказок.
function inference(){
  const b=Array(49).fill(-1);
  b[0]=1;b[1]=3;b[2]=9;
  // Первая подсказка видит 7 и 8, вторая также видит 9 и взятую 2.
  const legal=b.flatMap((v,i)=>v===-1?[i]:[]);
  assert.equal(bots.mines({board:b},legal,true,{}),9);
}
const original=Math.random;
let r=2821;
Math.random=()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296};
try{
  inference();
  for(const id of ['mines','code','garden','vaults'])series(id);
}finally{Math.random=original}
