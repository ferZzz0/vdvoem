const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const {Match,ids,canWall,steps}=await import('data:text/javascript;base64,'+fs.readFileSync(require('node:path').join(__dirname,'..','board.js')).toString('base64'));
 let state=4532;
 function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 function doIt(m,v) {const t=m.next;const msg={type:'move',round:m.round,seq:m.seq,cell:v};
 assert.ok(!m.apply(msg,1-t));assert.ok(m.apply(msg,t),m.id+' '+m.seq+' '+v);assert.ok(!m.apply(msg,t));}
 const trapped=new Match('run');
 trapped.pawns=[45,3];trapped.walls=[32,69];
 assert.equal(canWall(trapped,67),false,'Нельзя полностью перекрыть путь');
 const demo=new Match('run');
 for(const i of [38,10,31,17,24,31,17,38,10,45]){doIt(demo,i);}
 assert.equal(demo.winner,1);
 let b=new Match('run');doIt(b,100);assert.ok(!canWall(b,36)&&!canWall(b,1)&&!canWall(b,0));
 b=new Match('run');doIt(b,81);assert.deepEqual(b.boost,[false,true]);assert.ok(steps(b).includes(67));
 b=new Match('run');b.pawns=[24,17];b.walls=[8];assert.ok(steps(b).includes(16)&&steps(b).includes(18)&&!steps(b).includes(10));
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
    assert.ok(l.length&&m.seq<550,'no moves '+id+' '+m.seq);
    let cell=l[Math.floor(random()*l.length)];
    if(id==='pairs'&&random()<0.5)cell=l.find(v=>m.deck[v>>4]===m.deck[v%16]);
    doIt(m,cell);doIt(c,cell);assert.equal(m.next,c.next);
    assert.deepEqual(m.board,c.board);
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
