const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../game/game.js'),'utf8');
const guidance=source.slice(source.indexOf('let guidanceDismissedAt='),source.indexOf('function tone('));
const replay=source.slice(source.indexOf('window.replayPortfolioGuidance='),source.indexOf('window.focusPortfolioTool='));
const render=source.slice(source.indexOf('function drawPortfolioGuidance('),source.indexOf('\nfunction draw(now)'));
const reset=source.slice(source.indexOf('function reset(keepPlacement='),source.indexOf('\nButterflyPhysics.studies.forEach'));
function fixture(seen){
 const calls=[],storage=new Map(seen?[['butterfly-guidance-seen-v1','yes']]:[]);
 const noop=()=>{},element={hidden:false,disabled:false,style:{},classList:{add:noop,remove:noop},querySelector(){return this},setAttribute:noop};
 const makeGame=()=>({composed:true,mode:'ready',bumper:{position:{x:735,y:119}},spec:{zone:{x:730,y:120,w:65,h:70},hint:'Move bumper'},maxChain:12,move:noop});
 const c={window:{},game:makeGame(),width:390,height:550,scale:1,ox:-550,oy:100,performance:{now:()=>100},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},matchMedia:()=>({matches:false}),document:{documentElement:{classList:{contains:()=>true}},querySelectorAll:()=>[]},ctx:new Proxy({createRadialGradient:(...args)=>{calls.push(['createRadialGradient',...args]);return{addColorStop:()=>{}}}},{get:(o,key)=>o[key]??((...args)=>calls.push([key,...args])),set:(o,k,v)=>(o[k]=v,true)}),$:()=>element,event:noop,level:0,runId:0,generating:false,focused:false,endless:true,descriptor:{seed:'TEST'},ButterflyGenerator:{create:makeGame},particles:[],popups:[],trail:[],acc:0,dragging:false,touchPoints:new Map(),gesture:null,mobileMode:false,modeUI:noop,buildCompositionTrace:noop,updateStats:noop,resize:noop,setState:noop,canvas:element};
 vm.createContext(c);vm.runInContext(guidance+render+'\n'+reset+'\n'+replay,c);
 return{c,calls,storage,draw(){calls.length=0;c.drawPortfolioGuidance(1000);return calls},labels(){return calls.filter(v=>v[0]==='fillText').map(v=>v[1])},dimmed(){return calls.some(v=>v[0]==='fill'&&v[1]==='evenodd')}};
}
const fresh=fixture(false);fresh.draw();assert(fresh.calls.some(v=>v[0]==='arc'));assert(fresh.calls.some(v=>v[0]==='createRadialGradient'));assert.equal(fresh.storage.get('butterfly-guidance-seen-v1'),'yes');
for(const type of ['rect','roundRect','fillText','strokeRect','stroke'])assert(!fresh.calls.some(v=>v[0]===type),'Halo must never draw a box, label, or physical-looking outline');
const initialArc=fresh.calls.find(v=>v[0]==='arc');assert.equal(initialArc[1],185);assert.equal(initialArc[2],219,'Halo follows the bumper in screen coordinates');
fresh.c.dismissGuidance();assert.equal(fresh.draw().length,0,'First move dismisses the halo');
fresh.c.reset(true);assert.equal(fresh.draw().length,0,'Reset and retry cannot replay the halo');
const returning=fixture(true);assert.equal(returning.draw().length,0,'Returning visits do not replay the halo');
returning.c.window.replayPortfolioGuidance();returning.draw();assert(returning.calls.some(v=>v[0]==='arc'),'Explicit Highlight bumper replays the halo');
for(const mode of ['running','lost','won']){returning.c.game.mode=mode;assert.equal(returning.draw().length,0,'No guidance during '+mode);}
returning.c.game.mode='ready';returning.c.ox=-2000;assert.equal(returning.draw().length,0,'Panning away never highlights the wrong screen area');
console.log('PASS bumper-only halo, no box or labels, first-move dismissal, reset/retry/return persistence, explicit replay, camera coordinates, and game outcome states.');
