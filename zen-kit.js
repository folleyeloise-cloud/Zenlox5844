(function () {
  const Z = window.ZenProfile;
  const limits = {
    speed: [1, 1.5, 2, 3],
    jump: [1, 1.5, 2],
    hat: ['none', 'crown', 'cap', 'leaf'],
    magnet: [false, true],
    board: [false, true],
    fly: [false, true],
  };
  const clamp = (v, max = 999999999) => (Number.isSafeInteger(v) ? Math.max(0, Math.min(v, max)) : 0);
  function powers(p = Z.read('zenSolo', {})) {
    return Object.fromEntries(
      Object.entries(limits).map(([k, a]) => [k, a.includes(p?.[k]) ? p[k] : a[0]]),
    );
  }
  function put(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch {
      return false;
    }
  }
  function wallet() {
    let v = Z.read('zenEgg', { coins: 100, eggs: [] });
    if (!Number.isSafeInteger(v?.coins) || !Array.isArray(v.eggs))
      throw Error('Sauvegarde illisible. Aucun changement appliqué.');
    return v;
  }
  const eggs = ['🥚 Commun', '✨ Rare', '💎 Légendaire'];
  function reward(amount) {
    try {
      const w = wallet();
      const before = w.coins;
      w.coins = clamp(w.coins + amount);
      return put('zenEgg', w) ? w.coins - before : 0;
    } catch {
      return 0;
    }
  }
  function total() {
    return clamp(Z.read('zenWorldEggs', 0));
  }
  function grant(type, n) {
    const w = wallet(),
      items = { coins: 999999999, world: 999999, common: 100, rare: 100, legend: 100 };
    if (!Number.isSafeInteger(n) || n < 1 || n > items[type] || !Object.hasOwn(items, type))
      throw Error('Choisis une quantité valide.');
    if (type === 'world') {
      if (total() + n > 999999999) throw Error('Maximum atteint.');
      return ['zenWorldEggs', total() + n];
    }
    if (type === 'coins') {
      if (w.coins + n > 999999999) throw Error('Maximum de 999 999 999 ZenCoins.');
      w.coins += n;
    } else {
      if (w.eggs.length + n > 2000) throw Error('La base contient déjà trop d’œufs pour ce don.');
      w.eggs.push(...Array(n).fill(eggs[['common', 'rare', 'legend'].indexOf(type)]));
    }
    return ['zenEgg', w];
  }
  const maps = [
    ['Steal an Egg 3D', 'worlds.html?map=eggs3d&v=26'],
    ['Solis libre', 'worlds.html?map=solis&v=26'],
    ['Skatepark', 'worlds.html?map=skate&v=26'],
    ['Strength Simulator', 'worlds.html?map=strength&v=26'],
    ['Zombie Survival', 'worlds.html?map=survival&v=26'],
    ['Battle Royale', 'worlds.html?map=battle&v=26'],
    ['Pet Simulator', 'worlds.html?map=pet&v=26'],
    ['Tycoon', 'worlds.html?map=tycoon&v=26'],
    ['Speed Simulator', 'worlds.html?map=speed&v=26'],
    ['Car Simulator', 'worlds.html?map=car&v=26'],
    ['Obby', 'sky.html?obby=1&v=26'],
    ['Mining Simulator', 'worlds.html?map=mining&v=26'],
    ['Tokyo City', 'tokyo-fixed.html?v=26'],
    ['Japan Village', 'worlds.html?map=village&v=26'],
    ['Paradise Island', 'worlds.html?map=island&v=26'],
    ['Cyber City', 'worlds.html?map=cyber&v=26'],
    ['Zombie City', 'worlds.html?map=zombie&v=26'],
    ['Voltige', 'voltige.html?v=26'],
    ['Sky Circuit', 'sky.html?v=26'],
    ['Œufs · Classique', 'index.html?v=26#eggs'],
    ['Code secret', 'index.html?v=26#code'],
  ];
  window.ZenKit = { powers, put, wallet, eggs, reward, total, grant, maps, clamp };
})();
