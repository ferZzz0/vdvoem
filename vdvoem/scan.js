import makeQR from './assets/qr.js';
import readQR from './assets/readqr.js';

export function renderCode(canvas, text) {
  if (text.length>2250) return false;
  try {
    const qr = makeQR(0, text.length < 1600 ? 'M' : 'L');
    qr.addData(text,'Byte');
    qr.make();
    const n=qr.getModuleCount();
    const unit=Math.max(5,Math.round(1000/(n+8)));
    const size = canvas.width = canvas.height = (n+8)*unit;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,size,size);
    ctx.fillStyle = '#0c1734';
    for (let y=0;y<n;y++) for(let x=0;x<n;x++) if(qr.isDark(y,x))
      ctx.fillRect((x+4)*unit,(y+4)*unit,unit,unit);
    return true;
  } catch { return false; }
}

function extract(ctx, source, w, h, crop) {
  const size=Math.min(w,h);
  const sx=crop ? (w-size)/2 : 0, sy=crop ? (h-size)/2 : 0;
  const sw=crop ? size : w, sh=crop ? size : h;
  const scale=Math.min(1,(crop ? 900 : 1540)/Math.max(sw,sh));
  const width=ctx.canvas.width=Math.round(sw*scale);
  const height=ctx.canvas.height=Math.round(sh*scale);
  ctx.drawImage(source,sx,sy,sw,sh,0,0,width,height);
  const img=ctx.getImageData(0,0,width,height);
  return readQR(img.data,width,height,{inversionAttempts:'dontInvert'})?.data;
}

function makeContext() {
  return document.createElement('canvas').getContext('2d',{willReadFrequently:true});
}

export async function scanPhoto(file) {
  const url=URL.createObjectURL(file);
  const img=new Image();
  try {
    img.src=url;
    await img.decode();
    return extract(makeContext(), img, img.naturalWidth, img.naturalHeight, false);
  } finally { URL.revokeObjectURL(url); }
}

export function scanCamera(video, onRead, report) {
  let stream, stopped = false, timer;
  const ctx=makeContext();
  function halt() {
    stopped=true;
    clearTimeout(timer);
    stream?.getTracks().forEach(t=>t.stop());
    video.srcObject=null;
  }
  async function frame() {
    if (stopped) return;
    if (video.readyState >= 2 && video.videoWidth && document.visibilityState==='visible') {
      let value;
      try { value=extract(ctx,video,video.videoWidth,video.videoHeight,true); } catch { /* следующий кадр */ }
      if (value) {
        const accepted=await onRead(value);
        if (accepted || stopped) return;
        timer=setTimeout(frame,1050);
        return;
      }
    }
    timer=setTimeout(frame,155);
  }
  async function start() {
    try {
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}, width:{ideal:1920},height:{ideal:1080}},audio:false});
      if (stopped) { halt(); return; }
      video.muted=true;
      video.playsInline=true;
      video.srcObject=stream;
      await video.play();
      if (stopped) return;
      report('');
      frame();
    } catch (e) {
      if (!stopped) {
        halt();
        report(e.name==='NotAllowedError' ? 'Камера недоступна. Разрешите доступ в настройках или выберите снимок.' : 'Камера не запустилась. Выберите снимок QR-кода или вставьте текст.');
      }
    }
  }
  start();
  return halt;
}

