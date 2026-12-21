import { actors } from './voltige-acteurs.js?v=26';
import { simulators } from './simulators.js?v=26';
import { arena } from './arena.js?v=26';

export function setupMode(context) {
  const { T, scene, p, play, kind, warp, getYaw, isSkating, setSkate, city } = context;
  const $ = (id) => document.getElementById(id);
  const K = window.ZenKit,
    Z = window.ZenProfile;
  const info = document.createElement('div');
  info.id = 'missionInfo';
  info.innerHTML = '<strong></strong><small></small>';
  const tools = document.createElement('div');
  tools.id = 'modeTools';
  tools.innerHTML = '<button id="use"></button><button id="other" hidden></button>';
  document.body.append(info, tools);
  const use = $('use'),
    aux = $('other');
  let handler = () => {},
    held = false,
    age = 0;
  function release() {
    held = false;
    use.classList.remove('held');
  }
  function activate() {
    if (!play.paused && !held && !$('zenMenu').open) {
      held = true;
      use.classList.add('held');
      handler();
    }
  }
  use.onpointerdown = (e) => {
    e.preventDefault();
    use.setPointerCapture(e.pointerId);
    activate();
  };
  use.onpointerup = use.onpointercancel = use.onlostpointercapture = release;
  use.onclick = (e) => {
    if (e.detail === 0) {
      activate();
      release();
    }
  };
  addEventListener('keydown', (e) => {
    if (!e.repeat && e.key.toLowerCase() === 'e') activate();
  });
  addEventListener('keyup', (e) => {
    if (e.key.toLowerCase() === 'e') release();
  });
  addEventListener('blur', release);
  const label = (title, line) => {
    if (info.firstChild.textContent !== title) info.firstChild.textContent = title;
    if (info.lastChild.textContent !== line) info.lastChild.textContent = line;
  };
  function action(title, cb) {
    use.textContent = title;
    handler = cb;
  }
  function other(title, cb) {
    aux.hidden = false;
    aux.textContent = title;
    aux.onclick = cb;
  }
  function menu(title, desc, options) {
    play.open('<p id="menuDescription"></p><div class="modeItems" id="modeItems"></div>', title);
    $('menuDescription').textContent = desc;
    for (const [name, fn, selected] of options) {
      const b = document.createElement('button');
      b.textContent = name;
      if (selected) b.setAttribute('aria-pressed', 'true');
      b.onclick = () => {
        $('zenMenu').close();
        fn();
      };
      $('modeItems').append(b);
    }
  }
  const group = (parent = scene, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  const mats = new Map(),
    cube = new T.BoxGeometry(),
    sphere = new T.SphereGeometry(1, 14, 9);
  function mesh(parent, g, color, x, y, z, glow = false) {
    const key = color + ':' + glow;
    if (!mats.has(key))
      mats.set(
        key,
        glow
          ? new T.MeshBasicMaterial({ color, toneMapped: false })
          : new T.MeshStandardMaterial({ color, roughness: 0.65 }),
      );
    const m = new T.Mesh(g, mats.get(key));
    m.position.set(x, y, z);
    m.castShadow = !glow;
    m.receiveShadow = !glow;
    parent.add(m);
    return m;
  }
  function box(par, x, y, z, w, h, d, c, lit = false) {
    const m = mesh(par, cube, c, x, y, z, lit);
    m.scale.set(w, h, d);
    return m;
  }
  function ball(par, x, y, z, w, h, d, c, lit = false) {
    const m = mesh(par, sphere, c, x, y, z, lit);
    m.scale.set(w, h, d);
    return m;
  }
  function ring(par, x, y, z, r, c, t = 0.095) {
    const m = mesh(par, new T.TorusGeometry(r, t, 6, 40), c, x, y, z, true);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  const dist = (o) => Math.hypot(p.position.x - o.position.x, p.position.z - o.position.z);
  const api = {
    ...context,
    $,
    K,
    Z,
    label,
    action,
    other,
    menu,
    use,
    aux,
    box,
    ball,
    ring,
    group,
    mesh,
    dist,
    toast: play.toast,
    held: () => held,
    age: () => age,
  };
  let mode;
  if (kind === 'solis' || kind === 'skate') mode = freeCity(api);
  else if (kind === 'eggs3d') mode = heist(api);
  else if (kind === 'battle' || kind === 'survival') mode = arena(api);
  else mode = simulators(api);
  return {
    ...mode,
    release,
    tick(dt, speed, ground) {
      age += dt;
      mode.tick?.(dt, speed, ground);
    },
  };
}

function freeCity({
  T,
  p,
  scene,
  play,
  kind,
  warp,
  getYaw,
  isSkating,
  setSkate,
  city,
  action,
  other,
  label,
  ball,
  mesh,
  held,
  age,
  toast,
}) {
  const hero = actors(T, scene).hero(0);
  const anchor = new T.Vector3(),
    hand = new T.Vector3(),
    delta = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const wire = mesh(scene, new T.CylinderGeometry(0.036, 0.036, 1, 7), 0x51ffe0, 0, 0, 0, true);
  const tip = ball(scene, 0, 0, 0, 0.24, 0.24, 0.24, 0xaaffed, true);
  let delay = 0,
    sign = 1,
    linked = false,
    vy = 0,
    jumps = 0,
    air = false,
    bonus = 0;
  function unlink() {
    linked = false;
    wire.visible = false;
    tip.visible = false;
    delay = 0;
  }
  unlink();
  function park() {
    unlink();
    warp(-312, 336);
    setSkate(true);
    toast('Fonce tout droit vers la grande rampe !');
  }
  if (kind === 'skate') park();
  action('Grappin', () => {
    if (play.flying) play.toggleAir();
    setSkate(false);
    delay = 0;
  });
  other('Skatepark', park);
  return {
    travel: unlink,
    motion(dt, x, z, vertical) {
      const pos = p.position;
      if (!held() || isSkating() || play.flying) {
        if (linked) {
          unlink();
          return { vy: Math.max(7, vertical), speed: 20, ease: 1 };
        }
        if (!isSkating() && pos.y > city.floor(pos) + 0.18) return { speed: 17, ease: 1.55 };
        return { speed: isSkating() ? 16 : 7 };
      }
      if (Math.hypot(x, z) < 0.06) {
        x = -Math.sin(getYaw());
        z = -Math.cos(getYaw());
      }
      const len = Math.max(0.01, Math.hypot(x, z));
      x /= len;
      z /= len;
      delay -= dt;
      if (delay <= 0 || !linked) {
        sign = -sign;
        if (!city.anchor(pos, x, z, sign, anchor)) {
          anchor.set(pos.x + 25 * x - 14 * sign * z, 30, pos.z + 25 * z + 14 * sign * x);
        }
        if (!linked) vy = Math.max(vertical, 16);
        delay = 1.48;
        linked = true;
      }
      const fraction = 1 - delay / 1.48;
      const arc = 11.4 + 5.25 * Math.cos(fraction * Math.PI * 2);
      const spring = 26 * (arc - pos.y) - 7.7 * vy;
      vy = T.MathUtils.clamp(vy + spring * dt, -23, 27);
      return { x, z, speed: 28, ease: 5, vy };
    },
    tick(dt, speed, ground) {
      const skate = isSkating();
      hero.root.visible = !(skate || play.flying);
      p.visible = !hero.root.visible;
      hero.root.position.copy(p.position);
      hero.root.rotation.copy(p.rotation);
      const airborne = p.position.y > ground + 0.16;
      hero.pose(age(), {
        run: airborne ? 0 : Math.min(1, speed / 6),
        air: airborne ? 1 : 0,
        swing: linked ? 1 : 0,
        tilt: Math.sin(delay * 4),
        flight: linked ? 0.35 : 0,
      });
      wire.visible = tip.visible = linked;
      if (linked) {
        hero.grip.getWorldPosition(hand);
        delta.subVectors(anchor, hand);
        wire.scale.y = delta.length();
        wire.position.copy(hand).lerp(anchor, 0.5);
        wire.quaternion.setFromUnitVectors(up, delta.normalize());
        tip.position.copy(anchor);
      }
      if (skate) {
        if (airborne) bonus = Math.max(bonus, p.position.y);
        if (!airborne && air && bonus > 2.6) {
          jumps++;
          play.toast('Saut réussi · ' + bonus.toFixed(1) + ' m');
          bonus = 0;
        }
        label(
          'Skate · ' + Math.round(speed * 3.6) + ' km/h',
          'Sauts réussis · ' + jumps + '  ·  Grappin pour repartir en vol',
        );
      } else {
        bonus = 0;
        label(
          linked ? 'Sillage · ' + Math.round(p.position.y) + ' m de haut' : 'Sillage · 1 km²',
          linked
            ? 'Dirige-toi au joystick, relâche pour planer.'
            : 'Maintiens Grappin pour te balancer entre les tours.',
        );
      }
      air = airborne;
    },
  };
}

function heist({
  getYaw,
  T,
  p,
  scene,
  play,
  warp,
  action,
  other,
  label,
  box,
  ball,
  ring,
  mesh,
  group,
  dist,
  age,
  K,
  menu,
  toast,
}) {
  const colors = [0xfff2cd, 0x6dd6ff, 0xd18aff],
    rewards = [12, 35, 85];
  const base = group();
  ring(base, 0, 0.14, 0, 4, 0x44fbc2, 0.16);
  for (const s of [-1, 1]) {
    box(base, s * 3.5, 1.8, 1, 0.34, 3.55, 0.34, 0x12675d);
    box(base, s * 3.5, 3.7, 1, 0.65, 0.45, 0.65, 0x57ffbe, true);
    box(base, s * 3.5, 2.69, 1.71, 0.12, 1.15, 1.35, 0x50c698);
  }
  const shell = mesh(
    base,
    new T.SphereGeometry(4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    0x75fff7,
    0,
    0,
    0,
    true,
  );
  shell.material = new T.MeshBasicMaterial({
    color: 0x5bffdc,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const sites = [
    [0, -16, 0],
    [24, 0, 1],
    [-32, 0, 1],
    [0, 62, 2],
    [0, -118, 2],
    [96, 0, 2],
  ];
  const nests = sites.map(([x, z, rank]) => {
    const g = group(scene, x, 0, z);
    for (let i = 0; i < 3; i++)
      ring(g, 0, 0.26 + i * 0.22, 0, 1.45 - i * 0.13, [0x905331, 0xc17a45, 0xfabe6b][i], 0.2);
    const egg = ball(g, 0, 1.42, 0, 0.74, 1.03, 0.74, colors[rank]);
    const halo = ring(g, 0, 2.93, 0, 0.7, colors[rank], 0.06);
    const bot = group(scene, x + 4, 0, z);
    ball(bot, 0, 1.08, 0, 0.77, 0.77, 0.77, 0x243450);
    box(bot, 0, 1.12, 0.64, 0.91, 0.2, 0.22, 0xff5572, true);
    for (const s of [-1, 1]) box(bot, s * 0.92, 1, 0, 0.64, 0.17, 0.41, 0xe66754);
    return { g, egg, rank, bot, halo, rest: 0 };
  });
  const vault = Array.from({ length: 6 }, (_, i) =>
    ball(base, (i - 2.5) * 0.84, 0.5, 2.2, 0.36, 0.48, 0.36, colors[0]),
  );
  let carry = null,
    shield = 0,
    cool = 0,
    raid = 31,
    bank = 0,
    stored = 0;
  function showBase() {
    let w;
    try {
      w = K.wallet();
    } catch {
      return;
    }
    stored = w.eggs.length;
    vault.forEach((v, i) => {
      v.visible = i < stored;
      if (v.visible)
        v.material =
          nests.find((a) => a.rank === Math.max(0, K.eggs.indexOf(w.eggs[stored - i - 1])))?.egg.material ||
          v.material;
    });
  }
  showBase();
  const thief = group();
  box(thief, 0, 1, 0, 1, 1.65, 0.85, 0xc93657);
  box(thief, 0, 1.55, 0.44, 0.74, 0.28, 0.16, 0xfff362, true);
  const nearest = () => nests.filter((a) => a.rest <= 0).sort((a, b) => dist(a.g) - dist(b.g))[0];
  function drop() {
    if (carry) {
      carry.g.add(carry.egg);
      carry.egg.position.set(0, 1.42, 0);
      carry = null;
    }
  }
  function steal() {
    if (carry) {
      toast('Retourne au cercle vert de ta base.');
      return;
    }
    const a = nearest();
    if (!a || dist(a.g) > 3.3) {
      toast('Approche-toi à moins de 3 m du nid.');
      return;
    }
    carry = a;
    p.add(a.egg);
    a.egg.position.set(0, 2.9, 0);
    toast('Œuf en main ! Reviens au cercle vert.');
  }
  action('Voler', steal);
  other('Ma base', () => {
    menu(
      'Ma base',
      stored + ' œufs · ' + bank + ' ZenCoins à récolter. Un voleur peut prendre les gains en attente.',
      [
        [
          'Bouclier 15 s',
          () => {
            if (cool > 0) return toast('Recharge · ' + Math.ceil(cool) + ' s');
            shield = 15;
            cool = 23;
            toast('Base protégée !');
          },
        ],
        [
          'Récolter',
          () => {
            const got = K.reward(bank);
            bank -= got;
            toast('+' + got + ' ZenCoins');
          },
        ],
        ['Voir mes œufs', () => location.assign('index.html?v=26#eggs')],
        [
          'Retour à la base',
          () => {
            if (carry) return toast('Ramène ton œuf sans téléportation.');
            warp(0, 0);
          },
        ],
      ],
    );
  });
  return {
    travel: drop,
    tick(dt) {
      const t = age();
      shield = Math.max(0, shield - dt);
      cool = Math.max(0, cool - dt);
      raid -= dt;
      shell.visible = shield > 0;
      thief.visible = raid < 10;
      thief.position.set(0, 0, raid * 2.7 + 1);
      if (raid <= 0) {
        if (shield > 0 || dist(base) < 5) toast('Ta base a repoussé le voleur !');
        else if (bank) {
          bank = 0;
          toast('Le voleur a pris les pièces non récoltées.');
        }
        raid = 31;
      }
      for (const a of nests) {
        a.rest = Math.max(0, a.rest - dt);
        a.egg.visible = a.rest <= 0;
        a.halo.visible = a !== carry && a.egg.visible;
        a.halo.rotation.z = t;
        if (carry !== a) a.egg.position.y = 1.54 + 0.12 * Math.sin(t * 3);
        if (carry === a) {
          const step = (3.25 + a.rank * 0.57) * dt;
          const dir = p.position.clone().sub(a.bot.position);
          dir.y = 0;
          a.bot.position.addScaledVector(dir.normalize(), step);
          if (dist(a.bot) < 1.07 && p.position.y < 1.38) {
            drop();
            toast('Le gardien a repris son œuf. Réessaie !');
          }
        } else {
          a.bot.position.x = a.g.position.x + 4.4 * Math.cos(t * 0.98);
          a.bot.position.z = a.g.position.z + 4.4 * Math.sin(t * 0.98);
        }
        a.bot.lookAt(p.position.x, 0, p.position.z);
      }
      if (carry && dist(base) < 4) {
        const a = carry;
        drop();
        try {
          const w = K.wallet();
          if (w.eggs.length >= 2000) {
            toast('Ta base est pleine.');
            return;
          }
          w.eggs.push(K.eggs[a.rank]);
          const old = w.coins;
          w.coins = K.clamp(w.coins + rewards[a.rank]);
          if (!K.put('zenEgg', w)) throw Error();
          a.rest = 9;
          bank += 5 * (a.rank + 1);
          showBase();
          toast(K.eggs[a.rank] + ' · +' + (w.coins - old) + ' ZenCoins');
        } catch {
          toast('Sauvegarde impossible sur cet appareil.');
        }
      }
      const a = nearest();
      const dest = carry ? base : a?.g;
      const goal = carry ? 'Base' : a ? K.eggs[a.rank] : 'Nids en recharge';
      const l = dest ? Math.round(dist(dest)) : 0;
      const dx = dest ? dest.position.x - p.position.x : 0,
        dz = dest ? dest.position.z - p.position.z : 0;
      const yaw = Math.atan2(dx, -dz) + getYaw();
      const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(Math.round(yaw / (Math.PI / 4)) + 8) % 8];
      label(
        goal + (dest ? ' · ' + l + ' m ' + arrow : ''),
        raid < 10 && !shield
          ? 'Voleur dans ' + Math.ceil(raid) + ' s · Active le bouclier !'
          : (shield ? 'Bouclier ' + Math.ceil(shield) + ' s · ' : '') +
              (carry ? 'Reviens dans le cercle vert.' : 'Va au nid et touche Voler.'),
      );
      if (document.getElementById('score'))
        document.getElementById('score').textContent = 'Base · ' + stored;
    },
  };
}
