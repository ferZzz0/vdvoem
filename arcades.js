/* Обе стороны воспроизводят бросок по одному числу. Время нажатия и ход
   местного прицела в историю не входят. Для двух координат хватает 6 + 6 бит. */
export const info={
 darts:['Дартс','Аркады','1–3 мин','Бросайте по очереди. У каждого шесть дротиков, побеждает игрок с большим счётом.',
  'Сначала остановите вертикальную линию, затем горизонтальную. Дротик попадёт в точку их пересечения. Прицел замирает при касании кнопки. Для отмены отпустите палец за её краем. Боковые огни показывают, сколько дротиков осталось.',
  'Число на краю задаёт цену сектора. Узкое внешнее кольцо удваивает её, внутреннее утраивает. Максимум за бросок — 60 за тройную двадцатку. Зелёный центр даёт 25 очков, красное яблочко — 50. За краем мишени очков нет.'],
 hoops:['Баскетбол','Аркады','1–2 мин','Конкурс точности. У каждого по восемь бросков с разных дистанций.',
  'Бросайте, когда бегунок окажется в зелёной зоне. Золотая середина даёт 3 очка за чистый бросок, зелёные края — 2 за попадание с отскоком. Оба игрока бросают с одной позиции, затем она меняется. Треугольник под шкалой показывает силу первого броска с этой позиции.'],
 curling:['Кёрлинг','Аркады','2–4 мин','Подведите свои камни ближе к центру дома.',
  'Ведите пальцем по льду или используйте стрелки, чтобы задать направление. Пунктир показывает путь. Нажмите «Пустить», когда прицел окажется в нужной точке. Чем дальше он от старта, тем сильнее бросок. Можно выбивать и подталкивать другие камни.',
  'В каждом из двух эндов у вас по три камня. Второй энд начинает Мята. Достаточно коснуться края большого круга, чтобы попасть в дом. Каждый ваш камень в доме ближе к центру, чем лучший камень соперника, приносит очко. Если лучшие камни на равном расстоянии, энд заканчивается без очков. Золотой ободок отмечает зачётные камни.',
  'После смены энда нажмите «Повтор», чтобы рассмотреть итоговую расстановку. Звёздочка показывает последний камень на льду.'],
 bowling:['Боулинг','Аркады','2–4 мин','Быстрый боулинг. Наберите больше очков за четыре фрейма.',
  'Перетащите шар по дорожке или нажмите стрелку, чтобы сместить его. Направление меняется само. Бросайте, когда пунктир укажет на цель. Для страйка попробуйте попасть между первой кеглей и одной из двух за ней.',
  'Во фрейме до двух бросков подряд. Каждая кегля стоит одно очко. В этой версии бонусы фиксированные. Все десять первым броском — страйк и 12 очков за фрейм, за два броска — спэр и 11 очков.',
  'В повторе галочками отмечены кегли, сбитые последним броском, а крестиками — сбитые раньше.']
};
export const statNames={darts:'Очки',hoops:'Очки',curling:'Очки',bowling:'Очки'};
const list=n=>Array.from({length:n},(_,i)=>i);
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const all=list(4096);
function variant(m,n){
 let x=Math.imul(m.seed+1,2891336453)^Math.imul(m.round+1,747796405)^Math.imul(n+1,1597334677);
 x=Math.imul(x^(x>>>16),2246822507);
 return (x^(x>>>13))>>>0;
}
function sport(max,init,act){
 return {
  init(m){m.shot=null;init(m)},
  valid(m,v){return !m.finished&&Number.isInteger(v)&&v>=0&&v<max},
  legal(m){return m.finished?[]:all.slice(0,max)},
  act(m,v){m.shot={p:m.turn,...act(m,v)}}
 };
}
function add(m,pts,limit){
 m.score[m.turn]+=pts;
 if(m.seq===limit)m.tally();
}
const sectors=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
// Сравнение целых проекций исключает погрешность atan2 на границе секторов.
const rays=[0,309017,587785,809017,951057,1000000,951057,809017,587785,309017];
rays.push(...rays.map(t=>-t));
const axis=v=>4*v-126;
function sectorAt(x,y){
 const projection=rays.map((t,i)=>x*t-y*rays[(i+5)%20]);
 return projection.indexOf(Math.max(...projection));
}
function dartHit(x,y){
 const d=x*x+y*y;
 if(d>112**2)return [0,'Мимо'];
 if(d<=8**2)return [50,'Яблочко! +50'];
 if(d<=17**2)return [25,'Центр +25'];
 const v=sectors[sectorAt(x,y)];
 const k=d>=102**2?2:d>=62**2&&d<=72**2?3:1;
 return [v*k,(k>1?v+' × '+k+'  ':'')+'+'+(v*k)];
}
const darts=sport(4096,()=>{},(m,v)=>{
 const x=axis(v&63),y=axis(v>>6),[pts,label]=dartHit(x,y);
 add(m,pts,12);
 return {x,y,label};
});

// Дальность полёта на высоте кольца растёт на 3 единицы за деление.
const origin=(m,pair)=>30+3*((variant(m,0)%30+pair*13)%30);
const flight=power=>68+3*power;
const hoops=sport(64,()=>{},(m,v)=>{
 const x=origin(m,(m.seq-1)>>1),dx=flight(v),error=x+dx-242;
 const pts=Math.abs(error)<=6?3:Math.abs(error)<=15?2:0;
 add(m,pts,16);
 return {x,dx,pts,label:pts===3?'Чисто! +3':pts?'Отскок! +2':error<0?'Недолёт':'Перелёт'};
});

// На льду равные массы передают друг другу нормальную составляющую скорости.
// За 120 шагов трение останавливает свободный камень ровно в точке прицела.
const aimX=v=>24+4*v;
const iceY=v=>224-3*v;
const iceX=(a,b)=>150+(a-32)*3*(263-iceY(b))/148;
const dist=s=>(s.x-150)**2+(s.y-115)**2;
function curlingPoints(stones){
 const best=[Infinity,Infinity],pts=[0,0];
 for(const s of stones)if(dist(s)<=87**2)best[s.p]=Math.min(best[s.p],dist(s));
 for(const s of stones)if(dist(s)<=87**2&&dist(s)<best[1-s.p])pts[s.p]++;
 return pts;
}
function slide(m,v){
 const rocks=m.board.map(s=>({...s,vx:0,vy:0}));
 const x=iceX(v&63,v>>6),y=iceY(v>>6);
 rocks.push({x:150,y:263,p:m.turn,vx:(x-150)/60.5,vy:(y-263)/60.5});
 const paths=rocks.map(s=>({p:s.p,frames:[[s.x,s.y]]}));
 for(let i=120;i>0;i--){
  for(const s of rocks){s.x+=s.vx;s.y+=s.vy}
  for(let a=1;a<rocks.length;a++)for(let b=0;b<a;b++){
   const r=rocks[a],s=rocks[b],dx=r.x-s.x,dy=r.y-s.y,d=dx*dx+dy*dy;
   if(d>=24*24||!d)continue;
   const q=((r.vx-s.vx)*dx+(r.vy-s.vy)*dy)/d;
   if(q<0){r.vx-=q*dx;r.vy-=q*dy;s.vx+=q*dx;s.vy+=q*dy}
   const shift=12/Math.sqrt(d)-.5;
   r.x+=shift*dx;r.y+=shift*dy;s.x-=shift*dx;s.y-=shift*dy;
  }
  for(const [k,s] of rocks.entries()){
   s.vx*=(i-1)/i;s.vy*=(i-1)/i;
   if(i%5===1)paths[k].frames.push([Math.round(s.x),Math.round(s.y)]);
  }
 }
 m.board=rocks.filter(s=>s.x>=12&&s.x<=288&&s.y>=12&&s.y<=288)
  .map(({p,x,y})=>({p,x:Math.round(x),y:Math.round(y)}));
 return paths;
}
const curling=sport(4096,m=>{m.bank=[0,0]},(m,v)=>{
 const paths=slide(m,v),points=curlingPoints(m.board);
 m.score=m.bank.map((n,p)=>n+points[p]);
 const label=(m.seq%6?'Дом ':'Энд ')+points.join(' : ');
 if(m.seq===6){
  m.bank=m.score.slice();m.board=[];m.repeat=true;
 }else if(m.seq===12)m.tally();
 return {paths,label};
});

// Каждая сбитая кегля может попасть в соседние кегли следующего ряда.
// Удар по центру расходится веером, касательный отправляет кеглю вбок.
const pins=list(4).flatMap(r=>list(r+1).map(j=>({x:150+40*j-20*r,y:147-29*r,r})));
const startX=v=>55+3*v;
const laneX=(a,b,y)=>startX(a)+(aimX(b)-startX(a))*(267-y)/120;
function bowl(left,a,b){
 const falls=[];
 for(const i of left){
  const pin=pins[i],err=pin.x-laneX(a,b,pin.y);
  if(Math.abs(err)<=17){falls.push({i,side:Math.sign(err),fan:Math.abs(err)<5});continue}
  for(const hit of falls){
   const source=pins[hit.i],side=(pin.x-source.x)/20;
   if(pin.r===source.r+1&&Math.abs(side)===1&&(hit.fan||hit.side===side)){
    falls.push({i,side,fan:false});break;
   }
  }
 }
 return falls;
}
const bowling=sport(4096,m=>{m.board=list(10);m.frame=0;m.second=false},(m,v)=>{
 const a=v&63,b=v>>6,left=m.board,falls=bowl(left,a,b),n=falls.length;
 const full=left.length===n,pts=n+(full?(m.second?1:2):0);
 const label=full?(m.second?'Спэр! +':'Страйк! +')+pts:n?'Сбито '+n:'Мимо';
 m.score[m.turn]+=pts;
 if(full||m.second){
  m.second=false;
  if(++m.frame===8){m.board=left.filter(i=>!falls.some(f=>f.i===i));m.tally()}
  else m.board=list(10);
 }else{
  m.board=left.filter(i=>!falls.some(f=>f.i===i));m.second=m.repeat=true;
 }
 return {a,b,left,falls,label};
});
export const rules={darts,hoops,curling,bowling};

// Все размеры игрового поля заданы в координатах SVG 300 × 300.
const ink='#162653',paper='#fffdf6',gold='#ffda5b',orange='#ff9954',blue='#5164ed',lilac='#9e87ff',teams=['#ff7359','#49ddbc'];
const repeat=(n,fn)=>list(n).map(fn).join('');
const line=(d,stroke=ink,w=2,fill='none')=>`<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="${fill}"/>`;
const dot=(x,y,r,f,s=ink,w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const box=(x,y,w,h,r,c,s=ink,b=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${s}" stroke-width="${b}"/>`;
const oval=(x,y,a,b,c='#1626532b')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`;
const place=(x,y,item,angle=0,k=1)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${k})">${item}</g>`;
const text=(x,y,value,size=14,c=ink)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="800" text-anchor="middle" fill="${c}" stroke="none">${value}</text>`;
const spark=(x,y,k=1,col=gold)=>place(x,y,line('M0-12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12Z',ink,2.4,col),10,k);
const joint=(name,body)=>`<g class="arc-${name}">${body}</g>`;
const dart=col=>line('M0 0H44',ink,4)+line('M3 0H11M28 0H38',paper,1.2)+box(9,-3,20,6,3,gold)+
 line('M36 0L45-11H59L54 0 59 11H45Z',ink,2,col)+line('M37 0L54 0 58 10 45 10Z','none',0,'#1c255b45')+
 line('M43-4L47-8H54','#fff9',1.8)+line('M36 0H54')+line('M14-2V2M18-2V2M22-2V2',ink,1.3);
const basketBall=(fill=orange)=>dot(0,0,20,fill)+line('M-19 0H19M0-19V19M-14-14Q-2 0-14 14M14-14Q2 0 14 14',ink,1.7)+line('M-15-6Q-13-12-7-15',paper,2.8)+line('M16 5Q12 15 3 16','#16265333',3);
const net=()=>line('M-21 1L-14 31 14 31 21 1M-19 4L5 31M-8 2L15 27M4 1L17 16M19 4L-5 31M8 2L-15 27M-4 1L-17 16',ink,3.8)+line('M-21 1L-14 31 14 31 21 1M-19 4L5 31M-8 2L15 27M4 1L17 16M19 4L-5 31M8 2L-15 27M-4 1L-17 16',paper,2.2);
const rim=()=>box(-25,-3,50,6,3,teams[0],ink,2.3)+line('M-21-1H-7M-2-1H19','#ffb577',1.5);
const stone=col=>oval(0,2.4,13.4,12.7,'#16346c4d')+dot(0,1.2,12,paint('steel'),ink,1.5)+
 dot(0,-.8,11.8,paint('pin'),ink,1.3)+dot(0,-1.2,9.1,col,ink,1.3)+
 box(-6.5,-1.8,13,4.4,2,'#19265370','none')+box(-6.5,-4,13,4.4,2,paper,ink,1.5)+
 line('M-8-6Q-6-9-3-10',paper,1.6)+line('M3 5L6 3','#132a6c45',1.7);
const pin=(col=paper)=>line('M-5 0Q-11-8-6-16Q-2-23-4-29C-9-42 9-42 4-29Q2-23 6-16Q11-8 5 0Z',ink,2,col)+line('M-3-24H3M-3-20H3','#ea4a44',2.4)+line('M4-12Q6-7 3-4','#b9ceee',2);
const bowlBall=col=>dot(0,0,18,col)+
 line('M-16 5Q-10 14 2 7T16-4Q10 10-1 13T-16 5Z','none',0,'#fff5')+
 line('M-13 9C-1 20 8 3 16 1M-15 4Q-9 10-4 7','#1725594d',1.2)+
 line('M-13-7Q-12-11-7-13M-4-14L-2-15',paper,2.3)+line('M14 4Q11 12 3 14','#16265345',3)+
 [[-4,-6],[4,-6],[0,1]].map(([x,y])=>dot(x,y+.9,2.9,'#fffa','none')+dot(x,y,2.75,ink,'none')).join('');
export const colors={darts:'#ffd89d',hoops:'#b0e5fc',curling:'#b2eeed',bowling:'#d8c6ff'};
export const covers={
 darts:oval(107,136,68,6)+place(105,79,dot(0,4,57,ink)+dot(0,0,57,paper,ink,3)+dot(0,0,47,teams[0],ink,3)+dot(0,0,34,paper,ink,3)+dot(0,0,23,teams[0],ink,3)+dot(0,0,11,gold,ink,3),-10)+place(105,79,dart(teams[1]),-29,1.75)+spark(34,54,.9,paper)+spark(182,107)+line('M178 68L197 57M185 75L193 71',ink,3),
 hoops:oval(128,133,61,6)+place(145,72,box(-35,-29,72,33,6,paper)+box(-14,-14,28,15,2,'none',teams[0],2.7)+net()+rim(),8,1.66)+place(89,59,basketBall(),-22,1.92)+line('M42 96L55 87M54 103L61 98',ink,3)+spark(46,27,.87)+spark(200,111,.83,paper),
 curling:oval(125,103,91,36,ink)+oval(125,101,88,34,blue)+oval(125,101,67,25,paper)+oval(125,101,43,16,teams[0])+oval(125,101,18,6,paper)+place(134,81,box(-44,-16,88,38,16,'#a5badb',ink,3)+box(-44,-5,88,12,6,ink)+box(-41,-21,82,24,12,'#e1edfc',ink,3)+box(-32,-26,64,20,10,teams[0],ink,3)+line('M-5-21V-34H22',ink,11)+line('M-5-21V-34H22',teams[0],5)+line('M-21-19H-15',paper,4),9,1.19)+line('M34 38L71 53M50 32L78 45M33 53L60 63',ink,3)+spark(200,49)+spark(48,117,.75,paper),
 bowling:oval(128,133,79,6)+place(83,116,pin(),-26,2.15)+place(159,119,pin(),31,2.15)+place(119,103,pin(),5,2.21)+place(111,101,bowlBall(lilac),-16,2.02)+spark(74,27,.75,paper)+spark(200,112,.83)+line('M151 43L160 29M159 48L170 38',ink,3)
};

// Градиенты относятся только к текущей доске. В каталоге у обложек нет
// ссылок на эти определения, поэтому копии карточек не конфликтуют.
const paint=name=>'url(#arc-'+name+')';
const gradient=(name,colors,radial=false)=>{
 const tag=radial?'radialGradient':'linearGradient';
 return `<${tag} id="arc-${name}" ${radial?'cx=".32" cy=".2" r=".83"':'x2="0" y2="1"'}>${colors.map((col,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${col}"/>`).join('')}</${tag}>`;
};
const definitions=night=>'<defs><clipPath id="arc-ice-clip"><rect width="300" height="300"/></clipPath>'+
 gradient('dark',['#425479','#24345b','#141f43'])+gradient('paper',['#fffeee','#f5dba5'])+
 gradient('coral',['#ff9b76','#ff604b','#cf423b'],true)+gradient('mint',['#95ffdb','#39d9b8','#159e99'],true)+
 gradient('gold',['#fff28d','#ffcd46','#f29628'])+gradient('ball',['#ffd168','#ff912e','#dc511d'],true)+
 gradient('steel',['#e8f4ff','#91a3c6','#52668a'])+gradient('pin',['#fff','#fffbec','#b1c6e8'],true)+
 gradient('wall',night?['#211f44','#714453','#312234']:['#914330','#d78349','#8b432f'])+
 gradient('sky',night?['#192660','#51469a','#ff8a86']:['#8668d6','#ff9d8a','#ffdf77'])+
 gradient('floor',night?['#824b82','#302f63']:['#ffb35b','#d96040'])+
 gradient('ice',night?['#5484b7','#c5f7ff','#759eca']:['#bde6ff','#f2feff','#a2d9ff'])+
 gradient('lane',night?['#c5754c','#f9b36f','#ae5638']:['#e39754','#ffd79a','#f7a048'])+
 gradient('house',['#89caff','#5577eb','#3252c4'],true)+'</defs>';
const teamPaint=p=>paint(p?'mint':'coral');
const dashed=(body,d='4 6')=>`<g stroke-dasharray="${d}">${body}</g>`;
const front=(x,y,r)=>place(x,y,joint('ring',dot(0,0,r,'none','#3266b1',3)+dot(0,0,r,'none',paper,1.8)+
 repeat(6,i=>place(0,0,line(i%2?'M-2-22L0-28 2-23Z':'M-1-20L1-24 2-21Z','#4384be',.9,paper),i*60+17))));
const flare=(x,y,r)=>place(x,y,joint('flare',repeat(8,i=>place(0,0,line(`M0 ${-r}v-7`,ink,4.4)+line(`M0 ${-r}v-7`,gold,2.6),45*i+13))));
const pt=(i,r)=>[Math.sin(i*Math.PI/10)*r,-Math.cos(i*Math.PI/10)*r].map(x=>x.toFixed(2)).join(' ');
function winningZone({x,y}){
 const d=x*x+y*y;
 if(d>112**2)return '';
 if(d<=17**2)return dot(0,0,d<=8**2?8:17,'none',gold,2.4);
 const i=sectorAt(x,y),[r,a]=d>=102**2?[112,102]:d>72**2?[102,72]:d>=62**2?[72,62]:[62,17];
 return line('M'+pt(i-.5,r)+'A'+r+' '+r+' 0 0 1 '+pt(i+.5,r)+'L'+pt(i+.5,a)+'A'+a+' '+a+' 0 0 0 '+pt(i-.5,a)+'Z',gold,2,'#ffd85c59');
}
function targetFace(){
 let body=box(0,0,300,300,0,paint('wall'),'none');
 body+=repeat(8,i=>place(i*42-4,0,line('M0 0V300','#32192966',2)+line('M2 0V300','#ffdf9a55',1.5)+
   line('M8 65q3 27 0 52t2 43M21 221q-6 28 1 77M36 8q-8 22-4 62','#38172835',1.3)));
 body+=repeat(4,i=>place(i%2?282:18,i<2?49:280,dot(0,0,5,paint('steel'),ink,1.4)+line('M-3 0H3',ink,1.5),i*42+36));
 body+=repeat(2,i=>place(i?278:22,95,line('M-4-10q10 10 0 20q-9-10 0-20ZM-4-4v7','#4322394a',1.5)));
 let face=dot(0,3,138,'#101735',ink,1.5)+dot(0,0,138,paint('steel'),'#111e3f',2.4)+
  repeat(4,i=>place(0,0,line('M-54-124Q-27-136 0-135',paper,1.6)+line('M9-135Q17-135 26-133',paper,1.6),90*i-12))+
  dot(0,0,132,paint('dark'),'#111e3f',2.4)+dot(0,0,130,'none','#deeeff80',1),numbers='';
 for(const [i,n] of sectors.entries()){
  const shade=i%2?paint('paper'):paint('dark'),accent=teamPaint(i%2);
  for(const [r,c] of [[112,accent],[102,shade],[72,accent],[62,shade]]){
   face+=line('M0 0L'+pt(i-.5,r)+'A'+r+' '+r+' 0 0 1 '+pt(i+.5,r)+'Z','#51637d',.94,c);
  }
  const [x,y]=pt(i,121).split(' ');
  numbers+=text(x,+y+4.5,n,14,paper);
 }
 face+=[112,102,72,62].map(r=>dot(0,0,r,'none','#fafcff88',.8)).join('')+
   dot(0,0,17,teamPaint(1))+dot(0,0,8,teamPaint(0))+line('M-4-3Q-3-5-1-5',paper,1.3);
 return {wall:body,face,numbers:joint('numbers',numbers)};
}
const target=targetFace();
function dartLamps(m){
 return repeat(2,p=>place(p?290:10,164,box(-6.5,-47,13,94,6,paint('dark'))+
  repeat(6,j=>{
   const used=m.seq>2*j+p;
   const lens=box(-3.8,-5,7.6,10,3.8,teamPaint(p),'#111b3c',1)+line('M-1-2H1','#fffe',1.5);
   return place(0,37.5-15*j,dot(0,0,4,'#0e1c3e','#57658a',1)+
    (used?m.seq===2*j+p+1?joint('spent',lens):'':lens));
  })));
}
const cursor=d=>line(d,ink,4.5)+line(d,gold,2.1);
function drawDarts(m,aim,active){
 const s=m.shot;
 let body=place(150,164,target.face);
 // Старые проколы отмечаем цветом игрока, не загромождая центр дротиками.
 if(s){
  body+=place(150,164,joint('zone',winningZone(s)));
  const marks=m.history.split('.').slice(0,-2);
  body+=marks.map((code,i)=>{
   const v=parseInt(code,36);
   return dot(150+axis(v&63),164+axis(v>>6),3.2,ink,teams[i%2],1.6);
  }).join('');
  const x=150+s.x,y=164+s.y,angle=s.x>28?(y<96?144:-144):(y<96?36:-36);
  const [pts]=dartHit(s.x,s.y);
  if(pts>=50)body+=place(x,y,joint('burst',repeat(5,i=>place(0,0,spark(0,-29-i%2*5,.57,i%2?paper:gold),i*72+10))));
  if(pts)body+=flare(x,y,13);
  body+=place(x,y,joint('dart arc-last',dot(0,0,4.2,paper)+dot(0,0,2.3,ink,'none')+place(0,0,dart(teams[s.p]),angle,1.04)));
 }
 if(active){
  const vertical=cursor('M0 39V289')+line('M-6 36H6L0 44Z',ink,2,gold)+line('M-6 292H6L0 284Z',ink,2,gold);
  const x=150+axis(aim.x);
  body+=joint('guide',aim.x==null?joint('meter',vertical):
   place(x,0,cursor('M0 39V289'))+joint('meter',cursor('M24 0H276')+
    dot(x,0,9,'none',ink,4.8)+dot(x,0,9,'none',gold,2.3)+dot(x,0,3,paper,ink,1.5)));
 }
 return target.wall+dartLamps(m)+place(7.5,8.2,body+place(150,164,target.numbers),0,.95);
}
function court(night){
 const distant=night?'#252960':'#a65175',near=night?'#131a44':'#673962';
 let body=box(0,0,300,300,0,paint('sky'),'none')+
   dot(150,120,59,night?'#ffffff14':'#ffeba257','none')+
   (night?line('M154 69A51 51 0 1 0 200 129A45 45 0 0 1 154 69Z','none',0,'#dcf7ff'):dot(150,120,51,'#fff1a7','none'));
 if(night)body+=repeat(26,i=>dot((31+i*131)%296,37+(47*i%92),i%4?.8:1.55,'#ffffe4','none'));
 else body+=line('M-6 75h68m-17 8h52M188 49h32m13 0h8M120 102h52M143 111h47','#fff7cc99',3);
 for(let i=0;i<14;i++){
  const x=i*24-8,y=123+(i*53%65);
  body+=box(x,y,25,100,1,distant,'none')+repeat(6,k=>box(x+6+9*(k%2),y+7+10*(k>>1),4,5,0,k%3?'#ffc766':'#dfaaae','none'));
  if(i%3===0)body+=line('M'+(x+10)+' '+y+'v-14',distant,2)+dot(x+10,y-14,1.7,'#ffb486','none');
 }
 body+=repeat(13,i=>box(i*25,161+i*7%22,26,60,0,near,'none'))+
  repeat(10,i=>place(i*30,179,line('M0 0L30 31M0 31L30 0','#a2bdd44d',1.2)))+
  line('M0 178H300M0 207H300',ink,3)+repeat(16,i=>line('M'+i*20+' 178v35',ink,1.5))+
  repeat(6,i=>box(5+i*50,206,35,2.5,1.2,night?'#77dcff':'#ffce87','none'))+
  box(0,212,300,88,0,paint('floor'),ink,2)+
  repeat(11,i=>line('M'+i*30+' 213l'+(i-5)*7+' 41','#461c522e',1.3))+
  line('M105 214H189M116 217H168M128 225H186M104 228H145M133 237H165',night?'#fceaff44':'#fff3ad73',2.4)+
  line('M0 221H300M0 249H300M117 212Q191 223 160 249M184 212L201 249H300',paper,2)+
  line('M250 213V249M226 213L239 249M275 213L260 249','#ffffff21',5)+
  line('M204 224h10M202 230h12M206 236h11M209 242h9',paper,1.8)+
  line('M43 235h8m-4-4v8M67 243h5M9 233h7','#ffe9b657',1.5);
 body+=night?repeat(3,i=>spark(50+i*74,68-(i%2)*18,.42,paper)):
  repeat(3,i=>place(46+i*18,53+(i===1?-8:3),line('M-7-2Q-2-2 0 2Q2-2 7-2',near,1.7),-12,i===1?1:.7));
 body+=oval(275,230,20,4)+box(272,92,9,136,3,paint('dark'))+
  line('M275 142V217','#8b9ccb',1.8)+box(267,200,19,28,4,paint('dark'),ink,1.7)+
  line('M271 213l5-4 6 4M271 219l5-4 6 4',night?'#77dcff':'#ffce87',2)+
  joint('backstop',box(259,49,26,91,5,paint('steel'),ink,2.5)+box(257,49,20,91,4,'#deeffc')+
  line('M261 67l12-10M261 76l12-10',paper,3)+box(260,80,13,32,1,'none','#ee634c',3)+
  line('M262 115H228',ink,6));
 return body;
}
const cities=[court(false),court(true)];
const arcY=t=>215-103*t-418*t*(1-t);
// Статический след остаётся и на втором телефоне, даже если получатель
// отключил анимации или вернулся к игре уже после броска.
function lastPath(p,points){
 const path='M'+points.map(([x,y])=>Math.round(x)+' '+Math.round(y)).join('L');
 return joint('current arc-last',dashed(line(path,ink,3.8)+line(path,teams[p],2.2),'1 8'));
}
function basketPath(s){
 // Радиус мяча 14,6, передняя грань щита x=257. При дальнем броске
 // траектория меняется в точке контакта, а не в центре щита.
 const goal=s.x+s.dx,wall=goal>248,rim=goal>=203&&goal<236;
 const impact=wall?(s.pts?13:11):rim?15:16;
 const hit=wall?242:rim?(s.pts?225:211):Math.min(goal,242);
 const path=list(impact+1).map(i=>[s.x+(hit-s.x)*i/impact,arcY(i/16)]);
 if(wall){
  const speed=s.pts?2.3:10+(goal-257)*.045;
  for(let i=impact+1;i<=16;i++)path.push([242-(i-impact)*speed,arcY(i/16)]);
 }else if(rim){
  const y=path[impact][1],dx=s.pts?17:-23;
  for(let i=1;i<=5;i++){
   const t=i/5;
   path.push([hit+t*dx,y+(112-y)*t-82*t*(1-t)]);
  }
 }
 return {path,wall,rim,impact};
}
function drawHoops(m,aim,active){
 const s=m.shot,x=aim.watch||m.finished?s.x:origin(m,m.seq>>1),ideal=(242-x-68)/3;
 const shot=s&&basketPath(s);
 const mark=v=>24+4*v;
 let body=cities[+aim.night];
 if(s)body+=lastPath(s.p,shot.path.slice(2));
 if(!m.finished&&!aim.watch)body+=joint('guide',oval(x,234,20,4)+place(x,215,basketBall(paint('ball')),-16,.73)+
  repeat(5,i=>{
   const t=.055+.042*i;
   return dot(x+(242-x)*t,arcY(t),2.6-i*.2,paper,ink,1);
  }));
 if(m.finished||aim.watch){
  const end=shot.path.at(-1);
  body+=joint('current',oval(x,234,17,3)+place(x,215,basketBall(paint('ball')),31,.73)+
   dot(end[0],end[1],5,teams[s.p],ink,1.8));
 }
 if(s){
  body+=joint('shadow',oval(0,235,17,3.8))+
   repeat(3,i=>joint('trail arc-trail-'+i,dot(0,0,9-i*2.2,i?paper:gold,'none')))+
   joint('ball',place(0,0,basketBall(paint('ball')),22,.73));
  if(s.pts)body+=flare(242,112,31)+place(242,144,joint('swish',
   line('M-17-3l1 12M-11 0l1 17M16-3L15 9M10 0l-1 16','#fffbd9',2.2)+
   spark(-24,10,.5)+spark(22,16,.47,paper)))+
   joint('court-glow',repeat(6,i=>box(5+i*50,206,35,3.8,1.2,'#fffbd9','none')));
  if(shot.wall||shot.rim){
   const [u,v]=shot.path[shot.impact];
   body+=place(shot.wall?u+14:217,shot.wall?v:110,joint('contact',spark(0,0,.85)));
  }
 }
 body+=place(242,112,joint('net',net())+joint('hoop',rim()));
 if(!m.finished){
  body+=box(11,255,278,36,13,paint('dark'))+box(24,268,252,11,4,'#c7d7f0',ink,1.5)+
   repeat(17,i=>line('M'+(24+15.75*i)+' 268v'+(i%4?4:8),'#35456e80',1.3))+
   joint('target',box(mark(ideal)-22,264,44,19,5,teamPaint(1),ink,1)+box(mark(ideal)-10,264,20,19,4,paint('gold'),ink,1)+
    text(mark(ideal)-16,277,'2',10)+text(mark(ideal),278,'3',12)+text(mark(ideal)+16,277,'2',10));
  if(s&&!aim.watch)body+=place(mark(m.last),0,joint('power',line('M-6 259H6L0 267Z',ink,1.5,teams[s.p])+
   line('M0 267V286',ink,5)+line('M0 267V286',teams[s.p],2.6)));
  // На той же дистанции оставляем цветную отметку силы первого игрока.
  if(m.seq%2||aim.watch)body+=place(mark(m.last),284,joint('current',line('M-5 5L0-2 5 5Z',ink,1.5,teams[s.p])));
  if(active)body+=joint('guide',joint('meter',line('M-6 259H6L0 267Z',ink,1.5,paper)+line('M0 267V286',ink,5)+line('M0 267V286',paper,2.6)));
 }
 return body;
}

const ice=box(0,0,300,300,0,paint('ice'),'none')+
 repeat(17,i=>line('M'+(-40+25*i)+' 0l-56 300',i%3?'#ffffff64':'#ffffff4d',i%3?2:11))+
 repeat(21,i=>line(`M${(i*67)%300} ${(i*29)%300}l-9 23`,'#9cc0e433',1))+
 box(0,44,300,5,0,'#dd665f99','none')+box(0,223,300,5,0,'#dd665f99','none')+
 dot(150,115,75,paint('house'),ink,2.4)+dot(150,115,53,paper,ink,1.4)+dot(150,115,30,teamPaint(0),ink,1.4)+
 dot(150,115,10,paper,ink,1.4)+line('M0 115H300M150 0V300','#31498490',1.3)+
 repeat(4,i=>place(150,115,line('M-8-70Q-3-71 8-70','#ffffff86',2),90*i+19))+
 repeat(32,i=>place(150,115,line(i%4?'M0-74V-71':'M0-74V-67','#ecffffa6',1.4),i*11.25))+
 repeat(2,i=>place(150,115,line('M-56-38A68 68 0 0 1-27-62M-18-65L-14-66','#f3ffff73',3)+
  line('M-22-12A25 25 0 0 1-11-23','#fff4d683',2.5),180*i))+
 box(113,281,74,7,3,paint('steel'))+repeat(2,i=>place(i?264:36,181,
  repeat(6,k=>place(0,0,line('M0 0V-12M-3-8L0-5 3-8','#6fafe0',1.8),k*60))))+
 repeat(2,i=>place(i?296:4,0,box(-4,0,8,300,1,paint('steel'),ink,1.2)+repeat(4,j=>box(-4,51+j*62,8,19,1,'#365291','none'))));
function drawCurling(m,aim,active){
 const x=iceX(aim.pos,63),n=m.finished||aim.watch&&m.seq===6?6:m.seq%6;
 let body=ice;
 for(const p of [0,1]){
  const starter=m.seq>6||m.seq===6&&!aim.watch?1:0,used=Math.floor((n+(starter===p?1:0))/2);
  body+=place(p?272:28,87,box(-12,-38,24,76,11,'#13234bc7','#f2faff',1.4)+repeat(3,j=>
    place(0,23-j*23,j<used?dot(0,0,6,'#283f62','#7895b6',1):stone(teamPaint(p)),0,.72)));
 }
 if(m.shot){
  const trace=lastPath(m.shot.p,m.shot.paths.at(-1).frames);
  body+=m.seq===6&&!aim.watch?'<g opacity=".32">'+trace+'</g>':trace;
 }
 if(active)body+=joint('guide',dashed(joint('path',line('M150 263L'+x+' 35','#fff9',4.8)+line('M150 263L'+x+' 35',ink,2.5)))+
   place(150,263,stone(teamPaint(m.turn))));
 const scores=curlingPoints(m.board),order=[...m.board].sort((a,b)=>dist(a)-dist(b));
 const lead=new Set(order.slice(0,scores[0]+scores[1]));
 const best=lead.size?order[0]:null;
 const measure=best&&dist(best)>19**2?dashed(line('M150 115L'+best.x+' '+best.y,ink,3.5)+
  line('M150 115L'+best.x+' '+best.y,gold,2),'3 3')+dot(150,115,3.2,gold,ink,1.3):'';
 const halo=joint('halo',dot(0,0,15.2,'none',ink,4.4)+dot(0,0,15.2,'none',gold,2.8)+
  line('M-10-11Q-6-15-1-15',paper,1.3));
 const last=m.shot?.paths.at(-1).frames.at(-1);
 const newest=s=>last&&s.p===m.shot.p&&last[0]===s.x&&last[1]===s.y;
 body+=joint('current',measure+m.board.map(s=>place(s.x,s.y,
  (lead.has(s)?halo:'')+stone(teamPaint(s.p))+(aim.watch&&newest(s)?spark(0,-1,.54,paper):''))).join(''));
 if(m.shot){
  body+=joint('glide',line('M-6 10V23M6 10V23M0 13V32','#6eabd492',3.3)+
   line('M-6 10V23M6 10V23M0 13V32',paper,1.8));
  body+=m.shot.paths.map(s=>joint('skate',stone(teamPaint(s.p)))).join('');
  for(const s of m.shot.paths.slice(0,-1)){
   const [u,v]=s.frames[0];
   if(s.frames.some(([a,b])=>a!==u||b!==v))body+=front(u,v,16);
  }
  if(m.seq===6&&!aim.watch){
   const end=shotPosition(m).board;
   const scored=new Set([...end].sort((a,b)=>dist(a)-dist(b)).slice(0,m.bank[0]+m.bank[1]));
   body+=joint('end-rocks',end.map(s=>place(s.x,s.y,
    (scored.has(s)?halo:'')+stone(teamPaint(s.p)))).join(''));
  }
 }
 if(active)body+=joint('guide',joint('meter',dot(0,0,13,'#ffdb5b66',ink,4)+dot(0,0,13,'none',gold,2.5)+
   line('M-18 0H-8M8 0H18M0-18V-8M0 8V18',ink,1.8)+dot(0,0,3,gold,ink,1)));
 // Даже верхние камни остаются на льду после столкновения. Отводим
 // табло отдельное место, не перекрывая камни и прицел сильного броска.
 return box(0,0,300,300,0,paint('dark'),'none')+
  repeat(2,i=>place(i?293:7,0,repeat(6,j=>box(-2,43+j*43,4,34,2,paint('steel'),'none')+
   box(-2,43+j*43,4,7,2,teamPaint(i),'none'))))+
  place(13.5,33,'<g class="arc-rink" clip-path="url(#arc-ice-clip)">'+body+'</g>',0,.91);
}

const wood=box(0,0,300,300,0,paint('dark'),'none')+
 repeat(2,i=>place(i?285:15,0,box(-9,0,18,300,4,'#101c3f',ink,1)+line('M-6 0V300M6 0V300','#2d426a',2)+
  repeat(12,k=>place(0,46+22*k,line('M-4 2L0-2 4 2',k%2?'#576baf':'#95b3ff',2.2)))))+
 box(29,0,242,300,0,paint('lane'),ink,3)+
 repeat(12,i=>place(30+i*20,0,box(0,0,20,300,0,i%2?'#a8452817':'#fffad420','#76372f4d',.5)+
   line('M0 '+(60+(47*i)%185)+'h20','#b3613f70',1)+line('M14 15C8 117 18 174 11 267','#ffffff42',1)))+
 line('M30 33H270M30 202H270','#fff7cc3d',9)+
 repeat(2,i=>place(i?300:0,i?300:0,
  line('M43 39L52 39 80 258 72 258ZM59 69L64 69 84 219 80 219Z','none',0,'#fffbd832')+
  line('M43 74L45 92M47 109L52 149M65 241L69 279','#fffbd847',2),i?180:0))+
 repeat(2,i=>place(i?262:38,0,line('M0 0V300','#90332f55',5)+line('M0 0V300','#ffeda566',2)+
  repeat(5,j=>line('M0 '+(43+j*53)+'v24','#fff5c3c4',2.5))))+
 line('M30 232H270',ink,3)+repeat(7,i=>place(60+i*30,184+6*Math.abs(i-3),line('M-4 5L0-4 4 5 0 2Z',ink,1,ink)))+
 repeat(7,i=>dot(60+i*30,246,2.6,ink,'none'));
const onePin=i=>place(pins[i].x,pins[i].y+10,
 line('M-5 2Q-10 9-4 14L-2 19H5L7 14Q14 9 6 2Z','none',0,'#fffae98c')+
 line('M-1 16H5','#d84c4052',2)+oval(1,1,12,4)+pin(paint('pin')),0,.9);
function emptyPin(m,i){
 const {x,y}=pins[i];
 if(m.shot?.falls.some(f=>f.i===i))return place(x,y+5,dot(0,0,7.6,teamPaint(m.shot.p),ink,1.4)+
  line('M-3.5 0L-1 3 4-3',ink,1.9));
 return place(x,y+5,dot(0,0,6.6,'#fff6','#98684a',1.1)+line('M-2-2L2 2M2-2L-2 2','#98684a',1.4));
}
function lanePoint(a,b,i){
 const y=267-i*11,x=clamp(laneX(a,b,y),15,285);
 return [x,y];
}
function drawBowling(m,aim,active){
 const start=startX(aim.pos);
 let body=wood;
 if(m.shot){
  const {p,a,b}=m.shot;
  body+=lastPath(p,list(21).map(i=>lanePoint(a,b,i)));
 }
 body+=joint('current',pins.map((p,i)=>m.board.includes(i)?'':emptyPin(m,i)).join('')+
  [...m.board].reverse().map(onePin).join(''));
 if(m.shot){
  body+=joint('roll-shadow',oval(0,12,19,7,'#59252e50'))+joint('roll-wake',
   line('M-12 11V31M-7 19V41M7 17V28M12 12V32','#fff4cc',2.2));
  body+=[...m.shot.left].reverse().map(i=>joint('pin arc-pin-'+i,onePin(i))).join('');
  body+=joint('ball',bowlBall(teamPaint(m.shot.p)));
  if(m.shot.falls.length===m.shot.left.length)body+=flare(150,108,58)+
   repeat(3,n=>joint('lights arc-wave-'+n,repeat(2,i=>place(i?285:15,0,
    repeat(4,k=>place(0,46+22*(k+4*n),line('M-4 2L0-2 4 2',gold,3.6)))))));
 }
 if(active){
  const path=joint('meter',dashed(line('M0 0V-308',ink,3.2),'5 6')+
    line('M-6-88L0-102 6-88 0-90Z',ink,2,gold));
  // Перетаскивание и стрелки перемещают вместе шар, тень и пунктир.
  body+=joint('guide',joint('launch',place(start,267,path+oval(0,17,21,5)+bowlBall(teamPaint(m.turn)))));
 }
 return body;
}
const prompts={darts:'Яблочко +50',hoops:'Чисто +3',curling:'К центру!',bowling:'Страйк +12'};
function stage(m){
 const n=m.finished?m.seq-1:m.seq;
 if(m.id==='darts'||m.id==='hoops')return 'Бросок '+(1+(n>>1))+'/'+(m.id==='darts'?6:8);
 if(m.id==='curling')return 'Энд '+(n>5?2:1)+'  ·  '+(1+((n%6)>>1))+'/3';
 return 'Фрейм '+(m.finished?4:1+(m.frame>>1))+'/4';
}
function outcome(m){
 if(m.id==='bowling'&&m.shot?.label.startsWith('Страйк'))return 'Страйк · 12 очков';
 if(m.id==='bowling'&&m.shot?.label.startsWith('Спэр'))return 'Спэр · 11 очков';
 return m.shot?.label||prompts[m.id];
}
function resultPanel(m,canWatch=false){
 const tag=canWatch?joint('watch-tag',
  box(231,7,60,23,8,paint('dark'),ink,1.1)+line('M237 18a5.2 5.2 0 1 1 1 4M237 13v5h5',paper,1.7)+
  text(269,22.4,'Повтор',10.7,paper)):'';
 if(m.id==='curling'&&m.shot){
  // После шестого броска дом уже очищен, результат первого энда сохранён.
  const score=m.seq===6?m.bank:m.score.map((n,p)=>n-m.bank[p]);
  return box(138,5,155,27,10,canWatch?'#ccdfff':paint('dark'))+
   text(canWatch?160:179,23,m.seq%6?'Дом':'Энд '+m.seq/6,canWatch?12:14,canWatch?ink:paper)+
   joint('result',repeat(2,p=>place(canWatch?191+26*p:230+37*p,18.5,dot(0,0,11,teamPaint(p),ink,1.3)+text(0,5,score[p],14))))+tag;
 }
 let value=m.id==='bowling'&&m.second?'Осталось '+m.board.length:outcome(m);
 if(canWatch)value=value.replace(' очков','').replace('!','');
 return box(138,5,155,27,10,m.shot?teams[m.shot.p]:paper)+joint('result',text(canWatch?185:215,23,value,canWatch?12.4:14))+tag;
}
function caption(m,canWatch){
 const total=m.id==='bowling'?4:m.id==='hoops'?8:6;
 const current=m.finished?total:m.id==='bowling'?1+(m.frame>>1):1+(m.seq>>1);
 const x=105/total;
 let board=box(7,5,124,27,10,paint('dark'))+text(69,21,stage(m),14,paper)+
  repeat(total,i=>box(17+x*i,25,x-3,3,1.4,i<current?gold:'#657ba6','none'))+
  resultPanel(m,canWatch);
 if(m.shot){
  const prev={id:m.id,seq:m.seq-1,frame:m.id==='bowling'?m.frame-(m.second?0:1):0};
  board+=joint('takeoff',box(7,5,124,27,10,paint('dark'))+text(69,23,stage(prev),14,paper)+
   box(138,5,155,27,10,teams[m.shot.p])+text(215,23,m.shot.p?'Мята':'Коралл',14));
 }
 return board;
}
const translate=(x,y)=>'translate('+x+'px,'+y+'px)';
const pos=([x,y])=>({transform:translate(x,y)});
const tilt=(a,v)=>Math.atan((aimX(v)-startX(a))/120);
function gauge(id,aim,v){
 if(id==='darts')return aim.x==null?translate(150+axis(v),0):translate(0,164+axis(v));
 if(id==='curling')return translate(iceX(aim.pos,v),iceY(v));
 if(id==='bowling')return 'rotate('+tilt(aim.pos,v)+'rad)';
 return translate(24+4*v,0);
}
function getValue(id,aim,t){
 if(id!=='bowling')return Math.round(t*63);
 const angle=(1-t)*tilt(aim.pos,0)+t*tilt(aim.pos,63);
 return clamp(Math.round((startX(aim.pos)+120*Math.tan(angle)-24)/4),0,63);
}
// Направление и результат задаёт bowl(). Здесь определяем время контакта
// шара с каждой из уже сбитых кеглей и задержку удара соседней кеглей.
function pinTimes({a,b,falls}){
 const t=new Map(),start=startX(a),slope=(aimX(b)-start)/120,norm=1+slope*slope;
 for(const f of falls){
  const pin=pins[f.i],dx=pin.x-start,dy=267-pin.y;
  const side=dx-slope*dy;
  let at=Infinity;
  if(Math.abs(side)<=17){
   const reach=Math.sqrt(Math.max(0,22*22*norm-side*side));
   at=(dx*slope+dy-reach)/(norm*275);
  }
  for(const g of falls){
   const parent=pins[g.i],dir=(pin.x-parent.x)/20;
   if(t.has(g.i)&&pin.r===parent.r+1&&Math.abs(dir)===1&&(g.fan||g.side===dir)){
    at=Math.min(at,t.get(g.i)+.084);
   }
  }
  t.set(f.i,Math.min(.7,at));
 }
 return t;
}

function animateShot(table,m){
 const {id,shot:s}=m;
 const end=id==='curling'&&m.seq===6&&!!table.querySelector?.('.arc-end-rocks');
 const duration={darts:535,curling:end?1280:1080,hoops:1030,bowling:980}[id];
 const run=(cls,frames)=>table.querySelectorAll('.arc-'+cls).forEach(el=>el.animate(frames,{duration}));
 const fade=[{opacity:0},{opacity:0,offset:.87},{opacity:1}];
 run('guide',fade);run('current',fade);
 const basket=id==='hoops'&&basketPath(s);
 const flash=id==='darts'?.52:basket?(basket.path.length-1)/28:id==='curling'?.79:.68;
 run('takeoff',[{opacity:1},{opacity:1,offset:flash-.04},{opacity:0,offset:flash+.05},{opacity:0}]);
 run('flare',[{opacity:0},{opacity:0,transform:'scale(.64)',offset:flash},{opacity:1,transform:'scale(1)',offset:flash+.09},{opacity:0,transform:'scale(1.34)'}]);
 run('result',[{transform:'none'},{transform:'none',offset:flash},{transform:'translateY(-2px)',offset:flash+.12},{transform:'none'}]);
 if(id==='darts'){
  run('spent',[{opacity:1},{opacity:1,offset:.46},{opacity:0,offset:.7},{opacity:0}]);
  run('burst',[{opacity:0},{opacity:0,transform:'scale(.33) rotate(-16deg)',offset:.52},
   {opacity:1,transform:'scale(.94) rotate(-3deg)',offset:.71},{opacity:0,transform:'scale(1.42) rotate(8deg)'}]);
  run('zone',[{opacity:0},{opacity:0,offset:.49},{opacity:1,offset:.61},{opacity:.4,offset:.76},{opacity:1}]);
  const flight=(t,angle,k)=>translate(-s.x*t,(179-s.y)*t-45*t*(1-t))+' rotate('+angle+'deg) scale('+k+')';
  run('dart',[{transform:flight(1,28,2.4),easing:'cubic-bezier(.15,.24,.68,.85)'},
   {transform:flight(.37,13,1.38),offset:.25},{transform:flight(0,0,1),offset:.52},
   {transform:'rotate(9deg)',offset:.61},{transform:'rotate(-5deg)',offset:.73},
   {transform:'rotate(2deg)',offset:.84},{transform:'none'}]);
 }
 if(basket){
  const {path:points,wall,rim,impact}=basket,at=impact/28;
  // Пока мяч в воздухе, шкала ещё относится к броску из прошлой точки.
  // Сдвигаем цель только после того, как оба игрока увидели попадание.
  if(!m.finished&&m.seq%2===0&&!table.classList?.contains('arc-record')){
   const from=translate((origin(m,m.seq>>1)-s.x)*4/3,0);
   run('target',[{transform:from},{transform:from,offset:.77,easing:'ease-in-out'},{transform:'none'}]);
  }
  run('power',[{opacity:1},{opacity:1,offset:.7},{opacity:0,offset:.82},{opacity:0}]);
  if(wall||rim){
   run(wall?'backstop':'hoop',[{transform:'none'},{transform:'none',offset:at},
    {transform:wall?'translateX(3px)':'translateY(3px)',offset:at+.04},{transform:'none',offset:at+.13},{transform:'none'}]);
   run('contact',[{opacity:0},{opacity:0,transform:'scale(.5)',offset:at},
    {opacity:1,transform:'scale(1.1)',offset:at+.03},{opacity:0,transform:'scale(1.6)',offset:at+.13},{opacity:0}]);
  }
  const landing=points.at(-1),fall=25-points.length;
  for(let i=1;i<=fall;i++){
   const t=i/fall,dx=s.pts?242-landing[0]:wall||rim?-38:31;
   points.push([landing[0]+dx*t,112+103*t*(.83+.17*t)]);
  }
  const last=points.at(-1);
  for(let i=1;i<=4;i++)points.push([last[0]+(s.pts?-3:5)*i,215-4*i*(4-i)]);
  run('shadow',points.map(([x,y],i)=>({transform:translate(x,0)+' scaleX('+(y/270+.25)+')',opacity:i===28?0:1})));
  for(let k=0;k<3;k++)run('trail-'+k,points.map((p,i)=>({
   ...pos(points[Math.max(0,i-k-2)]),opacity:i>k+2&&i<16?.48-k*.12:0
  })));
  run('ball',points.map((p,i)=>({transform:pos(p).transform+' rotate('+(i*14)+'deg)',opacity:i===28?0:1})));
  if(s.pts){
   run('court-glow',[{opacity:0},{opacity:0,offset:flash},{opacity:1,offset:flash+.09},{opacity:0}]);
   run('net',[{transform:'none'},{transform:'none',offset:flash},
    {transform:'scale(.86,1.39)',offset:flash+.08},{transform:'scale(1.04,.94)',offset:flash+.17},{transform:'none'}]);
   run('swish',[{opacity:0},{opacity:0,transform:'translateY(-8px)',offset:flash+.04},
    {opacity:1,transform:'translateY(1px)',offset:flash+.12},{opacity:0,transform:'translateY(17px)'}]);
  }
 }
 if(id==='curling'){
  const stop=end?.72:1;
  const thrown=s.paths.at(-1).frames;
  run('glide',thrown.map(([x,y],i)=>{
   const prev=thrown[Math.max(0,i-1)],dx=x-prev[0],dy=y-prev[1],speed=Math.min(1,Math.hypot(dx,dy)/13);
   return {offset:stop*i/24,transform:translate(x,y)+' rotate('+Math.atan2(dx,-dy)+'rad) scaleY('+(speed*.6+.4)+')',
    opacity:i===24?0:speed};
  }));
  table.querySelectorAll('.arc-skate').forEach((el,k)=>{
   const frames=s.paths[k].frames;
   const moved=frames.findIndex(([x,y])=>x!==frames[0][0]||y!==frames[0][1]);
   el.animate(frames.map((p,i)=>{
    const spin=k===s.paths.length-1?i*(48-i)/3:moved>0?Math.max(0,i-moved)*(k%2?3:-3):0;
    return {transform:pos(p).transform+' rotate('+spin+'deg)',opacity:i===24?0:1,offset:i/24};
   }),{duration:duration*stop});
  });
  if(end)run('end-rocks',[{opacity:0},{opacity:0,offset:stop-.04},{opacity:1,offset:stop},
   {opacity:1,offset:.87},{opacity:0,offset:.97},{opacity:0}]);
  run('halo',[{opacity:0,transform:'scale(1.45)'},{opacity:0,transform:'scale(1.45)',offset:stop*.8},
   {opacity:1,transform:'scale(.98)',offset:stop*.95},{opacity:1,transform:'scale(1)'}]);
  const moving=s.paths.slice(0,-1).map(path=>path.frames.findIndex(([a,b])=>a!==path.frames[0][0]||b!==path.frames[0][1])).filter(i=>i>0);
  table.querySelectorAll('.arc-ring').forEach((el,k)=>{
   const at=Math.min(.81,stop*(moving[k]||1)/24);
   el.animate([{opacity:0},{opacity:0,transform:'scale(.65) rotate(-8deg)',offset:at},
    {opacity:1,transform:'scale(1) rotate(0deg)',offset:at+.04},
    {opacity:0,transform:'scale(1.48) rotate(6deg)',offset:at+.18},{opacity:0}],{duration});
  });
 }
 if(id==='bowling'){
  const {a,b}=s,times=pinTimes(s);
  for(let n=0;n<3;n++){
   const at=.69-n*.09;
   run('wave-'+n,[{opacity:0},{opacity:0,offset:at},{opacity:1,offset:at+.1},{opacity:0,offset:at+.31}]);
  }
  const positions=list(26).map(i=>{
   const [x,y]=lanePoint(a,b,i),gutter=clamp((Math.abs(x-150)-119)/16,0,1);
   return {x,y,k:1-.34*gutter,alpha:i>22?(25-i)/3:1};
  });
  run('ball',positions.map(({x,y,k,alpha},i)=>({
   transform:translate(x,y)+' rotate('+(i*19)+'deg) scale('+k+')',opacity:alpha
  })));
  run('roll-shadow',positions.map(({x,y,k,alpha})=>({transform:translate(x,y)+' scale('+k+')',opacity:alpha})));
  run('roll-wake',positions.map(({x,y,k},i)=>({
   transform:translate(x,y)+' rotate('+tilt(a,b)+'rad)',opacity:k===1&&i>1&&i<12?.68:0
  })));
  for(const i of s.left){
   const f=s.falls.find(h=>h.i===i),pin=pins[i],t=times.get(i);
   const o=pin.x+'px '+pin.y+'px',sign=f?.side||(b<32?-1:1);
   const kick=(delay,x,y,angle,opacity)=>({offset:t+delay,transformOrigin:o,opacity,
    transform:translate(x*sign,y)+' rotate('+sign*angle+'deg)'});
   run('pin-'+i,f?[{opacity:1,transform:'none',transformOrigin:o},{opacity:1,transform:'none',transformOrigin:o,offset:t},
    kick(.04,6,-14,19,1),kick(.11,20,-28,57,1),kick(.2,32+i%3*3,-37,104,.45),
    kick(.28,45+i%3*5,-35,145,0),{opacity:0}]:
    [{opacity:1},{opacity:1,offset:.87},{opacity:0}]);
  }
 }
}
const scenes={darts:drawDarts,hoops:drawHoops,curling:drawCurling,bowling:drawBowling};
// На момент смены фрейма кегли уже выставлены заново, на старте следующего
// энда лёд уже чист. Для повтора нужен кадр ДО смены, без отката Match.
function shotPosition(m){
 const s=m.shot;
 if(m.id==='bowling'){
  const left=s.left.filter(i=>!s.falls.some(f=>f.i===i));
  return {...m,board:left,second:false};
 }
 if(m.id==='curling'&&m.seq===6){
  const copy={...m,turn:s.p,board:s.paths.slice(0,-1).map(({p,frames})=>({p,x:frames[0][0],y:frames[0][1]}))};
  slide(copy,m.last);
  return copy;
 }
 return m;
}
function replayTitle(ctx,m){
 const who=ctx.local?(m.shot.p?'Мята':'Коралл'):m.shot.p===(ctx.side^m.x)?'Вы':ctx.training?'Бот':'Друг';
 return box(7,5,124,27,10,paint('dark'))+dot(20,18.5,6,teamPaint(m.shot.p),ink,1.3)+text(76,23,'Повтор · '+who,12.5,paper);
}
function replayHint(m){
 const s=m.shot;
 if(m.id==='bowling')return 'Фрейм '+(1+((m.frame-(m.second?0:1))>>1))+' · сбито '+s.falls.length+' из '+s.left.length;
 if(m.id==='curling')return 'Энд '+Math.ceil(m.seq/6)+' · камень '+(1+((m.seq-1)%6>>1))+' из 3';
 if(m.id==='hoops')return 'Сила '+m.last+' · цель '+((242-s.x-68)/3);
 const n=Math.ceil(m.seq/2);
 return 'Бросок '+n+' из '+(m.id==='hoops'?8:6)+' · '+s.label;
}
const labels={darts:'Остановить',hoops:'Бросить',curling:'Пустить',bowling:'Катить'};
const arrow=side=>`<svg viewBox="0 0 24 24" aria-hidden="true">${line(side?'M4 12H20M13 5L20 12 13 19':'M20 12H4M11 5L4 12 11 19',ink,2.7)}</svg>`;
const hints={darts:'Поймайте вертикальную линию',hoops:'Цельтесь в золотую зону',curling:'Ведите по льду для прицела',bowling:'Сдвиньте шар по дорожке'};
const manualHints={darts:'Сдвиньте прицел влево или вправо',hoops:'Задайте силу ползунком',curling:'Ползунок задаёт силу',bowling:'Ползунок задаёт направление'};
export function render({ctx,m,table,aid,hint,wait,lock,play,redraw,fresh}){
 const {id}=m,key=id+'/'+m.round+'/'+m.seq,active=!lock&&!m.finished&&!wait;
 const steer=id==='bowling'||id==='curling';
 const root=table.ownerDocument?.documentElement;
 const still=root?.classList.contains('still')||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(ctx.arcAim?.key!==key)ctx.arcAim={key,pos:id==='curling'?32:10+variant(m,m.seq)%44,x:null,v:12};
 const aim=ctx.arcAim,second=id==='darts'&&aim.x!=null;
 aim.night=root?.dataset?.theme==='night';
 table.className='table arc-board arc-'+id+(active&&steer?' arc-touch':'');
 const body=scenes[id](m,aim,active);
 const report=m.shot?(m.shot.p?'Мята':'Коралл')+' · '+outcome(m):prompts[id];
 const canWatch=!!m.shot&&!m.finished&&!ctx.stale;
 const watchButton=canWatch?'<button type="button" class="arc-watch" aria-label="Повтор последнего броска. '+report+'"></button>':'';
 table.innerHTML=`<svg class="arc-field" role="img" aria-label="${stage(m)}. ${report}" viewBox="0 0 300 300" stroke-linecap="round" stroke-linejoin="round">${definitions(aim.night)+joint('live',body+caption(m,canWatch))}</svg>${watchButton}`;
 const meter=table.querySelector('.arc-meter');
 const manual=still||!meter?.getAnimations;
 const button=(code,label,aria=label)=>`<button type="button" class="arc-key arc-${code}" data-play="${code}" aria-label="${aria}" ${active?'':'disabled'}>${label}</button>`;
 let menu=button('throw',second?'Бросить':labels[id]);
 if(manual&&active)menu=`<input type="range" min="0" max="63" value="${aim.v}" aria-label="${id==='darts'?(second?'Высота':'По горизонтали'):id==='bowling'?'Направление':'Сила'}" class="arc-range">`+menu;
 if(steer)menu=button('left',arrow(false),'Сдвинуть влево')+menu+button('right',arrow(true),'Сдвинуть вправо');
 aid.innerHTML=m.finished?'':'<div class="arc-keys">'+menu+'</div>';
 const tip=second?(manual?'Выберите высоту ползунком':'Теперь остановите по высоте'):m.second?'Сбейте оставшиеся кегли':manual?manualHints[id]:hints[id];
 hint.textContent=m.finished?'Итог · '+m.score.join(' : '):ctx.stale?'Восстанавливаем связь…':wait?(ctx.training?'Ход бота':'Ход соперника'):tip;
 let flying=false,watching=false;
 const currentShot=()=>!ctx.closed&&!ctx.stale&&ctx.arcAim===aim&&key===id+'/'+m.round+'/'+m.seq;
 const inTurn=()=>active&&!flying&&!watching&&currentShot();
 function pointGauge(){
  if(manual)meter.style.transform=gauge(id,aim,aim.v);
  else{
   meter.style.setProperty('--arc-from',gauge(id,aim,0));
   meter.style.setProperty('--arc-to',gauge(id,aim,63));
  }
 }
 // Положение меняем прямо на льду и дорожке. Перерисовка всей доски
 // при каждом движении пальца перезапускала шкалу выбора силы и угла.
 function steerTo(pos){
  aim.pos=clamp(Math.round(pos),0,63);
  if(id==='curling')table.querySelectorAll('.arc-path path').forEach(path=>path.setAttribute?.('d','M150 263L'+iceX(aim.pos,63)+' 35'));
  else table.querySelector('.arc-launch > g')?.setAttribute?.('transform',`translate(${startX(aim.pos)} 267)`);
  pointGauge();
 }
 if(active&&meter){
  pointGauge();
  if(manual){
   const range=aid.querySelector('.arc-range');
   let initial=null;
   range.onpointerdown=e=>{
    if(inTurn()&&e.isPrimary)initial={id:e.pointerId,v:aim.v};
   };
   range.onpointerup=e=>{if(initial?.id===e.pointerId)initial=null};
   range.onpointercancel=e=>{
    if(!initial||e.pointerId!==initial.id||!inTurn())return;
    range.value=String(aim.v=initial.v);
    initial=null;
    pointGauge();
   };
   range.oninput=e=>{
    if(inTurn()){aim.v=Number(e.target.value);pointGauge()}
   };
  }else{
   meter.style.setProperty('--arc-speed',(id==='curling'?1500:id==='darts'?1320:id==='hoops'?1110:1580)+'ms');
   meter.style.setProperty('--arc-start',-(100+variant(m,m.seq+(second?12:0))%880)+'ms');
   meter.classList.add('arc-sweep');
  }
 }
 const sweep=()=>manual?null:meter?.getAnimations?.()[0];
 const readMark=()=>{
  const t=sweep()?.effect.getComputedTiming().progress;
  return manual||t==null?aim.v:getValue(id,aim,t);
 };
 const inside=(el,e)=>{
  const r=el.getBoundingClientRect();
  return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
 };
 // Прицел останавливается сразу под пальцем. Отпускание за пределами
 // кнопки снимает фиксацию, в том числе при неявном захвате на телефонах.
 const submit=aid.querySelector('.arc-throw');
 let pressed=null,cancelled=false;
 if(active&&submit){
  submit.onpointerdown=e=>{
   if(!inTurn()||!e.isPrimary||e.button>0||submit.disabled)return;
   cancelled=false;
   pressed={id:e.pointerId,v:readMark(),pos:aim.pos};
   submit.setPointerCapture?.(e.pointerId);
   const animation=sweep();
   if(animation?.pause){
    // WAAPI завершает паузу в следующем кадре. Сохраняем именно тот
    // кадр, по которому определено значение, даже на медленном экране.
    const time=animation.currentTime;
    animation.pause();
    if(time!=null)animation.currentTime=time;
   }
  };
  const cancel=e=>{
   if(!pressed||e&&e.pointerId!==pressed.id)return;
   cancelled=!!e;
   pressed=null;
   sweep()?.play?.();
  };
  submit.onpointercancel=cancel;
  submit.onlostpointercapture=e=>{if(!pressed?.released)cancel(e)};
  submit.onpointerup=e=>{
   if(!pressed||e.pointerId!==pressed.id)return;
   if(!inside(submit,e)){cancel(e);return}
   pressed.released=true;
   sweep()?.play?.();
  };
 }
 aid.onclick=e=>{
  const btn=e.target.closest('button[data-play]');
  if(!btn||btn.disabled||!inTurn())return;
  const code=btn.dataset.play;
  if(steer&&(code==='left'||code==='right')){steerTo(aim.pos+(code==='left'?-4:4));return}
  if(code!=='throw')return;
  if(e.detail>0&&cancelled)return;
  const v=e.detail===0?readMark():pressed?.v??readMark();
  const pos=e.detail===0?aim.pos:pressed?.pos??aim.pos;
  pressed=null;
  if(id==='darts'&&!second){aim.x=v;aim.v=12;redraw();return}
  play(id==='hoops'?v:(id==='darts'?aim.x:pos)+64*v);
 };
 if(steer&&active){
  const steerAt=e=>{
   if(!inTurn())return;
   // Координаты отсчитываются внутри SVG, без рамки доски. Для короткого
   // броска луч пересекает ближайшую отметку в 39 единицах от старта.
   const field=id==='curling'?'.arc-rink > rect':'.arc-field';
   const rect=table.querySelector(field)?.getBoundingClientRect?.()||table.getBoundingClientRect();
   const x=(e.clientX-rect.left)*300/rect.width,y=(e.clientY-rect.top)*300/rect.height;
   const distance=263-clamp(y,iceY(63),iceY(0));
   steerTo(id==='curling'?32+(x-150)*148/(3*distance):(x-55)/3);
  };
  let drag=null;
  const endDrag=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const initial=drag.pos;
   drag=null;
   if(!inTurn())return;
   if(e.type==='pointerup'&&inside(table,e))steerAt(e);
   else steerTo(initial);
  };
  // Синтетический click после pointerup иногда несёт начальные координаты.
  table.onclick=e=>{if(!e.detail)steerAt(e)};
  table.onpointerdown=e=>{
   if(!inTurn()||!e.isPrimary||e.button>0||drag||pressed)return;
   drag={id:e.pointerId,pos:aim.pos};
   table.setPointerCapture?.(e.pointerId);
   table.addEventListener?.('lostpointercapture',endDrag,{once:true});
   steerAt(e);
  };
  table.onpointermove=e=>{if(drag?.id===e.pointerId)steerAt(e)};
  table.onpointerup=table.onpointercancel=endDrag;
 }
 if(fresh&&m.shot&&!still&&table.animate){
  animateShot(table,m);
  const motion=active&&table.querySelector('.arc-guide')?.getAnimations?.()[0];
  if(motion?.finished){
   // Пока предыдущий бросок закрывает прицел, повторный тап не расходует
   // следующую попытку. Отключение привязано к анимации, без таймеров.
   const controls=aid.querySelectorAll('button,input');
   flying=true;
   const current=sweep();
   current?.pause?.();
   controls.forEach(el=>el.disabled=true);
   const unlock=()=>{
    flying=false;
    if(!currentShot()||submit?.isConnected===false)return;
    if(!watching)current?.play?.();
    controls.forEach(el=>el.disabled=false);
   };
   motion.finished.then(unlock,unlock);
  }
 }
 // Без анимации кнопка следующего игрока оказывается под тем же пальцем.
 // После первого нажатия в дартсе на её месте также сразу появляется вторая.
 // На короткое время блокируем лишь бросок, прицел уже можно настраивать.
 if(active&&!flying&&submit?.ownerDocument&&(fresh||second)){
  submit.disabled=true;
  setTimeout(()=>{if(submit.isConnected&&currentShot())submit.disabled=false},second?140:240);
 }
 if(canWatch&&table.ownerDocument?.createElementNS){
  const watch=table.querySelector('.arc-watch'),field=table.querySelector('.arc-field'),live=table.querySelector('.arc-live');
  const keys=aid.querySelector('.arc-keys'),motion=!still&&!!table.animate;
  const original=hint.textContent,title=field.getAttribute('aria-label');
  const frame=table.ownerDocument.createElementNS('http://www.w3.org/2000/svg','g');
  frame.setAttribute('class','arc-record');
  const replay=()=>{
   if(!currentShot()||!watching)return;
   const pos=shotPosition(m);
   frame.innerHTML=scenes[id](pos,{...aim,watch:true},false)+replayTitle(ctx,m)+resultPanel(pos);
   if(motion)animateShot(frame,pos);
  };
  const back=()=>{
   if(!watching||!watch.isConnected)return;
   watching=false;
   frame.remove();
   live.removeAttribute('visibility');
   field.setAttribute('aria-label',title);
   watch.hidden=false;
   keys.classList.remove('arc-watching');
   keys.querySelectorAll('.arc-back,.arc-repeat').forEach(el=>el.remove());
   keys.onkeydown=null;
   hint.textContent=original;
   sweep()?.play();
   watch.focus({preventScroll:true});
  };
  watch.onpointerdown=e=>e.stopPropagation();
  watch.onclick=e=>{
   e.stopPropagation();
   if(!currentShot()||watching||pressed)return;
   // Кнопка повтора появляется в момент попадания, когда анимация
   // отскока ещё может идти. При повторе завершаем только эту анимацию.
   if(flying)for(const a of live.getAnimations({subtree:true})){
    if(a.effect.getTiming().iterations!==Infinity)a.finish();
   }
   watching=true;
   sweep()?.pause();
   field.append(frame);
   live.setAttribute('visibility','hidden');
   watch.hidden=true;
   hint.textContent=replayHint(m);
   field.setAttribute('aria-label','Повтор. '+report+'. '+hint.textContent);
   keys.classList.add('arc-watching');
   keys.insertAdjacentHTML('beforeend',(motion?'<button type="button" class="arc-key arc-repeat">Ещё раз</button>':'')+
    '<button type="button" class="arc-key arc-back">К игре</button>');
   const close=keys.querySelector('.arc-back');
   if(motion)keys.querySelector('.arc-repeat').onclick=()=>{
    replay();
    // В Safari касание кнопки не сохраняет клавиатурный фокус в панели.
    close.focus({preventScroll:true});
   };
   close.onclick=back;
   keys.onkeydown=ev=>{if(ev.key==='Escape')back()};
   close.focus({preventScroll:true});
   replay();
  };
 }
}
