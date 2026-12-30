// «Вдвоём». Награды рисуются без шрифтов, внешних ресурсов и SVG-идентификаторов.
// Одну и ту же медаль можно одновременно показать в каталоге и в итогах партии.
const ink='#162653',white='#fffff6',cream='#fff0a3';
const red='#ff7359',mint='#49ddbc',gold='#ffcf42',blue='#6acaff',lilac='#aa98ff';
const p=(d,f='none',s=ink,w=2.6)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const fill=(d,f)=>`<path d="${d}" fill="${f}"/>`;
const line=(d,s,w=2)=>p(d,'none',s,w);
const circle=(x,y,r,f,s='none',w=2.5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const box=(x,y,w,h,r,f,s=ink,t=2.5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="${t}"/>`;
const group=(transform,art)=>`<g transform="${transform}">${art}</g>`;
const at=(x,y,art,a=0,k=1)=>group(`translate(${x} ${y}) rotate(${a}) scale(${k})`,art);
const mirror=art=>group('scale(-1 1)',art);
const round=v=>Math.round(v*10)/10;
const point=(r,a)=>round(r*Math.sin(a))+' '+round(-r*Math.cos(a));
const glint=(x,y,k=1)=>at(x,y,p('M0-9Q1-1 8 0Q1 1 0 9Q-1 1-8 0Q-1-1 0-9Z',white,ink,1.9),8,k);
const dotStar=(x,y,k=1)=>at(x,y,fill('M0-5 1.2-1.3 4.5 0 1.2 1.3 0 5-1.2 1.3-4.5 0-1.2-1.3Z',white),0,k);

const metals={
 gold:['#a95623','#e28026','#ffad31','#ffd24a','#ffec7e','#fffddd'],
 copper:['#903b40','#bf4d37','#e97841','#ffa35f','#ffd495','#fff4d3'],
 silver:['#445587','#677eaf','#97acd6','#bed8f7','#d6f1ff','#ffffff'],
 ice:['#1b577b','#2683ab','#4bbbd9','#88e0f0','#c2fbfa','#ffffff']
};
const enamel={
 azure:['#163372','#336ac1','#74c9ff'],water:['#0b586d','#138e9c','#67e3cb'],
 royal:['#31267d','#6641ba','#a18cf4'],berry:['#742652','#bb386a','#fa84a7'],
 ember:['#8e292f','#d64332','#ff9465'],deep:['#14295c','#293b8b','#567cce']
};
const silks={
 coral:['#b83440',red,'#ffa17b'],jade:['#08707a',mint,'#a1f7da'],
 blue:['#213f95','#497cef','#9fcaff'],plum:['#4d288d','#9869ea','#d8b8ff'],
 pink:['#a72f65','#f668a6','#ffaed7'],sky:['#17699f','#38bbea','#9ce9fd']
};
function ribbon(color){
 const [dark,base,light]=silks[color];
 return p('M-28 22-43 67-26 61-14 71 1 30Z',base,ink,3.4)+
  fill('M-26 26-38 63-31 60-19 27Z',light)+
  fill('M-18 65-15 68-4 36-9 37Z',dark)+
  line('M-32 58-25 37',cream,2.4)+
  fill('M-30 33Q-21 42-5 45L-8 54Q-20 52-34 44Z','#1b205b64');
}

// Сегменты обода имеют общую кромку. Порядок оттенков задаёт два источника света.
function rim(metal,shape){
 const colors=metals[metal],flat=shape==='coin',scallop=shape==='sun'||shape==='flower';
 const n=shape==='sun'?24:shape==='flower'?20:shape==='octagon'?8:12;
 const step=2*Math.PI/n;
 const vertices=Array.from({length:n},(_,i)=>{
  const radius=scallop?(i%2?43:shape==='sun'?49:48):flat?46:47;
  const a=step*(flat||scallop?i:i+.5);
  return {a,outer:point(radius,a),inner:point(38.5,a)};
 });
 const arc=(r,back=false)=>flat?`A${r} ${r} 0 0 ${back?0:1} `:'L';
 const silhouette='M'+vertices[0].outer+vertices.slice(1).map(v=>arc(46)+v.outer).join('')+arc(46)+vertices[0].outer+'Z';
 const facets=vertices.map((v,i)=>{
  const next=vertices[(i+1)%n];
  const lit=Math.cos(v.a+step/2+.68);
  const tone=scallop?(lit>.18?i%2?5:3:i%2?3:2):
   [4,3,2,3,2,1,2,4,3,5,4,5][Math.floor(i*12/n)];
  return fill('M'+v.outer+arc(46)+next.outer+'L'+next.inner+arc(38.5,true)+v.inner+'Z',colors[tone]);
 }).join('');
 return group('translate(0 3)',p(silhouette,colors[0],ink,3.2))+
  p(silhouette,colors[3],ink,3.4)+facets+line(silhouette,ink,3.1)+
  circle(0,0,38.2,colors[1],colors[5],1.6)+
  circle(0,1.2,36.4,colors[4],colors[0],1.3);
}
function face(color){
 const [base,mid,light]=enamel[color];
 return circle(0,0,34.6,base,ink,2.7)+circle(0,1.6,32,mid)+
  fill('M-31-5A32 32 0 0 1 31-5Q3-17-31 7Z','#ffffff21')+
  fill('M-31 9Q-8 32 31 9A32 32 0 0 1-31 9Z','#14205242')+
  line('M-28-10A30 30 0 0 1-12-27M-6-29L-3-29.5',light,1.9)+
  line('M18 25Q25 21 28 14','#ffffff55',1.8);
}
function wings(){
 const left=p('M-29-6-61-11Q-61 0-53 4L-57 5Q-55 13-48 15L-51 17Q-44 27-32 24Z',gold,ink,3)+
  fill('M-58-8-34-4-35 3-54 0Z',cream)+
  line('M-53 4-36 8M-48 15-35 16','#ad591f',2.4);
 return left+mirror(left);
}

// Финишный флаг. Все квадраты следуют общему изгибу ткани.
function first(){
 const x=[-17,-7,3,13,23],y=[-18,-21,-17,-13,-17],q=[-23,-20,-13,-13];
 const span=(i,k,back=false)=>{
  const j=back?i:i+1;
  return 'Q'+(x[i]+5)+' '+(q[i]+k)+' '+x[j]+' '+(y[j]+k);
 };
 const cloth='M-17-18'+[0,1,2,3].map(i=>span(i,0)).join('')+'v24'+[3,2,1,0].map(i=>span(i,24,true)).join('')+'Z';
 let pattern='';
 for(let i=0;i<4;i++)for(let r=0;r<3;r++)if((i+r)%2===0){
  pattern+='M'+x[i]+' '+(y[i]+r*8)+span(i,r*8)+'v8'+span(i,r*8+8,true)+'Z';
 }
 const flag=line('M-17-22V20',ink,7)+line('M-17-22V20',gold,3.2)+
  fill(cloth,white)+fill(pattern,ink)+fill('M-6-21Q0-18 6-16V8Q0 5-6 3Z','#5578c03d')+
  line(cloth,ink,2.5)+circle(-17,-22,3.5,gold,ink,2)+circle(-18,-23,1.1,white);
 const pawn=p('M-5-2Q-4 3-10 8V11Q0 14 10 11V8Q4 3 5-2Z',red)+
  fill('M-8 8Q0 10 8 8V10Q0 12-8 10Z','#bf3d39')+
  circle(0,-5,7.2,red,ink)+line('M-4-6Q-3-9 0-9',white,2.1);
 return at(-1,0,flag,-8)+at(9,13,pawn)+dotStar(-3,15,.8)+dotStar(24,-1,.6);
}

function phone(color){
 return box(-10.5,-18.5,21,37,4.2,white,ink,2.8)+
  box(-8,-15.5,16,29,2.7,color,'none')+
  fill('M-7-13Q-7-15-5-15H7V-7L-7 4Z','#ffffff59')+
  line('M-3-14H3',ink,2.8)+line('M-2 15.4H2',ink,1.8);
}
function duo(){
 const handles='M-8 1H-15Q-15 11-6 10M8 1H15Q15 11 6 10';
 const cup=line(handles,ink,6)+line(handles,gold,2.3)+
  p('M-11-3H11Q11 10 3 12V16H8V20H-8V16H-3V12Q-11 10-11-3Z',gold)+
  fill('M8-1H4Q5 7-1 11Q7 9 8-1Z','#ec8a29')+
  line('M-8 0Q-7 5-5 6',white,1.9)+line('M-7 16H7','#966035',1.8);
 return at(-12.4,-3,phone(red),-13)+at(12.4,-3,phone(mint),13)+
  at(0,6,cup)+dotStar(0,-19,1.1)+dotStar(-23,12,.64)+dotStar(23,12,.64);
}

function hard(){
 const side=box(-24,-7,9,16,3.8,'#8297c8')+line('M-21-3V4','#ecf5ff',1.8);
 const visor='M-13-7H13Q16-7 16-3V4Q16 8 12 8H-12Q-16 8-16 4V-3Q-16-7-13-7Z';
 const bolt=p('M18 5 7 19H14L12 28 25 13H18L21 5Z',gold,ink,2.3)+
  fill('M18 7 10 18H14L20 7Z',cream);
 return line('M0-15V-23',ink,4)+circle(0,-24,4,red,ink,2.3)+circle(-1,-25,1.3,white)+
  side+mirror(side)+box(-18,-16,36,35,8,'#bfd7f0',ink,2.9)+
  fill('M-16-6V-9Q-16-14-10-14H10Q14-14 16-9Q0-12-16-6Z',white)+
  fill('M-15 11Q1 15 16 8V12Q15 17 9 17H-10Q-14 17-15 11Z','#7992bb')+
  p(visor,'#101e4c',ink,1.9)+fill('M-14-4H13L-14 1Z','#456296')+
  line('M-10-1-5 2M5 2 10-1','#ff8563',3.3)+line('M-5 13V14M0 13V14M5 13V14',ink,2.5)+bolt;
}

function variety(){
 const die=p('M-20-11Q-20-14-17-16L-9-21Q-7-22-4-22H18Q22-22 22-18V9Q22 12 19 14L11 19H-16Q-20 19-20 15Z',mint)+
  p('M10-13 21-19V9Q21 12 17 14L10 19Z',red,ink,2.1)+
  line('M-11-17H10','#baffed',1.8)+
  box(-20,-14,31,34,4.8,white,ink,2.6)+
  fill('M-18 12Q-4 16 9 11V16Q9 18 5 18H-15Q-18 18-18 15Z','#ccdeff')+
  [[-12,-5],[3,-5],[-4.5,3],[-12,11],[3,11]].map(([x,y])=>circle(x,y,3.1,ink)).join('')+
  line('M16-9V-7M16 5V7',ink,3.3);
 return at(0,0,die,-10)+dotStar(-23,-10,.76)+dotStar(20,15,1);
}

function all(){
 const crown=p('M-21 11-25-13-12-5 0-22 12-5 25-13 21 11Z',gold,ink,2.9)+
  fill('M-23-9-11-2-9 9H-17ZM0-18V9H-10ZM22-9 12-2 9 9H17Z',cream)+
  fill('M0-18 10-3 13 9H5ZM21-7 20 9H15Z','#ed8525')+
  p('M-19 9Q0 6 19 9L18 17Q0 14-18 17Z','#ffba33',ink,2.4)+
  line('M-15 11Q1 9 15 11',cream,2.1)+
  p('M0-7 7 1 0 10-7 1Z','#ff554e',ink,2.3)+
  fill('M0-4 4 1 0 3-4 1Z','#ffad75')+fill('M-4 1H0V7Z','#c92846')+
  circle(-14,3,2.5,mint,ink,1.6)+circle(14,3,2.5,mint,ink,1.6);
 return crown+[[-25,-13],[25,-13],[0,-22]].map(([x,y])=>
  circle(x,y,3.9,gold,ink,2.3)+circle(x-1,y-1,1.3,white)).join('')+
  dotStar(14,-19,.8)+dotStar(-15,-18,.45)+dotStar(2,23,.68);
}

function star(bright=gold,shade='#f58a26'){
 const d='M0-15 4.5-5 15-4 7 3.5 9 14 0 9-9 14-7 3.5-15-4-4.5-5Z';
 return fill(d,bright)+fill('M0-15V0L-4.5-5ZM-15-4 0 0-7 3.5ZM0 0 15-4 4.5-5Z',cream)+
  fill('M0 0 15-4 7 3.5 9 14ZM0 0 0 9-9 14Z',shade)+line(d,ink,2.4);
}
function streak(){
 const trails=fill('M-25 0-12 11-13 6 0 19 13 6 12 11 25 0 14 19 9 16 0 29-9 16-14 19Z','#ff8a45')+
  fill('M-20 6-7 14 0 22 7 14 20 6 10 16 9 14 0 25-9 14-10 16Z',cream);
 return trails+at(-18,-5,star(),-18,.72)+at(18,-5,star(),18,.72)+
  at(0,0,star('#ffde50','#f98b2a'),0,1.15)+
  line('M-12-19-14-23M0-22V-27M12-19 14-23',cream,2.7)+dotStar(-3,-5,.74);
}

function rematch(){
 const arrow=(f,h,s)=>p('M-24 0A24 24 0 0 1 14-19L20-25 24-4 4-7 9-12A15 15 0 0 0-14 0Z',f,ink,2.6)+
  fill('M-22-2Q-22-14-8-20A19 19 0 0 0-17-2ZM9-8 22-6 15-12Z',s)+
  line('M-17-12Q-10-22 3-20M18-20 19-16',h,2.1);
 return arrow(red,cream,'#cf4843')+group('rotate(180)',arrow(mint,white,'#12958f'))+
  at(0,0,star(),0,.55);
}

function ten(){
 const stack=(color,shade,top)=>{
  let pile='';
  for(let i=4;i>=0;i--){
   const y=i*5.5;
   pile+=at(0,y,p('M-10-1V4C-10 10 10 10 10 4V-1Z',color,ink,2)+
    fill('M4 3 9 1V4Q8 6 4 6Z',shade)+line('M-6 3V5',white,1.75));
  }
  return pile+p('M-10-1C-10-8 10-8 10-1S-10 6-10-1Z',top,ink,2)+line('M-6-2Q-4-4 1-3',white,1.7);
 };
 return at(-10,-12,stack(mint,'#108381','#92ffdd'))+at(10,-6,stack(red,'#c33b44','#ffaf7e'))+
  at(7,-17,star(),12,.74)+dotStar(-18,-21,.64)+dotStar(-15,22,.55);
}

function fifty(){
 const lid=p('M-22-1V-13Q-22-21-13-21H13Q22-21 22-13V-1Z','#d46438')+
  box(-18,-17,36,14,4,'#602e4c',ink,2)+line('M-15-19H15',gold,2.5);
 const gems=p('M-20-4-14-13-4-9 2-17 11-9 19-11 20-2Z',gold,ink,2)+
  circle(-10,-6,6,gold,ink,1.8)+circle(9,-5,7,gold,ink,1.8)+
  p('M-6-11 0-17 6-11 0-2Z',mint,ink,1.9)+fill('M0-15 4-11 0-9Z',white);
 const base=box(-22,-3,44,23,4,'#e9743f',ink,2.8)+
  fill('M-20 11H20V17H-20Z','#ad4d3e')+
  line('M-14 0V18M14 0V18',ink,8)+line('M-14 0V18M14 0V18',gold,4.6)+
  box(-24,-5.7,48,8,2,gold,ink,2.4)+line('M-20-3H19',cream,1.6)+
  p('M0-5 8 3 0 13-8 3Z',blue,ink,2.6)+fill('M0-2 5 3 0 4-5 3Z',white)+fill('M-5 3H0V10Z','#3083ce');
 return lid+gems+base+glint(17,-16,.78)+dotStar(-22,-17,.75)+dotStar(-4,24,.75);
}

function online(){
 const back=group('rotate(-27)',line('M-29 0C-29-15 29-15 29 0',cream,2.9));
 const world=circle(0,0,21,'#339de1',ink,2.7)+
  fill('M-18-8Q-12-20 2-19L-5-14-2-9-9-6-8 0-13 1-19-4ZM-10 1-4-1 6 5 3 10-3 15-5 19-9 13-10 7-14 5Z',mint)+
  fill('M2-11 7-18 15-12 18-7 14-4 9-6 5-1 0-4ZM12-2 19 0 16 9 10 14 6 6Z','#77f1bb')+
  fill('M-13 15Q11 20 16-11A19 19 0 0 1-13 15Z','#10298f56')+
  line('M-15-6Q-13-13-5-15',white,2.3);
 const orbit=group('rotate(-27)',line('M-29 0C-29 15 29 15 29 0',ink,5.3)+line('M-29 0C-29 15 29 15 29 0',cream,2.6));
 const plane=p('M7-15 28-23 23-3 17-11Z',red,ink,2.5)+fill('M11-15 25-21 17-13Z',cream);
 return back+world+orbit+plane+circle(-22,16,3.8,gold,ink,1.9)+dotStar(-19,-18,.9)+dotStar(19,13,.85);
}

const catalog={
 first:[first,'copper','coin','azure','coral','coral'],
 duo:[duo,'silver','cut','deep','coral','jade'],
 hard:[hard,'ice','octagon','royal','plum','plum'],
 variety:[variety,'gold','flower','berry','pink','pink'],
 all:[all,'gold','sun','royal','plum','plum'],
 streak:[streak,'gold','cut','ember','coral','coral'],
 rematch:[rematch,'silver','coin','deep','jade','jade'],
 ten:[ten,'copper','octagon','deep','blue','blue'],
 fifty:[fifty,'gold','flower','water','coral','coral'],
 online:[online,'ice','coin','deep','sky','sky']
};

// Спокойная стальная палитра оставляет рисунок узнаваемым и без CSS-фильтров.
function muted(hex){
 const c=parseInt(hex.slice(1,7),16);
 const y=.3*(c>>>16)+.59*((c>>>8)&255)+.11*(c&255);
 const tone=[32+y*.65,44+y*.65,68+y*.63];
 return '#'+tone.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')+hex.slice(7);
}
function padlock(){
 return at(33,34,circle(0,1,16.9,ink,ink,2)+circle(0,0,16.2,'#eff5ff',ink,2.5)+
  line('M-5.8 1V-4A5.8 5.8 0 0 1 5.8-4V1',ink,3.7)+
  box(-9.5,-2,19,12,3,ink,'none')+circle(0,3,2.3,white)+line('M0 3V7',white,2));
}

export function medal(id,locked=false){
 const entry=Object.prototype.hasOwnProperty.call(catalog,id)?catalog[id]:null;
 const [motif,metal,shape,faceColor,left,right]=entry||[star,'silver','coin','deep','blue','blue'];
 const body=ribbon(left)+mirror(ribbon(right))+(motif===all?wings():'')+
  rim(metal,shape)+face(faceColor)+motif();
 const art=locked?body.replace(/#[0-9a-f]{6}(?:[0-9a-f]{2})?/gi,muted)+padlock():
  body+glint(-29,-32,.94)+glint(35,21,.58)+dotStar(25,-35,.7);
 return `<svg xmlns="http://www.w3.org/2000/svg" class="medal" viewBox="0 0 128 128" width="96" height="96" aria-hidden="true" focusable="false"><g transform="translate(64 53)" stroke="none" fill="none" stroke-linecap="round" stroke-linejoin="round">${art}</g></svg>`;
}
