export const CLASSES={
 ninja:{name:'Ninja des éléments',color:'#63dcff',skills:[
  {id:'comet',name:'Comète azur',desc:'Projectile d’énergie à longue portée',kind:'shot',color:'#4ee6ff',cost:12,cd:1.6,dmg:21,range:21},
  {id:'embers',name:'Souffle de braises',desc:'Cône de feu devant toi',kind:'cone',color:'#ff9a42',cost:19,cd:4,dmg:32,range:8},
  {id:'thunder',name:'Foudre filante',desc:'Bond éclair vers un rival',kind:'dash',color:'#d4f5ff',cost:18,cd:3.5,dmg:28,range:15},
  {id:'wind',name:'Triple rafale',desc:'Trois disques de vent',kind:'spread',color:'#a7ffcc',cost:17,cd:3,dmg:12,range:19},
  {id:'echo',name:'Écho d’ombre',desc:'Un double attire les rivaux pendant 6 s',kind:'decoy',color:'#b6a2ff',cost:20,cd:7},
  {id:'crystal',name:'Prison de cristal',desc:'Immobilise les rivaux autour de toi',kind:'freeze',color:'#b5edff',cost:24,cd:7,dmg:12,range:6},
  {id:'moon',name:'Dôme lunaire',desc:'Bouclier pendant 4 s',kind:'shield',color:'#67baff',cost:20,cd:9},
  {id:'celestial',name:'Éveil céleste',desc:'Aura et puissance renforcées pendant 10 s',kind:'transform',color:'#f9e48a',cost:45,cd:25}
 ]},
 mech:{name:'Spectre mécanique',color:'#ff8d63',skills:[
  {id:'arc',name:'Arc tranchant',desc:'Double lame d’énergie de mêlée',kind:'melee',color:'#ff916c',cost:9,cd:1.1,dmg:24,range:3.3},
  {id:'disc',name:'Disque orbital',desc:'Disque magnétique lancé à distance',kind:'shot',color:'#ffbf5d',cost:13,cd:2,dmg:24,range:22},
  {id:'cable',name:'Câble aimanté',desc:'Attire et étourdit un rival',kind:'pull',color:'#c6adff',cost:16,cd:4.5,dmg:15,range:15},
  {id:'piston',name:'Impact de piston',desc:'Onde de choc circulaire',kind:'blast',color:'#ffac70',cost:22,cd:5,dmg:35,range:6},
  {id:'storm',name:'Tempête d’acier',desc:'Trois salves de lames d’énergie',kind:'storm',color:'#e4eeff',cost:27,cd:6,dmg:15,range:7},
  {id:'repair',name:'Réparation',desc:'Récupère 35 points de vie',kind:'heal',color:'#8fffc1',cost:25,cd:12},
  {id:'armor',name:'Blindage ionique',desc:'Bouclier pendant 4 s',kind:'shield',color:'#ffbe76',cost:20,cd:9},
  {id:'overdrive',name:'Surcharge',desc:'Armure et puissance renforcées pendant 10 s',kind:'transform',color:'#ff5f79',cost:45,cd:25}
 ]}
};
export const BASIC={id:'basic',name:'Frappe',kind:'melee',color:'#fff1d2',cost:0,cd:.48,dmg:13,range:2.6};
export const LIMIT=18, clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const dir=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export class Battle{
 constructor({emit=()=>{},reward=()=>0}={}){this.emit=emit;this.reward=reward;this.reset('ninja','duel')}
 reset(family,mode){this.family=Object.hasOwn(CLASSES,family)?family:'ninja';this.mode=['duel','waves','training'].includes(mode)?mode:'duel';this.time=0;this.wave=1;this.state='playing';this.coins=0;this.kills=0;this.uid=0;this.projectiles=[];this.pending=[];this.decoy=null;this.cool={};this.p={x:0,z:5,angle:Math.PI,hp:100,max:100,energy:100,shield:0,transform:0,dodge:0,anim:0,kind:'',moving:false,guard:false};this.enemies=[];this.spawn();this.emit({type:'reset'})}
 spawn(){const count=this.mode==='waves'?Math.min(this.wave+1,4):this.mode==='training'?3:1;this.enemies=Array.from({length:count},(_,i)=>{const a=Math.PI+(i-(count-1)/2)*.75;const boss=this.mode==='waves'&&this.wave===5&&i===0;let max=this.mode==='training'?100:boss?240:this.mode==='duel'?145:65+this.wave*9;return{id:++this.uid,x:Math.sin(a)*8,z:Math.cos(a)*8,angle:0,hp:max,max,boss,stun:0,hit:0,cd:1+i*.7,anim:0,kind:'',moving:false}});this.emit({type:'wave',wave:this.wave})}
 target(max=Infinity){return this.enemies.filter(e=>e.hp>0&&dist(this.p,e)<=max).sort((a,b)=>dist(this.p,a)-dist(this.p,b))[0]||null}
 skill(id){return id==='basic'?BASIC:CLASSES[this.family].skills.find(s=>s.id===id)}
 ready(id){const s=this.skill(id);return !!s&&this.state==='playing'&&!(this.cool[id]>0)&&this.p.energy>=s.cost}
 fx(kind,a,b,color,extra={}){this.emit({type:'fx',kind,a:{x:a.x,z:a.z},b:b?{x:b.x,z:b.z}:null,color,...extra})}
 hit(e,n,skill){if(e.hp<=0)return;const damage=Math.round(n*(this.p.transform>0?1.45:1));e.hp=Math.max(0,e.hp-damage);e.hit=.22;this.emit({type:'damage',enemy:e.id,damage,x:e.x,z:e.z,color:skill.color});if(!e.hp){this.kills++;if(this.mode==='training'){e.stun=1.6;return}const gain=this.reward(e.boss?45:12)||0;this.coins+=Math.max(0,gain);}}
 hurt(n){const p=this.p;if(p.dodge>0)return;if(p.guard)n*=.32;if(p.shield>0)n*=.22;if(p.transform>0)n*=.85;p.hp=Math.max(0,p.hp-Math.max(1,Math.round(n)));p.hit=.22;this.emit({type:'hurt',hp:p.hp});if(!p.hp){this.state='lost';this.emit({type:'finish',won:false})}}
 shoot(s,angle){const p=this.p;this.projectiles.push({x:p.x+Math.sin(angle)*.65,z:p.z+Math.cos(angle)*.65,angle,travel:0,range:s.range,s,speed:s.id==='disc'?16:24,id:++this.uid});}
 cast(id){
  if(!this.ready(id))return false;
  const p=this.p,s=this.skill(id),t=this.target(s.range||20);
  if(['melee','dash','pull','shot','spread','cone'].includes(s.kind)&&t)p.angle=dir(p,t);
  this.cool[id]=s.cd;p.energy-=s.cost;p.anim=s.kind==='transform'?.9:.42;p.kind=s.kind;this.emit({type:'cast',skill:s});
  const near=(r)=>this.enemies.filter(e=>e.hp>0&&dist(p,e)<=r);
  const area=(r,n,stun=0)=>{for(const e of near(r)){this.hit(e,n,s);e.stun=Math.max(e.stun,stun)}};
  switch(s.kind){
   case 'melee':for(const e of near(s.range))if(Math.abs(wrap(dir(p,e)-p.angle))<1.3)this.hit(e,s.dmg,s);this.fx('slash',p,null,s.color,{angle:p.angle,range:s.range});break;
   case 'shot':this.shoot(s,p.angle);break;
   case 'spread':for(const a of [-.23,0,.23])this.shoot(s,p.angle+a);break;
   case 'cone':for(const e of near(s.range))if(Math.abs(wrap(dir(p,e)-p.angle))<.8)this.hit(e,s.dmg,s);this.fx('cone',p,null,s.color,{angle:p.angle,range:s.range});break;
   case 'dash':{const start={...p};const length=t?Math.max(0,dist(p,t)-1.2):6;p.x=clamp(p.x+Math.sin(p.angle)*length,-LIMIT,LIMIT);p.z=clamp(p.z+Math.cos(p.angle)*length,-LIMIT,LIMIT);if(t){this.hit(t,s.dmg,s);t.stun=.5}this.fx('beam',start,p,s.color);break}
   case 'pull':if(t){const from={...t};t.x=clamp(p.x+Math.sin(p.angle)*1.8,-LIMIT,LIMIT);t.z=clamp(p.z+Math.cos(p.angle)*1.8,-LIMIT,LIMIT);t.stun=1.5;this.hit(t,s.dmg,s);this.fx('beam',from,p,s.color)}else this.fx('beam',p,{x:p.x+Math.sin(p.angle)*s.range,z:p.z+Math.cos(p.angle)*s.range},s.color);break;
   case 'blast':area(s.range,s.dmg,.5);this.fx('ring',p,null,s.color,{range:s.range});break;
   case 'storm':for(let i=0;i<3;i++)this.pending.push({at:this.time+i*.3,s});break;
   case 'freeze':area(s.range,s.dmg,3);this.fx('crystal',p,null,s.color,{range:s.range});break;
   case 'decoy':this.decoy={x:clamp(p.x+Math.sin(p.angle)*4,-LIMIT,LIMIT),z:clamp(p.z+Math.cos(p.angle)*4,-LIMIT,LIMIT),angle:p.angle,time:6};this.fx('ring',this.decoy,null,s.color,{range:2});break;
   case 'heal':p.hp=Math.min(p.max,p.hp+35);this.fx('heal',p,null,s.color,{range:1.6});break;
   case 'shield':p.shield=4;this.fx('ring',p,null,s.color,{range:2});break;
   case 'transform':p.transform=10;this.fx('transform',p,null,s.color,{range:4});break;
  }
  return true;
 }
 dodge(x,z){const p=this.p;if(this.state!=='playing'||this.cool.dodge>0||p.energy<10)return false;const a=Math.hypot(x,z)>.1?Math.atan2(x,z):p.angle;const old={...p};p.x=clamp(p.x+Math.sin(a)*4,-LIMIT,LIMIT);p.z=clamp(p.z+Math.cos(a)*4,-LIMIT,LIMIT);p.dodge=.6;p.energy-=10;this.cool.dodge=2.2;p.anim=.3;p.kind='dash';this.fx('beam',old,p,'#e4faff');return true}
 step(dt,input={}){
  if(this.state!=='playing')return;dt=clamp(dt,0,.05);this.time+=dt;const p=this.p;
  for(const k of Object.keys(this.cool))this.cool[k]=Math.max(0,this.cool[k]-dt);
  for(const k of ['shield','transform','dodge','anim','hit'])p[k]=Math.max(0,(p[k]||0)-dt);
  p.guard=!!input.guard;p.energy=Math.min(100,p.energy+dt*(p.guard?6:11));
  let x=Number(input.x)||0,z=Number(input.z)||0,len=Math.hypot(x,z);if(len>1){x/=len;z/=len;len=1}
  p.moving=len>.08;if(p.moving){if(p.anim<=0)p.angle=Math.atan2(x,z);const speed=(p.transform>0?6.6:5)*(p.guard?.44:1);p.x=clamp(p.x+x*speed*dt,-LIMIT,LIMIT);p.z=clamp(p.z+z*speed*dt,-LIMIT,LIMIT)}
  if(this.decoy){this.decoy.time-=dt;if(this.decoy.time<=0)this.decoy=null}
  for(const q of this.pending.filter(q=>q.at<=this.time)){for(const e of this.enemies)if(e.hp>0&&dist(p,e)<=q.s.range)this.hit(e,q.s.dmg,q.s);this.fx('ring',p,null,q.s.color,{range:q.s.range})}this.pending=this.pending.filter(q=>q.at>this.time);
  for(const q of this.projectiles){const dx=Math.sin(q.angle)*q.speed*dt,dz=Math.cos(q.angle)*q.speed*dt,prev={x:q.x,z:q.z};q.x+=dx;q.z+=dz;q.travel+=q.speed*dt;const e=this.enemies.find(e=>e.hp>0&&Math.min(dist(q,e),dist(prev,e),Math.hypot((q.x+prev.x)/2-e.x,(q.z+prev.z)/2-e.z))<.9);if(e){this.hit(e,q.s.dmg,q.s);this.fx('ring',e,null,q.s.color,{range:1.25});q.dead=true}if(q.travel>=q.range||Math.abs(q.x)>LIMIT+4||Math.abs(q.z)>LIMIT+4)q.dead=true}
  this.projectiles=this.projectiles.filter(q=>!q.dead);
  for(const e of this.enemies){
   e.hit=Math.max(0,e.hit-dt);e.stun=Math.max(0,e.stun-dt);e.anim=Math.max(0,e.anim-dt);e.cd=Math.max(0,e.cd-dt);e.moving=false;
   if(e.hp<=0){if(this.mode==='training'&&e.stun<=0)e.hp=e.max;continue}if(this.mode==='training'||e.stun>0)continue;
   const target=this.decoy||p,d=dist(e,target);e.angle=dir(e,target);
   if(d>2.0){e.moving=true;const v=(e.boss?3.5:2.45+this.wave*.15)*dt;e.x+=Math.sin(e.angle)*v;e.z+=Math.cos(e.angle)*v;for(const o of this.enemies)if(o!==e&&o.hp>0){const dd=dist(e,o);if(dd<1.1&&dd>.001){e.x+=(e.x-o.x)/dd*.7*dt;e.z+=(e.z-o.z)/dd*.7*dt}}}
   else if(e.cd<=0){e.cd=e.boss?1.0:1.55;e.anim=.36;e.kind='melee';this.fx('slash',e,null,'#ff5773',{angle:e.angle,range:2.2});if(!this.decoy)this.hurt(e.boss?16:9+this.wave);}
  }
  if(this.state!=='playing')return;
  if(this.mode!=='training'&&this.enemies.every(e=>!e.hp)){if(this.mode==='waves'&&this.wave<5){this.wave++;p.hp=Math.min(100,p.hp+22);p.energy=100;this.projectiles=[];this.pending=[];this.spawn()}else{this.state='won';const gain=this.reward(this.mode==='waves'?100:35)||0;this.coins+=Math.max(0,gain);this.emit({type:'finish',won:true})}}
 }
}
