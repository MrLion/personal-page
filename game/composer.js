/* Primitive mechanisms connected by a generated dependency DAG. No complete-machine templates. */
(function(root){
const M=typeof module==='object'?require('./vendor/matter.min.js'):root.Matter;
const {Engine,Bodies,Body,Composite,Constraint,Events}=M;
const TYPES=['domino','pendulum','seesaw','ramp','spring'];
const NAMES={domino:'Dominoes',pendulum:'Pendulum',seesaw:'Seesaw',ramp:'Gravity rail',spring:'Spring',bridge:'Your intervention'};
function rngFor(seed){let h=2166136261;for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
const normalize=s=>String(s||'BUTTERFLY').toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,32)||'BUTTERFLY';
function graphFor(seed,difficulty='flow'){
 seed=normalize(seed);const r=rngFor('graph-v3|'+seed+'|'+difficulty),int=(a,b)=>a+Math.floor(r()*(b-a+1)),pick=a=>a[int(0,a.length-1)],hard=difficulty==='intricate';
 const count=int(hard?7:4,hard?10:7),intervention=int(0,count-1),nodes=[];
 for(let i=0;i<count;i++){
  const parents=[];
  if(i){parents.push(r()<.48?i-1:int(0,i-1));if(i>2&&r()<(hard?.5:.3)){const p=int(0,i-1);if(!parents.includes(p))parents.push(p)}if(i>4&&r()<.22){const p=int(0,i-1);if(!parents.includes(p))parents.push(p)}}
  nodes.push({id:i,type:i===intervention?'bridge':pick(TYPES),parents:parents.sort((a,b)=>a-b),dir:r()<.5?-1:1,count:int(3,5),length:pick([46,55,64]),slope:pick([28,35,42]),speed:pick([2.6,2.8,3]),receiver:{x:pick([55,65,75]),y:pick([0,15,30])},flight:int(24,30)});
 }
 // A short graph still contains a mix of actual mechanisms.
 if(new Set(nodes.map(n=>n.type)).size<3){const n=nodes.find(n=>n.type!=='bridge');n.type=TYPES.find(t=>!nodes.some(v=>v.type===t));}
 const leaves=nodes.filter(n=>!nodes.some(v=>v.parents.includes(n.id))).map(n=>n.id);
 const plan={version:3,seed,difficulty,nodes,goalParents:leaves,intervention};
 plan.recipe=signature(plan);plan.structure=fingerprint(plan,true);plan.topology=fingerprint(plan,false);return plan;
}
function signature(p){return p.nodes.map(n=>n.type+':'+n.parents.join('.')).join('|')+'>'+p.goalParents.join('.');}
function topology(p){return p.nodes.map(n=>n.parents.join('.')).join('|')+'>'+p.goalParents.join('.');}
function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0).toString(16).padStart(8,'0').toUpperCase()}
function fingerprint(p,typed=true){
 const list=p.nodes.map(n=>({parents:n.parents,type:typed?n.type:'part'}));list.push({parents:p.goalParents,type:'goal'});
 const children=list.map((_,i)=>list.flatMap((n,j)=>n.parents.includes(i)?[j]:[]));let colors=list.map((n,i)=>hash(n.type+':'+n.parents.length+':'+children[i].length));
 for(let k=0;k<list.length;k++)colors=list.map((n,i)=>hash(colors[i]+'<'+n.parents.map(j=>colors[j]).sort().join('.')+'>'+children[i].map(j=>colors[j]).sort().join('.')));
 return hash(colors.slice().sort().join('|')+';'+list.flatMap((n,i)=>n.parents.map(j=>colors[j]+'>'+colors[i])).sort().join('|'));
}
function validate(p){
 if(!Array.isArray(p.nodes)||p.nodes.length<1||p.nodes.length>10)throw new Error('Invalid mechanism count');
 for(const [i,n]of p.nodes.entries()){if(n.id!==i||!['bridge',...TYPES].includes(n.type)||!Array.isArray(n.parents)||new Set(n.parents).size!==n.parents.length||n.parents.some(j=>!Number.isInteger(j)||j<0||j>=i)||(i>0&&!n.parents.length))throw new Error('Invalid mechanism graph');}
 if(p.nodes.filter(n=>n.type==='bridge').length!==1||p.nodes[p.intervention]?.type!=='bridge')throw new Error('A machine needs one intervention');
 const leaves=p.nodes.filter(n=>!p.nodes.some(m=>m.parents.includes(n.id))).map(n=>n.id);
 if(JSON.stringify(leaves)!==JSON.stringify(p.goalParents))throw new Error('Goal must wait for every terminal mechanism');return true;
}
function place(plan,attempt=0){const p=JSON.parse(JSON.stringify(plan)),r=rngFor('layout-v3|'+p.seed+'|'+p.difficulty+'|'+attempt),int=(a,b)=>a+Math.floor(r()*(b-a+1));
 const cells=[];for(let y of[120,305,490])for(let x of[165,455,745,1035])cells.push({x,y});
 for(let i=cells.length-1;i>0;i--){let j=int(0,i);[cells[i],cells[j]]=[cells[j],cells[i]]}
 const edges=[];for(const n of p.nodes)for(const parent of n.parents)edges.push([parent,n.id]);for(const parent of p.goalParents)edges.push([parent,p.nodes.length]);
 const axis=[{x:1,y:0},{x:-1,y:0},{x:0,y:1}][int(0,2)];
 function cost(){let sum=0;for(const [a,b]of edges){const dx=cells[b].x-cells[a].x,dy=cells[b].y-cells[a].y;sum+=Math.hypot(dx,dy)+Math.max(0,-dx*axis.x-dy*axis.y)*.65}return sum}
 // Packing is optimized from the generated edges, with a seeded starting arrangement.
 let best=cost();for(let i=0;i<350;i++){const a=int(0,cells.length-1),b=int(0,cells.length-1);[cells[a],cells[b]]=[cells[b],cells[a]];const next=cost();if(next<best||(i<80&&r()<.025)){best=next}else[cells[a],cells[b]]=[cells[b],cells[a]]}
 p.nodes.forEach((n,i)=>{n.x=cells[i].x+int(-8,8);n.y=cells[i].y+int(-6,6)});p.goal={x:cells[p.nodes.length].x,y:cells[p.nodes.length].y};
 const b=p.nodes[p.intervention];p.zone={x:b.x+(b.dir===1?-60:-5),y:b.y-10,w:65,h:70};p.initial={x:b.x+b.dir*3,y:b.y-5};
 p.name='Composed machine '+p.seed;p.hint='Move the mint bumper at '+String(b.id+1).padStart(2,'0')+'. Release wires unlock each mechanism; joins wait for every incoming wire.';return p;
}
function create(blueprint,notify=()=>{},options={}){
 const spec=JSON.parse(JSON.stringify(blueprint)),engine=Engine.create({positionIterations:8,velocityIterations:8});
 const events=[];const world=engine.world,nodes=[],balls=[],dominoes=[],pendulums=[],levers=[],rails=[],receivers=[],wires=[],awarded=new Set(),queue=[];
 let mode='ready',time=0,score=0,chain=0,hit=false,released=false,pending=null,goalArmed=false;
 const add=b=>(Composite.add(world,b),b);
 function award(key,x,y,value=100){if(awarded.has(key))return;awarded.add(key);chain++;score+=value*Math.min(chain,8);notify({type:'score',key,x,y,chain,score,value:value*Math.min(chain,8)})}
 function finish(won){if(mode!=='running')return;if(won)award('goal',spec.goal.x,spec.goal.y+42,500);mode=won?'won':'lost';notify({type:mode,score,chain,time})}
 for(const def of spec.nodes){
  const n={...def,target:def.receiver,receiver:null,armed:false,done:false,age:0,actors:[],moving:[],gates:[],contact:false,triggered:false,input:null,output:{x:def.x+def.dir*91,y:def.y+36},port:{x:def.x-def.dir*92,y:def.y-44}};
  const filter={category:1<<(n.id+1),mask:1<<(n.id+1)},xy=(u,v)=>({x:n.x+n.dir*u,y:n.y+v});
  const circle=(u,v,r,label,density=.006)=>{const b=add(Bodies.circle(...Object.values(xy(u,v)),r,{label:'n'+n.id+':'+label,density,friction:.002,frictionAir:.0003,restitution:.1,collisionFilter:filter}));Body.setStatic(b,true);balls.push(b);n.actors.push(b);return b};
  const bar=(u,v,w,h,angle=0,label='rail',dynamic=false)=>{const b=add(Bodies.rectangle(...Object.values(xy(u,v)),w,h,{angle:angle*n.dir,label:'n'+n.id+':'+label,isStatic:!dynamic,density:.003,friction:.5,frictionAir:.002,slop:.02,collisionFilter:filter}));if(dynamic){Body.setStatic(b,true);n.moving.push(b)}else rails.push(b);return b};
  const line=(u,v,a,b)=>bar((u+a)/2,(v+b)/2,Math.hypot(a-u,b-v),6,Math.atan2(b-v,a-u));
  const sensor=(u,v,r,label)=>{const b=add(Bodies.circle(...Object.values(xy(u,v)),r,{isStatic:true,isSensor:true,label:'n'+n.id+':'+label,collisionFilter:filter}));const s={...xy(u,v),r,node:n.id,body:b,active:false};receivers.push(s);n.receiver=s;return b};
  if(n.type==='domino'){
   n.input=circle(-75,-30,6,'input',.02);n.vx=3.2;const ds=[];
   for(let i=0;i<n.count;i++){const d=bar(-36+i*18,10,8,42,0,'domino'+i,true);dominoes.push(d);ds.push(d)}n.dominoes=ds;line(-56,36,64,36);n.test=()=>ds[ds.length-1].angle*n.dir>.35&&ds.every(d=>Math.abs(d.angle)>.3);
  }else if(n.type==='pendulum'){
   const anchor=xy(10,-45),bob=circle(10,-45+n.length,12,'bob',.0015);n.bob=bob;n.moving.push(bob);add(Constraint.create({pointA:anchor,bodyB:bob,length:n.length,stiffness:1}));pendulums.push({node:n.id,anchor,bob});n.input=circle(-55,-40,6,'input');n.vx=3;n.test=()=>(bob.position.x-anchor.x)*n.dir>8;
  }else if(n.type==='seesaw'){
   const lever=bar(0,25,125,6,0,'lever',true);add(Constraint.create({pointA:xy(0,25),bodyB:lever,length:0,stiffness:1}));levers.push({node:n.id,body:lever});n.input=circle(-42,-40,9,'input',.008);n.vx=0;n.lever=lever;n.test=()=>n.contact&&Math.abs(lever.angle)>.12;
  }else if(n.type==='ramp'){
   n.input=circle(-65,-30,6,'input');n.vx=1.6;line(-75,-10,70,-10+n.slope);sensor(60,-20+n.slope,12,'receiver');
  }else if(n.type==='spring'){
   const lever=bar(-30,30,80,6,0,'lever',true);add(Constraint.create({pointA:xy(-30,30),bodyB:lever,length:0,stiffness:1}));levers.push({node:n.id,body:lever});n.lever=lever;n.input=circle(-55,-40,8,'input',.008);n.vx=0;n.cargo=circle(-3,16,6,'cargo');sensor(65,-20,12,'receiver');
  }else if(n.type==='bridge'){
   n.input=circle(-82,-48,6,'input');n.vx=n.speed;sensor(n.target.x,n.target.y,12,'receiver');
  }
  line(-100,84,100,84);n.actors=n.actors.filter((b,i,a)=>a.indexOf(b)===i);nodes.push(n);
 }
 // One movable object belongs to a generated, randomly selected node.
 const tool=nodes[spec.intervention],bumper=add(Bodies.circle(spec.initial.x,spec.initial.y,18,{isStatic:true,label:'bumper',restitution:1,collisionFilter:{category:1<<(tool.id+1),mask:1<<(tool.id+1)}}));
 const goalFilter={category:1<<(spec.nodes.length+1),mask:1<<(spec.nodes.length+1)},gp=spec.goal;
 const goalBall=add(Bodies.circle(gp.x,gp.y-45,8,{label:'goalBall',density:.006,frictionAir:.0003,collisionFilter:goalFilter}));Body.setStatic(goalBall,true);balls.push(goalBall);
 const goalBar=(x,y,w,h)=>{const b=add(Bodies.rectangle(x,y,w,h,{isStatic:true,label:'goalRail',collisionFilter:goalFilter}));rails.push(b);return b};
 goalBar(gp.x-24,gp.y+25,6,80);goalBar(gp.x+24,gp.y+25,6,80);goalBar(gp.x,gp.y+63,54,6);const goalGate=goalBar(gp.x,gp.y-25,44,6);
 const goal=add(Bodies.rectangle(gp.x,gp.y+43,35,24,{isStatic:true,isSensor:true,label:'goal',collisionFilter:goalFilter}));
 for(const n of nodes)for(const parent of n.parents)wires.push({from:parent,to:n.id,a:nodes[parent].output,b:n.port,active:false});
 for(const parent of spec.goalParents)wires.push({from:parent,to:'goal',a:nodes[parent].output,b:{x:gp.x,y:gp.y-60},active:false});
 function releaseActor(b,vx=0,vy=0){Body.setStatic(b,false);Body.setVelocity(b,{x:vx,y:vy})}
 function arm(n){if(n.armed)return;n.armed=true;n.armedAt=time;events.push({type:'armed',node:n.id,time});for(const b of n.moving)Body.setStatic(b,false);releaseActor(n.input,n.vx*n.dir,0);notify({type:'release',x:n.port.x,y:n.port.y,node:n.id})}
 function complete(n){if(n.done||!n.armed)return;n.done=true;n.completedAt=time;events.push({type:'completed',node:n.id,time});award('node'+n.id,n.output.x,n.output.y,150);for(const w of wires)if(w.from===n.id)w.active=true;
  for(const other of nodes)if(!other.armed&&other.parents.length&&other.parents.every(id=>nodes[id].done))queue.push(()=>arm(other));
  if(!goalArmed&&spec.goalParents.every(id=>nodes[id].done)){goalArmed=true;released=true;Composite.remove(world,goalGate);releaseActor(goalBall);notify({type:'release',x:gp.x,y:gp.y-45})}
 }
 Events.on(engine,'collisionStart',ev=>{if(mode!=='running')return;for(const pair of ev.pairs){const a=pair.bodyA,b=pair.bodyB,ls=[a.label,b.label];
  if(ls.includes('bumper')&&ls.includes(tool.input.label)&&tool.armed&&!hit){hit=true;award('bumper',bumper.position.x,bumper.position.y);const dx=tool.input.position.x-bumper.position.x,dy=tool.input.position.y-bumper.position.y,len=Math.hypot(dx,dy)||1;pending={x:dx/len*5.4,y:dy/len*5.4};}
  for(const n of nodes){if(!n.armed||n.done)continue;if(n.lever&&ls.includes(n.lever.label)&&ls.includes(n.input.label))n.contact=true;
   if(n.receiver&&ls.includes(n.receiver.body.label)&&ls.includes((n.cargo||n.input).label)&&(n.type!=='bridge'||hit)){n.receiver.active=true;queue.push(()=>complete(n))}}
  if(ls.includes('goal')&&ls.includes('goalBall')&&goalArmed)finish(true);
 }});
 function step(dt=1000/60){if(mode!=='running')return;time+=dt;Engine.update(engine,dt);if(pending){Body.setVelocity(tool.input,pending);pending=null;}while(queue.length)queue.shift()();
  for(const n of nodes){if(!n.armed||n.done)continue;n.age+=dt;
   if(n.dominoes)for(let i=0;i<n.dominoes.length;i++)if(Math.abs(n.dominoes[i].angle)>.3)award('d'+n.id+':'+i,n.dominoes[i].position.x,n.dominoes[i].position.y,60);
   if(n.type==='spring'&&!n.triggered&&n.contact&&Math.abs(n.lever.angle)>.12){n.triggered=true;const f=n.flight;releaseActor(n.cargo,n.dir*68/f,(-36-.139*f*(f+1))/f)}
   if(n.test&&n.test())complete(n);
   if(n.type==='bridge'&&n.age>3500&&!n.done)finish(false);
  }
  if(time>45000)finish(false);
 }
 function move(x,y){if(mode!=='ready')return false;const z=spec.zone;Body.setPosition(bumper,{x:Math.max(z.x,Math.min(z.x+z.w,x)),y:Math.max(z.y,Math.min(z.y+z.h,y))});return true}
 function launch(){if(mode!=='ready')return;mode='running';arm(nodes[0]);notify({type:'launch'})}
 return {engine,spec,nodes,events,balls,dominoes,pendulums,levers,rails,receivers,wires,bumper,tool,ball:tool.input,second:goalBall,goal,goalX:gp.x,composed:true,advanced:true,maxChain:nodes.length+dominoes.length+2,step,move,launch,get mode(){return mode},get time(){return time},get chain(){return chain},get score(){return score},get hit(){return hit},get released(){return released}};
}
const api={TYPES,NAMES,normalize,rngFor,graphFor,place,signature,topology,fingerprint,validate,create};if(typeof module==='object')module.exports=api;else root.ButterflyComposer=api;
})(typeof window==='object'?window:globalThis);
