/* Physics model shared by the browser and deterministic Node tests. */
(function(root){
const M=typeof module==='object'?require('./vendor/matter.min.js'):root.Matter;
const {Engine,Bodies,Body,Composite,Constraint,Events}=M;
const studies=[{name:'The first domino',start:{x:110,y:155},bumper:{x:355,y:390},zone:{x:235,y:265,w:195,h:180},solution:{x:310,y:345},speed:6.4},{name:'A delicate balance',start:{x:110,y:125},bumper:{x:355,y:370},zone:{x:235,y:235,w:195,h:180},solution:{x:325,y:285},speed:6.4},{name:'Beautiful uncertainty',start:{x:110,y:185},bumper:{x:355,y:415},zone:{x:235,y:295,w:195,h:180},solution:{x:325,y:350},speed:6.4},
...(typeof module==='object'?require('./machines.js'):root.ButterflyMachines).specs];
function create(index=0,notify=()=>{}){
 if(index>=3)return (typeof module==='object'?require('./machines.js'):root.ButterflyMachines).create(index,notify);
 const spec=studies[index],engine=Engine.create({enableSleeping:false});engine.gravity.y=spec.gravity??1;engine.positionIterations=8;engine.velocityIterations=8;
 let mode='ready',time=0,score=0,chain=0,released=false,hit=false,gearAngle=0;const scored=new Set(),dominoes=[];
 const world=engine.world;const add=b=>{Composite.add(world,b);return b};
 const rect=(x,y,w,h,options={})=>add(Bodies.rectangle(x,y,w,h,{isStatic:true,friction:.45,...options}));
 const rail=(x1,y1,x2,y2,thickness=10)=>rect((x1+x2)/2,(y1+y2)/2,Math.hypot(x2-x1,y2-y1),thickness,{angle:Math.atan2(y2-y1,x2-x1),label:'rail'});
 const platform=rect(687,426,414,14,{label:'platform'});
 rail(70,199,180,199,8); // The launch pedestal.
 for(let i=0;i<11;i++){dominoes.push(add(Bodies.rectangle(510+i*31,380,12,72,{label:'domino'+i,friction:.65,frictionStatic:1,restitution:.08,density:.003,slop:.02})));}
 const bumper=add(Bodies.circle(spec.bumper.x,spec.bumper.y,37,{isStatic:true,label:'bumper',restitution:1.3}));
 const ball=add(Bodies.circle(spec.start.x,spec.start.y,12,{label:'launchBall',restitution:.45,friction:.01,frictionAir:.0004,density:.006}));
 // A gear-operated gate holds the second ball at the top of the gravity chute.
 rail(914,247,1140,308,10);const second=add(Bodies.circle(941,239,13,{label:'goalBall',restitution:.25,friction:.004,frictionAir:.0005,density:.008}));
 Body.setStatic(ball,true);Body.setStatic(second,true);
 const gate=rect(973,231,12,68,{label:'gate'});
 rail(1190,300,1190,451,9);rail(1190,448,1120,532,9);rail(985,448,1056,532,9);
 rect(1056,555,9,55,{label:'cup'});rect(1120,555,9,55,{label:'cup'});rect(1088,582,72,9,{label:'cup'});
 const goal=rect(1088,564,49,25,{isSensor:true,label:'goal'});
 const gear=add(Bodies.polygon(872,376,12,34,{label:'gear',friction:.4,density:.004}));
 add(Constraint.create({pointA:{x:872,y:376},bodyB:gear,length:0,stiffness:1}));
 function award(key,x,y,value=100){if(scored.has(key))return;scored.add(key);chain++;score+=value*Math.min(chain,8);notify({type:'score',key,x,y,score,chain,value:value*Math.min(chain,8)});}
 function release(){if(released)return;released=true;award('gear',872,376,150);Composite.remove(world,gate);Body.setStatic(second,false);Body.setVelocity(second,{x:1.8,y:0});notify({type:'release',x:973,y:231});}
 function finish(won){if(mode!=='running')return;mode=won?'won':'lost';if(won)award('goal',1088,550,500);notify({type:mode,score,chain,time});}
 Events.on(engine,'collisionStart',ev=>{if(mode!=='running')return;for(const p of ev.pairs){const labels=[p.bodyA.label,p.bodyB.label];if(labels.includes('launchBall')&&labels.includes('bumper')&&!hit){hit=true;award('bumper',ball.position.x,ball.position.y,100); // Active pinball bumper: a single contact applies an outward impulse.
 const dx=ball.position.x-bumper.position.x,dy=ball.position.y-bumper.position.y;
 Body.setVelocity(ball,{x:Math.max(-10,Math.min(11,7.9+dx*.10)),y:-.6+(dy+47)*.12});
 notify({type:'bump',x:ball.position.x,y:ball.position.y});}
 if(labels.includes('goal')&&labels.includes('goalBall'))finish(true);
 if(labels.includes('gear')&&labels.some(l=>l==='domino10'))release();
 }});
 function step(dt=1000/60){if(mode!=='running')return;time+=dt;Engine.update(engine,dt);dominoes.forEach((d,i)=>{if(Math.abs(d.angle)>.3)award(d.label,d.position.x,d.position.y);});if(released){Body.setAngularVelocity(gear,.08);gearAngle=gear.angle;}if(time>15000||(ball.position.y>760&&!released))finish(false);if(second.position.y>760)finish(false);}
 function move(x,y){if(mode!=='ready')return false;const z=spec.zone;Body.setPosition(bumper,{x:Math.max(z.x,Math.min(z.x+z.w,x)),y:Math.max(z.y,Math.min(z.y+z.h,y))});return true;}
 function launch(){if(mode!=='ready')return;mode='running';Body.setStatic(ball,false);Body.setVelocity(ball,{x:spec.speed,y:-1});notify({type:'launch'});}
 return {engine,spec,ball,second,bumper,dominoes,gear,goal,gate,step,move,launch,get mode(){return mode},get time(){return time},get score(){return score},get chain(){return chain},get released(){return released},get hit(){return hit}};
}
 const api={create,studies};if(typeof module==='object')module.exports=api;else root.ButterflyPhysics=api;
})(typeof window==='object'?window:globalThis);
