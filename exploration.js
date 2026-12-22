import { setupMode } from './modes.js?v=26';
import { districts } from './quartiers.js?v=26';
export function explore(T, isTokyo) {
  const maps = [
    ['solis', 'Solis libre', 'solis'],
    ['skate', 'Skatepark', 'solis'],
    ['eggs3d', 'Steal an Egg 3D', 'eggs'],
    ['strength', 'Strength Simulator', 'tokyo'],
    ['survival', 'Zombie Survival', 'zombie'],
    ['battle', 'Battle Royale', 'cyber'],
    ['pet', 'Pet Simulator', 'island'],
    ['tycoon', 'Tycoon', 'tokyo'],
    ['speed', 'Speed Simulator', 'cyber'],
    ['car', 'Car Simulator', 'tokyo'],
    ['mining', 'Mining Simulator', 'quarry'],
    ['village', 'Japan Village'],
    ['zombie', 'Zombie City'],
    ['island', 'Paradise Island'],
    ['cyber', 'Cyber City'],
  ];
  const cfg = isTokyo
    ? ['tokyo', 'Tokyo City']
    : maps.find((m) => m[0] === new URLSearchParams(location.search).get('map')) || maps[0];
  if (document.getElementById('mapname')) document.getElementById('mapname').textContent = cfg[1];
  const scene = new T.Scene();

  const cam = new T.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 180),
    r = new T.WebGLRenderer({ antialias: true });
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  r.setSize(innerWidth, innerHeight);
  r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  document.body.prepend(r.domElement);
  scene.add(new T.HemisphereLight(0xffe6cc, 0x444466, 2));
  const sun = new T.DirectionalLight(0xffe4c0, 2);
  sun.position.set(30, 50, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 130 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  const city = districts(T, scene, cam, sun, cfg[2] || cfg[0]);
  document.title = cfg[1] + ' | ZENLOX';
  const profile = window.ZenProfile.get();
  const nameBadge = document.createElement('span');
  nameBadge.style.cssText = 'display:block;font-size:12px;color:#c6e7dc';
  nameBadge.textContent = profile.name;
  document.getElementById('hud').prepend(nameBadge);
  const p = new T.Group();
  scene.add(p);
  function part(g, c, x, y, z) {
    let m = new T.Mesh(g, new T.MeshStandardMaterial({ color: c }));
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    p.add(m);
  }
  if (isTokyo) {
    part(new T.CapsuleGeometry(0.29, 0.38, 5, 12), profile.shirt, 0, 1.15, 0);
    part(new T.SphereGeometry(0.27, 16, 12), profile.skin, 0, 1.9, 0);
    for (let s of [-1, 1]) {
      part(new T.CapsuleGeometry(0.12, 0.46, 4, 10), profile.pants, s * 0.18, 0.4, 0);
      part(new T.CapsuleGeometry(0.09, 0.52, 4, 10), profile.shirt, s * 0.43, 1.15, 0);
    }
  } else {
    part(new T.BoxGeometry(0.65, 0.9, 0.4), profile.shirt, 0, 1.15, 0);
    part(new T.SphereGeometry(0.27, 16, 12), profile.skin, 0, 1.9, 0);
    for (let s of [-1, 1]) {
      part(new T.BoxGeometry(0.24, 0.7, 0.25), profile.pants, s * 0.18, 0.4, 0);
      part(new T.BoxGeometry(0.18, 0.7, 0.2), profile.shirt, s * 0.43, 1.15, 0);
    }
  }
  const limbs = p.children.slice(2);
  // Keep the feet and the hands attached to each limb throughout the walk cycle.
  for (const side of [0, 2]) {
    const shoe = new T.Mesh(
      new T.BoxGeometry(0.265, 0.135, 0.37),
      new T.MeshStandardMaterial({ color: 0x182338 }),
    );
    shoe.position.set(0, -0.305, 0.038);
    const sole = new T.Mesh(
      new T.BoxGeometry(0.266, 0.042, 0.371),
      new T.MeshStandardMaterial({ color: 0xc9d8e6 }),
    );
    sole.position.y = -0.056;
    shoe.add(sole);
    limbs[side].add(shoe);
    const hand = new T.Mesh(
      new T.SphereGeometry(0.1, 10, 7),
      new T.MeshStandardMaterial({ color: profile.skin }),
    );
    hand.position.y = -0.355;
    limbs[side + 1].add(hand);
  }
  // Trim on the jacket and a contrasting hood.
  part(new T.BoxGeometry(0.61, 0.15, 0.225), profile.shirt, 0, 1.505, -0.187);
  part(new T.BoxGeometry(0.05, 0.71, 0.04), 0xe3f6f7, 0, 1.13, isTokyo ? 0.29 : 0.213);
  part(new T.BoxGeometry(0.39, 0.17, 0.08), 0x1d3654, 0, 0.91, isTokyo ? 0.239 : 0.187);
  part(new T.SphereGeometry(0.278, 16, 8, 0, 2 * Math.PI, 0, 1.19), 0x352532, 0, 1.925, 0);
  let stride = 0;
  const board = new T.Group();
  p.add(board);
  function boardPart(g, c, x, y, z) {
    let m = new T.Mesh(g, new T.MeshStandardMaterial({ color: c }));
    m.position.set(x, y, z);
    board.add(m);
    return m;
  }
  boardPart(new T.BoxGeometry(0.52, 0.07, 1.3), profile.board, 0, 0.18, 0);
  for (let x of [-0.25, 0.25])
    for (let z of [-0.45, 0.45]) {
      let w = boardPart(new T.CylinderGeometry(0.11, 0.11, 0.08, 12), 0x202020, x, 0.11, z);
      w.rotation.z = Math.PI / 2;
    }
  board.visible = false;
  let mountTime = 0,
    mountOffset = 0;
  let skating = false,
    jumpV = 0,
    vx = 0,
    vz = 0;
  document.getElementById('skateToggle').onclick = () => {
    skating = !skating;
    board.visible = skating;
    mountTime = 0;
    document.getElementById('skateToggle').textContent = skating ? 'Descendre' : '🛹 Skate';
  };
  function jump() {
    if (play.paused) return;
    if (play.toggleAir()) {
      jumpV = 0;
      return;
    }
    if (jumpV === 0) jumpV = 5 * Math.sqrt(play.power.jump);
  }
  document.getElementById('skateJump').onclick = jump;
  const eggs = city.collectibles();
  let keys = {},
    n = ZenKit.total();
  document.getElementById('score').textContent = 'Œufs · ' + n;
  let jx = 0,
    jz = 0;
  const pad = document.getElementById('pad'),
    stick = document.getElementById('stick');
  let pid = null;
  function moveStick(e) {
    let b = pad.getBoundingClientRect(),
      x = e.clientX - b.left - b.width / 2,
      z = e.clientY - b.top - b.height / 2,
      d = Math.hypot(x, z),
      k = Math.min(1, 40 / (d || 1));
    jx = (x * k) / 40;
    jz = (z * k) / 40;
    stick.style.transform = 'translate(' + jx * 40 + 'px,' + jz * 40 + 'px)';
  }
  pad.onpointerdown = (e) => {
    if (pid !== null) return;
    pid = e.pointerId;
    pad.setPointerCapture(pid);
    moveStick(e);
  };
  pad.onpointermove = (e) => {
    if (e.pointerId === pid) moveStick(e);
  };
  function resetStick() {
    pid = null;
    jx = jz = 0;
    stick.style.transform = 'none';
  }
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = resetStick;
  addEventListener('blur', resetStick);
  addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (k === ' ' && !e.repeat) {
      e.preventDefault();
      jump();
    }
  });
  addEventListener('keyup', (e) => (keys[e.key.toLowerCase()] = false));
  document.querySelectorAll('button[data-k]').forEach((b) => {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      keys[b.dataset.k] = true;
    };
    b.onpointerup = b.onpointercancel = () => (keys[b.dataset.k] = false);
  });
  addEventListener('blur', () => (keys = {}));
  addEventListener('resize', () => {
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    applyQuality();
  });
  p.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const quality = document.getElementById('quality');
  const levels = { low: 0.5, medium: 0.75, high: 1, ultra: 1.5 };
  try {
    quality.value = localStorage.getItem('zenResolution') || 'high';
  } catch {}
  if (!levels[quality.value]) quality.value = 'high';
  function applyQuality() {
    r.setPixelRatio(
      Math.min(
        3,
        devicePixelRatio * levels[quality.value],
        Math.sqrt((quality.value === 'ultra' ? 4600000 : 2500000) / (innerWidth * innerHeight)),
      ),
    );
    r.setSize(innerWidth, innerHeight);
    r.shadowMap.enabled = quality.value !== 'low';
    let shadowSize = quality.value === 'ultra' ? 2048 : quality.value === 'high' ? 1024 : 512;
    if (sun.shadow.mapSize.x !== shadowSize) {
      sun.shadow.mapSize.set(shadowSize, shadowSize);
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
    }
    try {
      localStorage.setItem('zenResolution', quality.value);
    } catch {}
  }
  quality.addEventListener('change', applyQuality);
  applyQuality();
  let yaw = 0,
    pitch = 0.35,
    drag = null;
  const canvas = r.domElement;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => {
    if (drag) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    yaw -= (e.clientX - drag.x) * 0.008;
    pitch = T.MathUtils.clamp(pitch + (e.clientY - drag.y) * 0.006, 0.08, 1.15);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  function endDrag(e) {
    if (drag && drag.id === e.pointerId) drag = null;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('lostpointercapture', endDrag);
  let mode = null;
  const play = ZenPlay(T, scene, p, {
    title: cfg[1],
    match: cfg[0] + '-km',
    battle: cfg[0] === 'battle',
    duel(event, arg) {
      mode?.duel?.(event, arg);
    },
    eggCount: eggs.length,
    clear() {
      keys = {};
      mode?.release?.();
      resetStick();
      drag = null;
    },
    count(num) {
      n = num;
      document.getElementById('score').textContent = 'Œufs · ' + n;
    },
    skate(v) {
      if (skating !== v) document.getElementById('skateToggle').click();
    },
    restart() {
      p.position.set(0, 0.04, 0);
      yaw = 0;
      pitch = 0.35;
      cam.position.set(0, 3.8, 7.5);
      vx = vz = jumpV = 0;
      eggs.forEach((e) => (e.visible = true));
      play.reset();
    },
    collected(i) {
      if (eggs[i]) eggs[i].visible = false;
    },
  });
  city.attach(
    eggs,
    p.position,
    () => yaw,
    play,
    (x, z) => {
      keys = {};
      mode?.release?.();
      resetStick();
      drag = null;
      vx = vz = jumpV = yaw = 0;
      pitch = 0.35;
      play.reset();
      mode?.travel?.();
      p.position.set(x, 0.04, z);
      p.rotation.set(0, Math.PI, 0);
      cam.position.set(x, 3.8, z + 7.5);
    },
  );
  cam.position.set(0, 3.8, 7.5);
  function warp(x, z) {
    keys = {};
    resetStick();
    drag = null;
    vx = vz = jumpV = yaw = 0;
    pitch = 0.35;
    play.reset();
    p.position.set(x, 0.04, z);
    p.rotation.set(0, Math.PI, 0);
    cam.position.set(x, 3.8, z + 7.5);
  }
  if (cfg[2])
    mode = setupMode({
      T,
      scene,
      p,
      cam,
      city,
      play,
      kind: cfg[0],
      limbs,
      profile,
      warp,
      setYaw: (v) => {
        yaw = v;
      },
      getYaw: () => yaw,
      isSkating: () => skating,
      setSkate(on) {
        if (skating !== on) document.getElementById('skateToggle').click();
      },
    });
  const history = ZenProfile.read('zenRecent', []);
  if (Array.isArray(history))
    ZenProfile.write('zenRecent', [cfg[0], ...history.filter((id) => id !== cfg[0])].slice(0, 24));
  let clock = new T.Clock();
  function frame() {
    requestAnimationFrame(frame);
    let dt = Math.min(clock.getDelta(), 0.05),
      x = T.MathUtils.clamp(
        jx + (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.q || keys.arrowleft ? 1 : 0),
        -1,
        1,
      ),
      z = T.MathUtils.clamp(
        jz + (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.z || keys.arrowup ? 1 : 0),
        -1,
        1,
      );
    if (play.paused) return;
    play.tick(dt, false, skating);
    mountTime += dt;
    let targetOffset = skating ? 0.22 : 0;
    let nextOffset = T.MathUtils.lerp(mountOffset, targetOffset, 1 - Math.exp(-dt * 9));
    let lift = nextOffset - mountOffset;
    mountOffset = nextOffset;
    for (const limb of p.children) {
      if (limb !== board) limb.position.y += lift;
    }
    if (skating) {
      board.rotation.x = Math.sin(Math.min(1, mountTime / 0.55) * Math.PI) * 0.14;
      board.scale.setScalar(0.85 + 0.15 * Math.min(1, mountTime / 0.35));
    }
    let mag = Math.max(1, Math.hypot(x, z));
    const rx = x / mag,
      rz = z / mag;
    x = (rx * Math.cos(yaw) + rz * Math.sin(yaw)) * play.power.speed;
    z = (-rx * Math.sin(yaw) + rz * Math.cos(yaw)) * play.power.speed;
    const power = mode?.motion?.(dt, x, z, jumpV);
    const blend = 1 - Math.exp(-dt * (power?.ease ?? (skating ? (x || z ? 3 : 1.2) : 15)));
    const speed = power?.speed ?? (skating ? 11 : 6);
    vx += ((power?.x ?? x) * speed - vx) * blend;
    vz += ((power?.z ?? z) * speed - vz) * blend;
    const beforeGround = city.floor(p.position);
    city.move(p.position, vx * dt, vz * dt);
    const ground = city.floor(p.position);
    if (skating) {
      for (const wheel of board.children.slice(1)) wheel.rotateY((Math.hypot(vx, vz) * dt) / 0.11);
      const grade = (ground - beforeGround) / Math.max(0.015, dt * Math.hypot(vx, vz));
      const rise =
        grade > 0.02 && p.position.y <= beforeGround + 0.12 ? Math.min(0.6, Math.atan(grade)) : 0;
      board.rotation.x -= rise;
      if (ground < beforeGround - 0.8 && !play.flying && jumpV === 0 && Math.hypot(vx, vz) > 6) {
        jumpV = Math.min(7, Math.hypot(vx, vz) * 0.44);
      }
    }
    if (power?.vy !== undefined) {
      jumpV = power.vy;
      p.position.y = Math.max(ground, p.position.y + jumpV * dt);
    } else if (play.flying) {
      p.position.y += (5.6 - p.position.y) * (1 - Math.exp(-dt * 2));
      jumpV = 0;
    } else if (jumpV !== 0 || p.position.y > ground + 0.08) {
      p.position.y = Math.max(ground, p.position.y + jumpV * dt);
      jumpV -= 12 * dt;
      if (p.position.y === ground) jumpV = 0;
    } else p.position.y = ground;
    if (Math.hypot(vx, vz) > 0.1) {
      let target = Math.atan2(vx, vz),
        delta = Math.atan2(Math.sin(target - p.rotation.y), Math.cos(target - p.rotation.y));
      p.rotation.y =
        Math.atan2(Math.sin(p.rotation.y), Math.cos(p.rotation.y)) + delta * (1 - Math.exp(-dt * 8));
      p.rotation.z = T.MathUtils.lerp(
        p.rotation.z,
        skating ? T.MathUtils.clamp(-delta * 0.35, -0.3, 0.3) : 0,
        1 - Math.exp(-dt * 7),
      );
    } else p.rotation.z *= Math.exp(-dt * 7);
    const walkingSpeed=Math.hypot(vx,vz);
    stride += dt * walkingSpeed * 1.8;
    const gait=ZenProfile.walkPose(ZenProfile.getWalk(),stride,skating||play.flying||p.position.y>ground+.15?0:Math.min(1,walkingSpeed/5));
    limbs.forEach((limb,i)=>{
      const isLeg=i%2===0,side=i<2?1:-1;
      const target=isLeg?gait.leg*side:-gait.arm*side;
      const blend=1-Math.exp(-dt*17);
      limb.rotation.x += (target-limb.rotation.x)*blend;
      limb.rotation.z += ((isLeg?gait.sway*.45:gait.sway)*side-limb.rotation.z)*blend;
    });
    for (let e of eggs) {
      if (e.visible && Math.abs(e.position.z - p.position.z) < 65) e.rotation.y += dt;
      if (e.visible && e.position.distanceTo(p.position) < (play.power.magnet ? 5 : 1)) {
        e.visible = false;
        play.collect(eggs.indexOf(e));
        ZenKit.reward(2);
        document.getElementById('score').textContent = 'Œufs · ' + ++n;
        try {
          localStorage.setItem('zenWorldEggs', String(n));
        } catch {}
      }
    }
    mode?.tick?.(dt, Math.hypot(vx, vz), ground);
    city.follow(p.position, yaw, pitch, dt);
    r.render(scene, cam);
    document.getElementById('diagnostic').style.display = 'none';
  }
  frame();
}
