// Состояние раунда меняют только подтверждаемые сообщения о голах.
// Биты и шайбу симулирует ведущий. Гость интерполирует снимки и предсказывает движение.
export const info=['Аэрохоккей','Аркады','3–5 мин','Первым забейте пять голов в ворота соперника.',
  'Играйте одновременно с двух устройств в режиме «Рядом» или «Онлайн». Ваша бита всегда внизу. Ведите её пальцем или коснитесь свободного места на своей половине. Бита встанет чуть выше пальца. Быстрый взмах усиливает удар.',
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
// Для подсветки запоминаем точку контакта и направление от поверхности.
// Эти данные живут только до следующего кадра, в сеть они не попадают.
function impact(s,nx,ny,speed,side=-1){
  if(speed>68)s.hit={x:s.x,y:s.y,nx,ny,side,power:clamp(speed/MAX_SHOT,0,1)};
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
    impact(s,nx,ny,-rel,r===BAT?(cy>H/2?0:1):-1);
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
  if(s.bats.length>1&&(s.x-s.bats[0].x)**2+(s.y-s.bats[0].y)**2<GAP**2)splitBats(s);
  for(const gy of [TOP,H-TOP]){
    contact(s,POST,gy,5);
    contact(s,W-POST,gy,5);
  }
  if(s.x<RAIL+R||s.x>W-RAIL-R){
    s.x=clamp(s.x,RAIL+R,W-RAIL-R);
    impact(s,s.x<W/2?1:-1,0,Math.abs(s.vx));
    s.vx=(s.x<W/2?1:-1)*Math.abs(s.vx)*.95;
    // У горизонтального броска строго по центру нет доступной траектории для отбивания.
    if(Math.abs(s.vy)<19&&Math.abs(s.y-H/2)<GAP)s.vy=(Math.sign(s.vy)||s.drop)*31;
  }
  if(s.x<=POST||s.x>=W-POST){
    if(s.y<TOP+R||s.y>H-TOP-R){
      s.y=clamp(s.y,TOP+R,H-TOP-R);
      impact(s,0,s.y<H/2?1:-1,Math.abs(s.vy));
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
  // На тренировке до первого касания шайба лежит неподвижно.
  if(!speed){if(s.bats.length>1)s.vy=s.drop*150}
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
  return circle(0,5,BAT+1,'#080e33ab')+circle(0,3,BAT,color,ink,3)
    +circle(0,0,BAT,top,ink,2.8)+circle(0,0,17,'none',ink+'54',2)
    +circle(0,1,13.2,ink+'8c')+circle(0,-3.3,12.5,top,ink,2.4)
    +'<path d="M-7 -7Q-5 -12 1 -12 M-17 -9Q-11 -18 -3 -19" stroke="#fffd" stroke-width="3"/>'
    +'<path d="M17 7Q14 15 5 18" stroke="#fff7" stroke-width="1.8"/>'
    +`<circle class="ah-strike-${color===mint?1:0}" r="23" stroke="#ffffdb" stroke-width="3.5" opacity="0"/>`;
}
function endZone(c) {
  const team=c===mint?1:0;
  return `<rect x="14" y="19" width="332" height="209" fill="url(#ah-${c===mint?'mint':'red'})" clip-path="url(#ah-mask)"/>
    <path d="M15 160V35Q15 20 30 20H99M261 20H330Q345 20 345 35V160" stroke="${c}" stroke-opacity=".2" stroke-width="6"/>
    <path d="M15 148V35Q15 20 30 20H99M261 20H330Q345 20 345 35V148" stroke="${c}" stroke-opacity=".76" stroke-width="2"/>
    <path d="M25 52V36Q25 30 31 30H83M277 30H329Q335 30 335 36V52" stroke="${c}" stroke-opacity=".6" stroke-width="2.5"/>
    <path d="M8 49v59m0 9v9m0 9v3 M352 49v59m0 9v9m0 9v3" stroke="#101c47" stroke-width="7"/>
    <path d="M8 49v59m0 9v9m0 9v3 M352 49v59m0 9v9m0 9v3" stroke="${c}" stroke-width="3"/>
    <path d="M8 53v25M352 53v25" stroke="#fff" stroke-opacity=".62" stroke-width="1.4"/>
    <path d="M271 13l5-6m6 6 5-6m6 6 5-6m6 6 5-6m6 6 5-6" stroke="${c}" stroke-width="3.5"/>
    ${[1,2,3,4,5].map(i=>`<circle class="ah-lamp-${team}-${i}" cx="${106-14*i}" cy="10" r="4.3" stroke="#101c47" stroke-width="1.7" fill="#213369"/>`).join('')}
    <path d="M98 19a82 78 0 0 0 164 0Z" fill="${c}" fill-opacity=".11" stroke="${c}" stroke-opacity=".76" stroke-width="2.5"/>
    <path d="M109 20Q125 67 180 67T251 20Z" fill="url(#ah-net)" stroke="${c}" stroke-width="1.5" opacity=".55"/>
    <path d="M113 20H247" stroke="${c}" stroke-width="7" opacity=".38"/>
    <path d="M90 19a90 86 0 0 0 180 0" fill="none" stroke="${c}" stroke-opacity=".51" stroke-width="1.6" stroke-dasharray="3 7"/>
    <path d="M16 141H344" stroke="${c}" stroke-width="2" opacity=".44"/>
    <rect x="106" y="4" width="148" height="19" rx="8" fill="${ink}"/>
    <rect x="113" y="7" width="134" height="12" rx="5" fill="${c}"/>
    <path d="M119 12H241" stroke="#fff" stroke-width="3" opacity=".83"/>
    <path d="M117 16H243" stroke="${ink}" stroke-opacity=".3" stroke-width="2"/>
    <path d="M27 187l11-8 11 8m-22 8 11-8 11 8M311 187l11-8 11 8m-22 8 11-8 11 8" stroke="${c}" opacity=".49" stroke-width="3.2"/>
    ${[57,303].map(x=>circle(x,92,18,'none',c+'65',2)+circle(x,92,4,c+'90')+
      `<path d="M${x-23} 92h9m28 0h9M${x} 69v9m0 28v9" stroke="${c}" stroke-opacity=".6" stroke-width="2"/>`).join('')}
    ${[110,250].map(x=>circle(x,18,5,'#fff',ink,2)).join('')}`;
}
const turf=`<svg class="ah-rink" viewBox="0 0 360 456" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="ah-jade" cx=".28" cy=".2" r=".82"><stop stop-color="#9dffe0"/><stop offset=".58" stop-color="${mint}"/><stop offset="1" stop-color="#21bba5"/></radialGradient>
    <radialGradient id="ah-peach" cx=".28" cy=".2" r=".82"><stop stop-color="#ffc294"/><stop offset=".58" stop-color="${red}"/><stop offset="1" stop-color="#ed4c49"/></radialGradient>
    <radialGradient id="ah-halo"><stop stop-color="#fff68a"/><stop offset=".5" stop-color="#ffcb36" stop-opacity=".51"/><stop offset="1" stop-color="#ffdc58" stop-opacity="0"/></radialGradient>
    <linearGradient id="ah-rail" x1="0" x2=".28" y1="0" y2="1"><stop stop-color="#b5d6ff"/><stop offset=".14" stop-color="#5677da"/><stop offset=".47" stop-color="#253777"/><stop offset=".72" stop-color="#5a7fda"/><stop offset="1" stop-color="#384993"/></linearGradient>
    <radialGradient id="ah-depth"><stop stop-color="#3857a8" stop-opacity=".38"/><stop offset=".74" stop-color="#283d80" stop-opacity=".03"/><stop offset="1" stop-color="#051130" stop-opacity=".48"/></radialGradient>
    <radialGradient id="ah-center"><stop stop-color="#20315e"/><stop offset=".74" stop-color="#263d79"/><stop offset="1" stop-color="#16265b"/></radialGradient>
    <radialGradient id="ah-flare"><stop stop-color="#ffffef"/><stop offset=".18" stop-color="#ffec74"/><stop offset=".55" stop-color="#ffcb39" stop-opacity=".44"/><stop offset="1" stop-color="#ffb332" stop-opacity="0"/></radialGradient>
    <linearGradient id="ah-sweep" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffeda4"/><stop offset="1" stop-color="#fff3ac" stop-opacity="0"/></linearGradient>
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
  <rect x="13" y="18" width="334" height="420" rx="13" fill="url(#ah-depth)"/>
  ${endZone(mint)}<g transform="rotate(180 180 228)">${endZone(red)}</g>
  <rect x="13" y="18" width="334" height="420" rx="13" fill="url(#ah-air)"/>
  <path d="M16 228H344" stroke="#adbafd" stroke-width="2.5" opacity=".7"/>
  <path d="M67 221h34m-34 14h34m158-14h34m-34 14h34" stroke="#99b5ff" stroke-width="2" opacity=".53"/>
  ${circle(180,228,49,'url(#ah-center)','#b9ceff',2.5)+circle(180,228,40,'none','#8faaff',1.5)}
  <path d="M129 228a51 51 0 0 1 102 0" stroke="${mint}" stroke-width="2.5" opacity=".8" stroke-dasharray="2 8"/>
  <path d="M129 228a51 51 0 0 0 102 0" stroke="${red}" stroke-width="2.5" opacity=".8" stroke-dasharray="2 8"/>
  <path d="M188 201l-29 32h17l-5 22 30-34h-17Z" fill="#718ceb" opacity=".35"/>
  <path d="M8 178v100M352 178v100" stroke="#273985" stroke-width="4"/>
  <path d="M8 188v80M352 188v80" stroke="#bce6ff" stroke-width="2.5" stroke-dasharray="8 5"/>
  <circle class="ah-timer" cx="180" cy="228" r="44" transform="rotate(-90 180 228)" stroke="#ffdf70" stroke-width="4" stroke-dasharray="276.46" visibility="hidden"/>
  <g class="ah-launch" visibility="hidden">
    <path d="M168 199l12-8 12 8m-22 7 10-7 10 7" stroke="#ffe990" stroke-width="3.5"/>
  </g>
  <circle class="ah-own" r="29" stroke="#fff" stroke-dasharray="6 6" stroke-width="2" opacity=".8"/>
  <g class="ah-grip" visibility="hidden">
    <path d="M-33 -5A34 34 0 0 1 -5 -33 M5 -33A34 34 0 0 1 33 -5M-31 13L-27 21M31 13L27 21" stroke="#fff" stroke-width="3"/>
    <path d="M-5 -37L0 -42L5 -37" stroke="#fff4af" stroke-width="3"/>
  </g>
  <g class="ah-aim" visibility="hidden">
    <circle r="18" stroke="#fff" stroke-width="2.5" opacity=".82" stroke-dasharray="16 12.27"/>
    <circle r="5" fill="#fff" opacity=".7"/>
  </g>
  <g class="ah-top">${skater(mint)}</g><g class="ah-bottom">${skater(red)}</g>
  <path class="ah-tail" fill="#ffb02c" opacity=".4"/>
  <polyline class="ah-trail" stroke="#ffe25c" stroke-opacity=".85" stroke-width="5.6"/>
  <polyline class="ah-core" stroke="#fffadf" stroke-opacity=".93" stroke-width="2.8"/>
  <g class="ah-puck">
    ${circle(0,0,28,'url(#ah-halo)')}
    <circle r="14.6" stroke="#fff7a6" stroke-opacity=".86" stroke-width="1.6"/>
    ${circle(0,2,R+1,ink)+circle(0,0,R,'url(#ah-disc)',ink,2.4)+circle(0,0,7.8,'none','#cc7817',1.55)}
    <path d="M-8 -5Q-4 -10 1 -9" stroke="#fff" stroke-width="2.6"/>
    <path d="M3-6l-7 7h3l-1 5 6-7H1Z" fill="#8f4a0f"/>
  </g>
  <g class="ah-hit" opacity="0">
    <circle r="10" stroke="currentColor" stroke-width="2" opacity=".7"/>
    <path d="M-1 -22Q2 -3 13 -2L21 0Q2 3 0 23Q-1 4-9 0Q-1 -3-1-22" fill="#ffffdd"/>
    <path d="M0-26V26" stroke="#fff4b7" stroke-width="2" opacity=".6"/>
    <g class="ah-sparks">
      <path d="M8-7L34-27 14-7 29-8 11-2 M9 5L37 19 18 13 21 21Z" fill="currentColor"/>
      <path d="M5-14L9-25 M4 11L9 29 M16-2L25-3" stroke="#fff" stroke-width="3"/>
      <path d="M18 22l6 10m-3-53 4-9M39 10l5 1" stroke="#ffed88" stroke-width="2.7"/>
    </g>
  </g>
  <g class="ah-goal" visibility="hidden">
    <g class="ah-flash">
      <ellipse cx="180" cy="14" rx="162" ry="92" fill="url(#ah-flare)"/>
      <path d="M114 14H246L283 90H77Z" fill="url(#ah-sweep)" opacity=".65"/>
      <path d="M110 13h140" stroke="white" stroke-width="8"/>
    </g>
    <path class="ah-wave" d="M106 18Q180 131 254 18" stroke="#fff4a8" stroke-width="3.5"/>
    <g class="ah-origin">
      <g class="ah-burst">
        <path d="M-72 34l-22 11m40 6-13 12m32-14-10 26m34-15-2 12m29-18 5 21m10-26 13 16m8-25 20 11m8-23 27 7" stroke="#ffe062" stroke-width="4"/>
        <path d="M-60 12l-23 4m37 16-9 5m27 6-5 10m40-7 2 9m40-26 13 8m2-18 15 3" stroke="white" stroke-width="3"/>
        ${[[-87,23],[-36,70],[36,54],[90,30]].map(([x,y])=>`<path transform="translate(${x} ${y})" d="M0-10Q2-2 8 0Q2 2 0 10Q-2 2-8 0Q-2-2 0-10" fill="#fff7b2"/>`).join('')}
      </g>
    </g>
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
  const tmp={...s,hit:null,bats:s.bats.map(item=>({...item,tx:item.x,ty:item.y}))};
  const other=tmp.bats[remote];
  other.x=other.tx=b.tx;other.y=other.ty=b.ty;
  for(let i=0;i<steps;i++){
    if(stepRink(tmp)>=0)break;
    s.x=tmp.x;s.y=tmp.y;s.vx=tmp.vx;s.vy=tmp.vy;s.serve=tmp.serve;
    // Быстрый рикошет иногда целиком помещается между двумя снимками.
    // Гость должен увидеть удар и в таком случае.
    if(tmp.hit)s.hit=tmp.hit;
  }
  const jump=Math.hypot(s.x-px,s.y-py);
  // Между снимком гола и подтверждением на близкой связи может быть всего
  // один кадр. За этот кадр шайба должна дойти до линии на обоих экранах.
  view.dx=jump>85||crossed?0:px-s.x;view.dy=jump>85||crossed?0:py-s.y;
  view.cut=jump>85;
  return true;
}

export function render({m,ctx,table,aid,hint,send,goal}){
  ctx.hockeyStop?.();
  const key=m.round+'/'+m.seq,me=ctx.side^m.x,other=1-me;
  const old=ctx.hockeyState;
  const state=ctx.hockeyState=old?.key===key?old:{
    key,world:createRink(m),seq:0,rx:0,acked:0,lastTx:old?.lastTx??-Infinity,heard:-Infinity,waitingGoal:false,
    sent:new Map(),goalTime:m.seq?performance.now():-Infinity,
    goalX:old?.waitingGoal?clamp(old.world.x,POST,W-POST):W/2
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
  const grip=get('grip'),sparks=get('sparks'),tail=get('tail');
  for(let side=0;side<2;side++)for(let i=1;i<=5;i++){
    const lamp=get('lamp-'+side+'-'+i);
    lamp.setAttribute('fill',i<=m.score[side]?(side?mint:red):'#213369');
    lamp.setAttribute('stroke',i<=m.score[side]?'#fffeee':'#101c47');
    if(!reduce&&state!==old&&side===m.last&&i===m.score[side]){
      lamp.animate?.([{strokeWidth:'6px',stroke:'#fff8af'},{strokeWidth:'1.7px',stroke:'#fffeee'}],{duration:570});
    }
  }
  launch.setAttribute('transform',`rotate(${Math.atan2(s.tilt,-s.drop*175)*180/Math.PI} 180 228)`);
  aim.setAttribute('visibility','hidden');
  field.style.setProperty('--ah-color',color);
  svg.style.transform=me?'rotate(180deg)':'';
  flash.setAttribute('transform',m.last===1?'rotate(180 180 228)':'');
  put(get('origin'),m.last===1?W-state.goalX:state.goalX,16);
  hit.setAttribute('opacity',0);
  field.disabled=!!m.finished;
  const view={dx:0,dy:0};
  let active=true,frame=0,lastTime=performance.now(),accumulator=0;
  let blink=0,impactTime=0,power=0,lastImpact=null;
  let history=[],lastMessage=null,serving=null,showAim=false,holding=null;
  const normalHint=m.finished?'':m.score[0]===4&&m.score[1]===4?'Следующий гол решит матч':
    m.score[me]===4?'До победы остался один гол':m.score[other]===4?'Другу остался один гол до победы':
    'Ваша бита снизу · ведите её пальцем';
  function clearTail(){
    history.length=0;view.cut=false;
    trail.setAttribute('points','');core.setAttribute('points','');tail.setAttribute('d','');
  }
  clearTail();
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
    // В фоне Safari может не прислать pointerup. На видимой странице
    // краткий сбой связи не должен отрывать удерживаемую биту от пальца.
    if(!awake()||!state.touch||!field.hasPointerCapture?.(state.touch.id))state.touch=null;
    for(const b of s.bats){b.tx=b.x;b.ty=b.y;b.vx=b.vy=0}
    accumulator=0;view.dx=view.dy=0;
    s.hit=null;blink=0;lastImpact=null;
    hit.setAttribute('opacity',0);
    clearTail();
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
  function coords(e,r=field.getBoundingClientRect()){
    const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
    return me?[W-x,H-y]:[x,y];
  }
  function drag(e){
    if(!inPlay()||e.pointerId!==state.touch?.id)return;
    const [x,y]=coords(e,state.touch.rect);
    target(mine,me,x+state.touch.ox,y+state.touch.oy);
  }
  field.onpointerdown=e=>{
    if(!inPlay()||e.isPrimary===false||e.button!==0||state.touch)return;
    const rect=field.getBoundingClientRect();
    const [x,y]=coords(e,rect);
    // Не бросаем биту к центру от случайного касания чужой половины.
    if((me?H-y:y)<H/2)return;
    const near=Math.hypot(mine.x-x,mine.y-y)<38;
    const offset=e.pointerType==='touch'?(me?1:-1)*clamp(26*W/rect.width,23,35):0;
    state.touch={id:e.pointerId,ox:near?mine.x-x:0,oy:near?mine.y-y:offset,rect};
    field.setPointerCapture?.(e.pointerId);drag(e);
  };
  field.onpointermove=drag;
  const release=e=>{if(state.touch?.id===e.pointerId)state.touch=null};
  field.onpointerup=e=>{drag(e);release(e)};
  field.onlostpointercapture=field.onpointercancel=release;
  function resize(){if(state.touch)state.touch.rect=field.getBoundingClientRect()}
  if(state.touch)resize();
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
  function drawImpact(now,h){
    // Один и тот же удар может прийти и из прогноза, и из обычного кадра.
    if(lastImpact&&now-blink<90&&Math.hypot(lastImpact.x-h.x,lastImpact.y-h.y)<25)return;
    lastImpact=h;blink=now;power=h.power;impactTime=165+power*90;
    const angle=Math.atan2(h.ny,h.nx)*180/Math.PI;
    hit.setAttribute('transform',`translate(${q(h.x-R*h.nx)} ${q(h.y-R*h.ny)}) rotate(${q(angle)})`);
    hit.setAttribute('color',h.side===1?mint:h.side===0?red:'#ffe476');
    if(h.side>=0){
      get('strike-'+h.side).animate?.([
        {opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.48)'}
      ],{duration:235,easing:'ease-out'});
    }
  }
  function drawTail(now,x,y,moving,h){
    if(view.cut)clearTail();
    if(!moving&&!history.length)return;
    if(moving){
      // Добавляем точку касания между кадрами, чтобы след не срезал угол.
      if(h&&history.length)history.push([now-1,h.x,h.y]);
      history.push([now,x,y]);
    }
    const span=clamp(100000/(Math.hypot(s.vx,s.vy)+135),75,145);
    while(history.length&&(history.length>16||now-history[0][0]>span))history.shift();
    const n=history.length;
    let left='',right='',mid='',hot='';
    for(let i=0;i<n;i++){
      const [,px,py]=history[i],a=history[Math.max(i-1,0)],b=history[Math.min(i+1,n-1)];
      const dx=b[1]-a[1],dy=b[2]-a[2],f=i/Math.max(1,n-1);
      const w=f*10/Math.max(1,Math.hypot(dx,dy));
      left+=(i?'L':'M')+q(px-w*dy)+' '+q(py+w*dx);
      right='L'+q(px+w*dy)+' '+q(py-w*dx)+right;
      const pair=q(px)+','+q(py)+' ';
      if(f>=.18)mid+=pair;
      if(f>=.48)hot+=pair;
    }
    tail.setAttribute('d',n>1?left+right+'Z':'');
    trail.setAttribute('points',mid);core.setAttribute('points',hot);
  }
  function draw(now,dt){
    const canPlay=ready(now);
    const scored=!ctx.stale&&now-state.goalTime<840;
    const paused=!m.finished&&!canPlay&&(ctx.stale||state.acked>0);
    // Порядок чисел всегда совпадает с табло над полем и с итогами.
    const tally=m.score[0]+' : '+m.score[1];
    let message='';
    if(!m.finished){
      if(scored)message=(m.last===me?'Ваш гол!  ':'Гол друга  ')+tally;
      else if(!canPlay)message=paused?'Пауза':'Ждём соперника';
      else if(s.serve>0)message='Подача · '+Math.ceil(s.serve);
    }else message=(m.winner===ctx.side?'Победа!  ':'Итог  ')+tally;
    if(lastMessage!==message){
      lastMessage=message;
      flash.setAttribute('visibility',scored&&!reduce?'visible':'hidden');
      status.setAttribute('data-scored',scored||m.finished?'yes':'no');
      field.setAttribute('data-scored',scored||m.finished?'yes':'no');
      field.setAttribute('data-paused',paused?'yes':'no');
      field.style.setProperty('--ah-scorer',m.last===1?mint:red);
      hint.textContent=paused?'Игра продолжится, когда вернётся связь':normalHint;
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
    const grabbed=!!state.touch&&canPlay;
    if(grabbed!==holding){
      holding=grabbed;
      grip.setAttribute('visibility',holding?'visible':'hidden');
    }
    if(holding)grip.setAttribute('transform',`translate(${q(mine.x)} ${q(mine.y)}) rotate(${me?180:0})`);
    const aiming=!!state.touch&&canPlay&&Math.hypot(mine.x-mine.tx,mine.y-mine.ty)>32;
    if(aiming!==showAim){
      showAim=aiming;
      aim.setAttribute('visibility',showAim?'visible':'hidden');
    }
    if(showAim)place(aim,mine.tx,mine.ty);
    const h=s.hit;s.hit=null;
    if(!reduce){
      if(h&&canPlay)drawImpact(now,h);
      if(blink){
        const frac=(now-blink)/impactTime;
        hit.setAttribute('opacity',frac<1?1-frac*frac:0);
        if(frac<1){
          hit.firstElementChild.setAttribute('r',q(5+(18+power*12)*frac));
          sparks.setAttribute('transform',`translate(${q(8*frac)} 0) scale(${q(.46+power*.4+frac*.52)})`);
        }
        else blink=0;
      }
      drawTail(now,x,y,!s.serve&&canPlay&&!m.finished&&!state.waitingGoal,h);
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
    globalThis.removeEventListener?.('resize',resize);
    ctx.hockeyReceive=null;
  };
  draw(performance.now(),0);
  if(!m.finished){
    document.addEventListener?.('visibilitychange',visibility);
    globalThis.addEventListener?.('resize',resize);
    frame=requestAnimationFrame(tick);
  }
}

// Поле свободных ударов не создаёт матч и не использует каналы связи.
const schools=new WeakMap();
export function rinkSchool(table,hint){
  schools.get(table)?.();
  const previousClass=table.className,previousHint=hint.textContent;
  const field=document.createElement('button');
  field.type='button';
  field.className='ah-field';
  field.setAttribute('aria-label','Бейте шайбу в верхние ворота. Ведите биту пальцем, мышью или стрелками.');
  field.innerHTML=turf+'<span class="ah-status" role="status" hidden></span>';
  const get=name=>field.querySelector('.ah-'+name);
  // Здесь пустые ворота. Огоньки счёта заменены симметричной разметкой борта.
  get('top').remove();
  get('timer').remove();
  for(const el of field.querySelectorAll('[class^="ah-lamp-"]'))el.remove();
  get('own').insertAdjacentHTML('beforebegin',`
    <g class="ah-school-goal">
      <path d="M89 13l-5-6m-6 6-5-6m-6 6-5-6m-6 6-5-6m-6 6-5-6" stroke="${mint}" stroke-width="3.5"/>
      <path d="M271 443l5 6m6-6 5 6m6-6 5 6m6-6 5 6m6-6 5 6" stroke="${red}" stroke-width="3.5"/>
      <path d="M120 12h120" stroke="#fff9b9" stroke-width="4"/>
      <path d="M166 38l14-9 14 9m-24 8 10-6 10 6" stroke="#fff8ad" stroke-width="3.8"/>
    </g>`);
  const status=get('status'),flash=get('goal'),puck=get('puck'),own=get('own'),bat=get('bottom');
  const aim=get('aim'),grip=get('grip'),guide=get('launch'),impact=get('hit');
  const trail=get('trail'),core=get('core'),tail=get('tail');
  field.style.setProperty('--ah-color',red);
  field.style.setProperty('--ah-scorer',gold);
  table.className='table hockey ah-school';
  table.replaceChildren(field);

  // Тот же шаг и те же столкновения, что и в матче. Вместо подачи —
  // неподвижная шайба, по которой можно ударить в любой момент.
  const s=createRink({seq:0,seed:1,round:0});
  s.bats.length=1;
  const b=s.bats[0];
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const calm=()=>media.matches||document.documentElement.classList.contains('still');
  const history=[];
  let stopped=false,frame=0,last=0,acc=0,hand=null;
  let returnAt=0,away=null,bank=false,waiting=true;
  const show=(node,on)=>node.setAttribute('visibility',on?'visible':'hidden');
  function clearTail(){
    history.length=0;
    trail.setAttribute('points','');core.setAttribute('points','');tail.setAttribute('d','');
  }
  function placePuck(){
    if(returnAt&&bank&&!status.hidden)hint.textContent='Сместите биту, чтобы изменить угол';
    returnAt=0;away=null;waiting=true;bank=false;acc=0;
    // Не помещаем шайбу на биту, если игрок удерживает её у средней линии.
    const mid=W/2,y=H/2+68;
    s.x=b.y<y+GAP+16&&Math.abs(b.x-mid)<64?mid+(b.x<mid?74:-74):mid;
    if(!hand)target(b,0,mid,H-ZONE);
    s.y=y;s.vx=0;s.vy=0;s.serve=0;s.hit=null;
    show(flash,false);
    status.hidden=true;status.textContent='';
    field.dataset.scored='no';
    clearTail();
    put(guide,s.x-mid,y-157);
    put(puck,s.x,y);
  }
  function finish(now,scored){
    returnAt=now+(scored?860:300);
    if(!hand)target(b,0,W/2,H-ZONE);
    if(scored){
      put(get('origin'),s.x,16);
      show(flash,!calm());
      field.dataset.scored=status.dataset.scored='yes';
      status.textContent='Гол!';status.hidden=false;
      hint.textContent=bank?'Точный удар от борта!':'Попробуйте забить от борта';
    }else hint.textContent='Подведите биту к шайбе снизу';
  }
  function trace(now,h){
    if(h&&history.length)history.push([now-1,h.x,h.y]);
    if(!returnAt)history.push([now,s.x,s.y]);
    const span=clamp(100000/(Math.hypot(s.vx,s.vy)+135),75,145);
    while(history.length&&(history.length>16||now-history[0][0]>span))history.shift();
    const points=history.map(([,x,y])=>q(x)+','+q(y));
    trail.setAttribute('points',points.join(' '));
    core.setAttribute('points',points.slice(points.length>>1).join(' '));
    // Сужаем след к его началу. На рикошете учитываем точку удара между кадрами.
    let left='',right='';
    for(let i=0;i<history.length;i++){
      const [,x,y]=history[i],a=history[Math.max(i-1,0)],z=history[Math.min(i+1,history.length-1)];
      const dx=z[1]-a[1],dy=z[2]-a[2],w=10*i/history.length/Math.max(1,Math.hypot(dx,dy));
      left+=(i?'L':'M')+q(x-dy*w)+' '+q(y+dx*w);
      right='L'+q(x+dy*w)+' '+q(y-dx*w)+right;
    }
    tail.setAttribute('d',history.length>1?left+right+'Z':'');
  }
  function draw(now){
    put(bat,b.x,b.y);own.setAttribute('cx',b.x);own.setAttribute('cy',b.y);
    put(puck,s.x,s.y);
    show(guide,waiting&&Math.hypot(b.x-s.x,b.y-s.y)>73);
    show(grip,!!hand);if(hand)put(grip,b.x,b.y);
    const aimed=!!hand&&Math.hypot(b.tx-b.x,b.ty-b.y)>32;
    show(aim,aimed);if(aimed)put(aim,b.tx,b.ty);
    const h=s.hit;s.hit=null;
    if(calm()){if(history.length)clearTail();return}
    if(h){
      const angle=Math.atan2(h.ny,h.nx)*180/Math.PI;
      impact.setAttribute('transform',`translate(${q(h.x-R*h.nx)} ${q(h.y-R*h.ny)}) rotate(${q(angle)}) scale(${q(.57+.45*h.power)})`);
      impact.setAttribute('color',h.side===0?red:'#ffe476');
      impact.animate?.([{opacity:1},{opacity:0}],{duration:145+90*h.power});
      if(h.side===0)get('strike-0').animate?.([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.48)'}],{duration:235,easing:'ease-out'});
    }
    if(!waiting&&(!returnAt||history.length))trace(now,h);
  }
  function tick(now){
    frame=0;
    if(stopped||!field.isConnected){stop();return}
    if(document.hidden)return;
    acc+=clamp((now-last)/1000,0,.07);last=now;
    if(returnAt&&now>=returnAt)placePuck();
    while(acc>=STEP){
      acc-=STEP;
      if(returnAt){moveBat(b,false);continue}
      const end=stepRink(s);
      if(s.vx||s.vy)waiting=false;
      if(s.hit?.side===0)bank=false;
      else if(s.hit&&(s.hit.x===EDGE||s.hit.x===W-EDGE))bank=true;
      if(end>=0){finish(now,end===0);break}
    }
    // Кромка биты может достать край шайбы даже чуть выше центра поля.
    if(!returnAt&&s.y<H/2+BAT+2-GAP){
      away??=now;
      if(now-away>=3000){placePuck();hint.textContent='Шайба вернулась · бейте вверх'}
    }else away=null;
    draw(now);
    if(!waiting||returnAt||b.x!==b.tx||b.y!==b.ty)frame=requestAnimationFrame(tick);
  }
  function wake(){
    if(!stopped&&!frame&&!document.hidden){last=performance.now();frame=requestAnimationFrame(tick)}
  }
  function drag(e){
    if(!hand||e.pointerId!==hand.id)return;
    const r=hand.rect;
    target(b,0,(e.clientX-r.left)*W/r.width+hand.dx,(e.clientY-r.top)*H/r.height+hand.dy);
    wake();
  }
  function press(e){
    if(hand||e.isPrimary===false||e.button!==0||document.hidden)return;
    const rect=field.getBoundingClientRect();
    const x=(e.clientX-rect.left)*W/rect.width,y=(e.clientY-rect.top)*H/rect.height;
    if(y<H/2)return;
    const near=Math.hypot(b.x-x,b.y-y)<38;
    const offset=e.pointerType==='touch'?-clamp(26*W/rect.width,23,35):0;
    hand={id:e.pointerId,rect,dx:near?b.x-x:0,dy:near?b.y-y:offset};
    field.setPointerCapture?.(e.pointerId);
    drag(e);
  }
  function release(e){
    if(!hand||e.pointerId!==hand.id)return;
    if(e.type==='pointerup')drag(e);
    hand=null;wake();
  }
  function key(e){
    const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!d)return;
    e.preventDefault();target(b,0,b.tx+d[0]*19,b.ty+d[1]*19);wake();
  }
  function resize(){if(hand)hand.rect=field.getBoundingClientRect()}
  function letGo(){
    if(hand&&field.hasPointerCapture?.(hand.id))field.releasePointerCapture(hand.id);
    hand=null;
  }
  function visibility(){
    if(!document.hidden){wake();return}
    letGo();cancelAnimationFrame(frame);frame=0;away=null;acc=0;
    b.tx=b.x;b.ty=b.y;
    clearTail();
  }
  const events=[[field,'pointerdown',press],[field,'pointermove',drag],[field,'keydown',key],
    ...['pointerup','lostpointercapture','pointercancel'].map(type=>[field,type,release]),
    [document,'visibilitychange',visibility],[globalThis,'resize',resize]];
  function stop(){
    if(stopped)return;
    stopped=true;
    cancelAnimationFrame(frame);
    for(const [el,type,fn] of events)el.removeEventListener(type,fn);
    letGo();
    for(const a of field.getAnimations?.({subtree:true})||[])a.cancel();
    if(field.parentElement===table){
      field.remove();
      table.className=previousClass;
      hint.textContent=previousHint;
    }
    schools.delete(table);
  }
  for(const [el,type,fn] of events)el.addEventListener(type,fn);
  schools.set(table,stop);
  hint.textContent='Ведите биту снизу вверх к шайбе';
  placePuck();draw(performance.now());
  return stop;
}


