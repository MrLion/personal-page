/* Camera math is independent of physics; all coordinates are in world units. */
(function(root){
class MobileCamera{
 constructor(){this.width=1;this.height=1;this.current={x:600,y:305,w:1200};this.target={...this.current};}
 viewport(width,height){this.width=Math.max(1,width);this.height=Math.max(1,height);}
 focus(x,y,w=360,immediate=false){this.target={x,y,w};if(immediate)this.current={...this.target};}
 overview(immediate=false){this.focus(600,305,Math.max(1200,610*this.width/this.height),immediate);}
 view(){const c=this.current,h=c.w*this.height/this.width;return{x:c.x-c.w/2,y:c.y-h/2,w:c.w,h};}
 point(x,y){const v=this.view();return{x:v.x+x*v.w/this.width,y:v.y+y*v.h/this.height};}
 pan(dx,dy){const c=this.current;this.focus(Math.max(-100,Math.min(1300,c.x-dx*c.w/this.width)),Math.max(-100,Math.min(710,c.y-dy*c.w/this.width)),c.w,true);}
 zoom(factor,x=this.width/2,y=this.height/2){const anchor=this.point(x,y),w=Math.max(200,Math.min(1400,this.current.w/factor));this.focus(anchor.x+(this.width/2-x)*w/this.width,anchor.y+(this.height/2-y)*w/this.width,w,true);}
 tick(dt,reduced=false){const k=reduced?1:1-Math.exp(-Math.min(dt,50)/180);for(const key of ['x','y','w'])this.current[key]+=(this.target[key]-this.current[key])*k;}
}
if(typeof module==='object')module.exports=MobileCamera;else root.ButterflyMobileCamera=MobileCamera;
})(typeof window==='object'?window:globalThis);
