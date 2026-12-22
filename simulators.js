export function simulators(a) {
  const {
    T,
    scene,
    p,
    play,
    kind,
    Z,
    K,
    box,
    ball,
    ring,
    group,
    mesh,
    label,
    action,
    other,
    menu,
    held,
    age,
    dist,
    toast,
    warp,
    setSkate,
  } = a;
  const tag = 'zen26.' + kind;
  const data = Z.read(tag, null);
  const state = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  const save = () => K.put(tag, state);
  function money() {
    try {
      return K.wallet().coins;
    } catch {
      return 0;
    }
  }
  function pay(n) {
    if (money() < n || K.reward(-n) !== -n) {
      toast('Il te manque des ZenCoins.');
      return false;
    }
    return true;
  }
  const pos = p.position;
  function machine(x, z, color) {
    const g = group(scene, x, 0, z);
    box(g, 0, 0.2, 0, 3.8, 0.4, 2.4, 0x263957);
    for (let s of [-1, 1]) box(g, 1.66 * s, 1.85, 0, 0.25, 3.6, 0.24, color);
    box(g, 0, 3.67, 0, 3.58, 0.22, 0.25, color);
    return g;
  }
  if (kind === 'strength') {
    state.xp = Number(state.xp) || 0;
    let cooldown = 0;
    const weights = group(p, 0, 1.45, 0.54);
    box(weights, 0, 0, 0, 2.6, 0.12, 0.12, 0xb4c8d6);
    for (let s of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const w = mesh(
          weights,
          new T.CylinderGeometry(0.41, 0.41, 0.19, 16),
          i ? 0xed6445 : 0x26364f,
          s * (0.93 + i * 0.22),
          0,
          0,
        );
        w.rotation.z = Math.PI / 2;
      }
      machine(s * 3.75, -7, 0xf68740);
    }
    const shoulders = [];
    const limbAxis = new T.Vector3(0, 1, 0),
      forearm = new T.Vector3();
    for (const s of [-1, 1]) {
      a.limbs[s === -1 ? 1 : 3].visible = false;
      const arm = box(p, 0, 0, 0, 0.195, 1, 0.2, a.profile.shirt);
      const hand = ball(weights, s * 0.58, 0, 0, 0.125, 0.129, 0.125, a.profile.skin);
      shoulders.push({ s, arm, hand });
    }
    const rock = ball(scene, 0, 1.1, -9, 1.45, 1.33, 1.38, 0x51637e);
    const level = () => 1 + Math.floor(state.xp / 6);
    function lift() {
      if (cooldown > 0) return;
      const before=level();state.xp=Math.min(999999,state.xp+play.power.strength);
      cooldown = 0.51;
      if(level()>before){const reward=K.reward(10*(level()-before));toast('Niveau '+level()+' · +'+reward+' ZenCoins');}
      save();
    }
    action('Soulever', lift);
    other('Rocher', () => {
      if (dist(rock) > 3) return toast('Rejoins le rocher bleu, droit devant le départ.');
      if (level() < 3) return toast('Il faut atteindre le niveau 3.');
      if (rock.visible) {
        rock.visible = false;
        K.reward(30);
        toast('Rocher brisé · +30 ZenCoins');
      } else toast('Défi déjà réussi !');
    });
    return {
      motion() {
        return { speed: Math.min(14, 6 + level() * 0.5) };
      },
      tick(dt) {
        cooldown = Math.max(0, cooldown - dt);
        if (held()) lift();
        const offset = a.avatar.root.position.y;
        weights.position.y = offset + 1.02 + Math.sin((cooldown / 0.51) * Math.PI) * 1.32;
        for (const { s, arm, hand } of shoulders) {
          const start = new T.Vector3(s * 0.395, 1.49 + offset, 0);
          forearm.copy(weights.position).add(hand.position).sub(start);
          arm.position.copy(start).addScaledVector(forearm, 0.5);
          arm.scale.y = forearm.length();
          arm.quaternion.setFromUnitVectors(limbAxis, forearm.normalize());
        }
        p.scale.x = Math.min(1.63, 1 + level() * 0.046);
        label(
          'Force ' + level() + ' · ' + (state.xp % 6) + '/6 · ×'+play.power.strength,
          'Maintiens Soulever. Au niveau 3, brise le rocher bleu.',
        );
      },
    };
  }
  if (kind === 'speed') {
    let active = false,
      elapsed = 0,
      next = 0,
      cool = 0;
    state.level = Number(state.level) || 1;
    const gates = [];
    for (let i = 0; i < 10; i++) {
      const g = group(scene, 0, 0, 400 - i * 100);
      for (let s of [-1, 1]) box(g, s * 5, 3, 0, 0.32, 6, 0.45, 0x53ffb1, true);
      box(g, 0, 6, 0, 10.4, 0.4, 0.45, i === 9 ? 0xffbe41 : 0x78b6ff, true);
      box(g, 0, 0.08, 0, 10, 0.06, 1.1, 0x78b6ff, true);
      gates.push(g);
    }
    action('Sprint', () => {});
    other('Course 1 km', () => {
      warp(0, 500);
      setSkate(false);
      active = true;
      next = 0;
      elapsed = 0;
      gates.forEach((g) => (g.visible = true));
      toast('Cours tout droit en passant sous les 10 portes.');
    });
    return {
      travel() {
        active = false;
      },
      motion() {
        return { speed: held() ? 18 + state.level * 1.25 : 7 + state.level * 0.52 };
      },
      tick(dt, speed) {
        if (held() && speed > 3 && state.level < 26) {
          cool += dt;
          if (cool >= 2.3) {
            state.level++;
            cool = 0;
            save();
          }
        }
        if (active) {
          elapsed += dt;
          const g = gates[next];
          if (Math.abs(pos.x) < 5.2 && pos.z <= g.position.z + 1 && pos.z >= g.position.z - 2) {
            g.visible = false;
            next++;
            if (next === 10) {
              active = false;
              state.best = Math.min(state.best || Infinity, elapsed);
              save();
              K.reward(75);
              toast('Arrivée en ' + elapsed.toFixed(1) + ' s · +75 ZenCoins');
            }
          }
        }
        label(
          'Vitesse ' + state.level + ' · ' + Math.round(speed * 3.6) + ' km/h',
          active
            ? next + '/10 · ' + elapsed.toFixed(1) + ' s · Porte à ' + Math.ceil(dist(gates[next])) + ' m'
            : state.best
              ? 'Record · ' + state.best.toFixed(1) + ' s'
              : 'Maintiens Sprint en courant pour progresser.',
        );
      },
    };
  }
  if (kind === 'pet') {
    const names = ['Renard', 'Lapin', 'Chat', 'Koala', 'Chouette', 'Dragon'];
    const colors = [0xff8133, 0xeeeeff, 0xd584bb, 0x879aab, 0xb38362, 0x42cfa1];
    if (!Array.isArray(state.owned)) state.owned = [];
    const egg = ball(scene, 0, 1.22, -5, 0.9, 1.26, 0.9, 0xffdc7b);
    ring(scene, 0, 0.12, -5, 2.2, 0xf793ce);
    let friend;
    function select(i) {
      if (friend) scene.remove(friend);
      state.pick = i;
      friend = group();
      const c = colors[i];
      ball(friend, 0, 0.42, 0, 0.43, 0.42, 0.49, c);
      ball(friend, 0, 1, 0, 0.56, 0.52, 0.49, c);
      ball(friend, 0, 0.89, 0.34, 0.37, 0.22, 0.21, 0xffeed9);
      ball(friend, 0, 0.95, 0.56, 0.068, 0.054, 0.058, 0x243241);
      for (const s of [-1, 1]) {
        ball(friend, s * 0.24, 1.09, 0.446, 0.074, 0.096, 0.06, 0x1a2532);
        ball(friend, s * 0.22, 1.124, 0.502, 0.022, 0.023, 0.02, 0xffffff, true);
        ball(friend, s * 0.22, 0.15, 0, 0.16, 0.15, 0.23, c);
        if ([0, 2, 5].includes(i)) mesh(friend, new T.ConeGeometry(0.22, 0.45, 6), c, s * 0.34, 1.49, 0);
        else ball(friend, s * 0.36, 1.45, 0, 0.19, i === 1 ? 0.51 : 0.23, 0.17, c);
        if (i > 3) ball(friend, s * 0.56, 0.65, 0, 0.27, 0.12, 0.43, 0xfbad4f);
      }
      friend.position.copy(pos);
      save();
    }
    if (state.owned.length) select(state.pick ?? state.owned[0]);
    action('Éclore', () => {
      const cost = state.owned.length ? 15 : 0;
      if (cost && !pay(cost)) return;
      const free = names.map((_, i) => i).filter((i) => !state.owned.includes(i));
      const i=K.petPick(free.length?free:names.map((_,i)=>i),play.power.luck);
      if (!state.owned.includes(i)) state.owned.push(i);
      select(i);
      toast(names[i] + ' te suit !');
    });
    other('Animaux', () =>
      menu(
        'Mes animaux',
        'Collection · ' + state.owned.length + '/6. La première éclosion est gratuite, puis 15 ZenCoins.',
        names.map((s, i) => [
          state.owned.includes(i) ? s : 'À découvrir',
          () => (state.owned.includes(i) ? select(i) : toast('Fais éclore un œuf.')),
          i === state.pick,
        ]),
      ),
    );
    return {
      tick(dt) {
        egg.position.y = 1.45 + 0.16 * Math.sin(age() * 2);
        if (friend) {
          friend.position.lerp(
            pos.clone().add(new T.Vector3(1.55, 0.22 + 0.17 * Math.sin(age() * 5), 0.82)),
            1 - Math.exp(-dt * 5),
          );
          friend.rotation.y = Math.sin(age() * 0.96) * 0.35;
        }
        label(
          'Animaux · ' + state.owned.length + '/6',
          friend
            ? names[state.pick] + ' · Éclosion 15 Z · Solde ' + money() + ' Z'
            : 'Touche Éclore pour ton premier compagnon gratuit.',
        );
      },
    };
  }
  if (kind === 'tycoon') {
    state.level = Math.max(0, Math.min(9, +state.level || 0));
    state.pot = +state.pot || 0;
    let last = 0;
    const site = group(scene, 0, 0, -12);
    box(site, 0, 0.16, 0, 9, 0.29, 7, 0x364459);
    const floors = [];
    for (let i = 0; i < 9; i++) {
      const f = group(site, 0, i * 2.7 + 0.3, 0);
      box(f, 0, 1.28, 0, 8, 2.6, 6, i % 2 ? 0x255f81 : 0x364960);
      for (let j = -2; j <= 2; j++)
        box(f, j * 1.48, 1.45, 3.02, 1.19, 1.48, 0.08, i % 2 ? 0x92d9ff : 0xffe98a, true);
      box(f, 0, 2.6, 0, 8.5, 0.25, 6.65, 0x92ffe1);
      floorS(f);
    }
    function floorS(f) {
      f.visible = floors.length < state.level;
      floors.push(f);
    }
    action('Construire', () => {
      const cost = state.level * 12;
      if (state.level === 9) return toast('Ton immeuble est terminé !');
      if (cost && !pay(cost)) return;
      floors[state.level++].visible = true;
      save();
    });
    other('Encaisser', () => {
      const got = K.reward(state.pot);
      state.pot -= got;
      save();
      toast('+' + got + ' ZenCoins');
    });
    return {
      tick(dt) {
        last += dt;
        if (last >= 1) {
          last -= 1;
          state.pot = Math.min(10000, state.pot + 1 + state.level * 2);
          save();
        }
        label(
          'Tour ' + state.level + '/9 · Caisse ' + state.pot + ' Z',
          state.level === 9
            ? 'Tour terminée · 19 Z par seconde'
            : 'Étage ' + state.level * 12 + ' Z · Solde ' + money() + ' Z',
        );
      },
    };
  }
  if (kind === 'car') {
    const models = ['Citadine', 'Sport', 'Tout-terrain'],
      costs = [0, 55, 90],
      colors = [0x35cee7, 0xff694b, 0x9167de, 0xffc937];
    if (!Array.isArray(state.owned)) state.owned = [0];
    state.pick = state.pick || 0;
    state.paint = state.paint || 0;
    const vehicle = group();
    let body,
      wheels = [];
    function rebuild() {
      if (body) vehicle.remove(body);
      const i = state.pick,
        c = colors[state.paint];
      body = group(vehicle);
      wheels = [];
      body.scale.set(1 + i * 0.06, i === 1 ? 0.81 : i === 2 ? 1.18 : 1, i === 1 ? 1.2 : 1);
      box(body, 0, 0.65, 0, 1.9, 0.61, 3.72, c);
      box(body, 0, 1.12, -0.16, 1.53, 0.71, 2.16, 0x25445d);
      box(body, 0, 1.52, -0.16, 1.62, 0.13, 2.21, c);
      box(body, 0, 0.5, 1.89, 0.83, 0.225, 0.07, 0x182236);
      box(body, 0, 0.47, -1.89, 1.97, 0.145, 0.12, 0x263344);
      box(body, 0, 0.48, 1.91, 0.37, 0.11, 0.08, 0xcbdfeb);
      for (const s of [-1, 1]) {
        box(body, s * 0.767, 1.21, -0.19, 0.065, 0.58, 0.09, c);
        box(body, s * 0.83, 1.03, 0.82, 0.22, 0.115, 0.18, c);
        box(body, s * 0.9, 0.44, 0, 0.21, 0.15, 1.6, 0x202c45);
        box(body, s * 0.8, 1.18, 0.88, 0.075, 0.65, 0.085, c).rotation.x = -0.19;
        if (i === 1) {
          box(body, s * 0.32, 0.963, 1.41, 0.2, 0.04, 0.89, 0xe6ecff);
          box(body, s * 0.74, 1.05, -1.68, 0.1, 0.41, 0.19, 0x232645);
        }
        if (i === 2) box(body, s * 0.61, 1.65, -0.17, 0.085, 0.18, 2.1, 0x30374c);
      }
      if (i === 1) box(body, 0, 1.26, -1.7, 2.14, 0.11, 0.44, 0x232645);
      if (i === 2) {
        const spare = mesh(body, new T.CylinderGeometry(0.42, 0.42, 0.26, 16), 0x172034, 0, 0.985, -1.93);
        spare.rotation.x = Math.PI / 2;
      }
      for (let s of [-1, 1]) {
        box(body, s * 0.62, 0.74, 1.87, 0.42, 0.18, 0.086, 0xfff2bf, true);
        box(body, s * 0.66, 0.74, -1.87, 0.52, 0.18, 0.08, 0xff3d48, true);
        for (let k of [-1, 1]) {
          const wheel = mesh(
            body,
            new T.CylinderGeometry(0.4, 0.4, 0.31, 18),
            0x172034,
            s * 0.94,
            0.42,
            k * 1.18,
          );
          wheel.rotation.z = Math.PI / 2;
          wheels.push(wheel);
          ball(body, s * 1.1, 0.42, k * 1.18, 0.042, 0.22, 0.22, 0xc3c5d6);
        }
      }
    }
    rebuild();
    let drive = true,
      meters = 0;
    setSkate(false);
    action('Turbo', () => {});
    other('Garage', () =>
      menu(
        'Garage · ' + money() + ' Z',
        'Choisis une voiture ou une couleur. Chaque tranche de 100 m rapporte 8 Z.',
        [
          ...models.map((m, i) => [
            m + (state.owned.includes(i) ? '' : ' · ' + costs[i] + ' Z'),
            () => {
              if (!state.owned.includes(i)) {
                if (!pay(costs[i])) return;
                state.owned.push(i);
              }
              state.pick = i;
              drive = true;
              rebuild();
              save();
            },
            i === state.pick,
          ]),
          ...['Bleu', 'Rouge', 'Violet', 'Jaune'].map((m, i) => [
            m,
            () => {
              state.paint = i;
              rebuild();
              save();
            },
            state.paint === i,
          ]),
          [
            drive ? 'Sortir' : 'Conduire',
            () => {
              drive = !drive;
              if (drive) setSkate(false);
            },
          ],
        ],
      ),
    );
    let prev = pos.clone();
    return {
      motion() {
        return drive
          ? { speed: [18, 28, 23][state.pick] * (held() ? 1.65 : 1), ease: held() ? 3.4 : 5 }
          : null;
      },
      tick(dt, speed) {
        p.visible = !drive;
        vehicle.visible = drive;
        a.$('skateActions').hidden = drive;
        vehicle.position.copy(pos);
        vehicle.rotation.y = p.rotation.y;
        const traveled = prev.distanceTo(pos);
        for (const wheel of wheels) wheel.rotateY(traveled / 0.4);
        prev.copy(pos);
        if (drive && traveled < 8) {
          meters += traveled;
          if (meters >= 100) {
            meters -= 100;
            K.reward(8);
            toast('+8 ZenCoins');
          }
        }
        label(
          models[state.pick] + ' · ' + Math.round(Math.min(traveled / dt || 0, speed) * 3.6) + ' km/h',
          drive
            ? 'Conduis au joystick · ' + money() + ' ZenCoins'
            : 'Ouvre Garage pour remonter en voiture.',
        );
      },
    };
  }
  if (kind === 'mining') {
    state.bag = Array.isArray(state.bag) ? state.bag : [0, 0, 0];
    state.level = Number(state.level) || 1;
    const rocks = [],
      prices = [3, 8, 20],
      names = ['Cuivre', 'Saphir', 'Cristal'];
    for (let i = 0; i < 38; i++) {
      const rank = i % 3,
        g = group(scene, i % 2 ? 2 : -2, 0, -4 - i * 11);
      mesh(g, new T.DodecahedronGeometry(1.36), 0x575566, 0, 0.9, 0);
      for (let k = -1; k <= 1; k++) {
        const c = mesh(
          g,
          new T.OctahedronGeometry(0.66),
          [0xdb804a, 0x64bef4, 0xce69ed][rank],
          k * 0.71,
          1.74,
          0,
          true,
        );
        c.scale.y = 1.9;
        c.rotation.z = -k * 0.32;
      }
      rocks.push({ g, rank, hp: 3 + rank * 2, wait: 0 });
    }
    const pick = group(p, 0.46, 1.3, 0);
    box(pick, 0, 0.49, 0, 0.105, 1.43, 0.125, 0x84552e);
    box(pick, 0, 1.12, 0, 0.17, 0.19, 1.04, 0xc2e2f1);
    let cool = 0;
    const nearest = () => rocks.filter((r) => r.wait <= 0).sort((a, b) => dist(a.g) - dist(b.g))[0];
    function mine() {
      if (cool > 0) return;
      cool = 0.36;
      const r = nearest();
      if (!r || dist(r.g) > 5) return;
      r.hp -= state.level;
      r.g.scale.y = 0.74;
      if (r.hp <= 0) {
        r.wait = 15;
        r.g.visible = false;
        state.bag[r.rank]++;
        state.mined = (Number(state.mined) || 0) + 1;
        save();
        if (state.mined % 4 === 0) {
          const bonus = K.reward(25 + 5 * r.rank);
          toast('Trésor découvert ! +' + bonus + ' ZenCoins et 1 ' + names[r.rank]);
        } else toast('+1 ' + names[r.rank]);
      }
    }
    action('Miner', mine);
    other('Sac', () =>
      menu(
        'Mine · ' + money() + ' Z',
        names.map((n, i) => n + ' × ' + state.bag[i]).join(' · ') + ' · Un trésor tous les 4 filons.',
        [
          [
            'Vendre tout',
            () => {
              const got = K.reward(state.bag.reduce((t, v, i) => t + v * prices[i], 0));
              if (got) {
                state.bag = [0, 0, 0];
                save();
              }
              toast('+' + got + ' Z');
            },
          ],
          [
            'Pioche · ' + state.level * 15 + ' Z',
            () => {
              if (state.level >= 7) return toast('Niveau maximal');
              if (pay(15 * state.level)) {
                state.level++;
                save();
              }
            },
          ],
        ],
      ),
    );
    return {
      tick(dt) {
        cool = Math.max(0, cool - dt);
        if (held()) mine();
        pick.rotation.x = Math.sin(cool * 8.72) * 1.71;
        for (const r of rocks) {
          r.g.scale.y = Math.min(1, r.g.scale.y + dt);
          if (r.wait > 0) {
            r.wait -= dt;
            if (r.wait <= 0) {
              r.g.visible = true;
              r.hp = 3 + r.rank * 2;
            }
          }
        }
        const r = nearest();
        label(
          'Pioche ' + state.level + ' · Sac ' + state.bag.reduce((a, b) => a + b, 0),
          r
            ? names[r.rank] + ' à ' + Math.round(dist(r.g)) + ' m · Maintiens Miner à moins de 5 m.'
            : 'Retour des minerais en cours',
        );
      },
    };
  }
}
