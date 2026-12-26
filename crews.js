import {CrewGame,TEAM,LANDMARKS,GRID,BOUND,GEAR,VEHICLES,dist,clamp} from './crews-core.js?v=1';
const $=id=>document.getElementById(id);
$('retry').onclick=()=>location.reload();
async function load(){
 let T;try{if(location.hostname!=='appassets.androidplatform.net')throw Error('web');T=await import('./three-local.module.js')}catch{try{T=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js')}catch{T=await import('https://unpkg.com/three@0.160.0/build/three.module.js')}}
 const Z=window.ZenProfile,K=window.ZenKit,profile=Z.get();
 const renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.6,window.devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 const scene=new T.Scene();scene.background=new T.Color('#91afc4');scene.fog=new T.FogExp2('#9ab3c8',.0065);
 const camera=new T.PerspectiveCamera(60,1,.1,350),light=new T.DirectionalLight('#fff0ce',2.4);
 light.position.set(-35,58,25);light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.left=-38;light.shadow.camera.right=38;light.shadow.camera.top=38;light.shadow.camera.bottom=-38;light.shadow.camera.far=125;light.shadow.normalBias=.035;scene.add(light,light.target);
 scene.add(new T.HemisphereLight('#d8efff','#4d514a',2.25));
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.83,...extra});
 const materials={asphalt:mat('#3b4956'),concrete:mat('#76868c'),edge:mat('#b4bfc0'),white:mat('#dbe3dd'),dark:mat('#18242d'),glass:mat('#345b73',{roughness:.28,metalness:.28}),window:mat('#7796a2',{metalness:.15,roughness:.3}),gold:mat('#ffc16a',{emissive:'#ffb34b',emissiveIntensity:.35}),leaf:mat('#3c7864'),trunk:mat('#63534b'),roof:mat('#263441'),tire:mat('#1c242c'),chrome:mat('#aebdc3',{metalness:.65,roughness:.32})};
 const boxGeo=new T.BoxGeometry(1,1,1),cylGeo=new T.CylinderGeometry(1,1,1,18),sphereGeo=new T.SphereGeometry(1,12,8);
 function mesh(parent,g,m,x,y,z,sx=1,sy=1,sz=1,shadow=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
 function box(parent,m,x,y,z,w,h,d,shadow=true){return mesh(parent,boxGeo,m,x,y,z,w,h,d,shadow)}
 function cyl(parent,m,x,y,z,r,h,shadow=true){return mesh(parent,cylGeo,m,x,y,z,r,h,r,shadow)}
 function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
 function sphere(parent,m,x,y,z,w,h,d,shadow=true){return mesh(parent,sphereGeo,m,x,y,z,w,h,d,shadow)}
 box(scene,materials.asphalt,0,-.16,0,180,.30,180,false);
 const toast=$('toast');let toastUntil=0,game,crew=Z.read('zenCrewChoice',0);crew=Number.isInteger(crew)&&TEAM[crew]?crew:0;let phase='menu',give=false,fire=false,run=false,jx=0,jy=0,padId=null,orbit=.0,pitch=.38,zoom=8.4,last=performance.now(),drag=null,vehicleType=null,vehicleModel=null,clock=0,uiTime=0;
 const keys=new Set(),actors=[],zones=[],effects=[];
 let save=Z.read('zenCrewLoadout',{});if(!save||typeof save!=='object')save={};
 let weapon=Object.hasOwn(GEAR,save.weapon)?save.weapon:'pulse',ride=Object.hasOwn(VEHICLES,save.ride)?save.ride:null;
 function saveLoadout(){Z.write('zenCrewLoadout',{weapon,ride})}
 function notify(s){toast.textContent=s;toastUntil=performance.now()+2600}
 function addFX(a,b,color){
  const from=new T.Vector3(a.x,1.15,a.z),to=new T.Vector3(b.x,1.25,b.z);
  const m=new T.LineBasicMaterial({color,transparent:true,opacity:.95}),g=new T.BufferGeometry().setFromPoints([from,to]),line=new T.Line(g,m);
  const dot=sphere(scene,new T.MeshBasicMaterial({color,transparent:true,opacity:.85}),b.x,1.25,b.z,.18,.18,.18,false);scene.add(line);effects.push({line,dot,t:.20});
 }
 function event(e){
  if(e.type==='pulse')addFX(e.a,e.b,e.color);
  if(e.type==='reward'&&e.gain>0)notify('+'+e.gain+' ZenCoins · '+e.reason);
  if(e.type==='miss')notify('Aucun rival à portée');
  if(e.type==='capture'&&e.t===crew)notify(TEAM[crew].name+' contrôle '+e.z.name);
  if(e.type==='tag'&&e.b.player)notify('Bouclier vidé · retour dans 4 s');
  if(e.type==='finish'){phase='finish';neutral();$('finishTitle').textContent=e.result.won?'Victoire du crew !':e.result.tie?'Égalité !':'Partie terminée';$('finishText').textContent=TEAM[crew].name+' : '+e.result.score[crew]+'/5 quartiers. '+game.tags+' rivaux marqués. +'+game.roundCoins+' ZenCoins gagnés.';$('finish').hidden=false}
 }
 game=new CrewGame({reward:n=>K.reward(n),emit:event,boost:Math.min(2.4,K.motionBoost())});game.reset(crew);
 // City blocks, sidewalks, glowing windows and roof features.
 const facades=['#5f737c','#9e8d7e','#6b7b8a','#899a9b','#ac9b8a','#5a6477'].map(c=>mat(c));
 for(const b of game.blocks){
  const {x,z,w,d,h,index}=b,c=facades[index%facades.length],platform=26.6;
  box(scene,materials.concrete,x,.09,z,platform,.18,platform);
  box(scene,materials.edge,x,.19,z,w+1,.18,d+1);
  box(scene,c,x,h/2+.24,z,w,h,d);
  box(scene,materials.roof,x,h+.34,z,w+.45,.62,d+.45);
  box(scene,materials.dark,x+.3,h+.8,z+.3,w*.42,.96,d*.36);
  // Windows as bands with repeated mullions, lightweight enough for mobile.
  const floors=Math.floor(h/2.6);
  for(let f=0;f<floors;f++){
   const y=1.75+f*2.6;
   for(const side of [-1,1]){
    box(scene,materials.window,x,y,z+side*(d/2+.018),w*.82,.87,.065,false);
    box(scene,materials.glass,x+side*(w/2+.018),y,z,.065,.87,d*.82,false);
   }
  }
  for(const side of [-1,1]){
   for(let j=-1;j<=1;j++){
    box(scene,c,x+j*w*.24,h/2+.30,z+side*(d/2+.06),.25,h-.65,.12,false);
    box(scene,c,x+side*(w/2+.06),h/2+.30,z+j*d*.24,.12,h-.65,.25,false);
   }
  }
  box(scene,materials.dark,x,.99,z+d/2+.07,3.8,1.6,.15,false);
  // Low-poly trees and streetlights on the sidewalk corners.
  const px=x-platform/2+1.6,pz=z-platform/2+1.6;
  cyl(scene,materials.trunk,px,1.05,pz,.19,1.9);sphere(scene,materials.leaf,px,2.4,pz,1.05,1.3,1.05);
  cyl(scene,materials.dark,x+platform/2-1.6,2.1,z-platform/2+1.6,.09,4);
  box(scene,materials.gold,x+platform/2-1.6,4.15,z-platform/2+1.6,1,.14,.40,false);
 }
 for(const v of GRID){
  for(let n=-81;n<83;n+=6){
   if(GRID.some(g=>Math.abs(g-n)<7.5))continue;
   box(scene,materials.white,v,.006,n,.12,.02,2.6,false);
   box(scene,materials.white,n,.006,v,2.6,.02,.12,false);
  }
  for(const u of GRID)for(let k=-2;k<=2;k++){
   box(scene,materials.white,v+k*.9,.014,u+7.5,.48,.026,1.5,false);
   box(scene,materials.white,v+k*.9,.014,u-7.5,.48,.026,1.5,false);
  }
 }
 // Far skyline is visual only, outside the playable boundary.
 const skyMat=mat('#758c9e');
 for(let i=0;i<20;i++){const a=i/20*Math.PI*2;const h=10+i%6*5;box(scene,skyMat,Math.cos(a)*112,h/2,Math.sin(a)*112,10,h,10,false)}
 function label(text,color='#e7fff5'){
  const c=document.createElement('canvas');c.width=512;c.height=100;const ctx=c.getContext('2d');
  ctx.fillStyle='#101e2ee8';ctx.fillRect(2,3,508,94);ctx.fillStyle=color;ctx.font='bold 34px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,51);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));sp.scale.set(8.8,1.72,1);return sp;
 }
 const ringGeo=new T.RingGeometry(8.0,8.5,64),discGeo=new T.CircleGeometry(8.0,64);
 for(const z of game.zones){
  const g=group(scene,z.x,0,z.z);
  const ring=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:'#e4e6d9',side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.045;g.add(ring);
  const disc=new T.Mesh(discGeo,new T.MeshBasicMaterial({color:'#c6ddd9',transparent:true,opacity:.10,side:T.DoubleSide,depthWrite:false}));disc.rotation.x=-Math.PI/2;disc.position.y=.03;g.add(disc);
  const pillar=cyl(g,mat('#8cd1c5',{emissive:'#244b47'}),0,.8,0,.32,1.6,false);const beacon=cyl(g,mat('#e7fffb',{emissive:'#aaffdf',emissiveIntensity:.8}),0,1.82,0,.42,.25,false);
  const banner=label(z.name);banner.position.set(0,4.4,0);g.add(banner);zones.push({g,ring,disc,pillar,beacon,banner});
 }
 const teamM=TEAM.map(v=>mat(v.color,{roughness:.69})),teamDark=TEAM.map(v=>mat(v.dark));
 function botModel(a){
  const g=group(scene),body=group(g,0,.93,0),top=teamM[a.team],bottom=teamDark[a.team],skin=mat('#cd9e81');
  const trunk=box(body,top,0,.32,0,.51,.51,.30);trunk.scale.y=.56; // compact jacket
  sphere(body,skin,0,.75,.015,.15,.19,.15);
  sphere(body,materials.dark,0,.85,0,.16,.09,.16);
  box(body,materials.dark,0,.77,.13,.22,.07,.07,false);
  const limbs=[];
  for(const s of [-1,1]){
   const hip=group(body,s*.13,-.02,0),arm=group(body,s*.32,.48,0);
   box(hip,bottom,0,-.37,0,.19,.75,.21);box(hip,materials.dark,0,-.79,.05,.22,.14,.32);
   box(arm,top,0,-.22,0,.15,.45,.17);sphere(arm,skin,0,-.45,0,.085,.09,.08);
   limbs.push({hip,arm,s});
  }
  const dot=new T.Mesh(new T.RingGeometry(.65,.76,22),new T.MeshBasicMaterial({color:TEAM[a.team].color,side:T.DoubleSide}));dot.rotation.x=-Math.PI/2;dot.position.y=.05;g.add(dot);
  return{g,body,limbs};
 }
 const avatar=window.zenAthlete(T,scene,renderer,profile);
 let playerOutline=null;
 function buildActors(){
  for(const o of actors)if(o?.g&&o.g!==avatar.root)scene.remove(o.g);actors.length=0;
  actors.push({g:avatar.root,avatar:true});
  for(const a of game.actors.slice(1))actors.push(botModel(a));
  if(playerOutline)scene.remove(playerOutline);
  playerOutline=new T.Mesh(new T.RingGeometry(.81,.98,36),new T.MeshBasicMaterial({color:TEAM[crew].color,side:T.DoubleSide}));playerOutline.rotation.x=-Math.PI/2;playerOutline.position.y=.04;scene.add(playerOutline);
 }
 buildActors();
 function wheel(g,x,y,z,r,width){
  const tire=mesh(g,cylGeo,materials.tire,x,y,z,r,width,r);tire.rotation.z=Math.PI/2;
  const hub=mesh(g,cylGeo,materials.chrome,x,y,z,r*.56,width*1.03,r*.56,false);hub.rotation.z=Math.PI/2;
  return tire;
 }
 function makeVehicle(id){
  const g=group(scene),v=VEHICLES[id],m=mat(v.color,{metalness:.38,roughness:.38}),dark=materials.dark,metal=materials.chrome,lightMat=materials.gold;
  if(id==='scooter'){
   wheel(g,0,.18,.64,.18,.13);wheel(g,0,.18,-.64,.18,.13);box(g,m,0,.2,0,.32,.13,1.16);
   const pole=cyl(g,metal,0,.72,.56,.045,1.08);pole.rotation.x=-.14;box(g,dark,0,1.23,.46,.61,.08,.08);box(g,lightMat,0,1.04,.61,.18,.10,.045);
  }else if(id==='supercar'){
   for(const s of [-1,1])for(const z of [-1.40,1.36])wheel(g,s*.91,.38,z,.38,.26);
   box(g,dark,0,.39,0,1.90,.35,4.04);
   box(g,m,0,.66,0,1.98,.44,4.32);
   box(g,m,0,.91,1.30,1.83,.20,1.42);
   box(g,materials.glass,0,1.10,-.18,1.50,.65,1.90);
   box(g,m,0,1.46,-.20,1.30,.12,1.50);
   box(g,m,0,.91,-1.47,1.87,.22,1.2);
   for(const s of [-1,1]){box(g,lightMat,s*.60,.81,2.17,.54,.11,.08);box(g,mat('#ff5048',{emissive:'#ff342b',emissiveIntensity:.8}),s*.62,.78,-2.17,.45,.12,.07);box(g,dark,s*.93,.59,0,.10,.24,1.7)}
   box(g,dark,0,.51,2.19,1.14,.15,.05);box(g,m,0,1.10,-1.95,1.82,.12,.33);for(const s of [-1,1])box(g,metal,s*.65,.98,-1.97,.10,.30,.13);
  }else{
   wheel(g,0,.36,1.00,.36,.19);wheel(g,0,.38,-1.02,.38,.24);
   const base=box(g,dark,0,.52,0,.46,.38,1.48);
   sphere(g,m,0,.94,.18,.36,.30,.62);
   box(g,dark,0,.99,-.48,.46,.16,.69);box(g,m,0,.86,-.82,.44,.28,.56);
   const fork=cyl(g,metal,0,.67,.85,.075,.94);fork.rotation.x=.22;
   box(g,dark,0,1.35,.67,.80,.07,.09);sphere(g,lightMat,0,1.08,.94,.19,.17,.12);
   box(g,id==='hybrid'?teamM[0]:metal,.32,.55,-.27,.14,.25,.85);
   box(g,metal,-.25,.33,-.74,.17,.14,.62);
  }
  return g;
 }
 function syncVehicle(){
  if(vehicleType===game.vehicle)return;
  if(vehicleModel){scene.remove(vehicleModel);vehicleModel=null}
  vehicleType=game.vehicle;if(vehicleType)vehicleModel=makeVehicle(vehicleType);
 }
 function neutral(){keys.clear();jx=jy=0;padId=null;fire=false;run=false;$('stick').style.transform='none';$('run').textContent='COURIR'}
 function setGive(open){
  give=open;neutral();$('givePanel').hidden=!open;renderGive();
 }
 function pickCrew(i){crew=i;Z.write('zenCrewChoice',i);for(const b of $('teamChoices').children)b.setAttribute('aria-pressed',String(Number(b.dataset.id)===i));}
 TEAM.forEach((v,i)=>{const b=document.createElement('button');b.className='team-card';b.dataset.id=i;b.style.setProperty('--team',v.color);b.style.setProperty('--dark',v.dark);const mark=document.createElement('i');b.append(mark,v.name);b.onclick=()=>pickCrew(i);$('teamChoices').append(b)});pickCrew(crew);
 function begin(){
  game.boost=Math.min(2.4,K.motionBoost());game.reset(crew);game.equipWeapon(weapon);
  if(ride)game.equipVehicle(ride);
  buildActors();syncVehicle();phase='play';give=false;$('menu').hidden=true;$('finish').hidden=true;$('givePanel').hidden=true;neutral();orbit=0;notify('Capture les quartiers colorés !');updateHUD();
 }
 function menu(){phase='menu';neutral();$('menu').hidden=false;$('finish').hidden=true;$('givePanel').hidden=true;give=false;}
 $('start').onclick=begin;$('restart').onclick=menu;$('again').onclick=menu;$('giveOpen').onclick=()=>setGive(true);$('giveClose').onclick=$('giveDone').onclick=()=>setGive(false);
 function giveItem(container,id,name,desc,fn){
  const b=document.createElement('button');b.className='give-item';b.dataset.id=id;b.append(name);const small=document.createElement('small');small.textContent=desc;b.append(small);b.onclick=fn;container.append(b);
 }
 for(const [id,v] of Object.entries(GEAR))giveItem($('weaponChoices'),id,v.name,v.damage+' énergie · '+v.range+' m',()=>{weapon=id;game.equipWeapon(id);saveLoadout();renderGive();notify(v.name+' équipé')});
 for(const [id,v] of Object.entries(VEHICLES))giveItem($('vehicleChoices'),id,v.name,Math.round(v.speed*3.6)+' km/h',()=>{ride=id;game.equipVehicle(id);saveLoadout();syncVehicle();renderGive();notify(v.name+' invoqué')});
 function unride(){game.equipVehicle(null);syncVehicle();renderGive();notify('Tu es à pied')}
 $('unequip').onclick=()=>{ride=null;saveLoadout();unride()};$('ride').onclick=()=>{if(game.vehicle)unride();else if(ride){game.equipVehicle(ride);syncVehicle();renderGive()}else setGive(true)};
 function renderGive(){
  for(const b of $('weaponChoices').children)b.setAttribute('aria-pressed',String(b.dataset.id===weapon));
  for(const b of $('vehicleChoices').children)b.setAttribute('aria-pressed',String(b.dataset.id===game.vehicle));
  $('ride').textContent=game.vehicle?'Descendre':ride?'Monter':'Véhicule';
  $('equipment').textContent=GEAR[weapon].name+' · '+(game.vehicle?VEHICLES[game.vehicle].name:'À pied');$('fire').textContent=GEAR[weapon].name==='Pulse'?'PULSE':'TIR';
 }
 renderGive();
 const pad=$('pad');function padMove(e){const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,rad=r.width*.33,d=Math.max(rad,Math.hypot(x,y));jx=x/d;jy=y/d;$('stick').style.transform='translate('+jx*rad+'px,'+jy*rad+'px)'}
 pad.onpointerdown=e=>{if(padId!==null)return;padId=e.pointerId;pad.setPointerCapture(e.pointerId);padMove(e)};pad.onpointermove=e=>{if(e.pointerId===padId)padMove(e)};pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===padId){padId=null;jx=jy=0;$('stick').style.transform='none'}};
 $('run').onclick=()=>{run=!run;$('run').textContent=run?'MARCHER':'COURIR';$('run').setAttribute('aria-pressed',String(run))};
 $('fire').onpointerdown=e=>{if(phase!=='play'||give)return;fire=true;$('fire').setPointerCapture(e.pointerId);game.pulse()};$('fire').onpointerup=$('fire').onpointercancel=$('fire').onlostpointercapture=()=>fire=false;
 $('world').onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};$('world').setPointerCapture(e.pointerId)};
 $('world').onpointermove=e=>{if(drag?.id!==e.pointerId)return;orbit-=(e.clientX-drag.x)*.007;pitch=clamp(pitch+(e.clientY-drag.y)*.005,.19,.80);drag.x=e.clientX;drag.y=e.clientY};
 $('world').onpointerup=$('world').onpointercancel=$('world').onlostpointercapture=()=>drag=null;
 $('world').addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom+e.deltaY*.01,5,14)},{passive:false});
 const valid=['z','q','s','d','w','a','arrowleft','arrowup','arrowright','arrowdown','shift',' ','e'];
 addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(!valid.includes(k)||phase!=='play'||give)return;e.preventDefault();if(k==='e'&&!e.repeat){$('ride').click();return}keys.add(k)});
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',neutral);
 function resize(){const w=window.innerWidth,h=window.innerHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.fov=w<h?64:57;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();
 const radar=$('radar').getContext('2d');function drawRadar(){
  const n=220,sc=n/180,tx=x=>n/2+x*sc,tz=z=>n/2+z*sc;radar.clearRect(0,0,n,n);radar.fillStyle='#243a48';radar.fillRect(0,0,n,n);
  radar.fillStyle='#53616a';for(const b of game.blocks)radar.fillRect(tx(b.x-b.w/2),tz(b.z-b.d/2),b.w*sc,b.d*sc);
  for(const z of game.zones){radar.beginPath();radar.arc(tx(z.x),tz(z.z),7.8,0,Math.PI*2);radar.fillStyle=z.owner<0?'#b6c8c8':TEAM[z.owner].color;radar.fill();radar.strokeStyle='#192c3b';radar.lineWidth=2;radar.stroke()}
  for(const a of game.actors)if(a.alive){radar.beginPath();radar.arc(tx(a.x),tz(a.z),a.player?4:2.6,0,Math.PI*2);radar.fillStyle=a.player?'#ffffff':TEAM[a.team].color;radar.fill();}
 }
 const scoreNodes=TEAM.map(t=>{const n=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');n.style.color=t.color;b.textContent='0';s.textContent=t.name;n.append(b,s);$('scores').append(n);return b});
 const missionNodes=['Capture un quartier','Marque 3 rivaux','Contrôle 3 quartiers'].map(t=>{const s=document.createElement('span');s.textContent='○ '+t;s.dataset.name=t;$('missions').append(s);return s});
 function updateHUD(){
  const a=game.player,t=TEAM[crew];$('teamLabel').textContent=t.name;$('teamLabel').style.color=t.color;$('hpBar').style.width=a.hp+'%';$('hpBar').style.background=a.hp<30?'#ff8b76':t.color;$('hpText').textContent=a.hp+' bouclier';try{$('coins').textContent=K.wallet().coins.toLocaleString('fr-FR')+' ZC'}catch{$('coins').textContent='ZenCoins'}
  const sec=Math.ceil(game.remaining);$('timer').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  game.score.forEach((n,i)=>scoreNodes[i].textContent=n);game.missions.forEach((v,i)=>{missionNodes[i].classList.toggle('done',v);missionNodes[i].textContent=(v?'✓ ':'○ ')+missionNodes[i].dataset.name});
  const z=game.zones.find(z=>dist(z,a)<z.radius);
  $('zoneHint').textContent=z?z.name+' · '+(z.contested?'Contesté':z.owner===crew?'Contrôlé':z.claim===crew?'Capture en cours':z.owner<0?'Neutre':'Rival'):'Rejoins un quartier sur la mini-carte';
  $('captureTrack').hidden=!(z&&z.claim===crew&&!z.contested);$('captureBar').style.width=(z?.progress||0)*100+'%';
  $('respawn').hidden=a.alive||phase!=='play';$('respawnTime').textContent=Math.max(1,Math.ceil(a.dead));
  if(performance.now()>toastUntil)toast.textContent='';
  $('ride').textContent=game.vehicle?'Descendre':ride?'Monter':'Véhicule';$('equipment').textContent=GEAR[weapon].name+' · '+(game.vehicle?VEHICLES[game.vehicle].name:'À pied');
  drawRadar();
 }
 const cameraTarget=new T.Vector3(),camPos=new T.Vector3(),dir=new T.Vector3();
 function frame(now){
  requestAnimationFrame(frame);const dt=clamp((now-last)/1000,0,.05);last=now;clock+=dt;
  const gp=window.ZenGamepad.read(phase==='play'&&!give);
  if(phase==='play'&&!give){
   orbit-=gp.rx*dt*2.35;pitch=clamp(pitch+gp.ry*dt*1.2,.19,.80);
   const held=(...k)=>k.some(x=>keys.has(x))?1:0;
   let x=jx+gp.x+held('d','arrowright')-held('q','a','arrowleft'),z=-jy-gp.y+held('z','w','arrowup')-held('s','arrowdown');
   game.step(dt,{x:x*Math.cos(orbit)-z*Math.sin(orbit),z:-x*Math.sin(orbit)-z*Math.cos(orbit),run:run||keys.has('shift')||gp.buttons[10],fire:fire||keys.has(' ')||gp.buttons[7]});
  }
  syncVehicle();
  for(let i=0;i<game.actors.length;i++){
   const a=game.actors[i],o=actors[i];o.g.visible=a.alive&&!(a.player&&game.vehicle==='supercar');o.g.position.set(a.x,.025,a.z);
   const delta=Math.atan2(Math.sin(a.yaw-o.g.rotation.y),Math.cos(a.yaw-o.g.rotation.y));o.g.rotation.y+=delta*(1-Math.exp(-dt*13));
   if(a.player){
    const v=game.vehicle;
    if(v){
      o.g.position.y=v==='scooter'?.24:.20;o.g.rotation.y=a.yaw;avatar.pose(dt,0,false,'ride');
      if(v!=='supercar'){
       const scooter=v==='scooter',body=o.g.children[0];body.position.y=scooter?.88:.81;body.rotation.set(scooter?.13:.31,0,0);
       for(const rr of avatar.rigs){rr.hip.rotation.set(scooter?-.12:-.92,0,rr.s*(scooter?.06:.32));rr.knee.rotation.x=scooter?.25:1.55;rr.foot.rotation.x=scooter?-.12:-.47;rr.shoulder.rotation.set(scooter?-.68:-.98,0,rr.s*.18);rr.elbow.rotation.x=scooter?-.45:-.60;}
       if(!scooter){o.g.position.x-=Math.sin(a.yaw)*.35;o.g.position.z-=Math.cos(a.yaw)*.35}
      }
    }
    else avatar.pose(dt,a.walk?Math.min(1,Math.hypot(a.vx,a.vz)/4.5):0,false,a.walk?Math.hypot(a.vx,a.vz)>6.5?'run':'walk':'idle');
   }else if(a.alive){
    const w=a.walk?Math.sin(clock*10+i)*.52:0;
    for(const limb of o.limbs){limb.hip.rotation.x=w*limb.s;limb.arm.rotation.x=-w*limb.s}
    o.body.position.y=.93+Math.abs(w)*.045;
   }
  }
  const a=game.player;playerOutline.position.set(a.x,.05,a.z);playerOutline.visible=a.alive;
  if(vehicleModel){vehicleModel.position.set(a.x,0,a.z);vehicleModel.rotation.y=a.yaw;vehicleModel.visible=a.alive}
  for(let i=0;i<zones.length;i++){const z=game.zones[i],o=zones[i],color=z.owner<0?'#dce9e5':TEAM[z.owner].color;o.ring.material.color.set(color);o.disc.material.color.set(z.claim>=0?TEAM[z.claim].color:color);o.disc.material.opacity=z.claim>=0?.12+.25*z.progress:.10;o.beacon.material.color.set(color)}
  for(let i=effects.length-1;i>=0;i--){const o=effects[i];o.t-=dt;o.line.material.opacity=Math.max(0,o.t/.2);o.dot.material.opacity=Math.max(0,o.t/.2);if(o.t<=0){scene.remove(o.line,o.dot);o.line.geometry.dispose();o.line.material.dispose();o.dot.material.dispose();effects.splice(i,1)}}
  const travel=game.vehicle?2.4:0,back=zoom+travel;cameraTarget.set(a.x,1.35,a.z);camPos.set(a.x+Math.sin(orbit)*back*Math.cos(pitch),1.35+Math.sin(pitch)*back,a.z+Math.cos(orbit)*back*Math.cos(pitch));
  // Pull the camera forward if a building would obstruct the view.
  for(let j=12;j>=1;j--){const f=j/12;dir.copy(cameraTarget).lerp(camPos,f);if(game.blocks.some(b=>Math.abs(dir.x-b.x)<b.w/2+.4&&Math.abs(dir.z-b.z)<b.d/2+.4&&dir.y<b.h+.1))camPos.copy(cameraTarget).lerp(camPos,Math.max(.16,f-.12))}
  if(clock<.10)camera.position.copy(camPos);else camera.position.lerp(camPos,1-Math.exp(-dt*14));camera.lookAt(cameraTarget);light.position.set(a.x-30,55,a.z+20);light.target.position.set(a.x,0,a.z);
  if(clock-uiTime>.10){uiTime=clock;updateHUD()}renderer.render(scene,camera);
 }
 $('loading').hidden=true;updateHUD();if(new URLSearchParams(location.search).get('give')==='1')setGive(true);requestAnimationFrame(frame);
}
load().catch(e=>{console.error(e);$('loadText').textContent='La ville 3D n’a pas pu se charger. Réessaie avec une connexion Internet.';$('retry').hidden=false});
