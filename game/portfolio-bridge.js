'use strict';
if(new URLSearchParams(location.search).get('portfolio')==='1'){
 document.documentElement.classList.add('portfolio-mode');
 const challenge=new URLSearchParams(location.search).get('challenge');let readySent=false;
 const send=(type,fields={})=>{if(window.parent!==window&&challenge)window.parent.postMessage({type,challenge,...fields},location.origin)};
 const observer=new MutationObserver(()=>{
  if(readySent||!window.butterfly)return;const state=window.butterfly.state;
  if(!state.generating&&window.butterfly.game.composed){readySent=true;send('butterfly:ready');observer.disconnect();if(typeof focused!=='undefined'&&!focused)document.getElementById('focusTool').click();}
  else if(!state.generating&&/could not|couldn’t|failed/i.test(document.getElementById('generatorNotice').textContent)){send('butterfly:error');observer.disconnect();}
 });observer.observe(document.body,{childList:true,subtree:true,characterData:true});
 window.addEventListener('butterfly:result',event=>{const d=event.detail;if(d?.won)send('butterfly:won',{score:d.score,chain:d.chain})});
 // A hint reveals a marker. The player still places the bumper and launches the physical chain.
 const help=document.createElement('button');help.className='secondary portfolio-hint';help.textContent='Placement hint';help.id='portfolioHint';document.querySelector('.actions').prepend(help);
 help.addEventListener('click',()=>{if(!window.butterfly.game.composed)return;if(window.butterfly.game.mode!=='ready')document.getElementById('reset').click();window.portfolioHint={...descriptor.solution};help.textContent='Drop the bumper on the marker';if(!focused)document.getElementById('focusTool').click();});
}
