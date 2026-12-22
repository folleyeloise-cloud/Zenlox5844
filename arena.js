export function arena({
  T,
  scene,
  p,
  play,
  kind,
  K,
  city,
  warp,
  setYaw,
  box,
  ball,
  ring,
  group,
  dist,
  label,
  action,
  other,
  held,
  toast,
  age,
  $,
}) {
  const royal = kind === 'battle';
  let health = 8,
    wave = 0,
    left = 0,
    cool = 0,
    hurt = 0,
    enemyCooldown = 0,
    delay = 0,
    time = 0;
  let status = 'ready',
    friend = null,
    online = false;
  const shots = [],
    foes = [];
  const zone = ring(scene, 0, 0.12, 0, 1, 0x52fff0, 0.008);
  const blaster = group(p, 0.46, 1.22, 0.39);
  box(blaster, 0, 0, 0.07, 0.29, 0.31, 1.1, 0x22334b);
  box(blaster, 0, 0.06, 0.64, 0.18, 0.11, 0.08, 0x89fcff, true);
  for (let i = 0; i < 9; i++) {
    const g = group();
    box(g, 0, 1.16, 0, 0.82, 0.95, 0.5, royal ? 0xda3c57 : 0x705179);
    box(g, 0, 1.99, 0, 0.76, 0.76, 0.75, royal ? 0x293d66 : 0x76a85f);
    box(g, 0, 2, 0.388, 0.57, 0.155, 0.05, royal ? 0xffbe55 : 0xd33961, true);
    const legs = [];
    for (let s of [-1, 1]) {
      legs.push(box(g, s * 0.23, 0.45, 0, 0.31, 0.92, 0.4, 0x263344));
      box(g, s * 0.54, 1.32, 0.42, 0.26, 0.31, 1.1, royal ? 0x476988 : 0x73a761);
    }
    box(g, 0.4, 1.31, 1.04, 0.36, 0.33, 0.79, 0x243041);
    box(g, 0.4, 1.31, 1.43, 0.2, 0.17, 0.1, 0xff9456, true);
    const bar = box(g, 0, 2.77, 0, 1.5, 0.1, 0.1, 0xff6056, true);
    g.visible = false;
    foes.push({ g, legs, bar, life: 0, max: 0, fire: 0 });
  }
  function clear() {
    for (const f of foes) f.g.visible = false;
    for (const s of shots) scene.remove(s.g);
    shots.length = 0;
    zone.visible = false;
  }
  function spawn() {
    clear();
    wave++;
    left = royal ? 8 : wave + 2;
    status = 'fight';
    time = 0;
    hurt = 1.2;
    health = 8;
    cool = 0;
    for (let i = 0; i < left; i++) {
      const f = foes[i],
        d = 12 + (i % 3) * 6;
      f.life = f.max = royal ? 3 : 2 + Math.floor(wave / 2);
      f.g.visible = true;
      f.bar.scale.x = 1.5;
      const turn = (i % 2 ? 1 : -1) * d;
      f.g.position.set(
        i % 4 < 2 ? turn : ((i % 4) - 2.5) * 5,
        0.04,
        i % 4 >= 2 ? turn : ((i % 4) - 0.5) * 5,
      );
      f.fire = 1.9 + i * 0.65;
      f.exposure = 0;
    }
    zone.visible = royal;
  }
  function begin() {
    if (online) return $('partyButton').click();
    warp(0, 0);
    wave = 0;
    spawn();
  }
  function end(won) {
    if (status === 'over') return;
    if (online && !won) play.beat(1);
    status = 'over';
    clear();
    const gain = won ? K.reward(royal ? 50 : 75) : 0;
    toast(won ? 'Victoire ! +' + gain + ' ZenCoins' : 'Bouclier épuisé');
    label(
      won ? 'Victoire !' : 'Fin de la partie',
      online ? 'Ouvre Chat pour quitter le duel.' : 'Touche Rejouer pour recommencer.',
    );
  }
  function damage() {
    if (hurt > 0 || status !== 'fight') return;
    health--;
    hurt = 0.87;
    if (health <= 0) end(false);
  }
  const bulletGeometry = new T.SphereGeometry(0.21, 8, 6);
  const red = new T.MeshBasicMaterial({ color: 0xff4849 }),
    blue = new T.MeshBasicMaterial({ color: 0x4effed });
  function shoot(pos, dest, target) {
    const g = new T.Mesh(bulletGeometry, target === p ? red : blue);
    g.position.copy(pos);
    g.position.y += 1.36;
    scene.add(g);
    const v = dest
      .clone()
      .add(new T.Vector3(0, 1.2, 0))
      .sub(g.position)
      .normalize();
    shots.push({ g, v, target, life: 2.6 });
  }
  function fire() {
    if (cool > 0 || status !== 'fight') return;
    cool = 0.21;
    if (online) {
      if (friend && p.position.distanceTo(friend) < 34) {
        shoot(p.position, friend, null);
        play.strike();
      }
      return;
    }
    const target = foes.filter((f) => f.g.visible).sort((a, b) => dist(a.g) - dist(b.g))[0];
    if (target && dist(target.g) < 39) shoot(p.position, target.g.position, target);
  }
  function hitOpponent(t,byPlayer=false) {
    if (!t.g.visible) return;
    t.life=Math.max(0,t.life-(byPlayer&&!online?play.power.strength:1));
    t.bar.scale.x = (1.5 * t.life) / t.max;
    if (t.life > 0) return;
    t.g.visible = false;
    left--;
    if (left > 0) return;
    if (royal || wave === 4) end(true);
    else {
      status = 'rest';
      delay = 2.2;
      clear();
      K.reward(10);
      toast('Vague réussie · +10 ZenCoins');
    }
  }
  function advance(dt) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i],
        v = s.v,
        q = s.g.position,
        t = s.target;
      const enemy = t === p;
      s.life -= dt;
      if (t && !enemy) {
        if (!t.g.visible) s.life = 0;
        v.copy(t.g.position)
          .add(new T.Vector3(0, 1.2, 0))
          .sub(q)
          .normalize();
      }
      const step = dt * (enemy ? 10 : 43);
      const goal = enemy ? p.position : t?.g.position;
      const hit =
        goal && Math.hypot(goal.x - q.x, goal.y + 1.16 - q.y, goal.z - q.z) < (enemy ? 0.75 : step + 0.39);
      if (hit || s.life < 0) {
        scene.remove(s.g);
        shots.splice(i, 1);
        if (!hit) continue;
        if (enemy) {
          damage();
          if (status !== 'fight') return;
        } else {
          hitOpponent(t,true);
          if (status !== 'fight') return;
        }
      } else q.addScaledVector(v, step);
    }
  }
  action('Tirer', () => {
    if (status === 'ready' || status === 'over') begin();
    else fire();
  });
  other(royal ? 'Duo' : 'Règles', () =>
    royal
      ? $('partyButton').click()
      : play.open(
          '<p>Survis aux quatre vagues. Maintiens Tirer pour viser le zombie le plus proche et déplace-toi pour éviter les projectiles rouges.</p>',
          'Zombie Survival',
        ),
  );
  return {
    duel(event, value) {
      if (!royal) return;
      if (event === 'start') {
        clear();
        online = true;
        friend = null;
        warp(0, 0);
        health = 8;
        hurt = 2;
        status = 'fight';
        time = 0;
        enemyCooldown = 0;
        p.position.z = value ? 10 : -10;
        if (!value) setYaw(Math.PI);
      }
      if (event === 'end') {
        online = false;
        friend = null;
        clear();
        status = 'ready';
      }
      if (!online || status !== 'fight') return;
      if (event === 'pos') friend = new T.Vector3(...value.slice(0, 3));
      if (event === 'pulse' && friend && friend.distanceTo(p.position) < 36 && enemyCooldown <= 0) {
        enemyCooldown = 0.22;
        shoot(friend, p.position, p);
      }
      if (event === 'won') end(true);
    },
    tick(dt) {
      const idle = status === 'ready' || status === 'over';
      $('use').textContent = idle ? (status === 'over' ? (online ? 'Chat' : 'Rejouer') : 'Jouer') : 'Tirer';
      $('cityMap').hidden = !idle;
      if (status === 'ready') {
        label(
          royal ? 'Bataille · 8 adversaires' : 'Survie · 4 vagues',
          royal
            ? 'Jouer contre des bots ou Duo pour défier un ami.'
            : 'Évite les tirs rouges. Maintiens Tirer pour riposter.',
        );
        return;
      }
      if (status === 'over') return;
      if (status === 'rest') {
        delay -= dt;
        if (delay <= 0) {
          warp(0, 0);
          spawn();
        }
        return;
      }
      time += dt;
      cool -= dt;
      hurt -= dt;
      enemyCooldown -= dt;
      if (held()) fire();
      const size = Math.max(6, 42 - time * 0.77);
      if (royal) {
        zone.visible = true;
        zone.scale.setScalar(size);
        if (Math.hypot(p.position.x, p.position.z) > size) damage();
        if (status === 'over') return;
      }
      for (let i = 0; i < foes.length; i++) {
        const f = foes[i];
        if (!f.g.visible) continue;
        const pos = f.g.position;
        let target = p,
          d = dist(f.g);
        // Rivals can choose one another. Everyone takes damage outside the ring.
        if (royal) {
          for (const other of foes) {
            if (other === f || !other.g.visible) continue;
            const distance = pos.distanceTo(other.g.position);
            if (distance < d) {
              target = other;
              d = distance;
            }
          }
        }
        const dest = target === p ? p.position : target.g.position;
        const outside = royal && Math.hypot(pos.x, pos.z) > size;
        f.exposure = outside ? f.exposure + dt : 0;
        if (f.exposure > 1) {
          f.exposure = 0;
          hitOpponent(f);
          if (status !== 'fight') return;
          if (!f.g.visible) continue;
        }
        f.g.lookAt(dest.x, pos.y, dest.z);
        const u = Math.sin(i * 2 + age() * 6) * 0.43;
        f.legs[0].rotation.x = u;
        f.legs[1].rotation.x = -u;
        const k = (dt * (royal ? 3 : 1.55 + wave * 0.35)) / Math.max(d, 0.001);
        if (outside) {
          const inward = (dt * 4) / Math.max(1, Math.hypot(pos.x, pos.z));
          city.move(pos, -pos.x * inward, -pos.z * inward);
        } else if (d > (royal ? 4 : 1.14)) city.move(pos, (dest.x - pos.x) * k, (dest.z - pos.z) * k);
        else if (!royal && p.position.y < 1.6) damage();
        if (status === 'over') return;
        f.fire -= dt;
        if (f.fire <= 0 && d < 33) {
          shoot(pos, dest, target);
          f.fire = royal ? 4.7 : 4.3 - wave * 0.35;
        }
      }
      label(
        (online ? 'Duel' : royal ? 'Bots · ' + left : 'Vague ' + wave + '/4 · ' + left) +
          ' · Vie ' +
          health +
          '/8',
        royal ? 'Reste dans le cercle. Maintiens Tirer.' : 'Maintiens Tirer et esquive les tirs rouges.',
      );
      advance(dt);
    },
  };
}
