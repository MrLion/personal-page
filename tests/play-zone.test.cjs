const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../game/game.js'),'utf8');
const guidance=source.slice(source.indexOf('let guidanceDismissedAt='),source.indexOf('let best=0;'));
const render=source.slice(source.indexOf('function drawPortfolioGuidance('),source.indexOf('\nfunction draw(now)'));
const reset=source.slice(source.indexOf('function reset(keepPlacement='),source.indexOf('\nButterflyPhysics.studies.forEach'));
function fixture(seen){
 const calls=[],storage=new Map(seen?[['butterfly-guidance-seen-v1','yes']]:[]);
 const noop=()=>{},element={hidden:false,disabled:false,style:{},classList:{add:noop,remove:noop},querySelector(){return this},setAttribute:noop};
 const makeGame=()=>({composed:true,mode:'ready',bumper:{position:{x:735,y:119}},spec:{zone:{x:730,y:120,w:65,h:70},hint:'Move bumper'},maxChain:12,move:noop});
 const c={game:makeGame(),width:390,height:550,scale:1,ox:-550,oy:100,performance:{now:()=>100},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},matchMedia:()=>({matches:false}),document:{documentElement:{classList:{contains:()=>true}},querySelectorAll:()=>[]},ctx:new Proxy({},{get:(o,key)=>o[key]??((...args)=>calls.push([key,...args])),set:(o,k,v)=>(o[k]=v,true)}),$:()=>element,event:noop,level:0,runId:0,generating:false,focused:false,endless:true,descriptor:{seed:'TEST'},ButterflyGenerator:{create:makeGame},particles:[],popups:[],trail:[],acc:0,dragging:false,touchPoints:new Map(),gesture:null,mobileMode:false,modeUI:noop,buildCompositionTrace:noop,updateStats:noop,resize:noop,setState:noop,canvas:element};
 vm.createContext(c);vm.runInContext(guidance+render+'\n'+reset,c);
 return{c,calls,storage,draw(){calls.length=0;c.drawPortfolioGuidance(1000);return calls},labels(){return calls.filter(v=>v[0]==='fillText').map(v=>v[1])},dimmed(){return calls.some(v=>v[0]==='fill'&&v[1]==='evenodd')}};
}
const fresh=fixture(false);fresh.draw();assert(fresh.dimmed());assert(fresh.labels().includes('① Start here'));assert.equal(fresh.storage.get('butterfly-guidance-seen-v1'),'yes');
fresh.c.dismissGuidance();fresh.draw();assert(!fresh.dimmed());assert(fresh.labels().includes('① Your move'));assert(fresh.calls.some(v=>v[0]==='stroke'),'Outline remains after the spotlight fades');
fresh.c.reset(true);fresh.draw();assert(!fresh.dimmed(),'Reset cannot replay the spotlight');assert(fresh.labels().includes('① Your move'),'Reset retains the play-zone label');
const returning=fixture(true);returning.draw();assert(!returning.dimmed());assert(returning.labels().includes('① Your move'),'Returning visitors retain the marker');
vm.runInContext('guidanceDismissedAt=0',returning.c);returning.draw();assert(returning.dimmed(),'Explicit replay can restore the spotlight');assert(returning.labels().includes('① Start here'));
for(const mode of ['running','lost','won']){returning.c.game.mode=mode;assert.equal(returning.draw().length,0,'No placement overlay during '+mode);}
returning.c.game.mode='ready';returning.c.ox=-2000;assert.equal(returning.draw().length,0,'Panning away never highlights the wrong screen area');
console.log('PASS first-visit spotlight, persistent marker after move/reset/return, explicit replay, offscreen camera, and running/lost/won states.');
