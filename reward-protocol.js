/* The parent accepts results only from its current same-origin challenge frame. */
(function(root){
function accept(event,expected){
 if(!expected.challenge||event.origin!==expected.origin||event.source!==expected.source)return null;
 const d=event.data;if(!d||typeof d!=='object'||Array.isArray(d)||d.challenge!==expected.challenge)return null;
 if(d.type==='butterfly:ready'||d.type==='butterfly:error')return {type:d.type};
 if(d.type==='butterfly:won'&&Number.isFinite(d.score)&&d.score>=0&&Number.isInteger(d.chain)&&d.chain>0)return {type:d.type,score:d.score,chain:d.chain};
 return null;
}
const api={accept};if(typeof module==='object')module.exports=api;else root.GMRewardProtocol=api;
})(typeof window==='object'?window:globalThis);
