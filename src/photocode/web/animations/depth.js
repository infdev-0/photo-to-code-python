let tilt = {x: 0, y: 0};
PTC.animation('depth', {
  duration: 2.2,
  setup(env) {
    const s = env.stride, at = new Map(env.P.map(p => [Math.round(p.hx / s) + ',' + Math.round(p.hy / s), p]));
    for (const p of env.P) {
      const i = Math.round(p.hx / s), j = Math.round(p.hy / s), lum = (a, b) => (at.get(a + ',' + b) || p).lum;
      p.nx = lum(i - 1, j) - lum(i + 1, j); p.ny = lum(i, j - 1) - lum(i, j + 1);
      p.z = p.lum - 0.5;
    }
  },
  before(env) {
    const q = env.pointer, clamp = v => Math.max(-1, Math.min(1, v));
    const tx = q && env.t === 1 ? clamp(q.x / env.width * 2 - 1) : 0;
    const ty = q && env.t === 1 ? clamp(q.y / env.height * 2 - 1) : 0;
    tilt.x += (tx - tilt.x) * 0.07; tilt.y += (ty - tilt.y) * 0.07;
    if (Math.abs(tx - tilt.x) + Math.abs(ty - tilt.y) > 0.002) env.keep = true; else tilt = {x: tx, y: ty};
  },
  frame(p, env) {
    const e = env.ease(env.progress(p.delay * 0.5));
    const deg = Math.PI / 18, lift = p.z * env.size * 0.45;   // 10 degrees
    const idle = env.idle && env.t === 1 ? Math.sin(env.sec * 1.1) * 0.35 : 0;
    const yaw = (tilt.x + idle) * deg + (1 - e) * 1.2, pitch = tilt.y * deg;
    p.x = env.width / 2 + (p.hx - env.width / 2) * Math.cos(yaw) + lift * Math.sin(yaw);
    p.y = env.height / 2 + (p.hy - env.height / 2) * Math.cos(pitch) + lift * Math.sin(pitch);
    p.alpha = Math.min(1, e * 2 + 0.05);
    p.boost = Math.max(0, -(p.nx * tilt.x + p.ny * tilt.y)) * 0.8;
  }
});
