// Состояние раунда меняют только подтверждаемые сообщения о голах.
// Биты и шайбу симулирует ведущий. Гость интерполирует снимки и предсказывает движение.
export const info=['Аэрохоккей','Аркады','3–5 мин','Первым забейте пять голов в ворота соперника.',
  'Играйте одновременно с двух устройств в режиме «Рядом» или «Онлайн». Ваша бита всегда внизу. Ведите её пальцем по своей половине. Быстрый взмах усиливает удар.',
  'Стрелка показывает направление подачи. После гола шайба летит из центра к тому, кто пропустил. Если забьёте в свои ворота, очко получит соперник.',
  'Огоньки на борту показывают, сколько вы забили. Гол засчитывается, когда оба устройства получили результат броска. Если связь прервётся, игра встанет на паузу.'];
export const rule={
  init(m){m.score=[0,0];m.board=[0,0]},
  legal(m){return m.finished?[]:[0,1]},
  act(m,i){
    m.repeat=true;
    m.board[i]=++m.score[i];
    m.note='Гол!';
    if(m.score[i]===5)m.end(i);
  }
};

const W=360,H=456,TOP=18,RAIL=13,R=12,POST=110,BAT=23,ZONE=78;
const GAP=BAT+R,EDGE=RAIL+R,END=TOP+R;
const STEP=1/240,MAX_SHOT=1120,MAX_BAT=1240;
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
function target(b,i,x,y){
  b.tx=clamp(x,RAIL+BAT+2,W-RAIL-BAT-2);
  b.ty=i?clamp(y,TOP+BAT+3,H/2-BAT-2):clamp(y,H/2+BAT+2,H-TOP-BAT-3);
}
export function createRink(m){
  const bat=y=>({x:W/2,y,tx:W/2,ty:y,vx:0,vy:0});
  const direction=m.seq?(m.last===0?-1:1):((m.round+m.seed)%2?1:-1);
  const tilt=((m.seed*41+m.seq*47+m.round*71)%77)-38;
  return {x:W/2,y:H/2,vx:0,vy:0,bats:[bat(H-ZONE),bat(ZONE)],
    serve:m.seq?1.8:2.4,drop:direction,tilt:tilt||direction*7,
    hit:null};
}
// Биты сходятся у средней линии. Если шайба зажата, выводим её через
// ближайшую точку касания обеих бит, вдоль перпендикуляра к линии центров.
function splitBats(s){
  const [a,b]=s.bats;
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
  if(d>=2*GAP)return;
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  const r=Math.sqrt((GAP+.02)**2-d*d/4);
  const nx=-dy/d,ny=dx/d;
  let sign=Math.sign((s.x-x)*nx+(s.y-y)*ny)||Math.sign(s.vx)||s.drop;
  if(x+sign*r*nx<EDGE||x+sign*r*nx>W-EDGE)sign=-sign;
  s.x=x+sign*r*nx;s.y=y+sign*r*ny;
  const speed=sign*Math.max(300,Math.abs(s.vx*nx+s.vy*ny));
  s.vx=speed*nx;s.vy=speed*ny;
}
// В углу направление выброса вдоль борта может упираться в соседний борт.
// Выбираем свободный выход, чтобы следующий шаг не вернул шайбу в угол.
function slideAlongRail(s,b,side){
  const along=side?'y':'x',across=side?'x':'y';
  const speed=side?'vy':'vx',normal=side?'vx':'vy';
  const lo=side?END:EDGE,hi=(side?H:W)-lo;
  const run=Math.sqrt((GAP+.02)**2-(s[across]-b[across])**2);
  let sign=Math.sign(s[along]-b[along])||(s[along]<(lo+hi)/2?1:-1);
  const end=b[along]+sign*run;
  // Между штангой и битой может оставаться щель уже диаметра шайбы.
  const post=!side&&[POST,W-POST].some(x=>(x-b.x)*sign>0&&Math.abs(x-end)<16);
  if(end<lo||end>hi||post)sign=-sign;
  s[along]=b[along]+sign*run;
  s[speed]=sign*Math.max(300,Math.abs(s[speed]));
  s[normal]=s[across]<b[across]?55:-55;
}
function moveBat(b,serving){
  // Пока идёт отсчёт, оставляем место под шайбу. Цель под пальцем сохраняем.
  const y=serving?(b.ty<H/2?Math.min(b.ty,H/2-GAP-4):Math.max(b.ty,H/2+GAP+4)):b.ty;
  const dx=b.tx-b.x,dy=y-b.y;
  const k=Math.min(1,MAX_BAT*STEP/(Math.hypot(dx,dy)||1));
  b.vx=dx*k/STEP;b.vy=dy*k/STEP;
  b.x+=dx*k;b.y+=dy*k;
}
function contact(s,cx,cy,r,u=0,v=0){
  const dx=s.x-cx,dy=s.y-cy,lim=r+R;
  if(dx*dx+dy*dy>=lim*lim)return;
  const d=Math.hypot(dx,dy);
  const nx=d?dx/d:0,ny=d?dy/d:(cy>H/2?-1:1);
  s.x=cx+nx*(lim+.02);s.y=cy+ny*(lim+.02);
  const rel=(s.vx-u)*nx+(s.vy-v)*ny;
  if(rel<0){
    s.vx-=1.92*rel*nx;s.vy-=1.92*rel*ny;
    // У строго осевого отскока в узкой щели иначе получается вечный цикл.
    if(r===BAT&&s.vx===0)s.vx=cx<W/2?-14:14;
    if(r===BAT&&s.vy===0)s.vy=cy<H/2?14:-14;
    if(rel< -68){
      s.hit=[s.x,s.y];
      if(r===BAT)s.batHit=cy>H/2?0:1;
    }
  }
}
// В одном шаге суммарное смещение биты и шайбы меньше радиуса шайбы.
export function stepRink(s){
  for(const b of s.bats)moveBat(b,s.serve>0);
  if(s.serve>0){
    s.serve=Math.max(0,s.serve-STEP);
    if(!s.serve){s.vx=s.tilt;s.vy=s.drop*175}
    return -1;
  }
  s.x+=s.vx*STEP;s.y+=s.vy*STEP;
  for(const b of s.bats)contact(s,b.x,b.y,BAT,b.vx,b.vy);
  if((s.x-s.bats[0].x)**2+(s.y-s.bats[0].y)**2<GAP**2)splitBats(s);
  for(const gy of [TOP,H-TOP]){
    contact(s,POST,gy,5);
    contact(s,W-POST,gy,5);
  }
  if(s.x<RAIL+R||s.x>W-RAIL-R){
    s.x=clamp(s.x,RAIL+R,W-RAIL-R);
    if(Math.abs(s.vx)>180)s.hit=[s.x,s.y];
    s.vx=(s.x<W/2?1:-1)*Math.abs(s.vx)*.95;
    // У горизонтального броска строго по центру нет доступной траектории для отбивания.
    if(Math.abs(s.vy)<19&&Math.abs(s.y-H/2)<GAP)s.vy=(Math.sign(s.vy)||s.drop)*31;
  }
  if(s.x<=POST||s.x>=W-POST){
    if(s.y<TOP+R||s.y>H-TOP-R){
      s.y=clamp(s.y,TOP+R,H-TOP-R);
      if(Math.abs(s.vy)>180)s.hit=[s.x,s.y];
      s.vy=(s.y<H/2?1:-1)*Math.abs(s.vy)*.95;
    }
  }else if(s.y<=TOP||s.y>=H-TOP){
    // Удар у ворот может превысить предел скорости. Даже последний снимок
    // обязан пройти ту же проверку у гостя, иначе гол не подтвердится.
    const k=MAX_SHOT/Math.hypot(s.vx,s.vy);
    if(k<1){s.vx*=k;s.vy*=k}
    return s.y<=TOP?0:1;
  }
  // Если бита зажала шайбу у борта, выводим шайбу вдоль стенки.
  for(const b of s.bats){
    const dx=s.x-b.x,dy=s.y-b.y;
    if(dx*dx+dy*dy>=GAP**2)continue;
    if(s.x===EDGE||s.x===W-EDGE)slideAlongRail(s,b,true);
    else if(s.y===END||s.y===H-END)slideAlongRail(s,b,false);
  }
  const speed=Math.hypot(s.vx,s.vy);
  if(!speed){s.vy=s.drop*150}
  else{
    const k=clamp(speed*.9992,127,MAX_SHOT)/speed;
    s.vx*=k;s.vy*=k;
  }
  return -1;
}

const red='#ff765d',mint='#4ae8c8',ink='#101d46',gold='#ffd953';
const circle=(x,y,r,fill,stroke='none',sw=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
function skater(color) {
  const top='url(#ah-'+(color===mint?'jade':'peach')+')';
  return circle(0,5,BAT,ink)+circle(0,0,BAT,top,ink,3)
    +circle(0,1,16,'none',ink+'5c',2)
    +circle(0,1,12,ink+'5c')+circle(0,-3,12,top,ink,2.5)
    +'<path d="M-7 -6Q-5 -11 1 -11 M-16 -9Q-11 -18 -3 -18" stroke="#fff9" stroke-width="3"/>';
}
function endZone(c) {
  const team=c===mint?1:0;
  return `<rect x="14" y="19" width="332" height="209" fill="url(#ah-${c===mint?'mint':'red'})" clip-path="url(#ah-mask)"/>
    <path d="M25 51V35Q25 30 31 30H83M277 30H329Q335 30 335 35V51" stroke="${c}" stroke-opacity=".6" stroke-width="2.5"/>
    <path d="M271 13l5-6m6 6 5-6m6 6 5-6m6 6 5-6m6 6 5-6" stroke="${c}" stroke-width="3.5"/>
    ${[1,2,3,4,5].map(i=>`<circle class="ah-lamp-${team}-${i}" cx="${106-14*i}" cy="10" r="4.3" stroke="#101c47" stroke-width="1.7" fill="#213369"/>`).join('')}
    <path d="M98 19a82 78 0 0 0 164 0Z" fill="${c}" fill-opacity=".09" stroke="${c}" stroke-opacity=".72" stroke-width="2.5"/>
    <path d="M109 20Q125 67 180 67T251 20Z" fill="url(#ah-net)" stroke="${c}" stroke-width="1.5" opacity=".52"/>
    <path d="M113 20H247" stroke="${c}" stroke-width="7" opacity=".38"/>
    <path d="M90 19a90 86 0 0 0 180 0" fill="none" stroke="${c}" stroke-opacity=".51" stroke-width="1.6" stroke-dasharray="3 7"/>
    <path d="M16 141H344" stroke="${c}" stroke-width="2" opacity=".44"/>
    <rect x="107" y="5" width="146" height="17" rx="8" fill="${ink}"/>
    <rect x="115" y="8" width="130" height="9" rx="4" fill="${c}"/>
    <path d="M123 12H237" stroke="#fff" stroke-width="2" opacity=".66"/>
    <path d="M27 187l11-8 11 8m-22 8 11-8 11 8M311 187l11-8 11 8m-22 8 11-8 11 8" stroke="${c}" opacity=".49" stroke-width="3.2"/>
    ${[57,303].map(x=>circle(x,92,18,'none',c+'65',2)+circle(x,92,4,c+'90')+
      `<path d="M${x-23} 92h9m28 0h9M${x} 69v9m0 28v9" stroke="${c}" stroke-opacity=".6" stroke-width="2"/>`).join('')}
    ${[110,250].map(x=>circle(x,18,5,'#fff',ink,2)).join('')}`;
}
const turf=`<svg class="ah-rink" viewBox="0 0 360 456" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="ah-jade" cx=".28" cy=".2" r=".82"><stop stop-color="#9dffe0"/><stop offset=".58" stop-color="${mint}"/><stop offset="1" stop-color="#21bba5"/></radialGradient>
    <radialGradient id="ah-peach" cx=".28" cy=".2" r=".82"><stop stop-color="#ffc294"/><stop offset=".58" stop-color="${red}"/><stop offset="1" stop-color="#ed4c49"/></radialGradient>
    <radialGradient id="ah-halo"><stop stop-color="#fff68a"/><stop offset="1" stop-color="#ffdc58" stop-opacity="0"/></radialGradient>
    <linearGradient id="ah-rail" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#769aff"/><stop offset=".48" stop-color="#3c55bf"/><stop offset="1" stop-color="#6378dc"/></linearGradient>
    <linearGradient id="ah-mint" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#00b5bb" stop-opacity=".48"/><stop offset="1" stop-color="#00b5bb" stop-opacity="0"/></linearGradient>
    <linearGradient id="ah-red" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ff635c" stop-opacity=".46"/><stop offset="1" stop-color="#ff635c" stop-opacity="0"/></linearGradient>
    <radialGradient id="ah-disc" cx=".28" cy=".2" r=".82"><stop stop-color="#fffad0"/><stop offset=".55" stop-color="${gold}"/><stop offset="1" stop-color="#ffab31"/></radialGradient>
    <pattern id="ah-air" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r=".95" fill="#b9ddff" fill-opacity=".28"/></pattern>
    <pattern id="ah-net" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 0L14 14M0 14L14 0" fill="none" stroke="#e6fcff" opacity=".48" stroke-width="1.35"/></pattern>
    <clipPath id="ah-mask"><rect x="13" y="18" width="334" height="420" rx="13"/></clipPath>
  </defs>
  <rect x="2" y="2" width="356" height="452" rx="25" fill="url(#ah-rail)" stroke="${ink}" stroke-width="4"/>
  <rect x="5.5" y="5.5" width="349" height="445" rx="20" stroke="#fff" opacity=".3" stroke-width="1.4"/>
  <rect class="ah-floor" x="13" y="18" width="334" height="420" rx="13" fill="#17265a" stroke="${ink}" stroke-width="4"/>
  ${endZone(mint)}<g transform="rotate(180 180 228)">${endZone(red)}</g>
  <rect x="13" y="18" width="334" height="420" rx="13" fill="url(#ah-air)"/>
  <path d="M16 228H344" stroke="#adbafd" stroke-width="2.5" opacity=".7"/>
  <path d="M67 221h34m-34 14h34m158-14h34m-34 14h34" stroke="#99b5ff" stroke-width="2" opacity=".53"/>
  ${circle(180,228,49,'#253773','#9eaff6',2.5)+circle(180,228,40,'none','#8092e1',1.5)}
  <path d="M188 201l-29 32h17l-5 22 30-34h-17Z" fill="#718ceb" opacity=".35"/>
  <path d="M8 178v100M352 178v100" stroke="#273985" stroke-width="4"/>
  <path d="M8 188v80M352 188v80" stroke="#bce6ff" stroke-width="2.5" stroke-dasharray="8 5"/>
  <path d="M8 126V62M8 149V138M352 330V394M352 307V318" stroke="#95acff" stroke-width="3.5"/>
  <circle class="ah-timer" cx="180" cy="228" r="44" transform="rotate(-90 180 228)" stroke="#ffdf70" stroke-width="4" stroke-dasharray="276.46" visibility="hidden"/>
  <g class="ah-launch" visibility="hidden">
    <path d="M168 199l12-8 12 8m-22 7 10-7 10 7" stroke="#ffe990" stroke-width="3.5"/>
  </g>
  <circle class="ah-own" r="29" stroke="#fff" stroke-dasharray="6 6" stroke-width="2" opacity=".8"/>
  <g class="ah-aim" visibility="hidden">
    <circle r="16" stroke="#fff" stroke-width="1.8" opacity=".82"/>
    <circle r="8" fill="#fff" opacity=".48"/>
  </g>
  <g class="ah-top">${skater(mint)}</g><g class="ah-bottom">${skater(red)}</g>
  <polyline class="ah-trail" stroke="#ffe75c" stroke-opacity=".33" stroke-width="11"/>
  <polyline class="ah-core" stroke="#fff9b8" stroke-opacity=".8" stroke-width="4"/>
  <g class="ah-puck">
    ${circle(0,0,24,'url(#ah-halo)')}
    <circle r="14" stroke="#ffe984" stroke-opacity=".6" stroke-width="2"/>
    ${circle(0,3,R+1,ink)+circle(0,0,R,'url(#ah-disc)',ink,2.5)+circle(0,0,7,'none','#d08019',1.8)}
    <path d="M-7 -6Q-4 -9 1 -9" stroke="#fff" stroke-width="2.7"/>
    <path d="M3-6l-7 7h3l-1 5 6-7H1Z" fill="#a8620d"/>
  </g>
  <g class="ah-hit" opacity="0">${circle(0,0,20,'none','#fff',3)}
    <path d="M-25 0h-9M25 0h9M0 -25v-9M0 25v9M-17 17l-5 5M17 17l5 5M-17 -17l-5 -5M17 -17l5 -5" stroke="#ffe596" stroke-width="3"/>
  </g>
  <g class="ah-goal" visibility="hidden">
    <path d="M119 12h122" stroke="white" stroke-width="6"/>
    <path class="ah-wave" d="M106 18Q180 91 254 18" stroke="white" stroke-width="4"/>
    <path class="ah-burst" d="M105 29l-15 17M142 39l-5 21M180 44v23M218 39l5 21M255 29l15 17" stroke="#ffdf70" stroke-width="5"/>
  </g>
</svg>`;

const put=(el,x,y)=>el.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)})`);
const q=x=>Math.round(x*10)/10;
const snapshot=s=>[s.x,s.y,s.vx,s.vy,s.bats[0].x,s.bats[0].y,s.bats[1].x,s.bats[1].y,Math.round(s.serve*1000)].map(q);

// Локальная бита у гостя реагирует на палец сразу. Снимки хоста уточняют
// траекторию шайбы и второй биты. Пакеты от прошлых голов отбрасываются.
function syncGuest(a,s,remote,view,latency){
  const b=s.bats[remote],off=4+remote*2;
  const [x,y,vx,vy]=a;
  if(x<0||x>W||y<0||y>H||Math.abs(vx)>MAX_SHOT+1||Math.abs(vy)>MAX_SHOT+1||a[8]<0||a[8]>3000)return false;
  const px=s.x+view.dx,py=s.y+view.dy;
  s.x=x;s.y=y;s.vx=vx;s.vy=vy;s.serve=a[8]/1000;
  target(b,remote,a[off],a[off+1]);
  // Компенсация части сетевой задержки с ограничением величины прогноза.
  const crossed=x>POST&&x<W-POST&&(y<=TOP||y>=H-TOP);
  const steps=crossed?0:Math.round(clamp(latency/2000,0,.09)/STEP);
  const tmp={...s,bats:s.bats.map(item=>({...item,tx:item.x,ty:item.y}))};
  const other=tmp.bats[remote];
  other.x=other.tx=b.tx;other.y=other.ty=b.ty;
  for(let i=0;i<steps;i++){
    if(stepRink(tmp)>=0)break;
    s.x=tmp.x;s.y=tmp.y;s.vx=tmp.vx;s.vy=tmp.vy;s.serve=tmp.serve;
  }
  const jump=Math.hypot(s.x-px,s.y-py);
  view.dx=jump>85?0:px-s.x;view.dy=jump>85?0:py-s.y;
  view.cut=jump>85;
  return true;
}

export function render({m,ctx,table,aid,hint,send,goal}){
  ctx.hockeyStop?.();
  const key=m.round+'/'+m.seq,me=ctx.side^m.x,other=1-me;
  const old=ctx.hockeyState;
  const state=ctx.hockeyState=old?.key===key?old:{
    key,world:createRink(m),seq:0,rx:0,acked:0,lastTx:old?.lastTx??-Infinity,heard:-Infinity,waitingGoal:false,
    sent:new Map(),goalTime:m.seq?performance.now():-Infinity
  };
  const s=state.world;
  const online=ctx.kind==='net',period=1000/(online?10:30),grace=online?1700:850;
  const color=me?mint:red;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement?.classList.contains('still');
  table.className='table hockey';table.onclick=aid.onclick=null;aid.innerHTML='';
  // Сохраняем кнопку под пальцем при голе, чтобы не терять захват указателя.
  const held=old?.field===table.firstElementChild&&old?.touch;
  if(!old?.field||old.field!==table.firstElementChild)table.innerHTML=`<button type="button" class="ah-field" aria-label="Управляйте нижней битой пальцем или стрелками">
    ${turf}<span class="ah-status" role="status" hidden></span></button>`;
  const field=table.querySelector('.ah-field'),get=name=>field.querySelector('.ah-'+name);
  state.field=field;
  state.touch=held&&!m.finished&&!ctx.stale?held:null;
  const status=get('status'),svg=get('rink'),top=get('top'),bottom=get('bottom'),own=get('own');
  const puck=get('puck'),trail=get('trail'),core=get('core'),hit=get('hit'),flash=get('goal');
  const timer=get('timer'),launch=get('launch'),aim=get('aim');
  for(let side=0;side<2;side++)for(let i=1;i<=5;i++){
    const lamp=get('lamp-'+side+'-'+i);
    lamp.setAttribute('fill',i<=m.score[side]?(side?mint:red):'#213369');
    lamp.setAttribute('stroke',i<=m.score[side]?'#fffeee':'#101c47');
  }
  launch.setAttribute('transform',`rotate(${Math.atan2(s.tilt,-s.drop*175)*180/Math.PI} 180 228)`);
  aim.setAttribute('visibility','hidden');
  field.style.setProperty('--ah-color',color);
  svg.style.transform=me?'rotate(180deg)':'';
  flash.setAttribute('transform',m.last===1?'rotate(180 180 228)':'');
  hit.setAttribute('opacity',0);
  trail.setAttribute('points','');core.setAttribute('points','');
  field.disabled=!!m.finished;
  const view={dx:0,dy:0};
  let active=true,frame=0,lastTime=performance.now(),accumulator=0;
  let blink=0,history=[],lastMessage=null,serving=null,showAim=false;
  const positions=new Map();
  function place(el,x,y){
    const prev=positions.get(el);
    if(prev&&prev.x===x&&prev.y===y)return;
    positions.set(el,{x,y});put(el,x,y);
    if(el===(me?top:bottom)){
      own.setAttribute('cx',x);own.setAttribute('cy',y);
    }
  }
  const valid=()=>active&&!ctx.closed&&key===m.round+'/'+m.seq&&field.isConnected;
  const awake=()=>!document.hidden&&!ctx.stale;
  const ready=now=>awake()&&now-state.heard<grace;
  const inPlay=()=>valid()&&!m.finished&&awake();
  const mine=s.bats[me];
  // После возврата из фона нужен ответ на новый снимок. Задержавшиеся
  // подтверждения предыдущего соединения не должны оживить бросок.
  function pause(){
    state.sent.clear();state.heard=-Infinity;
    if(ctx.host&&state.waitingGoal)Object.assign(s,createRink(m),{bats:s.bats});
    state.waitingGoal=false;
    // После заморозки Safari может вообще не прислать pointerup. Не доигрываем
    // оборванный взмах при возврате на страницу.
    state.touch=null;
    for(const b of s.bats){b.tx=b.x;b.ty=b.y;b.vx=b.vy=0}
    accumulator=0;view.dx=view.dy=0;history=[];
    trail.setAttribute('points','');core.setAttribute('points','');
  }
  function visibility(){
    if(document.hidden)pause();
    lastTime=performance.now();
  }
  if(!awake())pause();
  if(state.touch&&old!==state){
    const b=old.world.bats[me];
    // Если палец остался на поле после гола, не переносим биту на старт.
    mine.x=b.x;
    mine.y=me?Math.min(b.y,H/2-GAP-4):Math.max(b.y,H/2+GAP+4);
    target(mine,me,b.tx,b.ty);
  }
  function coords(e){
    const r=field.getBoundingClientRect();
    const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
    return me?[W-x,H-y]:[x,y];
  }
  function drag(e){
    if(!inPlay()||e.pointerId!==state.touch?.id)return;
    const [x,y]=coords(e);
    target(mine,me,x+state.touch.ox,y+state.touch.oy);
  }
  field.onpointerdown=e=>{
    if(!inPlay()||e.isPrimary===false||e.button!==0||state.touch)return;
    const [x,y]=coords(e);
    const near=Math.hypot(mine.x-x,mine.y-y)<38;
    const offset=e.pointerType==='touch'?(me?18:-18):0;
    state.touch={id:e.pointerId,ox:near?mine.x-x:0,oy:near?mine.y-y:offset};
    field.setPointerCapture?.(e.pointerId);drag(e);
  };
  field.onpointermove=drag;
  const release=e=>{if(state.touch?.id===e.pointerId)state.touch=null};
  field.onpointerup=e=>{drag(e);release(e)};
  field.onlostpointercapture=field.onpointercancel=release;
  field.onkeydown=e=>{
    if(!inPlay())return;
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(delta){e.preventDefault();const step=me?-19:19;target(mine,me,mine.tx+step*delta[0],mine.ty+step*delta[1])}
  };
  ctx.hockeyReceive=packet=>{
    if(!inPlay()||!packet||packet.r!==m.round||packet.n!==m.seq)return;
    const {a,s:serial,ack}=packet;
    if(!Number.isSafeInteger(serial)||serial<=state.rx||!Array.isArray(a)||
       !Number.isSafeInteger(ack)||ack<state.acked||ack>state.seq||
       a.length!==(ctx.host?2:9)||!a.every(Number.isFinite))return;
    const now=performance.now();
    if(Number.isFinite(state.heard)&&!ready(now))pause();
    const fresh=ack>state.acked&&state.sent.has(ack)&&now-state.sent.get(ack)<grace;
    if(!fresh&&!ready(now)){state.rx=serial;return}
    if(ctx.host)target(s.bats[other],other,a[0],a[1]);
    else{
      if(!syncGuest(a,s,other,view,ctx.rtt||0))return;
      state.waitingGoal=s.x>POST&&s.x<W-POST&&(s.y<=TOP||s.y>=H-TOP);
    }
    state.rx=serial;
    // При одностороннем обрыве пакеты могут приходить, но подтверждения перестают расти.
    if(fresh){
      state.acked=ack;
      state.heard=now;
    }
  };
  function draw(now,dt){
    const canPlay=ready(now);
    const scored=now-state.goalTime<840;
    // Порядок чисел всегда совпадает с табло над полем и с итогами.
    const tally=m.score[0]+' : '+m.score[1];
    let message='';
    if(!m.finished){
      if(scored&&!ctx.stale)message=(m.last===me?'Ваш гол!  ':'Гол друга  ')+tally;
      else if(!canPlay)message=ctx.stale||state.acked?'Пауза · ждём связь':'Ждём соперника';
      else if(s.serve>0)message='Подача · '+Math.ceil(s.serve);
    }else message=(m.winner===ctx.side?'Победа!  ':'Итог  ')+tally;
    if(lastMessage!==message){
      lastMessage=message;
      flash.setAttribute('visibility',scored&&!reduce?'visible':'hidden');
      status.setAttribute('data-scored',scored||m.finished?'yes':'no');
      status.hidden=!message;
      status.textContent=message;
    }
    const countdown=s.serve>0&&canPlay&&!m.finished;
    if(countdown!==serving){
      serving=countdown;
      timer.setAttribute('visibility',serving&&!reduce?'visible':'hidden');
      launch.setAttribute('visibility',serving?'visible':'hidden');
    }
    if(serving&&!reduce)timer.setAttribute('stroke-dashoffset',q(276.46*(1-s.serve/(m.seq?1.8:2.4))));
    const f=Math.exp(-dt*36);
    view.dx*=f;view.dy*=f;
    const x=s.x+view.dx,y=s.y+view.dy;
    place(top,s.bats[1].x,s.bats[1].y);
    place(bottom,s.bats[0].x,s.bats[0].y);
    place(puck,x,y);
    const aiming=!!state.touch&&canPlay&&Math.hypot(mine.x-mine.tx,mine.y-mine.ty)>32;
    if(aiming!==showAim){
      showAim=aiming;
      aim.setAttribute('visibility',showAim?'visible':'hidden');
    }
    if(showAim)place(aim,mine.tx,mine.ty);
    if(!reduce){
      if(s.batHit!=null){
        const pad=s.batHit?top:bottom;
        pad.animate?.([{filter:'brightness(1.7)'},{filter:'brightness(1)'}],{duration:165});
        s.batHit=null;
      }
      if(s.hit){blink=now;put(hit,...s.hit);s.hit=null}
      const frac=(now-blink)/160;
      if(blink){
        hit.setAttribute('opacity',frac<1?1-frac:0);
        if(frac<1)hit.firstElementChild.setAttribute('r',15+24*frac);
        else blink=0;
      }
      if(!history.length&&(s.serve||!canPlay||m.finished))return;
      if(view.cut){history=[];view.cut=false}
      if(!s.serve&&canPlay&&!m.finished)history.push([now,x,y]);
      history=history.filter(p=>now-p[0]<82);
      const points=history.map(p=>q(p[1])+','+q(p[2]));
      trail.setAttribute('points',points.join(' '));
      core.setAttribute('points',points.slice(-Math.ceil(points.length*.62)).join(' '));
    }
  }
  function tick(now){
    if(!valid()||m.finished)return;
    const dt=clamp((now-lastTime)/1000,0,.07);
    lastTime=now;
    if(Number.isFinite(state.heard)&&!ready(now))pause();
    // Засчитываем гол, когда гость получил снимок пересечения линии.
    // Если связь пропала раньше, возвращаем шайбу в центр без изменения счёта.
    if(ctx.host&&state.waitingGoal){
      const {serial,scorer,expires}=state.waitingGoal;
      if(now>=expires||!awake())pause();
      else if(state.acked>=serial){goal(scorer);return}
    }
    if(awake()&&now-state.lastTx>=period){
      state.lastTx=now;
      state.sent.set(++state.seq,now);
      state.sent.delete(state.seq-Math.ceil(grace/period)-1);
      send({r:m.round,n:m.seq,s:state.seq,ack:state.rx,a:ctx.host?snapshot(s):[q(mine.tx),q(mine.ty)]});
      if(!valid())return;
    }
    if(ready(now)&&!state.waitingGoal){
      accumulator+=dt;
      while(accumulator>=STEP){
        accumulator-=STEP;
        const scorer=stepRink(s);
        if(scorer>=0){
          state.waitingGoal=ctx.host?{serial:state.seq+1,scorer,expires:state.heard+grace}:true;
          break;
        }
      }
    }
    draw(now,dt);
    frame=requestAnimationFrame(tick);
  }
  ctx.hockeyStop=()=>{
    active=false;
    cancelAnimationFrame(frame);
    document.removeEventListener?.('visibilitychange',visibility);
    ctx.hockeyReceive=null;
  };
  hint.textContent=m.finished?'':'Ваша бита снизу · ведите её пальцем';
  draw(performance.now(),0);
  if(!m.finished){
    document.addEventListener?.('visibilitychange',visibility);
    frame=requestAnimationFrame(tick);
  }
}


