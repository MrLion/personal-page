const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const script=fs.readFileSync(require('node:path').join(__dirname,'../site.js'),'utf8');
class Element{
 constructor(){this.listeners={};this.hidden=true;this.open=false;this.firstChild={textContent:''};this.classList={add(){},remove(){},toggle(){}};this.contentWindow={};}
 addEventListener(type,fn){(this.listeners[type]??=[]).push(fn)}
 click(){for(const fn of this.listeners.click||[])fn({target:this})}
 setAttribute(){} replaceChildren(){} focus(){} showModal(){this.open=true} close(){this.open=false;for(const fn of this.listeners.close||[])fn()}
}
const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id)};
const events={},timers=new Map(),storage=new Map();let timerId=0;
const document={getElementById:node,documentElement:{dataset:{}},body:node('body'),activeElement:node('outside'),querySelector:()=>node('round'),querySelectorAll:sel=>sel==='[data-play]'?[node('heroPlay'),node('round')]:sel==='[data-reward]'?[node('rewardButton')]:[],createTextNode:t=>t,createElement:()=>new Element()};
const context={document,window:{PERSONAL_SITE:{resumeUrl:'resume.pdf',resumeFilename:'Resume.pdf',challengeDifficulty:'flow',challengeVersion:3},GMRewardProtocol:require('../reward-protocol.js'),addEventListener:(type,fn)=>events[type]=fn},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},crypto:crypto.webcrypto,location:{href:'https://mishchenko.us/',origin:'https://mishchenko.us'},URL,URLSearchParams,Date,matchMedia:()=>({matches:false}),setTimeout:(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId},clearTimeout:id=>timers.delete(id),queueMicrotask,requestAnimationFrame:fn=>fn()};
vm.createContext(context);vm.runInContext(script,context);
function send(type,extra={}){const challenge=new URL(node('gameFrame').src).searchParams.get('challenge');events.message({source:node('gameFrame').contentWindow,origin:context.location.origin,data:{type,challenge,...extra}})}
function win(){send('butterfly:ready');send('butterfly:won',{score:10340,chain:12})}
function finishCelebration(){const entry=[...timers].find(([,t])=>t.ms===1500);assert(entry,'Celebration is scheduled');timers.delete(entry[0]);entry[1].fn()}
context.openGame();const first=node('gameFrame').src;win();
assert(node('playDialog').open);assert(!node('rewardDialog').open);assert.equal(node('gameFrame').src,first);assert(node('gameVictory').hidden);assert.equal(storage.get('gm-resume-unlocked-v1'),'yes');
send('butterfly:won',{score:10340,chain:12});assert.equal([...timers.values()].filter(t=>t.ms===1500).length,1,'Duplicate win cannot restart the delay');
finishCelebration();assert(!node('gameVictory').hidden);assert.equal(node('gameVictoryStats').textContent,'12 connections · 10,340 points');
node('playAnother').click();assert(node('playDialog').open);assert(!node('rewardDialog').open);assert(node('gameVictory').hidden);assert.notEqual(node('gameFrame').src,first);
win();const pending=[...timers.values()].find(t=>t.ms===1500).fn;context.closeGame();pending();assert(node('gameVictory').hidden);assert(!node('rewardDialog').open,'Closing during celebration cannot open a later reward');
context.openGame();win();finishCelebration();node('claimResume').click();assert(!node('playDialog').open);assert(node('rewardDialog').open);assert.equal(node('gameFrame').src,'about:blank');
console.log('PASS delayed victory, persistent reward, explicit claim/replay, duplicate wins, and close-during-celebration cleanup.');
