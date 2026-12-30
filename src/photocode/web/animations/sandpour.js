let poured = 0;
PTC.animation('sandpour', {
  duration: 3,
  setup(env) {
    for (const p of env.P) {
      p.delay = 0.45 * (1 - p.hy / env.height) + 0.1 * env.rand();
      p.drop = 80 + env.rand() * env.height * 0.5;
      p.drag = 1 + p.sat * 0.8;
    }
  },
  double(env) { if (env.t === 1) poured = env.sec; },
  frame(p, env) {
    const u = env.progress(p.delay);
    if (u < 0.82) p.y -= p.drop * (1 - Math.pow(u / 0.82, 1 + p.drag));
    else if (u < 1) {                                  // under-damped snap
      const v = (u - 0.82) / 0.18;
      p.y += 14 * Math.exp(-4 * v) * Math.sin(v * 9) * (1 - v);
    }
    p.alpha = Math.min(1, u * 5);
    if (!poured) return;
    const age = env.sec - poured;
    if (age > 2.6) { if (p === env.P[env.P.length - 1]) poured = 0; return; }
    env.keep = true;
    const fall = Math.min(env.height - p.hy + p.phase * 3, 260 * age * age / p.drag);
    const back = env.ease(Math.max(0, (age - 1.3) / 1.3));
    p.y = p.hy + fall * (1 - back);
    p.x = p.hx + Math.sin(p.phase * 7) * 8 * Math.min(1, age) * (1 - back);
  }
});
