// Solis. Local units are metres, the flight path heads toward negative Z.
export function makeCity(T, scene, camera) {
  let randSeed = 5457;
  const rand = () => {
    randSeed = (Math.imul(randSeed, 1664525) + 1013904223) | 0;
    return (randSeed >>> 0) / 4294967296;
  };
  const v = (x, y, z) => new T.Vector3(x, y, z);
  const texture = (w, h, paint) => {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    paint(el.getContext('2d'), w, h);
    const tex = new T.CanvasTexture(el);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  };
  const makeBasic = (c) => new T.MeshBasicMaterial({ color: c });
  // Distant sky. Bake wisps once to keep the mobile render pass inexpensive.
  const grid = Float32Array.from({ length: 256 * 256 }, rand);
  const smooth = (x) => x * x * (3 - 2 * x);
  function n(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      a = smooth(x - i),
      b = smooth(y - j);
    const q = (j & 255) * 256,
      r = ((j + 1) & 255) * 256;
    const c = i & 255,
      d = (i + 1) & 255;
    return (
      (grid[q + c] * (1 - a) + grid[q + d] * a) * (1 - b) + (grid[r + c] * (1 - a) + grid[r + d] * a) * b
    );
  }
  const cap = (x) => Math.max(0, Math.min(x, 1));
  const mix = (a, b, t) => a + (b - a) * t;
  const skytex = texture(1536, 432, (ctx, w, h) => {
    const im = ctx.createImageData(w, h),
      pixels = im.data;
    const stops = [
      [-0.42, [33, 39, 74]],
      [-0.1, [137, 111, 163]],
      [0.015, [255, 175, 139]],
      [0.11, [255, 188, 144]],
      [0.21, [255, 144, 133]],
      [0.34, [201, 119, 164]],
      [0.49, [108, 99, 168]],
      [0.7, [63, 72, 148]],
      [1, [20, 35, 89]],
    ];
    for (let y = 0; y < h; y++) {
      const alt = 1.0 - (y / h) * 1.42;
      let j = 1;
      while (stops[j][0] < alt && j < stops.length - 1) j++;
      const [a, A] = stops[j - 1],
        [b, B] = stops[j];
      const base = A.map((u, k) => mix(u, B[k], (alt - a) / (b - a)));
      for (let x = 0; x < w; x++) {
        const yaw = (x / w - 0.5) * Math.PI * 2;
        const sx = 200 + 52 * yaw,
          sy = 100 + alt * 101;
        const cloud =
          n(sx * 0.18, sy * 0.8) * 0.49 +
          n(sx * 0.35, sy * 1.35) * 0.24 +
          n(sx * 0.77, sy * 3.4) * 0.17 +
          n(sx * 2, sy * 6.8) * 0.1;
        const opacity = cap((cloud - 0.51) * 5) * cap((alt + 0.03) * 4.5) * cap((0.99 - alt) * 3.1);
        const halo = Math.exp(-Math.hypot((yaw - 0.065) * 1.05, (alt - 0.122) * 1.45) * 4);
        const t = (y * w + x) * 4;
        const fac = smooth(cap((cloud - 0.55) / 0.2));
        const hi = cap(1.35 - alt * 1.6);
        for (let k = 0; k < 3; k++) {
          const tint = mix([255, 184, 158][k], [94, 65, 136][k], fac) * hi + [110, 86, 163][k] * (1 - hi);
          pixels[t + k] = mix(base[k], tint, opacity * 0.84) + halo * [163, 79, 23][k];
        }
        pixels[t + 3] = 255;
      }
    }
    ctx.putImageData(im, 0, 0);
  });
  const sky = new T.Mesh(
    new T.SphereGeometry(640, 36, 22),
    new T.ShaderMaterial({
      vertexShader: `varying vec3 eye;void main(){eye=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 eye; uniform sampler2D skytex;
    void main(){vec3 d=normalize(eye);float angle=atan(d.x,-d.z);vec2 uv=vec2(.5+angle/6.2831853,clamp((d.y+.42)/1.42,.001,.999));
    vec3 col=texture2D(skytex,uv).rgb;vec3 sun=normalize(vec3(.065,.122,-1.));float t=length(d-sun);
    float disc=1.-smoothstep(.050,.052,t);
    col=mix(col,vec3(1.,.992,.81),disc);
    col+=vec3(.32,.23,.09)*exp(-t*14.);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
    }`,
      uniforms: { skytex: { value: skytex } },
      side: T.BackSide,
      depthWrite: false,
      depthTest: false,
    }),
  );
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  scene.add(sky);
  scene.fog = new T.FogExp2(0xde8e9f, 0.0066);
  scene.background = new T.Color(0xe69497);
  const hemi = new T.HemisphereLight(0xfff0ee, 0x806295, 1.95);
  const rim = new T.DirectionalLight(0xffb36e, 3.8);
  rim.position.set(1, 2, -3);
  const key = new T.DirectionalLight(0xffebdc, 2);
  key.position.set(4, 6, 6);
  const bounce = new T.DirectionalLight(0x56baff, 1.4);
  bounce.position.set(-5, 0.8, 2);
  scene.add(hemi, rim, key, bounce);
  const boxGeo = new T.BoxGeometry(1, 1, 1),
    batch = new Map(),
    obj = new T.Object3D();
  const solid = makeBasic(0xffffff);
  function block(x, y, z, w, h, d, c, mat = solid, rot = 0) {
    if (!batch.has(mat)) batch.set(mat, []);
    batch.get(mat).push([x, y, z, w, h, d, c, rot]);
  }
  function finish() {
    for (const [mat, list] of batch) {
      const mesh = new T.InstancedMesh(boxGeo, mat, list.length);
      list.forEach(([x, y, z, w, h, d, c, rot], i) => {
        obj.position.set(x, y, z);
        obj.rotation.set(0, rot, 0);
        obj.scale.set(w, h, d);
        obj.updateMatrix();
        mesh.setMatrixAt(i, obj.matrix);
        mesh.setColorAt(i, new T.Color(c));
      });
      mesh.computeBoundingSphere();
      scene.add(mesh);
    }
  }
  function facade(type) {
    const tex = texture(384, 1024, (ctx, w, h) => {
      const palette = [
        ['#514580', '#182a57', '#ffb77c'],
        ['#285779', '#172345', '#73e2fc'],
        ['#70506c', '#211f3c', '#ffc98c'],
        ['#4d4772', '#272448', '#ffa5a1'],
      ][type];
      const draw = (c, x, y, w, h) => {
        ctx.fillStyle = c;
        ctx.fillRect(x, y, w, h);
      };
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, palette[0]);
      bg.addColorStop(1, palette[1]);
      draw(bg, 0, 0, w, h);
      for (let i = 0; i < 32; i++) {
        const row = rand() < 0.22;
        for (let j = 0; j < 12; j++) {
          const x = j * 32,
            y = i * 32;
          const bright = rand() < (row ? 0.52 : 0.14);
          if (bright) {
            draw(rand() < 0.22 ? '#fff5cd' : palette[2], x + 2, y + 4, 28, 21);
            draw('#32164450', x + 2, y + 4, 28, 3 + rand() * 12);
          } else {
            draw(rand() > 0.5 ? '#a1beff21' : '#050c233d', x + 2, y + 4, 28, 22);
            if (rand() < 0.5) draw('#ffc29323', x + 2, y + 5, 28, 5);
          }
          if (rand() < 0.54) draw('#182342a6', x + 2, y + 22, rand() * 25, 5);
        }
        draw('#0c152fa9', 0, i * 32 + 27, w, 5);
        if (type === 1 || type === 3) draw('#ffd4ed40', 0, i * 32 + 27, w, 1.8);
        if (type === 2 && i % 5 === 0) draw('#512f50', 0, i * 32, w, 12);
      }
      for (let j = 0; j <= 12; j++) {
        draw('#191738ac', j * 32, 0, 2, h);
        if (type === 1 && j % 3 === 0) draw('#9ec8ea60', j * 32, 0, 5, h);
      }
      const glow = ctx.createLinearGradient(0, 0, 0, h);
      glow.addColorStop(0, '#ffb39848');
      glow.addColorStop(0.38, '#88469c00');
      glow.addColorStop(1, '#0e133b90');
      draw(glow, 0, 0, w, h);
    });
    tex.anisotropy = 4;
    return new T.MeshBasicMaterial({ map: tex });
  }
  const glass = [0, 1, 2, 3].map(facade);
  const beacons = [], roofs = [];
  function tower(x, z, w, d, top, layer) {
    const bottom = -47,
      type = Math.floor(rand() * 4);
    const warm = rand() < 0.48;
    const tint =
      z < -740
        ? warm
          ? 0xff94ae
          : 0xc2b0ff
        : z < -520
          ? warm
            ? 0xf9cb94
            : 0x9be2fc
          : z < -230
            ? warm
              ? 0x88fada
              : 0x92c9ff
            : warm
              ? 0xd4e3ff
              : 0xffe6dc;
    roofs.push({x,z,w,d,top:top+0.45});
    const colors = [0xff9d55, 0x51e9ec, 0xff6490, 0xffcf70];
    const c = colors[type],
      h = top - bottom;
    block(x, top - h / 2, z, w, h, d, tint, glass[type]);
    const face = x - Math.sign(x) * (w * 0.5 + 0.04);
    block(x, top + 0.13, z, w + 0.28, 0.44, d + 0.28, 0x34446a);
    block(x, top + 0.43, z, w - 0.6, 0.2, d - 0.6, 0x514666);
    if (layer > 1) return;
    if (rand() > 0.4) {
      const a = rand() * 6 + 2;
      roofs.push({x,z,w:w*.67,d:d*.64,top:top+a+0.4});
      block(x, top + a / 2, z, w * 0.65, a, d * 0.62, 0x45496f);
      block(x, top + a, z, w * 0.66, 0.2, d * 0.63, 0xe29d89);
      if (rand() > 0.44) {
        block(x, top + a + 3.1, z, 0.17, 6.2, 0.17, 0x20203b);
        beacons.push([x, top + a + 6.2, z]);
      }
    }
    if (!layer) {
      for (const sign of [-1, 1]) {
        block(face, top - h * 0.5, z + sign * d * 0.46, 0.38, h, 0.5, 0x273150);
        block(face - Math.sign(x) * 0.2, top - h * 0.15, z + sign * d * 0.46, 0.16, h * 0.3, 0.16, c);
      }
      if (type % 2) {
        for (let i = 0; i < 3; i++)
          block(x, top - 1.3 - i * 1.35, z, w + 0.4, 0.38, d + 0.4, i === 1 ? 0x1b2445 : c);
      }
      if (rand() > 0.45) {
        block(face, top - 9, z - 0.8, 0.6, 13, 3.3, 0x171a39);
        for (let j = 0; j < 7; j++)
          block(face - Math.sign(x) * 0.35, top - 4 - j * 1.6, z - 0.8, 0.16, 0.67, j % 2 ? 1.26 : 2.55, c);
      }
      if (type === 0) block(face - Math.sign(x) * 0.08, top - h / 2, z, 1.1, h, 1.2, 0x1a234d);
    }
  }
  for (const s of [-1, 1]) {
    for (let layer = 0; layer < 5; layer++) {
      const step = layer > 2 ? 25 : 20;
      for (let z = 70; z > -1330; z -= step) {
        let max = layer === 0 ? 36 : layer === 1 ? 56 : 90;
        const height = rand() * max + (layer === 0 ? 1 : layer === 1 ? -6 : -10);
        tower(
          s * (26 + layer * 21 + rand() * 4),
          z + rand() * 3,
          12 + rand() * 6,
          step - 3 - rand() * 3,
          height,
          layer,
        );
      }
    }
    for (let i = 0; i < 27; i++) {
      const x = s * (25 + rand() * 85),
        z = -i * 42 + 20;
      const top = 30 + rand() * 50;
      roofs.push({x,z,w:8,d:10,top:top+6.3});
      block(x, top / 2 - 21, z, 8, top + 42, 10, 0x24386c);
      block(x, top + 3, z, 3, 6, 6, 0x38376c);
      block(x, top + 6, z, 3, 0.4, 6, 0xff9c6f);
    }
  }
  for (let i = -1; i < 51; i++) {
    const z = -i * 22;
    for (const side of [-1, 1]) {
      const x = side * 16.8;
      block(x, -5, z, 0.24, 16, 0.22, 0x3e527e);
      block(x - side * 0.8, 3, z, 1.8, 0.26, 0.4, 0xf5c1a8);
      block(x - side * 1.55, 3, z, 0.29, 0.26, 0.44, 0x74ffec);
      block(side * 16, -12.1, z, 3.2, 0.64, 22, 0x414769);
      block(side * 14.5, -11.72, z, 0.22, 0.07, 21.7, 0x65efec);
      block(side * 11, -11.9, z, 0.15, 0.08, 18, 0xffeba1);
      for (let k = 0; k < 3; k++) block(side * 5, -11.92, z + k * 7, 0.16, 0.06, 3.5, 0x9ca6c8);
    }
  }
  block(0, -12.47, -535, 246, 0.65, 1150, 0x1b2840);
  block(0, -12.3, -535, 38, 0.62, 1150, 0x202b4d);
  block(0, -12, -535, 0.4, 0.14, 1150, 0xffb56f);
  // Overhead rail lines and trees on the green avenue leave clearance for the flight path.
  for (const z of [-242, -295, -443, -579, -721, -817]) {
    block(0, 30, z, 48, 1.3, 4, 0x263953);
    for (const s of [-1, 1]) {
      block(0, 30.65, z + s * 1.95, 48, 0.26, 0.12, 0xffc767);
      block(16 * s, 9, z, 1.35, 42, 3, 0x334366);
      block(16 * s, 22, z + 1.55, 0.62, 14, 0.15, 0x6ef9ff);
    }
  }
  for (const s of [-1, 1])
    for (let z = -238; z > -515; z -= 9) {
      block(s * 15.3, -9.6, z, 0.41, 4.6, 0.41, 0x715658);
      block(s * 15.3, -6.8, z, 3.8, 3.5, 3.6, 0x256775);
      block(s * 15.3, -5, z, 2.7, 1.64, 2.7, 0x53a290);
    }
  // Rooftop launch pad, markings and skyway lights.
  block(0, -6, 9, 24, 11.86, 31, 0xb6bacb, glass[1]);
  block(0, -0.17, 9, 24.5, 0.32, 31.5, 0x323d61);
  block(0, -0.012, 8, 23.4, 0.02, 30.5, 0x424d72);
  for (const s of [-1, 1]) {
    block(11.9 * s, 0.16, 9, 0.56, 0.45, 31.4, 0x262a4c);
    block(11.9 * s, 0.41, 9, 0.4, 0.06, 31.4, 0xffb865);
    for (let i = -1; i < 5; i++) {
      block(11.8 * s, 0.78, i * 5, 0.44, 1.12, 0.46, 0x2d3051);
      block(11.8 * s, 1.4, i * 5, 0.4, 0.22, 0.4, 0xffdc89);
    }
    block(s * 7.7, 0.01, -6.47, 8.52, 0.04, 0.37, 0xffb356);
    for (let i = 0; i < 6; i++)
      block(s * (4.75 + i * 0.76), 0.018, -5.95, 0.27, 0.03, 0.62, 0xffcc79, Math.PI * 0.2);
  }
  for (let i = -4; i <= 4; i++) block(i * 2.7, 0.003, 8, 0.022, 0.012, 30, 0x2a3451);
  for (let i = -2; i < 9; i++) block(0, 0.003, i * 2.8, 23, 0.012, 0.024, 0x2a3451);
  const circle = (r, w, y, c) => {
    const o = new T.Mesh(new T.RingGeometry(r - w, r, 96), makeBasic(c));
    o.rotation.x = -Math.PI * 0.5;
    o.position.set(0, y, 0);
    scene.add(o);
  };
  circle(3.66, 3.65, 0.014, 0x283557);
  circle(3.62, 0.08, 0.019, 0x70edee);
  circle(3.82, 0.028, 0.02, 0xffcf82);
  circle(2.94, 0.014, 0.021, 0xb9c4e6);
  for (const s of [-1, 1]) block(s * 0.47, 0.025, -2.36, 0.18, 0.014, 1.21, 0xaef4f1, -s * 0.85);
  for (let i = 0; i < beacons.length; i++) block(...beacons[i], 0.26, 0.29, 0.26, 0xff424d);
  finish();
  // Air traffic outside the route.
  const traffic = new T.InstancedMesh(boxGeo, solid, 44);
  const cars = Array.from({ length: 44 }, (_, i) => ({
    x: rand() * 220 - 110,
    y: 16 + rand() * 23,
    z: -i * 22 - 20,
    speed: (i % 2 ? 1 : -1) * (8 + rand() * 14),
  }));
  cars.forEach((car, i) => traffic.setColorAt(i, new T.Color(i % 3 ? 0xffce8a : 0x82eafc)));
  traffic.frustumCulled = false;
  scene.add(traffic);
  function updateCity(t) {
    sky.position.copy(camera.position);
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      obj.position.set(((((car.x + t * car.speed + 110) % 220) + 220) % 220) - 110, car.y, car.z);
      obj.scale.set(2.9, 0.13, 0.16);
      obj.rotation.set(0, 0, 0);
      obj.updateMatrix();
      traffic.setMatrixAt(i, obj.matrix);
    }
    traffic.instanceMatrix.needsUpdate = true;
  }
  updateCity.freeFloor = (x,z) => {
    let floor = Math.abs(x) <= 12.15 && z >= -6.7 && z <= 24.7 ? 0 : -11.89;
    for (const r of roofs)
      if (Math.abs(x-r.x) <= r.w*.5+.5 && Math.abs(z-r.z) <= r.d*.5+.5) floor = Math.max(floor,r.top);
    return floor;
  };
  return updateCity;
}
