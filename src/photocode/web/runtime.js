/* Shared engine. Animations only move particles; drawing, input and stopping live here. */
const PTC = (() => {
  const registry = new Map();
  const TAU = Math.PI * 2;

  function bezier(x1, y1, x2, y2) {
    const at = (a, b, t) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    return u => {
      if (u <= 0) return 0;
      if (u >= 1) return 1;
      let lo = 0, hi = 1;
      for (let i = 0; i < 20; i++) {
        const mid = (lo + hi) / 2;
        if (at(x1, x2, mid) < u) lo = mid; else hi = mid;
      }
      return at(y1, y2, (lo + hi) / 2);
    };
  }

  function start(D) {
    const def = registry.get(D.animation) || [...registry.values()].pop();
    if (!def) throw new Error('no animation registered');
    const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');
    document.body.style.background = D.background;
    let seed = D.seed >>> 0;
    const rand = () => {
      seed = (seed + 0x6D2B79F5) >>> 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const P = D.points.map(([hx, hy, r, g, b, glyph]) => ({
      hx, hy, r, g, b, glyph, colour: `rgb(${r},${g},${b})`,
      lum: (0.299 * r + 0.587 * g + 0.114 * b) / 255,
      sat: (Math.max(r, g, b) - Math.min(r, g, b)) / 255,
      delay: rand() * 0.35, phase: rand() * TAU,
      x: hx, y: hy, alpha: 1, scale: 1, boost: 0, ux: 0, uy: 0, vx: 0, vy: 0
    }));

    const env = {
      data: D, P, ctx, canvas, rand, TAU,
      width: D.width, height: D.height, size: Math.max(D.width, D.height),
      stride: D.stride, style: D.style, idle: D.idle,
      duration: D.duration || def.duration || 3,
      ease: bezier(0.22, 1, 0.36, 1),
      sec: 0, t: 0, k: 1, ox: 0, oy: 0, pointer: null, clicks: [], keep: false,
      wake() { this.keep = true; wake(); },
      progress(delay = 0) {
        return Math.min(1, Math.max(0, (this.t - delay) / Math.max(1e-6, 1 - delay)));
      }
    };

    const sprites = new Map();
    function sprite(glyph, colour) {
      const key = glyph + colour;
      let s = sprites.get(key);
      if (!s) {
        const cell = D.stride * env.k, wide = glyph.length > 1;
        s = document.createElement('canvas');
        s.width = Math.ceil(cell * (wide ? 3.2 : 1.6));
        s.height = Math.ceil(cell * 1.6);
        const g = s.getContext('2d');
        // thin glyphs cover little area: tint the cell and lift the ink
        g.fillStyle = colour; g.globalAlpha = 0.42;
        g.fillRect((s.width - cell * (wide ? 3 : 1)) / 2, (s.height - cell) / 2, cell * (wide ? 3 : 1), cell);
        g.globalAlpha = 1;
        g.fillStyle = colour.replace(/\d+/g, v => Math.round(255 * Math.pow(v / 255, 0.62)));
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `900 ${cell * 1.4}px ui-monospace,Menlo,Consolas,monospace`;
        g.fillText(glyph, s.width / 2, s.height / 2);
        sprites.set(key, s);
      }
      return s;
    }

    // one particle, in image coordinates, onto any context
    env.draw = (p, g = ctx, colour = p.colour) => {
      if (p.alpha <= 0.01 || p.scale <= 0.01) return;
      const x = env.ox + p.x * env.k, y = env.oy + p.y * env.k;
      g.globalAlpha = Math.min(1, p.alpha);
      if (p.boost > 0 && colour === p.colour) {
        const q = Math.round(Math.min(0.5, p.boost) * 20) / 20;
        colour = `rgb(${[p.r, p.g, p.b].map(v => Math.round(v + (255 - v) * q)).join()})`;
      }
      if (D.style === 'dots') {
        g.fillStyle = colour;
        g.beginPath(); g.arc(x, y, D.stride * env.k * 0.56 * p.scale, 0, TAU); g.fill();
      } else {
        const s = sprite(p.show || p.glyph, colour);
        g.drawImage(s, x - s.width * p.scale / 2, y - s.height * p.scale / 2,
                    s.width * p.scale, s.height * p.scale);
      }
      g.globalAlpha = 1;
    };
    env.layer = () => {
      const c = document.createElement('canvas');
      c.width = canvas.width; c.height = canvas.height;
      return c;
    };

    const has = e => D.effects.includes(e);
    let target = null, running = false, begun = null, ready = false;
    const still = typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;

    function effects(p) {
      if (has('sway')) p.x += Math.sin(env.sec * 1.2 + p.hy / D.height * 3) * env.size * 0.012 * (1 - p.hy / D.height);
      if (has('wave')) p.y += Math.sin(env.sec * 2 + p.hx / D.width * TAU * 2) * env.size * 0.008;
      if (has('pulse')) p.scale *= 1 + 0.12 * Math.sin(env.sec * 1.25 + p.phase);
      const push = has('repel') ? 4 : has('attract') ? -1.5 : 0;
      if (!push) return;
      if (env.pointer) {
        const dx = p.x + p.ux - env.pointer.x, dy = p.y + p.uy - env.pointer.y, d = Math.hypot(dx, dy);
        const R = env.size * 0.15;
        if (d > 0.5 && d < R) { const f = (1 - d / R) * push; p.vx += dx / d * f; p.vy += dy / d * f; }
      }
      p.vx = (p.vx - p.ux * 0.03) * 0.85; p.vy = (p.vy - p.uy * 0.03) * 0.85;
      p.ux += p.vx; p.uy += p.vy;
      if (Math.abs(p.ux) + Math.abs(p.uy) + Math.abs(p.vx) + Math.abs(p.vy) > 0.05) env.keep = true;
      else p.ux = p.uy = p.vx = p.vy = 0;
      p.x += p.ux; p.y += p.uy;
    }

    function render(sec) {
      env.sec = sec;
      env.t = Math.min(1, sec / env.duration);
      env.keep = false;
      if (target) {                               // weighted pointer
        if (!env.pointer) env.pointer = {...target};
        env.pointer.x += (target.x - env.pointer.x) * 0.12;
        env.pointer.y += (target.y - env.pointer.y) * 0.12;
        if (Math.hypot(target.x - env.pointer.x, target.y - env.pointer.y) > 0.3) env.keep = true;
      } else env.pointer = null;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (def.before) def.before(env);
      for (const p of P) {
        p.x = p.hx; p.y = p.hy; p.alpha = 1; p.scale = 1; p.boost = 0; p.show = null;
        if (def.frame) def.frame(p, env);
        if (env.t === 1) effects(p);
      }
      if (def.render) def.render(env);
      else for (const p of P) env.draw(p);
      if (def.after) def.after(env);
      const looping = D.idle || has('sway') || has('wave') || has('pulse');
      return env.t < 1 || env.keep || looping;    // false: rest on the finished picture
    }

    function tick(now) {
      running = false;
      if (begun === null) begun = now;
      if (render((now - begun) / 1000 + (still ? env.duration : 0))) wake();
    }
    function wake() {
      if (!running && ready) { running = true; requestAnimationFrame(tick); }
    }
    function replay() { begun = null; env.clicks.length = 0; wake(); }

    function resize() {
      const dpr = globalThis.devicePixelRatio || 1;
      canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
      env.k = 0.9 * Math.min(canvas.width / D.width, canvas.height / D.height);
      env.ox = (canvas.width - D.width * env.k) / 2;
      env.oy = (canvas.height - D.height * env.k) / 2;
      sprites.clear();
      if (def.resize) def.resize(env);
      wake();
    }
    function local(e) {
      const r = canvas.getBoundingClientRect(), s = canvas.width / r.width;
      return {x: ((e.clientX - r.left) * s - env.ox) / env.k,
              y: ((e.clientY - r.top) * s - env.oy) / env.k};
    }
    canvas.addEventListener('pointerdown', e => {
      target = local(e);
      env.clicks.push({...target, sec: env.sec});
      if (env.clicks.length > 6) env.clicks.shift();
      if (def.down) def.down(target, env);
      wake();
    });
    canvas.addEventListener('pointermove', e => { target = local(e); wake(); });
    const leave = () => { target = null; if (def.up) def.up(env); wake(); };
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('pointercancel', leave);
    canvas.addEventListener('pointerup', e => {
      if (def.up) def.up(env);
      if (e.pointerType !== 'mouse') target = null;
      wake();
    });
    canvas.addEventListener('dblclick', () => def.double ? (def.double(env), wake()) : replay());
    addEventListener('resize', resize);

    if (def.setup) def.setup(env);
    resize();
    ready = true;
    wake();
    // used by the checker and by the GIF maker to draw any moment exactly
    globalThis.__ptc = {env, P, seek: render, pause() { ready = false; }};
  }

  return {animation: (name, def) => registry.set(name, def), start};
})();
