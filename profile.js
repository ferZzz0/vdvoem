import {ids} from './board.js';

const key='vd.profile1';
const transferable=new Set(['first','duo','hard','ten','fifty']);
const empty=()=>({games:{},awards:{},streak:0,best:0,total:0,online:0,rematches:0});
const sum=values=>values.reduce((n,v)=>n+v,0);
const count=(v,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>0&&v<=max?v:0;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const results=v=>Array.isArray(v)&&v.length===3?v.map(x=>count(x)):[0,0,0];

// Берём только известные игры и счётчики. Итоги сверяются по результатам,
// так что повреждение одной строки не сбрасывает всю статистику.
function restore(raw,now){
  const profile=empty();
  let wins=0,duels=0;
  if(object(raw.games))for(const id of ids){
    const game=raw.games[id];
    if(!object(game))continue;
    const local=count(game.local),duo=results(game.duo),easy=results(game.easy),hard=results(game.hard);
    const total=local+sum(duo)+sum(easy)+sum(hard);
    if(!total||!Number.isSafeInteger(profile.total+total+1))continue;
    profile.games[id]={total,local,duo,easy,hard,last:count(game.last,now)};
    profile.total+=total;
    wins+=duo[0];
    duels+=sum(duo);
  }
  profile.streak=count(raw.streak,wins);
  profile.best=Math.max(profile.streak,count(raw.best,wins));
  profile.online=count(raw.online,duels);
  profile.rematches=count(raw.rematches,profile.total);
  return profile;
}

// Старые итоги обновляются и дальше. Складывать их с новым профилем
// нельзя, а название игры и последовательность побед из них неизвестны.
function counters(name,size){
  let text;
  try{text=localStorage.getItem('vd.'+name)}catch{}
  const fields=typeof text==='string'?text.split(','):[];
  if(fields.length!==size||!fields.every(s=>/^\d+$/.test(s)))return Array(size).fill(0);
  const values=fields.map(Number);
  return Number.isSafeInteger(sum(values)+1)?values:Array(size).fill(0);
}
function legacyStats(){
  const [total,local,won,drawn,lost]=counters('scores',5);
  const easy=counters('training.easy',3),hard=counters('training.hard',3);
  const valid=total===local+won+drawn+lost;
  return {total:count((valid?total:0)+sum(easy)+sum(hard)),duo:valid&&won>0,hard:hard[0]>0};
}

function medals(p,old,now,previous=p.awards){
  const rows=Object.values(p.games),played=rows.length,total=Math.max(p.total,old.total);
  const earned={
    first:total>0,
    duo:old.duo||rows.some(g=>g.duo[0]>0),
    hard:old.hard||rows.some(g=>g.hard[0]>0),
    variety:played>=5,
    all:played>=50,
    streak:p.best>=3,
    rematch:p.rematches>0,
    ten:total>=10,
    fifty:total>=50,
    online:p.online>0
  };
  const added=[];
  for(const [id,qualified] of Object.entries(earned)){
    // Только перенесённые награды могут не иметь подробных записей.
    const date=count(previous?.[id],now);
    if(date&&(qualified||transferable.has(id)))p.awards[id]=date;
    else if(qualified){p.awards[id]=now;added.push(id)}
  }
  return added;
}

function read(now){
  let text;
  try{text=localStorage.getItem(key)}catch{return null}
  let raw;
  try{raw=JSON.parse(text)}catch{}
  if(!object(raw))raw={};
  const profile=restore(raw,now),old=legacyStats();
  const migrated=medals(profile,old,now,raw.awards);
  return {profile,old,migrated};
}
function save(profile){
  try{localStorage.setItem(key,JSON.stringify(profile));return true}catch{return false}
}
export function loadProfile(){
  const state=read(Date.now());
  if(!state)return empty();
  if(state.migrated.length)save(state.profile);
  return state.profile;
}

// Вызывается один раз из complete до обновления общих счётчиков.
// winner уже учитывает смену цвета в реванше и указывает на устройство.
export function recordRound(ctx){
  const m=ctx?.match;
  if(m?.finished!==true||!ids.includes(m.id))return [];
  const mode=ctx.training||ctx.kind==='easy'||ctx.kind==='hard'
    ?(ctx.hard||ctx.kind==='hard'?'hard':'easy')
    :ctx.local||ctx.kind==='single'?'local':'duo';
  if(mode!=='local'&&(![0,1].includes(ctx.side)||![0,1,null].includes(m.winner)))return [];
  const now=Date.now(),state=read(now);
  if(!state)return [];
  const {profile:p,old}=state;
  const game=p.games[m.id]??={total:0,local:0,duo:[0,0,0],easy:[0,0,0],hard:[0,0,0],last:0};
  p.total++;game.total++;game.last=now;
  if(count(m.round)>0)p.rematches++;
  if(mode==='local')game.local++;
  else{
    const outcome=m.winner===null?1:m.winner===ctx.side?0:2;
    game[mode][outcome]++;
    if(mode==='duo'){
      if(ctx.kind==='net')p.online++;
      p.streak=outcome===0?p.streak+1:0;
      p.best=Math.max(p.best,p.streak);
    }
  }
  old.total++;
  const added=medals(p,old,now);
  return save(p)?added:[];
}
export function eraseProfile(){
  try{localStorage.removeItem(key);return true}catch{return false}
}
