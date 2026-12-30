let cx = 0, cy = 0;
PTC.animation('bloom', {
  duration: 1.8,
  setup(env) {
    cx = env.P.reduce((s, p) => s + p.hx, 0) / env.P.length;
    cy = env.P.reduce((s, p) => s + p.hy, 0) / env.P.length;
    const order = env.P.map(p => p.lum).sort((a, b) => a - b);
    for (const p of env.P)
      p.band = p.lum <= order[Math.floor(order.length / 3)] ? 0 : p.lum <= order[Math.floor(order.length * 2 / 3)] ? 1 : 2;
  },
  frame(p, env) {
    const from = [0, 0.18, 0.4][p.band], to = [0.42, 0.7, 1][p.band];
    const u = Math.min(1, Math.max(0, (env.t - from) / (to - from)));
    let e = env.ease(u);
    if (p.band === 1) e = 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2);   // soft overshoot
    p.x = cx + (p.hx - cx) * e; p.y = cy + (p.hy - cy) * e;
    p.alpha = Math.min(1, u * 3);
    p.scale = p.band === 2 ? 0.4 + 0.6 * env.ease(u) : 1;
  }
});
