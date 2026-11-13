/* Physically simulated machine graphs: branches, pendulums, pinball, switchbacks and springs. */
(function(root){
const M=typeof module==='object'?require('./vendor/matter.min.js'):root.Matter;
const {Engine,Bodies,Body,Composite,Constraint,Events}=M;
function create(blueprint,notify=()=>{}){
 const spec=JSON.parse(JSON.stringify(blueprint)),dir=spec.mirror?-1:1,engine=Engine.create({positionIterations:8,velocityIterations:8});
 let mode='ready',time=0,score=0,chain=0,hit=false,released=false,pending=null,second=null,gate=null,lever=null,leverUsed=false,leverContact=false,goalX=spec.goalX,goalBall=null;
 const bodies=engine.world,dominoes=[],rows=[],gears=[],balls=[],links=[],labels=[],targets=[],pendulums=[],kickers=[],scored=new Set(),tasks=[],pendingActions=[];
 const add=b=>(Composite.add(bodies,b),b);
 const rect=(x,y,w,h,o={})=>add(Bodies.rectangle(x,y,w,h,{isStatic:true,label:'rail',friction:.45,...o}));
 const rail=(x,y,u,v)=>rect((x+u)/2,(y+v)/2,Math.hypot(u-x,v-y),9,{angle:Math.atan2(v-y,u-x)});
 const held=(x,y,label)=>{const b=add(Bodies.circle(x,y,12,{label,restitution:.16,friction:.002,frictionAir:.0004,density:.006}));Body.setStatic(b,true);balls.push(b);return b};
 const ball=held(spec.start.x,spec.start.y,'launchBall'),bumper=add(Bodies.circle(spec.bumper.x,spec.bumper.y,37,{isStatic:true,label:'bumper',restitution:1.3}));
 function award(key,x,y,value=100){if(scored.has(key))return;scored.add(key);chain++;score+=value*Math.min(chain,8);notify({type:'score',key,x,y,score,chain,value:value*Math.min(chain,8)})}
 function activate(b,vx=4,vy=0){if(!b.isStatic)return;Body.setStatic(b,false);Body.setVelocity(b,{x:vx*dir,y:vy});notify({type:'release',x:b.position.x,y:b.position.y})}
 function row(x,y,n,dir=1){const ds=[];for(let i=0;i<n;i++){const d=add(Bodies.rectangle(x+dir*31*i,y,12,72,{label:'domino'+dominoes.length,density:.003,friction:.65,restitution:.08,slop:.02}));dominoes.push(d);ds.push(d)}const end=x+dir*(n-1)*31;rect((x+end)/2,y+46,Math.abs(end-x)+54,14,{label:'platform'});const g={x:end+dir*48,y:y+1,r:27,angle:0,active:false};gears.push(g);const r={ds,dir,gear:g,done:false,onDone:null};rows.push(r);return r;}
 function switchAt(x,y,r,key,accept,onHit,color='cyan'){const b=add(Bodies.circle(x,y,r,{isStatic:true,isSensor:true,label:key}));const t={x,y,r,key,accept,onHit,active:false,color};targets.push(t);return t;}
 function pendulum(x,y,length,key){const bob=add(Bodies.circle(x,y+length,25,{label:key,density:.0015,frictionAir:.001,restitution:.3}));add(Constraint.create({pointA:{x,y},bodyB:bob,length,stiffness:1}));const p={x,y,length,bob,key,active:false,onDone:null};pendulums.push(p);return p;}
 function topChute(x=spec.goalX){goalX=x;second=held(960,130,'goalBall');goalBall=second;rail(935,150,1150,210);gate=rect(995,140,10,62,{label:'gate'});rail(1190,205,1190,455);rail(1190,455,x+32,530);rail(x-78,470,x-32,530);}
 function bottomChute(){goalX=590;second=held(160,390,'goalBall');goalBall=second;rail(125,410,540,470);gate=rect(210,415,10,65,{label:'gate'});rail(680,430,622,530);rail(460,480,558,530);}
 function open(){if(released)return;released=true;if(gate)Composite.remove(bodies,gate);activate(goalBall,1.8);notify({type:'release',x:goalBall.position.x,y:goalBall.position.y})}
 let maxChain=0;
 if(spec.family==='fork'){
  const r=row(510,spec.inputY,spec.count);topChute(spec.goalX);
  const ys=spec.branchY,done=new Set();const branches=ys.map((y,i)=>{const b=held(775,y-40,'branch'+i);rail(748,y-18,990,y+44);const t=switchAt(960,y+12,25,'branch-switch'+i,b.label,()=>{done.add(i);if(done.size===ys.length)open()});links.push([r.gear.x,r.gear.y,775,y-40],[960,y+12,995,140]);labels.push([String.fromCharCode(65+i)+' / PARALLEL BRANCH',760,y-78]);return b});
  r.onDone=()=>branches.forEach(b=>activate(b,4));labels.push(['ALL SWITCHES MUST CONNECT',830,350]);maxChain=spec.count+ys.length+3;
 }else if(spec.family==='pendulum'){
  for(let i=0;i<spec.pivots.length;i++){
   const p=pendulum(spec.pivots[i].x,120,spec.pendulumYs[i]-120,'pendulum'+i);
   labels.push([String(i+1).padStart(2,'0')+' / SWING & RELEASE',p.x-100,85]);
   if(i){const prev=pendulums[i-1],transfer=held(p.x-65,spec.pendulumYs[i]-40,'transfer'+i);prev.onDone=()=>activate(transfer,4);links.push([prev.x,prev.y,p.x-65,spec.pendulumYs[i]-40]);}
  }
  bottomChute();pendulums[pendulums.length-1].onDone=open;links.push([pendulums[pendulums.length-1].x,120,210,415]);labels.push(['THE RETURN CHUTE',150,355]);maxChain=pendulums.length+2;
 }else if(spec.family==='pinball'){
  const courier=held(720,175,'courier');second=courier;goalBall=courier;
  switchAt(515,spec.inputY,28,'start-switch','launchBall',()=>activate(courier,4,0));
  const points=spec.points;const first=points[0]; // Courier meets a bank of powered bumpers, each responding to contact once.
  // The first pad is reached by the courier's initial fall.
  for(let i=0;i<points.length;i++){
   const p=points[i],pad=add(Bodies.circle(p.x,p.y,23,{isStatic:true,isSensor:true,label:'kicker'+i}));
   kickers.push({x:p.x,y:p.y,r:23,body:pad,active:false,index:i,next:i+1<points.length?points[i+1]:null});
  }
  goalX=spec.goalX;rail(goalX-100,450,goalX-32,530);rail(goalX+100,450,goalX+32,530);
  labels.push(['I / HIT THE START SWITCH',440,spec.inputY-70],['II / FOLLOW THE BUMPER BANK',760,95]);links.push([515,spec.inputY,720,175]);maxChain=points.length+3;
 }else if(spec.family==='switchback'){
  const a=row(510,spec.inputY,spec.count),b=row(1000,365,spec.middleCount,-1),c=row(spec.lastX,480,spec.lastCount);
  // Catch terminal dominoes so debris cannot clog the lower route.
  rect(1000-(spec.middleCount-1)*31-60,411,130,14,{label:'platform'});
  const ab=held(1065,325,'transfer0'),bc=held(spec.lastX-65,440,'transfer1');a.onDone=()=>activate(ab,-4);b.onDone=()=>activate(bc,4);
  topChute(spec.goalX);c.onDone=open;links.push([a.gear.x,a.gear.y,1065,325],[b.gear.x,b.gear.y,spec.lastX-65,440],[c.gear.x,c.gear.y,995,140]);
  labels.push(['I / RIGHT',500,spec.inputY-85],['II / BACK TO THE LEFT',850,275],['III / CROSS THE LOWER DECK',spec.lastX-20,570]);maxChain=spec.count+spec.middleCount+spec.lastCount+5;
 }else if(spec.family==='spring'){
  const lx=600,ly=420;lever=add(Bodies.rectangle(lx,ly,200,12,{label:'lever',density:.002,friction:.65,frictionAir:.01}));add(Constraint.create({pointA:{x:lx,y:ly},bodyB:lever,length:0,stiffness:1}));
  const cargo=held(680,400,'springBall');second=cargo;goalBall=cargo;goalX=spec.goalX;
  switchAt(spec.receiver.x,spec.receiver.y,24,'catcher','springBall',()=>{released=true;pendingActions.push(()=>Body.setVelocity(cargo,{x:0,y:2}));notify({type:'release',x:cargo.position.x,y:cargo.position.y})});
  rail(goalX-80,340,goalX-32,530);rail(goalX+80,340,goalX+32,530);
  tasks.push(()=>{if(!leverUsed&&hit&&leverContact&&Math.abs(lever.angle)>.08){leverUsed=true;award('spring',lx,ly,150);activate(cargo,spec.springVelocity.x,spec.springVelocity.y)}});
  labels.push(['I / PRESS THE SPRING PADDLE',480,485],['II / CROSS THE AIR GAP',740,170],['III / CATCH & DROP',1000,280]);links.push([600,420,680,400]);maxChain=4;
 }
 rect(goalX-32,555,9,55,{label:'cup'});rect(goalX+32,555,9,55,{label:'cup'});rect(goalX,582,72,9,{label:'cup'});const goal=rect(goalX,563,49,27,{label:'goal',isSensor:true});
 if(spec.mirror){
  for(const b of Composite.allBodies(bodies)){Body.setPosition(b,{x:1200-b.position.x,y:b.position.y});Body.setAngle(b,-b.angle);}
  for(const c of Composite.allConstraints(bodies))if(!c.bodyA)c.pointA.x=1200-c.pointA.x;
  for(const r of rows){r.dir*=-1;r.gear.x=1200-r.gear.x;}
  for(const p of pendulums)p.x=1200-p.x;
  for(const t of targets)t.x=1200-t.x;
  for(const k of kickers)k.x=1200-k.x;
  for(const p of spec.points||[])p.x=1200-p.x;
  for(const l of links){l[0]=1200-l[0];l[2]=1200-l[2];}for(const l of labels)l[1]=1200-l[1];
  goalX=1200-goalX;spec.start.x=1200-spec.start.x;spec.bumper.x=1200-spec.bumper.x;spec.zone.x=1200-spec.zone.x-spec.zone.w;spec.direction=-1;
 }
 function finish(won){if(mode!=='running')return;if(won)award('goal',goalX,550,500);mode=won?'won':'lost';notify({type:mode,score,chain,time})}
 Events.on(engine,'collisionStart',e=>{if(mode!=='running')return;for(const pair of e.pairs){const ls=[pair.bodyA.label,pair.bodyB.label];if(ls.includes('lever')&&ls.includes('launchBall'))leverContact=true;
  if(ls.includes('launchBall')&&ls.includes('bumper')&&!hit){hit=true;award('bumper',ball.position.x,ball.position.y);const dx=ball.position.x-bumper.position.x,dy=ball.position.y-bumper.position.y;pending={x:dir*Math.max(-10,Math.min(11,7.9+dir*dx*.1)),y:-.6+(dy+47)*.12};}
  for(const t of targets)if(!t.active&&ls.includes(t.key)&&ls.includes(t.accept)){t.active=true;award(t.key,t.x,t.y,150);t.onHit();}
  for(const k of kickers)if(!k.active&&ls.includes('kicker'+k.index)&&ls.includes('courier')&&(k.index===0||kickers[k.index-1].active)){
   k.active=true;award('kicker'+k.index,k.x,k.y,150);const b=second;
   pendingActions.push(()=>{if(k.next){const dx=k.next.x-b.position.x,dy=k.next.y-b.position.y,frames=spec.flightFrames;Body.setVelocity(b,{x:dx/frames,y:(dy-.139*frames*(frames+1))/frames});}else{released=true;Body.setVelocity(b,{x:(goalX-b.position.x)/24,y:0});}});
  }
  if(ls.includes('goal')&&ls.includes(goalBall.label)&&released)finish(true);
 }});
 function step(dt=1000/60){if(mode!=='running')return;time+=dt;Engine.update(engine,dt);if(pending){Body.setVelocity(ball,pending);pending=null;}while(pendingActions.length)pendingActions.shift()();
  for(const d of dominoes)if(Math.abs(d.angle)>.3)award(d.label,d.position.x,d.position.y);
  for(const r of rows){if(!r.done&&r.ds[r.ds.length-1].angle*r.dir>.35){r.done=true;r.gear.active=true;award('gear'+rows.indexOf(r),r.gear.x,r.gear.y,150);r.onDone?.()}if(r.done)r.gear.angle+=.07;}
  for(const p of pendulums)if(!p.active&&(p.bob.position.x-p.x)*dir>14){p.active=true;award(p.key,p.bob.position.x,p.bob.position.y,150);p.onDone?.()}
  tasks.forEach(f=>f());if(time>30000||(time>2500&&chain<=1&&ball.position.y>760))finish(false);
 }
 function move(x,y){if(mode!=='ready')return false;const z=spec.zone;Body.setPosition(bumper,{x:Math.max(z.x,Math.min(z.x+z.w,x)),y:Math.max(z.y,Math.min(z.y+z.h,y))});return true}
 function launch(){if(mode!=='ready')return;mode='running';Body.setStatic(ball,false);Body.setVelocity(ball,{x:spec.speed*dir,y:-1});notify({type:'launch'})}
 return {engine,spec,ball,second,bumper,dominoes,gears,balls,links,labels,lever,goal,gate,goalX,targets,pendulums,kickers,network:true,advanced:true,maxChain,step,move,launch,get mode(){return mode},get time(){return time},get score(){return score},get chain(){return chain},get released(){return released},get hit(){return hit}};
}
const api={create};if(typeof module==='object')module.exports=api;else root.ButterflyNetworks=api;
})(typeof window==='object'?window:globalThis);
