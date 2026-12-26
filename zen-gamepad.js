(function(){
 'use strict';
 const DEAD=.18;
 const finite=v=>Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0;
 function radial(a,b){
  a=finite(a);b=finite(b);const n=Math.hypot(a,b);
  if(n<=DEAD)return [0,0];
  const m=Math.min(1,(n-DEAD)/(1-DEAD))/n;
  return [a*m,b*m];
 }
 let native=false,axes=[0,0,0,0],triggers=[0,0],nativeButtons=new Array(17).fill(false),last=new Array(17).fill(false);
 function nativeAxes(x,y,rx,ry,lt=0,rt=0){native=true;axes=[x,y,rx,ry];triggers=[lt,rt]}
 function nativeButton(i,on){if(Number.isInteger(i)&&i>=0&&i<17){native=true;nativeButtons[i]=!!on}}
 function clear(){native=false;axes=[0,0,0,0];triggers=[0,0];nativeButtons.fill(false);last.fill(false)}
 function read(active=true){
  let a=axes,b=nativeButtons.slice(),connected=native;
  if(native){b[6] ||= triggers[0]>.4;b[7] ||= triggers[1]>.4}
  else{
   a=[];b=new Array(17).fill(false);
   try{const p=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected!==false&&p?.axes?.length>=2);
    if(p){connected=true;a=p.axes;b=b.map((_,i)=>!!(p.buttons?.[i]?.pressed||p.buttons?.[i]?.value>.45));}}
   catch{}
  }
  const [x,y]=radial(a[0],a[1]),[rx,ry]=radial(a[2],a[3]),pressed=b.map((on,i)=>on&&!last[i]);last=b.slice();
  if(!active||document.hidden)return {x:0,y:0,rx:0,ry:0,buttons:new Array(17).fill(false),pressed:new Array(17).fill(false),connected};
  return {x,y,rx,ry,buttons:b,pressed,connected};
 }
 window.ZenGamepad={read,nativeAxes,nativeButton,clear,radial};
 addEventListener('blur',clear);addEventListener('gamepaddisconnected',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
})();
