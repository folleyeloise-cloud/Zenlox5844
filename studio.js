'use strict';
const $ = (id) => document.getElementById(id),
  C = ZenCourse,
  chars = C.chars;
const presets = ['0ddfaEbc', '1edFcbJfde', '2daFc4Mcb6eEda'];
const args = new URLSearchParams(location.hash.slice(1));
const initial = C.library().find((t) => t.id === args.get('edit'));
let s = initial?.s || (C.valid(args.get('track')) ? args.get('track') : presets[0]),
  id = initial?.id || '',
  at = 1,
  stack = [],
  hits = [];
$('title').value = initial?.name || 'Mon parcours';
const ctx = $('view').getContext('2d');
function draw() {
  const parts = C.decode(s),
    theme = C.themes[+s[0]],
    width = $('view').clientWidth,
    h = $('view').clientHeight;
  const ratio = Math.min(2, devicePixelRatio);
  $('view').width = width * ratio;
  $('view').height = h * ratio;
  ctx.scale(ratio, ratio);
  let grad = ctx.createLinearGradient(0, 0, width, h);
  grad.addColorStop(0, theme[2]);
  grad.addColorStop(1, theme[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, h);
  ctx.fillStyle = theme[6];
  ctx.globalAlpha = 0.52;
  for (let i = 0; i < 11; i++) {
    ctx.beginPath();
    ctx.ellipse((i * 163) % width, (i * 71) % h, width * 0.087, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const pts = parts.map((p, i) => [i * 5 + p.x * 0.18, -i * 1.9 + p.x * 0.68 - p.y * 1.1]);
  const minY = Math.min(...pts.map((p) => p[1])),
    maxY = Math.max(...pts.map((p) => p[1]));
  const scale = Math.min((width - 18) / (pts.at(-1)[0] + 7), (h - 38) / (maxY - minY + 5));
  hits = pts.map(([x, y]) => [
    width / 2 + (x - pts.at(-1)[0] / 2) * scale,
    h / 2 + (y - (minY + maxY) / 2) * scale + 5,
  ]);
  ctx.beginPath();
  hits.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffffb0';
  ctx.setLineDash([6, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = hits.length - 1; i >= 0; i--) {
    const [x, y] = hits[i],
      p = parts[i],
      w = scale * p.d * 0.44,
      d = scale * p.w * 0.32;
    const path = (v) => {
      ctx.beginPath();
      ctx.moveTo(x - w, y + v);
      ctx.lineTo(x + 0.45 * w, y - d + v);
      ctx.lineTo(x + w, y + v);
      ctx.lineTo(x - 0.45 * w, y + d + v);
      ctx.closePath();
    };
    path(scale * 0.58);
    ctx.fillStyle = theme[i % 2 ? 3 : 4];
    ctx.fill();
    path(0);
    ctx.fillStyle = p.goal ? '#ffd665' : p.cp ? '#7bffb5' : i === at ? '#ffffff' : theme[5];
    ctx.fill();
    if (i === at) {
      ctx.strokeStyle = '#143146';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (!i || p.goal || p.cp || i === at) {
      const label = !i ? 'Départ' : p.goal ? 'Arrivée' : i === at ? String(i) : '✓';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      const l = ctx.measureText(label).width + 11,
        tx = Math.min(width - l / 2 - 3, Math.max(l / 2 + 3, x)),
        ty = Math.max(14, y - d - 12);
      ctx.fillStyle = '#132937';
      ctx.beginPath();
      ctx.roundRect(tx - l / 2, ty - 10, l, 18, 6);
      ctx.fill();
      ctx.fillStyle = 'white';
      ctx.fillText(label, tx, ty + 3);
    }
  }
}
function message(m) {
  $('msg').textContent = m;
}
function set(code, pos = at) {
  if (!C.valid(code)) return;
  stack.push([s, at]);
  if (stack.length > 50) stack.shift();
  s = code;
  at = pos;
  render();
}
function adjust(f, v) {
  const k = chars.indexOf(s[at]);
  set(s.slice(0, at) + chars[k + (v - (Math.floor(k / f) % 3)) * f] + s.slice(at + 1));
}
for (const [key, f, labels] of [
  ['turn', 1, ['Gauche', 'Tout droit', 'Droite']],
  ['height', 3, ['Descendre', 'À plat', 'Monter']],
  ['width', 9, ['Étroite', 'Moyenne', 'Large']],
]) {
  labels.forEach((v, i) => {
    const b = document.createElement('button');
    b.textContent = v;
    b.dataset.factor = f;
    b.dataset.value = i;
    b.onclick = () => adjust(f, i);
    $(key).append(b);
  });
}
function render() {
  at = Math.min(s.length - 1, Math.max(1, at));
  const k = chars.indexOf(s[at]),
    end = at === s.length - 1;
  for (const b of document.querySelectorAll('[data-factor]')) {
    b.setAttribute(
      'aria-pressed',
      String(Math.floor(k / Number(b.dataset.factor)) % 3 === +b.dataset.value),
    );
    b.disabled = b.dataset.factor === '9' && (end || k >= 27);
  }
  $('which').textContent = (end ? 'Arrivée' : 'Plateforme') + ' · ' + at + ' / ' + (s.length - 1);
  $('point').disabled = end;
  $('point').setAttribute('aria-pressed', String(k >= 27 && !end));
  $('point').textContent = end
    ? 'Arrivée automatique'
    : k >= 27
      ? '✓ Point de reprise'
      : 'Ajouter un point de reprise';
  $('prev').disabled = at === 1;
  $('next').disabled = end;
  $('plus').disabled = s.length >= 25;
  $('minus').disabled = s.length <= 4;
  $('undo').disabled = !stack.length;
  $('theme').value = s[0];
  $('copyArea').hidden = true;
  $('test').href = C.href(s);
  message('');
  draw();
}
$('view').onclick = (e) => {
  const r = $('view').getBoundingClientRect();
  const d = hits.map(([x, y], i) =>
    i ? Math.hypot(e.clientX - r.left - x, e.clientY - r.top - y) : Infinity,
  );
  at = d.indexOf(Math.min(...d));
  render();
};
$('prev').onclick = () => {
  at--;
  render();
};
$('next').onclick = () => {
  at++;
  render();
};
$('minus').onclick = () => set(s.slice(0, at) + s.slice(at + 1));
$('plus').onclick = () => set(s.slice(0, at + 1) + 'd' + s.slice(at + 1), at + 1);
$('point').onclick = () => {
  let k = chars.indexOf(s[at]);
  set(s.slice(0, at) + chars[k >= 27 ? k - 27 : k + 27] + s.slice(at + 1));
};
$('theme').onchange = () => set($('theme').value + s.slice(1));
$('undo').onclick = () => {
  if (stack.length) {
    [s, at] = stack.pop();
    render();
  }
};
Array.from($('presets').children).forEach(
  (b, i) =>
    (b.onclick = () => {
      id = '';
      set(presets[i], 1);
      $('title').value = C.themes[i][0];
    }),
);
function save(copy) {
  let tracks = C.library();
  if (!copy && id) tracks = tracks.filter((t) => t.id !== id);
  if (tracks.length >= 32) {
    message('32 parcours enregistrés. Supprime une création pour faire de la place.');
    return;
  }
  let name = $('title').value.trim().slice(0, 28) || 'Mon parcours';
  const nextId = copy || !id ? crypto.randomUUID() : id;
  if (!ZenKit.put('zenStudio', [{ s, id: nextId, name }, ...tracks])) {
    message('Stockage indisponible.');
    return;
  }
  id = nextId;
  list();
  message('Parcours enregistré dans Mes jeux.');
}
$('keep').onclick = () => save(false);
$('saveAs').onclick = () => save(true);
$('share').onclick = async () => {
  const url = new URL(C.href(s), location.href).href;
  $('copyArea').hidden = false;
  $('copyBox').value = url;
  try {
    await navigator.clipboard.writeText(url);
    message('Lien copié. Ton ami peut jouer directement.');
  } catch {
    $('copyBox').select();
    message('Copie ce lien pour partager le parcours.');
  }
};
function list() {
  const el = $('mapList');
  el.replaceChildren();
  const tracks = C.library();
  if (!tracks.length) el.textContent = 'Enregistre ton premier parcours pour le retrouver ici.';
  tracks.forEach((t) => {
    const row = document.createElement('div');
    row.className = 'row spread mapRow';
    const name = document.createElement('b');
    name.textContent = t.name;
    const tools = document.createElement('div');
    tools.className = 'row';
    const edit = document.createElement('button');
    edit.textContent = 'Modifier';
    edit.onclick = () => {
      id = t.id;
      s = t.s;
      at = 1;
      stack = [];
      $('title').value = t.name;
      render();
      window.scrollTo(0, 0);
    };
    const play = document.createElement('a');
    play.className = 'btn';
    play.textContent = 'Jouer';
    play.href = C.href(t.s);
    const del = document.createElement('button');
    del.className = 'del';
    del.textContent = 'Supprimer';
    del.onclick = () => {
      const dialog = $('confirmRemove');
      dialog.returnValue = '';
      dialog.onclose = () => {
        if (
          dialog.returnValue === 'ok' &&
          ZenKit.put(
            'zenStudio',
            C.library().filter((m) => m.id !== t.id),
          )
        ) {
          if (t.id === id) id = '';
          list();
        }
      };
      dialog.showModal();
    };
    tools.append(play, edit, del);
    row.append(name, tools);
    el.append(row);
  });
}
addEventListener('resize', draw);
addEventListener('pageshow', list);
render();
list();
