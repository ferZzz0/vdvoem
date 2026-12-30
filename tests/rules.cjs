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
 // Две победные диагонали за один ход. После реванша игроки меняются сторонами.
 b=new Match('xo');for(const i of [0,1,2,3,6,5,8,7,4])doIt(b,i);
 assert.deepEqual([...b.line].sort(),[0,2,4,6,8]);assert.deepEqual(b.wins,[1,0]);
 assert.ok(b.apply({type:'again',round:0},1));assert.ok(!b.apply({type:'again',round:0},1));
 assert.equal(b.finished,true);assert.ok(b.apply({type:'again',round:0},0));
 assert.equal(b.next,1);assert.equal(b.line,null);assert.ok(!b.apply({type:'move',round:0,seq:0,cell:4},1));
 for(const i of [0,1,3,2,6])doIt(b,i);
 assert.equal(b.winner,1);assert.deepEqual(b.wins,[1,1]);
 b=new Match('xo');for(const i of [0,1,2,4,3,5,7,6,8])doIt(b,i);
 assert.ok(b.finished&&b.winner===null);assert.deepEqual(b.wins,[0,0]);
 b=new Match('four');for(const i of [0,1,1,2,3,2,2,3,4,3,3])doIt(b,i);
 assert.deepEqual(b.line,[17,23,29,35]);assert.equal(b.winner,0);
 b=new Match('four');for(let i=0;i<6;i++)doIt(b,6);
 assert.ok(!b.legal().includes(6));assert.equal(b.finished,false);
 b=new Match('five');for(const i of [0,72,1,73,3,75,4,76,5,68,2])doIt(b,i);
 assert.equal(b.line.length,6);assert.equal(b.winner,0);
 b=new Match('boxes');for(const i of [0,1,4,5,20,22,21])doIt(b,i);
 assert.deepEqual(b.changed,[0,1]);assert.deepEqual(b.score,[2,0]);assert.equal(b.next,0);
 b=new Match('flip');b.board.fill(0);b.board[0]=b.board[7]=-1;b.board[1]=b.board[6]=1;
 doIt(b,0);assert.equal(b.next,0);assert.deepEqual(b.legal(),[7]);
 doIt(b,7);assert.deepEqual(b.score,[64,0]);assert.equal(b.winner,0);
 b=new Match('nim');for(const i of [0,8,16,24])doIt(b,i);
 assert.equal(b.winner,1);assert.deepEqual(b.changed,[24,25,26,27,28,29,30]);assert.deepEqual(b.legal(),[]);
 b=new Match('pairs',59);const twin=b.deck.lastIndexOf(b.deck[0]);
 assert.ok(!b.legal().includes(0));doIt(b,twin);assert.equal(b.next,0);
 assert.ok(!b.legal().some(k=>k<16||k%16===twin));
 b=new Match('kalah');b.board=[1,0,0,0,0,0,18,0,0,0,0,6,2,21];doIt(b,0);
 assert.deepEqual(b.score,[25,23]);assert.equal(b.winner,0);
 b=new Match('kalah');b.board=[14,1,1,1,1,1,1,1,1,1,1,1,1,22];doIt(b,0);
 assert.equal(b.board[13],22);assert.equal(b.board[6],2);assert.equal(b.last,1);
 b=new Match('draughts');b.board.fill(-1);b.board[17]=0;b.board[10]=b.board[12]=1;b.score=[1,2];
 doIt(b,17*64+3);assert.equal(b.board[3],2);assert.equal(b.next,0);assert.equal(b.lock,3);doIt(b,3*64+39);assert.equal(b.winner,0);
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
    if(id==='draughts')assert.equal(m.board.filter(x=>x>=0).length-m.captured.length,m.score[0]+m.score[1]);
   }
   assert.equal(c.winner,m.winner);results[m.winner??2]++;total+=m.seq;
   for(const g of [m,c])for(const side of [0,1])assert.ok(g.apply({type:'again',round},side));
   assert.equal(m.seq,0);assert.equal(m.round,round+1);
   }
 }
 console.log(id,results,'moves',total)}
})().catch(e=>{console.error(e.message,e.stack.split('\n').filter(l=>l.length<320).join('\n'));process.exit(1)})
