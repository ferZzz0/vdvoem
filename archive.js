import {ids,Match} from './board.js';

// Каждая запись занимает одну ячейку. Повреждение или удаление одной
// партии не требует перезаписывать остальные, отдельного индекса нет.
export const archiveLimit=20;
const prefix='vd.archive1.';
const kinds=new Set(['single','easy','hard','net','paper','near']);
const saved=new WeakMap();
const side=n=>n===0||n===1;
const count=n=>Number.isSafeInteger(n)&&n>=0;
const fail=reason=>({ok:false,reason});
let lastNumber=0;

// Ключ отличает старую карточку от новой партии в той же ячейке.
function slot(key){
  const parts=typeof key==='string'&&/^([1-9]\d{0,15})-(0|[1-9]\d?)(?:-[a-z0-9]{1,10})?$/.exec(key);
  return parts&&count(Number(parts[1]))&&Number(parts[2])<archiveLimit?Number(parts[2]):-1;
}
function parse(text){
  try{return JSON.parse(text)}catch{return null}
}
function moves(r){
  if(!r||!ids.includes(r.id)||r.id==='hockey'||!kinds.has(r.kind)||!side(r.side)||
    !count(r.at)||r.at>8640000000000000||!count(r.seed)||r.seed<10||r.seed>99||
    !count(r.round)||!count(r.round+1)||!(r.winner===null||side(r.winner))||
    !Array.isArray(r.wins)||r.wins.length!==2||!r.wins.every(count)||
    (r.winner!==null&&!r.wins[r.winner])||r.wins[0]+r.wins[1]>r.round+Number(r.winner!==null)||
    typeof r.history!=='string'||r.history.length>40000)return null;
  const codes=r.history.split('.');
  if(codes.pop()!==''||!codes.length||codes.length>10000)return null;
  for(const [i,code] of codes.entries()){
    const n=parseInt(code,36);
    if(!count(n)||n>4095||n.toString(36)!==code)return null;
    codes[i]=n;
  }
  return codes;
}
function replay(r,codes){
  try{
    const m=new Match(r.id,r.seed);
    if(r.round){m.round=r.round;m.reset()}
    // Победитель в Match обозначает игрока с учётом реванша.
    // Последний ход сам добавит выигранное очко этой серии.
    m.wins=r.wins.slice();
    if(r.winner!==null)m.wins[r.winner]--;
    for(const cell of codes){
      const move={type:'move',round:r.round,seq:m.seq,cell};
      if(!m.apply(move,m.next))return null;
    }
    return m.finished&&m.winner===r.winner&&m.history===r.history?m:null;
  }catch{return null}
}

// Для списка проверяем формат, без запуска игровых движков.
function catalog(){
  const list=[];
  let free=-1,failed=false;
  for(let i=0;i<archiveLimit;i++){
    let text;
    try{text=localStorage.getItem(prefix+i)}catch{failed=true;continue}
    if(text===null){if(free<0)free=i;continue}
    const r=parse(text);
    if(slot(r?.key)!==i)continue;
    const codes=moves(r);
    if(!codes)continue;
    const {key,at,id,side,kind,winner,round,wins}=r;
    list.push({key,at,id,side,kind,winner,round,size:codes.length,wins});
  }
  list.sort((a,b)=>b.at-a.at||parseInt(b.key,10)-parseInt(a.key,10));
  return {list,free,failed};
}
export function savedTapes(){return catalog().list}

export function saveTape(ctx){
  const m=ctx?.match;
  if(m?.finished!==true||!Array.isArray(m.wins))return fail('invalid');
  const {id,seed,round,winner,history}=m;
  const r={id,seed,round,winner,history,wins:[m.wins[0],m.wins[1]],side:ctx.side,kind:ctx.kind,at:Date.now()};
  const codes=moves(r);
  if(m.wins.length!==2||!codes||codes.length!==m.seq)return fail('invalid');
  const prior=saved.get(ctx);
  if(prior?.match===m&&prior.round===round){
    try{
      const text=localStorage.getItem(prefix+slot(prior.key));
      if(text===prior.text)return {ok:true,key:prior.key};
      if(parse(text)?.key===prior.key)return fail('invalid');
    }catch{return fail('unavailable')}
  }
  const {list,free,failed}=catalog();
  if(failed)return fail('unavailable');
  if(free<0)return fail(list.length===archiveLimit?'full':'unavailable');
  if(!replay(r,codes))return fail('invalid');

  // Два сохранения за одну миллисекунду должны иметь разный порядок,
  // даже когда освободилась ячейка с меньшим номером.
  const numbers=[lastNumber,...list.map(t=>parseInt(t.key,10))];
  lastNumber=Math.max(1,r.at,...numbers.map(n=>count(n+1)?n+1:1));
  // В соседней вкладке счётчик может начаться заново, а часы браузера
  // бывают округлены. Не даём старой карточке удалить замену.
  const suffix=Math.random().toString(36).slice(2,12)||'0';
  const key=lastNumber+'-'+free+'-'+suffix;
  try{
    const name=prefix+free,text=JSON.stringify({key,...r});
    if(localStorage.getItem(name)!==null)return fail('unavailable');
    // Даже если сразу после записи браузер запретил чтение, повторное
    // нажатие сверит уже выданный ключ и не создаст вторую партию.
    saved.set(ctx,{key,round,match:m,text});
    localStorage.setItem(name,text);
    if(localStorage.getItem(name)!==text)return fail('unavailable');
  }catch{return fail('unavailable')}
  return {ok:true,key};
}
export function loadTape(key){
  const i=slot(key);
  if(i<0)return null;
  try{
    const r=parse(localStorage.getItem(prefix+i));
    if(r?.key!==key)return null;
    const codes=moves(r),match=codes&&replay(r,codes);
    return match?{match,side:r.side,kind:r.kind,at:r.at,key}:null;
  }catch{return null}
}
export function removeTape(key){
  const i=slot(key);
  if(i<0)return false;
  try{
    const name=prefix+i;
    if(parse(localStorage.getItem(name))?.key!==key)return false;
    localStorage.removeItem(name);
    return localStorage.getItem(name)===null;
  }catch{return false}
}
