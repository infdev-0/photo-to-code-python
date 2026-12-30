PTC.animation('rain', {
  duration: 3.5,
  setup(env) {
    for (const p of env.P) {
      p.sy = -env.rand() * env.height - env.stride;
      p.delay = 0.3 * p.hx / env.width + 0.2 * env.rand();
    }
  },
  frame(p, env) {
    const u = env.progress(p.delay);
    p.y = p.sy + (p.hy - p.sy) * env.ease(u);
    p.alpha = Math.min(1, u * 4);
    if (env.style === 'text' && u < 0.9)
      p.show = env.P[Math.floor(env.sec * 12 + p.phase * 9) % env.P.length].glyph;
  }
});
