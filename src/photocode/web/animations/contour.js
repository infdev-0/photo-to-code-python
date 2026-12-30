let shapes = [], picked = null;
PTC.animation('contour', {
  duration: 2.8,
  setup(env) {
    shapes = (env.data.paths || []).map(([d, colour, length]) => ({path: new Path2D(d), colour, length}));
  },
  down(q, env) {
    const g = env.ctx;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    const hit = [...shapes].reverse().find(s => g.isPointInPath(s.path, q.x, q.y));
    g.restore();
    picked = hit && hit !== picked ? hit : null;
  },
  frame(p, env) {                                   // particles arrive as the outlines leave
    p.alpha = env.ease(Math.max(0, (env.t - 0.5) / 0.5));
    if (picked && env.t === 1) p.alpha = 0.25;
  },
  render(env) {
    for (const p of env.P) env.draw(p);
    const g = env.ctx;
    g.save();
    g.translate(env.ox, env.oy); g.scale(env.k, env.k);
    const n = Math.max(1, shapes.length);
    shapes.forEach((s, i) => {
      const u = env.ease(Math.min(1, Math.max(0, (env.t - 0.35 * i / n) / 0.45)));
      const fade = 1 - env.ease(Math.max(0, (env.t - 0.65) / 0.35));
      if (fade > 0.001 && u > 0) {
        g.globalAlpha = fade; g.strokeStyle = s.colour; g.lineWidth = 1.6;
        g.setLineDash([s.length, s.length]); g.lineDashOffset = s.length * (1 - u);
        g.stroke(s.path);
      }
    });
    if (picked && env.t === 1) {
      g.globalAlpha = 1; g.setLineDash([]); g.fillStyle = picked.colour; g.fill(picked.path);
    }
    g.restore();
  }
});
