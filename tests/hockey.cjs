const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const src=fs.readFileSync(path.join(__dirname,'../hockey.js'));
 const {rule,stepRink,createRink,render}=await import('data:text/javascript;base64,'+src.toString('base64'));
 function match(round=0){
   const m={round,seq:0,turn:round%2,seed:55,last:-1,x:round%2,finished:false,
     end(i){this.winner=i^this.x;this.finished=true}};
   rule.init(m);return m;
 }
 const world=overrides=>Object.assign(createRink(match()),{serve:0},overrides);
 for(const side of [0,1]){
   const m=match(side);assert.deepEqual(rule.legal(m),[0,1]);assert.deepEqual(m.score,[0,0]);
   for(const [j,color] of [1,0,1,0,1,0,1,0,1].entries()){
     m.seq++;rule.act(m,color);assert.equal(m.repeat,true);assert.equal(m.finished,j===8);
   }
   assert.deepEqual(m.score,[4,5]);assert.deepEqual(rule.legal(m),[]);assert.equal(m.winner,side^1);
   const s=world({x:180,y:side?437:19,vy:side?700:-700});assert.equal(stepRink(s),side);
   const bounce=world({x:80,y:side?425:31,vy:side?700:-700});
   assert.equal(stepRink(bounce),-1);assert.ok(side?bounce.vy<0:bounce.vy>0);
   const save=world({x:180,y:side?342:114,vy:side?700:-700});assert.equal(stepRink(save),-1);
   assert.ok(side?save.vy<0:save.vy>0);
   assert.equal(save.hit.side,1-side);
   assert.equal(save.hit.ny,side?-1:1);
   assert.ok(save.hit.power>0&&save.hit.power<=1);
   const ownGoal=world({x:180,y:side?435:21,vy:side?500:-500});
   Object.assign(ownGoal.bats[1-side],{y:side?402:54,ty:side?412:44});
   assert.equal(stepRink(ownGoal),side);
   assert.ok(Math.hypot(ownGoal.vx,ownGoal.vy)<=1120.001);
 }
 const start=createRink(match());
 start.bats[0].ty=253;start.bats[1].ty=203;
 while(start.serve>0){
   assert.equal(stepRink(start),-1);
   for(const b of start.bats)assert.ok(Math.abs(b.y-start.y)>=35);
 }
 for(let i=0;i<5;i++)stepRink(start);
 assert.deepEqual(start.bats.map(b=>b.y),[253,203]);
 const kick=world({y:341,vy:0});kick.bats[0].ty=280;
 stepRink(kick);assert.ok(kick.vy < -800);
 const rebound=world({x:25,y:250,vx:-901});
 stepRink(rebound);assert.ok(rebound.vx>0);
 assert.deepEqual([rebound.hit.nx,rebound.hit.ny,rebound.hit.side],[1,0,-1]);
 const post=world({x:117,y:34,vy:-800});
 assert.equal(stepRink(post),-1);assert.ok(post.vx>0);
 const pressed=world({x:180,y:228,vy:175});
 for(const [i,b] of pressed.bats.entries())b.y=b.ty=i?203:253;
 stepRink(pressed);
 for(const b of pressed.bats)assert.ok(Math.hypot(b.x-pressed.x,b.y-pressed.y)>=35);
 assert.ok(Math.abs(pressed.vx)>250);
 for(const side of [0,1])for(const x of [25,335]){
   const y=side?30:426;
   const corner=world({x,y,vx:0,vy:0});
   const b=corner.bats[side];b.x=b.tx=x<180?38:322;b.y=b.ty=side?44:412;
   for(let j=0;j<20;j++)assert.equal(stepRink(corner),-1);
   assert.ok(Math.abs(corner.y-y)>35);
 }
 for(const [x,bx,by] of [[91,83,62],[91,91,66],[97,97,70]]){
   const pinch=world({x,y:31,vy:-250});
   const b=pinch.bats[1];b.x=b.tx=bx;b.y=b.ty=by;
   let released=false;
   for(let j=0;j<240;j++){
     if(stepRink(pinch)>=0||Math.hypot(pinch.x-x,pinch.y-31)>25){released=true;break}
   }
   assert.ok(released);
 }
 let seed=5;const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 let all=world(),goals=0;
 for(let i=0;i<200000;i++){
   if(i%36===0)for(let k=0;k<2;k++){
     all.bats[k].tx=38+rand()*284;
     all.bats[k].ty=(k?44:253)+rand()*159;
   }
   const goal=stepRink(all);
   if(goal>=0){goals++;all=world({vx:(rand()-.5)*140,vy:rand()<.5?185:-185});continue}
   assert.ok(all.x>=24.99&&all.x<=335.01&&all.y>=17.99&&all.y<=438.01);
   assert.ok(Math.hypot(all.vx,all.vy)<=1120.001);
 }
 assert.ok(goals>10);console.log('PASS physics, goals, banks, moving paddles, 200000 ticks, goals',goals);
 let clock=0,frames=new Map(),id=0;
 const listeners=new Set();
 global.document={hidden:false,
   addEventListener:(type,fn)=>listeners.add(fn),removeEventListener:(type,fn)=>listeners.delete(fn)};
 const hide=value=>{document.hidden=value;for(const listener of listeners)listener()};
 global.performance={now:()=>clock};
 let reduced=false;
 global.matchMedia=()=>({matches:reduced});
 global.requestAnimationFrame=fn=>{frames.set(++id,fn);return id};
 global.cancelAnimationFrame=h=>frames.delete(h);
 function step(ms=16){
   clock+=ms;let running=[...frames];frames.clear();
   for(const [key,fn] of running)fn(clock);
 }
 class El{
   constructor(){this.sub=new Map();this.style={setProperty(){}};this.isConnected=true;this.firstElementChild={setAttribute(){}};this.attrs={}}
   querySelector(k){if(!this.sub.has(k))this.sub.set(k,new El());return this.sub.get(k)}
   setPointerCapture(id){this.pointer=id}
   hasPointerCapture(id){return this.pointer===id}
   setAttribute(k,v){this.attrs[k]=v}
   getBoundingClientRect(){return {left:0,top:0,width:360,height:456}}
 }
 // События в интервале сетевого прогноза и последний кадр перед подтверждением.
 for(const side of [0,1]){
   const ctx={host:false,side,kind:'net',rtt:100},table=new El();
   render({ctx,m:match(),table,aid:new El(),hint:new El(),send(){},goal(){throw Error('Гость не ведёт счёт')}});
   const field=table.querySelector('.ah-field');
   step();
   const key=ctx.hockeyState.seq;
   const snapshot=(n,x,y,vx,vy)=>ctx.hockeyReceive({r:0,n:0,s:n,ack:key,a:[x,y,vx,vy,180,378,180,78,0]});
   snapshot(1,32,220,-570,120);
   step();
   assert.ok(field.querySelector('.ah-hit').attrs.opacity>0);
   assert.ok(!field.querySelector('.ah-tail').attrs.d.includes('NaN'));
   const mine=ctx.hockeyState.world.bats[side];
   field.onpointerdown({button:0,pointerId:4,clientX:87,clientY:75,pointerType:'touch'});
   assert.equal(ctx.hockeyState.touch,null);
   field.onpointerdown({button:0,pointerId:4,clientX:87,clientY:370,pointerType:'touch'});
   assert.equal(mine.tx,side?273:87);
   assert.equal(side?456-mine.ty:mine.ty,344);
   field.onpointerup({pointerId:4,clientX:87,clientY:370});
   Object.assign(ctx.hockeyState.world,{x:180,y:52,serve:0});
   snapshot(2,180,14,0,-730);
   step();
   assert.equal(field.querySelector('.ah-puck').attrs.transform,'translate(180.00 14.00)');
   assert.equal(ctx.hockeyState.waitingGoal,true);
   ctx.hockeyStop();
 }
 console.log('PASS guest prediction, confirmed goal position and touch from both ends');
 for(const kind of ['net','near'])for(const round of [0,1]){
   reduced=!!round;
   const clients=[0,1].map(side=>({ctx:{host:!side,side,kind,rtt:kind==='net'?125:10},
     table:new El(),aid:new El(),hint:new El(),m:match(round),log:[]}));
   let network=true,blocked=-1,queued=[],count=0;
   const bind=(c,i)=>{
    c.send=p=>{
      const last=c.log.at(-1);assert.ok(!last||clock-last>=1000/(kind==='net'?10:30));
      c.log.push(clock);
      if(network&&i!==blocked)queued.push({time:clock+(kind==='net'?65:8),p,i:1-i});
    };
    c.goal=color=>{
      assert.equal(i,0);
      count++;
      clients.forEach(item=>{item.m.seq++;item.m.last=color;rule.act(item.m,color)});
      clients.forEach(item=>render(item));
    };
    render(c);
   };
   clients.forEach(bind);
   const advance=(n)=>{
     for(let j=0;j<n;j++){
       step();
       queued=queued.filter(l=>{
         if(l.time<=clock){clients[l.i].ctx.hockeyReceive(l.p);return false}
         return true;
       });
     }
   };
   advance(24);
   for(const [i,c] of clients.entries()){
     const field=c.table.querySelector('.ah-field');
     field.onpointerdown({button:0,pointerId:i,clientX:180,clientY:378});
     field.onpointermove({pointerId:i,clientX:42,clientY:260});
   }
   advance(30);
   const a=clients[0].ctx;
   const b=clients[1].ctx;
   const s=a.hockeyState.world;
   assert.ok(s.bats[0].x<60&&s.bats[1].x>291);
   assert.ok(s.bats[0].y>=253&&s.bats[1].y<=203);
   const prev=a.hockeyState.rx;
   for(const msg of [{r:round+1,n:0,s:prev+1,a:[70,94]},{r:round,n:0,s:prev+2,a:[NaN,89]},{r:round,n:0,s:prev-1,a:[99,160]}])a.hockeyReceive({ack:a.hockeyState.seq,...msg});
   assert.equal(a.hockeyState.rx,prev);
   // iOS может заморозить requestAnimationFrame сразу при сворачивании.
   Object.assign(s,{x:180,y:19,vy:-801,vx:0,serve:0});
   advance(1);assert.ok(a.hockeyState.waitingGoal);
   const lateAck={r:round,n:0,s:b.hockeyState.seq+1,ack:a.hockeyState.seq,a:[180,90]};
   hide(true);assert.equal(a.hockeyState.touch,null);clock+=3000;hide(false);
   a.hockeyReceive(lateAck);
   advance(1);assert.equal(count,0);
   assert.equal(s.serve,2.4);assert.equal(a.hockeyState.heard,-Infinity);
   advance(36);assert.ok(s.serve<2.4);
   a.stale=true;render(clients[0]);advance(10);
   const held=s.serve;
   a.stale=false;render(clients[0]);advance(1);assert.equal(s.serve,held);
   advance(36);assert.ok(s.serve<held);
   for(const direction of [0,1]){
     s.serve=2.4;
     const field=clients[0].table.querySelector('.ah-field');
     const press={button:0,pointerId:22,clientX:95,clientY:345};
     field.onpointerdown(press);
     blocked=direction;
     advance(150);
     assert.equal(a.hockeyState.touch?.id,22,'Временный обрыв не отменяет удержание пальцем');
     field.onpointerup(press);assert.equal(a.hockeyState.touch,null);
     for(const c of clients)assert.match(c.table.querySelector('.ah-field').querySelector('.ah-status').textContent,/Пауза/);
     const frozen=s.serve;
     advance(25);
     assert.equal(s.serve,frozen);
     blocked=-1;
     advance(36);
     assert.ok(s.serve<frozen);
     for(const c of clients)assert.doesNotMatch(c.table.querySelector('.ah-field').querySelector('.ah-status').textContent,/Пауза/);
   }
   assert.equal(count,0);
   // Обрыв в момент броска не даёт хосту автоматически засчитать гол.
   for(const direction of [0,1]){
     blocked=direction;
     Object.assign(s,{x:180,y:19,vy:-801,vx:0,serve:0});
     advance(2);assert.ok(a.hockeyState.waitingGoal);
     advance(150);assert.equal(count,0);
     assert.deepEqual([s.x,s.y],[180,228]);
     blocked=-1;advance(36);
     assert.equal(a.hockeyState.waitingGoal,false);
   }
   s.serve=2.4;
   network=false;advance(150);
   const pos=[s.x,s.y];advance(20);assert.deepEqual([s.x,s.y],pos);
   network=true;advance(26);
   for(let goal=0;goal<5;goal++){
     const world=a.hockeyState.world;
     Object.assign(world,{x:180,y:19,vy:-801,vx:0,serve:0});
     if(!goal){
       Object.assign(world,{y:21,vy:-500});
       Object.assign(world.bats[1],{x:180,tx:180,y:54,ty:44});
     }
     advance(42);assert.equal(count,goal+1);assert.deepEqual(clients[1].m.score,[goal+1,0]);
     for(const c of clients){
       const field=c.table.querySelector('.ah-field');
       assert.equal(field.querySelector('.ah-goal').attrs.visibility,reduced?'hidden':'visible');
       assert.match(field.querySelector('.ah-status').textContent,/\d : \d/);
     }
   }
   assert.ok(clients.every(c=>c.m.finished));
   clients.forEach(c=>c.ctx.hockeyStop());assert.equal(frames.size,0);assert.equal(listeners.size,0);
   console.log('PASS two peers',kind,'round',round,'packets',clients.map(c=>c.log.length));
 }
})().catch(err=>{console.error(err.message,err.stack.split('\n').filter(l=>l.length<259).join('\n'));process.exit(1)});

