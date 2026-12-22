(function () {
  const Z = window.ZenProfile;
  const multipliers=[1,2,5,10,25,50,100];
  const limits = {
    luck: multipliers,
    strength: multipliers,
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
  function luckOdds(value=powers().luck){
    const luck=multipliers.includes(value)?value:1;
    const legend=1-Math.pow(.95,luck), rarePlus=1-Math.pow(.75,luck);
    return {legend, rare:rarePlus-legend, common:1-rarePlus};
  }
  function eggTier(luck=powers().luck, random=Math.random){
    const o=luckOdds(luck), r=random();
    return r<o.legend?2:r<o.legend+o.rare?1:0;
  }
  function petPick(indices,luck=powers().luck,random=Math.random){
    const n=multipliers.includes(luck)?luck:1;
    const choices=indices.map(i=>[i,i===5?n:i===4?Math.sqrt(n):1]);
    let v=random()*choices.reduce((a,b)=>a+b[1],0);
    for(const [i,w] of choices){v-=w;if(v<0)return i}
    return choices.at(-1)?.[0]??0;
  }
  function motionBoost(strength=powers().strength){return Math.min(3,Math.sqrt(multipliers.includes(strength)?strength:1))}
  function gift(){
    const now=Date.now(), last=Z.read('zenMotionGiftAt',0);
    const wait=Math.max(0,60000-(now-(Number.isFinite(last)?last:0)));
    if(wait>0)return {wait};
    const rank=eggTier(), amount=[5,25,100][rank];
    const gained=reward(amount);
    if(gained<=0)return {error:'Solde plein ou sauvegarde indisponible.'};
    put('zenMotionGiftAt',now);
    return {rank,amount:gained};
  }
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
    ['Motion Park','motion.html?v=5'],
    ['Éditeur de carte','motion-editor.html?v=2'],
    ['Steal an Egg 3D', 'worlds.html?map=eggs3d&v=33'],
    ['Solis libre', 'worlds.html?map=solis&v=33'],
    ['Skatepark', 'worlds.html?map=skate&v=33'],
    ['Strength Simulator', 'worlds.html?map=strength&v=33'],
    ['Zombie Survival', 'worlds.html?map=survival&v=33'],
    ['Battle Royale', 'worlds.html?map=battle&v=33'],
    ['Pet Simulator', 'worlds.html?map=pet&v=33'],
    ['Tycoon', 'worlds.html?map=tycoon&v=33'],
    ['Speed Simulator', 'worlds.html?map=speed&v=33'],
    ['Car Simulator', 'worlds.html?map=car&v=33'],
    ['Obby', 'sky.html?obby=1&v=33'],
    ['Mining Simulator', 'worlds.html?map=mining&v=33'],
    ['Tokyo City', 'tokyo-fixed.html?v=33'],
    ['Japan Village', 'worlds.html?map=village&v=33'],
    ['Paradise Island', 'worlds.html?map=island&v=33'],
    ['Cyber City', 'worlds.html?map=cyber&v=33'],
    ['Zombie City', 'worlds.html?map=zombie&v=33'],
    ['Voltige', 'voltige.html?v=33'],
    ['Sky Circuit', 'sky.html?v=33'],
    ['Œufs · Classique', 'index.html?v=33#eggs'],
    ['Code secret', 'index.html?v=33#code'],
  ];
  window.ZenKit = { powers, put, wallet, eggs, reward, total, grant, maps, clamp, multipliers, luckOdds, eggTier, petPick, motionBoost, gift };
})();
