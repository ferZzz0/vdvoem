// Все расчёты выполняются на открытой информации. Ветви поиска меняют только локальные копии.
const range=n=>Array.from({length:n},(_,i)=>i);
const pick=a=>a[Math.floor(Math.random()*a.length)];
function best(legal,value){
 let high=-Infinity,move=legal[0],ties=0;
 for(const i of legal){
  const score=value(i);
  if(score>high){high=score;move=i;ties=1}
  else if(score===high){ties++;if(Math.random()<1/ties)move=i}
 }
 return move;
}
function links(n,near){
 const cells=range(n*n);
 return cells.map(i=>cells.filter(j=>near(i%n-j%n,Math.floor(i/n)-Math.floor(j/n))));
}
const square=(x,y)=>Math.abs(x)+Math.abs(y)===1;
const sea=links(6,square),coast=links(7,square);
const islands=links(5,(x,y)=>(!x||!y)&&x+y!==0&&Math.abs(x+y)<=2);
const hexes=links(7,(x,y)=>square(x,y)||x===-y&&Math.abs(x)===1);

// Морской бой. Корабли могут соприкасаться, поэтому соседство не исключает клетку.
const positions=[2,3].map(n=>range(36).flatMap(i=>[1,6].flatMap(d=>{
 if((d===1?i%6:Math.floor(i/6))+n>6)return [];
 return [range(n).map(k=>i+d*k)];
})));
function fleet(m,legal,hard,brain){
 const p=m.turn,shots=m.shots[p],sunk=m.sunk[p];
 const hit=i=>shots[i]===1&&!sunk.includes(i);
 if(!hard){
  const nearby=legal.filter(i=>sea[i].some(hit));
  return pick(nearby.length&&Math.random()<.78?nearby:legal);
 }
 const sizes=m.fleetLog[p].filter(s=>!s.wreck.length&&s.size>1).map(s=>s.size);
 if(!sizes.length)return pick(legal);
 const wounded=shots.filter((_,i)=>hit(i)).length;
 const heat=new Float64Array(36);
 const options=positions.map(list=>list.filter(s=>!s.some(i=>shots[i]===0||sunk.includes(i))&&!s.every(hit)));
 if(!wounded){
  // В режиме поиска учитываем, сколько ещё возможных кораблей накрывают клетку.
  brain.parity??=Math.random()<.5?0:1;
  for(const size of sizes){
   const opts=options[size-2];
   for(const line of opts)for(const i of line)heat[i]+=1/opts.length;
  }
  return best(legal,i=>heat[i]*((i%6+Math.floor(i/6))%2===brain.parity ? 1.15 : 1));
 }
 // Совместимые размещения должны закрыть все раненые палубы одновременно.
 // Однопалубные никогда не бывают ранены. Их неизвестные позиции равновероятны.
 const used=new Uint8Array(36);
 const candidates=options.map(lines=>lines.map((line,k)=>({line,k,hits:line.filter(hit).length})));
 // Для последнего корабля заранее отбираем размещения по числу оставшихся ранений.
 const last=candidates[sizes.at(-1)-2];
 const closing=range(wounded+1).map(n=>last.filter(s=>s.hits===n));
 function count(depth,missing,first){
  if(depth===sizes.length)return missing===0?1:0;
  const lines=depth===sizes.length-1?closing[missing]:candidates[sizes[depth]-2];
  let total=0;
  for(const {line,k,hits} of lines){
   if(k<first||used[line[0]]||used[line[1]]||line.length===3&&used[line[2]])continue;
   for(const i of line)used[i]=1;
   const ways=count(depth+1,missing-hits,sizes[depth]===sizes[depth+1]?k+1:0);
   total+=ways;
   for(const i of line){
    used[i]=0;
    if(shots[i]<0)heat[i]+=ways*(hits?5+hits:1);
   }
  }
  return total;
 }
 count(0,wounded,0);
 return best(legal,i=>heat[i]);
}

// Остров сокровищ. Ищем разницу в монетах с учётом пропусков и ловушек.
function treasure(m,legal,hard){
 const p=m.turn,b=m.board.slice(),start=m.score[p];
 if(!hard){
  const safe=legal.filter(i=>b[i]>0);
  return Math.random()<.35?pick(safe.length?safe:legal):best(legal,i=>b[i]);
 }
 const paths=islands.map(list=>list.filter(i=>b[i]).sort((a,c)=>b[c]-b[a]));
 const left=b.filter(Boolean).length;
 const depth=left<=10?left:6;
 const mobile=i=>paths[i].some(j=>b[j]);
 function potential(i){
  let n=0,value=-2;
  for(const j of paths[i])if(b[j]){n++;value=Math.max(value,b[j])}
  return n ? .17*n+.45*value : -1.6;
 }
 function search(i,j,a,c,d,alpha,beta){
  if(!mobile(i)){
   if(mobile(j))return -search(j,i,c,a,d,-beta,-alpha);
   return Math.sign(a-c)*50+a-c;
  }
  if(!d)return a-c+potential(i)-potential(j);
  let value=-Infinity;
  for(const k of paths[i]){
   const coin=b[k];if(!coin)continue;
   b[k]=0;
   value=Math.max(value,-search(j,k,c,Math.max(0,a+coin),d-1,-beta,-alpha));
   b[k]=coin;
   alpha=Math.max(alpha,value);
   if(alpha>=beta)break;
  }
  return value;
 }
 return best(legal,i=>{
  const coin=b[i];b[i]=0;
  const value=-search(m.pirates[1-p],i,m.score[1-p],Math.max(0,start+coin),depth-1,-Infinity,Infinity);
  b[i]=coin;
  return value;
 });
}

// Гекс. Волна от края проходит свои камни бесплатно. Первое посещение
// клетки оптимально, так как цена входа одинакова со всех сторон.
const edges=[range(7),range(7).map(i=>7*i),range(7).map(i=>42+i),range(7).map(i=>7*i+6)];
function hex(m,legal,hard){
 const b=m.board.slice(),p=m.turn;
 const queue=new Int16Array(100),a=new Int8Array(49),z=new Int8Array(49);
 function wave(player,edge,dist){
  dist.fill(99);
  let head=49,tail=49;
  for(const i of edge)if(b[i]!==1-player){
   if(b[i]===player){dist[i]=0;queue[--head]=i}
   else{dist[i]=1;queue[tail++]=i}
  }
  while(head<tail){
   const i=queue[head++];
   for(const j of hexes[i]){
    if(dist[j]!==99||b[j]===1-player)continue;
    if(b[j]===player){dist[j]=dist[i];queue[--head]=j}
    else{dist[j]=dist[i]+1;queue[tail++]=j}
   }
  }
 }
 function routes(player,gaps){
  wave(player,edges[player],a);wave(player,edges[player+2],z);
  let min=99,count=0,near=0;
  for(const j of edges[player+2])min=Math.min(min,a[j]);
  for(const i of legal)if(b[i]===-1){
   const cost=a[i]+z[i]-1;
   if(gaps)gaps[i]=cost-min;
   if(cost===min)count++;
   if(cost===min+1)near++;
  }
  if(gaps)return min;
  if(!min)return 10000;
  if(min===1&&count>=2)return 2000;
  return -100*min+Math.min(count,12)*2+near*.35;
 }
 const own=[],rival=[];
 const mine=routes(p,own),theirs=routes(1-p,rival);
 if(mine===1)return pick(legal.filter(i=>own[i]===0));
 if(theirs===1)return pick(legal.filter(i=>rival[i]===0));
 if(!hard&&Math.random()<.25)return pick(legal);
 return best(legal,i=>{
  const middle=6-Math.abs(i%7-3)-Math.abs(Math.floor(i/7)-3);
  const alignment=9/(own[i]+1)+8/(rival[i]+1);
  let adjacent=0;
  for(const j of hexes[i])if(b[j]===p)adjacent++;
  if(!hard)return alignment+adjacent+Math.random()*12;
  b[i]=p;
  const advantage=routes(p)-routes(1-p);
  b[i]=-1;
  return advantage+alignment+middle*1.7+Math.min(adjacent,2)+Math.random()*.25;
 });
}

// Захват цветов. Значение краски важно только на свободных клетках.
// Один массив служит очередью обхода и списком для отката ветви поиска.
function flood(m,legal,hard){
 const b=m.board.slice(),paint=m.paint,p=m.turn;
 const history=new Int8Array(49),available=new Uint8Array(6);
 const horizon=5;
 let top=0;
 function spread(player,color){
  const start=top;
  for(let i=0;i<49;i++)if(b[i]===player){
   for(const j of coast[i])if(b[j]===-1&&paint[j]===color){
    b[j]=player;history[top++]=j;
   }
  }
  for(let k=start;k<top;k++){
   for(const j of coast[history[k]])if(b[j]===-1&&paint[j]===color){
    b[j]=player;history[top++]=j;
   }
  }
  return top-start;
 }
 function undo(before){while(top>before)b[history[--top]]=-1}
 function frontier(player,c1,c2){
  available.fill(0);
  let diff=0,next=0;
  for(let i=0;i<49;i++)if(b[i]===-1){
   let mask=0;
   for(const j of coast[i])if(b[j]>=0)mask|=1<<b[j];
   if(mask===1)diff++;
   if(mask===2)diff--;
   const color=paint[i];
   if((mask&(1<<player))&&color!==c1&&color!==c2)next=Math.max(next,++available[color]);
  }
  return .24*(player?-diff:diff)+.65*next;
 }
 function search(player,c1,c2,a,c,d,alpha,beta){
  if(!d)return a-c+frontier(player,c1,c2);
  let value=-Infinity;
  for(let color=0;color<6;color++)if(color!==c1&&color!==c2){
   const before=top,newScore=a+spread(player,color);
   const outcome=newScore>=25||m.seq+horizon-d+1>=60?
    Math.sign(newScore-c)*100+newScore-c:
    -search(1-player,c2,color,c,newScore,d-1,-beta,-alpha);
   undo(before);
   value=Math.max(value,outcome);alpha=Math.max(alpha,value);
   if(alpha>=beta)break;
  }
  return value;
 }
 return best(legal,color=>{
  const gain=spread(p,color),a=m.score[p]+gain,c=m.score[1-p];
  const value=a>=25?1000+a:m.seq>=59?a-c:
   hard?-search(1-p,m.ink[1-p],color,c,a,horizon-1,-Infinity,Infinity)+gain*.08:
   gain+Math.random()*1.25;
  undo(0);
  return value;
 });
}
export const bots={fleet,treasure,hex,flood};
