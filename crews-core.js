export const TEAM=[
 {name:'Volt',color:'#46e2b2',dark:'#184c42',spawn:[-72,72]},
 {name:'Atlas',color:'#ff9c49',dark:'#694022',spawn:[72,-72]},
 {name:'Éclipse',color:'#b292ff',dark:'#46326b',spawn:[-72,-72]}
];
export const GEAR={
 pulse:{name:'Pulse',damage:34,range:19,cooldown:.72,color:'#67f5dd'},
 arc:{name:'Blaster Arc',damage:24,range:25,cooldown:.37,color:'#8ec9ff'},
 nova:{name:'Canon Nova',damage:69,range:16,cooldown:1.55,color:'#ffb96b'},
 prism:{name:'Orbe Prismatique',damage:47,range:21,cooldown:1.00,color:'#d0abff'}
};
export const VEHICLES={
 scooter:{name:'Trottinette électrique',speed:14,accel:8,color:'#70e5ce',width:.50,length:1.55},
 hybrid:{name:'Moto hybride',speed:25,accel:6,color:'#4cb8ff',width:.76,length:2.40},
 essence:{name:'Moto essence',speed:29,accel:5,color:'#ff7b51',width:.79,length:2.45},
 supercar:{name:'Supercar Vortex',speed:36,accel:4,color:'#cbb5ff',width:1.95,length:4.30}
};
export const LANDMARKS=[
 {name:'Place centrale',x:0,z:0},{name:'Toits de Neon',x:-72,z:-72},
 {name:'Docks',x:72,z:-72},{name:'Parc des Vents',x:-72,z:72},{name:'Garage Est',x:72,z:72}
];
export const GRID=[-72,-36,0,36,72],BOUND=86;
export const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function cityBlocks(){
 const blocks=[];
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const x=(GRID[i]+GRID[i+1])/2,z=(GRID[j]+GRID[j+1])/2;
  const h=7+((i*17+j*11+3)%6)*3.1;
  blocks.push({x,z,w:19+(i+j)%3*2,d:19+(i*2+j)%3*2,h,index:blocks.length});
 }
 return blocks;
}
export class CrewGame{
 constructor({reward=()=>0,emit=()=>{},boost=1,random=Math.random}={}){
  this.reward=reward;this.emit=emit;this.boost=clamp(boost,1,2.4);this.random=random;this.blocks=cityBlocks();this.reset(0);
 }
 reset(team){
  this.team=clamp(team|0,0,2);this.elapsed=0;this.remaining=180;this.captured=0;this.tags=0;this.roundCoins=0;this.score=[0,0,0];this.result=null;this.hold=0;this.missions=[false,false,false];this.pulseCooldown=0;this.weapon="pulse";this.vehicle=null;this.vehicleVX=0;this.vehicleVZ=0;
  this.zones=LANDMARKS.map((a,i)=>({...a,id:i,owner:-1,claim:-1,progress:0,radius:8.5}));
  this.actors=[];this.spawnActor(this.team,true,0);
  for(let t=0;t<3;t++)for(let k=0;k<(t===this.team?2:3);k++)this.spawnActor(t,false,k+1);
  this.player=this.actors[0];
 }
 spawnActor(team,player,k){
  const [x,z]=TEAM[team].spawn,a={id:this.actors.length,team,player,x:x+(k?[-3,3,0][k-1]:0),z:z+(k?[-2,2,4][k-1]:0),vx:0,vz:0,yaw:0,hp:100,alive:true,dead:0,shield:2,cooldown:1.3+this.random(),route:null,goal:-1,think:0,walk:false};
  this.actors.push(a);return a;
 }
 blocked(x,z,r=.64){
  if(Math.abs(x)>BOUND-r||Math.abs(z)>BOUND-r)return true;
  return this.blocks.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
 }
 visible(a,b){
  const d=dist(a,b);for(let n=1;n<Math.ceil(d/2);n++){const q=n/Math.ceil(d/2);if(this.blocked(a.x+(b.x-a.x)*q,a.z+(b.z-a.z)*q,.15))return false}return true;
 }
 move(a,dx,dz,dt,r=.64){
  if(!a.alive)return;const x=a.x,z=a.z;
  if(!this.blocked(a.x+dx*dt,a.z,r))a.x+=dx*dt;
  if(!this.blocked(a.x,a.z+dz*dt,r))a.z+=dz*dt;
  a.vx=(a.x-x)/Math.max(dt,.001);a.vz=(a.z-z)/Math.max(dt,.001);a.walk=Math.hypot(a.vx,a.vz)>.1;
  if(a.walk)a.yaw=Math.atan2(a.vx,a.vz);
 }
 target(a,max=19){
  let best=null,dd=max;
  for(const b of this.actors)if(b.alive&&b.team!==a.team&&b.shield<=0){
   const d=dist(a,b);if(d<dd&&this.visible(a,b)){best=b;dd=d}
  }return best;
 }
 give(n,reason){
  let gain=0;try{gain=this.reward(n)||0}catch{}this.roundCoins+=gain;
  this.emit({type:'reward',gain,reason});return gain;
 }
 pulse(a=this.player){
  if(this.result||!a.alive||a.cooldown>0)return false;
  const gear=GEAR[this.weapon]||GEAR.pulse;
  a.cooldown=a.player?gear.cooldown:1.6+this.random()*.7;
  const b=this.target(a,a.player?gear.range:13);
  if(!b){if(a.player)this.emit({type:'miss',a});return false}
  if(!a.player||!this.vehicle)a.yaw=Math.atan2(b.x-a.x,b.z-a.z);
  b.hp=Math.max(0,b.hp-(a.player?Math.round(gear.damage*this.boost):13+Math.floor(this.random()*7)));
  this.emit({type:'pulse',a,b,color:a.player?gear.color:TEAM[a.team].color});
  if(b.hp<=0){
   b.alive=false;b.dead=4;b.walk=false;if(b.player){this.vehicle=null;this.vehicleVX=this.vehicleVZ=0;}
   this.emit({type:'tag',a,b});
   if(a.player){this.tags++;this.give(3,'Rival marqué');}
  }return true;
 }
 routeTo(a,z){
  const nodes=GRID.flatMap(x=>GRID.map(z=>({x,z})));
  const start=nodes.filter(n=>this.visible(a,n)).sort((u,v)=>dist(a,u)-dist(a,v))[0]||nodes.sort((u,v)=>dist(a,u)-dist(a,v))[0];
  const result=[start];let x=start.x,y=start.z;
  while(x!==z.x){x+=Math.sign(z.x-x)*36;result.push({x,z:y})}
  while(y!==z.z){y+=Math.sign(z.z-y)*36;result.push({x,z:y})}
  return result;
 }
 chooseZone(a){
  // spread squad members across districts and prefer nearby rivals/neutral territory
  const rank=this.zones.map(z=>{
   const friends=this.actors.filter(b=>b!==a&&b.team===a.team&&b.goal===z.id&&b.alive).length;
   return {z,value:dist(a,z)+(z.owner===a.team?210:0)+friends*55+(z.claim===a.team?-20:0)+this.random()*20}
  }).sort((u,v)=>u.value-v.value);
  const z=rank[0].z;a.goal=z.id;a.route=this.routeTo(a,z);a.think=48+this.random()*7;
 }
 updateBot(a,dt){
  if(!a.alive)return;
  a.think-=dt;
  const rival=this.target(a,13);
  if(rival&&a.cooldown<=0)this.pulse(a);
  if(a.think<=0||a.goal<0||!this.zones[a.goal]||(this.zones[a.goal].owner===a.team&&dist(a,this.zones[a.goal])<this.zones[a.goal].radius))this.chooseZone(a);
  const zone=this.zones[a.goal];
  // Hold a district while taking it, then find another.
  if(dist(a,zone)<zone.radius*.70&&zone.owner!==a.team){
   a.walk=false;return;
  }
  if(a.route?.length&&dist(a,a.route[0])<1.6)a.route.shift();
  const go=a.route?.[0]||zone;
  const dx=go.x-a.x,dz=go.z-a.z,d=Math.hypot(dx,dz);
  if(d<1){a.think=0;a.walk=false;return}
  const speed=4.2;
  this.move(a,dx/d*speed,dz/d*speed,dt);
 }
 updateZones(dt){
  for(const z of this.zones){
   const count=[0,0,0];
   for(const a of this.actors)if(a.alive&&dist(a,z)<z.radius)count[a.team]++;
   z.contested=count.filter(x=>x>0).length>1;
   if(z.contested)continue;
   const t=count.findIndex(x=>x>0);
   if(t<0){z.progress=Math.max(0,z.progress-dt*.035);if(z.progress===0)z.claim=-1;continue}
   if(t===z.owner){z.progress=Math.max(0,z.progress-dt*.4);if(z.progress===0)z.claim=-1;continue}
   if(z.claim!==t){z.claim=t;z.progress=0}
   const speed=.15+.045*Math.min(3,count[t]-1);
   z.progress=Math.min(1,z.progress+dt*speed);
   if(z.progress>=1){
    const was=z.owner;z.owner=t;z.progress=0;z.claim=-1;
    this.emit({type:'capture',z,t,was});
    if(t===this.team&&this.player.alive&&dist(this.player,z)<z.radius){this.captured++;this.give(15,z.name+' capturé')}
   }
  }
  this.score=[0,0,0];for(const z of this.zones)if(z.owner>=0)this.score[z.owner]++;
  this.hold=this.score[this.team]>=4?this.hold+dt:0;
 }
 equipWeapon(id){if(!Object.hasOwn(GEAR,id))return false;this.weapon=id;this.player.cooldown=0;return true}
 equipVehicle(id){
  if(id!==null&&!Object.hasOwn(VEHICLES,id))return false;
  this.vehicle=id;this.vehicleVX=this.vehicleVZ=0;return true;
 }
 updateMissions(){
  const rules=[this.captured>=1,this.tags>=3,this.score[this.team]>=3];
  ['Premier territoire','Marque 3 rivaux','Contrôle 3 quartiers'].forEach((name,i)=>{if(rules[i]&&!this.missions[i]){this.missions[i]=true;this.give([25,30,50][i],name)}});
 }
 finish(){
  if(this.result)return;
  const best=Math.max(...this.score),won=this.score[this.team]===best&&this.score.filter(x=>x===best).length===1,tie=this.score[this.team]===best&&!won;
  this.result={won,tie,score:[...this.score]};this.give(won?100:tie?45:20,won?'Victoire du crew':tie?'Égalité':'Partie terminée');this.emit({type:'finish',result:this.result});
 }
 step(dt,input={}){
  if(this.result)return;dt=clamp(Number(dt)||0,0,.1);this.elapsed+=dt;this.remaining=Math.max(0,this.remaining-dt);
  for(const a of this.actors){
   a.cooldown=Math.max(0,a.cooldown-dt);a.shield=Math.max(0,a.shield-dt);
   if(!a.alive){a.dead-=dt;if(a.dead<=0){
    const [x,z]=TEAM[a.team].spawn;a.x=x;a.z=z;a.hp=100;a.alive=true;a.shield=3;a.cooldown=.7;a.route=null;a.goal=-1;a.think=0;this.emit({type:'respawn',a});
   }continue}
   if(a.player){const dx=Number(input.x)||0,dz=Number(input.z)||0,d=Math.max(1,Math.hypot(dx,dz)),v=VEHICLES[this.vehicle],speed=v?v.speed:(input.run?8.8:5.7)*Math.min(1.5,Math.sqrt(this.boost));
    if(v){const f=1-Math.exp(-dt*v.accel);this.vehicleVX+=(dx/d*speed-this.vehicleVX)*f;this.vehicleVZ+=(dz/d*speed-this.vehicleVZ)*f;this.move(a,this.vehicleVX,this.vehicleVZ,dt,v.width/2+.24);if(Math.abs(a.vx)<.05)this.vehicleVX=0;if(Math.abs(a.vz)<.05)this.vehicleVZ=0;}
    else this.move(a,dx/d*speed,dz/d*speed,dt);
    if(input.fire)this.pulse(a)}
   else this.updateBot(a,dt);
  }
  this.updateZones(dt);this.updateMissions();if(this.remaining<=0||this.hold>=5)this.finish();
 }
}
