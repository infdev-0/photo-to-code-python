# Writing a new animation

One small JavaScript file. The engine handles loading, colour, drawing, pointer
input, effects, reduced motion and stopping.

    photocode new swirl                 # writes swirl.js
    photocode check swirl.js            # needs Node.js
    photocode render photo.png -o out.html --animation swirl.js

## Contract

```js
PTC.animation('name', {
  duration: 2.5,            // seconds
  setup(env) {},            // once; precompute per particle
  before(env) {},           // every frame, before particles
  frame(p, env) {},         // every particle, every frame
  render(env) {},           // optional: replaces default drawing
  after(env) {},            // optional overlay
  resize(env) {},           // optional: canvas size changed
  down(point, env) {}, up(env) {}, double(env) {}
});
```

Before each `frame`, the particle is reset to its finished state
(`x=hx, y=hy, alpha=1, scale=1, boost=0`). Only describe the departure from it.

| Particle | Meaning |
|---|---|
| `hx, hy` | home position in image pixels |
| `x, y, alpha, scale` | what gets drawn |
| `r, g, b, lum, sat` | sampled colour |
| `delay, phase` | seeded random values (0..0.35, 0..2π) |
| `glyph`, `show` | character, and a temporary replacement |
| `boost` | brighten, 0..0.5 |
| `ux, uy, vx, vy` | free state for springs |

| env | Meaning |
|---|---|
| `t`, `sec` | progress 0..1, seconds since start |
| `progress(delay)`, `ease(u)` | staggered progress and cubic-bezier(.22,1,.36,1) |
| `width, height, size, stride` | image size, longest side, grid step |
| `rand()` | seeded; use instead of `Math.random` |
| `pointer`, `clicks` | smoothed pointer or null; recent clicks |
| `idle` | true only with `--idle` |
| `draw(p, ctx, colour)`, `layer()`, `k, ox, oy` | drawing helpers |
| `keep` | set true to request another frame |

## Rules

1. At `t = 1` every particle is home. `check` enforces this.
2. Come to rest. Guard endless motion with `env.idle`.
3. No network, no images, no external libraries.
4. `check` runs your file in Node, so only check code you have read.
