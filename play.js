// Shared controls for all 3D experiences.
window.ZenPlay = function (T, scene, player, opt) {
  const K = window.ZenKit,
    $ = (id) => document.getElementById(id);
  const sky = opt.sky,
    quality = $('quality'),
    world = opt.title,
    local = window.ZenProfile.get();
  const ui = document.createElement('div');
  ui.innerHTML = `<div id="rack">
 <a class="rack-home" aria-label="Accueil" title="Accueil" href="index.html?v=28">←</a>
 <div class="statline"><strong id="rackStat"></strong></div><div class="spacer"></div>
 <button id="dockAdmin">Admin</button><button id="partyButton">Duo</button><button id="more" aria-label="Options">•••</button></div>
 <div id="worldInfo"><div id="titleInfo" class="readout"></div></div>
 <div id="duoToast" role="status" hidden></div>
 <dialog id="zenMenu"></dialog>`;
  document.body.append(ui);
  const dlg = $('zenMenu');
  if (sky) {
    $('rackStat').append($('timer'));
    $('worldInfo').prepend($('stage'));
    $('stage').className = 'readout';
    $('worldInfo').append($('status'));
    document.querySelector('.hud').hidden = true;
  } else {
    $('rackStat').append($('score'));
    $('hud').hidden = true;
    quality.parentElement.hidden = true;
    $('skateToggle').parentElement.id = 'skateActions';
  }
  const mount = new T.Group();
  player.add(mount);
  const flyRig = new T.Group();
  mount.add(flyRig);
  const toAdd = (par, geo, c, x, y, z) => {
    const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: c, roughness: 0.52 }));
    m.position.set(x, y, z);
    m.castShadow = true;
    par.add(m);
    return m;
  };
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.52,
      y = i === 1 ? 3.48 : 3.26;
    const m = toAdd(
      flyRig,
      new T.SphereGeometry(0.32, 18, 14),
      ['#f96f8c', '#ffc945', '#58c5ff'][i],
      x,
      y,
      -0.3,
    );
    m.scale.y = 1.2;
    const curve = new T.LineCurve3(new T.Vector3(0, 1.3, -0.25), new T.Vector3(x, y - 0.34, -0.3));
    toAdd(flyRig, new T.TubeGeometry(curve, 1, 0.009, 5, false), '#e1dccb', 0, 0, 0);
  }
  const hats = {},
    hy = sky ? 2.06 : 2.13;
  for (const name of ['crown', 'cap', 'leaf']) {
    const g = new T.Group();
    hats[name] = g;
    g.position.set(0, hy, 0);
    mount.add(g);
    if (name === 'crown') {
      toAdd(g, new T.CylinderGeometry(0.266, 0.246, 0.115, 16), '#faca40', 0, 0, 0);
      for (let i = 0; i < 7; i++) {
        const a = (2 * i * Math.PI) / 7;
        toAdd(
          g,
          new T.ConeGeometry(0.087, 0.17, 5),
          '#ffdf67',
          Math.sin(a) * 0.214,
          0.123,
          Math.cos(a) * 0.214,
        );
      }
      toAdd(g, new T.OctahedronGeometry(0.065), '#f34567', 0, 0.02, 0.28);
    } else if (name === 'cap') {
      toAdd(g, new T.SphereGeometry(0.29, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#254797', 0, -0.099, 0);
      const visor = toAdd(g, new T.CylinderGeometry(0.26, 0.26, 0.034, 18), '#4773c4', 0, -0.084, 0.18);
      visor.scale.z = 0.82;
    } else {
      toAdd(g, new T.CylinderGeometry(0.022, 0.022, 0.28), '#33885c', 0, 0.1, 0);
      for (const s of [-1, 1]) {
        const m = toAdd(g, new T.SphereGeometry(0.1, 10, 9), '#80df62', s * 0.113, 0.212, 0);
        m.scale.set(1.7, 0.67, 0.95);
        m.rotation.z = s * 0.48;
      }
    }
  }
  if (!sky)
    for (const side of [-1, 1])
      toAdd(mount, new T.SphereGeometry(0.036, 10, 8), '#182432', side * 0.095, 1.94, 0.25);
  let prefs = K.powers(),
    duo = false,
    air = false,
    flag = false,
    timeout,
    party,
    joining = false;
  let power = prefs;
  function toast(msg) {
    $('duoToast').hidden = false;
    $('duoToast').textContent = msg;
    clearTimeout(timeout);
    timeout = setTimeout(() => ($('duoToast').hidden = true), 3200);
  }
  function airState(v) {
    air = v && power.fly && !sky;
    flyRig.visible = air;
    if (!sky) $('skateJump').textContent = power.fly ? (air ? 'Atterrir' : 'Envol') : 'Saut ↑';
  }
  function apply() {
    const old = power;
    prefs = K.powers();
    power = duo ? K.powers({ hat: prefs.hat }) : prefs;
    for (const [name, obj] of Object.entries(hats)) obj.visible = name === power.hat;
    airState(air);
    if (!sky && old.board !== power.board && !duo) opt.skate(power.board);
    if (!sky) opt.count(K.total());
    $('titleInfo').textContent =
      world +
      ' · ' +
      local.name +
      (duo ? ' · Duo' : power.speed !== 1 || power.jump !== 1 || power.strength !== 1 || power.luck !== 1 ? ' · Pouvoirs' : '');
  }
  function open(markup, title) {
    dlg.className = '';
    dlg.innerHTML =
      '<div class="dialogGrid"><div class="closeBar"><h2 id="menuTitle"></h2><button aria-label="Fermer" id="closeMenu">×</button></div>' +
      markup +
      '</div>';
    $('menuTitle').textContent = title;
    $('closeMenu').onclick = () => dlg.close();
    if (!dlg.open) {
      opt.clear();
      dlg.showModal();
    }
  }
  function admin() {
    if (duo) {
      toast('Quitte le duo pour utiliser tes pouvoirs.');
      return;
    }
    opt.clear();
    dlg.className = 'panelMode';
    dlg.innerHTML = '<iframe title="Panel admin" src="admin.html?v=33"></iframe>';
    dlg.showModal();
  }
  dlg.addEventListener('close', () => {
    if (dlg.open) return;
    opt.clear();
    apply();
    dlg.replaceChildren();
    if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur();
  });
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== dlg.querySelector('iframe')?.contentWindow) return;
    if (e.data === 'zen-close') dlg.close();
    if (e.data === 'zen-settings') apply();
  });
  $('dockAdmin').onclick = admin;
  $('more').onclick = () => {
    open(
      '<label id="qSlot">Résolution</label><label>Animation de marche<select id="walkPick"></select></label><label>Changer de monde<select id="worldPick"></select></label><button id="travel">Jouer ici</button><a class="accept" href="studio.html">Créer un parcours</a><a href="index.html?v=28#avatar">Mon avatar</a><p>Glisse le doigt pour tourner la caméra. Au clavier, utilise ZQSD ou WASD et Espace pour sauter.</p>',
      'Options',
    );
    $('qSlot').append(quality);
    for(const [id,gait] of Object.entries(ZenProfile.walkStyles)) $('walkPick').add(new Option(gait.name,id,false,ZenProfile.getWalk()===id));
    $('walkPick').onchange=()=>{local.walk=ZenProfile.setWalk($('walkPick').value);party?.style?.();toast('Animation : '+ZenProfile.walkStyles[local.walk].name);};
    for (const [name, url] of K.maps)
      $('worldPick').add(
        new Option(name, url, false, name === world || (name === 'Obby' && world.startsWith('Obby ·'))),
      );
    $('travel').onclick = () => location.assign($('worldPick').value);
  };
  function ready(v) {
    duo = v;
    apply();
    if (v) {
      opt.clear();
      if (!sky) opt.skate(false);
      opt.restart();
      if (dlg.open) dlg.close();
    }
  }
  async function duoMenu() {
    if (joining) return;
    if (party) {
      party.menu();
      return;
    }
    joining = true;
    try {
      const mod = await import('./duo.js?v=28');
      party = mod.setup({ T, scene, player, opt, open, toast, ready, dlg, local });
      party.menu();
    } catch {
      toast('Mode duo indisponible. Réessaie dans un instant.');
    } finally {
      joining = false;
    }
  }
  $('partyButton').onclick = duoMenu;
  if (new URLSearchParams(location.hash.slice(1)).has('duo')) duoMenu();
  addEventListener('storage', (e) => {
    if (['zenSolo', 'zenWorldEggs'].includes(e.key)) apply();
  });
  apply();
  if (!sky && power.board) opt.skate(true);
  return {
    open,
    toast,
    strike() {
      party?.strike?.();
    },
    get paused() {
      return dlg.open && (!duo || party?.localGame);
    },
    get power() {
      return power;
    },
    get flying() {
      return air;
    },
    get assisted() {
      return flag;
    },
    get duo() {
      return duo;
    },
    reset() {
      flag = false;
      airState(false);
    },
    toggleAir() {
      if (!power.fly) return false;
      airState(!air);
      return true;
    },
    collect(i) {
      party?.collect(i);
    },
    beat(t) {
      return party?.beat(t);
    },
    get localGame() {
      return party?.localGame || false;
    },
    tick(dt, progress, skate) {
      if (sky && progress && (power.jump !== 1 || power.speed !== 1)) flag = true;
      flyRig.rotation.y += dt * 0.24;
      if (duo) party.tick(dt, skate, progress);
    },
  };
};
