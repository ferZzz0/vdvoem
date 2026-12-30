import {rules as golfRules} from './golf.js';

// Небольшой разброс при равных оценках меняет дебют в реванше.
function variation(m){
  let state=(m.seed*9187+m.round*3079+m.seq*5503)>>>0;
  return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
}

// Мини-гольф. Прогоняем удары штатной физикой, используя отдельный
// тренировочный мяч первого игрока. Второй мяч на траекторию не влияет.
function golf(m,legal,hard,brain){
  const from=m.board[m.turn],random=variation(m);
  const trial={turn:0,course:m.course,score:[0,0],board:[from,null]};
  function roll(pos,code){
    trial.board[0]=pos;
    golfRules.golf.act(trial,code);
    return trial.board[0];
  }
  const towards=([x,y])=>Math.round(Math.atan2(76-y,180-x)*128/Math.PI)&255;
  const dist=([x,y])=>Math.hypot(x-180,y-76);
  const force=d=>Math.min(15,Math.max(0,Math.ceil((d-18)/30)));
  const center=towards(from),range=dist(from),power=force(range);
  const seen=new Set(),choices=[];
  let best=legal[0],value=Infinity;
  function consider(angle,strength){
    const code=(strength<<8)|(angle&255);
    if(seen.has(code)||(legal[code]!==code&&!legal.includes(code)))return false;
    seen.add(code);
    const pos=roll(from,code),d=dist(pos);
    if(!d){best=code;return true}
    const cost=d+(hard?0:random()*25);
    if(cost<value){value=cost;best=code}
    if(hard)choices.push({code,pos,d});
    return false;
  }
  if(consider(center,power))return best;
  if(hard){
    // Угол отражения для бокового борта и соседние направления.
    // При полном замахе исследуем также рикошеты от препятствий.
    for(let i=0;i<=54;i++)for(const sign of [-1,1]){
      if(consider(center+sign*i,15))return best;
    }
    for(let i=-54;i<=54;i+=5){
      for(const k of [.43,.72,1.14])if(consider(center+i,force(range*k)))return best;
    }
    // При невозможности попасть сразу ищем удобный выход на прямой удар.
    choices.sort((a,b)=>a.d-b.d);
    for(const {pos,d,code} of choices.slice(0,20)){
      if(!dist(roll(pos,(force(d)<<8)|towards(pos))))return code;
    }
  }else{
    const bias=Math.floor(random()*7)-3;
    for(const offset of [-52,-36,-24,-12,12,24,36,52]){
      for(const k of [.61,1.06])if(consider(center+offset+bias,force(range*k)))return best;
    }
  }
  return best;
}

const cells=Array.from({length:49},(_,i)=>i);
const neighbors=diagonal=>cells.map(i=>cells.filter(j=>{
  const x=Math.abs(i%7-j%7),y=Math.abs((i/7|0)-(j/7|0));
  return diagonal?Math.max(x,y)===1:x+y===1;
}));
const roads=neighbors(false),ice=neighbors(true),WIN=100000;
const central=cells.map(i=>6-Math.abs(i%7-3)-Math.abs((i/7|0)-3));
function space(m,edges){
  const open=Uint8Array.from(m.board,v=>v===-1?1:0);
  const queue=new Uint8Array(49),a=new Int8Array(49),b=new Int8Array(49);
  function exits(i){
    let count=0;
    for(const j of edges[i])count+=open[j];
    return count;
  }
  function flood(start,dist){
    dist.fill(-1);dist[start]=0;
    queue[0]=start;
    let head=0,tail=1,odd=0;
    while(head<tail){
      const i=queue[head++],next=dist[i]+1;
      const near=edges[i];
      for(let k=0;k<near.length;k++){
        const j=near[k];
        if(!open[j]||dist[j]>=0)continue;
        dist[j]=next;queue[tail++]=j;odd+=next&1;
      }
    }
    // На трассе цвета клеток чередуются. Одноцветные тупики нельзя
    // прибавлять к длине оставшегося пути без парных клеток.
    return edges===roads?Math.min(odd*2,(tail-1-odd)*2+1):tail-1;
  }
  function territory(us,them){
    const left=flood(us,a),right=flood(them,b);
    let lead=0;
    for(let i=0;i<49;i++)if(open[i]){
      const x=a[i],y=b[i];
      if(x>=0&&(y<0||x<y))lead++;
      if(y>=0&&(x<0||y<x))lead--;
    }
    return lead+2*(left-right);
  }
  return {open,exits,territory};
}

function trail(m,legal,hard,brain){
  const {open,exits,territory}=space(m,roads),random=variation(m);
  const opponent=m.players[1-m.turn];
  const left=47-m.seq,depth=left<=17?Math.min(14,left):8;
  let budget=0;
  function search(us,them,d,alpha,beta){
    const own=exits(us),other=exits(them);
    if(!own)return -WIN-d;
    if(!other)return WIN+d;
    if(!d||--budget<0)return territory(us,them)*6+(own-other)*4+central[us]-central[them];
    let best=-Infinity;
    for(const j of roads[us])if(open[j]){
      open[j]=0;
      const score=-search(them,j,d-1,-beta,-alpha);
      open[j]=1;
      best=Math.max(score,best);
      alpha=Math.max(alpha,score);
      if(alpha>=beta)break;
    }
    return best;
  }
  let best=legal[0],value=-Infinity;
  for(const j of legal){
    open[j]=0;
    if(!exits(opponent))return j;
    // У каждого начального варианта одинаковый лимит узлов. Лёгкий уровень
    // видит развилки поблизости и обрывы трассы, но не строит длинный план.
    budget=1500;
    let score;
    if(hard)score=-search(opponent,j,depth-1,-Infinity,Infinity)+random()*.1;
    else{
      let next=0;
      for(const k of roads[j])if(open[k])next+=exits(k);
      score=exits(j)*6+next+central[j]+random()*6;
      if(!exits(j))score=-WIN;
      else if(exits(j)===1&&roads[opponent].some(k=>open[k]&&roads[j].includes(k)))score=-WIN/2;
    }
    if(score>value){best=j;value=score}
    open[j]=1;
  }
  return best;
}

// В Льдинах переход и таяние — две команды одного игрока. Рассматриваем
// их вместе, чтобы не перекрыть себе единственный путь отступления.
function isola(m,legal,hard,brain={}){
  const start=m.players[m.turn],rival=m.players[1-m.turn];
  const plan=brain.ice;
  if(m.remove&&plan?.round===m.round&&plan.seq===m.seq&&plan.to===start&&
     plan.rival===rival&&plan.hard===hard&&legal.includes(plan.cut))return plan.cut;
  const {open,exits,territory}=space(m,ice),random=variation(m);
  const late=open.reduce((s,n)=>s+n,0)<=8;
  function rate(us,them,deep){
    const other=exits(them);
    if(!other)return WIN;
    const own=exits(us);
    if(!own)return -WIN;
    let score=(own-other)*10+central[us]-central[them];
    // Соперник может занять один путь и затопить ещё один. Его исходная
    // клетка тоже освободится, если она была рядом с нами.
    const newExit=ice[us].includes(them)?1:0;
    if(own+newExit===1||own+newExit===2&&ice[them].some(j=>open[j]&&ice[us].includes(j)))return -WIN/2;
    if(own===1)score-=150;
    if(other===1)score+=55;
    if(deep)score+=territory(us,them)*3;
    return score;
  }
  const moves=[];
  if(!m.remove)open[start]=1;
  for(const to of m.remove?[start]:legal){
    open[to]=0;
    for(const cut of m.remove?legal:cells)if(open[cut]){
      open[cut]=0;
      const score=rate(to,rival,hard);
      open[cut]=1;
      moves.push({to,cut,score:score+random()*(hard?.1:16)});
      if(score===WIN)break;
    }
    open[to]=1;
  }
  moves.sort((a,b)=>b.score-a.score);
  let chosen=moves[0];
  if(hard&&chosen.score<WIN){
    // Проверяем лучшие пары против ответа соперника. На просторной доске
    // первостепенны льдины у наших ног, в концовке проверяем все варианты.
    let best=-Infinity;
    const shortlist=moves.slice(0,late?moves.length:9);
    for(const move of shortlist){
      const {to,cut,score}=move;
      open[to]=open[cut]=0;open[rival]=1;
      let worst=-Infinity;
      for(const step of ice[rival])if(open[step]){
        open[step]=0;
        if(!exits(to))worst=WIN;
        for(const hole of late?cells:ice[to])if(open[hole]){
          open[hole]=0;
          worst=Math.max(worst,rate(step,to,true));
          open[hole]=1;
          if(worst===WIN)break;
        }
        open[step]=1;
        if(worst===WIN)break;
      }
      open[rival]=0;open[to]=open[cut]=1;
      const estimate=score*.29-worst;
      if(estimate>best){best=estimate;chosen=move}
    }
  }
  if(m.remove)return chosen.cut;
  brain.ice={round:m.round,seq:m.seq+1,to:chosen.to,cut:chosen.cut,rival,hard};
  return chosen.to;
}

export const bots={golf,isola,trail};
