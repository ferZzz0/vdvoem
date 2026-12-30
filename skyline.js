// Небольшие векторные декорации на обложке. Текст и кнопки остаются HTML.
const stars=[[35,52,2],[96,10,3],[140,87,2],[196,22,4],[214,69,2.4],[258,12,1.8],[362,78,2.5],[310,37,5],[328,135,2],[160,122,4],[246,156,3],[368,15,2]];
function sparkles(){
  return stars.map(([x,y,r],i)=>`<path fill="${i%4?'#fff':'#ffe587'}" d="M0 -1Q.1 -.1 1 0Q.1 .1 0 1Q-.1 .1-1 0Q-.1-.1 0-1Z" transform="translate(${x} ${y}) scale(${r})"/>`).join('');
}
function cloud(x,y,size){
  return `<g transform="translate(${x} ${y}) scale(${size})"><path d="M0 22C1 15 8 12 16 15C17 8 24 6 29 9C31-1 51-6 55 11C63 8 68 12 68 18Q82 16 86 22Z" fill="#fff"/><path d="M4 26h34m7 0h8M-5 22h3" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></g>`;
}
function balloon(x,y,r){
  return `<g transform="translate(${x} ${y}) scale(${r})" stroke="#233371" stroke-linejoin="round" stroke-width="1.45">
    <g class="float-balloon"><path d="M-5 7L-3 15H3L5 7" fill="none"/>
      <path d="M-4 14H4L3 19H-3Z" fill="#ffc95c"/>
      <path d="M-4 10Q-13 2-13-5a13 13 0 1 1 26 0Q13 2 4 10Z" fill="#ff845a"/>
      <path d="M-2 10C-7-1-8-14 0-18C8-14 7-1 2 10Z" fill="#ffea91" stroke-width="1"/>
      <path d="M-9-7q1-4 4-5" fill="none" stroke="#fff" stroke-linecap="round"/>
    </g>
  </g>`;
}
function mountain(){
  const pines=Array.from({length:44},(_,i)=>{
    const x=51+i*8,y=165+14*Math.sin(i*.27)-Math.max(0,i-34)**1.55,h=8+(i**2*71%23);
    return `<path transform="translate(${x} ${y.toFixed(1)})" d="M-8 9L-3-3H-6L-1-13H-4L0-21L4-13H1L6-3H3L8 9Z" fill="var(--pine)" stroke="var(--pine)" stroke-linejoin="round" stroke-width="1" style="transform-origin:0 0" opacity="${h/37+.15}"/>`;
  }).join('');
  return `<path fill="var(--rock)" d="M0 174L69 110L103 122L161 81L210 121L267 89L286 107L354 48L384 83V208H0Z"/>
    <path d="M130 103L161 81L190 105L169 97L168 108L154 94L145 103L146 96ZM328 71L354 48L384 83L359 67L365 80L342 65Z" fill="#d4e5ff" opacity=".8"/>
    <path d="M0 139L107 156L155 117L211 133L275 101L312 130L380 81V208H0Z" fill="var(--hill)"/>
    <path d="M0 122Q62 132 141 148T287 147T385 118V211H0Z" fill="var(--pine)" opacity=".72"/>
    <g opacity=".86">${pines}</g>
    <path d="M0 147Q105 180 189 169T264 176T382 139V211H0Z" fill="var(--pine)"/>`;
}
function water(){
  return `<path fill="var(--rock)" d="M0 136L86 112L147 137L192 127L271 137L379 104V192H0Z"/>
    <path fill="var(--hill)" d="M0 133H380V207H0Z"/>
    <path d="M83 146H290M233 152h54m-159 9h68m6 0h53m56-5h40m-194 14h58m-75 7h44m125-41h82m-239 3h159" fill="none" stroke="var(--sky)" stroke-width="2" opacity=".75" stroke-linecap="round"/>
    <path fill="var(--pine)" d="M0 176Q70 147 193 171T380 162V210H0Z"/>
    <g fill="none" stroke="var(--pine)" stroke-linecap="round" stroke-width="2"><path d="M186 43q10-2 12 7q3-9 13-9m4-16q6-1 9 4q0-5 8-7m99 5q6-1 9 4q0-5 8-7"/></g>`;
}
function stadium(){
  const crowd=Array.from({length:65},(_,i)=>`<circle cx="${i*6}" cy="${111+Math.round(15*Math.sin(i*.06))+(i*7%11)}" r="2.4" fill="${['#ffe399','#fff','#acdefd','#4ce4f9'][i%4]}"/>`).join('');
  return `<path fill="#fff" opacity=".22" d="M203 10l49 154h98L221 2Zm151-6L188 146h86L369 11Z"/>
   <g stroke="#fffae4" stroke-linecap="round" stroke-dasharray="2 7" stroke-width="5.6"><path d="M200 14l25-9m125 2l26 11"/></g>
   <path d="M0 61Q207 169 380 73V206H0Z" fill="var(--hill)"/>
   <g opacity=".65">${crowd}</g>
   <path d="M0 102Q230 176 380 111V206H0Z" fill="var(--rock)" stroke="#d4f4ff" stroke-width="2"/>
   <path d="M0 155Q180 126 380 158V206H0Z" fill="var(--pine)" opacity=".8"/>
   <path d="M241 140L159 208m129-67l64 67m-209-52h221" stroke="#eeffff" opacity=".32" stroke-width="2"/>`;
}
function city(){
  const walls=Array.from({length:18},(_,i)=>{
    const x=i*23,y=68+(i*31)%81;
    return `<g transform="translate(${x} ${y})"><path d="M-12 153V-2H-9V-8H-5V-2H0V-8H4V-2H9V-8H13V153Z" fill="var(--hill)"/><path d="M-4 17v-6a3 3 0 0 1 6 0v6Zm0 17v-6a3 3 0 0 1 6 0v6Z" fill="#ffd57d" opacity=".8"/></g>`;
  }).join('');
  return `<path d="M0 82Q62 34 161 92T380 54V208H0Z" fill="var(--rock)"/>${walls}
    <path d="M0 142Q62 98 161 148T380 118V208H0Z" fill="var(--pine)"/>`;
}
function felt(){
  const pattern=Array.from({length:61},(_,i)=>{
    const y=8+Math.floor(i/9)*34,x=(i%9)*42+Math.floor(i/9)%2*19;
    return `<path transform="translate(${x} ${y}) scale(.83)" d="${i%2?'M0-10L7 0L0 10L-7 0Z':'M0 9C-24-9-5-13 0-5C4-13 22-10 0 9Z'}"/>`;
  }).join('');
  return `<g fill="#ecfdea" opacity=".17" transform="rotate(-12 205 106)">${pattern}</g>
    <path d="M94 209Q270 188 384 66V211Z" fill="var(--pine)" opacity=".52"/>
    <path d="M122 207Q276 189 384 77" stroke-dasharray="6 4" stroke="#ffd160" stroke-width="2" fill="none"/>`;
}
function cosmos(){
  const dust=Array.from({length:114},(_,i)=>`<circle cx="${(i*211+8)%381}" cy="${(i*i*31+1)%203}" r="${i%4?.68:1.55}" fill="${i%4?'#fff':'#ffe094'}" opacity="${.38+(i%11)*.043}"/>`).join('');
  return `${dust}<g transform="translate(57 63) rotate(-23)">
    <path d="M-23-1Q-54-11-18-9T39 0" fill="none" stroke="#f8a5da" stroke-width="4"/>
    <circle r="23" fill="#9075f4"/><path d="M-22-5Q-4 4 22-4Q18 19 3 21Q-19 22-22-5Z" fill="#5449cb"/>
    <path d="M-40 0Q-42 9 2 9T39 0" fill="none" stroke="#f8a5da" stroke-width="5"/>
   </g><path d="M274 42l63-32m-10 87l31-18m-286 71l18-11" stroke="#9bd1ff" stroke-width="2.5" stroke-linecap="round"/>
   <path d="M0 123Q33 115 102 172T270 180T380 147V208H0Z" fill="var(--pine)"/>`;
}
function orchard(){
  const tree=(x,y,n)=>`<g transform="translate(${x} ${y}) scale(${n})">
    <path d="M0 8V-22" stroke="#734559" stroke-width="6"/><path fill="#28a87e" d="M-4-10C-28-11-26-37-15-39C-8-64 19-53 17-36C32-23 16-9-4-10Z"/>
    <path fill="#50ce84" d="M-16-15C-28-20-26-37-15-39C-6-59 8-53 15-44Q10-24-16-15Z"/>
    <path stroke="#ff9d59" stroke-width="6" stroke-linecap="round" d="M-11-31h.2M3-40h.2M10-25h.2"/>
   </g>`;
  return `<circle cx="68" cy="45" r="23" fill="#fff099"/>
   <path d="M0 88Q67 54 145 87T254 96T380 50V208H0Z" fill="#80d991"/>
   <path d="M0 65Q86 85 146 117T270 115T380 97V208H0Z" fill="#3ec6a6"/>
   <path d="M0 130Q180 80 380 147V208H0Z" fill="#9be26d"/>
   ${tree(78,116,.85)}${tree(52,135,1.3)}${tree(302,139,1.1)}${tree(332,151,1.64)}
   <path d="M0 160Q95 124 196 177Q274 129 380 162V210H0Z" fill="#53c97b"/>
   <path d="M57 170l5-8m3 8l2-4m240 11l4-9m4 10l2-6" fill="none" stroke="#16885d" stroke-width="3" stroke-linecap="round"/>`;
}
function studio(){
  const marks=Array.from({length:27},(_,i)=>{
    const [x,y,a]=[16+i*141%354,9+i*67%192,25+i*7%86];
    return `<g transform="translate(${x} ${y}) rotate(${a})">${i%3===0?'<circle r="5"/>':i%3===1?'<path d="M-6 0H6M0-6V6"/>':'<rect x="-5" y="-5" rx="1" width="10" height="10"/>'}</g>`;
  }).join('');
  return `<path d="M-2 173L210-2H290L39 208H-2Zm122 35L380-8V53L193 208Z" fill="#fff" opacity=".12"/>
   <g stroke="white" opacity=".56" stroke-linecap="round" stroke-width="3">${marks}</g>`;
}
const themes={run:'hills',hockey:'stadium',durak:'felt',draughts:'sunset',chess:'city',fleet:'water',
  rps:'studio',four:'studio',xo:'studio',pairs:'studio',flip:'grove',boxes:'studio',five:'studio',nim:'space',kalah:'orchard',
  twenty:'felt',tricks:'felt',domino:'grove',pig:'studio',penalty:'stadium',hex:'space',flood:'studio',ataxx:'space',race:'sunset',isola:'water',
  trail:'space',sos:'studio',sum:'studio',stacks:'city',sim:'space',mill:'hills',darts:'stadium',hoops:'stadium',curling:'stadium',
  bowling:'stadium',amazons:'grove',fox:'orchard',misere:'studio',stairs:'city',mines:'sunset',code:'space',garden:'orchard',
  vaults:'city',golf:'orchard',pipes:'water',treasure:'water',corners:'hills',dice:'grove',minigo:'grove',echo:'space'
};
const backdrops={hills:mountain,sunset:mountain,water,stadium,city,felt,space:cosmos,studio,orchard,grove:studio};
const cache=new Map();
export function scenery(id){
  const scene=themes[id];
  if(!scene)return '';
  if(!cache.has(scene)){
    const sky=['hills','sunset','water','orchard','city'].includes(scene);
    const clouds=sky?cloud(286,11,.81)+cloud(134,54,.96)+cloud(330,45,.84):'';
    const hotAir=scene==='hills'||scene==='sunset';
    cache.set(scene,`<span class="landscape land-${scene}" aria-hidden="true">
      <svg viewBox="0 0 380 206" preserveAspectRatio="none">
       <g opacity=".9">${sparkles()}</g>
       <g class="cloud-wisp">${clouds}</g>
       ${backdrops[scene]()}
      </svg>${hotAir?'<svg class="loft" viewBox="0 0 170 82">'+balloon(24,22,.75)+balloon(147,19,.43)+'</svg>':''}</span>`);
  }
  return cache.get(scene);
}
