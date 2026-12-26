import {Battle,CLASSES,BASIC,LIMIT,dist} from './battle-core.js?v=1';
const $=id=>document.getElementById(id);
$('retry').onclick=()=>location.reload();
async function load(){
 let T;try{T=await import('./three-local.module.js')}catch{try{T=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js')}catch{T=await import('https://unpkg.com/three@0.160.0/build/three.module.js')}}
 const Z=window.ZenProfile,K=window.ZenKit,profile=Z.get();
 const renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.6,window.devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene();scene.background=new T.Color('#7b8298');scene.fog=new T.FogExp2('#7b8298',.012);
 const camera=new T.PerspectiveCamera(54,1,.1,140);
 const light=new T.DirectionalLight('#fff0dc',2.8);light.position.set(-15,25,10);light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.left=-21;light.shadow.camera.right=21;light.shadow.camera.top=21;light.shadow.camera.bottom=-21;light.shadow.camera.far=75;light.shadow.normalBias=.026;scene.add(light,light.target,new T.HemisphereLight('#d6e8ff','#39384d',2.1));
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.8,...extra});
 const geo={box:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(1,14,10),cyl:new T.CylinderGeometry(1,1,1,16),oct:new T.OctahedronGeometry(1),ring:new T.RingGeometry(.87,1,64),torus:new T.TorusGeometry(1,.08,8,36),blade:new T.BoxGeometry(.11,.7,.18)};
 const ground=mat('#3f485c'),stone=mat('#555c6d'),dark=mat('#232a43'),tile=mat('#667188'),trim=mat('#9bacb9'),glow=mat('#86e2ef',{emissive:'#5ed5ff',emissiveIntensity:1.6}),bronze=mat('#a88372'),metal=mat('#8392a5',{metalness:.65,roughness:.31}),black=mat('#1f2938',{metalness:.45,roughness:.48});
 function mesh(parent,g,m,x=0,y=0,z=0,sx=1,sy=1,sz=1,cast=false){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o}
 function box(parent,m,x,y,z,w,h,d,cast=false){return mesh(parent,geo.box,m,x,y,z,w,h,d,cast)}
 function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
 function ring(parent,m,x,z,r,y=.04){let o=mesh(parent,geo.ring,m,x,y,z,r,r,1);o.rotation.x=-Math.PI/2;return o}
 box(scene,ground,0,-.17,0,85,.30,85);
 box(scene,stone,0,-.08,0,39,.2,39);
 for(let x=-18;x<=18;x+=4)for(let z=-18;z<=18;z+=4)box(scene,(x+z)%8===0?stone:tile,x,.035,z,3.94,.04,3.94);
 const rim=mat('#9bb5c7',{emissive:'#1f4a66',emissiveIntensity:.8});for(let r of [4,10,17])ring(scene,rim,0,0,r,.067).scale.set(r,r,1);
 for(let i=0;i<16;i++){const a=i*Math.PI/8,x=Math.sin(a)*16,z=Math.cos(a)*16;const o=box(scene,glow,x,.09,z,.15,.035,1.1);o.rotation.y=a;}
 // Original arena: split monolithic gates, crystalline lights and distant mesa silhouettes.
 for(let i=0;i<4;i++){const a=i*Math.PI/2,g=group(scene,Math.sin(a)*21,0,Math.cos(a)*21);g.rotation.y=a;box(g,dark,0,.33,0,39,.65,1.3,true);for(let x of [-15,-8,8,15]){box(g,stone,x,2.1,0,2.0,4.2,1.8,true);box(g,dark,x,4.35,0,2.55,.5,2.3,true);box(g,glow,x,2.45,-.94,.25,2.8,.07);box(g,bronze,x,.7,0,2.6,.3,2.2)}for(let x of [-3.6,3.6]){box(g,dark,x,3,0,2.4,6,2.2,true);box(g,trim,x,4.8,0,2.75,.28,2.6,true);mesh(g,geo.oct,glow,x,6.6,0,.58,1.05,.58,true)}box(g,stone,0,6.2,0,9.5,.75,2.2,true);}
 for(let i=0;i<32;i++){const a=i*2.39996,r=34+(i%4)*4,h=3+(i*7%13);const g=group(scene,Math.sin(a)*r,0,Math.cos(a)*r);g.rotation.y=a;box(g,i%2?stone:dark,0,h/2,0,3+(i%3),h,4,true);box(g,stone,0,h+.25,0,3.5+(i%3),.5,4.6);if(i%3===0)mesh(g,geo.oct,rim,0,h+1,0,.4,.8,.4)}
 const athlete=window.zenAthlete(T,scene,renderer,profile);
 const player=athlete.root;const auraMat=new T.MeshBasicMaterial({color:'#78f4ff',transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide});
 const aura=ring(player,auraMat,0,0,1.05,.09);aura.visible=false;
 const dome=mesh(player,geo.sphere,new T.MeshBasicMaterial({color:'#83d9ff',transparent:true,opacity:.10,depthWrite:false,wireframe:true}),0,1,0,1.18,1.29,1.18);dome.visible=false;
 // Wrist-mounted energy rotors are deliberately a different design from anime characters.
 const armPlates=[],blades=[];for(const r of athlete.rigs){let g=group(r.elbow,0,-.15,0);box(g,black,0,0,0,.17,.27,.15);box(g,metal,r.s*.075,0,0,.10,.26,.18);box(g,glow,0,-.025,.082,.08,.19,.035);let b=group(g,r.s*.13,-.12,0);let disk=mesh(b,geo.torus,rim,0,-.13,0,.23,.23,.23);disk.rotation.y=Math.PI/2;box(b,glow,0,-.34,0,.09,.43,.075);box(b,metal,0,-.23,-.055,.10,.72,.10);g.visible=false;armPlates.push(g);blades.push(b)}
 const halo=group(player,0,1.9,0);let h1=mesh(halo,geo.torus,glow,0,0,0,.64,.64,.64);h1.rotation.x=Math.PI/2;let h2=mesh(halo,geo.torus,glow,0,-.45,0,.85,.85,.85);h2.rotation.x=Math.PI/2;halo.visible=false;
 const npcs=new Map();const npcSkin=mat('#c5a890'),npcCloth=mat('#603340'),npcArmor=mat('#302d46'),npcEm=mat('#ff7992',{emissive:'#fe577a',emissiveIntensity:.9});
 function makeNPC(isDecoy=false){const root=group(scene);const body=group(root,0,.78,0);const cloth=isDecoy?mat('#796ac1',{transparent:true,opacity:.62}):npcCloth;box(body,cloth,0,.30,0,.42,.55,.26,true);box(body,npcArmor,0,.44,0,.51,.19,.31,true);mesh(body,geo.sphere,isDecoy?cloth:npcSkin,0,.74,0,.16,.20,.16,true);box(body,npcArmor,0,.77,.06,.33,.13,.24,true);box(body,isDecoy?glow:npcEm,0,.78,.189,.23,.035,.02);const legs=[],arms=[];for(const s of [-1,1]){const hip=group(body,s*.13,.01,0);box(hip,npcArmor,0,-.19,0,.15,.38,.16,true);box(hip,cloth,0,-.50,0,.13,.29,.15,true);box(hip,npcArmor,0,-.68,.06,.18,.13,.26,true);legs.push(hip);const arm=group(body,s*.30,.49,0);box(arm,cloth,0,-.17,0,.15,.32,.15,true);box(arm,npcArmor,0,-.44,0,.14,.25,.16,true);box(arm,isDecoy?glow:npcSkin,0,-.58,0,.105,.13,.11,true);arms.push(arm)}
 let marker=ring(root,new T.MeshBasicMaterial({color:isDecoy?'#bdadff':'#fa7189',transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide}),0,0,.65,.065);
 const bar=group(root,0,1.91,0);box(bar,dark,0,0,0,.86,.10,.035);let fill=box(bar,npcEm,0,0,.025,.81,.065,.035);bar.visible=!isDecoy;return{root,body,arms,legs,marker,bar,fill}}
 const ghost=makeNPC(true);ghost.root.visible=false;
 const effects=[],shots=new Map(),floaters=[];
 const toast=$('toast');let lastToast=0,game,menu=true,started=false,family=Z.read('zenRiftFamily','ninja'),mode='duel',phase=0,uiTime=0,jx=0,jz=0,padId=null,guard=false,held=false,orbit=0,drag=null;
 const keys=new Set();family=Object.hasOwn(CLASSES,family)?family:'ninja';
 function notify(s){toast.textContent=s;lastToast=performance.now()+2400}
 function fxMaterial(color,opacity=.82){return new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide})}
 function effect(e){
  const g=group(scene,e.a.x,.07,e.a.z),m=fxMaterial(e.color),range=e.range||3;let life=.48;
  if(e.kind==='beam'){const a=new T.Vector3(0,1,0),b=new T.Vector3(e.b.x-e.a.x,1,e.b.z-e.a.z);const mid=a.clone().add(b).multiplyScalar(.5);const l=mesh(g,geo.cyl,m,mid.x,mid.y,mid.z,.075,a.distanceTo(b),.075);if(a.distanceTo(b)>.001)l.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());for(let i=0;i<5;i++){const s=mesh(g,geo.oct,m,(b.x*i/4),1.1+(i%2)*.3,b.z*i/4,.17,.22,.17);s.rotation.z=i*.65}}
  else if(e.kind==='slash'){const arc=new T.TorusGeometry(range*.58,.07,8,32,1.9);const o=mesh(g,arc,m,Math.sin(e.angle)*.47,.85,Math.cos(e.angle)*.47,1,1,1);o.rotation.set(Math.PI/2,0,-e.angle-.2);g.rotation.y=0;life=.27;}
  else if(e.kind==='cone'){for(let i=0;i<18;i++){let a=e.angle+(i%5-2)*.23,length=1+(i*7%13)/13*range*.82;let node=mesh(g,geo.oct,m,Math.sin(a)*length,.45+(i%4)*.23,Math.cos(a)*length,.28,.56,.31);node.rotation.set(i*.3,i*.7,i*.4)}life=.65}
  else if(e.kind==='crystal'){for(let i=0;i<12;i++){const a=i*2.399,r=1.3+(i%4)/4*range*.75;mesh(g,geo.oct,m,Math.sin(a)*r,.7,Math.cos(a)*r,.26,.85,.26)}ring(g,m,0,0,range,.06);life=1.5}
  else {ring(g,m,0,0,range,.045);if(e.kind==='transform'||e.kind==='heal'){for(let i=0;i<12;i++){const a=i*Math.PI/6;mesh(g,geo.oct,m,Math.sin(a)*range*.45,.45+i%3*.55,Math.cos(a)*range*.45,.1,.28,.1)}life=.9}}
  effects.push({g,m,life,age:0,kind:e.kind});
 }
 function event(e){
  if(e.type==='fx')effect(e);
  if(e.type==='damage'){floaters.push({x:e.x,z:e.z,life:.8,damage:e.damage,color:e.color,el:document.createElement('span')});const f=floaters.at(-1);f.el.textContent='−'+e.damage;Object.assign(f.el.style,{position:'absolute',color:e.color,fontWeight:'900',textShadow:'0 2px 4px #000',pointerEvents:'none',zIndex:'3'});$('stage').append(f.el)}
  if(e.type==='hurt')$('damage').style.opacity='.6';
  if(e.type==='cast')notify(e.skill.name);
  if(e.type==='wave'&&started)notify('Vague '+e.wave+' / 5');
  if(e.type==='finish'){neutral();$('finishTitle').textContent=e.won?'Victoire !':'Tu as été vaincu';$('finishInfo').textContent=game.kills+' rivaux vaincus · '+game.coins+' ZenCoins gagnés';$('finish').hidden=false}
 }
 game=new Battle({emit:event,reward:n=>K.reward(n)});
 function neutral(){keys.clear();jx=jz=0;padId=null;guard=held=false;$('stick').style.transform='none';$('guard').setAttribute('aria-pressed','false')}
 function syncMenu(){for(const b of $('families').children)b.setAttribute('aria-pressed',String(b.dataset.family===family));for(const b of $('modes').children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));$('modeDesc').textContent={duel:'Un adversaire contrôlé par le jeu.',waves:'Cinq vagues, un gardien puissant et des ZenCoins.',training:'Trois cibles qui réapparaissent. Pas de dégâts reçus.'}[mode];$('resume').hidden=!started||game.state!=='playing'}
 function showMenu(){menu=true;neutral();syncMenu();$('finish').hidden=true;$('menu').hidden=false}
 for(const b of $('families').children)b.onclick=()=>{family=b.dataset.family;syncMenu()};
 for(const b of $('modes').children)b.onclick=()=>{mode=b.dataset.mode;syncMenu()};
 function clearScene(){for(const n of npcs.values())scene.remove(n.root);npcs.clear();for(const e of effects){scene.remove(e.g);e.m.dispose();e.g.traverse(o=>{if(o.isMesh&&!Object.values(geo).includes(o.geometry))o.geometry.dispose()})}effects.length=0;for(const o of shots.values()){scene.remove(o);o.material.dispose()}shots.clear();for(const f of floaters)f.el.remove();floaters.length=0;}
 function begin(){neutral();clearScene();started=false;game.reset(family,mode);started=true;menu=false;orbit=0;Z.write('zenRiftFamily',family);athlete.reset();player.position.set(game.p.x,0,game.p.z);camera.position.set(game.p.x,8,game.p.z+9);$('menu').hidden=$('finish').hidden=true;$('playerName').textContent=profile.name;$('form').textContent=CLASSES[family].name;document.body.style.setProperty('--power',CLASSES[family].color);buildPowers();notify(mode==='training'?'Entraînement libre':mode==='waves'?'Vague 1 / 5':'Duel : élimine le rival');updateUI();}
 $('start').onclick=begin;$('again').onclick=begin;$('options').onclick=showMenu;$('change').onclick=showMenu;$('resume').onclick=()=>{family=game.family;mode=game.mode;menu=false;$('menu').hidden=true;neutral()};
 const buttons=new Map();
 function buildPowers(){$('powers').replaceChildren();buttons.clear();CLASSES[game.family].skills.forEach((s,i)=>{const b=document.createElement('button');b.className='power';b.style.setProperty('--skill',s.color);b.title=s.desc;b.setAttribute('aria-label',s.name+' : '+s.desc);const name=document.createElement('b'),sub=document.createElement('span');name.textContent=s.name;sub.textContent=s.cost+' énergie';b.append(name,sub);b.onclick=()=>cast(s.id);$('powers').append(b);buttons.set(s.id,{b,sub,s})})}
 function cast(id){if(menu||!started||game.state!=='playing')return;if(!game.cast(id)){const s=game.skill(id);if(s&&game.p.energy<s.cost)notify('Énergie insuffisante');}}
 let gp=window.ZenGamepad.read(false);
 function input(){let x=jx+gp.x+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('q')||keys.has('a')||keys.has('arrowleft')?1:0),z=jz+gp.y+(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('z')||keys.has('w')||keys.has('arrowup')?1:0);return{x:x*Math.cos(orbit)+z*Math.sin(orbit),z:z*Math.cos(orbit)-x*Math.sin(orbit),guard:guard||keys.has('shift')||gp.buttons[6]}}
 function dodge(){if(!menu&&started){const i=input();game.dodge(i.x,i.z)}}
 const pad=$('pad');function movePad(e){const r=pad.getBoundingClientRect(),rx=(e.clientX-r.left-r.width/2)/(r.width*.37),rz=(e.clientY-r.top-r.height/2)/(r.height*.37),l=Math.max(1,Math.hypot(rx,rz));jx=rx/l;jz=rz/l;$('stick').style.transform='translate('+jx*r.width*.29+'px,'+jz*r.height*.29+'px)'}
 pad.onpointerdown=e=>{if(menu||padId!==null)return;padId=e.pointerId;pad.setPointerCapture(e.pointerId);movePad(e)};pad.onpointermove=e=>{if(e.pointerId===padId)movePad(e)};pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===padId){padId=null;jx=jz=0;$('stick').style.transform='none'}};
 const hold=(id,set)=>{const b=$(id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);set(true)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>set(false)};
 hold('guard',v=>{guard=v;$('guard').setAttribute('aria-pressed',String(v))});hold('basic',v=>{held=v;if(v)cast('basic')});$('basic').onclick=()=>cast('basic');$('dodge').onclick=dodge;
 const canvas=$('world');canvas.onpointerdown=e=>{if(menu)return;drag={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId)};canvas.onpointermove=e=>{if(drag?.id===e.pointerId){orbit-=(e.clientX-drag.x)*.007;drag.x=e.clientX}};canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;
 addEventListener('keydown',e=>{if(menu||!started)return;const k=e.key.toLowerCase();if(['w','z','q','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift',' ','e','j','1','2','3','4','5','6','7','8'].includes(k)){e.preventDefault();keys.add(k);if(!e.repeat){if(k==='e')dodge();if(k===' '||k==='j')cast('basic');const s=CLASSES[game.family].skills[Number(k)-1];if(s)cast(s.id)}}});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',neutral);
 function updateUI(){const p=game.p,target=game.target();$('hpBar').style.width=p.hp+'%';$('hpText').textContent=Math.ceil(p.hp)+' / 100 PV';$('enBar').style.width=p.energy+'%';$('enText').textContent=Math.floor(p.energy)+' énergie';$('objective').textContent=game.mode==='waves'?'Vague '+game.wave+' / 5':game.mode==='training'?'Entraînement':'Duel 1v1';$('count').textContent=game.enemies.filter(e=>e.hp>0).length+' rival(s)';$('coins').textContent=game.coins+' ZenCoins';$('form').textContent=p.transform>0?(game.family==='ninja'?'Éveil céleste':'Surcharge')+' · '+Math.ceil(p.transform)+' s':CLASSES[game.family].name;$('targetHud').hidden=!target;if(target){$('targetName').textContent=target.boss?'Gardien de la faille':'Rival · '+Math.ceil(dist(p,target))+' m';$('targetBar').style.width=(target.hp/target.max*100)+'%'}for(const {b,sub,s} of buttons.values()){const cooldown=game.cool[s.id]||0;b.disabled=!game.ready(s.id);sub.textContent=cooldown>.05?cooldown.toFixed(1)+' s':s.cost+' énergie'}$('dodge').disabled=(game.cool.dodge||0)>0||p.energy<10;$('hint').textContent=game.mode==='training'?'Teste tous les pouvoirs · les cibles reviennent':p.shield>0?'Bouclier actif · '+Math.ceil(p.shield)+' s':'Maintiens Garde ou Esquive pour éviter les attaques';}
 function npcPose(n,e,t){n.root.visible=e.hp>0;n.root.position.set(e.x,0,e.z);n.root.rotation.y=e.angle;n.root.scale.setScalar(e.boss?1.35:1);n.body.position.y=.78+(e.moving?Math.abs(Math.sin(t*9))*.05:0);for(let i=0;i<2;i++){let a=(i?1:-1)*Math.sin(t*10)*(e.moving?.65:0);n.legs[i].rotation.x=a;n.arms[i].rotation.x=e.anim>0?-1.5:-a*.65-.10;}n.body.rotation.z=e.hit>0?.15:0;n.marker.material.opacity=e.stun>0?.25:.72;if(e.max){n.fill.scale.x=.81*e.hp/e.max;n.fill.position.x=-.405+n.fill.scale.x/2;}n.bar.quaternion.copy(n.root.quaternion).invert().multiply(camera.quaternion);}
 function updateVisual(dt){
  const p=game.p;phase+=dt;player.position.set(p.x,.02,p.z);player.rotation.y=p.angle;
  athlete.pose(dt,p.moving?1:0,false,p.moving?'run':'combat',profile.walk);
  if(p.anim>0||p.guard){let t=p.anim/.42,amount=p.guard?1:Math.min(1,t*3);for(const [i,r] of athlete.rigs.entries()){const strike=['melee','dash','pull'].includes(p.kind);r.shoulder.rotation.x=T.MathUtils.lerp(r.shoulder.rotation.x,strike&&i===0?-.3:-1.35,amount);r.shoulder.rotation.z=T.MathUtils.lerp(r.shoulder.rotation.z,r.s*(p.kind==='transform'?.72:.16),amount);r.elbow.rotation.x=T.MathUtils.lerp(r.elbow.rotation.x,p.guard?-1.5:-.55,amount)}}
  const mech=game.family==='mech';armPlates.forEach((g,i)=>{g.visible=mech;blades[i].visible=mech&&(p.transform>0||p.anim>0);blades[i].rotation.y=phase*8;blades[i].scale.setScalar(p.transform>0?1.45:1)});
  aura.visible=p.transform>0||p.shield>0;aura.scale.setScalar(p.transform>0?1.4+Math.sin(phase*6)*.12:1.1);aura.material.color.set(p.transform>0?(mech?'#ff7187':'#ffe987'):'#83d9ff');halo.visible=p.transform>0;halo.rotation.y=phase*2;dome.visible=p.shield>0||p.guard;dome.material.color.set(p.guard?'#aabaff':CLASSES[game.family].color);
  ghost.root.visible=!!game.decoy;if(game.decoy)npcPose(ghost,{...game.decoy,hp:1,stun:0},phase);
  const live=new Set(game.enemies.map(e=>e.id));for(const [id,n] of npcs)if(!live.has(id)){scene.remove(n.root);npcs.delete(id)}
  for(const e of game.enemies){if(!npcs.has(e.id))npcs.set(e.id,makeNPC());npcPose(npcs.get(e.id),e,phase+e.id*.8)}
  const ids=new Set(game.projectiles.map(q=>q.id));for(const [id,o] of shots)if(!ids.has(id)){scene.remove(o);o.material.dispose();shots.delete(id)}
  for(const q of game.projectiles){if(!shots.has(q.id)){const m=fxMaterial(q.s.color,1),o=mesh(scene,q.s.id==='disc'?geo.torus:q.s.id==='wind'?geo.oct:geo.sphere,m,q.x,1,q.z,.23,.23,.23);shots.set(q.id,o)}const o=shots.get(q.id);o.position.set(q.x,1.1,q.z);o.rotation.set(phase*6,q.angle,phase*4);}
  for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.age+=dt;e.m.opacity=.82*Math.max(0,1-e.age/e.life);if(e.kind==='ring'||e.kind==='heal'||e.kind==='transform')e.g.scale.setScalar(.25+.75*Math.min(1,e.age/e.life*2));if(e.age>=e.life){scene.remove(e.g);e.m.dispose();e.g.traverse(o=>{if(o.isMesh&&!Object.values(geo).includes(o.geometry))o.geometry.dispose()});effects.splice(i,1)}}
  const portrait=canvas.clientWidth<canvas.clientHeight,back=portrait?8.3:10.8,height=portrait?7.3:8.4;
  const pos=new T.Vector3(p.x+Math.sin(orbit)*back,height,p.z+Math.cos(orbit)*back);camera.position.lerp(pos,1-Math.exp(-dt*8));camera.lookAt(p.x-Math.sin(orbit)*2,1,p.z-Math.cos(orbit)*2);
  for(let i=floaters.length-1;i>=0;i--){let f=floaters[i];f.life-=dt;let v=new T.Vector3(f.x,2.25+(1-f.life)*1.6,f.z).project(camera);f.el.style.left=((v.x*.5+.5)*canvas.clientWidth)+'px';f.el.style.top=((-v.y*.5+.5)*canvas.clientHeight)+'px';f.el.style.opacity=Math.max(0,f.life/.8);if(f.life<=0){f.el.remove();floaters.splice(i,1)}}
  $('damage').style.opacity=p.hit>0?'.48':'0';
 }
 function resize(){const w=canvas.clientWidth||1,h=canvas.clientHeight||1;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
 new ResizeObserver(resize).observe($('stage'));resize();camera.position.set(0,8,13);
 const clock=new T.Clock();function frame(){requestAnimationFrame(frame);let dt=Math.min(.05,clock.getDelta());gp=window.ZenGamepad.read(!menu&&started&&game.state==='playing');if(!menu&&started){orbit-=gp.rx*dt*2.35;if(gp.pressed[1])dodge();game.step(dt,input());if(held||keys.has(' ')||gp.buttons[0]||gp.buttons[7])cast('basic');uiTime+=dt;if(uiTime>.075){uiTime=0;updateUI()}}updateVisual(dt);if(performance.now()>lastToast)toast.textContent='';renderer.render(scene,camera)}$('loading').hidden=true;buildPowers();showMenu();frame();
}
load().catch(e=>{console.error(e);$('loadText').textContent='La 3D n’a pas pu se charger. Vérifie ta connexion et réessaie.';$('retry').hidden=false});
