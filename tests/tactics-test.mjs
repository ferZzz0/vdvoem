import assert from 'node:assert/strict';
import { Match, register } from '../board.js';
import { info, rules, render, colors, covers } from '../tactics.js';

const ids=Object.keys(rules);
for(const id of ids){
  register(id,info[id],rules[id]);
  assert.match(colors[id],/^#[0-9a-f]{6}$/i);
  assert.doesNotMatch(covers[id],/<svg|undefined|NaN/);
}
function step(m,cell){
  const player=m.next, event={type:'move',cell,round:m.round,seq:m.seq};
  assert.equal(m.apply(event,1-player),false);
  assert.equal(m.apply({...event,seq:m.seq+1},player),false);
  assert.equal(m.apply(event,player),true,m.id+' '+cell);
  assert.equal(m.apply(event,player),false);
}
function ui(m,ctx={local:true}){
  const table={},hint={},aid={};
  function redraw(){
    const wait=!ctx.local&&ctx.side!==m.next;
    render({ctx,m,table,hint,aid,lock:wait||m.finished,wait,redraw,play:cell=>{step(m,cell);redraw()}});
    assert.doesNotMatch(table.innerHTML,/NaN|undefined/);
    assert.match(table.className,/^table tk /);
  }
  redraw();
  const enabled=()=>[...table.innerHTML.matchAll(/<button[^>]+>/g)].filter(([btn])=>!btn.includes('disabled')).map(([btn])=>Number(btn.match(/data-play="(\d+)"/)[1]));
  const click=i=>{
    assert.ok(enabled().includes(i),m.id+' '+hint.textContent+' '+i);
    table.onclick({target:{closest:()=>({dataset:{play:String(i)}})}});
  };
  return {enabled,click,table,hint};
}

// Чужой ход, оборванная связь и устаревшие обработчики не должны менять позицию.
for(const id of ids){
  const m=new Match(id);
  for(const cell of [-1,0.5,4095,4096])assert.equal(m.apply({type:'move',round:0,seq:0,cell},0),false);
  assert.deepEqual(ui(m,{local:true,stale:true}).enabled(),[]);
  const {table,enabled}=ui(m);
  const i=enabled()[0];
  step(m,m.legal()[0]);
  table.onclick({target:{closest:()=>({dataset:{play:String(i)}})}});
  assert.equal(m.seq,1);
}
// Дальний ход со стрелой в исходную клетку. Отмена обоих этапов не меняет журнал.
{
  const m=new Match('amazons'),u=ui(m);
  assert.deepEqual(m.score,[24,24]);
  assert.equal(m.legal().length,360);
  u.click(31);u.click(13);
  const previousShot=u.table.onclick;
  u.click(13);u.click(31);
  // Запоздалое касание из предыдущего этапа выбора не выпускает стрелу.
  previousShot({target:{closest:()=>({dataset:{play:'31'}})}});
  assert.equal(m.history,'');
  assert.deepEqual(u.enabled(),[31,34]);
  u.click(31);u.click(13);u.click(31);
  assert.match(u.table.innerHTML,/tk-route/);
  assert.match(u.table.innerHTML,/tk-shot/);
  assert.equal(m.board[31],2);assert.equal(m.board[13],0);
  assert.equal(m.seq,1);assert.equal(m.turn,1);
  assert.equal(m.legal().includes(25*36+31),false);
}
{
  const m=new Match('amazons');
  m.board.fill(2);m.board[0]=m.board[1]=1;
  m.board[31]=m.board[34]=0;m.board[25]=-1;
  step(m,25*36+31);assert.equal(m.winner,0);
}
// Купол, ограничения подъёма, возврат на освобождённую площадку, победа без постройки.
{
  const m=new Match('stairs');
  m.heights[10]=3;m.heights[12]=2;m.heights[17]=4;
  const u=ui(m);u.click(16);
  assert.ok(!u.enabled().includes(12)&&!u.enabled().includes(17));
  u.click(11);
  assert.match(u.table.innerHTML,/tk-cap/);
  assert.ok(u.enabled().includes(16));assert.ok(!u.enabled().includes(6));
  u.click(10);
  assert.equal(m.heights[10],4);
  u.click(6);assert.ok(!u.enabled().includes(10));u.click(5);u.click(6);
  assert.equal(m.heights[6],1);
}
{
  const m=new Match('stairs');
  m.heights[16]=2;m.heights[11]=3;
  const u=ui(m);u.click(16);
  assert.match(u.table.innerHTML,/tk-win/);
  u.click(11);
  assert.equal(m.winner,0);assert.equal(m.score[0],3);
  assert.deepEqual(m.changed,[]);
}
{
  const m=new Match('stairs');
  for(let i=0;i<15;i++)if(m.board[i]===-1)m.heights[i]=2;
  step(m,15*25+16);assert.equal(m.winner,0);
}
// Серия обязательных прыжков и ловушка на угловой точке.
const pos=(m,fox,geese)=>{
  m.board=m.board.map(v=>v===-2?-2:-1);
  m.board[fox]=0;
  geese.forEach(i=>{m.board[i]=1});
  m.geese=geese.length;
};
{
  const m=new Match('fox');
  pos(m,28,[29,31,2,3,4,9]);
  const u=ui(m);assert.deepEqual(u.enabled(),[30]);
  assert.match(u.table.innerHTML,/tk-prey/);
  assert.match(u.table.innerHTML,/tk-jump/);
  u.click(30);assert.equal(m.turn,0);assert.equal(m.geese,5);
  assert.match(u.table.innerHTML,/8 \/ 9/);
  assert.deepEqual(u.enabled(),[32]);
  u.click(32);assert.equal(m.geese,4);assert.equal(m.winner,0);
}
{
  const m=new Match('fox');m.turn=1;
  pos(m,2,[3,4,9,16,17,18]);
  step(m,17*64+10);assert.equal(m.winner,1);
}
{
  const m=new Match('fox');
  for(let i=0;i<2;i++)for(const [a,j] of [[24,17],[28,21],[17,24],[21,28]])step(m,a*64+j);
  assert.ok(m.finished);assert.equal(m.winner,null);
}
// В том числе диагональ, линия из четырёх, две пересекающиеся тройки и ничья.
for(const [moves,loser,n] of [
  [[0,4,1,5,2],0,3],[[0,3,1,6,12,9],1,3],[[0,4,3,5,1,11,2],0,4],
  [[1,0,4,2,6,8,9,10,5],0,5],
  [[0,2,1,3,6,4,7,5,8,10,9,11,14,12,15,13],null,0]
]){
  const m=new Match('misere');
  for(const i of moves)step(m,i);
  assert.ok(m.finished);assert.equal(m.winner,loser===null?null:1-loser);assert.equal(m.line?.length||0,n);
  const end=ui(m);
  assert.equal((end.table.innerHTML.match(/class="tk-line"/g)||[]).length,n===0?0:n===5?2:1);
  assert.match(end.hint.textContent,n===0?/без троек/:n===5?/Две линии/:/Линия из/);
}
let state=31;
function random(a){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return a[Math.floor(state/4294967296*a.length)];
}
for(const id of ids){
  let total=0,max=0;
  for(let k=0;k<80;k++){
    const m=new Match(id,k),peer=new Match(id,k);
    if(k===0)assert.deepEqual(ui(m,{local:false,side:1}).enabled(),[]);
    for(let round=0;round<2;round++){
      assert.equal(m.turn,0);assert.equal(m.next,round);
      while(!m.finished){
        assert.ok(m.seq<1500,id+' '+k);
        const legal=m.legal();
        assert.ok(legal.length);
        assert.ok(legal.every(v=>Number.isInteger(v)&&v>=0&&v<=4095));
        assert.equal(new Set(legal).size,legal.length);
        const v=random(legal);
        if(k===0){
          const user=ui(m,{local:false,side:m.next});
          if(id==='misere')user.click(v);
          else if(id==='fox'){
            if(m.turn)user.click(v>>6);
            user.click(v%64);
          }else{
            const n=m.board.length;
            user.click(m.board.flatMap((x,i)=>x===m.turn?[i]:[])[Math.floor(v/n/n)]);
            user.click(Math.floor(v/n)%n);
            if(v%n!==Math.floor(v/n)%n)user.click(v%n);
          }
          if(m.repeat&&!m.finished)assert.ok(user.enabled().length);
          else assert.deepEqual(user.enabled(),[]);
        }else step(m,v);
        step(peer,v);
      }
      assert.deepEqual(m,peer);
      assert.deepEqual(m.legal(),[]);
      max=Math.max(max,m.seq);total+=m.seq;
      if(!round)for(const game of [m,peer])for(const p of [0,1])assert.ok(game.apply({type:'again',round},p));
    }
  }
  console.log(id,'160 партий, ходов',total,'максимум за партию',max);
}
