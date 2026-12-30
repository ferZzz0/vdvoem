// Рисунки игровых предметов. Все обложки хранятся вместе с приложением.
import {range} from './board.js';
export const tones=['#ff7359','#49ddbc','#ffda5b','#9e87ff','#f9a5d6','#59b8ff','#ff9f3f','#7fd974'];
const ink='#162653',white='#fffef9',navy='#3447ae';
const [red,mint,gold,lilac]=tones;
const path=(d,f='none',s=ink,w=3)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const dot=(x,y,r,f,s=ink,w=2.6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const box=(x,y,w,h,r,c,s=ink,b=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${s}" stroke-width="${b}"/>`;
const grp=(tr,html)=>`<g transform="${tr}">${html}</g>`;
const put=(x,y,html,a=0,s=1)=>grp(`translate(${x} ${y}) rotate(${a}) scale(${s})`,html);
const burst=(x,y,s,color=gold)=>put(x,y,path('M0-12 Q2-2 10 0Q2 3 0 12Q-2 3 -10 0Q-2-2 0-12',color,ink,2.1),10,s);
const smile=()=>dot(-5,-1,2.1,ink,'none')+dot(5,-1,2.1,ink,'none')+path('M-3 4Q0 7 3 4','none',ink,1.8);
export function pawn(col){
 return path('M-11 0 Q-10 5-18 17C-24 29 24 29 18 17Q10 5 11 0Z',col,ink,2.8)+
 path('M-14 16 Q0 23 14 16','none','#14255935',3)+
 dot(0,-9,15,col,ink,2.8)+path('M-10-12Q-9-17-4-18','none','#fff9',3.3)+put(0,-8,smile());
}
const disc=(col,size=21,face=false)=>grp(`scale(${size/21})`,dot(0,4,21,ink)+dot(0,0,21,col)+
 path('M-15-6Q-12-14-5-15','none','#fffc',3.5)+(face?put(0,2,smile(),0,1.25):dot(0,0,13,'none','#14255933',2.4)));
const gem=(c)=>path('M-20-5 -11-15H11L20-5 0 17Z',c)+path('M-19-5 H19M-11-15 -6-5 0 16 6-5 11-15M-6-5 0-15 6-5','none',ink,1.6)+path('M-17-6-11-13-8-6Z','#fffc','none');
const star=()=>path('M0-20 6-7 20-5 10 5 12 19 0 12 -12 19 -10 5 -20-5 -6-7Z',gold);
const heart=()=>path('M0 17 C-35-5-10-26 0-11C10-26 35-5 0 17',red);
const sign=(p)=>p?dot(0,0,18,'none',ink,17)+dot(0,0,18,'none',mint,10):
 path('M-15-15 15 15 M-15 15 15-15','none',ink,17)+path('M-15-15 15 15 M-15 15 15-15','none',red,10);
export function motif(i){
 return [star(),heart(),gem(mint),path('M5-20-15 4H-3L-6 21 15-4H3Z',tones[6]),dot(0,0,16,tones[5])+smile(),
  path('M0-19 19 14H-19Z',lilac),range(6).map(k=>grp('rotate('+60*k+')',dot(0,-11,7,tones[4]))).join('')+dot(0,0,7,gold),
  path('M-16 0V-16L-7-10Q0-13 7-10L16-16V0A16 16 0 1 1-16 0',tones[7])+smile()][i];
}
export const artSvg=(body,viewBox='0 0 240 154',cls='art')=>`<svg class="${cls}" viewBox="${viewBox}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
function floor(){
 let cells='';
 for(let y=0;y<5;y++)for(let x=0;x<5;x++){
  const color=y===0?'#99f7d8':y===4?'#ffab9d':(x+y)%2?'#e4ebff':'#fff';
  cells+=box(x*22+1,y*22+1,19,19,3,color,'#233366',1.2);
 }
 let top=grp('matrix(.9 .445 -.9 .445 120 31)',box(-4,-4,118,118,7,'#909ce3',ink,3.8)+cells);
 const fence=(x,y,w,dir)=>grp(`translate(${x} ${y}) scale(${dir} 1)`,path(`M0 0 v-15 l5-3 ${w} ${w/2} v15 l-5 3Z`,gold,ink,2)+path(`M0-15 l${w} ${w/2} 5-3M${w} ${w/2-15}v15`,'none',ink,1.6));
 return path('M18 80V91L120 144 222 91V80',navy,ink,3)+top+fence(118,59,39,-1)+put(143,36,pawn(mint),9,.99)+
 fence(139,79,38,1)+fence(83,98,38,1)+put(83,59,pawn(red),-8,1.18)+burst(41,32,.85)+burst(199,46,.64,white);
}
const mini=(s,c)=>box(-26,-31,52,68,8,ink)+box(-26,-35,52,68,8,c)+s;
const tile=(color,king=false)=>grp('scale(1 .77)',disc(color,26)+ (king?path('M-16-9 -7-2 0-12 8-2 16-9 12 10H-12Z',gold,ink,2.5):''));
function art(id) {
 let s='';
 switch(id){
  case 'run':return floor();
  case 'xo':return put(82,77,sign(0),-12,1.65)+put(159,72,sign(1),10,1.53)+burst(119,28,.76)+burst(195,109,.72,white);
  case 'four':
   s=box(-72,-46,144,106,12,ink)+box(-72,-52,144,106,12,'#586bfb');
   for(let i=0;i<20;i++)s+=put(-54+(i%5)*27,-38+Math.floor(i/5)*26,dot(0,0,10.6,[1,7,11,12,13,16,17].includes(i)?mint:[4,8,10,14,15,18,19].includes(i)?red:'#273580',ink,1.8));
   return put(119,82,s,-7,.94)+put(103,21,disc(gold,14),12)+burst(32,87,.76,white)+burst(205,50,.78);
  case 'pairs':return put(77,83,mini(heart(),white),-20,1.27)+put(154,75,mini(heart(),white),15,1.32)+burst(112,25,.75)+burst(199,103,.72,mint);
  case 'draughts':
    return put(83,95,tile(mint),0,1.38)+put(83,75,tile(mint),0,1.38)+put(82,55,tile(mint,true),0,1.38)+put(157,93,tile(red),0,1.4)+put(159,73,tile(red),0,1.4)+burst(187,30,.8,white)+burst(40,52,.74);
  case 'flip':
    return put(68,96,disc(red,28))+put(120,76,disc(mint,29,true),-10)+put(171,59,disc(red,28))+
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
    for(let i=0;i<9;i++)s+=dot((i%3-1)*54,(Math.floor(i/3)-1)*54,6,white);
    return put(120,77,s,-9,.92)+burst(195,33,.8)+burst(38,102,.6,white);
  case 'nim':
    return put(75,90,gem(red),-15,1.57)+put(155,96,gem(mint),12,1.6)+put(122,46,gem(gold),9,1.65)+burst(56,40,.75,white)+burst(199,65,.82,white);
  case 'kalah':
    s=box(-85,-37,170,89,20,ink)+box(-85,-45,170,89,20,'#ffc079');
    for(const j of [0,1]) for(const i of [0,1,2,3]){
      const seed=i+j*4;
      s+=put(-57+i*38,j*39-20,dot(0,0,16,'#a76444',ink,2)+range(1+seed%4).map(k=>dot(k%2*12-6,Math.floor(k/2)*12-6,6,tones[(seed+k)%6],ink,1.4)).join(''));
    }
    return put(118,77,s,-11,1)+burst(42,27,.73)+burst(196,123,.63,white);
 }
}
export const colors={run:'#4352dd',xo:'#ffe595',four:'#b6e5ff',pairs:'#ffccdd',draughts:'#c4b8ff',flip:'#acf1da',five:'#a6dcff',boxes:'#ffcbab',nim:'#bfc8ff',kalah:'#a9eddb'};
export function cover(id){return id==='xo'?'<img class="art duo" src="./assets/duel.svg" alt="">':artSvg(art(id))}

