import {orbitalScene} from './orbit.js';
import {feedback} from './personal.js';

const duration=16.3,showTitle=13.05,fullTitle=13.86,stillFrame=3.4;

// Эта же пара кнопок остаётся доступна и во время фильма. При нажатии
// не сдвигаем её до click, иначе Safari может адресовать касание доске.
function releaseControls(ending,event){
  const release=()=>ending.classList.remove('cinema-actions');
  if(event?.type!=='pointerdown'||!ending.contains(event.target)){release();return}
  let timer;
  function finish(){
    clearTimeout(timer);
    removeEventListener('blur',finish);
    document.removeEventListener('click',finish,true);
    document.removeEventListener('pointercancel',finish,true);
    document.removeEventListener('pointerup',up,true);
    release();
  }
  function up(){timer=setTimeout(finish,350)}
  addEventListener('blur',finish);
  document.addEventListener('click',finish,true);
  document.addEventListener('pointercancel',finish,true);
  document.addEventListener('pointerup',up,{capture:true,once:true});
}

export function celebrate(ctx,team,name,calm){
  const layer=document.createElement('div'),ending=document.getElementById('ending');
  const modal=document.getElementById('modal'),round=ctx.match.round;
  layer.id='victory';
  layer.className=(team?'aqua':'coral')+(calm?' calm':'');
  layer.innerHTML=`<canvas aria-hidden="true"></canvas>
    <div class="award-stage" aria-hidden="true"><h1>ПОБЕДА</h1><p></p></div>
    <button type="button" class="award-skip">${calm?'Закрыть':'Пропустить'}<svg aria-hidden="true" viewBox="0 0 20 20"><path d="m3 5 5 5-5 5m8-10 5 5-5 5"/></svg></button>`;
  const stage=layer.querySelector('.award-stage'),canvas=layer.querySelector('canvas');
  stage.querySelector('p').textContent=name+' · Раунд '+(round+1);
  layer.querySelector('.award-skip').onclick=stop;
  let frame=0,timer=0,stopped=false,ready=false,start=0,last=-100,height=0,draw=null;
  let stopAudio;
  function stop(event){
    if(stopped)return;
    stopped=true;
    stopAudio?.();
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    removeEventListener('resize',align);
    document.removeEventListener('pointerdown',stop,true);
    document.removeEventListener('keydown',stop,true);
    document.removeEventListener('visibilitychange',wake);
    modal.removeEventListener('close',wake);
    if(layer.isConnected){
      layer.remove();
      releaseControls(ending,event);
    }
    draw=null;
    if(ctx.stopAward===stop)ctx.stopAward=null;
  }
  function align(){
    height=Math.max(64,Math.round(ending.getBoundingClientRect().top)-8);
    layer.style.setProperty('--a-end',height+'px');
    if(calm&&draw)draw(stillFrame,height);
  }
  function paint(t){
    if(draw)draw(t,height);
    if(!calm&&t<showTitle)return;
    const progress=calm?1:Math.min(1,(t-showTitle)/(fullTitle-showTitle));
    const ease=progress*progress*(3-2*progress);
    stage.style.opacity=String(ease);
    stage.style.transform='translateY('+((1-ease)*18)+'px) scale('+(1-.1*(1-ease))+')';
  }
  function tick(now){
    if(stopped)return;
    const t=Math.max(0,now-start)/1000;
    if(t>=duration){stop();return}
    if(now-last>=1000/60-1){paint(t);last=now}
    frame=requestAnimationFrame(tick);
  }
  function wake(){
    if(document.hidden&&layer.isConnected){stopAudio?.();return}
    if(!ready||stopped||layer.isConnected)return;
    if(ctx.closed||!ctx.match.finished||ctx.match.round!==round||ctx.review){stop();return}
    if(document.hidden||modal.open)return;
    ending.classList.add('cinema-actions');
    document.body.append(layer);
    align();
    addEventListener('resize',align);
    document.addEventListener('pointerdown',stop,true);
    document.addEventListener('keydown',stop,true);
    start=performance.now();
    draw=orbitalScene(canvas,team);
    if(!draw){canvas.hidden=true;calm=true;layer.classList.add('calm')}
    if(!calm)stopAudio=feedback('orbit');
    timer=setTimeout(stop,Math.max(0,(calm?5400:duration*1000)-(performance.now()-start)));
    if(calm)paint(stillFrame);
    else frame=requestAnimationFrame(tick);
  }
  ctx.stopAward=stop;
  document.addEventListener('visibilitychange',wake);
  modal.addEventListener('close',wake);
  // Дать увидеть последний ход и передать код в игре по QR.
  timer=setTimeout(()=>{ready=true;wake()},360);
}

