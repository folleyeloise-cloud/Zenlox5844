// Voltige uses metres/seconds and small physics substeps. No hover without thrust.
export const GRAVITY=16;
export const TERMINAL=38;
export const MAX_ASCENT=19;
export function fallingVelocity(v,dt,descending=false){
 return Math.max(descending?-45:-TERMINAL,v-(descending?GRAVITY+12:GRAVITY)*dt);
}
export function verticalStep(y,vy,dt,floor,ceiling,{lift=false,descending=false,launch=false}={}){
 const grounded=y<=floor+.075;
 if(descending){vy=fallingVelocity(vy,dt,true)}
 else if(lift){
  if(launch&&grounded)vy=Math.max(vy,6.2);
  // Continual thrust gradually reaches cruising ascent; releasing it preserves momentum.
  vy+= (MAX_ASCENT-vy)*(1-Math.exp(-dt*5.8));
 }else vy=fallingVelocity(vy,dt);
 const proposed=y+vy*dt;
 let impact=0;
 if(proposed<=floor){
  if(y>floor+.0001&&vy<0)impact=-vy;
  y=floor;vy=0;
 }else if(proposed>=ceiling){y=ceiling;vy=Math.min(0,vy)}
 else y=proposed;
 return {y,vy,impact,grounded:y<=floor+.075};
}
