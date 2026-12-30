let nodes = [];
PTC.animation('constellation', {
  duration: 2.5,
  setup(env) {                                      // keep edge and contrast points
    const s = env.stride, at = new Map(env.P.map(p => [Math.round(p.hx / s) + ',' + Math.round(p.hy / s), p]));
    const score = env.P.map(p => {
      let v = 0;
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const q = at.get((Math.round(p.hx / s) + i) + ',' + (Math.round(p.hy / s) + j));
        v += q ? Math.abs(q.lum - p.lum) : 0.6;
      }
      return [v + env.rand() * 0.25, p];
    });
    nodes = score.sort((a, b) => b[0] - a[0]).slice(0, 1100).map(q => q[1]);
  },
  frame(p, env) {
    const rest = 1 - env.ease(env.progress(p.delay));
    p.x += rest * 60 * Math.cos(p.phase); p.y += rest * 60 * Math.sin(p.phase);
    p.alpha = 1 - rest;
    if (env.idle && env.t === 1) { p.x += 4 * Math.sin(env.sec * 0.9 + p.phase); p.y += 4 * Math.cos(env.sec * 1.2 + p.phase); }
    const q = env.pointer;
    let tx = 0, ty = 0;
    if (q && env.t === 1) {
      const dx = p.hx - q.x, dy = p.hy - q.y, d = Math.hypot(dx, dy) || 1;
      if (d < 110) { const pull = (55 - d) * 0.6 * (1 - d / 110); tx = dx / d * pull; ty = dy / d * pull; }
    }
    p.ux += (tx - p.ux) * 0.1; p.uy += (ty - p.uy) * 0.1;
    if (Math.abs(p.ux - tx) + Math.abs(p.uy - ty) > 0.05) env.keep = true; else { p.ux = tx; p.uy = ty; }
    p.x += p.ux; p.y += p.uy;
  },
  render(env) {
    const g = env.ctx, R = Math.max(env.stride * 2.6, 12), grid = new Map();
    for (const p of nodes) {
      const key = Math.floor(p.x / R) + ',' + Math.floor(p.y / R);
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(p);
    }
    g.lineWidth = Math.max(0.6, 0.6 * env.k);
    for (const p of nodes) {
      const i = Math.floor(p.x / R), j = Math.floor(p.y / R);
      for (let a = i; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++)
        for (const q of grid.get(a + ',' + b) || []) {
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d >= R || q.x <= p.x) continue;
          g.globalAlpha = (1 - d / R) * Math.min(p.alpha, q.alpha);
          g.strokeStyle = `rgb(${(p.r + q.r) >> 1},${(p.g + q.g) >> 1},${(p.b + q.b) >> 1})`;
          g.beginPath();
          g.moveTo(env.ox + p.x * env.k, env.oy + p.y * env.k);
          g.lineTo(env.ox + q.x * env.k, env.oy + q.y * env.k);
          g.stroke();
        }
    }
    g.globalAlpha = 1;
    for (const p of nodes) env.draw(p);
  }
});
