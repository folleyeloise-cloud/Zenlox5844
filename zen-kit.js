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
    ['Steal an Egg 3D', 'worlds.html?map=eggs3d&v=28'],
    ['Solis libre', 'worlds.html?map=solis&v=28'],
    ['Skatepark', 'worlds.html?map=skate&v=28'],
    ['Strength Simulator', 'worlds.html?map=strength&v=28'],
    ['Zombie Survival', 'worlds.html?map=survival&v=28'],
    ['Battle Royale', 'worlds.html?map=battle&v=28'],
    ['Pet Simulator', 'worlds.html?map=pet&v=28'],
    ['Tycoon', 'worlds.html?map=tycoon&v=28'],
    ['Speed Simulator', 'worlds.html?map=speed&v=28'],
    ['Car Simulator', 'worlds.html?map=car&v=28'],
    ['Obby', 'sky.html?obby=1&v=28'],
    ['Mining Simulator', 'worlds.html?map=mining&v=28'],
    ['Tokyo City', 'tokyo-fixed.html?v=28'],
    ['Japan Village', 'worlds.html?map=village&v=28'],
    ['Paradise Island', 'worlds.html?map=island&v=28'],
    ['Cyber City', 'worlds.html?map=cyber&v=28'],
    ['Zombie City', 'worlds.html?map=zombie&v=28'],
    ['Voltige', 'voltige.html?v=28'],
    ['Sky Circuit', 'sky.html?v=28'],
    ['Œufs · Classique', 'index.html?v=26#eggs'],
    ['Code secret', 'index.html?v=26#code'],
  ];
  window.ZenKit = { powers, put, wallet, eggs, reward, total, grant, maps, clamp };
})();
