(function () {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
  const themes = [
    ['Lagon', '#9cdae9', '#b7e9ef', '#3e94a6', '#566eaf', '#c7e9db', '#fffdf3'],
    ['Soleil rose', '#ffc2a3', '#ffc7c6', '#c24e73', '#80539c', '#ffd0a4', '#fff2dd'],
    ['Galaxie', '#211839', '#594881', '#4c55a0', '#b04fb2', '#a5bafb', '#8677ad'],
  ];
  const valid = (s) =>
    typeof s === 'string' &&
    /^[012][0-9a-zA-Z_-]{3,24}$/.test(s) &&
    [...s.slice(1)].every((c) => chars.indexOf(c) < 54);
  const basic = '0ddfaEbc';
  function decode(s) {
    if (!valid(s)) return null;
    let x = 0,
      y = 0,
      cp = 0;
    let parts = [{ x, z: 0, y, w: 6, d: 6 }];
    for (let i = 1; i < s.length; i++) {
      const k = chars.indexOf(s[i]),
        dx = k % 3,
        dy = Math.floor(k / 3) % 3,
        size = Math.floor(k / 9) % 3,
        save = k >= 27 && i < s.length - 1;
      x += (dx - 1) * 2.4;
      y += (dy - 1) * 0.35;
      const goal = i === s.length - 1;
      parts.push({
        x,
        y,
        z: -5.5 * i,
        w: goal ? 6 : save ? 5 : [3.15, 4, 4.8][size],
        d: goal ? 4.8 : 4,
        cp: save ? ++cp : undefined,
        goal,
      });
    }
    return parts;
  }
  function href(s) {
    return 'sky.html?v=25#track=' + s;
  }
  function library() {
    let v = window.ZenProfile.read('zenStudio', []);
    return Array.isArray(v)
      ? v
          .filter((t) => valid(t?.s) && typeof t?.name === 'string' && typeof t?.id === 'string')
          .slice(0, 32)
      : [];
  }
  function best(s) {
    return s ? 'zenSkyCustom.' + s : 'zenSkyBest';
  }
  window.ZenCourse = { chars, themes, valid, basic, decode, href, library, best };
})();
