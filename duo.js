// Invitations use random room IDs. Only predefined actions and bounded positions are accepted.
const $ = (id) => document.getElementById(id);
const phrases = ['Salut !', 'Suis-moi !', 'Attends-moi !', 'Bien joué !', 'On recommence ?', 'À bientôt !'];
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomId = (n) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (v) => alphabet[v % 32]).join('');
const valid = (code) => typeof code === 'string' && /^[A-HJ-NP-Z2-9]{10}$/.test(code);
const validPair = (code) => typeof code === 'string' && /^[A-HJ-NP-Z2-9]{22}$/.test(code);
const contacts = () => {
  const v = ZenProfile.read('zenPairs', []);
  return Array.isArray(v)
    ? v.filter((f) => validPair(f?.id) && typeof f.owner === 'boolean').slice(0, 20)
    : [];
};
const alias = (s) =>
  ['Panda', 'Loutre', 'Renard', 'Koala', 'Tigre', 'Aigle', 'Gecko', 'Dauphin'][alphabet.indexOf(s[0]) % 8] +
  ' ' +
  s.slice(-3);
const safePos = (xyz) =>
  Array.isArray(xyz) &&
  xyz.length === 4 &&
  xyz.every((v, i) => Number.isFinite(v) && Math.abs(v) <= [510, 120, 1010, 7][i]);
function loadPeer() {
  if (window.Peer) return Promise.resolve();
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
    s.integrity = 'sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu';
    s.crossOrigin = 'anonymous';
    s.onload = ok;
    s.onerror = fail;
    document.head.append(s);
  });
}
function partnerMesh(T, scene) {
  const other = new T.Group();
  scene.add(other);
  other.visible = false;
  function part(g, color, x, y, z) {
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color }));
    m.position.set(x, y, z);
    m.castShadow = true;
    other.add(m);
    return m;
  }
  const shirt = part(new T.CapsuleGeometry(0.29, 0.38, 5, 12), 0xef8241, 0, 1.1, 0);
  const head = part(new T.SphereGeometry(0.27, 18, 14), 0xbb8256, 0, 1.84, 0);
  const arms = [],
    legs = [];
  for (const s of [-1, 1]) {
    legs.push(part(new T.CapsuleGeometry(0.12, 0.45, 4, 10), 0x212e41, s * 0.18, 0.4, 0));
    arms.push(part(new T.CapsuleGeometry(0.1, 0.45, 4, 10), 0xef8241, s * 0.43, 1.12, 0));
    part(new T.SphereGeometry(0.036, 10, 8), 0x182535, s * 0.095, 1.9, 0.25);
  }
  const mark = part(new T.OctahedronGeometry(0.15), '#ffb246', 0, 2.52, 0);
  mark.material.emissive.set('#f99529');
  const board = part(new T.BoxGeometry(0.55, 0.14, 1.34), '#ffb94b', 0, 0.12, 0);
  let dest = new T.Vector3(),
    yaw = 0,
    stride = 0, walk='classic';
  return {
    paint(colors,style) {
      walk=ZenProfile.cleanWalk(style);
      if (
        !Array.isArray(colors) ||
        colors.length !== 3 ||
        !ZenProfile.colors.includes(colors[0]) ||
        !ZenProfile.skins.includes(colors[1]) ||
        !ZenProfile.colors.includes(colors[2])
      )
        return;
      for (const p of [shirt, ...arms]) p.material.color.set(colors[0]);
      head.material.color.set(colors[1]);
      for (const leg of legs) leg.material.color.set(colors[2]);
    },
    move(v, s) {
      dest.set(v[0], v[1], v[2]);
      yaw = v[3];
      board.visible = !!s;
      if (!other.visible) other.position.copy(dest);
      other.visible = true;
    },
    tick(dt) {
      const moving = other.position.distanceTo(dest) > 0.08;
      other.position.lerp(dest, 1 - Math.exp(-dt * 17));
      other.rotation.y +=
        Math.atan2(Math.sin(yaw - other.rotation.y), Math.cos(yaw - other.rotation.y)) *
        (1 - Math.exp(-dt * 16));
      mark.rotation.y += dt * 3;
      stride += dt * 12;
      const gait=ZenProfile.walkPose(walk,stride,moving&&!board.visible?1:0);
      for(let j=0;j<2;j++){const s=j?-1:1;legs[j].rotation.x=gait.leg*s;arms[j].rotation.x=-gait.arm*s;arms[j].rotation.z=gait.sway*s;legs[j].rotation.z=gait.sway*.4*s;}
    },
    hide() {
      other.visible = false;
    },
  };
}
export function setup({ T, scene, player, opt, open, toast, ready, dlg, local }) {
  const remote = partnerMesh(T, scene);
  let code = '',
    host = false,
    active = false,
    peer = null,
    link = null,
    serial = 0,
    timeout,
    elapsed = 0,
    friend = '',
    pending = false,
    outbound = false,
    lastMsg = 0,
    lastSeen = 0,
    runTime = 0;
  let turn = 0,
    firstScore = 0,
    tape = [],
    readAt = 0,
    timeline = 0;
  function localRound(n) {
    turn = n;
    timeline = 0;
    readAt = 0;
    if (n === 1) {
      firstScore = 0;
      tape = [];
    }
    remote.hide();
    ready(true);
    $('partyButton').textContent = 'Duel';
    player.position.x = 0;
    $('status').textContent = 'Joueur ' + n + ' · avance pour lancer le chrono';
    toast('À toi, joueur ' + n + ' !');
  }
  function leaveLocal() {
    turn = 0;
    tape = [];
    remote.hide();
    ready(false);
    $('partyButton').textContent = 'Duo';
    if (dlg.open) dlg.close();
    opt.restart();
  }
  function localFinish(t) {
    if (!turn) return false;
    if (turn === 1) {
      firstScore = t;
      open(
        '<p id="firstTime"></p><button class="accept" id="pass">Joueur 2 · À toi !</button><button id="leaveRace">Quitter le duel</button>',
        'Passe ton appareil',
      );
      $('firstTime').textContent =
        'Joueur 1 · ' + t.toFixed(2) + ' s. Le joueur 2 va courir contre son fantôme.';
      $('pass').onclick = () => localRound(2);
    } else {
      const a = firstScore.toFixed(2),
        b = t.toFixed(2);
      open(
        '<p id="bothTimes"></p><button class="accept" id="rematch">Rejouer à deux</button><button id="leaveRace">Retour en solo</button>',
        a === b ? 'Égalité !' : Number(a) < Number(b) ? 'Le joueur 1 gagne !' : 'Le joueur 2 gagne !',
      );
      $('bothTimes').textContent = 'Joueur 1 · ' + a + ' s  |  Joueur 2 · ' + b + ' s';
      $('rematch').onclick = () => localRound(1);
    }
    $('leaveRace').onclick = leaveLocal;
    $('closeMenu').onclick = leaveLocal;
    return true;
  }
  dlg.addEventListener('cancel', (e) => {
    if (turn && $('leaveRace')) {
      e.preventDefault();
      leaveLocal();
    }
  });
  const params = new URLSearchParams(location.hash.slice(1));
  let invite = params.get('duo') || '';
  const status = (msg) => {
    if ($('partyStatus')) $('partyStatus').textContent = msg;
    else toast(msg);
  };
  const clearHash = () => {
    if (params.has('duo')) {
      params.delete('duo');
      history.replaceState(
        null,
        '',
        location.pathname + location.search + (params.size ? '#' + params : ''),
      );
    }
    invite = '';
  };
  function send(packet) {
    if (link?.open)
      try {
        link.send(packet);
      } catch {}
  }
  function stop(reason = '') {
    serial++;
    clearTimeout(timeout);
    const was = active;
    active = false;
    const p = peer,
      c = link;
    peer = link = null;
    code = '';
    friend = '';
    pending = false;
    outbound = false;
    runTime = 0;
    remote.hide();
    try {
      c?.close();
      p?.destroy();
    } catch {}
    $('partyButton').textContent = 'Duo';
    if (was) {
      ready(false);
      if (opt.battle) opt.duel('end');
    }
    if ($('partyStatus')) menu();
    if (reason) status(reason);
  }
  function onFriend(token) {
    if (!validPair(token)) return;
    const people = contacts();
    if (people.length >= 20) {
      status('Ta liste d’amis est pleine.');
      return;
    }
    if (!ZenKit.put('zenPairs', [{ id: token, owner: host }, ...people.filter((x) => x.id !== token)])) {
      status('Impossible de garder ce contact.');
      return;
    }
    friend = token;
    pending = outbound = false;
    if ($('partyStatus')) menu();
    toast('Ami ajouté · ' + alias(token));
  }
  function start() {
    clearTimeout(timeout);
    active = true;
    runTime = 0;
    lastSeen = performance.now();
    clearHash();
    ready(true);
    if (opt.battle) opt.duel('start', host);
    else player.position.x += host ? -0.72 : 0.72;
    $('partyButton').textContent = 'Chat';
    send({ k: 'style', c: [local.shirt, local.skin, local.pants], walk:ZenProfile.getWalk() });
    toast('Duo connecté ! Repère le losange orange.');
  }
  function receive(m) {
    if (!m || typeof m !== 'object') return;
    lastSeen = performance.now();
    if (!active) {
      if (m.k !== 'init') return;
      if (m.version !== 1 || m.map !== opt.match) {
        stop('Ouvrez tous les deux le même monde.');
        return;
      }
      start();
      return;
    }
    switch (m.k) {
      case 'pos':
        if (safePos(m.v)) {
          remote.move(m.v, m.s === true);
          if (opt.battle) opt.duel('pos', m.v);
        }
        break;
      case 'pulse':
        if (opt.battle) opt.duel('pulse');
        break;
      case 'out':
        if (opt.battle) opt.duel('won');
        break;
      case 'style':
        remote.paint(m.c,m.walk);
        break;
      case 'egg':
        if (!opt.sky && Number.isInteger(m.i) && m.i >= 0 && m.i < opt.eggCount) opt.collected(m.i);
        break;
      case 'finish':
        if (opt.sky && Number.isFinite(m.t) && m.t > 0 && m.t < 86400)
          toast('Ton ami a terminé en ' + m.t.toFixed(1) + ' s !');
        break;
      case 'say':
        if (Number.isInteger(m.i) && phrases[m.i] && performance.now() - lastMsg > 700) {
          toast('Ami · ' + phrases[m.i]);
          lastMsg = performance.now();
        }
        break;
      case 'add':
        if (outbound && host) break;
        if (outbound) outbound = false;
        if (!friend && !pending) {
          pending = true;
          if ($('partyStatus')) menu();
          else toast('Demande d’ami reçue. Ouvre Chat.');
        }
        break;
      case 'ok':
        if (outbound && !friend && validPair(m.token)) {
          onFriend(m.token);
        }
        break;
      case 'no':
        if (!friend) {
          outbound = false;
          pending = false;
          if ($('partyStatus')) menu();
          status('Invitation déclinée.');
        }
        break;
      case 'bye':
        stop('Ton ami a quitté la partie.');
        break;
    }
  }
  function watch(c, stamp) {
    if (link || stamp !== serial) {
      c.close();
      return;
    }
    link = c;
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      if (serial === stamp && !active)
        stop('Connexion impossible sur ce réseau. Essaie un autre réseau ou le même Wi-Fi.');
    }, 22000);
    c.on('open', () => {
      if (stamp === serial) send({ k: 'init', map: opt.match, version: 1 });
    });
    c.on('data', (m) => {
      if (stamp === serial) receive(m);
    });
    c.on('close', () => {
      if (stamp === serial) stop('Duo terminé.');
    });
    c.on('error', () => {
      if (stamp === serial) stop('Impossible de rejoindre ton ami.');
    });
  }
  async function connect(token, creator, isFriend = false) {
    if (!(isFriend ? validPair(token) : valid(token))) {
      status('Saisis le code à 10 caractères.');
      return;
    }
    if (peer || code) return;
    const stamp = ++serial;
    code = token;
    host = creator;
    friend = isFriend ? token : '';
    menu();
    timeout = setTimeout(() => {
      if (stamp === serial) stop('Le service de connexion ne répond pas. Réessaie plus tard.');
    }, 18000);
    try {
      await loadPeer();
      if (stamp !== serial) return;
      const target = 'zenlox25-' + code;
      const p = new window.Peer(creator ? target : 'zenlox-guest-' + randomId(20), {
        debug: 0,
        secure: true,
      });
      peer = p;
      p.on('error', (e) => {
        if (serial !== stamp || active) return;
        stop(
          e.type === 'peer-unavailable'
            ? 'Salon introuvable. Ton ami doit être dans le même monde, avec son salon ouvert.'
            : e.type === 'unavailable-id'
              ? 'Ce salon est déjà ouvert.'
              : 'Service duo indisponible sur ce réseau.',
        );
      });
      p.on('open', () => {
        if (serial !== stamp) return;
        if (creator) {
          clearTimeout(timeout);
          $('partyButton').textContent = 'Salon';
          if ($('partyStatus')) menu();
          else toast('Salon prêt. Ouvre Salon pour inviter ton ami.');
        } else {
          const c = p.connect(target, { reliable: true, serialization: 'json' });
          if (c) watch(c, stamp);
          else stop('Ce salon ne répond pas.');
        }
      });
      p.on('connection', (c) => {
        if (!creator || !/^zenlox-guest-[A-HJ-NP-Z2-9]{20}$/.test(c.peer)) {
          c.close();
          return;
        }
        watch(c, stamp);
      });
    } catch {
      if (serial === stamp) stop('Le service duo n’a pas pu démarrer. Vérifie ta connexion.');
    }
  }
  function menu() {
    if (turn) {
      open(
        '<p>Joueur ' +
          turn +
          ' · les deux joueurs font le même parcours à tour de rôle.</p><button class="accept" id="resumeLocal">Reprendre</button><button id="leaveRace">Quitter le duel</button>',
        'Duel sur cet appareil',
      );
      $('resumeLocal').onclick = () => dlg.close();
      $('leaveRace').onclick = leaveLocal;
    } else if (active) {
      open(
        '<p id="partyStatus">Duo en direct · ' +
          (friend ? alias(friend) : 'Ton ami') +
          '</p><div class="two" id="phrases"></div><div class="dialogGrid" id="contact"></div><button id="leave">Quitter le duo</button>',
        'Messages rapides',
      );
      phrases.forEach((v, i) => {
        const b = document.createElement('button');
        b.textContent = v;
        b.onclick = () => {
          send({ k: 'say', i });
          dlg.close();
          toast('Toi · ' + v);
        };
        $('phrases').append(b);
      });
      if (!friend) {
        if (pending) {
          $('contact').innerHTML =
            '<p>Enregistrer cet ami sur cet appareil ?</p><div class="two"><button class="accept" id="yes">Accepter</button><button id="no">Refuser</button></div>';
          $('yes').onclick = () => {
            const token = randomId(22);
            send({ k: 'ok', token });
            onFriend(token);
          };
          $('no').onclick = () => {
            send({ k: 'no' });
            pending = false;
            outbound = false;
            menu();
          };
        } else {
          $('contact').innerHTML = '<button id="addFriend"></button>';
          $('addFriend').textContent = outbound ? 'Demande envoyée' : 'Ajouter en ami';
          $('addFriend').disabled = outbound || contacts().length >= 20;
          $('addFriend').onclick = () => {
            outbound = true;
            send({ k: 'add' });
            menu();
          };
        }
      }
      $('leave').onclick = () => {
        send({ k: 'bye' });
        stop();
        dlg.close();
      };
    } else if (code) {
      const roomReady = host && peer?.open;
      open(
        '<p id="partyStatus"></p><div class="dialogGrid" id="out"></div><button id="cancel">Fermer le salon</button>',
        'Salon privé',
      );
      $('partyStatus').textContent = roomReady
        ? friend
          ? 'En attente de ' + alias(friend) + '.'
          : 'Laisse ce monde ouvert. Donne le code ou le lien à ton ami.'
        : 'Connexion en cours…';
      if (roomReady && !friend) {
        const u = new URL(location.href);
        const hash = new URLSearchParams(u.hash.slice(1));
        hash.set('duo', code);
        u.hash = hash.toString();
        $('out').innerHTML =
          '<div id="roomCode"></div><button class="accept" id="copyInvite">Copier le lien</button><input id="inviteURL" aria-label="Lien d’invitation" readonly>';
        $('roomCode').textContent = code;
        $('inviteURL').value = u.href;
        $('copyInvite').onclick = async () => {
          try {
            await navigator.clipboard.writeText(u.href);
            status('Lien copié. Garde ce monde ouvert.');
          } catch {
            $('inviteURL').select();
            status('Copie le lien sélectionné.');
          }
        };
      }
      $('cancel').onclick = () => {
        stop();
        dlg.close();
      };
    } else {
      open(
        '<p>La partie redémarre sans pouvoirs. En ligne, invite seulement un ami que tu connais. La connexion PeerJS peut lui révéler ton adresse IP. Aucun micro ni caméra.</p><button id="createRoom" class="accept">Créer un salon en ligne</button><label>Code d’invitation<input id="joinCode" maxlength="10" autocomplete="off" autocapitalize="characters" placeholder="10 caractères"></label><button id="join">Rejoindre</button><p id="partyStatus" role="status"></p><div class="dialogGrid" id="friends"></div>',
        'Jouer en duo',
      );
      if (opt.sky) {
        const same = document.createElement('button');
        same.textContent = 'À tour de rôle sur cet appareil';
        same.id = 'sameDevice';
        same.onclick = () => {
          clearHash();
          localRound(1);
        };
        $('createRoom').before(same);
      }
      $('createRoom').onclick = () => connect(randomId(10), true);
      if (valid(invite)) {
        $('joinCode').value = invite;
        $('join').className = 'accept';
        $('createRoom').className = '';
      }
      $('join').onclick = () => connect($('joinCode').value.trim().toUpperCase(), false);
      const friends = contacts();
      if (friends.length) {
        $('friends').innerHTML =
          '<p>Amis sur cet appareil · ouvrez le même monde. L’un ouvre le duo, l’autre le rejoint.</p>';
        for (const f of friends) {
          const row = document.createElement('div');
          row.className = 'two';
          const play = document.createElement('button');
          play.textContent = (f.owner ? 'Ouvrir · ' : 'Rejoindre · ') + alias(f.id);
          play.onclick = () => connect(f.id, f.owner, true);
          const remove = document.createElement('button');
          remove.textContent = 'Retirer';
          remove.onclick = () => {
            if (remove.dataset.sure !== '1') {
              remove.textContent = 'Confirmer ?';
              remove.dataset.sure = '1';
              return;
            }
            ZenKit.put(
              'zenPairs',
              contacts().filter((t) => t.id !== f.id),
            );
            menu();
          };
          row.append(play, remove);
          $('friends').append(row);
        }
      }
    }
  }
  function tick(dt, skate, started) {
    if (turn) {
      if (!started) return;
      timeline += dt;
      if (turn === 1) {
        const a = player.position;
        if (tape.length < 12000 && (!tape.length || timeline - tape.at(-1)[0] > 0.065))
          tape.push([timeline, [a.x, a.y, a.z, player.rotation.y]]);
      } else if (tape.length) {
        while (readAt < tape.length - 1 && tape[readAt + 1][0] <= timeline) readAt++;
        remote.move(tape[readAt][1], false);
        remote.tick(dt);
      }
      return;
    }
    if (!active) return;
    remote.tick(dt);
    elapsed += dt;
    runTime += dt;
    if (elapsed < 1 / 15) return;
    elapsed = 0;
    if (performance.now() - lastSeen > 45000) {
      stop('Connexion interrompue.');
      return;
    }
    const a = player.position;
    if (link?.dataChannel?.bufferedAmount > 16000) return;
    send({
      k: 'pos',
      v: [a.x, a.y, a.z, player.rotation.y % (Math.PI * 2)].map((n) => Math.round(n * 100) / 100),
      s: !!skate,
    });
  }
  addEventListener('pagehide', () => {
    if (peer || code) {
      send({ k: 'bye' });
      stop();
    }
  });
  return {
    menu,
    tick,
    style(){send({k:'style',c:[local.shirt,local.skin,local.pants],walk:ZenProfile.getWalk()});},
    get localGame() {
      return turn !== 0;
    },
    strike() {
      if (active && opt.battle) send({ k: 'pulse' });
    },
    collect(i) {
      send({ k: 'egg', i });
    },
    beat(t) {
      if (active && opt.battle) {
        send({ k: 'out' });
        return true;
      }
      if (turn) return localFinish(t);
      send({ k: 'finish', t });
      return false;
    },
  };
}
