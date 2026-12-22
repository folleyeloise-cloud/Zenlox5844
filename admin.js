'use strict';
const $ = (id) => document.getElementById(id),
  K = window.ZenKit,
  fmt = (n) => n.toLocaleString('fr-FR');
const embedded = window.parent !== window;
let last = null,
  timeout,
  prefs = K.powers(),
  loading = false;
function note(msg) {
  $('feedback').textContent = msg;
  clearTimeout(timeout);
  timeout = setTimeout(() => ($('feedback').textContent = ''), 2900);
}
function change() {
  if (embedded) window.parent.postMessage('zen-settings', location.origin);
}
function refresh() {
  try {
    const w = K.wallet();
    $('balance').textContent = fmt(w.coins);
    $('base').textContent = fmt(w.eggs.length);
    $('world').textContent = fmt(K.total());
    $('undo').disabled = !last || localStorage.getItem(last.key) !== last.after;
  } catch (e) {
    note('Sauvegarde inaccessible. Autorise le stockage dans ton navigateur.');
  }
}
function setupItem() {
  const type = $('item').value,
    egg = !['coins', 'world'].includes(type);
  const picks = egg ? [1, 5, 10, 50] : type === 'world' ? [10, 50, 100, 1000] : [100, 1000, 10000, 100000];
  $('quantity').max = egg ? 100 : type === 'world' ? 999999 : 999999999;
  $('quantity').value = picks[1];
  $('quick').replaceChildren();
  for (const n of picks) {
    const btn = document.createElement('button');
    btn.textContent = fmt(n);
    btn.type = 'button';
    btn.onclick = () => ($('quantity').value = n);
    $('quick').append(btn);
  }
  $('giveNote').textContent = egg
    ? 'Les œufs rejoignent ta base dans Steal an Egg.'
    : type === 'world'
      ? 'Ces œufs alimentent le compteur des mondes 3D.'
      : 'Tes pièces sont utilisables dans Steal an Egg.';
}
$('item').onchange = setupItem;
$('give').onsubmit = (e) => {
  e.preventDefault();
  try {
    const type = $('item').value,
      n = $('quantity').valueAsNumber;
    const [key, v] = K.grant(type, n),
      before = localStorage.getItem(key);
    if (!K.put(key, v)) throw Error('Écriture impossible sur cet appareil.');
    last = { key, before, after: JSON.stringify(v) };
    refresh();
    change();
    note('+' + fmt(n) + ' · ' + $('item').selectedOptions[0].textContent);
  } catch (e) {
    note(e.message);
  }
};
$('undo').onclick = () => {
  if (!last || localStorage.getItem(last.key) !== last.after) {
    refresh();
    note('La sauvegarde a changé entre-temps.');
    return;
  }
  if (last.before === null) localStorage.removeItem(last.key);
  else localStorage.setItem(last.key, last.before);
  last = null;
  refresh();
  change();
  note('Dernier don annulé.');
};
function render() {
  for (const id of ['fly', 'magnet', 'board']) $(id).checked = prefs[id];
  for (const key of ['speed', 'jump', 'hat', 'luck', 'strength']) {
    const labels = { none: 'Aucun', crown: 'Couronne', cap: 'Casquette', leaf: 'Pousse' };
    const values = key === 'speed' ? [1, 1.5, 2, 3] : key === 'jump' ? [1, 1.5, 2] : key === 'hat' ? Object.keys(labels) : K.multipliers;
    $(key).replaceChildren();
    for (const value of values) {
      const b = document.createElement('button');
      b.textContent = labels[value] || '×' + fmt(value);
      b.setAttribute('aria-pressed', String(prefs[key] === value));
      b.onclick = () => {
        prefs[key] = value;
        update();
        $(key).querySelector('[aria-pressed=true]').focus({ preventScroll: true });
      };
      $(key).append(b);
    }
  }
  const odds=K.luckOdds(prefs.luck);
  $('luckOdds').textContent='Légendaire '+(odds.legend*100).toLocaleString('fr-FR',{maximumFractionDigits:2})+' % · Rare '+(odds.rare*100).toLocaleString('fr-FR',{maximumFractionDigits:2})+' %';
}
function update() {
  const ok = K.put('zenSolo', prefs);
  prefs = K.powers();
  render();
  if (ok) {
    change();
    note('Réglages enregistrés.');
  } else note('Impossible d’enregistrer sur cet appareil.');
}
for (const id of ['fly', 'magnet', 'board'])
  $(id).onchange = () => {
    prefs[id] = $(id).checked;
    update();
  };
$('reset').onclick = () => {
  prefs = { ...K.powers({}), hat: prefs.hat };
  update();
};
for (const [title, href] of K.maps) $('destination').add(new Option(title, href));
$('destination').onchange = () => ($('go').href = $('destination').value);
$('destination').onchange();
if (embedded) {
  document.body.classList.add('compact');
  $('tabs').hidden = true;
  $('back').textContent = 'Reprendre ×';
  $('back').onclick = (e) => {
    e.preventDefault();
    window.parent.postMessage('zen-close', location.origin);
  };
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') $('back').click();
  });
}
function toggle(owner) {
  $('solo').hidden = owner;
  $('owner').hidden = !owner;
  $('soloTab').setAttribute('aria-pressed', String(!owner));
  $('ownerTab').setAttribute('aria-pressed', String(owner));
  $('scope').hidden = owner;
  if (owner && !loading) {
    loading = true;
    $('ownerStatus').textContent = 'Connexion à Firebase…';
    import('./owner.js?v=25').catch(() => {
      $('ownerStatus').textContent =
        'Connexion au service impossible. Les outils solo restent accessibles.';
      $('retry').hidden = false;
    });
  }
}
$('ownerTab').onclick = () => toggle(true);
$('soloTab').onclick = () => toggle(false);
$('retry').onclick = () => {
  location.hash = 'owner';
  location.reload();
};
addEventListener('storage', () => {
  refresh();
  prefs = K.powers();
  render();
});
addEventListener('pageshow', refresh);
setupItem();
refresh();
render();
if (location.hash === '#owner' && !embedded) toggle(true);
