let layers = null, mix = null, until = 0, next = 4.2;
PTC.animation('glitch', {
  duration: 1.6,
  resize(env) { layers = [env.layer(), env.layer(), env.layer()]; mix = env.layer(); },
  down(point, env) { until = env.sec + 0.09; env.wake(); },
  frame(p, env) { p.alpha = Math.min(1, env.progress(p.delay) * 3); },
  render(env) {
    if (env.idle && env.sec > next) { until = env.sec + 0.09; next = env.sec + 4.2; }
    const burst = env.sec < until, intro = 1 - env.ease(env.t);
    if (burst) env.keep = true;
    const channel = [p => `rgb(${p.r},0,0)`, p => `rgb(0,${p.g},0)`, p => `rgb(0,0,${p.b})`];
    const m = mix.getContext('2d');
    m.clearRect(0, 0, mix.width, mix.height);
    m.globalCompositeOperation = 'lighter';
    layers.forEach((layer, i) => {
      const g = layer.getContext('2d');
      g.clearRect(0, 0, layer.width, layer.height);
      for (const p of env.P) env.draw(p, g, channel[i](p));
      m.drawImage(layer, (i - 1) * ((burst ? 14 : 2) + 24 * intro), 0);
    });
    const rows = 12, h = mix.height / rows;
    for (let i = 0; i < rows; i++) {
      const jitter = Math.sin((i + 1) * 91.7 + Math.floor(env.sec * 20) * 13.3);
      const dx = (burst ? 24 : 90 * intro) * jitter;
      env.ctx.drawImage(mix, 0, i * h, mix.width, h, dx, i * h, mix.width, h);
    }
  }
});
