/* Three independent machine layouts; all transfers follow physical contacts. */
(function(root){
const M=typeof module==='object'?require('./vendor/matter.min.js'):root.Matter;
const {Engine,Bodies,Body,Composite,Constraint,Events}=M;
const specs=[
{name:'The Staircase',layout:'staircase',start:{x:110,y:105},speed:6.4,bumper:{x:425,y:390},zone:{x:235,y:215,w:195,h:185},hint:'Three descending shelves. Each falling row releases the next ball.',solution:{x:260,y:220}},
{name:'The Counterweight',layout:'counterweight',start:{x:110,y:225},speed:6.4,bumper:{x:420,y:485},zone:{x:225,y:300,w:200,h:195},hint:'Topple the lower row onto the seesaw to release the upper cascade.',solution:{x:265,y:310}},
{name:'The Return',layout:'return',start:{x:1090,y:125},speed:6.4,direction:-1,bumper:{x:775,y:240},zone:{x:770,y:235,w:195,h:185},hint:'Work right to left. Open the far gate, then bring the ball back home.',solution:{x:890,y:315}}
];
function create(index,notify=()=>{},blueprint=null){
 const spec=JSON.parse(JSON.stringify(blueprint||specs[index-3])),engine=Engine.create({positionIterations:8,velocityIterations:8});
 let mode='ready',time=0,score=0,chain=0,hit=false,released=false,pendingBoost=null;const scored=new Set(),dominoes=[],rows=[],gears=[],balls=[],links=[],labels=[];const add=b=>(Composite.add(engine.world,b),b);
 const rect=(x,y,w,h,o={})=>add(Bodies.rectangle(x,y,w,h,{isStatic:true,label:'rail',friction:.45,...o}));
 const rail=(a,b,c,d)=>rect((a+c)/2,(b+d)/2,Math.hypot(c-a,d-b),9,{angle:Math.atan2(d-b,c-a)});
 const heldBall=(x,y,label)=>{let b=add(Bodies.circle(x,y,12,{label,restitution:.2,friction:.002,frictionAir:.0004,density:.006}));Body.setStatic(b,true);balls.push(b);return b};
 const ball=heldBall(spec.start.x,spec.start.y,'launchBall');const bumper=add(Bodies.circle(spec.bumper.x,spec.bumper.y,37,{isStatic:true,label:'bumper',restitution:1.3}));
 function row(x,y,n,dir=1){const ds=[];for(let i=0;i<n;i++){let d=add(Bodies.rectangle(x+dir*i*31,y,12,72,{label:'domino'+dominoes.length,density:.003,friction:.65,restitution:.08,slop:.02}));dominoes.push(d);ds.push(d)}const end=x+dir*(n-1)*31;rect((x+end)/2,y+46,Math.abs(end-x)+54,14,{label:'platform'});const gear={x:end+dir*49,y:y+1,r:29,active:false,angle:0};gears.push(gear);const r={ds,gear,done:false,dir};rows.push(r);return r;}
 let second,gate,goal,lever=null,leverUsed=false;let finishRow,releaseUpper=null;let goalX=1150;
 if(spec.layout==='generated'){
  let previous=null;
  for(let i=0;i<spec.modules.length;i++){
   const m=spec.modules[i],r=row(m.x,m.y,m.count);
   labels.push([String(i+1).padStart(2,'0')+' / '+['THE SPARK','THE RELAY','THE AFTERSHOCK'][i],m.x-12,m.y-90]);
   if(previous){const transfer=heldBall(m.x-65,m.y-40,'transfer'+i);
    if(i===1&&spec.modules[0].lever){
     const end=previous.ds[previous.ds.length-1].position,lx=end.x+93,ly=end.y+60;
     lever=add(Bodies.rectangle(lx,ly,186,12,{label:'lever',density:.002,friction:.65,frictionAir:.01}));
     add(Constraint.create({pointA:{x:lx,y:ly},bodyB:lever,length:0,stiffness:1}));releaseUpper=transfer;
     links.push([lx,ly,m.x-65,m.y-40]);
    }else{previous.transfer=transfer;links.push([previous.gear.x,previous.gear.y,m.x-65,m.y-40]);}
   }
   previous=r;
  }
  finishRow=previous;goalX=spec.goalX;
  second=heldBall(960,130,'goalBall');rail(935,150,1150,210);gate=rect(995,140,10,62,{label:'gate'});
  rail(1190,205,1190,455);rail(1190,455,goalX+32,530);rail(goalX-78,470,goalX-32,530);
  links.push([finishRow.gear.x,finishRow.gear.y,995,140]);
 }else if(spec.layout==='staircase'){
  const a=row(510,330,4),b=row(760,420,4),c=row(980,510,4);finishRow=c;
  const bBall=heldBall(695,380,'transfer1'),cBall=heldBall(915,475,'transfer2');
  a.transfer=bBall;b.transfer=cBall;links.push([a.gear.x,a.gear.y,695,380],[b.gear.x,b.gear.y,915,475]);
  second=heldBall(1035,285,'goalBall');rail(1005,305,1150,345);gate=rect(1070,285,10,54,{label:'gate'});
  rail(1190,340,1190,450);rail(1190,450,1182,530);rail(1120,440,1118,530);goalX=1150;
  labels.push(['I / THE FIRST STEP',490,235],['II / THE HAND-OFF',735,325],['III / THE LAST STEP',956,415]);
 }else if(spec.layout==='counterweight'){
  const low=row(460,450,4),upper=row(710,230,7);finishRow=upper;
  lever=add(Bodies.rectangle(646,510,186,12,{label:'lever',density:.002,friction:.65,frictionAir:.01}));add(Constraint.create({pointA:{x:646,y:510},bodyB:lever,length:0,stiffness:1}));
  const cargo=heldBall(646,190,'transfer1');releaseUpper=cargo;low.lever=true;links.push([646,510,646,190]);
  second=heldBall(1010,335,'goalBall');rail(980,355,1140,390);gate=rect(1045,335,10,58,{label:'gate'});
  rail(1188,380,1188,450);rail(1188,450,1062,530);rail(940,430,998,530);goalX=1030;
  labels.push(['I / LOAD THE LEVER',440,355],['II / RELEASE THE COUNTERWEIGHT',650,100],['III / THE UPPER CASCADE',760,290]);
 }else{
  finishRow=row(690,350,9,-1);rect(370,396,130,14,{label:'platform'});
  second=heldBall(160,390,'goalBall');rail(125,410,540,470);gate=rect(210,415,10,65,{label:'gate'});
  rail(680,430,622,530);rail(460,480,558,530);goalX=590;
  links.push([finishRow.gear.x,finishRow.gear.y,210,415]);labels.push(['I / REVERSE THE CASCADE',460,245],['II / THE LONG WAY HOME',180,365]);
 }
 rect(goalX-32,555,9,55,{label:'cup'});rect(goalX+32,555,9,55,{label:'cup'});rect(goalX,582,72,9,{label:'cup'});goal=rect(goalX,563,49,27,{label:'goal',isSensor:true});
 if(spec.mirror){
  for(const b of Composite.allBodies(engine.world)){Body.setPosition(b,{x:1200-b.position.x,y:b.position.y});Body.setAngle(b,-b.angle);}
  for(const constraint of Composite.allConstraints(engine.world)){if(!constraint.bodyA)constraint.pointA.x=1200-constraint.pointA.x;}
  for(const r of rows){r.dir=-1;r.gear.x=1200-r.gear.x;}
  for(const link of links){link[0]=1200-link[0];link[2]=1200-link[2];}
  for(const label of labels)label[1]=1200-label[1];
  goalX=1200-goalX;spec.direction=-1;spec.boostY=-.6;
  spec.start.x=1200-spec.start.x;spec.bumper.x=1200-spec.bumper.x;spec.zone.x=1200-spec.zone.x-spec.zone.w;
  if(spec.solution)spec.solution.x=1200-spec.solution.x;
 }
 function award(key,x,y,value=100){if(scored.has(key))return;scored.add(key);chain++;score+=value*Math.min(chain,8);notify({type:'score',key,x,y,score,chain,value:value*Math.min(chain,8)})}
 function activate(b,vx=4){Body.setStatic(b,false);Body.setVelocity(b,{x:vx*(spec.direction??1),y:0});notify({type:'release',x:b.position.x,y:b.position.y})}
 function release(){if(released)return;released=true;Composite.remove(engine.world,gate);activate(second,1.8)}
 function finish(won){if(mode!=='running')return;if(won)award('goal',goalX,550,500);mode=won?'won':'lost';notify({type:mode,score,chain,time})}
 Events.on(engine,'collisionStart',e=>{if(mode!=='running')return;for(const p of e.pairs){const ls=[p.bodyA.label,p.bodyB.label];if(ls.includes('launchBall')&&ls.includes('bumper')&&!hit){hit=true;award('bumper',ball.position.x,ball.position.y);const dx=ball.position.x-bumper.position.x,dy=ball.position.y-bumper.position.y,dir=spec.direction??1;pendingBoost={x:dir*Math.max(-10,Math.min(11,7.9+dir*dx*.1)),y:(spec.boostY??(spec.direction===-1?-1:-.6))+(dy+47)*.12};notify({type:'bump',x:ball.position.x,y:ball.position.y})}if(ls.includes('goalBall')&&ls.includes('goal')&&released)finish(true)}});
 function step(dt=1000/60){if(mode!=='running')return;time+=dt;Engine.update(engine,dt);if(pendingBoost){Body.setVelocity(ball,pendingBoost);pendingBoost=null;}for(const d of dominoes)if(Math.abs(d.angle)>.3)award(d.label,d.position.x,d.position.y);
  for(const r of rows){const last=r.ds[r.ds.length-1];if(!r.done&&last.angle*r.dir>.35){r.done=true;r.gear.active=true;award('gear'+rows.indexOf(r),r.gear.x,r.gear.y,150);if(r.transfer)activate(r.transfer,4);if(r===finishRow)release();}if(r.gear.active)r.gear.angle+=.07;}
  if(lever&&!leverUsed&&rows[0].done&&Math.abs(lever.angle)>.06){leverUsed=true;award('lever',lever.position.x,lever.position.y,150);activate(releaseUpper,4.5)}
  if(time>30000||(time>2500&&chain<=1&&ball.position.y>760))finish(false);
 }
 function move(x,y){if(mode!=='ready')return false;const z=spec.zone;Body.setPosition(bumper,{x:Math.max(z.x,Math.min(z.x+z.w,x)),y:Math.max(z.y,Math.min(z.y+z.h,y))});return true}
 function launch(){if(mode!=='ready')return;mode='running';Body.setStatic(ball,false);Body.setVelocity(ball,{x:spec.speed*(spec.direction??1),y:-1});notify({type:'launch'})}
 return {engine,spec,ball,second,bumper,dominoes,gears,balls,links,labels,lever,goal,gate,goalX,advanced:true,maxChain:dominoes.length+rows.length+2+(lever?1:0),step,move,launch,get mode(){return mode},get time(){return time},get score(){return score},get chain(){return chain},get released(){return released},get hit(){return hit}};
}
const api={create,specs};if(typeof module==='object')module.exports=api;else root.ButterflyMachines=api;
})(typeof window==='object'?window:globalThis);
