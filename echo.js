import {watchPreview} from './puzzles.js';

export const info={echo:['Эхо','На память','1–2 мин','Повторяйте вспышки кристаллов. Побеждает первый, кто наберёт 5 очков.',
 'Нажмите «Показать» и запомните, в каком порядке загораются кристаллы. Номер рядом с камнем показывает шаг серии. Один кристалл может вспыхнуть несколько раз подряд. После показа повторите серию. Ваши нажатия появятся внизу.',
 'Начальная серия состоит из трёх вспышек. Если всё верно, добавьте любую вспышку. Вы получите очко, а соперник увидит серию на одну вспышку длиннее. После шести вспышек добавлять ничего не нужно. Следующая серия начнётся с трёх.',
 'При первой ошибке очко достанется сопернику. Под полем появится номер шага. Крестик отметит ошибочное нажатие, а галочка укажет правильный кристалл. Соперник начнёт новую серию из трёх вспышек.']};
export const statNames={echo:'Очки'};
export const colors={echo:'#b9bdff'};

const gems=[0,1,2,3],names=['Рубин','Янтарь','Изумруд','Сапфир'];
const longest=6;
function startSeries(m){
 let x=Math.imul(m.seed+1,2891336453)^Math.imul(m.round+1,747796405)^Math.imul(m.seq+1,1597334677);
 const series=[];
 for(let i=0;i<3;i++){
  x=(Math.imul(1664525,x)+1013904223)>>>0;
  series.push(x>>>30);
 }
 if(series.every(v=>v===series[0]))series[2]=(series[2]+1+(x%3))%4;
 return series;
}
// В одном ходе по два бита на каждое касание, начиная с младших.
// После первой ошибки продолжение кода запрещено. Шесть касаний занимают 12 бит.
export const rules={echo:{
 init(m){m.series=startSeries(m);m.echoResult=null},
 legal(m){
  if(m.finished)return [];
  const mistakes=[];
  let code=0;
  for(const [i,expected] of m.series.entries()){
   for(const v of gems)if(v!==expected)mistakes.push(code|(v<<(2*i)));
   code|=expected<<(2*i);
  }
  const correct=m.series.length===longest?[code]:gems.map(v=>code|(v<<(2*m.series.length)));
  return correct.concat(mistakes);
 },
 act(m,code){
  const at=m.series.findIndex((v,i)=>v!==((code>>>(2*i))&3));
  const correct=at<0,point=correct?m.turn:1-m.turn;
  const added=correct&&m.series.length<longest?code>>>(2*m.series.length):null;
  m.echoResult={point,correct,added,step:correct?null:at+1,expected:correct?null:m.series[at],actual:correct?null:(code>>>(2*at))&3};
  if(++m.score[point]===5)m.end(point);
  else m.series=added===null?startSeries(m):[...m.series,added];
 }
}};

const ink='#162653';
const shades=['#ff526e','#ffbd27','#27e2ac','#549aff'];
// У каждого камня своя огранка и знак. Цвет не нужен для различения клавиш.
const shapes=[
 [[-32,-12],[-17,-29],[17,-29],[32,-12],[0,32]],
 [[-30,-13],[-13,-30],[13,-30],[30,-13],[30,13],[13,30],[-13,30],[-30,13]],
 [[-32,18],[-7,-29],[7,-29],[32,18],[25,28],[-25,28]],
 [[0,-34],[28,-10],[28,10],[0,34],[-28,10],[-28,-10]]
];
const symbols=[
 'M0 8C-18-3-7-13 0-5C7-13 18-3 0 8Z',
 'M0-11L3-4L11-3L5 2L7 10L0 6L-7 10L-5 2L-11-3L-3-4Z',
 'M-8 12Q-10-4 9-5Q11 14-8 12ZM-9 14L3 3',
 'M0-12C0-12-9-1-9 4A9 9 0 0 0 9 4C9-1 0-12 0-12Z'
];
const crystal=i=>{
 const polygon=shapes[i],inside=polygon.map(([x,y])=>[x*.55,y*.55+(i===2?3:0)]);
 const edge=polygon.join(' ');
 let facets='';
 for(let j=0;j<polygon.length;j++){
  const k=(j+1)%polygon.length;
  const [x,y]=polygon[j],value=x+polygon[k][0]+2*(y+polygon[k][1]);
  const tone=value<-30?'#fff':ink;
  facets+='<polygon points="'+[polygon[j],polygon[k],inside[k],inside[j]].join(' ')+'" fill="'+tone+'" opacity="'+(j%2?.28:.13)+'"/>';
 }
 return '<g stroke-linejoin="round" stroke-linecap="round"><polygon transform="translate(0 3)" points="'+edge+'" fill="'+ink+'" stroke="'+ink+'" stroke-width="4"/>'+
  '<polygon points="'+edge+'" fill="'+shades[i]+'"/>'+facets+
  '<polygon points="'+inside.join(' ')+'" fill="#fff" fill-opacity=".24" stroke="'+ink+'" stroke-opacity=".32" stroke-width="1.5"/>'+
  '<path d="M'+inside[0]+' L'+inside[1]+' '+inside[2]+'" stroke="#fff" opacity=".8" stroke-width="1.8" fill="none"/>'+
  '<polygon points="'+edge+'" fill="none" stroke="'+ink+'" stroke-width="3.3"/>'+
  '<path d="'+symbols[i]+'" fill="white" stroke="'+ink+'" stroke-width="2.2"/>'+
  '<path d="M'+polygon[0]+' L'+polygon[1]+'" stroke="#fff" stroke-width="3" transform="scale(.84)"/></g>';
};
const stones=gems.map(crystal);
const place=(i,x,y,s,r)=>'<g transform="translate('+x+' '+y+') scale('+s+') rotate('+r+')">'+stones[i]+'</g>';
const rings='<path d="M58 34Q30 65 58 96M44 21Q4 65 44 109M182 34Q210 65 182 96M196 21Q236 65 196 109" fill="none" stroke-linecap="round"/>';
export const covers={echo:
 '<ellipse cx="120" cy="134" rx="67" ry="7" fill="#162653" opacity=".17"/>'+
 '<g stroke="'+ink+'" stroke-width="10">'+rings+'</g><g stroke="white" stroke-width="4">'+rings+'</g>'+
 place(3,120,62,1.48,0)+place(0,77,105,.83,-18)+place(2,165,104,.82,17)+
 '<path d="M74 14Q76 26 86 27Q76 29 74 40Q72 29 62 27Q72 26 74 14ZM163 35Q165 43 172 44Q165 45 163 53Q161 45 154 44Q161 43 163 35Z" fill="#ffda5b" stroke="'+ink+'" stroke-width="2.5"/>'};

const keyOf=m=>m.round+'/'+m.seq;
const plural=n=>n+(n<5?' вспышки':' вспышек');
const rays='<path d="M-31-23L-36-27M-34-16L-40-18M32 20L40 25M30 26L34 32" stroke="white" stroke-width="2.8" stroke-linecap="round"/>';
const facets='<path fill="#fff" d="M-27-33Q-26-26-20-25Q-26-24-27-17Q-28-24-34-25Q-28-26-27-33ZM27 10Q28 15 33 16Q28 17 27 22Q26 17 21 16Q26 15 27 10Z"/>';
const icons=stones.map(s=>'<svg viewBox="-42 -40 84 82" aria-hidden="true">'+s+'</svg>');

// Для повтора берём образец до хода. В самом матче m.series уже может
// содержать новую задачу, а в последнем ходе не содержит добавленный камень.
function replayEcho(ctx,m,table,hint){
 const before=ctx.seriesBefore;
 const report=Array.isArray(before)&&before.length?m.echoResult:null;
 const hits=[],rail=[];
 let title='Первая серия',award='',text='';
 function bead(gem,which='',pressed=true){
  if(pressed)hits.push(gem);
  // Ошибка и исправление относятся к одному нажатию.
  return '<i class="echo-bead '+which+'" style="--echo-color:'+shades[gem]+';--echo-lag:'+(hits.length-1)*140+'ms">'+icons[gem]+'</i>';
 }
 if(report){
  const who=report.point;
  const name=ctx.local?(who?'Мята':'Коралл'):(who^m.x)===ctx.side?'Вы':ctx.training?'Бот':'Друг';
  award='<b class="echo-award t'+who+'">'+name+' +1</b>';
  // После первой ошибки касаний нет. Не выдаём остаток образца за ответ.
  const prefix=before.slice(0,report.correct?before.length:report.step-1);
  for(const gem of prefix)rail.push(bead(gem));
  text=prefix.map(gem=>names[gem]).join(', ');
  if(report.correct){
   title='Серия верна';
   if(report.added!=null){
    rail.push('<b>+</b>',bead(report.added,'echo-extra'));
    text+='. Добавлен '+names[report.added];
   }
  }else{
   title='Ошибка на шаге '+report.step;
   rail.push(bead(report.actual,'echo-wrong'),'<b>→</b>',bead(report.expected,'echo-right',false));
   text+=(text?'. ':'')+'Выбрано «'+names[report.actual]+'», нужно «'+names[report.expected]+'»';
  }
  text+='. '+name+' +1';
 }else{
  // У начала партии нет выполненного хода. Видна только длина серии.
  for(let k=1;k<=3;k++)rail.push('<i class="echo-blank">'+k+'</i>');
 }
 const moving=!!(ctx.forward&&report);
 table.className='table echo echo-replay'+(report&&!report.correct?' echo-error':'')+(moving?' echo-forward':'');
 table.onclick=null;
 table.innerHTML=gems.map(i=>{
  const match=report?.expected===i?' echo-good':report?.actual===i?' echo-bad':report?.added===i?' echo-added':'';
  const pulses=moving?hits.map((gem,k)=>gem===i?'<i class="echo-pulse" style="--echo-lag:'+k*140+'ms"></i>':'').join(''):'';
  return '<div class="echo-gem'+match+'" style="--echo-color:'+shades[i]+'" aria-hidden="true">'+
   '<svg viewBox="-42 -40 84 82">'+stones[i]+'<g class="echo-polish">'+facets+'</g></svg><span>'+names[i]+'</span>'+pulses+'</div>';
 }).join('')+'<div class="echo-strip" role="img" aria-label="'+title+(text?'. '+text:'')+'">'+
  '<div class="echo-caption">'+title+award+'</div><div class="echo-trace" aria-hidden="true">'+rail.join('')+'</div></div>';
 hint.textContent=title+(text?'. '+text:'');
}

export function render({ctx,m,table,hint,wait,lock,play}){
 if(ctx.replay)return replayEcho(ctx,m,table,hint);
 const key=keyOf(m),n=m.series.length,report=m.echoResult;
 ctx.echo?.stopPreview?.();
 if(ctx.echo?.key!==key){
  clearTimeout(ctx.echo?.timer);
  ctx.echo={key,phase:'ready',at:0,light:-1,code:0,due:0,keyboard:false};
 }
 const state=ctx.echo;
 // При открытии правил сохраняем номер прерванной вспышки. Начинать
 // серию заново нельзя, иначе можно повторно подсмотреть все кристаллы.
 function pause(){
  state.stopPreview?.();
  state.phase='ready';state.paused=true;state.light=-1;
 }
 if(ctx.stale&&state.phase==='show')pause();
 clearTimeout(state.timer);
 table.className='table echo';
 table.innerHTML=gems.map(i=>
  '<button type="button" class="echo-gem" data-play="'+i+'" aria-label="'+names[i]+'" style="--echo-color:'+shades[i]+'">'+
  '<svg viewBox="-42 -40 84 82" aria-hidden="true">'+stones[i]+'<g class="echo-polish">'+facets+'</g><g class="echo-rays">'+rays+'</g></svg><span>'+names[i]+'</span></button>'
 ).join('')+'<div class="echo-strip"><div class="echo-legend"><b></b><span aria-hidden="true"></span></div>'+
  '<button type="button" class="echo-start" data-play="show"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2L14 8L3 14Z"/></svg>Показать</button></div>';
 const buttons=table.querySelectorAll('.echo-gem'),start=table.querySelector('.echo-start');
 const legend=table.querySelector('.echo-legend b'),progress=table.querySelector('.echo-legend span');
 const active=()=>!ctx.closed&&state===ctx.echo&&key===keyOf(m)&&!ctx.stale;
 const owner=p=>ctx.local?(p?'Мята':'Коралл'):(p^m.x)===ctx.side?'Вы':ctx.training?'Бот':'Друг';
 function update(){
  const ready=state.phase==='ready',show=state.phase==='show',add=state.phase==='add';
  const canType=!lock&&(state.phase==='type'||add);
  const resume=ready&&state.paused;
  table.className='table echo'+(show&&state.light>=0?' echo-on':add?' echo-extend':canType?' echo-input':ready&&report&&!report.correct&&!resume?' echo-error':'');
  start.hidden=lock||!ready;
  start.disabled=start.hidden;
  if(start.lastChild)start.lastChild.nodeValue=resume?'Продолжить':'Показать';
  for(const [i,button] of buttons.entries()){
   button.disabled=!canType;
   const good=ready&&!resume&&report?.expected===i,bad=ready&&!resume&&report?.actual===i;
   const lit=show&&state.light===i;
   // Добавленный камень входит в будущий ответ. Подтверждение видит
   // только отправитель на своём телефоне, пока ждёт хода друга.
   const added=wait&&!m.finished&&ready&&!resume&&report?.added===i;
   button.className='echo-gem'+(lit?' echo-lit':'')+(good?' echo-good':bad?' echo-bad':added?' echo-added':'');
   button.setAttribute('data-step',lit?String(state.at+1):'');
   button.setAttribute('aria-label',names[i]+(good?', правильный кристалл':bad?', ошибка':added?', добавлен':lit?', вспышка '+(state.at+1):''));
  }
  const point=report?owner(report.point)+' +1':'';
  const status=!report?(wait?(ctx.training?'Сейчас ход бота':'Сейчас ход соперника'):'Запомните порядок вспышек'):report.correct?'Верно! '+point:
    'Шаг '+report.step+' · '+names[report.actual]+' вместо '+['рубина','янтаря','изумруда','сапфира'][report.expected];
  const idle=m.finished?'Итог · '+m.score.join(' : '):report&&!report.correct?point:wait?(ctx.training?'Ход бота':'Ход друга'):plural(n);
  legend.textContent=resume?'Шаг '+(state.at+1)+' из '+n:ready?idle:show?'Запомните':add?'Добавьте вспышку':'Повторите · '+(state.at+1)+' из '+n;
  // До окончания показа не оставляем цветных подсказок. При вводе
  // показываем только уже сделанные касания игрока.
  progress.innerHTML=ctx.study?m.series.map(i=>'<i class="echo-note" style="--echo-color:'+shades[i]+'">'+icons[i]+'</i>').join(''):(m.finished||wait)?'':m.series.map((_,i)=>{
   if(canType&&i<state.at){
    const chosen=(state.code>>>(2*i))&3;
    return '<i class="echo-note" style="--echo-color:'+shades[chosen]+'">'+icons[chosen]+'</i>';
   }
   return '<i data-beat="'+(i+1)+'" class="'+(i<state.at?'echo-filled':i===state.at&&(canType||state.light>=0)?'echo-now':'')+'"></i>';
  }).join('')+(add?'<strong>+</strong>':'');
  if(ctx.study)legend.textContent='Серия';
  // В паузе между вспышками сохраняем подпись до следующего кристалла.
  if(show&&state.light<0&&state.at>0&&!state.resuming){
    hint.textContent=names[m.series[state.at-1]]+' · '+state.at+' из '+n;
    return;
  }
  hint.textContent=ctx.stale?'Восстанавливаем соединение':resume?'Показ на паузе':ready?status:
   show&&state.light>=0?names[state.light]+' · '+(state.at+1)+' из '+n:show?'Смотрите внимательно':add?'Выберите любой из четырёх':'Нажимайте в том же порядке';
 }
 // Показ начинается по кнопке, когда телефон уже у следующего игрока.
 // Время вспышек и незавершённый ввод остаются только на этом устройстве.
 function schedule(ms){
  if(!state.stopPreview)watchPreview(state,()=>{
   if(active()&&state.phase==='show'){pause();update()}
  });
  state.due=Date.now()+ms;
  state.timer=setTimeout(flash,ms);
 }
 function flash(){
  state.timer=null;
  if(!active()||state.phase!=='show'){state.stopPreview?.();return}
  if(document.hidden||document.querySelector('dialog[open]')){
   pause();update();return;
  }
  if(state.light>=0){
   state.light=-1;
   state.at++;
   if(state.at===n){
    state.stopPreview?.();
    state.at=0;state.phase='type';update();
    if(state.keyboard)buttons[0].focus({preventScroll:true});
    return;
   }
   schedule(190);
  }else{
   state.resuming=false;state.light=m.series[state.at];
   schedule(540);
  }
  update();
 }
 table.onclick=e=>{
  const button=e.target.closest('button[data-play]');
  if(!button||button.disabled||lock||!active())return;
  if(button===start){
   if(state.phase!=='ready')return;
   state.resuming=state.paused;state.paused=false;
   state.phase='show';state.light=-1;state.keyboard=e.detail===0;update();
   schedule(300);return;
  }
  if(state.phase!=='type'&&state.phase!=='add')return;
  const i=Number(button.dataset.play);
  state.code|=i<<(2*state.at);
  if(state.phase==='add'||m.series[state.at]!==i||state.at+1===longest){
   state.phase='sent';play(state.code);return;
  }
  if(++state.at===n)state.phase='add';
  update();
  // Два одинаковых нажатия подряд тоже дают два отдельных отклика.
  void button.offsetWidth;
  button.classList.add('echo-tap');
 };
 if(state.phase==='show')schedule(Math.max(0,state.due-Date.now()));
 update();
}
