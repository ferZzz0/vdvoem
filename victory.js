// Все координаты кубка локальны. Сцена не вмешивается в ход партии.
const medal=(winner,round)=>`
<svg class="champion" viewBox="0 0 400 416" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
 <defs>
   <linearGradient id="cupMetal">
    <stop stop-color="#f8870d"/><stop offset=".08" stop-color="#ffbf13"/><stop offset=".25" stop-color="#fff5a8"/>
    <stop offset=".37" stop-color="#ffda50"/><stop offset=".6" stop-color="#ffbb18"/><stop offset=".81" stop-color="#ff8c09"/>
    <stop offset=".94" stop-color="#ffe15a"/><stop offset="1" stop-color="#e66e05"/>
   </linearGradient>
   <linearGradient id="cupGold" x2="0" y2="1">
    <stop stop-color="#fffdb1"/><stop offset=".4" stop-color="#ffe239"/><stop offset="1" stop-color="#ff8915"/>
   </linearGradient>
   <linearGradient id="cupRibbon" x2="0" y2="1">
    <stop stop-color="var(--a-light)"/><stop offset=".17" stop-color="var(--a-mid)"/><stop offset="1" stop-color="var(--a-dark)"/>
   </linearGradient>
   <linearGradient id="cupGlint">
    <stop stop-color="#fff" stop-opacity="0"/><stop offset=".4" stop-color="#fff" stop-opacity=".03"/>
    <stop offset=".54" stop-color="#fff" stop-opacity=".88"/><stop offset=".7" stop-color="#fff" stop-opacity=".12"/>
    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
   </linearGradient>
   <path id="cupStar" d="M0-29 9-10 30-8 15 7 19 29 0 18-19 29-15 7-30-8-9-10Z"/>
   <path id="cupBowl" d="M108 101H292C289 185 260 231 200 237 140 231 111 185 108 101Z"/>
   <clipPath id="cupClip"><use href="#cupBowl"/></clipPath>
   <g id="cupGrip" stroke-linejoin="round">
     <path d="M120 111H81Q65 111 68 128C75 168 97 195 151 200L141 179Q93 171 89 130H120Z" fill="url(#cupGold)"/>
     <path d="M112 115H81Q70 115 72 127L76 141" stroke="#fff9cd" stroke-width="4" stroke-linecap="round"/>
   </g>
   <g id="cupWing" fill="url(#cupGold)" stroke-width="3">
    <path d="M124 288Q58 270 57 202" stroke="#ffda4c" stroke-width="4"/>
    <path d="M61 231Q27 215 54 178Q69 198 61 231Z"/>
    <path d="M68 246Q39 246 27 214Q58 220 68 246Z"/>
    <path d="M82 266Q59 277 32 247Q64 243 82 266Z"/>
    <path d="M109 282Q89 303 52 280Q86 263 109 282Z"/>
    <path d="M77 259Q57 233 81 209Q97 229 77 259Z"/>
    <path d="M105 277Q75 254 109 231Q121 254 105 277Z"/>
    <path d="M133 288Q111 255 138 245Q151 274 133 288Z"/>
   </g>
   <g id="cupSpark" fill="#ffffeb"><path d="M0-14Q1-1 12 0Q1 1 0 14Q-1 1-12 0Q-1-1 0-14Z"/></g>
 </defs>
 <g stroke="#191d49" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
  <g class="cup-wings"><use href="#cupWing"/><use href="#cupWing" transform="translate(400 0) scale(-1 1)"/></g>
  <g class="cup-float">
    <use href="#cupGrip"/><use href="#cupGrip" transform="translate(400 0) scale(-1 1)"/>
    <path d="M180 223Q196 259 155 262L150 281H250L245 262Q204 259 220 223Z" fill="url(#cupMetal)"/>
    <rect x="139" y="268" width="122" height="27" rx="8" fill="#353169"/>
    <path d="M153 274H247" stroke="#8274be" stroke-width="4"/>
    <use href="#cupBowl" fill="url(#cupMetal)"/>
    <path d="M117 147Q151 196 199 202 250 202 284 140Q269 226 200 234 138 226 117 147Z" fill="#f1740e" stroke="none" opacity=".39"/>
    <path d="M126 118Q129 159 149 185" stroke="#fffce1" stroke-width="8"/>
    <path d="M132 118Q177 145 277 119" stroke="#c2610a" opacity=".3"/>
    <rect x="99" y="90" width="202" height="23" rx="11" fill="url(#cupMetal)"/>
    <path d="M112 96H281" stroke="#ffffc2" stroke-width="4"/>
    <circle cx="200" cy="168" r="44" fill="#d37408" stroke="#ae5509" stroke-width="3"/>
    <circle cx="200" cy="163" r="43" fill="url(#cupGold)" stroke-width="3"/>
    <circle cx="200" cy="163" r="35.5" fill="#292660" stroke="#f49713" stroke-width="3"/>
    <g transform="translate(200 162) scale(.93)">
      <use href="#cupStar" fill="url(#cupRibbon)" stroke="#fffac4" stroke-width="3"/>
      <path d="M-9-2 0-22 6-7" fill="#ffffff85" stroke="none"/>
    </g>
    <g clip-path="url(#cupClip)"><path class="cup-shine" d="M-95 78H55L-23 255H-173Z" fill="url(#cupGlint)" stroke="none"/></g>
  </g>
  <g class="cup-stars" fill="url(#cupGold)" stroke-width="3.5">
    <use href="#cupStar" transform="translate(200 43) scale(1.05)"/>
    <use href="#cupStar" transform="translate(130 59) rotate(-21) scale(.72)"/>
    <use href="#cupStar" transform="translate(270 59) rotate(21) scale(.72)"/>
  </g>
  <g class="cup-banner">
   <path d="M61 309 6 321 26 347 13 383 84 368 80 325ZM339 309 394 321 374 347 387 383 316 368 320 325Z" fill="var(--a-dark)"/>
   <path d="M39 355 84 368 79 340ZM361 355 316 368 321 340Z" fill="#1e2350"/>
   <path d="M32 290Q200 246 368 290L361 355Q200 316 39 355Z" fill="url(#cupRibbon)"/>
   <path d="M40 295Q200 254 360 295" stroke="#ffffffab" stroke-width="3"/>
   <path id="victory-arc" d="M37 341Q200 302 363 341" stroke="none"/>
   <text stroke-width="6" fill="#fffdf3" paint-order="stroke fill" font-size="44" text-anchor="middle" letter-spacing="-2"><textPath href="#victory-arc" startOffset="50%">Победа!</textPath></text>
   <rect x="85" y="351" width="230" height="43" rx="21.5" fill="#181e4c" stroke="#fff" stroke-width="2.5"/>
   <text x="200" y="379" stroke="none" fill="#fff" font-size="16" letter-spacing="-.45" text-anchor="middle">${winner} · Раунд ${round}</text>
  </g>
 </g>
 <g class="cup-shimmer"><use href="#cupSpark" x="277" y="96"/><use href="#cupSpark" x="91" y="244"/><use href="#cupSpark" x="324" y="157"/><use href="#cupSpark" x="112" y="56"/></g>
</svg>`;

const tau=Math.PI*2;
function sparks(canvas,team){
  const c=canvas.getContext('2d',{alpha:true});
  if(!c)return ()=>{};
  const palette=['#ffe978','#fffef2','#ffa84e','#939aff','#ff98d5',team,team];
  const rand=Math.random;
  const rockets=Array.from({length:18},(_,j)=>{
    const side=j%2;
    return {
      time:.43+j*.33,side,x:(side?.81:.19)+(rand()-.5)*.21,
      y:.11+rand()*.25,r:.21+rand()*.16,
      color:palette[j%7],
      rays:Array.from({length:38},(_,k)=>{
        const a=tau*(k+rand()*.4)/38,len=.44+rand()*.64;
        return [Math.cos(a)*len,Math.sin(a)*len,.73+rand()*.58,k%4];
      })
    };
  });
  const flecks=Array.from({length:170},(_,i)=>({
    t:.4+2.18*(i%3)+rand()*.64,side:i%2?-1:1,vy:.81+rand()*.64,vx:.14+rand()*.61,
    w:3+rand()*5,seed:rand()*tau,hue:palette[i%7],ribbon:i%4
  }));
  let w,h,r;
  function draw(t){
    if(w!==canvas.clientWidth||h!==canvas.clientHeight){
      w=canvas.clientWidth;h=canvas.clientHeight;
      const d=Math.min(1.7,devicePixelRatio||1,Math.sqrt(1500000/Math.max(1,w*h)));
      canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));
      c.setTransform(d,0,0,d,0,0);r=Math.min(w,h,630);
      c.lineCap='round';
    }
    c.clearRect(0,0,w,h);
    // Золотая пыль поднимается между залпами.
    for(let i=0;i<60;i++){
      const age=(i*.618+t*(.16+(i%7)*.016))%1;
      const x=w*((i*.757)%1)+Math.sin(t*1.6+i)*16,y=h*(.91-age);
      const sz=(.68+.32*Math.sin(i+3.1*t))*(i%4?2:5);
      c.globalAlpha=Math.sin(age*Math.PI)*.82;
      c.fillStyle=i%3?'#fff5b8':'#f1e4ff';
      c.beginPath();c.moveTo(x,y-sz*1.65);
      c.quadraticCurveTo(x,y,x+sz,y);c.quadraticCurveTo(x,y,x,y+sz*1.65);
      c.quadraticCurveTo(x,y,x-sz,y);c.quadraticCurveTo(x,y,x,y-sz*1.65);
      c.fill();
    }
    for(const f of rockets){
      const age=t-f.time,x=f.x*w,y=f.y*h;
      if(age<-.42||age>1.31)continue;
      if(age<0){
        const a=-age/.42;
        c.strokeStyle=f.color;c.lineWidth=2;c.globalAlpha=.92;
        c.beginPath();c.moveTo(x+(f.side?-1:1)*r*a*.21,y+(h*.83-y)*a*a);
        c.lineTo(x+(f.side?-1:1)*r*(a+.06)*.21,y+(h*.83-y)*(a+.06)**2);c.stroke();
        continue;
      }
      const dist=r*f.r;
      if(age<.64){
        const glow=c.createRadialGradient(x,y,0,x,y,dist*.8);
        glow.addColorStop(0,f.color);glow.addColorStop(1,f.color+'00');
        c.globalAlpha=.43*(1-age/.64);c.fillStyle=glow;
        c.fillRect(x-dist,y-dist,2*dist,2*dist);
      }
      for(const [dx,dy,life,k]of f.rays){
        if(age>life)continue;
        const a=age/life,far=1-(1-a)**3,near=far-(1-a)*.14;
        c.globalAlpha=(1-a**2)*.98;
        c.strokeStyle=k?f.color:'#fffeeb';
        c.lineWidth=k===1?2.75:1.55;
        const drop=dist*.48*age**2;
        c.beginPath();c.moveTo(x+dx*dist*far,y+dy*dist*far+drop);
        c.lineTo(x+dx*dist*near,y+dy*dist*near+drop-age*4);c.stroke();
      }
    }
    for(const f of flecks){
      const a=t-f.t;if(a<0||a>2.65)continue;
      const drift=(1-Math.exp(-a))*f.vx*Math.min(w,700);
      const x=(f.side===1?0:w)+drift*f.side+Math.sin(a*5+f.seed)*r*.04;
      const y=h*(.84-f.vy*a+.61*a*a);
      if(y>h||y<0)continue;
      c.globalAlpha=.94;c.fillStyle=f.hue;c.save();c.translate(x,y);
      c.rotate(f.seed+a*5);c.scale(1,.15+.85*Math.abs(Math.sin(a*7+f.seed)));
      if(f.ribbon)c.fillRect(-f.w*.38,-f.w,f.w*.76,f.w*2);
      else {c.beginPath();c.arc(0,0,f.w*.58,0,tau);c.fill()}
      c.restore();
    }
  }
  return draw;
}

export function celebrate(ctx,team,name,calm){
  const layer=document.createElement('div'),arena=document.getElementById('arena');
  layer.id='victory';layer.setAttribute('aria-hidden','true');
  layer.className=(team?'aqua':'coral')+(calm?' calm':'');
  layer.innerHTML=`<div class="award-light"></div><canvas></canvas><div class="award-stage">
    <div class="award-rays"></div><div class="award-wave"></div>${medal(name,ctx.match.round+1)}
  </div>`;
  const draw=calm?null:sparks(layer.querySelector('canvas'),team?'#56ffcf':'#ff8465');
  let frame=0,timer=0,stopped=false,ready=false;
  function align(){
    const box=arena.getBoundingClientRect();
    const size=Math.max(120,Math.min(innerWidth*.96,innerHeight*.63,box.height*1.14,470));
    layer.style.setProperty('--acx',box.left+box.width/2+'px');
    layer.style.setProperty('--acy',box.top+box.height/2+'px');
    layer.style.setProperty('--award-size',size+'px');
    const bottom=document.getElementById('ending').getBoundingClientRect();
    layer.style.setProperty('--a-end',(bottom.height?bottom.top:innerHeight*.88)+'px');
  }
  function stop(){
    if(stopped)return;
    stopped=true;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    removeEventListener('resize',align);
    document.removeEventListener('pointerdown',stop,true);
    document.removeEventListener('keydown',stop,true);
    document.removeEventListener('visibilitychange',wake);
    document.getElementById('modal').removeEventListener('close',wake);
    layer.remove();
    ctx.stopAward=null;
  }
  function wake(){
    if(!ready||stopped||layer.isConnected)return;
    if(ctx.closed||!ctx.match.finished||ctx.review){stop();return}
    if(document.hidden||document.getElementById('modal').open)return;
    align();
    document.body.append(layer);
    addEventListener('resize',align);
    document.addEventListener('pointerdown',stop,true);
    document.addEventListener('keydown',stop,true);
    timer=setTimeout(stop,calm?5400:7200);
    if(!draw)return;
    const start=performance.now();
    let last=-60;
    const tick=now=>{
      if(stopped)return;
      if(now-start>=7200){stop();return}
      if(now-last>22){draw(Math.max(0,now-start)/1000);last=now}
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
  }
  ctx.stopAward=stop;
  document.addEventListener('visibilitychange',wake);
  document.getElementById('modal').addEventListener('close',wake);
  // Дождаться последнего попадания. В QR-партии сначала передаётся последний ход.
  timer=setTimeout(()=>{ready=true;wake()},360);
}

