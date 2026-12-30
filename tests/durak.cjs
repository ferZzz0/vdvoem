const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const src=path.join(__dirname,fs.existsSync(path.join(__dirname,'club/durak.js'))?'club/durak.js':'../durak.js');
 const {rule,render}=await import('data:text/javascript;base64,'+fs.readFileSync(src).toString('base64'));
 function match(seed=31,round=0){
  const m={seed,round,seq:0,x:round%2,turn:0,finished:false,end(p){this.winner=p;this.finished=true}};
  rule.init(m);
  return m;
 }
 const act=(m,i)=>{
  assert.ok(rule.legal(m).includes(i),JSON.stringify({turn:m.turn,code:i,legal:rule.legal(m)}));
  m.seq++;m.repeat=false;m.note='';rule.act(m,i);if(!m.repeat)m.turn^=1;
  assert.deepEqual(m.score,m.hands.map(h=>h.length));
  assert.ok(m.board.length<=m.limit&&m.limit<=6);
 };
 function preset(a,b,deck=[],trump=3){
  const m=match();Object.assign(m,{hands:[a,b],deck,trump,limit:Math.min(b.length,6)});
  return m;
 }
 let m=preset([1,10,19,3],[0,2,9,13,22,27]);
 act(m,1);assert.deepEqual(rule.legal(m),[10,19,38]);act(m,10);act(m,38);
 assert.deepEqual(rule.legal(m),[36,102,127,149,163]);
 act(m,149);assert.equal(m.turn,1);act(m,102);assert.equal(m.turn,0);
 assert.deepEqual(rule.legal(m),[19,37]);act(m,37);
 assert.deepEqual(m.discard,[1,2,10,13]);assert.equal(m.lead,1);assert.equal(m.turn,1);
 m=preset([28,5],[0,8,27,29]);act(m,28);
 assert.deepEqual(rule.legal(m),[36,129]);act(m,36);assert.ok(m.hands[1].includes(28));assert.equal(m.turn,0);
 m=preset([0,9,18,27,5],[8,17]);act(m,0);act(m,38);act(m,36);
 assert.ok(m.taking);act(m,9);assert.equal(m.turn,0);assert.deepEqual(m.hands[1],[8,17,0,9]);
 m=preset([0,11],[2,5]);act(m,0);act(m,102);
 assert.deepEqual(rule.legal(m),[11,37]);act(m,11);act(m,36);
 assert.deepEqual(m.hands[1],[5,0,2,11]);assert.equal(m.winner,0);
 m=preset([0],[8]);act(m,0);act(m,108);assert.ok(m.finished);assert.equal(m.winner,null);
 m=preset([1,12],[2]);act(m,1);act(m,102);assert.equal(m.winner,1);
 m=preset([1,12],[2],[35,34,32,31,29,28,27]);act(m,1);act(m,102);
 assert.deepEqual(m.hands,[[12,27,28,29,31,32],[34,35]]);assert.equal(m.finished,false);
 m=preset([0,9,18,27,1,10,19],[2,3,4,5,6,7,8]);
 m.board=[[0,2],[9,3],[18,4],[27,5],[1,6]];m.hands[0]=[10,19];
 act(m,10);assert.equal(m.turn,1);act(m,36);assert.ok(!m.taking);assert.equal(m.hands[1].length,18);

 // Передача телефона скрывает карты даже в разметке.
 m=match();const ctx={local:true,side:0};const table={classList:{add(){}}},aid={},hint={};
 const draw=()=>render({m,ctx,table,aid,hint,play:i=>{act(m,i);draw()},lock:false,wait:false,redraw:draw});
 const click=dataset=>table.onclick({target:{closest:()=>({dataset})}});
 draw();assert.ok(!table.innerHTML.includes('dk-play'));click({show:''});
 assert.equal((table.innerHTML.match(/dk-play/g)||[]).length,6);
 click({play:String(m.hands[0][0])});if(m.turn===0)click({play:'38'});
 assert.ok(!table.innerHTML.includes('dk-play'));click({show:''});
 assert.equal((table.innerHTML.match(/dk-play/g)||[]).length,6);
 let state=143,moves=0,max=0,parties=0,draws=0;
 const choose=a=>a[(state=(Math.imul(state,1664525)+1013904223)>>>0)%a.length];
 for(let seed=10;seed<=99;seed++)for(let round=0;round<4;round++){
  m=match(seed,round);const copy=match(seed,round);
  const bottom=m.deck[0];assert.equal(m.deck.length,24);assert.equal(Math.floor(bottom/9),m.trump);
  assert.notDeepEqual(m.hands,match(seed,round+1).hands);
  while(!m.finished){
    assert.ok(m.seq<5000);
    const options=rule.legal(m);assert.ok(options.length);
    assert.deepEqual(options,rule.legal(copy));
    const i=choose(options.length>1&&options[0]===36?options.slice(1):options);
    act(m,i);act(copy,i);
    assert.deepEqual(m.board,copy.board);assert.deepEqual(m.hands,copy.hands);
    const cards=[...m.deck,...m.hands[0],...m.hands[1],...m.discard,...m.board.flat().filter(c=>c>=0)];
    assert.equal(cards.length,36);assert.equal(new Set(cards).size,36);
    if(m.deck.length)assert.equal(m.deck[0],bottom);
    moves++;
  }
  assert.equal(m.deck.length,0);assert.equal(m.board.length,0);assert.deepEqual(rule.legal(m),[]);
  assert.equal(m.winner,m.hands[0].length?1:m.hands[1].length?0:null);
  if(m.winner===null)draws++;
  max=Math.max(max,m.seq);parties++;
 }
 console.log('Дурак', {parties,moves,max,draws});
})().catch(e=>{console.error(e.message,e.stack.split('\n').filter(l=>l.length<320).join('\n'));process.exit(1)})
