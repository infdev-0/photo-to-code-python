PTC.animation('ripple', {
  duration: 2.4,
  frame(p, env) {
    const cx = env.width / 2, cy = env.height / 2;
    const d = Math.hypot(p.hx - cx, p.hy - cy);
    const u = env.progress(0.55 * d / env.size);
    p.alpha = Math.min(1, u * 3);
    if (u < 1) p.y += Math.sin(u * 12) * 14 * (1 - u) * (1 - u);
    if (env.idle && env.t === 1)
      p.scale = 1 + 0.1 * Math.sin((p.hx + p.hy) / 280 * env.TAU - env.sec * 0.9);
    for (const c of env.clicks) {
      const age = env.sec - c.sec;
      if (age > 2) continue;
      env.keep = true;
      const dx = p.hx - c.x, dy = p.hy - c.y, r = Math.hypot(dx, dy) || 1;
      const off = (r - age * env.size * 0.7) / 26;
      const amp = Math.exp(-off * off) * (1 - age / 2);
      p.x += dx / r * amp * 10; p.y += dy / r * amp * 10;
      p.boost = Math.max(p.boost, amp * 0.18);
    }
  }
});
