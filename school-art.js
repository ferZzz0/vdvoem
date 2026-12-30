import {studies} from './lessons.js';
import {steps, squareEdges} from './board.js';

const markArcades=(()=>{
// Подписи и след удара в координатах исходного SVG. Урок можно листать
// в обе стороны и поворачивать экран без измерений и подписок на resize.
const ink='#162653',white='#fffdf6',gold='#ffda5b',teams=['#ff765e','#49e1c4'];
const move=(x,y,body,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle})">${body}</g>`;
const line=(d,stroke=ink,w=2,fill='none')=>`<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="${fill}"/>`;
const dot=(x,y,r,fill,stroke=ink,w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const box=(x,y,w,h,r,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${ink}" stroke-width="1.5"/>`;
const text=(x,y,t,size,fill=ink)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${fill}" font-weight="800" font-size="${size}">${t}</text>`;
const start=([x,y],color)=>dot(x,y,7.5,white)+dot(x,y,4.2,color,ink,1.3);
function track(points,color){
 const d='M'+points.join('L');
 return line(d,ink,5.2)+line(d,color,2.4);
}
function arrow([x,y],[u,v],color,fraction=.5){
 const dx=u-x,dy=v-y;
 if(Math.hypot(dx,dy)<20)return '';
 return move(x+dx*fraction,y+dy*fraction,line('M-6-6L7 0-6 6-4 0Z',ink,2,color),Math.atan2(dy,dx)*180/Math.PI);
}

function golf({shot:s},color){
 const points=s.path;
 let body=track(points,color)+start(points[0],color);
 for(let i=1;i<points.length;i++){
  // На пути туда и обратно стрелки стоят на разной высоте.
  body+=arrow(points[i-1],points[i],color,points.length===2?.52:.64);
  if(i<points.length-1)body+=move(...points[i],line('M0-8L8 0 0 8-8 0Z',ink,2.4,gold));
 }
 return body;
}
function curling({shot:s,board},color){
 const paths=s.paths,thrown=paths.at(-1).frames;
 let body=track(thrown,color)+start(thrown[0],color)+arrow(thrown[2],thrown[9],color);
 for(const {p,frames} of paths.slice(0,-1)){
  const [x,y]=frames[0],end=frames.at(-1);
  if(Math.hypot(end[0]-x,end[1]-y)<1)continue;
  body+=track(frames,teams[p])+arrow(frames[0],end,teams[p])+
   `<g stroke-dasharray="4 3">${dot(x,y,11,'none',ink,4)+dot(x,y,11,'none',teams[p],2)}</g>`;
  if(!board.some(r=>r.p===p&&r.x===end[0]&&r.y===end[1])){
   body+=move(...end,dot(0,0,8,teams[p])+line('M-3-3L3 3M3-3L-3 3',ink,2.4));
  }
 }
 return body;
}

function darts({shot:s},color){
 // В дартсе мишень видна анфас. Выносим множитель в сторону от острия.
 const x=150+s.x,y=164+s.y,k=s.label.match(/× (\d)/)?.[1]||1;
 const px=95,py=Math.max(84,y);
 return '<g transform="translate(7.5 8.2) scale(.95)">'+
  track([[px,py],[x-8,y+Math.min(4,py-y)]],color)+
  dot(x,y,8,'none',ink,4.4)+dot(x,y,8,'none',gold,2.3)+
  box(px-17,py-11,34,22,9,color)+text(px,py+5,'×'+k,15)+'</g>';
}
function meter(x,value,color){
 // Центральное деление даёт 3 очка. Пять делений золотые, по три зелёных.
 const center=24+4*(174-x)/3;
 let body=box(11,255,278,36,13,'url(#arc-dark)')+box(24,266,252,11,4,'#c7d7f0');
 for(let i=0;i<17;i++)body+=line('M'+(24+15.75*i)+' 266v'+(i%4?4:8),'#35456e80',1.3);
 body+=box(center-22,262,44,19,5,'url(#arc-mint)')+box(center-10,262,20,19,4,'url(#arc-gold)')+
  text(center-16,275,'2',10)+text(center,276,'3',12)+text(center+16,275,'2',10);
 if(color)body+=move(24+4*value,281,line('M-6 8L0-1 6 8Z',white,1.5,color));
 return body;
}
function hoops(m,color,field){
 const s=m.shot;
 // Повторно используем ломаную самого броска, включая рикошет от щита
 // или дужки. Первые две точки в основной игре закрывает стартовый мяч.
 const path=field.querySelector('.arc-last path').getAttribute('d');
 const points=path.slice(1).split('L').map(v=>v.split(' ').map(Number));
 const ball=field.querySelector('.arc-ball').innerHTML;
 const body=track([[s.x,215],...points],color)+arrow(points[1],points[5],color)+
  dot(...points.at(-1),4.6,color)+move(s.x,215,'<ellipse cy="19" rx="18" ry="3" fill="#16265355"/>'+ball);
 return body;
}

const pins=Array.from({length:4},(_,r)=>Array.from({length:r+1},(_,j)=>[150+40*j-20*r,147-29*r])).flat();
function bowling({shot:s},color,field){
 // К моменту смены игрока m.board уже содержит новый комплект кеглей.
 // Восстанавливаем неподвижный кадр по исходному набору и сбитым кеглям.
 const fallen=new Set(s.falls.map(f=>f.i)),from=[55+3*s.a,267];
 const hit=pins[s.falls[0]?.i]||[24+4*s.b,147];
 const end=[from[0]+(24+4*s.b-from[0])*(267-hit[1])/120,hit[1]];
 let body=track([from,end],color)+arrow(from,end,color)+
  move(...from,'<ellipse cy="17" rx="21" ry="5" fill="#16265355"/>'+field.querySelector('.arc-ball').innerHTML);
 if(s.left.length===3&&fallen.size===3){
  const chain=s.falls.map(({i})=>pins[i]);
  body+=track(chain,color)+arrow(chain[0],chain[1],color)+arrow(chain[1],chain[2],color);
 }
 for(const i of [...s.left].reverse()){
  if(fallen.has(i))body+=move(...pins[i],dot(0,0,8,color)+line('M-4 0L-1 3 4-3',ink,2.3));
  else body+=field.querySelector('.arc-pin-'+i).innerHTML;
 }
 return body;
}

const games={golf,curling,darts,hoops,bowling};
function caption(field,m,intro){
 const {id,seq}=m;
 if(id==='golf')return;
 const label=field.querySelector('.arc-live > text[x="69"]');
 const result=field.querySelector('.arc-result text');
 if(intro){
  const prompts={darts:'Сектор 20',hoops:'По 3 броска',bowling:'До 2 бросков'};
  if(prompts[id]){
   result.textContent=prompts[id];
   result.parentNode.previousElementSibling.setAttribute('fill',white);
  }
 }else if(id!=='bowling'){
  const pair=Math.ceil(seq/2);
  label.textContent=id==='curling'?'Энд '+Math.ceil(seq/6)+' · '+(1+(pair-1)%3)+'/3':
   'Бросок '+pair+'/'+(id==='hoops'?8:6);
  field.querySelectorAll('.arc-live > rect[y="25"][height="3"]').forEach((r,i)=>{
   r.setAttribute('fill',i<pair?gold:'#657ba6');
  });
 }
 const who=intro?'':m.shot.p?'Мята. ':'Коралл. ';
 const report=id==='curling'?m.shot.label:result.textContent;
 field.setAttribute('aria-label',label.textContent+'. '+who+report);
}
function markArcades(table,m,actor,index){
 if(!Object.prototype.hasOwnProperty.call(games,m.id)||!table.closest('#game.studying'))return;
 const field=table.querySelector('.arc-field,.gf-field');
 if(!field)return;
 field.querySelector('.ta-layer')?.remove();
 const intro=!index||!m.shot;
 field.classList.toggle('ta-intro',intro);
 field.classList.toggle('ta-shot',!intro);
 const motions=field.getAnimations?.({subtree:true})||[];
 if(intro)for(const motion of motions)motion.cancel();
 caption(field,m,intro);
 const layer=table.ownerDocument.createElementNS(field.namespaceURI,'g');
 layer.setAttribute('class','ta-layer');
 layer.setAttribute('aria-hidden','true');
 const color=teams[actor];
 const frame=m.id==='hoops'&&!intro?meter(m.shot.x,m.last,color):'';
 const body=intro?'':games[m.id](m,color,field);
 layer.innerHTML=frame+'<g>'+body+'</g>';
 const before=field.querySelector('.arc-rink > .arc-current:not(.arc-last),.gf-aim');
 if(before)before.before(layer);else field.append(layer);
 if(!intro&&motions.length){
  const duration=Math.max(0,...motions.map(a=>a.effect.getTiming().duration).filter(Number.isFinite));
  if(duration>100)layer.lastElementChild.animate([{opacity:0},{opacity:0,offset:.77},{opacity:1}],{duration});
 }
}
return markArcades;
})();

const markChess=(()=>{
// Разметка учебных позиций. Все координаты заданы в единицах самой доски,
// поэтому смена ориентации и перенос текста не требуют повторного замера.
const point=(i,n)=>[100*(i%n)+50,100*Math.floor(i/n)+50];
const chess=s=>point(8*(8-Number(s[1]))+s.charCodeAt(0)-97,8);
const go=i=>point(i,7);
const pos=([x,y])=>x+' '+y;
const path=(a,b)=>'M'+pos(a)+'L'+pos(b);
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
function toward(a,b,d){
  const scale=d/Math.hypot(b[0]-a[0],b[1]-a[1]);
  return [a[0]+(b[0]-a[0])*scale,a[1]+(b[1]-a[1])*scale];
}
const layer=(size,content)=>'<svg class="tc-guide" viewBox="0 0 '+size+' '+size+'" preserveAspectRatio="none" focusable="false" aria-hidden="true">'+content+'</svg>';
const at=([x,y],body,cl='')=>'<g transform="translate('+x+' '+y+')" class="'+cl+'">'+body+'</g>';
const rim=(c,r,cl='')=>at(c,'<circle r="'+r+'" class="tc-halo"/><circle r="'+r+'" class="tc-light"/>','tc-rim '+cl);
const dotted=(a,b,cl='',gap=0)=>'<path d="'+path(toward(a,b,gap),toward(b,a,gap))+'" class="tc-dots '+cl+'"/>';
const deny=(p,r=1)=>at(p,'<g transform="scale('+r+')"><circle r="19"/><path d="M-7 -7L7 7M7 -7L-7 7"/></g>','tc-deny');
function arrow(points,offset=46,origin=true){
  const a=points[0],b=points.at(-1),v=points.at(-2);
  const angle=Math.atan2(b[1]-v[1],b[0]-v[0])*180/Math.PI;
  const tip=toward(b,v,offset),back=toward(tip,v,22);
  let d='M'+pos(a);
  if(points.length===3){
    const bend=points[1];
    d+='L'+pos(toward(bend,a,18))+'Q'+pos(bend)+' '+pos(toward(bend,b,18));
  }
  d+='L'+pos(back);
  const route='<path d="'+d+'" pathLength="1" class="tc-stem ';
  return '<g class="tc-arrow">'+route+'tc-outline"/>'+route+'tc-core"/>'+
    at(tip,'<path class="tc-tip" transform="rotate('+angle+')" d="M0 0L-29 -17L-23 0L-29 17Z"/>')+
    (origin?at(a,'<circle class="tc-tail" r="10"/>'):'')+'</g>';
}

function chessMark(table,m,i){
  const c=chess;
  let hints='',move='';
  if(i){
    const from=point(m.from,8),to=point(m.last,8);
    const knight=m.board[m.last]?.toLowerCase()==='n';
    const vertical=Math.abs(to[1]-from[1])===200;
    const bend=vertical?[from[0],to[1]]:[to[0],from[1]];
    if(knight)table.querySelector('.ch-slide')?.classList.add(vertical?'tc-vertical':'tc-horizontal');
    move=arrow(knight?[from,bend,to]:[from,to]);
  }
  // Ловушка Легаля. Пунктир показывает угрозу либо защиту, золото — ход.
  switch(i){
    case 0:
      hints=dotted(c('g4'),c('f3'),'tc-danger',35)+dotted(c('f3'),c('d1'),'tc-danger',35)+rim(c('f3'),45);
      break;
    case 1:
      hints=dotted(c('g4'),c('d1'),'tc-danger',35);
      break;
    case 2:
      hints=dotted(c('d6'),c('e5'),'tc-danger',34)+rim(c('d6'),40,'tc-warning');
      break;
    case 3:
      hints=dotted(c('e5'),c('f7'),'tc-support',37)+rim(c('e5'),44,'tc-shield');
      break;
    case 4:
      hints=dotted(c('e5'),c('d7'),'tc-danger',36)+deny(c('d7'));
      break;
    case 5:
      for(const field of ['e6','e8'])hints+=dotted(c('f7'),c(field),'tc-danger',32)+deny(c(field));
      break;
  }
  return layer(800,'<g class="tc-explain">'+hints+'</g>'+move);
}

function group(points){
  const d='M'+points.map(pos).join('L');
  return '<g class="tc-group"><path d="'+d+'"/><path d="'+d+'"/></g>';
}
function goMark(i){
  const ban=p=>at(go(p),'<circle r="25"/><path d="M12 -5A13 13 0 1 0 12 5M12 -15V-5H2"/>','tc-ko');
  const liberty=n=>rim(go(n),25,'tc-free');
  let marks;
  switch(i){
    case 0:marks=rim(go(16),46)+liberty(17);break;
    case 1:marks=ban(16);break;
    case 2:marks=group([47,48].map(go))+liberty(40);break;
    case 3:marks=group([40,47,48].map(go))+liberty(39)+liberty(33);break;
    case 4:marks=ban(17)+rim(go(46),46,'tc-shield')+rim(go(40),46,'tc-shield');break;
  }
  return layer(700,'<g class="tc-explain">'+marks+'</g>');
}

function millMark(nodes,q,i){
  const route=(a,b)=>arrow([q(a),q(b)],43,false)+rim(q(b),34);
  const bar=(a,b)=>'<path class="tc-mill-bar" d="'+path(q(a),q(b))+'"/>';
  const possible=i===1?[2,17]:i===2?[17]:[];
  for(const [n,node] of nodes)node.classList.toggle('tc-target',possible.includes(n));
  let marks='';
  switch(i){
    case 0:marks=rim(q(0),61)+rim(q(9),61);break;
    case 1:marks=bar(0,1)+bar(1,9)+route(1,2)+route(9,17);break;
    case 2:
      marks=dotted(q(2),q(18),'tc-danger')+deny(mid(q(2),q(10)),1.28)+rim(q(17),34);
      break;
    case 3:marks=group([q(1),q(17)]);break;
    case 4:marks=bar(0,1)+arrow([q(1),q(2)],56,false);break;
    case 5:marks=bar(0,1)+rim(q(2),61,'tc-shield');break;
  }
  return layer(1000,marks);
}

function simMark(table,q,i){
  // В текстах урока точки нумеруются от 1, на игровом поле — от 0.
  const s=n=>q(n-1);
  const option=(a,b)=>'<path class="tc-option-bg" d="'+path(s(a),s(b))+'"/>'+dotted(s(a),s(b),'tc-option');
  const area=(a,b,c)=>'<polygon class="tc-trap" points="'+[a,b,c].map(n=>pos(s(n))).join(' ')+'"/>';
  const active=i===2?[[2,3],[2,4]]:i>=3?[[1,3],[2,3],[3,6]]:[];
  for(const edge of table.querySelectorAll('.sim-link')){
    const a=+edge.getAttribute('x1')*10,b=+edge.getAttribute('y1')*10;
    const c=+edge.getAttribute('x2')*10,d=+edge.getAttribute('y2')*10;
    const match=(n,x,y)=>Math.hypot(s(n)[0]-x,s(n)[1]-y)<1;
    const focus=active.some(([l,r])=>match(l,a,b)&&match(r,c,d)||match(r,a,b)&&match(l,c,d));
    const current=i&&edge.matches('.new-piece,.golden');
    edge.parentElement.classList.toggle('tc-muted',!focus&&!current);
  }
  let marks='';
  switch(i){
    case 0:marks=option(3,4)+option(3,5);break;
    case 1:marks=option(3,4);break;
    case 2:marks=area(2,3,4)+option(3,4)+deny(mid(s(3),s(4)),1.5);break;
    case 3:marks=option(1,2)+option(1,6);break;
    case 4:marks=area(1,3,6)+option(1,6);break;
  }
  return layer(1000,'<g class="tc-explain">'+marks+'</g>');
}

function markChess(table,m,actor,index){
  if(!['chess','minigo','mill','sim'].includes(m.id)||!table.closest('#game.studying'))return;
  table.querySelector('.tc-guide')?.remove();
  table.classList.toggle('tc-start',index===0);
  if(m.id==='chess')table.insertAdjacentHTML('beforeend',chessMark(table,m,index));
  else if(m.id==='minigo')table.querySelector('.minigo-map').insertAdjacentHTML('beforeend',goMark(index));
  else{
    const nodes=new Map(Array.from(table.querySelectorAll('.joint'),el=>[+el.dataset.play,el]));
    const coords=new Map();
    for(const [n,el] of nodes)coords.set(n,[parseFloat(el.style.left)*10,parseFloat(el.style.top)*10]);
    const q=n=>coords.get(n);
    table.insertAdjacentHTML('beforeend',m.id==='mill'?millMark(nodes,q,index):simMark(table,q,index));
  }
}
return markChess;
})();

const markCorridor=(()=>{
// Метки принадлежат текущему кадру доски и удаляются вместе с ним.
// Для лунок и кристаллов опорой служит сама кнопка, для сетки — её доли.
const cell=(table,i)=>table.querySelector('[data-play="'+i+'"]');
function label(host,kind,text=''){
  const el=document.createElement('span');
  el.className='tcr-'+kind;
  el.setAttribute('aria-hidden','true');
  el.textContent=text;
  host.append(el);
  return el;
}

function corridor(table,m,actor){
  const preview=m.from<0;
  const from=preview?m.pawns[m.turn]:m.from;
  const coords=i=>[i%9*100+50,Math.floor(i/9)*100+50];
  const [x,y]=coords(from);
  const paths=[];
  for(const to of preview?steps(m):[m.last]){
    const [u,v]=coords(to),dx=u-x,dy=v-y;
    if(preview&&!(dx&&dy))continue;
    let start=[x,y],tip,control;
    if(dx&&dy){
      // Поворот в сторону от соперника. Пунктир показывает оба варианта
      // после установки стены, сплошная линия — выбранный прыжок.
      if(preview)start=[x+dx*.4,y+dy*.06];
      control=[u,y];
      tip=[u,v-dy*(preview ? .17 : .44)];
    }else if(Math.abs(dx)+Math.abs(dy)>100){
      // Проведём дугу над соседней фишкой, не закрывая её.
      control=[(x+u)/2+(dy?130:0),(y+v)/2-(dx?130:0)];
      tip=[u+(control[0]-u)*.26,v+(control[1]-v)*.26];
    }else{
      control=start;
      tip=[u-dx*.43,v-dy*.43];
    }
    const angle=Math.atan2(tip[1]-control[1],tip[0]-control[0])*180/Math.PI;
    const d='M'+start+' Q'+control+' '+tip;
    paths.push('<path class="tcr-stroke" d="'+d+'"/>'+
      '<path class="tcr-head" d="M0 0L-26 -16L-21 0L-26 16Z" transform="translate('+tip+') rotate('+angle+')"/>');
  }
  if(!paths.length)return;
  cell(table,preview?from:m.last).classList.add('tcr-focus','c'+(preview?m.turn:actor));
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 900 900');
  svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','tcr-route c'+(preview?m.turn:actor)+(preview?' tcr-option':''));
  svg.innerHTML=paths.join('')+(preview?'':'<circle cx="'+x+'" cy="'+y+'" r="11"/>');
  table.append(svg);
}

function kalah(table,m,actor){
  const first=(m.changed[0]+13)%14;
  const bank=6+actor*7;
  const harvest=m.last!==bank&&m.note?Number(m.note.match(/\d+/)?.[0]):0;
  const origin=cell(table,first);
  origin.classList.add('tcr-source');
  const count=label(origin.querySelector('.seeds'),'seed-count',m.changed.length);
  if(first+1===bank)count.classList.add('tcr-to-bank');
  for(const rack of table.querySelectorAll('.rack')){
    rack.classList.toggle('kalah-active',rack.classList.contains('c'+actor));
  }
  m.changed.forEach((to,j)=>{
    const pit=cell(table,to);
    pit.style.setProperty('--tcr-delay',j*84+'ms');
    pit.classList.add('tcr-drop');
  });
  if(harvest){
    const opposite=cell(table,12-m.last);
    opposite.classList.add('tcr-taken');
    label(opposite.querySelector('.seeds'),'seed-count','−'+(harvest-1));
    label(cell(table,m.last).querySelector('.seeds'),'collect','↓');
  }
  if(harvest||m.last===bank){
    const store=cell(table,bank);
    store.classList.add('tcr-bank');
    const badge=label(store,'gain','+'+(harvest||1));
    badge.style.setProperty('--tcr-delay',m.changed.length*84+'ms');
  }
}

function boxes(table,m){
  const pins=table.querySelectorAll('.pin');
  const h=m.last<20,j=h?m.last:m.last-20;
  const first=h?Math.floor(j/4)*5+j%4:j;
  for(const i of [first,first+(h?1:5)])pins[i].classList.add('tcr-end');
  if(m.changed.length)label(cell(table,m.last),'gain','+'+m.changed.length);
  // Обводим только те клетки, которым осталась одна сторона.
  m.squares.forEach((owner,i)=>{
    if(owner!==-1)return;
    const missing=squareEdges(i).filter(e=>m.board[e]===-1);
    if(missing.length!==1)return;
    const box=label(table,'ready');
    box.style.left=i%4*25+'%';
    box.style.top=Math.floor(i/4)*25+'%';
    cell(table,missing[0]).classList.add('tcr-gap');
  });
}

function nim(table,m,actor){
  const taken=m.changed.map(i=>cell(table,i));
  taken.forEach((el,j)=>{
    el.classList.add('tcr-missing','c'+actor);
    el.style.setProperty('--tcr-delay',j*62+'ms');
  });
  const badge=label(taken[0],'gain','−'+taken.length);
  badge.style.left=taken.length*50+'%';
  const live=m.board.filter(Boolean);
  if(live.length===2&&live[0]===live[1]){
    for(const pile of table.querySelectorAll('.pile:not(.depleted)'))pile.classList.add('tcr-equal');
  }
}

const guides={run:corridor,kalah,boxes,nim};
function markCorridor(table,m,actor,index){
  if(!index||!guides[m.id]||!table.closest('#game.studying'))return;
  guides[m.id](table,m,actor);
}
return markCorridor;
})();

const markDomino=(()=>{
// Учебные метки живут внутри клеток одного кадра. Их положение задают
// раскладка поля и его собственный viewBox, без измерений и обработчиков.
function markDomino(table,m,actor,index){
  const mark={domino,dice,pig,sum,sos}[m.id];
  if(mark && table.closest('#game.studying'))mark(table,m,actor,index);
}

function domino(table,m,actor,index){
  const ends=table.querySelector('.dm-ends');
  if(!ends)return;
  if(!index)table.querySelector('.dm-latest')?.classList.remove('dm-latest');
  if(m.chain[0][0]===m.chain.at(-1)[1]){
    ends.firstElementChild.insertAdjacentHTML('afterend','<i class="td-pair" aria-hidden="true">=</i>');
  }
  if(m.last===56){
    table.querySelector('.dm-stock b')?.classList.add('td-draw');
  }else if(index){
    ends.children[m.last<28?0:ends.children.length-1].classList.add('td-open');
  }
  if(m.turn!==0 || m.finished)return;
  const move=studies.domino.steps[index]?.[0];
  if(!(move<56))return;
  table.querySelector('[data-play="b'+move%28+'"]')?.classList.add('td-bone');
  if(index){
    ends.children[move<28?0:ends.children.length-1].classList.add('td-fit');
    table.querySelector(move<28?'.chain .dm-piece:first-child':'.chain .dm-piece:last-child')?.classList.add('td-fit');
  }
}

function dice(table,m,actor,index){
  const mask=index && m.rolls?m.last:0;
  table.querySelectorAll('.fd-die').forEach((die,i)=>{
    if(!index)die.classList.remove('fd-roll');
    // В третьем броске закрепление уже снято. Для разбора всё ещё важно
    // отличать оставленные кубики от тех, что только что перебросили.
    if(mask & (1<<i)){
      if(!die.querySelector('.fd-pin')){
        die.classList.add('td-held');
        die.insertAdjacentHTML('beforeend','<svg class="fd-pin" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="#162653" stroke="#ffdf78" stroke-width="1.5"/><path d="m5 9 3 3 5-6" fill="none" stroke="#ffdf78" stroke-width="2"/></svg>');
      }
    }else if(mask)die.classList.add('td-rolled');
    else if(!index && m.dice[i]===3)die.classList.add('td-triple');
  });
  const row=m.scored?.row??(m.dice.filter(n=>n===3).length>=4?4:2);
  table.querySelectorAll('.fd-entry')[row]?.classList.add('td-score');
}

function pig(table,m,actor){
  const focus=m.burned || m.banked?actor:m.turn;
  const row=table.querySelector('.pg-row.t'+focus);
  row.classList.add('td-run');
  const total=m.score[focus],target=table.querySelector('.pg-target');
  const message=document.createElement('span');
  message.className='td-message';
  if(m.burned){
    message.textContent='На счёте осталось '+total;
    const segment=row.querySelector('del')||document.createElement('del');
    segment.className='td-lost';
    segment.style.width=Math.min(100-2*total,2*m.burned)+'%';
    row.querySelector('.pg-line').append(segment);
  }else{
    const start=total-(m.banked||0),gain=m.bank||m.banked;
    const label=m.banked?'На счёте':'Если забрать';
    message.textContent=label+' · '+start+' + '+gain+' = '+(start+gain);
  }
  target.replaceChildren(message);
}

function sum(table,m){
  if(m.finished)return;
  const cells=table.querySelectorAll('.tile.num');
  // Под свободным числом показываем тройку, которую оно завершает.
  for(let a=0;a<9;a++)for(let b=a+1;b<9;b++){
    const c=12-a-b,owner=m.board[a];
    if(owner<0 || m.board[b]!==owner || m.board[c]!==-1)continue;
    const cell=cells[c];
    cell.classList.add('td-goal','td-side'+owner);
    cell.setAttribute('data-sum',[a+1,b+1,c+1].join(' + '));
  }
}

function sos(table,m,actor,index){
  const plane=table.querySelector('.ss-lines');
  const cells=table.querySelectorAll('.letter');
  // У двух пропущенных O общий конец. После их постановки нужен всего
  // один S, поэтому линии второй пары сходятся в одной и той же клетке.
  const next=studies.sos.steps[index]?.[0];
  if(next===undefined)return;
  const line=(a,b)=>{
    const point=i=>(10+i%5*20)+' '+(10+Math.floor(i/5)*20);
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d','M'+point(a)+' L'+point(b));
    path.setAttribute('class','td-route');
    plane.prepend(path);
  };
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){
    for(let a=0;a<25;a++){
      const x=a%5+2*dx,y=Math.floor(a/5)+2*dy;
      if(x<0||x>4||y>4)continue;
      const b=a+5*dy+dx,c=b+5*dy+dx;
      const target=next>=25?b:next;
      if(m.board[target]!==-1)continue;
      const value=i=>i===target?(next>=25?1:0):m.board[i];
      if(value(a)!==0||value(b)!==1||value(c)!==0||![a,b,c].includes(target))continue;
      cells[target].classList.add('td-space');
      line(a,c);
    }
  }
}
return markDomino;
})();

const markDraughts=(()=>{
const boards=new Set(['draughts','race','ataxx','stacks','corners']);
const navy='#11284c',gold='#ffe364',cream='#fff9da';
const circle=(r,fill,stroke,width)=>'<circle r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
const group=(x,y,body,name='',delay=0)=>'<g transform="translate('+x+' '+y+')"><g class="'+name+'" style="--td-time:'+delay+'ms">'+body+'</g></g>';
const pin=(color,r=17)=>circle(r+3,cream,navy,4)+circle(r-6,color,navy,3);
const chevron='<path d="M0 0 -24 -16 -20 0 -24 16Z" stroke="'+navy+'" stroke-width="4.5" fill="'+gold+'"/>';
const cross=circle(18,navy,cream,3)+'<path d="M-7 -7 7 7M7 -7 -7 7" stroke="'+cream+'" stroke-width="5"/>';

// В «Уголках» между концами прыжка всегда фишка. Отклоняем дугу
// к свободному соседу. При равенстве выбираем внешнюю сторону поворота.
function arc(board,n,route,j,occupied){
 const [a,b,c]=route.slice(j,j+3),mid=(a+b)/2;
 const dx=(b%n-a%n)/2,dy=(Math.floor(b/n)-Math.floor(a/n))/2;
 const room=side=>{
   const i=mid%n-side*dy,k=Math.floor(mid/n)+side*dx;
   return i<0||k<0||i>=n||k>=n?-1:Number(board[k*n+i]<0);
 };
 const turn=c==null?0:dx*(Math.floor(c/n)-Math.floor(b/n))-dy*(c%n-b%n);
 const side=Math.sign(room(1)-room(-1))||-Math.sign(turn)||-1;
 const first=j===0&&occupied,last=j===route.length-2;
 const start=first?'38 '+side*28:'0 0';
 const path='M'+start+'Q100 '+side*(last?70:96)+(last?' 149 '+side*38:' 200 0');
 return {path,tip:'translate(162 '+side*28+') rotate('+(-36*side)+')'};
}

function straight(hit,begin,end){
 const gap=hit?'H'+(hit-38)+'M'+(hit+38)+' 0':'';
 return {path:'M'+begin+' 0'+gap+'H'+(end-16),tip:'translate('+end+' 0)'};
}

// Один шаг сетки равен 100 единицам SVG. Слой лежит точно на треках
// самой доски, поэтому отрисовка до расчёта размеров и повороты безопасны.
function markDraughts(table,m,actor,index){
 if(!boards.has(m.id)||!table.closest('#game.studying'))return;
 table.querySelector('.td-guide')?.remove();
 const n=Math.sqrt(m.board.length),extent=n*100;
 const x=i=>i%n*100+50,y=i=>Math.floor(i/n)*100+50;
 const at=(i,...args)=>group(x(i),y(i),...args);
 const draughts=m.id==='draughts',corners=m.id==='corners',virus=m.id==='ataxx';
 const disk=draughts||corners;
 const start=index?m.from:studies[m.id].steps[0][0]>>6;
 const side=index?actor:m.turn,color=side?'#41e0bc':'#ff7655';
 // Во вступлении не выделяем последний из подготовительных ходов.
 if(!index){
   table.classList.remove('played');
   for(const el of table.querySelectorAll('button.origin,button.recent,button.new-piece,button.captured')){
     el.classList.remove('origin','recent','new-piece','captured');
   }
 }
 const ring=(color,thin=false)=>{
   const edge=disk?'<circle r="43"':'<rect x="-44" y="-44" width="88" height="88" rx="19"';
   return edge+' stroke="'+navy+'" stroke-width="'+(thin?6:9)+'"/>'+
          edge+' stroke="'+color+'" stroke-width="'+(thin?3:5)+'"/>';
 };
 let guides='',marks='';
 if(!index){
   marks=at(start,ring(gold),'td-halo');
 }else{
   const route=corners?m.route:[start,m.last],occupied=m.board[start]>=0;
   const hops=route.length-1;
   for(let j=0;j<hops;j++){
     const a=route[j],b=route[j+1],dx=x(b)-x(a),dy=y(b)-y(a);
     const d=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI;
     const first=j===0,last=j===hops-1;
     const begin=first&&occupied?49:17;
     const end=d-(disk||!dx||!dy?48:58);
     // Делаем разрыв под фигурой. При взятии крест должен остаться виден.
     const via=draughts?m.victim:-1;
     const hole=via>=0&&m.board[via]>=0?Math.hypot(x(via)-x(a),y(via)-y(a)):0;
     const {path,tip}=corners&&d===200?arc(m.board,n,route,j,occupied):straight(hole,begin,end);
     const line='<path d="'+path+'" pathLength="100"';
     const t=j*145;
     guides+='<g transform="translate('+x(a)+' '+y(a)+') rotate('+angle+')" style="--td-time:'+t+'ms">'+
       line+' class="td-path" stroke="'+navy+'" stroke-width="13"/>'+
       line+' class="td-path" stroke="'+gold+'" stroke-width="6"/>'+
       (last?'<g transform="'+tip+'">'+group(0,0,chevron,'td-tip',t+145)+'</g>':'')+'</g>';
     if(!last)marks+=at(b,circle(14,gold,navy,5),'td-tip',t+100);
   }
   marks+=at(start,occupied?ring(cream,true):pin(color));
   const decider=m.id==='stacks'&&m.finished&&m.winner!==null&&m.score[0]===m.score[1];
   marks+=at(m.last,ring(decider?cream:gold,decider),'td-halo',hops*145);
   if(decider)m.heights.forEach((h,i)=>{
     if(h===5&&m.board[i]===m.winner)marks+=at(i,ring(gold),'td-halo',360);
   });
   if(draughts&&m.victim>=0&&m.board[m.victim]<0)marks+=at(m.victim,cross,'td-tip',75);
   if(virus)for(const [j,i] of m.changed.entries()){
     // У каждой перекрашенной клетки оставляем точку со стороны,
     // противоположной линии прыжка.
     const dx=x(m.last)-x(start),dy=y(m.last)-y(start);
     const side=Math.sign(dx*(y(i)-y(start))-dy*(x(i)-x(start)))||1;
     marks+=group(x(i)-side*Math.sign(dy||1)*31,y(i)+side*Math.sign(dx||1)*31,
       circle(8,gold,navy,3),'td-tip',180+45*j);
   }
 }
 table.insertAdjacentHTML('beforeend','<span class="td-guide" aria-hidden="true">'+
   '<svg viewBox="0 0 '+extent+' '+extent+'" preserveAspectRatio="none">'+guides+marks+'</svg></span>');
}
return markDraughts;
})();

const markDurak=(()=>{
// Разборы всегда показываются со стороны первого игрока. Метки живут
// ровно один кадр урока, вместе с картами, которые создал paintTable.
function markDurak(table,m,actor,index){
  if(!table.closest('#game.studying'))return;
  const find=s=>table.querySelector(s);
  const mark=(selector,style='tdk-focus')=>{
    for(const node of table.querySelectorAll(selector))node.classList.add(style);
  };
  if(m.id==='durak'){
    const seven='.dk-play [data-rank="7"]';
    if(!index||index===2||index===5)mark(seven,'tdk-ready');
    if(index===1||index===2||index===3||index===6)
      mark('.dk-duo:last-child .dk-card:last-child');
    if(index===3)mark('.dk-done .dk-card:last-child','tdk-linked');
    if(index===4){
      const caption=find('.dk-caption');
      caption.textContent='Вы передали ход другу';
      caption.classList.add('tdk-pass');
      mark(seven,'tdk-linked');
    }
    if(index===5)mark('.dk-caption','tdk-taken');
    return;
  }
  if(m.id==='tricks'){
    // В режиме просмотра кнопка истории недоступна.
    const history=find('.tr-toggle');
    if(history)history.replaceWith(Object.assign(document.createElement('span'),{
      textContent:'Сыграно '+m.tricks.length+' из 9'
    }));
    if(index===1)mark('.tr-play [data-rank="7"]','tdk-ready');
    if(index===3||index===5)mark('.tr-last .tr-card');
    if(index===3||index===4)mark('.tr-trump b','tdk-linked');
    if(index===4)mark('.tr-play .tr-card','tdk-ready');
    if(index===5){
      // Рука пуста. Напомним две предыдущие открытые взятки.
      const mini=c=>'<b class="'+(Math.floor(c/9)%2?'tdk-red':'')+'">'+
        ['6','7','8','9','10','В','Д','К','Т'][c%9]+'♠♥♣♦'[Math.floor(c/9)]+'&#xfe0e;</b>';
      const pairs=m.tricks.slice(-2).map(({leader,first,second})=>
        '<span>'+mini(leader?second:first)+'<i>&gt;</i>'+mini(leader?first:second)+'</span>');
      find('.tr-hand').innerHTML='<div class="tdk-pairs">Две последние взятки<div>'+pairs.join('')+'</div></div>';
    }
    if(m.finished){
      const final=find('.tr-final');
      final.lastChild.textContent='Три взятки подряд';
      mark('.tr-points i:nth-last-child(-n+3)','tdk-run');
    }
    return;
  }
  if(m.id==='twenty'){
    const p=index?actor:0;
    const strip=find('.fc-last');
    strip.className='fc-last tdk-sum t'+p;
    if(m.finished){
      strip.textContent='Ничья · '+m.score.join(' = ');
      mark('.fc-label strong','tdk-total');
    }else if(m.done[p]){
      strip.textContent=(p?'Друг':'Вы')+' · Стоп · '+m.score[p];
      mark('.fc-seat.t'+p+' .fc-label span','tdk-stop');
    }else{
      const cards=table.querySelectorAll('.fc-seat.t'+p+' small');
      strip.textContent=Array.from(cards,c=>c.textContent).join(' + ')+' = '+m.score[p];
      if(!index)mark('.fc-seat.t1 .hand','tdk-before');
      if(index===0||index===1||index===5){
        mark('.fc-seat.t0 .facecard[aria-label^="Т "] small','tdk-value');
      }
    }
    return;
  }
  if(m.id!=='rps'&&m.id!=='penalty')return;
  const kick=m.id==='penalty';
  const foot=find('.fc-foot');
  if(!index){
    find('.fc-match strong').textContent=kick?'Прошлый удар':'Прошлая дуэль';
    find('.fc-outcome').textContent=kick?'Сейв друга':'Ваше очко';
  }
  if(index&&m.result)mark('.fc-point','tdk-run');
  if(kick){
    // Секторы привязаны к системе координат ворот. До раскрытия
    // подсвечиваем все три одинаково, независимо от тайного удара.
    const zone=(i,kind)=>'<rect class="tdk-zone '+kind+'" x="'+(39+98*i)+'" y="40" width="86" height="86" rx="10"/>';
    const r=m.result;
    const zones=r?zone(r.a,'tdk-shot')+(r.a===r.i?'':zone(r.i,'tdk-dive')):
      [0,1,2].map(i=>zone(i,'')).join('');
    find('.fc-net').insertAdjacentHTML('afterend',zones);
    if(index===1)foot.lastElementChild.textContent='Вратарь выбирает одну из трёх зон';
  }else if(m.result?.w===-1){
    // При одинаковых жестах очко не получает никто.
    find('.fc-vs').outerHTML='<svg class="fc-vs" aria-hidden="true" viewBox="0 0 32 32"><path d="M4 11H28M4 21H28" stroke="#ffe377" stroke-width="5" stroke-linecap="round"/></svg>';
    mark('.fc-token>div','tdk-equal');
  }
  if(index===0||index===3||(!kick&&index===1)){
    // Только завершённые дуэли. Бьющий меняется после каждого ответа,
    // поэтому прыжки друга относятся к ударам 1, 3, … .
    const moves=m.history.split('.',2*m.kicks);
    const past=[];
    for(let i=0;i<m.kicks;i++){
      if(!kick||i%2===0)past.push(Number(moves[2*i+1-i%2]));
    }
    const last=past.at(-1);
    let streak=1;
    while(streak<past.length&&past[past.length-1-streak]===last)streak++;
    const name=kick?['Влево','По центру','Вправо'][last]:['Камень','Ножницы','Бумага'][last];
    const note=foot.lastElementChild;
    note.className='tdk-repeats';
    note.innerHTML=(kick?'Прыжки друга':'Жесты друга')+'<b>'+name+' × '+streak+'</b>';
  }
}
return markDurak;
})();

const markFleet=(()=>{
// Учебные отметки живут в ячейках или в системе координат самой доски.
// При перелистывании paintTable заменяет их вместе с предыдущим кадром.
const cell=(table,i)=>table.querySelector('[data-play="'+i+'"]');
function pin(node,kind,delay=0){
  if(!node)return;
  const tip=document.createElement('span');
  tip.className='wf-tip wf-'+kind;
  tip.setAttribute('aria-hidden','true');
  tip.style.setProperty('--wf-delay',delay+'ms');
  node.append(tip);
}
function fleet(table,m,index){
  // Видны только результаты выстрелов. Длина и расположение кораблей не нужны.
  if(index<2){
    [32,41,52].forEach((i,j)=>pin(cell(table,i),'clue',70*j));
  }else if(index===2){
    pin(cell(table,45),'sight',160);
  }else{
    m.autoWater.forEach((i,j)=>pin(cell(table,i),'clue',150+65*j));
  }
}
function bridge(table,m,index){
  if(m.finished)return; // Победную цепь рисует само поле.
  const svg=table.querySelector('.hx-board');
  const wells=svg.querySelectorAll('.hx-well');
  // Координаты берём прямо из лунок. Размер пиксельной рамки ещё меняется.
  const center=i=>wells[i].getAttribute('transform').match(/translate\(([^)]+)\)/)[1];
  const line=(gap,a,b,team)=>'<path class="wf-span wf-'+team+'" d="M'+center(gap)+'L'+center(a)+' M'+center(gap)+'L'+center(b)+'"/>';
  let ink='';
  const gaps=[23,24].filter(i=>m.board[i]===-1);
  if(index){
    for(const i of gaps)ink+=line(i,30,17,'red');
    if(index===2)ink+=line(24,23,25,'mint');
  }
  for(const i of gaps){
    wells[i].classList.add('wf-pass');
    ink+='<g transform="translate('+center(i)+')"><ellipse class="wf-hole" rx="2.64" ry="3.1"/></g>';
  }
  svg.querySelector('.hx-preview').insertAdjacentHTML('beforebegin','<g aria-hidden="true">'+ink+'</g>');
}
function flood(table,m,index){
  const tiles=table.querySelectorAll('.paint');
  // В начале сравниваем два доступных захвата. Дальше на занятых клетках
  // оставляем маленький оттиск прежнего знака рядом с новой меткой игрока.
  if(!index){
    for(const i of [24,26,34,35,41,47])tiles[i].classList.add('wf-choice');
    return;
  }
  const shapes={
    0:'M16 6A10 10 0 1 1 15.99 6Z',1:'M16 3 29 16 16 29 3 16Z',
    3:'M6 6H26V26H6Z',4:'M16 2 20 11 30 12 22 19 25 29 16 24 7 29 10 19 2 12 12 11Z'
  };
  for(const i of m.changed){
    const tile=tiles[i];
    tile.classList.add('wf-taken');
    tile.insertAdjacentHTML('beforeend','<svg class="wf-stamp" viewBox="0 0 32 32" aria-hidden="true"><path d="'+shapes[m.paint[i]]+'"/></svg>');
  }
  if(index===4)tiles[48].classList.add('wf-choice');
}
function route(table,m,index){
  const chart=table.querySelector('.tr-map');
  const xy=i=>[10+i%5*20,10+Math.floor(i/5)*20];
  const trail=m.trails[0].slice(-index-1);
  let ink='';
  for(let k=1;k<trail.length;k++){
    const [x,y]=xy(trail[k-1]),[u,v]=xy(trail[k]);
    const dx=Math.sign(u-x),dy=Math.sign(v-y);
    const angle=Math.atan2(dy,dx)*180/Math.PI;
    const px=u-dx*10,py=v-dy*10;
    const current=k===index;
    ink+='<g class="'+(current?'wf-leg':'wf-trail')+'">'+
      '<path class="wf-dashes" d="M'+x+' '+y+'L'+(current?px:u)+' '+(current?py:v)+'"/>'+
      '<circle class="wf-port" cx="'+x+'" cy="'+y+'" r="1.7"/>'+
      (current?'<path class="wf-arrow" transform="translate('+px+' '+py+') rotate('+angle+')" d="M1 0-3-2.4-2 0-3 2.4Z"/>':'')+'</g>';
  }
  // Единственный выход Мяты. После прыжка на ловушку он перекрыт.
  if(index<2){
    const sign=index?'<circle class="wf-stop" r="3.1"/><path class="wf-cross" d="M-1.25-1.25 1.25 1.25M1.25-1.25-1.25 1.25"/>':
      '<circle class="wf-open" r="3.1"/><path class="wf-exit" d="M-1.55.05 0-1.65 1.55.05M0-1.65V1.6"/>';
    table.insertAdjacentHTML('beforeend','<svg class="tr-map wf-gate" viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(30 60)">'+sign+'</g></svg>');
  }
  if(!index||index===3)cell(table,0).classList.add('wf-chest');
  if(!index)cell(table,16).classList.add('wf-before');
  chart.innerHTML=ink;
}
function markFleet(table,m,actor,index){
  if(!table.closest('#game.studying'))return;
  switch(m.id){
    case 'fleet':fleet(table,m,index);break;
    case 'hex':bridge(table,m,index);break;
    case 'flood':flood(table,m,index);break;
    case 'treasure':route(table,m,index);break;
  }
}
return markFleet;
})();

const markPairs=(()=>{
// Числа шагов относятся к позициям из study-pairs.json. Подсказки живут
// внутри клеток и в той же системе координат, что и выигрышные линии.
const sizes = {xo:3, four:7, five:9, flip:8, pairs:4};

function markPairs(table, m, actor, index) {
  const n = sizes[m.id];
  if (!n || !table.closest('#game.studying')) return;
  table.querySelectorAll('.tp-guide').forEach(el => el.remove());
  // Подготовительный ход не относится к показу. Не выдаём его за ответ.
  if (!index) {
    table.classList.remove('line-away');
    for (const node of table.querySelectorAll('.recent,.latest-axis,.pair-latest,.turned'))
      node.classList.remove('recent', 'latest-axis', 'pair-latest', 'turned');
  }

  function mark(i, type, text = '') {
    const el = table.querySelector('[data-play="' + i + '"]');
    if (!el) return;
    const hint = document.createElement('i');
    hint.setAttribute('aria-hidden', 'true');
    hint.className = 'tp-guide tp-' + type;
    hint.textContent = text;
    el.append(hint);
  }

  // Размеры вычисляет браузер. Поворот телефона и перенос подписи
  // сохраняют привязку к сетке без замеров, таймеров и подписок.
  const traces = [];
  function ring(x, y, kind = '') {
    traces.push(`<g transform="translate(${x * 100 + 50} ${y * 100 + 50})">
      <g class="tp-spot">
        <circle r="32" stroke="#14274f" fill="#fff8da" stroke-width="10"/>
        <circle r="32" stroke="#ffdc59" stroke-width="6" stroke-dasharray="12 8"/>
        ${kind === 'mint'
          ? '<circle r="13" stroke="#0b7167" stroke-width="7"/>'
          : '<path d="M0 -17 17 0 0 17 -17 0Z" stroke="#ab371e" stroke-width="6"/>'}
      </g></g>`);
  }
  function route(path, type = '', lag = 0) {
    const d = `d="${path}"${type === 'tp-edge' ? ' pathLength="1"' : ''}`;
    traces.push(`<g class="tp-path ${type}" style="--tp-lag:${lag}ms"><path ${d} stroke="#12244d" stroke-width="11"/><path ${d} stroke="#ffdf5a" stroke-width="6"/></g>`);
  }
  function fall(x, y) {
    const cx = 100 * x + 50, bottom = 100 * y + 3;
    route(`M${cx} 65V${bottom - 44}`, 'tp-fall');
    route(`M${cx - 17} ${bottom - 17}l17 17 17 -17`);
  }

  if (m.id === 'xo') {
    if (index === 1) for (const i of [1, 3, 5, 7]) mark(i, 'side');
    if (index === 2) mark(6, 'circle');
    if (index === 3) mark(3, 'cross tp-up');
    if (index === 3 || index === 4) mark(7, 'cross tp-right');
  }
  if (m.id === 'four') {
    if (index === 0) fall(3, 5);
    if (index === 1) {
      ring(3, 4);
      route('M331 535l19 19 19 -19M331 558l19 19 19 -19');
    }
    if (index === 2) {
      fall(4, 5);
      ring(4, 5, 'mint');
    }
    if (index === 3) {
      fall(3, 5);
      ring(3, 5, 'mint');
    }
    if (index === 4) {
      fall(3, 4);
      ring(3, 4);
    }
  }
  if (m.id === 'five') {
    if (index === 0) ring(4, 4, 'mint');
    if (index === 1) ring(1, 4);
    if (index === 1 || index === 2) ring(6, 4);
  }
  if (m.id === 'flip') {
    if (index === 0) {
      mark(9, 'gain', '+4');
      mark(29, 'gain', '+4');
    }
    if (index === 1) {
      ring(0, 0);
      for (let i = 0; i < 4; i++) {
        const p = 80 + 100 * i;
        route(`M${p} ${p}l40 40`, '', 60 + i * 80);
      }
    }
    if (index === 2) mark(0, 'corner');
    if (index === 3) {
      mark(0, 'corner');
      ring(4, 0);
    }
    if (index === 4) route('M45 5H455Q495 5 495 45V55Q495 95 455 95H45Q5 95 5 55V45Q5 5 45 5Z', 'tp-edge');
  }
  if (m.id === 'pairs') {
    if (index === 0) for (const i of [0, 3, 12, 15]) mark(i, 'memory tp-soft');
    if (index > 0) table.querySelector('[data-play="' + m.reveal[1] + '"]')?.classList.add('tp-second');
    if (index === 2) mark(0, 'memory tp-recall');
    if (index >= 3 && actor >= 0) {
      for (const [k, i] of m.reveal.entries()) mark(i, 'memory tp-win tp-order-' + (k + 1));
    }
  }
  if (!traces.length) return;
  const h = m.id === 'four' ? 6 : n;
  table.insertAdjacentHTML('beforeend', `<svg aria-hidden="true" class="tp-guide tp-map"
    viewBox="0 0 ${n * 100} ${h * 100}" preserveAspectRatio="none" fill="none"
    stroke-linecap="round" stroke-linejoin="round">${traces.join('')}</svg>`);
}
return markPairs;
})();

const markPuzzles=(()=>{
// Все пометки живут на клетках текущего кадра. Никаких координат экрана
// или таймеров — при повороте телефона метка меняет размер вместе с клеткой.
const tpAll=(root,selector)=>Array.from(root.querySelectorAll(selector));
function tpAdd(root,name,text='',tag='span'){
  const el=document.createElement(tag);
  el.className=name;el.textContent=text;root.append(el);return el;
}
function tpDelay(el,i){el.style.setProperty('--tp-delay',i*95+'ms')}
function tpMines(table,m,actor,index){
  const cells=tpAll(table,'.pz-square');
  const corner=[0,1,7,8];
  cells.forEach((c,i)=>{if(!corner.includes(i))c.classList.add('tp-soft')});
  // На первом кадре флажок принадлежит подготовке позиции.
  const clue=cells[0];
  clue.classList.remove('pz-last','pz-spent-clue');
  clue.querySelector('.pz-pin')?.remove();
  clue.classList.add('pz-source');
  for(const i of corner.slice(1)){
    if(m.board[i]!==-1)continue;
    const c=cells[i];c.classList.add('pz-target','pz-sure','tp-sight');
    tpDelay(c,index?0:corner.indexOf(i)-1);
    c.innerHTML='<svg viewBox="-25 -25 50 50" aria-hidden="true"><g fill="none" stroke="#162653" stroke-width="3.5" stroke-linecap="round"><circle r="13"/><path d="M0-20V-9M0 9V20M-20 0H-9M9 0H20"/></g><circle r="4" fill="#162653"/></svg>';
  }
}
function tpCode(table,m,actor,index){
  const signs=tpAll(table,'.pz-sign'),slots=tpAll(table,'.pz-slot');
  const rows=tpAll(table,'.pz-entry');
  // Видны три строки из шести — столько попыток в этом примере.
  for(const row of rows.slice(3))row.hidden=true;
  const answer=table.querySelector('.pz-answer');
  answer.querySelector('.pz-confirm').remove();
  tpAdd(answer,'tp-caption',['Секретный код','Два совпадения','Остался один знак','Код разгадан'][index]);
  for(const [i,slot] of slots.entries()){
    slot.classList.remove('pz-next');
    if(index<3)slot.textContent='?';
    if(index===2&&i<2){
      slot.replaceChildren(signs[m.log[0].signs[i]].querySelector('svg').cloneNode(true));
      slot.classList.add('pz-solved');
    }
  }
  if(index<2)return;
  for(const [j,entry] of m.log.entries()){
    const symbols=tpAll(rows[j],':scope > div > span');
    for(const [i,s] of symbols.entries())s.classList.add(i===2&&j<2?'tp-out':'tp-match');
    const last=signs[entry.signs[2]];
    if(j<2)last.classList.add('tp-out');
  }
  const fixed=m.finished?m.log.at(-1).signs:m.log[0].signs.slice(0,2);
  for(const i of fixed)signs[i].classList.add('tp-match');
  if(index===2)signs.find(s=>!s.matches('.tp-match,.tp-out'))?.classList.add('tp-only');
}
function tpGarden(table,m,actor,index){
  const cells=tpAll(table,'.pz-crop');
  const basket=tpAdd(table,'tp-basket');
  function tally(fruit,count){
    const cell=cells[m.board.indexOf(fruit)];
    const icon=cell?.querySelector('.pz-fruit svg')||table.querySelector('.pz-picked-up svg');
    const item=tpAdd(basket,'tp-crop'+(index?' pz-side'+actor:''));
    if(icon)item.append(icon.cloneNode(true));
    tpAdd(item,'',count+' × '+count+' =');
    tpAdd(item,'tp-points',String(count**2));
  }
  if(index){
    tally(m.harvest.fruit,m.harvest.cells.length);
    for(const i of m.harvest.cells){
      if(m.board[i]<0)tpAdd(cells[i],'tp-picked');
    }
    // Один связный блок после сбора лимонов, затем один блок из шести груш.
    for(const c of cells)if(c.matches('.pz-ripe0,.pz-ripe1'))c.classList.add('pz-picked');
  }else{
    for(const [i,g] of m.groups.entries())if(g?.length>1&&g[0]===i)tally(m.board[i],g.length);
  }
}
function tpVaults(table,m){
  const foot=table.querySelector('.pz-foot'),prizes=m.opened;
  foot.querySelector('.pz-confirm')?.remove();
  const strip=tpAdd(foot,'tp-vault');
  if(!prizes){
    strip.textContent='По одному сейфу в каждом ряду';
    tpAll(table,'.pz-row').forEach((row,i)=>{row.classList.add('tp-row');tpDelay(row,i)});
    return;
  }
  const cells=tpAll(table,'.pz-safe');
  tpAdd(strip,'tp-columns','Столбцы\nс тройками');
  for(const [i,row] of prizes.rows.entries()){
    const col=row.indexOf(3),key=cells[3*i+col],miss=col!==prizes.cols[i];
    const badge=tpAdd(strip,'tp-col'+(miss?' tp-missed':''),String(col+1));
    key.classList.add('tp-jackpot');
    tpDelay(key,i);tpDelay(badge,i);
    if(miss){
      key.classList.add('tp-missed');
      cells[3*i+prizes.cols[i]].classList.add('tp-wrong');
    }
  }
}
function tpPipes(table,m,actor,index){
  tpAll(table,'.pipes-tile').forEach((el,i)=>{
    if(i%6>2||i>=18)el.classList.add('tp-soft');
    if(i!==7)return;
    const ring=tpAdd(table,'tp-valve');
    ring.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#162653" stroke-width="7" stroke-linecap="round" fill="none"><path d="M14 36A19 19 0 1 1 43 47"/><path d="M44 39L42 48L51 49"/></g><g stroke="#ffdf54" stroke-width="3.5" stroke-linecap="round" fill="none"><path d="M14 36A19 19 0 1 1 43 47"/><path d="M44 39L42 48L51 49"/></g></svg>';
  });
  tpAll(table,'.pipes-drop').forEach((el,i)=>{
    if(i%5>1||i>=10)el.classList.add('tp-soft');
    if(index===4&&i===5)el.classList.add('tp-again');
  });
}
function tpEcho(table,m,actor,index){
  const strip=table.querySelector('.echo-legend span'),gems=tpAll(table,'.echo-gem');
  const report=m.echoResult,failed=report&&!report.correct;
  const title=table.querySelector('.echo-legend b');
  title.textContent=['Начало серии','Две пары','Повтор в конце','Три пары','5-я вспышка · янтарь','Новая серия'][index];
  if(failed){
    // Движок уже выдал новую серию из трёх. В разборе ошибки нужна
    // предыдущая шестёрка, повторённая с добавлением шестого камня.
    const previous=parseInt(m.history.split('.').at(-3),36);
    strip.replaceChildren();
    for(let j=0;j<6;j++){
      const gem=gems[(previous>>>(2*j))&3];
      const stone=tpAdd(strip,'echo-note'+(j===report.step-1?' tp-fifth':''),'','i');
      stone.style.setProperty('--echo-color',gem.style.getPropertyValue('--echo-color'));
      stone.append(gem.querySelector('svg').cloneNode(true));
    }
  }else if(report?.added!=null){
    gems[report.added].classList.add('echo-added');
    strip.lastElementChild.classList.add('tp-added');
  }
  tpAll(strip,'.echo-note').forEach((stone,i)=>tpDelay(stone,i));
}
const tpMarks={mines:tpMines,code:tpCode,garden:tpGarden,vaults:tpVaults,pipes:tpPipes,echo:tpEcho};
function markPuzzles(table,m,actor,index){
  if(!table.closest('#game.studying'))return;
  tpMarks[m.id]?.(table,m,actor,index);
}
return markPuzzles;
})();

const markRoutes=(()=>{
function markRoutes(table,m,actor,index){
 if(m.id!=='isola'&&m.id!=='trail')return;
 const ice=m.id==='isola',tiles=table.querySelectorAll(ice?'.tile.ice':'.tile.road');
 if(tiles.length!==49)return;
 for(const p of [0,1])tiles[m.players[p]].classList.toggle('fm-current',p===actor&&!m.finished);
 const p=ice&&index===4?0:1,spot=m.players[p],origin=tiles[spot];
 if(m.finished){origin.classList.add('route-locked');return}
 for(let to=0;to<49;to++){
   if(m.board[to]!==-1)continue;
   const dx=to%7-spot%7,dy=Math.floor(to/7)-Math.floor(spot/7);
   if(Math.max(Math.abs(dx),Math.abs(dy))!==1||(!ice&&dx&&dy))continue;
   const angle=Math.round(Math.atan2(dy,dx)*180/Math.PI);
   tiles[to].insertAdjacentHTML('beforeend',`<svg aria-hidden="true" class="route-gap" viewBox="0 0 42 42">
     <circle cx="21" cy="21" r="13.5" stroke-dasharray="4.3 4.2" fill="${ice?'#fff':'#15365a'}"/>
     <path transform="rotate(${angle} 21 21)" d="M14 21h14m-6-6 6 6-6 6" fill="none" stroke-width="3.3"/>
   </svg>`);
 }
}
return markRoutes;
})();

const markTactics=(()=>{
// Координаты в долях игрового поля. Слой живёт ровно один кадр разбора
// и меняет размер вместе с сеткой, в том числе при повороте телефона.
const sizes={amazons:6,fox:7,misere:4,stairs:5};
const group=(x,y,art,angle=0)=>'<g transform="translate('+x+' '+y+') rotate('+angle+')">'+art+'</g>';
const arrow='<path d="M-12-4H-2V-10L11 0-2 10V4H-12Z" fill="#6ff6d2"/>';
const lock='<circle r="12" fill="#fff9dd"/><path d="M-5-2V-5A5 5 0 0 1 5-5V-2" fill="none"/>'+
  '<rect x="-7" y="-3" width="14" height="11" rx="3" fill="#ffcb4d"/><path d="M0 1V4"/>';
const spark='<path d="M0-9Q2-2 8 0Q2 2 0 9Q-2 2-8 0Q-2-2 0-9Z" fill="#ffdc59"/>';
const ring='<circle r="14" fill="#afffe3"/><circle r="7" fill="#178878" stroke="#fff"/>';
const route=d=>'<g class="tt-route"><path d="'+d+'"/><path d="'+d+'"/></g>';
const pop=art=>'<g class="tt-pop">'+art+'</g>';
const corners='<path d="M-13-26H-19Q-26-26-26-19V-13M13-26H19Q26-26 26-19V-13'+
  'M13 26H19Q26 26 26 19V13M-13 26H-19Q-26 26-26 19V13" class="tt-corners"/>';

// Дуга огибает гуся. Её конец показывает именно свободное место за ним.
function leap([x,y],[u,v]){
  const dx=(u-x)/128,dy=(v-y)/128;
  const point=(along,side)=>[x+along*dx-side*dy,y+along*dy+side*dx];
  return route('M'+point(14,23)+'Q'+point(64,61)+' '+point(114,16))+
    pop(group(u,v,ring))+group(...point(111,19),arrow,Math.atan2(dy,dx)*180/Math.PI-42);
}

function markTactics(table,m,actor,index){
  const n=sizes[m.id];
  if(!n||!table?.closest?.('#game.studying'))return;
  const grid=table.querySelector('.tk-grid');
  if(!grid)return;
  grid.dataset.ttStep=index;
  grid.querySelector('.tt-art')?.remove();
  for(const cell of grid.querySelectorAll('.tt-focus,.tt-locked,.tt-prey,.tt-risk')){
    cell.classList.remove('tt-focus','tt-locked','tt-prey','tt-risk');
  }
  // В «Лисе и гусях» Коралл смотрит на стаю снизу.
  const flipped=m.id==='fox'&&grid.querySelector('.tk-cell').dataset.play==='46';
  const xy=i=>{
    const slot=flipped?n*n-1-i:i;
    return [(slot%n+.5)*64,(Math.floor(slot/n)+.5)*64];
  };
  const at=(i,art,dx=0,dy=0,angle=0)=>{
    const [x,y]=xy(i);
    return group(x+dx,y+dy,art,angle);
  };
  const highlight=(i,kind='focus')=>{
    grid.querySelector('[data-play="'+i+'"]')?.classList.add('tt-'+kind);
  };
  let art='';
  if(m.id==='amazons'){
    if(!index){
      // Свободный путь Мяты не должен выглядеть как совет походить за неё.
      art=route('M186 32H352')+[3,4,5].map(i=>at(i,'<circle r="7" fill="#afffe3"/>')).join('');
    }else if(index===1){
      highlight(2,'locked');
      art=pop(at(2,lock,18,17))+at(3,corners);
    }else if(index===2){
      highlight(1);
      art=pop(at(1,corners)+at(1,arrow,-14)+at(1,arrow,14,0,180));
    }else if(m.finished){
      for(const i of [0,2]){
        highlight(i,'locked');
        art+=pop(at(i,lock,18,17));
      }
    }
  }else if(m.id==='fox'){
    const trail=[39,37,23,21];
    if(index>0&&index<trail.length){
      const a=trail[index-1],b=trail[index];
      highlight((a+b)/2,'prey');
      art=leap(xy(a),xy(b));
    }else if(m.finished){
      const [x,y]=xy(trail[3]),turns=trail.slice(0,3);
      art=route('M'+turns.map(xy).join('L')+'L'+[x+(flipped?-26:26),y]);
      turns.forEach((i,k)=>{
        art+=at(i,'<circle r="6" fill="#ffe27a"/>');
        const badge='<circle r="15" fill="'+(k===2?'#ffdb55':'#afffe3')+'"/>'+
          '<text y="7" font-size="20" font-weight="850" text-anchor="middle" stroke="none" fill="#162653">'+(7+k)+'</text>';
        art+=pop(at((i+trail[k+1])/2,badge));
      });
    }
  }else if(m.id==='misere'){
    if(!index){
      for(const i of [1,15])highlight(i);
    }else if(index===1){
      highlight(12);
    }else if(index===2){
      // Пунктиром показаны только возможные нолики, а не сделанные ходы.
      const ghost='<circle class="tt-ghost" r="15"/>';
      for(const i of [1,13])highlight(i,'risk');
      art=route('M96 48V208')+pop(at(1,ghost)+at(13,ghost));
    }else if(index===3){
      highlight(13,'risk');
      art=route('M224 96L108 212')+pop(at(13,'<path class="tt-ghost" d="M-12-12L12 12M-12 12L12-12"/>'));
    }
  }else if(m.id==='stairs'){
    if(!index){
      highlight(11);
    }else if(!m.finished){
      highlight(13);
      art=pop(at(12,arrow,32,-11));
      if(index===1){
        highlight(11);
        art+=pop(at(12,arrow,-32,-11,180));
      }else art+=pop(at(11,lock,18,-18));
    }else art=pop(at(13,spark,20,-20));
  }
  if(!art)return;
  const side=n*64;
  grid.insertAdjacentHTML('beforeend','<svg class="tt-art" display="none" aria-hidden="true" viewBox="0 0 '+side+' '+side+'">'+
    '<g fill="none" stroke="#162653" stroke-width="2.3">'+art+'</g></svg>');
}
return markTactics;
})();

const marks={
  amazons:markTactics,
  ataxx:markDraughts,
  bowling:markArcades,
  boxes:markCorridor,
  chess:markChess,
  code:markPuzzles,
  corners:markDraughts,
  curling:markArcades,
  darts:markArcades,
  dice:markDomino,
  domino:markDomino,
  draughts:markDraughts,
  durak:markDurak,
  echo:markPuzzles,
  five:markPairs,
  fleet:markFleet,
  flip:markPairs,
  flood:markFleet,
  four:markPairs,
  fox:markTactics,
  garden:markPuzzles,
  golf:markArcades,
  hex:markFleet,
  hoops:markArcades,
  isola:markRoutes,
  kalah:markCorridor,
  mill:markChess,
  mines:markPuzzles,
  minigo:markChess,
  misere:markTactics,
  nim:markCorridor,
  pairs:markPairs,
  penalty:markDurak,
  pig:markDomino,
  pipes:markPuzzles,
  race:markDraughts,
  rps:markDurak,
  run:markCorridor,
  sim:markChess,
  sos:markDomino,
  stacks:markDraughts,
  stairs:markTactics,
  sum:markDomino,
  trail:markRoutes,
  treasure:markFleet,
  tricks:markDurak,
  twenty:markDurak,
  vaults:markPuzzles,
  xo:markPairs
};
export function mark(table,m,actor,index){marks[m.id]?.(table,m,actor,index)}
