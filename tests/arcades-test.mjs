import assert from 'node:assert/strict';
import {Match,register} from '../board.js';
import {info,rules,colors,covers,statNames,render} from '../arcades.js';

const games=['darts','hoops','curling','bowling'];
for(const id of games){
  register(id,info[id],rules[id]);
  assert.equal(info[id][1],'Аркады');
  assert.equal(statNames[id],'Очки');
  assert.match(colors[id],/^#[0-9a-f]{6}$/i);
  assert.doesNotMatch(covers[id],/<svg|undefined|NaN|Infinity/);
}
function play(m,cell){
 const msg={type:'move',seq:m.seq,round:m.round,cell},p=m.next;
 assert(!m.apply(msg,1-p));
 assert(m.apply(msg,p),m.id+' '+m.seq+' '+cell);
 assert(!m.apply(msg,p));
}
const code=(x,y)=>x+64*y;
const one=(id,v,seed=1)=>{const m=new Match(id,seed);play(m,v);return m};
for(const [x,y,score] of [[32,32,50],[32,29,25],[32,15,60],[32,5,40],[32,24,20],[39,32,6],[24,32,11],[0,63,0]]){
 assert.equal(one('darts',code(x,y)).score[0],score);
}
// Проверяем все доступные точки мишени и центры обоих колец каждого сектора.
{
 const scores=Array.from({length:4096},(_,v)=>one('darts',v).score[0]);
 assert.equal(Math.max(...scores),60);assert.equal(Math.min(...scores),0);
 const sectors=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
 for(const [i,n] of sectors.entries())for(const [r,k] of [[67,3],[107,2]]){
  const a=i*Math.PI/10,x=Math.round((126+r*Math.sin(a))/4),y=Math.round((126-r*Math.cos(a))/4);
  assert.equal(scores[code(x,y)],n*k);
 }
}
for(const seed of [0,1,13,998,2147483647]){
 const m=new Match('hoops',seed);
 const seen=new Set();
 for(let i=0;i<8;i++){
   play(m,32);
   const from=m.shot.x;
   seen.add(from);
   play(m,(242-68-from)/3);
   assert.equal(m.shot.x,from);
   assert.equal(m.shot.pts,3);
 }
 assert.equal(m.score[1],24);
 assert.equal(seen.size,8);
 const scores=Array.from({length:64},(_,i)=>one('hoops',i,seed).score[0]);
 assert.equal(scores.filter(v=>v===3).length,5);
 assert.equal(scores.filter(v=>v===2).length,6);
 assert.equal(scores[0]+scores[63],0);
}
{
 const m=one('curling',code(32,36));
 assert.deepEqual(m.score,[1,0]);
 assert.deepEqual(m.board,[{p:0,x:150,y:116}]);
 play(m,code(32,63));
 assert(m.shot.paths[0].frames.at(-1)[1]<12);
 assert.deepEqual(m.board.map(s=>s.p),[1]);
 assert.deepEqual(m.score,[0,1]);
 assert.equal(m.shot.paths.length,2);
 for(let i=0;i<4;i++)play(m,code(i%2?54:10,0));
 assert.equal(m.turn,1);assert.deepEqual(m.board,[]);assert.deepEqual(m.score,m.bank);
 const base=m.bank.slice();
 play(m,code(32,36));
 assert.deepEqual(m.score,[base[0],base[1]+1]);
}
{
 // Неподвижные камни на границе дома и ничья по расстоянию до центра.
 const house=(...board)=>{
  const m=new Match('curling');
  m.board=board.map(([p,x])=>({x,y:115,p}));
  play(m,code(32,0));return m.score;
 };
 assert.deepEqual(house([0,63]),[1,0]);
 assert.deepEqual(house([1,238]),[0,0]);
 assert.deepEqual(house([0,120],[1,180]),[0,0]);
 assert.deepEqual(house([0,150],[0,120],[1,180]),[1,0]);
}
{
 const m=one('bowling',0);
 assert.equal(m.board.length,10);
 play(m,code(32,32));assert.deepEqual(m.score,[11,0]);
 assert.match(m.shot.label,/Спэр/);
 while(!m.finished)play(m,code(32,32));
 assert.deepEqual(m.score,[47,48]);
}
{
 const strike=code(32,32),m=one('bowling',strike);
 assert.deepEqual(m.score,[12,0]);assert.equal(m.turn,1);
 play(m,code(32,22));
 assert.equal(m.turn,1);assert.equal(m.board.length,7);
 play(m,strike);assert.deepEqual(m.score,[12,11]);assert.equal(m.turn,0);
 play(m,0);assert(m.repeat);play(m,0);
 assert.deepEqual(m.score,[12,11]);assert.equal(m.frame,3);
 while(!m.finished)play(m,strike);
 assert.equal(m.frame,8);assert.equal(m.winner,1);
}

// Случайные допустимые партии на двух телефонах, повтор из истории и реванши.
let random=1837,rounds=0,moves=0;
function rand(max){
 random=(Math.imul(random,1664525)+1013904223)>>>0;
 return Math.floor(random*max/4294967296);
}
for(const id of games){
 const m=new Match(id,rand(1e9)),peer=new Match(id,m.seed);
 for(let round=0;round<75;round++){
  assert.equal(m.seq,0);assert.equal(m.turn,0);assert.equal(m.next,round%2);
  assert.equal(m.shot,null);assert.deepEqual(m.score,[0,0]);
  for(const bad of [NaN,Infinity,-1,.5,4096,'2',null,m.legal().length]){
   assert(!m.apply({type:'move',seq:0,round,cell:bad},m.next));
  }
  while(!m.finished){
   const legal=m.legal();
   assert(legal.length&&m.seq<16);
   const cell=legal[rand(legal.length)];assert(cell>=0&&cell<=4095);
   play(m,cell);play(peer,cell);moves++;
   assert.deepEqual(peer,m);
   assert(m.score.every(v=>Number.isInteger(v)&&v>=0));
   assert.doesNotMatch(m.shot.label,/undefined|NaN|Infinity/);
  }
  assert.deepEqual(m.legal(),[]);
  const [a,b]=m.score;assert.equal(m.winner,a===b?null:(a>b?0:1)^m.x);
  const old=new Match(id,m.seed);old.round=round;old.reset();
  for(const encoded of m.history.split('.').filter(Boolean))play(old,parseInt(encoded,36));
  for(const field of ['board','shot','score','winner','finished','turn','next'])assert.deepEqual(old[field],m[field]);
  for(const side of [0,1]){
   const msg={type:'again',round};
   assert(m.apply(msg,side));assert(peer.apply(msg,side));
  }
  rounds++;
 }
}

// Контроль реальных координат, переданных Web Animations. Выключенное
// управление второго телефона не должно убирать полёт и менять траекторию.
function animated(m){
 const animations=new Map();
 const table={
  querySelector:()=>null,
  querySelectorAll:cls=>[{animate(frames){
   animations.set(cls,frames);
   let prev=0;
   for(const {offset} of frames)if(offset!=null){
    assert(offset>=prev&&offset<=1,m.id+' '+cls+' '+offset);
    prev=offset;
   }
  }}],
  animate(){}
 };
 render({m,ctx:{local:false},table,aid:{querySelector:()=>null},hint:{},wait:true,lock:true,fresh:true});
 return animations;
}
{
 const seen=new Set();
 for(let seed=0;seed<500&&seen.size<30;seed++){
  const {x}=one('hoops',0,seed).shot;
  if(seen.has(x))continue;
  seen.add(x);
  for(let v=0;v<64;v++){
   const m=one('hoops',v,seed),frames=animated(m).get('.arc-ball');
   assert.equal(frames.length,29);
   const centers=frames.map(({transform})=>{
    const [,u,w]=transform.match(/translate\(([\d.-]+)px,([\d.-]+)px\)/);
    return [+u,+w];
   });
   for(const [u,w] of centers)if(w<=155)assert(u+14.6<=257,'Мяч прошёл сквозь щит');
   assert.deepEqual(centers[0],[x,215]);
   const landing=centers.find(([u,w])=>w===112);
   assert(landing);
   assert.equal(landing[0]>=232&&landing[0]<=242,m.shot.pts>0);
  }
 }
 assert.equal(seen.size,30);
}
{
 // Первую по пути кеглю шар должен сбивать при соприкосновении,
 // в том числе при наклоне траектории и после смещения вдоль линии.
 let contacts=0;
 for(const a of [0,6,17,32,49,61,63])for(let b=0;b<64;b++){
  const m=one('bowling',code(a,b));
  const motions=animated(m),first=m.shot.falls[0];
  if(!first)continue;
  const frames=motions.get('.arc-pin-'+first.i);
  const t=frames[1].offset;
  const [u,v]=frames[1].transformOrigin.split(' ').map(parseFloat);
  const start=55+3*a;
  const d=Math.hypot(start+(24+4*b-start)*275*t/120-u,267-275*t-v);
  assert(Math.abs(d-22)<.00001,'Несовпадение удара и падения кегли');
  contacts++;
 }
 assert(contacts>100);
}

// Нажатия, блокировка, прицел без движения и анимационные данные без браузера.
for(const id of games)for(const still of [true,false]){
 const m=new Match(id),ctx={local:true},hint={},input={};
 const aid={querySelector:()=>input};
 const meter={style:{setProperty(){}},classList:{add(){}},getAnimations:()=>[{effect:{getComputedTiming:()=>({progress:.5})}}]};
 const table={
  ownerDocument:{documentElement:{classList:{contains:()=>still}}},
  querySelector:()=>meter,
  querySelectorAll:cls=>Array.from({length:cls==='.arc-skate'?m.shot.paths.length:1},()=>({animate(frames){
   assert(!still);assert.doesNotMatch(JSON.stringify(frames),/NaN|undefined|Infinity/);
  }})),
  animate(){},getBoundingClientRect:()=>({top:0,left:0,width:300,height:300})
 };
 const draw=(lock=false,fresh=false)=>{
  render({m,ctx,table,aid,hint,wait:lock,lock,redraw:()=>draw(),play:v=>play(m,v),fresh});
  assert.doesNotMatch(table.innerHTML,/NaN|undefined|Infinity/);
  assert.match(table.innerHTML,/viewBox="0 0 300 300"/);
  assert.match(table.className,/^table arc-board/);
  assert(hint.textContent);
 };
 const click=key=>aid.onclick({target:{closest:()=>({dataset:{play:key}})}});
 draw(true);click('throw');assert.equal(m.seq,0);
 while(!m.finished){
  draw();assert.match(aid.innerHTML,/data-play="throw"/);
  if(id==='bowling'||id==='curling'){
   const initial=ctx.arcAim.pos;
   click('left');assert.equal(ctx.arcAim.pos,initial-4);
   click('right');assert.equal(ctx.arcAim.pos,initial);
   table.hasPointerCapture=id=>id===3;
   table.onpointerdown({isPrimary:true,pointerId:3,clientX:60,clientY:115});
   const left=ctx.arcAim.pos;
   table.onpointermove({pointerId:3,clientX:230,clientY:115});
   assert(ctx.arcAim.pos>left);
   table.onclick({clientX:150,clientY:120});
   assert.equal(ctx.arcAim.pos,32);
  }
  if(still){
   if(id==='curling'){
    input.oninput({target:{value:'0'}});
    table.onclick({clientX:170,clientY:224});
    assert.equal(ctx.arcAim.pos,57);
    table.onclick({clientX:150,clientY:115});
   }
   input.oninput({target:{value:'32'}});
  }
  const seq=m.seq;
  if(id==='darts'){
   click('throw');assert.equal(m.seq,seq);
   if(still)input.oninput({target:{value:'32'}});
  }
  click('throw');click('throw');assert.equal(m.seq,seq+1);
  draw(false,true);
 }
 assert.equal(aid.innerHTML,'');
 if(id==='darts')assert.deepEqual(m.score,[300,300]);
}
// Касание фиксирует значение шкалы до отпускания. Следующий бросок нельзя
// сделать вслепую, пока мяч ещё в полёте. Таймеры для этого не нужны.
{
 const m=new Match('hoops'),ctx={local:true},btn={dataset:{play:'throw'}};
 let progress=.25,land;
 const motion={finished:new Promise(resolve=>{land=resolve})};
 const meter={style:{setProperty(){}},classList:{add(){}},getAnimations:()=>[{effect:{getComputedTiming:()=>({progress})}}]};
 const aid={querySelector:()=>btn,querySelectorAll:()=>[btn]};
 const table={animate(){},querySelectorAll:()=>[],querySelector:s=>s==='.arc-guide'?{getAnimations:()=>[motion]}:meter};
 const draw=fresh=>render({ctx,m,table,aid,hint:{},fresh,play:v=>play(m,v)});
 const click=()=>aid.onclick({detail:1,target:{closest:()=>btn}});
 draw(false);
 btn.onpointerdown({isPrimary:true});progress=.8;click();assert.equal(m.last,16);
 draw(true);
 assert.equal(btn.disabled,true);click();assert.equal(m.seq,1);
 land();await motion.finished;
 assert.equal(btn.disabled,false);
 btn.onpointerdown({isPrimary:true});btn.onpointercancel();progress=.5;click();
 assert.equal(m.seq,2);assert.equal(m.last,32);
}
console.log('Аркады — '+rounds+' партий, '+moves+' ходов, история и реванши совпадают. Проверены очки, столкновения, управление и блокировка.');

