// В ход помещаются 256 направлений и 16 уровней силы. Оба телефона
// вычисляют отскоки по одному и тому же коду удара без привязки к кадрам.
export const info={golf:['Мини-гольф','Аркады','2–4 мин',
  'Закатите мяч в лунку за меньшее число ударов.',
  'Коснитесь поля в точке, куда хотите отправить мяч. Чем дальше точка, тем сильнее удар. Двигайте палец для прицеливания. Для точной настройки угла нажмите стрелку или удерживайте её. Выберите силу ползунком и нажмите «Удар».',
  'Пунктир показывает начало пути, жёлтые точки — отскоки. На коротком ударе кольцо показывает место остановки. Мячи проходят друг сквозь друга.',
  'По очереди сделайте до восьми ударов каждым мячом. Если первый игрок попал в лунку, у второго есть ответный удар для ничьей. Если оба промахнулись восемь раз, побеждает ближайший к лунке. При равном расстоянии — ничья.']};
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
  line('M6-41q6-3 13 0','#ffe5cf',3)+line('M27-40l6 1-3 6-5-1-3 5-6-2 2-5 6 2Z','none',0,'#fff')+
  circle(0,-48,3.8,gold,ink,2);
const star=line('M0-12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12',ink,2.4,gold);
const ball=color=>circle(0,3,R,'#18395547','none')+circle(0,0,R,color,ink,2.4)+
  line('M-6-2Q-4-7 1-6','#fff',2.8)+line('M6 2Q5 5 1 6','#17294d38',2.6)+
  '<g class="gf-dimples" stroke="none" fill="#16265355"><circle cx="4" cy="-2" r="1.15"/><circle cx="1" cy="1" r="1.2"/><circle cx="5" cy="2" r="1.1"/></g>';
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
  if(x===u&&y===v)return put(x,y,circle(1,6,r+1,'#104e5a44','none')+circle(0,4,r,ink)+circle(0,0,r,'url(#gf-bumper)')+
    circle(0,-1,r*.69,'#6553bd',ink,1.8)+put(0,-1,star,r/20)+
    line(`M${-r*.76} ${-r*.3}q${r*.2} ${-r*.42} ${r*.62} ${-r*.5}`,'#fff9',3));
  const width=u-x+2*r,height=v-y+2*r;
  const block=(dy,c)=>`<rect x="${x-r}" y="${y-r+dy}" width="${width}" height="${height}" rx="${r}" fill="${c}" stroke="${ink}" stroke-width="2.7"/>`;
  const stripe=line('M-16 5l6-10M-5 5l6-10M6 5l6-10','#a85532',4);
  return line(`M${x+1} ${y+7}L${u+1} ${v+7}`,'#12575b4f',2*r+2)+block(4,'#d67539')+block(0,'#ffbe5e')+
    `<g transform="translate(${(x+u)/2} ${(y+v)/2}) rotate(${x===u?90:0})">${stripe}</g>`+
    line(`M${x-4} ${y-4}L${u-4} ${v-4}`,'#fff2b0',3.4)+
    [[x,y],[u,v]].map(([a,b])=>circle(a,b,3.3,'#ffedb9',ink,1.8)).join('');
}
function grass(){
  const tuft=line('M-6-3l3 5M1 1l2-8M5 2l3-3','#208c657a',2.2);
  const daisy=line('M-3-3C-4-10 4-10 3-3C10-4 10 4 3 3C4 10-4 10-3 3C-10 4-10-4-3-3Z','#479467',1.25,'#fffef2')+circle(0,0,2.7,gold,'#e99534',1);
  const leaves=line('M0 0Q-16 0-17-12Q-2-12 0 0Q-3-17 7-20Q12-8 0 0Q10-13 18-8Q14 2 0 0Z','#3d9d65',1.4,'#6bc674');
  return `<defs>
    <clipPath id="gf-lawn"><rect x="16" y="16" width="328" height="368" rx="12"/></clipPath>
    <linearGradient id="gf-light" x1="0" x2=".22" y1="0" y2="1">
      <stop stop-color="#f6ff93" stop-opacity=".48"/><stop offset="1" stop-color="#00865c" stop-opacity=".23"/>
    </linearGradient>
    <linearGradient id="gf-edge" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="#50bf8b"/><stop offset=".48" stop-color="#22745e"/><stop offset="1" stop-color="#115661"/>
    </linearGradient>
    <radialGradient id="gf-bumper" cx=".35" cy=".2" r=".75">
      <stop stop-color="#e4dcff"/><stop offset="1" stop-color="#9484ff"/>
    </radialGradient>
    <pattern id="gf-grass" patternUnits="userSpaceOnUse" width="56" height="56" patternTransform="rotate(35)">
      <path d="M0 0H28V56H0Z" fill="#fff" opacity=".105"/>
      ${circle(13,13,1.35,'#31774522','none')+circle(26,39,1,'#fff6','none')+circle(50,27,1.1,'#31774530','none')}
    </pattern></defs>
    <rect x="2" y="2" width="356" height="396" rx="24" fill="url(#gf-edge)" stroke="${ink}" stroke-width="4"/>
    <rect x="5" y="5" width="350" height="389" rx="21" fill="none" stroke="#78e6a8" stroke-width="3"/>
    ${[64,180,296].map(x=>line(`M${x} 3v11M${x} 386v11`,'#123b4e',3)).join('')}
    ${[100,200,300].map(y=>line(`M3 ${y}h11M346 ${y}h11`,'#123b4e',3)).join('')}
    <rect class="gf-turf" x="15" y="15" width="330" height="370" rx="13" fill="#92df89" stroke="${ink}" stroke-width="3"/>
    <rect x="16" y="16" width="328" height="368" rx="12" fill="url(#gf-light)"/>
    <rect x="16" y="16" width="328" height="368" rx="12" fill="url(#gf-grass)"/>
    <path d="M17 105V32Q17 17 32 17H328Q343 17 343 32V105" stroke="#15496944" stroke-width="6" clip-path="url(#gf-lawn)"/>
    <path d="M18 367Q18 382 33 382H327Q342 382 342 367" stroke="#e9ffa577" stroke-width="3"/>
    ${[0,1].map(n=>`<g transform="translate(${n*360} ${n*400}) rotate(${n*180})">
      ${put(44,51,leaves)+put(51,37,daisy)+put(37,44,daisy,.75)+put(303,43,tuft)+put(320,56,tuft,.7)+put(39,180,tuft,.8)}
      ${put(326,122,tuft,.74)+put(45,305,tuft,.72)}
      ${circle(13,13,3.8,'#a4edd0',ink,1.8)+circle(347,13,3.8,'#a4edd0',ink,1.8)}
      ${line('M12 14l2-2M346 14l2-2',ink,1.2)}
      ${line('M36 13H97M8 147V119','#b6ffba',2)}
    </g>`).join('')}
    ${circle(180,76,47,'#eaff7869','#437e494d',2)+circle(180,76,43,'none','#fffac2be',2)}
    <path d="M180 110v8M146 76h-8M214 76h8" stroke="#fffde1" stroke-width="3.5"/>
    <path d="M181 76l22 10 14-2 17 6-16 3 4 5-19-8-22-12Z" stroke="none" fill="#326b5a40"/>
    ${circle(180,78,15,'#22584b','none')+circle(180,76,14,ink,'#fffbd9',3)}
    <g class="gf-flag">${put(...cup,flag)}</g>
    ${line('M139 340H221','#126c527d',36)+line('M139 340H221','#e5ffbd8c',31)}
    ${[126,234].map(x=>line(`M${x} 337v6`,'#fff9d1',2.2)).join('')}`;
}
function choose(dx,dy){
  return {
    angle:Math.round(Math.atan2(dy,dx)*128/Math.PI)&255,
    power:clamp(1+Math.round((Math.hypot(dx,dy)-18)/30),1,16)
  };
}
function cupAim(from){
  const a=choose(cup[0]-from[0],cup[1]-from[1]);
  // При округлении вниз иногда не хватает 1–2 пикселей до края лунки.
  if(distance(a.power)<Math.sqrt(dist2(from))-12)a.power=Math.min(16,a.power+1);
  return a;
}
// Клюшка стоит позади мяча. Рукоять направляем в свободную сторону.
function club(from,code,side){
  const [u,v]=angles[code&255],back=26+(code>>8)*.55;
  const x=from[0]-back*u,y=from[1]-back*v;
  const fits=(x,y)=>x>=20&&x<=340&&y>=20&&y<=380;
  if(!fits(x,y))return '';
  const sign=[side?1:-1,side?-1:1].find(s=>fits(x-u*8-v*s*52,y-v*8+u*s*52));
  const handle=sign?line('M-1 8L-8 51',ink,5.4)+line('M-1 8L-8 51','#eaf5ff',2.1)+
    line('M-6 34L-8 51',ink,7)+line('M-6 34L-8 51',side?mint:coral,3.4):'';
  return `<g class="gf-club" transform="translate(${round(x)} ${round(y)}) rotate(${(code&255)*360/256}) scale(1 ${sign||1})">
    ${handle}<rect x="-4" y="-13" width="8" height="26" rx="3.4" fill="#b9cff1" stroke="${ink}" stroke-width="2.3"/>
    ${line('M1 -9V9','#fff',2)+line('M-3 0H2',ink,1.9)}
  </g>`;
}
function preview(course,from,code,side){
  const {path,sunk}=takeShot(course,from,code);
  let left=148,x=from[0],y=from[1],d='M'+x+' '+y,dir=0,markers='',ended=false;
  for(let i=1;i<path.length;i++){
    const [u,v]=path[i];
    const dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
    ended=i===path.length-1&&len<=left;
    if(!len)continue;
    dir=Math.atan2(dy,dx)*180/Math.PI;
    const f=Math.min(1,left/len);
    x+=dx*f;y+=dy*f;
    d+='L'+x+' '+y;
    if(f===1&&i<path.length-1)markers+=circle(x,y,4.7,gold,ink,2);
    left-=len;
    if(left<0)break;
  }
  const level=(code>>8)+1;
  const end=ended?`<g class="gf-stop">${circle(x,y,sunk?16:9,'#fffa8a42',ink,4.7)+circle(x,y,sunk?16:9,'none',sunk?gold:'#fff',2.2)}</g>`:
    `<g transform="translate(${x} ${y}) rotate(${dir})">${line('M-9-7L5 0L-9 7L-6 0Z',ink,2,gold)}</g>`;
  return '<g clip-path="url(#gf-lawn)">'+club(from,code,side)+line(d,'#fffceaab',5)+`<path class="gf-guide" d="${d}" stroke="${ink}" stroke-width="2.9" stroke-dasharray="3 7"/>`+markers+end+'</g>'+
    `<circle cx="${from[0]}" cy="${from[1]}" r="21.4" fill="none" stroke="#25376996" stroke-width="4.3"/>
     <circle transform="translate(${from}) rotate(-90)" r="21.4" fill="none" stroke="${gold}" stroke-width="3.3" stroke-dasharray="${level*8.404} 135"/>`;
}
function animateBall(table,{p,path,sunk},cupX){
  const distances=[0];
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[u,v]=path[i];
    distances.push(distances.at(-1)+Math.hypot(x-u,y-v));
  }
  const travel=distances.at(-1)||1;
  const frames=path.map(([x,y],i)=>({
    transform:`translate(${x}px,${y}px)`,offset:distances[i]/travel*(sunk?.85:1)
  }));
  if(sunk)frames.push({transform:`translate(${cupX}px,76px) scale(.43)`,offset:1});
  const duration=clamp(200+travel*1.6,280,860),easing='cubic-bezier(.15,.43,.42,1)';
  table.querySelector('.gf-ball-'+p).animate?.(frames,{duration,easing});
  table.querySelector('.gf-ball-'+p+' .gf-dimples').animate?.([
    {transform:'rotate(0)'},{transform:'rotate('+Math.round(travel*4)+'deg)'}
  ],{duration,easing});
  // Момент вспышки совпадает с отскоком даже на замедляющемся участке.
  path.slice(1,-1).forEach((_,n)=>{
    const t=frames[n+1].offset;
    table.querySelector('.gf-impact-'+n).animate?.([
      {opacity:0,transform:'scale(.42)',offset:Math.max(0,t-.05)},
      {opacity:1,transform:'scale(.75)',offset:t},
      {opacity:0,transform:'scale(1.4)',offset:Math.min(1,t+.22)}
    ],{duration,easing});
  });
  if(sunk)table.querySelector('.gf-flag').animate?.([
    {transform:'rotate(0)'},{transform:'rotate(-10deg)'},{transform:'rotate(7deg)'},{transform:'rotate(0)'}
  ],{delay:duration*.65,duration:390});
}
export function render({m,ctx,table,aid,hint,wait,lock,play,fresh}){
  const key=m.round+'/'+m.seq,p=m.turn,from=m.board[p],course=courses[m.course];
  const trial=ctx.golfAim?.key===key?ctx.golfAim:
    (ctx.golfAim={key,...cupAim(from)});
  const current=()=>!ctx.closed&&!ctx.stale&&!lock&&!m.finished&&key===m.round+'/'+m.seq;
  const previous=m.shot;
  const bothIn=m.finished&&m.board.every(pos=>dist2(pos)===0);
  const stacked=!bothIn&&Math.hypot(m.board[0][0]-m.board[1][0],m.board[0][1]-m.board[1][1])<R;
  const measured=m.finished&&m.board.every(pos=>dist2(pos)>0);
  const measure=measured?m.board.map(([x,y],i)=>`<path d="M180 76L${x} ${y}" stroke="${ink}" stroke-width="5" opacity=".8"/><path d="M180 76L${x} ${y}" stroke="${i?mint:coral}" stroke-width="3" stroke-dasharray="6 4"/>`).join(''):'';
  const cupX=i=>cup[0]+(bothIn?(i?5:-5):0);
  const pieces=[1-p,p].map(i=>{
    const [x,y]=m.board[i],sunk=!dist2(m.board[i]);
    return `<g class="gf-ball-${i}" transform="translate(${sunk?cupX(i):x} ${y}) scale(${sunk?.43:1})">
        ${p===i&&stacked?circle(0,0,14,i?coral:mint,ink,1.8):''}
        ${p===i&&!m.finished?circle(0,0,16,'none','#fff',3)+circle(0,0,18,'none',ink,1.4):''}
        ${ball(i?mint:coral)}
      </g>`;
  }).join('');
  table.className='table golf';
  table.innerHTML=`<svg class="gf-field" viewBox="0 0 360 400" stroke-linecap="round" stroke-linejoin="round" fill="none"
     role="img" aria-label="Мини-гольф. Лунка вверху, поле ${m.course+1}.${stacked?' Мячи перекрываются.':''}${lock||m.finished?'':' Выберите точку для удара.'}">
     ${grass()}${course.map(obstacle).join('')}
     ${measure}
     ${previous?`<polyline points="${previous.path.join(' ')}" stroke="#2147736e" stroke-dasharray="1 7" stroke-width="3" opacity="${measured?0:1}"/>
       ${previous.path.slice(1,-1).map(([x,y],i)=>put(x,y,`<g class="gf-impact-${i}" opacity="0">
         ${line('M0-10v-8M0 10v8M-10 0h-8M10 0h8M-7-7l-6-6M7 7l6 6M-7 7l-6 6M7-7l6-6','#fffde3',3.3)}
       </g>`)).join('')}`:''}
     <g class="gf-aim"></g>${pieces}
   </svg>`;
  if(fresh&&previous&&!document.documentElement.classList.contains('still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    animateBall(table,previous,cupX(previous.p));
  }
  const reply=!dist2(m.board[0]);
  hint.textContent=m.finished?m.winner===null?'Ничья · '+(reply?'оба в лунке':'равное расстояние'):
    !measured?'Мяч в лунке!':((m.winner^m.x)?'Мята':'Коралл')+' ближе к лунке':
    ctx.stale?'Восстанавливаем связь…':wait?(ctx.training?'Бот целится…':'Соперник целится…'):reply?'Попадите в лунку для ничьей':
      'Удар '+(1+m.score[p])+' из 8 · коснитесь точки прицела';
  aid.innerHTML='';
  table.onclick=aid.onclick=null;
  if(lock||m.finished)return;
  const arrow=right=>`<svg viewBox="0 0 28 28" aria-hidden="true"><path transform="${right?'translate(28 0) scale(-1 1)':''}" d="M22 18A12 12 0 0 0 6 9M6 4v7h7"/><circle cx="14" cy="21" r="2.6" fill="currentColor" stroke="none"/></svg>`;
  aid.innerHTML=`<div class="gf-controls">
    <button type="button" data-play="left" aria-label="Повернуть влево">${arrow(false)}</button>
    <button type="button" data-play="right" aria-label="Повернуть вправо">${arrow(true)}</button>
    <label class="gf-force"><span></span><input type="range" min="1" max="16" step="1" aria-label="Сила удара"></label>
    <button type="button" class="gf-hit" data-play="0">Удар</button>
  </div>`;
  const slider=aid.querySelector('input'),label=aid.querySelector('span'),hit=aid.querySelector('.gf-hit');
  // На общем экране кнопка следующего игрока возникает прямо под пальцем.
  // Прицеливаться можно сразу, повторное касание не тратит его удар.
  if(ctx.local&&previous&&fresh){
    hit.disabled=true;
    setTimeout(()=>{if(current())hit.disabled=false},320);
  }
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
    aim.innerHTML=preview(course,from,code,p);
  }
  slider.oninput=()=>{trial.power=Number(slider.value);update()};
  // Короткое касание меняет угол на одно деление. При удержании не нужен
  // повторный клик в момент отпускания пальца.
  let repeating=null;
  const nudge=button=>{
    trial.angle=(trial.angle+(button.dataset.play==='left'?-1:1))&255;update();
  };
  for(const button of aid.querySelectorAll?.('button:not(.gf-hit)')||[]){
    let timer=0,held=null;
    const release=e=>{
      if(e.pointerId===held){clearTimeout(timer);held=null}
    };
    button.onpointerdown=e=>{
      if(!current()||e.isPrimary===false||e.button!==0||held!==null)return;
      repeating=null;held=e.pointerId;
      button.setPointerCapture?.(held);
      function turn(){
        if(!current()||!button.isConnected||document.hidden||held===null){held=null;return}
        repeating=button;nudge(button);timer=setTimeout(turn,66);
      }
      timer=setTimeout(turn,335);
    };
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=release;
  }
  hit.onkeydown=e=>{
    if(!current())return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft')trial.angle=(trial.angle+(e.key==='ArrowLeft'?-1:1))&255;
    else if(e.key==='ArrowUp'||e.key==='ArrowDown')trial.power=clamp(trial.power+(e.key==='ArrowUp'?1:-1),1,16);
    else return;
    e.preventDefault();update();
  };
  aid.onclick=e=>{
    const button=e.target.closest('button[data-play]');
    if(!button||button.disabled||!current())return;
    if(button===hit){play(Number(hit.dataset.play));return}
    if(repeating===button&&e.detail){repeating=null;return}
    nudge(button);
  };
  let drag=null,original;
  function point(e){
    if(drag!==e.pointerId||!current())return;
    const r=table.getBoundingClientRect();
    const dx=(e.clientX-r.left)*W/r.width-from[0],dy=(e.clientY-r.top)*H/r.height-from[1];
    const aimAtCup=Math.hypot(dx+from[0]-cup[0],dy+from[1]-cup[1])<=11;
    if(!aimAtCup&&dx*dx+dy*dy<49)return;
    Object.assign(trial,aimAtCup?cupAim(from):choose(dx,dy));
    update();
  }
  table.onpointerdown=e=>{
    if(!current()||e.button!==0||e.isPrimary===false)return;
    original={angle:trial.angle,power:trial.power};
    drag=e.pointerId;table.setPointerCapture?.(drag);point(e);
  };
  table.onpointermove=point;
  table.onpointerup=e=>{if(e.pointerId===drag){point(e);drag=null}};
  table.onpointercancel=e=>{
    if(e.pointerId!==drag)return;
    drag=null;
    if(current()){Object.assign(trial,original);update()}
  };
  update();
}
