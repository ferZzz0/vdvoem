const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const {Match,ids,canWall,steps}=await import('data:text/javascript;base64,'+fs.readFileSync(require('node:path').join(__dirname,'..','board.js')).toString('base64'));
 let state=4532;
 function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 function doIt(m,v) {const t=m.next;const msg={type:'move',round:m.round,seq:m.seq,cell:v};
 assert.ok(!m.apply(msg,1-t));assert.ok(m.apply(msg,t),m.id+' '+m.seq+' '+v);assert.ok(!m.apply(msg,t));}
 const demo=new Match('run');
 assert.deepEqual(demo.pawns,[76,4]);assert.deepEqual(demo.stock,[10,10]);
 assert.deepEqual(steps(demo).sort(),[67,75,77]);
 assert.equal(demo.legal().length,3+128);
 for(const i of [58,81,99,228])assert.ok(!demo.apply({type:'move',round:0,seq:0,cell:i},0));
 for(const i of [67,13,58,22,49,31,40,49,31,58,22,67,13,76])doIt(demo,i);
 assert.equal(demo.winner,1);
 let b=new Match('run');doIt(b,100);assert.ok(!canWall(b,64)&&!canWall(b,1)&&!canWall(b,0));
 assert.ok(canWall(b,2)&&canWall(b,127));assert.deepEqual(b.stock,[9,10]);
 b=new Match('run');b.walls=[59,124];assert.ok(!canWall(b,122),'Нельзя отрезать путь кораллу');
 b.walls=[3,68];assert.ok(!canWall(b,66),'Нельзя отрезать путь мяте');
 b=new Match('run');b.pawns=[40,31];
 assert.ok(steps(b).includes(22)&&!steps(b).includes(32));
 b.walls=[20];assert.ok(steps(b).includes(30)&&steps(b).includes(32)&&!steps(b).includes(22));
 b.walls.push(91);assert.ok(!steps(b).includes(30)&&steps(b).includes(32));
 b.walls=[28];assert.ok(![30,31,32,22].some(i=>steps(b).includes(i)));
 b=new Match('run');b.pawns=[13,4];doIt(b,5);assert.equal(b.winner,0);
 b=new Match('run');for(let j=0;j<20;j++)doIt(b,164+16*Math.floor(j/8)+j%8);
 assert.deepEqual(b.stock,[0,0]);assert.ok(b.legal().every(i=>i<81));
 assert.ok(!canWall(b,63));
 b=new Match('run');for(let j=0;j<40;j++)for(const i of [75,3,76,4])doIt(b,i);
 assert.equal(b.finished,false);
 b=new Match('four');for(let i of [0,0,1,1,2,2,3])doIt(b,i);assert.equal(b.winner,0);
 b=new Match('five');for(let i of [0,1,10,2,20,3,30,4,40])doIt(b,i);assert.equal(b.line.length,5);
 b=new Match('flip');assert.deepEqual(b.legal(),[19,26,37,44]);doIt(b,19);assert.deepEqual(b.score,[4,1]);
 b=new Match('boxes');for(const i of [0,4,20,21])doIt(b,i);assert.equal(b.next,1);assert.deepEqual(b.score,[0,1]);
 b=new Match('kalah');doIt(b,2);assert.equal(b.next,0);
 b=new Match('draughts');b.board.fill(-1);b.board[42]=0;b.board[35]=1;b.board[21]=1;b.board[40]=0;
 assert.deepEqual(b.legal(),[42*64+28]);doIt(b,42*64+28);assert.equal(b.lock,28);doIt(b,28*64+14);assert.equal(b.winner,0);
 for(const id of ids){
 let results=[0,0,0],total=0;
 for(let a=1;a<= (id==='run'?16:120);a++){
   const m=new Match(id,a),c=new Match(id,a);
   for(let round=0;round<2;round++){
   while(!m.finished){
    let l=m.legal();
    assert.ok(l.length&&m.seq<20000,'no moves '+id+' '+m.seq);
    let cell=l[Math.floor(random()*l.length)];
    if(id==='pairs'&&random()<0.5)cell=l.find(v=>m.deck[v>>4]===m.deck[v%16]);
    doIt(m,cell);doIt(c,cell);assert.equal(m.next,c.next);
    assert.deepEqual(m.board,c.board);
    if(id==='run'){assert.deepEqual(m.pawns,c.pawns);assert.deepEqual(m.walls,c.walls);assert.equal(m.stock[0]+m.stock[1]+m.walls.length,20)}
    if(id==='kalah')assert.equal(m.board.reduce((s,n)=>s+n),48);
    if(id==='draughts')assert.equal(m.board.filter(x=>x>=0).length,m.score[0]+m.score[1]);
   }
   assert.equal(c.winner,m.winner);results[m.winner??2]++;total+=m.seq;
   for(const g of [m,c])for(const side of [0,1])assert.ok(g.apply({type:'again',round},side));
   assert.equal(m.seq,0);assert.equal(m.round,round+1);
   }
 }
 console.log(id,results,'moves',total)}
})().catch(e=>{console.error(e.message,e.stack.split('\n').filter(l=>l.length<320).join('\n'));process.exit(1)})
