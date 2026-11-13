/* v3 generates a DAG of individual mechanisms; layout and physics are separate passes. */
(function(root){
const previous=typeof module==='object'?require('./generator-v2.js'):root.ButterflyGeneratorV2;
const C=typeof module==='object'?require('./composer.js'):root.ButterflyComposer;
function run(g,solution,limit=2702){g.move(solution.x,solution.y);g.launch();for(let i=0;i<limit&&g.mode==='running';i++)g.step();return {won:g.mode==='won',chain:g.chain,maxChain:g.maxChain,score:g.score,time:g.time,hit:g.hit,released:g.released,events:g.events}}
function simulate(blueprint,solution){return run(C.create(blueprint),solution)}
function calibration(plan){const tool=plan.nodes[plan.intervention];return {nodes:[{...tool,id:0,parents:[],x:300,y:200,dir:1}],intervention:0,goalParents:[0],goal:{x:800,y:200},zone:{x:240,y:190,w:65,h:70},initial:{x:303,y:195}}}
function* steps(seed,difficulty='flow',version=3){
 if(Number(version)<3)return yield* previous.steps(seed,difficulty,version);
 seed=C.normalize(seed);difficulty=difficulty==='intricate'?'intricate':'flow';const plan=C.graphFor(seed,difficulty);C.validate(plan);
 const unit=calibration(plan),r=C.rngFor('solve-v3|'+seed+'|'+difficulty),positions=[];
 for(let x=-58;x<=3;x+=4)for(let y=-6;y<=58;y+=4)positions.push({x,y});
 for(let i=positions.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[positions[i],positions[j]]=[positions[j],positions[i]]}
 const solutions=[];
 for(let i=0;i<positions.length&&solutions.length<4;i++){
  const p=positions[i],solution={x:300+p.x,y:200+p.y},v=run(C.create(unit),solution,280);yield {attempt:1,placement:i+1,family:'Calibrating intervention'};
  if(!v.won||!v.hit)continue;
  let tolerance=0;for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]])if(run(C.create(unit),{x:solution.x+dx,y:solution.y+dy},280).won)tolerance++;
  if(tolerance>=(difficulty==='flow'?3:2))solutions.push(p);
 }
 if(!solutions.length)throw new Error('The generated intervention could not be calibrated. Try another seed.');
 for(let attempt=0;attempt<4;attempt++){
  const blueprint=C.place(plan,attempt),tool=blueprint.nodes[blueprint.intervention];
  for(let i=0;i<solutions.length;i++){
   const p=solutions[i],solution={x:tool.x+tool.dir*p.x,y:tool.y+p.y},result=simulate(blueprint,solution);yield {attempt:attempt+2,placement:i+1,family:'Validating '+plan.nodes.length+' connected mechanisms'};
   if(!result.won||!result.hit||result.chain!==result.maxChain)continue;
   const repeat=simulate(blueprint,solution),untouched=simulate(blueprint,blueprint.initial);
   if(repeat.won&&repeat.chain===result.chain&&!untouched.won)return {version:3,seed,difficulty,blueprint,solution,verification:result};
  }
 }
 throw new Error('This composition did not pass its full physics check. Try another seed.');
}
function generate(seed,difficulty,version=3){const it=steps(seed,difficulty,version);let next;do{next=it.next()}while(!next.done);return next.value}
function create(d,notify){return d.version<3?previous.create(d,notify):C.create(d.blueprint,notify)}
function structureFor(seed,difficulty='flow'){return C.graphFor(seed,difficulty).structure}
const api={normalize:C.normalize,steps,generate,create,simulate,structureFor,graphFor:C.graphFor,fingerprint:C.fingerprint,validate:C.validate};if(typeof module==='object')module.exports=api;else root.ButterflyGenerator=api;
})(typeof window==='object'?window:globalThis);
