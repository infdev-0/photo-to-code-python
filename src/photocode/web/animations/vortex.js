PTC.animation('vortex', {
  duration: 2.6,
  setup(env) {
    const cx = env.width / 2, cy = env.height / 2;
    for (const p of env.P) {
      p.rad = Math.hypot(p.hx - cx, p.hy - cy);
      p.ang = Math.atan2(p.hy - cy, p.hx - cx);
      p.delay = 0.3 * p.rad / env.size;              // inner detail locks first
      p.twist = 0; p.spin = 0;
    }
  },
  frame(p, env) {
    const cx = env.width / 2, cy = env.height / 2;
    const rest = Math.pow(1 - env.progress(p.delay), 3);
    const R = p.rad + env.size * 1.15 * rest;
    let a = p.ang + rest * (4 + p.rad * 0.012) * (1 + 6 / Math.sqrt(R + 1));
    const q = env.pointer;
    const near = env.t === 1 && q && Math.hypot(p.hx - q.x, p.hy - q.y) < env.size * 0.18;
    p.spin = (p.spin + ((near ? 0.21 : 0) - p.twist) * 0.08) * 0.88;   // 12 degrees
    p.twist += p.spin;
    if (Math.abs(p.twist) + Math.abs(p.spin) > 0.002) env.keep = true; else p.twist = p.spin = 0;
    if (rest === 0 && p.twist === 0) return;
    if (q && p.twist) {
      const dx = p.hx - q.x, dy = p.hy - q.y, c = Math.cos(p.twist), s = Math.sin(p.twist);
      p.x = q.x + dx * c - dy * s; p.y = q.y + dx * s + dy * c;
      return;
    }
    a += p.twist;
    p.x = cx + R * Math.cos(a); p.y = cy + R * Math.sin(a);
  }
});
