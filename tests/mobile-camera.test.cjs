const assert=require('node:assert/strict');
const Camera=require('../game/mobile-camera.js');
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} ≈ ${b}`);
const c=new Camera();c.viewport(390,550);c.focus(745,140,360,true);
near(c.view().w,360);near(c.view().h,360*550/390);
// Panning moves the world under a finger by the same screen distance.
const before=c.point(120,180);c.pan(25,-40);const after=c.point(145,140);near(before.x,after.x);near(before.y,after.y);
// Zooming keeps the world point beneath the pinch midpoint stationary.
const anchor=c.point(105,230);c.zoom(1.5,105,230);const zoomed=c.point(105,230);near(anchor.x,zoomed.x);near(anchor.y,zoomed.y);
for(let i=0;i<30;i++)c.zoom(2);near(c.current.w,200);
for(let i=0;i<30;i++)c.zoom(.5);near(c.current.w,1400);
c.overview(true);assert(c.view().x<=0&&c.view().y<=0);assert(c.view().x+c.view().w>=1200);assert(c.view().y+c.view().h>=610);
c.focus(300,300,400);const old=c.current.x;c.tick(16);assert(c.current.x<old&&c.current.x>300);c.tick(16,true);near(c.current.x,300);near(c.current.w,400);
c.viewport(844,260);c.overview(true);assert(c.view().w>=1200&&c.view().h>=610);
console.log('PASS mobile camera pan/zoom anchors, zoom limits, portrait/landscape overview, smooth follow, and reduced motion.');
