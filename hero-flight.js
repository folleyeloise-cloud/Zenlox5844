// Hero flight controls for the existing Motion Park. Values are game-space metres.
(function(){
 class HeroFlight{
  constructor(){this.reset()}
  reset(){this.state='ground';this.height=0;this.target=0;this.velocity=0;this.time=0}
  get active(){return this.state!=='ground'}
  toggle(height=0){
   if(this.state==='ground'){
    this.state='flying';this.height=Math.max(0,Number(height)||0);this.target=Math.max(3.4,this.height);this.velocity=0;this.time=0;return true;
   }
   if(this.state==='flying'){this.state='falling';this.time=0;this.velocity=Math.min(0,this.velocity);return true;}
   return false;
  }
  raise(delta){if(this.state!=='flying')return false;this.target=Math.max(1.3,Math.min(10,this.target+Number(delta||0)));return true}
  step(dt){
   const d=Math.min(.05,Math.max(0,Number(dt)||0));this.time+=d;
   if(this.state==='flying'){
    this.velocity+=((this.target-this.height)*9-5.8*this.velocity)*d;
    this.height=Math.max(0,Math.min(10.2,this.height+this.velocity*d));
   }else if(this.state==='falling'){
    this.velocity-=16*d;this.height=Math.max(0,this.height+this.velocity*d);
    if(this.height===0){this.state='crash';this.velocity=0;this.time=0}
   }else if(this.state==='crash'&&this.time>=1.8)this.reset();
   return this.state;
  }
 }
 window.ZenHeroFlight=HeroFlight;
})();
