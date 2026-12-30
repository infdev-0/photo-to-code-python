PTC.animation('halftone', {
  duration: 2.2,
  frame(p, env) {
    const e = env.ease(env.progress(p.delay));
    const ink = Math.max(1 - p.lum, p.sat);
    let r = 0.55 + 0.6 * ink;
    if (env.idle && env.t === 1) r *= 1 + 0.15 * Math.sin((p.hx + p.hy) / env.size * 4 - env.sec * env.TAU / 6.5);
    const q = env.pointer;
    if (q && env.t === 1) r = Math.hypot(p.hx - q.x, p.hy - q.y) < 90 ? 1 : r * 0.7;
    p.scale = r * e;
  }
});
