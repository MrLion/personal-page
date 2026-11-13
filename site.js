'use strict';
const config=window.PERSONAL_SITE;
const $=id=>document.getElementById(id),playDialog=$('playDialog'),rewardDialog=$('rewardDialog'),frame=$('gameFrame');
const UNLOCK_KEY='gm-resume-unlocked-v1';let unlocked=false,session=null,loadingTimer=null,victoryTimer=null,sessionWon=false,previousFocus=null;
try{unlocked=localStorage.getItem(UNLOCK_KEY)==='yes'}catch{}
function syncReward(){
 $('prizeState').textContent=unlocked?'Unlocked — yours to keep ↗︎':'Waiting to be unlocked ⌁';
 $('heroPlay').firstChild.textContent=unlocked?'Your résumé reward ':'Play for my résumé ';document.querySelector('.round-play').setAttribute('aria-label',unlocked?'Play The Butterfly Effect again':'Play The Butterfly Effect to unlock George’s résumé');
 document.querySelectorAll('[data-reward]').forEach(el=>el.hidden=!unlocked);
 const download=$('resumeDownload');download.hidden=!config.resumeUrl;$('resumePending').hidden=!!config.resumeUrl;
 if(config.resumeUrl){download.href=config.resumeUrl;download.download=config.resumeFilename;}
}
function updateThemeLabel(){const dark=document.documentElement.dataset.theme==='dark';$('themeButton').setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');$('themeButton').title=dark?'Light theme':'Dark theme';}
$('themeButton').addEventListener('click',()=>{const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=theme;try{localStorage.setItem('theme',theme)}catch{}updateThemeLabel()});updateThemeLabel();
function scrollLock(){document.body.classList.toggle('modal-open',playDialog.open||rewardDialog.open)}
function showReward(){previousFocus=document.activeElement;syncReward();rewardDialog.showModal();scrollLock();}
function clearGame(){clearTimeout(loadingTimer);clearTimeout(victoryTimer);session=null;sessionWon=false;$('gameVictory').hidden=true;playDialog.classList.remove('celebrating');frame.src='about:blank';$('gameLoading').hidden=true;}
function closeGame(){if(playDialog.open)playDialog.close();clearGame();scrollLock();}
function loadGame(){
 clearTimeout(victoryTimer);sessionWon=false;$('gameVictory').hidden=true;playDialog.classList.remove('celebrating');$('gameIntro').textContent='Move the highlighted bumper. Launch the reaction. Connect the chain to unlock my résumé.';$('gameFooterNote').textContent='ONE CONNECTED CHAIN UNLOCKS THE PRIZE.';
 session=crypto.randomUUID();$('gameLoading').replaceChildren(document.createTextNode('Setting your experiment in motion…'));$('gameLoading').hidden=false;
 const url=new URL('game/index.html',location.href);url.search=new URLSearchParams({portfolio:'1',challenge:session});url.hash=new URLSearchParams({seed:crypto.randomUUID().replaceAll('-','').toUpperCase(),difficulty:config.challengeDifficulty,v:String(config.challengeVersion)});
 frame.src=url.href;clearTimeout(loadingTimer);loadingTimer=setTimeout(()=>{if(!playDialog.open||$('gameLoading').hidden)return;const text=document.createElement('span');text.textContent='The experiment is taking a little longer to load.';const retry=document.createElement('button');retry.className='button button-accent';retry.textContent='Try loading again ↻';retry.addEventListener('click',loadGame);$('gameLoading').replaceChildren(text,retry);},15000);
}
function openGame(){previousFocus=document.activeElement;playDialog.showModal();scrollLock();loadGame();}
document.querySelectorAll('[data-play]').forEach(button=>button.addEventListener('click',()=>{if(unlocked&&button.id==='heroPlay')showReward();else openGame()}));document.querySelectorAll('[data-reward]').forEach(button=>button.addEventListener('click',showReward));
$('claimResume').addEventListener('click',()=>{if(!sessionWon)return;closeGame();showReward()});
$('playAnother').addEventListener('click',()=>{if(sessionWon)loadGame()});
$('closeGame').addEventListener('click',closeGame);playDialog.addEventListener('cancel',event=>{event.preventDefault();closeGame()});playDialog.addEventListener('close',()=>{clearGame();scrollLock()});
$('leaveForSummary').addEventListener('click',()=>{closeGame();$('summary').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});$('summaryTitle').tabIndex=-1;$('summaryTitle').focus({preventScroll:true})});
function closeReward(){rewardDialog.close();scrollLock();previousFocus?.focus()}
$('closeReward').addEventListener('click',closeReward);rewardDialog.addEventListener('close',scrollLock);rewardDialog.addEventListener('cancel',()=>queueMicrotask(scrollLock));$('rewardSummary').addEventListener('click',()=>{rewardDialog.close();scrollLock();$('summaryTitle').tabIndex=-1;requestAnimationFrame(()=>$('summaryTitle').focus({preventScroll:true}))});
for(const dialog of [playDialog,rewardDialog])dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom){if(dialog===playDialog)closeGame();else closeReward()}});
window.addEventListener('message',event=>{
 if(!playDialog.open||!session)return;const data=window.GMRewardProtocol.accept(event,{origin:location.origin,source:frame.contentWindow,challenge:session});if(!data)return;
 if(data.type==='butterfly:ready'){clearTimeout(loadingTimer);$('gameLoading').hidden=true;}
 else if(data.type==='butterfly:error'){$('gameLoading').textContent='The experiment couldn’t start. Close it and try again, or take the direct route below.';$('gameLoading').hidden=false;}
 else if(data.type==='butterfly:won'&&!sessionWon){
  sessionWon=true;unlocked=true;try{localStorage.setItem(UNLOCK_KEY,'yes')}catch{}syncReward();
  $('gameIntro').textContent='Chain complete. Your résumé is unlocked — enjoy the finish.';
  $('gameFooterNote').textContent='YOUR REWARD IS SAVED. TAKE YOUR TIME.';playDialog.classList.add('celebrating');
  const wonSession=session;
  victoryTimer=setTimeout(()=>{if(!playDialog.open||session!==wonSession||!sessionWon)return;$('gameVictoryStats').textContent=`${data.chain} connections · ${data.score.toLocaleString()} points`;$('gameVictory').hidden=false;},1500);
 }
});
$('year').textContent=new Date().getFullYear();syncReward();

function renderProjects(){
 if(!Array.isArray(config.projects))return;
 const links=[];
 for(const project of config.projects){
  let url;try{url=new URL(project.url);if(!['https:','http:'].includes(url.protocol)||!project.name)continue;}catch{continue;}
  const link=document.createElement('a');link.className='project-link';link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label',`Open ${project.name} (opens in a new tab)`);
  const number=document.createElement('span');number.className='project-index';number.textContent=String(links.length+1).padStart(2,'0');number.setAttribute('aria-hidden','true');
  const copy=document.createElement('div');copy.className='project-copy';
  if(project.category){const category=document.createElement('span');category.className='project-category';category.textContent=project.category;copy.append(category);}
  const title=document.createElement('h3');title.textContent=project.name;copy.append(title);
  if(project.description){const description=document.createElement('p');description.textContent=project.description;copy.append(description);}
  const domain=document.createElement('span');domain.className='project-domain';domain.textContent=url.hostname+(url.pathname==='/'?'':url.pathname);copy.append(domain);
  const arrow=document.createElement('span');arrow.className='project-arrow';arrow.textContent='↗︎';arrow.setAttribute('aria-hidden','true');link.append(number,copy,arrow);links.push(link);
 }
 $('projectList').replaceChildren(...links);$('projects').hidden=links.length===0;
}
renderProjects();
