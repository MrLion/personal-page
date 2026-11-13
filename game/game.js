'use strict';
const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d');
const C={mint:'#e8907a',cyan:'#e8dfd2',gold:'#e8dfd2',dim:'#8a8478',bg:'#1a1a18'};
let level=0,game,particles=[],popups=[],trail=[],last=0,acc=0,dragging=false,sound=false,audio,runId=0,scale=1,ox=0,oy=0,width=0,height=0;
const mobileCamera=new ButterflyMobileCamera();
let mobileMode=false,mobileView='edit',mobileFollowNode=0;
const touchPoints=new Map();let gesture=null,dragOffset={x:0,y:0};
function isMobileCamera(){return document.documentElement.classList.contains('portfolio-mode')&&(canvas.clientWidth<=700||(canvas.clientWidth<=950&&canvas.clientHeight<500));}
function mobileControls(){
 canvas.dataset.camera=mobileMode?mobileView:'desktop';
 if(!mobileMode)return;
 $('focusTool').textContent=mobileView==='overview'?(game.mode==='running'?'Follow reaction ↗':'Back to bumper ↗'):'Overview ↙';
 const status=$('mobileCameraStatus');if(status)status.textContent=mobileView==='follow'?'Following the reaction':mobileView==='overview'?'Whole machine':game.mode==='ready'?'Drag bumper · Pan background · Pinch to zoom':'Pan background · Pinch to zoom';
 const resume=$('resumeCamera');if(resume)resume.hidden=game.mode!=='running'||mobileView==='follow';
}
function focusMobileTool(){mobileView='edit';mobileCamera.focus(game.tool.x,game.tool.y+20,Math.max(360,240*width/Math.max(1,height)),true);mobileControls();}
function updateMobileCamera(dt){
 if(!mobileMode||!game?.composed)return;
 if(mobileView==='follow'&&game.mode==='running'){
  const n=game.nodes[mobileFollowNode],p=n?{x:n.x,y:n.y+20}:game.spec.goal;
  mobileCamera.focus(p.x,p.y,Math.max(400,260*width/Math.max(1,height)));
 }
 mobileCamera.tick(dt,matchMedia('(prefers-reduced-motion: reduce)').matches);applyCamera();
}
let guidanceDismissedAt=0,guidanceShown=false;
try{if(localStorage.getItem('butterfly-guidance-seen-v1')==='yes')guidanceDismissedAt=-Infinity;}catch{}
function dismissGuidance(){if(!guidanceDismissedAt)guidanceDismissedAt=performance.now();}
let best=0;try{best=+(localStorage.getItem('butterfly-best')||0)}catch{}$('best').textContent=String(best).padStart(4,'0');
function tone(freq,duration=.07){if(!sound)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();let o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(freq*.65,audio.currentTime+duration);g.gain.setValueAtTime(.045,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch{}}
function burst(x,y,color,n=20){if(matchMedia('(prefers-reduced-motion: reduce)').matches)n=5;for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=1+Math.random()*4;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,color});}}
function event(e){if(e.type==='score'){if(game.composed&&e.key.startsWith('node')){const cell=document.querySelector('[data-node-state="'+e.key.slice(4)+'"]');if(cell){cell.textContent='CONNECTED';cell.className='done';}}updateStats();burst(e.x,e.y,e.key==='goal'?C.mint:C.gold,e.key==='goal'?80:12);popups.push({x:e.x,y:e.y-20,text:'+'+e.value,life:1});tone(240+e.chain*55)}if(e.type==='launch'){if($('highlightZone'))$('highlightZone').hidden=true;if(mobileMode){mobileView=matchMedia('(prefers-reduced-motion: reduce)').matches?'overview':'follow';mobileFollowNode=0;if(mobileView==='overview')mobileCamera.overview();mobileControls();}dismissGuidance();if(game.composed)trail=[];if(game.composed&&focused&&!mobileMode){focused=false;resize();$('focusTool').textContent='Focus tool ↗';}setState('REACTION IN MOTION');$('launch').disabled=true;$('onboarding').hidden=true;$('hint').textContent='The system takes it from here.';$('subhint').textContent='Watch the chain · Reset to try a new position';$('step1').classList.add('active');}if(e.type==='release'){if(mobileMode&&mobileView==='follow')mobileFollowNode=Number.isInteger(e.node)?e.node:-1;if(game.composed&&Number.isInteger(e.node)){const cell=document.querySelector('[data-node-state="'+e.node+'"]');if(cell)cell.textContent='MOVING';}burst(e.x,e.y,C.cyan);$('step2').classList.add('active');setState(game.released?'THE GATE IS OPEN':'THE NEXT STAGE IS MOVING');}if(e.type==='won'||e.type==='lost'){if(mobileMode){mobileView='overview';mobileCamera.overview();mobileControls();}window.dispatchEvent(new CustomEvent('butterfly:result',{detail:{won:e.type==='won',score:e.score,chain:e.chain}}));if(e.type==='lost'&&game.composed)for(const n of game.nodes)if(n.armed&&!n.done){const cell=document.querySelector('[data-node-state="'+n.id+'"]');if(cell)cell.textContent='STOPPED';}updateStats();const won=e.type==='won';if(won){best=Math.max(best,e.score);try{localStorage.setItem('butterfly-best',best)}catch{}$('best').textContent=String(best).padStart(4,'0');}setState(won?'A BEAUTIFUL CHAIN REACTION':'A SMALL CHANGE COULD CHANGE EVERYTHING');$('hint').textContent=won?'Chaos, beautifully orchestrated.':'Every miss is another experiment.';$('resultTag').textContent=won?'EXPERIMENT COMPLETE':'HYPOTHESIS: TRY AGAIN';$('resultTitle').textContent=won?'Look what you started.':game.hit?'Almost a chain reaction.':'The smallest things matter.';$('resultText').textContent=won?`${e.chain} connections · ${e.score.toLocaleString()} points. ${endless?'Another machine is waiting.':level<ButterflyPhysics.studies.length-1?'Ready for the next machine?':'Six studies. Endless possibilities.'}`:game.hit?(game.composed?'Adjust the bumper at the highlighted part. Focus tool gives a closer view of the gap and catcher.':game.network?game.spec.hint:game.advanced?'Aim for the leading domino. The last domino in each row operates the next mechanism.':'The ball needs to strike the dominoes lower. Adjust the bumper a little and try again.'):(game.composed?'The mint bumper must redirect its ball into the matching catcher. Use Focus tool to position it.':game.network?'Follow the dotted fall path. '+game.spec.hint:game.advanced?'Follow the dotted fall path. Catch the ball on the side facing the leading domino.':'Move the bumper under the dotted fall path, a little to the left. Catch the ball on its upper-right edge.');$('next').textContent=won?(endless?'New machine ↗':level<ButterflyPhysics.studies.length-1?'Next experiment ↗':'Play again ↻'):'Adjust & retry ↻';const portfolioWin=won&&document.documentElement.classList.contains('portfolio-mode');$('result').hidden=portfolioWin;if(portfolioWin){document.documentElement.classList.add('portfolio-complete');$('reset').disabled=true;const help=$('portfolioHint');if(help)help.disabled=true;}tone(won?880:180,.3);}}
let endless=false,descriptor=null,generating=false,generationId=0,generationWorker=null,recentStructures=[],recentTopologies=[],focused=false,blueprintURL=null;
const sharedParams=new URLSearchParams(location.hash.slice(1));
function notice(message){$('generatorNotice').textContent=message}
function busy(value){generating=value;document.querySelector('.machine').classList.toggle('generating',value);for(const id of ['loadSeed','shareSeed','newMachine','difficulty','seedValue','reset'])$(id).disabled=value;$('launch').disabled=value||game.mode!=='ready';}
function modeUI(){
 $('modeStudies').setAttribute('aria-pressed',!endless);$('modeEndless').setAttribute('aria-pressed',endless);$('generatorPanel').hidden=!endless;$('familyLegend').hidden=descriptor?.version!==2;$('compositionLegend').hidden=!endless||descriptor?.version!==3;$('compositionTrace').hidden=!endless||descriptor?.version!==3;document.querySelector('.level-picker').hidden=endless;
 $('collectionLabel').textContent=endless?'PHYSICS PUZZLE / ENDLESS EXPERIMENTS':'PHYSICS PUZZLE / 06 STUDIES';$('modeCaption').textContent=endless?(descriptor?.version===3?'COMPOSED MACHINE / '+descriptor.blueprint.structure:descriptor?.version===2?descriptor.blueprint.name.toUpperCase()+' / LEGACY V2':descriptor?'LEGACY SEED / ORIGINAL SHELF GENERATOR':'NEW MECHANISMS. NEW CONNECTIONS.'):'SIX MACHINES. SIX WAYS TO START SOMETHING.';
}
function seedHash(seed,difficulty,version=descriptor?.version||3){return '#'+new URLSearchParams({seed,difficulty,v:String(version)}).toString()}
function randomSeed(){for(let i=0;i<1000;i++){const numbers=new Uint32Array(2);crypto.getRandomValues(numbers);const seed='BE-'+Array.from(numbers,n=>n.toString(36).toUpperCase()).join('-');const plan=ButterflyGenerator.graphFor(seed,$('difficulty').value);if(!recentStructures.includes(plan.structure)&&!recentTopologies.includes(plan.topology))return seed;}return 'BE-'+Date.now().toString(36).toUpperCase()}

async function generateMachine(seed=$('seedValue').value,version=3){
 const id=++generationId,difficulty=$('difficulty').value;generationWorker?.terminate();generationWorker=null;busy(true);$('onboarding').hidden=true;$('result').hidden=true;setState('BUILDING A NEW CHAIN REACTION');notice('Assembling connections and checking a full-chain solution…');
 const complete=result=>{
  if(id!==generationId)return;generationWorker?.terminate();generationWorker=null;
  if(result.error){busy(false);if(descriptor){$('seedValue').value=descriptor.seed;$('difficulty').value=descriptor.difficulty;reset();notice(result.error+' Previous machine '+descriptor.seed+' is still loaded.');}else{notice(result.error+' Try another seed.');$('launch').disabled=true;}return;}
  descriptor=result.descriptor;if(descriptor.version===3){recentStructures.push(descriptor.blueprint.structure);recentStructures=recentStructures.slice(-8);recentTopologies.push(descriptor.blueprint.topology);recentTopologies=recentTopologies.slice(-4);}$('seedValue').value=descriptor.seed;busy(false);reset();notice(`Verified full chain · ${descriptor.verification.maxChain} connections · ${descriptor.version===3?'Graph '+descriptor.blueprint.structure:descriptor.version===2?descriptor.blueprint.name:'Legacy v1'} · Seed ${descriptor.seed}`);
  try{history.replaceState(null,'',seedHash(descriptor.seed,descriptor.difficulty))}catch{}
 };
 try{
  if(location.protocol==='file:'||typeof Worker==='undefined')throw new Error('Use cooperative generation');
  generationWorker=new Worker('generator-worker.js?v=3');generationWorker.onmessage=({data})=>{if(data.id!==generationId)return;if(data.progress)notice(`Checking ${data.progress.family||'assembly'} ${data.progress.attempt}… Verifying the complete route.`);else complete(data)};
  generationWorker.onerror=e=>{console.error('Generator worker failed',e.message,e.filename,e.lineno);complete({error:'Generation could not finish.'})};generationWorker.postMessage({id,seed,difficulty,version});
 }catch{
  // Opening the downloaded HTML directly still works, without worker permissions.
  const iterator=ButterflyGenerator.steps(seed,difficulty,version);
  try{let next;do{await new Promise(resolve=>setTimeout(resolve,0));if(id!==generationId)return;next=iterator.next()}while(!next.done);complete({descriptor:next.value})}catch(e){complete({error:e.message})}
 }
}
$('modeEndless').onclick=()=>{if(endless)return;endless=true;modeUI();if(descriptor){reset();try{history.replaceState(null,'',seedHash(descriptor.seed,descriptor.difficulty))}catch{}}else generateMachine()};
$('modeStudies').onclick=()=>{if(!endless)return;generationId++;generationWorker?.terminate();generationWorker=null;endless=false;busy(false);modeUI();reset();try{history.replaceState(null,'',location.pathname+location.search)}catch{}};
$('newMachine').onclick=()=>generateMachine(randomSeed());$('loadSeed').onclick=()=>generateMachine();
$('difficulty').onchange=()=>{if(!generating)generateMachine($('seedValue').value,descriptor?.version||3)};
$('seedValue').addEventListener('keydown',e=>{if(e.key==='Enter'&&!generating){e.preventDefault();generateMachine()}});
$('shareSeed').onclick=async()=>{if(!descriptor)return;const url=new URL(location.href);url.hash=seedHash(descriptor.seed,descriptor.difficulty);try{await navigator.clipboard.writeText(url.href);notice('Link copied. It opens this exact machine and complexity.')}catch{notice('Copy the address from your browser, or share seed '+descriptor.seed+' with '+descriptor.difficulty+' complexity.')}};

function buildCompositionTrace(){
 $('traceRows').replaceChildren();$('compositionLegend').replaceChildren();
 if(!game.composed)return;
 const nodes=game.spec.nodes,children=id=>nodes.filter(n=>n.parents.includes(id)).map(n=>n.id),splits=nodes.filter(n=>children(n.id).length>1).length,joins=nodes.filter(n=>n.parents.length>1).length+(game.spec.goalParents.length>1?1:0);
 $('compositionSummary').textContent=`Trace this machine · ${nodes.length} parts · ${splits} ${splits===1?'split':'splits'} · ${joins} ${joins===1?'join':'joins'}`;
 $('traceDescription').textContent='Wiring '+game.spec.topology+' · Mechanism graph '+game.spec.structure+'. Wires release the next mounted mechanism. A join waits for every incoming wire.';
 for(const type of ['bridge',...ButterflyComposer.TYPES]){const count=nodes.filter(n=>n.type===type).length;if(count){const span=document.createElement('span');span.textContent=count+' × '+ButterflyComposer.NAMES[type];$('compositionLegend').append(span)}}
 for(const n of nodes){const tr=document.createElement('tr'),next=children(n.id).map(id=>String(id+1).padStart(2,'0'));if(game.spec.goalParents.includes(n.id))next.push('Goal');const values=[String(n.id+1).padStart(2,'0'),ButterflyComposer.NAMES[n.type],n.parents.length?n.parents.map(id=>String(id+1).padStart(2,'0')).join(' + '):'Launch',next.join(', '),'WAITING'];for(let i=0;i<values.length;i++){const td=document.createElement('td');td.textContent=values[i];if(i===4)td.dataset.nodeState=n.id;tr.append(td)}$('traceRows').append(tr)}
 if(blueprintURL)URL.revokeObjectURL(blueprintURL);blueprintURL=URL.createObjectURL(new Blob([JSON.stringify({version:3,seed:descriptor.seed,difficulty:descriptor.difficulty,blueprint:game.spec},null,2)],{type:'application/json'}));$('blueprintDownload').href=blueprintURL;$('blueprintDownload').download='butterfly-'+descriptor.seed+'.json';
}
$('focusTool').onclick=()=>{if(!game.composed)return;if(mobileMode){if(mobileView==='overview'){if(game.mode==='running'){mobileView='follow';mobileControls();}else focusMobileTool();}else{mobileView='overview';mobileCamera.overview(true);mobileControls();}applyCamera();return;}focused=!focused;$('focusTool').textContent=focused?'Whole machine ↙':'Focus tool ↗';resize()};

function setState(text){$('state').textContent=text}
function updateStats(){$('chainTotal').textContent='/ '+(game.maxChain||14);$('chain').textContent=String(game.chain).padStart(2,'0');$('score').textContent=String(game.score).padStart(4,'0')}
function reset(keepPlacement=false){if($('highlightZone'))$('highlightZone').hidden=false;const previousPlacement=keepPlacement&&game?.composed?{...game.bumper.position}:null,previousTrail=previousPlacement?trail.slice():null;runId++;if(guidanceShown)dismissGuidance();focused=false;game=endless&&descriptor?ButterflyGenerator.create(descriptor,event):ButterflyPhysics.create(level,event);particles=[];popups=[];trail=previousTrail||[];if(previousPlacement)game.move(previousPlacement.x,previousPlacement.y);acc=0;dragging=false;touchPoints.clear();gesture=null;if(mobileMode&&game.composed)focusMobileTool();$('result').hidden=true;$('launch').disabled=false;$('levelNumber').textContent=endless?'∞':String(level+1).padStart(2,'0');$('levelName').textContent=endless?'Seed '+descriptor.seed:game.spec.name;$('levelSelect').value=String(level);$('hint').textContent='Move the bumper. Change everything.';$('subhint').textContent=game.spec.hint||'Drag to position · Arrow keys to fine-tune';$('onboarding').querySelector('p').textContent=game.composed?game.spec.hint:game.network?game.spec.hint:'Drag the mint bumper to catch the falling ball. Redirect it into the first domino.';canvas.setAttribute('aria-label',(game.composed||game.network?game.spec.hint+' ':'')+'Game field. Drag the mint bumper in the highlighted area. Arrow keys also move it. Press Space to launch.');setState('AWAITING YOUR INTERVENTION');['step1','step2'].forEach(id=>$(id).classList.remove('active'));modeUI();document.querySelectorAll('[data-family]').forEach(el=>el.classList.toggle('current',endless&&descriptor?.version===2&&el.dataset.family===descriptor.blueprint.family));buildCompositionTrace();$('focusTool').hidden=!game.composed;$('focusTool').textContent='Focus tool ↗';updateStats();resize()}
ButterflyPhysics.studies.forEach((study,i)=>{const option=document.createElement('option');option.value=i;option.textContent=String(i+1).padStart(2,'0')+' / '+study.name;$('levelSelect').append(option)});$('levelSelect').onchange=()=>{level=Number($('levelSelect').value);$('onboarding').hidden=true;reset()};
$('reset').onclick=()=>{if(generating)return;tone(250);reset(true)};$('launch').onclick=()=>{if(!generating)game.launch()};$('understood').onclick=()=>$('onboarding').hidden=true;$('help').onclick=()=>{$('onboarding').hidden=!$('onboarding').hidden;$('result').hidden=true};$('next').onclick=()=>{if(endless){if(game.mode==='won')generateMachine(randomSeed());else reset(true);return;}if(game.mode==='won')level=(level+1)%ButterflyPhysics.studies.length;reset()};$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'SOUND ON':'SOUND OFF';$('sound').setAttribute('aria-pressed',sound);$('sound').setAttribute('aria-label',sound?'Mute sound':'Enable sound');tone(440)};
function point(e){let r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left-ox)/scale,y:(e.clientY-r.top-oy)/scale}}
function localPoint(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
function pinchState(){const [a,b]=[...touchPoints.values()];return{distance:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};}
canvas.addEventListener('pointerdown',e=>{
 if(generating)return;
 if(mobileMode){
  canvas.setPointerCapture(e.pointerId);const screen=localPoint(e);touchPoints.set(e.pointerId,screen);
  if(touchPoints.size>=2){dragging=false;gesture={type:'pinch',...pinchState()};return;}
  const p=point(e),b=game.bumper.position;
  if(game.mode==='ready'&&Math.hypot(p.x-b.x,p.y-b.y)<Math.max(24,28/scale)){
   dismissGuidance();dragging=true;dragOffset={x:b.x-p.x,y:b.y-p.y};gesture={type:'bumper'};$('onboarding').hidden=true;
  }else{gesture={type:'pan',last:screen};mobileView='manual';mobileControls();}
  return;
 }
 if(game.mode!=='ready')return;const p=point(e),b=game.bumper.position;
 if(Math.hypot(p.x-b.x,p.y-b.y)<90){dismissGuidance();dragging=true;canvas.setPointerCapture(e.pointerId);$('onboarding').hidden=true;canvas.style.cursor='grabbing';game.move(p.x,p.y)}else if(p.x>=game.spec.zone.x&&p.x<=game.spec.zone.x+game.spec.zone.w&&p.y>=game.spec.zone.y&&p.y<=game.spec.zone.y+game.spec.zone.h){dismissGuidance();game.move(p.x,p.y);$('onboarding').hidden=true}
});
canvas.addEventListener('pointermove',e=>{
 if(mobileMode){
  if(!touchPoints.has(e.pointerId))return;const screen=localPoint(e);touchPoints.set(e.pointerId,screen);
  if(touchPoints.size>=2){const next=pinchState();if(gesture?.type==='pinch'){mobileCamera.pan(next.mid.x-gesture.mid.x,next.mid.y-gesture.mid.y);mobileCamera.zoom(next.distance/gesture.distance,next.mid.x,next.mid.y);}gesture={type:'pinch',...next};mobileView='manual';mobileControls();applyCamera();return;}
  if(gesture?.type==='bumper'&&dragging&&game.mode==='ready'){const p=point(e);game.move(p.x+dragOffset.x,p.y+dragOffset.y);}
  else if(gesture?.type==='pan'){mobileCamera.pan(screen.x-gesture.last.x,screen.y-gesture.last.y);gesture.last=screen;applyCamera();}
  return;
 }
 const p=point(e);if(dragging&&!generating)game.move(p.x,p.y);else canvas.style.cursor=game.mode==='ready'&&Math.hypot(p.x-game.bumper.position.x,p.y-game.bumper.position.y)<80?'grab':'default';
});
function endDrag(e){
 if(dragging&&window.portfolioHint&&game.mode==='ready'){const p=game.bumper.position,h=window.portfolioHint;if(Math.hypot(p.x-h.x,p.y-h.y)<8)game.move(h.x,h.y);}
 dragging=false;canvas.style.cursor='grab';
 if(e&&mobileMode){touchPoints.delete(e.pointerId);if(touchPoints.size===1)gesture={type:'pan',last:[...touchPoints.values()][0]};else gesture=null;}
}
canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);canvas.addEventListener('lostpointercapture',endDrag);
window.addEventListener('keydown',e=>{if(generating)return;if(['BUTTON','SELECT','INPUT','TEXTAREA'].includes(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();game.launch()}if(e.key.toLowerCase()==='r'&&!(game.mode==='won'&&document.documentElement.classList.contains('portfolio-mode')))reset(true);if(e.key.startsWith('Arrow')&&game.mode==='ready'){dismissGuidance();e.preventDefault();$('onboarding').hidden=true;let b=game.bumper.position,s=e.shiftKey?1:5;game.move(b.x+(e.key==='ArrowRight'?s:e.key==='ArrowLeft'?-s:0),b.y+(e.key==='ArrowDown'?s:e.key==='ArrowUp'?-s:0))}});
function applyCamera(){
 const camera=mobileMode&&game?.composed?mobileCamera.view():game?.composed&&focused?{x:game.tool.x-150,y:game.tool.y-95,w:300,h:210}:{x:0,y:0,w:1200,h:610};
 scale=Math.min(width/camera.w,height/camera.h);ox=(width-camera.w*scale)/2-camera.x*scale;oy=(height-camera.h*scale)/2-camera.y*scale;
}
function resize(){
 const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);width=r.width;height=r.height;canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
 const wasMobile=mobileMode;mobileMode=isMobileCamera();mobileCamera.viewport(width,height);
 if(mobileMode&&game?.composed){if(!wasMobile||mobileView==='edit')focusMobileTool();else if(mobileView==='overview')mobileCamera.overview(true);}
 if(!mobileMode&&wasMobile){focused=false;$('focusTool').textContent='Focus tool ↗';}
 document.documentElement.classList.toggle('mobile-camera',mobileMode);mobileControls();applyCamera();
}
new ResizeObserver(resize).observe(canvas);
function line(x1,y1,x2,y2,color,w=1,dash=[]){ctx.beginPath();ctx.setLineDash(dash);ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();ctx.setLineDash([])}
function text(t,x,y,color=C.dim,size=10,align='left'){ctx.fillStyle=color;ctx.font=`${size}px monospace`;ctx.textAlign=align;ctx.fillText(t,x,y)}
function circle(x,y,r,color,fill=false,glow=0){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.5;ctx.shadowColor=color;ctx.shadowBlur=glow;if(fill)ctx.fill();else ctx.stroke();ctx.shadowBlur=0}
function body(b,color,fill=false){ctx.beginPath();b.vertices.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=1.4;if(fill){ctx.fillStyle=fill;ctx.fill()}ctx.stroke()}
function gear(x,y,r,a){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.beginPath();for(let i=0;i<48;i++){const theta=i*Math.PI/24,rr=i%4<2?r:r-7;const x=Math.cos(theta)*rr,y=Math.sin(theta)*rr;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.strokeStyle=game.released?C.gold:'#9d8f7a';ctx.lineWidth=2;ctx.fillStyle='#201e1c';ctx.fill();ctx.stroke();circle(0,0,20,'#746c60');circle(0,0,5,C.gold,true);for(let i=0;i<4;i++){let a=i*Math.PI/2;line(Math.cos(a)*8,Math.sin(a)*8,Math.cos(a)*18,Math.sin(a)*18,'#746c60',2)}ctx.restore()}
function drawComposition(now){
 const g=game,nodes=g.nodes,names=ButterflyComposer.NAMES;
 // Every visible wire is an edge in this seed's generated dependency graph.
 for(let i=0;i<g.wires.length;i++){
  const w=g.wires[i],a=w.a,b=w.b,from=nodes[w.from],to=w.to==='goal'?null:nodes[w.to],c1={x:a.x+from.dir*35,y:a.y},c2={x:b.x-(to?.dir||1)*35,y:b.y};
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(c1.x,c1.y,c2.x,c2.y,b.x,b.y);ctx.strokeStyle=w.active?'#b4f5cc9a':'#405c684d';ctx.lineWidth=w.active?1.7:1;ctx.stroke();
  if(w.active){const t=(now*.00035+i*.21)%1,u=1-t,x=u*u*u*a.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t*t*t*b.x,y=u*u*u*a.y+3*u*u*t*c1.y+3*u*t*t*c2.y+t*t*t*b.y;circle(x,y,2,C.mint,true,7);}
 }
 for(const rail of g.rails)body(rail,'#46636e','#16262e');
 for(const n of nodes){
  const selected=n.id===g.spec.intervention,dim=n.done?C.mint:n.armed?C.gold:'#7897a3';
  text(String(n.id+1).padStart(2,'0')+' / '+names[n.type].toUpperCase(),n.x-99,n.y-66,selected?C.mint:dim,10);
  if(n.id===0)text('SINGLE RELEASE',n.x-99,n.y-51,'#658e85',7);
  if(n.dominoes)for(const d of n.dominoes){const active=Math.abs(d.angle)>.3;body(d,active?C.gold:'#ad9d84',active?'#80632e55':'#77634b22');}
  if(n.bob){const p=g.pendulums.find(p=>p.node===n.id);line(p.anchor.x,p.anchor.y,n.bob.position.x,n.bob.position.y,n.armed?C.cyan:'#54727f',1.4);line(p.anchor.x-15,p.anchor.y-3,p.anchor.x+15,p.anchor.y-3,'#607c86',3);circle(p.anchor.x,p.anchor.y,3,C.gold,true);}
  if(n.lever){body(n.lever,n.armed?C.gold:'#8d826c','#5b482c44');const p=n.lever.position;ctx.beginPath();ctx.moveTo(p.x,p.y+3);ctx.lineTo(p.x-11,p.y+26);ctx.lineTo(p.x+11,p.y+26);ctx.closePath();ctx.strokeStyle='#958663';ctx.stroke();circle(p.x,p.y,3,C.gold,true);}
  circle(n.port.x,n.port.y,3,n.armed?C.mint:'#47626e',true);for(let j=0;j<n.parents.length;j++)circle(n.port.x+(j-(n.parents.length-1)/2)*8,n.port.y-11,2.4,nodes[n.parents[j]].done?C.mint:'#3f5965',true);
  circle(n.output.x,n.output.y,8,n.done?C.mint:'#59717b');circle(n.output.x,n.output.y,3,n.done?C.mint:'#59717b',true);
  if(n.parents.length>1)text('ALL '+n.parents.length,n.port.x,n.port.y-21,'#6d8e99',7,'center');
 }
 for(const s of g.receivers){circle(s.x,s.y,s.r+4,s.active?C.mint:'#77cce033');circle(s.x,s.y,s.r,s.active?C.mint:C.cyan);line(s.x-4,s.y,s.x+4,s.y,s.active?C.mint:C.cyan);}
 for(const b of g.balls){const owner=nodes.find(n=>n.actors.includes(b)),active=owner?.armed||(!owner&&g.released),color=owner?.id===g.tool.id?C.mint:C.cyan;ctx.globalAlpha=active?1:.48;circle(b.position.x,b.position.y,b.circleRadius,color,true,active?10:3);ctx.globalAlpha=1;}
 if(trail.length>1){ctx.beginPath();trail.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle='#b4f5cc65';ctx.lineWidth=1.5;ctx.stroke();}
 if(window.portfolioHint&&g.mode==='ready'){const h=window.portfolioHint;ctx.setLineDash([3,4]);circle(h.x,h.y,19,C.gold);ctx.setLineDash([]);line(h.x-5,h.y,h.x+5,h.y,C.gold);line(h.x,h.y-5,h.x,h.y+5,C.gold);}
 const z=g.spec.zone,b=g.bumper.position;ctx.fillStyle='#c45a3c0d';ctx.fillRect(z.x-8,z.y-8,z.w+16,z.h+16);ctx.strokeStyle='#e8907a80';ctx.setLineDash([3,5]);ctx.strokeRect(z.x-8,z.y-8,z.w+16,z.h+16);ctx.setLineDash([]);
 circle(b.x,b.y,22,C.mint,false,12);circle(b.x,b.y,18,'#355546',true);circle(b.x,b.y,13,C.mint);line(b.x-5,b.y,b.x+5,b.y,C.mint);line(b.x,b.y-5,b.x,b.y+5,C.mint);
 if(g.mode==='ready'){text('MOVE',b.x,b.y+34,C.mint,8,'center');if(focused||(mobileMode&&mobileView!=='overview')){const r=g.tool.receiver;text('CATCH HERE',r.x,r.y-23,C.mint,8,'center');}}
 const gp=g.spec.goal;for(let i=0;i<g.spec.goalParents.length;i++)circle(gp.x+(i-(g.spec.goalParents.length-1)/2)*10,gp.y-64,3,nodes[g.spec.goalParents[i]].done?C.mint:'#47616a',true);
 if(g.mode==='won'){const pulse=matchMedia('(prefers-reduced-motion: reduce)').matches?0:(Math.sin(now*.004)+1)*5;circle(gp.x,gp.y+43,25+pulse,C.mint,false,12);text('CONNECTED',gp.x,gp.y+86,C.mint,9,'center');}else text('GOAL / ALL PATHS',gp.x,gp.y+86,C.mint,9,'center');text('COMPOSITION '+g.spec.structure,28,24,'#87ada2',10);text('RELEASE WIRES · GRAVITY · ONE INTERVENTION',28,40,'#4d707c',8);
 for(const p of particles){ctx.globalAlpha=Math.max(0,p.life);circle(p.x,p.y,1.6,p.color,true);}ctx.globalAlpha=1;for(const p of popups){ctx.globalAlpha=Math.max(0,p.life);text(p.text,p.x,p.y,C.mint,12,'center');}ctx.globalAlpha=1;
}

function drawNetworkMechanisms(){
 for(const p of game.pendulums){line(p.x,p.y,p.bob.position.x,p.bob.position.y,p.active?C.gold:'#81959c',2);line(p.x-28,p.y-5,p.x+28,p.y-5,'#526b74',5);circle(p.x,p.y,5,C.gold,true);circle(p.bob.position.x,p.bob.position.y,25,p.active?C.gold:C.cyan,true,14);circle(p.bob.position.x,p.bob.position.y,17,'#10212e');text('↔',p.bob.position.x,p.bob.position.y+5,p.active?C.gold:C.cyan,18,'center');}
 for(const t of game.targets){circle(t.x,t.y,t.r+7,t.active?C.mint:'#77cce033');circle(t.x,t.y,t.r,t.active?C.mint:C.cyan,false,t.active?16:0);line(t.x-8,t.y,t.x+8,t.y,t.active?C.mint:C.cyan);line(t.x,t.y-8,t.x,t.y+8,t.active?C.mint:C.cyan);text(t.active?'CONNECTED':t.key==='catcher'?'CATCHER':t.key==='start-switch'?'START SWITCH':'SWITCH',t.x,t.y+t.r+22,t.active?C.mint:'#77939f',8,'center');}
 for(let i=0;i<game.kickers.length;i++){const k=game.kickers[i],c=k.active?C.gold:'#e49fca';circle(k.x,k.y,32,c,false,k.active?17:0);circle(k.x,k.y,23,'#42283c',true);circle(k.x,k.y,18,c);text(String(i+1).padStart(2,'0'),k.x,k.y+4,c,12,'center');if(k.next)line(k.x,k.y,k.next.x,k.next.y,'#e49fca25',1,[3,7]);}
 if(game.spec.family==='spring'&&game.mode==='ready'){const sign=game.spec.mirror?-1:1;ctx.beginPath();for(let t=0;t<=45;t++){const x=(game.spec.mirror?520:680)+sign*game.spec.springVelocity.x*t,y=400+game.spec.springVelocity.y*t+.139*t*(t+1);t?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle='#f0c38a44';ctx.setLineDash([3,7]);ctx.stroke();ctx.setLineDash([]);}
}

function drawAdvanced(now){
 const z=game.spec.zone,b=game.bumper.position;
 ctx.fillStyle='#b4f5cc06';ctx.fillRect(z.x-12,z.y-12,z.w+24,z.h+24);ctx.strokeStyle='#b4f5cc35';ctx.setLineDash([4,7]);ctx.strokeRect(z.x-12,z.y-12,z.w+24,z.h+24);ctx.setLineDash([]);
 text(game.spec.name.toUpperCase(),55,50,C.mint,13);text('A DIFFERENT MACHINE. ONE INTERVENTION.',55,70,'#667e87',9);
 for(const d of Matter.Composite.allBodies(game.engine.world)){
  if(['rail','platform','cup'].includes(d.label)){body(d,'#64818a','#1a282f');if(d.label==='platform'){const v=d.bounds;for(const x of [v.min.x+15,v.max.x-15]){line(x,v.max.y,x,v.max.y+23,'#344b55');circle(x,v.max.y,2,C.dim,true)}}}
 }
 for(const link of game.links){line(...link,'#b99b6955',1,[4,5]);circle(link[2],link[3],18,'#77cce022');}
 for(const d of game.dominoes){const active=Math.abs(d.angle)>.3;ctx.shadowColor=C.gold;ctx.shadowBlur=active?9:0;body(d,active?C.gold:'#bfa98a',active?'#bc904533':'#caa26718');ctx.shadowBlur=0;}
 for(const g of game.gears){gear(g.x,g.y,g.r,g.angle);if(g.active)circle(g.x,g.y,g.r+6,'#f0c38a55');}
 if(game.lever){body(game.lever,C.gold,'#65522c55');const p=game.lever.position;ctx.beginPath();ctx.moveTo(p.x,p.y+7);ctx.lineTo(p.x-19,p.y+47);ctx.lineTo(p.x+19,p.y+47);ctx.closePath();ctx.strokeStyle='#aa956f';ctx.stroke();circle(p.x,p.y,5,C.gold,true);text('PIVOT',p.x,p.y+66,'#ad9573',9,'center');}
 if(game.gate&&!game.released){body(game.gate,C.gold,'#554630');text('GATE',game.gate.position.x+12,game.gate.position.y-20,'#bdac8d',9);}
 for(const [label,x,y]of game.labels)text(label,x,y,'#79929c',9);
 if(game.mode==='ready'){ctx.beginPath();for(let f=0;f<44;f++){let x=game.spec.start.x+(game.spec.direction??1)*game.spec.speed*f,y=game.spec.start.y-f+.139*f*f;f?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle='#b4f5cc44';ctx.setLineDash([2,8]);ctx.stroke();ctx.setLineDash([]);text('LAUNCH',game.spec.start.x,game.spec.start.y-27,C.mint,9,'center');}
 if(trail.length>1){ctx.beginPath();trail.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle='#b4f5cc44';ctx.lineWidth=3;ctx.stroke();}
 if(game.network)drawNetworkMechanisms();
 for(const ball of game.balls){const c=ball===game.ball?C.mint:C.cyan;circle(ball.position.x,ball.position.y,ball.circleRadius,c,true,17);circle(ball.position.x-3,ball.position.y-4,2,'#fff9',true);}
 circle(b.x,b.y,49+(game.mode==='ready'?Math.sin(now*.002)*3:0),'#b4f5cc22');circle(b.x,b.y,42,C.mint,false,12);circle(b.x,b.y,36,'#355546',true);circle(b.x,b.y,29,'#b4f5cc88');line(b.x-9,b.y,b.x+9,b.y,C.mint);line(b.x,b.y-9,b.x,b.y+9,C.mint);
 if(game.mode==='ready')text('DRAG ME',b.x,b.y+65,C.mint,10,'center');text('YOUR ONE MOVE',z.x,z.y+z.h+40,'#83aa96',9);
 circle(game.goalX,553,23,game.mode==='won'?C.mint:'#77cce050');text(game.mode==='won'?'CONNECTED':'THE GOAL',game.goalX,607,game.mode==='won'?C.mint:C.cyan,10,'center');
 for(const p of particles){ctx.globalAlpha=Math.max(0,p.life);circle(p.x,p.y,1.8,p.color,true);}ctx.globalAlpha=1;for(const p of popups){ctx.globalAlpha=Math.max(0,p.life);text(p.text,p.x,p.y,C.mint,14,'center');}ctx.globalAlpha=1;
}

// Screen-space guidance stays legible while the whole machine remains in view.
function drawPortfolioGuidance(now){
 if(!document.documentElement.classList.contains('portfolio-mode')||game.mode!=='ready')return;
 const opacity=guidanceDismissedAt?Math.max(0,1-(now-guidanceDismissedAt)/350):1;
 if(opacity&&!guidanceShown){guidanceShown=true;try{localStorage.setItem('butterfly-guidance-seen-v1','yes');}catch{}}
 const z=game.spec.zone,b=game.bumper.position;
 const left=Math.min(z.x-16,b.x-36),top=Math.min(z.y-16,b.y-36);
 const right=Math.max(z.x+z.w+16,b.x+36),bottom=Math.max(z.y+z.h+16,b.y+36);
 const w=Math.min(width-24,Math.max(64,(right-left)*scale)),h=Math.max(64,(bottom-top)*scale);
 const x=ox+(left+right)*scale/2-w/2;
 const y=oy+(top+bottom)*scale/2-h/2;
 if(x+w<0||x>width||y+h<0||y>height)return;
 ctx.save();
 if(opacity){ctx.globalAlpha=opacity;ctx.beginPath();ctx.rect(0,0,width,height);ctx.roundRect(x,y,w,h,4);ctx.fillStyle='#1a1a1873';ctx.fill('evenodd');}
 ctx.globalAlpha=1;
 ctx.shadowColor='#e8907a';ctx.shadowBlur=opacity&&!matchMedia('(prefers-reduced-motion: reduce)').matches?10+Math.sin(now*.002)*3:6;
 ctx.strokeStyle='#e8907a';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(x,y,w,h,4);ctx.stroke();ctx.shadowBlur=0;
 const labelW=Math.min(opacity?220:126,width-24),labelX=Math.max(12,Math.min(width-labelW-12,x));
 const labelH=opacity?46:29,labelY=Math.max(5,Math.min(height-labelH-5,y-labelH-10));
 ctx.fillStyle='#252520';ctx.beginPath();ctx.roundRect(labelX,labelY,labelW,labelH,3);ctx.fill();
 ctx.fillStyle='#e8907a';ctx.font='500 13px "DM Sans", sans-serif';ctx.textAlign='left';ctx.fillText(opacity?'① Start here':'① Your move',labelX+11,labelY+18);
 if(opacity){ctx.fillStyle='#f5f0e8';ctx.font='12px "DM Sans", sans-serif';ctx.fillText('Your move — drag this bumper',labelX+11,labelY+35);}
 ctx.restore();
}

function draw(now){ctx.clearRect(0,0,width,height);ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);
 // The drawing board: a quiet field of calibration dots.
 ctx.fillStyle='#24343b';for(let x=24;x<1200;x+=24)for(let y=24;y<610;y+=24){ctx.beginPath();ctx.arc(x,y,.7,0,Math.PI*2);ctx.fill()}
 if(game.composed){drawComposition(now);ctx.restore();drawPortfolioGuidance(now);return;}
 if(game.advanced){drawAdvanced(now);ctx.restore();return;}
 const z=game.spec.zone,b=game.bumper.position;ctx.fillStyle='#b4f5cc04';ctx.fillRect(z.x-12,z.y-12,z.w+24,z.h+24);ctx.strokeStyle='#b4f5cc24';ctx.lineWidth=1;ctx.setLineDash([4,7]);ctx.strokeRect(z.x-12,z.y-12,z.w+24,z.h+24);ctx.setLineDash([]);
 text('YOUR ONE MOVE',z.x,z.y+z.h+36,'#83aa96',9);text('01',60,65,C.mint,11);text('THE IMPULSE',88,65,'#82969f',10);text('02',490,65,C.gold,11);text('THE CASCADE',518,65,'#82969f',10);text('03',985,65,C.cyan,11);text('THE OUTCOME',1013,65,'#82969f',10);
 line(60,82,420,82,'#26343b');line(490,82,900,82,'#26343b');line(985,82,1140,82,'#26343b');
 // A fall-path hint teaches the input without giving away the correct placement.
 if(game.mode==='ready'){ctx.beginPath();for(let f=0;f<44;f++){let x=game.spec.start.x+game.spec.speed*f,y=game.spec.start.y-f+.139*(game.spec.gravity??1)*f*f;f?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle='#a9c6cb35';ctx.setLineDash([2,8]);ctx.stroke();ctx.setLineDash([]);text('SINGLE IMPULSE',65,game.spec.start.y-35,'#7d959e',9);line(128,game.spec.start.y,165,game.spec.start.y,'#b4f5cc60');line(160,game.spec.start.y-4,165,game.spec.start.y,'#b4f5cc60');}
 for(const bodyItem of Matter.Composite.allBodies(game.engine.world)){if(['rail','platform','cup'].includes(bodyItem.label))body(bodyItem,'#50646b','#1a282f');}
 // Structural struts and anchors.
 for(const x of [500,675,855]){line(x,435,x,471,'#263940');line(x-8,472,x+8,472,'#43545c');circle(x,438,2,'#72868b',true)}
 line(872,414,872,469,'#34434a',3);line(857,470,887,470,'#43545c');
 for(let i=0;i<game.dominoes.length;i++){const d=game.dominoes[i],active=Math.abs(d.angle)>.3;ctx.shadowColor=C.gold;ctx.shadowBlur=active?10:0;body(d,active?C.gold:'#a99a83',active?'#9a734033':'#caa26716');ctx.shadowBlur=0;const p=d.position;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(d.angle);line(-3,-24,3,-24,active?C.gold:'#c3ab84');ctx.restore();}
 gear(872,376,39,game.gear.angle);gear(923,339,25,-game.gear.angle*1.5);line(913,310,968,232,'#706b5b',1,[3,5]);
 if(!game.released){body(game.gate,C.gold,'#554630');text('GATE',983,207,'#9f947d',9)}
 // Goal glows when the whole machine connects.
 ctx.fillStyle=game.mode==='won'?'#b4f5cc20':'#77cce008';ctx.fillRect(1062,538,52,41);circle(1088,550,23,game.mode==='won'?C.mint:'#77cce040');text(game.mode==='won'?'CONNECTED':'THE GOAL',1088,608,game.mode==='won'?C.mint:'#86a5af',10,'center');
 if(trail.length>1){ctx.beginPath();trail.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle='#b4f5cc35';ctx.lineWidth=3;ctx.stroke()}
 for(const [ball,color]of [[game.ball,C.mint],[game.second,C.cyan]]){circle(ball.position.x,ball.position.y,ball.circleRadius,color,true,18);circle(ball.position.x-3,ball.position.y-4,2.7,'#ffffffaa',true)}
 // The only editable object is a luminous, active pinball bumper.
 const pulse=game.mode==='ready'?Math.sin(now*.002)*3:0;circle(b.x,b.y,50+pulse,'#b4f5cc18');circle(b.x,b.y,42,C.mint,false,12);circle(b.x,b.y,36,'#355546',true);circle(b.x,b.y,29,'#b4f5cc88');line(b.x-9,b.y,b.x+9,b.y,C.mint,1.5);line(b.x,b.y-9,b.x,b.y+9,C.mint,1.5);circle(b.x,b.y,2,C.mint,true);if(game.mode==='ready'){text('DRAG ME',b.x,b.y+65,C.mint,10,'center');text('↔',b.x,b.y-55,'#b4f5cc99',18,'center')}
 text('11 DOMINOES',665,500,'#566e77',9,'center');text('GEAR → GATE',908,505,'#566e77',9,'center');text('ACTIVE BUMPER',z.x,z.y+z.h+54,'#506b5e',8);
 for(const p of particles){ctx.globalAlpha=Math.max(0,p.life);circle(p.x,p.y,1.8,p.color,true);ctx.globalAlpha=1}
 for(const p of popups){ctx.globalAlpha=Math.max(0,p.life);text(p.text,p.x,p.y,C.mint,14,'center');ctx.globalAlpha=1}ctx.restore();}
function frame(t){const dt=Math.min(t-(last||t),50);last=t;if(!document.hidden){acc+=dt;while(acc>=1000/60){if(!generating)game.step();if(!generating&&game.mode==='running'){if(!game.composed||(game.tool.armed&&!game.tool.done&&game.tool.age<2200)){trail.push({...game.ball.position});if(trail.length>(game.composed?160:30))trail.shift()}}for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.045;p.life-=.018}for(const p of popups){p.y-=.6;p.life-=.012}particles=particles.filter(p=>p.life>0);popups=popups.filter(p=>p.life>0);acc-=1000/60}updateMobileCamera(dt);draw(t)}requestAnimationFrame(frame)}
document.addEventListener('visibilitychange',()=>{last=0;acc=0});reset();modeUI();resize();requestAnimationFrame(frame);if(sharedParams.has('seed')){endless=true;$('seedValue').value=sharedParams.get('seed');$('difficulty').value=sharedParams.get('difficulty')==='intricate'?'intricate':'flow';modeUI();generateMachine($('seedValue').value,sharedParams.get('v')==='3'?3:sharedParams.get('v')==='2'?2:1);}
window.replayPortfolioGuidance=()=>{guidanceDismissedAt=0;if(mobileMode)window.focusPortfolioTool();};
window.focusPortfolioTool=()=>{if(mobileMode){focusMobileTool();applyCamera();}else if(!focused)$('focusTool').click();};
// Read-only state makes deterministic browser verification possible without UI shortcuts.
window.butterfly={get state(){return{level,endless,seed:descriptor?.seed,generating,mode:game.mode,score:game.score,chain:game.chain,bumper:{...game.bumper.position},time:game.time}},get game(){return game}};
