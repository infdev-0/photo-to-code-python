// curl of psi = sin(ax)cos(by): divergence free
const curl = (x, y, t) => [-Math.sin(x * 0.021 + t) * Math.sin(y * 0.017 - t),
                           -Math.cos(x * 0.021 + t) * Math.cos(y * 0.017 - t)];
let lastPointer = null, sweep = [0, 0];
PTC.animation('flowfield', {
  duration: 3.2,
  before(env) {
    const q = env.pointer;
    sweep = q && lastPointer ? [q.x - lastPointer.x, q.y - lastPointer.y] : [0, 0];
    lastPointer = q && {...q};
  },
  frame(p, env) {
    const e = env.ease(env.progress(p.delay * 0.6));
    const [fx, fy] = curl(p.hx, p.hy, env.idle ? env.sec * 0.5 : 0);
    let x = p.hx + fx * 90 * (1 - e), y = p.hy + fy * 90 * (1 - e);
    p.alpha = Math.min(1, e * 2 + 0.05);
    if (env.idle && env.t === 1) { x += fx * 4 * (0.3 + p.lum); y += fy * 4 * (0.3 + p.lum); }
    const q = env.pointer;
    if (q && env.t === 1) {
      const near = 1 - Math.hypot(p.hx + p.ux - q.x, p.hy + p.uy - q.y) / (env.size * 0.16);
      if (near > 0) { p.vx += sweep[0] * near * 0.5; p.vy += sweep[1] * near * 0.5; }
    }
    p.vx = (p.vx - p.ux * 0.06) * 0.84; p.vy = (p.vy - p.uy * 0.06) * 0.84;
    p.ux += p.vx; p.uy += p.vy;
    if (Math.abs(p.ux) + Math.abs(p.uy) + Math.abs(p.vx) + Math.abs(p.vy) > 0.05) env.keep = true;
    else p.ux = p.uy = p.vx = p.vy = 0;
    p.x = x + p.ux; p.y = y + p.uy;
  }
});
