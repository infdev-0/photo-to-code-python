PTC.animation('lissajous', {
  duration: 4,
  frame(p, env) {
    const u = env.progress(p.delay), e = env.ease(u);
    const r = env.size * (0.35 + 0.3 * Math.abs(Math.cos(3 * p.phase)));   // rose curve
    const sx = env.width / 2 + r * Math.cos(p.phase), sy = env.height / 2 + r * Math.sin(p.phase);
    const a = env.size * 0.16 * Math.sin(Math.PI * e);
    p.x = sx + (p.hx - sx) * e + (u < 1 ? a * Math.sin(3 * env.TAU * e + p.phase) : 0);
    p.y = sy + (p.hy - sy) * e + (u < 1 ? a * Math.cos(2 * env.TAU * e + p.phase) : 0);
    p.alpha = Math.min(1, u * 4 + 0.15);
  }
});
