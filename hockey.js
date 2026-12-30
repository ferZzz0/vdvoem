// Состояние раунда меняют только подтверждаемые сообщения о голах.
// Биты и шайбу симулирует ведущий. Гость интерполирует снимки и предсказывает движение.
export const info=['Аэрохоккей','Аркады','3–5 мин','Первым забейте пять голов в ворота соперника.',
  'Играйте одновременно с двух устройств в режиме «Рядом» или «Онлайн». Ваша бита всегда внизу поля. Ведите её пальцем по своей половине, чтобы отбивать золотую шайбу.',
  'Быстрый взмах усиливает удар. Защищайте свои ворота и используйте отскоки от бортов. После гола шайба снова выходит из центра. Для быстрой реакции лучше подключиться по одной сети Wi-Fi.'];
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
const STEP=1/240,MAX_SHOT=1120,MAX_BAT=1240;
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
function target(b,i,x,y){
  b.tx=clamp(x,RAIL+BAT+2,W-RAIL-BAT-2);
  b.ty=i?clamp(y,TOP+BAT+3,H/2-BAT-2):clamp(y,H/2+BAT+2,H-TOP-BAT-3);
}
export function createRink(m){
  const bat=y=>({x:W/2,y,tx:W/2,ty:y,vx:0,vy:0});
  const direction=m.seq?(m.last===0?-1:1):((m.round+m.seed)%2?1:-1);
  return {x:W/2,y:H/2,vx:0,vy:0,bats:[bat(H-ZONE),bat(ZONE)],
    serve:m.seq?1.8:2.4,drop:direction,tilt:((m.seed*41+m.seq*47+m.round*71)%77)-38,
    hit:null};
}
function moveBat(b){
  const dx=b.tx-b.x,dy=b.ty-b.y;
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
    if(rel< -68)s.hit=[s.x,s.y];
  }
}
// В одном шаге суммарное смещение биты и шайбы меньше радиуса шайбы.
export function stepRink(s){
  for(const b of s.bats)moveBat(b);
  if(s.serve>0){
    s.serve=Math.max(0,s.serve-STEP);
    if(!s.serve){s.vx=s.tilt;s.vy=s.drop*175}
    return -1;
  }
  s.x+=s.vx*STEP;s.y+=s.vy*STEP;
  for(const b of s.bats)contact(s,b.x,b.y,BAT,b.vx,b.vy);
  for(const gy of [TOP,H-TOP]){
    contact(s,POST,gy,5);
    contact(s,W-POST,gy,5);
  }
  if(s.x<RAIL+R||s.x>W-RAIL-R){
    s.x=clamp(s.x,RAIL+R,W-RAIL-R);
    s.vx=(s.x<W/2?1:-1)*Math.abs(s.vx)*.95;
  }
  if(s.x<=POST||s.x>=W-POST){
    if(s.y<TOP+R||s.y>H-TOP-R){
      s.y=clamp(s.y,TOP+R,H-TOP-R);
      s.vy=(s.y<H/2?1:-1)*Math.abs(s.vy)*.95;
    }
  }else if(s.y<=TOP||s.y>=H-TOP)return s.y<=TOP?0:1;
  // Если бита зажала шайбу у борта, выводим шайбу вдоль стенки.
  for(const b of s.bats){
    const dx=s.x-b.x,dy=s.y-b.y;
    if(dx*dx+dy*dy>=(BAT+R-1)**2)continue;
    if(s.x===RAIL+R||s.x===W-RAIL-R){
      s.vy=(dy?Math.sign(dy):s.y<H/2?1:-1)*Math.max(300,Math.abs(s.vy));
      s.vx=s.x<W/2?55:-55;
    }else if(s.y===TOP+R||s.y===H-TOP-R){
      s.vx=(dx?Math.sign(dx):s.x<W/2?1:-1)*Math.max(300,Math.abs(s.vx));
      s.vy=s.y<H/2?55:-55;
    }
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
  return circle(0,4,BAT,ink)+circle(0,0,BAT,color,ink,3)
    +circle(0,1,16,'none',ink+'5c',2)
    +circle(0,1,12,ink+'5c')+circle(0,-3,12,color,ink,2.5)
    +'<path d="M-7 -6Q-5 -11 1 -11 M-16 -9Q-11 -18 -3 -18" stroke="#fff9" stroke-width="3"/>';
}
function endZone(c) {
  return `<rect x="14" y="19" width="332" height="209" fill="url(#ah-${c===mint?'mint':'red'})" clip-path="url(#ah-mask)"/>
    <path d="M98 19a82 78 0 0 0 164 0Z" fill="${c}" fill-opacity=".09" stroke="${c}" stroke-opacity=".72" stroke-width="2.5"/>
    <path d="M16 141H344" stroke="${c}" stroke-width="2" opacity=".44"/>
    <rect x="107" y="5" width="146" height="17" rx="8" fill="${ink}"/>
    <rect x="115" y="8" width="130" height="9" rx="4" fill="${c}"/>
    <path d="M123 12H237" stroke="#fff" stroke-width="2" opacity=".66"/>
    <g opacity=".65" stroke="${c}" stroke-width="3.5"><path d="M169 121l11-7 11 7m-22 8 11-7 11 7"/></g>
    ${[57,303].map(x=>circle(x,92,18,'none',c+'65',2)+circle(x,92,4,c+'90')).join('')}
    ${[110,250].map(x=>circle(x,18,5,'#fff',ink,2)).join('')}`;
}
const turf=`<svg class="ah-rink" viewBox="0 0 360 456" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="ah-rail" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#6b8bf5"/><stop offset="1" stop-color="#3745aa"/></linearGradient>
    <linearGradient id="ah-mint" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#00b5bb" stop-opacity=".36"/><stop offset="1" stop-color="#00b5bb" stop-opacity="0"/></linearGradient>
    <linearGradient id="ah-red" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ff635c" stop-opacity=".35"/><stop offset="1" stop-color="#ff635c" stop-opacity="0"/></linearGradient>
    <pattern id="ah-air" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r=".95" fill="#b9ddff" fill-opacity=".28"/></pattern>
    <clipPath id="ah-mask"><rect x="13" y="18" width="334" height="420" rx="13"/></clipPath>
  </defs>
  <rect x="2" y="2" width="356" height="452" rx="25" fill="url(#ah-rail)" stroke="${ink}" stroke-width="4"/>
  <rect x="13" y="18" width="334" height="420" rx="13" fill="#1c2a61" stroke="${ink}" stroke-width="4"/>
  ${endZone(mint)}<g transform="rotate(180 180 228)">${endZone(red)}</g>
  <rect x="13" y="18" width="334" height="420" rx="13" fill="url(#ah-air)"/>
  <path d="M16 228H344" stroke="#adbafd" stroke-width="2.5" opacity=".7"/>
  ${circle(180,228,49,'#354583','#9eaff6',2.5)+circle(180,228,40,'none','#8092e1',1.5)}
  <path d="M8 126V62M8 149V138M352 330V394M352 307V318" stroke="#95acff" stroke-width="3.5"/>
  <path d="M163 235l17-23 17 23M163 244l17-23 17 23" stroke="#7186d4" stroke-width="4" opacity=".45"/>
  <circle class="ah-own" r="29" stroke="#fff" stroke-dasharray="6 6" stroke-width="2" opacity=".8"/>
  <g class="ah-top">${skater(mint)}</g><g class="ah-bottom">${skater(red)}</g>
  <polyline class="ah-trail" stroke="#ffe75c" stroke-opacity=".33" stroke-width="11"/>
  <g class="ah-puck">
    <circle r="14" stroke="#ffe984" stroke-opacity=".6" stroke-width="2"/>
    ${circle(0,3,R+1,ink)+circle(0,0,R,gold,ink,2.5)+circle(0,0,7,'none','#d89122',1.8)}
    <path d="M-7 -6Q-4 -9 1 -9" stroke="#fff" stroke-width="2.7"/>
  </g>
  <g class="ah-hit" opacity="0">${circle(0,0,20,'none','#fff',3)}</g>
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
  const steps=Math.round(clamp(latency/2000,0,.09)/STEP);
  const local=s.bats[1-remote];
  const tmp={...s,bats:s.bats.map(item=>({...item,tx:item.x,ty:item.y}))};
  const other=tmp.bats[remote];
  other.x=other.tx=b.tx;other.y=other.ty=b.ty;
  tmp.bats[1-remote].x=local.x;tmp.bats[1-remote].y=local.y;
  for(let i=0;i<steps;i++){
    if(stepRink(tmp)>=0)break;
    s.x=tmp.x;s.y=tmp.y;s.vx=tmp.vx;s.vy=tmp.vy;s.serve=tmp.serve;
  }
  const jump=Math.hypot(s.x-px,s.y-py);
  view.dx=jump>85?0:px-s.x;view.dy=jump>85?0:py-s.y;
  return true;
}

export function render({m,ctx,table,aid,hint,send,goal}){
  ctx.hockeyStop?.();
  const key=m.round+'/'+m.seq,me=ctx.side^m.x,other=1-me;
  const old=ctx.hockeyState;
  const state=ctx.hockeyState=old?.key===key?old:{
    key,world:createRink(m),seq:0,rx:0,acked:0,lastTx:old?.lastTx??-Infinity,heard:-Infinity,waitingGoal:false
  };
  const s=state.world;
  const online=ctx.kind==='net',period=1000/(online?10:30),grace=online?1700:850;
  const color=me?mint:red;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  table.className='table hockey';table.onclick=aid.onclick=null;aid.innerHTML='';
  table.innerHTML=`<button type="button" class="ah-field" aria-label="Управляйте нижней битой пальцем или стрелками">
    ${turf}<span class="ah-status" role="status" hidden></span></button>`;
  const field=table.querySelector('.ah-field'),get=name=>field.querySelector('.ah-'+name);
  const status=get('status'),svg=get('rink'),top=get('top'),bottom=get('bottom'),own=get('own');
  const puck=get('puck'),trail=get('trail'),hit=get('hit');
  field.style.setProperty('--ah-color',color);
  if(me)svg.style.transform='rotate(180deg)';
  field.disabled=!!m.finished;
  const view={dx:0,dy:0};
  let active=true,frame=0,lastTime=performance.now(),accumulator=0;
  let pointer=null,ox=0,oy=0,blink=0,history=[];
  const valid=()=>active&&!ctx.closed&&key===m.round+'/'+m.seq&&field.isConnected;
  const ready=now=>!ctx.stale&&now-state.heard<grace;
  const inPlay=()=>valid()&&!m.finished&&!ctx.stale;
  const mine=s.bats[me];
  function coords(e){
    const r=field.getBoundingClientRect();
    const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
    return me?[W-x,H-y]:[x,y];
  }
  function drag(e){
    if(!inPlay()||e.pointerId!==pointer)return;
    const [x,y]=coords(e);
    target(mine,me,x+ox,y+oy);
  }
  field.onpointerdown=e=>{
    if(!inPlay()||e.isPrimary===false||e.button!==0||pointer!==null)return;
    pointer=e.pointerId;
    const [x,y]=coords(e);
    const near=Math.hypot(mine.x-x,mine.y-y)<38;
    ox=near?mine.x-x:0;oy=near?mine.y-y:0;
    field.setPointerCapture?.(pointer);drag(e);
  };
  field.onpointermove=drag;
  field.onpointerup=e=>{drag(e);if(pointer===e.pointerId)pointer=null};
  field.onlostpointercapture=field.onpointercancel=e=>{if(pointer===e.pointerId)pointer=null};
  field.onkeydown=e=>{
    if(!inPlay())return;
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(delta){e.preventDefault();const step=me?-19:19;target(mine,me,mine.tx+step*delta[0],mine.ty+step*delta[1])}
  };
  ctx.hockeyReceive=packet=>{
    if(!valid()||m.finished||!packet||packet.r!==m.round||packet.n!==m.seq)return;
    const {a,s:serial,ack}=packet;
    if(!Number.isSafeInteger(serial)||serial<=state.rx||!Array.isArray(a)||
       !Number.isSafeInteger(ack)||ack<0||ack>state.seq||
       a.length!==(ctx.host?2:9)||!a.every(Number.isFinite))return;
    if(ctx.host)target(s.bats[other],other,a[0],a[1]);
    else{
      if(!syncGuest(a,s,other,view,ctx.rtt||0))return;
      state.waitingGoal=false;
    }
    state.rx=serial;
    // При одностороннем обрыве пакеты могут приходить, но подтверждения перестают расти.
    if(ack>state.acked){
      state.acked=ack;
      state.heard=performance.now();
    }
  };
  function draw(now,dt){
    const canPlay=ready(now);
    let message='';
    if(!m.finished){
      if(!canPlay)message=ctx.stale||state.rx?'Пауза · ждём связь':'Ждём соперника';
      else if(s.serve>1.15&&m.seq)message=m.last===me?'Ваш гол!':'Гол соперника';
      else if(s.serve>0)message='Подача · '+Math.ceil(s.serve);
    }else message=m.winner===ctx.side?'Победа!':'Игра окончена';
    status.hidden=!message;
    if(status.textContent!==message)status.textContent=message;
    const f=Math.exp(-dt*36);
    view.dx*=f;view.dy*=f;
    const x=s.x+view.dx,y=s.y+view.dy;
    put(top,s.bats[1].x,s.bats[1].y);
    put(bottom,s.bats[0].x,s.bats[0].y);
    own.setAttribute('cx',mine.x);own.setAttribute('cy',mine.y);
    put(puck,x,y);
    if(!reduce){
      if(s.hit){blink=now;put(hit,...s.hit);s.hit=null}
      const frac=(now-blink)/160;
      hit.setAttribute('opacity',blink&&frac<1?1-frac:0);
      if(blink&&frac<1)hit.firstElementChild.setAttribute('r',15+24*frac);
      if(!s.serve&&canPlay&&!m.finished)history.push([now,x,y]);
      history=history.filter(p=>now-p[0]<65);
      trail.setAttribute('points',history.map(p=>q(p[1])+','+q(p[2])).join(' '));
    }
  }
  function tick(now){
    if(!valid()||m.finished)return;
    const dt=clamp((now-lastTime)/1000,0,.07);
    lastTime=now;
    if(!document.hidden&&!ctx.stale&&now-state.lastTx>=period){
      state.lastTx=now;
      send({r:m.round,n:m.seq,s:++state.seq,ack:state.rx,a:ctx.host?snapshot(s):[q(mine.tx),q(mine.ty)]});
      if(!valid())return;
    }
    if(!document.hidden&&ready(now)&&!state.waitingGoal){
      accumulator+=dt;
      while(accumulator>=STEP){
        accumulator-=STEP;
        const scorer=stepRink(s);
        if(scorer>=0){
          state.waitingGoal=true;
          if(ctx.host){goal(scorer);return}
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
    ctx.hockeyReceive=null;
  };
  hint.textContent=m.finished?'':'Ведите нижнюю биту пальцем';
  draw(performance.now(),0);
  if(!m.finished)frame=requestAnimationFrame(tick);
}


