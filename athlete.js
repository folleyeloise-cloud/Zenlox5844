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
// Grounded foot trajectories: stance, swing and two-bone knee solving.
let gaitStrength=0;
function footTarget(u,stance,step,lift){
 if(u<stance)return{z:step*(1-2*u/stance),y:0,tip:Math.sin(Math.PI*u/stance)*.025};
 const f=(u-stance)/(1-stance),smooth=f*f*(3-2*f);
 return {z:step*(2*smooth-1),y:lift*Math.sin(Math.PI*f),tip:.1*Math.sin(Math.PI*2*f)};
}
function limbIK(height,z){
 const L=.43,d=T.MathUtils.clamp(Math.hypot(height,z),.07,2*L-.001);
 const knee=Math.acos(T.MathUtils.clamp((d*d-2*L*L)/(2*L*L),-1,1));
 const hip=Math.atan2(-z,height)-Math.atan2(L*Math.sin(knee),L+L*Math.cos(knee));
 return [hip,knee];
}
function pose(dt,speed,air,mode,style=Z.getWalk()){selected=style;
 const g=styles[selected],strength=mode==='idle'?0:Math.min(1,speed),run=mode==='run'?1:0,soft=1-Math.exp(-dt*18);
 gaitStrength+=(strength-gaitStrength)*(1-Math.exp(-dt*10));
 phase=(phase+dt*(run?12.0:7.8)*(.35+gaitStrength*.65))%62831.85;
 const gait=Z.walkPose(selected,phase,gaitStrength);
 const cycle=phase*g.rate/(Math.PI*2),stride=(.12+g.leg*.29+run*.12)*gaitStrength;
 const stance=run?.47:.60,footLift=(.07+g.knee*.11+run*.055)*gaitStrength;
 const bounce=Math.abs(Math.sin(cycle*Math.PI*2))*.018*gaitStrength;
 const baseHeight=.93-.12*stride-bounce+(run?-.025:0);
 body.position.y+=(baseHeight-body.position.y)*soft;
 body.rotation.z+=(gait.sway*.27-body.rotation.z)*soft;
 chest.rotation.x+=(gait.lean*.32+run*.1+(air?.04:0)-chest.rotation.x)*soft;
 chest.rotation.y+=(gait.leg*.10-chest.rotation.y)*soft;
 head.rotation.y+=(gait.sway*.23-head.rotation.y)*soft;
 head.rotation.x+=(-chest.rotation.x*.35-head.rotation.x)*soft;
 for(const {s,hip,knee,foot,shoulder,elbow,hand} of rigs){
   const u=((cycle+(s>0?0:.5))%1+1)%1;
   const target=footTarget(u,stance,stride,footLift);
   const h=Math.max(.31,body.position.y-.025-.092-target.y);
   let [leg,bend]=limbIK(h,target.z);
   let toe=target.tip,arm=-gait.arm*s*(1+run*.17);
   if(air){leg=s>0?-.62:.29;bend=s>0?1.06:.71;toe=.15;arm=s>0?-.95:-.62}
   hip.rotation.x+=(leg-hip.rotation.x)*soft;
   hip.rotation.z+=(gait.sway*.10*s-hip.rotation.z)*soft;
   knee.rotation.x+=(bend-knee.rotation.x)*soft;
   foot.rotation.x+=(-leg-bend+toe-foot.rotation.x)*soft;
   shoulder.rotation.x+=(arm-shoulder.rotation.x)*soft;
   shoulder.rotation.z+=(s*(.13+Math.abs(gait.sway)*.3)-shoulder.rotation.z)*soft;
   elbow.rotation.x+=(-.17-Math.max(0,-arm)*.56-run*.62-(air?.38:0)-elbow.rotation.x)*soft;
   hand.rotation.x+=(-.06*arm-hand.rotation.x)*soft;
 }
}

return {root,rigs,pose,dress,outfit,colorways,topMat,reset(){phase=0}};
};