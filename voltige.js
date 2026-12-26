import { effects, sounds } from './voltige-fx.js?v=36';
import { actors } from './voltige-acteurs.js?v=36';
import { makeCity } from './voltige-ville.js?v=27';
import { setupParty } from './voltige-party.js?v=36';
import { fallingVelocity, verticalStep } from './voltige-gravity.js?v=1';
import { Drive, ROTOR, LIME, VIOLET, STORM_TIME, makeField } from './voltige-rotor.js?v=1';
export function boot(T) {
  const $ = (id) => document.getElementById(id),
    K = window.ZenKit,
    Z = window.ZenProfile;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.045, 880);
  const renderer = new T.WebGLRenderer({
    canvas: $('skyline'),
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  });
  const canvas = renderer.domElement,
    clamp = T.MathUtils.clamp;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const mix = (a, b, t) => a + (b - a) * t;
  const chase = (a, b, dt, rate) => mix(a, b, 1 - Math.exp(-dt * rate));
  const levels = { low: 0.5, medium: 0.75, high: 1, ultra: 1.45 };
  const q = $('quality');
  try {
    q.value = localStorage.getItem('zenResolution') || 'high';
  } catch {}
  if (!levels[q.value]) q.value = 'high';
  const city = makeCity(T, scene, camera);
  const { hero, machine } = actors(T, scene);
  const heroes = [hero(0), hero(1), hero(ROTOR)];
  const drive=new Drive();
  const palette=['var(--aqua)','var(--amber)','var(--lime)'];
  const athlete=window.zenAthlete(T,scene,renderer), wardrobe=Z.get();
  athlete.root.visible=false;
  const appearance=[athlete.outfit,Z.skins.indexOf(wardrobe.skin),Z.colors.indexOf(wardrobe.shirt),Z.colors.indexOf(wardrobe.pants)];
  function visitor(v){if(v[4]===ROTOR)return hero(ROTOR);const profile={skin:Z.skins[v[9]],shirt:Z.colors[v[10]],pants:Z.colors[v[11]]};return window.zenAthlete(T,scene,renderer,profile,v[8]);}
  const names = ['Sillage', 'Orbite', 'Rotor'];
  const shadows = heroes.map(() => {
    const shading = new T.Mesh(
      new T.CircleGeometry(0.52, 26),
      new T.MeshBasicMaterial({ color: '#101224', transparent: true, opacity: 0.46, depthWrite: false }),
    );
    shading.rotation.x = -Math.PI * 0.5;
    shading.scale.y = 0.74;
    scene.add(shading);
    return shading;
  });
  let free = false, selectedFree = false;
  let mode = 'intro',
    nextMode = '',
    time = 0,
    active = 0,
    simTime = 0;
  let introLayout=null;
  function fitLineup(){
    const a=innerWidth/innerHeight, portrait=a<.84&&innerHeight>=490;
    const spread=portrait?1.12:clamp(a*1.35,1.58,2.0);
    const top=$('introTitle').getBoundingClientRect().bottom+8;
    const bottom=$('pick').getBoundingClientRect().top-10;
    const gap=Math.max(80,bottom-top);
    const worldHeight=Math.max((portrait?4.56:2.55)*innerHeight/gap,(2*spread+2.26)/a);
    const distance=worldHeight/(2*Math.tan(Math.PI/10));
    const offset=(innerHeight-top-bottom)/2;
    return {portrait,spread,distance,offset};
  }
  function showcase() {
    athlete.root.visible=false;
    if(!introLayout)introLayout=fitLineup();
    const {spread,portrait,distance,offset}=introLayout;
    const y=portrait?2.04:1.16;
    camera.fov=36;
    camera.setViewOffset(innerWidth,innerHeight,0,offset,innerWidth,innerHeight);
    camera.position.set(Math.sin(time*.36)*.17, y+.05*Math.sin(time*.5),distance);
    camera.lookAt(0,y,0);
    for (const i of [0, 1, ROTOR]) {
      const h = heroes[i];
      h.root.visible = true;
      const floating=i===ROTOR&&portrait;
      h.root.position.set(i===ROTOR?0:i?spread:-spread,floating?1.68+.086*Math.sin(time*2.7):.033,i===ROTOR?.23:0);
      h.root.rotation.set(0,i===ROTOR?.10*Math.sin(time*.85):i?-.19:.22,0);
      h.pose(time, { intro:true,air:floating?.63:0,flight:floating?.26:0 });
      shadows[i].visible = true;
      shadows[i].position.set(h.root.position.x, 0.032, h.root.position.z);
      shadows[i].scale.set(1,.74,1);
      shadows[i].material.opacity=floating?.12:.46;
    }
  }
  function resize() {
    introLayout=null;camera.clearViewOffset();
    camera.aspect = innerWidth / innerHeight;
    const cap = Math.sqrt((q.value === 'ultra' ? 4600000 : 2500000) / (innerWidth * innerHeight));
    renderer.setPixelRatio(Math.min(2.6, cap, Math.max(0.7, devicePixelRatio * levels[q.value])));
    renderer.setSize(innerWidth, innerHeight, false);
    if (mode === 'intro' || (mode === 'menu' && nextMode === 'intro')) showcase();
    else {
      camera.fov = innerWidth < innerHeight ? 68 : 59;
      camera.updateProjectionMatrix();
    }
  }
  q.onchange = () => {
    try {
      localStorage.setItem('zenResolution', q.value);
    } catch {}
    resize();
  };
  addEventListener('resize', resize);
  resize();
  // Course, patrol and battle share the same uninterrupted flight corridor.
  const fx = effects(T, scene),
    audio = sounds(Z);
  const field=makeField(T,scene,fx);
  let collected=0,displayKey='';
  const nextId=()=>relay?1-active:(active+1)%3;
  const p = V(),
    v = V(),
    look = V(),
    viewPos = V(),
    wireEnd = V(),
    tip = V(),
    centre = V(),
    dest = V(),
    projected = V();
  // The two courses meet at the north end of the viaduct.
  const standard = [
    V(0, 6, -48),
    V(7.7, 13, -98),
    V(-7.7, 4.5, -148),
    V(0, 11, -198),
    V(6, 17, -246),
    V(-8, 10, -298),
    V(-4, 2, -350),
    V(8, 6, -398),
    V(-6, 15, -450),
    V(0, 11, -502),
  ];
  const relayCourse = [
    V(-5, 7, -38),
    V(8, 15, -80),
    V(0, 5, -122),
    V(-8.5, 12, -164),
    V(7, 6, -206),
    V(0, 13, -248),
    V(-7, 17, -290),
    V(7, 12, -332),
    V(-4, 2, -374),
    V(7, 9, -416),
    V(-8, 16, -458),
    V(0, 13, -502),
  ];
  let relay = false,
    gates = standard;
  const drones = [
    [-5, 9, -552],
    [6, 14, -632],
    [3, 6, -710],
    [-7, 12, -790],
    [4, 8, -886],
    [0, 11, -984],
  ];
  const enemies = drones.map(([x, y, z], i) => {
    const boss = i === 5;
    const unit = machine(boss);
    unit.root.scale.setScalar(boss ? 2.36 : 0.88);
    unit.root.visible = false;
    const ray = fx.glow(unit.root, 0xff2646, boss ? 5.7 : 3.6, 0.64);
    ray.position.z = 1.12;
    return { ...unit, boss, ray, x, y, z, hp: 0 };
  });
  const keys = new Set(),
    tap = new Map();
  let analogX = 0,
    analogY = 0,
    padId = null,
    drag = null,
    spin = 0,
    pan = 0,
    follow = 0;
  let phase = 0,
    passed = 0,
    health = 5,
    downed = 0,
    hurt = 0,
    shake = 0,
    armTime = 0,
    shootTime = 0,
    boost = 0,
    air = 0;
  let tether = false,
    cableSide = -1,
    lastPower = false,
    hasLaunched = false,
    closest = null,
    threat = null;
  let alertTime = 0,
    toastUntil = 0,
    shotDelay = 0,
    ending = 0,
    completed = false,
    won = 0;
  let lastBest = 0,
    record = false;
  const walkKeys=Object.keys(Z.walkStyles);
  for(const id of walkKeys) $('walkPick').add(new Option(Z.walkStyles[id].name,id,false,id===Z.getWalk()));
  $('walkPick').onchange=()=>Z.setWalk($('walkPick').value);
  const party = setupParty({T, scene, visitor, state:()=>[p.x,p.y,p.z,heroes[active].root.rotation.y,active,air,boost,walkKeys.indexOf(Z.getWalk()),...appearance], notify:(s)=>notify(s,3)});
  const pauseBox = $('menu'),
    stick = $('stick'),
    pad = $('pad');
  const targetColor = () => active===ROTOR?LIME:active?0xffab42:0x45ffdb;
  function rotorHUD(){
    if(active!==ROTOR)return;
    const dash=drive.cooldown>0?drive.cooldown.toFixed(1)+' s':'Prêt';
    const ready=drive.energy>=100;
    const temp=drive.storm>0?Math.ceil(drive.storm)+' s':ready?'Prête':Math.floor(drive.energy)+' %';
    const state=dash+'|'+temp+'|'+collected;
    if(state!==displayKey){
      displayKey=state;
      $('dashState').textContent=dash;
      $('stormState').textContent=temp;
      $('storm').classList.toggle('ready',ready);
      $('storm').classList.toggle('active',drive.storm>0);
      $('storm').setAttribute('aria-disabled',String(!ready));
      $('dash').setAttribute('aria-disabled',String(drive.cooldown>0));
      $('cellCount').textContent=collected+' / '+field.cells.length;
    }
    $('stormTrack').style.transform='scaleX('+(drive.storm>0?drive.storm/STORM_TIME:drive.energy/100)+')';
  }
  function canUseRotor(){
    return active===ROTOR&&mode==='playing'&&!ending&&!$('partyDialog').open;
  }
  function rush(){
    if(!canUseRotor()||!drive.dash())return;
    field.pulse(centre);
    fx.burst(centre,18,LIME,6);
    audio.beep(180,760,.17,.035,'triangle');
    if(free&&p.y<=ground()+.2)v.y=4.8;
  }
  function storm(){
    if(!canUseRotor()||drive.storm>0)return;
    if(!drive.ignite()){notify('Vole pour recharger la tempête.',1.4);return}
    field.pulse(centre);fx.burst(centre,42,VIOLET,8);fx.pulse(centre,3,4);
    audio.beep(195,1120,.44,.036,'triangle');
    notify('Tempête · bouclier et salves automatiques',1.8);
    rotorHUD();
  }
  function cellTarget(){
    let result=null,range=66;
    for(const c of field.cells){
      if(!c.hp)continue;
      const pos=c.root.position;
      const d=pos.distanceTo(centre);
      const forward=-(pos.x-p.x)*Math.sin(spin)-(pos.z-p.z)*Math.cos(spin);
      if(d<range&&(forward>d*.3||d<5)){result=c;range=d}
    }
    return result;
  }
  function collect(cell){
    if(!cell?.hp||!free||active!==ROTOR)return;
    cell.hp=0;cell.root.visible=false;collected++;
    drive.charge(25);const gained=K.reward(5);
    fx.burst(cell.root.position,24,LIME,5);fx.pulse(cell.root.position,3,3);
    audio.beep(420,1090,.21,.03,'triangle');
    notify((collected===field.cells.length?'Les 12 cristaux sont à toi !':'Cristal récupéré')+(gained>0?' · +'+gained+' ZenCoins':''),1.6);
    rotorHUD();
  }
  function launchDiscs(automatic=false){
    if(!canUseRotor())return;
    const h=heroes[ROTOR];
    const t=free?cellTarget():(target(closest)&&closest.root.position.distanceTo(centre)<70?closest:null);
    const z=free?Math.cos(spin):1,x=free?Math.sin(spin):0;
    for(const s of [-1,1]){
      const palm=(s<0?h.grip:h.gun).getWorldPosition(V());
      if(palm.distanceTo(p)>4)palm.copy(centre).add(V(s*.52,.24,0));
      const dir=t?V().subVectors(t.root.position,palm):V(-x+s*.065*z,.035,-z-s*.065*x);
      fx.launch(palm,t,3,dir,s);
      fx.burst(palm,3,LIME,2.4);
    }
    armTime=.28;
    if(!automatic)shootTime=.47;
    audio.beep(570,130,.13,.021,'triangle');
  }
  function rotorActions(dt){
    field.animate(dt,time,centre,drive.storm,free);
    const targets=free?field.cells:enemies;
    for(const e of targets){
      if(e.hp<=0)continue;
      const d=e.root.position.distanceTo(centre);
      const cutting=drive.rush>0&&d<(free?5:e.boss?27:18)&&!drive.struck.has(e);
      if(free&&(d<2.1||cutting||drive.storm>0&&d<5))collect(e);
      else if(!free&&cutting){
        drive.struck.add(e);
        hitEnemy(e,e.root.position,3);
        if(ending)return;
      }
    }
    if(free)fx.aim(cellTarget());
    if(drive.storm>0&&drive.salvo===0){launchDiscs(true);drive.salvo=.48}
    rotorHUD();
  }
  function notify(s, duration = 3) {
    $('message').textContent = s;
    toastUntil = simTime + duration;
  }
  function hud() {
    if (free) {
      const height=Math.max(0,p.y-ground());
      $('task').textContent = height<.15?'Au sol':v.y < -1?'Chute libre':v.y > 1?'Ascension':'Balade libre';
      $('counter').textContent = Math.round(height) + ' m';
      return;
    }
    const n = phase === 0 ? passed : phase === 1 ? downed : Math.max(0, enemies[5].hp);
    const max = [gates.length, 5, 24][phase];
    $('task').textContent =
      relay && phase === 0 ? names[passed % 2] : ['Anneaux', 'Drones', 'Cyclone'][phase];
    $('counter').textContent = phase === 2 ? Math.ceil((n * 100) / max) + ' %' : n + ' / ' + max;
    $('amount').style.width = (n / max) * 100 + '%';
    $('amount').style.background = phase === 2 ? '#ff6482' : 'var(--accent)';
    $('hearts').replaceChildren();
    for (let i = 0; i < 5; i++) {
      const seg = document.createElement('span');
      seg.className = i < health ? '' : 'empty';
      $('hearts').append(seg);
    }
    $('shield').setAttribute('aria-label', 'Bouclier ' + health + ' sur 5');
  }
  function switchTo(which, first = false) {
    if(active===ROTOR||which===ROTOR){
      drive.cancel();field.hide();fx.clearBlades();
      if(free)fx.aim(null);
    }
    active=which;
    const saw=active===ROTOR;
    if(saw)drive.enter();
    heroes.forEach((h,i)=>(h.root.visible=(!free||saw)&&i===active));
    athlete.root.visible=free&&!saw;
    $('stage').style.setProperty('--accent',palette[active]);
    $('stage').classList.toggle('rotorOn',saw);
    $('moveText').textContent=active?'Vol':'Grappin';
    $('shot').textContent=saw?'Lames':free?'Descendre':'Tir';
    $('nextHero').textContent=names[nextId()];
    $('nextHero').style.color=palette[nextId()];
    $('switch').setAttribute('aria-label','Changer de héros · '+names[nextId()]);
    $('dash').hidden=$('storm').hidden=!saw;
    $('dive').hidden=$('crystals').hidden=!(saw&&free);
    $('pc').textContent=saw?'Espace · Vol   F · Lames   R · Rush   X · Tempête   E · Changer'+(free?'   C · Plonger':''):
      free?'ZQSD / WASD · Espace pour monter · F pour descendre · E pour changer':'ZQSD / WASD · Espace pour le pouvoir · F pour tirer · E pour changer';
    displayKey='';rotorHUD();
    tap.delete('dive');$('dive').classList.remove('pressed');
    tether = false;
    lastPower = false;
    armTime = 0;
    if (!first) {
      // Switching powers does not cancel gravity or vertical momentum.
      if (active && p.y > ground() + 0.1) hasLaunched = true;
      fx.burst(centre, 23, targetColor(), 4.3);
      fx.pulse(centre, saw?3:which, 2.4);
      audio.beep(active ? 300 : 620, active ? 930 : 240, 0.26);
      notify(names[active] + ' · ' + (saw?'Mode Scie':active ? 'Vol activé' : 'Grappin prêt'), 1.45);
    }
  }
  function swap() {
    if (mode === 'playing' && !ending) switchTo(nextId());
  }
  function resetStick() {
    padId = null;
    analogX = analogY = 0;
    stick.style.transform = 'none';
  }
  function clearInput() {
    keys.clear();
    tap.clear();
    resetStick();
    drag = null;
    $('power').classList.remove('pressed');
    $('shot').classList.remove('pressed');
    $('dive').classList.remove('pressed');
  }
  function ground() {
    return free ? city.freeFloor(p.x,p.z) : p.z >= -6.7 ? 0 : -11.89;
  }
  function nextRing() {
    const needed = passed % 2;
    fx.gate.position.copy(gates[passed]);
    fx.gateColor(relay && needed === 1);
    if (relay)
      notify(
        passed === 0
          ? 'Relais ! Maintiens Grappin avec Sillage.'
          : 'Touche Changer pour passer à ' + names[needed] + '.',
        60,
      );
  }
  function phaseStart(stage, retry = false) {
    phase = stage;
    threat = null;
    alertTime = 0;
    $('warning').hidden = true;
    closest = null;
    shotDelay = 2;
    hurt = 0;
    health = 5;
    if (stage === 0) passed = 0;
    if (stage === 1) downed = 0;
    fx.gate.visible = stage === 0;
    if (stage === 0) nextRing();
    for (const enemy of enemies) {
      const on = (stage === 1 && !enemy.boss) || (stage === 2 && enemy.boss);
      enemy.root.visible = on;
      enemy.hp = on ? (enemy.boss ? 24 : 3) : 0;
      enemy.root.position.set(enemy.x, enemy.y, enemy.z);
    }
    if (retry) {
      p.set(0, stage === 1 ? 9 : 10, stage === 1 ? gates.at(-1).z + 4 : drones.at(-2)[2] + 8);
      v.set(0, 0, 0);
      fx.clear();drive.reset();field.hide();
      hasLaunched = true;
      tether = false;
      lastPower = false;
      air = 1;
      spin = pan = 0;
      follow = 0;
      shake = 0;
      shootTime = 0;
      armTime = 0;
      boost = 0;
      $('impact').style.opacity = 0;
    }
    if (stage === 0 && !relay)
      notify('Maintiens ' + (active ? 'Vol' : 'Grappin') + ' pour traverser les anneaux.', 7);
    if (stage === 1) notify(active===ROTOR?'Maintiens Lames pour viser les drones.':'Maintiens Tir pour neutraliser les drones.', 5.5);
    if (stage === 2) notify('Cyclone arrive ! Esquive avec le joystick.', 4.5);
    hud();
  }
  function start(i, challenge = false, roam = false) {
    free = roam;athlete.root.visible=false;
    field.reset();drive.reset();collected=0;
    if (!free) party.leave();
    relay = challenge;
    gates = relay ? relayCourse : standard;
    if (relay) i = 0;
    audio.unlock();
    audio.beep(230, 670, 0.28);
    clearInput();
    simTime = 0;
    mode = 'playing';
    ending = 0;
    completed = false;
    won = 0;
    p.set(0, 0.035, 0);centre.copy(p);centre.y+=1;
    v.set(0, 0, 0);
    spin = pan = 0;
    follow = 0;
    hasLaunched = false;
    air = 0;
    lastPower = false;
    tether = false;
    boost = 0;
    hurt = 0;
    shake = 0;
    armTime = 0;
    shootTime = 0;
    $('intro').hidden = true;
    $('playing').hidden = false;
    $('impact').style.opacity = 0;
    $('guide').hidden = free;
    $('shield').hidden = free;
    $('missionTrack').hidden = free;
    $('friends').hidden = !free;
    $('stage').classList.toggle('free', free);
    $('shot').textContent = free ? 'Descendre' : 'Tir';
    $('pc').textContent = free ? 'ZQSD / WASD · Espace pour monter · F pour descendre · E pour changer' : 'ZQSD / WASD · Espace pour le pouvoir · F pour tirer · E pour changer';
    fx.clear();
    fx.ui.visible = true;
    switchTo(i, true);
    heroes[i].root.rotation.y = Math.PI;
    if (free) {
      phase = 0; passed = 0; health = 5; closest = threat = null;
      enemies.forEach(d=>{d.hp=0; d.root.visible=false;});
      fx.gate.visible=false; fx.aim(null); $('warning').hidden=true;
      notify(active===ROTOR?'Vise les cristaux et maintiens Lames !':'Maintiens le pouvoir pour monter. Relâche pour retomber.',4); hud();
    } else phaseStart(0);
    resize();
    positionCamera(0, true);
    const history = Z.read('zenRecent', []);
    if (Array.isArray(history))
      Z.write('zenRecent', ['voltige', ...history.filter((id) => id !== 'voltige')].slice(0, 9));
  }
  function backToIntro() {
    party.leave();field.hide();drive.cancel();
    clearInput();
    mode = 'intro';
    pauseBox.close();
    $('intro').hidden = false;
    $('playing').hidden = true;
    fx.clear();
    fx.ui.visible = false;
    enemies.forEach((d) => (d.root.visible = false));
    resize();
  }
  function panel(reason) {
    clearInput();
    nextMode = reason;
    $('relay').hidden = reason !== 'won' || relay;
    $('relayHelp').hidden = reason === 'intro' || !relay;
    const freeHelp = reason === 'intro' ? selectedFree : free;
    $('freeHelp').hidden = !freeHelp;
    $('missionHelp').hidden = freeHelp;
    $('missionKeys').hidden = freeHelp;
    $('panelLabel').textContent = relay && reason !== 'intro' ? 'VOLTIGE · RELAIS' : 'VOLTIGE';
    mode = 'menu';
    const help = reason === 'intro' || reason === 'pause';
    pauseBox.scrollTop = 0;
    $('panelTitle').textContent = {
      intro: 'Commandes',
      pause: 'Pause',
      defeat: 'Bouclier épuisé',
      won: 'Solis est sauvée !',
    }[reason];
    $('details').hidden = !help;
    $('prefs').hidden = !help;
    $('summary').hidden = help;
    if (reason === 'defeat')
      $('summary').textContent = 'Reprends au début de la vague avec ton bouclier rechargé.';
    if (reason === 'won') {
      $('summary').textContent =
        gates.length +
        ' anneaux · 5 drones · Cyclone vaincu\n' +
        (won ? '+' + won + ' ZenCoins\n' : '') +
        'Temps de jeu · ' +
        simTime.toFixed(1) +
        ' s\n' +
        (record
          ? 'Nouveau record sur cet appareil !'
          : lastBest
            ? 'Record · ' + lastBest.toFixed(1) + ' s'
            : '');
    }
    $('resume').textContent = {
      intro: 'Choisir mon héros',
      pause: 'Reprendre',
      defeat: 'Réessayer la vague',
      won: 'Rejouer',
    }[reason];
    $('again').hidden = reason === 'intro';
    if (!pauseBox.open) pauseBox.showModal();
  }
  function resume() {
    if (!pauseBox.open) return;
    pauseBox.close();
    clearInput();
    if (nextMode === 'won') {
      start(active, relay);
      return;
    }
    if (nextMode === 'intro') {
      backToIntro();
      return;
    }
    mode = 'playing';
    if (nextMode === 'defeat') {
      phaseStart(phase, true);
      positionCamera(0, true);
    }
    clock.getDelta();
  }
  function win() {
    if (completed) return;
    completed = true;
    ending = 2.45;drive.cancel();field.hide();fx.clearBlades();
    tether = false;
    fx.rope(false, tip, wireEnd);
    fx.gate.visible = true;
    fx.gate.position.set(0, 10, -1000);
    fx.gateColor(true);
    clearInput();
    won = K.reward(relay ? 120 : 80);
    const bestKey = relay ? 'zenRelayBest' : 'zenVoltBest';
    lastBest = Number(Z.read(bestKey, 0));
    record = (!lastBest || simTime < lastBest) && K.put(bestKey, simTime);
    $('warning').hidden = true;
    $('guide').hidden = true;
    fx.aim(null);
    notify('Cyclone neutralisé !', 4);
    audio.beep(220, 1060, 0.79, 0.07, 'triangle');
  }

  function padMove(e) {
    const r = pad.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2;
    const distance = Math.hypot(x, y),
      range = r.width * 0.31,
      k = 1 / Math.max(range, distance || 1);
    analogX = x * k;
    analogY = y * k;
    if (distance < range * 0.12) analogX = analogY = 0;
    stick.style.transform = 'translate(' + analogX * range + 'px,' + analogY * range + 'px)';
  }
  pad.onpointerdown = (e) => {
    if (mode !== 'playing' || padId !== null) return;
    e.preventDefault();
    padId = e.pointerId;
    pad.setPointerCapture(padId);
    padMove(e);
  };
  pad.onpointermove = (e) => {
    if (padId === e.pointerId) padMove(e);
  };
  pad.onpointerup =
    pad.onpointercancel =
    pad.onlostpointercapture =
      (e) => {
        if (padId === e.pointerId) resetStick();
      };
  function hold(id) {
    const b = $(id);
    b.onpointerdown = (e) => {
      if (mode !== 'playing' || tap.has(id)) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      tap.set(id, e.pointerId);
      b.classList.add('pressed');
      audio.unlock();
      if (id === 'shot' && (!free||active===ROTOR) && shootTime <= 0 && !ending) fire();
      if (id === 'power' && !free && !active && !tether && !ending) catchLine();
    };
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        (e) => {
          if (tap.get(id) === e.pointerId) {
            tap.delete(id);
            b.classList.remove('pressed');
          }
        };
  }
  hold('power');
  hold('shot');
  hold('dive');
  $('storm').onclick=storm;
  $('dash').onclick=rush;
  canvas.onpointerdown = (e) => {
    if (mode !== 'playing' || drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  canvas.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return;
    spin = free ? (spin - (e.clientX - drag.x) * 0.008) % (Math.PI*2) : clamp(spin - (e.clientX - drag.x) * 0.008, -1.03, 1.03);
    pan = clamp(pan + (e.clientY - drag.y) * 0.006, -0.28, 0.65);
    drag.x = e.clientX;
    drag.y = e.clientY;
    follow = 1.15;
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        if (e.pointerId === drag?.id) drag = null;
      };
  $('switch').onclick = swap;
  $('pause').onclick = () => {
    if (!ending) panel('pause');
  };
  $('how').onclick = () => panel('intro');
  function chooseFree(value) {
    selectedFree=value;
    $('freeMode').setAttribute('aria-pressed',String(value));
    $('missionMode').setAttribute('aria-pressed',String(!value));
    $('modeDesc').textContent=value ? 'Explore la ville à ton rythme, seul ou entre amis.' : 'Protège Solis des drones de Cyclone.';
  }
  $('freeMode').onclick=()=>chooseFree(true);
  $('missionMode').onclick=()=>chooseFree(false);
  $('friends').onclick=()=>{clearInput();party.show();};
  $('relay').onclick = () => {
    if (nextMode !== 'won' || !pauseBox.open) return;
    pauseBox.close();
    start(0, true);
  };
  $('resume').onclick = resume;
  $('again').onclick = backToIntro;
  pauseBox.addEventListener('cancel', (e) => {
    e.preventDefault();
    resume();
  });
  for (const b of document.querySelectorAll('[data-start]'))
    b.onclick = () => {
      b.blur();
      start(+b.dataset.start, false, selectedFree);
    };
  addEventListener('keydown', (e) => {
    if (mode !== 'playing' || ending || $('partyDialog').open || e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    if (
      ![
        ' ',
        'e',
        'f','r','x','c',
        'z',
        'q',
        's',
        'd',
        'w',
        'a',
        'arrowleft',
        'arrowup',
        'arrowright',
        'arrowdown',
        'escape',
        'p',
      ].includes(key)
    )
      return;
    e.preventDefault();
    if (e.repeat) return;
    if (key === 'escape' || key === 'p') panel('pause');
    else if (key === 'e') swap();
    else if (key === 'r') rush();
    else if (key === 'x') storm();
    else {
      keys.add(key);
      if ((!free||active===ROTOR) && key === 'f' && shootTime <= 0) fire();
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  function onBlur() {
    clearInput();
    if (mode === 'playing' && !ending && !$('partyDialog').open) panel('pause');
  }
  addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) onBlur();
  });
  document.addEventListener('contextmenu', (e) => {
    if (mode === 'playing') e.preventDefault();
  });
  const key = (a, b, c) => (keys.has(a) || keys.has(b) || keys.has(c) ? 1 : 0);

  const target = (o) => o && o.hp > 0;
  function enemiesUpdate(dt) {
    let min = Infinity;
    closest = null;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!target(e)) continue;
      const t = simTime * (e.boss ? 0.8 : 1.55);
      e.root.position.set(
        e.x + Math.sin(t + i) * (e.boss ? 6.6 : 2.65),
        e.y + Math.cos(t * 1.14 + i) * (e.boss ? 3.5 : 1.9),
        e.z + Math.sin(t * 0.65 + i) * 1.5,
      );
      e.root.rotation.set(
        0.04 * Math.sin(t),
        clamp((p.x - e.root.position.x) * 0.026, -0.53, 0.53),
        0.14 * Math.sin(t * 1.75 + i),
      );
      e.fan.rotation.z += dt * (e.boss ? 1.06 : 3.2);
      e.ray.material.opacity = threat === e ? 1 : 0.6;
      e.ray.scale.setScalar(threat === e ? 6 + Math.sin(time * 20) * 1.2 : 3.3);
      const dist = e.root.position.distanceToSquared(p);
      if (dist < min) {
        min = dist;
        closest = e;
      }
    }
    fx.aim(closest);
  }
  function fire() {
    if(active===ROTOR){launchDiscs();return}
    if (ending || free) return;
    // Fast guided shots from the right gauntlet.
    const t = target(closest) && closest.root.position.distanceTo(p) < 65 ? closest : null;
    const palm = heroes[active].gun.getWorldPosition(V());
    if (palm.distanceTo(p) > 4) palm.copy(p).add(V(-0.38, 1.55, -0.34));
    const dir = t ? V().subVectors(t.root.position, palm) : V(0, 0.09, -1);
    fx.launch(palm, t, active, dir);
    fx.burst(palm, 3, targetColor(), 2.4);
    audio.beep(active ? 750 : 980, active ? 105 : 240, 0.124, 0.027, 'triangle');
    shootTime = active ? 0.29 : 0.255;
    armTime = 0.22;
    if (!t && phase > 0 && simTime > toastUntil)
      notify('Rapproche-toi avec ' + (active ? 'Vol.' : 'Grappin.'), 1.6);
  }
  function enemyFire(dt) {
    if (!closest || ending) return;
    if (!target(threat)) {
      threat = null;
      alertTime = 0;
      $('warning').hidden = true;
      shotDelay -= dt;
      if (shotDelay <= 0 && closest.root.position.distanceTo(p) < 46) {
        alertTime = 1.05;
        threat = closest;
        $('warning').hidden = false;
        audio.beep(310, 570, 0.24, 0.036, 'triangle');
        shotDelay = phase === 2 ? 1.5 : 2.35;
      }
    } else {
      alertTime -= dt;
      if (alertTime <= 0) {
        const enemy = threat,
          from = enemy.root.position.clone();
        from.z += enemy.boss ? 2.7 : 1.06;
        const shot = centre.clone().sub(from);
        fx.launch(from, null, 2, shot);
        if (enemy.boss) {
          for (const s of [-1, 1]) fx.launch(from, null, 2, shot.clone().add(V(5.5 * s, 0, 0)));
        }
        threat = null;
        $('warning').hidden = true;
        audio.beep(175, 63, 0.28, 0.05, 'triangle');
      }
    }
  }
  function hurtPlayer() {
    if (hurt > 0 || ending || mode !== 'playing'||free) return;
    if(active===ROTOR&&drive.protected){fx.pulse(centre,3,1.9);fx.burst(centre,8,LIME,3);return}
    health--;
    hurt = 1.24;
    shake = 0.19;
    fx.burst(centre, 20, 0xff5257, 6);
    fx.pulse(centre, 2, 2.3);
    audio.beep(124, 32, 0.34, 0.078, 'sawtooth');
    hud();
    if (!health) panel('defeat');
  }
  function hitEnemy(e, where, damage=1) {
    if (!target(e) || ending || mode !== 'playing') return;
    if(e.cell){collect(e);return}
    if(active===ROTOR)drive.charge(8);
    e.hp=Math.max(0,e.hp-damage);
    e.core.scale.setScalar(1.13);
    fx.burst(where, 8, 0xffae50, 6);
    if (e.hp === 0) {
      const pos = e.root.position;
      e.root.visible = false;
      shake = e.boss ? 0.23 : 0.08;
      fx.pulse(pos, 1, e.boss ? 11 : 4.7);
      fx.burst(pos, e.boss ? 138 : 46, 0xff684e, e.boss ? 19 : 10);
      audio.beep(152, 29, e.boss ? 0.63 : 0.26, 0.085, 'triangle');
      if (threat === e) {
        threat = null;
        $('warning').hidden = true;
      }
      if (e.boss) win();
      else {
        downed++;
        if (downed === 5) phaseStart(2);
        else if (downed === 1) notify('Continue à avancer et maintiens '+(active===ROTOR?'Lames.':'Tir.'), 2.6);
      }
    }
    hud();
  }
  // The winch feeds out cable as the hero moves, then winds it back in to lift them over the roofs.
  function catchLine() {
    cableSide = p.x > 3 ? 1 : p.x < -3 ? -1 : -cableSide;
    wireEnd.set(cableSide * 17.4, Math.max(dest.y + 16, p.y + 15), p.z - 17);
    tether = true;
    hasLaunched = true;
    if (v.y < -3) v.y = -3;
    if (p.y <= ground() + 0.3) v.y = 11;
    audio.beep(230, 840, 0.18, 0.04, 'triangle');
  }
  function getDest() {
    if (phase === 0) dest.copy(gates[passed]);
    else if (closest) dest.copy(closest.root.position);
    else dest.set(0, 8, drones[phase === 1 ? 0 : 5][2]);
  }
  function physics(dt, forward, side, powered) {
    const aimZ = phase === 0 ? dest.z : dest.z + (phase === 1 ? 14 : 22);
    const auto = powered && Math.hypot(side, forward) < 0.09;
    const dz = p.z - aimZ,
      steer = powered ? 20 : 13.6;
    const cruise = drive.rush>0?62:active===ROTOR?32:active?30:24;
    let xSpeed = side * steer;
    if (powered && Math.abs(side) < 0.07) xSpeed = clamp((dest.x - p.x) * 2.65, -14.5, 14.5);
    let zSpeed = powered ? -Math.min(cruise, Math.max(0, dz * (phase === 0 ? 4 : 1.65))) : 0;
    if (!auto && Math.abs(forward) > 0.07) zSpeed = -forward * (powered ? cruise : 13.8);
    if(active===ROTOR&&drive.rush>0){
      const manual=Math.hypot(side,forward)>.1;
      xSpeed=manual?side*39:clamp((dest.x-p.x)*4,-16,16);
      zSpeed=manual?-forward*cruise:-Math.min(cruise,Math.max(0,dz*5));
    }
    const floor = ground(),
      floating = p.y > floor + 0.09;
    if (!powered && floating && !active && Math.abs(forward) < 0.07) zSpeed = v.z * 0.75;
    if (!active && powered && (!tether || p.z < wireEnd.z - 15)) catchLine();
    if (!powered && tether) {
      v.y = Math.max(v.y, 5.9);
      v.z = Math.min(v.z, -9.6);
      tether = false;
    }
    if (active && powered && !lastPower) {
      audio.beep(115, 345, 0.29, 0.05, 'triangle');
      hasLaunched = true;
    }
    v.x = chase(v.x, xSpeed, dt, 7.8);
    v.z = chase(v.z, zSpeed, dt, powered ? 6.5 : active ? 4.7 : floating ? 2.1 : 9);
    const targetY = dest.y - 1;
    if (active && hasLaunched && powered) {
      const planned = targetY;
      const rise = clamp((planned - p.y) * 3.2, -17, 17);
      v.y = chase(v.y, rise, dt, 6.6);
    } else if (tether) {
      const span = p.z - wireEnd.z;
      const lift = targetY + (clamp(span * span * 0.022, 0, 5.4) - 2.65) * clamp((dz - 3) / 16, 0, 1);
      const dx = p.x - wireEnd.x,
        dy = p.y - wireEnd.y;
      const dist = Math.hypot(span, dx, dy);
      const length = Math.hypot(span, dx, lift - wireEnd.y);
      const tension = clamp((dist - length) * 52, 0, 175);
      const ay = tension * Math.max(0.55, -dy / Math.max(1, dist)) - 20 - v.y * 6.2;
      v.y = clamp(v.y + ay * dt, -17, 21);
    } else v.y = fallingVelocity(v.y,dt);
    lastPower = powered;
    p.addScaledVector(v, dt);
    p.x = clamp(p.x, -12.1, 12.1);
    p.z = clamp(
      p.z,
      aimZ,
      phase === 0
        ? passed
          ? gates[passed - 1].z + 12
          : 10
        : phase === 1
          ? gates.at(-1).z + 30
          : drones.at(-2)[2] + 26,
    );
    if (p.z <= aimZ + 0.001 && v.z < 0) v.z = 0;
    // Keep room for the chase camera when the player drops from the launch pad.
    if (p.z < -6.7 && p.y < 0 && p.z > -13) {
      p.z = Math.min(p.z, -6.71 + Math.max(-6.29, p.y * 2.35));
      v.z = Math.min(v.z, 0);
    }
    if (p.z >= -6.7 && p.y < -0.01) p.z = -6.71;
    if (p.y <= ground()) {
      p.y = ground();
      v.y = 0;
    }
    if(p.y>=24){p.y=24;v.y=Math.min(0,v.y);}
    centre.copy(p);
    centre.y += 1;
    if (phase === 0 && relay && active !== passed % 2) {
      if (simTime > toastUntil) notify('Touche Changer pour passer à ' + names[passed % 2] + '.', 60);
      return;
    }
    if (phase === 0 && centre.distanceTo(dest) < 5.05) {
      const pos = gates[passed++];
      if(active===ROTOR)drive.charge(15);
      fx.burst(pos, 44, relay ? targetColor() : 0x4effd4, 9);
      fx.pulse(pos, relay ? active : 0, 7.8);
      audio.beep(410 + passed * 80, 960 + passed * 98, 0.37, 0.09);
      if (passed === gates.length) phaseStart(1);
      else {
        nextRing();
        hud();
        if (!relay && passed === 1) notify('Essaie aussi ' + names[nextId()] + ' avec Changer !', 2.45);
        if (!relay && passed === 4) notify('Cap sur les tours du parc !', 2);
        if (!relay && passed === gates.length - 2) notify('Plus que deux anneaux !', 1.72);
      }
    }
  }
  function roamPhysics(dt, forward, side, powered, descending) {
    if(drive.rush>0&&Math.hypot(side,forward)<.1)forward=1;
    const speed = drive.rush>0?58:powered ? (active ? 32 : 27) : 14;
    const cs = Math.cos(spin), sn = Math.sin(spin);
    v.x = chase(v.x,(side*cs-forward*sn)*speed,dt,7);
    v.z = chase(v.z,(-side*sn-forward*cs)*speed,dt,7);
    const lift=powered&&!descending;
    const floor=ground();
    const vertical=verticalStep(p.y,v.y,dt,floor,112,{lift,descending,launch:lift&&!lastPower});
    p.y=vertical.y;v.y=vertical.vy;
    if(vertical.impact>5.5){
      // A landing is cosmetic in free exploration, not damage.
      fx.burst(V(p.x,floor+.12,p.z),Math.min(18,Math.ceil(vertical.impact*.55)),0xd7e3db,2.1);
      shake=Math.max(shake,Math.min(.045,vertical.impact*.0017));
    }
    const nextX=clamp(p.x+v.x*dt,-112,112);
    const nextZ=clamp(p.z+v.z*dt,-1070,24);
    if(city.freeFloor(nextX,p.z)<=p.y+.15) p.x=nextX; else v.x=0;
    if(city.freeFloor(p.x,nextZ)<=p.y+.15) p.z=nextZ; else v.z=0;
    p.y = Math.max(p.y,ground());
    tether=lift && !active;
    if(tether) wireEnd.set(p.x+8*cs,Math.min(126,p.y+15),p.z-12*cs);
    centre.copy(p);centre.y+=1;
    lastPower=lift;
  }
  function positionCamera(dt, snap = false) {
    const ratio = camera.aspect;
    const d = ratio < 0.58 ? 5.95 : ratio > 1.5 ? 5.32 : 5.7;
    const yaw = spin - Math.min(0.12, Math.max(-0.12, v.x * 0.007));
    const pitch = 0.113 + pan;
    const dist = d + boost * 0.75;
    viewPos.set(
      free ? p.x + Math.sin(yaw) * dist : clamp(p.x + Math.sin(yaw) * dist, -15.8, 15.8),
      Math.max(ground() + 0.65, p.y + 1.98 + Math.sin(pitch) * dist),
      p.z + Math.cos(yaw) * dist,
    );
    if (snap) camera.position.copy(viewPos);
    else camera.position.lerp(viewPos, 1 - Math.exp(-dt * 14));
    if (!free && p.z <= -6.7 && p.y < 0) {
      if (camera.position.z > -6.85 && p.y > -2.6) camera.position.y = Math.max(camera.position.y, 0.8);
      else camera.position.z = Math.min(camera.position.z, -6.85);
    }
    const j = shake;
    camera.position.x += j * Math.sin(time * 87);
    camera.position.y += j * Math.sin(time * 53);
    look.set(p.x - Math.sin(yaw) * 7, p.y + 2.21 - Math.sin(pitch) * 2, p.z - Math.cos(yaw) * 7);
    camera.lookAt(look);
    camera.rotateZ(-v.x * 0.0034);
    camera.updateMatrixWorld();
  }
  function guide() {
    if (ending) return;
    const d = $('guide');
    projected.copy(dest);
    projected.y += phase === 0 ? 6.75 : phase === 1 ? 3.4 : 8.45;
    projected.project(camera);
    const behind = projected.z > 1;
    const h = innerHeight,
      w = innerWidth;
    let x = (1 + projected.x) * w * 0.5,
      y = (1 - projected.y) * h * 0.5;
    if (behind) {
      x = w / 2;
      y = 0;
    }
    const minY = $('message').textContent ? (h < 500 ? 103 : 147) : 97;
    const out = x < 30 || x > w - 30 || y < minY - 6 || y > h - 110;
    const sx = clamp(x, 34, w - 34),
      sy = clamp(y, minY, h - 121);
    const metres = Math.round(centre.distanceTo(dest));
    d.hidden = phase === 0 && metres < 10;
    d.style.left = sx + 'px';
    d.style.top = sy + 'px';
    const arrow = $('arrow');
    arrow.hidden = !out;
    arrow.style.transform = 'rotate(' + Math.atan2(x - w / 2, h / 2 - y) + 'rad)';
    $('distance').textContent = metres + ' m';
  }
  function flyFrame(dt) {
    if (ending) {
      ending -= dt;
      const t = clamp(dt / Math.max(0.0001, ending + dt - 0.38), 0, 1);
      p.lerp(centre.set(0, 9, -1000), t);
      const h = heroes[active];
      h.root.position.copy(p);
      h.root.rotation.y = Math.PI;
      h.pose(time, { air: 1, flight: 0.92 });
      if (ending < 0.43 && fx.gate.visible) {
        fx.gate.visible = false;
        fx.burst(p, 65, 0xffbb33, 11);
        notify('Arrivée · 1 000 m !', 3);
      }
      fx.update(dt, time, p, 24);
      shake = Math.max(0, shake - dt * 0.42);
      positionCamera(dt);
      if (ending <= 0) panel('won');
      return;
    }
    simTime += dt;
    shootTime -= dt;
    hurt = Math.max(0, hurt - dt);
    shake = Math.max(0, shake - dt * 0.65);
    armTime = Math.max(0, armTime - dt);
    $('impact').style.opacity = clamp((hurt - 0.75) * 1.76, 0, 1);
    if (simTime > toastUntil) $('message').textContent = '';
    if (!free && !drag) {
      follow -= dt;
      if (follow <= 0) {
        spin = chase(spin, 0, dt, 4);
        pan = chase(pan, 0, dt, 4);
      }
    }
    const gp=window.ZenGamepad.read(true);
    if(gp.pressed[3])swap();
    if(gp.pressed[1])rush();
    if(gp.pressed[2])storm();
    if(gp.rx||gp.ry){spin=free?(spin-gp.rx*dt*2.35)%(Math.PI*2):clamp(spin-gp.rx*dt*2.35,-1.03,1.03);pan=clamp(pan+gp.ry*dt*1.2,-.28,.65);follow=1.5;}
    const powered = tap.has('power') || keys.has(' ') || gp.buttons[0],
      firing = tap.has('shot') || keys.has('f') || gp.buttons[7];
    const saw=active===ROTOR;
    const plunge=saw?(tap.has('dive')||keys.has('c')||gp.buttons[6]):firing;
    drive.tick(dt,powered,saw);
    $('dive').classList.toggle('pressed',saw&&free&&plunge);
    $('power').classList.toggle('pressed', powered);
    $('shot').classList.toggle('pressed', firing);
    const sx = analogX + gp.x + key('d', 'arrowright') - key('a', 'q', 'arrowleft');
    const sy = -analogY - gp.y + key('w', 'z', 'arrowup') - key('s', 'arrowdown');
    const mag = Math.max(1, Math.hypot(sx, sy));
    if(!free){enemiesUpdate(dt);getDest();}
    const loops = Math.max(1, Math.ceil(dt * 100));
    for (let i = 0; i < loops; i++) {
      if(free) roamPhysics(dt/loops,sy/mag,sx/mag,powered,plunge);
      else {getDest(); physics(dt / loops, sy / mag, sx / mag, powered);}
    }
    if(saw)rotorActions(dt);
    if(ending)return;
    if(firing&&shootTime<=0&&(!free||saw))fire();
    if (!free) {
    getDest();
    enemyFire(dt);
    for (const enemy of enemies)
      if (enemy.hp > 0) enemy.core.scale.setScalar(chase(enemy.core.scale.x, 1, dt, 14));
    } else hud();
    fx.bullets(dt, centre, hurtPlayer, hitEnemy);
    if (mode !== 'playing') return;
    const h = heroes[active],
      speed = Math.hypot(v.x, v.z);
    const moving = Math.min(1, speed / 9),
      inAir = p.y > ground() + 0.18;
    boost = chase(boost, powered ? Math.min(1, speed / 16) : 0, dt, 6);
    air = chase(air, inAir ? 1 : 0, dt, 8);
    const angle = free ? (speed>.1 ? Math.atan2(v.x,v.z) : h.root.rotation.y) : Math.atan2(
      firing && closest ? closest.root.position.x - p.x : v.x,
      firing && closest ? closest.root.position.z - p.z : Math.min(-3, v.z),
    );
    h.root.rotation.y +=
      Math.atan2(Math.sin(angle - h.root.rotation.y), Math.cos(angle - h.root.rotation.y)) *
      (1 - Math.exp(-dt * 12));
    h.root.position.copy(p);
    h.root.position.y += 0.038 + air * Math.sin(time * 4) * 0.055;
    h.pose(time, {
      air,
      run: (1 - air) * moving,
      walk: Z.getWalk(),
      swing: tether ? 1 : 0,
      tilt: clamp((p.z - wireEnd.z) / 15, -1, 1),
      flight: boost,
      shot: clamp(armTime * 10, 0, 1),
      bank: clamp(v.x / 15,-1.3,1.3),
      deploy:drive.deploy,storm:drive.storm,roll:drive.roll,
    });
    if(free&&!saw){
      h.root.visible=false;athlete.root.visible=true;athlete.root.position.copy(h.root.position);athlete.root.rotation.copy(h.root.rotation);
      athlete.pose(dt,moving,air>.25,air>.25?'jump':speed<.1?'idle':speed>6?'run':'walk');
    }
    h.root.updateMatrixWorld();
    shadows.forEach((m, i) => {
      m.visible = active === i;
      m.position.set(p.x, ground() + 0.033, p.z);
      m.material.opacity = 0.47 / (1 + (p.y - ground()) * 0.11);
      m.scale.set(1 + 0.03 * air, 0.75 + 0.16 * air, 1);
    });
    fx.rope(tether, h.grip.getWorldPosition(tip), wireEnd);
    fx.update(dt, time, p, speed);
    positionCamera(dt);
    if(!free) guide();
  }

  const clock = new T.Clock();
  function frame() {
    const dt = Math.min(0.06, clock.getDelta());
    time += dt;
    if (mode === 'intro' || (mode === 'menu' && nextMode === 'intro')) showcase();
    if (mode === 'playing' && !$('partyDialog').open) flyFrame(dt);else window.ZenGamepad.read(false);
    if(free) party.tick(dt,time);
    city(time);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();
  $('loader').hidden = true;
  $('intro').hidden = false;
  introLayout=null;showcase();
}
