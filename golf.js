// В ход помещаются 256 направлений и 16 уровней силы. Оба телефона
// вычисляют отскоки по одному и тому же коду удара без привязки к кадрам.
export const info={golf:['Мини-гольф','Аркады','2–4 мин',
  'Закатите мяч в лунку за меньшее число ударов.',
  'Коснитесь поля в точке, куда хотите отправить мяч. Чем дальше точка, тем сильнее удар. Двигайте палец для прицеливания. Стрелками можно уточнить угол, а ползунком выбрать силу. Нажмите «Удар».',
  'Пунктир показывает начало пути. Используйте отскоки от стенок и препятствий. Мячи проходят друг сквозь друга.',
  'У каждого до восьми ударов. Если первый игрок попал в лунку, у второго есть ответный удар. Если никто не попал, побеждает ближайший к лунке. При равном результате — ничья.']};
export const statNames={golf:'Ударов'};
export const colors={golf:'#b8e9ff'};
const ink='#162653',coral='#ff7359',mint='#49ddbc',gold='#ffda5b';
const cup=[180,76],R=10,W=360,H=400,edge=15+R;
// Препятствие — отрезок с круглыми концами. Нулевая длина даёт круг.
const rail=(x,y,u=x,v=y,r=11)=>[x,y,u,v,r];
const bump=(x,y,r=20)=>rail(x,y,x,y,r);
const courses=[
  [rail(130,210,230,210),bump(66,137),bump(294,137)],
  [rail(55,158,143,158),rail(217,158,305,158),bump(180,252,25)],
  [rail(57,245,114,245),rail(246,245,303,245),bump(180,167,29)],
  [rail(117,131,117,205),rail(243,131,243,205),bump(180,263,18)],
  [bump(104,222,25),bump(256,222,25),rail(152,144,208,144),bump(180,279,14)]
];
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const round=x=>Math.round(x*1024)/1024;
const dist2=([x,y])=>(x-cup[0])**2+(y-cup[1])**2;
const distance=p=>18+30*(p-1);
const angles=Array.from({length:256},(_,i)=>[round(Math.cos(i*Math.PI/128)),round(Math.sin(i*Math.PI/128))]);
const shots=Array.from({length:4096},(_,i)=>i);
function takeShot(course,from,code){
  let [x,y]=from,[dx,dy]=angles[code&255],left=distance(1+(code>>8));
  const path=[[x,y]];
  let sunk=false;
  // Шаг меньше радиуса мяча. Контакт гасит часть оставшегося пробега.
  while(left>0){
    const d=Math.min(2,left);
    left-=d;x+=dx*d;y+=dy*d;
    let hit=false;
    if(x<edge||x>W-edge){x=clamp(x,edge,W-edge);dx=-dx;hit=true}
    if(y<edge||y>H-edge){y=clamp(y,edge,H-edge);dy=-dy;hit=true}
    for(const [x0,y0,x1,y1,r] of course){
      const u=clamp(x,x0,x1),v=clamp(y,y0,y1);
      const a=x-u,b=y-v,len2=a*a+b*b;
      if(len2>=(r+R)**2)continue;
      const len=Math.sqrt(len2),nx=a/len,ny=b/len;
      x=u+nx*(r+R+.001);y=v+ny*(r+R+.001);
      const dot=dx*nx+dy*ny;
      if(dot<0){dx=round(dx-2*dot*nx);dy=round(dy-2*dot*ny);hit=true}
    }
    x=round(x);y=round(y);
    if((x-cup[0])**2+(y-cup[1])**2<=13**2){x=cup[0];y=cup[1];sunk=true;break}
    if(hit){left=Math.floor(left*.8);path.push([x,y])}
  }
  path.push([x,y]);
  return {path,sunk};
}
export const rules={golf:{
  init(m){
    m.board=[[155,340],[205,340]];m.score=[0,0];
    m.course=(m.seed+m.round)%courses.length;m.shot=null;
  },
  legal:m=>m.finished?[]:shots,
  valid:(m,i)=>!m.finished&&Number.isInteger(i)&&i>=0&&i<4096,
  act(m,i){
    const p=m.turn;
    m.shot={...takeShot(courses[m.course],m.board[p],i),p};
    m.board[p]=m.shot.path.at(-1);m.score[p]++;
    if(!p)return;
    const [a,b]=m.board.map(dist2);
    if(!a||!b||m.score[1]===8)m.end(a===b?null:a<b?0:1);
  }
}};

const circle=(x,y,r,c,s=ink,w=2.5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
const line=(d,s=ink,w=3,c='none')=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
const put=(x,y,body,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`;
const flag=line('M0 0V-45',ink,5)+line('M0 0V-45','#fff',1.8)+
  line('M1-45Q11-51 21-45T41-45L37-34L42-26Q31-20 21-26T1-26Z',ink,2.4,coral)+
  line('M6-41q6-3 13 0','#ffe5cf',3)+circle(0,-48,3.8,gold,ink,2);
const star=line('M0-12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12',ink,2.4,gold);
const ball=color=>circle(0,3,R,'#18395547','none')+circle(0,0,R,color,ink,2.4)+
  line('M-6-2Q-4-7 1-6','#fff',2.8)+line('M6 2Q5 5 1 6','#17294d38',2.6);
export const covers={golf:
  '<ellipse cx="124" cy="127" rx="83" ry="11" fill="#22376b25"/>'+
  line('M29 91Q26 71 87 70Q100 43 159 50Q226 60 205 91Q201 115 148 119Q127 143 57 124Q24 116 29 91',ink,3.5,'#29ac84')+
  line('M29 90Q27 69 83 63Q103 38 159 43Q217 50 207 79Q199 106 144 106Q118 127 55 113Q27 106 29 90Z',ink,3.3,'#9dea81')+
  line('M45 87Q57 78 79 78M183 92Q193 88 196 80','#daf5a9',5)+
  '<ellipse cx="146" cy="78" rx="19" ry="8" fill="#162653" stroke="#fff9cd" stroke-width="3"/>'+
  put(146,76,flag,1.22)+
  '<path d="M92 75Q104 26 132 68" fill="none" stroke="#162653" stroke-width="3" stroke-dasharray="3 7"/>'+
  put(85,92,ball('#fffdf3'),2.15)+put(39,53,star,.9)+put(199,114,star,.8)+
  line('M62 50l6 10m-21 1 11 5','#fff',4)};

function obstacle([x,y,u,v,r]){
  if(x===u&&y===v)return put(x,y,circle(0,4,r,ink)+circle(0,0,r,'#9e94ff')+
    circle(0,-1,r*.64,'#6a61cb',ink,1.8)+circle(0,-1,r*.4,'#c7caff','none')+
    line(`M${-r*.76} ${-r*.3}q${r*.2} ${-r*.42} ${r*.62} ${-r*.5}`,'#fff9',3));
  const width=u-x+2*r,height=v-y+2*r;
  const block=(dy,c)=>`<rect x="${x-r}" y="${y-r+dy}" width="${width}" height="${height}" rx="${r}" fill="${c}" stroke="${ink}" stroke-width="2.7"/>`;
  return block(4,'#d67539')+block(0,'#ffbe5e')+
    line(`M${x-4} ${y-4}L${u-4} ${v-4}`,'#fff2b0',3.4)+
    [[x,y],[u,v]].map(([a,b])=>circle(a,b,3.3,'#ffedb9',ink,1.8)).join('');
}
function grass(){
  return `<defs><pattern id="gf-grass" patternUnits="userSpaceOnUse" width="56" height="56" patternTransform="rotate(35)">
    <path d="M0 0H28V56H0Z" fill="#fff" opacity=".11"/></pattern></defs>
    <rect x="2" y="2" width="356" height="396" rx="24" fill="#389876" stroke="${ink}" stroke-width="4"/>
    <rect x="4" y="4" width="352" height="391" rx="22" fill="none" stroke="#7ee9ac" stroke-width="3"/>
    <rect class="gf-turf" x="15" y="15" width="330" height="370" rx="13" fill="#92df89" stroke="${ink}" stroke-width="3"/>
    <rect x="16" y="16" width="328" height="368" rx="12" fill="url(#gf-grass)"/>
    ${[32,328].flatMap(x=>[34,370].map(y=>put(x,y,line('M-5-3l3 5M1 1l2-8M5 2l3-3','#519d66',2)))).join('')}
    ${circle(180,76,43,'#e2ff992e','#f6ffca99',2)}
    ${circle(180,76,14,ink,'#fffbd9',3)+put(...cup,flag)}
    ${line('M139 340H221','#398f6675',36)+line('M139 340H221','#efffb351',31)}`;
}
function choose(dx,dy){
  return {
    angle:Math.round(Math.atan2(dy,dx)*128/Math.PI)&255,
    power:clamp(1+Math.round((Math.hypot(dx,dy)-18)/30),1,16)
  };
}
function preview(course,from,code){
  const {path}=takeShot(course,from,code);
  let left=112,x=from[0],y=from[1],d='M'+x+' '+y,dir=0;
  for(const [u,v] of path.slice(1)){
    const dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
    if(!len)continue;
    dir=Math.atan2(dy,dx)*180/Math.PI;
    const f=Math.min(1,left/len);
    x+=dx*f;y+=dy*f;
    d+='L'+x+' '+y;
    left-=len;
    if(left<=0)break;
  }
  return line(d,'#fffceaab',5)+`<path d="${d}" stroke="${ink}" stroke-width="2.7" stroke-dasharray="3 7"/>`+
    `<g transform="translate(${x} ${y}) rotate(${dir})">${line('M-8-6L4 0L-8 6L-5 0Z',ink,2,gold)}</g>`;
}
function animateBall(node,{path,sunk}){
  const distances=[0];
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[u,v]=path[i];
    distances.push(distances.at(-1)+Math.hypot(x-u,y-v));
  }
  const travel=distances.at(-1)||1;
  const frames=path.map(([x,y],i)=>({
    transform:`translate(${x}px,${y}px)`,offset:distances[i]/travel*(sunk?.85:1)
  }));
  if(sunk)frames.push({transform:'translate(180px,76px) scale(.43)',offset:1});
  node.animate?.(frames,{duration:clamp(200+travel*1.6,280,860),easing:'cubic-bezier(.15,.43,.42,1)'});
}
export function render({m,ctx,table,aid,hint,wait,lock,play,fresh}){
  const key=m.round+'/'+m.seq,p=m.turn,from=m.board[p],course=courses[m.course];
  const trial=ctx.golfAim?.key===key?ctx.golfAim:
    (ctx.golfAim={key,...choose(cup[0]-from[0],cup[1]-from[1])});
  const current=()=>!ctx.closed&&!ctx.stale&&!lock&&!m.finished&&key===m.round+'/'+m.seq;
  const previous=m.shot;
  const pieces=[1-p,p].map(i=>{
    const [x,y]=m.board[i],sunk=!dist2(m.board[i]);
    return `<g class="gf-ball-${i}" transform="translate(${x} ${y}) scale(${sunk?.43:1})">
        ${p===i&&!m.finished?circle(0,0,16,'none','#fff',3)+circle(0,0,18,'none',ink,1.4):''}
        ${ball(i?mint:coral)}
      </g>`;
  }).join('');
  table.className='table golf';
  table.innerHTML=`<svg class="gf-field" viewBox="0 0 360 400" stroke-linecap="round" stroke-linejoin="round" fill="none"
     role="img" aria-label="Мини-гольф. Лунка вверху, поле ${m.course+1}. Выберите точку для удара.">
     ${grass()}${course.map(obstacle).join('')}
     ${previous?`<polyline points="${previous.path.join(' ')}" stroke="#21477355" stroke-dasharray="1 7" stroke-width="3"/>`:''}
     <g class="gf-aim"></g>${pieces}
   </svg>`;
  if(fresh&&previous&&!document.documentElement.classList.contains('still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    animateBall(table.querySelector('.gf-ball-'+previous.p),previous);
  }
  const reply=!dist2(m.board[0]);
  hint.textContent=m.finished?m.winner===null?'Ничья · '+(reply?'оба в лунке':'равное расстояние'):
    m.board.some(pos=>!dist2(pos))?'Мяч в лунке!':'Победил ближайший к лунке':
    ctx.stale?'Восстанавливаем связь…':wait?'Соперник целится…':reply?'Попадите в лунку для ничьей':
      'Удар '+(1+m.score[p])+' из 8 · коснитесь цели';
  aid.innerHTML='';
  table.onclick=aid.onclick=null;
  if(lock||m.finished)return;
  const arrow=right=>`<svg viewBox="0 0 28 28" aria-hidden="true"><path transform="${right?'translate(28 0) scale(-1 1)':''}" d="M5 12h10q7 0 7 8v1M10 6l-6 6 6 6"/></svg>`;
  aid.innerHTML=`<div class="gf-controls">
    <button type="button" data-play="left" aria-label="Повернуть влево">${arrow(false)}</button>
    <button type="button" data-play="right" aria-label="Повернуть вправо">${arrow(true)}</button>
    <label class="gf-force"><span></span><input type="range" min="1" max="16" step="1" aria-label="Сила удара"></label>
    <button type="button" class="gf-hit" data-play="0">Удар</button>
  </div>`;
  const slider=aid.querySelector('input'),label=aid.querySelector('span'),hit=aid.querySelector('.gf-hit');
  const aim=table.querySelector('.gf-aim');
  let lastCode=-1;
  function update(){
    const code=(trial.power-1)*256+trial.angle;
    if(code===lastCode)return;
    lastCode=code;
    slider.value=trial.power;
    slider.style.setProperty('--gf-value',(trial.power-1)*100/15+'%');
    label.textContent='Сила '+trial.power+'/16';
    hit.dataset.play=String(code);
    aim.innerHTML=preview(course,from,code);
  }
  slider.oninput=()=>{trial.power=Number(slider.value);update()};
  aid.onclick=e=>{
    const button=e.target.closest('button[data-play]');
    if(!button||!current())return;
    if(button===hit){play(Number(hit.dataset.play));return}
    trial.angle=(trial.angle+(button.dataset.play==='left'?-1:1))&255;update();
  };
  let drag=null;
  function point(e){
    if(drag!==e.pointerId||!current())return;
    const r=table.getBoundingClientRect();
    const dx=(e.clientX-r.left)*W/r.width-from[0],dy=(e.clientY-r.top)*H/r.height-from[1];
    if(dx*dx+dy*dy<49)return;
    Object.assign(trial,choose(dx,dy));update();
  }
  table.onpointerdown=e=>{
    if(!current()||e.button!==0||e.isPrimary===false)return;
    drag=e.pointerId;table.setPointerCapture?.(drag);point(e);
  };
  table.onpointermove=point;
  table.onpointerup=e=>{if(e.pointerId===drag){point(e);drag=null}};
  table.onpointercancel=e=>{if(e.pointerId===drag)drag=null};
  update();
}
