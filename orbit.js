// Победная сцена. Перспективная проекция в координатах пушки.
// Ось z направлена вдоль ствола. Все ресурсы доступны офлайн.
import {blueMarble} from './earth-map.js';
const {sin,cos,sqrt,exp,PI,min,max,pow,abs,floor}=Math,TAU=PI*2;
const clamp=t=>max(0,min(1,t));
function smooth(a,b,t){const p=clamp((t-a)/(b-a));return p*p*(3-2*p)}
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function surface(size,height=size){
  const c=document.createElement('canvas');c.width=size;c.height=height;return c;
}
function light(c,x,y,r,color,strength=1){
  if(strength<=0||r<=0)return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(.22,color+'94');g.addColorStop(.6,color+'21');g.addColorStop(1,color+'00');
  const a=c.globalAlpha;c.globalAlpha=a*clamp(strength);
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=a;
}
function stroke(c,x,y,u,v,col,size){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=size;c.stroke();
}
function path(c,pts,color,edge,width=.6){
  c.beginPath();c.moveTo(pts[0].x,pts[0].y);
  for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x,pts[i].y);
  c.closePath();c.fillStyle=color;c.fill();
  if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
}
function noiseSource(){
  const random=rng(5213),data=Float32Array.from({length:65536},random);
  return (x,y)=>{
    const i=floor(x),j=floor(y),a=i&255,b=(i+1)&255,u=(j&255)<<8,v=((j+1)&255)<<8;
    x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y);
    return (data[u+a]*(1-x)+data[u+b]*x)*(1-y)+(data[v+a]*(1-x)+data[v+b]*x)*y;
  };
}
const noise=noiseSource();
function fb(x,y){
  let sum=0;
  for(let a=.52;a>.012;a*=.5){sum+=a*noise(x,y);[x,y]=[x*1.72+y*1.08+9,y*1.72-x*1.08+13]}
  return sum;
}
let clouds,world;
const earthImage=new Image();
earthImage.onload=()=>{world=null};
earthImage.src=blueMarble;
function nebula(){
  const n=448,sky=surface(n),g=sky.getContext('2d'),img=g.createImageData(n,n);
  const a=img.data;
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
    const x=i/n,y=j/n,f=fb(4*x,4*y),v=fb(9*x+f*3,7*y-2*f);
    const band=y-.43+.61*(x-.5)+(f-.5)*.49;
    const glow=exp(-19*band*band)*max(0,v-.18),core=exp(-310*band*band)*v*v;
    const pink=clamp(x*1.6-.24+f*.42),mist=glow*(.48+f)*1.3;
    a[k]=1+14*f*f+mist*(12+59*pink)+80*core;
    a[k+1]=2+8*f+mist*(56-34*pink)+96*core;
    a[k+2]=9+17*f*f+min(135,mist*105)+125*core;a[k+3]=255;
  }
  g.putImageData(img,0,0);return sky;
}
// Географическая развёртка, кэш нормалей и освещения видимой полусферы.
function planet(){
  const n=496,out=surface(n),g=out.getContext('2d'),img=g.createImageData(n,n);
  const texture=surface(1024,512).getContext('2d');
  if(earthImage.naturalWidth)texture.drawImage(earthImage,0,0);
  else {texture.fillStyle='#135088';texture.fillRect(0,0,1024,512)}
  const map=texture.getImageData(0,0,1024,512).data;
  const pixels=n*n,uv=new Uint32Array(pixels),lum=new Uint8Array(pixels),rim=new Uint8Array(pixels),
    sea=new Uint8Array(pixels),indices=new Uint32Array(pixels);
  let count=0;
  const cl=cos(.34),sl=sin(.34),ca=cos(.24),sa=sin(.24);
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const x=(i+.5)*2/n-1,y=(j+.5)*2/n-1,z2=1-x*x-y*y;
    if(z2<0)continue;
    const z=sqrt(z2),vy=y*ca+x*sa,vx=x*ca-y*sa;
    const v=Math.asin(vy*cl-z*sl)/PI+.5, u=Math.atan2(vx,z*cl+vy*sl)/TAU+.5;
    uv[k]=(floor(v*511)<<10)|floor(u*1024);
    const l=-x*.75-y*.58+z*.27;
    lum[k]=255*(.039+.961*smooth(-.125,.72,l));
    rim[k]=min(255,230*pow(1-z,3)*(.72+l*.65)+57*pow(1-z,1.1)*max(.23,.75+l));
    sea[k]=165*pow(max(0,-x*.467-y*.366+z*.805),65);
    img.data[4*k+3]=min(255,z2*n*80);indices[count++]=k;
  }
  return t=>{
    const d=img.data,offset=27+t*9.5,io=floor(offset),f=offset-io;
    for(let i=0;i<count;i++){
      const k=indices[i],a=4*k,row=uv[k]&~1023,b=(row|((uv[k]+io)&1023))*4,e=(row|((uv[k]+io+1)&1023))*4;
      const l=lum[k]/255,h=rim[k],glint=sea[k]*clamp((map[b+2]-map[b])*.032);
      d[a]=(map[b]+(map[e]-map[b])*f)*l*1.12+3+h*.45+glint;
      d[a+1]=(map[b+1]+(map[e+1]-map[b+1])*f)*l*1.18+6+h*1.08+glint;
      d[a+2]=(map[b+2]+(map[e+2]-map[b+2])*f)*l*1.29+12+h*1.94+glint;
    }
    g.putImageData(img,0,0);return out;
  };
}
function debris(rand){
  // Карта породы и тонкие жилы расплава. Текстура привязана к поверхности
  // каждого обломка и поворачивается вместе с ним.
  const n=56,cols=6,count=30,atlas=surface(n*cols,n*5),g=atlas.getContext('2d');
  const tex=new Float32Array(128*128),vein=new Float32Array(tex.length);
  const dust=surface(96),dg=dust.getContext('2d'),mist=dg.createImageData(96,96);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const i=y*128+x,grit=noise(x*.85,y*.85),warp=fb(x*.075,y*.075);
    const ridge=abs(noise(x*.049+warp*.98,y*.065+warp*.81)-.53);
    tex[i]=.28+.72*grit+.68*warp+.28*noise(x*.31,y*.31);
    vein[i]=clamp(1-ridge*21)**2*clamp((warp-.31)*3)*(.4+.9*grit);
    if(x>=96||y>=96)continue;
    const k=(y*96+x)*4,d=mist.data;
    const taper=clamp(1-((x-48)**2+(y-48)**2)/2210);
    d[k]=34+176*warp;d[k+1]=20+86*warp;d[k+2]=30+40*warp;
    d[k+3]=245*taper*taper*clamp((warp-.28)*3.3);
  }
  dg.putImageData(mist,0,0);
  const list=[],segments=18,rings=12,stride=segments+1;
  for(let i=0;i<390;i++){
    const a=TAU*rand(),z=rand()*2-1,k=sqrt(1-z*z);
    const rock=i<count;
    const s={x:cos(a)*k,y:sin(a)*k,z,sz:rock?.046+.16*rand()**1.24:.002+rand()**3*.012,
      angle:rand()*TAU,spin:(rand()>.5?1:-1)*(.75+rand()*3.1),speed:.58+rand()*(rock?1.68:3.2),
      hot:rand(),offset:.17+.77*rand(),i};
    list.push(s);
    if(!rock)continue;
    const verts=s.verts=[],seed=rand()*217,sy=.53+.38*rand(),sz=.48+.5*rand();
    s.u=n*(i%cols);s.v=n*floor(i/cols);
    for(let j=0;j<=rings;j++)for(let l=0;l<=segments;l++){
      const lat=PI*j/rings,lon=TAU*l/segments;
      const x=sin(lat)*cos(lon),y=cos(lat),z=sin(lat)*sin(lon);
      const f=noise(seed+1.6*x+z,y*1.7+z*1.2);
      const radius=.51+.53*f+.27*noise(seed+5*x-4*y,5*z+3*y);
      verts.push({x:x*radius,y:y*radius*sy,z:z*radius*sz,
        u:l*125/segments,v:j*90/rings+seed,px:0,py:0,pz:0,nx:0,ny:0,nz:0,lit:0,cold:0});
    }
    // Нормаль по соседним рёбрам неровной сетки.
    for(let j=0;j<=rings;j++)for(let l=0;l<=segments;l++){
      const index=j*stride+l,p=verts[index];
      if(!j||j===rings){p.ny=j?-1:1;continue}
      const a=verts[j*stride+(l+1)%segments],b=verts[j*stride+(l+segments-1)%segments];
      const c=verts[index+stride],d=verts[index-stride];
      const u=a.x-b.x,v=a.y-b.y,w=a.z-b.z,h=c.x-d.x,q=c.y-d.y,r=c.z-d.z;
      const x=v*r-w*q,y=w*h-u*r,z=u*q-v*h,len=1/sqrt(x*x+y*y+1e-12);
      p.nx=x*len;p.ny=y*len;p.nz=z*len;
    }
  }
  return {list,atlas,g,n,stride,tex,vein,dust,img:g.createImageData(atlas.width,atlas.height),
    depth:new Float32Array(atlas.width*atlas.height)};
}
function fragments(c,shards,x,y,r,t){
  if(t<0)return;
  const {list,atlas,g,n,stride,tex,vein,img,depth,dust}=shards,W=atlas.width,pixels=img.data;
  pixels.fill(0);depth.fill(-8);
  const hot=1-smooth(.18,2.12,t),fade=smooth(0,.135,t)*(1-smooth(1.81,2.68,t));
  // Маленький общий атлас с буфером глубины. В основной холст попадает
  // только проекция видимых камней, с одной загрузкой пикселей за кадр.
  function triangle(a,b,d,heat){
    const x0=a.px,y0=a.py,x1=b.px-x0,y1=b.py-y0,x2=d.px-x0,y2=d.py-y0;
    const det=x1*y2-y1*x2;
    if(det<=.005)return;
    const left=Math.ceil(min(x0,b.px,d.px)),right=floor(max(x0,b.px,d.px));
    const top=Math.ceil(min(y0,b.py,d.py)),bottom=floor(max(y0,b.py,d.py));
    const inv=1/det;
    for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
      const p=((i-x0)*y2-(j-y0)*x2)*inv,q=((j-y0)*x1-(i-x0)*y1)*inv,h=1-p-q;
      if(p<0||q<0||h<0)continue;
      const z=a.pz*h+b.pz*p+d.pz*q,k=j*W+i;
      if(z<=depth[k])continue;
      depth[k]=z;
      const idx=((a.u*h+b.u*p+d.u*q)&127)+(((a.v*h+b.v*p+d.v*q)&127)<<7);
      const grain=tex[idx],cool=(a.cold*h+b.cold*p+d.cold*q)*grain;
      const warm=(a.lit*h+b.lit*p+d.lit*q)*grain,cracks=vein[idx]*heat*(.64+warm);
      const s=k*4;
      pixels[s]=7+cool*72+warm*229+cracks*327;
      pixels[s+1]=8+cool*82+warm*(63+warm*41)+cracks*121;
      pixels[s+2]=16+cool*106+warm*32+cracks*26;
      pixels[s+3]=255;
    }
  }
  const width=c.canvas.clientWidth||c.canvas.width,height=c.canvas.clientHeight||c.canvas.height;
  for(const s of list){
    const flight=s.offset+s.speed*t;
    s.zpos=flight*s.z;
    const focal=4.75-s.zpos;
    if(focal<.48){s.visible=false;continue}
    const scale=r*4.35/focal;
    s.cx=x+scale*flight*s.x;s.cy=y+scale*flight*s.y;s.size=s.sz*scale;
    const margin=s.verts?s.size*2:s.size*5;
    s.visible=s.cx>-margin&&s.cx<width+margin&&s.cy>-margin&&s.cy<height+margin;
    if(!s.visible||!s.verts)continue;
    const a=s.angle+s.spin*t,b=s.angle*.47+s.spin*t*.49;
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),heat=hot*(.57+.62*s.hot);
    const V=s.verts;
    for(let i=0;i<V.length;i++){
      const p=V[i],u=p.x*ca+p.z*sa,z=p.z*ca-p.x*sa;
      p.px=s.u+n*(.5+.365*(u*cb-p.y*sb));
      p.py=s.v+n*(.5+.365*(p.y*cb+u*sb));p.pz=z;
      const m=p.nx*ca+p.nz*sa,nx=m*cb-p.ny*sb,ny=p.ny*cb+m*sb,nz=p.nz*ca-p.nx*sa;
      const rim=1-clamp(nz),firelight=max(0,-nx*s.x-ny*s.y-nz*s.z+.23);
      p.lit=heat*(firelight*.81+rim*rim*(.13+.62*firelight));
      p.cold=.12+.62*max(0,-nx*.67-ny*.68+nz*.12);
    }
    for(let j=0;j<V.length-stride;j++)if((j+1)%stride){
      triangle(V[j],V[j+1],V[j+stride],heat);
      triangle(V[j+1],V[j+stride+1],V[j+stride],heat);
    }
  }
  g.putImageData(img,0,0);
  list.sort((a,b)=>a.zpos-b.zpos);
  c.save();c.lineCap='round';
  for(const s of list){
    if(!s.visible)continue;
    const u=s.cx,v=s.cy,size=s.size;
    if(s.verts){
      const w=size*1.37,alpha=fade*(s.zpos<0?.69+.31*smooth(.4,1,t):1);
      // Пыль отстаёт от плотной глыбы. Узкая часть шлейфа следует за
      // камнем, а рыхлое облако рассеивается ближе к центру разрыва.
      const smoke=w*(1.26+t*.7),tail=min(r*.39*t,w*1.51);
      c.globalAlpha=alpha*.74*hot;
      c.drawImage(dust,u-smoke-s.x*tail,v-smoke-s.y*tail,smoke*2,smoke*2);
      if(s.hot>.34){
        c.globalAlpha=alpha*.32*hot;
        c.drawImage(dust,u-smoke*1.4-s.x*tail*2,v-smoke*1.4-s.y*tail*2,smoke*2.8,smoke*2.8);
      }
      c.globalAlpha=alpha;
      c.drawImage(atlas,s.u,s.v,n,n,u-w,v-w,2*w,2*w);
    }else{
      const ember=s.hot>.52,tail=size*(1+s.speed*.91);
      c.globalAlpha=fade*(.38+.62*hot);
      if(ember&&s.i%5===0)light(c,u,v,4*size,'#ff6409',hot*.77);
      stroke(c,u,v,u-s.x*tail,v-s.y*tail,ember?(s.hot>.81?'#fff0be':'#ff9441'):'#241d25',max(.44,size*.8));
    }
  }
  c.restore();
}
function fireTexture(){
  const n=288,fire=surface(n),ctx=fire.getContext('2d'),img=ctx.createImageData(n,n);
  const a=img.data;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i-n/2)/n*2,y=(j-n/2)/n*2,r=sqrt(x*x+y*y),k=4*(j*n+i);
    if(r>1)continue;
    const f=fb(x*3+9,y*3+3),d=fb(x*13+f*4,y*13+f*3);
    const plasma=clamp((1-r)*1.01+(f-.51)*1.46+(d-.52)*.91);
    a[k]=min(255,plasma*447);a[k+1]=224*plasma**1.69;a[k+2]=168*plasma**3.8;
    a[k+3]=232*smooth(.98,.41,r)*clamp(plasma*2.12);
  }
  ctx.putImageData(img,0,0);return fire;
}
let fire;
function shock(c,x,y,r,dt,tilt){
  if(dt<=0||dt>1.64||!fire)return;
  // Отдельные языки плазмы с разной скоростью вместо плоского обода.
  const rand=rng(4091),front=(1-exp(-2.7*dt))*r;
  c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
  for(let i=0;i<9;i++){
    const a=TAU*(i+rand())/9+tilt,len=front*(.41+rand()*1.26);
    const w=front*(.34+rand()*.56);
    c.save();c.rotate(a);c.globalAlpha=(.12+.21*rand())*(1-smooth(.15,1.64,dt));
    c.drawImage(fire,len-w,-w*.54,w*2,w*1.08);c.restore();
  }
  c.restore();
}
function sky(c,w,h,t,s,stars,pan){
  c.drawImage(clouds,-w*.16+w*.085*pan,-h*.075,w*1.25,h*1.16);
  for(const a of stars){
    const x=(((a.x+.16*pan*a.z+t*.003*a.z)%1)+1)%1*w;
    const y=h*((a.y+t*.0009*a.z+1)%1);
    const size=a.z*min(1.37,s/338);
    c.fillStyle=a.tint;c.globalAlpha=a.m*(.87+.13*cos(a.y*52+t));
    c.fillRect(x,y,size,size);
    if(a.i<17){
      light(c,x,y,size*6,'#80a7ff',.82);
      stroke(c,x-size*3,y,x+size*3,y,'#b3d5ff',.52);
      stroke(c,x,y-size*3,x,y+size*3,'#e3efff',.52);
    }
  }
  c.globalAlpha=1;
}
export function orbitalScene(canvas,team){
  const c=canvas.getContext('2d',{alpha:false});
  if(!c)return null;
  const rand=rng(918);
  const stars=Array.from({length:910},(_,i)=>({x:rand(),y:rand(),z:i<17?1.52:rand()**3*1.36+.38,
    tint:['#fff9e8','#94bdff','#d9eeff','#d2c2ff'][i%4],i,m:rand()*.61+.35}));
  const shards=debris(rand);
  const tone=team?'#28f0fb':'#ff793b';
  let w,h;
  return (seconds,height)=>{
    // Монтаж: рассвет, отъезд от затвора, выстрел, подлёт, разлом, титр.
    const t=seconds<5.95?(seconds-2.05)*2.63/3.9:
      seconds<7.61?2.63+(seconds-5.95)*.76/1.66:
      seconds<9.5?3.39+(seconds-7.61)*.64/1.89:
      seconds<13.05?4.03+(seconds-9.5)*1.22/3.55:5.25+(seconds-13.05)*2.9/3.25;
    const width=canvas.clientWidth;
    const H=max(64,min(canvas.clientHeight,height));
    if(width!==w||H!==h){
      w=width;h=H;
      const d=min(devicePixelRatio||1,2,sqrt(1690000/max(1,w*canvas.clientHeight)));
      canvas.width=max(1,Math.round(w*d));canvas.height=max(1,Math.round(canvas.clientHeight*d));
      c.setTransform(d,0,0,d,0,0);
    }
    clouds??=nebula();
    world??=planet();
    if(t>1.3)fire??=fireTexture();
    const s=min(w,h*.83),wide=w>h*1.13;
    const pan=smooth(0,2.52,t),zoom=smooth(2.86,3.82,t),pull=smooth(4.05,6.63,t);
    const close=1-smooth(-.21,1.58,t);
    const charge=smooth(.42,2.58,t)*(1-smooth(2.84,3.3,t));
    const recoil=smooth(2.63,2.78,t)*(1-smooth(2.78,3.36,t));
    const impact=t-3.39,burst=t-4.03;
    const shake=(recoil*.012+smooth(0,.1,impact)*exp(-max(0,impact)*2.1)*.011+
      smooth(0,.08,burst)*exp(-max(0,burst)*2.4)*.026)*s;
    const dx=shake*cos(63*t),dy=shake*sin(97*t);
    const cx=w*.5,cy=h*.5;
    const x=cx+((wide?.24*w:.215*s)-s*.085*pan+close*s*.10)*(1-zoom)+dx;
    const y=h*(wide?.39:.257)+h*(wide?.08:.20)*zoom+dy-.058*s*close;
    const r=s*(.197+.036*pan+.201*zoom-.20*pull-.048*close);
    const muzzle={x:cx-(wide?w*.22:s*(.10-.033*pan))-recoil*s*.075-zoom*w*.69+dx+(wide?.19*w:s*.16)*close,
      y:h*(wide?.58:.604)+recoil*s*.11+zoom*h*.65+dy-.116*s*close};
    const target={x:x-r*.18,y:y+r*.23};
    const unit=s*(.174-.046*pan+.03*recoil+.092*close);
    sky(c,w,h,t,s,stars,pan-.53*zoom);
    if(seconds<2.05){
      const p=seconds/2.05,R=min(w*1.52,h*.89)-s*.12*p;
      const X=cx+w*(.23-.13*p),Y=h*(.36+.024*p)+R;
      const sunrise=smooth(.08,.81,p),u=-.28-.076*p;
      const sx=X+R*sin(u),sy=Y-R*cos(u);
      light(c,sx,sy,R*.67,'#b1daff',.45*sunrise);
      globe(c,X,Y,R,t,0,0);
      const eclipse=c.createLinearGradient(0,sy,0,h);
      eclipse.addColorStop(0,'#00041600');eclipse.addColorStop(1,'#000310b8');
      c.fillStyle=eclipse;c.fillRect(0,sy,w,h-sy);
      flare(c,sx,sy,s*(.045+.15*sunrise),'#ffb960',sunrise);
      c.fillStyle='rgba(0,2,8,'+max(.86*(1-smooth(0,.27,p)),smooth(.82,1,p))+')';
      c.fillRect(0,0,w,h);return;
    }
    c.save();
    const vignette=c.createRadialGradient(cx,cy,s*.34,cx,cy,Math.hypot(w,h)*.605);
    vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#010210bb');
    c.fillStyle=vignette;c.fillRect(0,0,w,h);
    c.restore();
    // Земля с тонким слоем атмосферы.
    globe(c,x,y,r,t,max(0,impact),max(0,burst));
    if(t<3.86){
      const bore=gun(c,muzzle,target,unit,t,charge,recoil,tone);
      chargeField(c,bore,unit*1.08,t,charge,tone);
      if(t>=2.63){
        const p=clamp((t-2.63)/.76),fade=1-smooth(3.43,3.81,t);
        const advance=p*(1.9-.9*p);
        const tip={x:bore.x+(target.x-bore.x)*advance,y:bore.y+(target.y-bore.y)*advance};
        const tail=smooth(3.17,3.71,t);
        const start={x:bore.x+(tip.x-bore.x)*tail,y:bore.y+(tip.y-bore.y)*tail};
        lance(c,start,tip,s*(.038+.037*zoom),tone,fade,t);
        flare(c,tip.x,tip.y,s*(.073+.057*zoom),tone,fade);
        if(p<1){
          const speed=smooth(.32,.68,p)*(1-smooth(.83,1,p));
          c.save();c.globalAlpha=speed*.36;
          for(let j=0;j<90;j++){
            const a=j*7.54,d=(.1+(j*.437+2*p)%1)*Math.hypot(w,h)*.82;
            const px=cos(a)*d,py=sin(a)*d;
            stroke(c,tip.x+px,tip.y+py,tip.x+px*1.137,tip.y+py*1.137,j%3?tone:'#ffffff',.72);
          }
          c.restore();
        }
      }
    }
    if(impact>=0){
      const wave=smooth(.04,.77,impact);
      flare(c,target.x,target.y,r*(.23+wave*.56),'#ff9b45',1-smooth(.52,1.08,impact));
      shock(c,target.x,target.y,r*.55,impact,.22);
      if(burst>=0){
        c.save();c.globalCompositeOperation='lighter';
        const scale=r*(1.71+burst*.88);
        c.globalAlpha=1-smooth(.44,2.47,burst);
        c.drawImage(fire,x-scale,y-scale,2*scale,2*scale);
        c.restore();
        shock(c,x,y,r,burst,-.27);
        fragments(c,shards,x,y,r,burst);
        flare(c,x,y,r*(.44+burst*.51),'#ff7b32',1-smooth(.02,.99,burst));
      }
    }
    if(t<.25){
      c.fillStyle='rgba(0,2,8,'+(1-smooth(0,.25,t))+')';
      c.fillRect(0,0,w,h);
    }
    if(t>4.84){
      c.fillStyle='rgba(2,5,20,'+(.56*smooth(4.84,5.91,t))+')';
      c.fillRect(0,0,w,h);
    }
  };
}

const titanium=[108,125,133],ceramic=[168,173,165],metal=[48,59,65],dark=[12,19,23],brass=[173,111,53];
let metalPlate,vents;
// Панель из шлифованного металла с заклёпками и углублёнными прорезями.
function plating(grille){
  const plate=surface(128,256),c=plate.getContext('2d'),rand=rng(305);
  const img=c.createImageData(128,256),d=img.data;
  for(let y=0,k=0;y<256;y++)for(let x=0;x<128;x++,k+=4){
    const grime=fb(x*.059,y*.016)*1.3,wear=noise(x*.8,y*.045)*.55;
    const val=grime+wear+rand()*.65-1.44;
    d[k]=d[k+1]=d[k+2]=val>0?255:2;d[k+3]=min(210,abs(val)*(val>0?76:190));
  }
  c.putImageData(img,0,0);
  for(let i=0;i<8;i++){
    const x=rand()*120,y=rand()*240;
    stroke(c,x,y,x+10,y+rand()*99,'#dcd5c4a0',.85);
  }
  for(const x of [3,112]){
    c.fillStyle='#010917ad';c.fillRect(x,0,13,256);
    c.fillStyle='#ede8e77d';c.fillRect(x+12,0,2,256);
    for(let i=0;i<5;i++){
      const y=13+i*57;
      c.fillStyle='#d2d7d48e';c.fillRect(x+2,y,9,10);
      c.fillStyle='#030708eb';c.fillRect(x+2,y,8,7);
    }
  }
  if(grille){
    c.fillStyle='#11161ce0';c.fillRect(23,24,82,129);
    for(let j=0;j<10;j++){
      const y=28+j*12;
      c.fillStyle='#040709';c.fillRect(25,y,78,11);
      c.fillStyle='#5e676a';c.fillRect(25,y+1,78,3);
      c.fillStyle='#a4adb3';c.fillRect(25,y+1,78,1);
    }
    c.save();c.translate(64,203);c.scale(1,-1);
    c.fillStyle='#d6d3c7ba';c.font='bold 34px monospace';c.fillText('07',-22,12);c.restore();
    c.fillStyle='#f2a647cf';c.fillRect(25,227,75,7);
  }else{
    for(const y of [63,226]){
      c.fillStyle='#02060bd6';c.fillRect(18,y,94,5);
      c.fillStyle='#dadcdca2';c.fillRect(18,y+5,94,2);
    }
    for(let x=33;x<95;x+=14){
      c.fillStyle='#010913ed';c.fillRect(x,181,9,34);
      c.fillStyle='#c2d4d988';c.fillRect(x+8,181,2,34);
    }
  }
  return plate;
}
function detail(c,p,texture){
  const [a,b,,d]=p;
  c.save();c.clip();
  c.transform((b.x-a.x)/128,(b.y-a.y)/128,(d.x-a.x)/256,(d.y-a.y)/256,a.x,a.y);
  c.drawImage(texture,0,0);c.restore();
}
function gun(c,muzzle,target,size,t,charge,recoil,ink){
  metalPlate??=plating(false);vents??=plating(true);
  const ax=target.x-muzzle.x,ay=target.y-muzzle.y,L=Math.hypot(ax,ay);
  const vx=ax/L,vy=ay/L,nx=-vy,ny=vx;
  const bank=.94-.47*smooth(0,2.4,t)+.17*recoil;
  const ca=sin(bank),sa=cos(bank),dist=11;
  function projection(x,y,z){
    const d=dist+y*sa+z*ca,r=size*dist/d,v=sa*z-ca*y;
    return {x:muzzle.x+r*(x*nx+v*vx),y:muzzle.y+r*(x*ny+v*vy),d};
  }
  const point=(a,r,z)=>projection(cos(a)*r,sin(a)*r,z);
  const faces=[];
  function face(p,mat,angle,slope=0,skin=null){
    const nz=slope,ny=sin(angle),nx=cos(angle);
    const diff=max(0,(-.59*nx-.74*ny+nz*.3)/sqrt(1+nz*nz));
    const spec=(pow(max(0,cos(angle+2.42)),64)*144+pow(max(0,cos(angle+.28)),53)*64)*
      (.14+.86/(1+nz*nz))*(mat===dark?.31:1);
    const k=.067+diff*.73,glow=charge*max(0,nz+.06)*.23;
    const color=typeof mat==='string'?mat:'rgb('+min(255,mat[0]*k+spec+3|0)+','+min(255,mat[1]*k+spec+6|0)+','+min(255,mat[2]*k+spec*1.03+10|0)+')';
    faces.push({depth:p.reduce((d,q)=>d+q.d,0)/p.length,p,color,skin,glow});
  }
  function shell(z1,r1,z2,r2,mat,n=24,off=0){
    const slope=(r1-r2)/max(.002,z2-z1);
    let a=off,u=point(a,r1,z1),v=point(a,r2,z2);
    for(let i=1;i<=n;i++){
      const b=off+TAU*i/n,j=point(b,r1,z1),k=point(b,r2,z2);
      face([j,u,v,k],mat,(a+b)*.5,slope,z2-z1>1?metalPlate:null);
      a=b;u=j;v=k;
    }
  }
  // Отдельная бронепластина с фасками, внутренней и наружной стенками.
  function rail(a,spread,d0,d1,z0,z1,mat,skin){
    const p=(angle,z,r)=>point(a+angle*spread,r,z);
    const A=p(-1,z0,d0),B=p(1,z0,d0),C=p(1,z1,d0),D=p(-1,z1,d0);
    const E=p(-.83,z0+.095,d1),F=p(.83,z0+.095,d1),G=p(.83,z1-.105,d1),H=p(-.83,z1-.105,d1);
    face([A,B,C,D],dark,a+PI);face([A,D,H,E],metal,a-1.42);face([B,C,G,F],metal,a+1.42);
    face([A,B,F,E],metal,a,-1.2);face([D,C,G,H],mat,a,1.3);
    face([E,F,G,H],mat,a,0,skin);
  }
  const roll=.57*cos(t*.85)+.24;
  const led=charge>.93?'#d9faff':ink;
  // Многослойный ствол, поворотная муфта, радиаторы.
  shell(-8,1.53,-4,1.36,metal);
  shell(-4,1.36,-3.81,1.08,ceramic);
  shell(-3.81,1.07,-2.14,1.04,dark);
  shell(-2.14,1.06,-1.69,.67,titanium);
  shell(-1.69,.61,.27,.54,dark);
  for(const z of [-3.86,-2.29,-1.8,-1.3,-.78,-.32,.08]){
    const r=z<=-2.2?1.115:z<=-1.78?.83:.653;
    shell(z-.055,r,z+.045,r,z< -2?brass:led);
  }
  for(let i=0;i<8;i++){
    const a=roll+i*TAU/8;
    rail(a,.35,1.02,1.26,-3.63,-2.27,i%2?metal:titanium,i%2?metalPlate:vents);
    if(i%2){
      rail(a,.21,1.259,1.27,-3.47,-2.49,dark);
      for(const row of [-1,0,1])rail(a+row*.079,.023,1.27,1.289,-3.38,-2.62,row?ink:led);
    }
    rail(a,.348,1.31,1.58,-5.7,-4,i%2?metal:titanium,i%2?vents:metalPlate);
    rail(a+.398,.054,1.389,1.514,-5.8,-4.07,brass);
    rail(a,.345,1.48,1.7,-7.12,-5.78,i%2?titanium:metal,vents);
  }
  for(let i=0;i<6;i++){
    const a=i*TAU/6+roll+.18;
    const end=.35+charge*.47+(i%2?.1:-.09);
    rail(a,.22,.59,.79,-1.9,end,i%2?ceramic:titanium,metalPlate);
    rail(a,.102,.794,.812,-1.56,end-.11,dark);
    rail(a,.058,.813,.83,-1.45,end-.24,led);
    rail(a,.23,.69,.88,end-.34,end+.07,titanium,metalPlate);
  }
  // Два раздельных кольца ускорителя, секции расходятся на зарядке.
  for(let j=0;j<2;j++){
    const z=-1.52+j*.94+(.19+j*.09)*charge;
    const radius=1.02+(j?.03:.12)+charge*.085;
    const a0=(j?1:-1)*(.35*t+charge*.76)+.5;
    for(let i=0;i<10;i++){
      const a=i*TAU/10+a0;
      rail(a,.282,.84,radius,z-.235,z+.235,i%2?metal:titanium,metalPlate);
      rail(a,.17,radius,radius+.025,z-.119,z+.119,led);
    }
  }
  c.lineJoin='round';
  faces.sort((u,v)=>v.depth-u.depth);
  for(const f of faces){
    const [a,b,,d]=f.p;
    let fill=f.color;
    if(f.skin){
      const l=c.createLinearGradient(a.x,a.y,b.x,b.y);
      l.addColorStop(0,'#030914');l.addColorStop(.065,'#8997a2');l.addColorStop(.13,f.color);
      l.addColorStop(.73,f.color);l.addColorStop(.92,'#142234');l.addColorStop(1,'#080c11');
      fill=l;
    }
    path(c,f.p,fill,f.color,.56);
    if(f.glow>.02){
      c.fillStyle=ink;c.globalAlpha=min(.44,f.glow);c.fill();c.globalAlpha=1;
    }
    if(f.skin)detail(c,f.p,f.skin);
  }
  c.save();c.globalCompositeOperation='lighter';
  for(const z of [-3,-1.5,-.4]){
    const p=projection(0,-1.08,z);
    light(c,p.x,p.y,size*1.48,ink,.066+charge*.17);
  }
  c.restore();
  return projection(0,0,.62+charge*.5);
}
function flare(c,x,y,r,tint,k){
  if(k<=0)return;
  c.save();c.globalAlpha=clamp(k);c.globalCompositeOperation='lighter';
  light(c,x,y,2.7*r,tint);
  c.save();c.translate(x,y);c.scale(1,.038);light(c,0,0,r*7,tint);c.restore();
  light(c,x,y,r*1.25,'#ffffff');
  light(c,x,y,r*.77,'#fffafa');
  c.restore();
}
function chargeField(c,pos,r,t,a,tone){
  if(a<=.01)return;
  c.save();c.translate(pos.x,pos.y);c.globalCompositeOperation='lighter';
  for(let i=0;i<149;i++){
    const u=(i*.618+t*(.49+(i*91%23)/59))%1,d=(1-u)**1.62*r*(2+i%4*.59);
    const b=i*11+u*.88+t*.37,glow=sin(u*PI)*a;
    c.globalAlpha=glow;
    const px=cos(b)*d,py=sin(b)*d;
    stroke(c,px,py,cos(b-.032)*(d+r*.058),sin(b-.032)*(d+r*.058),i%4?tone:'#dfeaff',.5+i%3*.38);
    if(i%5===0)light(c,px,py,r*.127,tone,.83);
  }
  for(let j=0;j<3;j++){
    c.strokeStyle=tone;c.globalAlpha=a*.55;c.lineWidth=.85;
    c.beginPath();
    for(let i=0;i<27;i++){
      const b=j*2.09+i*.052+t*3.3,v=r*(.48+i*.017+.29*noise(i*2,t*12));
      c.lineTo(cos(b)*v,sin(b)*v);
    }
    c.stroke();
  }
  c.restore();flare(c,pos.x,pos.y,r*.78*a,tone,a);
}
function lance(c,a,b,width,hue,strength,t){
  const len=Math.hypot(b.x-a.x,b.y-a.y);
  if(len<.2||strength<=0)return;
  c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
  c.globalCompositeOperation='lighter';c.lineCap='round';
  const glow=c.createLinearGradient(0,-width*3,0,width*3);
  for(const [offset,color] of [[0,'00'],[.25,'29'],[.39,'84'],[.476,'ff'],[.524,'ff'],[.61,'84'],[.75,'29'],[1,'00']])
    glow.addColorStop(offset,hue+color);
  c.globalAlpha=strength;c.fillStyle=glow;c.fillRect(0,-width*3,len,width*6);
  for(const x of [0,len]){
    c.save();c.beginPath();c.rect(x===0?-width*3:len,-width*3,width*3,width*6);c.clip();
    light(c,x,0,width*3,hue);c.restore();
  }
  stroke(c,0,0,len,0,'#ffffff',width*.29);
  for(let q=0;q<7;q++){
    c.beginPath();c.globalAlpha=strength*(.22+.076*q);c.lineWidth=.63+.28*q;c.strokeStyle=q%3?hue:'#edfcff';
    for(let j=0;j<=54;j++){
      const u=j/54,y=width*((1-q*.12)*sin(u*14+q*PI+t*(18+q))+.58*(noise(u*14+q,t*22)-.5))*sin(u*PI);
      if(!j)c.moveTo(0,0);else c.lineTo(len*u,y);
    }
    c.stroke();
  }
  c.restore();
}
function globe(c,x,y,r,t,hit,burst){
  if(burst>.148)return;
  c.save();c.globalAlpha=1-smooth(0,.148,burst);
  const air=c.createRadialGradient(x-r*.04,y-r*.04,r*.94,x-r*.04,y-r*.04,r*1.29);
  air.addColorStop(0,'#5bceffcd');air.addColorStop(.12,'#207de479');air.addColorStop(.39,'#1959b72a');air.addColorStop(1,'#04369200');
  c.fillStyle=air;c.fillRect(x-1.36*r,y-1.36*r,r*2.72,r*2.72);
  c.drawImage(world(t),x-r,y-r,2*r,2*r);
  const rim=c.createLinearGradient(x-r*.71,y-r*.71,x+r*.71,y+r*.71);
  rim.addColorStop(0,'#defaffef');rim.addColorStop(.38,'#398bff9a');rim.addColorStop(.79,'#1969ff12');
  c.lineWidth=r*.009;c.strokeStyle=rim;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
  if(hit>0){
    c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();c.translate(x-r*.16,y+r*.24);c.scale(r,r);
    const rand=rng(510);
    c.globalCompositeOperation='lighter';
    for(let i=0;i<21;i++){
      const a=TAU*(i+rand())/21,steps=15*smooth(0,.71,hit+rand()*.12),width=(.003+rand()*.009);
      let u=0,v=0;
      c.beginPath();c.moveTo(u,v);
      for(let j=0;j<16;j++){
        const angle=a+(rand()-.5)*1.94;
        const du=.103*cos(angle),dv=.103*sin(angle),p=clamp(steps-j);
        if(p>0){
          c.lineTo(u+du*.52*p+dv*.17*p,v+dv*.52*p-du*.17*p);c.lineTo(u+du*p,v+dv*p);
          if(j%3===1&&p===1){
            c.lineTo(u+du-dv*.6,v+dv+du*.6);c.lineTo(u+du*1.33-dv,v+dv*1.33+du);c.moveTo(u+du,v+dv);
          }
        }
        u+=du;v+=dv;
      }
      c.lineWidth=width*8;c.strokeStyle='#e519003b';c.stroke();
      c.lineWidth=width*3;c.strokeStyle='#ff4c07c9';c.stroke();
      c.lineWidth=width;c.strokeStyle='#ffe888';c.stroke();
    }
    c.restore();
  }
  c.restore();
}

