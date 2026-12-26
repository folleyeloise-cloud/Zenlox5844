import { assembly, ROTOR } from './voltige-rotor.js?v=1';
// Character rigs. Local +Z points towards the visor.
export function actors(T, scene) {
  const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  const dark = '#151b34',
    blue = '#304bc9',
    cobalt = '#213581',
    carbon = '#303959',
    reef = '#00bca3',
    jade = '#047974',
    lime = '#89fee1',
    amber = '#ff9f31',
    ice = '#e5f6ff',
    white = '#ffffff';
  const unitBox = new T.BoxGeometry(1, 1, 1),
    sphere = new T.SphereGeometry(1, 20, 12),
    materials = new Map();
  function material(c) {
    if (!materials.has(c)) {
      const m =
        c[0] === '!'
          ? new T.MeshBasicMaterial({ color: c.slice(1) })
          : new T.MeshStandardMaterial({ color: c, roughness: 0.43, metalness: 0.18 });
      materials.set(c, m);
    }
    return materials.get(c);
  }
  function part(parent, geo, c, x, y, z, w = 1, h = 1, d = 1) {
    const m = new T.Mesh(geo, material(c));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  const box = (p, c, x, y, z, w, h, d) => part(p, unitBox, c, x, y, z, w, h, d);
  const oval = (p, c, x, y, z, w, h, d) => part(p, sphere, c, x, y, z, w, h, d);
  const ring = (p, c, x, y, z, r, thick) => part(p, new T.TorusGeometry(r, thick, 8, 36), c, x, y, z);
  function shell(g, c, rows, n = 12) {
    const pos = [],
      idx = [];
    for (let i = 0; i < rows.length; i++) {
      const [y, rx, rz, oz = 0] = rows[i];
      for (let j = 0; j < n; j++) {
        const a = ((j + 0.5) / n) * Math.PI * 2;
        pos.push(Math.sin(a) * rx, y, Math.cos(a) * rz + oz);
        if (i > 0) {
          const u = (i - 1) * n + j,
            v = (i - 1) * n + ((j + 1) % n);
          idx.push(u, v, u + n, u + n, v, v + n);
        }
      }
    }
    const s = (rows.length - 1) * n;
    for (let i = 1; i < n - 1; i++) idx.push(0, i + 1, i, s, s + i, s + i + 1);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return part(g, geo, c, 0, 0, 0);
  }
  // Merge rigid panels per joint, keeping glow surfaces separate.
  const coat = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.18, roughness: 0.51 });
  const lit = new T.MeshBasicMaterial({ vertexColors: true });
  function batch(g) {
    for (const child of g.children.slice()) if (child.isGroup) batch(child);
    for (const unlit of [false, true]) {
      const list = g.children.filter((m) => m.isMesh && !!m.material.isMeshBasicMaterial === unlit);
      if (list.length < 2) continue;
      const pos = [],
        normal = [],
        color = [],
        idx = [];
      for (const m of list) {
        const off = pos.length / 3,
          geo = m.geometry;
        m.updateMatrix();
        const n = new T.Matrix3().getNormalMatrix(m.matrix),
          p = vec();
        for (let i = 0; i < geo.attributes.position.count; i++) {
          p.fromBufferAttribute(geo.attributes.position, i).applyMatrix4(m.matrix);
          pos.push(p.x, p.y, p.z);
          p.fromBufferAttribute(geo.attributes.normal, i).applyNormalMatrix(n);
          normal.push(p.x, p.y, p.z);
          const c = m.material.color;
          color.push(c.r, c.g, c.b);
        }
        if (geo.index) for (const i of geo.index.array) idx.push(i + off);
        else for (let i = 0; i < geo.attributes.position.count; i++) idx.push(i + off);
        g.remove(m);
      }
      const merged = new T.BufferGeometry();
      for (const [key, vals] of Object.entries({ position: pos, normal, color }))
        merged.setAttribute(key, new T.Float32BufferAttribute(vals, 3));
      merged.setIndex(idx);
      g.add(new T.Mesh(merged, unlit ? lit : coat));
    }
  }
  function hero(id) {
    const heavy = id === 1, saw = id === ROTOR;
    const jade = saw ? '#5937b1' : '#047974', reef = saw ? '#9a76ff' : '#00bca3';
    const carbon = saw ? '#dddff9' : '#303959';
    const base = saw ? '#211e45' : heavy ? cobalt : dark,
      accent = saw ? '#9056ff' : heavy ? amber : reef,
      trim = saw ? '#e6ecff' : heavy ? ice : jade,
      glow = saw ? '!#cbff66' : heavy ? '!#ffcf6a' : '!#82fff1';
    const root = group(scene),
      body = group(root, 0, 1.015, 0),
      torso = group(body),
      head = group(torso, 0, 0.92, 0);
    const arm = [],
      leg = [],
      flames = [],
      scarves = [];
    const bulk = heavy ? 1.12 : 1;
    shell(torso, base, [
      [-0.095, 0.197, 0.133],
      [0.055, 0.245, 0.168],
      [0.32, 0.204, 0.155],
      [0.51, 0.31, 0.184],
      [0.62, 0.29, 0.15],
      [0.69, 0.13, 0.115],
    ]);
    shell(torso, heavy ? ice : reef, [
      [0.28, 0.218, 0.173],
      [0.372, 0.286, 0.203],
      [0.52, 0.343, 0.215],
      [0.602, 0.324, 0.183],
      [0.68, 0.145, 0.131],
    ]);
    shell(torso, carbon, [
      [0.126, 0.223, 0.165],
      [0.142, 0.232, 0.174],
      [0.263, 0.228, 0.165],
      [0.28, 0.209, 0.154],
    ]);
    shell(torso, dark, [
      [0.046, 0.253, 0.171],
      [0.066, 0.259, 0.18],
      [0.133, 0.239, 0.181],
      [0.142, 0.231, 0.173],
    ]);
    box(torso, accent, 0, 0.095, 0.17, 0.13, 0.086, 0.029);
    oval(torso, carbon, 0, 0.665, 0, 0.127, 0.158, 0.112);
    for (const s of [-1, 1]) {
      const edge = box(torso, base, s * 0.135, 0.461, 0.186, 0.265, 0.074, 0.036);
      edge.rotation.z = s * 0.48;
      edge.rotation.y = s * 0.34;
      const inset = box(torso, glow, s * 0.108, 0.432, 0.199, 0.208, 0.021, 0.033);
      inset.rotation.z = s * 0.48;
      inset.rotation.y = s * 0.34;
      const back = box(torso, glow, s * 0.119, 0.447, -0.196, 0.231, 0.031, 0.022);
      back.rotation.y = -s * 0.32;
      back.rotation.z = s * 0.47;
      box(torso, heavy ? ice : carbon, s * 0.228, 0.04, 0.034, 0.105, 0.148, 0.113);
      const shoulder = group(torso, s * (heavy ? 0.371 : 0.324), 0.537, 0),
        elbow = group(shoulder, 0, -0.335, 0),
        hand = group(elbow, 0, -0.374, 0.012);
      oval(shoulder, base, 0, -0.057, 0, 0.111 * bulk, 0.171, 0.124);
      shell(shoulder, heavy ? blue : dark, [
        [-0.343, 0.073, 0.08],
        [-0.282, 0.097, 0.097],
        [-0.124, 0.113, 0.113],
        [-0.06, 0.105, 0.112],
      ]);
      shell(shoulder, trim, [
        [-0.141, 0.135 * bulk, 0.142],
        [-0.035, 0.152 * bulk, 0.166],
        [0.065, 0.128 * bulk, 0.138],
        [0.104, 0.092, 0.102],
      ]);
      shell(shoulder, accent, [
        [-0.164, 0.127 * bulk, 0.13],
        [-0.14, 0.136 * bulk, 0.146],
        [-0.11, 0.144 * bulk, 0.151],
      ]);
      oval(elbow, carbon, 0, 0, 0, 0.087, 0.085, 0.088);
      shell(elbow, heavy ? ice : reef, [
        [-0.32, 0.069, 0.076],
        [-0.267, 0.098 * bulk, 0.097],
        [-0.088, 0.123 * bulk, 0.113],
        [-0.035, 0.09, 0.095],
      ]);
      shell(elbow, base, [
        [-0.318, 0.086, 0.094],
        [-0.25, 0.098 * bulk, 0.103],
        [-0.205, 0.11 * bulk, 0.112],
      ]);
      shell(elbow, glow, [
        [-0.278, 0.098 * bulk, 0.104],
        [-0.247, 0.101 * bulk, 0.105],
      ]);
      box(elbow, base, s * 0.091, -0.141, 0.042, 0.044, 0.177, 0.09);
      oval(hand, dark, 0, -0.008, 0, 0.085, 0.115, 0.083);
      oval(hand, carbon, -s * 0.057, 0.002, 0.049, 0.043, 0.074, 0.05);
      arm.push({ p: shoulder, e: elbow, hand, s });
      const hip = group(body, s * 0.132, -0.016, 0),
        knee = group(hip, 0, -0.449, 0.005),
        foot = group(knee, 0, -0.447, 0);
      shell(hip, base, [
        [-0.459, 0.094, 0.093],
        [-0.364, 0.126, 0.134],
        [-0.111, 0.143, 0.154],
        [0.045, 0.128, 0.145],
      ]);
      box(hip, accent, s * 0.119, -0.204, 0.013, 0.043, 0.249, 0.109).rotation.z = s * 0.06;
      if (heavy) {
        shell(hip, ice, [
          [-0.323, 0.118, 0.137],
          [-0.278, 0.136, 0.147],
          [-0.135, 0.145, 0.158],
          [-0.068, 0.14, 0.151],
        ]);
      }
      oval(knee, carbon, 0, 0, 0, 0.105, 0.11, 0.11);
      oval(knee, heavy ? amber : jade, 0, -0.018, 0.081, 0.099, 0.108, 0.054);
      shell(knee, heavy ? ice : carbon, [
        [-0.446, 0.082, 0.086],
        [-0.367, 0.098, 0.1],
        [-0.161, 0.126 * bulk, 0.133, -0.012],
        [-0.067, 0.099, 0.104],
      ]);
      shell(knee, heavy ? blue : jade, [
        [-0.413, 0.098, 0.111],
        [-0.354, 0.112, 0.12],
        [-0.24, 0.123, 0.131],
      ]);
      shell(knee, glow, [
        [-0.36, 0.113, 0.122],
        [-0.329, 0.117, 0.127],
      ]);
      shell(foot, dark, [
        [-0.098, 0.116, 0.199, 0.069],
        [-0.049, 0.119, 0.205, 0.068],
        [0.002, 0.117, 0.178, 0.065],
        [0.076, 0.103, 0.119, 0.017],
      ]);
      shell(foot, heavy ? ice : reef, [
        [-0.085, 0.121, 0.211, 0.069],
        [-0.052, 0.124, 0.213, 0.069],
      ]);
      oval(foot, heavy ? ice : carbon, 0, -0.02, 0.16, 0.107, 0.065, 0.108);
      leg.push({ hip, knee, foot, s });
    }
    let rotorPose;
    if (saw) {
      rotorPose=assembly(T,{torso,head,group,part,oval,box,ring,shell,arm});
    } else if (heavy) {
      // A sealed pilot canopy, swept stabilisers and two shoulder turbines.
      oval(head, cobalt, 0, 0.005, -0.004, 0.216, 0.247, 0.221);
      oval(head, ice, 0, 0.043, -0.021, 0.223, 0.222, 0.229);
      oval(head, '#0e2240', 0, -0.015, 0.082, 0.208, 0.173, 0.19);
      oval(head, '#19365a', 0, 0.015, 0.112, 0.198, 0.136, 0.17);
      oval(head, '!#ffc052', 0, 0.007, 0.155, 0.19, 0.021, 0.134);
      oval(head, '!#fffbdd', 0, 0.01, 0.17, 0.125, 0.01, 0.121);
      oval(head, blue, 0, -0.156, 0.128, 0.124, 0.071, 0.074);
      box(torso, carbon, 0, 0.454, -0.221, 0.362, 0.424, 0.189);
      for (const s of [-1, 1]) {
        const turbine = group(torso, s * 0.242, 0.498, -0.284);
        turbine.rotation.z = s * -0.1;
        shell(turbine, blue, [
          [-0.331, 0.126, 0.13],
          [-0.245, 0.152, 0.151],
          [0.208, 0.142, 0.146],
          [0.287, 0.118, 0.121],
        ]);
        shell(turbine, ice, [
          [-0.167, 0.165, 0.161],
          [0.098, 0.157, 0.157],
          [0.197, 0.153, 0.151],
        ]);
        shell(turbine, glow, [
          [-0.29, 0.155, 0.152],
          [-0.253, 0.159, 0.158],
        ]);
        ring(turbine, glow, 0, 0, -0.157, 0.081, 0.019);
        const wing = group(turbine, s * 0.186, 0.104, -0.055);
        wing.rotation.z = -s * 0.52;
        shell(
          wing,
          ice,
          [
            [-0.232, 0.101, 0.079],
            [-0.042, 0.149, 0.095],
            [0.399, 0.083, 0.061],
            [0.49, 0.045, 0.04],
          ],
          6,
        );
        shell(
          wing,
          amber,
          [
            [0.321, 0.1, 0.078],
            [0.45, 0.067, 0.053],
            [0.498, 0.043, 0.04],
          ],
          6,
        );
        box(wing, blue, s * 0.07, 0.038, 0, 0.143, 0.458, 0.106);
        const nozzle = group(turbine, 0, -0.316, 0);
        part(nozzle, new T.ConeGeometry(0.115, 1, 12), glow, 0, -0.5, 0).rotation.x = Math.PI;
        part(nozzle, new T.ConeGeometry(0.1, 0.62, 12), '!#fffbea', 0, -0.31, 0).rotation.x = Math.PI;
        flames.push(nozzle);
        oval(head, ice, s * 0.204, -0.025, 0, 0.047, 0.118, 0.11);
        oval(head, amber, s * 0.231, -0.022, 0, 0.028, 0.074, 0.071);
        box(head, blue, s * 0.179, 0.116, -0.073, 0.057, 0.206, 0.113).rotation.x = -0.476;
      }
    } else {
      // Hood with a continuous visor and a long asymmetric wind scarf.
      shell(
        head,
        jade,
        [
          [-0.246, 0.173, 0.166, -0.035],
          [-0.113, 0.223, 0.221, -0.026],
          [0.086, 0.225, 0.228, -0.028],
          [0.185, 0.18, 0.194, -0.019],
          [0.246, 0.103, 0.147, -0.035],
          [0.267, 0.024, 0.056, -0.046],
        ],
        18,
      );
      oval(head, dark, 0, -0.025, 0.075, 0.193, 0.191, 0.157);
      oval(head, '#183b4e', 0, 0.009, 0.103, 0.186, 0.14, 0.14);
      oval(head, '!#57f8ee', 0, 0.027, 0.136, 0.179, 0.046, 0.121);
      oval(head, '!#d5fffa', -0.031, 0.043, 0.14, 0.12, 0.009, 0.12);
      for (const s of [-1, 1]) {
        oval(head, reef, s * 0.19, -0.014, 0.05, 0.058, 0.094, 0.108);
        box(head, amber, s * 0.216, 0.038, -0.014, 0.036, 0.034, 0.158).rotation.x = -0.29;
      }
      const scarf = ring(torso, amber, 0, 0.706, 0.002, 0.162, 0.065);
      scarf.rotation.x = -Math.PI * 0.48;
      scarf.scale.x = 1.12;
      const fold = ring(torso, '#f16930', 0, 0.657, -0.002, 0.165, 0.04);
      fold.rotation.x = -Math.PI * 0.54;
      let g = group(torso, -0.153, 0.701, -0.144);
      for (let i = 0; i < 8; i++) {
        const child = group(g, 0, 0, i === 0 ? 0 : -0.123);
        box(
          child,
          i < 6 ? amber : i === 6 ? '!#fff2a1' : '#ed6530',
          0,
          0,
          -0.061,
          0.132 - i * 0.005,
          0.027,
          0.129,
        );
        scarves.push(child);
        g = child;
      }
      box(torso, dark, 0, 0.444, -0.205, 0.137, 0.261, 0.07);
      box(torso, glow, 0, 0.456, -0.251, 0.032, 0.162, 0.026);
    }
    for (const x of [-1, 1]) {
      const m = box(torso, glow, x * 0.037, 0.547, 0.222, 0.021, 0.102, 0.017);
      m.rotation.z = x * 0.49;
    }
    batch(root);
    function pose(
      t,
      { intro = false, run = 0, air = 0, swing = 0, tilt = 0, shot = 0, bank = 0, flight = 0, walk='classic', deploy=1, storm=0, roll=0 } = {},
    ) {
      const gait=window.ZenProfile?.walkPose(walk,t*12,run)||{leg:Math.sin(t*12)*.65*run,arm:Math.sin(t*12)*.64*run,sway:0,lean:.14*run,knee:.65,bob:.048};
      const breath=Math.sin(t * 2.7 + id);
      body.position.y = 1.015 + 0.009 * breath + Math.min(.09,gait.bob*.8);
      body.rotation.set(
        air * (heavy ? -0.34 : 0.08) - flight * (heavy ? 0.56 : 0.19) + swing * tilt * 0.23 - gait.lean,
        0,
        -bank * 0.27 + gait.sway,
      );
      torso.rotation.set(-0.04, gait.leg * .18 + (intro ? (heavy ? 0.15 : -0.23) : 0) - shot * 0.23, 0);
      head.rotation.set(
        -0.045 + breath * 0.017 + flight * (heavy ? 0.43 : 0.13) - swing * 0.3,
        intro ? (heavy ? 0.18 : -0.17) : bank * 0.2,
        0,
      );
      for (const { p, e, s } of arm) {
        const trigger = s === 1 ? shot : 0;
        p.rotation.set(
          -0.1 +
            gait.arm * s -
            air * 0.4 +
            flight * 0.29 +
            (s === -1 ? swing * 2.65 : 0) +
            trigger * 1.52,
          0,
          s *
            ((heavy ? 0.21 : 0.176) +
              breath * 0.025 +
              air * 0.52 +
              flight * (heavy ? -0.28 : 0.1) +
              swing * (s === -1 ? -0.61 : 0.4) -
              trigger * 0.22),
        );
        e.rotation.x = -0.22 - run * 0.39 - air * 0.18 + (s === -1 ? swing * 0.29 : 0) + trigger * 0.23;
        if (intro) {
          p.rotation.x = heavy ? 0.21 : s === 1 ? -0.03 : 0.43;
          p.rotation.z = s * (heavy ? 0.235 : s === 1 ? 0.18 : 0.47);
          e.rotation.x = heavy ? -0.41 : s === 1 ? -0.2 : -1.18;
          e.rotation.z = !heavy && s === -1 ? 0.81 : 0;
        } else e.rotation.z = 0;
      }
      for (const { hip, knee, foot, s } of leg) {
        const crouch = (s === 1 ? 0.83 : 0.25) * air;
        hip.rotation.set(
          -0.11 - gait.leg * s - crouch + swing * (s < 0 ? 0.36 : -0.27) + flight * 0.34,
          0,
          s * (0.092 + 0.12 * air),
        );
        knee.rotation.x = 0.175 + Math.max(0, gait.leg*s)*gait.knee*1.5 + crouch * 1.29 + swing * 0.32;
        foot.rotation.x = -0.06 + air * 0.38 - run * 0.16;
        if (intro) {
          hip.rotation.x = -0.13 + (heavy ? -0.12 : 0.15) * s;
          hip.rotation.z = s * (heavy ? 0.174 : 0.155);
          knee.rotation.x = 0.221;
          foot.rotation.y = 0.27 * s;
        }
      }
      if(saw)rotorPose(t,{intro,air,flight,shot,deploy,storm,roll},body);
      flames.forEach((g, i) => {
        g.visible = flight > 0.03 || air > 0.25;
        g.scale.y = (0.165 + flight * 0.68 + air * 0.23) * (0.96 + 0.09 * Math.sin(t * 36 + i * 3));
      });
      scarves.forEach((g, i) => {
        g.rotation.x = (i === 0 ? -0.24 + flight * 0.38 : 0.028) + Math.sin(t * 6 - i * 0.91) * 0.132;
        g.rotation.y = i === 0 ? (intro ? 1.22 : 0.52) : 0.085 * Math.cos(t * 4 - i * 0.64);
        g.rotation.z = 0.12 * Math.sin(t * 3 + i);
      });
    }
    return { root, pose, grip: arm[0].hand, gun: arm[1].hand };
  }
  function machine(boss = false) {
    const root = group(scene),
      fan = group(root),
      core = group(root);
    const scarlet = '!#ff365a',
      hot = '!#ffed91',
      body = '#2e2043',
      ruby = '#bd254e';
    oval(core, body, 0, 0, 0, 1.07, 0.97, 0.94);
    ring(core, ruby, 0, 0, 0.54, 0.75, 0.22);
    ring(core, scarlet, 0, 0, 0.81, 0.56, 0.11);
    oval(core, scarlet, 0, 0, 0.83, 0.44, 0.44, 0.26);
    oval(core, hot, 0, 0, 1, 0.28, 0.28, 0.108);
    for (const s of [-1, 1]) {
      const arm = group(root, s * 0.96, 0, 0);
      box(arm, body, s * 0.36, 0, -0.13, 1.25, 0.24, 0.44);
      box(arm, ruby, s * 0.42, 0.23, 0, 0.8, 0.32, 0.78).rotation.z = 0.22 * s;
      box(arm, scarlet, s * 0.39, 0.24, 0.408, 0.64, 0.06, 0.04).rotation.z = 0.22 * s;
      ring(arm, carbon, s * 0.92, 0, 0, 0.55, 0.128).rotation.x = 1.39;
      ring(arm, scarlet, s * 0.92, -0.13, 0, 0.51, 0.05).rotation.x = 1.39;
      oval(arm, body, s * 0.92, 0, 0, 0.19, 0.3, 0.2);
      if (boss) {
        box(arm, body, s * 0.92, -0.47, 0.07, 0.38, 1.61, 0.71).rotation.z = -0.42 * s;
        box(arm, scarlet, s * 0.78, -0.913, 0.1, 0.22, 0.85, 0.58).rotation.z = -0.42 * s;
      }
    }
    if (boss) {
      ring(fan, body, 0, 0, -0.49, 2.1, 0.215);
      ring(fan, scarlet, 0, 0, -0.296, 2.12, 0.071);
      for (let i = 0; i < 8; i++) {
        const petal = group(fan);
        petal.rotation.z = (i * Math.PI) / 4;
        box(petal, ruby, 0, 2.08, -0.51, 0.51, 0.68, 0.58).rotation.z = -0.48;
        box(petal, hot, 0.065, 2.22, -0.178, 0.21, 0.23, 0.052).rotation.z = -0.48;
        box(petal, body, 0, 2.61, -0.52, 0.23, 0.68, 0.5).rotation.z = -0.48;
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const blade = box(fan, ruby, 0, 0, -0.26, 0.19, 2.66, 0.22);
        blade.rotation.z = (i * Math.PI) / 4;
      }
    }
    batch(root);
    return { root, fan, core };
  }
  return { hero, machine };
}
