// One metre per world unit. Each road leads to the next neighbourhood.
export function districts(T, scene, cam, sun, kind) {
  const X = 500,
    Z = 500,
    step = 48;
  const solis = kind === 'solis',
    hunt = kind === 'eggs',
    quarry = kind === 'quarry',
    village = kind === 'village' || hunt,
    island = kind === 'island',
    night = kind === 'cyber',
    ruin = kind === 'zombie',
    tokyo = kind === 'tokyo';
  const streets = !village && !island && !quarry;
  const [sky, haze, ground, road, trim] = {
    solis: [0x648ddb, 0xffbb95, 0x617b96, 0x2d3f60, 0x82ffea],
    eggs: [0x57b8f1, 0xffeca9, 0x7bbf58, 0xdfb57b, 0xffe399],
    village: [0x67b9ee, 0xffedde, 0x77ae64, 0xd1ae86, 0xf6d8a1],
    island: [0x46c9ff, 0xd7f9ff, 0xf6d887, 0xe0ad71, 0xffebb2],
    tokyo: [0x81b3e8, 0xffdaca, 0x939698, 0x465269, 0xffdb91],
    cyber: [0x191442, 0x633981, 0x303457, 0x141d3b, 0x00ffdc],
    quarry: [0x4d549a, 0xf9bd93, 0x7d596b, 0xac796c, 0xffc284],
    zombie: [0x455662, 0xb2b1a0, 0x6a705e, 0x41494b, 0xf6ba46],
  }[kind];
  const names = {
    solis: ['Flèche de Solis', 'Tours jumelles', 'Jardin suspendu'],
    eggs: ['Tour des nids', 'Ferme du nord', 'Verger'],
    village: ['Sanctuaire', 'Pagode', 'Jardin des cerisiers'],
    island: ['Le grand phare', 'Port du lagon', 'Jardin des palmes'],
    tokyo: ['Tour de Tokyo', 'Gare centrale', 'Parc Sakura'],
    cyber: ['Tour plasma', 'Terminal orbital', 'Jardin néon'],
    quarry: ['Éperon de cristal', 'Ancienne carrière', 'Jardin de quartz'],
    zombie: ['Tour de guet', 'Hangar 09', 'Camp de survie'],
  }[kind];
  const stops = [
    [hunt ? 'Ma base' : 'Centre', 0, 0],
    [names[0], -312, -288],
    [names[1], 312, -288],
    ['Skatepark', -312, 336],
    [names[2], 312, 336],
  ];
  let seed = kind.charCodeAt(1) * 7739;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const choose = (a) => a[Math.floor(rand() * a.length)];
  scene.background = new T.Color(haze);
  scene.fog = new T.Fog(haze, night ? 42 : 52, night ? 131 : 154);
  scene.add(sun.target);
  sun.intensity = night ? 0.48 : 2.2;
  const hemi = scene.children.find((o) => o.isHemisphereLight);
  hemi.intensity = night ? 1.26 : 2.04;
  if (night) hemi.color.set(0xa6c7ff);
  sun.shadow.normalBias = 0.026;
  const skyG = new T.SphereGeometry(162, 32, 14),
    colors = [];
  for (let i = 0; i < skyG.attributes.position.count; i++) {
    const k = T.MathUtils.clamp(skyG.attributes.position.getY(i) / 91, 0, 1);
    const c = new T.Color(haze).lerp(new T.Color(sky), Math.sqrt(k));
    colors.push(c.r, c.g, c.b);
  }
  skyG.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const dome = new T.Mesh(
    skyG,
    new T.MeshBasicMaterial({
      side: T.BackSide,
      vertexColors: true,
      fog: false,
      toneMapped: false,
      depthWrite: false,
    }),
  );
  dome.renderOrder = -10;
  scene.add(dome);
  // Batch scenery into tiles, with cheaper unlit surfaces for lights and markings.
  const cube = new T.BoxGeometry(),
    geos = {
      box: cube,
      light: cube,
      flat: cube,
      tree: new T.DodecahedronGeometry(1, 0),
      roof: new T.CylinderGeometry(0.28, 1, 1, 4, 1, false, Math.PI / 4),
      peak: new T.ConeGeometry(1, 1, 8),
      pole: new T.CylinderGeometry(0.5, 0.5, 1, 10),
    };
  const matte = new T.MeshLambertMaterial(),
    glow = new T.MeshBasicMaterial({ toneMapped: false });
  const groups = new Map(),
    walls = [],
    tiles = [],
    wallBins = new Map(),
    ramps = [];
  function part(type, x, y, z, w, h, d, c, ry = 0, rz = 0) {
    const key = type + ':' + Math.floor((x + 120) / 96) + ':' + Math.floor((z + 168) / 96);
    if (!groups.has(key)) groups.set(key, { type, items: [] });
    groups.get(key).items.push([x, y, z, w, h, d, c, ry, rz]);
  }
  const box = (...args) => part('box', ...args);
  const lit = (...args) => part('light', ...args);
  const strip = (x, z, w, d, c, y = 0.016) => part('flat', x, y, z, w, 0.012, d, c);
  function solid(x, z, w, d, h) {
    const wall = { x, z, w: w * 0.5, d: d * 0.5, h };
    walls.push(wall);
    for (let i = Math.floor((x - w / 2 - 2) / 32); i <= Math.floor((x + w / 2 + 2) / 32); i++)
      for (let j = Math.floor((z - d / 2 - 2) / 32); j <= Math.floor((z + d / 2 + 2) / 32); j++) {
        const key = i * 64 + j;
        if (!wallBins.has(key)) wallBins.set(key, []);
        wallBins.get(key).push(wall);
      }
  }
  function build() {
    const o = new T.Object3D();
    for (const { type, items } of groups.values()) {
      const m = new T.InstancedMesh(geos[type], type === 'light' ? glow : matte, items.length);
      items.forEach(([x, y, z, w, h, d, c, ry, rz], i) => {
        o.position.set(x, y, z);
        o.rotation.set(0, ry, rz);
        o.scale.set(w, h, d);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, new T.Color(c));
      });

      m.castShadow = !['light', 'flat', 'peak'].includes(type);
      m.receiveShadow = type !== 'light';
      m.computeBoundingSphere();
      if (m.boundingSphere.radius < 220) tiles.push(m);
      scene.add(m);
    }
    groups.clear();
  }
  // The rim sits just outside the one kilometre playable square.
  part('flat', 0, -0.52, 0, 1004, 1.04, 1004, ground);
  if (island) part('flat', 0, -0.44, 0, 1450, 0.18, 1450, 0x19aec0);
  else part('flat', 0, -0.69, 0, 1450, 0.67, 1450, ground);
  for (const s of [-1, 1])
    for (let a = -550; a <= 550; a += 40) {
      const edge = s * (553 + rand() * 22),
        h = 25 + rand() * 59;
      for (const [x, z] of [
        [edge, a],
        [a, edge],
      ]) {
        if (village || island || quarry)
          part('peak', x, h * 0.5 - 7, z, 32 + rand() * 13, h, 37, village ? 0x72889a : 0x5ca694);
        else box(x, h / 2, z, 12 + rand() * 23, h, 14 + rand() * 15, night ? 0x443067 : 0x75818c);
      }
    }
  for (let x = -480; x <= 480; x += step) {
    strip(x, 0, 12, 1000, road);
    strip(0, x, 1000, 12, road, 0.023);
    for (let z = -456; z <= 456; z += step) {
      if (streets) {
        for (const side of [-1, 1]) {
          lit(x + side * 5.2, 0.032, z, 0.14, 0.018, 35, night && side < 0 ? 0xff40b0 : trim);
          lit(z, 0.038, x + side * 5.2, 35, 0.018, 0.14, night && side < 0 ? 0xff40b0 : trim);
        }
        for (let n = -12; n <= 12; n += 8) {
          lit(x, 0.033, z + n, 0.13, 0.02, 3, 0xe2dfd8);
          lit(z + n, 0.036, x, 3, 0.02, 0.13, 0xe2dfd8);
        }
        if (Math.abs(x) < 100 && Math.abs(z) < 120)
          for (let j = -4; j <= 4; j++)
            strip(x + j * 1.1, z + 17.26, 0.61, 1.94, night ? 0x787dac : 0xe9e5d7, 0.054);
      } else
        for (let s of [-1, 1]) {
          strip(x + s * 4.85, z, 0.55, 2.1, trim, 0.026);
          strip(z, x + s * 4.85, 2.1, 0.55, trim, 0.035);
        }
    }
  }
  for (const s of [-1, 1]) {
    strip(s * 495, 0, 10, 1000, road, 0.028);
    strip(0, s * 495, 1000, 10, road, 0.033);
    for (let i = -49; i <= 49; i++) {
      lit(s * 501, 0.2, i * 10, 0.42, 0.4, 9.87, i % 2 ? trim : 0x42506a);
      lit(i * 10, 0.2, s * 501, 9.87, 0.4, 0.42, i % 2 ? trim : 0x42506a);
    }
  }
  if (quarry) {
    for (let n = -1; n <= 1; n += 2) box(n * 0.72, 0.085, 0, 0.095, 0.105, 996, 0x413b58);
    for (let n = -495; n < 499; n += 2.6) box(0, 0.044, n, 2.45, 0.055, 0.33, 0x62403e);
  }
  function crystal(x, z, h) {
    for (let i = -1; i <= 1; i++) {
      const height = h * (i === 0 ? 1 : 0.64);
      part(
        'peak',
        x + i * h * 0.23,
        height * 0.5,
        z,
        h * 0.23,
        height,
        h * 0.23,
        [0x69e4ef, 0x9173e7, 0xd66ef2][i + 1],
        0,
        -i * 0.29,
      );
    }
    solid(x, z, h * 0.62, h * 0.38, h);
  }
  function tree(x, z, pink = false) {
    if (quarry) return crystal(x, z, 2.2 + rand() * 2.9);
    const h = 2.7 + rand() * 1.35;
    part('pole', x, h * 0.5, z, 0.43, h, 0.43, island ? 0x94684a : 0x66453d);
    solid(x, z, 0.5, 0.5, h);
    if (island) {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        box(
          x + Math.cos(a) * 1.24,
          h,
          z - Math.sin(a) * 1.24,
          2.88,
          0.18,
          0.77,
          i % 2 ? 0x239962 : 0x65b344,
          a,
          -0.26,
        );
      }
    } else if (!ruin) {
      const palette = night
        ? [0x3ebbd4, 0xab5afd, 0x7067f5]
        : pink
          ? [0xf98eb3, 0xffb7d1, 0xffcfda]
          : [0x368660, 0x76ad56, 0x529e66];
      for (let i = 0; i < 4; i++)
        part(
          'tree',
          x + Math.sin(2.1 * i) * 1.02,
          h + i * 0.39,
          z + Math.cos(2.1 * i) * 0.93,
          1.65,
          1.45,
          1.72,
          choose(palette),
          i,
        );
    } else {
      for (let s of [-1, 1]) box(x + s * 0.6, h - 0.25, z, 0.21, 2.12, 0.24, 0x574842, 0, -s * 0.68);
    }
  }
  function lamp(x, z) {
    const h = village ? 3.2 : 5.2;
    box(x, h / 2, z, 0.17, h, 0.17, 0x35384d);
    solid(x, z, 0.19, 0.19, h);
    if (village) {
      box(x, h, z, 1.12, 0.22, 1.12, 0x3d3442);
      lit(x, h - 0.56, z, 0.69, 0.85, 0.69, 0xff9560);
      box(x, h - 1, z, 0.82, 0.13, 0.82, 0x57344f);
    } else {
      box(x - 0.49, h, z, 1.18, 0.19, 0.36, 0x374155);
      lit(x - 0.62, h - 0.13, z, 0.91, 0.12, 0.26, night ? 0x44fff8 : 0xffe6a3);
    }
  }
  function house(x, z, levels = 1) {
    const c = island ? choose([0xeb9d64, 0x68bfa9, 0xf5c761]) : 0xf1dbb2;
    for (let i = 0; i < levels; i++) {
      let y = i * 5.2,
        w = levels > 1 ? 12 - i * 1.35 : 9,
        d = w * 0.82;
      if (!i) solid(x, z, w, d, 5.2 * levels);
      box(x, y + 1.65, z, w, 3.3, d, i ? 0xbc453a : c);
      for (let s of [-1, 1]) {
        for (let k of [-1, 1]) {
          box(x + s * (w / 2 - 0.16), y + 1.7, z + k * (d / 2 - 0.08), 0.31, 3.5, 0.34, 0x65303b);
          lit(x + s * w * 0.27, y + 1.72, z + k * (d / 2 + 0.03), w * 0.22, 1.33, 0.08, 0xffdb94);
          box(x + s * w * 0.27, y + 1.72, z + k * (d / 2 + 0.09), 0.12, 1.37, 0.13, 0x633840);
          box(x + s * (w / 2 + 0.04), y + 1.9, z + k * d * 0.23, 0.09, 1.35, 1.68, 0x644243);
        }
        box(x, y + 1.3, z + s * (d / 2 + 0.04), 1.85, 2.6, 0.1, 0x4c3738);
      }
      box(x, y + 3.3, z, w + 1, 0.32, d + 1, 0x72433c);
      part('roof', x, y + 4.32, z, (w + 2.6) * 0.71, 2.1, (d + 2.6) * 0.71, island ? 0xad6e42 : 0x334354);
      box(x, y + 3.38, z, w + 2.55, 0.18, d + 2.55, island ? 0x774632 : 0x283444);
    }
    if (levels > 1) part('pole', x, levels * 5.2 + 1.5, z, 0.24, 4, 0.24, 0xffcb65);
  }
  function tower(x, z, w, d, h) {
    if (quarry) {
      const height = 4 + rand() * 13;
      part(
        'tree',
        x,
        height * 0.3,
        z,
        w * 0.69,
        height * 0.77,
        d * 0.62,
        choose([0x795567, 0x705575, 0x945f6b, 0x4d4159]),
        rand(),
      );
      solid(x, z, w, d, height);
      part('tree', x, height * 0.77, z, w * 0.49, height * 0.54, d * 0.47, 0x885666, rand());
      if (rand() < 0.48) part('peak', x, height * 1.21, z, 1.84, height * 0.65, 2.14, 0x81d8ec);
      return;
    }
    const c = night
      ? choose([0x302a5c, 0x263953, 0x373567])
      : ruin
        ? choose([0x4d565a, 0x635e51, 0x585860])
        : choose([0x546d87, 0x926b68, 0x8792a0, 0x4e566f]);
    const color = night
      ? choose([0x4ff8ff, 0xfb3fae, 0x8367ff])
      : ruin
        ? 0x2d393e
        : choose([0xfac37d, 0xc3e6ee, 0xffda99]);
    box(x, h / 2, z, w, h, d, c);
    solid(x, z, w, d, h);
    box(x, h, z, w + 0.45, 0.45, d + 0.45, 0x2b3146);
    box(x, h + 0.92, z, w * 0.45, 1.7, d * 0.5, c);
    for (const s of [-1, 1]) {
      box(x, 1.5, z + (s * d) / 2, 2.85, 3, 0.18, 0x2c3548);
      lit(x, 3.2, z + s * (d / 2 + 0.07), 3.7, 0.26, 0.45, ruin ? 0xd4ae63 : color);
      box(x + s * (w / 2 + 0.04), 1.62, z, 0.23, 3.24, 2.85, 0x30374a);
      for (let y = 4.8; y < h - 0.5; y += night ? 4.7 : 3.85) {
        if (ruin && rand() < 0.44) continue;
        const bar = night ? 0.29 : 0.99;
        lit(x, y, z + s * (d / 2 + 0.034), w * 0.83, bar, 0.11, color);
        lit(x + s * (w / 2 + 0.034), y, z, 0.11, bar, d * 0.81, color);
      }
      for (let k of [-1, 1]) {
        box(x + s * w * 0.23, h * 0.5, z + k * (d / 2 + 0.067), 0.38, h, 0.19, c);
        box(x + s * (w / 2 + 0.06), h * 0.5, z + k * d * 0.21, 0.19, h, 0.34, c);
      }
      if (night) lit(x + s * w * 0.48, h / 2, z + d * 0.503, 0.12, h, 0.13, color);
    }
  }
  function gate(x, z) {
    const red = village ? 0xd53d2b : night ? 0x6926d5 : 0xb54b3c;
    for (const s of [-1, 1]) {
      const ox = x + s * 5.3;
      part('pole', ox, 3.6, z, 0.74, 7.2, 0.74, red);
      part('pole', ox, 0.5, z, 1.05, 1, 1.05, 0x2c3039);
      solid(ox, z, 0.9, 0.9, 7);
      lit(ox - s * 1.62, 5.1, z, 0.69, 0.97, 0.65, night ? 0x50faff : 0xffae54);
    }
    box(x, 5.85, z, 14, 0.39, 0.45, red);
    box(x, 7, z, 15.2, 0.54, 0.75, red);
    box(x, 7.4, z, 15.8, 0.4, 1.2, 0x313344);
    box(x, 6.42, z, 1.05, 1.34, 0.83, 0x302c40);
    lit(x, 6.42, z + 0.444, 0.63, 0.94, 0.06, 0xffbd63);
  }
  function landmark(x, z) {
    if (quarry) return crystal(x, z, 26);
    if (village) {
      house(x, z, 3);
      gate(x, z + 13);
      return;
    }
    if (island) {
      for (let i = 0; i < 6; i++)
        part('pole', x, i * 3.1 + 1.55, z, 6 - i * 0.46, 3.1, 6 - i * 0.46, i % 2 ? 0xe45146 : 0xfef5e0);
      solid(x, z, 5.7, 5.7, 22);
      part('pole', x, 18.75, z, 6, 0.45, 6, 0x353c59);
      lit(x, 20, z, 2.8, 2.1, 2.8, 0xffdc86);
      part('peak', x, 22, z, 3, 2.3, 3, 0xb63b32);
      return;
    }
    const c = night ? 0x8c4ee1 : ruin ? 0x656456 : 0xe24534,
      h = ruin ? 12 : 26;
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        box(x + s * 4.3, h / 2, z + k * 5, 1.45, h + 1, 1.45, c, 0, s * 0.175);
        solid(x + s * 5.6, z + k * 5, 3.2, 1.6, h);
        for (let i = 0; i < 5; i++)
          box(x + s * (6.4 - i * 0.9), (i * h) / 5 + h / 10, z + k * 5, 1.9, 0.45, 1.9, 0xffdeba);
      }
    for (const s of [-1, 1])
      for (let i = 1; i < 5; i++) box(x, (h * i) / 5, z + s * 5, 12 - i * 1.5, 0.4, 0.7, c);
    box(x, h, z, 11, 3, 12, c);
    lit(x, h + 0.3, z, 11.25, 1.23, 12.25, night ? 0x52e6f4 : 0xffbd72);
    part('peak', x, h + 7, z, 3.32, 14, 3.32, c);
    part('pole', x, h + 14, z, 0.44, 9, 0.44, 0xd3cdd5);
    lit(x, h + 18.56, z, 0.69, 0.62, 0.69, 0xff4945);
  }
  function ramp(x, z, sign = 1, length = 8, height = 1.95) {
    const w = 4.6,
      shape = new T.Shape();
    shape.moveTo(-length / 2, 0);
    for (let i = 1; i <= 16; i++) shape.lineTo(-length / 2 + (length * i) / 16, height * (i / 16) ** 2);
    shape.lineTo(length / 2, 0);
    shape.closePath();
    const geo = new T.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color: night ? 0x8870c7 : 0x778698 }));
    m.position.set(x + (sign * w) / 2, 0.046, z);
    m.rotation.y = (-sign * Math.PI) / 2;
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    lit(x, height + 0.075, z + sign * length * 0.5, w, 0.09, 0.13, night ? 0x63ffe9 : 0xffbe56);
    ramps.push({ x, z, sign, w, length, height });
  }
  for (let x = -456; x <= 456; x += 48)
    for (let z = -456; z <= 456; z += 48) {
      const park = (x === -312 && z === 312) || (x === -72 && z === 72) || (x === 408 && z === -408),
        garden = (x === 312 && z === 312) || (x === 72 && z === 72);
      for (const s of [-1, 1]) {
        if (!island) lamp(x + 15.4 * s, z + 15.4);
        if (!park) tree(x + s * 14.75, z - 14.65, village || tokyo);
      }
      if (park) {
        strip(x, z, 34, 32, night ? 0x515079 : 0xadb5bd, 0.023);
        for (const s of [-1, 1]) {
          ramp(x - 9, z + s * 10, s, 8, 2.4);
          ramp(x + 9, z + s * 10, s, 8, 2.4);
          strip(x + s * 5, z, 0.27, 30, trim, 0.04);
        }
        ramp(x, z, -1, 9, 2.8);
        for (let k of [-1, 1]) {
          for (let offset of [-12, 0, 12]) box(x + k * 17, 1.35, z + offset, 0.15, 2.7, 0.15, 0x25394f);
          lit(x + k * 17, 2.64, z, 0.19, 0.15, 24, k > 0 ? 0xffab43 : 0x60ffe1);
          lit(x + k * 17, 0.22, z, 0.23, 0.35, 24, 0x354763);
          box(x + k * 4, 4.7, z + 15, 0.22, 9.4, 0.22, 0x314560);
        }
        box(x, 8.35, z + 15, 12, 2.12, 0.42, 0x132937);
        for (let i = -5; i <= 5; i++)
          lit(
            x + i,
            8.35,
            z + 15.25,
            0.68,
            0.44 + Math.sin(i * 1.7) * 0.32,
            0.08,
            i % 2 ? 0x60ffe1 : 0xffae51,
          );
        lit(x, 7.44, z + 15, 12, 0.12, 0.48, 0xffb53f);
      } else if (garden) {
        for (let i = -1; i <= 1; i++) for (let j of [-10, -5, 5, 10]) tree(x + j, z + i * 9, true);
        if (village) gate(x, z + 12);
        if (ruin) for (let j of [-12, 12]) (box(x + j, 1, z, 4, 2, 2, 0x7d6947), solid(x + j, z, 4, 2, 2));
      } else if (x === -312 && z === -312) landmark(x, z);
      else if (x === 312 && z === -312) {
        if (village) house(x, z, 5);
        else if (island) {
          house(x - 9, z);
          house(x + 9, z);
          for (let i = -1; i <= 1; i++) tree(x + i * 5, z + 9);
        } else {
          for (let s of [-1, 1]) tower(x + s * 10, z, 9, 21, night ? 27 : 13);
          box(x, 10.75, z, 22, 3, 16, 0x334359);
          lit(x, 11, z + 8.05, 23, 0.9, 0.15, night ? 0x8dffee : 0xf19146);
        }
      } else {
        for (let dx of [-8, 8])
          for (let dz of [-8, 8]) {
            const px = x + dx,
              pz = z + dz;
            if (!solis && rand() < (island ? 0.53 : village ? 0.27 : 0.16)) {
              tree(px, pz, village);
              tree(px + 4, pz + 3, village);
              continue;
            }
            if (island || village) house(px, pz);
            else
              tower(
                px,
                pz,
                10 + rand() * 2,
                10 + rand() * 2,
                solis ? 16 + rand() * 29 : ruin ? 6 + rand() * 10 : 8 + rand() * (night ? 32 : 22),
              );
          }
      }
    }
  for (const s of [-1, 1]) {
    if (!quarry) ramp(0, s * 36, s);
    ramp(48 * s, -72 * s, -s);
    ramp(-96 * s, 119 * s, s);
    if ((village && !hunt) || night) for (const z of [16, 84, 135, 236, 346, 430]) gate(0, s * z);
    for (let i = 1; i <= 4; i++) for (let k of [-1, 1]) ramp(96 * i * s, k * (96 * i + 23), k);
  }
  build();
  // Resolve against solids one axis at a time so a rider can slide along the wall.
  function move(p, dx, dz) {
    const parts = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.48));
    for (let i = 0; i < parts; i++) {
      const nearby = wallBins.get(Math.floor(p.x / 32) * 64 + Math.floor(p.z / 32)) || [];
      let nx = T.MathUtils.clamp(p.x + dx / parts, -X, X);
      for (const a of nearby)
        if (dx && p.y < a.h && Math.abs(nx - a.x) < a.w + 0.4599 && Math.abs(p.z - a.z) < a.d + 0.4599)
          nx = a.x + (p.x < a.x ? -1 : 1) * (a.w + 0.46);
      p.x = nx;
      let nz = T.MathUtils.clamp(p.z + dz / parts, -Z, Z);
      for (const a of nearby)
        if (dz && p.y < a.h && Math.abs(nz - a.z) < a.d + 0.4599 && Math.abs(p.x - a.x) < a.w + 0.4599)
          nz = a.z + (p.z < a.z ? -1 : 1) * (a.d + 0.46);
      p.z = nz;
    }
  }
  function floor(p) {
    for (const a of ramps) {
      if (Math.abs(p.x - a.x) > a.w * 0.5 || Math.abs(p.z - a.z) > a.length * 0.5) continue;
      return 0.046 + a.height * (0.5 + (a.sign * (p.z - a.z)) / a.length) ** 2;
    }
    const nearby = wallBins.get(Math.floor(p.x / 32) * 64 + Math.floor(p.z / 32)) || [];
    let roof = 0.038;
    for (const a of nearby)
      if (
        a.w > 1 &&
        p.y >= a.h - 0.04 &&
        Math.abs(p.x - a.x) < a.w + 0.45 &&
        Math.abs(p.z - a.z) < a.d + 0.45
      )
        roof = Math.max(roof, a.h + 0.03);
    return roof;
  }
  // Keep the near side of a building between the camera and its normal trailing point.
  const focus = new T.Vector3(),
    desired = new T.Vector3(),
    ray = new T.Ray(),
    hit = new T.Vector3();
  const obstacles = walls
    .filter((a) => a.w > 0.6)
    .map(
      (a) =>
        new T.Box3(
          new T.Vector3(a.x - a.w - 0.15, -1, a.z - a.d - 0.15),
          new T.Vector3(a.x + a.w + 0.15, a.h + 0.2, a.z + a.d + 0.15),
        ),
    );
  let lastCell = '',
    nearbyBlocks = [];
  function follow(p, yaw, pitch, dt) {
    const cell = Math.floor(p.x / 12) + ',' + Math.floor(p.z / 12);
    if (cell !== lastCell) {
      lastCell = cell;
      nearbyBlocks = obstacles.filter((b) => b.distanceToPoint(p) < 50);
      for (const m of tiles) {
        const b = m.boundingSphere;
        m.visible = (b.center.x - p.x) ** 2 + (b.center.z - p.z) ** 2 < (174 + b.radius) ** 2;
      }
    }
    focus.set(p.x, p.y + 1.25, p.z);
    desired.set(
      p.x + Math.sin(yaw) * 8 * Math.cos(pitch),
      p.y + 1.25 + 8 * Math.sin(pitch),
      p.z + Math.cos(yaw) * 8 * Math.cos(pitch),
    );
    cam.position.lerp(desired, 1 - Math.exp(-dt * 9));
    ray.origin.copy(focus);
    ray.direction.subVectors(cam.position, focus).normalize();
    let dist = cam.position.distanceTo(focus);
    for (const b of nearbyBlocks)
      if (ray.intersectBox(b, hit)) dist = Math.min(dist, Math.max(0.24, focus.distanceTo(hit) - 0.24));
    ray.at(dist, cam.position);
    if (dist < 2.8) cam.position.y += 2.8 - dist;
    cam.lookAt(focus);
    dome.position.copy(cam.position);
    // Snap the moving shadow volume to a small grid to limit shimmer.
    const sx = Math.round(p.x / 2) * 2,
      sz = Math.round(p.z / 2) * 2;
    sun.target.position.set(sx, 0, sz);
    sun.position.set(sx + 30, 50, sz + 20);
    updateMap(dt, p, yaw);
  }
  // Coordinates are shared by both players, including the indexes sent on collection.
  const spots = [];
  if (!hunt) {
    for (let x = -480; x <= 480; x += 96)
      for (let z = -480; z <= 480; z += 96) {
        if (x || z) spots.push([x + (z % 192 === 0 ? 2.45 : -2.45), z + 3.3]);
      }
    for (let x of [-72, 72]) for (let z of [-144, -48, 0, 48, 144]) spots.push([x, z]);
    for (let z of [-122, -71, -14, 18, 71, 122]) spots.push([0, z]);
    for (let s of [-1, 1]) for (let i = -9; i <= 9; i++) spots.push([s * 495, i * 48]);
  }
  function collectibles() {
    const geo = new T.SphereGeometry(0.39, 12, 9);
    const mat = new T.MeshStandardMaterial({
      color: 0xffbd2b,
      emissive: 0xd36806,
      emissiveIntensity: 0.46,
      metalness: 0.22,
      roughness: 0.34,
    });
    return spots.map(([x, z]) => {
      const e = new T.Mesh(geo, mat);
      e.scale.y = 1.35;
      e.position.set(x, floor({ x, z }) + 0.55, z);
      scene.add(e);
      return e;
    });
  }
  let mapClock = 0,
    eggs = [],
    mini;
  function draw(canvas, p, yaw, big = false) {
    const ctx = canvas.getContext('2d');
    const zoom = big ? canvas.width / 1100 : canvas.width / 150;
    const x0 = big ? 0 : p.x,
      z0 = big ? 0 : p.z;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#102232';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(zoom, 0, 0, zoom, canvas.width / 2 - x0 * zoom, canvas.height / 2 - z0 * zoom);
    ctx.fillStyle = night ? '#333551' : island ? '#826c54' : '#27444a';
    ctx.fillRect(-X, -Z, 2 * X, 2 * Z);
    ctx.fillStyle = '#587383';
    for (let i = -10; i <= 10; i++) {
      ctx.fillRect(i * step - 5, -Z, 10, 2 * Z);
      ctx.fillRect(-X, i * step - 5, 2 * X, 10);
    }
    ctx.strokeStyle = '#587383';
    ctx.lineWidth = 7;
    ctx.strokeRect(-495, -495, 990, 990);
    ctx.fillStyle = '#ffcb53';
    for (let e of eggs)
      if (e.visible) {
        ctx.beginPath();
        ctx.arc(e.position.x, e.position.z, big ? 6 : 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < stops.length; i++) {
      const [, x, z] = stops[i];
      if (!big && Math.hypot(x - p.x, z - p.z) < 15) continue;
      ctx.fillStyle = '#9ff7d5';
      ctx.beginPath();
      ctx.arc(x, z, big ? 41 : 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#13233b';
      ctx.font = big ? 'bold 57px system-ui' : 'bold 12px system-ui';
      ctx.fillText(String(i + 1), x, z - 0.5);
    }
    ctx.save();
    ctx.translate(p.x, p.z);
    ctx.rotate(-yaw);
    if (big) ctx.scale(3.1, 3.1);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#112237';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(8, 8);
    ctx.lineTo(0, 5);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  function updateMap(dt, p, yaw) {
    if (!mini || (mapClock -= dt) > 0) return;
    mapClock = 0.1;
    draw(mini, p, yaw);
  }
  function attach(items, p, playerYaw, play, travel) {
    eggs = items;
    const button = document.createElement('button');
    button.id = 'cityMap';
    button.setAttribute('aria-label', 'Ouvrir la carte');
    button.innerHTML = '<canvas width="234" height="234"></canvas><span>Carte</span>';
    mini = button.firstElementChild;
    document.body.append(button);
    button.onclick = () => {
      play.open(
        '<div class="mapGrid"><canvas id="atlas" width="660" height="660"></canvas><div id="stops"></div></div><p>La flèche indique ta position et les points jaunes indiquent les œufs. Choisis un lieu pour t’y téléporter.</p>',
        'Carte · 1 km × 1 km',
      );
      draw(document.getElementById('atlas'), p, playerYaw(), true);
      stops.forEach(([name, x, z], i) => {
        const b = document.createElement('button');
        b.textContent = i + 1 + ' · ' + name;
        b.onclick = () => {
          travel(x, z);
          mapClock = 0;
          document.getElementById('zenMenu').close();
        };
        document.getElementById('stops').append(b);
      });
    };
  }
  function anchor(p, dx, dz, side, out) {
    let best = Infinity;
    for (const a of walls) {
      if (a.w < 3 || a.h < 11) continue;
      const x = a.x - p.x,
        z = a.z - p.z;
      if (Math.abs(x) > 62 || Math.abs(z) > 62) continue;
      const ahead = x * dx + z * dz,
        across = (z * dx - x * dz) * side;
      if (ahead < 7 || ahead > 51) continue;
      const score = Math.abs(ahead - 25) + Math.abs(across - 14) * 1.4 + Math.max(0, 22 - a.h);
      if (score >= best) continue;
      best = score;
      out.set(a.x - Math.sign(x) * a.w, Math.min(a.h + 0.1, 32), a.z - Math.sign(z) * a.d);
    }
    return best < Infinity;
  }
  return { move, floor, follow, collectibles, attach, anchor };
}
