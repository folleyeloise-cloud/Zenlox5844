import {TEAM} from './crews-core.js?v=1';
export {TEAM};
/** Two friendly local NPCs in Motion Park; they share Crew District's team choice. */
export class MotionCrew{
 constructor(T,scene,player){
  this.T=T;this.scene=scene;this.player=player;this.enabled=false;this.team=0;this.members=[];this.clock=0;
  this.shirts=TEAM.map(v=>new T.MeshStandardMaterial({color:v.color,roughness:.72}));
  this.pants=TEAM.map(v=>new T.MeshStandardMaterial({color:v.dark,roughness:.85}));
  this.skin=[0xd6a082,0x966347].map(color=>new T.MeshStandardMaterial({color,roughness:.73}));
  this.dark=new T.MeshStandardMaterial({color:0x202c34,roughness:.8});
  this.shoes=new T.MeshStandardMaterial({color:0xe6efe8,roughness:.7});
  this.rings=TEAM.map(v=>new T.MeshBasicMaterial({color:v.color,transparent:true,opacity:.8,side:T.DoubleSide}));
  this.box=new T.BoxGeometry(1,1,1);this.round=new T.SphereGeometry(1,16,10);this.cylinder=new T.CylinderGeometry(1,1,1,12);
  for(let i=0;i<2;i++)this.members.push(this.build(i));
  this.setEnabled(false);
 }
 build(index){
  const T=this.T,g=new T.Group();this.scene.add(g);
  const grp=(p,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);p.add(a);return a};
  const m=(p,geo,mat,x,y,z,sx,sy,sz)=>{const a=new T.Mesh(geo,mat);a.position.set(x,y,z);a.scale.set(sx,sy,sz);a.castShadow=true;a.receiveShadow=true;p.add(a);return a};
  const body=grp(g,0,.92,0),shirt=this.shirts[0],pants=this.pants[0],skin=this.skin[index],colors=[];
  colors.push([m(body,this.round,pants,0,.035,0,.23,.17,.14),'pants']);
  colors.push([m(body,this.round,shirt,0,.32,0,.27,.34,.15),'shirt']);
  colors.push([m(body,this.box,shirt,0,.47,0,.46,.18,.27),'shirt']);
  m(body,this.cylinder,skin,0,.635,0,.062,.105,.062);
  const head=grp(body,0,.81,.005);
  m(head,this.round,skin,0,0,0,.116,.147,.108);
  m(head,this.round,this.dark,0,.079,-.008,.123,.082,.112);
  if(index===1)m(head,this.box,this.dark,0,.058,.068,.25,.026,.13);
  for(const s of [-1,1])m(head,this.round,this.dark,s*.040,.015,.099,.014,.010,.008);
  const limbs=[];
  for(const s of [-1,1]){
   const hip=grp(body,s*.132,-.025,0),knee=grp(hip,0,-.415,0),arm=grp(body,s*.268,.47,0),elbow=grp(arm,0,-.265,0);
   colors.push([m(hip,this.round,pants,0,-.21,0,.105,.245,.102),'pants']);
   colors.push([m(knee,this.round,pants,0,-.20,0,.077,.235,.079),'pants']);
   m(knee,this.round,this.shoes,0,-.427,.053,.086,.055,.16);
   colors.push([m(arm,this.round,shirt,0,-.13,0,.088,.172,.087),'shirt']);
   colors.push([m(elbow,this.round,shirt,0,-.13,0,.067,.153,.067),'shirt']);
   m(elbow,this.round,skin,0,-.27,0,.052,.082,.042);limbs.push({s,hip,knee,arm,elbow});
  }
  const ring=m(g,new T.RingGeometry(.54,.62,32),this.rings[0],0,.042,0,1,1,1);ring.rotation.x=-Math.PI/2;ring.castShadow=false;ring.receiveShadow=false;
  return {g,body,limbs,colors,ring,phase:index*.75,initialized:false};
 }
 setTeam(team){
  this.team=Number.isInteger(team)&&TEAM[team]?team:0;
  for(const b of this.members){for(const [mesh,kind] of b.colors)mesh.material=kind==='shirt'?this.shirts[this.team]:this.pants[this.team];b.ring.material=this.rings[this.team]}
 }
 setEnabled(enabled){
  this.enabled=!!enabled;
  if(!this.enabled)for(const b of this.members){b.g.visible=false;b.initialized=false}
 }
 update(dt,playing){
  this.clock+=dt;const active=this.enabled&&playing,p=this.player.position,yaw=this.player.rotation.y;
  for(let i=0;i<this.members.length;i++){
   const a=this.members[i];a.g.visible=active;
   if(!active){a.initialized=false;continue}
   const side=i===0?-1:1,ox=side*1.65,oz=-2.3-(i===0?0:.45),x=this.T.MathUtils.clamp(p.x+ox*Math.cos(yaw)+oz*Math.sin(yaw),-39,39),z=this.T.MathUtils.clamp(p.z-ox*Math.sin(yaw)+oz*Math.cos(yaw),-39,39);
   if(!a.initialized||Math.hypot(a.g.position.x-x,a.g.position.z-z)>24){a.g.position.set(x,.04,z);a.g.rotation.y=yaw;a.initialized=true}
   let dx=x-a.g.position.x,dz=z-a.g.position.z,d=Math.hypot(dx,dz),speed=Math.min(19,d*3.5);
   if(d>.15){const step=Math.min(d,speed*dt);a.g.position.x+=dx/d*step;a.g.position.z+=dz/d*step;const wanted=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(wanted-a.g.rotation.y),Math.cos(wanted-a.g.rotation.y));a.g.rotation.y+=delta*(1-Math.exp(-dt*10))}
   else{const delta=Math.atan2(Math.sin(yaw-a.g.rotation.y),Math.cos(yaw-a.g.rotation.y));a.g.rotation.y+=delta*(1-Math.exp(-dt*5))}
   const move=this.T.MathUtils.clamp(speed/4.5,0,1);a.phase+=dt*(6+Math.min(10,speed));const w=Math.sin(a.phase)*.65*move;
   a.body.position.y=.92+Math.abs(w)*.055;a.body.rotation.x=.10*move;
   for(const l of a.limbs){l.hip.rotation.x=w*l.s;l.knee.rotation.x=Math.max(0,-w*l.s)*.75;l.arm.rotation.x=-w*l.s;l.elbow.rotation.x=-.25-.35*move}
  }
 }
}
