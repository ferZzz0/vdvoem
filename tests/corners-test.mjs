import assert from 'node:assert/strict';
import {Match,register} from '../board.js';
import {rules,info,render,covers,colors} from '../corners.js';

register('corners',info.corners,rules.corners);
const make=()=>new Match('corners',41);
const code=(a,b)=>a*64+b;
const msg=(m,cell)=>({type:'move',round:m.round,seq:m.seq,cell});
function move(m,a,b){
 const req=msg(m,code(a,b));
 assert.ok(!m.apply(req,1-m.next));
 assert.ok(m.apply(req,m.next),'Недопустимый ход '+a+' → '+b);
 assert.ok(!m.apply(req,m.next));
}
function position(pieces,turn=0){
 const m=make();m.board.fill(-1);Object.assign(m.board,pieces);m.turn=turn;
 m.seen=new Map([[rules.corners.key(m),1]]);return m;
}
const targets=(m,i)=>m.legal().filter(k=>(k>>6)===i).map(k=>k%64);
const score=(m,p)=>m.board.filter((v,i)=>v===p&&(p===0?i<24&&i%8>=5:i>=40&&i%8<3)).length;
const size=m=>[0,1].map(p=>m.board.filter(v=>v===p).length);
const fresh=make();
assert.equal(fresh.turn,0);assert.deepEqual(size(fresh),[9,9]);
assert.equal(fresh.legal().length,12);
assert.deepEqual(targets(fresh,49),[33,51]);
assert.deepEqual(fresh.score,[0,0]);assert.match(colors.corners,/^#[a-f0-9]{6}$/i);
assert.ok(covers.corners.includes('<path')&&!covers.corners.includes('<svg'));
for(const bad of [code(40,39),code(40,33),code(49,41),code(7,4),code(48,24),-1,4096,NaN])assert.ok(!fresh.apply(msg(fresh,bad),0));
move(fresh,49,33);assert.deepEqual(fresh.route,[49,33]);assert.equal(fresh.board[41],0);

let m=position({40:0,41:1,34:0,27:1,20:1,13:0});
assert.ok(targets(m,40).includes(14));
assert.ok(!targets(m,40).includes(43));
move(m,40,14);assert.deepEqual(m.route,[40,42,26,28,12,14]);
assert.deepEqual(m.score,[2,1]);assert.deepEqual(size(m),[3,3]);
assert.ok(!targets(position({7:0,8:1}),7).some(i=>i===8||i===9));
assert.ok(!targets(position({13:0}),13).includes(12));
assert.ok(!targets(position({3:0,4:1,5:1,6:1}),3).includes(7));
m=position({3:0,4:1,5:1,6:1});move(m,3,5);
assert.ok(m.swap);assert.equal(m.board[3],1);assert.equal(m.board[5],0);
assert.deepEqual(m.score,[1,0]);
m=position({4:0,5:1,6:0,7:0,13:0,14:0,15:0,21:0,22:0,23:0});move(m,4,5);
assert.ok(m.finished&&m.winner===0&&m.swap);assert.deepEqual(m.score,[9,0]);
assert.equal(m.legal().length,0);
for(const player of [0,1])assert.ok(m.apply({type:'again',round:0},player));
assert.equal(m.round,1);assert.equal(m.next,1);assert.deepEqual(m.wins,[1,0]);assert.deepEqual(m.route,[]);assert.ok(!m.swap);
assert.deepEqual(m.board,make().board);
for(let repeat=0;repeat<2;repeat++)for(const [a,b] of [[40,32],[23,31],[32,40],[31,23]])move(m,a,b);
assert.ok(m.finished&&m.winner===null&&m.seq===8);
m=position({6:0,32:1},1);m.seq=159;move(m,32,33);assert.equal(m.winner,0);
m=position({6:0,32:1},1);m.seq=159;move(m,32,40);assert.ok(m.finished&&m.winner===null);

// Контракт рендера проверяется без запуска браузера.
const table={},hint={},aid={},ctx={sel:null};
const anim=[];
globalThis.document={documentElement:{classList:{contains:()=>false}}};
globalThis.matchMedia=()=>({matches:false});
table.querySelector=s=>{
 const i=Number(s.match(/data-play="(\d+)"/)?.[1]);
 return {offsetLeft:(i%8)*32,offsetTop:(i>>3)*32,offsetHeight:32,
  querySelector:()=>({animate:(frames,options)=>anim.push({frames,options})})};
};
function draw(lock=false,fresh=false){
 render({m,ctx,table,hint,aid,lock,wait:lock,redraw:()=>draw(),fresh,
  play:n=>{move(m,n>>6,n%64);ctx.sel=null;draw(m.finished,true)}});
 assert.equal(table.innerHTML.match(/data-play=/g).length,64);
}
function click(i){
 const button=table.innerHTML.match(new RegExp('<button[^>]+data-play="'+i+'"[^>]*>'))?.[0];
 assert.ok(button&&!button.includes('disabled'),button);
 table.onclick({target:{closest:()=>({dataset:{play:String(i)},matches:()=>false})}});
}
m=make();draw();click(49);assert.equal(ctx.sel,49);
assert.equal(table.innerHTML.match(/crn-dest/g).length,2);click(49);assert.equal(ctx.sel,null);
draw(true);assert.equal(table.innerHTML.match(/disabled/g).length,64);assert.doesNotMatch(table.innerHTML,/crn-dest/);
m=position({40:0,41:1,34:0,27:1,20:1,13:0,14:1});draw();click(40);
assert.match(table.innerHTML,/crn-swap/);click(14);
assert.deepEqual(m.route,[40,42,26,28,12,14]);assert.equal(anim.length,2);
assert.equal(anim[0].frames.length,11);assert.equal(anim[1].frames.length,3);

let state=139417,turns=0,swaps=0,longest=0,finishes=0;
const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
function quality(m,k){
 const a=k>>6,b=k%64;
 const fin=i=>m.turn?i>=40&&i%8<3:i<24&&i%8>=5;
 const vacancies=m.board.map((v,i)=>fin(i)&&v!==m.turn?i:-1).filter(i=>i>=0);
 const dist=(i,j)=>Math.abs(i%8-j%8)+Math.abs((i>>3)-(j>>3));
 const nearest=i=>Math.min(...vacancies.map(j=>dist(i,j)));
 const corner=m.turn?56:7;
 if(fin(a))return .7*(dist(a,corner)-dist(b,corner))+rand()*.4;
 return nearest(a)-nearest(b)+(fin(b)?4:0)+rand();
}
for(let game=0;game<100;game++){
 const a=make(),b=make();
 while(!a.finished){
   const options=a.legal();
   assert.ok(options.length>0&&a.seq<160);
   assert.equal(new Set(options).size,options.length);
   const k=game<50?options[Math.floor(rand()*options.length)]:
     options.map(k=>[k,quality(a,k)]).sort((a,b)=>b[1]-a[1])[0][0];
   const req=msg(a,k),from=k>>6,to=k%64,old=a.board.slice();
   assert.ok(a.apply(req,a.next));assert.ok(b.apply(req,b.next));turns++;
   assert.equal(a.route[0],from);assert.equal(a.route.at(-1),to);
   assert.equal(new Set(a.route).size,a.route.length);
   for(let n=1;n<a.route.length;n++){
     const i=a.route[n-1],j=a.route[n],dx=Math.abs(i%8-j%8),dy=Math.abs((i>>3)-(j>>3));
     assert.ok(!dx||!dy);assert.ok(dx+dy===2||a.route.length===2&&dx+dy===1);
     if(dx+dy===2)assert.ok(old[(i+j)/2]>=0);
     if(n+1<a.route.length)assert.equal(old[j],-1);
   }
   if(a.swap)swaps++;
   longest=Math.max(longest,a.route.length-1);
   assert.deepEqual(size(a),[9,9]);assert.deepEqual(a.score,[score(a,0),score(a,1)]);
   assert.deepEqual(a.board,b.board);assert.deepEqual(a.route,b.route);
 }
 if(a.score.includes(9))finishes++;
 assert.equal(a.winner,b.winner);
}
assert.ok(finishes&&swaps&&longest>=4);
console.log('Уголки — 100 партий на двух копиях, ходов',turns,'обменов',swaps,'максимальная цепочка',longest,'полных финишей',finishes);
