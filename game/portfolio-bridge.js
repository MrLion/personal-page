'use strict';
if(new URLSearchParams(location.search).get('portfolio')==='1'){
 document.documentElement.classList.add('portfolio-mode');
 const challenge=new URLSearchParams(location.search).get('challenge');let readySent=false;
 const send=(type,fields={})=>{if(window.parent!==window&&challenge)window.parent.postMessage({type,challenge,...fields},location.origin)};
 const observer=new MutationObserver(()=>{
  if(readySent||!window.butterfly)return;const state=window.butterfly.state;
  if(!state.generating&&window.butterfly.game.composed){readySent=true;send('butterfly:ready');observer.disconnect();}
  else if(!state.generating&&/could not|couldn’t|failed/i.test(document.getElementById('generatorNotice').textContent)){send('butterfly:error');observer.disconnect();}
 });observer.observe(document.body,{childList:true,subtree:true,characterData:true});
 window.addEventListener('butterfly:result',event=>{const d=event.detail;if(d?.won)send('butterfly:won',{score:d.score,chain:d.chain})});
 // A hint reveals a marker. The player still places the bumper and launches the physical chain.
 const help=document.createElement('button');help.className='secondary portfolio-hint';help.textContent='Placement hint';help.id='portfolioHint';document.querySelector('.actions').prepend(help);
 help.addEventListener('click',()=>{if(!window.butterfly.game.composed)return;if(window.butterfly.game.mode!=='ready')document.getElementById('reset').click();window.portfolioHint={...descriptor.solution};help.textContent='Drop the bumper on the marker';window.focusPortfolioTool();});
}

if(new URLSearchParams(location.search).get('portfolio')==='1'){
 const tools=document.createElement('div');tools.className='mobile-camera-tools';
 const status=document.createElement('span');status.id='mobileCameraStatus';status.textContent='Drag bumper · Pan background · Pinch to zoom';tools.append(status);
 for(const [label,symbol,factor]of [['Zoom in','+',1.25],['Zoom out','−',.8]]){const button=document.createElement('button');button.type='button';button.setAttribute('aria-label',label);button.textContent=symbol;button.onclick=()=>{mobileView='manual';mobileCamera.zoom(factor);mobileControls();applyCamera();};tools.append(button);}
 const resume=document.createElement('button');resume.id='resumeCamera';resume.type='button';resume.textContent='Follow reaction';resume.hidden=true;resume.onclick=()=>{mobileView='follow';mobileControls();};tools.append(resume);
 document.querySelector('.stage').append(tools);
}

if(new URLSearchParams(location.search).get('portfolio')==='1'){
 const highlight=document.createElement('button');highlight.type='button';highlight.id='highlightZone';highlight.className='zone-help';highlight.textContent='Highlight play zone';highlight.addEventListener('click',()=>window.replayPortfolioGuidance());document.querySelector('.stage').append(highlight);
}
