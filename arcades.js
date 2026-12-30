/* Обе стороны воспроизводят бросок по одному числу. Время нажатия и ход
   местного прицела в историю не входят. Для двух координат хватает 6 + 6 бит. */
export const info={
 darts:['Дартс','Аркады','1–3 мин','Наберите больше очков за шесть дротиков.',
  'Сначала остановите вертикальную линию, затем горизонтальную. Дротик попадёт в точку их пересечения.',
  'Число на краю задаёт цену сектора. Узкое внешнее кольцо удваивает её, внутреннее утраивает. Зелёный центр даёт 25 очков, красное яблочко — 50. За краем мишени очков нет.'],
 hoops:['Баскетбол','Аркады','1–2 мин','У каждого по восемь бросков с разных дистанций.',
  'Бросайте, когда бегунок окажется в зелёной зоне. Золотая середина даёт 3 очка за чистый бросок, зелёные края — 2 за попадание с отскоком. Чем дальше мяч от кольца, тем больше силы нужно. Оба игрока бросают с одной позиции, затем она меняется.'],
 curling:['Кёрлинг','Аркады','2–4 мин','Подведите свои камни ближе к центру дома.',
  'Коснитесь льда или используйте стрелки, чтобы задать направление. Пунктир показывает путь. Нажмите «Пустить», когда прицел окажется в нужной точке. Чем дальше он от старта, тем сильнее бросок. Можно выбивать и подталкивать другие камни.',
  'Игра состоит из двух эндов по три камня у каждого. Во втором энде первым играет Мята. В доме учитываются камни, касающиеся большого круга. За каждый свой камень ближе к центру, чем лучший камень соперника, вы получаете очко. Счёт на табло меняется после каждого броска.'],
 bowling:['Боулинг','Аркады','2–4 мин','Сбейте больше кеглей за четыре фрейма.',
  'Коснитесь дорожки или нажмите стрелку, чтобы сместить шар. Направление меняется само. Бросайте, когда пунктир укажет на цель. Для страйка попробуйте попасть между первой кеглей и одной из двух за ней.',
  'Во фрейме до двух бросков подряд. Каждая кегля стоит одно очко. Все десять первым броском — страйк и ещё 2 очка, за два броска — спэр и ещё 1 очко.']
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
function dartHit(x,y){
 const d=x*x+y*y;
 if(d>112**2)return [0,'Мимо'];
 if(d<=8**2)return [50,'Яблочко! +50'];
 if(d<=17**2)return [25,'Центр +25'];
 const projection=rays.map((t,i)=>x*t-y*rays[(i+5)%20]);
 const v=sectors[projection.indexOf(Math.max(...projection))];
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
const dart=col=>line('M0 0H44',ink,4)+box(9,-3,20,6,3,gold)+line('M36 0L45-11H59L54 0 59 11H45Z',ink,2,col)+line('M36 0H54')+line('M14-2V2M18-2V2M22-2V2',ink,1.3);
const basketBall=()=>dot(0,0,20,orange)+line('M-19 0H19M0-19V19M-14-14Q-2 0-14 14M14-14Q2 0 14 14',ink,1.7)+line('M-15-6Q-13-12-7-15',paper,2.8)+line('M16 5Q12 15 3 16','#16265333',3);
const net=()=>line('M-21 1L-14 31 14 31 21 1M-19 4L5 31M-8 2L15 27M4 1L17 16M19 4L-5 31M8 2L-15 27M-4 1L-17 16',ink,3.8)+line('M-21 1L-14 31 14 31 21 1M-19 4L5 31M-8 2L15 27M4 1L17 16M19 4L-5 31M8 2L-15 27M-4 1L-17 16',paper,2.2);
const rim=()=>box(-25,-3,50,6,3,teams[0],ink,2.3);
const stone=col=>dot(0,1.5,12,ink,ink,1.5)+dot(0,0,12,'#bacce4',ink,1.6)+dot(0,0,9.2,col,ink,1.4)+box(-6,-2,12,4,2,paper,ink,1.5)+line('M-8-5L-5-8',paper,1.7);
const pin=()=>line('M-5 0Q-11-8-6-16Q-2-23-4-29C-9-42 9-42 4-29Q2-23 6-16Q11-8 5 0Z',ink,2,paper)+line('M-3-24H3M-3-20H3','#ea4a44',2.4)+line('M4-12Q6-7 3-4','#b9ceee',2);
const bowlBall=col=>dot(0,0,18,col)+line('M-13-7Q-12-11-7-13',paper,2.3)+line('M14 4Q11 12 3 14','#16265345',3)+dot(-4,-6,2.6,ink,'none')+dot(4,-6,2.6,ink,'none')+dot(0,1,2.6,ink,'none');
export const colors={darts:'#ffd89d',hoops:'#b0e5fc',curling:'#b2eeed',bowling:'#d8c6ff'};
export const covers={
 darts:oval(107,136,68,6)+place(105,79,dot(0,4,57,ink)+dot(0,0,57,paper,ink,3)+dot(0,0,47,teams[0],ink,3)+dot(0,0,34,paper,ink,3)+dot(0,0,23,teams[0],ink,3)+dot(0,0,11,gold,ink,3),-10)+place(105,79,dart(teams[1]),-29,1.75)+spark(34,54,.9,paper)+spark(182,107)+line('M178 68L197 57M185 75L193 71',ink,3),
 hoops:oval(128,133,61,6)+place(145,72,box(-35,-29,72,33,6,paper)+box(-14,-14,28,15,2,'none',teams[0],2.7)+net()+rim(),8,1.66)+place(89,59,basketBall(),-22,1.92)+line('M42 96L55 87M54 103L61 98',ink,3)+spark(46,27,.87)+spark(200,111,.83,paper),
 curling:oval(125,103,91,36,ink)+oval(125,101,88,34,blue)+oval(125,101,67,25,paper)+oval(125,101,43,16,teams[0])+oval(125,101,18,6,paper)+place(134,81,box(-44,-16,88,38,16,'#a5badb',ink,3)+box(-44,-5,88,12,6,ink)+box(-41,-21,82,24,12,'#e1edfc',ink,3)+box(-32,-26,64,20,10,teams[0],ink,3)+line('M-5-21V-34H22',ink,11)+line('M-5-21V-34H22',teams[0],5)+line('M-21-19H-15',paper,4),9,1.19)+line('M34 38L71 53M50 32L78 45M33 53L60 63',ink,3)+spark(200,49)+spark(48,117,.75,paper),
 bowling:oval(128,133,79,6)+place(83,116,pin(),-26,2.15)+place(159,119,pin(),31,2.15)+place(119,103,pin(),5,2.21)+place(111,101,bowlBall(lilac),-16,2.02)+spark(74,27,.75,paper)+spark(200,112,.83)+line('M151 43L160 29M159 48L170 38',ink,3)
};

function targetFace(){
 let body=dot(0,3,131,'#131d48')+dot(0,0,131,ink),numbers='';
 const pt=(i,r)=>[Math.sin(i*Math.PI/10)*r,-Math.cos(i*Math.PI/10)*r].map(x=>x.toFixed(2)).join(' ');
 for(const [i,n] of sectors.entries()){
  const shade=i%2?'#fdf2d7':'#283a67',accent=teams[i%2];
  for(const [r,c] of [[112,accent],[102,shade],[72,accent],[62,shade]]){
   body+=line('M0 0L'+pt(i-.5,r)+'A'+r+' '+r+' 0 0 1 '+pt(i+.5,r)+'Z','#7e8ba6',.72,c);
  }
  const [x,y]=pt(i,121).split(' ');
  numbers+=text(x,+y+4.5,n,14,paper);
 }
 return {face:body+dot(0,0,17,teams[1])+dot(0,0,8,teams[0]),numbers:joint('numbers',numbers)};
}
const target=targetFace();
const cursor=(d)=>line(d,ink,5)+line(d,gold,2.5);
function drawDarts(m,aim,active){
 const s=m.shot;
 let body=place(150,164,target.face);
 if(s)body+=place(150+s.x,164+s.y,joint('dart',dot(0,0,4,paper)+place(0,0,dart(teams[s.p]),s.x>35?-144:-36,1.04)));
 if(active){
  const first=aim.x==null;
  const vertical=cursor('M0 39V289');
  body+=joint('guide',first?joint('meter',vertical):
   place(150+axis(aim.x),0,vertical)+joint('meter',cursor('M24 0H276')+dot(150+axis(aim.x),0,6,gold)));
 }
 // Разметка выше прицела, чтобы в момент броска были видны все номиналы.
 return place(6,6.56,body+place(150,164,target.numbers),0,.96);
}

function court(){
 let body=box(0,0,300,300,0,'#ffbcb0','none')+dot(154,118,69,'#ffda80','none')+dot(154,118,58,'#ffea9f','none');
 for(let i=0;i<14;i++){
  const x=i*24-8,y=122+(i*53%77);
  body+=box(x,y,25,100,1,'#9689cd','none')+repeat(4,k=>box(x+6+10*(k%2),y+7+11*(k>>1),4,6,0,'#f8cbca','none'));
 }
 body+=line('M0 199Q68 186 133 198T300 191V300H0Z',ink,2,'#645ab5')+box(0,216,300,84,0,'#f3a55d',ink,2)+line('M0 228H300M0 247H300M119 216Q205 223 160 255M180 217L197 247H300',paper,2);
 body+=box(272,92,8,132,3,ink)+box(258,54,24,91,5,paper,ink,2.5)+box(262,81,12,33,2,'none',teams[0],3)+place(242,112,net());
 return body;
}
const skyline=court();
function drawHoops(m,aim,active){
 const s=m.shot,x=origin(m,m.seq>>1),ideal=(242-x-68)/3;
 const mark=v=>24+4*v;
 let body=skyline;
 if(!m.finished)body+=joint('guide',oval(x,234,20,4)+place(x,215,basketBall(),-16,.73)+
  repeat(4,i=>{
   const t=.06+.045*i;
   return dot(x+(242-x)*t,215-103*t-418*t*(1-t),2.2,paper,ink,1);
  }));
 if(m.finished)body+=joint('current',oval(238,232,21,4)+place(238,215,basketBall(),31,.73));
 if(s)body+=joint('ball',place(0,0,basketBall(),22,.73));
 body+=place(242,112,joint('hoop',rim()));
 if(!m.finished){
  body+=box(12,256,276,34,14,ink)+box(24,269,252,9,4,'#afb7ef','none')+
   box(mark(ideal)-20,264,40,19,5,teams[1],'none')+box(mark(ideal)-8,264,16,19,3,gold,'none');
  if(active)body+=joint('guide',joint('meter',line('M-6 260H6L0 268Z',ink,1.5,paper)+line('M0 268V286',ink,5)+line('M0 268V286',paper,2.6)));
 }
 return body;
}

function drawCurling(m,aim,active){
 const x=iceX(aim.pos,63);
 let body=box(0,0,300,300,0,'#e1f8ff','none')+repeat(14,i=>line('M'+(1+23*i)+' 0l-46 300','#d0edfa',2))+
  box(0,44,300,5,0,'#ffb3af','none')+box(0,223,300,5,0,'#ffb3af','none')+
  dot(150,115,75,'#667ee9',ink,2.4)+dot(150,115,53,paper,ink,1.4)+dot(150,115,30,teams[0],ink,1.4)+
  dot(150,115,10,paper,ink,1.4)+line('M0 115H300M150 0V300','#31498490',1.3)+
  box(114,282,72,5,2,ink)+repeat(2,i=>place(i?264:36,179,line('M-8 0H8M-4-7L4 7M-4 7L4-7','#7ab7d9',2.2)));
 if(active)body+=joint('guide',`<g stroke-dasharray="4 6">${line('M150 263L'+x+' 35',ink,2.5)}</g>`+place(150,263,stone(teams[m.turn])));
 body+=joint('current',m.board.map(s=>place(s.x,s.y,stone(teams[s.p]))).join(''));
 if(m.shot)body+=m.shot.paths.map(s=>joint('skate',stone(teams[s.p]))).join('');
 if(active)body+=joint('guide',joint('meter',dot(0,0,13,'#ffdb5b66',ink,4)+dot(0,0,13,'none',gold,2.5)+dot(0,0,3,gold,ink,1)));
 return body;
}
const wood=box(0,0,300,300,0,'#454eab','none')+box(14,0,272,300,0,'#303a7c','none')+box(29,0,242,300,0,'#ffcc85',ink,3)+
 repeat(12,i=>box(30+i*20,0,20,300,0,i%2?'#ffbb6c':'#ffd797','#f5b25d',.5)+line('M'+(30+i*20)+' '+(60+(47*i)%185)+'h20','#e6a658',1))+
 line('M30 232H270',ink,3)+repeat(7,i=>place(60+i*30,184+6*Math.abs(i-3),line('M-4 5L0-4 4 5 0 2Z',ink,1,ink)))+
 repeat(7,i=>dot(60+i*30,246,2.6,ink,'none'));
const onePin=i=>place(pins[i].x,pins[i].y+10,oval(1,1,12,4)+pin(),0,.9);
function drawBowling(m,aim,active){
 const start=startX(aim.pos);
 let body=wood+joint('current',[...m.board].reverse().map(onePin).join(''));
 if(m.shot){
  body+=[...m.shot.left].reverse().map(i=>joint('pin arc-pin-'+i,onePin(i))).join('');
  body+=joint('ball',bowlBall(m.shot.p?teams[1]:teams[0]));
 }
 if(active)body+=joint('guide',place(start,267,joint('meter',`<g stroke-dasharray="4 6">${line('M0 0V-211',ink,3.8)}</g>`+dot(0,-120,6,gold)))+oval(start,284,21,5)+place(start,267,bowlBall(teams[m.turn])));
 return body;
}
const prompts={darts:'В яблочко!',hoops:'Сила броска',curling:'К центру!',bowling:'На страйк!'};
function stage(m){
 let label;
 const n=m.finished?m.seq-1:m.seq;
 if(m.id==='darts'||m.id==='hoops')label='Бросок '+(1+(n>>1))+'/'+(m.id==='darts'?6:8);
 if(m.id==='curling')label='Энд '+(n>5?2:1)+'  ·  '+(1+((n%6)>>1))+'/3';
 if(m.id==='bowling')label='Фрейм '+(m.finished?4:1+(m.frame>>1))+'/4';
 return label;
}
function caption(m){
 return box(7,6,123,25,11,ink)+text(68,23,stage(m),14,paper)+
  box(136,6,157,25,11,m.shot?teams[m.shot.p]:paper)+text(214,23,m.shot?.label||prompts[m.id],14);
}
const translate=(x,y)=>'translate('+x+'px,'+y+'px)';
const pos=([x,y])=>({transform:translate(x,y)});
const tilt=(a,v)=>Math.atan((startX(a)-aimX(v))/120);
function gauge(id,aim,v){
 if(id==='darts')return aim.x==null?translate(150+axis(v),0):translate(0,164+axis(v));
 if(id==='curling')return translate(iceX(aim.pos,v),iceY(v));
 if(id==='bowling')return 'skewX('+tilt(aim.pos,v)+'rad)';
 return translate(24+4*v,0);
}
function getValue(id,aim,t){
 if(id!=='bowling')return Math.round(t*63);
 // Анимация линейна по углу, а код броска хранит координату у первой кегли.
 const angle=(1-t)*tilt(aim.pos,0)+t*tilt(aim.pos,63);
 return clamp(Math.round((startX(aim.pos)-120*Math.tan(angle)-24)/4),0,63);
}
function animateShot(table,m){
 const {id,shot:s}=m;
 const duration={darts:340,curling:960,hoops:830,bowling:790}[id];
 const run=(cls,frames)=>table.querySelectorAll('.arc-'+cls).forEach(el=>el.animate(frames,{duration}));
 const fade=[{opacity:0},{opacity:0,offset:.87},{opacity:1}];
 run('guide',fade);run('current',fade);
 if(id==='darts'){
  run('dart',[{transform:'translate(40px,190px) scale(2.5)'},{transform:'scale(1)',offset:.74},{transform:'rotate(8deg)',offset:.85},{transform:'none'}]);
 }
 if(id==='hoops'){
  const points=list(17).map(i=>{
   const t=i/16;
   return [s.x+t*s.dx,215-103*t-418*t*(1-t)];
  });
  const goalX=s.x+s.dx;
  for(let i=1;i<=8;i++){
   const t=i/8;
   if(s.pts)points.push([goalX+(242-goalX)*t,112+103*t*t-(s.pts===2?70*t*(1-t):0)]);
   else points.push([goalX+(goalX<242?32:44)*t,112+103*t]);
  }
  run('ball',points.map((p,i)=>({transform:pos(p).transform+' rotate('+(i*14)+'deg)',opacity:i===24?0:1})));
  if(s.pts)run('hoop',[{transform:'none'},{transform:'none',offset:.65},{transform:'translateY(4px)',offset:.74},{transform:'none'}]);
 }
 if(id==='curling'){
  table.querySelectorAll('.arc-skate').forEach((el,k)=>el.animate(s.paths[k].frames.map((p,i)=>({...pos(p),opacity:i===24?0:1})),{duration}));
 }
 if(id==='bowling'){
  const {a,b}=s;
  run('ball',[[startX(a),267],[laneX(a,b,24),24]].map((p,i)=>({transform:pos(p).transform+' rotate('+(i*270)+'deg)',opacity:1,offset:i*.82})).concat({opacity:0,transform:translate(laneX(a,b,-24),-24)+' rotate(318deg)'}));
  for(const i of s.left){
   const f=s.falls.find(h=>h.i===i),pin=pins[i],t=.33+pin.r*.10;
   run('pin-'+i,f?[{opacity:1,transform:'none'},{opacity:1,transform:'none',offset:t},{opacity:0,transform:translate(58*f.side,-81)+' rotate('+(f.side||1)*57+'deg)',transformOrigin:pin.x+'px '+pin.y+'px',offset:t+.33},{opacity:0}]:
    [{opacity:1},{opacity:1,offset:.87},{opacity:0}]);
  }
 }
}
const scenes={darts:drawDarts,hoops:drawHoops,curling:drawCurling,bowling:drawBowling};
const labels={darts:'Остановить',hoops:'Бросить',curling:'Пустить',bowling:'Катить'};
const arrow=side=>`<svg viewBox="0 0 24 24" aria-hidden="true">${line(side?'M4 12H20M13 5L20 12 13 19':'M20 12H4M11 5L4 12 11 19',ink,2.7)}</svg>`;
const hints={darts:'Поймайте вертикальную линию',hoops:'Бросайте в золотой зоне',curling:'Стрелки задают направление',bowling:'Стрелки сдвигают шар'};
export function render({ctx,m,table,aid,hint,wait,lock,play,redraw,fresh}){
 const {id}=m,key=id+'/'+m.round+'/'+m.seq,active=!lock&&!m.finished&&!wait;
 const steer=id==='bowling'||id==='curling';
 const still=table.ownerDocument?.documentElement.classList.contains('still')||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(ctx.arcAim?.key!==key)ctx.arcAim={key,pos:id==='curling'?32:10+variant(m,m.seq)%44,x:null,v:12};
 const aim=ctx.arcAim,second=id==='darts'&&aim.x!=null;
 table.className='table arc-board arc-'+id+(active&&steer?' arc-touch':'');
 const body=scenes[id](m,aim,active);
 const report=m.shot?(m.shot.p?'Мята':'Коралл')+' · '+m.shot.label:prompts[id];
 table.innerHTML=`<svg class="arc-field" role="img" aria-label="${stage(m)}. ${report}" viewBox="0 0 300 300" stroke-linecap="round" stroke-linejoin="round">${body+caption(m)}</svg>`;
 const meter=table.querySelector('.arc-meter');
 const manual=still||!meter?.getAnimations;
 const button=(code,label,aria=label)=>`<button type="button" class="arc-key arc-${code}" data-play="${code}" aria-label="${aria}" ${active?'':'disabled'}>${label}</button>`;
 let menu=button('throw',second?'Бросить':labels[id]);
 if(manual&&active)menu=`<input type="range" min="0" max="63" value="${aim.v}" aria-label="Прицел" class="arc-range">`+menu;
 if(steer)menu=button('left',arrow(false),'Сдвинуть влево')+menu+button('right',arrow(true),'Сдвинуть вправо');
 aid.innerHTML=m.finished?'':'<div class="arc-keys">'+menu+'</div>';
 hint.textContent=m.finished?'Итог · '+m.score.join(' : '):ctx.stale?'Восстанавливаем связь…':wait?(ctx.training?'Ход бота':'Ход соперника'):manual?'Настройте прицел ползунком':second?'Поймайте горизонтальную линию':m.second?'Сбейте оставшиеся кегли':hints[id];
 const inTurn=()=>active&&!ctx.closed&&!ctx.stale&&key===id+'/'+m.round+'/'+m.seq;
 if(active&&meter){
  if(manual){
   meter.style.transform=gauge(id,aim,aim.v);
   aid.querySelector('.arc-range').oninput=e=>{
    if(inTurn()){aim.v=Number(e.target.value);meter.style.transform=gauge(id,aim,aim.v)}
   };
  }else{
   meter.style.setProperty('--arc-from',gauge(id,aim,0));
   meter.style.setProperty('--arc-to',gauge(id,aim,63));
   meter.style.setProperty('--arc-speed',(id==='curling'?1500:id==='darts'?1320:id==='hoops'?1110:1580)+'ms');
   meter.style.setProperty('--arc-start',-(100+variant(m,m.seq+(second?12:0))%880)+'ms');
   meter.classList.add('arc-sweep');
  }
 }
 aid.onclick=e=>{
  const btn=e.target.closest('button[data-play]');
  if(!btn||btn.disabled||!inTurn())return;
  const code=btn.dataset.play;
  if(steer&&(code==='left'||code==='right')){
   aim.pos=clamp(aim.pos+(code==='left'?-4:4),0,63);redraw();return;
  }
  if(code!=='throw')return;
  const t=meter?.getAnimations?.()[0]?.effect.getComputedTiming().progress;
  const v=manual||t==null?aim.v:getValue(id,aim,t);
  if(id==='darts'&&!second){aim.x=v;aim.v=12;redraw();return}
  play(id==='hoops'?v:(id==='darts'?aim.x:aim.pos)+64*v);
 };
 table.onclick=steer&&active?e=>{
  if(!inTurn())return;
  const rect=table.getBoundingClientRect();
  const x=(e.clientX-rect.left)*300/rect.width,y=(e.clientY-rect.top)*300/rect.height;
  aim.pos=clamp(Math.round(id==='curling'?32+(x-150)*148/(3*Math.max(65,263-y)):(x-55)/3),0,63);
  redraw();
 }:null;
 if(fresh&&m.shot&&!still&&table.animate)animateShot(table,m);
}

