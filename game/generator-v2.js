/* v2: Different causal graphs, not a single shelf chain with coordinate jitter. */
(function(root){
const legacy=typeof module==='object'?require('./generator-v1.js'):root.ButterflyGeneratorV1;
const Networks=typeof module==='object'?require('./networks.js'):root.ButterflyNetworks;
const families=['fork','pendulum','pinball','switchback','spring'];
const names={fork:'Fork & Join',pendulum:'Pendulum Relay',pinball:'Pinball Circuit',switchback:'The Switchback',spring:'Spring Flight'};
function normalize(seed){return legacy.normalize(seed)}
function rngFor(seed){let h=2166136261;for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function familyFor(seed){return families[Math.floor(rngFor('v2-family|'+normalize(seed))()*families.length)]}
function candidate(seed,difficulty,rng){const pick=a=>a[Math.floor(rng()*a.length)],inputY=pick([310,330,350]),hard=difficulty==='intricate',family=familyFor(seed);
 const receiver={x:pick([940,970,1000]),y:pick([250,270,290])},frames=pick([36,40,44]);
 const spec={layout:'network',family,name:names[family],inputY,start:{x:110,y:inputY-225},speed:6.4,bumper:{x:425,y:inputY-110},zone:{x:235,y:inputY-115,w:195,h:185},mirror:rng()>.5,count:pick(hard?[4,5,6]:[3,4]),goalX:pick([1050,1080,1110]),branchY:hard?[220,330,440]:[pick([220,240]),pick([420,440])],pivots:hard?[{x:535},{x:780},{x:1020}]:[{x:pick([525,535,545])},{x:pick([820,850,880])}],pendulumYs:hard?[inputY,pick([290,330]),pick([290,330,370])]:[inputY,pick([290,330,370])],middleCount:pick(hard?[5,6]:[3,4]),lastCount:pick([3,4,5]),lastX:pick([540,580,620]),receiver,springVelocity:{x:(receiver.x-680)/frames,y:(receiver.y-400-.139*frames*(frames+1))/frames},flightFrames:pick([24,26,28])};
 spec.points=hard?[{x:790,y:255},{x:pick([1020,1060]),y:pick([155,180])},{x:pick([760,820]),y:pick([370,410])},{x:pick([1010,1060]),y:pick([320,350])}]:[{x:790,y:255},{x:pick([970,1020]),y:pick([150,180,210])},{x:pick([1010,1060]),y:pick([340,380])}];
 if(family==='spring')spec.goalX=receiver.x;
 spec.hint={fork:`Split the reaction. All ${spec.branchY.length} branch switches must connect to open the gate.`,pendulum:`Swing ${spec.pivots.length} hanging weights to pass the reaction into the return chute.`,pinball:'Strike the start switch. The courier must touch every powered pad in order.',switchback:'Follow the S-shaped route: right, left, then right across the lower deck.',spring:'Press the spring paddle, launch across the air gap, then catch and drop into the goal.'}[family];
 return spec;
}
function simulate(blueprint,solution){const g=Networks.create(blueprint);g.move(solution.x,solution.y);g.launch();for(let i=0;i<1802&&g.mode==='running';i++)g.step();return {won:g.mode==='won',chain:g.chain,maxChain:g.maxChain,score:g.score,time:g.time,hit:g.hit,released:g.released}}
function* steps(seed,difficulty='flow',version=2){if(Number(version)===1){return yield* legacy.steps(seed,difficulty)}seed=normalize(seed);difficulty=difficulty==='intricate'?'intricate':'flow';const rng=rngFor('v2|'+seed+'|'+difficulty);
 for(let attempt=0;attempt<24;attempt++){
  const blueprint=candidate(seed,difficulty,rng),y=blueprint.inputY;
  const choices=[[265,y-115],[265,y-105],[275,y-115],[275,y-105],[285,y-95],[295,y-95],[255,y-115],[260,y-110],[305,y-65],[310,y-35],[325,y-15],[340,y+5],[355,y+20]];
  for(let i=0;i<choices.length;i++){
   const [x,cy]=choices[i],solution={x:blueprint.mirror?1200-x:x,y:cy},result=simulate(blueprint,solution);yield {attempt:attempt+1,placement:i+1,family:blueprint.name};
   if(result.won&&result.hit&&result.chain===result.maxChain){const initial={x:blueprint.mirror?1200-blueprint.bumper.x:blueprint.bumper.x,y:blueprint.bumper.y};if(simulate(blueprint,solution).won&&!simulate(blueprint,initial).won)return {version:2,seed,difficulty,blueprint,solution,verification:result};}
  }
 }
 throw new Error('This machine family could not be verified. Try another seed.');
}
function generate(seed,difficulty,version=2){const it=steps(seed,difficulty,version);let next;do{next=it.next()}while(!next.done);return next.value}
function create(descriptor,notify){return descriptor.version===1?legacy.create(descriptor,notify):Networks.create(descriptor.blueprint,notify)}
const api={normalize,steps,generate,create,simulate,familyFor,families,names};if(typeof module==='object')module.exports=api;else root.ButterflyGeneratorV2=api;
})(typeof window==='object'?window:globalThis);
