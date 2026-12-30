PTC.animation('flow', {
  duration: 3.5,
  setup(env) {
    for (const p of env.P) {
      p.sx = env.rand() * env.width; p.sy = env.rand() * env.height;
      p.bend = (env.rand() - 0.5) * 0.6;
    }
  },
  frame(p, env) {
    const e = env.ease(env.progress(p.delay));
    const arc = Math.sin(Math.PI * e) * p.bend;
    p.x = p.sx + (p.hx - p.sx) * e - (p.hy - p.sy) * arc;
    p.y = p.sy + (p.hy - p.sy) * e + (p.hx - p.sx) * arc;
    p.alpha = Math.min(1, env.sec / env.duration * 6 - p.delay * 6 + 0.1);
  }
});
