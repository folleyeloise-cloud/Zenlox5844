const $=id=>document.getElementById(id);
$('retry').onclick=()=>location.reload();
async function start(){
 let T;try{T=await import('./three-local.module.js')}catch{try{T=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js')}catch{T=await import('https://unpkg.com/three@0.160.0/build/three.module.js')}}
 const Z=window.ZenProfile,K=window.ZenKit, clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), rad=n=>n*Math.PI/180;
 const items={
  block:['Bloc','🧱','build','#7496a7'],platform:['Plateforme','▰','build','#647986'],wall:['Mur','▥','build','#925e49'],pillar:['Pilier','▮','build','#bacbd1'],arch:['Arche','∩','build','#a6c5cc'],roof:['Toit','⌂','build','#a7654a'],
  ramp:['Rampe','◢','sport','#c38e61'],stairs:['Escalier','▟','sport','#829b9f'],skateramp:['Tremplin','⤴','sport','#8aafa6'],rail:['Rail','━','sport','#90a5b4'],hurdle:['Haie','╥','sport','#d5a064'],hoop:['Panier','🏀','sport','#e19b52'],checkpoint:['Anneau','◉','sport','#6ef5c0'],
  tree:['Arbre','🌳','nature','#438966'],pine:['Sapin','🌲','nature','#3d7958'],rock:['Rocher','🪨','nature','#8b969a'],hill:['Colline','⛰','nature','#729c60'],water:['Bassin','🌊','nature','#49a9d2'],flower:['Fleurs','🌷','nature','#e48eae'],
  house:['Maison','🏠','city','#d3c4a4'],tower:['Immeuble','🏢','city','#839ba9'],bench:['Banc','▤','city','#a57f59'],lamp:['Lampadaire','💡','city','#82929f'],road:['Route','▬','city','#4d5962'],fence:['Clôture','▥','city','#9e8870']
 };
 const allowedGround=['grass','sand','concrete','snow'],allowedSky=['day','sunset','night'];
 const newId=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
 const finite=(v,d,a,b)=>Number.isFinite(Number(v))?clamp(Number(v),a,b):d;
 const round=(n,q=100)=>Math.round(n*q)/q;
 const validColor=(v,d)=>typeof v==='string'&&/^#[a-fA-F0-9]{6}$/.test(v)?v:d;
 function fresh(name='Ma carte'){return {version:1,id:newId(),name,ground:'grass',size:100,sky:'day',spawn:[0,0,0],objects:[]}}
 function clean(raw,{imported=false}={}){
  if(!raw||raw.version!==1||!Array.isArray(raw.objects)||raw.objects.length>250)throw Error('Carte invalide ou trop grande (250 objets maximum).');
  const m=fresh(typeof raw.name==='string'?raw.name.trim().slice(0,36)||'Ma carte':'Ma carte');
  if(!imported&&typeof raw.id==='string'&&/^[\w-]{1,60}$/.test(raw.id))m.id=raw.id;
  m.ground=allowedGround.includes(raw.ground)?raw.ground:'grass';m.sky=allowedSky.includes(raw.sky)?raw.sky:'day';m.size=[60,100,160,240].includes(raw.size)?raw.size:100;
  const bound=m.size/2-1;
  const pos=(p)=>[round(finite(p?.[0],0,-bound,bound)),round(finite(p?.[1],0,0,38)),round(finite(p?.[2],0,-bound,bound))];
  m.spawn=pos(raw.spawn);
  const ids=new Set();
  for(const a of raw.objects){if(!a||!Object.hasOwn(items,a.type))continue;let id=typeof a.id==='string'&&/^[\w-]{1,60}$/.test(a.id)&&!ids.has(a.id)?a.id:newId();ids.add(id);m.objects.push({id,type:a.type,pos:pos(a.pos),scale:[0,1,2].map(i=>round(finite(a.scale?.[i],1,.25,8))),ry:round((finite(a.ry,0,-36000,36000)%360+360)%360),color:validColor(a.color,items[a.type][3])})}
  return m;
 }
 const KEY='zenMotionEditor:v1';
 function readLibrary(){try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a.slice(0,12).flatMap(m=>{try{return[clean(m)]}catch{return[]}}):[]}catch{return[]}}
 let library=readLibrary(),map=fresh(),undoStack=[],redoStack=[],selected=null,mode='place',chosen='block',playing=false,running=false,dirty=false;
 try{const id=localStorage.getItem(KEY+':last');if(library.some(m=>m.id===id))map=clean(library.find(m=>m.id===id));}catch{}
 function pack(m){const bytes=new TextEncoder().encode(JSON.stringify(m));return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
 function decode(str){if(str.length>180000)throw Error('Ce lien est trop long. Utilise un fichier JSON.');return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(str.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))))}
 function parse(str){str=str.trim();if(str.length>200000)throw Error('Carte trop grande.');if(str.startsWith('{'))return clean(JSON.parse(str),{imported:true});const code=str.includes('#map=')?str.slice(str.indexOf('#map=')+5):str;return clean(decode(code),{imported:true})}
 let sharedError='',sharedLoaded=false;
 if(location.hash.startsWith('#map=')){try{map=parse(location.hash.slice(5));dirty=true;sharedLoaded=true;history.replaceState(null,'',location.pathname+location.search)}catch(e){sharedError='Lien de carte invalide.'}}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.1,600);
 const renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.5,devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 const hemi=new T.HemisphereLight(0xdbf2ff,0x69795d,1.9),sun=new T.DirectionalLight(0xffeed3,3.0);scene.add(hemi,sun,sun.target);sun.position.set(-25,40,25);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:100});sun.shadow.normalBias=.018;sun.shadow.bias=-.0002;
 const group=new T.Group();scene.add(group);
 const groundMat=new T.MeshStandardMaterial({roughness:.96});
 const groundMesh=new T.Mesh(new T.PlaneGeometry(1,1),groundMat);groundMesh.rotation.x=-Math.PI/2;groundMesh.receiveShadow=true;scene.add(groundMesh);
 const matCache=new Map(),geoCache=new Map();
 function material(color,extra={}){const key=color+JSON.stringify(extra);if(!matCache.has(key))matCache.set(key,new T.MeshStandardMaterial({color,roughness:.83,metalness:.02,...extra}));return matCache.get(key)}
 function geometry(type,args){const key=type+':'+args.join(',');if(!geoCache.has(key))geoCache.set(key,new T[type](...args));return geoCache.get(key)}
 function add(parent,g,c,x=0,y=0,z=0,extra={}){const m=new T.Mesh(g,material(c,extra));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
 function box(p,w,h,d,c,x=0,y=0,z=0,extra){return add(p,geometry('BoxGeometry',[w,h,d]),c,x,y,z,extra)}
 function cyl(p,r1,r2,h,c,x,y,z,n=12,extra){return add(p,geometry('CylinderGeometry',[r1,r2,h,n]),c,x,y,z,extra)}
 function ball(p,xr,yr,zr,c,x,y,z,n=12){const m=add(p,geometry('SphereGeometry',[1,n,Math.max(8,Math.floor(n/2))]),c,x,y,z);m.scale.set(xr,yr,zr);return m}
 function tube(p,r,thick,c,x,y,z){return add(p,geometry('TorusGeometry',[r,thick,8,32]),c,x,y,z)}
 function wedge(p,w,h,d,c,x=0,y=0,z=0){
  const key='wedge:'+w+','+h+','+d;let g=geoCache.get(key);
  if(!g){let a=w/2,b=d/2;g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-a,0,-b,a,0,-b,-a,0,b,a,0,b,-a,h,b,a,h,b],3));g.setIndex([0,2,1,1,2,3,2,4,3,3,4,5,0,4,2,1,3,5,0,1,4,1,5,4]);g.computeVertexNormals();geoCache.set(key,g)}
  return add(p,g,c,x,y,z,{side:T.DoubleSide});
 }
 function make(a){
  const p=new T.Group(),c=a.color,colliders=[];
  const solid=(w,h,d,x=0,y=0,z=0,kind='box')=>colliders.push({w,h,d,x,y,z,kind});
  const block=(w,h,d,x=0,y=0,z=0,col=c)=>{box(p,w,h,d,col,x,y+h/2,z);solid(w,h,d,x,y,z)};
  switch(a.type){
   case 'block':block(3,2,3);break;
   case 'platform':block(5,.45,5);break;
   case 'wall':block(5,3,.35);break;
   case 'pillar':block(.9,4,.9);break;
   case 'arch':block(.65,3,.8,-1.65);block(.65,3,.8,1.65);block(4,.6,.8,0,3);break;
   case 'roof':{const r=wedge(p,4,1.5,2,c,0,0,-1);const t=wedge(p,4,1.5,2,c,0,0,1);t.rotation.y=Math.PI;solid(4,1.5,2,0,0,-1,'ramp');solid(4,1.5,2,0,0,1,'reverseRamp');break}
   case 'ramp':wedge(p,4,2.4,6,c);solid(4,2.4,6,0,0,0,'ramp');break;
   case 'stairs':for(let i=0;i<8;i++){block(3,(i+1)*.25,.5,0,0,-1.75+i*.5)}break;
   case 'skateramp':for(let i=0;i<12;i++){const h=.05+2.7*((i+1)/12)**2;const lo=i===0?0:.05+2.7*(i/12)**2;box(p,4,lo||.04,.5,c,0,(lo||.04)/2,-2.75+i*.5);wedge(p,4,h-lo,.5,c,0,lo,-2.75+i*.5);solid(4,h-lo,.5,0,lo,-2.75+i*.5,'ramp');if(lo)solid(4,lo,.5,0,0,-2.75+i*.5)}break;
   case 'rail':for(const x of [-1.6,1.6])block(.12,.85,.12,x,0,0);block(3.6,.12,.12,0,.85,0);break;
   case 'hurdle':for(const x of [-1,1])block(.12,.9,.45,x,0,0);block(2.2,.15,.12,0,.9,0,'#e7e8d8');break;
   case 'hoop':block(.18,3.2,.18,0,0,-.8);box(p,1.8,1.1,.10,'#e8e8d9',0,3.1,-.63);box(p,.68,.52,.025,c,0,3.04,-.56);const rim=tube(p,.43,.045,c,0,2.83,-.05);rim.rotation.x=Math.PI/2;for(let i=0;i<10;i++){let t=i*Math.PI/5;let m=cyl(p,.008,.008,.37,'#e4f0e5',Math.cos(t)*.32,2.62,Math.sin(t)*.32-.05,5);m.rotation.z=.12;}break;
   case 'checkpoint':{let r=tube(p,1.2,.09,c,0,1.25,0);r.material=material(c,{emissive:c,emissiveIntensity:.5});break}
   case 'tree':cyl(p,.16,.28,2.8,'#76563f',0,1.4,0);ball(p,1.35,1.6,1.25,c,0,3.0,0);ball(p,.9,.9,.85,c,.7,2.8,-.4);solid(.52,2.5,.52);break;
   case 'pine':cyl(p,.13,.22,2.5,'#73543b',0,1.25,0);for(let i=0;i<3;i++)cyl(p,0,1.4-i*.28,1.7,c,0,2.0+i*.76,0,10);solid(.45,2.5,.45);break;
   case 'rock':{const m=add(p,geometry('DodecahedronGeometry',[1,0]),c,0,.8,0);m.scale.set(1.35,1,1);solid(2.3,1.5,1.8,0,0,0,'round');break}
   case 'hill':ball(p,4,2,4,c,0,0,0,28);solid(8,2,8,0,0,0,'round');break;
   case 'water':box(p,6,.05,6,c,0,.025,0,{roughness:.28,metalness:.18,transparent:true,opacity:.76});break;
   case 'flower':for(let i=0;i<6;i++){let x=Math.sin(i*2.7)*.8,z=Math.cos(i*2.7)*.7;cyl(p,.023,.023,.42,'#49834a',x,.21,z,6);ball(p,.16,.1,.16,c,x,.47,z,8);}break;
   case 'house':block(4.5,3,4,0,0,0);box(p,.85,1.9,.06,'#55483b',0,.95,2.032);for(let x of [-1.35,1.35])box(p,.76,.9,.064,'#78b4cb',x,1.65,2.035);{let a=wedge(p,4.9,1.3,2.25,'#704e45',0,3,-1.125),b=wedge(p,4.9,1.3,2.25,'#704e45',0,3,1.125);b.rotation.y=Math.PI;solid(4.9,1.3,2.25,0,3,-1.125,'ramp');solid(4.9,1.3,2.25,0,3,1.125,'reverseRamp')}break;
   case 'tower':block(5,9,5);for(let h=1.3;h<8.5;h+=1.55){for(const x of [-1.5,0,1.5]){box(p,.8,.88,.06,'#426b83',x,h,2.53);box(p,.8,.88,.06,'#426b83',x,h,-2.53)}for(const z of [-1.5,0,1.5]){box(p,.06,.88,.8,'#426b83',2.53,h,z);box(p,.06,.88,.8,'#426b83',-2.53,h,z)}}break;
   case 'bench':block(2.4,.13,.5,0,.45,0);for(const x of [-.85,.85])block(.12,.45,.46,x,0,0,'#52636d');block(2.4,.45,.11,0,.63,-.19);break;
   case 'lamp':cyl(p,.07,.13,4,c,0,2,0);box(p,1.15,.16,.38,c,.4,4,0);box(p,.82,.055,.25,'#fff0c1',.48,3.9,0,{emissive:0xffe6a3,emissiveIntensity:1.6});solid(.2,4,.2);break;
   case 'road':box(p,6,.035,9,c,0,.0175,0);for(let i=-1;i<=1;i++)box(p,.10,.018,1.45,'#e3e1cf',0,.044,i*3);break;
   case 'fence':for(let i=-2;i<=2;i++)block(.12,1.4,.14,i,0,0);for(const h of [.48,1.0])block(4.2,.12,.12,0,h,0);break;
  }
  p.userData.id=a.id;p.userData.colliders=colliders;return p;
 }
 let grid=null;const groundColors={grass:0x72965b,sand:0xd9ba87,concrete:0x858f97,snow:0xdce9ee};
 const textures={};function groundTex(kind){
  if(textures[kind])return textures[kind];let c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),im=x.createImageData(128,128),data=im.data;let seed=2026;
  for(let i=0;i<data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)|0;let v=218+(seed>>>24)%32;if(kind==='grass'&&i%28===0)v-=22;data[i]=data[i+1]=data[i+2]=v;data[i+3]=255}x.putImageData(im,0,0);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());textures[kind]=t;return t
 }
 const spawnMarker=new T.Group();scene.add(spawnMarker);const spawnRing=tube(spawnMarker,.75,.065,'#8bffcc',0,.035,0);spawnRing.rotation.x=-Math.PI/2;spawnRing.material=material('#8bffcc',{emissive:'#5edbb6',emissiveIntensity:.8});const arrow=cyl(spawnMarker,0,.23,.55,'#8bffcc',0,1.15,0);arrow.rotation.z=Math.PI;
 const meshes=new Map();let helper=new T.BoxHelper(new T.Mesh(new T.BoxGeometry(1,1,1)),0xa0ffce);helper.visible=false;scene.add(helper);helper.material.depthTest=false;helper.renderOrder=10;
 function setEnv(){
  groundMat.color.setHex(groundColors[map.ground]);groundMat.map=groundTex(map.ground);groundMat.map.repeat.set(map.size/3,map.size/3);groundMat.needsUpdate=true;groundMesh.scale.set(map.size,map.size,1);
  if(grid){scene.remove(grid);grid.geometry.dispose();grid.material.dispose();}
  grid=new T.GridHelper(map.size,map.size,0x659f9a,0x35524a);grid.position.y=.018;grid.material.transparent=true;grid.material.opacity=.35;grid.visible=!playing;scene.add(grid);
  const env={day:[0x9ccce7,0xdbeeff,0x69795d,0xffedcd,1.9,3.0],sunset:[0xd8978b,0xf5cdd1,0x69565c,0xffab68,1.7,2.5],night:[0x182c48,0x709be8,0x394765,0xb7d2ff,.8,1.1]}[map.sky];
  scene.background=new T.Color(env[0]);scene.fog=new T.Fog(env[0],map.size*.65+35,map.size*2+100);hemi.color.setHex(env[1]);hemi.groundColor.setHex(env[2]);sun.color.setHex(env[3]);hemi.intensity=env[4];sun.intensity=env[5];
  spawnMarker.position.set(...map.spawn);spawnMarker.visible=!playing;
 }
 function syncMesh(a){let p=meshes.get(a.id);if(!p||p.userData.color!==a.color||p.userData.type!==a.type){if(p)group.remove(p);p=make(a);p.userData.color=a.color;p.userData.type=a.type;group.add(p);meshes.set(a.id,p)}p.position.set(...a.pos);p.scale.set(...a.scale);p.rotation.y=rad(a.ry);p.updateMatrixWorld(true);}
 function redraw(resetEnv=false){const ids=new Set(map.objects.map(a=>a.id));for(const [id,p] of meshes)if(!ids.has(id)){group.remove(p);meshes.delete(id)}for(const a of map.objects)syncMesh(a);if(resetEnv)setEnv();else spawnMarker.position.set(...map.spawn);updateUI();highlight()}
 function highlight(){let p=meshes.get(selected);helper.visible=!playing&&!!p;if(p){p.updateMatrixWorld(true);helper.setFromObject(p)}}
 function status(msg){$('status').textContent=msg}
 function snapshot(){return JSON.stringify({map,selected})}
 function command(fn,msg,env=false){undoStack.push(snapshot());if(undoStack.length>40)undoStack.shift();redoStack=[];fn();dirty=true;redraw(env);status(msg); }
 function historyStep(reverse){const from=reverse?undoStack:redoStack,to=reverse?redoStack:undoStack;if(!from.length)return;to.push(snapshot());const prev=JSON.parse(from.pop());map=clean(prev.map);selected=prev.selected;if(!map.objects.some(a=>a.id===selected))selected=null;dirty=true;redraw(true);status(reverse?'Modification annulée.':'Modification rétablie.')}
 for(const id of ['undo','undo2'])$(id).onclick=()=>historyStep(true);for(const id of ['redo','redo2'])$(id).onclick=()=>historyStep(false);
 const tabs=['objects','properties','maps'];function tab(id){for(const k of tabs)$(k).hidden=k!==id;document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===id)))}
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{if(b.dataset.tab==='properties')setMode('select');tab(b.dataset.tab)});
 function setMode(m){mode=m;for(const k of ['place','select','spawn'])$(k+'Mode').setAttribute('aria-pressed',String(k===m));if(m!=='select'&&m!=='move')selected=null;highlight();updateSelection();palette();$('hint').textContent={place:'Touche le terrain ou le dessus d’un objet pour construire.',select:'Touche un objet pour le modifier.',spawn:'Touche le sol ou une plateforme pour placer le départ.',move:'Touche un nouvel emplacement pour déplacer l’objet.'}[mode];}
 $('placeMode').onclick=()=>setMode('place');$('selectMode').onclick=()=>setMode('select');$('spawnMode').onclick=()=>setMode('spawn');
 function palette(){const root=$('palette');root.replaceChildren();let cat=$('category').value;for(const [type,[name,icon,category,color]] of Object.entries(items)){if(cat!=='all'&&cat!==category)continue;const b=document.createElement('button');b.className='object';b.dataset.item=type;b.setAttribute('aria-pressed',String(type===chosen&&mode==='place'));const i=document.createElement('i');i.textContent=icon;const label=document.createElement('span');label.textContent=name;b.append(i,label);b.onclick=()=>{chosen=type;$('newColor').value=color;setMode('place');palette();status(name+' sélectionné. Touche la carte.');};root.append(b)}}
 $('category').onchange=palette;$('newColor').value=items[chosen][3];
 function updateSelection(){const a=map.objects.find(a=>a.id===selected);$('selection').hidden=!a;$('noSelection').hidden=!!a;if(!a)return;$('selectedName').textContent=items[a.type][0];$('objColor').value=a.color;['px','py','pz','sx','sy','sz','ry'].forEach((id,i)=>{$(id).value=i<3?a.pos[i]:i<6?a.scale[i-3]:a.ry})}
 function updateUI(){ $('viewName').textContent=map.name;$('viewState').textContent=(playing?'Test libre':'Édition')+' · '+map.objects.length+' objet'+(map.objects.length===1?'':'s');$('save').textContent=dirty?'Enregistrer *':'Enregistrer';for(const id of ['undo','undo2'])$(id).disabled=!undoStack.length;for(const id of ['redo','redo2'])$(id).disabled=!redoStack.length;$('mapName').value=map.name;$('ground').value=map.ground;$('size').value=String(map.size);$('sky').value=map.sky;updateSelection();}
 function editSelected(fn,msg){const a=map.objects.find(a=>a.id===selected);if(a)command(()=>fn(a),msg);}
 for(const id of ['px','py','pz','sx','sy','sz','ry'])$(id).onchange=()=>{
  const q=['px','py','pz','sx','sy','sz','ry'].indexOf(id),v=Number($(id).value);if(!Number.isFinite(v)||$(id).value===''){updateSelection();return}
  editSelected(a=>{let b=map.size/2-1;if(q<3)a.pos[q]=round(clamp(v,q===1?0:-b,q===1?38:b));else if(q<6)a.scale[q-3]=round(clamp(v,.25,8));else a.ry=(v%360+360)%360},'Objet modifié.');
 };
 $('objColor').onchange=()=>editSelected(a=>a.color=$('objColor').value,'Couleur modifiée.');
 $('rotateL').onclick=()=>editSelected(a=>a.ry=(a.ry+345)%360,'Rotation modifiée.');
 $('rotateR').onclick=()=>editSelected(a=>a.ry=(a.ry+15)%360,'Rotation modifiée.');
 $('up').onclick=()=>editSelected(a=>a.pos[1]=Math.min(38,a.pos[1]+.5),'Objet monté.');
 $('down').onclick=()=>editSelected(a=>a.pos[1]=Math.max(0,a.pos[1]-.5),'Objet descendu.');
 $('move').onclick=()=>setMode('move');
 $('duplicate').onclick=()=>{if(map.objects.length>=250){status('Limite de 250 objets atteinte.');return}const a=map.objects.find(a=>a.id===selected);if(a)command(()=>{const b=JSON.parse(JSON.stringify(a));b.id=newId();b.pos[0]=clamp(b.pos[0]+2,-map.size/2+1,map.size/2-1);map.objects.push(b);selected=b.id},'Objet dupliqué.');};
 $('delete').onclick=()=>{if(selected)command(()=>{map.objects=map.objects.filter(a=>a.id!==selected);selected=null},'Objet supprimé.');};
 $('mapName').onchange=()=>command(()=>map.name=$('mapName').value.trim().slice(0,36)||'Ma carte','Nom modifié.');
 $('ground').onchange=()=>command(()=>map.ground=$('ground').value,'Terrain modifié.',true);
 $('sky').onchange=()=>command(()=>map.sky=$('sky').value,'Ambiance modifiée.',true);
 $('size').onchange=()=>command(()=>{map.size=Number($('size').value);let bound=map.size/2-1;for(const a of [...map.objects,{pos:map.spawn}]){a.pos[0]=clamp(a.pos[0],-bound,bound);a.pos[2]=clamp(a.pos[2],-bound,bound);}},'Dimensions modifiées.',true);
 // Saved map slots and portable copies.
 function listMaps(){const div=$('savedMaps');div.replaceChildren();if(!library.length){const p=document.createElement('p');p.className='note';p.textContent='Aucune carte enregistrée.';div.append(p);return}for(const m of library){const row=document.createElement('div');row.className='map-item';const open=document.createElement('button');open.textContent=m.name+' · '+m.objects.length+' obj.';open.onclick=()=>{if(!canLeave())return;loadMap(clean(m));status('Carte chargée.');};const del=document.createElement('button');del.textContent='×';del.setAttribute('aria-label','Supprimer '+m.name);del.className='danger';del.onclick=()=>{if(!confirm('Supprimer la sauvegarde « '+m.name+' » ?'))return;try{const next=library.filter(a=>a.id!==m.id);localStorage.setItem(KEY,JSON.stringify(next));library=next;listMaps();if(map.id===m.id){map.id=newId();dirty=true;updateUI()}status('Sauvegarde supprimée.')}catch{status('Stockage indisponible.')}};row.append(open,del);div.append(row)}}
 function saveMap(){const next=library.filter(a=>a.id!==map.id);if(next.length>=12){status('12 cartes maximum. Supprime une ancienne sauvegarde ou exporte-la.');return false}next.unshift(clean(map));try{localStorage.setItem(KEY,JSON.stringify(next));localStorage.setItem(KEY+':last',map.id);library=next;dirty=false;updateUI();listMaps();status('Carte enregistrée sur cet appareil.');return true}catch{status('Enregistrement impossible. Exporte ta carte pour la conserver.');return false}}
 $('save').onclick=$('save2').onclick=saveMap;
 function canLeave(){return !dirty||confirm('Quitter la carte sans enregistrer les dernières modifications ?')}
 function loadMap(m,unsaved=false){map=m;selected=null;undoStack=[];redoStack=[];dirty=unsaved;setMode('place');camCenter.set(map.spawn[0],0,map.spawn[2]);dist=32;redraw(true);palette();listMaps();try{localStorage.setItem(KEY+':last',map.id)}catch{}}
 $('newMap').onclick=()=>{if(!canLeave())return;loadMap(fresh('Carte '+(library.length+1)),true);tab('objects');status('Nouvelle carte.');};
 let exchangeMode='share';const dlg=$('exchange');
 function shareText(){const url=new URL(location.href);url.hash='map='+pack(map);return url.href}
 $('shareMap').onclick=()=>{exchangeMode='share';$('exchangeTitle').textContent='Partager ma carte';$('exchangeHelp').textContent='Copie le lien pour qu’un ami puisse ouvrir une copie de ta carte dans son navigateur. Pour une grande carte, envoie le fichier JSON.';$('mapCode').value=location.hostname==='appassets.androidplatform.net'?'https://folleyeloise-cloud.github.io/Zenlox5844/motion-editor.html?v=6#map='+pack(map):shareText();$('exchangeAction').textContent='Copier le lien';$('exchangeStatus').textContent='';$('downloadMap').hidden=false;$('fileLabel').hidden=true;dlg.showModal()};
 $('importMap').onclick=()=>{exchangeMode='import';$('exchangeTitle').textContent='Importer une carte';$('exchangeHelp').textContent='Colle le lien ou le code reçu, ou ouvre un fichier JSON.';$('mapCode').value='';$('exchangeAction').textContent='Importer';$('exchangeStatus').textContent='';$('downloadMap').hidden=true;$('fileLabel').hidden=false;dlg.showModal()};
 $('closeExchange').onclick=()=>dlg.close();
 function importText(s){try{let m=parse(s);if(!canLeave())return;loadMap(m,true);dlg.close();tab('objects');status('Carte importée. Tu peux la modifier et l’enregistrer.')}catch(e){$('exchangeStatus').textContent=e.message||'Carte invalide.'}}
 $('exchangeAction').onclick=async()=>{if(exchangeMode==='import'){importText($('mapCode').value);return}try{await navigator.clipboard.writeText($('mapCode').value);$('exchangeStatus').textContent='Lien copié !'}catch{$('mapCode').focus();$('mapCode').select();try{if(document.execCommand('copy')){$('exchangeStatus').textContent='Lien copié !';return}}catch{}$('exchangeStatus').textContent='Sélectionne le lien et appuie sur Copier.'}};
 $('downloadMap').onclick=()=>{if(location.hostname==='appassets.androidplatform.net'){location.href='https://appassets.androidplatform.net/game/__export_map.json#'+encodeURIComponent(JSON.stringify(map));return}const url=URL.createObjectURL(new Blob([JSON.stringify(map,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ZENLOX-carte.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000)};
 $('uploadMap').onchange=async()=>{let file=$('uploadMap').files[0];if(!file)return;if(file.size>200000){$('exchangeStatus').textContent='Fichier trop grand.';return}try{importText(await file.text())}catch{$('exchangeStatus').textContent='Impossible de lire ce fichier.'}$('uploadMap').value=''};
 // Camera and pointer picking.
 const camCenter=new T.Vector3(),desired=new T.Vector3(),look=new T.Vector3(),ray=new T.Raycaster(),ndc=new T.Vector2(),pointers=new Map();let orbit=.62,pitch=.72,dist=32,playOrbit=Math.PI+.25,playPitch=.22,playDist=5.2,gesture=false;
 function resize(){const r=$('view').getBoundingClientRect();if(r.width&&r.height){renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix()}}new ResizeObserver(resize).observe($('view'));resize();
 $('camHome').onclick=()=>{camCenter.set(map.spawn[0],0,map.spawn[2]);dist=32;pitch=.72;orbit=.62};$('camIn').onclick=()=>dist=clamp(dist*.78,4,map.size*1.6);$('camOut').onclick=()=>dist=clamp(dist*1.27,4,map.size*1.6);
 function pan(dx,dz){camCenter.x=clamp(camCenter.x+(Math.cos(orbit)*dx+Math.sin(orbit)*dz),-map.size/2,map.size/2);camCenter.z=clamp(camCenter.z+(-Math.sin(orbit)*dx+Math.cos(orbit)*dz),-map.size/2,map.size/2)}
 document.querySelectorAll('[data-pan]').forEach(b=>b.onclick=()=>{let [x,z]=b.dataset.pan.split(',').map(Number);pan(x*dist*.17,z*dist*.17)});
 $('focus').onclick=()=>{let a=map.objects.find(a=>a.id===selected);if(a){camCenter.set(a.pos[0],a.pos[1],a.pos[2]);dist=13}};
 function pick(e){const rect=$('canvas').getBoundingClientRect();ndc.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(ndc,camera);const objects=[...meshes.values()].filter(p=>mode!=='move'||p.userData.id!==selected);const hit=ray.intersectObjects([...objects,groundMesh],true)[0];if(!hit)return;let p=hit.object;while(p&&!p.userData.id)p=p.parent;const id=p?.userData.id,step=Number($('snap').value),snap=n=>round(step?Math.round(n/step)*step:n),b=map.size/2-1;
  if(mode==='select'){selected=id||null;highlight();updateSelection();tab('properties');status(selected?'Objet sélectionné.':'Aucun objet sélectionné.');return}
  let pos=[clamp(snap(hit.point.x),-b,b),clamp(round(hit.point.y,20),0,38),clamp(snap(hit.point.z),-b,b)];
  if(mode==='spawn'){command(()=>map.spawn=pos,'Point de départ placé.');return}
  if(mode==='move'){editSelected(a=>a.pos=pos,'Objet déplacé.');setMode('select');tab('properties');return}
  if(map.objects.length>=250){status('Limite de 250 objets atteinte.');return}
  command(()=>{const a={id:newId(),type:chosen,pos,scale:[1,1,1],ry:0,color:$('newColor').value};map.objects.push(a);selected=a.id},items[chosen][0]+' ajouté.'); 
 }
 const canvas=$('canvas');canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerdown=e=>{if(!pointers.size)gesture=false;else gesture=true;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,button:e.button});canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{const a=pointers.get(e.pointerId);if(!a)return;let dx=e.clientX-a.x,dy=e.clientY-a.y;if(Math.hypot(e.clientX-a.startX,e.clientY-a.startY)>7)gesture=true;
  const others=[...pointers.entries()].filter(([id])=>id!==e.pointerId);
  if(others.length){gesture=true;const b=others[0][1],d0=Math.hypot(a.x-b.x,a.y-b.y),d1=Math.hypot(e.clientX-b.x,e.clientY-b.y);if(d0>3&&d1>3){if(playing)playDist=clamp(playDist*d0/d1,3,12);else{dist=clamp(dist*d0/d1,4,map.size*1.6);pan(-dx*.035*dist/10,dy*.035*dist/10)}}}
  else if(gesture){if(playing){playOrbit-=dx*.009;playPitch=clamp(playPitch+dy*.006,-.12,1.1)}else if(a.button===2||e.shiftKey){pan(-dx*dist*.002,dy*dist*.002)}else{orbit-=dx*.008;pitch=clamp(pitch+dy*.006,.18,1.48)}}
  a.x=e.clientX;a.y=e.clientY;
 };
 canvas.onpointerup=e=>{const a=pointers.get(e.pointerId);if(a&&!gesture&&!playing&&a.button===0)pick(e);pointers.delete(e.pointerId)};canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);canvas.addEventListener('wheel',e=>{e.preventDefault();if(playing)playDist=clamp(playDist*Math.exp(e.deltaY*.001),3,12);else dist=clamp(dist*Math.exp(e.deltaY*.001),4,map.size*1.6)},{passive:false});
 // Shared avatar and collision/parkour physics.
 const athlete=window.zenAthlete(T,scene,renderer),avatar=athlete.root;avatar.visible=false;
 let boost=1,feet=new T.Vector3(),vel=new T.Vector2(),vy=0,grounded=true,jx=0,jy=0,padId=null;const keys=new Set();
 function surfaces(x,z){
  const result=[];
  for(const a of map.objects){const g=meshes.get(a.id);if(!g)continue;const dx=x-a.pos[0],dz=z-a.pos[2],r=rad(a.ry),lx=(dx*Math.cos(r)-dz*Math.sin(r))/a.scale[0],lz=(dx*Math.sin(r)+dz*Math.cos(r))/a.scale[2];
   for(const c of g.userData.colliders){const u=lx-c.x,v=lz-c.z;if(Math.abs(u)>c.w/2||Math.abs(v)>c.d/2)continue;let h=c.h;if(c.kind==='ramp')h*=clamp(v/c.d+.5,0,1);else if(c.kind==='reverseRamp')h*=clamp(.5-v/c.d,0,1);else if(c.kind==='round'){const q=(u/(c.w/2))**2+(v/(c.d/2))**2;if(q>=1)continue;h*=Math.sqrt(1-q)}result.push([a.pos[1]+c.y*a.scale[1],a.pos[1]+(c.y+h)*a.scale[1]])}
  }return result;
 }
 function floorAt(x,z,ceiling){let f=0;for(const [,top] of surfaces(x,z))if(top<=ceiling)f=Math.max(f,top);return f;}
 function wallAt(x,z,y,step){for(const [bottom,top] of surfaces(x,z))if(bottom<y+1.55&&top>y+step)return true;return false}
 function respawn(){feet.set(...map.spawn);feet.y=floorAt(feet.x,feet.z,Math.max(feet.y+.28,.5));vel.set(0,0);vy=0;grounded=true;avatar.position.copy(feet);avatar.rotation.y=0;}
 function clearKeys(){keys.clear();jx=jy=0;padId=null;$('stick').style.transform='none';}
 function switchPlay(on){if(playing===on)return;playing=on;clearKeys();document.body.classList.toggle('playing',on);$('edit').setAttribute('aria-pressed',String(!on));$('play').hidden=on;$('backEdit').hidden=!on;$('gameControls').hidden=!on;$('hint').hidden=on;$('cameraPad').hidden=on;$('cameraTools').hidden=on;avatar.visible=on;grid.visible=!on;spawnMarker.visible=!on;highlight();if(on){boost=K.motionBoost();running=false;$('run').setAttribute('aria-pressed','false');respawn();playOrbit=Math.PI+.3;playPitch=.22;playDist=5.2;}else{status('Retour à l’éditeur.')}resize();updateUI()}
 $('edit').onclick=$('backEdit').onclick=()=>switchPlay(false);$('play').onclick=()=>switchPlay(true);$('respawn').onclick=respawn;
 $('run').onclick=()=>{running=!running;$('run').setAttribute('aria-pressed',String(running))};function jump(){if(playing&&grounded){vy=6.9*Math.sqrt(boost);grounded=false}}$('jump').onclick=jump;
 const pad=$('joystick');function updatePad(e){const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,range=r.width*.33,d=Math.max(range,Math.hypot(x,y));jx=x/d;jy=y/d;$('stick').style.transform='translate('+jx*range+'px,'+jy*range+'px)'}
 pad.onpointerdown=e=>{if(padId!==null)return;padId=e.pointerId;pad.setPointerCapture(e.pointerId);updatePad(e)};pad.onpointermove=e=>{if(e.pointerId===padId)updatePad(e)};pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===padId)clearKeys()};
 const movingKeys=['z','q','s','d','w','a','arrowleft','arrowup','arrowright','arrowdown',' ','shift'];addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(playing&&movingKeys.includes(k)){e.preventDefault();keys.add(k);if(k===' '&&!e.repeat)jump()}else if(!playing&&e.ctrlKey&&!['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)&&k==='z'){e.preventDefault();historyStep(!e.shiftKey)}});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>{clearKeys();pointers.clear()});
 function updatePlayer(dt,gp){
  playOrbit-=gp.rx*dt*2.35;playPitch=clamp(playPitch+gp.ry*dt*1.35,-.12,.95);if(gp.pressed[0])jump();
  const k=(...names)=>names.some(n=>keys.has(n))?1:0;let x=jx+gp.x+k('d','arrowright')-k('q','a','arrowleft'),z=-jy-gp.y+k('z','w','arrowup')-k('s','arrowdown'),len=Math.max(1,Math.hypot(x,z));x/=len;z/=len;const fast=running||keys.has('shift')||gp.buttons[10],cap=(fast?6.6:3.3)*boost,dx=(x*Math.cos(playOrbit)-z*Math.sin(playOrbit))*cap,dz=(-x*Math.sin(playOrbit)-z*Math.cos(playOrbit))*cap;
  vel.x+=(dx-vel.x)*(1-Math.exp(-dt*12));vel.y+=(dz-vel.y)*(1-Math.exp(-dt*12));const edge=map.size/2-.4;
  let nx=clamp(feet.x+vel.x*dt,-edge,edge),nz=clamp(feet.z+vel.y*dt,-edge,edge),step=grounded?.36:.06;
  if(!wallAt(nx,feet.z,feet.y,step))feet.x=nx;else vel.x=0;
  if(!wallAt(feet.x,nz,feet.y,step))feet.z=nz;else vel.y=0;
  let old=feet.y,floor=floorAt(feet.x,feet.z,old+step);
  if(grounded&&vy<=0&&floor>=old-.36){feet.y=floor;vy=0;}else{vy-=15*dt;let next=old+vy*dt;if(vy<0){const landing=floorAt(feet.x,feet.z,old+.04);if(next<=landing){next=landing;vy=0;grounded=true}else grounded=false}else{for(const [bottom,top] of surfaces(feet.x,feet.z)){if(old+1.72<=bottom&&next+1.72>=bottom){next=bottom-1.72;vy=0}}grounded=false}feet.y=Math.max(0,next)}
  avatar.position.copy(feet);avatar.position.y+=.025;
  let speed=vel.length();if(speed>.11){let angle=Math.atan2(vel.x,vel.y),delta=Math.atan2(Math.sin(angle-avatar.rotation.y),Math.cos(angle-avatar.rotation.y));avatar.rotation.y+=delta*(1-Math.exp(-dt*13));}
  athlete.pose(dt,Math.min(1,speed/3.2),!grounded,speed<.1?'idle':fast?'run':'walk');
  look.set(feet.x,feet.y+1.35,feet.z);desired.set(feet.x+Math.sin(playOrbit)*playDist*Math.cos(playPitch),look.y+Math.sin(playPitch)*playDist+.2,feet.z+Math.cos(playOrbit)*playDist*Math.cos(playPitch));
  sun.target.position.copy(feet);sun.position.set(feet.x-25,feet.y+40,feet.z+25);
 }
 const clock=new T.Clock();let wasPlaying=false;
 function frame(){requestAnimationFrame(frame);const dt=Math.min(.05,clock.getDelta());const gp=window.ZenGamepad.read(playing);if(playing)updatePlayer(dt,gp);else{look.copy(camCenter);desired.set(camCenter.x+Math.sin(orbit)*dist*Math.cos(pitch),camCenter.y+dist*Math.sin(pitch),camCenter.z+Math.cos(orbit)*dist*Math.cos(pitch));sun.target.position.copy(camCenter);sun.position.set(camCenter.x-25,40,camCenter.z+25)}if(wasPlaying!==playing||camera.position.distanceTo(desired)>map.size)camera.position.copy(desired);else camera.position.lerp(desired,1-Math.exp(-dt*15));wasPlaying=playing;camera.lookAt(look);renderer.render(scene,camera)}
 palette();redraw(true);listMaps();camCenter.set(map.spawn[0],0,map.spawn[2]);camera.position.set(17,21,25);if(sharedError)status(sharedError);else if(sharedLoaded)status('Carte partagée ouverte. Enregistre-la pour la garder.');$('loading').hidden=true;frame();
}
start().catch(e=>{console.error(e);$('loadText').textContent='Impossible de charger la 3D. Vérifie ta connexion.';$('retry').hidden=false});
