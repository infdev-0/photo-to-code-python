PTC.animation('ribbon', {
  duration: 2,
  frame(p, env) {
    const bands = 20, w = env.width / bands;
    const i = Math.min(bands - 1, Math.floor(p.hx / w)), mid = (i + 0.5) * w;
    const e = env.ease(env.progress(i * 0.045 * 2 / env.duration * 0.5));
    let angle = -78 * Math.PI / 180 * (1 - e);
    if (env.idle && env.t === 1) angle = 0.12 * Math.sin(env.sec * 1.1 + i * 0.7);
    const dx = p.hx - mid, f = 1000 / (1000 - dx * Math.sin(angle) * 4);
    p.x = mid + dx * Math.cos(angle) * f;
    p.y = env.height / 2 + (p.hy - env.height / 2) * f;
    p.alpha = e;
  }
});
