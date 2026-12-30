// Рисунки игровых предметов. Все обложки хранятся вместе с приложением.
import {range,course} from './board.js';
import {packs} from './collection.js';
export const tones=['#ff7359','#49ddbc','#ffda5b','#9e87ff','#f9a5d6','#59b8ff','#ff9f3f','#7fd974'];
const ink='#162653',white='#fffef9',navy='#3447ae';
const [red,mint,gold,lilac]=tones;
const path=(d,f='none',s=ink,w=3)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const dot=(x,y,r,f,s=ink,w=2.6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const box=(x,y,w,h,r,c,s=ink,b=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${s}" stroke-width="${b}"/>`;
const grp=(tr,html)=>`<g transform="${tr}">${html}</g>`;
const shade=(x,y,w,h,f='#13275b28')=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${f}" stroke="none"/>`;
const put=(x,y,html,a=0,s=1)=>grp(`translate(${x} ${y}) rotate(${a}) scale(${s})`,html);
const burst=(x,y,s,color=gold)=>put(x,y,path('M0-12 Q2-2 10 0Q2 3 0 12Q-2 3 -10 0Q-2-2 0-12',color,ink,2.1),10,s);
const smile=()=>dot(-5,-1,2.1,ink,'none')+dot(5,-1,2.1,ink,'none')+path('M-3 4Q0 7 3 4','none',ink,1.8);
export function pawn(col){
 return path('M-11 0 Q-10 5-18 17C-24 29 24 29 18 17Q10 5 11 0Z',col,ink,2.8)+
 path('M-16 17 Q0 23 16 17 C19 26-19 26-16 17ZM-9 1 Q4 13 11 4L9 0Z','#14255930','none')+
 path('M-12 14L-10 10','none','#ffffff96',2.8)+
 dot(0,-9,15,col,ink,2.8)+path('M-10-12Q-9-17-4-18','none','#fffd',3.3)+
 dot(.3,-19,1.2,'#fff9','none')+put(0,-8,smile())+shade(-8.6,-5,2.3,1.45,'#fff8')+shade(8.6,-5,2.3,1.45,'#fff8');
}
const disc=(col,size=21,face=false)=>grp(`scale(${size/21})`,dot(0,4,21,ink)+dot(0,0,21,col)+
 path('M17-3Q17 12 3 17','none','#17255a30',3.5)+
 (face?put(0,2,smile(),0,1.25):dot(0,0,13,'none','#14255933',2.4))+
 path('M-15-6Q-12-14-5-15','none','#fffd',3.5)+dot(.4,-16,1.45,'#fffc','none'));
const gem=c=>path('M-20-5 -11-15H11L20-5 0 17Z',c)+path('M-19-5H-6L0 16ZM-6-5 0-15 6-5Z','#fff6','none')+
 path('M0 16L6-5H19ZM0-15H11L6-5Z','#1923574a','none')+path('M-19-5 H19M-11-15 -6-5 0 16 6-5 11-15M-6-5 0-15 6-5','none',ink,1.6)+path('M-17-6-11-13-8-6Z','#fffc','none');
const star=()=>path('M0-20 6-7 20-5 10 5 12 19 0 12 -12 19 -10 5 -20-5 -6-7Z',gold);
const heart=()=>path('M0 17 C-35-5-10-26 0-11C10-26 35-5 0 17',red)+path('M-12-5Q-12-11-7-11','none','#fffc',2.6);
const sign=(p)=>p?dot(0,0,18,'none',ink,17)+dot(0,0,18,'none',mint,10):
 path('M-15-15 15 15 M-15 15 15-15','none',ink,17)+path('M-15-15 15 15 M-15 15 15-15','none',red,10);
export function motif(i){
 return [star(),heart(),gem(mint),path('M5-20-15 4H-3L-6 21 15-4H3Z',tones[6]),dot(0,0,16,tones[5])+smile(),
  path('M0-19 19 14H-19Z',lilac),range(6).map(k=>grp('rotate('+60*k+')',dot(0,-11,7,tones[4]))).join('')+dot(0,0,7,gold),
  path('M-16 0V-16L-7-10Q0-13 7-10L16-16V0A16 16 0 1 1-16 0',tones[7])+smile()][i];
}
export const artSvg=(body,viewBox='0 0 240 154',cls='art')=>`<svg class="${cls}" viewBox="${viewBox}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
function floor(){
 // Все объекты привязаны к одной и той же проекции клеток.
 const n=course.size,d=108/n;
 const project=(x,y)=>[120+.9*d*(x-y),30+.45*d*(x+y)];
 let cells='';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const color=y===0?'#8bf3d8':y===n-1?'#ffa28c':(x+y)%2?'#d6e1ff':'#fff';
  cells+=box(x*d+.6,y*d+.6,d-1.2,d-1.2,1.55,color,'#425699',.75);
 }
 const top=grp('matrix(.9 .45 -.9 .45 120 30)',box(-4,-4,116,116,6,'#7386d5',ink,4)+cells);
 const fence=(u,v,dir=1)=>{
  const [x,y]=project(u,v),w=d*1.8;
  return grp(`translate(${x} ${y}) scale(${dir} 1)`,
   path(`M0 0v-12l4-2 ${w} ${w/2}v12l-4 2Z`,gold,ink,2.2)+
   path(`M0-12l4-2 ${w} ${w/2}-4 2Z`,'#fff4ab',ink,1.4)+
   path(`M${w} ${w/2}v-12l4-2v12Z`,'#ffae35',ink,1.4));
 };
 const player=(u,v,c,angle,size)=>{
  const [x,y]=project(u,v);
  return shade(x,y,23*size,7*size,'#15245742')+put(x+angle*.32,y-23*size,pawn(c),angle,size);
 };
 return path('M18 78V91L120 143 222 91V78',navy,ink,3)+path('M18 78V91L120 143V126Z','#526deb',ink,3)+
 path('M26 90L65 110M71 113L76 115','none','#b4c3ff',2.6)+top+
 fence(2,3)+player(5.5,2.5,mint,7,1.12)+fence(7,2,-1)+player(4.5,7.5,red,-8,1.24)+fence(6,6,-1)+
 burst(44,37,.93)+burst(192,42,.78,white)+burst(166,128,.54,gold)+dot(61,28,2.2,white,'none')+dot(204,53,2,white,'none');
}
const mini=(s,c)=>box(-26,-31,52,68,8,ink)+box(-26,-35,52,68,8,c)+
 box(-21,-30,42,58,5,'none','#ffaba2',1.5)+put(-14,-22,s,0,.23)+put(14,20,s,180,.23)+s;
const tile=(color,king=false)=>grp('scale(1 .77)',disc(color,26)+ (king?
 path('M-16-9 -7-2 0-12 8-2 16-9 12 10H-12Z',gold,ink,2.5)+path('M-11 5H11','none','#ffefad',2.5)+dot(0,0,2.5,red,ink,1):''));

const label=(value,x,y,size,f=ink)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="800" font-family="Manrope,Arial,sans-serif" text-anchor="middle" fill="${f}" stroke="none">${value}</text>`;
const softBlue='#5cbfff',coral='#ff574d',cream='#fff5d9';
const sparkles=(x=35,y=40,x2=204,y2=106)=>burst(x,y,.84,gold)+burst(x2,y2,.66,white);
const ticket=(w,h,bg,r=9)=>box(-w/2,-h/2+5,w,h,r,ink)+box(-w/2,-h/2,w,h,r,bg);
const rim=(d,c,w=7)=>path(d,'none',ink,w+4)+path(d,'none',c,w);
const spade=path('M0-19C-30 0-11 17-3 7L-7 16H7L3 7C11 17 30 0 0-19Z',ink);
const club=dot(0,-8,10,ink)+dot(-9,4,9,ink)+dot(9,4,9,ink)+path('M0 0L-6 17H6Z',ink);
function playingCard(rank,suit,c=ink){
 const corner=label(rank,0,4,14,c);
 return ticket(66,92,white)+put(-21,-31,corner)+put(21,31,corner,180)+put(0,0,suit,0,1.24);
}
function durak(){
 const back=ticket(66,92,'#5255df')+box(-27,-40,54,80,4,'none',white,2)+
  range(4).map(i=>range(3).map(j=>put(-16+j*16,-28+i*18,path('M0-6 5 0 0 6-5 0Z','#aaaaff','none'))).join('')).join('');
 return shade(120,135,70,7)+put(79,80,back,-22)+put(116,64,playingCard('A',spade),-4)+
  put(156,79,playingCard('6',heart(),coral),19)+sparkles(50,23,209,103);
}
function twenty(){
 const coin=dot(0,4,24,ink)+dot(0,0,24,gold)+dot(0,0,19,'none','#e69723',2.5)+label('21',0,8,23);
 return shade(120,136,63,6)+put(87,78,playingCard('A',heart(),coral),-16,1.1)+
  put(146,66,playingCard('10',club),11,1.08)+put(160,106,coin,-8)+sparkles(38,82,202,44);
}
const spots=(n,c,space=11,r=4)=>[[0,0],[-1,-1],[1,1],[1,-1],[-1,1],[-1,0],[1,0]]
 .slice(n%2?0:1,(n%2?0:1)+n).map(([x,y])=>dot(x*space,y*space,r,c,'none')).join('');
function domino(){
 const bone=(a,b,c)=>ticket(55,100,white)+path('M-19 0H19','none',ink,2.2)+
  dot(0,0,3,gold,ink,1.5)+put(0,-24,spots(a,c,12,4.5))+put(0,24,spots(b,ink,12,4.5));
 return shade(118,136,69,6)+put(79,76,bone(5,2,coral),-17)+put(158,75,bone(4,6,'#13ae95'),15)+sparkles(120,28,202,101);
}
function pig(){
 const dice=(color,top,right,n,m,k)=>
  grp('matrix(.85 -.4 0 .95 18 .6)',box(-22,-22,44,44,5,right)+spots(k,ink))+
  grp('matrix(.85 .4 -.85 .4 0 -29)',box(-22,-22,44,44,5,top)+spots(m,ink))+
  grp('matrix(.85 .4 0 .95 -18 .6)',box(-22,-22,44,44,5,color)+spots(n,ink));
 return shade(117,132,74,6)+put(156,83,dice('#ff9982','#ffe4a8',red,5,6,3),14,1.07)+
  put(86,98,dice(white,'#f5ffff','#8dcaf8',6,3,5),-11,1.14)+sparkles(42,32,200,57);
}
function hockey(){
 const clubber=(x,y,c)=>put(x,y,shade(1,6,21,13)+grp('scale(1 .65)',disc(c,18))+
  box(-8,-17,16,21,6,c)+shade(0,-15,6,3,'#fff9')+path('M-4-11v5','none','#fff9',2.5));
 const arena=ticket(167,99,navy,22)+box(-76,-41,152,82,15,'#f4feff')+path('M0-40V40','none',coral,3)+
  dot(0,0,19,'none',coral,2.5)+path('M-74-21a22 22 0 0 1 0 42M74-21a22 22 0 0 0 0 42','none',softBlue,3)+
  path('M-75-10V10M75-10V10','none',ink,7)+clubber(-48,15,red)+clubber(48,-7,mint)+
  path('M-22 2 0-6M-11 6 2 1','none',ink,2.6)+put(11,-5,grp('scale(1 .77)',disc('#3b4978',11)));
 return put(120,75,arena,-9)+sparkles(41,25,202,126);
}
function penalty(){
 const net=box(-74,-42,148,83,3,'#72b8f6')+
  range(9).map(i=>path(`M${-60+i*15}-40V40`,'none','#e5f9ff',2)).join('')+
  range(5).map(i=>path(`M-73 ${i*14-28}H73`,'none','#e5f9ff',2)).join('')+rim('M-74 40V-42H74V40',white,7);
 const ball=dot(0,0,34,white,ink,3.5)+path('M0-14L14-4 9 12H-9L-14-4Z',ink)+
  range(5).map(i=>grp('rotate('+(i*72)+')',path('M0-13V-26','none',ink,2.5)+path('M-9-31L0-24 9-31Q0-35-9-31',ink))).join('')+
  path('M-24-12Q-19-22-10-24','none',white,3);
 return shade(119,118,94,13,'#3798656e')+put(121,67,net)+shade(125,127,40,6)+
  rim('M46 89H74M61 101H84M66 77H93',gold,3)+put(122,91,ball,13,1.11)+sparkles(194,31,40,112);
}

function chess(){
 const plinth=(c,n)=>box(-23,-21,46,9,4,c)+box(-27,-12,54,11,4,c)+path('M-21-8H20','none',n,2);
 const king=path('M0-96V-72M-11-84H11','none',ink,11)+path('M0-96V-72M-11-84H11','none',gold,5)+
  path('M-19-20 Q-10-37-16-50 C-42-88-5-76 0-67C5-76 42-88 16-50Q10-37 19-20Z','#334579')+
  box(-19,-52,38,8,4,gold)+path('M-13-67Q-22-68-16-59M-10-39L-11-30','none','#7ea0de',3.3)+plinth('#334579',navy);
 const knight=path('M-22-20Q-15-41 4-49L-5-49L-19-40L-28-51L-12-73L-13-87L-1-80Q33-82 25-21Z',cream,ink,3.5)+
  path('M3-79Q31-72 24-21L14-21Q22-61 3-79Z','#f3bc69')+dot(-6,-65,2.4,ink,'none')+
  path('M-8-75L-5-71M-22-51L-21-50','none',ink,2)+plinth(cream,'#ecb66e');
 const board=range(2).map(j=>range(6).map(i=>box(-84+28*i,j*12,28,12,0,(i+j)%2?white:navy,ink,1.7)).join('')).join('');
 return put(124,113,grp('skewX(-25)',board))+put(153,114,king)+put(87,124,knight,-6,1.13)+sparkles(47,34,199,86);
}
function race(){
 const flag=range(3).map(j=>range(5).map(i=>box(i*9,j*9,9,9,0,(i+j)%2?ink:white,'none')).join('')).join('');
 return put(159,18,path('M0 0V93','none',ink,5)+flag+box(0,0,45,27,0,'none',ink,2),7)+
  path('M21 101L174 76M59 143L213 115','none','#37428769',3)+
  shade(87,95,23,5)+shade(144,118,31,7)+put(90,69,pawn(mint),11,1.15)+put(149,86,pawn(red),9,1.52)+
  path('M42 72L60 69M32 81L55 78M72 113L105 108M89 120L102 118','none',ink,3)+sparkles(52,31,205,82);
}
function rps(){
 const rock=path('M-29 14L-24-11L-4-28L20-20L30 3L14 24L-12 24Z','#929ee5')+
  path('M-24-11L-6-5L7-24L-4-27Z','#e8edff','none')+path('M-22 16L-8 19L20 14L14 23L-12 23Z','#6674bd','none')+smile();
 const paper=path('M-23-29H8L23-15V29H-23Z',white)+path('M8-29V-15H23Z',gold)+
  path('M-15-8H14M-15 1H14M-15 10H4','none',softBlue,2.8);
 const blade=path('M0 12L-23-32Q-13-34-6-19L6 5Z',white)+dot(11,22,12,red)+dot(11,22,5,white);
 const shears=blade+grp('scale(-1 1)',blade)+dot(0,2,4,gold,ink,2);
 return path('M51 68Q55 40 84 34L79 44M84 34L74 29M155 28Q187 36 189 64L180 57M189 64L196 54M154 129Q122 148 96 129L107 128M96 129L99 139','none',ink,2.6)+
  put(119,45,rock,-6)+put(73,100,paper,-13)+put(168,98,shears,21)+sparkles(34,104,203,108);
}
function hex(){
 const cell=path('M0-15 13-7.5V7.5L0 15-13 7.5V-7.5Z','currentColor',ink,2.5);
 let s='';
 for(let j=0;j<5;j++)for(let i=0;i<5;i++){
  const id=5*j+i,col=[2,7,11,15,20].includes(id)?red:[0,5,9,12,13,17,18].includes(id)?mint:cream;
  s+=put((i-2)*26+(j-2)*13,(j-2)*22.5,`<g color="${col}">${cell}</g>`+(col===cream?'':path('M-8-4L-1-9','none','#fffb',2.8)));
 }
 return put(120,80,s,-10)+sparkles(50,105,182,37);
}
function flood(){
 let map='';
 const fill=[red,gold,mint,softBlue,lilac,tones[4]];
 for(const [i,id] of [...'001132000342301542322222'].entries()){
  map+=box((i%6-3)*23+1,Math.floor(i/6)*23-45,21,21,5,fill[id],ink,1.8);
 }
 const drop=c=>path('M0-23 C-4-11-17-6-17 7A17 17 0 0 0 17 7 C17-6 4-11 0-23Z',c,ink,2.9)+path('M-10 0Q-15 9-8 15','none',white,3);
 return put(120,76,ticket(144,98,ink)+map,-8)+put(50,42,drop(red),-15)+put(194,112,drop(mint),17)+sparkles(30,102,208,36);
}
function ataxx(){
 const virus=c=>range(8).map(i=>grp('rotate('+i*45+')',path('M0-20V-33','none',ink,5)+dot(0,-33,4.8,c,ink,2.2))).join('')+
  dot(0,0,25,c)+path('M-18-8Q-16-15-7-18','none','#fffd',3)+put(0,0,smile(),0,1.8)+shade(13,6,4,2,'#fff8')+shade(-13,6,4,2,'#fff8');
 return put(85,81,virus(mint),-14,1.4)+put(169,53,virus(red),14,.86)+put(155,111,virus(lilac),10,.66)+
  sparkles(38,31,204,95)+dot(56,133,4,white,ink,2);
}
function isola(){
 const berg=path('M-67-5L-45-23H29L64-12L56 12L27 25H-45L-67 13Z',softBlue)+
  path('M-67-5L-45-23H29L64-12L42 6L21 1L28 11H-43Z',white)+path('M-43 11V25M28 12V23','none',ink,2);
 const penguin=path('M-23-3Q-54 14-47 23Q-36 29-22 12M21-3Q51-26 48-12Q46 0 19 12',ink)+
  box(-32,-42,64,85,32,'#263c74')+dot(-14,-13,13,white,'none')+dot(14,-13,13,white,'none')+
  shade(0,11,26,27,white)+dot(-12,-13,4.5,ink,'none')+dot(12,-13,4.5,ink,'none')+path('M-7-4Q0-10 7-4L0 3Z',gold,ink,2)+
  box(-26,34,23,11,6,gold)+box(4,34,23,11,6,gold);
 return shade(120,125,94,15,'#5dbbf7')+put(120,107,berg)+put(114,63,penguin,-6)+put(187,133,berg,5,.29)+
  put(48,86,berg,-6,.28)+sparkles(54,32,197,65)+dot(178,35,4,white,'none')+dot(71,53,3,white,'none');
}

function fleet(){
 const wave=g=>range(6).map(i=>put(41+i*28,g,path('M-14 0Q0 11 14 0','none',ink,3))).join('');
 const target=dot(0,0,18,'none',coral,3)+dot(0,0,6,coral,'none')+path('M0-25V-12M0 12V25M-25 0H-12M12 0H25','none',coral,3);
 const boat=path('M-6-37V-91','none',ink,4)+path('M-5-91L23-81-5-73Z',red)+
  box(-26,-61,40,34,4,white)+box(-31,-66,50,8,4,navy)+
  path('M-18-51H-11M-1-51H6','none',navy,5)+
  box(-55,-46,13,19,3,red)+path('M34-30L53-45','none',ink,7)+box(24,-39,25,18,7,white)+
  path('M-77-31H78L55 7H-61Z','#5e7eff')+path('M-66-6H62L55 7H-60Z',red)+
  range(4).map(i=>dot(-48+29*i,-18,4.8,white,ink,2)).join('');
 return put(117,111,boat,-5)+path('M25 115Q53 107 84 116T141 116T215 113L200 134H40Z','#7ce6ec','none')+
  wave(113)+put(26,45,target,0,.72)+put(178,47,target)+burst(67,60,.55,white)+path('M58 128Q71 136 82 128M135 129Q148 136 160 129','none',white,3);
}
function mill(){
 const b=range(3).map(i=>box(-54+i*17,-54+i*17,108-i*34,108-i*34,1,'none',ink,2.3)).join('')+
  path('M-54 0H-20M54 0H20M0-54V-20M0 54V20','none',ink,2.3);
 let tokens='';
 for(let j=0;j<3;j++)for(let i=0;i<8;i++){
   const d=54-j*17,x=[-1,0,1,1,1,0,-1,-1][i]*d,y=[-1,-1,-1,0,1,1,1,0][i]*d;
   const k=j*8+i,c=[0,1,2,12,13,22].includes(k)?red:[3,6,8,10,14,17].includes(k)?mint:null;
   tokens+=put(x,y,c?disc(c,8.2):dot(0,0,2.6,ink,'none'));
 }
 return put(120,75,ticket(137,137,'#ffedc2',14)+b+tokens,-6,.92)+sparkles(32,94,205,42);
}
function sos(){
 const key=(ch,c)=>ticket(51,58,c)+label(ch,0,14,40)+path('M-18-16V-22H-8','none','#fff9',3);
 return shade(120,125,76,6)+put(61,77,key('S',red),-14)+put(176,79,key('S',red),13)+put(119,65,key('O',mint),-4)+
  path('M105 21L102 13M119 19L121 9M134 22L139 15','none',ink,3)+sparkles(49,29,204,116);
}
function sum(){
 const ball=(n,c)=>dot(0,5,28,ink)+dot(0,0,28,c)+path('M-19-11Q-16-19-9-20','none',white,3.4)+label(n,0,11,32);
 const plus=path('M0-8V8M-8 0H8','none',ink,5);
 return put(62,52,ball(8,mint),-8)+put(117,48,plus)+put(170,47,ball(7,red),10)+
  path('M48 104H72M48 116H72','none',ink,6)+put(130,108,ticket(85,54,gold,19)+label('15',0,14,38),-5)+sparkles(201,90,29,83);
}
function stacks(){
 const pile=(x,y,colors)=>colors.map((c,i)=>put(x,y-18*i,grp('scale(1 .56)',box(-22,0,44,19,5,c)+
   dot(0,15,22,c)+dot(0,0,22,c)+dot(0,0,15,'none','#14255945',2.7)+path('M-17-6Q-15-13-6-17','none',white,3)),0,1.09)).join('');
 return shade(120,128,90,9)+pile(63,108,[red,mint])+pile(178,107,[mint,gold,red])+
  pile(120,109,[lilac,red,mint,gold])+put(120,24,star(),8,.75)+sparkles(54,42,187,26);
}
function trail(){
 const track=(d,c,x,y,rot)=>rim(d,c,7)+path(d,'none','#fffc',1.5)+
  put(x,y,path('M-12-12 15 0-12 12-8 0Z',c)+path('M-4-5L6 0-4 5',white,'none'),rot);
 const grid=range(8).map(i=>path(`M${40+i*22} 30V128`,'none','#d1e7ff2a',1.5)).join('')+
  range(5).map(i=>path(`M27 ${36+i*20}H210`,'none','#d1e7ff2a',1.5)).join('');
 return box(24,22,192,114,21,ink)+box(24,17,192,114,21,'#324392')+grid+
  track('M24 54H66V97H118V76H148',mint,149,76,0)+
  track('M213 96H178V46H109V62',red,109,64,90)+sparkles(38,113,206,27);
}
function sim(){
 const nodes=range(6).map(i=>[Math.round(120+62*Math.cos(i*Math.PI/3)),Math.round(77+62*Math.sin(i*Math.PI/3))]);
 let lines='';
 for(let i=0;i<6;i++)for(let j=0;j<i;j++)lines+=path('M'+nodes[i]+'L'+nodes[j],'none','#6c75ab65',2.3);
 for(const [a,b,c] of [[0,1,mint],[3,5,mint],[1,3,red],[3,4,red],[4,5,mint],[0,2,red],[0,5,red]]){
   lines+=rim('M'+nodes[a]+'L'+nodes[b],c,4);
 }
 return lines+nodes.map(([x,y])=>dot(x,y+3,9,ink)+dot(x,y,9,white)+dot(x,y,4,gold,'none')).join('')+sparkles(54,32,191,110);
}
const moreCovers={durak,hockey,chess,fleet,domino,twenty,pig,rps,penalty,hex,flood,ataxx,isola,race,mill,sos,sum,stacks,trail,sim};
function art(id) {
 if(Object.hasOwn(moreCovers,id))return moreCovers[id]();
 let s='';
 switch(id){
  case 'run':return floor();
  case 'xo':return put(82,77,sign(0),-12,1.65)+put(159,72,sign(1),10,1.53)+burst(119,28,.76)+burst(195,109,.72,white);
  case 'four':
   s=box(-72,-46,144,106,12,ink)+box(-72,-52,144,106,12,'#586bfb');
   for(let i=0;i<20;i++){
    const color=[1,7,11,13,16,17,19].includes(i)?mint:[6,10,12,14,15,18].includes(i)?red:null;
    s+=put(-54+(i%5)*27,-38+Math.floor(i/5)*26,dot(0,0,10.6,color||'#273580',ink,1.8)+
      (color?path('M-7-2Q-6-6-2-7','none','#fffc',2.1)+path('M6 3Q5 6 1 7','none','#19235736',2.3):''));
   }
   return shade(111,140,64,5)+put(119,82,s,-7,.94)+put(103,21,disc(gold,14),12)+burst(32,87,.76,white)+burst(205,50,.78);
  case 'pairs':return put(77,83,mini(heart(),white),-20,1.27)+put(154,75,mini(heart(),white),15,1.32)+burst(112,25,.75)+burst(199,103,.72,mint);
  case 'draughts':
    return shade(120,124,78,8)+put(83,95,tile(mint),0,1.38)+put(83,75,tile(mint),0,1.38)+put(82,55,tile(mint,true),0,1.38)+put(157,93,tile(red),0,1.4)+put(159,73,tile(red),0,1.4)+burst(187,30,.8,white)+burst(40,52,.74);
  case 'flip':
    return put(68,96,disc(red,28))+put(171,59,disc(red,28))+put(120,76,disc(mint,29,true),-10)+
    path('M55 51Q76 17 111 28L102 18 M111 28L97 35')+path('M182 103Q162 133 129 121L142 116M129 121L136 132')+burst(195,94,.65);
  case 'five':
    s=box(-68,-47,136,100,10,ink)+box(-68,-51,136,100,10,'#fff0c8');
    for(let i=0;i<7;i++)s+=path(`M${i*19-57}-40v77`,'none','#926b41',1.4);
    for(let i=0;i<5;i++)s+=path(`M-57 ${19*i-40}h114`,'none','#926b41',1.4);
    for(let i=0;i<5;i++)s+=put(i*19-38,i*19-40,disc(mint,9));
    for(const [x,y] of [[2,0],[4,2],[5,1],[3,3]])s+=put(x*19-57,y*19-40,disc(red,9));
    return put(120,76,s,8,1.03)+burst(29,60,.75,white)+burst(205,88,1);
  case 'boxes':
    s=box(-54,-54,54,54,6,mint)+box(0,0,54,54,6,red)+path('M-54 0V54H0M0-54H54','none',ink,5)+put(-27,-27,star(),0,.72)+put(27,27,smile(),0,1.6);
    s+=path('M-46-41V-46H-32M8 13V8H22','none','#fffc',3)+path('M-47-8H-8M8 46H44','none','#17255a26',5);
    for(let i=0;i<9;i++)s+=put((i%3-1)*54,(Math.floor(i/3)-1)*54,dot(0,2,6,ink)+dot(0,0,6,white));
    return put(120,77,s,-9,.92)+burst(195,33,.8)+burst(38,102,.6,white);
  case 'nim':
    return shade(79,125,24,4)+shade(151,131,24,4)+put(75,90,gem(red),-15,1.57)+put(155,96,gem(mint),12,1.6)+put(122,46,gem(gold),9,1.65)+burst(56,40,.75,white)+burst(199,65,.82,white);
  case 'kalah':
    s=box(-85,-37,170,89,20,ink)+box(-85,-45,170,89,20,'#ffc079');
    for(const j of [0,1]) for(const i of [0,1,2,3]){
      const seed=i+j*4;
      s+=put(-57+i*38,j*39-20,dot(0,0,16,'#a76444',ink,2)+path('M-13-4Q-8-16 5-13','none','#4b224577',3)+
        range(1+seed%4).map(k=>put(k%2*12-6,Math.floor(k/2)*12-6,dot(0,0,6,tones[(seed+k)%6],ink,1.4)+dot(-1.6,-2,1.6,'#fffc','none'))).join(''));
    }
    return put(118,77,s,-11,1)+burst(42,27,.73)+burst(196,123,.63,white);
 }
}
export const colors={
 run:'#4352dd',xo:'#ffe595',four:'#b6e5ff',pairs:'#ffccdd',draughts:'#c4b8ff',flip:'#acf1da',five:'#a6dcff',boxes:'#ffcbab',nim:'#bfc8ff',kalah:'#a9eddb',
 durak:'#b8ebc6',hockey:'#93e6fc',chess:'#edceff',fleet:'#a6e4ff',domino:'#ffb8a1',
 twenty:'#88e2cb',pig:'#ffdb83',rps:'#ffbecf',penalty:'#aceeaf',hex:'#c4bbff',
 flood:'#a0e5ff',ataxx:'#ffe499',isola:'#c2efff',race:'#ffc9aa',mill:'#c7c1fc',
 sos:'#ffe49d',sum:'#a5efe1',stacks:'#ffc1d6',trail:'#afaafa',sim:'#c9daff'
};
const extras={};
for(const pack of packs){
  Object.assign(colors,pack.colors);
  Object.assign(extras,pack.covers);
}
// При смене экранов без сети WebKit иногда теряет отдельный SVG-файл.
const duo=`<svg class="art duo" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 242" fill="none" stroke="#152451" stroke-linecap="round" stroke-linejoin="round">
 <defs>
   <path id="vd-art-cross" d="M-45-46 45 46M45-46-45 46"/>
   <g id="vd-art-eyes" stroke-width="4">
     <ellipse cx="-11" cy="0" rx="14" ry="19" fill="#fff"/><ellipse cx="13" cy="-2" rx="14" ry="19" fill="#fff"/>
     <g fill="#152451" stroke="none"><ellipse cx="-6" cy="2" rx="6.4" ry="10"/><ellipse cx="18" cy="0" rx="6.4" ry="10"/></g>
     <g fill="#fff" stroke="none"><circle cx="-4" cy="-2" r="2"/><circle cx="20" cy="-4" r="2"/></g>
   </g>
   <path id="vd-art-spark" d="M0-15Q3-3 12 0 3 2 0 15-2 2-12 0-3-3 0-15Z" fill="#ffcd53" stroke-width="3.3"/>
 </defs>
 <g fill="#b9ceee" stroke="none">
   <ellipse cx="116" cy="217" rx="75" ry="8"/><ellipse cx="303" cy="217" rx="76" ry="8"/>
 </g>
 <g stroke-width="5.6">
   <path d="M24 99 13 92m13 24-19-2m384 18 15-4m-19 18 12 2"/>
 </g>
 <g transform="translate(113 122) rotate(-12)">
   <use href="#vd-art-cross" y="9" stroke-width="63"/>
   <use href="#vd-art-cross" y="9" stroke="#da493c" stroke-width="52"/>
   <use href="#vd-art-cross" stroke-width="63"/>
   <use href="#vd-art-cross" stroke-width="52" stroke="#ff785c"/>
   <path d="M-62-44q1-18 17-19m8 2 1 1m67-1 4-2" stroke="#ffc2a3" stroke-width="6"/>
   <use href="#vd-art-eyes" transform="translate(9 -10) rotate(9)"/>
   <path d="M-4 17q12 16 26 0" stroke-width="4.7"/>
   <path d="M-21 7h3m41 7h3" stroke="#d74b4b" stroke-width="6"/>
 </g>
 <g transform="translate(304 124) rotate(12)" stroke-width="5.6">
   <circle r="74" cy="8" fill="#21a7a5"/>
   <circle r="74" fill="#58dfc5"/>
   <circle r="31" fill="#269f9d"/>
   <path d="M-30 6A31 31 0 0 1 30 6 30.6 30.6 0 0 1-30 6Z" fill="#eff5ff" stroke-width="5"/>
   <path d="M5-59q23 3 36 18m6 8 1 2" stroke="#c3fff4" stroke-width="6"/>
   <path d="M-56 17q7 12 19 3" stroke-width="4.7"/>
   <path d="M-62 7h2" stroke="#299f9c" stroke-width="6"/>
   <use href="#vd-art-eyes" transform="translate(-41 -19) rotate(-10) scale(-1 1)"/>
 </g>
 <g stroke-width="5">
   <path d="m182 28 24 11 4-24 13 3-7 32-19-7 6 24Z" fill="#ffcd53" stroke-width="4.2"/>
   <path d="m182 71 8 3m40-24 8-7"/>
 </g>
 <use href="#vd-art-spark" transform="translate(360 33) rotate(13)"/>
 <use href="#vd-art-spark" transform="translate(53 23) scale(.74)"/>
 <use href="#vd-art-spark" transform="translate(211 201) scale(.73) rotate(-10)"/>
 <g stroke-width="4.5"><path d="M11 182h12m-6-6v12m368-117h11m-5.5-5v10" stroke="#738ded"/></g>
</svg>`;
let artNumber=0;
export function cover(id){
  return id==='xo'?duo.replaceAll('vd-art-','vd-art-'+(++artNumber)+'-'):artSvg(extras[id]||art(id));
}

