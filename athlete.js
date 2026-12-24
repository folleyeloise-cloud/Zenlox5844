window.zenAthlete=function(T,scene,renderer,profile=window.ZenProfile.get(),preset,walk){
const Z=window.ZenProfile;
const mats={};function mat(color){return mats[color]||=(new T.MeshStandardMaterial({color,roughness:.83,metalness:.02}))}
let noiseSeed=92011;
function random(){noiseSeed=(Math.imul(noiseSeed,1664525)+1013904223)|0;return (noiseSeed>>>0)/4294967296}
function surfaceTexture(type,repeat=1){
 const n=128,c=document.createElement('canvas');c.width=c.height=n;const ctx=c.getContext('2d'),im=ctx.createImageData(n,n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,r=random();let v=type==='cloth'?220+20*r-((x+y)%3===0?18:0):type==='grass'?188+46*r:201+45*r;
  im.data[i]=v;im.data[i+1]=v;im.data[i+2]=v;im.data[i+3]=255;
 }
 ctx.putImageData(im,0,0);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(repeat,repeat);tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex;
}

const clothTex=surfaceTexture('cloth',4);
function mesh(g,m,parent,x=0,y=0,z=0,shadow=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}

function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}

const root=group(scene),body=group(root,0,.91,0);
const skin=new T.MeshStandardMaterial({color:profile.skin,roughness:.65,metalness:0});
const topMat=new T.MeshStandardMaterial({color:0x182b38,map:clothTex,roughness:.9}),bottomMat=new T.MeshStandardMaterial({color:0x233d47,map:clothTex,roughness:.92}),trimMat=new T.MeshStandardMaterial({color:0x7affc3,roughness:.7}),shoeMat=new T.MeshStandardMaterial({color:0xe9f1e9,roughness:.7});
const soleMat=mat(0x26373e),laceMat=mat(0xfaf5e9),hairMat=mat(0x1e2528);
function form(parent,w,h,d,m,x,y,z){const o=mesh(new T.SphereGeometry(1,24,16),m,parent,x,y,z);o.scale.set(w,h,d);return o}
function capsule(parent,r,len,m,x,y,z){return mesh(new T.CapsuleGeometry(r,Math.max(.001,len-2*r),6,16),m,parent,x,y,z)}
// Smooth elliptical cross-sections keep proportions human rather than toy-like.
function loft(parent,sections,material,x=0,y=0,z=0,n=24){
 const pos=[],uv=[],idx=[];
 for(let j=0;j<sections.length;j++){
  const [height,rx,rz,offset=0]=sections[j];
  for(let i=0;i<=n;i++){let a=i/n*Math.PI*2;pos.push(Math.sin(a)*rx,height,Math.cos(a)*rz+offset);uv.push(i/n,j/(sections.length-1))}
 }
 for(let j=0;j<sections.length-1;j++)for(let i=0;i<n;i++){let k=j*(n+1)+i,l=k+n+1;idx.push(k,k+1,l,k+1,l+1,l)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mesh(g,material,parent,x,y,z)
}
function tube(parent,pts,r,m){const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));return mesh(new T.TubeGeometry(curve,Math.max(4,pts.length*5),r,6,false),m,parent)}
loft(body,[[-.12,.04,.055],[-.09,.17,.12],[.0,.22,.141],[.09,.226,.139],[.16,.19,.12],[.18,.03,.025]],bottomMat);
const chest=group(body,0,.14,0);
loft(chest,[[0,.165,.11],[.04,.186,.126],[.15,.202,.13],[.3,.238,.145],[.42,.253,.137],[.48,.21,.115],[.54,.105,.086],[.552,.08,.07]],topMat);
loft(chest,[[-.004,.166,.11],[.018,.194,.13],[.045,.194,.13],[.064,.185,.126]],bottomMat);
tube(chest,[[0,.065,.13],[0,.21,.139],[0,.37,.144],[0,.505,.093]],.006,trimMat);
for(const s of [-1,1]){
 tube(chest,[[s*.21,.38,.087],[s*.17,.25,.115],[s*.155,.11,.105]],.0038,mat(0x283941));
 tube(chest,[[s*.128,.14,.125],[s*.084,.20,.127]],.0035,trimMat);
}
loft(chest,[[.5,.075,.069],[.54,.099,.085],[.6,.093,.083],[.62,.075,.066]],bottomMat);
loft(chest,[[.53,.057,.055],[.58,.069,.06],[.66,.063,.056],[.70,.052,.044]],skin);
const head=group(chest,0,.72,.005);
loft(head,[[-.122,.018,.036,.014],[-.108,.061,.063,.013],[-.074,.089,.079,.014],[-.02,.101,.092,.008],[.045,.105,.096,-.003],[.094,.088,.084,-.014],[.132,.047,.05,-.015],[.142,.003,.004,-.015]],skin,0,0,0,36);
form(head,.105,.057,.105,hairMat,0,.09,-.019);
form(head,.10,.032,.099,hairMat,-.008,.134,-.018);
for(let i=0;i<7;i++){const x=(i-3)*.024;form(head,.031,.023,.049,hairMat,x,.125- Math.abs(x)*.1,.035)}
for(const side of [-1,1]){
 form(head,.023,.038,.018,skin,side*.102,-.019,-.007);
 form(head,.012,.024,.009,mat(0x99715b),side*.108,-.023,.004);
 form(head,.024,.0105,.0105,mat(0xf2eee6),side*.041,.016,.088);
 form(head,.009,.009,.003,mat(0x514139),side*.041,.016,.098);
 form(head,.004,.005,.003,mat(0x202327),side*.041,.016,.102);
 const brow=form(head,.029,.0055,.004,hairMat,side*.041,.04,.093);brow.rotation.z=side*-.13;
 form(head,.045,.009,.013,skin,side*.041,.028,.088);
}
form(head,.018,.031,.025,skin,0,-.013,.09);
form(head,.024,.012,.016,skin,0,-.035,.107);
form(head,.029,.004,.010,mat(0x885746),0,-.068,.096);
form(head,.025,.0045,.008,skin,0,-.074,.098);
const rigs=[];
for(const side of [-1,1]){
 const hip=group(body,side*.133,-.025,0),knee=group(hip,0,-.43,0),foot=group(knee,0,-.43,0);
 loft(hip,[[-.435,.069,.075],[-.37,.078,.084],[-.23,.093,.097],[-.07,.116,.112],[.03,.111,.103]],bottomMat);
 loft(knee,[[-.43,.048,.052],[-.37,.057,.058],[-.2,.071,.074],[-.09,.079,.087],[.04,.069,.078]],bottomMat);
 tube(hip,[[side*.104,-.055,.028],[side*.088,-.23,.025],[side*.066,-.39,.022]],.0035,trimMat);
 tube(knee,[[side*.066,-.04,.021],[side*.071,-.18,.018],[side*.048,-.4,.017]],.003,trimMat);
 loft(knee,[[-.43,.048,.052],[-.407,.053,.056],[-.39,.053,.055]],topMat);
 form(foot,.088,.051,.15,shoeMat,0,-.022,.045);
 form(foot,.082,.046,.09,shoeMat,0,.004,-.042);
 form(foot,.092,.019,.157,soleMat,0,-.073,.045);
 form(foot,.091,.012,.157,laceMat,0,-.054,.045);
 form(foot,.062,.025,.088,trimMat,0,.026,.067);
 for(let j=0;j<4;j++){const l=mesh(new T.BoxGeometry(.091,.009,.013),laceMat,foot,0,.047-j*.003,.025+j*.024);l.rotation.y=j%2?.13:-.13}
 const shoulder=group(chest,side*.249,.425,0),elbow=group(shoulder,0,-.287,0);
 loft(shoulder,[[-.29,.06,.062],[-.22,.066,.071],[-.085,.087,.08],[.00,.086,.084],[.034,.052,.047]],topMat);
 loft(elbow,[[-.265,.042,.044],[-.22,.047,.054],[-.1,.057,.065],[.02,.061,.061]],topMat);
 loft(elbow,[[-.267,.044,.046],[-.245,.046,.049],[-.229,.045,.05]],trimMat);
 const hand=group(elbow,0,-.279,0);
 form(hand,.042,.052,.026,skin,0,-.036,0);
 for(let i=0;i<4;i++){const xx=(i-1.5)*.019;form(hand,.011,.036-i*.002,.014,skin,xx,-.084,.008)}
 const thumb=form(hand,.017,.041,.016,skin,side*-.04,-.033,.013);thumb.rotation.z=-side*.36;
 rigs.push({s:side,hip,knee,foot,shoulder,elbow,hand});
}

const styles=Z.walkStyles;
let phase=0,selected=walk||Z.getWalk();
const colorways=[['Carbone Menthe',0x1e2c34,0x243d49,0x75ffca,0xe9f1e9],['Bleu Foudre',0x2a5a85,0x233143,0x71ddff,0xe8f2ff],['Sable',0xbba78b,0x42464a,0xfff1c8,0xeee7d9],['Feu Rouge',0x9f433e,0x242a34,0xffb76b,0xffefe0],['Forêt',0x3e614e,0x243931,0xd4e88b,0xe4e9d8]];
colorways.push(['Ma tenue',parseInt(profile.shirt.slice(1),16),parseInt(profile.pants.slice(1),16),0xf0f6ff,0xf5f5ee]);let outfit=preset??Number(Z.read('zenMotionOutfit',5));if(!Number.isInteger(outfit)||!colorways[outfit])outfit=5;

function dress(i){const o=colorways[i];topMat.color.setHex(o[1]);bottomMat.color.setHex(o[2]);trimMat.color.setHex(o[3]);shoeMat.color.setHex(o[4]);}
dress(outfit);
// Each style uses its own foot trajectory, body attitude, arm pattern and airborne pose.
// Units: metres, radians, cycles per second. +Z is forward.
const routines={
 classic:{stride:.25,lift:.08,stance:.63,hz:1.55,height:.902,bob:.018,roll:.025,twist:.10,lean:.015,spread:0,turn:.05,run:[.36,.18,.46,2.1,.867,.035,.23],idle:[.90,.025,.05],jump:[-.67,.38,1.10,.65,-.95,-.70,.30]},
 sport:{stride:.30,lift:.16,stance:.53,hz:1.90,height:.875,bob:.030,roll:.035,twist:.17,lean:.24,spread:.005,turn:0,run:[.36,.28,.40,2.65,.85,.042,.46],idle:[.86,.13,.30],jump:[-1.10,.55,1.32,.93,-1.23,.67,.34]},
 street:{stride:.24,lift:.065,stance:.72,hz:1.25,height:.878,bob:.028,roll:.15,twist:.25,lean:-.06,spread:.052,turn:.23,run:[.30,.16,.51,1.9,.85,.045,.09],idle:[.88,-.08,.22],jump:[-.82,-.15,1.25,.78,-1.10,.30,.67]},
 relaxed:{stride:.16,lift:.026,stance:.76,hz:1.13,height:.88,bob:.009,roll:.045,twist:.035,lean:.09,spread:.028,turn:.14,run:[.25,.10,.65,1.72,.86,.018,.12],idle:[.87,.11,.08],jump:[-.46,.08,.70,.65,-.32,-.32,.15]},
 hero:{stride:.32,lift:.095,stance:.60,hz:1.36,height:.904,bob:.013,roll:.018,twist:.18,lean:-.14,spread:.056,turn:.09,run:[.37,.19,.48,2.01,.885,.027,.12],idle:[.91,-.17,.25],jump:[-.96,.25,1.28,.72,-1.90,.62,.44]},
 ninja:{stride:.24,lift:.12,stance:.51,hz:2.08,height:.715,bob:.014,roll:.035,twist:.06,lean:.47,spread:-.035,turn:-.04,run:[.32,.23,.40,2.85,.70,.024,.66],idle:[.75,.39,.18],jump:[-1.43,-1.13,1.82,1.55,.94,.62,.43]},
 robot:{stride:.22,lift:.066,stance:.62,hz:1.19,height:.90,bob:.002,roll:0,twist:0,lean:0,spread:.018,turn:0,run:[.30,.12,.51,2.08,.88,.008,.035],idle:[.90,0,.0],jump:[-.48,-.48,.65,.65,-.80,-.80,.36]},
 bounce:{stride:.20,lift:.16,stance:.44,hz:1.84,height:.89,bob:.092,roll:.10,twist:.17,lean:-.02,spread:.026,turn:.08,run:[.30,.24,.35,2.12,.88,.115,.08],idle:[.88,.02,.30],jump:[-.83,-.83,1.50,1.50,-1.92,-1.92,.58]},
 elegant:{stride:.29,lift:.045,stance:.69,hz:1.32,height:.908,bob:.012,roll:.105,twist:.28,lean:-.12,spread:-.10,turn:.025,run:[.30,.12,.52,2.05,.88,.026,.02],idle:[.91,-.12,.14],jump:[-.27,.65,.62,.92,-.65,-1.24,.94]},
 cartoon:{stride:.33,lift:.25,stance:.50,hz:1.60,height:.88,bob:.055,roll:.19,twist:.34,lean:.13,spread:.072,turn:.22,run:[.36,.31,.36,2.47,.85,.095,.34],idle:[.85,.02,.39],jump:[-.98,.85,1.50,1.03,-2.25,-2.25,.90]},
 glide:{stride:.37,lift:.011,stance:.82,hz:.85,height:.84,bob:.003,roll:.095,twist:.10,lean:.09,spread:.055,turn:.34,run:[.37,.045,.68,1.40,.80,.009,.18],idle:[.86,.04,.30],jump:[-.18,.35,.47,.45,-.08,-.08,1.18]},
 power:{stride:.32,lift:.10,stance:.75,hz:1.02,height:.80,bob:.045,roll:.09,twist:.19,lean:.23,spread:.105,turn:.20,run:[.36,.19,.54,1.78,.76,.063,.38],idle:[.82,.20,.42],jump:[-1.28,-1.05,1.66,1.48,-1.65,-1.65,.55]},
};
const TAU=Math.PI*2, clamp=T.MathUtils.clamp;
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
let gaitStrength=0,runBlend=0,airBlend=0,airTime=0,wasAir=false,idleTime=0;
const footProbe=new T.Vector3(),rootInverse=new T.Matrix4();
function footTarget(id,u,stance,step,lift,s){
 // Deliberate swing profiles: robot locks at discrete beats, bounce hops, glide sweeps low.
 if(id==='robot'){const beat=u*8;u=(Math.floor(beat)+ease(clamp((beat%1)*2.7,0,1)))/8}
 if(u<stance){
   const f=u/stance;
   let travel=id==='power'?lerp(f,ease(f),.40):id==='glide'?ease(f):f;
   const tip=id==='robot'||id==='glide'?0:id==='power'?.16*Math.sin(Math.PI*f):.07*Math.sin(Math.PI*f);
   return{z:step*(1-2*travel),y:0,tip,x:0};
 }
 const f=clamp((u-stance)/(1-stance),0,1),q=ease(f),arch=Math.sin(Math.PI*f);
 let z=step*(2*q-1),y=lift*arch,tip=.12*Math.sin(TAU*f),x=0;
 switch(id){
  case 'sport':y=lift*Math.pow(arch,.75);z=step*(2*ease(Math.sqrt(f))-1);tip=.32*Math.sin(TAU*f);break;
  case 'street':y*=.85+.22*s;z=step*(2*ease(f)-1);x=.045*arch;tip=.22*Math.sin(TAU*f);break;
  case 'relaxed':y*=arch;tip*=.20;break;
  case 'hero':y*=Math.pow(arch,.3);tip*=.65;break;
  case 'ninja':y*=Math.pow(arch,.55);z=step*(2*ease(Math.pow(f,.68))-1);tip=.24*Math.sin(TAU*f);break;
  case 'robot':y=lift*Math.min(1,arch*2.7);tip=0;break;
  case 'bounce':y=lift*Math.pow(arch,.65);tip=.35*Math.sin(TAU*f);break;
  case 'elegant':x=-.048*arch;tip=.10*Math.sin(TAU*f);break;
  case 'cartoon':y=lift*Math.pow(arch,.64);tip=.50*Math.sin(TAU*f);x=.035*arch;break;
  case 'glide':y=lift*arch*arch;x=.12*arch;tip=.015*Math.sin(TAU*f);break;
  case 'power':y=lift*Math.pow(arch,.58);z=step*(2*ease(Math.pow(f,.80))-1);tip=.24*arch;break;
 }
 return {z,y,tip,x};
}
function limbIK(height,z){
 const L=.43,d=clamp(Math.hypot(height,z),.07,2*L-.001);
 const knee=Math.acos(clamp((d*d-2*L*L)/(2*L*L),-1,1));
 const hip=Math.atan2(-z,height)-Math.atan2(L*Math.sin(knee),L+L*Math.cos(knee));
 return [hip,knee];
}
function arms(id,s,t,r,a,breath){
 const w=Math.sin(t),c=Math.cos(t),sw=s*w;
 // [shoulder pitch, shoulder spread, elbow flex, shoulder twist, wrist pitch]
 switch(id){
  case 'sport':return[-sw*(.58+r*.48)-.24,.15,-1.28+.28*sw, -.10*s,-.12];
  case 'street':return s>0?[.06-.22*w,.20,-.26-.16*w,.18,.10]:[-.51+.30*w,.29,-.94-.24*c,-.39,.12];
  case 'relaxed':return[-.08-sw*(.15+.18*r),.12,-.38-.12*c,s*-.22,-.13];
  case 'hero':return[-sw*(.65+r*.24)-.10,.29,-.58-.22*sw,s*.10,.12];
  case 'ninja':return[lerp(-.75+sw*.21,.98+sw*.11,r),.21,-.83+r*.54,s*-.30,.05];
  case 'robot':{const k=Math.round(sw*3)/3;return[lerp(-k*.68,-.52-k*.72,r),.15,lerp(-.88,-.10,r),0,.02]}
  case 'bounce':return[-.42-w*.79-sw*.20,.28+.25*Math.abs(c),-.58-.33*w,s*.13,.19*w];
  case 'elegant':return s>0?[-.17-.10*w,.35,-.92,-.50,.27]:[sw*(.34+r*.10),.12,-.20,.12,.12*c];
  case 'cartoon':return[-sw*(1.12+r*.35)-.16,.33+.20*Math.abs(w),-.40-.60*Math.max(0,sw),s*.25,.23*sw];
  case 'glide':return[-.06-.26*sw,.72+.26*c*s,-.18,.15*s,-.14];
  case 'power':return[-.22-sw*(.32+r*.44),.47,-1.34+.20*sw,s*-.14,.13];
  default:return[-sw*(.45+r*.34),.13,-.25-r*.65+.12*sw,0,-.08*sw]
 }
}
function idleArms(id,s,b){
 switch(id){
  case 'sport':return[-.43,.24,-1.16,s*-.12,0];
  case 'street':return s>0?[.08,.17,-.23,.12,.04]:[-.60,.31,-1.16,-.45,.12];
  case 'relaxed':return[-.11,.10,-.44,-s*.30,-.10];
  case 'hero':return[-.15,.42,-.75,-s*.18,.12];
  case 'ninja':return[-.81,.27,-1.25,-s*.32,.02];
  case 'robot':return[-.21,.19,-1.04,0,0];
  case 'bounce':return[-.20-.16*b,.24,-.58,0,.10*b];
  case 'elegant':return s>0?[-.15,.45,-1.16,-.55,.26]:[.06,.12,-.18,.1,0];
  case 'cartoon':return[-.29+.17*s*b,.33,-.60,s*.10,.15*b];
  case 'glide':return[-.06,.59,-.15,0,-.11];
  case 'power':return[-.47,.48,-1.28,-s*.14,.12];
  default:return[.04+.012*b,.13,-.18,0,0]
 }
}
// Optional cosmetic idle actions. Props have no gameplay effects.
const propMat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.5,...extra});
const propMetal=propMat(0xc9dce6,{metalness:.8,roughness:.23}),propBlack=propMat(0x24313b),propGold=propMat(0xe5b45f,{metalness:.5,roughness:.35});
const glow=new T.MeshBasicMaterial({color:0xb6fff1,transparent:true,opacity:.85}),pink=propMat(0xff83c2,{roughness:.22});
const props=group(chest);props.name='idle-props';props.visible=false;
function item(name,parent=props){const o=group(parent);o.name='idle-'+name;o.visible=false;return o}
function pbox(parent,w,h,d,m,x=0,y=0,z=0){return mesh(new T.BoxGeometry(w,h,d),m,parent,x,y,z,false)}
function pcyl(parent,r1,r2,h,m,x=0,y=0,z=0){return mesh(new T.CylinderGeometry(r1,r2,h,20),m,parent,x,y,z,false)}
const watch=item('watch'),water=item('water'),cigarette=item('cigarette'),phone=item('phone'),orb=item('orb'),katana=item('katana'),sheath=item('sheath'),scanner=item('scan'),mirror=item('mirror');
const bubble=item('bubble',head);const bubbleMesh=form(bubble,1,1,1,pink,0,0,0);bubbleMesh.position.set(0,0,.03);
pbox(watch,.068,.035,.075,propBlack);pbox(watch,.054,.009,.057,propMetal,0,.021,0);pbox(watch,.037,.005,.033,glow,0,.027,0);
pcyl(water,.040,.044,.18,propMat(0x65ceef,{transparent:true,opacity:.86}),0,.081,0);
pcyl(water,.034,.034,.035,propBlack,0,.187,0);pcyl(water,.043,.043,.063,propMat(0xbaf8f6),0,.085,0);pcyl(water,.025,.025,.025,propMat(0xc7effc),0,.212,0);
// Unbranded, purely decorative fictional prop; no inventory consumable or reward.
pcyl(cigarette,.008,.008,.093,propMat(0xf0f0eb),0,.034,0);pcyl(cigarette,.008,.008,.027,propMat(0xc99a62),0,-.025,0);
pcyl(cigarette,.008,.008,.006,new T.MeshBasicMaterial({color:0xf18045}),0,.084,0);
pbox(phone,.080,.143,.014,propBlack,0,.055,0);pbox(phone,.068,.125,.003,propMat(0x6dc7d4,{emissive:0x1b5b69,emissiveIntensity:.7}),0,.055,.009);
pbox(phone,.018,.005,.004,propMetal,0,.001,.012);
form(orb,.09,.09,.09,new T.MeshBasicMaterial({color:0x76fff0,transparent:true,opacity:.90}),0,.05,0);
const orbRing=mesh(new T.TorusGeometry(.117,.006,8,36),glow,orb,0,.05,0,false);orbRing.rotation.x=1.1;
pcyl(katana,.018,.018,.185,propBlack,0,-.025,0);
for(let i=0;i<6;i++)pcyl(katana,.019,.019,.009,propGold,0,-.10+i*.029,0);
pcyl(katana,.056,.056,.018,propGold,0,.073,0);
const bladeShape=new T.Shape();bladeShape.moveTo(-.025,0);bladeShape.quadraticCurveTo(-.025,.42,.036,.74);bladeShape.lineTo(.065,.80);bladeShape.quadraticCurveTo(.066,.40,.023,0);bladeShape.closePath();
const blade=mesh(new T.ExtrudeGeometry(bladeShape,{depth:.006,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:1,steps:1}),propMetal,katana,0,.084,-.003,false);
const edge=tube(katana,[[.022,.09,.007],[.041,.41,.007],[.067,.82,.007]],.003,propMat(0xfaffff,{metalness:.45,roughness:.22}));
const glint=group(katana,0,.45,.012);const sparkleMat=new T.MeshBasicMaterial({color:0xf6fff5,transparent:true,opacity:.94});
pbox(glint,.007,.13,.007,sparkleMat);pbox(glint,.10,.007,.007,sparkleMat);glint.visible=false;
const cloth=item('cloth');pbox(cloth,.12,.021,.078,propMat(0xd5e4d7));
pcyl(sheath,.033,.026,.81,propBlack,0,-.385,0);pcyl(sheath,.035,.035,.022,propGold,0,.016,0);pcyl(sheath,.026,.026,.027,propGold,0,-.79,0);
pbox(scanner,.10,.075,.075,propBlack);pbox(scanner,.072,.032,.006,glow,0,.009,.040);
const scanRing=mesh(new T.TorusGeometry(.19,.005,6,40),glow,scanner,0,.04,.05,false);
pcyl(mirror,.048,.048,.012,propGold,0,.1,0).rotation.x=Math.PI/2;
pcyl(mirror,.040,.040,.014,propMetal,0,.1,.006).rotation.x=Math.PI/2;pcyl(mirror,.010,.010,.13,propGold,0,.012,0);
const smokeGroup=group(props);smokeGroup.name='idle-smoke';
const smokeMat=new T.MeshBasicMaterial({color:0xe9e9e9,transparent:true,opacity:.22,depthWrite:false});
const puff=Array.from({length:5},()=>form(smokeGroup,1,1,1,smokeMat,0,0,0));
const allPropItems=[watch,water,cigarette,phone,orb,katana,sheath,scanner,mirror,bubble,cloth,smokeGroup];
let idleActionTime=0,idleActionKey='',idleMix=0;
const downAxis=new T.Vector3(0,-1,0),upAxis=new T.Vector3(0,1,0);
const armDir=new T.Vector3(),elbowDir=new T.Vector3(),bendPole=new T.Vector3(),armEnd=new T.Vector3(),upper=new T.Quaternion(),lower=new T.Quaternion(),inverseUpper=new T.Quaternion();
const wristVec=new T.Vector3(),anchorVec=new T.Vector3(),propDir=new T.Vector3();
const wristTarget=(x,y,z)=>new T.Vector3(x,y,z);
function solveArm(index,xyz,mix){
 const r=rigs[index],s=r.s,shoulder=r.shoulder.position,l1=.287,l2=.279;
 armDir.copy(xyz).sub(shoulder);const d=T.MathUtils.clamp(armDir.length(),.07,l1+l2-.004);armDir.normalize();
 bendPole.set(s*.8,-.86,.18);bendPole.addScaledVector(armDir,-bendPole.dot(armDir)).normalize();
 if(bendPole.lengthSq()<.001)bendPole.set(s,0,0);
 const along=(l1*l1-l2*l2+d*d)/(2*d),bend=Math.sqrt(Math.max(0,l1*l1-along*along));
 elbowDir.copy(armDir).multiplyScalar(along).addScaledVector(bendPole,bend);
 upper.setFromUnitVectors(downAxis,elbowDir.clone().normalize());
 armEnd.copy(armDir).multiplyScalar(d).sub(elbowDir);
 inverseUpper.copy(upper).invert();armEnd.applyQuaternion(inverseUpper).normalize();
 lower.setFromUnitVectors(downAxis,armEnd);
 r.shoulder.quaternion.slerp(upper,mix);r.elbow.quaternion.slerp(lower,mix);
 r.hand.rotation.set(0,0,0);
}
function handPos(index){
 const hand=rigs[index].hand;hand.getWorldPosition(wristVec);return chest.worldToLocal(wristVec);
}
function held(obj,index,direction,offset=.025){
 obj.visible=true;obj.position.copy(handPos(index));obj.quaternion.setFromUnitVectors(upAxis,propDir.set(...direction).normalize());obj.position.addScaledVector(propDir,offset);
}
// Hero-specific airborne animation, comic fall and recovery.
// An idle demonstration uses the same poses but stays at the avatar's location.
const heroFX=group(root);heroFX.name='hero-fx';heroFX.visible=false;
const liftMat=new T.MeshBasicMaterial({color:0x9bffe5,transparent:true,opacity:.65,depthWrite:false}),dustMat=new T.MeshBasicMaterial({color:0xc9f0e2,transparent:true,opacity:.52,depthWrite:false});
const heroRing=mesh(new T.TorusGeometry(.42,.018,8,36),liftMat,heroFX,0,.06,0,false);heroRing.rotation.x=Math.PI/2;
const heroPuffs=Array.from({length:7},(_,i)=>form(heroFX,.05,.05,.05,dustMat,0,.06,0));
let heroIdleActive=false;
function heroEase(v){v=clamp(v,0,1);return v*v*(3-2*v)}
function heroChoreo(kind,time,speed=0,altitude=0,mix=1){
 const t=Number.isFinite(time)?time:0,v=clamp(speed,0,1),e=heroEase;
 let height=.91,lean=0,roll=0,twist=0,chestX=0,headX=0,headZ=0,legL=0,legR=0,kneeL=.10,kneeR=.10,armL=.02,armR=.02,elbowL=-.18,elbowR=-.18,spread=.14;
 heroFX.visible=false;for(const p of heroPuffs)p.visible=false;
 if(kind==='flight'){
  const launch=e(t/.55),sway=Math.sin(t*5);
  height=.90+altitude+.04*sway;lean=lerp(.12,1.12,v)*launch;roll=.08*sway;chestX=-.10;headX=-lean*.43;headZ=-roll*.30;
  legL=.20+.22*v;legR=-.22+.12*v;kneeL=.35;kneeR=.52;
  armL=-.65-v*1.35;armR=-2.56;elbowL=-.85+.50*v;elbowR=-.18;spread=.17;
  heroFX.visible=true;heroRing.visible=true;heroRing.position.y=altitude+.13;heroRing.scale.setScalar(.9+.12*sway);liftMat.opacity=.46;
 }else if(kind==='fall'){
  const f=e(t/.9),shake=Math.sin(t*13);
  height=.89+altitude;lean=.42+f*.88;roll=.24*shake;twist=.12*Math.sin(t*7);headX=-.19;headZ=-roll*.6;
  legL=-.25+.35*shake;legR=.25-.35*shake;kneeL=.65+.22*shake;kneeR=.65-.20*shake;
  armL=-1.24-.45*shake;armR=-1.36+.45*shake;elbowL=-.50;elbowR=-.52;spread=.70;
 }else if(kind==='crash'){
  const hit=e(t/.27),recover=e((t-.72)/1.04),down=hit*(1-recover);
  height=lerp(.69,.24,hit);height=lerp(height,.91,recover);
  lean=lerp(.47,1.43,hit)*(1-recover);roll=.14*Math.sin(t*8)*down;twist=.17*down;chestX=-.05*down;headX=-.25*down;headZ=.10*down;
  legL=-.26*down;legR=.15*down;kneeL=.38+.66*Math.sin(Math.PI*recover);kneeR=.20+.53*Math.sin(Math.PI*recover);
  armL=lerp(-1.32,-.24,recover);armR=lerp(-1.65,-.18,recover);elbowL=-.60*(1-recover)-.12;elbowR=-.58*(1-recover)-.12;spread=.40*(1-recover)+.14;
  heroFX.visible=t<.63;heroRing.visible=t<.38;heroRing.position.y=.045;heroRing.scale.setScalar(.6+t*3);liftMat.opacity=Math.max(0,.55-t);
  dustMat.opacity=Math.max(0,.50*(1-t/.63));
  for(let i=0;i<heroPuffs.length;i++){const p=heroPuffs[i],a=i/heroPuffs.length*TAU;p.visible=t<.63;const d=.2+1.6*t;p.position.set(Math.cos(a)*d,.07+.11*Math.sin(Math.PI*clamp(t/.63,0,1)),Math.sin(a)*d);p.scale.setScalar(.035+.055*t)}
 }
 body.position.y=lerp(body.position.y,height,mix);
 body.rotation.x=lerp(body.rotation.x,lean,mix);body.rotation.y=lerp(body.rotation.y,twist,mix);body.rotation.z=lerp(body.rotation.z,roll,mix);
 chest.rotation.x=lerp(chest.rotation.x,chestX,mix);chest.rotation.y=lerp(chest.rotation.y,0,mix);chest.rotation.z=lerp(chest.rotation.z,0,mix);
 head.rotation.x=lerp(head.rotation.x,headX,mix);head.rotation.z=lerp(head.rotation.z,headZ,mix);
 for(const [i,r] of rigs.entries()){
  const x=i===0?legL:legR,k=i===0?kneeL:kneeR,ax=i===0?armL:armR,ex=i===0?elbowL:elbowR;
  r.hip.rotation.set(lerp(r.hip.rotation.x,x,mix),0,r.s*.08);r.knee.rotation.x=lerp(r.knee.rotation.x,k,mix);r.foot.rotation.set(-.12,0,0);
  r.shoulder.rotation.set(lerp(r.shoulder.rotation.x,ax,mix),0,r.s*spread);r.elbow.rotation.x=lerp(r.elbow.rotation.x,ex,mix);r.hand.rotation.x=0;
 }
}
function heroDemo(time,mix=1){
 const t=time%8.5;
 if(t<.65){
  const n=ease(clamp(t/.65,0,1));heroChoreo('flight',t,0,0,mix*n);
 }else if(t<2.1){
  const p=ease(clamp((t-.65)/1.45,0,1));heroChoreo('flight',t,.16,1.65*p,mix);
 }else if(t<3.65){
  heroChoreo('flight',t,.22,1.65+.08*Math.sin(t*4),mix);
 }else if(t<4.55){
  const p=(t-3.65)/.90;heroChoreo('fall',t-3.65,.2,1.65*(1-p*p),mix);
 }else if(t<6.35){heroChoreo('crash',t-4.55,0,0,mix)}
 else {heroFX.visible=false;}
}

function showIdle(dt,style,active){
 const key=active&&Z.getIdle?Z.getIdle(style):'none';
 if(heroIdleActive&&key!=='heroFlight'){body.position.y=Math.min(.94,body.position.y);heroIdleActive=false;}
 if(!active||key==='none'){
  idleActionTime=0;idleActionKey='';idleMix=0;props.visible=false;bubble.visible=false;for(const p of allPropItems)p.visible=false;return;
 }
 if(key!==idleActionKey){idleActionKey=key;idleActionTime=0;idleMix=0;}
 idleActionTime+=dt;idleMix=Math.min(1,idleMix+dt*4);
 const m=idleMix,tm=idleActionTime,loop=tm%7,q=loop/7,sn=Math.sin(tm*2.7),ease01=t=>T.MathUtils.clamp(t,0,1)**2*(3-2*T.MathUtils.clamp(t,0,1));
 const reach=(v,a,b)=>ease01((v-a)/(b-a)),wave=(v,a,b,c,d)=>reach(v,a,b)*(1-reach(v,c,d));
 props.visible=true;for(const p of allPropItems)p.visible=false;
 if(tm<.18)return;
 function left(x,y,z,mix=1){solveArm(0,wristTarget(x,y,z),m*mix)}
 function right(x,y,z,mix=1){solveArm(1,wristTarget(x,y,z),m*mix)}
 function headAim(x,y,z=0){head.rotation.x=T.MathUtils.lerp(head.rotation.x,x,m);head.rotation.y=T.MathUtils.lerp(head.rotation.y,y,m);head.rotation.z=T.MathUtils.lerp(head.rotation.z,z,m)}
 switch(key){
  case 'heroFlight':{heroIdleActive=true;heroDemo(tm,m);break;}
  case 'cigarette':{
   const lift=wave(loop,.7,1.7,3.8,4.7);
   right(T.MathUtils.lerp(.34,.075,lift),T.MathUtils.lerp(.13,.62,lift),T.MathUtils.lerp(.13,.19,lift));
   held(cigarette,1,[.18,.27+.04*sn,.94],.01);
   headAim(.03+.06*lift,-.12,.025);
   if(loop>2.7&&loop<5.4){smokeGroup.visible=true;for(let i=0;i<puff.length;i++){const f=((loop-2.7)*.7+i*.17)%1;const p=puff[i];p.position.set(.03+f*.08+Math.sin(f*4+i)*.03,.65+f*.27,.15+f*.22);const sc=.015+f*.039;p.scale.set(sc,sc*.82,sc);p.visible=loop-2.7>i*.16}}
   break;
  }
  case 'bubble':{
   const v=wave(loop,.9,1.5,2.1,2.9);right(.34-.26*v,.12+.50*v,.10+.13*v);
   const r=.012+.091*reach(loop,2.1,4.8);if(loop>2.1&&loop<4.96){bubble.visible=true;bubble.position.set(0,-.067,.115+r*.55);bubble.scale.setScalar(r)}
   headAim(-.04,.05*Math.sin(tm));break;
  }
  case 'katana':{
   const draw=wave(loop,.6,1.8,5.25,6.45),w=wave(loop,2.0,2.5,4.7,5.3);
   sheath.visible=true;sheath.position.set(-.29,-.035,.13);sheath.quaternion.setFromUnitVectors(upAxis,propDir.set(.35,.91,.07).normalize());
   right(T.MathUtils.lerp(-.21,.30,draw),T.MathUtils.lerp(.10,.39,draw),T.MathUtils.lerp(.23,.27,draw));
   held(katana,1,[.55*(1-draw)+.05*sn,.40+.54*draw,.50],.025);
   blade.scale.y=Math.max(.045,draw);edge.visible=draw>.95;
   glint.visible=loop>2.6&&loop<4.5;glint.position.y=.20+.54*((loop-2.6)*1.1%1);glint.scale.setScalar(.60+.5*Math.abs(Math.sin(tm*8)));
   if(w>.02){left(-.12+.30*w,.32+.12*Math.sin(tm*3.1),.23+.065*w,w);held(cloth,0,[.1,1,0],.01)}
   headAim(.13,-.25*draw,.05);break;
  }
  case 'phone':{
   const v=wave(loop,.4,1.15,5.6,6.6);right(.32-.16*v,.11+.27*v,.11+.25*v);left(-.35+.24*v,.10+.25*v,.05+.25*v,v*.72);held(phone,1,[.05,.99,-.10],.015);headAim(.28*v,-.12*v);break;
  }
  case 'water':{
   const v=wave(loop,.7,1.6,3.8,4.8);right(.30-.215*v,.11+.48*v,.17+.035*v);
   held(water,1,[.12,1-.80*v,.07-.84*v],.015);headAim(-.22*v,.02);break;
  }
  case 'watch':{
   const v=wave(loop,1.1,1.8,3.8,4.7);left(-.32+.25*v,.11+.31*v,.10+.27*v);held(watch,0,[0,1,.10],.01);headAim(.27*v,.17*v);break;
  }
  case 'orb':{
   const v=.5+.5*Math.sin(tm*1.35);right(.23,.41+.07*v,.25);left(-.23,.40-.05*v,.25);orb.visible=true;orb.position.set(0,.42+.09*v,.34);orb.rotation.y=tm*1.5;orbRing.rotation.z=tm*2.1;orb.scale.setScalar(.8+.24*v);headAim(.15,0);break;
  }
  case 'scan':{
   right(.27,.40,.30);held(scanner,1,[.04,.75,.66],.02);scanRing.scale.setScalar(.45+.8*((tm*.6)%1));scanRing.rotation.z=tm;headAim(0,Math.sin(tm*1.3)*.65);break;
  }
  case 'mirror':{
   const v=wave(loop,.6,1.6,5.2,6.3);right(.31-.13*v,.11+.42*v,.12+.13*v);held(mirror,1,[0,1,.08],.015);headAim(-.045,-.20*v,.04*Math.sin(tm));break;
  }
  case 'dance':{
   right(.40+.04*Math.sin(tm*4),.37+.20*sn,.18);left(-.40+.04*Math.cos(tm*4),.37-.20*sn,.18);
   chest.rotation.z+=.14*Math.sin(tm*3.4)*m;headAim(.04,.17*sn,.12*sn);break;
  }
  case 'stretch':{
   const v=wave(loop,.4,1.7,4.6,6.4);left(-.35-.16*v,.13+.52*v,.02-.07*v);right(.35+.16*v,.13+.52*v,.02-.07*v);headAim(-.2*v,0);break;
  }
  case 'flex':{
   const v=wave(loop,.5,1.5,5.0,6.3);left(-.33-.13*v,.14+.43*v,.06+.05*v);right(.33+.13*v,.14+.43*v,.06+.05*v);headAim(-.15*v,.08*Math.sin(tm));chest.rotation.x-=.10*v*m;break;
  }
 }
}

function pose(dt,speed,air,mode,style=Z.getWalk(),specialTime=0){
 heroFX.visible=false;
 selected=Z.cleanWalk(style);dt=clamp(Number(dt)||0,0,.08);idleTime+=dt;
 const g=routines[selected],target=['idle','jump','fly','fall','crash','heroDemo','ride'].includes(mode)?0:clamp(speed,0,1),soft=1-Math.exp(-dt*23);
 gaitStrength=lerp(gaitStrength,target,1-Math.exp(-dt*13));runBlend=lerp(runBlend,mode==='run'?1:0,1-Math.exp(-dt*10));
 airBlend=lerp(airBlend,air?1:0,1-Math.exp(-dt*22));if(air&&!wasAir)airTime=0;if(air)airTime+=dt;wasAir=air;
 const a=gaitStrength,r=runBlend,ab=airBlend,b=Math.sin(idleTime*2.8);
 const [rs,rl,rd,rhz,rh,rb,rlean]=g.run;
 const hz=lerp(g.hz,rhz,r);phase=(phase+dt*TAU*hz*(.45+.55*a))%TAU;
 let t=phase;if(selected==='robot'){const q=(phase/TAU)*8;t=(Math.floor(q)+ease(clamp((q%1)*2.7,0,1)))*TAU/8}
 const w=Math.sin(t),c=Math.cos(t),stride=lerp(g.stride,rs,r)*a,lift=lerp(g.lift,rl,r)*a,stance=lerp(g.stance,rd,r);
 let bob=lerp(g.bob,rb,r)*a*Math.cos(2*t);
 if(selected==='bounce')bob=lerp(g.bob,rb,r)*a*(.2+.8*Math.abs(w));
 if(selected==='power')bob=-lerp(g.bob,rb,r)*a*Math.pow(Math.abs(w),3);
 if(selected==='cartoon')bob=lerp(g.bob,rb,r)*a*Math.sin(2*t);
 const bodyLean=lerp(g.idle[1],lerp(g.lean,rlean,r),a);
 let bodyHeight=lerp(g.idle[0]+b*(selected==='robot'?0:.006),lerp(g.height,rh,r)+bob,a);
 const ss=lerp(g.spread*.65,g.spread,a);
 const targets=rigs.map(({s})=>{
   const offset=selected==='bounce'?.20:.50;
   let u=(phase/TAU+(s>0?0:offset))%1;
   if(selected==='street'&&s<0)u=(u+.06)%1;
   if(selected==='cartoon'&&s<0)u=(u+.04)%1;
   const f=footTarget(selected,u,stance,stride,lift,s);
   f.x=(ss+f.x)*s;
   if(selected==='street')f.z+=s*.025*a;
   if(selected==='glide')f.x+=s*.065*(.5+.5*Math.cos(t+(s>0?0:Math.PI)))*a;
   if(selected==='elegant')f.x-=s*.021*a*Math.sin(t+(s>0?0:Math.PI));
   return f;
 });
 // Keep stance foot reachable and stable; when both legs lift the body can hop.
 for(const f of targets)bodyHeight=Math.min(bodyHeight,.025+.092+f.y+Math.sqrt(Math.max(.12,.855**2-f.z*f.z-f.x*f.x)));
 bodyHeight=lerp(bodyHeight,selected==='ninja'?.76:.87,ab);
 body.position.y=lerp(body.position.y,bodyHeight,soft);
 body.rotation.z=lerp(body.rotation.z,(g.roll*c*a+(1-a)*g.idle[2]*.08*b)*(1-ab),soft);
 body.rotation.x=lerp(body.rotation.x,(selected==='power'?.07:selected==='ninja'?.09:0)*a*(1-ab),soft);
 body.rotation.y=lerp(body.rotation.y,(selected==='street'?.11:0)+g.twist*.35*w*a*(1-ab),soft);
 chest.rotation.x=lerp(chest.rotation.x,lerp(bodyLean,selected==='ninja'?.6:selected==='hero'?-.19:.10,ab),soft);
 chest.rotation.y=lerp(chest.rotation.y,g.twist*w*a*(1-ab),soft);
 chest.rotation.z=lerp(chest.rotation.z,-g.roll*c*.6*a+(selected==='street'?-.09:selected==='elegant'?.065:0),soft);
 head.rotation.y=lerp(head.rotation.y,(selected==='robot'?0:-g.twist*w*.36*a)+(selected==='street'?.12:0),soft);
 head.rotation.x=lerp(head.rotation.x,-chest.rotation.x*.5+(selected==='hero'?-.09:0),soft);
 head.rotation.z=lerp(head.rotation.z,selected==='street'?.08:selected==='elegant'?-.045:0,soft);
 for(const [i,{s,hip,knee,foot,shoulder,elbow,hand}] of rigs.entries()){
   const f=targets[i],height=Math.max(.31,body.position.y-.025-.092-f.y);
   let [leg,bend]=limbIK(height,f.z),sideAngle=Math.atan2(f.x,height);
   let ap=arms(selected,s,t,r,a,b),ip=idleArms(selected,s,b);
   ap=ap.map((v,j)=>lerp(ip[j],v,a));
   const [jl,jr,kl,kr,al,ar,spread]=g.jump,side=s<0;
   let jleg=side?jl:jr,jbend=side?kl:kr,jarm=side?al:ar;
   // Airborne poses unfold from the takeoff through the fall instead of freezing.
   const unfold=ease(clamp((airTime-.30)/.54,0,1)),stretch=1-.32*unfold;
   jleg*=stretch;jbend*=stretch;jarm=lerp(jarm,-.46,unfold*.55);
   leg=lerp(leg,jleg,ab);bend=lerp(bend,jbend,ab);
   hip.rotation.x=lerp(hip.rotation.x,leg,soft);
   hip.rotation.z=lerp(hip.rotation.z,lerp(sideAngle,s*spread*.21,ab),soft);
   hip.rotation.y=lerp(hip.rotation.y,s*g.turn*(1-ab),soft);
   knee.rotation.x=lerp(knee.rotation.x,bend,soft);
   foot.rotation.x=lerp(foot.rotation.x,lerp(-leg-bend+f.tip,.12,ab),soft);
   foot.rotation.z=lerp(foot.rotation.z,-sideAngle*(1-ab)*.8,soft);
   shoulder.rotation.x=lerp(shoulder.rotation.x,lerp(ap[0],jarm,ab),soft);
   shoulder.rotation.z=lerp(shoulder.rotation.z,s*lerp(ap[1],spread,ab),soft);
   shoulder.rotation.y=lerp(shoulder.rotation.y,ap[3]*(1-ab),soft);
   elbow.rotation.x=lerp(elbow.rotation.x,lerp(ap[2],selected==='robot'?-.88:selected==='glide'?-.22:-.62,ab),soft);
   hand.rotation.x=lerp(hand.rotation.x,ap[4]*(1-ab),soft);
 }
 showIdle(dt,selected,mode==='idle'&&!air&&gaitStrength<.10&&airBlend<.10);
 const special=['fly','fall','crash','heroDemo'].includes(mode);
 if(mode==='heroDemo')heroDemo(specialTime,1);
 else if(special)heroChoreo(mode==='fly'?'flight':mode,specialTime,speed,0,1);
 // Limit foot penetration on the ground, including when a style is changed mid-step.
 if(ab<.45&&!special&&!heroIdleActive){
   root.updateWorldMatrix(true,false);rootInverse.copy(root.matrixWorld).invert();let minY=Infinity;
   for(const {foot} of rigs){
    foot.updateWorldMatrix(true,false);
    for(const z of [-.045,.045,.145]){
     footProbe.set(0,-.085,z).applyMatrix4(foot.matrixWorld).applyMatrix4(rootInverse);
     minY=Math.min(minY,footProbe.y);
    }
   }
   body.position.y+=clamp(-.022-minY,0,.08)*(1-ab);
 }

}

return {root,rigs,pose,dress,outfit,colorways,topMat,reset(){phase=0;gaitStrength=0;runBlend=0;airBlend=0;airTime=0;wasAir=false;idleActionTime=0;idleActionKey='';idleMix=0;heroIdleActive=false;heroFX.visible=false;props.visible=false;bubble.visible=false;for(const p of allPropItems)p.visible=false}};
};