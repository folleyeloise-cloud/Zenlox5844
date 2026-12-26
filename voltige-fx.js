import { discGeometry, LIME, VIOLET } from './voltige-rotor.js?v=1';
export function effects(T, scene) {
  const ui = new T.Group();
  scene.add(ui);
  const spriteImage = document.createElement('canvas');
  spriteImage.width = spriteImage.height = 96;
  const g = spriteImage.getContext('2d'),
    grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [at, a] of [
    [0, 1],
    [0.12, 0.8],
    [0.27, 0.39],
    [0.57, 0.14],
    [1, 0],
  ])
    grad.addColorStop(at, 'rgba(255,255,255,' + a + ')');
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 96);
  const haloTex = new T.CanvasTexture(spriteImage);
  const basic = (color) => new T.MeshBasicMaterial({ color, toneMapped: false });
  const ball = new T.SphereGeometry(1, 10, 8);
  const tube = new T.CylinderGeometry(1, 1, 1, 7);
  const cube = new T.BoxGeometry(1, 1, 1);
  function mesh(parent, geo, mat) {
    const m = new T.Mesh(geo, mat);
    parent.add(m);
    return m;
  }
  function glow(parent, col, size, alpha) {
    const glow = new T.Sprite(
      new T.SpriteMaterial({
        map: haloTex,
        color: col,
        opacity: alpha,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    glow.scale.setScalar(size);
    parent.add(glow);
    return glow;
  }
  const up = new T.Vector3(0, 1, 0),
    temp = new T.Vector3();
  function segment(obj, a, b, width) {
    temp.subVectors(b, a);
    obj.scale.set(width, temp.length(), width);
    obj.position.copy(a).lerp(b, 0.5);
    obj.quaternion.setFromUnitVectors(up, temp.normalize());
  }
  // Gate, with four bands that visibly wind in the direction of travel.
  const gate = new T.Group();
  ui.add(gate);
  const gateLight = basic(0x56ffdc);
  const torus = mesh(gate, new T.TorusGeometry(5.2, 0.15, 8, 66), gateLight);
  mesh(gate, new T.TorusGeometry(5.48, 0.055, 6, 66), basic(0xc8fff4));
  for (let i = 0; i < 4; i++) {
    const m = mesh(gate, new T.TorusGeometry(5.69, 0.13, 6, 18, 1.15), basic(i % 2 ? 0x21395e : 0xffdd8f));
    m.rotation.z = (i * Math.PI) / 2;
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const light = glow(gate, 0x24ffde, 2.85, 0.86);
    light.position.set(5.2 * Math.sin(a), 5.2 * Math.cos(a), 0.02);
  }
  const gateInside = mesh(
    gate,
    new T.CircleGeometry(5.1, 56),
    new T.MeshBasicMaterial({
      color: 0x28fdd1,
      opacity: 0.1,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  function gateColor(orange) {
    const color = orange ? 0xffa029 : 0x56ffdc;
    gateLight.color.setHex(color);
    gateInside.material.color.setHex(color);
    for (const light of gate.children) if (light.isSprite) light.material.color.setHex(color);
  }
  // Two overlapping strands give the magnetic line a bright core.
  const wire = new T.Group();
  ui.add(wire);
  const cord = mesh(wire, tube, basic(0x77ffe9));
  const outer = mesh(
    wire,
    tube,
    new T.MeshBasicMaterial({ color: 0x00fff7, opacity: 0.32, transparent: true, depthWrite: false }),
  );
  const tip = mesh(wire, new T.OctahedronGeometry(0.67), basic(0x9ffff6));
  glow(tip, 0x31ffda, 4, 1);
  function rope(on, start, end) {
    wire.visible = on;
    if (!on) return;
    segment(cord, start, end, 0.029);
    segment(outer, start, end, 0.069);
    tip.position.copy(end);
  }
  const lock = new T.Group();
  ui.add(lock);
  for (let i = 0; i < 4; i++) {
    const arc = mesh(lock, new T.TorusGeometry(1, 0.047, 5, 8, 0.75), basic(0xffed9f));
    arc.rotation.z = (i * Math.PI) / 2 + 0.38;
  }
  function aim(target) {
    lock.visible = !!target;
    if (!target) return;
    lock.position.copy(target.root.position);
    lock.position.z += target.boss ? 2.45 : 0.87;
    lock.scale.setScalar(target.boss ? 6.6 : 2.55);
  }
  // Pool all projectiles and sparks so long runs do not allocate scene objects per shot.
  const shotMats = [basic(0xaffff6), basic(0xfffac3), basic(0xff3d6c),basic(LIME)];
  const shots = Array.from({ length: 32 }, () => {
    const root = new T.Group();
    ui.add(root);
    root.visible = false;
    const orb = mesh(root, ball, shotMats[0]),
      tail = mesh(root, tube, shotMats[0]),
      light = glow(root, 0x33ffea, 2.8, 0.93);
    const core = mesh(root, ball, basic(0xffe6a3));
    return {
      root,
      orb,
      tail,
      light,
      core,
      v: new T.Vector3(),
      a: new T.Vector3(),
      b: new T.Vector3(),
      seg: new T.Line3(),
      nearest: new T.Vector3(),
    };
  });
  function launch(from, target, kind, vector, side=1) {
    const f = shots.find((f) => !f.root.visible);
    if (!f) return;
    const enemy = kind === 2;
    f.root.position.copy(from);
    f.root.visible = true;
    f.target = target;
    f.enemy = enemy;
    f.side=side;
    f.disc=kind===3;
    if(f.disc&&!f.wheel){
      f.wheel=mesh(f.root,discGeometry(T),shotMats[3]);
      f.wheel.scale.setScalar(.51);
    }
    if(f.wheel)f.wheel.visible=f.disc;
    f.orb.visible=!f.disc;
    if(f.disc)f.wheel.rotation.set(-.83,side*.37,0);
    f.life = enemy ? 5 : f.disc ? 2 : 1.55;
    f.orb.material = f.tail.material = shotMats[kind];
    f.orb.scale.setScalar(enemy ? 0.49 : 0.135);
    f.core.visible = enemy;
    f.core.scale.setScalar(0.32);
    f.core.position.z = 0.29;
    f.light.material.color.setHex([0x33ffd9, 0xff9838, 0xff1f5a,VIOLET][kind]);
    f.light.scale.setScalar(enemy ? 3.7 : 2.1);
    f.v
      .copy(vector)
      .normalize()
      .multiplyScalar(enemy ? 14 : 84);
    const len = enemy ? 1.44 : f.disc ? .78 : 1.5;
    segment(
      f.tail,
      temp.set(0, 0, 0).clone(),
      f.v.clone().normalize().multiplyScalar(-len),
      enemy ? 0.17 : 0.064,
    );
  }
  function bullets(dt, centre, damage, hit) {
    for (const f of shots) {
      if (!f.root.visible) continue;
      const t = f.target;
      f.life -= dt;
      if (f.life <= 0 || (t && t.hp <= 0)) {
        f.root.visible = false;
        continue;
      }
      const p = f.root.position;
      if (t) f.v.subVectors(t.root.position, p).normalize().multiplyScalar(f.disc ? 60 : 84);
      if(f.disc){
        f.wheel.rotation.z+=f.side*dt*14;
        if(t) {
          const s=.24*f.side*Math.min(1,Math.max(0,(t.root.position.distanceTo(p)-3)/9));
          const x=f.v.x,z=f.v.z;
          f.v.x=x-z*s;
          f.v.z=z+x*s;
        }
        // Keep the luminous trail behind each spinning disc even when it turns.
        f.tail.position.copy(f.v).normalize().multiplyScalar(-.38);
        f.tail.quaternion.setFromUnitVectors(up,temp.copy(f.v).normalize());
      }
      f.a.copy(p);
      p.addScaledVector(f.v, dt);
      if (!t && !f.enemy) continue;
      f.b.copy(p);
      f.seg.set(f.a, f.b);
      const target = f.enemy ? centre : t.root.position;
      f.seg.closestPointToPoint(target, true, f.nearest);
      if (f.nearest.distanceTo(target) < (f.enemy ? 1.25 : t.boss ? 3.4 : 1.44)) {
        f.root.visible = false;
        if (f.enemy) damage();
        else hit(t, p);
      }
    }
  }
  const sparkMat = basic(0xffffff),
    sparks = new T.InstancedMesh(cube, sparkMat, 150);
  sparks.frustumCulled = false;
  ui.add(sparks);
  sparks.count = 0;
  const bits = Array.from({ length: 150 }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    life: 0,
    c: new T.Color(),
  }));
  const obj = new T.Object3D();
  let cursor = 0;
  function burst(p, count, col, energy = 8) {
    for (let i = 0; i < count; i++) {
      const point = bits[cursor++ % bits.length],
        r = Math.random;
      point.c.setHex(i % 4 === 0 ? 0xfff8d4 : col);
      point.p.copy(p);
      point.v
        .set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1)
        .normalize()
        .multiplyScalar((0.2 + 0.8 * r()) * energy);
      point.life = 0.4 + r() * 0.56;
      point.size = energy * (0.008 + 0.017 * r());
    }
  }
  const mats = [0x3cfee2, 0xffb83f, 0xff3963,LIME].map(
    (c) =>
      new T.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.83,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
  );
  const ripples = Array.from({ length: 5 }, () => {
    const m = mesh(ui, new T.TorusGeometry(1, 0.047, 6, 44), mats[0]);
    m.visible = false;
    return m;
  });
  function pulse(p, color, max) {
    const m = ripples.find((m) => !m.visible);
    if (!m) return;
    m.visible = true;
    m.position.copy(p);
    m.material = mats[color];
    m.scale.setScalar(0.08);
    m.userData.max = max;
  }
  const whiteLine = basic(0x94f8ff);
  const speedStreaks = new T.InstancedMesh(cube, whiteLine, 28);
  speedStreaks.frustumCulled = false;
  ui.add(speedStreaks);
  function update(dt, time, p, speed) {
    gate.rotation.z = time * 0.55;
    torus.scale.setScalar(1 + Math.sin(time * 4) * 0.009);
    gateInside.material.opacity = 0.085 + 0.05 * Math.sin(time * 3);
    lock.rotation.z = time * 1.35;
    for (const m of ripples)
      if (m.visible) {
        m.scale.setScalar(m.scale.x + dt * m.userData.max * 2.7);
        if (m.scale.x >= m.userData.max) m.visible = false;
      }
    let count = 0;
    for (const point of bits)
      if (point.life > 0) {
        point.life -= dt;
        point.p.addScaledVector(point.v, dt);
        point.v.y -= 12 * dt;
        obj.position.copy(point.p);
        obj.rotation.set(point.life * 6, point.life * 2, count);
        const size = point.size * Math.min(1, Math.max(0, point.life * 3));
        obj.scale.set(size * 0.51, size * 1.5, size * 0.52);
        obj.updateMatrix();
        sparks.setMatrixAt(count, obj.matrix);
        sparks.setColorAt(count, point.c);
        count++;
      }
    sparks.count = count;
    sparks.instanceMatrix.needsUpdate = true;
    if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
    speedStreaks.visible = speed > 17;
    if (speedStreaks.visible) {
      obj.rotation.set(0, 0, 0);
      for (let i = 0; i < 28; i++) {
        const a = i * 5.61 + time * 0.12;
        obj.position.set(
          p.x + Math.cos(a) * (2.1 + (i % 4)),
          p.y + 2 + Math.sin(a) * (2.1 + (i % 4)),
          p.z + ((time * 50 + 29 * i) % 25) - 22,
        );
        obj.scale.set(0.008, 0.008, Math.min(1.7, (speed - 17) * 0.09));
        obj.updateMatrix();
        speedStreaks.setMatrixAt(i, obj.matrix);
      }
      speedStreaks.instanceMatrix.needsUpdate = true;
    }
  }
  function clearBlades() { for(const f of shots)if(f.disc)f.root.visible=false; }
  function clear() {
    for (const m of shots) m.root.visible = false;
    for (const b of bits) b.life = 0;
    for (const m of ripples) m.visible = false;
    wire.visible = gate.visible = lock.visible = speedStreaks.visible = false;
    sparks.count = 0;
  }
  clear();
  return { ui, gate, gateColor, rope, aim, burst, launch, bullets, update, pulse, clear, clearBlades, glow };
}

export function sounds(Z) {
  let audio,
    enabled = Z.read('zenVoltSound', true) !== false;
  const b = document.getElementById('sound');
  const sync = () => {
    b.setAttribute('aria-pressed', String(enabled));
    b.textContent = enabled ? 'Son activé' : 'Son coupé';
  };
  function unlock() {
    if (!enabled) return;
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch {}
  }
  function beep(f1, f2, dur, vol = 0.036, type = 'sine') {
    if (!audio || !enabled) return;
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      now = audio.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(f1, now);
    osc.frequency.exponentialRampToValueAtTime(f2, now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.017);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }
  b.onclick = () => {
    enabled = !enabled;
    sync();
    Z.write('zenVoltSound', enabled);
    unlock();
    beep(540, 730, 0.16);
  };
  sync();
  return { unlock, beep };
}
