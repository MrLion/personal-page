'use strict';
importScripts('vendor/matter.min.js','machines.js','networks.js','generator-v1.js','generator-v2.js','composer.js','generator.js');
self.onmessage=({data})=>{try{const iterator=ButterflyGenerator.steps(data.seed,data.difficulty,data.version);let next;do{next=iterator.next();if(!next.done&&next.value.placement===1)self.postMessage({id:data.id,progress:next.value})}while(!next.done);self.postMessage({id:data.id,descriptor:next.value})}catch(e){self.postMessage({id:data.id,error:e.message})}};
