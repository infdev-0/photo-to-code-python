const LAGS = [0.25, 0.18, 0.12, 0.09, 0.06];
let second = null, art = null, ghost = null, at = {x: 0, y: 0}, grab = null, trail = LAGS.map(() => ({x: 0, y: 0}));
PTC.animation('echo', {
  duration: 2.4,
  setup(env) {
    const counts = env.P.reduce((m, p) => m.set(p.colour, (m.get(p.colour) || 0) + 1), new Map());
    second = [...counts].sort((a, b) => b[1] - a[1]).map(c => c[0])[1] || env.P[0].colour;
  },
  resize(env) { art = env.layer(); ghost = env.layer(); },
  down(q) { grab = {x: q.x - at.x, y: q.y - at.y}; },
  up() { grab = null; },
  render(env) {
    const g = art.getContext('2d');
    g.clearRect(0, 0, art.width, art.height);
    for (const p of env.P) env.draw(p, g);
    const tint = ghost.getContext('2d');
    tint.clearRect(0, 0, ghost.width, ghost.height);
    tint.drawImage(art, 0, 0);
    tint.globalCompositeOperation = 'source-atop';
    tint.globalAlpha = 0.4; tint.fillStyle = second; tint.fillRect(0, 0, ghost.width, ghost.height);
    tint.globalAlpha = 1; tint.globalCompositeOperation = 'source-over';
    let x = 0, y = 0;
    if (env.t < 1) {                                   // entrance orbit
      const rest = 1 - env.ease(env.t);
      x = Math.cos(rest * env.TAU) * rest * env.width * 0.45;
      y = Math.sin(rest * env.TAU) * rest * env.height * 0.3;
    } else if (grab && env.pointer) { x = env.pointer.x - grab.x; y = env.pointer.y - grab.y; }
    else { x = at.x * 0.88; y = at.y * 0.88; }
    at = {x: Math.abs(x) < 0.3 ? 0 : x, y: Math.abs(y) < 0.3 ? 0 : y};
    if (at.x || at.y) env.keep = true;
    for (let i = trail.length - 1; i >= 0; i--) {
      const q = trail[i];
      q.x += (at.x - q.x) * LAGS[i]; q.y += (at.y - q.y) * LAGS[i];
      if (Math.hypot(at.x - q.x, at.y - q.y) < 0.5) { q.x = at.x; q.y = at.y; continue; }
      env.keep = true;
      env.ctx.globalAlpha = 0.45 - i * 0.09;
      env.ctx.drawImage(ghost, q.x * env.k, q.y * env.k);
    }
    env.ctx.globalAlpha = 1;
    env.ctx.drawImage(art, at.x * env.k, at.y * env.k);
  }
});
