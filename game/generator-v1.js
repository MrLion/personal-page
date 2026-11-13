/* Seeded, modular generation. Only simulation-verified machines are returned. */
(function(root){
 const Machines=typeof module==='object'?require('./machines.js'):root.ButterflyMachines;
 function normalize(seed){return String(seed||'BUTTERFLY').toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,32)||'BUTTERFLY'}
 function randomFor(seed){let h=2166136261;for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
 function simulate(blueprint,solution){const g=Machines.create(0,()=>{},blueprint);g.move(solution.x,solution.y);g.launch();for(let i=0;i<1802&&g.mode==='running';i++)g.step();return {won:g.mode==='won',chain:g.chain,maxChain:g.maxChain,score:g.score,time:g.time,hit:g.hit,released:g.released}}
 function candidate(rng,difficulty){const pick=a=>a[Math.floor(rng()*a.length)],count=difficulty==='intricate'?3:2,firstY=pick([310,330,350,370]),firstCount=pick([3,4,5]);
 const modules=[{x:510,y:firstY,count:firstCount,lever:difficulty==='intricate'&&rng()>.55}];
 if(count===3){modules.push({x:pick([735,750,765]),y:pick([250,290,410,450]),count:pick([3,4,5])});modules.push({x:pick([970,985,1000]),y:pick([290,330,390,430]),count:pick([3,4])});}
 else modules.push({x:pick([825,860,895,930]),y:pick([260,300,400,450]),count:pick([3,4,5,6])});
 return {layout:'generated',name:'Endless Experiment',modules,start:{x:110,y:firstY-225},speed:6.4,bumper:{x:425,y:firstY+60},zone:{x:235,y:firstY-115,w:195,h:185},goalX:pick([1080,1110,1140]),mirror:rng()>.5,hint:count===3?'Three connected stages. Trace the linkages to find the leading domino.':'Two connected stages. Position one bumper to set the machine in motion.',boostY:-.6};
 }
 function* steps(seed,difficulty='flow'){
  seed=normalize(seed);difficulty=difficulty==='intricate'?'intricate':'flow';const rng=randomFor('v1|'+seed+'|'+difficulty);
  for(let attempt=0;attempt<24;attempt++){
   const blueprint=candidate(rng,difficulty),y=blueprint.modules[0].y;
   const choices=[[260,y-110],[265,y-105],[275,y-105],[280,y-95],[285,y-75],[305,y-65],[310,y-35],[325,y-15],[340,y+5],[355,y+20]];
   for(let i=0;i<choices.length;i++){
    const [x,cy]=choices[i],solution={x:blueprint.mirror?1200-x:x,y:cy};
    const result=simulate(blueprint,solution);yield {attempt:attempt+1,placement:i+1};
    if(result.won&&result.hit&&result.chain===result.maxChain){
     // A fresh instance must reproduce the win, and the untouched placement must miss.
     const initial={x:blueprint.mirror?1200-blueprint.bumper.x:blueprint.bumper.x,y:blueprint.bumper.y};
     if(simulate(blueprint,solution).won&&!simulate(blueprint,initial).won){
      return {version:1,seed,difficulty,blueprint,solution,verification:result};
     }
    }
   }
  }
  throw new Error('No verified machine found for this seed. Try another seed.');
 }
 function generate(seed,difficulty){const it=steps(seed,difficulty);let v;do{v=it.next()}while(!v.done);return v.value}
 function create(descriptor,notify){return Machines.create(0,notify,descriptor.blueprint)}
 const api={normalize,generate,steps,create,simulate};if(typeof module==='object')module.exports=api;else root.ButterflyGeneratorV1=api;
})(typeof window==='object'?window:globalThis);
