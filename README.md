<p align="center"><img src="docs/images/logo.png" width="220" alt="A rose built from maths symbols"></p>
<h1 align="center">photocode</h1>
<p align="center">Rebuild a picture as an animation of dots, maths symbols or characters.<br>
Pure Python and JavaScript. No image or video generation, no network.</p>

![Real rose next to its maths-symbol version](docs/images/hero.png)

## Install

```bash
git clone https://github.com/YOUR_USERNAME/photo-to-code-python
cd photo-to-code-python
pip install -e .            # add ".[trace]" for SVG and the contour animation
```

## Use

```bash
photocode render examples/rose.png -o rose.html                          # dot matrix
photocode render examples/rose.png -o rose.html --style math             # maths and trig
photocode render examples/rose.png -o rose.html --style text --charset alpha
photocode render examples/rose.png -o rose.html --style text --text ROSE
photocode render examples/rose.png -o rose.html --animation vortex --effects sway
photocode render examples/rose.png -o rose.svg --format svg
photocode list
```

Open the HTML file in any browser. It works offline. It ends on the
reconstruction, never the original picture.

![Real, dots, maths and alphanumeric](docs/images/styles.png)

| Option | Values |
|---|---|
| `--style` | `dots`, `math`, `text` |
| `--charset` / `--text` | `alpha`, `numeric`, `alnum` / your own word |
| `--animation` | a preset from `photocode list`, or your own `.js` |
| `--effects` | `sway,wave,pulse,repel,attract` |
| `--idle` | keep gentle motion after assembly |
| `--vivid` | colour boost, for example `1.5` (default keeps true colour) |
| `--stride` | smaller means more detail |
| `--target all` | keep the background |

## Fifteen animations, plus your own

![Final frame of every animation](docs/images/all-final-frames.png)

| | | |
|---|---|---|
| ![vortex](docs/images/vortex.gif) | ![sandpour](docs/images/sandpour.gif) | ![bloom](docs/images/bloom.gif) |

See the [gallery](docs/ANIMATIONS.md) and [how to write a new one](CUSTOM_ANIMATIONS.md).

## How it works

```mermaid
flowchart LR
  A[PNG / JPG / WebP] --> B[Isolate object]
  B --> C[Sample grid + true colour]
  C --> D[Dots / symbols / characters]
  D --> E[Animation .js]
  E --> F[Single offline HTML]
```

1. Transparency is used if present; otherwise the plain border colour is removed.
2. Each grid cell at least 35% covered becomes a particle with its average colour.
3. A median-cut plus k-means palette is used for SVG tracing and reporting.
4. The engine animates particles and stops once they are home.

## Limits

- Background removal is colour based. Busy photo backgrounds will not separate.
- Output is 2D canvas. Very fine detail is lost with large glyphs.

## Develop

```bash
pip install -e ".[dev]" && pytest        # Node.js needed for animation checks
python scripts/make_media.py             # rebuild all pictures (needs ".[media]")
```

Code is MIT. The rose artwork is not: see [ASSETS.md](ASSETS.md).
Using an AI coding tool? See the companion repository `photo-to-code-plugin`.
