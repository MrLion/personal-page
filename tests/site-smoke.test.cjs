const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),base=process.argv[2]||'http://localhost:4175';
(async()=>{
 const sandbox={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'site.config.js'),'utf8'),sandbox);const c=sandbox.window.PERSONAL_SITE;
 const html=await (await fetch(base)).text();const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'Unique HTML identifiers');
 for(const href of [...html.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]))assert(ids.includes(href),'Working section anchor '+href);
 const resources=['site.css','site.config.js','site.js','reward-protocol.js','game/index.html','game/portfolio.css','game/portfolio-bridge.js','game/game.js','game/mobile-camera.js','game/composer.js','game/generator.js','game/generator-worker.js','game/vendor/matter.min.js'];
 for(const resource of resources){const r=await fetch(new URL(resource,base+'/'));assert.equal(r.status,200,resource+' must be served');assert((await r.arrayBuffer()).byteLength>0);}
 for(const [key,href]of Object.entries({x:'https://x.com/mintmrlion',instagram:'https://www.instagram.com/mintmrlion/',telegram:'https://t.me/mintmrlion'})){assert.equal(c.social[key],href);assert(html.includes('href="'+href+'"'));}
 assert.equal(c.challengeVersion,3);assert(c.resumeUrl,'Résumé asset must be configured');const response=await fetch(new URL(c.resumeUrl,base+'/'));assert.equal(response.status,200);assert(response.headers.get('content-type').includes('application/pdf'));const served=Buffer.from(await response.arrayBuffer()),local=fs.readFileSync(path.join(root,c.resumeUrl.split('?')[0]));assert(served.subarray(0,5).equals(Buffer.from('%PDF-')));assert.equal(crypto.createHash('sha256').update(served).digest('hex'),crypto.createHash('sha256').update(local).digest('hex'));
 console.log('PASS homepage anchors, assets, social destinations, game bundle, and exact résumé PDF served over HTTP.');
})().catch(e=>{console.error(e);process.exitCode=1});
