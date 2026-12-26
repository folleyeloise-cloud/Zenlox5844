// Private, invitation-only free-flight rooms. The host relays bounded avatar state.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const codeIsValid = s => /^[A-HJ-NP-Z2-9]{10}$/.test(s);
const randomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), v => alphabet[v % 32]).join('');
const hostId = code => 'zenlox-voltige-free-v3-' + code;
const validId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,90}$/.test(id);
export function validState(v) {
  return Array.isArray(v) && v.length === 12 && v.slice(8).every((n,i)=>Number.isInteger(n)&&n>=0&&n<[6,6,8,8][i]) && v.every(Number.isFinite) &&
    Math.abs(v[0]) <= 113 && v[1] >= -12.1 && v[1] <= 113 && v[2] >= -1071 && v[2] <= 25 &&
    Math.abs(v[3]) <= Math.PI*4 && (v[4]===0||v[4]===1) && v[5]>=0 && v[5]<=1 && v[6]>=0 && v[6]<=1 && Number.isInteger(v[7]) && v[7]>=0 && v[7]<12;
}
let peerLoader;
function loadPeer(){
  if(window.Peer)return Promise.resolve();
  if(!peerLoader)peerLoader=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
    script.integrity='sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu';
    script.crossOrigin='anonymous';
    script.onload=()=>window.Peer?resolve():reject(new Error('PeerJS indisponible'));
    script.onerror=()=>reject(new Error('Connexion indisponible'));
    document.head.append(script);
  }).catch(e=>{peerLoader=null;throw e;});
  return peerLoader;
}
export function setupParty({T,scene,visitor,state,notify}){
  const $=id=>document.getElementById(id);
  const dlg=$('partyDialog'), links=new Map(), visuals=new Map(), roster=new Map();
  const markerGeo=new T.OctahedronGeometry(.17);
  const markerMat=new T.MeshBasicMaterial({color:0xffe6a3});
  let peer=null, upstream=null, room='', isHost=false, connected=false, serial=0, timer=0, lastPacket=0, snapshotAt=0;
  let locked=false,admin=false,seat=0,nextSeat=1,members=[],panelKey='';
  function command(action,id){
    if(isHost)manage(null,action,id);else if(admin)send(upstream,{k:'manage',action,id});
  }
  function manage(sender,action,id){
    if(!isHost||!connected||(sender&&!sender.admin))return;
    if(action==='lock'||action==='unlock'){locked=action==='lock';renderPanel();return}
    const target=links.get(id);if(!target?.ready||target===sender)return;
    if(!sender&&(action==='grant'||action==='revoke')){
      target.admin=action==='grant';
      notify('Joueur '+target.seat+(target.admin?' est admin.':' a perdu les droits admin.'));
    }else if(action==='kick'&&(!sender||!target.admin)){
      links.delete(id);removeVisual(id);target.ready=false;target.admin=false;
      send(target.c,{k:'removed'});setTimeout(()=>{try{target.c.close()}catch{}},160);
    }
    renderPanel();
  }
  function drawPanel(){
    const panel=$('roomPanel');panel.hidden=!connected;
    if(!connected){panelKey='';panel.replaceChildren();return}
    const rows=isHost?[...links].filter(([,e])=>e.ready).map(([id,e])=>[id,e.seat,e.admin]):members;
    const key=JSON.stringify([isHost,admin,locked,seat,rows]);if(key===panelKey)return;panelKey=key;
    panel.replaceChildren();
    function add(parent,tag,txt){let el=document.createElement(tag);el.textContent=txt;parent.append(el);return el}
    function button(parent,label,action,id){const el=add(parent,'button',label);el.type='button';el.className='glass';el.onclick=()=>{if(action!=='kick'||confirm('Faire sortir ce joueur de la salle ?'))command(action,id)}}
    add(panel,'h3',isHost?'Panel admin · Hôte':'Joueur '+seat+(admin?' · Admin':''));
    if(!isHost&&!admin){add(panel,'small',locked?'Entrées fermées':'Entrées ouvertes');return}
    button(panel,locked?'Ouvrir les entrées':'Fermer les entrées',locked?'unlock':'lock');
    if(!rows.length)add(panel,'p','Invite un ami pour gérer ses droits.');
    for(const [id,n,role] of rows){
      const line=add(panel,'div','');line.className='member';
      add(line,'span','Joueur '+n+(role?' · Admin':''));
      if(isHost)button(line,role?'Retirer admin':'Donner admin',role?'revoke':'grant',id);
      if(isHost||!role)button(line,'Faire sortir','kick',id);
    }
  }
  let status='Choisis de créer ou rejoindre une salle.';
  const send=(c,m)=>{if(c?.open)try{c.send(m);}catch{}};
  function renderPanel(){drawPanel();
    const count=connected?(isHost?1+Array.from(links.values()).filter(e=>e.ready).length:1+roster.size):1;
    $('friends').textContent='Amis · '+Math.min(6,count)+'/6';
    $('partyStatus').textContent=status;
    $('partyLobby').hidden=!!room;
    $('partyConnected').hidden=!room;
    $('partyRoom').textContent=room;
    $('partyCount').textContent=connected?count+' joueur'+(count===1?'':'s')+' / 6':'Connexion…';
  }
  function message(s){status=s;renderPanel();}
  function removeVisual(id){
    const entry=visuals.get(id);if(!entry)return;
    for(const rig of entry.rigs) if(rig)scene.remove(rig.root);
    scene.remove(entry.marker);
    visuals.delete(id);
  }
  function leave(reason='Choisis de créer ou rejoindre une salle.'){
    serial++; clearTimeout(timer);admin=locked=false;seat=0;nextSeat=1;members=[];
    const oldPeer=peer, oldUpstream=upstream, oldLinks=[...links.values()];
    peer=upstream=null;room='';isHost=connected=false;
    links.clear();roster.clear();
    for(const id of [...visuals.keys()])removeVisual(id);
    for(const e of oldLinks)try{e.c.close();}catch{}
    try{oldUpstream?.close();oldPeer?.destroy();}catch{}
    message(reason);
  }
  function failure(stamp,text){if(stamp===serial)leave(text);}
  function localState(){
    const v=state().slice();
    v[3]=Math.atan2(Math.sin(v[3]),Math.cos(v[3]));
    return v;
  }
  // Keep the original twelve numbers for peers on 1.9. The optional form travels separately.
  function legacy(v){if(v[4]!==2)return v;let data=v.slice();data[4]=1;return data}
  function relay(now){
    const entries=[['host',localState()]];
    for(const [id,e] of links)if(e.ready && e.v && now-e.seen<10000)entries.push([id,e.v]);
    const rotors=entries.filter(([,v])=>v[4]===2).map(([id])=>id);
    const rows=entries.map(([key,v])=>[key,legacy(v)]);
    for(const [id,e] of links)if(e.ready)send(e.c,{k:'snapshot',rotors,locked,admin:!!e.admin,members:e.admin?[...links].filter(([pid,x])=>pid!==id&&x.ready).map(([pid,x])=>[pid,x.seat,!!x.admin]):[],players:rows.filter(row=>row[0]!==id)});
  }
  function receiveSnapshot(m){
    if(!Array.isArray(m.players)||m.players.length>5)return;
    if(!Array.isArray(m.members)||m.members.length>5||!m.members.every(a=>Array.isArray(a)&&a.length===3&&validId(a[0])&&Number.isSafeInteger(a[1])&&typeof a[2]==='boolean'))return;
    if(admin!==!!m.admin)notify(m.admin?'Tu es admin de la salle !':'Droits admin retirés.');
    admin=!!m.admin;locked=!!m.locked;members=m.members;
    const updated=new Map();
    for(const row of m.players){
      if(!Array.isArray(row)||row.length!==2||!validId(row[0])||!validState(row[1])||updated.has(row[0]))return;
      const v=row[1].slice();
      if(Array.isArray(m.rotors)&&m.rotors.length<=6&&m.rotors.includes(row[0]))v[4]=2;
      updated.set(row[0],v);
    }
    roster.clear(); for(const [id,v] of updated)roster.set(id,v);
    lastPacket=performance.now();
  }
  function watchClient(c,stamp){
    if(stamp!==serial||!validId(c.peer)||links.has(c.peer)||locked||links.size>=5){
      c.on('open',()=>{send(c,{k:locked?'locked':'full'});setTimeout(()=>{try{c.close();}catch{}},100);});
      return;
    }
    const e={c,ready:false,v:null,seen:performance.now(),last:0};
    links.set(c.peer,e);
    let joined=false;
    const cleanup=()=>{if(stamp!==serial||links.get(c.peer)!==e)return;links.delete(c.peer);removeVisual(c.peer);if(joined)notify('Un ami a quitté la salle.');renderPanel();};
    c.on('data',m=>{
      if(stamp!==serial||!m||typeof m!=='object')return;
      if(links.get(c.peer)!==e)return;
      if(m.k==='hello'&&!e.ready&&m.version===3){
        if(locked){send(c,{k:'locked'});cleanup();setTimeout(()=>c.close(),150);return}e.seat=nextSeat++;e.admin=false;e.ready=true;joined=true;e.seen=performance.now();
        send(c,{k:'welcome',version:3,seat:e.seat});
        notify('Un ami a rejoint la balade !');renderPanel();
      }else if(e.ready&&e.admin&&m.k==='manage'){manage(e,m.action,m.id);
      }else if(e.ready&&m.k==='state'&&validState(m.v)){
        const now=performance.now();if(now-e.last<45)return;
        e.v=m.v.slice();if(m.rotor===true)e.v[4]=2;e.last=e.seen=now;
      }
    });
    c.on('close',cleanup);c.on('error',cleanup);
  }
  async function begin(host,existing=''){
    if(room)return;
    room=host?randomCode():existing;isHost=host;connected=false;
    const stamp=++serial;
    message(host?'Création de la salle…':'Connexion à la salle…');
    timer=setTimeout(()=>failure(stamp,'Connexion impossible. Réessaie avec le même Wi-Fi.'),22000);
    try{
      await loadPeer();if(stamp!==serial)return;
      const p=peer=host?new window.Peer(hostId(room)):new window.Peer();
      p.on('error',()=>failure(stamp,'Connexion indisponible. Vérifie le code et ton réseau.'));
      p.on('disconnected',()=>failure(stamp,'Connexion interrompue.'));
      if(host)p.on('connection',c=>watchClient(c,stamp));
      p.on('open',()=>{
        if(stamp!==serial)return;
        if(host){connected=true;clearTimeout(timer);message('Salle privée créée. Donne le code à tes amis.');notify('Salle créée !');return;}
        const c=upstream=p.connect(hostId(room),{reliable:true,serialization:'json'});
        c.on('open',()=>send(c,{k:'hello',version:3}));
        c.on('data',m=>{
          if(stamp!==serial||!m||typeof m!=='object')return;
          if(m.k==='locked'||m.k==='removed'){failure(stamp,m.k==='locked'?'Entrées fermées.':'Tu as été retiré de la salle.');return}if(m.k==='full'){failure(stamp,'Salle pleine (6 joueurs maximum).');return;}
          if(m.k==='welcome'&&m.version===3){seat=m.seat;connected=true;clearTimeout(timer);lastPacket=performance.now();message('Tu as rejoint la balade !');notify('Connecté aux amis !');}
          else if(connected&&m.k==='snapshot')receiveSnapshot(m);
        });
        c.on('close',()=>failure(stamp,'La salle a été fermée.'));
        c.on('error',()=>failure(stamp,'Connexion à la salle impossible.'));
      });
    }catch{failure(stamp,'Impossible de démarrer le multijoueur.');}
  }
  function show(){renderPanel();if(!dlg.open)dlg.showModal();}
  $('createParty').onclick=()=>begin(true);
  $('joinParty').onclick=()=>{
    const code=$('partyCode').value.trim().toUpperCase();
    if(!codeIsValid(code)){message('Entre le code de salle à 10 caractères.');return;}
    begin(false,code);
  };
  $('copyParty').onclick=async()=>{
    try{await navigator.clipboard.writeText(room);message('Code copié !');}
    catch{message('Sélectionne le code affiché pour le copier.');}
  };
  $('leaveParty').onclick=()=>leave('Tu as quitté la salle.');
  $('closeParty').onclick=()=>dlg.close();
  function visual(id,v,dt,time){
    let e=visuals.get(id);
    if(!e){
      const marker=new T.Mesh(markerGeo,markerMat);scene.add(marker);
      e={rigs:[null,null],marker,pos:new T.Vector3(v[0],v[1],v[2]),yaw:v[3]};
      visuals.set(id,e);
    }
    const form=v[4]===2?1:0;
    if(!e.rigs[form])e.rigs[form]=visitor(v);
    const rig=e.rigs[form];
    for(const a of e.rigs)if(a)a.root.visible=a===rig;
    const dest=new T.Vector3(v[0],v[1],v[2]);
    const speed=e.pos.distanceTo(dest);
    if(speed>120)e.pos.copy(dest);else e.pos.lerp(dest,1-Math.exp(-dt*12));
    e.yaw+=Math.atan2(Math.sin(v[3]-e.yaw),Math.cos(v[3]-e.yaw))*(1-Math.exp(-dt*12));
    rig.root.position.copy(e.pos);rig.root.rotation.y=e.yaw;
    const walk=Object.keys(window.ZenProfile.walkStyles)[v[7]];
    if(form)rig.pose(time,{air:v[5],flight:v[6],run:(1-v[5])*Math.min(1,speed*2),walk});
    else rig.pose(dt,Math.min(1,speed*2),v[5]>.25,speed<.01?'idle':speed>.5?'run':'walk',walk);
    e.marker.position.copy(e.pos);e.marker.position.y+=2.6;e.marker.rotation.y=time*2;
  }
  function tick(dt,time){
    if(!connected)return;
    const now=performance.now();
    if(isHost){
      for(const [id,e] of links){
        if(now-e.seen>18000){try{e.c.close();}catch{}links.delete(id);removeVisual(id);}
      }
      roster.clear();
      for(const [id,e] of links)if(e.ready&&e.v&&now-e.seen<10000)roster.set(id,e.v);
    }else if(now-lastPacket>18000){leave('Connexion interrompue.');return;}
    if(now-snapshotAt>=100){
      snapshotAt=now;
      if(isHost)relay(now);else {const v=localState();send(upstream,{k:'state',v:legacy(v),rotor:v[4]===2});}
      renderPanel();
    }
    for(const [id,v] of roster)visual(id,v,dt,time);
    for(const id of [...visuals.keys()])if(!roster.has(id))removeVisual(id);
  }
  renderPanel();
  addEventListener('pagehide',()=>leave(),{once:true});
  return {show,leave,tick};
}
