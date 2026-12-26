// Voltige – Rotor. The same toothed outline is used by the motor pods and flying discs.
const TAU=Math.PI*2;
export const ROTOR=2, LIME=0xc4ff52, VIOLET=0x9e70ff;
export const RUSH_TIME=.36, STORM_TIME=4;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const smooth=t=>t*t*(3-2*t);
export class Drive {
  constructor(){this.reset()}
  reset(){
    this.energy=100;
    this.cooldown=0;
    this.cancel();
  }
  cancel(){
    this.rush=0;
    this.storm=0;
    this.opening=0;
    this.salvo=0;
    this.struck=new Set();
  }
  enter(){this.opening=.54}
  get deploy(){return smooth(1-this.opening/.54)}
  get roll(){return this.rush>0?smooth(1-this.rush/RUSH_TIME)*TAU:0}
  get protected(){return this.rush>0||this.storm>0}
  charge(amount){if(this.storm<=0)this.energy=clamp(this.energy+amount,0,100)}
  dash(){
    if(this.cooldown>0)return false;
    this.rush=RUSH_TIME;
    this.cooldown=2.4;
    this.struck.clear();
    return true;
  }
  ignite(){
    if(this.storm>0||this.energy<100)return false;
    this.storm=STORM_TIME;
    this.salvo=0;
    this.energy=0;
    return true;
  }
  tick(dt,thrust,active){
    this.cooldown=Math.max(0,this.cooldown-dt);
    if(!active)return;
    this.rush=Math.max(0,this.rush-dt);
    this.opening=Math.max(0,this.opening-dt);
    this.storm=Math.max(0,this.storm-dt);
    this.salvo=Math.max(0,this.salvo-dt);
    this.charge(dt*(thrust?6:2));
  }
}
// A single bevelled ring with swept teeth and an open hub, shared by every launch.
const meshes=new WeakMap();
export function discGeometry(T){
  if(meshes.has(T))return meshes.get(T);
  const blade=new T.Shape(), hole=new T.Path();
  for(let i=0;i<16;++i){
    for(const [u,r] of [[0,.81],[.14,.99],[.40,1],[.84,.81]]){
      const a=TAU*(i+u)/16;
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      if(i===0&&u===0)blade.moveTo(x,y);else blade.lineTo(x,y);
    }
  }
  blade.closePath();
  hole.absarc(0,0,.57,0,TAU,true);
  blade.holes.push(hole);
  const g=new T.ExtrudeGeometry(blade,{depth:.085,bevelEnabled:true,bevelThickness:.018,bevelSize:.014,bevelSegments:1,curveSegments:9});
  g.translate(0,0,-.0425);
  meshes.set(T,g);
  return g;
}
export function assembly(T,{torso,head,group,part,oval,box,ring,shell,arm}){
  const dark='#1b183c',violet='#6735cd',flare='!#d1ff57',white='#eaf3ff',indigo='#392675',bright='!#b18aff';
  // Comet-shaped canopy, wraparound visor, two swept, offset crown fins.
  shell(head,indigo,[[-.227,.10,.118,.008],[-.16,.19,.175],[.012,.219,.215,-.032],[.156,.197,.20,-.045],[.226,.114,.135,-.065],[.25,.04,.055,-.095]],16);
  oval(head,dark,0,-.01,.106,.213,.162,.148);
  oval(head,white,0,.126,-.035,.218,.14,.218);
  oval(head,violet,0,.163,-.053,.168,.113,.208);
  for(const s of [-1,1]){
    const slit=oval(head,flare,s*.085,.011,.227,.084,.032,.026);
    slit.rotation.z=.29*s;slit.rotation.y=.48*s;
    oval(head,white,s*.207,.014,-.014,.042,.113,.116);
    oval(head,violet,s*.238,.018,-.015,.026,.076,.084);
    oval(head,flare,s*.259,.018,-.011,.010,.038,.045);
    const fin=group(head,s*.126,.146,-.069);
    fin.rotation.set(-.83,0,-s*.2);
    shell(fin,violet,[[0,.054,.086],[.14,.046,.078],[.277,.026,.042],[.35,.007,.01]],6);
    box(fin,flare,0,.242,.043,.037,.113,.018).rotation.x=-.19;
    box(torso,indigo,s*.122,.51,-.188,.192,.33,.13).rotation.z=-s*.18;
    box(torso,flare,s*.13,.43,-.264,.038,.19,.015).rotation.z=-s*.41;
  }
  for(const s of [-1,1]){
    const z=s*.228;
    ring(torso,dark,0,.48,z,.104,.033);
    ring(torso,flare,0,.48,z+s*.018,.082,.016);
    oval(torso,bright,0,.48,z+s*.022,.048,.048,.019);
  }
  const pivots=[];
  for(const s of [-1,1]){
    const mount=group(torso,s*.17,.49,-.255);
    box(mount,dark,s*.26,0,0,.52,.112,.115);
    box(mount,violet,s*.25,.04,0,.435,.075,.139);
    box(mount,flare,s*.22,.035,-.071,.315,.029,.017);
    const pod=group(mount,s*.56,0,0);
    const wheel=group(pod);
    const blade=part(wheel,discGeometry(T),'#e6f4ff',0,0,0,.342,.342,.342);
    for(let i=0;i<5;i++){
      const a=i*TAU/5;
      const spoke=box(wheel,violet,Math.sin(a)*.151,Math.cos(a)*.151,0,.067,.209,.064);
      spoke.rotation.z=-a+.31;
      const mark=box(wheel,flare,Math.sin(a)*.222,Math.cos(a)*.222,0,.041,.086,.073);
      mark.rotation.z=-a+.28;
    }
    ring(wheel,dark,0,0,0,.232,.033);
    ring(wheel,flare,0,0,0,.259,.015);
    oval(pod,dark,0,0,0,.119,.119,.094);
    ring(pod,bright,0,0,.078,.084,.017);
    ring(pod,bright,0,0,-.078,.084,.017);
    oval(pod,flare,0,0,0,.060,.060,.11);
    const nozzle=group(pod,0,0,-.081);
    const cone=part(nozzle,new T.ConeGeometry(.066,.57,9),bright,0,0,-.28);
    cone.rotation.x=-Math.PI*.5;
    const heart=part(nozzle,new T.ConeGeometry(.043,.39,9),flare,0,0,-.19);
    heart.rotation.x=-Math.PI*.5;
    pivots.push({s,mount,pod,wheel,nozzle});
  }
  return function pose(t,{intro=false,deploy=1,air=0,flight=0,shot=0,storm=0,roll=0},body){
    const poseBoost=storm>0?1:0;
    const fold=1-deploy;
    const thrust=Math.min(1,flight+.27*air);
    body.rotation.z+=roll;
    body.rotation.x+=.32*air+.31*flight;
    head.rotation.x-=.33*air+.23*flight;
    for(const {s,mount,pod,wheel,nozzle} of pivots){
      mount.rotation.z=s*(intro?.68+.04*Math.sin(t*2):.28+.17*air+.27*shot+.35*poseBoost+1.12*fold);
      mount.scale.x=1-.6*fold;
      pod.scale.setScalar((1-.55*fold)*(1+poseBoost*.16));
      pod.rotation.x=-.10-.49*thrust;
      pod.rotation.y=s*(.22+.16*Math.sin(t*2.7)+shot*.7);
      wheel.rotation.z=-s*t*(intro?1.4:5)-s*(6*flight+storm*6+roll);
      nozzle.visible=!intro&&thrust>.1;
      nozzle.scale.z=.33+1.35*thrust+.14*Math.sin(t*30);
    }
    for(const r of arm){
      r.p.rotation.z=r.s*(.31+.15*air+.29*poseBoost+.05*Math.sin(t*2));
      if(intro){r.p.rotation.x=.14;r.e.rotation.x=-.52}
      else {r.p.rotation.x+=.32*air;r.p.rotation.x+=( -1.42-r.p.rotation.x)*shot;r.e.rotation.x-=.25*shot}
    }
  };
}
const stars=[
  [0,2,-19],[-6,7,-54],[6,14,-93],[-3,4,-140],[7,15,-188],[-7,21,-244],
  [5,8,-304],[0,16,-383],[-7,5,-456],[6,17,-533],[-5,12,-648],[0,23,-780]
];
// Free-flight collectibles are local and optional, including in an invitation room.
export function makeField(T,scene,fx){
  const root=new T.Group();
  scene.add(root);root.visible=false;
  const gem=new T.OctahedronGeometry(1),hoop=new T.TorusGeometry(1.02,.049,6,24);
  const crystal=new T.MeshStandardMaterial({color:0xb6ff81,emissive:0x5ca224,roughness:.2,metalness:.36,flatShading:true});
  const rim=new T.MeshBasicMaterial({color:0xede7ff}),edge=new T.MeshBasicMaterial({color:VIOLET});
  const cells=stars.map(([x,y,z],i)=>{
    const g=new T.Group();root.add(g);g.position.set(x,y,z);
    const core=new T.Mesh(gem,crystal);core.scale.set(.55,.89,.55);g.add(core);
    const a=new T.Mesh(hoop,edge),b=new T.Mesh(hoop,rim);
    a.rotation.y=.4;b.scale.setScalar(.87);b.rotation.x=-.76;
    g.add(a,b);fx.glow(g,LIME,3.8,.65);
    return {root:g,core,orbit:b,cell:true,hp:1,boss:false,y,i};
  });
  const nova=new T.Group();scene.add(nova);nova.visible=false;
  const cuttingEdge=new T.MeshBasicMaterial({color:LIME,side:T.DoubleSide});
  const wheels=Array.from({length:6},()=>{
    const disk=new T.Mesh(discGeometry(T),cuttingEdge);
    disk.scale.setScalar(.39);nova.add(disk);return disk;
  });
  const dome=new T.Mesh(new T.IcosahedronGeometry(1.34,1),new T.MeshBasicMaterial({color:0xb7ff7c,wireframe:true,opacity:.2,transparent:true,depthWrite:false}));
  nova.add(dome);
  const flash=new T.Mesh(new T.TorusGeometry(1,.031,6,42),new T.MeshBasicMaterial({color:LIME,transparent:true,opacity:1,depthWrite:false}));
  flash.rotation.x=Math.PI/2;scene.add(flash);flash.visible=false;
  let age=2;
  function reset(){
    for(const cell of cells){cell.hp=1;cell.root.visible=true}
    hide();
  }
  function hide(){root.visible=nova.visible=flash.visible=false;age=2}
  function pulse(pos){age=0;flash.position.copy(pos);flash.visible=true}
  function animate(dt,t,centre,storm,free){
    root.visible=free;
    if(free)for(const e of cells)if(e.hp>0){
      e.root.position.y=e.y+Math.sin(t*1.6+e.i)*.43;
      e.core.rotation.y=t*1.65;
      e.orbit.rotation.y=t*2.1;
    }
    age+=dt;
    flash.visible=age<.47;
    if(flash.visible){flash.scale.setScalar(.42+age*7);flash.material.opacity=1-age/.47}
    nova.visible=storm>0;
    if(!nova.visible)return;
    nova.position.copy(centre);dome.rotation.y=t*2;
    const radius=1.96+.24*Math.cos(t*7);
    for(const [i,w] of wheels.entries()){
      const a=t*5+i*TAU/6;
      w.position.set(Math.cos(a)*radius,.67*Math.sin(a*2),Math.sin(a)*radius);
      w.rotation.set(-.85+.22*Math.sin(a),.12*Math.cos(a),t*11);
    }
  }
  return {cells,reset,animate,pulse,hide};
}
